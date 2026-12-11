"""OpenAI-compatible text-agent client for local or hosted model endpoints.

Credentials are read only from the process environment and are sent in an
Authorization header. They are never returned by status helpers or included in
exceptions.
"""

from __future__ import annotations

import json
import ipaddress
import os
from dataclasses import dataclass, field
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class AgentProviderError(RuntimeError):
    """A safe-to-display provider failure without request or credential data."""


@dataclass(frozen=True)
class ProviderConfig:
    base_url: str
    model: str
    api_key: str = field(repr=False)
    timeout_seconds: float = 90.0

    @classmethod
    def from_environment(cls) -> "ProviderConfig":
        base_url = os.environ.get("CUBERIZE_AI_BASE_URL", "").strip().rstrip("/")
        model = os.environ.get("CUBERIZE_AI_MODEL", "").strip()
        api_key = os.environ.get("CUBERIZE_AI_API_KEY", "")
        try:
            timeout = float(os.environ.get("CUBERIZE_AI_TIMEOUT_SECONDS", "90"))
        except ValueError:
            timeout = 90.0
        if timeout < 1 or timeout > 300:
            timeout = 90.0
        return cls(base_url, model, api_key, timeout)

    @property
    def configured(self) -> bool:
        if not self.base_url or not self.model:
            return False
        parsed = urlsplit(self.base_url)
        try:
            hostname = parsed.hostname or ""
            is_loopback = hostname.lower() == "localhost" or hostname.lower().endswith(".localhost")
            if not is_loopback:
                try:
                    is_loopback = ipaddress.ip_address(hostname).is_loopback
                except ValueError:
                    is_loopback = False
            parsed.port
        except ValueError:
            return False
        return (
            parsed.scheme in {"http", "https"}
            and (parsed.scheme == "https" or is_loopback)
            and bool(parsed.netloc)
            and not parsed.username
            and not parsed.password
            and not parsed.query
            and not parsed.fragment
        )

    def status(self) -> dict[str, object]:
        """Return harmless setup information; never expose URL or API key."""
        if self.configured:
            return {"configured": True, "mode": "openai-compatible", "model": self.model}
        return {
            "configured": False,
            "mode": "offline",
            "model": None,
            "setup_hint": "Set CUBERIZE_AI_BASE_URL and CUBERIZE_AI_MODEL to enable model-backed agents.",
        }


_session_config: ProviderConfig | None = None


def active_config() -> ProviderConfig:
    """Session connections stay in memory; environment settings remain the default."""
    return _session_config or ProviderConfig.from_environment()


def set_session_config(config: ProviderConfig | None) -> None:
    global _session_config
    _session_config = config


class ChatCompletionClient:
    def __init__(self, config: ProviderConfig | None = None) -> None:
        self.config = config or active_config()

    def models(self) -> list[str]:
        """Read model IDs from the configured provider without exposing credentials."""
        config = self.config
        if not config.configured:
            raise AgentProviderError("Connect an AI provider to browse its models.")
        headers = {"Accept": "application/json"}
        if config.api_key:
            if "\r" in config.api_key or "\n" in config.api_key:
                raise AgentProviderError("The configured provider credential is malformed.")
            headers["Authorization"] = f"Bearer {config.api_key}"
        try:
            request = Request(f"{config.base_url}/models", headers=headers)
            with build_opener(_NoRedirectHandler).open(request, timeout=min(config.timeout_seconds, 15)) as response:
                result = json.loads(response.read(1_000_000).decode("utf-8"))
        except HTTPError as error:
            code = error.code
            error.close()
            raise AgentProviderError(f"The model list is unavailable (HTTP {code}).") from None
        except (URLError, TimeoutError, OSError, ValueError, UnicodeDecodeError):
            raise AgentProviderError("The model list could not be read from this provider.") from None
        data = result.get("data") if isinstance(result, dict) else None
        if not isinstance(data, list):
            raise AgentProviderError("This provider does not expose a compatible model list.")
        models = {item["id"] for item in data[:2000] if isinstance(item, dict) and isinstance(item.get("id"), str) and 0 < len(item["id"]) <= 200 and not any(ord(c) < 32 for c in item["id"])}
        models.add(config.model)
        return sorted(models)

    def complete(self, system: str, user: str | list[dict[str, object]], *, max_tokens: int = 2400) -> str:
        config = self.config
        if not config.configured:
            raise AgentProviderError("Model-backed agents are not configured.")
        endpoint = f"{config.base_url}/chat/completions"
        payload = json.dumps({
            "model": config.model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "temperature": 0.7,
            "max_tokens": max_tokens,
        }).encode("utf-8")
        headers = {"Content-Type": "application/json", "Accept": "application/json"}
        if config.api_key:
            if "\r" in config.api_key or "\n" in config.api_key:
                raise AgentProviderError("The configured provider credential is malformed.")
            headers["Authorization"] = f"Bearer {config.api_key}"
        try:
            request = Request(endpoint, data=payload, headers=headers, method="POST")
            opener = build_opener(_NoRedirectHandler)
            with opener.open(request, timeout=config.timeout_seconds) as response:
                result = json.loads(response.read(4_000_000).decode("utf-8"))
        except HTTPError as error:
            code = error.code
            error.close()
            raise AgentProviderError(f"The configured model provider returned HTTP {code}.") from None
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise AgentProviderError("The configured model provider returned an invalid response.") from None
        except (URLError, TimeoutError, OSError):
            raise AgentProviderError("The configured model provider could not be reached.") from None
        except ValueError:
            raise AgentProviderError("The configured model provider request is invalid.") from None

        try:
            content = result["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError):
            raise AgentProviderError("The configured model provider returned an unsupported response.") from None
        if not isinstance(content, str) or not content.strip():
            raise AgentProviderError("The configured model provider returned empty content.")
        return content.strip()


def provider_status() -> dict[str, object]:
    return {**active_config().status(), "source": "session" if _session_config else "environment"}


class _NoRedirectHandler(HTTPRedirectHandler):
    """Keep provider credentials at the explicitly configured origin."""

    def redirect_request(self, request, fp, code, msg, headers, new_url):
        return None

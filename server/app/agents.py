"""OpenAI-compatible text-agent client for local or hosted model endpoints.

Credentials are read only from the process environment and are sent in an
Authorization header. They are never returned by status helpers or included in
exceptions.
"""

from __future__ import annotations

import json
import os
from dataclasses import dataclass
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


class AgentProviderError(RuntimeError):
    """A safe-to-display provider failure without request or credential data."""


@dataclass(frozen=True)
class ProviderConfig:
    base_url: str
    model: str
    api_key: str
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
        return (
            parsed.scheme in {"http", "https"}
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


class ChatCompletionClient:
    def __init__(self, config: ProviderConfig | None = None) -> None:
        self.config = config or ProviderConfig.from_environment()

    def complete(self, system: str, user: str, *, max_tokens: int = 2400) -> str:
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
            with urlopen(request, timeout=config.timeout_seconds) as response:
                result = json.loads(response.read(4_000_000).decode("utf-8"))
        except HTTPError as error:
            raise AgentProviderError(f"The configured model provider returned HTTP {error.code}.") from None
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
    return ProviderConfig.from_environment().status()

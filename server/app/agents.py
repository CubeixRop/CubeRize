"""OpenAI-compatible and official Anthropic text-agent client.

Credentials stay in the process environment or session memory and travel only
in provider authentication headers. Status helpers and exceptions omit them.
"""

from __future__ import annotations

import json
import ipaddress
import os
import re
from dataclasses import dataclass, field
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class AgentProviderError(RuntimeError):
    """A safe-to-display provider failure without request or credential data."""


def model_controls(config: "ProviderConfig") -> dict[str, object]:
    """Conservative official-provider allowlist, reviewed against vendor docs.

    A model name alone does not establish a gateway's parameter support.
    Unknown endpoints/models therefore keep automatic controls only.
    """
    model = config.model.lower()
    host = urlsplit(config.base_url).hostname
    efforts = ["auto"]
    thinking = ["auto"]
    if host == "api.openai.com":
        if re.fullmatch(r"gpt-6\.3-astra(?:-\d{4}-\d{2}-\d{2})?", model):
            efforts += ["low", "medium", "high", "xhigh", "max"]
        elif re.fullmatch(r"gpt-6\.1-sol(?:-\d{4}-\d{2}-\d{2})?", model):
            efforts += ["low", "medium", "high", "xhigh", "max"]
        elif re.fullmatch(r"gpt-5\.[25](?:-\d{4}-\d{2}-\d{2})?", model):
            efforts += ["none", "low", "medium", "high", "xhigh"]
        elif re.fullmatch(r"gpt-5\.1(?:-\d{4}-\d{2}-\d{2})?", model):
            efforts += ["none", "low", "medium", "high"]
        elif re.fullmatch(r"gpt-5(?:-mini|-nano)?(?:-\d{4}-\d{2}-\d{2})?", model):
            efforts += ["minimal", "low", "medium", "high"]
    elif host == "api.anthropic.com":
        if re.fullmatch(r"claude-(?:opus|sonnet|haiku)-5-5(?:-\d{8})?|claude-(?:opus|sonnet)-5(?:-\d{8})?|claude-opus-4-[78](?:-\d{8})?|claude-(?:fable|mythos)-5(?:-[12])?(?:-\d{8})?", model):
            efforts += ["low", "medium", "high", "xhigh", "max"]
            thinking += ["adaptive"]
            if model.startswith("claude-sonnet-5-5"):
                thinking += ["between_tools"]
            elif model.startswith("claude-haiku-5-5"):
                thinking += ["disabled"]
        elif re.fullmatch(r"claude-(?:opus|sonnet)-4-6(?:-\d{8})?", model):
            efforts += ["low", "medium", "high", "max"]
            thinking += ["adaptive", "disabled"]
        elif re.fullmatch(r"claude-opus-4-5(?:-\d{8})?", model):
            efforts += ["low", "medium", "high"]
            thinking += ["enabled", "disabled"]
        elif re.fullmatch(r"claude-(?:sonnet|haiku)-4-5(?:-\d{8})?", model):
            thinking += ["enabled", "disabled"]
    return {"effort_options": efforts, "thinking_options": thinking,
            "thinking_required_at": ["xhigh", "max"] if model.startswith(("claude-sonnet-5-5", "claude-haiku-5-5")) and host == "api.anthropic.com" else [],
            "scope": "provider", "model": config.model,
            "note": "Automatic uses the model default. Unknown models or gateways expose automatic controls only."}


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
            return {"configured": True, "mode": self.protocol, "model": self.model, "controls": model_controls(self)}
        return {
            "configured": False,
            "mode": "offline",
            "model": None,
            "setup_hint": "Set CUBERIZE_AI_BASE_URL and CUBERIZE_AI_MODEL to enable model-backed agents.",
        }

    @property
    def protocol(self) -> str:
        return "anthropic" if urlsplit(self.base_url).hostname == "api.anthropic.com" else "openai-compatible"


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
            if config.protocol == "anthropic":
                headers.update({"x-api-key": config.api_key, "anthropic-version": "2023-06-01"})
            else:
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

    def complete(self, system: str, user: str | list[dict[str, object]], *, max_tokens: int = 2400,
                 effort: str = "auto", thinking: str = "auto", budget_tokens: int = 2048) -> str:
        config = self.config
        if not config.configured:
            raise AgentProviderError("Model-backed agents are not configured.")
        controls = model_controls(config)
        if effort not in controls["effort_options"] or thinking not in controls["thinking_options"]:
            raise AgentProviderError("This model or provider does not support the saved agent mode. Choose Automatic or update the routine's agent setup.")
        if thinking in {"disabled", "between_tools"} and effort in controls["thinking_required_at"]:
            raise AgentProviderError("This Claude effort level requires adaptive thinking. Choose Automatic or Adaptive thinking.")
        data: dict[str, object] = {
            "model": config.model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "temperature": 0.7,
            "max_tokens": max_tokens,
        }
        endpoint = f"{config.base_url}/chat/completions"
        if config.protocol == "anthropic":
            endpoint = f"{config.base_url}/messages"
            data = {"model": config.model, "system": system, "messages": [{"role": "user", "content": _anthropic_content(user)}], "max_tokens": max(1024, max_tokens)}
            if effort != "auto":
                data["output_config"] = {"effort": effort}
                data["max_tokens"] = max(8192 if effort in {"low", "medium"} else 32768, max_tokens)
            if thinking != "auto":
                if thinking == "enabled":
                    if not 1024 <= budget_tokens <= 16000:
                        raise AgentProviderError("Use a thinking budget from 1,024 to 16,000 tokens.")
                    data["thinking"] = {"type": "enabled", "budget_tokens": budget_tokens}
                    data["max_tokens"] = max(int(data["max_tokens"]), budget_tokens + max_tokens)
                else:
                    data["thinking"] = {"type": thinking}
        elif len(controls["effort_options"]) > 1:
            data.pop("temperature", None)
            data.pop("max_tokens", None)
            data["max_completion_tokens"] = max(8192, max_tokens)
            if effort != "auto":
                data["reasoning_effort"] = effort
        payload = json.dumps(data).encode("utf-8")
        headers = {"Content-Type": "application/json", "Accept": "application/json"}
        if config.api_key:
            if "\r" in config.api_key or "\n" in config.api_key:
                raise AgentProviderError("The configured provider credential is malformed.")
            if config.protocol == "anthropic":
                headers.update({"x-api-key": config.api_key, "anthropic-version": "2023-06-01"})
            else:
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
            content = "\n".join(item["text"] for item in result["content"] if isinstance(item, dict) and item.get("type") == "text" and isinstance(item.get("text"), str)) if config.protocol == "anthropic" else result["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError):
            raise AgentProviderError("The configured model provider returned an unsupported response.") from None
        if not isinstance(content, str) or not content.strip():
            raise AgentProviderError("The configured model provider returned empty content.")
        return content.strip()


def _anthropic_content(user: str | list[dict[str, object]]) -> str | list[dict[str, object]]:
    if isinstance(user, str):
        return user
    blocks: list[dict[str, object]] = []
    for item in user:
        if item.get("type") == "text":
            blocks.append({"type": "text", "text": str(item.get("text", ""))})
        elif item.get("type") == "image_url":
            image = item.get("image_url")
            url = image.get("url") if isinstance(image, dict) else None
            if not isinstance(url, str) or not re.fullmatch(r"data:image/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+", url):
                raise AgentProviderError("Claude image input requires a supported inline image.")
            prefix, encoded = url.split(",", 1)
            blocks.append({"type": "image", "source": {"type": "base64", "media_type": prefix[5:].split(";", 1)[0], "data": encoded}})
    return blocks


def provider_status() -> dict[str, object]:
    return {**active_config().status(), "source": "session" if _session_config else "environment"}


class _NoRedirectHandler(HTTPRedirectHandler):
    """Keep provider credentials at the explicitly configured origin."""

    def redirect_request(self, request, fp, code, msg, headers, new_url):
        return None

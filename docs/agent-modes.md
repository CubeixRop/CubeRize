# Agent effort and thinking

Routine setup's **Agents** step saves effort separately for Script Writer,
Storyboard, and Visual Director. Audio Prep, Assembly, and Quality Check use
local tools and have no model effort control. Multiple spaces contribute their
instructions; the last space with explicit mode settings supplies that role's
mode. Each run keeps a snapshot, so changing the routine affects future runs.

For a connected API provider, CubeRize exposes a conservative list of modes for
the selected official provider and model. **Automatic** omits an explicit effort
or thinking override. Unknown models and custom OpenAI-compatible gateways expose
Automatic only; a familiar model name alone does not establish a gateway's
parameter support. Unsupported saved settings remain visible and must be
changed before saving with that provider. A later provider rejection fails the
stage with a safe message; the client does not silently retry at another effort.

- Recognized OpenAI reasoning models use `reasoning_effort`, omit temperature,
  and use `max_completion_tokens`. The exact subset varies by model. For example,
  GPT-6.1 Sol supports low, medium, high, xhigh, and max; GPT-5.5 supports none,
  low, medium, high, and xhigh. CubeRize labels xhigh **Extra high**.
- The official Anthropic endpoint (`https://api.anthropic.com/v1`) uses native
  Messages requests and Anthropic authentication headers. Recognized Claude
  models expose their supported `output_config.effort` and thinking modes.
  Some support adaptive thinking, thinking between tools, or disabling thinking;
  older supported models can use extended thinking with a 1,024–16,000 token
  budget. Incompatible combinations, such as xhigh with thinking between tools,
  are blocked. Thinking blocks are excluded from the returned narration.
- For assistant runs through MCP, the task includes `requested_mode` and
  `mode_application: "host-controlled"`. These are preferences for the assistant
  host. CubeRize cannot change Codex's or Claude's own runtime effort setting.
  With no provider connected, setup labels these controls **Requested effort**;
  ordinary offline runs do not use model effort.

No mode named “ultra” or “ultracode” is invented. Such product-specific names need
an explicit supported host/API contract before they can be applied by the app.

The model allowlist was checked against official documentation on 2026-12-11:
[OpenAI reasoning guide](https://developers.openai.com/api/docs/guides/reasoning),
[GPT-6.1 Sol](https://developers.openai.com/api/docs/models/gpt-6.1-sol),
[GPT-5.5](https://developers.openai.com/api/docs/models/gpt-5.5),
[Claude effort](https://platform.claude.com/docs/en/build-with-claude/effort), and
[Claude extended thinking](https://platform.claude.com/docs/en/build-with-claude/extended-thinking).
Provider/model changes may require updating this allowlist.

Validation uses vendor request-contract tests and a real local API persistence
test. The UI audit uses a real source backend and built frontend with injected
provider capability metadata for branch coverage. It does not claim that a live
external model was called without provider credentials. See release validation
for final executable acceptance.

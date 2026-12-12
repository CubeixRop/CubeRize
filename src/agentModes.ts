import type { AgentMode } from './api'

export const automaticAgentMode: AgentMode = { effort: 'auto', thinking: 'auto', budget_tokens: 2048 }
export const modeLabels: Record<string, string> = { auto: 'Automatic', none: 'None', minimal: 'Minimal', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra high', max: 'Max', adaptive: 'Adaptive thinking', between_tools: 'Think between tools', disabled: 'Thinking off', enabled: 'Extended thinking' }

export function agentModeControls(provider: unknown) {
  const value = provider && typeof provider === 'object' ? provider as Record<string, unknown> : {}
  const controls = value.controls && typeof value.controls === 'object' ? value.controls as Record<string, unknown> : {}
  const configured = value.configured === true
  const supported = (input: unknown, fallback: string[]) => Array.isArray(input) ? input.filter((item): item is string => typeof item === 'string' && item in modeLabels) : fallback
  return {
    configured,
    anthropic: value.mode === 'anthropic',
    model: typeof value.model === 'string' ? value.model : '',
    // A host request is a preference, not a claim that every host supports it.
    efforts: configured ? supported(controls.effort_options, ['auto']) : ['auto', 'low', 'medium', 'high', 'xhigh', 'max'],
    thinking: configured ? supported(controls.thinking_options, ['auto']) : ['auto'],
    thinkingRequiredAt: configured ? supported(controls.thinking_required_at, []) : [],
  }
}

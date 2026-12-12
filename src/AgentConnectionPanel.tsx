import { useState, type FormEvent } from 'react'
import { api } from './api'
import Icon from './Icons'
import './AgentConnectionPanel.css'

type Provider = { configured?: boolean; model?: string | null; source?: string }

export default function AgentConnectionPanel({ provider, onChanged }: { provider: Provider; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [verified, setVerified] = useState(false)

  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const connection = {
      base_url: String(fields.get('baseUrl') ?? '').trim(),
      model: String(fields.get('model') ?? '').trim(),
      api_key: String(fields.get('apiKey') ?? ''),
    }
    const password = form.elements.namedItem('apiKey') as HTMLInputElement
    password.value = ''
    setBusy(true); setError(''); setMessage(''); setVerified(false)
    try {
      const result = await api.connectAgent(connection)
      setVerified(result.connected)
      setMessage(`${result.model} responded. New videos will use this connection.`)
      await onChanged()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not connect to the model.')
    } finally { connection.api_key = ''; setBusy(false) }
  }

  async function testConnection() {
    setBusy(true); setError(''); setMessage(''); setVerified(false)
    try {
      const result = await api.testAgentConnection()
      setVerified(result.connected)
      setMessage(`${result.model} responded successfully.`)
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The model did not respond.')
    } finally { setBusy(false) }
  }

  return <div className="ai-connection-panel">
    <section className="assistant-connection" aria-labelledby="assistant-connection-title">
      <div className="assistant-connection-heading"><span className="assistant-connection-mark"><Icon name="spark" size={20}/></span><div><b id="assistant-connection-title">Use CubeRize with an assistant</b><p>Connect your assistant through CubeRize's local MCP bridge.</p></div></div>
      <p className="assistant-connection-copy">The bridge runs beside this desktop app and never asks for a base URL or provider key. It can list styles, start and guide runs, author the Script Writer, Storyboard, and Visual Director stages, approve reviews, and export ready videos.</p>
      <p className="assistant-connection-copy"><strong>Setup:</strong> register CubeRize's local MCP command with your assistant host, then reload that host's tool list. This current chat cannot acquire new tools while it is already running. The provider connection below is a separate optional model path for CubeRize's built-in agents.</p>
    </section>
    <div className={`ai-connection-status ${verified ? 'is-verified' : ''}`}>
      <span className="ai-connection-dot"/>
      <div><b>{verified ? 'Connected' : provider.configured ? 'AI agent configured' : 'Connect your AI agent'}</b><p>{provider.configured ? `${provider.model ?? 'Selected model'} · ${provider.source === 'session' ? 'this app session' : 'launch configuration'}` : 'Connect OpenAI, Anthropic, or a compatible local endpoint.'}</p></div>
      {provider.configured && <button className="quiet-button" disabled={busy} onClick={() => void testConnection()}>{busy ? 'Checking…' : 'Test connection'}</button>}
    </div>
    {message && <p className="ai-connection-result" role="status">{message}</p>}
    {error && <p className="ai-connection-error" role="alert">{error}</p>}
    <details open={!provider.configured} className="ai-connection-details">
      <summary>{provider.configured ? 'Change AI connection' : 'Connection settings'}</summary>
      <form className="modal-form" onSubmit={event => void connect(event)} autoComplete="off">
        <label>API base URL<input name="baseUrl" type="url" defaultValue="https://api.openai.com/v1" placeholder="https://your-provider.example/v1" required maxLength={2048}/></label>
        <p className="form-hint">OpenAI: https://api.openai.com/v1 · Anthropic: https://api.anthropic.com/v1. Your assistant's local MCP connection above uses no provider URL.</p>
        <label>Model ID<input name="model" placeholder="Model ID from your provider" required maxLength={200}/></label>
        <label>API key<input name="apiKey" type="password" autoComplete="off" placeholder="Optional for local providers"/></label>
        <p className="form-hint">The key stays in memory for this session. CubeRize checks the model before connecting and never saves the key to a project file or database. Stop active workflows before changing providers.</p>
        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Connecting…' : 'Connect for this session'}</button>
      </form>
    </details>
    <p className="ai-connection-note">Script Writer → Storyboard → Visual Director use your model. Audio and video rendering run on this device. For automatic connection at launch, supply CUBERIZE_AI_BASE_URL, CUBERIZE_AI_MODEL and CUBERIZE_AI_API_KEY through your environment or secret manager.</p>
  </div>
}

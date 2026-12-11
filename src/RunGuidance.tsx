import { useMemo, useState, type FormEvent } from 'react'
import './RunGuidance.css'

export type GuidanceMessage = {
  id: string
  message: string
  created_at: string
  applies_from_stage: string
}

type Props = {
  runId: string
  messages: GuidanceMessage[]
  canSend: boolean
  modelConnected: boolean
  onSaved: (messages: GuidanceMessage[]) => void
}

const stageNames: Record<string, string> = {
  script: 'Script Writer', storyboard: 'Storyboard', visuals: 'Visual Director',
}

export default function RunGuidance({ runId, messages, canSend, modelConnected, onSaved }: Props) {
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const ordered = useMemo(() => [...messages].sort((a, b) => a.created_at.localeCompare(b.created_at)), [messages])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = draft.trim()
    if (!message || pending || !canSend || !modelConnected) return
    setPending(true)
    setError('')
    try {
      const response = await fetch(`/api/runs/${encodeURIComponent(runId)}/guidance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        const detail = body?.detail
        throw new Error(typeof detail === 'string' ? detail : 'Could not send this instruction.')
      }
      onSaved(Array.isArray(body.guidance) ? body.guidance : [...messages])
      setDraft('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send this instruction.')
    } finally {
      setPending(false)
    }
  }

  return <section className="run-guidance" aria-label="Instructions for upcoming agents">
    <div className="run-guidance-heading">
      <div><span className="eyebrow">LIVE DIRECTION</span><h3>Tell the agent something</h3></div>
      <span className="guidance-count">{ordered.length}/20</span>
    </div>
    {ordered.length > 0 && <div className="guidance-messages" aria-live="polite">
      {ordered.map((item) => <article className="guidance-message" key={item.id}>
        <p>{item.message}</p>
        <small>Applies from {stageNames[item.applies_from_stage] ?? item.applies_from_stage}</small>
      </article>)}
    </div>}
    {!modelConnected && <p className="guidance-note">Connect a model to apply new direction. Offline stages cannot interpret free-form instructions.</p>}
    {canSend ? <form className="guidance-form" onSubmit={submit}>
      <label className="sr-only" htmlFor={`guidance-${runId}`}>Tell the agent something</label>
      <textarea id={`guidance-${runId}`} value={draft} onChange={event => setDraft(event.target.value)} maxLength={4000} rows={3} placeholder="Tell the next agent what to change…" disabled={!modelConnected || pending} />
      <div className="guidance-form-foot"><small>{draft.length}/4,000 · Applies to upcoming model stages</small><button type="submit" disabled={!draft.trim() || pending || !modelConnected}>{pending ? 'Sending…' : 'Send direction'}</button></div>
      {error && <p role="alert" className="guidance-error">{error}</p>}
    </form> : <p className="guidance-note">No model stage is waiting for new direction. A request cannot interrupt work already sent to the model.</p>}
  </section>
}

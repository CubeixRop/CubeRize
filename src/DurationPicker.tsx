import { useEffect, useId, useRef, useState } from 'react'
import Icon from './Icons'

export default function DurationPicker({ seconds, maximum, onChange }: { seconds: number; maximum: number; onChange: (seconds: number) => void }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(String(seconds))
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const value = Number(draft)
  const valid = Number.isInteger(value) && value >= 8 && value <= maximum
  const label = seconds < 60 ? `${seconds} sec` : seconds % 60 === 0 ? `${seconds / 60} min` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`

  useEffect(() => {
    if (!open) return
    input.current?.focus()
    input.current?.select()
    function outside(event: PointerEvent) { if (!container.current?.contains(event.target as Node)) setOpen(false) }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])

  function apply() {
    if (!valid) return
    onChange(value)
    setOpen(false)
    trigger.current?.focus()
  }

  return <div className="composer-duration" ref={container}>
    <button ref={trigger} type="button" className="duration-trigger" aria-label={`Target duration: ${label}`} aria-expanded={open} aria-controls={id} aria-haspopup="dialog" onClick={() => { setDraft(String(seconds)); setOpen(!open) }}><Icon name="timer" size={13}/><span>{label}</span><Icon name="down" size={11}/></button>
    {open && <section className="duration-popover" id={id} role="dialog" aria-label="Set target duration">
      <label htmlFor={`${id}-seconds`}>Duration in seconds</label>
      <input ref={input} id={`${id}-seconds`} type="number" min={8} max={maximum} step={1} value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); apply() } }} aria-describedby={`${id}-range`}/>
      <small id={`${id}-range`}>8–{maximum.toLocaleString()} seconds</small>
      <button type="button" onClick={apply} disabled={!valid}>Apply</button>
    </section>}
  </div>
}

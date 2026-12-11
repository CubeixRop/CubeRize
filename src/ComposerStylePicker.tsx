import { useEffect, useId, useRef, useState } from 'react'
import './ComposerStylePicker.css'

type StyleOption = { id: string; name: string; needsDefinition: boolean }

export default function ComposerStylePicker({ styles, selectedId, onSelect, onAddStyle }: { styles: StyleOption[]; selectedId: string; onSelect: (id: string) => void; onAddStyle: () => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popoverId = useId()
  const selected = styles.find(style => style.id === selectedId)
  const visibleStyles = styles.filter(style => style.name.toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => {
    if (!open) return
    function closeOutside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false)
    }
    function closeWithEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeWithEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeWithEscape)
    }
  }, [open])

  function chooseStyle(id: string) {
    onSelect(id)
    setOpen(false)
    trigger.current?.focus()
  }

  if (!styles.length) return <div className="composer-style-empty"><span className="style-empty-mark" aria-hidden="true">+</span><div><b>Add your first style</b><p>Save skill instructions to use in your videos.</p></div><button type="button" className="quiet-button" onClick={onAddStyle}>Add style</button></div>

  return <div className="composer-style-picker" ref={container}>
    <button ref={trigger} type="button" className={`style-picker-trigger ${open ? 'picker-open' : ''}`} aria-haspopup="dialog" aria-expanded={open} aria-controls={popoverId} onClick={() => { setOpen(!open); setQuery('') }}>
      <span className="picker-selected-art" aria-hidden="true">{selected?.name.slice(0, 1) ?? '+'}</span>
      <span className="picker-selected-copy"><b>{selected?.name ?? 'Pick a style'}</b><small>{selected ? selected.needsDefinition ? 'Skill definition needed' : 'Saved skill' : 'Choose from your saved skills'}</small></span>
      <span className="picker-change-label">Change style</span><span className="picker-chevron" aria-hidden="true">⌄</span>
    </button>
    {open && <section id={popoverId} className="style-gallery-popover" role="dialog" aria-label="Pick a style">
      <div className="style-gallery-heading"><b>Pick a style</b><button type="button" aria-label="Close style picker" onClick={() => { setOpen(false); trigger.current?.focus() }}>×</button></div>
      <label className="style-gallery-search"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search styles" aria-label="Search styles" autoFocus/></label>
      <div className="style-gallery-grid">{visibleStyles.map(style => <button type="button" key={style.id} aria-pressed={style.id === selectedId} className={`style-gallery-option ${style.id === selectedId ? 'gallery-selected' : ''}`} onClick={() => chooseStyle(style.id)}><span className={`style-gallery-art art-${style.id.slice(-4)}`}><span>{style.name.slice(0, 1)}</span>{style.id === selectedId && <i aria-hidden="true">✓</i>}</span><b>{style.name}</b><small>{style.needsDefinition ? 'Skill needed' : 'Saved skill'}</small></button>)}</div>
      {!visibleStyles.length && <p className="style-gallery-empty">No styles match “{query}”.</p>}
      <button type="button" className="style-gallery-add" onClick={() => { setOpen(false); onAddStyle() }}>+ Add style</button>
      <p className="style-gallery-note">Selecting a style keeps your current video setup.</p>
    </section>}
  </div>
}

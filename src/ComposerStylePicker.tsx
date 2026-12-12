import { useEffect, useId, useRef, useState } from 'react'
import './ComposerStylePicker.css'
import Icon from './Icons'

type StyleOption = { id: string; name: string; needsDefinition: boolean; description?: string; thumbnailUrl?: string | null }

export default function ComposerStylePicker({ styles, selectedId, onSelect, onAddStyle }: { styles: StyleOption[]; selectedId: string; onSelect: (id: string) => void; onAddStyle: () => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [availableHeight, setAvailableHeight] = useState(440)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popoverId = useId()
  const selected = styles.find(style => style.id === selectedId)
  const visibleStyles = styles.filter(style => style.name.toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => {
    if (!open) return
    function fitPopover() {
      const bottom = trigger.current?.getBoundingClientRect().bottom ?? 0
      setAvailableHeight(Math.max(160, Math.min(440, window.innerHeight - bottom - 16)))
    }
    fitPopover()
    window.addEventListener('resize', fitPopover)
    window.addEventListener('scroll', fitPopover, true)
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
      window.removeEventListener('resize', fitPopover)
      window.removeEventListener('scroll', fitPopover, true)
    }
  }, [open])

  function chooseStyle(id: string) {
    onSelect(id)
    setOpen(false)
    trigger.current?.focus()
  }

  return <div className="composer-style-picker" ref={container}>
    <button ref={trigger} type="button" className={`style-picker-trigger ${open ? 'picker-open' : ''}`} aria-haspopup="dialog" aria-expanded={open} aria-controls={popoverId} onClick={() => { setOpen(!open); setQuery('') }}>
      <Icon name="palette" size={15}/><span>{selected?.name ?? 'Pick a style'}</span><Icon name="down" size={13}/>
    </button>
    {open && <section id={popoverId} className="style-gallery-popover" role="dialog" aria-label="Pick a style" style={{ maxHeight: availableHeight }}>
      <div className="style-gallery-heading"><b>Pick a style</b><button type="button" aria-label="Close style picker" onClick={() => { setOpen(false); trigger.current?.focus() }}><Icon name="close" size={16}/></button></div>
      <label className="style-gallery-search"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search styles" aria-label="Search styles" autoFocus/></label>
      <div className="style-gallery-grid">{visibleStyles.map(style => <button type="button" key={style.id} aria-pressed={style.id === selectedId} className={`style-gallery-option ${style.id === selectedId ? 'gallery-selected' : ''}`} onClick={() => chooseStyle(style.id)}><span className={`style-gallery-art art-${style.id.slice(-4)}`}><span>{style.thumbnailUrl ? <img src={style.thumbnailUrl} alt=""/> : <Icon name="book" size={30}/>}</span>{style.id === selectedId && <i aria-hidden="true"><Icon name="check" size={12}/></i>}</span><b>{style.name}</b><small>{style.needsDefinition ? 'Skill needed' : style.description || 'Saved skill instructions'}</small></button>)}</div>
      {!visibleStyles.length && <p className="style-gallery-empty">{styles.length ? `No styles match “${query}”.` : 'No saved styles yet.'}</p>}
      <button type="button" className="style-gallery-add" onClick={() => { setOpen(false); onAddStyle() }}><Icon name="plus" size={14}/> Add style</button>

    </section>}
  </div>
}

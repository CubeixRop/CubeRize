import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import AgentConnectionPanel from './AgentConnectionPanel'
import Icon from './Icons'
import { defaultAppearance, uiFonts, type Appearance } from './appearanceSettings'
import './AppSettings.css'

export type SettingsSection = 'appearance' | 'ai'
type Provider = { configured?: boolean; model?: string | null; source?: string }

export default function AppSettings({ initialSection, appearance, appearanceSaveState, onAppearanceChange, provider, onProviderChanged, modelControls, onClose }: {
  initialSection: SettingsSection
  appearance: Appearance
  appearanceSaveState: 'ready' | 'saving' | 'saved' | 'local'
  onAppearanceChange: (value: Appearance) => void
  provider: Provider
  onProviderChanged: () => Promise<void>
  modelControls: ReactNode
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const intensityId = useId()
  const [section, setSection] = useState<SettingsSection>(initialSection)
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.current?.showModal()
    return () => opener?.focus()
  }, [])
  const change = (value: Partial<Appearance>) => onAppearanceChange({ ...appearance, ...value })

  return <dialog className="app-settings" ref={dialog} aria-labelledby={titleId} onClose={onClose} onKeyDown={event => {
    if (event.key !== 'Tab') return
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button, input, select, textarea, summary, a[href], [tabindex="0"]')).filter(control => control.getClientRects().length > 0 && !control.hasAttribute('disabled'))
    const first = controls[0], last = controls.at(-1)
    if (event.shiftKey && document.activeElement === first && last) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last && first) { event.preventDefault(); first.focus() }
  }} onClick={event => { if (event.target === event.currentTarget) { const bounds = event.currentTarget.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose() } }}>
    <header className="settings-titlebar"><h2 id={titleId}>Settings</h2><button type="button" className="settings-close" aria-label="Close settings" onClick={onClose}>×</button></header>
    <div className="settings-layout">
      <nav className="settings-navigation" aria-label="Settings sections">
        <button type="button" aria-current={section === 'appearance' ? 'page' : undefined} onClick={() => setSection('appearance')}><Icon name="appearance" size={17}/>Appearance</button>
        <button type="button" aria-current={section === 'ai' ? 'page' : undefined} onClick={() => setSection('ai')}><Icon name="connection" size={17}/>AI connection</button>
      </nav>
      <section className="settings-content" aria-label={section === 'appearance' ? 'Appearance settings' : 'AI connection settings'}>
        {section === 'appearance' ? <>
          <div className="settings-section-heading"><h3>Appearance</h3><p>Make this workspace feel like yours.</p></div>
          <fieldset className="settings-group"><legend>Display</legend>
            <label className="settings-font-row"><span><b>Theme</b><small>Choose light, dark, or follow your device.</small></span><select value={appearance.theme} onChange={event => change({ theme: event.target.value as Appearance['theme'] })}><option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option></select></label>
            <label className="settings-toggle-row settings-motion-row"><span><b>UI animations</b><small>Gentle transitions. Respects reduced motion on your device.</small></span><input type="checkbox" role="switch" checked={appearance.animations} onChange={event => change({ animations: event.target.checked })}/></label>
          </fieldset>
          <fieldset className="settings-group"><legend>Workspace gradient</legend>
            <label className="settings-toggle-row"><span><b>Show gradient</b><small>Color behind the glass surfaces.</small></span><input type="checkbox" role="switch" checked={appearance.gradient} onChange={event => change({ gradient: event.target.checked })}/></label>
            <div className={`settings-gradient-options ${appearance.gradient ? '' : 'gradient-disabled'}`}>
              <div className="settings-colors"><label><span className="settings-color-name">First color</span><input type="color" value={appearance.start} disabled={!appearance.gradient} onChange={event => change({ start: event.target.value })}/><span>{appearance.start.toUpperCase()}</span></label><label><span className="settings-color-name">Second color</span><input type="color" value={appearance.end} disabled={!appearance.gradient} onChange={event => change({ end: event.target.value })}/><span>{appearance.end.toUpperCase()}</span></label></div>
              <label className="settings-range" htmlFor={intensityId}>Intensity <output>{appearance.strength}%</output><input id={intensityId} type="range" min="0" max="100" value={appearance.strength} disabled={!appearance.gradient} onChange={event => change({ strength: Number(event.target.value) })}/></label>
            </div>
          </fieldset>
          <fieldset className="settings-group"><legend>Interface font</legend>
            <label className="settings-font-row"><span><b>Font family</b><small>Changes navigation, forms, and workspace text.</small></span><select value={appearance.font} onChange={event => change({ font: event.target.value as Appearance['font'] })}>{Object.entries(uiFonts).map(([key, font]) => <option key={key} value={key}>{font.label}</option>)}</select></label>
            <div className="settings-font-preview" aria-label="Font preview"><b>Your next story starts here.</b><span>Script → Storyboard → Video</span></div>
            <p className="settings-note">Inter is included with CubeRize. Other choices use fonts available on this device, with a system fallback.</p>
          </fieldset>
          <footer className="settings-appearance-footer"><span role="status">{appearanceSaveState === 'saving' ? 'Saving appearance…' : appearanceSaveState === 'local' ? 'Applied here. Reconnect to save across app restarts.' : appearanceSaveState === 'saved' ? 'Appearance saved on this device.' : 'Changes apply immediately and save on this device.'}</span><button type="button" className="quiet-button" onClick={() => onAppearanceChange({ ...defaultAppearance })}>Restore appearance defaults</button></footer>
        </> : <><div className="settings-section-heading"><h3>AI connection</h3><p>Connect an assistant or the model for your video agents.</p></div><div className="settings-model-controls">{modelControls}</div><AgentConnectionPanel provider={provider} onChanged={onProviderChanged}/></>}
      </section>
    </div>
  </dialog>
}

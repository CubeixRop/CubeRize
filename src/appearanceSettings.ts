import { useEffect, useRef, useState } from 'react'

export const uiFonts = {
  inter: { label: 'Inter · bundled', family: 'Inter, "Segoe UI", system-ui, sans-serif' },
  system: { label: 'System', family: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif' },
  arial: { label: 'Arial', family: 'Arial, Helvetica, sans-serif' },
  georgia: { label: 'Georgia', family: 'Georgia, "Times New Roman", serif' },
  tahoma: { label: 'Tahoma', family: 'Tahoma, "Segoe UI", sans-serif' },
} as const

export type Appearance = { theme: 'dark' | 'light' | 'system'; animations: boolean; gradient: boolean; strength: number; start: string; end: string; font: keyof typeof uiFonts }
export const defaultAppearance: Appearance = { theme: 'dark', animations: true, gradient: true, strength: 55, start: '#3d7f5e', end: '#3c6876', font: 'inter' }
const storageKey = 'cuberize.appearance.v1'

function validatedAppearance(value: unknown): Appearance | null {
    if (!value || typeof value !== 'object') return null
    const saved = value as Record<string, unknown>
    return {
      theme: saved.theme === 'dark' || saved.theme === 'light' || saved.theme === 'system' ? saved.theme : defaultAppearance.theme,
      animations: typeof saved.animations === 'boolean' ? saved.animations : defaultAppearance.animations,
      gradient: typeof saved.gradient === 'boolean' ? saved.gradient : defaultAppearance.gradient,
      strength: typeof saved.strength === 'number' && Number.isFinite(saved.strength) ? Math.max(0, Math.min(100, saved.strength)) : defaultAppearance.strength,
      start: typeof saved.start === 'string' && /^#[0-9a-f]{6}$/i.test(saved.start) ? saved.start : defaultAppearance.start,
      end: typeof saved.end === 'string' && /^#[0-9a-f]{6}$/i.test(saved.end) ? saved.end : defaultAppearance.end,
      font: typeof saved.font === 'string' && Object.hasOwn(uiFonts, saved.font) ? saved.font as Appearance['font'] : defaultAppearance.font,
    }
}

function readAppearance(): Appearance {
  try { return validatedAppearance(JSON.parse(localStorage.getItem(storageKey) ?? 'null')) ?? defaultAppearance }
  catch { return defaultAppearance }
}

const rgb = (hex: string) => [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16)).join(' ')

export function useAppearance() {
  const [appearance, updateAppearance] = useState<Appearance>(readAppearance)
  const [saveState, setSaveState] = useState<'ready' | 'saving' | 'saved' | 'local'>('ready')
  const edited = useRef(false)
  const pending = useRef<Appearance | null>(null)
  const saving = useRef(false)
  useEffect(() => {
    let cancelled = false
    void fetch('/api/preferences/appearance').then(async response => {
      if (!response.ok) return
      const saved = validatedAppearance(await response.json())
      if (cancelled || edited.current || !saved) return
      updateAppearance(saved)
      try { localStorage.setItem(storageKey, JSON.stringify(saved)) } catch { /* The durable service record remains available. */ }
    }).catch(() => { /* Cached appearance remains usable while the service is unavailable. */ })
    return () => { cancelled = true }
  }, [])
  useEffect(() => {
    const preferredTheme = matchMedia('(prefers-color-scheme: light)')
    const applyTheme = () => { document.documentElement.dataset.theme = appearance.theme === 'system' ? preferredTheme.matches ? 'light' : 'dark' : appearance.theme }
    applyTheme()
    preferredTheme.addEventListener('change', applyTheme)
    document.documentElement.dataset.animations = appearance.animations ? 'on' : 'off'
    document.documentElement.dataset.gradient = appearance.gradient && appearance.strength > 0 ? 'on' : 'off'
    const style = document.documentElement.style
    style.setProperty('--ui-font', uiFonts[appearance.font].family)
    style.setProperty('--mono', uiFonts[appearance.font].family)
    style.setProperty('--workspace-gradient-start', rgb(appearance.start))
    style.setProperty('--workspace-gradient-end', rgb(appearance.end))
    style.setProperty('--workspace-gradient-strength', String(appearance.gradient ? appearance.strength / 100 : 0))
    return () => preferredTheme.removeEventListener('change', applyTheme)
  }, [appearance])
  const setAppearance = (value: Appearance) => {
    edited.current = true
    updateAppearance(value)
    try { localStorage.setItem(storageKey, JSON.stringify(value)) } catch { /* The service can still save the preference. */ }
    pending.current = value
    setSaveState('saving')
    if (saving.current) return
    saving.current = true
    void (async () => {
      let failed = false
      try {
        while (pending.current) {
          const next = pending.current
          pending.current = null
          try {
            const response = await fetch('/api/preferences/appearance', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) })
            failed = !response.ok
          } catch { failed = true }
        }
      } finally { saving.current = false; setSaveState(failed ? 'local' : 'saved') }
    })()
  }
  return { appearance, setAppearance, saveState }
}

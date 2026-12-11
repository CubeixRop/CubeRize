import { useEffect, useState, type DragEvent } from 'react'
import './AnalysePage.css'

type Asset = {
  id: string
  filename: string
  size_bytes: number
  duration_seconds: number
  width: number
  height: number
  fps: number
  has_audio: boolean
  created_at: string
}

export type Analysis = {
  id: string
  title: string
  asset_ids: string[]
  focus: string
  mode: string
  model?: string | null
  summary: string
  observations: string[]
  blueprint: string
  warning?: string | null
  created_at: string
}

type Props = { onAttach: (blueprint: string, title: string) => void }
const apiRoot = '/api'
const formatBytes = (bytes: number) => bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`
const formatDuration = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiRoot}${path}`, init)
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const detail = typeof body?.detail === 'string' ? body.detail : 'The reference request could not be completed.'
    throw new Error(detail)
  }
  return response.json() as Promise<T>
}

export default function AnalysePage({ onAttach }: Props) {
  const [assets, setAssets] = useState<Asset[]>([])
  const [analyses, setAnalyses] = useState<Analysis[]>([])
  const [urls, setUrls] = useState('')
  const [focus, setFocus] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [active, setActive] = useState<Analysis | null>(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  const refresh = async () => {
    try {
      const [nextAssets, nextAnalyses] = await Promise.all([
        request<Asset[]>('/analysis/assets'), request<Analysis[]>('/analyses'),
      ])
      setAssets(nextAssets)
      setAnalyses(nextAnalyses)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load saved analyses.')
    }
  }

  useEffect(() => {
    const request = window.setTimeout(() => { void refresh() }, 0)
    return () => window.clearTimeout(request)
  }, [])

  const addFiles = async (files: FileList | File[]) => {
    const chosen = Array.from(files)
    if (!chosen.length) return
    if (selected.length + chosen.length > 5) {
      setError('Choose up to five reference videos.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const added: Asset[] = []
      for (const file of chosen) {
        const asset = await request<Asset>('/analysis/assets', {
          method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-Filename': file.name }, body: file,
        })
        added.push(asset)
      }
      setAssets(previous => [...previous, ...added])
      setSelected(previous => [...previous, ...added.map(asset => asset.id)])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not add this reference video.')
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    void addFiles(event.dataTransfer.files)
  }

  const addLinks = async () => {
    const lines = urls.split(/\r?\n/).map(url => url.trim()).filter(Boolean)
    if (!lines.length) return
    if (selected.length + lines.length > 5) {
      setError('Choose up to five reference videos in total.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await request<Analysis>('/analyses', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ asset_ids: selected, urls: lines, focus }),
      })
      setUrls('')
      setActive(result)
      await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not import those links.')
    } finally {
      setBusy(false)
    }
  }

  const analyze = async () => {
    if (!selected.length) {
      setError('Upload a video or provide a direct public HTTPS video URL.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await request<Analysis>('/analyses', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ asset_ids: selected, urls: [], focus }),
      })
      setActive(result)
      await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not analyze the selected videos.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="analyse-workspace">
    <header className="analyse-heading">
      <div><span className="eyebrow">REFERENCE WORKSPACE</span><h1>Analyse</h1><p>Inspect the visual language of source videos and turn clear observations into a reusable skill.</p></div>
      <span className="analyse-limit">UP TO 5 VIDEOS · 30 MIN TOTAL</span>
    </header>
    <div className="analyse-route" aria-label="Analysis workflow">
      <span className="route-step route-current"><i>01</i><b>Collect</b></span><span className="route-arrow" aria-hidden="true">→</span>
      <span className="route-step"><i>02</i><b>Analyse</b></span><span className="route-arrow" aria-hidden="true">→</span>
      <span className="route-step"><i>03</i><b>Attach as skill</b></span>
    </div>
    {!active ? <div className="analyse-columns">
      <div className="analyse-source-column">
        <section className="analysis-panel">
          <div className="analysis-panel-head"><div><span className="analysis-step-number">01</span><div><h2>Reference videos</h2><p>Upload files or give direct public video links.</p></div></div><span className="analysis-count">{selected.length}/5 selected · {assets.length} saved</span></div>
          <div className={`analysis-dropzone ${dragging ? 'is-dragging' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
            <div className="analysis-upload-icon"><span>↑</span></div><b>Drop reference videos here</b><small>MP4, MOV, WebM, MKV, AVI · up to 150 MB each</small>
            <label className="analysis-browse">Browse files<input type="file" accept="video/*,.mkv,.avi" multiple disabled={busy} onChange={event => { if (event.target.files) void addFiles(event.target.files); event.target.value = '' }}/></label>
          </div>
          {assets.length > 0 && <div className="analysis-assets">{assets.map(asset => <label key={asset.id} className="analysis-asset-row"><input type="checkbox" checked={selected.includes(asset.id)} disabled={!selected.includes(asset.id) && selected.length >= 5} onChange={event => setSelected(previous => event.target.checked ? [...previous, asset.id] : previous.filter(id => id !== asset.id))}/><img src={`${apiRoot}/analysis/assets/${asset.id}/thumbnail`} alt=""/><span className="analysis-asset-copy"><b>{asset.filename}</b><small>{formatDuration(asset.duration_seconds)} · {asset.width} × {asset.height} · {formatBytes(asset.size_bytes)}</small></span><span className="analysis-audio">{asset.has_audio ? 'AUDIO' : 'NO AUDIO'}</span></label>)}</div>}
          <label className="analysis-label">Video URLs <span>One direct public HTTPS video URL per line</span><textarea value={urls} onChange={event => setUrls(event.target.value)} placeholder="https://example.com/reference.mp4" rows={2} disabled={busy}/></label>
          <p className="analysis-url-note">YouTube page links, sign-in gated sources, redirects and private URLs are not supported. Upload a video file if you have access to it.</p>
          <label className="analysis-label">Analysis focus <span>Optional</span><textarea value={focus} maxLength={2000} onChange={event => setFocus(event.target.value)} placeholder="What visual details should the analysis pay attention to?" rows={3} disabled={busy}/></label>
          {error && <p className="analysis-error" role="alert">{error}</p>}
          <div className="analysis-submit-row"><span>{selected.length} selected · references are stored locally</span><button className="primary-button" disabled={busy || !selected.length} onClick={() => void analyze()}>{busy ? <><i className="analysis-spinner"/> Inspecting…</> : 'Analyse videos →'}</button></div>
          {urls.trim() && <button className="analysis-url-submit" disabled={busy} onClick={() => void addLinks()}>{busy ? 'Importing…' : 'Import and analyse links'}</button>}
        </section>
      </div>
      <aside className="analysis-aside"><section className="analysis-panel analysis-method"><span className="eyebrow">WHAT HAPPENS</span><h2>From references to skill</h2><div className="method-item"><i>01</i><p><b>Collect</b><small>Metadata is checked locally before any model request.</small></p></div><div className="method-item"><i>02</i><p><b>Analyse</b><small>When the connected agent supports images, three frames per video are sent for visual review.</small></p></div><div className="method-item"><i>03</i><p><b>Attach as skill</b><small>Review the result, then carry its blueprint into Make as a skill draft.</small></p></div></section><section className="analysis-caution"><b>Clear limits</b><p>Three still frames show only sampled visual details. Audio, movement, pacing, transitions and narration are not analyzed. Upload only videos you have permission to use.</p></section></aside>
    </div> : <AnalysisCanvas analysis={active} onBack={() => setActive(null)} onAttach={onAttach}/>}
    {!active && <section className="analysis-history"><div className="analysis-panel-head"><div><span className="eyebrow">SAVED</span><div><h2>Your analyses</h2><p>Open a result to review its observations and blueprint.</p></div></div><span className="analysis-count">{analyses.length} saved</span></div>{analyses.length ? <div className="analysis-history-grid">{analyses.map(analysis => <button key={analysis.id} className="analysis-history-card" onClick={() => setActive(analysis)}><span className={`analysis-mode ${analysis.mode === 'sampled_frames' ? 'mode-visual' : ''}`}>{analysis.mode === 'sampled_frames' ? 'VISUAL SAMPLES' : 'METADATA ONLY'}</span><b>{analysis.title}</b><small>{new Date(analysis.created_at).toLocaleString()}</small><span className="analysis-open">Open canvas →</span></button>)}</div> : <div className="analysis-history-empty"><span>▧</span><p>Your saved analysis canvases will appear here.</p></div>}</section>}
  </div>
}

function AnalysisCanvas({ analysis, onBack, onAttach }: { analysis: Analysis; onBack: () => void; onAttach: Props['onAttach'] }) {
  return <div className="analysis-canvas-view"><button className="analysis-back" onClick={onBack}>← All analyses</button><header className="analysis-canvas-header"><div><span className={`analysis-mode ${analysis.mode === 'sampled_frames' ? 'mode-visual' : ''}`}>{analysis.mode === 'sampled_frames' ? 'SAMPLED FRAME ANALYSIS' : 'METADATA INSPECTION'}</span><h2>{analysis.title}</h2><p>{analysis.summary}</p></div><button className="primary-button" onClick={() => onAttach(analysis.blueprint, analysis.title)}>Attach as skill →</button></header>
    {analysis.warning && <p className="analysis-canvas-warning">ⓘ {analysis.warning}</p>}
    <div className="analysis-canvas-grid"><section className="analysis-canvas-panel"><span className="eyebrow">REFERENCE CANVAS</span><h3>Sampled frames</h3><div className="analysis-frame-grid">{analysis.asset_ids.map((id, index) => <div key={id} className="analysis-reference-frames">{[0, 1, 2].map(frame => <figure key={frame}><img src={`${apiRoot}/analysis/assets/${id}/frames/${frame}`} alt={`Reference ${index + 1} at sample ${frame + 1}`}/><figcaption>Ref {String(index + 1).padStart(2, '0')} · sample {String(frame + 1).padStart(2, '0')}</figcaption></figure>)}</div>)}</div><h3>Observations</h3><ul className="analysis-observations">{analysis.observations.map((observation, index) => <li key={index}>{observation}</li>)}</ul></section><section className="analysis-canvas-panel analysis-blueprint"><span className="eyebrow">SKILL DRAFT</span><h3>Reusable visual direction</h3>{analysis.focus && <p className="analysis-focus"><b>Requested focus</b><br/>{analysis.focus}</p>}<pre>{analysis.blueprint}</pre><button className="quiet-button" onClick={() => onAttach(analysis.blueprint, analysis.title)}>Attach as skill →</button></section></div>
    <footer className="analysis-canvas-footer">Created {new Date(analysis.created_at).toLocaleString()}{analysis.model ? ` · ${analysis.model}` : ' · No model used'}</footer>
  </div>
}

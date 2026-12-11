import { useState, type FormEvent } from 'react'
import { api, type ExportOptions } from './api'

export default function ExportPanel({ video, onClose }: { video: { id: string; title: string; format: string; status: string }; onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ready, setReady] = useState<{ download_url: string; filename: string } | null>(null)
  async function exportFiles(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const options: ExportOptions = {
      filename: String(fields.get('filename') ?? ''),
      format: fields.get('format') === 'vertical' ? 'vertical' : 'original',
      resolution: fields.get('fourK') ? '4k' : 'native',
      captions: fields.has('captions'), audio: fields.has('audio'), shots: fields.has('shots'),
    }
    setBusy(true); setError(''); setReady(null)
    try {
      const result = await api.exportVideo(video.id, options)
      setReady(result)
      const link = document.createElement('a')
      link.href = result.download_url; link.download = result.filename; link.click()
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Export failed. Try again.') }
    finally { setBusy(false) }
  }
  return <form className="modal-form export-options-form" onSubmit={event => void exportFiles(event)}>
    <div className="export-file"><span className="export-icon">▶</span><div><b>{video.title}</b><small>{video.format} video · H.264 MP4</small></div></div>
    <label>Format<select name="format" disabled={busy}><option value="original">Video · original aspect ratio</option><option value="vertical">Vertical 9:16</option></select></label>
    <label>File name (without extension)<input name="filename" defaultValue={video.title.slice(0, 80)} maxLength={80} required disabled={busy}/></label>
    <label className="export-checkbox"><input name="fourK" type="checkbox" disabled={busy}/> Export in 4K <small>Upscales the rendered video</small></label>
    <label className="export-checkbox"><input name="captions" type="checkbox" disabled={busy}/> Captions (.srt) <small>Scene timings</small></label>
    <label className="export-checkbox"><input name="audio" type="checkbox" disabled={busy}/> Separate audio (.wav) <small>Narration track</small></label>
    <label className="export-checkbox"><input name="shots" type="checkbox" disabled={busy}/> Separate shot clips (.mp4)</label>
    <p className="form-hint">Extra files are bundled with the video in a ZIP. Landscape video is fitted inside a portrait frame when Vertical is selected. 4K increases resolution; it does not generate new visual detail.</p>
    {error && <p className="ai-connection-error" role="alert">{error}</p>}
    {ready && <p className="export-ready" role="status">Export ready: <a href={ready.download_url} download={ready.filename}>{ready.filename}</a></p>}
    <div className="modal-actions"><button className="quiet-button" type="button" disabled={busy} onClick={onClose}>Close</button><button className="primary-button" disabled={busy || video.status !== 'Ready'} type="submit">{busy ? 'Preparing files…' : 'Export'}</button></div>
  </form>
}

import { useMemo, useState, type FormEvent } from 'react'
import { routineAgents, scheduleSummary, type RoutineSchedule, type RoutineSpace } from './routineTypes'
import './RoutineSetup.css'

type RoutineView = { id: string; name: string; channel?: string; styleId: string; format: 'Short' | 'Long'; review: string; prompt: string; durationSeconds: number; ideas: string[]; schedule: RoutineSchedule; spaces?: RoutineSpace[]; scheduleError?: string | null; nextIdeaIndex?: number; lastRunAt?: string | null }
type VideoItem = { id: string; title: string; created: string; status: string; routineId?: string | null }

function formatDate(value?: string | null) {
  if (!value) return 'No videos yet'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export default function RoutineWorkspace({ routine, routines, styleName, videos, onEdit, onRun, onRunPrompt, onVideo, onSelectRoutine }: { routine: RoutineView; routines: RoutineView[]; styleName?: string; videos: VideoItem[]; onEdit: () => void; onRun: () => void; onRunPrompt?: (prompt: string) => void | Promise<void>; onVideo: (videoId: string) => void; onSelectRoutine: (id: string) => void }) {
  const [zoom, setZoom] = useState(1)
  const [selectedAgentId, setSelectedAgentId] = useState('script')
  const [videoPrompt, setVideoPrompt] = useState('')
  const spaces = routine.spaces?.length ? routine.spaces : [{ id: 'production', name: 'Production', agent_instructions: {} }]
  const selectedAgent = routineAgents.find(agent => agent.id === selectedAgentId) ?? routineAgents[0]
  const selectedInstruction = spaces.flatMap(space => {
    const instruction = space.agent_instructions[selectedAgent.id as keyof typeof space.agent_instructions]
    return instruction?.trim() ? [{ space: space.name, instruction }] : []
  })
  const runVideos = useMemo(() => videos.filter(video => video.routineId === routine.id).slice(0, 5), [videos, routine.id])
  const nextIdea = routine.ideas[routine.nextIdeaIndex ?? 0]
  const state = routine.scheduleError ? 'Needs attention' : routine.schedule.enabled ? 'Scheduled' : 'Manual runs'

  function toggleFullscreen() {
    const canvas = document.getElementById(`routine-canvas-${routine.id}`)
    if (!canvas) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void canvas.requestFullscreen()
  }
  function submitPrompt(event: FormEvent) {
    event.preventDefault()
    const text = videoPrompt.trim()
    if (!text || !onRunPrompt) return
    void onRunPrompt(text)
    setVideoPrompt('')
  }

  return <section className="routine-workspace">
    <aside className="routine-list-sidebar" aria-label="Routine selection">{routines.map(item => <button key={item.id} className={item.id === routine.id ? 'routine-list-selected' : ''} onClick={() => onSelectRoutine(item.id)}><b>{item.name}</b><small>{item.schedule.enabled ? 'Scheduled' : 'Manual runs'}</small></button>)}<button className="routine-list-add" onClick={onEdit}>+ Edit selected</button></aside>
    <div className="routine-workspace-main">
      <header className="routine-workspace-heading"><div><span className="eyebrow">ROUTINE WORKSPACE · {state.toUpperCase()}</span><h2>{routine.name}</h2><p>{routine.channel ?? 'Local channel'} · {styleName ?? 'Style unavailable'} · {routine.format} · {routine.durationSeconds}s · {routine.review}</p></div><button className="quiet-button" onClick={onEdit}>Edit setup</button></header>
      <div id={`routine-canvas-${routine.id}`} className="routine-room-layout">
        <section className="routine-room-canvas" aria-label="Production agent canvas">
          <div className="routine-canvas-toolbar"><span><i/> PRODUCTION SPACES · {spaces.length}</span><div><button type="button" onClick={() => setZoom(value => Math.max(.7, Math.round((value - .1) * 10) / 10))} aria-label="Zoom out">−</button><output>{Math.round(zoom * 100)}%</output><button type="button" onClick={() => setZoom(value => Math.min(1.4, Math.round((value + .1) * 10) / 10))} aria-label="Zoom in">+</button><button type="button" onClick={toggleFullscreen} aria-label="Toggle fullscreen">⛶</button></div></div>
          <div className="routine-canvas-viewport"><div className="routine-canvas-grid" style={{ transform: `scale(${zoom})` }}>{spaces.map((space, spaceIndex) => <section className="routine-space-room" key={space.id}><header><span>{String(spaceIndex + 1).padStart(2, '0')}</span><b>{space.name}</b><small>{routineAgents.length} agents</small></header><div className="routine-agent-grid">{routineAgents.map((agent, agentIndex) => <button type="button" key={agent.id} className={selectedAgentId === agent.id ? 'routine-agent-node agent-node-selected' : 'routine-agent-node'} onClick={() => setSelectedAgentId(agent.id)} aria-pressed={selectedAgentId === agent.id}><span className="agent-node-number">{agentIndex + 1}</span><i className={`agent-node-light agent-${agent.id}`}/><b>{agent.shortName}</b><small>{space.agent_instructions[agent.id] ? 'Has instructions' : 'Default instructions'}</small></button>)}</div><div className="routine-space-exits"><span>Input <b>Idea</b></span><i aria-hidden="true">→</i><span>Output <b>Video</b></span></div></section>)}</div></div>
          <div className="routine-agent-strip" aria-label="Select production agent">{routineAgents.map((agent, index) => <button key={agent.id} type="button" className={selectedAgentId === agent.id ? 'routine-agent-strip-selected' : ''} onClick={() => setSelectedAgentId(agent.id)}><span>{index + 1}</span>{agent.shortName}</button>)}</div>
        </section>
        <aside className="routine-live-panel"><div className="routine-live-title"><span className="eyebrow">MAKE A VIDEO NOW</span><h3>{routine.name}</h3></div><form onSubmit={submitPrompt}><label htmlFor="routine-live-prompt">What do you want?</label><textarea id="routine-live-prompt" value={videoPrompt} onChange={event => setVideoPrompt(event.target.value)} maxLength={12000} rows={4} placeholder="Describe an idea or say how to make the video…"/><div className="routine-prompt-context"><span>Style · {styleName ?? 'Unavailable'}</span><span>{routine.format} · {routine.durationSeconds}s</span></div><button className="primary-button" disabled={!onRunPrompt || !videoPrompt.trim()} type="submit">Make a video <span aria-hidden="true">→</span></button><small className="routine-provider-hint">Starts this local agent workflow; it does not upload to YouTube.</small></form>
          <section className="routine-live-schedule"><span className="eyebrow">RUN ON ITS OWN</span><div className="routine-live-status"><i className={routine.schedule.enabled ? 'live-status-on' : ''}/><b>{routine.schedule.enabled ? 'On' : 'Off'}</b><button type="button" className="text-link" onClick={onEdit}>Settings →</button></div><p>{scheduleSummary(routine.schedule)}</p><small>{routine.scheduleError ? routine.scheduleError : `Next idea: ${nextIdea ?? 'Idea queue is empty'}`}</small><small>Runs while CubeRize is open · missed schedules catch up once at next start.</small></section>
          <section className="routine-selected-agent"><span className="eyebrow">SELECTED AGENT · {selectedAgent.name.toUpperCase()}</span><p>{selectedAgent.description}</p>{selectedInstruction.length ? selectedInstruction.map(item => <div key={item.space}><b>{item.space}</b><p>{item.instruction}</p></div>) : <small>No custom instructions. The agent uses its default production handoff.</small>}</section>
          <div className="routine-live-counts"><span>VIDEOS <b>{runVideos.length}</b></span><span>IDEAS <b>{routine.ideas.length}</b></span><span>SPACES <b>{spaces.length}</b></span></div>
        </aside>
      </div>
      <div className="routine-workspace-flow" aria-label="Routine flow"><div><small>01 · IDEA SOURCE</small><b>My idea list · {routine.ideas.length} ideas</b></div><span aria-hidden="true">→</span><div><small>02 · VIDEO STYLE</small><b>{styleName ?? 'Choose a saved style'}</b></div><span aria-hidden="true">→</span><div><small>03 · OUTPUT</small><b>{routine.format} video · {routine.durationSeconds}s</b></div></div>
      <div className="routine-workspace-content"><section><h3>Idea queue</h3>{routine.ideas.length ? <><ul className="routine-ideas">{routine.ideas.slice(0, 5).map((idea, index) => <li key={`${index}-${idea}`}><span>{String(index + 1).padStart(2, '0')}</span>{idea}</li>)}</ul><p className="routine-workspace-empty">{nextIdea ? `Next idea: “${nextIdea}”` : 'The idea list is empty. Add ideas in Edit setup to resume.'}</p></> : <p className="routine-workspace-empty">Add ideas in Edit setup. One idea is used for each generated video; automatic idea generation is not connected.</p>}</section>
        <section className="routine-workspace-schedule"><h3>Run on its own</h3><p>{scheduleSummary(routine.schedule)}</p>{routine.scheduleError && <p className="routine-runtime-error" role="alert">{routine.scheduleError}</p>}<p>Last run: <b>{formatDate(routine.lastRunAt)}</b></p><small>Scheduled runs need the app open. A missed schedule creates one catch-up video at the next app start. File ingestion and Channel Manager picks are not connected.</small></section></div>
      <div className="routine-workspace-actions"><p>Editing the style changes future routine videos. Existing videos keep their saved skill snapshot.</p><button className="primary-button" onClick={onRun} disabled={!routine.ideas.length && !routine.prompt}>Run next idea <span aria-hidden="true">→</span></button></div>
      <section className="routine-recent-runs"><h3>Recent videos from this routine</h3>{runVideos.length ? runVideos.map(video => <button key={video.id} onClick={() => onVideo(video.id)}><b>{video.title}</b><span>{video.created} · {video.status}</span></button>) : <p className="routine-workspace-empty">No videos yet. The first video appears here after a manual or scheduled run.</p>}</section>
    </div>
  </section>
}

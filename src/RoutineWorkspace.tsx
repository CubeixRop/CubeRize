import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import type { WorkflowRun } from './api'
import { routineAgents, scheduleSummary, type RoutineAgentId, type RoutineSchedule, type RoutineSpace } from './routineTypes'
import RoutineOffice from './RoutineOffice'
import { officeRoomLabels } from './officeRoomLabels'
import codexMark from './assets/codex-mark.png'
import Icon from './Icons'
import './RoutineWorkspace.css'

type RoutineView = { id: string; name: string; channel?: string; styleId: string; format: 'Short' | 'Long'; review: string; prompt: string; durationSeconds: number; ideas: string[]; schedule: RoutineSchedule; spaces?: RoutineSpace[]; scheduleError?: string | null; nextIdeaIndex?: number; lastRunAt?: string | null }
type VideoItem = { id: string; title: string; created: string; status: string; routineId?: string | null }
type Props = { routine: RoutineView; routines: RoutineView[]; styleName?: string; videos: VideoItem[]; runs?: WorkflowRun[]; agentConnected?: boolean; agentModel?: string; onEdit: () => void; onRun: () => void; onRunPrompt?: (prompt: string) => void | Promise<void>; onVideo: (videoId: string) => void; onSelectRoutine: (id: string) => void; onNewRoutine?: () => void }

function WorkspaceIcon({ name }: { name: 'play' | 'settings' | 'youtube' | 'expand' | 'collapse' | 'arrow' | 'chevron' | 'check' | 'cpu' }) {
  return <Icon name={name === 'chevron' ? 'down' : name === 'settings' ? 'sliders' : name} className="rw-icon" />
}

function formatDate(value?: string | null) {
  if (!value) return 'Not run yet'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function stageLabel(state?: string) {
  if (state === 'complete') return 'Done'
  if (state === 'running') return 'Working'
  if (state === 'waiting_review') return 'Review'
  if (state === 'waiting_agent') return 'Your turn'
  if (state === 'failed') return 'Failed'
  if (state === 'stopped') return 'Stopped'
  if (state === 'queued') return 'Queued'
  return 'Ready'
}

export default function RoutineWorkspace({ routine, routines, styleName, videos, runs = [], agentConnected = false, agentModel, onEdit, onRun, onRunPrompt, onVideo, onSelectRoutine, onNewRoutine }: Props) {
  const [zoom, setZoom] = useState(1)
  const [selectedAgentId, setSelectedAgentId] = useState<RoutineAgentId>('script')
  const [selectedSpaceId, setSelectedSpaceId] = useState(routine.spaces?.[0]?.id ?? 'production')
  const [videoPrompt, setVideoPrompt] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [promptError, setPromptError] = useState('')
  const [canvasError, setCanvasError] = useState('')
  const [fullscreen, setFullscreen] = useState(false)
  const workspaceRef = useRef<HTMLElement>(null)
  const promptId = useId()
  const spaces = routine.spaces?.length ? routine.spaces : [{ id: 'production', name: 'Production', agent_instructions: {} } satisfies RoutineSpace]
  const selectedSpace = spaces.find(space => space.id === selectedSpaceId) ?? spaces[0]
  const selectedAgent = routineAgents.find(agent => agent.id === selectedAgentId) ?? routineAgents[0]
  const selectedInstruction = selectedSpace.agent_instructions[selectedAgent.id]
  const routineVideos = useMemo(() => videos.filter(video => video.routineId === routine.id), [videos, routine.id])
  const routineRuns = useMemo(() => {
    const ids = new Set(routineVideos.map(video => video.id))
    return runs.filter(run => ids.has(run.video_id))
  }, [runs, routineVideos])
  const currentRun = routineRuns.find(run => !['complete', 'failed', 'stopped'].includes(run.state)) ?? routineRuns[0]
  const waitingRuns = routineRuns.filter(run => ['waiting_review', 'waiting_agent'].includes(run.state))
  const stageStates = Object.fromEntries(currentRun?.stages.map(stage => [stage.id, stage.state]) ?? []) as Partial<Record<RoutineAgentId, string>>
  const codexAgentIds = currentRun?.agent_mode === 'assistant' ? currentRun.stages.filter(stage => ['script', 'storyboard', 'visuals'].includes(stage.id) && stage.assistant_identity === 'codex').map(stage => stage.id) : []
  const nextIdea = routine.ideas[routine.nextIdeaIndex ?? 0]
  const runIsActive = currentRun && !['complete', 'failed', 'stopped'].includes(currentRun.state)

  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === workspaceRef.current)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])

  async function toggleFullscreen() {
    setCanvasError('')
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (workspaceRef.current?.requestFullscreen) await workspaceRef.current.requestFullscreen()
      else setCanvasError('Fullscreen is unavailable in this window.')
    } catch {
      setCanvasError('Fullscreen is unavailable in this window. You can still zoom the office.')
    }
  }

  async function submitPrompt(event: FormEvent) {
    event.preventDefault()
    const text = videoPrompt.trim()
    if (!text || !onRunPrompt || submitting) return
    setSubmitting(true)
    setPromptError('')
    try {
      await onRunPrompt(text)
      setVideoPrompt('')
    } catch (error) {
      setPromptError(error instanceof Error ? error.message : 'The video could not start. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return <section ref={workspaceRef} id={`routine-canvas-${routine.id}`} className="routine-workspace routine-workspace-root routine-office-workspace" aria-label={`${routine.name} routine workspace`}>
    <section className="rw-studio" aria-label="Production office">
      <header className="rw-topbar">
        <div className="rw-routine-picker"><span className="rw-routine-marker" aria-hidden="true" /><select aria-label="Select routine" value={routine.id} onChange={event => onSelectRoutine(event.target.value)}>{routines.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select><WorkspaceIcon name="chevron" /></div>
        {onNewRoutine && <button className="rw-add-routine" type="button" onClick={onNewRoutine} aria-label="Create a routine" title="Create a routine">+</button>}
        <span className="rw-youtube-status" title="YouTube is not connected. Videos are saved locally."><WorkspaceIcon name="youtube" /><span>YouTube not linked</span></span>
        <div className="rw-top-actions"><button type="button" className="rw-setup-button" onClick={onEdit} aria-label="Set up routine" title="Set up routine"><WorkspaceIcon name="settings" /><span>Set up</span></button><button type="button" className="rw-make-button" onClick={onRun} title={nextIdea ? `Run next idea: ${nextIdea}` : 'Start a video using the saved routine direction'}><WorkspaceIcon name="play" /><span>Make a video</span></button></div>
      </header>

      <div className="rw-floor-bar"><div className="rw-floor-choice"><span className="rw-floor-glyph" aria-hidden="true">⌑</span>{spaces.length > 1 ? <><select aria-label="Select production space" value={selectedSpace.id} onChange={event => setSelectedSpaceId(event.target.value)}>{spaces.map(space => <option value={space.id} key={space.id}>{space.name}</option>)}</select><WorkspaceIcon name="chevron" /></> : <span>{selectedSpace.name}</span>}<small>{spaces.length > 1 ? `${spaces.indexOf(selectedSpace) + 1} / ${spaces.length}` : '6 agents'}</small></div><span className="rw-office-hint">Select a room to inspect its agent</span></div>

      <div className="rw-office-viewport">
        <div className="rw-office-scene" style={{ transform: `scale(${zoom})` }}>
          <RoutineOffice selectedAgentId={selectedAgentId} stageStates={stageStates} codexAgentIds={codexAgentIds} />
          <div className="rw-room-labels" aria-label="Select an agent room">{officeRoomLabels.map(room => {
            const index = routineAgents.findIndex(agent => agent.id === room.id)
            const agent = routineAgents[index]
            return <button type="button" key={room.id} style={{ left: `${room.x}%`, top: `${room.y}%` }} className={`rw-room-label${selectedAgentId === agent.id ? ' rw-room-selected' : ''}`} aria-pressed={selectedAgentId === agent.id} onClick={() => setSelectedAgentId(agent.id)} title={`${agent.name}${codexAgentIds.includes(agent.id) ? ' · Codex' : ''} · ${stageLabel(stageStates[agent.id])}`}><span className="rw-room-number">{index + 1}</span><b>{agent.shortName}</b>{codexAgentIds.includes(agent.id) && <span className="rw-codex-brand"><img src={codexMark} alt="" />Codex</span>}{stageStates[agent.id] === 'running' && <span className="rw-room-working">Working</span>}</button>
          })}</div>
        </div>
      </div>

      <footer className="rw-canvas-footer">
        <div className="rw-zoom-controls" aria-label="Office view controls"><button type="button" onClick={() => setZoom(value => Math.max(.6, Math.round((value - .1) * 10) / 10))} disabled={zoom <= .6} aria-label="Zoom out">−</button><button type="button" className="rw-zoom-reset" onClick={() => setZoom(1)} title="Reset zoom" aria-label={`Reset zoom, currently ${Math.round(zoom * 100)} percent`}>{Math.round(zoom * 100)}%</button><button type="button" onClick={() => setZoom(value => Math.min(1.5, Math.round((value + .1) * 10) / 10))} disabled={zoom >= 1.5} aria-label="Zoom in">+</button><button type="button" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}><WorkspaceIcon name={fullscreen ? 'collapse' : 'expand'} /></button></div>
        <nav className="rw-production-path" aria-label="Numbered agent tasks">{routineAgents.map((agent, index) => <button type="button" key={agent.id} className={selectedAgentId === agent.id ? 'rw-path-selected' : ''} aria-pressed={selectedAgentId === agent.id} onClick={() => setSelectedAgentId(agent.id)} title={`${agent.name} · ${stageLabel(stageStates[agent.id])}`}><span>{index + 1}</span>{agent.shortName}{index !== routineAgents.length - 1 && <i aria-hidden="true">→</i>}</button>)}</nav>
      </footer>
      {canvasError && <p className="rw-canvas-error" role="status">{canvasError}</p>}
    </section>

    <aside className="rw-inspector" aria-label="Routine controls and activity">
      <form className="rw-prompt-composer" onSubmit={event => void submitPrompt(event)}>
        <div className="rw-section-heading"><label htmlFor={promptId}>Make a video now</label><span>your direction</span></div>
        <div className="rw-prompt-field"><span aria-hidden="true">›</span><textarea id={promptId} value={videoPrompt} onChange={event => setVideoPrompt(event.target.value)} maxLength={12000} rows={3} placeholder="What do you want? Say the idea, the angle, the story. Your routine takes it from here." /></div>
        {agentConnected && <div className="rw-model-line"><WorkspaceIcon name="cpu" /><span>{agentModel || 'Connected agent'}</span><span className="rw-model-state rw-model-connected">Connected</span></div>}
        <div className="rw-prompt-bottom"><span className="rw-style-context" title={`${styleName ?? 'Style unavailable'} · ${routine.format} · ${routine.durationSeconds}s`}>{styleName ?? 'Style unavailable'}<small>{routine.format} · {routine.durationSeconds}s</small></span><button type="submit" className="rw-submit-button" disabled={!onRunPrompt || !videoPrompt.trim() || submitting}>{submitting ? 'Starting…' : 'Make video'}<WorkspaceIcon name="arrow" /></button></div>
        {promptError && <p className="rw-inline-error" role="alert">{promptError}</p>}
      </form>

      <section className="rw-panel-section rw-schedule-section">
        <div className="rw-section-heading"><h3>Run on its own</h3></div>
        <div className="rw-schedule-status"><span className={`rw-schedule-switch${routine.schedule.enabled ? ' rw-schedule-on' : ''}`} aria-hidden="true"><i /></span><b>{routine.schedule.enabled ? 'On' : 'Off'}</b><button className="rw-small-button" type="button" onClick={onEdit}>Settings</button></div>
        <p className="rw-next-run"><WorkspaceIcon name="play" />{routine.schedule.enabled ? scheduleSummary(routine.schedule) : 'Start a video whenever you have an idea.'}</p>
        {routine.schedule.enabled && <p className="rw-panel-note">Runs while CubeRize is open. Missed schedules catch up once at the next start.</p>}
        {routine.scheduleError && <p className="rw-inline-error" role="alert">{routine.scheduleError}</p>}
      </section>

      <section className="rw-panel-section">
        <div className="rw-section-heading"><h3>Run</h3>{currentRun && <span className={`rw-run-state rw-state-${currentRun.state}`}>{currentRun.state === 'waiting_review' ? 'Awaiting approval' : stageLabel(currentRun.state)}</span>}</div>
        {currentRun ? <button type="button" className="rw-run-link" onClick={() => onVideo(currentRun.video_id)}><span>{routineVideos.find(video => video.id === currentRun.video_id)?.title ?? currentRun.title}</span><WorkspaceIcon name="arrow" /></button> : <p className="rw-empty-line">No run yet. Give your agents an idea above.</p>}
        {runIsActive && <p className="rw-panel-note">{currentRun.stages.filter(stage => stage.state === 'complete').length} of {currentRun.stages.length} stages complete</p>}
      </section>

      <section className="rw-panel-section">
        <div className="rw-section-heading"><h3>Waiting on you</h3><span>{waitingRuns.length}</span></div>
        {waitingRuns.length ? waitingRuns.map(run => {
          const title = routineVideos.find(video => video.id === run.video_id)?.title ?? run.title
          const waitingStage = run.stages.find(stage => stage.state === 'waiting_agent' || stage.state === 'waiting_review') ?? run.stages.filter(stage => stage.state === 'complete').at(-1)
          const stageName = routineAgents.find(agent => agent.id === waitingStage?.id)?.shortName ?? waitingStage?.id.replaceAll('_', ' ')
          const action = `${stageName ? `${stageName} · ` : ''}${run.state === 'waiting_review' ? 'needs approval' : 'handoff needed'}`
          return <button type="button" className="rw-waiting-link" key={run.id} onClick={() => onVideo(run.video_id)} aria-label={`${title} — ${action}`} title={`${title} — ${action}`}><span><b>{title}</b><small>{action}</small></span><WorkspaceIcon name="arrow" /></button>
        }) : <p className="rw-empty-line">Nothing. You're all caught up.</p>}
      </section>

      <section className="rw-panel-section">
        <div className="rw-section-heading"><h3>Videos</h3><span>{routineVideos.length}</span></div>
        {routineVideos.length ? <div className="rw-video-list">{routineVideos.slice(0, 3).map(video => <button type="button" key={video.id} onClick={() => onVideo(video.id)}><WorkspaceIcon name="play" /><span><b>{video.title}</b><small>{video.created} · {video.status.replaceAll('_', ' ')}</small></span><WorkspaceIcon name="arrow" /></button>)}</div> : <p className="rw-empty-line">No videos yet. Finished videos live here and in Videos.</p>}
      </section>

      <section className="rw-panel-section rw-spaces-section">
        <div className="rw-section-heading"><h3>Spaces</h3><span>{routineAgents.length} agents</span></div>
        {spaces.length > 1 && <label className="rw-inspector-space-picker"><span>Production space</span><select value={selectedSpace.id} onChange={event => setSelectedSpaceId(event.target.value)}>{spaces.map(space => <option value={space.id} key={space.id}>{space.name}</option>)}</select></label>}
        <div className="rw-agent-rows">{routineAgents.map((agent, index) => <button type="button" key={agent.id} className={selectedAgentId === agent.id ? 'rw-agent-row-selected' : ''} aria-pressed={selectedAgentId === agent.id} onClick={() => setSelectedAgentId(agent.id)}><span className="rw-agent-row-arrow" aria-hidden="true">{selectedAgentId === agent.id ? '▾' : '▸'}</span><span className="rw-agent-row-name">{agent.shortName}</span><span className={`rw-agent-meter rw-meter-${stageStates[agent.id] ?? 'idle'}`} aria-hidden="true"><i /></span><span className="rw-agent-row-state">{stageLabel(stageStates[agent.id])}</span><span className="rw-sr-only">, stage {index + 1}</span></button>)}</div>
        <div className="rw-agent-detail" aria-live="polite"><div><span className="rw-detail-number">{String(routineAgents.indexOf(selectedAgent) + 1).padStart(2, '0')}</span><h4>{selectedAgent.name}</h4><button type="button" className="rw-inline-edit" onClick={onEdit} title={`Edit ${selectedAgent.name} instructions`}>Edit</button></div>{codexAgentIds.includes(selectedAgent.id) && <span className="rw-codex-assignment"><img src={codexMark} alt="" />Codex<span>Assistant for this stage</span></span>}<p>{selectedAgent.description}</p><span className="rw-instruction-label">{selectedSpace.name} · saved instructions</span>{selectedInstruction?.trim() ? <p className="rw-saved-instruction">{selectedInstruction}</p> : <p className="rw-default-instruction">Default instructions. Add a direction in Set up to guide this agent.</p>}</div>
      </section>

      <details className="rw-routine-brief"><summary>Routine brief &amp; idea queue<span>{routine.ideas.length}</span></summary><div><p>{routine.prompt || 'No saved direction. Manual runs use the routine name when the idea queue is empty.'}</p><dl><div><dt>Style</dt><dd>{styleName ?? 'Unavailable'}</dd></div><div><dt>Output</dt><dd>{routine.format} · {routine.durationSeconds}s</dd></div><div><dt>Review</dt><dd>{routine.review}</dd></div><div><dt>Channel</dt><dd>{routine.channel || 'Local channel'}</dd></div><div><dt>Last run</dt><dd>{formatDate(routine.lastRunAt)}</dd></div></dl>{routine.ideas.length ? <ol>{routine.ideas.map((idea, index) => <li key={`${index}-${idea}`} className={index === (routine.nextIdeaIndex ?? 0) ? 'rw-next-idea' : ''}>{idea}{index === (routine.nextIdeaIndex ?? 0) && <small>Next</small>}</li>)}</ol> : <p>No ideas queued. Add ideas in Set up.</p>}<button type="button" className="rw-small-button" onClick={onRun}>{nextIdea ? 'Run next idea' : 'Run now'}<WorkspaceIcon name="play" /></button></div></details>
      <p className="rw-local-note">Videos are saved locally. YouTube publishing is not connected.</p>
    </aside>
  </section>
}

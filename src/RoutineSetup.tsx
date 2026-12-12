import { useEffect, useRef, useState, type FormEvent } from 'react'
import './RoutineSetup.css'
import { agentModeControls, automaticAgentMode, modeLabels } from './agentModes'
import type { AgentMode } from './api'
import { newRoutineSpace, routineAgents, routineDayNames, type RoutineAgentId, type RoutineSchedule, type RoutineSetupValues, type RoutineSpace } from './routineTypes'

type SetupStyle = { id: string; name: string; needsDefinition: boolean }
const steps = ['The channel', 'YouTube', 'Style', 'Run on its own', 'Spaces', 'Agents']

export default function RoutineSetup({ styles, initial, busy, onSave, onCancel, onAddStyle, addedStyleId, provider }: { provider?: unknown; styles: SetupStyle[]; initial?: Partial<RoutineSetupValues>; busy: boolean; onSave: (values: RoutineSetupValues) => Promise<void>; onCancel: () => void; onAddStyle: () => void; addedStyleId: string }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [channel, setChannel] = useState(initial?.channel ?? 'Main channel')
  const [styleId, setStyleId] = useState(initial?.style_id ?? styles.find(style => !style.needsDefinition)?.id ?? '')
  const [format, setFormat] = useState<'short' | 'long'>(initial?.video_format ?? 'short')
  const [duration, setDuration] = useState(initial?.duration_seconds ?? 30)
  const [prompt, setPrompt] = useState(initial?.prompt ?? '')
  const [review, setReview] = useState<RoutineSetupValues['review_mode']>(initial?.review_mode ?? 'key_stages')
  const [ideas, setIdeas] = useState((initial?.ideas ?? []).join('\n'))
  const [schedule, setSchedule] = useState<RoutineSchedule>(initial?.schedule ?? { enabled: false, days: [0, 1, 2, 3, 4], local_time: '09:00', per_day: 1, source: 'idea_list', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' })
  const [spaces, setSpaces] = useState<RoutineSpace[]>(() => initial?.spaces?.length ? initial.spaces.map(space => ({ ...space, agent_instructions: { ...space.agent_instructions } })) : [newRoutineSpace()])
  const [step, setStep] = useState(0)
  const [spaceIndex, setSpaceIndex] = useState(0)
  const [error, setError] = useState('')
  const maxDuration = format === 'short' ? 180 : 1800
  const ideaList = ideas.split('\n').map(idea => idea.trim()).filter(Boolean)
  const activeSpace = spaces[spaceIndex] ?? spaces[0]
  const previousAddedStyleId = useRef(addedStyleId)
  const controls = agentModeControls(provider)

  useEffect(() => {
    if (addedStyleId === previousAddedStyleId.current || !styles.some(style => style.id === addedStyleId)) return
    previousAddedStyleId.current = addedStyleId
    setStyleId(addedStyleId)
  }, [addedStyleId, styles])

  function toggleDay(day: number) {
    setSchedule(current => ({ ...current, days: current.days.includes(day) ? current.days.filter(value => value !== day) : [...current.days, day].sort((a, b) => a - b) }))
  }
  function updateSpace(id: string, update: Partial<RoutineSpace>) {
    setSpaces(current => current.map(space => space.id === id ? { ...space, ...update } : space))
  }
  function updateInstructions(agentId: RoutineAgentId, instructions: string) {
    if (!activeSpace) return
    updateSpace(activeSpace.id, { agent_instructions: { ...activeSpace.agent_instructions, [agentId]: instructions } })
  }
  function updateMode(agentId: 'script' | 'storyboard' | 'visuals', update: Partial<AgentMode>) {
    if (!activeSpace) return
    const modes = { ...activeSpace.agent_modes }
    modes[agentId] = { ...automaticAgentMode, ...modes[agentId], ...update }
    updateSpace(activeSpace.id, { agent_modes: modes })
  }
  function changeStep(next: number) { setError(''); setStep(next) }
  function validate(): boolean {
    if (!name.trim() || !channel.trim()) { setError('Add a routine name and a local channel label.'); setStep(0); return false }
    if (!styleId || !styles.some(style => style.id === styleId && !style.needsDefinition)) { setError('Choose a style with a saved skill.'); setStep(2); return false }
    if (!Number.isFinite(duration) || duration < 8 || duration > maxDuration) { setError(`Set a duration from 8 to ${maxDuration} seconds.`); setStep(2); return false }
    if (ideaList.length > 200) { setError('Keep the idea list to 200 ideas or fewer.'); setStep(3); return false }
    if (schedule.enabled && (!schedule.days.length || !schedule.local_time || !ideaList.length)) { setError('Choose at least one day, a local time, and add an idea to run on its own.'); setStep(3); return false }
    if (!ideaList.length && !prompt.trim()) { setError('Add an idea to the queue or shared direction for manual runs.'); setStep(3); return false }
    if (spaces.length < 1 || spaces.length > 8 || spaces.some(space => !space.name.trim())) { setError('Keep one to eight named spaces.'); setStep(4); return false }
    if (controls.configured) {
      for (const [index, space] of spaces.entries()) {
        for (const mode of Object.values(space.agent_modes ?? {})) {
          if (!mode || !controls.efforts.includes(mode.effort) || !controls.thinking.includes(mode.thinking) || !Number.isInteger(mode.budget_tokens) || mode.budget_tokens < 1024 || mode.budget_tokens > 16000 || (['disabled', 'between_tools'].includes(mode.thinking) && controls.thinkingRequiredAt.includes(mode.effort))) {
            setError('A saved agent mode is unavailable for the connected model. Choose supported options or Automatic.'); setStep(5); setSpaceIndex(index); return false
          }
        }
      }
    }
    return true
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (step < steps.length - 1) { changeStep(step + 1); return }
    if (spaceIndex < spaces.length - 1) { setSpaceIndex(spaceIndex + 1); return }
    if (!validate()) return
    setError('')
    await onSave({ name: name.trim(), channel: channel.trim(), style_id: styleId, video_format: format, duration_seconds: duration, prompt: prompt.trim(), review_mode: review, ideas: ideaList, schedule, spaces: spaces.map(space => ({ ...space, name: space.name.trim() })) })
  }

  return <form className="routine-setup" onSubmit={submit}>
    <ol className="routine-setup-steps" aria-label="Routine setup steps">{steps.map((label, index) => <li key={label}><button type="button" aria-current={step === index ? 'step' : undefined} className={step === index ? 'setup-step-current' : step > index ? 'setup-step-complete' : ''} onClick={() => changeStep(index)}><span>{step > index ? '✓' : index + 1}</span>{label}</button>{index < steps.length - 1 && <i aria-hidden="true">→</i>}</li>)}</ol>
    {error && <p className="routine-setup-error" role="alert">{error}</p>}
    <div className="routine-step-title"><span className="eyebrow">STEP {step + 1} OF {steps.length}</span><h3>{step === 5 ? `${activeSpace.name}: tell each agent how` : steps[step]}</h3><p>{[
      'Give this routine a name and choose how its videos are grouped.',
      'Keep finished videos in your local Videos library, ready to export.',
      'Choose the saved skill and video settings for future runs.',
      'Choose when to create videos and where their ideas come from.',
      'Organize agent instructions into named production spaces.',
      'Optional instructions guide this space’s agents on future videos.',
    ][step]}</p></div>
    {step === 0 && <section className="routine-setup-section" aria-label="The channel">
      <label>Routine name<input value={name} onChange={event => setName(event.target.value)} maxLength={120} placeholder="e.g. Daily history shorts" autoFocus/></label>
      <label>Channel label<input value={channel} onChange={event => setChannel(event.target.value)} maxLength={120} placeholder="Main channel"/><small>A label for sorting videos on this device.</small></label>
      <label>Shared direction<textarea value={prompt} onChange={event => setPrompt(event.target.value)} rows={4} maxLength={12000} placeholder="What should this routine make? Describe the audience, subject, or script to use…"/><small>Used with each idea. A manual run can use this direction on its own.</small></label>
    </section>}
    {step === 1 && <section className="routine-setup-section" aria-label="YouTube destination">
      <div className="youtube-connection-card"><span className="youtube-mark" aria-hidden="true">▶</span><div><b>YouTube is not connected</b><p>CubeRize creates videos in your local Videos library. Export a finished video and upload it using your YouTube account.</p><span className="routine-status-chip">Local export available</span></div></div>
      <div className="routine-schedule-note"><span aria-hidden="true">↗</span><p>Account linking, YouTube Studio access and automatic publishing are not available in this build. This step records the destination shown in the board without requesting account credentials.</p></div>
    </section>}
    {step === 2 && <section className="routine-setup-section" aria-label="Style and video settings">
      {styles.length ? <><label>Style<select value={styleId} onChange={event => setStyleId(event.target.value)}><option value="" disabled>Choose a saved style</option>{styles.map(style => <option key={style.id} value={style.id} disabled={style.needsDefinition}>{style.name}{style.needsDefinition ? ' · skill needed' : ''}</option>)}</select><small>Future videos use this style’s current saved skill.</small></label><button type="button" className="quiet-button" onClick={onAddStyle}>+ Add style</button></> : <div className="routine-schedule-note"><p>Add a style with saved skill instructions for this routine.</p><button type="button" className="quiet-button" onClick={onAddStyle}>Add style</button></div>}
      <div className="routine-form-row"><label>Format<select value={format} onChange={event => { const value = event.target.value as 'short' | 'long'; setFormat(value); setDuration(current => Math.min(current, value === 'short' ? 180 : 1800)) }}><option value="short">Short · 9:16</option><option value="long">Long · 16:9</option></select></label><label>Duration (seconds)<input type="number" min={8} max={maxDuration} value={duration} onChange={event => setDuration(Number(event.target.value))}/></label></div>
      <label>Review checkpoints<select value={review} onChange={event => setReview(event.target.value as RoutineSetupValues['review_mode'])}><option value="each_stage">Step by step</option><option value="key_stages">Key checkpoints</option><option value="hands_off">Run on its own</option></select><small>Scheduled videos use these same checkpoints.</small></label>
    </section>}
    {step === 3 && <section className="routine-setup-section" aria-label="Run on its own">
      <div className="routine-enabled-row"><div><b>Run on its own</b><small>Create videos while CubeRize is open.</small></div><div className="routine-on-off" aria-label="Automatic routine"><button type="button" aria-pressed={!schedule.enabled} className={!schedule.enabled ? 'routine-toggle-selected' : ''} onClick={() => setSchedule(current => ({ ...current, enabled: false }))}>Off</button><button type="button" aria-pressed={schedule.enabled} className={schedule.enabled ? 'routine-toggle-selected' : ''} onClick={() => setSchedule(current => ({ ...current, enabled: true }))}>On</button></div></div>
      <fieldset className="routine-days"><legend>Days</legend><div>{routineDayNames.map((day, index) => <button type="button" key={day} aria-pressed={schedule.days.includes(index)} className={schedule.days.includes(index) ? 'routine-day-selected' : ''} onClick={() => toggleDay(index)}>{day}</button>)}</div></fieldset>
      <div className="routine-form-row"><label>Local time<input type="time" value={schedule.local_time} onChange={event => setSchedule(current => ({ ...current, local_time: event.target.value }))}/><small>{schedule.timezone}</small></label><label>Per day<select value={schedule.per_day} onChange={event => setSchedule(current => ({ ...current, per_day: Number(event.target.value) as 1 | 2 | 3 }))}><option value={1}>1 video</option><option value={2}>2 videos</option><option value={3}>3 videos</option></select></label></div>
      <label>Idea source<select value="idea_list" aria-label="Idea source" onChange={() => undefined}><option value="idea_list">My idea list</option><option disabled>My recordings folder · not connected</option><option disabled>Channel Manager picks · not connected</option></select></label>
      <label>My idea list<textarea value={ideas} onChange={event => setIdeas(event.target.value)} rows={5} maxLength={50000} placeholder={'One idea per line\nWhy does the moon look larger near the horizon?\nThe story behind the first vending machine'}/><small>{ideaList.length}/200 ideas · one used for each video</small></label>
      <div className="routine-schedule-note"><span aria-hidden="true">◷</span><p>The schedule runs while the app is open. A missed schedule creates one catch-up video the next time it opens. Recording folders and automatic idea selection are not connected.</p></div>
    </section>}
    {step === 4 && <section className="routine-setup-section" aria-label="Production spaces">
      <p className="routine-space-explanation">Each space holds instructions for the six production agents. Multiple spaces contribute their instructions in the order shown.</p>
      <div className="routine-space-list">{spaces.map((space, index) => <div key={space.id}><span className="space-order">{String(index + 1).padStart(2, '0')}</span><label>Space name<input aria-label={`Space ${index + 1} name`} value={space.name} maxLength={100} onChange={event => updateSpace(space.id, { name: event.target.value })}/></label><span className="space-agent-count">6 agents</span><button type="button" className="space-remove" aria-label={`Remove ${space.name || `space ${index + 1}`}`} disabled={spaces.length === 1} onClick={() => { setSpaces(current => current.filter(item => item.id !== space.id)); setSpaceIndex(0) }}>×</button></div>)}</div>
      <button type="button" className="quiet-button add-production-space" disabled={spaces.length >= 8} onClick={() => setSpaces(current => [...current, newRoutineSpace(`Space ${current.length + 1}`)])}>+ Add a space</button>
    </section>}
    {step === 5 && <section className="routine-setup-section" aria-label={`Agent instructions for ${activeSpace.name}`}>
      <div className="space-pagination"><span>Space {spaceIndex + 1} of {spaces.length}</span><div>{spaces.map((space, index) => <button type="button" key={space.id} className={spaceIndex === index ? 'space-page-selected' : ''} aria-label={`Configure ${space.name}`} aria-pressed={spaceIndex === index} onClick={() => setSpaceIndex(index)}>{index + 1}</button>)}</div></div>
      <div className="routine-agent-mode-note"><b>{controls.configured ? `Model: ${controls.model}` : 'Assistant effort requests'}</b><p>{controls.configured ? 'Effort and thinking options follow the connected provider and model. Automatic keeps its default.' : 'Effort is a request for assistant runs. Codex or Claude controls its own runtime settings; CubeRize cannot force a host effort level. Offline runs do not use model effort.'} The last space with explicit mode settings supplies that agent’s mode.</p></div>
      <div className="routine-agent-instructions">{routineAgents.map(agent => {
        const modelAgent = agent.id === 'script' || agent.id === 'storyboard' || agent.id === 'visuals' ? agent.id : null
        const mode = modelAgent ? { ...automaticAgentMode, ...activeSpace.agent_modes?.[modelAgent] } : automaticAgentMode
        return <div className="routine-agent-config" key={agent.id}><span className="agent-instruction-label"><i className="agent-pixel-icon" aria-hidden="true"/><span><b>{agent.name}</b><small>{agent.description}</small></span></span><div className="routine-agent-config-fields">
          <label className="routine-agent-direction-label">Instructions<textarea value={activeSpace.agent_instructions[agent.id] ?? ''} maxLength={4000} rows={3} onChange={event => updateInstructions(agent.id, event.target.value)} placeholder={`Optional direction for ${agent.name.toLowerCase()}…`} aria-label={`${activeSpace.name} ${agent.name} instructions`}/></label>
          {modelAgent ? <div className="routine-agent-mode-controls"><label>{controls.configured ? 'Effort' : 'Requested effort'}<select aria-label={`${activeSpace.name} ${agent.name} effort`} value={mode.effort} onChange={event => updateMode(modelAgent, { effort: event.target.value as AgentMode['effort'] })}>{!controls.efforts.includes(mode.effort) && <option value={mode.effort}>{modeLabels[mode.effort]} · unavailable</option>}{controls.efforts.map(value => <option value={value} key={value}>{modeLabels[value]}</option>)}</select></label>
            {(controls.thinking.length > 1 || mode.thinking !== 'auto') && <label>Thinking<select aria-label={`${activeSpace.name} ${agent.name} thinking`} value={mode.thinking} onChange={event => updateMode(modelAgent, { thinking: event.target.value as AgentMode['thinking'] })}>{!controls.thinking.includes(mode.thinking) && <option value={mode.thinking}>{modeLabels[mode.thinking]} · unavailable</option>}{controls.thinking.map(value => <option value={value} key={value} disabled={['disabled', 'between_tools'].includes(value) && controls.thinkingRequiredAt.includes(mode.effort)}>{modeLabels[value]}</option>)}</select></label>}
            {mode.thinking === 'enabled' && <label>Thinking token budget<input type="number" min={1024} max={16000} step={1024} value={mode.budget_tokens} aria-label={`${activeSpace.name} ${agent.name} thinking budget`} onChange={event => updateMode(modelAgent, { budget_tokens: Number(event.target.value) })}/></label>}
          </div> : <small className="routine-local-agent-mode">Local tools · no model effort setting</small>}
        </div></div>
      })}</div>
    </section>}
    <div className="routine-setup-footer"><button type="button" className="quiet-button" onClick={() => step === 0 ? onCancel() : step === 5 && spaceIndex > 0 ? setSpaceIndex(spaceIndex - 1) : changeStep(step - 1)}>{step === 0 ? 'Cancel' : step === 5 && spaceIndex > 0 ? '‹ Previous space' : '‹ Back'}</button><button type="submit" className="primary-button" disabled={busy || (step === 5 && !styles.some(style => style.id === styleId && !style.needsDefinition))}>{busy ? 'Saving…' : step < 5 ? `${steps[step + 1]} →` : spaceIndex < spaces.length - 1 ? 'Next space →' : 'Save routine'}</button></div>
  </form>
}

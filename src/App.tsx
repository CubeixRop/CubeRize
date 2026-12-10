import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { api, type Bootstrap, type ReviewMode as ApiReviewMode, type Scene, type Skill as ApiSkill, type Stage, type Style as ApiStyle, type Video as ApiVideo, type WorkflowRun } from './api'
import './App.css'

type Screen = 'make' | 'references' | 'analyse' | 'agents' | 'videos' | 'styles' | 'routines' | 'editor'
type Format = 'Short' | 'Long'
type ReviewMode = 'Every step' | 'Key checkpoints' | 'Hands-off'
type VideoStatus = 'Building' | 'Ready' | 'Stopped' | 'Failed' | 'Waiting review'
type Skill = { id: string; name: string; body: string; description: string }
type Style = { id: string; name: string; skillId: string | null; visibility: 'Private' | 'Everyone'; owner: string; favorite: boolean; builtIn?: boolean; needsDefinition: boolean }
type Routine = { id: string; name: string; styleId: string; format: Format; review: ReviewMode; channel: string; prompt: string }
type Video = { id: string; title: string; styleName: string; skillSnapshot: string; format: Format; status: VideoStatus; channel: string; prompt: string; created: string; runId: string; duration: number; outputUrl: string | null; thumbnailUrl: string | null; scenes: Scene[] }
type AgentProviderStatus = { configured?: boolean; mode?: string; model?: string | null; setup_hint?: string }
type AgentDefinition = { id: string; name: string; summary: string; input: string; output: string; handoff: string; usesModel: boolean }

const reviewToApi: Record<ReviewMode, ApiReviewMode> = { 'Every step': 'each_stage', 'Key checkpoints': 'key_stages', 'Hands-off': 'hands_off' }
const reviewFromApi: Record<ApiReviewMode, ReviewMode> = { each_stage: 'Every step', key_stages: 'Key checkpoints', hands_off: 'Hands-off' }
const formatFromApi = (value: 'short' | 'long'): Format => value === 'short' ? 'Short' : 'Long'
const statusFromApi = (value: ApiVideo['status']): VideoStatus => ({ building: 'Building', ready: 'Ready', stopped: 'Stopped', failed: 'Failed', waiting_review: 'Waiting review' })[value] as VideoStatus
const mapSkill = (skill: ApiSkill): Skill => ({ id: skill.id, name: skill.name, body: skill.instructions, description: skill.description })
const mapStyle = (style: ApiStyle): Style => ({ id: style.id, name: style.name, skillId: style.skill_id, visibility: style.visibility === 'everyone' ? 'Everyone' : 'Private', owner: style.owner_id === 'local-user' ? 'You' : style.owner_id, favorite: style.favorite, builtIn: style.needs_definition, needsDefinition: style.needs_definition })
const mapVideo = (video: ApiVideo): Video => ({ id: video.id, title: video.title, styleName: video.style_name_snapshot, skillSnapshot: video.skill_instructions_snapshot, format: formatFromApi(video.video_format), status: statusFromApi(video.status), channel: video.channel, prompt: video.prompt, created: new Date(video.created_at).toLocaleString(), runId: video.run_id, duration: video.duration_seconds, outputUrl: video.output_url, thumbnailUrl: video.thumbnail_url, scenes: video.scenes ?? [] })
const mapRun = (run: WorkflowRun) => run
const providerFromCapabilities = (capabilities?: Bootstrap['capabilities']): AgentProviderStatus => {
  const provider = capabilities?.agent_provider
  return provider && typeof provider === 'object' ? provider as AgentProviderStatus : {}
}
const agentRoles: AgentDefinition[] = [
  { id: 'script', name: 'Script Writer', summary: 'Turns the brief into narration.', input: 'Video brief, title, format, duration, and saved style skill.', output: 'Narration text. Offline mode carries forward the supplied brief.', handoff: 'Narration → Storyboard and Audio Prep', usesModel: true },
  { id: 'storyboard', name: 'Storyboard', summary: 'Divides narration into timed scenes.', input: 'Narration, target duration, and saved style skill.', output: 'Ordered scenes with narration, visual prompts, and duration.', handoff: 'Scene plan → Visual Director', usesModel: true },
  { id: 'visuals', name: 'Visual Director', summary: 'Prepares a visual direction for each scene.', input: 'Storyboard scenes and saved style skill.', output: 'A scene list with visual descriptions for the local illustrator.', handoff: 'Visual scene plan → Audio Prep and renderer', usesModel: true },
  { id: 'audio', name: 'Audio Prep', summary: 'Passes narration to the audio renderer.', input: 'Narration from Script Writer; system speech support when available.', output: 'Narration handoff for optional system text-to-speech during rendering.', handoff: 'Narration and scene plan → Assembly', usesModel: false },
  { id: 'assembly', name: 'Assembly', summary: 'Renders the video and its thumbnail.', input: 'Visual scene plan, narration, and available local media tools.', output: 'H.264/AAC MP4, poster thumbnail, and media metadata.', handoff: 'MP4 and thumbnail → Quality Check', usesModel: false },
  { id: 'qa', name: 'Quality Check', summary: 'Checks the rendered output exists and is non-empty.', input: 'Rendered MP4 from Assembly.', output: 'Pass/fail result and basic file checks.', handoff: 'Passed output → Video Library', usesModel: false },
]

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const }
  const paths: Record<string, ReactNode> = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,
    film: <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 9 5 3-5 3zM7 4v3M17 4v3M7 17v3M17 17v3"/></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
    repeat: <><path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    down: <path d="m7 10 5 5 5-5"/>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>,
    spark: <><path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.2 1-1.2 2.1-1.5-.5a8 8 0 0 1-1.8 1L16 20h-2.4l-.3-1.3a8 8 0 0 1-2-.1L10 20l-2.1-1.2.5-1.5a8 8 0 0 1-1-1.8L6 15l.1-2.4 1.3-.3a8 8 0 0 1 .1-2L6 9l1.2-2.1 1.5.5a8 8 0 0 1 1.8-1L11 5h2.4l.3 1.3a8 8 0 0 1 2 .1L17 5l2.1 1.2-.5 1.5a8 8 0 0 1 1 1.8L21 10l-.1 2.4-1.3.3a8 8 0 0 1-.2 2.3Z"/></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 17a2.5 2.5 0 0 1 2.5-2.5H20M8 7h8"/></>,
    upload: <><path d="M12 16V4m-4 4 4-4 4 4"/><path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/></>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    pause: <><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    link: <><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></>,
    edit: <><path d="m16 4 4 4L8 20H4v-4L16 4Z"/><path d="m14 6 4 4"/></>,
  }
  return <svg {...common}>{paths[name] ?? paths.spark}</svg>
}

function App() {
  const [screen, setScreen] = useState<Screen>('make')
  const [catalog, setCatalog] = useState<Bootstrap | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [runs, setRuns] = useState<WorkflowRun[]>([])
  const [selectedRun, setSelectedRun] = useState<WorkflowRun | null>(null)
  const [selectedStageId, setSelectedStageId] = useState('')
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState<'new-style' | 'update-style' | 'new-routine' | 'export' | null>(null)
  const [activeStyleId, setActiveStyleId] = useState('')
  const [format, setFormat] = useState<Format>('Short')
  const [review, setReview] = useState<ReviewMode>('Key checkpoints')
  const [prompt, setPrompt] = useState('')
  const [duration, setDuration] = useState(30)
  const [selectedStyleId, setSelectedStyleId] = useState('')
  const [styleQuery, setStyleQuery] = useState('')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [videoTab, setVideoTab] = useState<'All' | 'Building' | 'Done'>('All')
  const [videoSearch, setVideoSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState('All channels')
  const [styleFilter, setStyleFilter] = useState('All styles')
  const [editorVideoId, setEditorVideoId] = useState('')
  const [sceneDraftsByVideo, setSceneDraftsByVideo] = useState<Record<string, Scene[]>>({})
  const [agentPanel, setAgentPanel] = useState(true)

  const skills = useMemo<Skill[]>(() => catalog?.skills.map(mapSkill) ?? [], [catalog])
  const styles = useMemo<Style[]>(() => catalog?.styles.map(mapStyle) ?? [], [catalog])
  const routines = useMemo<Routine[]>(() => catalog?.routines.map(routine => ({ id: routine.id, name: routine.name, styleId: routine.style_id, format: formatFromApi(routine.video_format), review: reviewFromApi[routine.review_mode], channel: 'Main channel', prompt: routine.prompt })) ?? [], [catalog])
  const videos = useMemo<Video[]>(() => catalog?.videos.map(mapVideo) ?? [], [catalog])
  const agentProvider = providerFromCapabilities(catalog?.capabilities)
  const refresh = useCallback(async (initial = false) => {
    try {
      const result = await api.bootstrap()
      setCatalog(result)
      setRuns(result.runs.map(mapRun))
      setSelectedRun(current => current ? result.runs.find(run => run.id === current.id) ?? current : null)
      setLoadError('')
      if (initial) {
        const readyStyle = result.styles.find(style => !style.needs_definition)
        if (readyStyle) setActiveStyleId(current => current || readyStyle.id)
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to connect to CubeRize.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const request = window.setTimeout(() => { void refresh(true) }, 0)
    return () => window.clearTimeout(request)
  }, [refresh])
  useEffect(() => {
    if (!runs.some(run => run.state === 'queued' || run.state === 'running' || run.state === 'waiting_review')) return
    const timer = window.setInterval(() => { void refresh() }, 1250)
    return () => window.clearInterval(timer)
  }, [runs, refresh])
  const activeStyle = styles.find(item => item.id === activeStyleId) ?? styles[0]
  const activeSkill = activeStyle?.skillId ? skills.find(skill => skill.id === activeStyle.skillId) : undefined
  const filteredStyles = useMemo(() => styles.filter(item => item.name.toLowerCase().includes(styleQuery.toLowerCase()) && (!onlyFavorites || item.favorite)), [styles, styleQuery, onlyFavorites])
  const filteredVideos = useMemo(() => videos.filter(video => {
    const tabMatch = videoTab === 'All' || (videoTab === 'Building' ? video.status === 'Building' || video.status === 'Waiting review' : video.status === 'Ready')
    return tabMatch && (channelFilter === 'All channels' || video.channel === channelFilter) && (styleFilter === 'All styles' || video.styleName === styleFilter) && video.title.toLowerCase().includes(videoSearch.toLowerCase())
  }), [videos, videoTab, channelFilter, styleFilter, videoSearch])
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 3200) }

  async function startProduction(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!prompt.trim() || !activeStyle) { notify('Add narration text and choose a style to start.'); return }
    if (activeStyle.needsDefinition || !activeStyle.skillId) { notify('Choose a style with a saved skill or add a skill first.'); return }
    setBusy(true)
    try {
      const run = await api.createRun({ title: prompt.trim().slice(0, 54), prompt: prompt.trim(), style_id: activeStyle.id, video_format: format.toLowerCase() as 'short' | 'long', review_mode: reviewToApi[review], duration_seconds: duration })
      setRuns(current => [run, ...current.filter(item => item.id !== run.id)])
      setSelectedRun(run)
      setEditorVideoId(run.video_id)
      setScreen('editor')
      setPrompt('')
      void refresh()
      notify('Video workflow started on this device.')
    } catch (error) { notify(error instanceof Error ? error.message : 'Could not start the video workflow.') }
    finally { setBusy(false) }
  }

  async function stopProduction(videoOrRunId: string) {
    const video = videos.find(item => item.id === videoOrRunId)
    const runId = video?.runId ?? videoOrRunId
    try {
      const run = await api.stopRun(runId)
      setSelectedRun(run)
      setRuns(current => current.map(item => item.id === run.id ? run : item))
      void refresh()
      notify('Video workflow stopped.')
    } catch (error) { notify(error instanceof Error ? error.message : 'Could not stop this workflow.') }
  }

  async function saveNewStyle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const skillName = String(form.get('skillName') ?? '').trim()
    const body = String(form.get('body') ?? '').trim()
    if (!name || !skillName || !body) return
    setBusy(true)
    try {
      const skill = await api.createSkill({ name: skillName, instructions: body, description: '' })
      const style = await api.createStyle({ name, skill_id: skill.id, visibility: form.get('visibility') === 'Everyone' ? 'everyone' : 'private' })
      setActiveStyleId(style.id)
      setModal(null)
      await refresh()
      notify(`“${name}” saved as a style.`)
    } catch (error) { notify(error instanceof Error ? error.message : 'Could not save this style.') }
    finally { setBusy(false) }
  }

  async function updateStyle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const replacement = String(form.get('replacement') ?? '')
    const style = styles.find(item => item.id === selectedStyleId)
    if (!style || !replacement || replacement === style.skillId || style.owner !== 'You') return
    const skill = skills.find(item => item.id === replacement)
    if (!skill) return
    setBusy(true)
    try {
      await api.updateStyleSkill(style.id, replacement)
      setModal(null)
      await refresh()
      notify(`Style updated to ${skill.name}. Future routine runs use it; existing videos stay unchanged.`)
    } catch (error) { notify(error instanceof Error ? error.message : 'Could not replace the skill.') }
    finally { setBusy(false) }
  }

  async function createRoutine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const styleId = String(form.get('style') ?? '')
    if (!name || !styleId) return
    const style = styles.find(item => item.id === styleId)
    if (!style || style.needsDefinition) { notify('Choose a style with a saved skill.'); return }
    setBusy(true)
    try {
      await api.createRoutine({ name, style_id: styleId, video_format: form.get('format') === 'Long' ? 'long' : 'short', prompt: String(form.get('prompt') ?? ''), review_mode: reviewToApi[(form.get('review') as ReviewMode) || 'Key checkpoints'] })
      setModal(null); await refresh(); notify('Routine saved.')
    } catch (error) { notify(error instanceof Error ? error.message : 'Could not save this routine.') }
    finally { setBusy(false) }
  }

  async function toggleFavorite(id: string) {
    const style = styles.find(item => item.id === id)
    if (!style) return
    try { await api.patchStyle(id, { favorite: !style.favorite }); await refresh() }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not update favorite.') }
  }
  function openUpdate(style: Style) { setSelectedStyleId(style.id); setModal('update-style') }
  const editorVideo = videos.find(video => video.id === editorVideoId)
  const sceneDrafts = editorVideo ? sceneDraftsByVideo[editorVideo.id] ?? editorVideo.scenes : []
  function updateSceneDrafts(update: Scene[] | ((current: Scene[]) => Scene[])) {
    if (!editorVideo) return
    setSceneDraftsByVideo(current => {
      const currentScenes = current[editorVideo.id] ?? editorVideo.scenes
      const scenes = typeof update === 'function' ? update(currentScenes) : update
      return { ...current, [editorVideo.id]: scenes }
    })
  }
  const editorRun = editorVideo ? runs.find(run => run.id === editorVideo.runId) : selectedRun

  async function openRoutine(routine: Routine) {
    const style = styles.find(item => item.id === routine.styleId)
    if (!style || style.needsDefinition) { notify('This routine’s style needs a saved skill before it can run.'); return }
    try {
      const run = await api.createRun({ title: routine.name, prompt: routine.prompt, style_id: routine.styleId, video_format: routine.format.toLowerCase() as 'short' | 'long', review_mode: reviewToApi[routine.review], duration_seconds: routine.format === 'Short' ? 30 : 180, routine_id: routine.id })
      setRuns(current => [run, ...current.filter(item => item.id !== run.id)])
      setSelectedRun(run); setEditorVideoId(run.video_id); setScreen('editor'); void refresh()
    } catch (error) { notify(error instanceof Error ? error.message : 'Could not start routine.') }
  }

  async function approveRun(runId: string) {
    try { const updated = await api.approveRun(runId); setSelectedRun(updated); setRuns(current => current.map(run => run.id === updated.id ? updated : run)); void refresh() }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not continue the workflow.') }
  }

  async function saveScenes() {
    if (!editorVideo) return
    try { await api.updateScenes(editorVideo.id, sceneDrafts); await refresh(); notify('Scene plan saved.') }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not save the scene plan.') }
  }

  async function rebuildVideo() {
    if (!editorVideo) return
    try { const run = await api.rebuildVideo(editorVideo.id); setRuns(current => [run, ...current.filter(item => item.id !== run.id)]); setSelectedRun(run); void refresh(); notify('Video rebuild started.') }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not rebuild the video.') }
  }

  async function exportVideo(videoId: string) {
    try { const result = await api.exportVideo(videoId); window.location.assign(result.download_url) }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not export this video.') }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => setScreen('make')} aria-label="CubeRize home"><span className="brand-mark"><i/><i/><i/></span><span>cube<span className="brand-light">rize</span></span></button>
        <div className="workspace-switch"><span className="workspace-avatar">C</span><span className="workspace-text"><b>Local workspace</b><small>On this device</small></span><Icon name="down" size={15}/></div>
        <p className="nav-label">WORKSPACE</p>
        <nav className="primary-nav" aria-label="Main navigation">
          <NavButton active={screen === 'make'} icon="home" label="Create video" onClick={() => setScreen('make')} />
          <NavButton active={screen === 'videos' || screen === 'editor'} icon="film" label="Videos" badge={videos.filter(v => v.status === 'Building').length || undefined} onClick={() => setScreen('videos')} />
          <NavButton active={screen === 'styles'} icon="layers" label="Styles" onClick={() => setScreen('styles')} />
          <NavButton active={screen === 'routines'} icon="repeat" label="Routines" onClick={() => setScreen('routines')} />
        </nav>
        <div className="sidebar-spacer"/>
        <div className="sidebar-tip"><span className="tip-icon"><Icon name="spark" size={15}/></span><b>Build at your pace</b><p>Pick the checkpoints that match how you like to work.</p><button onClick={() => { setScreen('make'); document.getElementById('review-modes')?.scrollIntoView({ behavior: 'smooth' }) }}>Explore run modes <Icon name="chevron" size={14}/></button></div>
        <button className="nav-button muted-nav" onClick={() => notify('Settings are a prototype surface.')}><Icon name="settings"/><span>Settings</span></button>
        <div className="user-card"><div className="user-avatar">C</div><div className="workspace-text"><b>Local user</b><small>Private workspace</small></div><Icon name="more"/></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14}/><b>{screenLabel(screen)}</b></div><div className="topbar-right"><span className="local-badge"><i/> Local video engine</span><button className="icon-button" title="Search" onClick={() => { setScreen('videos'); document.getElementById('video-search-input')?.focus() }}><Icon name="search"/></button><div className="user-avatar small-avatar">C</div></div></header>
        <div className="page-content">
          {loadError && <div className="api-alert" role="alert"><span>{loadError}</span><button className="quiet-button" onClick={() => { setLoading(true); void refresh(true) }}>Retry connection</button></div>}
          {loading && <div className="empty-state"><span className="tiny-spinner"/><h3>Connecting to CubeRize</h3><p>Loading styles, routines, and videos from this device.</p></div>}
          {!loading && !catalog && <div className="empty-state"><h3>CubeRize server is offline</h3><p>Start the local server, then retry the connection.</p><button className="primary-button" onClick={() => { setLoading(true); void refresh(true) }}>Retry</button></div>}
          {!loading && catalog && <>
          {(screen === 'make' || screen === 'references' || screen === 'analyse') && <>
            <div className="page-heading"><div><span className="eyebrow">YOUR VIDEO WORKSPACE</span><h1>What video do you want to make?</h1><p>Turn a prompt into a video, one step at a time.</p></div><button className="quiet-button" onClick={() => setModal('new-routine')}><Icon name="repeat" size={16}/> Set up a routine</button></div>
            <div className="mode-tabs" role="tablist" aria-label="Creation mode"><ModeTab selected={screen === 'make'} icon="spark" label="Make" onClick={() => setScreen('make')}/><ModeTab selected={screen === 'references'} icon="book" label="References" onClick={() => setScreen('references')}/><ModeTab selected={screen === 'analyse'} icon="search" label="Analyse" onClick={() => setScreen('analyse')}/><span className="mode-note">Choose a workflow</span></div>
            {screen === 'make' && <div className="create-layout"><div className="create-column"><form onSubmit={startProduction}>
              <section className="panel prompt-panel"><div className="panel-head"><div><span className="step-index">01</span><h2>Write the narration or script</h2></div><span className="optional-label">Required</span></div><textarea className="prompt-input" value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Write the narration you want in the video..." rows={4} required maxLength={12000}/><div className="prompt-bottom"><span><Icon name="spark" size={15}/> The local renderer visualizes the supplied words</span><span>{prompt.length}/12000</span></div>
              <div className="field-divider"/><div className="panel-head tight-head"><div><span className="step-index">02</span><h2>Choose a video format</h2></div></div><div className="format-options"><FormatCard value="Short" current={format} icon="▶" title="Short-form" detail="Vertical · quick story" onClick={() => setFormat('Short')}/><FormatCard value="Long" current={format} icon="▱" title="Long-form" detail="Widescreen · full story" onClick={() => setFormat('Long')}/></div>
              <div className="field-divider"/><div className="panel-head tight-head"><div><span className="step-index">03</span><h2>Pick a style</h2></div><button type="button" className="text-link" onClick={() => setScreen('styles')}>Browse all <Icon name="chevron" size={14}/></button></div><div className="style-select-row">{styles.slice(0, 3).map(style => <button type="button" key={style.id} className={`style-choice ${activeStyleId === style.id ? 'selected' : ''}`} onClick={() => setActiveStyleId(style.id)}><span className={`style-tile-art art-${style.id.slice(-4)}`}><span>{style.name.slice(0, 1)}</span></span><span className="style-choice-copy"><b>{style.name}</b><small>{style.needsDefinition ? 'Add a saved skill' : 'Saved skill'}</small></span>{activeStyleId === style.id && <span className="choice-check"><Icon name="check" size={13}/></span>}</button>)}</div>
              <div className="field-divider"/><div className="panel-head tight-head"><div><span className="step-index">04</span><h2>Set target duration</h2></div></div><label className="field-label duration-field">Seconds<input type="number" min={8} max={format === 'Short' ? 180 : 1800} value={duration} onChange={e => setDuration(Math.max(8, Math.min(Number(e.target.value), format === 'Short' ? 180 : 1800)))}/><small>{format === 'Short' ? '8–180 seconds' : '8–1,800 seconds'}</small></label>
              <div className="field-divider"/><div className="panel-head tight-head"><div><span className="step-index">05</span><h2>Choose review checkpoints</h2></div></div><ReviewChoices value={review} onChange={setReview}/>
              <button className="more-options" type="button" onClick={() => setScreen('references')}><Icon name="plus" size={16}/><span>References <small>Reference video processing is not connected</small></span><Icon name="chevron" size={15}/></button>
              <div className="submit-row"><span className="privacy-note"><span className="green-dot"/> {agentProvider.configured ? 'Model agents · local rendering' : 'Offline agents · local rendering'}</span><button className="primary-button" type="submit" disabled={busy || !activeStyle || activeStyle.needsDefinition}><Icon name="spark" size={16}/> {busy ? 'Starting…' : 'Start creating'} <Icon name="chevron" size={15}/></button></div>
              </section></form>
              <div className="bottom-note"><Icon name="book" size={16}/><span>Style characteristics are user-defined. Zach D Films and Rick Clips are included as names only.</span></div>
            </div><div className="right-rail"><div className="rail-card selected-style-card"><div className="rail-card-head"><h3>Selected style</h3><button className="dots-button" onClick={() => setScreen('styles')}><Icon name="more"/></button></div><div className="selected-style-preview"><span className="preview-art"><span>{activeStyle?.name.slice(0, 1) ?? 'C'}</span></span><b>{activeStyle?.name ?? 'Choose a style'}</b><span className="style-meta-tag">{activeSkill ? 'Saved skill' : 'Needs a skill definition'}</span></div><p className="style-undefined">{activeSkill?.body ?? 'No skill is attached yet. Add a saved skill to define this style.'}</p>{activeStyle && activeStyle.owner === 'You' && <button className="update-inline" onClick={() => openUpdate(activeStyle)}>Update skill <Icon name="edit" size={14}/></button>}</div>
              <AgentPreview agents={agentRoles} provider={agentProvider} onOpen={() => setScreen('agents')}/>
              <div className="rail-card routine-rail"><div className="rail-card-head"><h3>Your routines</h3><button className="text-link" onClick={() => setScreen('routines')}>View all</button></div>{routines.slice(0, 2).map(routine => <RoutineMini key={routine.id} routine={routine} styles={styles} onClick={() => setScreen('routines')}/>)}</div>
            </div></div>}
            {screen === 'references' && <ReferencePage onBack={() => setScreen('make')}/>}
            {screen === 'analyse' && <AnalysePage/>}
          </>}
          </>}

          {screen === 'styles' && <section className="library-screen"><div className="page-heading"><div><span className="eyebrow">STYLE LIBRARY</span><h1>Make it yours.</h1><p>Save skills as reusable styles for videos and routines.</p></div><button className="primary-button" onClick={() => setModal('new-style')}><Icon name="plus" size={17}/> Save a skill as style</button></div><div className="library-toolbar"><label className="search-field"><Icon name="search" size={17}/><input value={styleQuery} onChange={e => setStyleQuery(e.target.value)} placeholder="Search styles"/></label><button className={`filter-button ${onlyFavorites ? 'filter-active' : ''}`} onClick={() => setOnlyFavorites(!onlyFavorites)}><Icon name="star" size={15}/> Favorites</button><span className="result-count">{filteredStyles.length} styles</span></div><div className="style-grid">{filteredStyles.map(style => <StyleCard key={style.id} style={style} skill={skills.find(item => item.id === style.skillId)} onFavorite={() => toggleFavorite(style.id)} onUpdate={() => openUpdate(style)} onUse={() => { setActiveStyleId(style.id); setScreen('make') }}/>)}</div><div className="library-footnote"><Icon name="book" size={16}/><span>Public styles are available to everyone on this shared instance. Private styles are limited to this local workspace until accounts are configured.</span></div></section>}

          {screen === 'videos' && <section className="library-screen"><div className="page-heading"><div><span className="eyebrow">VIDEO LIBRARY</span><h1>Your videos.</h1><p>See what’s in progress and open a video to fine-tune it.</p></div><button className="primary-button" onClick={() => setScreen('make')}><Icon name="plus" size={17}/> New video</button></div><div className="library-toolbar video-toolbar"><div className="segmented">{(['All', 'Building', 'Done'] as const).map(tab => <button key={tab} className={videoTab === tab ? 'active-segment' : ''} onClick={() => setVideoTab(tab)}>{tab}{tab === 'Building' && <span className="tab-count">{videos.filter(v => v.status === 'Building' || v.status === 'Waiting review').length}</span>}</button>)}</div><label className="search-field" id="video-search"><Icon name="search" size={17}/><input id="video-search-input" value={videoSearch} onChange={e => setVideoSearch(e.target.value)} placeholder="Search videos"/></label><select className="select-filter" value={channelFilter} onChange={e => setChannelFilter(e.target.value)}><option>All channels</option>{Array.from(new Set(videos.map(v => v.channel))).map(c => <option key={c}>{c}</option>)}</select><select className="select-filter" value={styleFilter} onChange={e => setStyleFilter(e.target.value)}><option>All styles</option>{Array.from(new Set(videos.map(v => v.styleName))).map(s => <option key={s}>{s}</option>)}</select></div><div className="video-grid">{filteredVideos.map((video, index) => <VideoCard key={video.id} video={video} index={index} onOpen={() => { setEditorVideoId(video.id); setSelectedRun(runs.find(run => run.id === video.runId) ?? null); setScreen('editor') }} onStop={() => stopProduction(video.id)} onExport={() => { setEditorVideoId(video.id); void exportVideo(video.id) }}/>)}</div>{!filteredVideos.length && <EmptyState title="No videos match these filters" detail="Try a different filter or start a new video." action="Create a video" onClick={() => setScreen('make')}/>}</section>}

          {screen === 'routines' && <section className="library-screen"><div className="page-heading"><div><span className="eyebrow">RUN IT ON ITS OWN</span><h1>Routines.</h1><p>Reusable setups keep a style, format and review mode together.</p></div><button className="primary-button" onClick={() => setModal('new-routine')}><Icon name="plus" size={17}/> Set up routine</button></div><div className="routine-grid">{routines.map(routine => <RoutineCard key={routine.id} routine={routine} style={styles.find(s => s.id === routine.styleId)} onOpen={() => { setActiveStyleId(routine.styleId); setFormat(routine.format); setReview(routine.review); setScreen('make') }} onRun={() => void openRoutine(routine)}/>)}</div><div className="library-footnote"><Icon name="spark" size={16}/><span>Updating a style’s skill changes future runs for routines linked to that style. Existing videos stay unchanged.</span></div></section>}

          {screen === 'agents' && <AgentSetupPage capabilities={catalog?.capabilities ?? {}} provider={agentProvider} run={runs.find(run => ['queued', 'running', 'waiting_review'].includes(run.state)) ?? selectedRun} onBack={() => setScreen('make')}/>}

          {screen === 'editor' && editorVideo && <section className="editor-screen">
            <div className="editor-heading">
              <button className="back-link" onClick={() => setScreen('videos')}>‹ &nbsp;Back to videos</button>
              <div className="editor-title-line"><div><span className="eyebrow">{editorVideo.format.toUpperCase()} VIDEO · {editorVideo.status.toUpperCase()}</span><h1>{editorVideo.title}</h1><p>Style: {editorVideo.styleName} <span className="bullet-sep">·</span> Skill snapshot saved with this video</p></div>
                <div className="editor-actions">{['Building', 'Waiting review'].includes(editorVideo.status) && <button className="quiet-button stop-button" onClick={() => void stopProduction(editorVideo.id)}><Icon name="pause" size={15}/> Stop</button>}{editorVideo.status === 'Ready' && <button className="primary-button" onClick={() => void exportVideo(editorVideo.id)}><Icon name="upload" size={15}/> Download MP4</button>}{['Stopped', 'Failed'].includes(editorVideo.status) && <button className="primary-button" onClick={() => void rebuildVideo()}><Icon name="repeat" size={15}/> Rebuild</button>}</div>
              </div>
            </div>
            <div className="editor-workspace">
              <div className="preview-workspace">
                <div className={`preview-player ${editorVideo.format === 'Short' ? 'portrait-player' : 'landscape-player'}`}>
                  {editorVideo.outputUrl ? <video className="rendered-video" controls playsInline poster={editorVideo.thumbnailUrl ?? undefined} src={editorVideo.outputUrl}>Your browser does not support embedded video.</video> : <div className="player-art"><div className="player-glow"/><span className="player-object">{editorVideo.format === 'Short' ? '◈' : '◧'}</span><span className="player-label">{editorVideo.status === 'Building' ? 'Rendering your video…' : editorVideo.status === 'Waiting review' ? 'Waiting for your approval' : editorVideo.status === 'Failed' ? 'Video rendering failed' : editorVideo.status === 'Stopped' ? 'Workflow stopped' : 'Video preview unavailable'}</span></div>}
                  {!editorVideo.outputUrl && <><div className="player-controls"><span>0:00</span><div className="scrub"><i/></div><span>{editorVideo.duration}s</span></div></>}
                </div>
                <div className="process-tabs"><button className="active-process">Script & scenes</button><span className="process-ready"><i/> {editorRun?.state.replace('_', ' ') ?? editorVideo.status}</span></div>
                {editorRun?.state === 'waiting_review' && <div className="approval-panel"><b>Review checkpoint</b><p>Review the current stage output in the agent panel, then continue the workflow.</p><button className="primary-button" onClick={() => void approveRun(editorRun.id)}>Approve and continue <Icon name="chevron" size={14}/></button></div>}
                {editorRun?.error && <div className="api-alert" role="alert">{editorRun.error}</div>}
                <div className="script-card"><div className="script-card-head"><div><b>Editable scene plan</b><small>The narration is your supplied text, divided into render scenes.</small></div><button className="text-link" onClick={() => void saveScenes()} disabled={!sceneDrafts.length || ['Building', 'Waiting review'].includes(editorVideo.status)}>Save changes</button></div>
                  {sceneDrafts.length ? sceneDrafts.map((scene, index) => <div className="scene-editor" key={scene.id}><div className="scene-row"><span>{String(index + 1).padStart(2, '0')}</span><div><b>Scene {index + 1}</b><small>{scene.duration_seconds.toFixed(1)} seconds</small></div><span className="scene-state">{editorRun?.stages.find(stage => stage.id === 'storyboard')?.state ?? 'queued'}</span></div><label className="field-label">Narration<textarea rows={2} disabled={['Building', 'Waiting review'].includes(editorVideo.status)} value={sceneDrafts[index]?.narration ?? ''} onChange={event => updateSceneDrafts(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, narration: event.target.value } : item))}/></label><label className="field-label">Visual description<textarea rows={2} disabled={['Building', 'Waiting review'].includes(editorVideo.status)} value={sceneDrafts[index]?.visual ?? ''} onChange={event => updateSceneDrafts(current => current.map((item, itemIndex) => itemIndex === index ? { ...item, visual: event.target.value } : item))}/></label></div>) : <p>{editorVideo.status === 'Building' ? 'The script and storyboard stages are preparing scenes…' : editorVideo.prompt}</p>}
                </div>
              </div>
              <aside className="editor-side">
                <div className="rail-card"><div className="rail-card-head"><h3>Workflow stages</h3><button className="dots-button" onClick={() => setAgentPanel(!agentPanel)}><Icon name="more"/></button></div>{agentPanel && <AgentProgress stages={editorRun?.stages ?? []} selected={selectedStageId} onSelect={stage => setSelectedStageId(stage.id)} />}{selectedStageId && <StageDetail stage={editorRun?.stages.find(stage => stage.id === selectedStageId)}/>}</div>
                <div className="rail-card snapshot-card"><h3>Style snapshot</h3><b>{editorVideo.styleName}</b><p>{editorVideo.skillSnapshot}</p><span className="immutable-tag"><Icon name="check" size={13}/> Saved with this video</span></div>
              </aside>
            </div>
          </section>}
        </div>
      </main>
      {toast && <div className="toast"><span className="toast-check"><Icon name="check" size={15}/></span>{toast}</div>}
      {modal === 'new-style' && <Modal title="Save a skill as a style" subtitle="A saved skill will appear in the style picker." onClose={() => setModal(null)}><form className="modal-form" onSubmit={saveNewStyle}><label>Style name<input name="name" required placeholder="Give this style a name"/></label><label>Skill name<input name="skillName" required placeholder="Name the skill"/></label><label>Skill instructions<textarea name="body" required rows={4} placeholder="Write the skill instructions..."/></label><label>Visibility<select name="visibility"><option>Private</option><option>Everyone</option></select></label><p className="form-hint">Everyone makes this style available on this shared installation. The creator alone can replace its skill.</p><div className="modal-actions"><button type="button" className="quiet-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save style'}</button></div></form></Modal>}
      {modal === 'update-style' && <Modal title="Update saved style" subtitle="Choose another saved skill to replace its current skill." onClose={() => setModal(null)}><form className="modal-form" onSubmit={updateStyle}><div className="replacement-summary"><span className="style-icon-square"><Icon name="layers"/></span><div><small>Updating</small><b>{styles.find(item => item.id === selectedStyleId)?.name}</b></div></div><label>Replace with<select name="replacement" required defaultValue=""><option value="" disabled>Choose another saved skill</option>{skills.filter(skill => skill.id !== styles.find(item => item.id === selectedStyleId)?.skillId).map(skill => <option value={skill.id} key={skill.id}>{skill.name}</option>)}</select></label><div className="impact-note"><Icon name="repeat" size={16}/><p><b>Routines use the replacement on future runs.</b><br/>Existing videos keep their skill snapshots.</p></div><div className="modal-actions"><button type="button" className="quiet-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" type="submit" disabled={busy || !skills.some(skill => skill.id !== styles.find(item => item.id === selectedStyleId)?.skillId)}>{busy ? 'Updating…' : 'Replace skill'}</button></div></form></Modal>}
      {modal === 'new-routine' && <Modal title="Set up a routine" subtitle="Choose a style and how this routine should run." onClose={() => setModal(null)}><form className="modal-form" onSubmit={createRoutine}><label>Routine name<input name="name" required placeholder="e.g. Weekly story"/></label><label>Style<select name="style" defaultValue={activeStyleId}>{styles.map(style => <option key={style.id} value={style.id} disabled={style.needsDefinition}>{style.name}{style.needsDefinition ? ' · skill required' : ''}</option>)}</select></label><label>Video format<select name="format" defaultValue={format}><option>Short</option><option>Long</option></select></label><label>Script or narration<textarea name="prompt" rows={3} placeholder="Text used on each routine run"/></label><label>Review mode<select name="review" defaultValue={review}><option>Every step</option><option>Key checkpoints</option><option>Hands-off</option></select></label><div className="modal-actions"><button type="button" className="quiet-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save routine'}</button></div></form></Modal>}
      {modal === 'export' && <Modal title="Export video" subtitle="Download the rendered MP4 file." onClose={() => setModal(null)}><div className="modal-form"><div className="export-file"><span className="export-icon"><Icon name="film"/></span><div><b>{editorVideo?.title ?? 'Video'}</b><small>{editorVideo?.format} format · H.264 MP4</small></div></div><div className="export-notice">This local renderer currently exports MP4 only.</div><div className="modal-actions"><button className="quiet-button" onClick={() => setModal(null)}>Close</button><button className="primary-button" disabled={!editorVideo || editorVideo.status !== 'Ready'} onClick={() => editorVideo && void exportVideo(editorVideo.id)}><Icon name="upload" size={15}/> Download MP4</button></div></div></Modal>}
    </div>
  )
}

function screenLabel(screen: Screen) { return ({ make: 'Create video', references: 'References', analyse: 'Analyse', agents: 'Agent setup', videos: 'Videos', styles: 'Styles', routines: 'Routines', editor: 'Video editor' })[screen] }
function NavButton({ active, icon, label, badge, onClick }: { active: boolean; icon: string; label: string; badge?: number; onClick: () => void }) { return <button className={`nav-button ${active ? 'nav-active' : ''}`} onClick={onClick}><Icon name={icon}/><span>{label}</span>{badge !== undefined && <span className="nav-badge">{badge}</span>}</button> }
function ModeTab({ selected, icon, label, onClick }: { selected: boolean; icon: string; label: string; onClick: () => void }) { return <button role="tab" aria-selected={selected} className={`mode-tab ${selected ? 'mode-active' : ''}`} onClick={onClick}><Icon name={icon} size={16}/>{label}</button> }
function FormatCard({ value, current, icon, title, detail, onClick }: { value: Format; current: Format; icon: string; title: string; detail: string; onClick: () => void }) { return <button type="button" className={`format-card ${value === current ? 'format-selected' : ''}`} onClick={onClick}><span className="format-icon">{icon}</span><span><b>{title}</b><small>{detail}</small></span><span className="radio-mark"/></button> }
function ReviewChoices({ value, onChange }: { value: ReviewMode; onChange: (value: ReviewMode) => void }) { const choices: [ReviewMode, string, string][] = [['Every step', 'Step by step', 'Review each stage before the next begins.'], ['Key checkpoints', 'Key checkpoints', 'Review the script and the finished preview.'], ['Hands-off', 'Run on its own', 'Let the workflow move through each stage.']]; return <div className="review-options" id="review-modes">{choices.map(([mode, title, detail]) => <button type="button" key={mode} className={`review-option ${value === mode ? 'review-selected' : ''}`} onClick={() => onChange(mode)}><span className="radio-mark"/><span><b>{title}</b><small>{detail}</small></span></button>)}</div> }
function AgentPreview({ agents, provider, onOpen }: { agents: AgentDefinition[]; provider: AgentProviderStatus; onOpen: () => void }) {
  return <div className="rail-card agent-preview"><div className="rail-card-head"><div><h3>Agent workflow</h3><small>Six stages with visible handoffs</small></div><span className="agents-count">{agents.length} agents</span></div><div className="agent-stack">{agents.slice(0, 4).map((agent, index) => <div className="agent-row" key={agent.id}><span className={`agent-avatar agent-${index}`}>{['S','B','V','A'][index]}</span><span className="agent-copy"><b>{agent.name}</b><small>{agent.summary}</small></span><span className="agent-wait">{agent.usesModel ? provider.configured ? 'Model' : 'Offline' : 'Local'}</span></div>)}</div><div className="agent-footer"><span><i className="green-dot"/> {provider.configured ? `Model · ${provider.model ?? provider.mode ?? 'configured'}` : 'Local workflow mode'}</span><button className="text-link" onClick={onOpen}>View agents <Icon name="chevron" size={14}/></button></div></div>
}
function AgentSetupPage({ capabilities, provider, run, onBack }: { capabilities: Bootstrap['capabilities']; provider: AgentProviderStatus; run?: WorkflowRun | null; onBack: () => void }) {
  const ttsEngine = typeof capabilities.tts_engine === 'string' ? capabilities.tts_engine : null
  const renderer = typeof capabilities.renderer === 'string' ? capabilities.renderer : 'local storyboard renderer'
  const modelDescription = provider.configured
    ? `Model-backed stages are enabled${provider.model ? ` · ${provider.model}` : ''}. Provider credentials remain on the server.`
    : 'No model provider is configured. Script and storyboard stages use the supplied narration; visuals use the local illustrator.'
  const activeStages = run?.stages ?? []
  return <section className="library-screen agent-setup-screen">
    <div className="page-heading agent-setup-heading"><div><span className="eyebrow">PRODUCTION WORKFLOW</span><h1>Six agents, one video.</h1><p>Follow the real stage order, see what each stage receives, and inspect any available handoff output.</p></div><button className="quiet-button" onClick={onBack}>Back to create</button></div>
    <div className="agent-provider-card"><div><span className={`agent-provider-indicator ${provider.configured ? 'is-configured' : ''}`}/><div><span className="eyebrow">CURRENT CONFIGURATION</span><b>{provider.configured ? 'Model-backed planning' : 'Local fallback mode'}</b><p>{modelDescription}</p></div></div><div className="agent-runtime-facts"><span>{renderer}</span><span>{capabilities.ffmpeg === true ? 'FFmpeg ready' : 'FFmpeg unavailable'}</span><span>{capabilities.tts === true ? `System speech · ${ttsEngine ?? 'available'}` : 'No system speech detected · silent audio fallback'}</span></div></div>
    {run && <div className="agent-current-run"><b>Current run:</b> {run.title} <span className="agent-run-state">{run.state.replace('_', ' ')}</span></div>}
    <div className="agent-pipeline" aria-label="Agent stage sequence">{agentRoles.map((agent, index) => {
      const stage = activeStages.find(item => item.id === agent.id)
      const stageMode = agent.usesModel ? provider.configured ? `Model${provider.model ? ` · ${provider.model}` : ''}` : 'Offline fallback' : agent.id === 'audio' ? capabilities.tts === true ? `Local · ${ttsEngine ?? 'system speech'}` : 'Local · no system speech' : 'Local renderer'
      return <article className="agent-stage-card" key={agent.id}>
        <div className="agent-stage-heading"><span className="agent-stage-number">{String(index + 1).padStart(2, '0')}</span><div><span className="eyebrow">{stageMode}</span><h2>{agent.name}</h2><p>{agent.summary}</p></div><span className={`agent-stage-state ${stage?.state === 'complete' ? 'is-complete' : stage?.state === 'running' ? 'is-running' : ''}`}>{stage?.state.replace('_', ' ') ?? 'not started'}</span></div>
        <div className="agent-stage-io"><div><span>INPUT</span><p>{agent.input}</p></div><div><span>OUTPUT</span><p>{agent.output}</p></div></div>
        <p className="agent-handoff"><b>HANDOFF</b><span>{agent.handoff}</span></p>
        {stage && <details className="agent-stage-output"><summary>View stage record</summary><StageDetail stage={stage}/></details>}
      </article>
    })}</div>
    <div className="agent-setup-footnote">Model-assisted work is limited to Script Writer, Storyboard, and Visual Director when a provider is configured. Audio, rendering, and file checks run locally.</div>
  </section>
}
function RoutineMini({ routine, styles, onClick }: { routine: Routine; styles: Style[]; onClick: () => void }) { const style = styles.find(s => s.id === routine.styleId); return <button className="routine-mini" onClick={onClick}><span className="routine-dot"/><span><b>{routine.name}</b><small>{style?.name ?? 'Style removed'} · {routine.format}</small></span><Icon name="chevron" size={15}/></button> }
function StyleCard({ style, skill, onFavorite, onUpdate, onUse }: { style: Style; skill?: Skill; onFavorite: () => void; onUpdate: () => void; onUse: () => void }) { return <article className="style-card"><div className={`style-card-art art-${style.id.slice(-4)}`}><button className={`favorite-button ${style.favorite ? 'favorited' : ''}`} title={style.favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={onFavorite}><Icon name="star" size={16}/></button><div className="style-art-mark">{style.name.slice(0, 1)}</div><span className="art-caption">{style.needsDefinition ? 'REFERENCE' : 'SAVED SKILL'}</span></div><div className="style-card-body"><div className="style-name-row"><h3>{style.name}</h3><span className={`visibility-pill ${style.visibility === 'Everyone' ? 'public-pill' : ''}`}>{style.visibility}</span></div><p className="style-card-desc">{skill?.body ?? (style.needsDefinition ? 'No skill is attached yet. The style characteristics have not been supplied.' : 'No skill is currently attached.')}</p><div className="style-owner"><span className="owner-dot">{style.owner.slice(0, 1)}</span>{style.owner}<span className="owner-sep">·</span>{style.needsDefinition ? 'Reference name only' : 'Saved skill'}</div><div className="style-card-actions">{style.owner === 'You' && <button className="quiet-button small-quiet" onClick={onUpdate}><Icon name="edit" size={14}/> Update</button>}<button className="use-style-button" disabled={style.needsDefinition} onClick={onUse}>{style.needsDefinition ? 'Add a skill first' : 'Use style'} <Icon name="chevron" size={14}/></button></div></div></article> }
function VideoCard({ video, index, onOpen, onStop, onExport }: { video: Video; index: number; onOpen: () => void; onStop: () => void; onExport: () => void }) { const active = video.status === 'Building' || video.status === 'Waiting review'; return <article className="video-card"><button className={`video-thumb thumb-${index % 4} ${video.format === 'Short' ? 'thumb-portrait' : ''}`} onClick={onOpen}>{video.thumbnailUrl ? <img src={video.thumbnailUrl} alt="Video poster frame"/> : <><span className="thumb-shape shape-a"/><span className="thumb-shape shape-b"/></>}<span className="thumb-mark">{video.format === 'Short' ? '9:16' : '16:9'}</span><span className={`status-pill ${video.status === 'Ready' ? 'status-ready' : video.status === 'Stopped' || video.status === 'Failed' ? 'status-stopped' : 'status-building'}`}><i/>{video.status}</span><span className="thumb-play">▶</span></button><div className="video-card-body"><div className="video-title-row"><button className="video-title" onClick={onOpen}>{video.title}</button><button className="dots-button" disabled={!active && video.status !== 'Ready'} onClick={video.status === 'Ready' ? onExport : onStop} title={video.status === 'Ready' ? 'Download MP4' : 'Stop workflow'}><Icon name="more"/></button></div><div className="video-meta"><span>{video.styleName}</span><span>·</span><span>{video.channel}</span></div><div className="video-card-bottom"><span>{video.created}</span><button className="text-link" onClick={onOpen}>{video.status === 'Ready' ? 'Fine-tune' : 'View progress'} <Icon name="chevron" size={13}/></button></div></div></article> }
function RoutineCard({ routine, style, onOpen, onRun }: { routine: Routine; style?: Style; onOpen: () => void; onRun: () => void }) { return <article className="routine-card"><div className="routine-card-top"><span className="routine-card-icon"><Icon name="repeat"/></span><span className="running-tag"><i/> Ready</span></div><h3>{routine.name}</h3><p>{style?.name ?? 'Style unavailable'}</p><div className="routine-chips"><span>{routine.format} form</span><span>{routine.review}</span></div><div className="routine-card-bottom"><span>{routine.channel}</span><button className="text-link" onClick={onOpen}>Open <Icon name="chevron" size={14}/></button><button className="primary-button" disabled={style?.needsDefinition} onClick={onRun}>Run now</button></div></article> }
function AgentProgress({ stages, selected, onSelect }: { stages: Stage[]; selected: string; onSelect: (stage: Stage) => void }) { return <div className="progress-agent-list">{stages.map((stage, index) => { const name = ({ script: 'Script', storyboard: 'Storyboard', visuals: 'Visuals', audio: 'Audio', assembly: 'Render', qa: 'Quality check' } as Record<string, string>)[stage.id] ?? stage.id; const completed = stage.state === 'complete'; const working = stage.state === 'running'; return <button type="button" className={`progress-agent stage-button ${selected === stage.id ? 'selected-stage' : ''}`} key={stage.id} onClick={() => onSelect(stage)}><span className={`progress-check ${completed ? 'is-done' : working ? 'is-working' : ''}`}>{completed ? <Icon name="check" size={12}/> : index + 1}</span><span><b>{name}</b><small>{stage.state.replace('_', ' ')}</small></span>{working && <span className="tiny-spinner"/>}</button>})}{!stages.length && <p className="form-hint">Workflow stages will appear here after production starts.</p>}</div> }
function StageDetail({ stage }: { stage?: Stage }) { if (!stage) return null; const result = JSON.stringify(stage.result ?? {}, null, 2); return <div className="stage-detail"><b>{stage.id} output</b>{stage.error && <p role="alert">{stage.error}</p>}<pre>{result && result !== '{}' ? result : 'No output recorded for this stage yet.'}</pre></div> }
function EmptyState({ title, detail, action, onClick }: { title: string; detail: string; action: string; onClick: () => void }) { return <div className="empty-state"><span className="empty-icon"><Icon name="film" size={23}/></span><h3>{title}</h3><p>{detail}</p><button className="quiet-button" onClick={onClick}>{action} <Icon name="chevron" size={14}/></button></div> }
function Modal({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: ReactNode }) { return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><section className="modal-card" role="dialog" aria-modal="true" aria-label={title}><div className="modal-header"><div><span className="eyebrow">CUBERIZE</span><h2>{title}</h2><p>{subtitle}</p></div><button className="icon-button close-modal" onClick={onClose} aria-label="Close">×</button></div>{children}</section></div> }
function ReferencePage({ onBack }: { onBack: () => void }) { return <section className="simple-panel"><div className="simple-icon purple-icon"><Icon name="book" size={23}/></div><span className="eyebrow">REFERENCE MODE</span><h2>Reference ingestion is not connected yet.</h2><p>This build can render narration and storyboard descriptions supplied directly in Make. It cannot download, inspect, or use linked videos as references.</p><div className="simple-actions"><button className="quiet-button" onClick={onBack}>Back to Make</button></div></section> }
function AnalysePage() { return <section className="simple-panel"><div className="simple-icon orange-icon"><Icon name="search" size={23}/></div><span className="eyebrow">ANALYSE MODE</span><h2>Video analysis is not connected yet.</h2><p>This build does not fetch or analyze YouTube videos. Use a saved skill to describe the visual direction when creating a video.</p></section> }

export default App

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import './App.css'

type Screen = 'make' | 'references' | 'analyse' | 'videos' | 'styles' | 'routines' | 'editor'
type Format = 'Short' | 'Long'
type ReviewMode = 'Every step' | 'Key checkpoints' | 'Hands-off'
type VideoStatus = 'Building' | 'Ready' | 'Stopped'
type Skill = { id: string; name: string; body: string }
type Style = { id: string; name: string; skillId: string | null; visibility: 'Private' | 'Everyone'; owner: string; favorite: boolean; builtIn?: boolean }
type Routine = { id: string; name: string; styleId: string; format: Format; review: ReviewMode; channel: string }
type Video = { id: string; title: string; styleName: string; skillSnapshot: string; format: Format; status: VideoStatus; channel: string; prompt: string; created: string }

const STORAGE = { skills: 'cuberize.skills.v1', styles: 'cuberize.styles.v1', routines: 'cuberize.routines.v1', videos: 'cuberize.videos.v1' }
const seedSkills: Skill[] = [
  { id: 'skill-guide', name: 'Narrative guide', body: 'Write a clear beginning, middle, and end. Keep the language direct and make every scene support the central idea.' },
  { id: 'skill-beats', name: 'Scene beats', body: 'Break the brief into a sequence of visual beats. Describe the visible subject and action in each beat.' },
]
const seedStyles: Style[] = [
  { id: 'style-zach', name: 'Zach D Films', skillId: null, visibility: 'Everyone', owner: 'CubeRize', favorite: true, builtIn: true },
  { id: 'style-rick', name: 'Rick Clips', skillId: null, visibility: 'Everyone', owner: 'CubeRize', favorite: false, builtIn: true },
]
const seedRoutines: Routine[] = [
  { id: 'routine-weekly', name: 'Weekly story', styleId: 'style-zach', format: 'Long', review: 'Key checkpoints', channel: 'Main channel' },
  { id: 'routine-clips', name: 'Daily clips', styleId: 'style-rick', format: 'Short', review: 'Hands-off', channel: 'Clips channel' },
]
const seedVideos: Video[] = [
  { id: 'video-seed-a', title: 'How the first cube was made', styleName: 'Zach D Films', skillSnapshot: 'Style definition has not been supplied yet.', format: 'Long', status: 'Ready', channel: 'Main channel', prompt: 'A short history of the first cube.', created: 'Yesterday' },
  { id: 'video-seed-b', title: 'A tiny idea, one quick cut', styleName: 'Rick Clips', skillSnapshot: 'Style definition has not been supplied yet.', format: 'Short', status: 'Building', channel: 'Clips channel', prompt: 'A short clip about a small idea.', created: 'Today' },
]

function load<T,>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback } catch { return fallback }
}
function useStored<T,>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => load(key, initial))
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)) }, [key, value])
  return [value, setValue] as const
}
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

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
  const [skills, setSkills] = useStored(STORAGE.skills, seedSkills)
  const [styles, setStyles] = useStored(STORAGE.styles, seedStyles)
  const [routines, setRoutines] = useStored(STORAGE.routines, seedRoutines)
  const [videos, setVideos] = useStored(STORAGE.videos, seedVideos)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState<'new-style' | 'update-style' | 'new-routine' | 'export' | null>(null)
  const [activeStyleId, setActiveStyleId] = useState('style-zach')
  const [format, setFormat] = useState<Format>('Short')
  const [review, setReview] = useState<ReviewMode>('Key checkpoints')
  const [prompt, setPrompt] = useState('')
  const [referenceLinks, setReferenceLinks] = useState('')
  const [selectedStyleId, setSelectedStyleId] = useState('')
  const [styleQuery, setStyleQuery] = useState('')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [videoTab, setVideoTab] = useState<'All' | 'Building' | 'Done'>('All')
  const [videoSearch, setVideoSearch] = useState('')
  const [channelFilter, setChannelFilter] = useState('All channels')
  const [styleFilter, setStyleFilter] = useState('All styles')
  const [editorVideoId, setEditorVideoId] = useState('')
  const [exportFormat, setExportFormat] = useState('MP4 · 1080p')
  const [agentPanel, setAgentPanel] = useState(true)
  const runTimers = useRef(new Map<string, number[]>())

  const activeStyle = styles.find(item => item.id === activeStyleId) ?? styles[0]
  const activeSkill = activeStyle?.skillId ? skills.find(skill => skill.id === activeStyle.skillId) : undefined
  const filteredStyles = useMemo(() => styles.filter(item => item.name.toLowerCase().includes(styleQuery.toLowerCase()) && (!onlyFavorites || item.favorite)), [styles, styleQuery, onlyFavorites])
  const filteredVideos = useMemo(() => videos.filter(video => {
    const tabMatch = videoTab === 'All' || (videoTab === 'Building' ? video.status === 'Building' : video.status === 'Ready')
    return tabMatch && (channelFilter === 'All channels' || video.channel === channelFilter) && (styleFilter === 'All styles' || video.styleName === styleFilter) && video.title.toLowerCase().includes(videoSearch.toLowerCase())
  }), [videos, videoTab, channelFilter, styleFilter, videoSearch])
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 3200) }

  useEffect(() => () => { runTimers.current.forEach(timers => timers.forEach(window.clearTimeout)) }, [])

  function startProduction(event: FormEvent) {
    event.preventDefault()
    if (!prompt.trim() || !activeStyle) { notify('Add a prompt and choose a style to start.'); return }
    const entry: Video = { id: uid(), title: prompt.trim().slice(0, 54), styleName: activeStyle.name, skillSnapshot: activeSkill?.body ?? 'Style definition has not been supplied yet.', format, status: 'Building', channel: 'Main channel', prompt: prompt.trim(), created: 'Just now' }
    setVideos(current => [entry, ...current])
    setScreen('editor'); setEditorVideoId(entry.id)
    setPrompt('')
    const stages = ['Script', 'Scene plan', 'Assets', 'Audio', 'Assembly', 'Quality check']
    const timers = stages.map((_, i) => window.setTimeout(() => {
      setVideos(current => current.map(video => video.id === entry.id && video.status === 'Building' && i === stages.length - 1 ? { ...video, status: 'Ready' } : video))
    }, (i + 1) * 1100))
    runTimers.current.set(entry.id, timers)
    notify('Production started. This preview uses a simulated workflow.')
  }

  function stopProduction(id: string) {
    runTimers.current.get(id)?.forEach(window.clearTimeout)
    runTimers.current.delete(id)
    setVideos(current => current.map(video => video.id === id ? { ...video, status: 'Stopped' } : video))
    notify('Production stopped.')
  }

  function saveNewStyle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const skillName = String(form.get('skillName') ?? '').trim()
    const body = String(form.get('body') ?? '').trim()
    if (!name || !skillName || !body) return
    const skill: Skill = { id: uid(), name: skillName, body }
    const style: Style = { id: uid(), name, skillId: skill.id, visibility: form.get('visibility') === 'Everyone' ? 'Everyone' : 'Private', owner: 'You', favorite: false }
    setSkills(current => [...current, skill]); setStyles(current => [...current, style]); setActiveStyleId(style.id); setModal(null)
    notify(`“${name}” saved as a style.`)
  }

  function updateStyle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const replacement = String(form.get('replacement') ?? '')
    const style = styles.find(item => item.id === selectedStyleId)
    if (!style || !replacement || replacement === style.skillId) return
    const skill = skills.find(item => item.id === replacement)
    if (!skill) return
    setStyles(current => current.map(item => item.id === style.id ? { ...item, skillId: replacement } : item))
    setModal(null)
    notify(`Style updated. Routines using “${style.name}” now use ${skill.name}; existing videos are unchanged.`)
  }

  function createRoutine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const styleId = String(form.get('style') ?? '')
    if (!name || !styleId) return
    setRoutines(current => [{ id: uid(), name, styleId, format: form.get('format') === 'Long' ? 'Long' : 'Short', review: (form.get('review') as ReviewMode) || 'Key checkpoints', channel: 'Main channel' }, ...current])
    setModal(null); notify('Routine saved.')
  }

  function toggleFavorite(id: string) { setStyles(current => current.map(style => style.id === id ? { ...style, favorite: !style.favorite } : style)) }
  function openUpdate(style: Style) { setSelectedStyleId(style.id); setModal('update-style') }
  const editorVideo = videos.find(video => video.id === editorVideoId) ?? videos[0]

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => setScreen('make')} aria-label="CubeRize home"><span className="brand-mark"><i/><i/><i/></span><span>cube<span className="brand-light">rize</span></span></button>
        <div className="workspace-switch"><span className="workspace-avatar">C</span><span className="workspace-text"><b>My workspace</b><small>Personal plan</small></span><Icon name="down" size={15}/></div>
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
        <div className="user-card"><div className="user-avatar">A</div><div className="workspace-text"><b>Alex Morgan</b><small>Free workspace</small></div><Icon name="more"/></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14}/><b>{screenLabel(screen)}</b></div><div className="topbar-right"><span className="local-badge"><i/> Local prototype</span><button className="icon-button" title="Search" onClick={() => { setScreen('videos'); document.getElementById('video-search')?.focus() }}><Icon name="search"/></button><div className="user-avatar small-avatar">A</div></div></header>
        <div className="page-content">
          {(screen === 'make' || screen === 'references' || screen === 'analyse') && <>
            <div className="page-heading"><div><span className="eyebrow">YOUR VIDEO WORKSPACE</span><h1>What video do you want to make?</h1><p>Turn a prompt into a video, one step at a time.</p></div><button className="quiet-button" onClick={() => setModal('new-routine')}><Icon name="repeat" size={16}/> Set up a routine</button></div>
            <div className="mode-tabs" role="tablist" aria-label="Creation mode"><ModeTab selected={screen === 'make'} icon="spark" label="Make" onClick={() => setScreen('make')}/><ModeTab selected={screen === 'references'} icon="book" label="References" onClick={() => setScreen('references')}/><ModeTab selected={screen === 'analyse'} icon="search" label="Analyse" onClick={() => setScreen('analyse')}/><span className="mode-note">Choose a workflow</span></div>
            {screen === 'make' && <div className="create-layout"><div className="create-column"><form onSubmit={startProduction}>
              <section className="panel prompt-panel"><div className="panel-head"><div><span className="step-index">01</span><h2>Start with an idea</h2></div><span className="optional-label">Your prompt</span></div><textarea className="prompt-input" value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe the video you want to make..." rows={4}/><div className="prompt-bottom"><span><Icon name="spark" size={15}/> The more specific, the better</span><span>{prompt.length}/600</span></div>
              <div className="field-divider"/><div className="panel-head tight-head"><div><span className="step-index">02</span><h2>Choose a video format</h2></div></div><div className="format-options"><FormatCard value="Short" current={format} icon="▶" title="Short-form" detail="Vertical · quick story" onClick={() => setFormat('Short')}/><FormatCard value="Long" current={format} icon="▱" title="Long-form" detail="Widescreen · full story" onClick={() => setFormat('Long')}/></div>
              <div className="field-divider"/><div className="panel-head tight-head"><div><span className="step-index">03</span><h2>Pick a style</h2></div><button type="button" className="text-link" onClick={() => setScreen('styles')}>Browse all <Icon name="chevron" size={14}/></button></div><div className="style-select-row">{styles.slice(0, 3).map(style => <button type="button" key={style.id} className={`style-choice ${activeStyleId === style.id ? 'selected' : ''}`} onClick={() => setActiveStyleId(style.id)}><span className={`style-tile-art art-${style.id.slice(-4)}`}><span>{style.name.slice(0, 1)}</span></span><span className="style-choice-copy"><b>{style.name}</b><small>{style.builtIn ? 'Characteristics to be defined' : 'Saved skill'}</small></span>{activeStyleId === style.id && <span className="choice-check"><Icon name="check" size={13}/></span>}</button>)}</div>
              <div className="field-divider"/><div className="panel-head tight-head"><div><span className="step-index">04</span><h2>Choose how it runs</h2></div></div><ReviewChoices value={review} onChange={setReview}/>
              <button className="more-options" type="button" onClick={() => setReferenceLinks(value => value ? '' : 'https://')}><Icon name="plus" size={16}/><span>Add references <small>Optional links to guide the video</small></span><Icon name="chevron" size={15}/></button>{referenceLinks && <input className="reference-input" aria-label="Reference links" value={referenceLinks} onChange={e => setReferenceLinks(e.target.value)} placeholder="Paste a YouTube link"/>}
              <div className="submit-row"><span className="privacy-note"><span className="green-dot"/> You review before export</span><button className="primary-button" type="submit"><Icon name="spark" size={16}/> Start creating <Icon name="chevron" size={15}/></button></div>
              </section></form>
              <div className="bottom-note"><Icon name="book" size={16}/><span>Style characteristics are user-defined. Zach D Films and Rick Clips are included as names only.</span></div>
            </div><div className="right-rail"><div className="rail-card selected-style-card"><div className="rail-card-head"><h3>Selected style</h3><button className="dots-button" onClick={() => setScreen('styles')}><Icon name="more"/></button></div><div className="selected-style-preview"><span className="preview-art"><span>{activeStyle?.name.slice(0, 1) ?? 'C'}</span></span><b>{activeStyle?.name ?? 'Choose a style'}</b><span className="style-meta-tag">{activeSkill ? 'Saved skill' : 'Needs a skill definition'}</span></div><p className="style-undefined">{activeSkill?.body ?? 'No characteristics are supplied for this style yet. Add a skill to define it.'}</p>{activeStyle?.skillId && <button className="update-inline" onClick={() => openUpdate(activeStyle)}>Update skill <Icon name="edit" size={14}/></button>}</div>
              <AgentPreview agents={agentNames}/>
              <div className="rail-card routine-rail"><div className="rail-card-head"><h3>Your routines</h3><button className="text-link" onClick={() => setScreen('routines')}>View all</button></div>{routines.slice(0, 2).map(routine => <RoutineMini key={routine.id} routine={routine} styles={styles} onClick={() => setScreen('routines')}/>)}</div>
            </div></div>}
            {screen === 'references' && <ReferencePage links={referenceLinks} setLinks={setReferenceLinks} onBack={() => setScreen('make')} notify={notify}/>}
            {screen === 'analyse' && <AnalysePage notify={notify}/>}
          </>}

          {screen === 'styles' && <section className="library-screen"><div className="page-heading"><div><span className="eyebrow">STYLE LIBRARY</span><h1>Make it yours.</h1><p>Save skills as reusable styles for videos and routines.</p></div><button className="primary-button" onClick={() => setModal('new-style')}><Icon name="plus" size={17}/> Save a skill as style</button></div><div className="library-toolbar"><label className="search-field"><Icon name="search" size={17}/><input value={styleQuery} onChange={e => setStyleQuery(e.target.value)} placeholder="Search styles"/></label><button className={`filter-button ${onlyFavorites ? 'filter-active' : ''}`} onClick={() => setOnlyFavorites(!onlyFavorites)}><Icon name="star" size={15}/> Favorites</button><span className="result-count">{filteredStyles.length} styles</span></div><div className="style-grid">{filteredStyles.map(style => <StyleCard key={style.id} style={style} skill={skills.find(item => item.id === style.skillId)} onFavorite={() => toggleFavorite(style.id)} onUpdate={() => openUpdate(style)} onUse={() => { setActiveStyleId(style.id); setScreen('make') }}/>)}</div><div className="library-footnote"><Icon name="book" size={16}/><span>Public styles are available to everyone. Private styles are visible only to their creator. Sharing controls are a local prototype.</span></div></section>}

          {screen === 'videos' && <section className="library-screen"><div className="page-heading"><div><span className="eyebrow">VIDEO LIBRARY</span><h1>Your videos.</h1><p>See what’s in progress and open a video to fine-tune it.</p></div><button className="primary-button" onClick={() => setScreen('make')}><Icon name="plus" size={17}/> New video</button></div><div className="library-toolbar video-toolbar"><div className="segmented">{(['All', 'Building', 'Done'] as const).map(tab => <button key={tab} className={videoTab === tab ? 'active-segment' : ''} onClick={() => setVideoTab(tab)}>{tab}{tab === 'Building' && <span className="tab-count">{videos.filter(v => v.status === 'Building').length}</span>}</button>)}</div><label className="search-field" id="video-search"><Icon name="search" size={17}/><input id="video-search-input" value={videoSearch} onChange={e => setVideoSearch(e.target.value)} placeholder="Search videos"/></label><select className="select-filter" value={channelFilter} onChange={e => setChannelFilter(e.target.value)}><option>All channels</option>{Array.from(new Set(videos.map(v => v.channel))).map(c => <option key={c}>{c}</option>)}</select><select className="select-filter" value={styleFilter} onChange={e => setStyleFilter(e.target.value)}><option>All styles</option>{Array.from(new Set(videos.map(v => v.styleName))).map(s => <option key={s}>{s}</option>)}</select></div><div className="video-grid">{filteredVideos.map((video, index) => <VideoCard key={video.id} video={video} index={index} onOpen={() => { setEditorVideoId(video.id); setScreen('editor') }} onStop={() => stopProduction(video.id)} onExport={() => { setEditorVideoId(video.id); setModal('export') }}/>)}</div>{!filteredVideos.length && <EmptyState title="No videos match these filters" detail="Try a different filter or start a new video." action="Create a video" onClick={() => setScreen('make')}/>}</section>}

          {screen === 'routines' && <section className="library-screen"><div className="page-heading"><div><span className="eyebrow">RUN IT ON ITS OWN</span><h1>Routines.</h1><p>Reusable setups keep a style, format and review mode together.</p></div><button className="primary-button" onClick={() => setModal('new-routine')}><Icon name="plus" size={17}/> Set up routine</button></div><div className="routine-grid">{routines.map(routine => <RoutineCard key={routine.id} routine={routine} style={styles.find(s => s.id === routine.styleId)} onOpen={() => { setActiveStyleId(routine.styleId); setFormat(routine.format); setReview(routine.review); setScreen('make') }}/>)}</div><div className="library-footnote"><Icon name="spark" size={16}/><span>Updating a style’s skill changes the skill used by routines linked to that style. Existing video snapshots stay unchanged.</span></div></section>}

          {screen === 'editor' && editorVideo && <section className="editor-screen"><div className="editor-heading"><button className="back-link" onClick={() => setScreen('videos')}>‹ &nbsp;Back to videos</button><div className="editor-title-line"><div><span className="eyebrow">{editorVideo.format.toUpperCase()} VIDEO · {editorVideo.status.toUpperCase()}</span><h1>{editorVideo.title}</h1><p>Style: {editorVideo.styleName} <span className="bullet-sep">·</span> Skill snapshot saved with this video</p></div><div className="editor-actions">{editorVideo.status === 'Building' && <button className="quiet-button stop-button" onClick={() => stopProduction(editorVideo.id)}><Icon name="pause" size={15}/> Stop</button>}<button className="primary-button" onClick={() => setModal('export')}><Icon name="upload" size={15}/> Export video</button></div></div></div><div className="editor-workspace"><div className="preview-workspace"><div className={`preview-player ${editorVideo.format === 'Short' ? 'portrait-player' : 'landscape-player'}`}><div className="player-art"><div className="player-glow"/><span className="player-object">{editorVideo.format === 'Short' ? '◈' : '◧'}</span><span className="player-label">{editorVideo.status === 'Building' ? 'Preview is building' : 'Video preview'}</span></div><button className="play-button" aria-label="Play preview">▶</button><div className="player-controls"><span>0:00</span><div className="scrub"><i/></div><span>{editorVideo.format === 'Short' ? '0:32' : '04:28'}</span></div></div><div className="process-tabs"><button className="active-process">Script mode</button><button onClick={() => notify('Build mode is a prototype preview.')}>Build mode</button><span className="process-ready"><i/> Build preview</span></div><div className="script-card"><div className="script-card-head"><div><b>Script and scene plan</b><small>Generated from the prompt</small></div><button className="text-link" onClick={() => notify('Editing is a prototype interaction.')}>Edit <Icon name="edit" size={14}/></button></div><p>{editorVideo.prompt}</p><div className="scene-row"><span>01</span><div><b>Opening scene</b><small>Scene details will be available when the agent workflow is connected.</small></div><span className="scene-state">Draft</span></div></div></div><aside className="editor-side"><div className="rail-card"><div className="rail-card-head"><h3>Agents working</h3><button className="dots-button" onClick={() => setAgentPanel(!agentPanel)}><Icon name="more"/></button></div>{agentPanel && <AgentProgress status={editorVideo.status}/>}</div><div className="rail-card snapshot-card"><h3>Style snapshot</h3><b>{editorVideo.styleName}</b><p>{editorVideo.skillSnapshot}</p><span className="immutable-tag"><Icon name="check" size={13}/> Saved with this video</span></div></aside></div></section>}
        </div>
      </main>
      {toast && <div className="toast"><span className="toast-check"><Icon name="check" size={15}/></span>{toast}</div>}
      {modal === 'new-style' && <Modal title="Save a skill as a style" subtitle="A saved skill will appear in the style picker." onClose={() => setModal(null)}><form className="modal-form" onSubmit={saveNewStyle}><label>Style name<input name="name" required placeholder="Give this style a name"/></label><label>Skill name<input name="skillName" required placeholder="Name the skill"/></label><label>Skill instructions<textarea name="body" required rows={4} placeholder="Write the skill instructions..."/></label><label>Visibility<select name="visibility"><option>Private</option><option>Everyone</option></select></label><p className="form-hint">Only the creator can share a style with everyone. Public sharing is shown as a prototype setting.</p><div className="modal-actions"><button type="button" className="quiet-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" type="submit">Save style</button></div></form></Modal>}
      {modal === 'update-style' && <Modal title="Update saved style" subtitle="Choose another saved skill to replace its current skill." onClose={() => setModal(null)}><form className="modal-form" onSubmit={updateStyle}><div className="replacement-summary"><span className="style-icon-square"><Icon name="layers"/></span><div><small>Updating</small><b>{styles.find(item => item.id === selectedStyleId)?.name}</b></div></div><label>Replace with<select name="replacement" required defaultValue=""><option value="" disabled>Choose another saved skill</option>{skills.filter(skill => skill.id !== styles.find(item => item.id === selectedStyleId)?.skillId).map(skill => <option value={skill.id} key={skill.id}>{skill.name}</option>)}</select></label><div className="impact-note"><Icon name="repeat" size={16}/><p><b>Routines update with this style.</b><br/>Existing videos keep the skill snapshot they were created with.</p></div><div className="modal-actions"><button type="button" className="quiet-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" type="submit" disabled={!skills.some(skill => skill.id !== styles.find(item => item.id === selectedStyleId)?.skillId)}>Replace skill</button></div></form></Modal>}
      {modal === 'new-routine' && <Modal title="Set up a routine" subtitle="Choose a style and how this routine should run." onClose={() => setModal(null)}><form className="modal-form" onSubmit={createRoutine}><label>Routine name<input name="name" required placeholder="e.g. Weekly story"/></label><label>Style<select name="style" defaultValue={activeStyleId}>{styles.map(style => <option key={style.id} value={style.id}>{style.name}</option>)}</select></label><label>Video format<select name="format" defaultValue={format}><option>Short</option><option>Long</option></select></label><label>Review mode<select name="review" defaultValue={review}><option>Every step</option><option>Key checkpoints</option><option>Hands-off</option></select></label><div className="modal-actions"><button type="button" className="quiet-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" type="submit">Save routine</button></div></form></Modal>}
      {modal === 'export' && <Modal title="Export video" subtitle="Choose an output format for your video." onClose={() => setModal(null)}><div className="modal-form"><div className="export-file"><span className="export-icon"><Icon name="film"/></span><div><b>{editorVideo?.title ?? 'Video'}</b><small>{editorVideo?.format} format · video preview</small></div></div><label>Video format<select value={exportFormat} onChange={e => setExportFormat(e.target.value)}><option>MP4 · 1080p</option><option>MP4 · 720p</option><option>WebM · 1080p</option></select></label><div className="export-notice">Export controls are a prototype. A video rendering backend is not connected.</div><div className="modal-actions"><button className="quiet-button" onClick={() => setModal(null)}>Close</button><button className="primary-button" onClick={() => { setModal(null); notify('Export is a prototype; no video file was generated.') }}><Icon name="upload" size={15}/> Export</button></div></div></Modal>}
    </div>
  )
}

const agentNames = ['Coordinator', 'Scriptwriter', 'Storyboard', 'Visuals', 'Audio', 'Assembly']
function screenLabel(screen: Screen) { return ({ make: 'Create video', references: 'References', analyse: 'Analyse', videos: 'Videos', styles: 'Styles', routines: 'Routines', editor: 'Video editor' })[screen] }
function NavButton({ active, icon, label, badge, onClick }: { active: boolean; icon: string; label: string; badge?: number; onClick: () => void }) { return <button className={`nav-button ${active ? 'nav-active' : ''}`} onClick={onClick}><Icon name={icon}/><span>{label}</span>{badge !== undefined && <span className="nav-badge">{badge}</span>}</button> }
function ModeTab({ selected, icon, label, onClick }: { selected: boolean; icon: string; label: string; onClick: () => void }) { return <button role="tab" aria-selected={selected} className={`mode-tab ${selected ? 'mode-active' : ''}`} onClick={onClick}><Icon name={icon} size={16}/>{label}</button> }
function FormatCard({ value, current, icon, title, detail, onClick }: { value: Format; current: Format; icon: string; title: string; detail: string; onClick: () => void }) { return <button type="button" className={`format-card ${value === current ? 'format-selected' : ''}`} onClick={onClick}><span className="format-icon">{icon}</span><span><b>{title}</b><small>{detail}</small></span><span className="radio-mark"/></button> }
function ReviewChoices({ value, onChange }: { value: ReviewMode; onChange: (value: ReviewMode) => void }) { const choices: [ReviewMode, string, string][] = [['Every step', 'Step by step', 'Review each stage before the next begins.'], ['Key checkpoints', 'Key checkpoints', 'Review the script and the finished preview.'], ['Hands-off', 'Run on its own', 'Let the workflow move through each stage.']]; return <div className="review-options" id="review-modes">{choices.map(([mode, title, detail]) => <button type="button" key={mode} className={`review-option ${value === mode ? 'review-selected' : ''}`} onClick={() => onChange(mode)}><span className="radio-mark"/><span><b>{title}</b><small>{detail}</small></span></button>)}</div> }
function AgentPreview({ agents }: { agents: string[] }) { return <div className="rail-card agent-preview"><div className="rail-card-head"><div><h3>Agent workflow</h3><small>Working together, step by step</small></div><span className="agents-count">{agents.length} agents</span></div><div className="agent-stack">{agents.slice(0, 4).map((agent, index) => <div className="agent-row" key={agent}><span className={`agent-avatar agent-${index}`}>{['✳','S','B','V'][index]}</span><span className="agent-copy"><b>{agent}</b><small>{['Plans the run', 'Builds the script', 'Maps out scenes', 'Prepares visuals'][index]}</small></span><span className="agent-wait">Ready</span></div>)}</div><div className="agent-footer"><span><i className="green-dot"/> Waiting for your prompt</span><button className="text-link" onClick={() => window.alert('Agent settings are a prototype. Agent responsibilities are listed in this preview.')}>View agents <Icon name="chevron" size={14}/></button></div></div> }
function RoutineMini({ routine, styles, onClick }: { routine: Routine; styles: Style[]; onClick: () => void }) { const style = styles.find(s => s.id === routine.styleId); return <button className="routine-mini" onClick={onClick}><span className="routine-dot"/><span><b>{routine.name}</b><small>{style?.name ?? 'Style removed'} · {routine.format}</small></span><Icon name="chevron" size={15}/></button> }
function StyleCard({ style, skill, onFavorite, onUpdate, onUse }: { style: Style; skill?: Skill; onFavorite: () => void; onUpdate: () => void; onUse: () => void }) { return <article className="style-card"><div className={`style-card-art art-${style.id.slice(-4)}`}><button className={`favorite-button ${style.favorite ? 'favorited' : ''}`} title={style.favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={onFavorite}><Icon name="star" size={16}/></button><div className="style-art-mark">{style.name.slice(0, 1)}</div><span className="art-caption">{style.builtIn ? 'STYLE' : 'SAVED SKILL'}</span></div><div className="style-card-body"><div className="style-name-row"><h3>{style.name}</h3><span className={`visibility-pill ${style.visibility === 'Everyone' ? 'public-pill' : ''}`}>{style.visibility}</span></div><p className="style-card-desc">{skill?.body ?? (style.builtIn ? 'Characteristics to be defined by the creator.' : 'No skill is currently attached.')}</p><div className="style-owner"><span className="owner-dot">{style.owner.slice(0, 1)}</span>{style.owner}<span className="owner-sep">·</span>{style.builtIn ? 'Built-in reference' : 'Saved skill'}</div><div className="style-card-actions">{style.skillId && <button className="quiet-button small-quiet" onClick={onUpdate}><Icon name="edit" size={14}/> Update</button>}<button className="use-style-button" onClick={onUse}>Use style <Icon name="chevron" size={14}/></button></div></div></article> }
function VideoCard({ video, index, onOpen, onStop, onExport }: { video: Video; index: number; onOpen: () => void; onStop: () => void; onExport: () => void }) { return <article className="video-card"><button className={`video-thumb thumb-${index % 4} ${video.format === 'Short' ? 'thumb-portrait' : ''}`} onClick={onOpen}><span className="thumb-shape shape-a"/><span className="thumb-shape shape-b"/><span className="thumb-mark">{video.format === 'Short' ? '9:16' : '16:9'}</span><span className={`status-pill ${video.status === 'Ready' ? 'status-ready' : video.status === 'Stopped' ? 'status-stopped' : 'status-building'}`}><i/>{video.status}</span><span className="thumb-play">▶</span></button><div className="video-card-body"><div className="video-title-row"><button className="video-title" onClick={onOpen}>{video.title}</button><button className="dots-button" onClick={video.status === 'Ready' ? onExport : onStop} title={video.status === 'Ready' ? 'Export' : 'Stop'}><Icon name="more"/></button></div><div className="video-meta"><span>{video.styleName}</span><span>·</span><span>{video.channel}</span></div><div className="video-card-bottom"><span>{video.created}</span><button className="text-link" onClick={onOpen}>{video.status === 'Ready' ? 'Fine-tune' : 'View progress'} <Icon name="chevron" size={13}/></button></div></div></article> }
function RoutineCard({ routine, style, onOpen }: { routine: Routine; style?: Style; onOpen: () => void }) { return <article className="routine-card"><div className="routine-card-top"><span className="routine-card-icon"><Icon name="repeat"/></span><span className="running-tag"><i/> Ready</span></div><h3>{routine.name}</h3><p>{style?.name ?? 'Style unavailable'}</p><div className="routine-chips"><span>{routine.format} form</span><span>{routine.review}</span></div><div className="routine-card-bottom"><span>{routine.channel}</span><button className="text-link" onClick={onOpen}>Open routine <Icon name="chevron" size={14}/></button></div></article> }
function AgentProgress({ status }: { status: VideoStatus }) { const stages = ['Coordinator', 'Scriptwriter', 'Storyboard', 'Visuals', 'Audio', 'Assembly']; return <div className="progress-agent-list">{stages.map((name, index) => { const completed = status === 'Ready' || (status === 'Building' && index < 2); const working = status === 'Building' && index === 2; return <div className="progress-agent" key={name}><span className={`progress-check ${completed ? 'is-done' : working ? 'is-working' : ''}`}>{completed ? <Icon name="check" size={12}/> : index + 1}</span><div><b>{name}</b><small>{completed ? 'Complete' : working ? 'Working now' : status === 'Stopped' ? 'Stopped' : 'Waiting'}</small></div>{working && <span className="tiny-spinner"/>}</div>})}</div> }
function EmptyState({ title, detail, action, onClick }: { title: string; detail: string; action: string; onClick: () => void }) { return <div className="empty-state"><span className="empty-icon"><Icon name="film" size={23}/></span><h3>{title}</h3><p>{detail}</p><button className="quiet-button" onClick={onClick}>{action} <Icon name="chevron" size={14}/></button></div> }
function Modal({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: ReactNode }) { return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}><section className="modal-card" role="dialog" aria-modal="true" aria-label={title}><div className="modal-header"><div><span className="eyebrow">CUBERIZE</span><h2>{title}</h2><p>{subtitle}</p></div><button className="icon-button close-modal" onClick={onClose} aria-label="Close">×</button></div>{children}</section></div> }
function ReferencePage({ links, setLinks, onBack, notify }: { links: string; setLinks: (v: string) => void; onBack: () => void; notify: (v: string) => void }) { return <section className="simple-panel"><div className="simple-icon purple-icon"><Icon name="book" size={23}/></div><span className="eyebrow">REFERENCE MODE</span><h2>Bring examples into the conversation.</h2><p>Add links or notes to help guide a future video. Reference analysis is a prototype and is not connected yet.</p><label className="field-label">Reference links<textarea rows={3} value={links} onChange={e => setLinks(e.target.value)} placeholder="Paste a YouTube link or one per line"/></label><div className="simple-actions"><button className="quiet-button" onClick={onBack}>Back to Make</button><button className="primary-button" onClick={() => notify('Reference analysis is a prototype; links are only saved in this session.')}>Add references <Icon name="chevron" size={14}/></button></div></section> }
function AnalysePage({ notify }: { notify: (v: string) => void }) { const [links, setLinks] = useState(''); const [question, setQuestion] = useState(''); return <section className="simple-panel"><div className="simple-icon orange-icon"><Icon name="search" size={23}/></div><span className="eyebrow">ANALYSE MODE</span><h2>What should the agents look at?</h2><p>Add videos and an optional question. The analysis result view is not connected yet.</p><label className="field-label">Video links<input value={links} onChange={e => setLinks(e.target.value)} placeholder="Paste video links"/></label><label className="field-label">What should it look at? <span className="optional-label">Optional</span><textarea rows={3} value={question} onChange={e => setQuestion(e.target.value)} placeholder="What would you like to learn from these videos?"/></label><div className="simple-actions"><button className="primary-button" onClick={() => notify('Analysis is a prototype; no videos were analyzed.')}>Analyse videos <Icon name="chevron" size={14}/></button></div></section> }

export default App

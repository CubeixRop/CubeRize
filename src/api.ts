export type VideoFormat = 'short' | 'long'
export type ReviewMode = 'each_stage' | 'key_stages' | 'hands_off'
export type RunState = 'queued' | 'running' | 'waiting_review' | 'waiting_agent' | 'complete' | 'failed' | 'stopped'
export type StageState = RunState
export type RoutineSchedule = { enabled: boolean; days: number[]; local_time: string; per_day: 1 | 2 | 3; source: 'idea_list' | 'recordings_folder' | 'channel_manager'; timezone: string }

export type Skill = {
  id: string
  name: string
  instructions: string
  description: string
  owner_id: string
  version: number
}

export type Style = {
  id: string
  name: string
  skill_id: string | null
  needs_definition: boolean
  favorite: boolean
  visibility: 'private' | 'everyone'
  owner_id: string
  version: number
  imported_from?: StyleProvenance | null
}

export type StyleProvenance = { style_name: string; style_version: number; skill_name: string; skill_version: number; exported_at: string }
export type PortableStyleFile = {
  format: 'cuberize-style'
  format_version: 1
  shared_with: 'everyone'
  style: { name: string; category: string }
  skill: { name: string; instructions: string; description: string }
  provenance: StyleProvenance
}
export const PORTABLE_STYLE_MAX_BYTES = 262144

export type Routine = {
  id: string
  name: string
  style_id: string
  video_format: VideoFormat
  prompt: string
  review_mode: ReviewMode
  duration_seconds: number
  ideas: string[]
  schedule: RoutineSchedule
  channel: string
  spaces: RoutineSpace[]
  idea_cursor: number
  last_scheduled_on: string | null
  last_run_at: string | null
  scheduler_error: string | null
  owner_id: string
}
export type AgentMode = { effort: 'auto' | 'none' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh' | 'max'; thinking: 'auto' | 'adaptive' | 'between_tools' | 'disabled' | 'enabled'; budget_tokens: number }
export type RoutineSpace = { id: string; name: string; agent_instructions: Partial<Record<'script' | 'storyboard' | 'visuals' | 'audio' | 'assembly' | 'qa', string>>; agent_modes?: Partial<Record<'script' | 'storyboard' | 'visuals', AgentMode>> }
export type RoutineInput = Pick<Routine, 'name' | 'style_id' | 'video_format' | 'prompt' | 'review_mode' | 'duration_seconds' | 'ideas' | 'schedule' | 'channel' | 'spaces'>

export type Scene = { id: string; narration: string; visual: string; duration_seconds: number }
export type ExportOptions = { filename: string; format: 'original' | 'vertical'; resolution: 'native' | '4k'; captions: boolean; audio: boolean; shots: boolean }

export type Video = {
  id: string
  title: string
  status: 'building' | 'waiting_review' | 'ready' | 'failed' | 'stopped'
  run_id: string
  video_format: VideoFormat
  style_id: string
  style_name_snapshot: string
  skill_id_snapshot: string
  skill_version_snapshot: number
  skill_instructions_snapshot: string
  prompt: string
  scenes: Scene[]
  duration_seconds: number
  output_url: string | null
  thumbnail_url: string | null
  channel: string
  created_at: string
  routine_id: string | null
}

export type Stage = {
  id: string
  state: StageState
  artifact_refs: string[]
  result: Record<string, unknown> & {
    engine?: 'rust'
    engine_version?: string
    verified?: boolean
    width?: number
    height?: number
    voiced_scenes?: number
    scene_count?: number
    audio_warning?: string | null
  }
  error?: string | null
  assistant_identity?: 'codex' | 'other' | null
}

export type WorkflowRun = {
  id: string
  video_id: string
  title: string
  state: RunState
  review_mode: ReviewMode
  agent_mode?: 'provider' | 'assistant'
  stages: Stage[]
  error?: string | null
  guidance?: { id: string; message: string; created_at: string; applies_from_stage: string }[]
  spaces_snapshot?: RoutineSpace[]
}

export type Bootstrap = {
  skills: Skill[]
  styles: Style[]
  routines: Routine[]
  videos: Video[]
  runs: WorkflowRun[]
  capabilities: {
    engine?: { name: 'rust'; version: string; stages: string[] }
    ffmpeg?: boolean
    ffprobe?: boolean
    tts?: boolean
    [key: string]: unknown
  }
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new ApiError('CubeRize local API is unavailable. Start or restart the local server, then retry.', 0)
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { detail?: unknown } | null
    const detail = typeof payload?.detail === 'string' ? payload.detail : `Request failed (${response.status})`
    throw new ApiError(detail, response.status)
  }
  return response.json() as Promise<T>
}

export const api = {
  bootstrap: () => request<Bootstrap>('/api/bootstrap'),
  testAgentConnection: () => request<{ connected: boolean; model: string; message: string }>('/api/agent/connection-test', { method: 'POST' }),
  connectAgent: (body: { base_url: string; model: string; api_key: string }) => request<{ connected: boolean; model: string; message: string }>('/api/agent/connection', { method: 'POST', body: JSON.stringify(body) }),
  listAgentModels: () => request<{ models: string[]; selected: string }>('/api/agent/models'),
  selectAgentModel: (model: string) => request<{ configured: boolean; model?: string; mode: string }>('/api/agent/model', { method: 'PUT', body: JSON.stringify({ model }) }),
  createSkill: (body: Pick<Skill, 'name' | 'instructions' | 'description'>) => request<Skill>('/api/skills', { method: 'POST', body: JSON.stringify(body) }),
  createStyle: (body: { name: string; skill_id: string; visibility: Style['visibility'] }) => request<Style>('/api/styles', { method: 'POST', body: JSON.stringify(body) }),
  updateStyleSkill: (styleId: string, skill_id: string) => request<Style>(`/api/styles/${styleId}/skill`, { method: 'PUT', body: JSON.stringify({ skill_id }) }),
  patchStyle: (styleId: string, body: Partial<Pick<Style, 'favorite' | 'visibility'>>) => request<Style>(`/api/styles/${styleId}`, { method: 'PATCH', body: JSON.stringify(body) }),
  exportStyle: (styleId: string) => request<PortableStyleFile>(`/api/styles/${styleId}/export`),
  importStyle: (fileText: string) => request<Style>('/api/styles/import', { method: 'POST', body: fileText }),
  createRoutine: (body: RoutineInput) => request<Routine>('/api/routines', { method: 'POST', body: JSON.stringify(body) }),
  updateRoutine: (routineId: string, body: RoutineInput) => request<Routine>(`/api/routines/${routineId}`, { method: 'PUT', body: JSON.stringify(body) }),
  runRoutine: (routineId: string) => request<WorkflowRun>(`/api/routines/${routineId}/run`, { method: 'POST' }),
  createRun: (body: { title: string; prompt: string; style_id: string; video_format: VideoFormat; review_mode: ReviewMode; duration_seconds: number; routine_id?: string; agent_mode?: 'provider' | 'assistant' }) => request<WorkflowRun>('/api/runs', { method: 'POST', body: JSON.stringify(body) }),
  getRun: (runId: string) => request<WorkflowRun>(`/api/runs/${runId}`),
  approveRun: (runId: string) => request<WorkflowRun>(`/api/runs/${runId}/approve`, { method: 'POST' }),
  guideRun: (runId: string, message: string) => request<WorkflowRun>(`/api/runs/${runId}/guidance`, { method: 'POST', body: JSON.stringify({ message }) }),
  stopRun: (runId: string) => request<WorkflowRun>(`/api/runs/${runId}/stop`, { method: 'POST' }),
  updateScenes: (videoId: string, scenes: Scene[]) => request<Video>(`/api/videos/${videoId}/scenes`, { method: 'PUT', body: JSON.stringify({ scenes }) }),
  rebuildVideo: (videoId: string) => request<WorkflowRun>(`/api/videos/${videoId}/rebuild`, { method: 'POST' }),
  exportVideo: (videoId: string, options?: ExportOptions) => request<{ download_url: string; filename: string }>('/api/exports', { method: 'POST', body: JSON.stringify({ video_id: videoId, container: 'mp4', options }) }),
}

import type { AgentMode, RoutineSchedule } from './api'

export type { AgentMode, RoutineSchedule }
export type RoutineAgentId = 'script' | 'storyboard' | 'visuals' | 'audio' | 'assembly' | 'qa'
export type RoutineSpace = { id: string; name: string; agent_instructions: Partial<Record<RoutineAgentId, string>>; agent_modes?: Partial<Record<'script' | 'storyboard' | 'visuals', AgentMode>> }
export type RoutineSetupValues = { name: string; channel: string; style_id: string; video_format: 'short' | 'long'; duration_seconds: number; prompt: string; review_mode: 'each_stage' | 'key_stages' | 'hands_off'; ideas: string[]; schedule: RoutineSchedule; spaces: RoutineSpace[] }
export const routineAgents: { id: RoutineAgentId; name: string; shortName: string; description: string }[] = [
  { id: 'script', name: 'Script Writer', shortName: 'Script', description: 'Writes narration from the idea and saved style.' },
  { id: 'storyboard', name: 'Storyboard', shortName: 'Storyboard', description: 'Divides narration into timed scenes.' },
  { id: 'visuals', name: 'Visual Director', shortName: 'Visuals', description: 'Plans the objects and visual direction in each scene.' },
  { id: 'audio', name: 'Audio Prep', shortName: 'Audio', description: 'Prepares narration for the local speech renderer.' },
  { id: 'assembly', name: 'Assembly', shortName: 'Render', description: 'Renders the video and poster with local tools.' },
  { id: 'qa', name: 'Quality Check', shortName: 'Review', description: 'Checks the completed output before it enters Videos.' },
]
export function newRoutineSpace(name = 'Production'): RoutineSpace {
  return { id: crypto.randomUUID(), name, agent_instructions: {}, agent_modes: {} }
}
export const routineDayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export function scheduleSummary(schedule: RoutineSchedule) {
  if (!schedule.enabled) return 'Run on its own is off'
  const days = schedule.days.length === 7 ? 'Every day' : schedule.days.map(day => routineDayNames[day]).join(', ')
  return `${days} · ${schedule.local_time} · ${schedule.per_day} video${schedule.per_day === 1 ? '' : 's'} per day`
}

import type { RoutineAgentId } from './routineTypes'

// The HTML room controls share this coordinate system with the illustration.
export const officeRoomLabels: { id: RoutineAgentId; x: number; y: number }[] = [
  { id: 'script', x: 35.1, y: 45.7 },
  { id: 'storyboard', x: 51.1, y: 57 },
  { id: 'visuals', x: 67.1, y: 68.3 },
  { id: 'audio', x: 17.5, y: 58.1 },
  { id: 'assembly', x: 33.5, y: 69.5 },
  { id: 'qa', x: 49.5, y: 80.8 },
]

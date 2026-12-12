import { useId } from 'react'
import type { RoutineAgentId } from './routineTypes'
import codexMark from './assets/codex-mark.png'

type Point = [number, number, number?]
type Room = { id: RoutineAgentId; u: number; v: number; floor: string; accent: string }


const rooms: Room[] = [
  { id: 'script', u: 9, v: 9, floor: '#292b2d', accent: '#9ca99d' },
  { id: 'storyboard', u: 207, v: 9, floor: '#282a30', accent: '#a29aab' },
  { id: 'visuals', u: 405, v: 9, floor: '#282d2f', accent: '#92adab' },
  { id: 'audio', u: 9, v: 227, floor: '#272b2b', accent: '#a1ad9b' },
  { id: 'assembly', u: 207, v: 227, floor: '#2b292e', accent: '#b4a2a0' },
  { id: 'qa', u: 405, v: 227, floor: '#282e2d', accent: '#9bb4a6' },
]

function project(u: number, v: number, z = 0) {
  return { x: 435 + (u - v) * .8, y: 220 + (u + v) * .43 - z }
}

function points(vertices: Point[]) {
  return vertices.map(([u, v, z]) => { const p = project(u, v, z); return `${p.x},${p.y}` }).join(' ')
}

function Plane({ vertices, fill, stroke, opacity = 1, strokeWidth = 1 }: { vertices: Point[]; fill: string; stroke?: string; opacity?: number; strokeWidth?: number }) {
  return <polygon points={points(vertices)} fill={fill} stroke={stroke} opacity={opacity} strokeWidth={strokeWidth} strokeLinejoin="round" />
}

function Edge({ from, to, stroke = '#434747', opacity = 1, width = 1 }: { from: Point; to: Point; stroke?: string; opacity?: number; width?: number }) {
  const a = project(...from), b = project(...to)
  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={stroke} strokeWidth={width} opacity={opacity} />
}

function Block({ u, v, w, d, h, z = 0, top = '#44484a', side = '#292d2f', front = '#34383a', stroke }: { u: number; v: number; w: number; d: number; h: number; z?: number; top?: string; side?: string; front?: string; stroke?: string }) {
  return <g>
    <Plane vertices={[[u + w, v, z], [u + w, v + d, z], [u + w, v + d, z + h], [u + w, v, z + h]]} fill={side} stroke={stroke} />
    <Plane vertices={[[u, v + d, z], [u + w, v + d, z], [u + w, v + d, z + h], [u, v + d, z + h]]} fill={front} stroke={stroke} />
    <Plane vertices={[[u, v, z + h], [u + w, v, z + h], [u + w, v + d, z + h], [u, v + d, z + h]]} fill={top} stroke={stroke} />
  </g>
}

function Robot({ u, v, accent, turned = false, codex = false }: { u: number; v: number; accent: string; turned?: boolean; codex?: boolean }) {
  const p = project(u, v)
  if (codex) return <g transform={`translate(${p.x} ${p.y})`} data-agent-brand="codex">
    <ellipse cy="3" rx="15" ry="6" fill="#080a0b" opacity=".5" />
    <path d="M-6-4 0-8 7-4 7 4 0 7-6 3Z" fill="#929c96" />
    <path d="M-14-12-11-14M12-14 16-11M-4 4-5 8M5 4 7 7" stroke="#b6c7be" strokeWidth="3" strokeLinecap="round" />
    <rect x="-14" y="-32" width="29" height="29" rx="7" fill="#121718" stroke="#b4c8bd" strokeWidth="1.2" />
    <image href={codexMark} x="-10" y="-28" width="21" height="21" />
  </g>
  return <g transform={`translate(${p.x} ${p.y})`}>
    <ellipse cy="3" rx="11" ry="5" fill="#080a0b" opacity=".45" />
    <path d="M-6-5 1-8 8-4 8 3 1 7-6 3Z" fill="#343a3c" />
    <path d="M-6-5 1-1 8-4 1-8Z" fill="#5a6363" />
    <path d="M-9-17-1-21 10-16 10-6 2-2-9-7Z" fill={accent} />
    <path d="M-9-17 2-12 10-16-1-21Z" fill="#d2d5ca" opacity=".25" />
    <path d="M2-12 10-16 10-6 2-2Z" fill="#050a0b" opacity=".28" />
    <path d="M-12-14-9-15-9-9-12-8ZM10-13 13-12 13-7 10-6Z" fill={accent} />
    {turned ? <path d="M-5-13-1-11M-5-10-1-8" stroke="#374440" strokeWidth="1.4" /> : <>
      <path d="M-6-13-4-12-4-9-6-10ZM-1-11 1-10 1-7-1-8Z" fill="#172322" />
      <path d="M-5-6-1-4" stroke="#e6e9dc" strokeOpacity=".65" strokeWidth="1" />
    </>}
    <path d="M-1-22-1-25" stroke="#838f88" strokeWidth="1" />
    <circle cx="-1" cy="-25" r="1.3" fill={accent} />
  </g>
}

function Monitor({ u, v, z = 23, accent = '#9fb9ad', kind = 'lines', width = 24 }: { u: number; v: number; z?: number; accent?: string; kind?: 'lines' | 'frames' | 'wave' | 'timeline'; width?: number }) {
  return <g>
    <Block u={u + width / 2 - 2} v={v + 2} w={4} d={5} h={3} z={z} top="#525a58" front="#2c3231" />
    <Edge from={[u + width / 2, v + 3, z + 3]} to={[u + width / 2, v + 3, z + 10]} stroke="#69716d" width={2} />
    <Plane vertices={[[u, v, z + 8], [u + width, v, z + 8], [u + width, v, z + 27], [u, v, z + 27]]} fill="#11191a" stroke="#5e6765" strokeWidth={1.2} />
    <Plane vertices={[[u + 2, v - .1, z + 10], [u + width - 2, v - .1, z + 10], [u + width - 2, v - .1, z + 25], [u + 2, v - .1, z + 25]]} fill="#20322f" />
    {kind === 'lines' && [0, 1, 2].map(i => <Edge key={i} from={[u + 4, v - .2, z + 21 - i * 4]} to={[u + width - 5 - i * 3, v - .2, z + 21 - i * 4]} stroke={accent} opacity={i ? .5 : .9} width={1.3} />)}
    {kind === 'frames' && <>
      <Plane vertices={[[u + 4, v - .2, z + 12], [u + width / 2 - 1, v - .2, z + 12], [u + width / 2 - 1, v - .2, z + 22], [u + 4, v - .2, z + 22]]} fill={accent} opacity={.55} />
      <Plane vertices={[[u + width / 2 + 2, v - .2, z + 12], [u + width - 4, v - .2, z + 12], [u + width - 4, v - .2, z + 22], [u + width / 2 + 2, v - .2, z + 22]]} fill={accent} opacity={.25} />
    </>}
    {kind === 'wave' && [0, 1, 2, 3, 4, 5, 6].map(i => <Edge key={i} from={[u + 4 + i * 2.8, v - .2, z + 16 - [2, 4, 1, 5, 3, 6, 2][i] / 2]} to={[u + 4 + i * 2.8, v - .2, z + 16 + [2, 4, 1, 5, 3, 6, 2][i] / 2]} stroke={accent} opacity={.8} width={1.2} />)}
    {kind === 'timeline' && [0, 1, 2].map(i => <Edge key={i} from={[u + 4 + i * 2, v - .2, z + 20 - i * 4]} to={[u + width - 4 - i * 2, v - .2, z + 20 - i * 4]} stroke={accent} opacity={.8 - i * .15} width={2} />)}
  </g>
}

function Desk({ u, v, accent, kind, paper = false, codex = false }: { u: number; v: number; accent: string; kind: 'lines' | 'frames' | 'wave' | 'timeline'; paper?: boolean; codex?: boolean }) {
  return <g>
    <Plane vertices={[[u - 3, v - 3], [u + 62, v - 3], [u + 62, v + 33], [u - 3, v + 33]]} fill="#101315" opacity={.35} />
    <Block u={u + 3} v={v + 4} w={4} d={24} h={18} top="#4d5151" side="#242829" front="#303434" />
    <Block u={u + 49} v={v + 4} w={4} d={24} h={18} top="#4d5151" side="#242829" front="#303434" />
    <Block u={u} v={v} w={58} d={30} h={4} z={18} top="#444a4b" front="#303536" side="#262b2d" />
    <Monitor u={u + 9} v={v + 7} accent={accent} kind={kind} />
    <Block u={u + 13} v={v + 20} w={18} d={5} h={.7} z={22} top="#6c7573" front="#383d3d" />
    <Block u={u + 43} v={v + 19} w={4} d={5} h={1} z={22} top="#8c9791" front="#3c4642" />
    {paper && <>
      <Plane vertices={[[u + 38, v + 4, 22.5], [u + 50, v + 4, 22.5], [u + 50, v + 16, 22.5], [u + 38, v + 16, 22.5]]} fill="#bbb8a5" opacity={.7} />
      <Edge from={[u + 40, v + 7, 23]} to={[u + 48, v + 7, 23]} stroke="#66695d" />
      <Edge from={[u + 40, v + 10, 23]} to={[u + 46, v + 10, 23]} stroke="#66695d" />
    </>}
    <Block u={u + 21} v={v + 35} w={18} d={14} h={8} z={3} top="#444b49" front="#252b2a" side="#212625" />
    <Robot u={u + 31} v={v + 44} accent={accent} codex={codex} />
  </g>
}

function Plant({ u, v, size = 1 }: { u: number; v: number; size?: number }) {
  const p = project(u, v)
  return <g transform={`translate(${p.x} ${p.y}) scale(${size})`}>
    <ellipse rx="11" ry="5" cy="3" fill="#080c0a" opacity=".5" />
    <path d="M-7-10 8-10 6 1 0 5-6 1Z" fill="#414a44" />
    <ellipse cy="-10" rx="8" ry="4" fill="#656d61" />
    <path d="M0-10 0-30M0-16-9-24M0-22 8-30" stroke="#5f8c72" strokeWidth="2" />
    <path d="M0-30-5-40-8-34-5-27ZM2-25 4-38 11-35 9-28ZM-5-20-15-29-17-22-11-16ZM2-15 13-27 15-19 9-13Z" fill="#83b898" />
    <path d="M0-17-3-31 4-27 6-19Z" fill="#abd0ad" />
  </g>
}

function Glass({ u, v, length, axis = 'u', height = 35 }: { u: number; v: number; length: number; axis?: 'u' | 'v'; height?: number }) {
  const end: Point = axis === 'u' ? [u + length, v] : [u, v + length]
  return <g>
    <Plane vertices={[[u, v], end, [end[0], end[1], height], [u, v, height]]} fill="#b5c6c0" opacity={.045} stroke="#839891" strokeWidth={.8} />
    <Edge from={[u, v, height]} to={[end[0], end[1], height]} stroke="#91aaa0" opacity={.4} />
    {[0, .5, 1].map(step => <Edge key={step} from={[u + (end[0] - u) * step, v + (end[1] - v) * step]} to={[u + (end[0] - u) * step, v + (end[1] - v) * step, height]} stroke="#a1b0aa" opacity={.2} />)}
  </g>
}

function Speaker({ u, v }: { u: number; v: number }) {
  const p = project(u, v, 9)
  return <g>
    <Block u={u} v={v} w={12} d={13} h={32} top="#414344" front="#161c1c" side="#272c2d" />
    <ellipse cx={p.x + 2} cy={p.y - 4} rx="3.8" ry="5" fill="#323b39" stroke="#535d59" strokeWidth=".7" />
    <ellipse cx={p.x + 2} cy={p.y - 17} rx="2" ry="2.6" fill="#66716b" />
  </g>
}

function RoomFurniture({ room, codex = false }: { room: Room; codex?: boolean }) {
  const { u, v, id, accent } = room
  const kind = id === 'audio' ? 'wave' : id === 'assembly' || id === 'qa' ? 'timeline' : id === 'storyboard' || id === 'visuals' ? 'frames' : 'lines'
  return <g>
    {id === 'script' && <>
      <Block u={u + 20} v={v + 16} w={114} d={12} h={23} top="#4a4c45" front="#30332f" side="#242825" />
      {[0, 1, 2, 3, 4, 5].map(i => <Block key={i} u={u + 29 + i * 14} v={v + 18} w={7} d={7} h={13 + i % 3 * 2} z={23} top="#a29d89" front={i % 2 ? '#8b9080' : '#626b62'} side="#464d45" />)}
    </>}
    {id === 'storyboard' && <>
      <Block u={u + 22} v={v + 14} w={128} d={8} h={38} top="#55534e" front="#3d403b" side="#2f3531" />
      {[0, 1, 2, 3].map(i => <Plane key={i} vertices={[[u + 31 + i * 27, v + 23, 13], [u + 51 + i * 27, v + 23, 13], [u + 51 + i * 27, v + 23, 31], [u + 31 + i * 27, v + 23, 31]]} fill={i === 2 ? '#879187' : '#b3ae9a'} opacity={.7} />)}
    </>}
    {id === 'visuals' && <>
      <Monitor u={u + 30} v={v + 15} z={12} accent={accent} kind="frames" width={86} />
      <Block u={u + 18} v={v + 16} w={112} d={18} h={12} top="#3d4443" front="#2e3532" />
    </>}
    {id === 'audio' && <>
      <Speaker u={u + 20} v={v + 29} /><Speaker u={u + 148} v={v + 29} />
      <Block u={u + 53} v={v + 21} w={77} d={23} h={18} top="#343d3a" front="#232b28" />
      {[0, 1, 2, 3, 4, 5, 6].map(i => <Edge key={i} from={[u + 60 + i * 9, v + 25, 19]} to={[u + 60 + i * 9, v + 38, 19]} stroke="#819c8c" opacity={.65} width={1.5} />)}
    </>}
    {id === 'assembly' && <>
      <Block u={u + 23} v={v + 14} w={26} d={18} h={42} top="#414447" front="#202528" side="#2e3436" />
      <Block u={u + 54} v={v + 14} w={26} d={18} h={42} top="#414447" front="#202528" side="#2e3436" />
      {[0, 1, 2, 3].map(i => <g key={i}><Edge from={[u + 27, v + 33, 9 + i * 8]} to={[u + 43, v + 33, 9 + i * 8]} stroke="#57635d" /><Edge from={[u + 58, v + 33, 9 + i * 8]} to={[u + 74, v + 33, 9 + i * 8]} stroke="#57635d" /></g>)}
      <Monitor u={u + 104} v={v + 23} z={5} accent={accent} kind="timeline" width={45} />
    </>}
    {id === 'qa' && <>
      <Monitor u={u + 35} v={v + 19} z={13} accent={accent} kind="frames" width={94} />
      <Block u={u + 26} v={v + 21} w={110} d={16} h={13} top="#444c46" front="#2b322e" />
      <Plane vertices={[[u + 136, v + 18, 22], [u + 151, v + 18, 22], [u + 151, v + 18, 41], [u + 136, v + 18, 41]]} fill="#bdc1ad" opacity={.8} />
      {[0, 1, 2].map(i => <Edge key={i} from={[u + 139, v + 17.8, 36 - i * 5]} to={[u + 148, v + 17.8, 36 - i * 5]} stroke="#5f7566" />)}
    </>}
    <Desk u={u + 30} v={v + 69} accent={accent} kind={kind} paper={id === 'script' || id === 'storyboard'} />
    <Desk u={u + 111} v={v + 69} accent={accent} kind={kind} paper={id === 'script' || id === 'qa'} codex={codex} />
    <Desk u={u + 73} v={v + 143} accent={accent} kind={kind} paper={id === 'storyboard'} />
  </g>
}

export default function RoutineOffice({ selectedAgentId, stageStates = {}, codexAgentIds = [] }: { selectedAgentId: RoutineAgentId; stageStates?: Partial<Record<RoutineAgentId, string>>; codexAgentIds?: string[] }) {
  const uid = useId().replace(/:/g, '')
  const windowFill = `${uid}-window`
  return <svg className="routine-office-svg" viewBox="0 0 1000 760" fill="none" aria-hidden="true" focusable="false" style={{ pointerEvents: 'none' }}>
    <defs>
      <linearGradient id={windowFill} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#b4ad8e" stopOpacity=".65" /><stop offset="1" stopColor="#71654e" stopOpacity=".3" /></linearGradient>
      <radialGradient id={`${uid}-shadow`}><stop stopColor="#000" stopOpacity=".6" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${uid}-wall-left`} x1="0" x2="1"><stop stopColor="#272a2d" /><stop offset="1" stopColor="#1c1f22" /></linearGradient>
      <linearGradient id={`${uid}-wall-right`} x1="0" x2="1"><stop stopColor="#202326" /><stop offset="1" stopColor="#292c2f" /></linearGradient>
    </defs>

    <ellipse cx="498" cy="512" rx="459" ry="190" fill={`url(#${uid}-shadow)`} />
    <Block u={-5} v={-5} w={610} d={450} h={17} z={-19} top="#1c2022" side="#171b1d" front="#14191a" stroke="#303638" />
    <Plane vertices={[[0, 0], [0, 440], [0, 440, 92], [0, 0, 92]]} fill={`url(#${uid}-wall-left)`} stroke="#393d40" strokeWidth={1.5} />
    <Plane vertices={[[0, 0], [600, 0], [600, 0, 92], [0, 0, 92]]} fill={`url(#${uid}-wall-right)`} stroke="#393d40" strokeWidth={1.5} />
    <Edge from={[0, 0, 95]} to={[0, 440, 95]} stroke="#505457" width={3.5} />
    <Edge from={[0, 0, 95]} to={[600, 0, 95]} stroke="#454a4b" width={3.5} />
    <Edge from={[0, 0, 5]} to={[0, 440, 5]} stroke="#43484a" width={2} />
    <Edge from={[0, 0, 5]} to={[600, 0, 5]} stroke="#43484a" width={2} />

    {[30, 100, 220, 310, 385].map(v => <g key={`left-${v}`}>
      <Plane vertices={[[1, v, 35], [1, v + 31, 35], [1, v + 31, 78], [1, v, 78]]} fill={`url(#${windowFill})`} stroke="#4f5049" />
      <Edge from={[2, v + 15.5, 35]} to={[2, v + 15.5, 78]} stroke="#303534" width={2} />
      <Plane vertices={[[2, v, 1], [59, v + 8, 1], [59, v + 38, 1], [2, v + 31, 1]]} fill="#b7ab7b" opacity={.025} />
    </g>)}
    {[37, 110, 198, 282, 490, 553].map(u => <g key={`right-${u}`}>
      <Plane vertices={[[u, 1, 35], [u + 31, 1, 35], [u + 31, 1, 78], [u, 1, 78]]} fill={`url(#${windowFill})`} stroke="#4f5049" />
      <Edge from={[u + 15.5, 2, 35]} to={[u + 15.5, 2, 78]} stroke="#303534" width={2} />
    </g>)}
    <g transform="matrix(.8 .43 0 1 706.2 307.6)">
      <rect x="0" y="-39" width="102" height="37" rx="1" fill="#151e1d" stroke="#48524d" />
      <text x="8" y="-23" fill="#b3c3b7" fontSize="9" fontFamily="ui-monospace, monospace" letterSpacing="1.5">CUBERIZE</text>
      <text x="8" y="-12" fill="#778b7e" fontSize="5.5" fontFamily="ui-monospace, monospace" letterSpacing="1.1">PRODUCTION OFFICE</text>
    </g>

    {rooms.map(room => <g key={`${room.id}-floor`}>
      <Plane vertices={[[room.u, room.v, .5], [room.u + 184, room.v, .5], [room.u + 184, room.v + 204, .5], [room.u, room.v + 204, .5]]} fill={selectedAgentId === room.id ? '#303b36' : room.floor} stroke={selectedAgentId === room.id ? '#748f7c' : '#3e4445'} strokeWidth={selectedAgentId === room.id ? 1.5 : .7} />
      <Edge from={[room.u + 3, room.v + 201, 1]} to={[room.u + 181, room.v + 201, 1]} stroke={selectedAgentId === room.id ? '#9ab69f' : '#42494a'} opacity={selectedAgentId === room.id ? .9 : .3} />
      {stageStates[room.id] === 'running' && <Edge from={[room.u + 20, room.v + 198, 1]} to={[room.u + 164, room.v + 198, 1]} stroke="#a8cdb4" width={3} />}
    </g>)}

    <g stroke="#5b6561" strokeWidth=".7" strokeDasharray="2 4" opacity=".5">
      <polyline points={points([[195, 38, 1], [195, 215, 1], [595, 215, 1], [595, 317, 1]])} />
      <polyline points={points([[195, 215, 1], [195, 434, 1], [387, 434, 1]])} />
    </g>
    <Glass u={199} v={18} length={113} axis="v" height={30} />
    <Glass u={397} v={18} length={113} axis="v" height={30} />
    <Glass u={12} v={219} length={112} height={33} />
    <Glass u={213} v={219} length={112} height={33} />
    <Glass u={411} v={219} length={112} height={33} />

    {rooms.slice().sort((a, b) => a.u + a.v - b.u - b.v).map(room => <RoomFurniture key={room.id} room={room} codex={codexAgentIds.includes(room.id)} />)}

    <Plant u={20} v={205} /><Plant u={199} v={207} size={.9} /><Plant u={397} v={208} size={.95} />
    <Plant u={18} v={421} size={.9} /><Plant u={397} v={420} /><Plant u={587} v={420} size={1.05} />
    <Glass u={199} v={239} length={119} axis="v" height={29} />
    <Glass u={397} v={239} length={119} axis="v" height={29} />
    <Glass u={410} v={435} length={169} height={36} />
    <Glass u={596} v={298} length={137} axis="v" height={36} />
    <Edge from={[6, 443, -8]} to={[597, 443, -8]} stroke="#333c39" opacity={.7} />
    <Edge from={[605, 8, -8]} to={[605, 437, -8]} stroke="#313a37" opacity={.7} />
  </svg>
}

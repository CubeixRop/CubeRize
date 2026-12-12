import {
  ArrowRight, ArrowUp, BookOpen, Building2, Cable, Check, ChevronDown, ChevronRight, CircleHelp,
  Clapperboard, Command, Contrast, Cpu, Ellipsis, House, Layers, Link,
  Maximize, Minimize, MonitorPlay, Palette, Pause, Play, Plus, Repeat2, Search, Settings, Smartphone, X,
  SlidersHorizontal, SquarePen, Star, Timer, Upload, type LucideIcon,
} from 'lucide-react'

const icons: Record<string, LucideIcon> = {
  home: House,
  film: Clapperboard,
  layers: Layers,
  palette: Palette,
  office: Building2,
  close: X,
  up: ArrowUp,
  timer: Timer,
  repeat: Repeat2,
  search: Search,
  plus: Plus,
  chevron: ChevronRight,
  down: ChevronDown,
  star: Star,
  spark: Command,
  settings: Settings,
  book: BookOpen,
  upload: Upload,
  more: Ellipsis,
  pause: Pause,
  check: Check,
  link: Link,
  edit: SquarePen,
  play: Play,
  youtube: Clapperboard,
  expand: Maximize,
  collapse: Minimize,
  arrow: ArrowRight,
  cpu: Cpu,
  sliders: SlidersHorizontal,
  appearance: Contrast,
  connection: Cable,
  portrait: Smartphone,
  landscape: MonitorPlay,
}

export default function Icon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const Symbol = icons[name] ?? CircleHelp
  return <Symbol size={size} className={className} strokeWidth={1.65} aria-hidden="true" focusable="false" />
}

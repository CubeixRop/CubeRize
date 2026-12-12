import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Decorative only: controls, scrolling and Electron's drag region receive input.
export default function DotBackground({ animations, boundary }: { animations: boolean; boundary?: HTMLElement | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [fullscreenTarget, setFullscreenTarget] = useState<Element | null>(null)
  useEffect(() => {
    const changed = () => setFullscreenTarget(document.fullscreenElement?.matches('.routine-office-workspace') ? document.fullscreenElement : null)
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const root = document.documentElement
    let width = 0, height = 0, scale = 1, frame = 0, previousTime = 0
    let pointer: { x: number; y: number } | null = null
    let dots: { x: number; y: number; opacity: number; brightness: number }[] = []

    function draw(time: number) {
      frame = 0
      if (document.hidden) return
      const animated = animations && !motion.matches
      const elapsed = previousTime ? Math.min(64, time - previousTime) : 16
      previousTime = time
      const light = root.dataset.theme === 'light'
      context!.clearRect(0, 0, width, height)
      const bottom = boundary === undefined ? height : Math.max(0, Math.min(height, (boundary?.getBoundingClientRect().top ?? 0) - canvas!.getBoundingClientRect().top))
      context!.save()
      context!.beginPath()
      context!.rect(0, 0, width, bottom)
      context!.clip()
      if (!light) {
        context!.strokeStyle = 'rgba(255, 255, 255, .025)'
        context!.lineWidth = .5
        context!.beginPath()
        for (let x = 16; x < width; x += 32) { context!.moveTo(x, 0); context!.lineTo(x, height) }
        for (let y = 16; y < height; y += 32) { context!.moveTo(0, y); context!.lineTo(width, y) }
        context!.stroke()
      }
      let settling = false
      for (const dot of dots) {
        if (dot.y > bottom) continue
        const distance = pointer ? Math.hypot(dot.x - pointer.x, dot.y - pointer.y) : Infinity
        const target = Math.max(0, Math.min(1, (distance - 48) / 64))
        const difference = target - dot.opacity
        if (!animated || Math.abs(difference) < .005) dot.opacity = target
        else {
          dot.opacity += difference * (1 - Math.exp(-elapsed / (difference < 0 ? 48 : 95)))
          settling = true
        }
        const alpha = dot.brightness * dot.opacity * (light ? .65 : 1)
        context!.fillStyle = light ? `rgba(55, 55, 55, ${alpha})` : `rgba(255, 255, 255, ${alpha})`
        context!.beginPath()
        context!.arc(dot.x, dot.y, light ? .6 : 1.15, 0, Math.PI * 2)
        context!.fill()
      }
      context!.restore()
      if (settling) frame = requestAnimationFrame(draw)
    }
    function invalidate() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw)
    }
    function resize() {
      const bounds = canvas!.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      scale = Math.min(devicePixelRatio || 1, 2)
      canvas!.width = Math.ceil(width * scale)
      canvas!.height = Math.ceil(height * scale)
      context!.setTransform(scale, 0, 0, scale, 0, 0)
      const light = root.dataset.theme === 'light'
      const spacing = light ? 12 : 32
      dots = []
      for (let y = spacing / 2; y < height; y += spacing) {
        for (let x = spacing / 2; x < width; x += spacing) {
          const band = Math.sin((x / Math.max(1, width) + y / Math.max(1, height)) * Math.PI)
          dots.push({ x, y, opacity: 1, brightness: light ? .36 : .1 + .28 * band * band })
        }
      }
      invalidate()
    }
    function move(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      const bounds = canvas!.getBoundingClientRect()
      pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
      invalidate()
    }
    function leave() { pointer = null; invalidate() }
    function out(event: PointerEvent) { if (!event.relatedTarget) leave() }
    function visibility() { if (!document.hidden) leave() }
    const observer = new ResizeObserver(resize)
    const themeObserver = new MutationObserver(resize)
    observer.observe(canvas)
    if (boundary) observer.observe(boundary)
    themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    window.addEventListener('resize', resize)
    window.addEventListener('scroll', invalidate, true)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerout', out, { passive: true })
    window.addEventListener('blur', leave)
    document.addEventListener('visibilitychange', visibility)
    motion.addEventListener('change', invalidate)
    resize()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      themeObserver.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', invalidate, true)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerout', out)
      window.removeEventListener('blur', leave)
      document.removeEventListener('visibilitychange', visibility)
      motion.removeEventListener('change', invalidate)
    }
  }, [animations, boundary, fullscreenTarget])

  const canvas = <canvas ref={canvasRef} className="dot-background" aria-hidden="true" />
  return fullscreenTarget ? createPortal(canvas, fullscreenTarget) : canvas
}

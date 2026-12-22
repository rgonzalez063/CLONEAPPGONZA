'use client'
import { useEffect, useRef } from 'react'

interface Props {
  peaks: number[]
  duration: number
  time: number
  loop: { on: boolean; a: number; b: number }
  onSeek: (t: number) => void
  onLoop: (a: number, b: number) => void
  label: string
}

/** The sound of the recording as a picture. Click to jump; drag across it to repeat that part. */
export function Waveform({ peaks, duration, time, loop, onSeek, onLoop, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x0: number; t0: number; moved: boolean } | null>(null)
  const sel = useRef<{ a: number; b: number } | null>(null)

  const draw = () => {
    const c = ref.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    const w = c.clientWidth, h = c.clientHeight
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr) }
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, w, h)
    const css = getComputedStyle(document.documentElement)
    const ink = css.getPropertyValue('--ink').trim() || '#000'
    const accent = css.getPropertyValue('--accent').trim() || '#d90'
    const range = sel.current ?? (loop.on ? { a: loop.a, b: loop.b } : null)
    if (range) { g.fillStyle = accent; g.globalAlpha = 0.25; g.fillRect((range.a / duration) * w, 0, ((range.b - range.a) / duration) * w, h); g.globalAlpha = 1 }
    const n = peaks.length
    for (let x = 0; x < w; x++) {
      const v = peaks[Math.min(n - 1, Math.floor((x / w) * n))] ?? 0
      const bar = Math.max(1, v * (h - 6))
      g.fillStyle = ink
      g.globalAlpha = (x / w) * duration <= time ? 0.9 : 0.35
      g.fillRect(x, (h - bar) / 2, 1, bar)
    }
    g.globalAlpha = 1
    g.fillStyle = accent
    g.fillRect(Math.round((time / duration) * w) - 1, 0, 2, h)
  }
  useEffect(draw)
  useEffect(() => { const f = () => draw(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) })

  const timeAt = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return Math.max(0, Math.min(duration, ((e.clientX - r.left) / r.width) * duration)) }
  return (
    <canvas
      ref={ref} role="img" aria-label={label} className="waveform"
      onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x0: e.clientX, t0: timeAt(e), moved: false } }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        if (Math.abs(e.clientX - d.x0) > 6) d.moved = true
        if (d.moved) { const t = timeAt(e); sel.current = { a: Math.min(d.t0, t), b: Math.max(d.t0, t) }; draw() }
      }}
      onPointerUp={(e) => {
        const d = drag.current
        drag.current = null
        const r = sel.current
        sel.current = null
        if (d?.moved && r && r.b - r.a > 0.3) onLoop(r.a, r.b)
        else onSeek(timeAt(e))
      }}
      onPointerCancel={() => { drag.current = null; sel.current = null }}
    />
  )
}

'use client'
import { useEffect, useRef } from 'react'
import { labelNumber, type Btn, type Dir } from '@/lib/accordion'
import { barOf, beatsBetween } from '@/lib/beat'

export interface RollNote { start: number; dur: number; btn: Btn; dir: Dir }
interface Props {
  notes: RollNote[]
  time: number
  bpm: number
  offset: number
  beatsPerBar: number
  count: 31 | 34
  current: number // index of the note playing, or -1
  label: string
  rowNames: string[] // F, C, G labels
  bellowsLabel: string
  selected?: number
  onPick?: (row: number, t: number) => void // a click on a lane: which row and what moment
}

const SPAN = 9 // seconds on screen
const LANE = 34

/** The notes as lanes of blocks sliding past a fixed playhead, with bar numbers and a strip showing which way the bellows goes. */
export function Roll({ notes, time, bpm, offset, beatsPerBar, count, current, label, rowNames, bellowsLabel, selected = -1, onPick }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    const w = c.clientWidth, h = c.clientHeight
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr) }
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const css = getComputedStyle(document.documentElement)
    const pull = css.getPropertyValue('--pull').trim() || '#2563eb'
    const push = css.getPropertyValue('--push').trim() || '#dc2626'
    const accent = css.getPropertyValue('--accent').trim() || '#d90'
    g.fillStyle = '#0d0b09'
    g.fillRect(0, 0, w, h)
    const left = 34, headX = left + (w - left) * 0.3, pps = (w - left) / SPAN
    const x = (t: number) => headX + (t - time) * pps
    const top = 18
    // lanes
    g.font = '11px system-ui, sans-serif'
    g.textBaseline = 'middle'
    for (let r = 0; r < 3; r++) {
      g.fillStyle = r % 2 ? '#15110d' : '#1a1510'
      g.fillRect(left, top + r * LANE, w - left, LANE)
      g.fillStyle = '#b8ad96'
      g.textAlign = 'left'
      g.fillText(rowNames[r], 8, top + r * LANE + LANE / 2)
    }
    g.fillStyle = '#b8ad96'
    g.fillText('♪', 8, 8)
    // bar lines and numbers
    const t0 = time - (headX - left) / pps, t1 = time + (w - headX) / pps
    for (const b of beatsBetween(t0, t1, bpm, offset)) {
      const info = barOf(b + 1e-6, bpm, offset, beatsPerBar)
      const px = x(b)
      g.fillStyle = info.beat === 0 ? '#6b604d' : '#2a231b'
      g.fillRect(px, info.beat === 0 ? 0 : top, 1, top + 3 * LANE + 22 - (info.beat === 0 ? 0 : top))
      if (info.beat === 0) { g.fillStyle = '#e8dcc2'; g.textAlign = 'left'; g.fillText(String(info.bar), px + 3, 8) }
    }
    // notes
    g.textAlign = 'center'
    notes.forEach((n, i) => {
      if (n.start + n.dur < t0 || n.start > t1) return
      const lane = n.btn.row
      const bx = x(n.start), bw = Math.max(18, n.dur * pps - 2)
      g.fillStyle = n.dir === 'pull' ? pull : push
      g.globalAlpha = i === current ? 1 : n.start < time ? 0.4 : 0.8
      g.beginPath()
      g.roundRect(bx, top + lane * LANE + 4, bw, LANE - 8, 4)
      g.fill()
      g.globalAlpha = 1
      if (i === current) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke() }
      if (i === selected) { g.strokeStyle = '#ffd24a'; g.lineWidth = 3; g.stroke() }
      g.fillStyle = '#fff'
      g.font = 'bold 13px system-ui, sans-serif'
      g.fillText(String(labelNumber(n.btn, count)), bx + Math.min(bw / 2, 14), top + lane * LANE + LANE / 2)
    })
    // bellows strip: runs of the same direction
    const by = top + 3 * LANE + 4
    g.font = '11px system-ui, sans-serif'
    g.textAlign = 'left'
    g.fillStyle = '#b8ad96'
    g.fillText('⇆', 10, by + 7)
    let runStart = 0
    for (let i = 1; i <= notes.length; i++) {
      if (i === notes.length || notes[i].dir !== notes[runStart].dir) {
        const a = notes[runStart], z = notes[i - 1]
        const ax = x(a.start), zx = x(z.start + z.dur)
        if (zx > left && ax < w) {
          g.fillStyle = a.dir === 'pull' ? pull : push
          g.globalAlpha = 0.55
          g.fillRect(Math.max(left, ax), by, Math.min(w, zx) - Math.max(left, ax), 14)
          g.globalAlpha = 1
          if (zx - ax > 40) { g.fillStyle = '#fff'; g.fillText(`${a.dir === 'pull' ? '←' : '→'} ${bellowsLabel.split('/')[a.dir === 'pull' ? 0 : 1] ?? ''}`, Math.max(left, ax) + 4, by + 8) }
        }
        runStart = i
      }
    }
    // playhead
    g.fillStyle = '#fff'
    g.fillRect(headX, 0, 2, h)
    g.fillStyle = accent
    g.beginPath(); g.moveTo(headX - 5, 0); g.lineTo(headX + 7, 0); g.lineTo(headX + 1, 7); g.fill()
  })
  const click = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onPick) return
    const r = e.currentTarget.getBoundingClientRect()
    const w = r.width, left = 34, headX = left + (w - left) * 0.3, pps = (w - left) / SPAN
    const x = e.clientX - r.left, y = e.clientY - r.top
    const row = Math.floor((y - 18) / LANE)
    if (x < left || row < 0 || row > 2) return
    onPick(row, time + (x - headX) / pps)
  }
  return <canvas ref={ref} role={onPick ? 'application' : 'img'} aria-label={label} className="roll" style={onPick ? { cursor: 'pointer' } : undefined} onPointerDown={click} />
}

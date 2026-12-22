'use client'
import { useEffect, useRef, useState } from 'react'
import { noteOf } from '@/lib/accordion'
import { synth } from '@/lib/audio'
import type { Hint } from './Board'
import { useApp } from './AppProvider'

// a G scale on the inner row, alternating the bellows: Sol La Si Do Re Mi Fa# Sol (the tuning's own tonic)
const SCALE: Hint[] = [
  { btn: { row: 2, n: 2 }, dir: 'push' }, { btn: { row: 2, n: 2 }, dir: 'pull' }, { btn: { row: 2, n: 3 }, dir: 'push' }, { btn: { row: 2, n: 3 }, dir: 'pull' },
  { btn: { row: 2, n: 4 }, dir: 'push' }, { btn: { row: 2, n: 4 }, dir: 'pull' }, { btn: { row: 2, n: 5 }, dir: 'pull' }, { btn: { row: 2, n: 5 }, dir: 'push' },
]

/** Plays the scale of the chosen accordion and lights each button in turn. */
export function ScaleButton({ onHint }: { onHint: (h: Hint | null) => void }) {
  const { t, tuning, settings } = useApp()
  const [playing, setPlaying] = useState(false)
  const timers = useRef<number[]>([])
  useEffect(() => () => { timers.current.forEach(clearTimeout) }, [])
  const tonic = noteOf(SCALE[0].btn, SCALE[0].dir, tuning).name
  const play = () => {
    if (playing) return
    setPlaying(true)
    synth().registers = new Set(settings.registers)
    synth().setVolume(settings.volume)
    SCALE.forEach((h, i) => {
      timers.current.push(window.setTimeout(() => { onHint(h); synth().blip(noteOf(h.btn, h.dir, tuning).midi, 0.4) }, i * 480))
    })
    timers.current.push(window.setTimeout(() => { onHint(null); setPlaying(false) }, SCALE.length * 480 + 200))
  }
  return <button className="btn" onClick={play} disabled={playing}>▶ {t('board.listen', { note: tonic })}</button>
}

'use client'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ROW_NAMES, noteOf, range } from '@/lib/accordion'
import { synth } from '@/lib/audio'
import type { MelodyNote } from '@/lib/pitch'
import { describeTab, toTab, LEVELS, type Level } from '@/lib/tab'
import type { Key } from '@/lib/i18n'
import { useApp } from './AppProvider'
import { Board } from './Board'

interface Props {
  title: string
  notes: MelodyNote[]
  audioUrl?: string
  initialLevel?: Level
  onLevel?: (l: Level) => void
  children?: ReactNode
  note?: string // a line under the title, e.g. "only the first 30 seconds"
}

/** Shows a song as buttons: the keyboard lights up in time with the recording (or with the accordion's own sound). */
export function SongPlayer({ title, notes, audioUrl, initialLevel = 'simple', onLevel, children, note }: Props) {
  const { t, tuning, settings } = useApp()
  const [level, setLevelState] = useState<Level>(initialLevel)
  const [speed, setSpeed] = useState(1)
  const [mode, setMode] = useState<'audio' | 'synth'>(audioUrl ? 'audio' : 'synth')
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [copied, setCopied] = useState(false)
  const audio = useRef<HTMLAudioElement>(null)
  const clock = useRef({ wall: 0, t0: 0 })
  const active = useRef(new Set<number>())
  const raf = useRef(0)
  const setLevel = (l: Level) => { setLevelState(l); onLevel?.(l) }

  const tab = useMemo(() => toTab(notes, tuning, level, settings.count), [notes, tuning, level, settings.count])
  const duration = useMemo(() => Math.max(1, notes.length ? notes[notes.length - 1].start + notes[notes.length - 1].dur + 0.4 : 1), [notes])
  const [lo, hi] = useMemo(() => range(tuning, settings.count), [tuning, settings.count])
  useEffect(() => { if (!audioUrl) setMode('synth') }, [audioUrl])

  const stopVoices = useCallback(() => { for (const i of active.current) synth().off(`song-${i}`); active.current.clear() }, [])
  const stop = useCallback(() => { setPlaying(false); cancelAnimationFrame(raf.current); audio.current?.pause(); stopVoices() }, [stopVoices])
  useEffect(() => () => { cancelAnimationFrame(raf.current); stopVoices() }, [stopVoices])

  const timeNow = useCallback(() => (mode === 'audio' && audio.current ? audio.current.currentTime : clock.current.t0 + ((performance.now() - clock.current.wall) / 1000) * speed), [mode, speed])
  const tick = useCallback(() => {
    const tt = timeNow()
    setTime(tt)
    if (mode === 'synth') {
      tab.notes.forEach((n, i) => {
        const on = tt >= n.start && tt < n.start + n.dur
        if (on && !active.current.has(i)) { active.current.add(i); synth().registers = new Set(settings.registers); synth().setVolume(settings.volume); synth().on(`song-${i}`, n.played) }
        if (!on && active.current.has(i)) { active.current.delete(i); synth().off(`song-${i}`) }
      })
    }
    if (tt >= duration) { stop(); setTime(0); if (audio.current) audio.current.currentTime = 0; return }
    raf.current = requestAnimationFrame(tick)
  }, [timeNow, mode, tab, duration, settings.registers, settings.volume, stop])

  const play = useCallback(() => {
    if (playing) return
    setPlaying(true)
    if (mode === 'audio' && audio.current) { audio.current.playbackRate = speed; void audio.current.play() }
    else clock.current = { wall: performance.now(), t0: time }
    raf.current = requestAnimationFrame(tick)
  }, [playing, mode, speed, time, tick])
  const seek = (tt: number) => {
    stopVoices()
    setTime(tt)
    if (audio.current) audio.current.currentTime = tt
    clock.current = { wall: performance.now(), t0: tt }
  }
  const again = () => { stop(); seek(0); setTimeout(() => play(), 30) }
  useEffect(() => {
    const a = audio.current
    if (!a) return
    a.playbackRate = speed
    ;(a as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true
    if (playing && mode === 'synth') clock.current = { wall: performance.now(), t0: time }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speed])
  useEffect(() => { if (playing) { stop() } /* changing the source stops playback */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, level])

  const idx = tab.notes.findIndex((n) => time < n.start + n.dur && time >= n.start - 0.25)
  const cur = idx >= 0 ? tab.notes[idx] : null
  const lines = useMemo(() => describeTab(tab, tuning, ROW_NAMES, settings.count), [tab, tuning, settings.count])
  const copy = async () => { try { await navigator.clipboard.writeText(lines.join('\n')); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* clipboard blocked */ } }
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

  return (
    <div>
      <h2 className="display text-3xl">{title}</h2>
      <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('song.notes', { n: tab.notes.length })}{note ? ` · ${note}` : ''}</p>
      {tab.shift !== 0 && <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{t('song.shifted', { n: tab.shift / 12 })}</p>}
      {tab.outOfRange > 0 && <p className="mt-1 text-sm" style={{ color: 'var(--push)' }}>{t('song.outside', { n: tab.outOfRange })}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label={t('song.level')}>
        {LEVELS.map((l) => <button key={l} className="chip" aria-pressed={level === l} title={t(`song.level.${l}.d` as Key)} onClick={() => setLevel(l)}>{t(`song.level.${l}` as Key)}</button>)}
        <span className="text-sm" style={{ color: 'var(--muted)' }}>{t(`song.level.${level}.d` as Key)}</span>
      </div>

      <div className="mt-4">
        <Board dir={cur?.dir ?? 'pull'} hints={cur && playing ? [{ btn: cur.btn, dir: cur.dir }] : cur ? [{ btn: cur.btn, dir: cur.dir }] : []} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {playing ? <button className="btn btn--primary" onClick={stop}>❚❚ {t('song.pause')}</button> : <button className="btn btn--primary" onClick={play}>▶ {t('song.play')}</button>}
        <button className="btn" onClick={again}>↺ {t('song.again')}</button>
        {audioUrl && (
          <span role="group" aria-label="Fuente" className="flex gap-1">
            <button className="chip" aria-pressed={mode === 'audio'} onClick={() => { stop(); setMode('audio') }}>{t('song.withAudio')}</button>
            <button className="chip" aria-pressed={mode === 'synth'} onClick={() => { stop(); setMode('synth') }}>{t('song.withAccordion')}</button>
          </span>
        )}
        {cur && <span className={`dirbadge dirbadge--${cur.dir} ml-auto`}>{cur.dir === 'pull' ? `← ${t('board.pull')}` : `${t('board.push')} →`}</span>}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm">{t('song.speed')} <input type="range" min={0.25} max={1} step={0.05} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-valuetext={`${Math.round(speed * 100)} %`} /> <span className="w-14 whitespace-nowrap">{Math.round(speed * 100)} %</span></label>
      </div>

      <div className="timeline mt-3" aria-hidden="true">
        {tab.notes.map((n, i) => (
          <span key={i} className="timeline__note" style={{ left: `${(n.start / duration) * 100}%`, width: `${Math.max(0.3, (n.dur / duration) * 100)}%`, top: `${6 + (1 - (n.midi - lo) / Math.max(1, hi - lo)) * 78}%`, background: n.dir === 'pull' ? 'var(--pull)' : 'var(--push)', opacity: i === idx ? 1 : 0.6 }} />
        ))}
        <span className="timeline__head" style={{ left: `${(time / duration) * 100}%` }} />
      </div>
      <input type="range" className="mt-1 w-full" min={0} max={duration} step={0.05} value={Math.min(time, duration)} onChange={(e) => seek(Number(e.target.value))} aria-label={`${fmt(time)} / ${fmt(duration)}`} aria-valuetext={`${fmt(time)} / ${fmt(duration)}`} />
      <p className="text-right text-xs" style={{ color: 'var(--muted)' }}>{fmt(time)} / {fmt(duration)}</p>

      {audioUrl && <audio ref={audio} src={audioUrl} preload="auto" onEnded={() => { stop(); setTime(0) }} />}

      <details className="card mt-4">
        <summary className="cursor-pointer font-bold">{t('song.list')} ({tab.notes.length})</summary>
        <button className="btn mt-3" onClick={copy}>{copied ? t('song.copied') : t('song.copy')}</button>
        <ol className="mt-3 max-h-72 overflow-auto text-sm">
          {tab.notes.map((n, i) => {
            const nn = noteOf(n.btn, n.dir, tuning)
            return <li key={i} className="flex gap-3 py-0.5" style={i === idx ? { fontWeight: 700, color: n.dir === 'pull' ? 'var(--pull)' : 'var(--push)' } : undefined}><span className="w-12 text-right tabular-nums" style={{ color: 'var(--muted)' }}>{fmt(n.start)}</span><span>{n.dir === 'pull' ? '←' : '→'} {ROW_NAMES[n.btn.row]} {n.btn.n - (settings.count === 31 ? 1 : 0)} ({nn.name})</span></li>
          })}
        </ol>
      </details>
      <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>{t('song.ai')}</p>
      {children}
    </div>
  )
}

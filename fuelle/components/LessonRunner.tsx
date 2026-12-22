'use client'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { keyOf, noteOf } from '@/lib/accordion'
import { synth } from '@/lib/audio'
import { LESSONS, type Lesson } from '@/lib/lessons'
import { useApp } from './AppProvider'
import { Board } from './Board'
import { usePlay, type Held } from './usePlay'

const BEAT_MS = 750

export function LessonRunner({ lesson }: { lesson: Lesson }) {
  const { t, lang, tuning, settings, done, markDone } = useApp()
  const [mode, setMode] = useState<'screen' | 'mine'>('screen')
  const [i, setI] = useState(0)
  const [slow, setSlow] = useState(false)
  const [paused, setPaused] = useState(false)
  const [finished, setFinished] = useState(false)
  const [listening, setListening] = useState(false)
  const [miss, setMiss] = useState(false)
  const timers = useRef<number[]>([])
  const iRef = useRef(0)
  iRef.current = i
  const step = lesson.steps[Math.min(i, lesson.steps.length - 1)]
  const beatMs = BEAT_MS * (slow ? 1.8 : 1)

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])
  const finish = useCallback(() => { setFinished(true); markDone(lesson.slug) }, [lesson.slug, markDone])

  const onPress = useCallback((h: Held, held: Held[]) => {
    if (mode !== 'screen' || finished || listening) return
    const cur = lesson.steps[iRef.current]
    if (!cur) return
    const ok = cur.at.every((p) => held.some((x) => keyOf(x.btn) === keyOf({ row: p.row, n: p.n }) && x.dir === p.dir))
    if (ok) {
      setMiss(false)
      if (iRef.current + 1 >= lesson.steps.length) finish()
      else setI(iRef.current + 1)
    } else {
      const isTarget = cur.at.some((p) => keyOf({ row: p.row, n: p.n }) === keyOf(h.btn))
      setMiss(!isTarget || cur.at.some((p) => keyOf({ row: p.row, n: p.n }) === keyOf(h.btn) && p.dir !== h.dir))
    }
  }, [mode, finished, listening, lesson, finish])
  const play = usePlay({ onPress })

  // "own accordion" and "listen" modes: the lesson moves by itself
  const runAuto = useCallback((from: number, withSound: boolean) => {
    clear()
    let at = 0
    lesson.steps.slice(from).forEach((s, k) => {
      const idx = from + k
      timers.current.push(window.setTimeout(() => {
        setI(idx)
        if (withSound) {
          synth().registers = new Set(settings.registers)
          synth().setVolume(settings.volume)
          for (const p of s.at) synth().blip(noteOf({ row: p.row, n: p.n }, p.dir, tuning).midi, Math.max(0.25, s.beats * beatMs / 1000 * 0.85))
        }
      }, at))
      at += s.beats * beatMs
    })
    timers.current.push(window.setTimeout(() => { setListening(false); if (!withSound) finish(); else setI(0) }, at))
  }, [lesson, beatMs, settings.registers, settings.volume, tuning, finish])

  const restart = () => { clear(); setI(0); setFinished(false); setPaused(false); setListening(false); setMiss(false); if (mode === 'mine') runAuto(0, false) }
  useEffect(() => { restart() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [mode, lesson.slug])
  const pause = () => { clear(); setPaused(true); setListening(false) }
  const resume = () => { setPaused(false); runAuto(iRef.current, false) }
  const listen = () => { clear(); setFinished(false); setListening(true); setI(0); runAuto(0, true) }

  const hints = useMemo(() => (finished ? [] : step.at.map((p) => ({ btn: { row: p.row, n: p.n }, dir: p.dir }))), [step, finished])
  const curDir = step.at[0].dir
  const nextLesson = LESSONS[LESSONS.findIndex((l) => l.slug === lesson.slug) + 1]
  const text = (o: { es: string; en: string }) => o[lang]

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Modo">
        <button className="chip" aria-pressed={mode === 'screen'} onClick={() => setMode('screen')}>{t('lesson.screen')}</button>
        <button className="chip" aria-pressed={mode === 'mine'} onClick={() => setMode('mine')}>{t('lesson.mine')}</button>
        <span className={`dirbadge dirbadge--${curDir} ml-auto`} role="status">{curDir === 'pull' ? `← ${t('lesson.pullNow')}` : `${t('lesson.pushNow')} →`}</span>
      </div>
      <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>{t('lesson.blue')} {mode === 'screen' ? t('lesson.press') : ''}</p>
      <div className="mt-3">
        <Board dir={curDir} pressed={play.pressed} hints={hints} keyProps={mode === 'screen' ? play.keyProps : undefined} />
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-[1fr_16rem]">
        <div>
          <div className="progressbar" aria-hidden="true"><span style={{ width: `${(finished ? 100 : (i / lesson.steps.length) * 100)}%` }} /></div>
          <p className="mt-1 text-sm" role="status" aria-live="polite">{finished ? t('lesson.well') : t('lesson.step', { i: i + 1, n: lesson.steps.length })}{miss && !finished ? ' · ✗' : ''}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn" onClick={restart}>↺ {t('lesson.again')}</button>
            <button className="btn" onClick={listen} disabled={listening}>▶ {t('lesson.listen')}</button>
            {mode === 'mine' && (paused ? <button className="btn" onClick={resume}>{t('lesson.resume')}</button> : <button className="btn" onClick={pause}>{t('lesson.pause')}</button>)}
            <button className="btn" aria-pressed={slow} onClick={() => setSlow((v) => !v)}>{slow ? t('lesson.normal') : t('lesson.slower')}</button>
          </div>
        </div>
        <div className={`bellows ${play.dir === 'push' ? 'bellows--push' : ''}`} {...play.bellowsProps} role="button" aria-pressed={play.bellows} aria-label={t('play.bellows')}>{t('play.bellows')}</div>
      </div>

      {finished && (
        <div className="card mt-5" role="status">
          <p className="display text-2xl">{t('lesson.well')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {nextLesson && <Link href={`/escalas/${nextLesson.slug}`} className="btn btn--primary">{t('lesson.nextLesson')}</Link>}
            <Link href="/escalas" className="btn">{t('lesson.back')}</Link>
            {!done.includes(lesson.slug) && <button className="btn" onClick={() => markDone(lesson.slug)}>{t('lesson.markDone')}</button>}
          </div>
        </div>
      )}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="card"><h2 className="font-bold">{t('lesson.goal')}</h2><p style={{ color: 'var(--muted)' }}>{text(lesson.goal)}</p></div>
        <div className="card"><h2 className="font-bold">{t('lesson.tips')}</h2><ul className="ml-5 list-disc" style={{ color: 'var(--muted)' }}>{lesson.tips[lang].map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
    </div>
  )
}

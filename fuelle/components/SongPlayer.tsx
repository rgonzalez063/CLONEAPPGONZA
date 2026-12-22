'use client'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ROW_NAMES, ROW_SIZE, labelNumber, noteOf, type Btn, type Dir, type RowId } from '@/lib/accordion'
import { synth, REGISTERS, type Register } from '@/lib/audio'
import { barOf } from '@/lib/beat'
import type { MelodyNote } from '@/lib/pitch'
import { describeTab, toTab, LEVELS, type Level } from '@/lib/tab'
import { History, defaultButton, fromTab, insertNote, noteAt, removeAt, setNote, snap, toTabNotes, type EditNote } from '@/lib/tabEdit'
import type { Key } from '@/lib/i18n'
import { useApp } from './AppProvider'
import { Board } from './Board'
import { Roll } from './Roll'
import { Waveform } from './Waveform'

interface Props {
  title: string
  notes: MelodyNote[]
  audioUrl?: string
  stemUrl?: string // an accordion-only version of the recording, if one was added
  peaks?: number[]
  tempo?: { bpm: number; offset: number } | null
  initialLevel?: Level
  onLevel?: (l: Level) => void
  children?: ReactNode
  note?: string
  edits?: EditNote[] | null // a hand-corrected tab; used instead of the automatic one
  onEdits?: (notes: EditNote[] | null) => void
  locked?: boolean // no editing (the embedded player)
}

/** A song as buttons: waveform, lanes with bars, the keyboard lighting up in time, metronome, count-in and repeat a part. */
export function SongPlayer({ title, notes, audioUrl, stemUrl, peaks, tempo, initialLevel = 'simple', onLevel, children, note, edits = null, onEdits, locked = false }: Props) {
  const { t, tuning, settings, setSettings } = useApp()
  const [level, setLevelState] = useState<Level>(initialLevel)
  const [speed, setSpeed] = useState(1)
  const [mode, setMode] = useState<'audio' | 'synth'>(audioUrl ? 'audio' : 'synth')
  const [mix, setMix] = useState<'full' | 'stem'>(stemUrl ? 'stem' : 'full')
  const [playing, setPlaying] = useState(false)
  const [counting, setCounting] = useState(false)
  const [time, setTime] = useState(0)
  const [copied, setCopied] = useState(false)
  const [bpm, setBpm] = useState(tempo?.bpm ?? 100)
  const [offset, setOffset] = useState(tempo?.offset ?? 0)
  const [perBar, setPerBar] = useState<2 | 3 | 4>(2)
  const [metro, setMetro] = useState(false)
  const [countIn, setCountIn] = useState(true)
  const [loop, setLoop] = useState({ on: false, a: 0, b: 0 })
  const audio = useRef<HTMLAudioElement>(null)
  const clock = useRef({ wall: 0, t0: 0 })
  const active = useRef(new Set<number>())
  const raf = useRef(0)
  const lastBeat = useRef(-1)
  const taps = useRef<number[]>([])
  const timers = useRef<number[]>([])
  const setLevel = (l: Level) => { setLevelState(l); onLevel?.(l) }
  const src = mix === 'stem' && stemUrl ? stemUrl : audioUrl
  const [custom, setCustom] = useState<EditNote[] | null>(edits)
  const [editing, setEditing] = useState(false)
  const [sel, setSel] = useState(-1)
  const hist = useRef(new History())
  const [, bump] = useState(0)
  useEffect(() => { setCustom(edits) }, [edits])

  const auto = useMemo(() => toTab(notes, tuning, level, settings.count), [notes, tuning, level, settings.count])
  const tab = useMemo(() => (custom ? { notes: toTabNotes(custom, tuning), shift: 0, outOfRange: 0 } : auto), [custom, auto, tuning])
  const duration = useMemo(() => {
    const last = tab.notes.reduce((m, n) => Math.max(m, n.start + n.dur), 0)
    return Math.max(1, last + 0.4, notes.length ? notes[notes.length - 1].start + notes[notes.length - 1].dur + 0.4 : 1)
  }, [notes, tab])
  const spb = 60 / bpm

  // ---- editing by hand
  const current = (): EditNote[] => custom ?? fromTab(auto.notes)
  const commit = (next: EditNote[], index: number) => {
    hist.current.push(current())
    setCustom(next)
    setSel(index)
    onEdits?.(next)
  }
  const patchSel = (patch: Partial<Omit<EditNote, 'btn'>> & { btn?: Btn }) => {
    if (sel < 0) return
    const r = setNote(current(), sel, patch, settings.count)
    commit(r.list, r.index)
  }
  const hear = (n?: { btn: Btn; dir: Dir }) => { if (n) { synth().registers = new Set(settings.registers); synth().setVolume(settings.volume); synth().blip(noteOf(n.btn, n.dir, tuning).midi, 0.4) } }
  const letGoOfFocus = () => (document.activeElement as HTMLElement | null)?.blur?.() // so Delete and the arrows work after using a menu
  const pick = (row: number, tt: number) => {
    letGoOfFocus()
    const list = current()
    const i = noteAt(list, tt, row)
    if (i >= 0) { stop(); setSel(i); seek(list[i].start); hear(list[i]); return }
    const d = defaultButton(list, row, tt, settings.count)
    const r = insertNote(list, { start: snap(tt, bpm, offset, 2), dur: spb / 2, btn: d.btn, dir: d.dir }, settings.count)
    commit(r.list, r.index)
    hear(r.list[r.index])
  }
  const removeSel = () => { if (sel >= 0) commit(removeAt(current(), sel), -1) }
  const duplicateSel = () => { const list = current(); const n = list[sel]; if (n) { const r = insertNote(list, { ...n, btn: { ...n.btn }, start: n.start + n.dur }, settings.count); commit(r.list, r.index) } }
  const undo = () => { const prev = hist.current.undo(current()); if (prev) { setCustom(prev); setSel(-1); onEdits?.(prev); bump((x) => x + 1) } }
  const redo = () => { const nx = hist.current.redo(current()); if (nx) { setCustom(nx); setSel(-1); onEdits?.(nx); bump((x) => x + 1) } }
  const restoreAuto = () => { hist.current.clear(); setCustom(null); setSel(-1); onEdits?.(null) }
  const assignButton = (b: Btn) => { letGoOfFocus(); if (sel >= 0 && editing) { const n = current()[sel]; const r = setNote(current(), sel, { btn: b }, settings.count); commit(r.list, r.index); hear({ btn: b, dir: n.dir }) } }
  const selNote = sel >= 0 ? tab.notes[sel] : undefined
  useEffect(() => {
    if (!editing) return
    const key = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo() }
      else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo() }
      else if (e.key === 'Delete' || e.key === 'Backspace') { if (sel >= 0) { e.preventDefault(); removeSel() } }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const n = tab.notes.length; if (!n) return
        e.preventDefault()
        const i = Math.max(0, Math.min(n - 1, (sel < 0 ? (e.key === 'ArrowRight' ? -1 : n) : sel) + (e.key === 'ArrowRight' ? 1 : -1)))
        stop(); setSel(i); seek(tab.notes[i].start); hear(tab.notes[i])
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })
  useEffect(() => { if (!audioUrl) setMode('synth') }, [audioUrl])
  useEffect(() => { if (tempo) { setBpm(tempo.bpm); setOffset(tempo.offset) } }, [tempo])

  const stopVoices = useCallback(() => { for (const i of active.current) synth().off(`song-${i}`); active.current.clear() }, [])
  const stop = useCallback(() => { setPlaying(false); setCounting(false); timers.current.forEach(clearTimeout); timers.current = []; cancelAnimationFrame(raf.current); audio.current?.pause(); stopVoices() }, [stopVoices])
  useEffect(() => () => { timers.current.forEach(clearTimeout); cancelAnimationFrame(raf.current); stopVoices() }, [stopVoices])

  const timeNow = useCallback(() => (mode === 'audio' && audio.current ? audio.current.currentTime : clock.current.t0 + ((performance.now() - clock.current.wall) / 1000) * speed), [mode, speed])
  const seek = useCallback((tt: number) => {
    stopVoices()
    setTime(tt)
    if (audio.current) audio.current.currentTime = tt
    clock.current = { wall: performance.now(), t0: tt }
    lastBeat.current = Math.floor((tt - offset) / spb)
  }, [stopVoices, offset, spb])

  const tick = useCallback(() => {
    let tt = timeNow()
    if (loop.on && loop.b > loop.a && tt >= loop.b) { seek(loop.a); tt = loop.a }
    setTime(tt)
    if (metro) {
      const idx = Math.floor((tt - offset) / spb)
      if (idx > lastBeat.current && idx - lastBeat.current < 3) synth().click(((idx % perBar) + perBar) % perBar === 0)
      lastBeat.current = idx
    }
    if (mode === 'synth') {
      tab.notes.forEach((n, i) => {
        const on = tt >= n.start && tt < n.start + n.dur
        if (on && !active.current.has(i)) { active.current.add(i); synth().registers = new Set(settings.registers); synth().setVolume(settings.volume); synth().on(`song-${i}`, n.played) }
        if (!on && active.current.has(i)) { active.current.delete(i); synth().off(`song-${i}`) }
      })
    }
    if (tt >= duration) { stop(); setTime(0); if (audio.current) audio.current.currentTime = 0; return }
    raf.current = requestAnimationFrame(tick)
  }, [timeNow, loop, seek, metro, offset, spb, perBar, mode, tab, duration, settings.registers, settings.volume, stop])

  const start = useCallback(() => {
    setPlaying(true)
    lastBeat.current = Math.floor((time - offset) / spb)
    if (mode === 'audio' && audio.current) { audio.current.playbackRate = speed; void audio.current.play() }
    else clock.current = { wall: performance.now(), t0: time }
    raf.current = requestAnimationFrame(tick)
  }, [mode, speed, time, tick, offset, spb])
  const play = useCallback(() => {
    if (playing || counting) return
    if (!countIn) { start(); return }
    // count-in: one bar of clicks at the chosen speed, then the song starts
    setCounting(true)
    synth().registers = new Set(settings.registers)
    const gap = (spb / speed) * 1000
    for (let k = 0; k < perBar; k++) timers.current.push(window.setTimeout(() => synth().click(k === 0), k * gap))
    timers.current.push(window.setTimeout(() => { setCounting(false); start() }, perBar * gap))
  }, [playing, counting, countIn, start, spb, speed, perBar, settings.registers])
  const again = () => { stop(); seek(loop.on ? loop.a : 0); setTimeout(() => play(), 30) }

  useEffect(() => {
    const a = audio.current
    if (!a) return
    a.playbackRate = speed
    ;(a as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true
    if (playing && mode === 'synth') clock.current = { wall: performance.now(), t0: time }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speed])
  useEffect(() => { if (playing || counting) stop() /* changing the source or the level stops playback */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, level, mix])

  const idx = tab.notes.findIndex((n) => time < n.start + n.dur && time >= n.start - 0.25)
  const cur = idx >= 0 ? tab.notes[idx] : null
  const nxt = idx >= 0 ? tab.notes[idx + 1] : tab.notes[0]
  const lines = useMemo(() => describeTab(tab, tuning, ROW_NAMES, settings.count), [tab, tuning, settings.count])
  const copy = async () => { try { await navigator.clipboard.writeText(lines.join('\n')); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* clipboard blocked */ } }
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  const tap = () => {
    const now = performance.now()
    taps.current = [...taps.current.filter((x) => now - x < 2500), now]
    if (taps.current.length >= 3) {
      const gaps = taps.current.slice(1).map((x, i) => x - taps.current[i])
      setBpm(Math.max(40, Math.min(240, Math.round((60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)) * 10) / 10)))
      setOffset(((time % (60 / bpm)) + 60 / bpm) % (60 / bpm))
    }
  }
  const bar = barOf(time, bpm, offset, perBar)
  const toggleReg = (r: Register) => {
    const has = settings.registers.includes(r)
    const next = has ? settings.registers.filter((x) => x !== r) : [...settings.registers, r]
    if (next.length) setSettings({ registers: next })
  }

  return (
    <div>
      <h2 className="display text-3xl">{title}</h2>
      <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('song.notes', { n: tab.notes.length })}{note ? ` · ${note}` : ''}{custom ? ` · ✎ ${t('edit.edited')}` : ''}</p>
      {tab.shift !== 0 && <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{t('song.shifted', { n: tab.shift / 12 })}</p>}
      {tab.outOfRange > 0 && <p className="mt-1 text-sm" style={{ color: 'var(--push)' }}>{t('song.outside', { n: tab.outOfRange })}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Controles">
        {playing || counting ? <button className="btn btn--primary" onClick={stop}>❚❚ {t('song.pause')}</button> : <button className="btn btn--primary" onClick={play}>▶ {t('song.play')}</button>}
        <button className="btn" onClick={again}>↺ {t('song.again')}</button>
        <button className="btn" onClick={() => { stop(); seek(0) }} aria-label={t('player.toStart')}>⏮</button>
        {audioUrl && <button className="chip" aria-pressed={mode === 'audio'} onClick={() => setMode(mode === 'audio' ? 'synth' : 'audio')}>{mode === 'audio' ? t('song.withAudio') : t('song.withAccordion')}</button>}
        {stemUrl && mode === 'audio' && (
          <span role="group" aria-label={t('player.mix')} className="flex gap-1">
            <button className="chip" aria-pressed={mix === 'stem'} onClick={() => setMix('stem')}>{t('player.mix.stem')}</button>
            <button className="chip" aria-pressed={mix === 'full'} onClick={() => setMix('full')}>{t('player.mix.full')}</button>
          </span>
        )}
        <label className="flex items-center gap-2 text-sm">{t('song.speed')}
          <select className="field !w-auto !min-h-0 !py-1" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label={t('song.speed')}>
            {[0.25, 0.35, 0.5, 0.65, 0.75, 0.85, 1].map((v) => <option key={v} value={v}>{Math.round(v * 100)} %</option>)}
          </select>
        </label>
        <span className="text-sm tabular-nums" style={{ color: 'var(--muted)' }}>{fmt(time)} / {fmt(duration)} · {t('player.bar')} {bar.bar > 0 ? bar.bar : '–'}</span>
        {(cur || counting) && <span className={`dirbadge dirbadge--${cur?.dir ?? 'pull'} ml-auto`}>{counting ? t('player.countIn') : cur!.dir === 'pull' ? `← ${t('board.pull')}` : `${t('board.push')} →`}</span>}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={t('song.level')}>
        {LEVELS.map((l) => <button key={l} className="chip" aria-pressed={level === l} title={t(`song.level.${l}.d` as Key)} onClick={() => setLevel(l)}>{t(`song.level.${l}` as Key)}</button>)}
        <span className="text-sm" style={{ color: 'var(--muted)' }}>{t(`song.level.${level}.d` as Key)}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={t('player.practice')}>
        <button className="chip" aria-pressed={loop.on} onClick={() => setLoop((l) => ({ ...l, on: !l.on && l.b > l.a }))} disabled={loop.b <= loop.a}>{t('player.loop')}</button>
        <button className="chip" onClick={() => setLoop((l) => ({ on: l.b > time, a: time, b: l.b > time ? l.b : Math.min(duration, time + 8) }))}>{t('player.startHere')}</button>
        <button className="chip" onClick={() => setLoop((l) => ({ on: time > l.a, a: time > l.a ? l.a : Math.max(0, time - 8), b: time }))}>{t('player.endHere')}</button>
        {loop.b > loop.a && <span className="text-sm" style={{ color: 'var(--muted)' }}>{fmt(loop.a)}–{fmt(loop.b)} <button className="underline" onClick={() => setLoop({ on: false, a: 0, b: 0 })}>{t('player.clearLoop')}</button></span>}
        {!locked && <button className="chip" aria-pressed={editing} onClick={() => { setEditing((v) => !v); setSel(-1) }}>✎ {t('edit.toggle')}</button>}
        <span className="mx-1 h-5 w-px" style={{ background: 'var(--line)' }} />
        <button className="chip" aria-pressed={metro} onClick={() => setMetro((v) => !v)}>{t('player.metronome')}</button>
        <button className="chip" aria-pressed={countIn} onClick={() => setCountIn((v) => !v)}>{t('player.countInBtn')}</button>
        <label className="flex items-center gap-1 text-sm">BPM
          <input type="number" className="field !w-20 !min-h-0 !py-1" min={40} max={240} step={0.5} value={Math.round(bpm * 10) / 10} onChange={(e) => setBpm(Math.max(40, Math.min(240, Number(e.target.value) || bpm)))} aria-label="BPM" />
        </label>
        <button className="chip" onClick={() => setBpm((b) => Math.max(40, b / 2))} title={t('player.half')}>½×</button>
        <button className="chip" onClick={() => setBpm((b) => Math.min(240, b * 2))} title={t('player.double')}>2×</button>
        <button className="chip" onClick={tap} title={t('player.tapHint')}>{t('player.tap')}</button>
        <button className="chip" onClick={() => setOffset(((time % spb) + spb) % spb)} title={t('player.beatHereHint')}>{t('player.beatHere')}</button>
        <span role="group" aria-label={t('player.meter')} className="flex items-center gap-1 text-sm">{t('player.meter')}
          {([2, 3, 4] as const).map((m) => <button key={m} className="chip" aria-pressed={perBar === m} onClick={() => setPerBar(m)}>{m}/4</button>)}
        </span>
      </div>

      {peaks && peaks.length > 0 && (
        <div className="mt-3">
          <Waveform peaks={peaks} duration={duration} time={time} loop={loop} onSeek={seek} onLoop={(a, b) => setLoop({ on: true, a, b })} label={t('player.waveform')} />
          <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>{t('player.dragHint')}</p>
        </div>
      )}

      <div className="mt-3">
        <Roll notes={tab.notes} time={time} bpm={bpm} offset={offset} beatsPerBar={perBar} count={settings.count} current={idx} label={t('player.roll')} rowNames={['F', 'C', 'G']} bellowsLabel={`${t('board.pull')}/${t('board.push')}`} selected={editing ? sel : -1} onPick={editing ? pick : undefined} />
      </div>

      <div className="mt-3">
        <Board
          dir={editing && selNote ? selNote.dir : cur?.dir ?? 'pull'}
          hints={editing && selNote ? [{ btn: selNote.btn, dir: selNote.dir }] : cur ? [{ btn: cur.btn, dir: cur.dir }] : []}
          next={editing ? [] : nxt ? [{ btn: nxt.btn, dir: nxt.dir }] : []}
          keyProps={editing ? (b: Btn) => ({ onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); assignButton(b) } }) : undefined}
        />
      </div>
      {editing && (
        <section className="card mt-3" aria-label={t('edit.title')}>
          <h3 className="font-bold">✎ {t('edit.title')}</h3>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>{selNote ? t('edit.hintSelected') : t('edit.hint')}</p>
          {selNote && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex flex-col gap-1 text-sm">{t('edit.row')}
                <select className="field" aria-label={t('edit.row')} value={selNote.btn.row} onChange={(e) => patchSel({ btn: { row: Number(e.target.value) as RowId, n: selNote.btn.n } })}>
                  {([0, 1, 2] as RowId[]).map((r) => <option key={r} value={r}>{ROW_NAMES[r]}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">{t('edit.button')}
                <select className="field" aria-label={t('edit.button')} value={selNote.btn.n} onChange={(e) => patchSel({ btn: { row: selNote.btn.row, n: Number(e.target.value) } })}>
                  {Array.from({ length: ROW_SIZE[selNote.btn.row] }, (_, i) => i + 1).filter((n) => settings.count === 34 || n > 1).map((n) => {
                    const b: Btn = { row: selNote.btn.row, n }
                    return <option key={n} value={n}>{labelNumber(b, settings.count)} · {noteOf(b, selNote.dir, tuning).name}</option>
                  })}
                </select>
              </label>
              <div className="flex flex-col gap-1 text-sm" role="group" aria-label={t('edit.direction')}>{t('edit.direction')}
                <span className="flex gap-1">
                  <button className="chip" aria-pressed={selNote.dir === 'pull'} onClick={() => patchSel({ dir: 'pull' })}>← {t('board.pull')}</button>
                  <button className="chip" aria-pressed={selNote.dir === 'push'} onClick={() => patchSel({ dir: 'push' })}>{t('board.push')} →</button>
                </span>
              </div>
              <label className="flex flex-col gap-1 text-sm">{t('edit.start')}
                <input className="field" type="number" step={0.01} min={0} aria-label={t('edit.start')} value={Math.round(selNote.start * 1000) / 1000} onChange={(e) => patchSel({ start: Number(e.target.value) })} />
              </label>
              <label className="flex flex-col gap-1 text-sm">{t('edit.length')}
                <input className="field" type="number" step={0.01} min={0.05} aria-label={t('edit.length')} value={Math.round(selNote.dur * 1000) / 1000} onChange={(e) => patchSel({ dur: Number(e.target.value) })} />
              </label>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {selNote && <button className="btn" onClick={() => hear(selNote)}>▶ {t('edit.hear')}</button>}
            {selNote && <button className="btn" onClick={duplicateSel}>⧉ {t('edit.duplicate')}</button>}
            {selNote && <button className="btn" onClick={removeSel}>🗑 {t('edit.delete')}</button>}
            <button className="btn" onClick={undo} disabled={!hist.current.canUndo}>↶ {t('edit.undo')}</button>
            <button className="btn" onClick={redo} disabled={!hist.current.canRedo}>↷ {t('edit.redo')}</button>
            {custom && <button className="btn" onClick={() => { if (window.confirm(t('edit.restoreConfirm'))) restoreAuto() }}>{t('edit.restore')}</button>}
          </div>
          <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>{t('edit.keys')}</p>
        </section>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={t('set.registers')}>
        {REGISTERS.map((r) => <button key={r} className="reg" aria-pressed={settings.registers.includes(r)} onClick={() => toggleReg(r)}>{t(`reg.${r}` as Key)}</button>)}
      </div>

      {src && <audio ref={audio} src={src} preload="auto" onEnded={() => { stop(); setTime(0) }} />}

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

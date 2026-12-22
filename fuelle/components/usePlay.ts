'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { keyOf, noteOf, ROW_SIZE, type Btn, type Dir, type RowId } from '@/lib/accordion'
import { synth } from '@/lib/audio'
import { useApp } from './AppProvider'

export interface Held { btn: Btn; dir: Dir }

// computer keyboard: the three letter rows are the three accordion rows, the first key of each row is the lowest button
const KEY_ROWS: Record<RowId, string[]> = {
  0: ['KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
  1: ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash'],
  2: ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash', 'ShiftRight'],
}
const codeToBtn = (code: string, count: 31 | 34): Btn | null => {
  for (const row of [0, 1, 2] as RowId[]) {
    const i = KEY_ROWS[row].indexOf(code)
    if (i >= 0) {
      const n = i + (count === 31 ? 2 : 1)
      return n <= ROW_SIZE[row] ? { row, n } : null
    }
  }
  return null
}

/** Everything about playing the on-screen accordion: touch, mouse, keyboard, the bellows and the sound. */
export function usePlay(opts: { enabled?: boolean; sound?: boolean; onPress?: (h: Held, held: Held[]) => void } = {}) {
  const { enabled = true, sound = true } = opts
  const { tuning, settings } = useApp()
  const [bellows, setBellowsState] = useState(false) // true while the bellows zone, space or shift is held
  const [pressed, setPressed] = useState<Held[]>([])
  const pressedRef = useRef<Held[]>([])
  const bellowsRef = useRef(false)
  const pointers = useRef(new Map<number, string>())
  const kbd = useRef({ space: false, shift: false, digits: new Set<string>() })
  const onPressRef = useRef(opts.onPress)
  onPressRef.current = opts.onPress

  const dirNow = useCallback((): Dir => ((bellowsRef.current !== settings.invert) ? 'push' : 'pull'), [settings.invert])
  const dir: Dir = bellows !== settings.invert ? 'push' : 'pull'

  const sync = (next: Held[]) => { pressedRef.current = next; setPressed(next) }
  const voice = useCallback((h: Held) => {
    if (!sound) return
    synth().registers = new Set(settings.registers)
    synth().setVolume(settings.volume)
    synth().on(keyOf(h.btn), noteOf(h.btn, h.dir, tuning).midi)
  }, [sound, settings.registers, settings.volume, tuning])

  const press = useCallback((btn: Btn) => {
    const h: Held = { btn, dir: dirNow() }
    const next = [...pressedRef.current.filter((x) => keyOf(x.btn) !== keyOf(btn)), h]
    sync(next)
    voice(h)
    onPressRef.current?.(h, next)
  }, [dirNow, voice])
  const release = useCallback((btn: Btn) => {
    sync(pressedRef.current.filter((x) => keyOf(x.btn) !== keyOf(btn)))
    if (sound) synth().off(keyOf(btn))
  }, [sound])

  // changing the bellows direction while buttons are held plays the other note of each button
  const setBellows = useCallback((v: boolean) => {
    if (bellowsRef.current === v) return
    bellowsRef.current = v
    setBellowsState(v)
    const d = dirNow()
    const next = pressedRef.current.map((h) => ({ ...h, dir: d }))
    sync(next)
    for (const h of next) voice(h)
    for (const h of next) onPressRef.current?.(h, next)
  }, [dirNow, voice])

  useEffect(() => {
    if (!enabled) return
    const typing = (e: KeyboardEvent) => ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)
    const updateBellows = () => setBellows(kbd.current.space || kbd.current.shift || kbd.current.digits.size > 0)
    const down = (e: KeyboardEvent) => {
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'Space') { e.preventDefault(); kbd.current.space = true; updateBellows(); return }
      if (e.code === 'ShiftLeft') { kbd.current.shift = true; updateBellows(); return }
      if (/^Digit\d$/.test(e.code)) { kbd.current.digits.add(e.code); updateBellows(); return }
      const btn = codeToBtn(e.code, settings.count)
      if (btn && !e.repeat) { e.preventDefault(); press(btn) }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') kbd.current.space = false
      else if (e.code === 'ShiftLeft') kbd.current.shift = false
      else if (/^Digit\d$/.test(e.code)) kbd.current.digits.delete(e.code)
      else { const btn = codeToBtn(e.code, settings.count); if (btn) release(btn); return }
      updateBellows()
    }
    const blur = () => { kbd.current = { space: false, shift: false, digits: new Set() }; updateBellows(); for (const h of pressedRef.current) release(h.btn) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [enabled, press, release, setBellows, settings.count])

  useEffect(() => () => { if (sound) synth().allOff() }, [sound])

  /** Pointer handlers for one on-screen button. */
  const keyProps = useCallback((btn: Btn) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); pointers.current.set(e.pointerId, keyOf(btn)); press(btn) },
    onPointerUp: (e: React.PointerEvent) => { if (pointers.current.delete(e.pointerId)) release(btn) },
    onPointerCancel: (e: React.PointerEvent) => { if (pointers.current.delete(e.pointerId)) release(btn) },
    onPointerLeave: (e: React.PointerEvent) => { if (pointers.current.delete(e.pointerId)) release(btn) },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }), [press, release])
  const bellowsProps = useMemo(() => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); setBellows(true) },
    onPointerUp: () => setBellows(false),
    onPointerCancel: () => setBellows(false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }), [setBellows])

  return { pressed, dir, bellows, press, release, keyProps, bellowsProps, setBellows }
}

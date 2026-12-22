// Editing a song's tab by hand: notes as buttons (row, button number, bellows direction) with a start and a length.
import { ROW_SIZE, noteOf, type Btn, type Dir, type RowId, type Tuning } from './accordion'
import type { TabNote } from './tab'

export interface EditNote { start: number; dur: number; btn: Btn; dir: Dir }

export const MIN_DUR = 0.05
const r3 = (x: number) => Math.round(x * 1000) / 1000

export const sortNotes = (l: EditNote[]) => [...l].sort((a, b) => a.start - b.start || a.btn.row - b.btn.row || a.btn.n - b.btn.n)
export const fromTab = (notes: TabNote[]): EditNote[] => notes.map((n) => ({ start: r3(n.start), dur: r3(n.dur), btn: { ...n.btn }, dir: n.dir }))

/** The editable notes as the tab the player uses (the pitch each button gives is looked up from the accordion). */
export function toTabNotes(list: EditNote[], tuning: Tuning): TabNote[] {
  return sortNotes(list).map((n) => { const midi = noteOf(n.btn, n.dir, tuning).midi; return { start: n.start, dur: n.dur, midi, btn: n.btn, dir: n.dir, played: midi, shifted: false } })
}

/** The nearest real button: row 0 to 2, number from the lowest button the model has up to the highest of the row. */
export function clampBtn(row: number, n: number, count: 31 | 34 = 34): Btn {
  const r = Math.max(0, Math.min(2, Math.round(row))) as RowId
  return { row: r, n: Math.max(count === 31 ? 2 : 1, Math.min(ROW_SIZE[r], Math.round(n))) }
}

export interface Edited { list: EditNote[]; index: number }
/** Change one note. Returns the new list and where the note sits now (it can move when its start changes). */
export function setNote(list: EditNote[], i: number, patch: Partial<Omit<EditNote, 'btn'>> & { btn?: Btn }, count: 31 | 34 = 34): Edited {
  const cur = list[i]
  if (!cur) return { list, index: -1 }
  const btn = patch.btn ? clampBtn(patch.btn.row, patch.btn.n, count) : cur.btn
  const next: EditNote = { start: Math.max(0, r3(patch.start ?? cur.start)), dur: Math.max(MIN_DUR, r3(patch.dur ?? cur.dur)), btn, dir: patch.dir ?? cur.dir }
  const rest = list.filter((_, k) => k !== i)
  const sorted = sortNotes([...rest, next])
  return { list: sorted, index: sorted.indexOf(next) }
}
export function removeAt(list: EditNote[], i: number): EditNote[] { return list.filter((_, k) => k !== i) }
export function insertNote(list: EditNote[], note: EditNote, count: 31 | 34 = 34): Edited {
  const n: EditNote = { start: Math.max(0, r3(note.start)), dur: Math.max(MIN_DUR, r3(note.dur)), btn: clampBtn(note.btn.row, note.btn.n, count), dir: note.dir }
  const sorted = sortNotes([...list, n])
  return { list: sorted, index: sorted.indexOf(n) }
}
/** Round a moment to the nearest fraction of a beat (4 = sixteenth notes in 4/4) so added notes land on the beat. */
export function snap(t: number, bpm: number, offset: number, parts = 2): number {
  const step = 60 / bpm / parts
  return Math.max(0, r3(offset + Math.round((t - offset) / step) * step))
}
/** The note that sounds at a moment in a row, or -1. */
export function noteAt(list: EditNote[], t: number, row: number): number {
  for (let i = list.length - 1; i >= 0; i--) if (list[i].btn.row === row && t >= list[i].start && t <= list[i].start + Math.max(list[i].dur, 0.12)) return i
  return -1
}
/** A starting button for a note added in a row: the one next to the last note of that row, else the middle of the row. */
export function defaultButton(list: EditNote[], row: number, t: number, count: 31 | 34 = 34): { btn: Btn; dir: Dir } {
  const before = [...list].filter((n) => n.btn.row === row && n.start <= t).pop()
  if (before) return { btn: clampBtn(row, before.btn.n, count), dir: before.dir }
  return { btn: clampBtn(row, 6, count), dir: 'pull' }
}

/** Undo and redo for edits: a stack of earlier lists. */
export class History {
  private past: EditNote[][] = []
  private future: EditNote[][] = []
  constructor(private cap = 60) {}
  push(before: EditNote[]) { this.past.push(before); if (this.past.length > this.cap) this.past.shift(); this.future = [] }
  undo(now: EditNote[]): EditNote[] | null { const p = this.past.pop(); if (!p) return null; this.future.push(now); return p }
  redo(now: EditNote[]): EditNote[] | null { const f = this.future.pop(); if (!f) return null; this.past.push(now); return f }
  get canUndo() { return this.past.length > 0 }
  get canRedo() { return this.future.length > 0 }
  clear() { this.past = []; this.future = [] }
}

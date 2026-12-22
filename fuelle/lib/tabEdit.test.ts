import { describe, expect, it } from 'vitest'
import { tuningById, noteOf } from './accordion'
import { History, clampBtn, defaultButton, fromTab, insertNote, noteAt, removeAt, setNote, snap, toTabNotes, type EditNote } from './tabEdit'
import { toTab } from './tab'

const sol = tuningById('sol')
const L: EditNote[] = [
  { start: 0, dur: 0.4, btn: { row: 1, n: 6 }, dir: 'pull' },
  { start: 0.5, dur: 0.4, btn: { row: 1, n: 7 }, dir: 'push' },
  { start: 1, dur: 0.4, btn: { row: 2, n: 5 }, dir: 'pull' },
]

describe('editing notes', () => {
  it('changes a button and direction, keeping the list sorted', () => {
    const r = setNote(L, 1, { btn: { row: 2, n: 3 }, dir: 'pull' })
    expect(r.list[1]).toMatchObject({ btn: { row: 2, n: 3 }, dir: 'pull', start: 0.5 })
    expect(r.index).toBe(1)
    expect(L[1].btn).toEqual({ row: 1, n: 7 }) // the original list is untouched
  })
  it('moving a note in time re-sorts and reports where it went', () => {
    const r = setNote(L, 0, { start: 1.2 })
    expect(r.list.map((n) => n.start)).toEqual([0.5, 1, 1.2])
    expect(r.index).toBe(2)
  })
  it('keeps buttons real: clamps to the row and to the model, and a length never goes below the minimum', () => {
    expect(clampBtn(1, 40)).toEqual({ row: 1, n: 12 })
    expect(clampBtn(0, 12)).toEqual({ row: 0, n: 11 })
    expect(clampBtn(2, 0, 31)).toEqual({ row: 2, n: 2 })
    expect(clampBtn(9, 3)).toEqual({ row: 2, n: 3 })
    expect(setNote(L, 0, { dur: -3, start: -2 }).list[0]).toMatchObject({ dur: 0.05, start: 0 })
  })
  it('adds and deletes', () => {
    const a = insertNote(L, { start: 0.25, dur: 0.2, btn: { row: 0, n: 4 }, dir: 'push' })
    expect(a.list).toHaveLength(4)
    expect(a.list[a.index].btn).toEqual({ row: 0, n: 4 })
    expect(removeAt(a.list, a.index)).toEqual(L)
  })
  it('finds the note under a click, per row', () => {
    expect(noteAt(L, 0.6, 1)).toBe(1)
    expect(noteAt(L, 0.6, 2)).toBe(-1)
    expect(noteAt(L, 1.1, 2)).toBe(2)
  })
  it('suggests a button next to the last note of the row', () => {
    expect(defaultButton(L, 1, 0.9)).toEqual({ btn: { row: 1, n: 7 }, dir: 'push' })
    expect(defaultButton(L, 0, 0.9)).toEqual({ btn: { row: 0, n: 6 }, dir: 'pull' })
  })
  it('snaps a moment to the beat grid', () => {
    expect(snap(0.62, 120, 0.1, 2)).toBeCloseTo(0.6, 5) // grid of 0.25 s from 0.1: 0.1, 0.35, 0.6
    expect(snap(-1, 120, 0)).toBe(0)
  })
})

describe('turning edits into the player tab', () => {
  it('round-trips an automatic tab and gives each note its pitch from the accordion', () => {
    const auto = toTab([{ start: 0, dur: 0.3, midi: 67 }, { start: 0.4, dur: 0.3, midi: 71 }], sol, 'simple')
    const edit = fromTab(auto.notes)
    const back = toTabNotes(edit, sol)
    expect(back.map((n) => [n.btn, n.dir])).toEqual(auto.notes.map((n) => [n.btn, n.dir]))
    expect(back[0].midi).toBe(noteOf(edit[0].btn, edit[0].dir, sol).midi)
    expect(back.every((n) => !n.shifted)).toBe(true)
  })
})

describe('undo and redo', () => {
  it('steps back and forward, and a new edit clears what could be redone', () => {
    const h = new History()
    const a = L, b = removeAt(L, 0), c = removeAt(b, 0)
    h.push(a); h.push(b)
    expect(h.undo(c)).toBe(b)
    expect(h.undo(b)).toBe(a)
    expect(h.undo(a)).toBeNull()
    expect(h.redo(a)).toBe(b)
    h.push(b)
    expect(h.canRedo).toBe(false)
  })
})

// The button accordion: which note every button plays, pulling and pushing, in every tuning.
// The layout is the standard three-row "GCF" (Sol) accordion. The other tunings play the same buttons a fixed
// number of semitones away, so a lesson written as "row, button, direction" works on all of them.

export type Dir = 'pull' | 'push'
export type RowId = 0 | 1 | 2 // 0 = outer row (Fa), 1 = middle row (Do), 2 = inner row (Sol)
export interface Btn { row: RowId; n: number } // n counts from 1 at the lowest button of the row

export const ROW_NAMES = ['Fa', 'Do', 'Sol'] as const
export const ROW_SIZE: Record<RowId, number> = { 0: 11, 1: 12, 2: 11 }

// pitch classes of the Sol (GCF) accordion, by row, button 1 first. 0 = C, 1 = C#, ... 11 = B
const PC: Record<Dir, Record<RowId, number[]>> = {
  pull: {
    0: [1, 4, 7, 10, 2, 4, 7, 10, 2, 4, 7], // C# E G Bb D E G Bb D E G
    1: [8, 11, 2, 5, 9, 11, 2, 5, 9, 11, 2, 5], // G# B D F A B D F A B D F
    2: [3, 9, 0, 4, 6, 9, 0, 4, 6, 9, 0], // Eb A C E F# A C E F# A C
  },
  push: {
    0: [3, 0, 5, 9, 0, 5, 9, 0, 5, 9, 0], // Eb C F A C F A C F A C
    1: [6, 7, 0, 4, 7, 0, 4, 7, 0, 4, 7, 0], // F# G C E G C E G C E G C
    2: [1, 7, 11, 2, 7, 11, 2, 7, 11, 2, 7], // C# G B D G B D G B D G
  },
}
// MIDI number of button 1 for each row and direction; later buttons go up to the next matching pitch
const START: Record<Dir, Record<RowId, number>> = {
  pull: { 0: 61, 1: 56, 2: 51 },
  push: { 0: 63, 1: 54, 2: 49 },
}

export interface Tuning { id: string; name: string; letters: string; shift: number; flats: boolean }
// shift: semitones from the Sol accordion
export const TUNINGS: Tuning[] = [
  { id: 'sol', name: 'Sol', letters: 'GCF', shift: 0, flats: false },
  { id: 'fa', name: 'Fa', letters: 'FBbEb', shift: -2, flats: true },
  { id: 'mi', name: 'Mi', letters: 'EAD', shift: -3, flats: false },
  { id: 'la', name: 'La', letters: 'ADG', shift: 2, flats: false },
  { id: 'sib', name: 'Sib', letters: 'BbEbAb', shift: 3, flats: true },
  { id: 'fas', name: 'Fa#', letters: 'F#BE', shift: -1, flats: false },
]
export const tuningById = (id: string) => TUNINGS.find((t) => t.id === id) ?? TUNINGS[0]

export const buttonCount = (count: 31 | 34) => count

/** Buttons of the accordion, in row order, lowest first. The 31-button model has no first button in any row. */
export function buttons(count: 31 | 34 = 34): Btn[] {
  const out: Btn[] = []
  for (const row of [0, 1, 2] as RowId[]) for (let n = count === 31 ? 2 : 1; n <= ROW_SIZE[row]; n++) out.push({ row, n })
  return out
}
/** The number printed on a button. */
export const labelNumber = (b: Btn, count: 31 | 34) => (count === 31 ? b.n - 1 : b.n)
export const keyOf = (b: Btn, dir?: Dir) => `${b.row}-${b.n}${dir ? `-${dir}` : ''}`

const midiTable: Record<Dir, Record<RowId, number[]>> = { pull: { 0: [], 1: [], 2: [] }, push: { 0: [], 1: [], 2: [] } }
for (const dir of ['pull', 'push'] as Dir[]) {
  for (const row of [0, 1, 2] as RowId[]) {
    let last = START[dir][row]
    PC[dir][row].forEach((pc, i) => {
      if (i === 0) { midiTable[dir][row].push(last); return }
      let m = last + 1
      while (((m % 12) + 12) % 12 !== pc) m++
      midiTable[dir][row].push(m)
      last = m
    })
  }
}

export interface Note { midi: number; pc: number; name: string; letter: string }
const SOLFEGE_SHARP = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si']
const SOLFEGE_FLAT = ['Do', 'Reb', 'Re', 'Mib', 'Mi', 'Fa', 'Solb', 'Sol', 'Lab', 'La', 'Sib', 'Si']
const LETTER_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const LETTER_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
// the Sol accordion is spelled the way the layout is usually written (Do#, Sol#, Mib, Sib, Fa#)
const SOL_SPELL_SOLFEGE = ['Do', 'Do#', 'Re', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'Sib', 'Si']
const SOL_SPELL_LETTER = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']

export function noteName(midi: number, tuning: Tuning): { name: string; letter: string } {
  const pc = ((midi % 12) + 12) % 12
  if (tuning.id === 'sol') return { name: SOL_SPELL_SOLFEGE[pc], letter: SOL_SPELL_LETTER[pc] }
  return tuning.flats ? { name: SOLFEGE_FLAT[pc], letter: LETTER_FLAT[pc] } : { name: SOLFEGE_SHARP[pc], letter: LETTER_SHARP[pc] }
}

export function noteOf(b: Btn, dir: Dir, tuning: Tuning = TUNINGS[0]): Note {
  const midi = midiTable[dir][b.row][b.n - 1] + tuning.shift
  const { name, letter } = noteName(midi, tuning)
  return { midi, pc: ((midi % 12) + 12) % 12, name, letter }
}
export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export interface Option { btn: Btn; dir: Dir; midi: number }
/** Every button and direction that plays this pitch class, nearest to `near` (a MIDI number) first. */
export function findButtons(pc: number, tuning: Tuning, count: 31 | 34 = 34, near?: number): Option[] {
  const out: Option[] = []
  for (const btn of buttons(count)) for (const dir of ['pull', 'push'] as Dir[]) {
    const n = noteOf(btn, dir, tuning)
    if (n.pc === ((pc % 12) + 12) % 12) out.push({ btn, dir, midi: n.midi })
  }
  if (near !== undefined) out.sort((a, b) => Math.abs(a.midi - near) - Math.abs(b.midi - near))
  return out
}
/** The lowest and highest pitch the accordion can play. */
export function range(tuning: Tuning, count: 31 | 34 = 34): [number, number] {
  const all = buttons(count).flatMap((b) => (['pull', 'push'] as Dir[]).map((d) => noteOf(b, d, tuning).midi))
  return [Math.min(...all), Math.max(...all)]
}
/** The pitch classes this accordion can play at all. */
export function playablePitchClasses(tuning: Tuning, count: 31 | 34 = 34): Set<number> {
  return new Set(buttons(count).flatMap((b) => (['pull', 'push'] as Dir[]).map((d) => noteOf(b, d, tuning).pc)))
}

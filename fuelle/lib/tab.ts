// From melody notes to buttons: which button, in which direction, for every note, with the least hand and bellows movement.
import { buttons, findButtons, noteOf, range, type Btn, type Dir, type Tuning } from './accordion'
import type { MelodyNote } from './pitch'

export type Level = 'ultra' | 'simple' | 'original'
export const LEVELS: Level[] = ['ultra', 'simple', 'original']

export interface TabNote { start: number; dur: number; midi: number; btn: Btn; dir: Dir; played: number; shifted: boolean }
export interface Tab { notes: TabNote[]; shift: number; outOfRange: number }

interface Cost { moveRow: number; moveBtn: number; turn: number; push: number; octave: number }
const COSTS: Record<Level, Cost> = {
  ultra: { moveRow: 2.5, moveBtn: 0.8, turn: 6, push: 4, octave: 0.6 },
  simple: { moveRow: 2, moveBtn: 0.6, turn: 2.5, push: 0.6, octave: 0.4 },
  original: { moveRow: 1.2, moveBtn: 0.35, turn: 0.8, push: 0, octave: 1 },
}

/** The whole-octave shift that fits the most notes inside the accordion's range. */
export function bestShift(notes: MelodyNote[], tuning: Tuning, count: 31 | 34 = 34): number {
  const [lo, hi] = range(tuning, count)
  let best = 0
  let bestScore = -Infinity
  for (const s of [-36, -24, -12, 0, 12, 24, 36]) {
    let inside = 0
    for (const n of notes) if (n.midi + s >= lo && n.midi + s <= hi) inside++
    const score = inside - Math.abs(s) * 0.001
    if (score > bestScore) { bestScore = score; best = s }
  }
  return best
}

const dist = (a: { btn: Btn; dir: Dir }, b: { btn: Btn; dir: Dir }, c: Cost) =>
  Math.abs(a.btn.row - b.btn.row) * c.moveRow + Math.abs(a.btn.n - b.btn.n) * c.moveBtn + (a.dir !== b.dir ? c.turn : 0)

/** Pick one button per note (Viterbi: cheapest path through all the choices). */
export function toTab(notes: MelodyNote[], tuning: Tuning, level: Level, count: 31 | 34 = 34): Tab {
  const cost = COSTS[level]
  const shift = bestShift(notes, tuning, count)
  const [lo, hi] = range(tuning, count)
  const cands = notes.map((n) => {
    const target = n.midi + shift
    const all = findButtons(n.midi, tuning, count, target).filter((o) => Math.abs(o.midi - target) <= 14).slice(0, 8)
    const options = all.length ? all : findButtons(n.midi, tuning, count, target).slice(0, 4)
    return options.map((o) => ({ ...o, own: (Math.abs(o.midi - target)) * cost.octave + (o.dir === 'push' ? cost.push : 0) }))
  })
  const best: { total: number; prev: number }[][] = []
  cands.forEach((opts, i) => {
    best.push(opts.map((o) => {
      if (i === 0) return { total: o.own, prev: -1 }
      let bt = Infinity
      let bp = 0
      cands[i - 1].forEach((p, pi) => {
        const t = best[i - 1][pi].total + dist(p, o, cost)
        if (t < bt) { bt = t; bp = pi }
      })
      return { total: bt + o.own, prev: bp }
    }))
  })
  const out: TabNote[] = []
  if (notes.length) {
    let k = best[notes.length - 1].reduce((bi, x, i, arr) => (x.total < arr[bi].total ? i : bi), 0)
    for (let i = notes.length - 1; i >= 0; i--) {
      const o = cands[i][k]
      const n = notes[i]
      out.unshift({ start: n.start, dur: n.dur, midi: n.midi + shift, btn: o.btn, dir: o.dir, played: o.midi, shifted: o.midi !== n.midi + shift })
      k = best[i][k].prev
    }
  }
  return { notes: out, shift, outOfRange: notes.filter((n) => n.midi + shift < lo || n.midi + shift > hi).length }
}

/** Plain-text list of the tab ("pull Sol 4, push Do 3 ...") for copying. */
export function describeTab(tab: Tab, tuning: Tuning, rowNames: readonly string[], count: 31 | 34 = 34): string[] {
  return tab.notes.map((n, i) => {
    const note = noteOf(n.btn, n.dir, tuning)
    return `${i + 1}. ${n.dir === 'pull' ? '<-' : '->'} ${rowNames[n.btn.row]} ${n.btn.n - (count === 31 ? 1 : 0)} (${note.name})`
  })
}
export const allButtons = buttons

import { describe, expect, it } from 'vitest'
import { frequency } from './accordion'
import { spectralMelody } from './spectral'

const RATE = 22050
type Ev = { lo?: number; hi: number; dur: number } // a melody note, optionally with a lower note a third below
function render(events: Ev[], opts: { bass?: number; chord?: number[]; gap?: number; noise?: number } = {}): Float32Array {
  const gap = opts.gap ?? 0.08
  const total = events.reduce((s, e) => s + e.dur + gap, 0)
  const out = new Float32Array(Math.round(total * RATE))
  let seed = 7
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5 }
  const add = (midi: number, from: number, to: number, amp: number) => {
    const f = frequency(midi)
    for (let i = from; i < to; i++) {
      const t = i / RATE
      const env = Math.min(1, (i - from) / (0.012 * RATE), (to - i) / (0.02 * RATE))
      out[i] += env * amp * (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(4 * Math.PI * f * t) + 0.3 * Math.sin(6 * Math.PI * f * t))
    }
  }
  let at = 0
  for (const e of events) {
    const a = Math.round(at * RATE), b = Math.round((at + e.dur) * RATE)
    add(e.hi, a, b, 0.5)
    if (e.lo !== undefined) add(e.lo, a, b, 0.4)
    at += e.dur + gap
  }
  if (opts.bass !== undefined) add(opts.bass, 0, out.length, 0.35) // a steady bass
  for (const c of opts.chord ?? []) add(c, 0, out.length, 0.12) // a quiet steady chord
  if (opts.noise) for (let i = 0; i < out.length; i++) out[i] += rnd() * opts.noise
  return out
}
const names = (n: { midi: number }[]) => n.map((x) => x.midi)
const TUNE = [76, 76, 79, 83, 83, 79, 76, 74] // E5 E5 G5 B5 B5 G5 E5 D5

describe('spectral melody finder', () => {
  it('finds a single-line melody', async () => {
    const notes = await spectralMelody(render(TUNE.map((hi) => ({ hi, dur: 0.35 }))), RATE)
    expect(names(notes)).toEqual(TUNE)
  })
  it('finds the upper note when the melody is played in thirds', async () => {
    const notes = await spectralMelody(render(TUNE.map((hi) => ({ hi, lo: hi - 4, dur: 0.35 }))), RATE)
    expect(names(notes)).toEqual(TUNE)
  })
  it('is not fooled by a bass, a chord and noise under the melody', async () => {
    const notes = await spectralMelody(render(TUNE.map((hi) => ({ hi, lo: hi - 3, dur: 0.35 })), { bass: 43, chord: [55, 59, 62], noise: 0.15 }), RATE)
    expect(names(notes)).toEqual(TUNE)
  })
  it('keeps repeated notes apart and ignores silence', async () => {
    const notes = await spectralMelody(render([{ hi: 79, dur: 0.3 }, { hi: 79, dur: 0.3 }, { hi: 79, dur: 0.3 }], { gap: 0.12 }), RATE)
    expect(names(notes)).toEqual([79, 79, 79])
    expect(await spectralMelody(new Float32Array(RATE * 2), RATE)).toEqual([])
  })
  it('can report the lower voice of the thirds', async () => {
    const notes = await spectralMelody(render(TUNE.map((hi) => ({ hi, lo: hi - 4, dur: 0.35 }))), RATE, { which: 'lower' })
    expect(names(notes)).toEqual(TUNE.map((m) => m - 4))
  })
  it('reports progress and respects the time limit', async () => {
    const seen: number[] = []
    const notes = await spectralMelody(render(TUNE.map((hi) => ({ hi, dur: 0.35 }))), RATE, { maxSeconds: 1.4 }, (v) => seen.push(v))
    expect(notes.length).toBeLessThan(TUNE.length)
    expect(seen[seen.length - 1]).toBe(1)
  })
})

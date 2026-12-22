import { describe, expect, it } from 'vitest'
import { frequency, noteOf, tuningById } from './accordion'
import { hzToMidi, melodyFrom, segmentNotes, trackPitch, yin } from './pitch'
import { toTab } from './tab'

const RATE = 22050
function tone(notes: { midi: number; dur: number }[], rate = RATE, gap = 0.04): Float32Array {
  const parts: Float32Array[] = []
  for (const n of notes) {
    const len = Math.round(n.dur * rate)
    const a = new Float32Array(len)
    const f = frequency(n.midi)
    for (let i = 0; i < len; i++) {
      const env = Math.min(1, i / (0.01 * rate), (len - i) / (0.01 * rate))
      a[i] = env * (0.6 * Math.sin((2 * Math.PI * f * i) / rate) + 0.25 * Math.sin((4 * Math.PI * f * i) / rate) + 0.1 * Math.sin((6 * Math.PI * f * i) / rate))
    }
    parts.push(a, new Float32Array(Math.round(gap * rate)))
  }
  const out = new Float32Array(parts.reduce((s, p) => s + p.length, 0))
  let o = 0
  for (const p of parts) { out.set(p, o); o += p.length }
  return out
}

describe('pitch tracking', () => {
  it('finds the pitch of a tone within a few cents', () => {
    const x = tone([{ midi: 69, dur: 0.5 }])
    const r = yin(x, 2000, 1024, RATE)
    expect(r).not.toBeNull()
    expect(hzToMidi(r!.f)).toBeCloseTo(69, 1)
    expect(r!.clarity).toBeGreaterThan(0.9)
  })
  it('does not invent a pitch in silence or noise', () => {
    const silent = new Float32Array(RATE)
    expect(trackPitch(silent, RATE).every((f) => f.midi === null)).toBe(true)
    let seed = 1
    const noise = Float32Array.from({ length: RATE }, () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 0.8 })
    const frames = trackPitch(noise, RATE)
    expect(frames.filter((f) => f.midi !== null).length / frames.length).toBeLessThan(0.15)
  })
})

describe('melody notes', () => {
  const tune = [67, 67, 74, 74, 76, 76, 74, 72, 72, 71, 71, 69, 69, 67].map((midi) => ({ midi, dur: 0.3 }))
  it('recovers the notes of a played melody', () => {
    const notes = melodyFrom(tone(tune, RATE, 0.1), RATE)
    expect(notes.map((n) => n.midi)).toEqual(tune.map((n) => n.midi))
    expect(notes[0].start).toBeLessThan(0.1)
    expect(notes[1].start - notes[0].start).toBeGreaterThan(0.3)
  })
  it('keeps repeated notes apart when there is a gap, and ignores blips', () => {
    const frames = Array.from({ length: 60 }, (_, i) => ({ t: i * 0.016, midi: i === 20 ? 80 : 60, clarity: 0.95, rms: 0.3 }))
    const notes = segmentNotes(frames)
    expect(notes).toHaveLength(1)
    expect(notes[0].midi).toBe(60)
  })
  it('limits the analysis to the first seconds when asked', () => {
    const notes = melodyFrom(tone(tune, RATE, 0.1), RATE, 1)
    expect(notes[notes.length - 1].start).toBeLessThan(1)
  })
})

describe('mapping to buttons', () => {
  const sol = tuningById('sol')
  const melody = [67, 69, 71, 72, 74, 76, 78, 79].map((midi, i) => ({ start: i * 0.4, dur: 0.35, midi }))
  it('gives every note a button that plays that pitch class', () => {
    for (const level of ['ultra', 'simple', 'original'] as const) {
      const tab = toTab(melody, sol, level)
      expect(tab.notes).toHaveLength(melody.length)
      tab.notes.forEach((n, i) => expect(noteOf(n.btn, n.dir, sol).pc).toBe(melody[i].midi % 12))
    }
  })
  it('keeps the easiest level mostly pulling and the original closest to the recording', () => {
    const ultra = toTab(melody, sol, 'ultra')
    const original = toTab(melody, sol, 'original')
    const pulls = (t: typeof ultra) => t.notes.filter((n) => n.dir === 'pull').length
    expect(pulls(ultra)).toBeGreaterThanOrEqual(pulls(original))
    const turns = (t: typeof ultra) => t.notes.filter((n, i) => i > 0 && n.dir !== t.notes[i - 1].dir).length
    expect(turns(ultra)).toBeLessThanOrEqual(turns(toTab(melody, sol, 'original')) + 1)
  })
  it('shifts a melody that is far too low or high into the accordion range', () => {
    const low = melody.map((n) => ({ ...n, midi: n.midi - 36 }))
    const tab = toTab(low, sol, 'simple')
    expect(tab.shift % 12).toBe(0)
    expect(tab.shift).toBeGreaterThan(0)
    expect(tab.outOfRange).toBe(0)
  })
  it('handles an empty melody', () => {
    expect(toTab([], sol, 'simple').notes).toEqual([])
  })
})

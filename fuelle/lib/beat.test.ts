import { describe, expect, it } from 'vitest'
import { barOf, beatsBetween, estimateTempo, peaksOf } from './beat'

const RATE = 22050
function clicks(bpm: number, seconds: number, offset: number, accent = 4): Float32Array {
  const x = new Float32Array(Math.round(seconds * RATE))
  const spb = 60 / bpm
  for (let k = 0; offset + k * spb < seconds; k++) {
    const at = Math.round((offset + k * spb) * RATE)
    for (let i = 0; i < 600 && at + i < x.length; i++) x[at + i] += (k % accent === 0 ? 1 : 0.7) * Math.exp(-i / 120) * Math.sin(i * 0.4)
  }
  return x
}

describe('tempo', () => {
  it.each([100, 120, 140])('finds %i beats per minute and where the first beat is', (bpm) => {
    const t = estimateTempo(clicks(bpm, 30, 0.35), RATE)!
    expect(Math.abs(t.bpm - bpm)).toBeLessThan(1.5)
    const spb = 60 / bpm
    const off = ((t.offset - 0.35) % spb + spb) % spb
    expect(Math.min(off, spb - off)).toBeLessThan(0.04)
  })
  it('gives up on silence and on very short clips', () => {
    expect(estimateTempo(new Float32Array(RATE * 10), RATE)).toBeNull()
    expect(estimateTempo(new Float32Array(RATE), RATE)).toBeNull()
  })
})
describe('bars and beats', () => {
  it('lists the beats in a stretch of time', () => {
    expect(beatsBetween(0, 2.1, 120, 0.25).map((b) => +b.toFixed(2))).toEqual([0.25, 0.75, 1.25, 1.75])
  })
  it('names the bar and the beat', () => {
    expect(barOf(0.25, 120, 0.25, 4)).toEqual({ bar: 1, beat: 0 })
    expect(barOf(2.3, 120, 0.25, 4)).toEqual({ bar: 2, beat: 0 }) // 4 beats of 0.5 s after 0.25
    expect(barOf(1.3, 120, 0.25, 3)).toEqual({ bar: 1, beat: 2 })
    expect(barOf(0, 120, 0.25, 4).bar).toBe(0)
  })
  it('makes drawing peaks from samples', () => {
    const p = peaksOf(Float32Array.from({ length: 1000 }, (_, i) => (i < 500 ? 0.1 : 0.9)), 10)
    expect(p).toHaveLength(10)
    expect(Math.max(...p)).toBe(1)
    expect(p[0]).toBeLessThan(0.2)
  })
})

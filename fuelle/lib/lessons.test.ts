import { describe, expect, it } from 'vitest'
import { TUNINGS, noteOf, tuningById, ROW_SIZE } from './accordion'
import { FREE_LESSONS, LESSONS, lessonBySlug } from './lessons'

const sol = tuningById('sol')
const pcs = (slug: string) => lessonBySlug(slug)!.steps.map((s) => s.at.map((p) => noteOf({ row: p.row, n: p.n }, p.dir, sol).letter).join('+'))

describe('course', () => {
  it('has 14 lessons and the first 4 are free', () => {
    expect(LESSONS).toHaveLength(14)
    expect(FREE_LESSONS).toBe(4)
    expect(LESSONS.slice(0, 4).every((l) => l.free)).toBe(true)
    expect(LESSONS.slice(4).every((l) => !l.free)).toBe(true)
    expect(new Set(LESSONS.map((l) => l.slug)).size).toBe(14)
  })
  it('only uses buttons that exist, and none of the lowest buttons (so the 31-button model works too)', () => {
    for (const l of LESSONS) for (const s of l.steps) for (const p of s.at) {
      expect(p.n).toBeGreaterThanOrEqual(2)
      expect(p.n).toBeLessThanOrEqual(ROW_SIZE[p.row])
    }
  })
  it('has text in both languages and at least one step', () => {
    for (const l of LESSONS) {
      expect(l.title.es && l.title.en && l.goal.es && l.goal.en).toBeTruthy()
      expect(l.steps.length).toBeGreaterThan(2)
    }
  })
})

describe('the tunes are the tunes', () => {
  it('plays Twinkle Twinkle in C on the middle row', () => {
    expect(pcs('estrellita')).toEqual('C C G G A A G F F E E D D C'.split(' '))
  })
  it('plays Ode to Joy in C, G and F', () => {
    const ode = (k: string[]) => [k[2], k[2], k[3], k[4], k[4], k[3], k[2], k[1], k[0], k[0], k[1], k[2], k[2], k[1], k[1]]
    expect(pcs('oda-completa')).toEqual(ode(['C', 'D', 'E', 'F', 'G']))
    const three = pcs('tres-escalas')
    expect(three.slice(0, 15)).toEqual(ode(['G', 'A', 'B', 'C', 'D']))
    expect(three.slice(15, 30)).toEqual(ode(['C', 'D', 'E', 'F', 'G']))
    expect(three.slice(30)).toEqual(ode(['F', 'G', 'A', 'Bb', 'C']))
    expect(pcs('oda-primera-parte')).toEqual('E E F G G F E D'.split(' '))
  })
  it('plays real scales', () => {
    expect(pcs('sube-y-baja').slice(0, 8)).toEqual('C D E F G A B C'.split(' '))
    expect(pcs('escala-sol').slice(0, 8)).toEqual('G A B C D E F# G'.split(' '))
    expect(pcs('escala-fa').slice(0, 8)).toEqual('F G A Bb C D E F'.split(' '))
  })
  it('thirds are thirds and sixths are sixths', () => {
    const interval = (slug: string) => lessonBySlug(slug)!.steps.map((s) => Math.abs(noteOf({ row: s.at[1].row, n: s.at[1].n }, s.at[1].dir, sol).midi - noteOf({ row: s.at[0].row, n: s.at[0].n }, s.at[0].dir, sol).midi))
    expect(interval('terceras').every((i) => i === 3 || i === 4)).toBe(true)
    expect(interval('sextas').every((i) => i === 8 || i === 9)).toBe(true)
  })
  it('the closing chord is a major triad and the same lesson transposes with the tuning', () => {
    const chord = lessonBySlug('cerrando-acorde')!.steps[0].at.map((p) => noteOf({ row: p.row, n: p.n }, p.dir, sol).pc).sort((a, b) => a - b)
    expect(chord).toEqual([0, 4, 7])
    const first = lessonBySlug('estrellita')!.steps[0].at[0]
    expect(TUNINGS.map((t) => noteOf({ row: first.row, n: first.n }, first.dir, t).letter)).toEqual(['C', 'Bb', 'A', 'D', 'Eb', 'B'])
  })
})

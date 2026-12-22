import { describe, expect, it } from 'vitest'
import { TUNINGS, buttons, findButtons, noteOf, range, tuningById, labelNumber, playablePitchClasses } from './accordion'

const sol = tuningById('sol')
const names = (row: 0 | 1 | 2, dir: 'pull' | 'push', t = sol) => Array.from({ length: row === 1 ? 12 : 11 }, (_, i) => noteOf({ row, n: i + 1 }, dir, t).name)

describe('accordion layout', () => {
  it('has 34 buttons, or 31 without the first button of each row', () => {
    expect(buttons(34)).toHaveLength(34)
    const b31 = buttons(31)
    expect(b31).toHaveLength(31)
    expect(b31.some((b) => b.n === 1)).toBe(false)
    expect(labelNumber({ row: 1, n: 2 }, 31)).toBe(1)
  })
  it('plays the Sol layout pulling', () => {
    expect(names(0, 'pull')).toEqual(['Do#', 'Mi', 'Sol', 'Sib', 'Re', 'Mi', 'Sol', 'Sib', 'Re', 'Mi', 'Sol'])
    expect(names(1, 'pull')).toEqual(['Sol#', 'Si', 'Re', 'Fa', 'La', 'Si', 'Re', 'Fa', 'La', 'Si', 'Re', 'Fa'])
    expect(names(2, 'pull')).toEqual(['Mib', 'La', 'Do', 'Mi', 'Fa#', 'La', 'Do', 'Mi', 'Fa#', 'La', 'Do'])
  })
  it('plays the Sol layout pushing', () => {
    expect(names(0, 'push')).toEqual(['Mib', 'Do', 'Fa', 'La', 'Do', 'Fa', 'La', 'Do', 'Fa', 'La', 'Do'])
    expect(names(1, 'push')).toEqual(['Fa#', 'Sol', 'Do', 'Mi', 'Sol', 'Do', 'Mi', 'Sol', 'Do', 'Mi', 'Sol', 'Do'])
    expect(names(2, 'push')).toEqual(['Do#', 'Sol', 'Si', 'Re', 'Sol', 'Si', 'Re', 'Sol', 'Si', 'Re', 'Sol'])
  })
  it('goes up along every row', () => {
    for (const dir of ['pull', 'push'] as const) for (const row of [0, 1, 2] as const) {
      const m = Array.from({ length: row === 1 ? 12 : 11 }, (_, i) => noteOf({ row, n: i + 1 }, dir).midi)
      expect(m.every((x, i) => i === 0 || x > m[i - 1])).toBe(true)
    }
  })
})

describe('tunings', () => {
  it('move every button by the same interval', () => {
    const base = noteOf({ row: 2, n: 3 }, 'pull', sol).midi
    expect(TUNINGS.map((t) => noteOf({ row: 2, n: 3 }, 'pull', t).midi - base)).toEqual([0, -2, -3, 2, 3, -1])
  })
  it('spell the Fa accordion with flats and Mi with sharps', () => {
    expect(noteOf({ row: 0, n: 1 }, 'pull', tuningById('fa')).name).toBe('Si') // Do# down two = Si
    expect(noteOf({ row: 1, n: 1 }, 'pull', tuningById('sib')).name).toBe('Si') // Sol# up three = Si
  })
})

describe('finding buttons', () => {
  it('lists every way to play a note, nearest first', () => {
    const o = findButtons(0, sol, 34, 72) // Do near C5
    expect(o.length).toBeGreaterThan(5)
    expect(Math.abs(o[0].midi - 72)).toBeLessThanOrEqual(Math.abs(o[o.length - 1].midi - 72))
    expect(o.every((x) => x.midi % 12 === 0)).toBe(true)
  })
  it('knows the playable pitch classes and the range', () => {
    expect(playablePitchClasses(sol).size).toBe(12)
    const [lo, hi] = range(sol)
    expect(hi - lo).toBeGreaterThan(30)
  })
})

import { describe, expect, it } from 'vitest'
import { decodePackage, encode, pack, unpack, unpackTab, validate } from './package'

const notes = [{ start: 0.5, dur: 0.3, midi: 67 }, { start: 1.2345, dur: 0.456, midi: 74 }]
describe('song package', () => {
  it('carries a hand-edited tab', () => {
    const tab = [{ start: 0.5, dur: 0.25, btn: { row: 1 as const, n: 7 }, dir: 'push' as const }, { start: 1, dur: 0.5, btn: { row: 2 as const, n: 3 }, dir: 'pull' as const }]
    const p = pack('x', notes, 'sol', 34, 'simple', undefined, tab)
    const back = decodePackage(encode(p))!
    expect(unpackTab(back)).toEqual(tab)
    expect(unpackTab(decodePackage(encode(pack('x', notes, 'sol', 34, 'simple')))!)).toBeNull()
    expect(validate({ ...p, tab: [[0, 100, 5, 3, 0]] })).toBeNull() // row 5 does not exist
    expect(validate({ ...p, tab: [[0, 100, 1, 13, 0]] })).toBeNull() // button 13 does not exist
  })
  it('round-trips through text, with accents in the title', () => {
    const p = pack('Canción de prueba ñ', notes, 'sol', 34, 'simple', 'https://example.com/a.mp3')
    const back = decodePackage(encode(p))
    expect(back).toEqual(p)
    expect(unpack(back!)[1]).toEqual({ start: 1.235, dur: 0.456, midi: 74 })
    expect(encode(p)).toMatch(/^[A-Za-z0-9_-]+$/)
  })
  it('rejects anything that is not a song', () => {
    expect(decodePackage('not base64 at all !!')).toBeNull()
    expect(decodePackage(encode({ ...pack('x', notes, 'sol', 34, 'simple'), v: 2 } as never))).toBeNull()
    expect(validate({ v: 1, title: 'x', tuning: 'sol', count: 34, level: 'simple', notes: [[0, 100, 200]] })).toBeNull()
    expect(validate({ v: 1, title: 'x', tuning: 'sol', count: 34, level: 'simple', notes: [[0, 100, 60]], audio: 'javascript:alert(1)' })).toBeNull()
    expect(validate({ v: 1, title: 'x', tuning: 'sol', count: 12, level: 'simple', notes: [] })).toBeNull()
  })
})

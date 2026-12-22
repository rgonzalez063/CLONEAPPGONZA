// A song's melody packed into text, so a player on another site can show it with nothing but a link.
import type { MelodyNote } from './pitch'
import type { Level } from './tab'
import type { EditNote } from './tabEdit'

export interface SongPackage {
  v: 1
  title: string
  tuning: string
  count: 31 | 34
  level: Level
  notes: [number, number, number][] // start (ms), length (ms), MIDI note
  audio?: string // optional address of the recording, played from where it already lives
  tab?: [number, number, number, number, 0 | 1][] // hand-edited buttons: start (ms), length (ms), row, button, 0 = pull / 1 = push
}

export function pack(title: string, notes: MelodyNote[], tuning: string, count: 31 | 34, level: Level, audio?: string, tab?: EditNote[] | null): SongPackage {
  return {
    v: 1, title, tuning, count, level, notes: notes.map((n) => [Math.round(n.start * 1000), Math.round(n.dur * 1000), n.midi]), ...(audio ? { audio } : {}),
    ...(tab && tab.length ? { tab: tab.map((n) => [Math.round(n.start * 1000), Math.round(n.dur * 1000), n.btn.row, n.btn.n, n.dir === 'push' ? 1 : 0] as [number, number, number, number, 0 | 1]) } : {}),
  }
}
export const unpackTab = (p: SongPackage): EditNote[] | null => (p.tab ? p.tab.map(([s, d, row, n, dir]) => ({ start: s / 1000, dur: d / 1000, btn: { row: row as 0 | 1 | 2, n }, dir: dir ? 'push' as const : 'pull' as const })) : null)
export const unpack = (p: SongPackage): MelodyNote[] => p.notes.map(([s, d, m]) => ({ start: s / 1000, dur: d / 1000, midi: m }))

const b64 = {
  enc: (s: string) => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64')),
  dec: (s: string) => (typeof atob === 'function' ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, 'base64').toString('utf8')),
}
export const encode = (p: SongPackage) => b64.enc(JSON.stringify(p)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** Reads a package back; returns null if the text is not a valid song. */
export function decodePackage(text: string): SongPackage | null {
  try {
    const raw = text.replace(/-/g, '+').replace(/_/g, '/')
    const p = JSON.parse(b64.dec(raw + '='.repeat((4 - (raw.length % 4)) % 4))) as SongPackage
    return validate(p)
  } catch { return null }
}
export function validate(p: unknown): SongPackage | null {
  const x = p as Partial<SongPackage> | null
  if (!x || x.v !== 1 || typeof x.title !== 'string' || !Array.isArray(x.notes) || x.notes.length > 5000) return null
  if (!x.notes.every((n) => Array.isArray(n) && n.length === 3 && n.every((v) => Number.isFinite(v)) && n[2] >= 0 && n[2] <= 127 && n[1] > 0 && n[0] >= 0)) return null
  if (!['ultra', 'simple', 'original'].includes(String(x.level))) return null
  if (x.count !== 31 && x.count !== 34) return null
  if (x.audio !== undefined && !/^https?:\/\//i.test(String(x.audio))) return null
  if (x.tab !== undefined && (!Array.isArray(x.tab) || x.tab.length > 5000 || !x.tab.every((t) => Array.isArray(t) && t.length === 5 && t.every((v) => Number.isFinite(v)) && t[0] >= 0 && t[1] > 0 && [0, 1, 2].includes(t[2]) && t[3] >= 1 && t[3] <= 12 && (t[4] === 0 || t[4] === 1)))) return null
  return { v: 1, title: x.title.slice(0, 120), tuning: String(x.tuning ?? 'sol'), count: x.count, level: x.level as Level, notes: x.notes as [number, number, number][], ...(x.audio ? { audio: x.audio } : {}), ...(x.tab ? { tab: x.tab } : {}) }
}

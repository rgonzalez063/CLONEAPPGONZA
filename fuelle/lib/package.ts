// A song's melody packed into text, so a player on another site can show it with nothing but a link.
import type { MelodyNote } from './pitch'
import type { Level } from './tab'

export interface SongPackage {
  v: 1
  title: string
  tuning: string
  count: 31 | 34
  level: Level
  notes: [number, number, number][] // start (ms), length (ms), MIDI note
  audio?: string // optional address of the recording, played from where it already lives
}

export function pack(title: string, notes: MelodyNote[], tuning: string, count: 31 | 34, level: Level, audio?: string): SongPackage {
  return { v: 1, title, tuning, count, level, notes: notes.map((n) => [Math.round(n.start * 1000), Math.round(n.dur * 1000), n.midi]), ...(audio ? { audio } : {}) }
}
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
  return { v: 1, title: x.title.slice(0, 120), tuning: String(x.tuning ?? 'sol'), count: x.count, level: x.level as Level, notes: x.notes as [number, number, number][], ...(x.audio ? { audio: x.audio } : {}) }
}

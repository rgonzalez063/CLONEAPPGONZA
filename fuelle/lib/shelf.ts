// "My songs": audio files and their results kept in this browser (IndexedDB), so a collection is loaded once.
import type { MelodyNote } from './pitch'
import type { EditNote } from './tabEdit'

export interface SongRecord {
  id: string
  name: string
  addedAt: number
  mime: string
  size: number
  blob: Blob
  stem?: Blob // an accordion-only version, if one was added
  edits?: EditNote[] // the hand-corrected tab, if the teacher made one
  analysis?: { notes: MelodyNote[]; duration: number; analyzedSeconds: number; at: number; method?: 'spectral' | 'single'; stem?: boolean; peaks?: number[]; tempo?: { bpm: number; offset: number } | null }
}
const DB = 'fuelle-shelf'
const STORE = 'songs'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'id' }) }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export const cleanName = (file: string) => file.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').trim() || 'Song'
export async function addSong(file: File): Promise<SongRecord> {
  const rec: SongRecord = { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, name: cleanName(file.name), addedAt: Date.now(), mime: file.type, size: file.size, blob: file }
  await tx('readwrite', (s) => s.put(rec))
  return rec
}
export const listSongs = async (): Promise<SongRecord[]> => ((await tx('readonly', (s) => s.getAll())) as SongRecord[]).sort((a, b) => a.name.localeCompare(b.name))
export const getSong = (id: string) => tx('readonly', (s) => s.get(id)) as Promise<SongRecord | undefined>
export async function saveAnalysis(id: string, analysis: SongRecord['analysis']) {
  const rec = await getSong(id)
  if (rec) await tx('readwrite', (s) => s.put({ ...rec, analysis }))
}
export async function saveEdits(id: string, edits: EditNote[] | null) {
  const rec = await getSong(id)
  if (!rec) return
  const next = { ...rec }
  if (edits && edits.length) next.edits = edits; else delete next.edits
  await tx('readwrite', (s) => s.put(next))
}
export async function setStem(id: string, stem: Blob | null) {
  const rec = await getSong(id)
  if (!rec) return
  const next = { ...rec }
  if (stem) next.stem = stem; else delete next.stem
  delete next.analysis // the old result was for the other recording
  await tx('readwrite', (s) => s.put(next))
}
export const renameSong = async (id: string, name: string) => { const rec = await getSong(id); if (rec) await tx('readwrite', (s) => s.put({ ...rec, name })) }
export const deleteSong = (id: string) => tx('readwrite', (s) => s.delete(id))

/** Decode an audio file to mono samples. */
export async function decode(blob: Blob): Promise<{ samples: Float32Array; rate: number; duration: number }> {
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new Ctor()
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer())
    const chans = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i))
    const mono = new Float32Array(buf.length)
    for (const c of chans) for (let i = 0; i < mono.length; i++) mono[i] += c[i] / chans.length
    return { samples: mono, rate: buf.sampleRate, duration: buf.duration }
  } finally { void ctx.close() }
}

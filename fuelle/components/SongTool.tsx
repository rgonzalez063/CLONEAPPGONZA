'use client'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FREE_SECONDS, FREE_SONGS, LIMITS_ON, MAX_MINUTES } from '@/lib/limits'
import { decodePackage, encode, pack } from '@/lib/package'
import { melodyFromAsync, type MelodyNote } from '@/lib/pitch'
import { spectralMelody } from '@/lib/spectral'
import { estimateTempo, peaksOf } from '@/lib/beat'
import { addSong, decode, deleteSong, getSong, listSongs, renameSong, saveAnalysis, saveEdits, setStem, type SongRecord } from '@/lib/shelf'
import type { Level } from '@/lib/tab'
import { useApp } from './AppProvider'
import { SongPlayer } from './SongPlayer'

const fmtSize = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`)

export function SongTool({ variant }: { variant: 'song' | 'noacc' }) {
  const { t, plan, songsUsed, useSong, settings, tuning } = useApp()
  const [songs, setSongs] = useState<SongRecord[]>([])
  const [loaded, setLoaded] = useState(false)
  const [method, setMethod] = useState<'spectral' | 'single'>('spectral')
  const [terms, setTerms] = useState(false)
  const [rights, setRights] = useState(false)
  const [busy, setBusy] = useState<{ id: string; name: string; pct: number } | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<{ rec: SongRecord; notes: MelodyNote[]; url: string; stemUrl?: string; cut: boolean; peaks?: number[]; tempo?: { bpm: number; offset: number } | null } | null>(null)
  const [level, setLevel] = useState<Level>('simple')
  const [audioAddr, setAudioAddr] = useState('')
  const [copied, setCopied] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  const refresh = useCallback(async () => { try { setSongs(await listSongs()) } finally { setLoaded(true) } }, [])
  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => () => { if (open?.url) URL.revokeObjectURL(open.url); if (open?.stemUrl) URL.revokeObjectURL(open.stemUrl) }, [open?.url, open?.stemUrl])

  const limited = LIMITS_ON && plan === 'free'
  const trialLeft = !limited || songsUsed < FREE_SONGS

  async function addFiles(files: FileList | File[]) {
    setError('')
    for (const f of Array.from(files)) {
      if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|wav|ogg|opus|flac|aac)$/i.test(f.name)) { setError(t('shelf.notAudio', { name: f.name })); continue }
      await addSong(f)
    }
    await refresh()
  }

  async function show(rec: SongRecord, notes: MelodyNote[], cut: boolean) {
    const full = (await getSong(rec.id)) ?? rec
    let peaks = full.analysis?.peaks
    let tempo = full.analysis?.tempo
    if (!peaks) {
      // the picture of the sound and the tempo are worked out once and kept with the song
      try {
        const d = await decode(full.blob)
        peaks = peaksOf(d.samples, 900)
        tempo = estimateTempo(d.samples, d.rate)
        if (full.analysis) await saveAnalysis(full.id, { ...full.analysis, peaks, tempo: tempo ? { bpm: tempo.bpm, offset: tempo.offset } : null })
      } catch { /* the player still works without the picture */ }
    }
    setOpen({ rec: full, notes, url: URL.createObjectURL(full.blob), stemUrl: full.stem ? URL.createObjectURL(full.stem) : undefined, cut, peaks, tempo: tempo ?? null })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function analyze(rec: SongRecord) {
    setError('')
    if (!terms || !rights) { setError(t('song.err.consent')); return }
    if (rec.analysis && (rec.analysis.method ?? 'single') === method) { await show(rec, rec.analysis.notes, rec.analysis.analyzedSeconds > 0); return }
    const again = !!rec.analysis // analyzing a song again with another method does not use up a free song
    if (!again && !trialLeft) { setError(t('song.trialOver')); return }
    setBusy({ id: rec.id, name: rec.name, pct: 0 })
    try {
      let decoded
      try { decoded = await decode(rec.stem ?? rec.blob) } catch { setError(t('song.err.decode')); return }
      const maxMin = MAX_MINUTES[plan]
      if (LIMITS_ON && decoded.duration > maxMin * 60) { setError(t('song.err.long', { min: maxMin })); return }
      const cap = limited ? FREE_SECONDS : undefined
      const progress = (v: number) => setBusy((b) => (b ? { ...b, pct: Math.round(v * 100) } : b))
      const notes = method === 'spectral' ? await spectralMelody(decoded.samples, decoded.rate, { maxSeconds: cap }, progress) : await melodyFromAsync(decoded.samples, decoded.rate, cap, progress)
      if (notes.length < 3) { setError(t('song.err.none')); return }
      const analysis = { notes, duration: decoded.duration, analyzedSeconds: cap ?? 0, at: Date.now(), method, stem: !!rec.stem }
      await saveAnalysis(rec.id, analysis)
      if (limited && !again) useSong()
      await refresh()
      await show({ ...rec, analysis }, notes, !!cap)
    } finally { setBusy(null) }
  }

  async function remove(rec: SongRecord) {
    if (!window.confirm(t('shelf.confirmDelete', { name: rec.name }))) return
    await deleteSong(rec.id)
    if (open?.rec.id === rec.id) setOpen(null)
    await refresh()
  }
  async function rename(rec: SongRecord, name: string) { if (name.trim() && name !== rec.name) { await renameSong(rec.id, name.trim()); await refresh() } }

  const snippet = open ? (() => {
    const pkg = pack(open.rec.name, open.notes, tuning.id, settings.count, level, audioAddr.trim() || undefined, open.rec.edits ?? null)
    const src = `${typeof window === 'undefined' ? '' : window.location.origin}/embed#${encode(pkg)}`
    return { pkg, src, code: `<iframe src="${src}" width="100%" height="640" style="border:0;max-width:56rem" allow="autoplay" loading="lazy" title="${open.rec.name.replace(/"/g, '')}"></iframe>` }
  })() : null
  const copyCode = async () => { if (!snippet) return; try { await navigator.clipboard.writeText(snippet.code); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { /* blocked */ } }
  const downloadJson = () => {
    if (!snippet) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(snippet.pkg)], { type: 'application/json' }))
    a.download = `${open!.rec.name.replace(/[^\w-]+/g, '-')}.fuelle.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  const noacc = variant === 'noacc'
  return (
    <div>
      {open ? (
        <div className="card">
          <button className="btn mb-4" onClick={() => setOpen(null)}>← {t('shelf.title')}</button>
          <SongPlayer title={open.rec.name} notes={open.notes} audioUrl={open.url} stemUrl={open.stemUrl} peaks={open.peaks} tempo={open.tempo} initialLevel={level} onLevel={setLevel} note={open.cut ? t('song.cut') : undefined} edits={open.rec.edits ?? null}
            onEdits={(n) => { void saveEdits(open.rec.id, n); setOpen((o) => (o ? { ...o, rec: { ...o.rec, edits: n ?? undefined } } : o)) }}>
            {snippet && (
              <section className="mt-8 border-t pt-5" style={{ borderColor: 'var(--line)' }}>
                <h3 className="display text-2xl">{t('embed.title')}</h3>
                <p className="mb-3" style={{ color: 'var(--muted)' }}>{t('embed.p')}</p>
                <label className="mb-3 flex flex-col gap-1 text-sm">{t('embed.audio')}
                  <input className="field" type="url" placeholder="https://tusitio.com/audio/cancion.mp3" value={audioAddr} onChange={(e) => setAudioAddr(e.target.value)} />
                </label>
                <textarea className="field font-mono text-xs" readOnly rows={4} value={snippet.code} aria-label="HTML" onFocus={(e) => e.currentTarget.select()} />
                <div className="mt-2 flex flex-wrap gap-2">
                  <button className="btn btn--primary" onClick={copyCode}>{copied ? t('embed.copied') : t('embed.copy')}</button>
                  <button className="btn" onClick={downloadJson}>{t('embed.json')}</button>
                  <a className="btn" href={snippet.src} target="_blank" rel="noreferrer">{t('embed.preview')}</a>
                </div>
              </section>
            )}
          </SongPlayer>
        </div>
      ) : (
        <>
          <div
            className="card flex flex-col items-center gap-3 border-2 border-dashed p-8 text-center"
            style={{ borderColor: over ? 'var(--brand)' : 'var(--line)' }}
            onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); void addFiles(e.dataTransfer.files) }}
          >
            <p className="font-semibold">{t('song.drop')}</p>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('song.types')}</p>
            <input ref={fileInput} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.opus,.flac,.aac" multiple className="sr-only" id="audio-file" aria-label={t('song.file')} onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = '' }} />
            <label htmlFor="audio-file" className="btn btn--primary cursor-pointer">{t('shelf.add')}</label>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('shelf.addHint')}</p>
          </div>

          <fieldset className="mt-5 flex flex-col gap-1">
            <legend className="font-semibold">{t('song.method')}</legend>
            {(['spectral', 'single'] as const).map((m) => (
              <label key={m} className="flex items-start gap-2"><input type="radio" name="method" className="mt-1" checked={method === m} onChange={() => setMethod(m)} /> {t(`song.method.${m}` as 'song.method.spectral')}</label>
            ))}
            <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('song.method.hint')}</p>
          </fieldset>
          <div className="mt-5 flex flex-col gap-2">
            <label className="flex items-center gap-2"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} /> {t('song.rights')}</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /> {t('song.terms')} (<Link href="/terminos" className="underline">→</Link>)</label>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('song.privacy')}</p>
            {limited && <p className="text-sm" style={{ color: 'var(--muted)' }}>{trialLeft ? t('song.trial', { n: songsUsed }) : t('song.trialOver')} <Link href="/precios" className="underline">{t('course.plans')}</Link></p>}
            {noacc && <p className="text-sm font-semibold">{t('noacc.limit')}</p>}
          </div>

          {error && <p role="alert" className="mt-4 rounded-lg border p-3" style={{ borderColor: 'var(--push)', color: 'var(--push)' }}>{error}</p>}
          {busy && <p role="status" className="mt-4">{t('shelf.progress', { name: busy.name, pct: busy.pct })}<span className="progressbar mt-2 block"><span style={{ width: `${busy.pct}%` }} /></span></p>}

          <h2 className="display mt-10 text-3xl">{t('shelf.title')}</h2>
          {loaded && songs.length === 0 && <p className="mt-2" style={{ color: 'var(--muted)' }}>{t('shelf.empty')}</p>}
          <ul className="mt-3 divide-y" style={{ borderColor: 'var(--line)' }}>
            {songs.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-3" style={{ borderColor: 'var(--line)' }}>
                <input className="field min-w-0 flex-1" defaultValue={s.name} aria-label={t('song.name')} onBlur={(e) => void rename(s, e.target.value)} />
                <span className="text-sm" style={{ color: s.analysis ? 'var(--brand)' : 'var(--muted)' }}>{s.analysis ? `✓ ${t('shelf.analyzed')}` : ''} {fmtSize(s.size)}</span>
                <button className="btn btn--primary" disabled={!!busy} onClick={() => void analyze(s)}>{!s.analysis ? t('shelf.analyze') : (s.analysis.method ?? 'single') === method ? t('shelf.open') : t('shelf.reanalyze')}</button>
                <label className="chip cursor-pointer text-sm" title={t('shelf.stemHint')}>
                  {s.stem ? `✓ ${t('shelf.stem')}` : t('shelf.addStem')}
                  <input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.opus,.flac,.aac" className="sr-only" aria-label={`${t('shelf.addStem')}: ${s.name}`} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void setStem(s.id, f).then(refresh) }} />
                </label>
                {s.stem && <button className="chip text-sm" onClick={() => void setStem(s.id, null).then(refresh)}>{t('shelf.removeStem')}</button>}
                <button className="btn" onClick={() => void remove(s)} aria-label={`${t('shelf.delete')} ${s.name}`}>{t('shelf.delete')}</button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>{t('shelf.stemHint')}</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{t('shelf.storage')} {t('song.ai')}</p>
        </>
      )}
    </div>
  )
}

/** Not used by pages directly: lets tests and the embed page read the same link format. */
export { decodePackage }

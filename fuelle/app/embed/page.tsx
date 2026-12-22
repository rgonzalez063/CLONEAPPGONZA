'use client'
import { useEffect, useMemo, useState } from 'react'
import { useApp } from '@/components/AppProvider'
import { SongPlayer } from '@/components/SongPlayer'
import { decodePackage, unpack, unpackTab, validate, type SongPackage } from '@/lib/package'

// The player on its own, for a page on another site. The song comes from the link itself
// (#data after the address) or from a song file at ?src=https://...json
export default function Embed() {
  const { t, setSettings, settings } = useApp()
  const [pkg, setPkg] = useState<SongPackage | null | 'loading'>('loading')
  useEffect(() => {
    document.body.style.background = 'transparent'
    const load = async () => {
      const hash = window.location.hash.slice(1)
      const src = new URLSearchParams(window.location.search).get('src')
      let p: SongPackage | null = null
      if (hash) p = decodePackage(hash)
      else if (src && /^https?:\/\//i.test(src)) { try { p = validate(await (await fetch(src)).json()) } catch { p = null } }
      if (p) setSettings({ tuning: p.tuning, count: p.count })
      setPkg(p)
    }
    void load()
    window.addEventListener('hashchange', load)
    return () => window.removeEventListener('hashchange', load)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const notes = useMemo(() => (pkg && pkg !== 'loading' ? unpack(pkg) : []), [pkg])
  const edits = useMemo(() => (pkg && pkg !== 'loading' ? unpackTab(pkg) : null), [pkg])
  if (pkg === 'loading') return <p className="p-4">{t('embed.loading')}</p>
  if (!pkg) return <p className="p-4" role="alert">{t('embed.bad')}</p>
  return (
    <div className="p-3 sm:p-4">
      <SongPlayer title={pkg.title} notes={notes} audioUrl={pkg.audio} initialLevel={pkg.level} edits={edits} locked key={`${pkg.title}-${settings.tuning}-${settings.count}`} />
      <p className="mt-4 text-xs" style={{ color: 'var(--muted)' }}>{t('embed.powered')}</p>
    </div>
  )
}

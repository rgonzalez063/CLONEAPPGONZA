'use client'
import { useApp } from '@/components/AppProvider'
import { SongTool } from '@/components/SongTool'

export default function NoAccordion() {
  const { t } = useApp()
  return (
    <div className="container py-10">
      <h1 className="display text-5xl">{t('noacc.page.title')}</h1>
      <p className="mt-3 max-w-2xl text-lg" style={{ color: 'var(--muted)' }}>{t('noacc.page.sub')}</p>
      <ol className="my-8 grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <li key={n} className="card"><span className="display text-4xl" style={{ color: 'var(--accent)' }}>{n}</span><h2 className="mt-1 font-bold">{t(`noacc.s${n}.t` as 'noacc.s1.t')}</h2><p style={{ color: 'var(--muted)' }}>{t(`noacc.s${n}.p` as 'noacc.s1.p')}</p></li>
        ))}
      </ol>
      <SongTool variant="noacc" />
    </div>
  )
}

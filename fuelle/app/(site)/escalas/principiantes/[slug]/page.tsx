'use client'
import Link from 'next/link'
import { use } from 'react'
import { useApp } from '@/components/AppProvider'
import { BEGINNERS } from '@/lib/content'

export default function Beginners({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { t, lang } = useApp()
  const page = BEGINNERS[slug]
  if (!page) return <div className="container py-10"><p>{t('notfound')}</p></div>
  return (
    <div className="container py-10">
      <nav className="mb-6 flex flex-wrap gap-2" aria-label={t('nav.beginners')}>
        {Object.entries(BEGINNERS).map(([s, p]) => <Link key={s} href={`/escalas/principiantes/${s}`} className="chip no-underline" aria-current={s === slug ? 'page' : undefined} style={s === slug ? { background: 'var(--ink)', color: 'var(--bg)' } : undefined}>{p.title[lang]}</Link>)}
      </nav>
      <article className="prose max-w-2xl">
        <h1 className="display mb-6 text-4xl">{page.title[lang]}</h1>
        {page.body[lang].map((p) => <p key={p}>{p}</p>)}
      </article>
      <Link href="/escalas" className="btn btn--primary mt-4">{t('start.cta')}</Link>
    </div>
  )
}

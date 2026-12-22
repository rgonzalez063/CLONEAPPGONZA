'use client'
import { use } from 'react'
import { useApp } from '@/components/AppProvider'
import { LEGAL } from '@/lib/content'

export default function Legal({ params }: { params: Promise<{ legal: string }> }) {
  const { legal } = use(params)
  const { t, lang } = useApp()
  const page = LEGAL[legal]
  if (!page) return <div className="container py-16"><h1 className="display text-4xl">404</h1><p className="mt-2">{t('notfound')}</p></div>
  return (
    <div className="container py-10">
      <article className="prose max-w-2xl">
        <h1 className="display mb-6 text-4xl">{page.title[lang]}</h1>
        {page.body[lang].map((p) => <p key={p}>{p}</p>)}
      </article>
    </div>
  )
}

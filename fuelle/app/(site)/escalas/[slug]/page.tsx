'use client'
import Link from 'next/link'
import { use } from 'react'
import { useApp } from '@/components/AppProvider'
import { LessonRunner } from '@/components/LessonRunner'
import { Stuck } from '@/components/Stuck'
import { lessonLocked } from '@/lib/limits'
import { LESSONS, lessonBySlug } from '@/lib/lessons'

export default function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { t, lang, plan, ready } = useApp()
  const lesson = lessonBySlug(slug)
  if (!lesson) return <div className="container py-10"><p>{t('notfound')}</p><Link className="btn mt-4" href="/escalas">{t('lesson.back')}</Link></div>
  const n = LESSONS.indexOf(lesson) + 1
  const locked = lessonLocked(lesson.free, plan)
  return (
    <div className="container py-8">
      <Link href="/escalas" className="text-sm underline">← {t('lesson.back')}</Link>
      <p className="mt-3 text-sm font-semibold" style={{ color: 'var(--accent)' }}>{t('lesson.n', { n })}</p>
      <h1 className="display mb-4 text-4xl">{lesson.title[lang]}</h1>
      {locked && ready ? (
        <div className="card">
          <h2 className="display text-2xl">{t('lesson.lockedTitle')}</h2>
          <p className="my-2" style={{ color: 'var(--muted)' }}>{t('lesson.lockedP')}</p>
          <Link href="/precios" className="btn btn--primary">{t('course.plans')}</Link>
        </div>
      ) : <LessonRunner lesson={lesson} />}
      <Stuck />
    </div>
  )
}

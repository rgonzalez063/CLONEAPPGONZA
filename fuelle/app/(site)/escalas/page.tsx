'use client'
import Link from 'next/link'
import { useApp } from '@/components/AppProvider'
import { SettingsPanel } from '@/components/SettingsPanel'
import { Stuck } from '@/components/Stuck'
import { LIMITS_ON, lessonLocked } from '@/lib/limits'
import { FREE_LESSONS, LESSONS } from '@/lib/lessons'

export default function CoursePage() {
  const { t, lang, tuning, settings, done, plan } = useApp()
  const unlocked = (free: boolean) => !lessonLocked(free, plan)
  const today = LESSONS.find((l) => unlocked(l.free) && !done.includes(l.slug))
  const doneCount = LESSONS.filter((l) => done.includes(l.slug)).length
  return (
    <div className="container py-10">
      <h1 className="display text-5xl">{t('course.title')}</h1>
      <p className="mt-3 max-w-2xl" style={{ color: 'var(--muted)' }}>{t('course.sub')}</p>

      <div className="card mt-6">
        <p><strong>{t('course.yours')}:</strong> {tuning.name} ({tuning.letters}), {settings.count}</p>
        <details className="mt-2"><summary className="cursor-pointer underline">{t('course.change')}</summary><div className="mt-4"><SettingsPanel compact /></div></details>
      </div>

      {today && (
        <div className="card mt-4 flex flex-wrap items-center justify-between gap-3" style={{ borderColor: 'var(--brand)', borderWidth: 2 }}>
          <div><p className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>{t('course.today')}</p><p className="display text-2xl">{today.title[lang]}</p></div>
          <Link href={`/escalas/${today.slug}`} className="btn btn--primary">{doneCount ? t('course.continue') : t('course.start')}</Link>
        </div>
      )}

      <h2 className="display mb-1 mt-10 text-3xl">{lang === 'es' ? 'Las lecciones' : 'The lessons'}</h2>
      <p className="mb-3 text-sm" style={{ color: 'var(--muted)' }}>{t('course.progress', { done: doneCount, total: LESSONS.length })}</p>
      <div className="progressbar mb-4" aria-hidden="true"><span style={{ width: `${(doneCount / LESSONS.length) * 100}%` }} /></div>
      <ol className="divide-y" style={{ borderColor: 'var(--line)' }}>
        {LESSONS.map((l, k) => {
          const open = unlocked(l.free)
          return (
            <li key={l.slug} className="flex items-center justify-between gap-3 py-3" style={{ borderColor: 'var(--line)' }}>
              <span className="flex items-baseline gap-3">
                <span className="w-8 text-sm" style={{ color: 'var(--muted)' }}>{k + 1}</span>
                {open ? <Link href={`/escalas/${l.slug}`} className="font-semibold underline-offset-4 hover:underline">{l.title[lang]}</Link> : <span style={{ color: 'var(--muted)' }}>{l.title[lang]}</span>}
              </span>
              <span className="text-sm" style={{ color: done.includes(l.slug) ? 'var(--brand)' : 'var(--muted)' }}>{done.includes(l.slug) ? `✓ ${t('course.done')}` : open ? '' : `🔒 ${t('course.locked')}`}</span>
            </li>
          )
        })}
      </ol>
      {LIMITS_ON && plan === 'free' && (
        <div className="card mt-4"><p>{t('course.lockedMsg', { n: LESSONS.length - FREE_LESSONS, free: FREE_LESSONS })}</p><Link href="/precios" className="btn mt-3">{t('course.plans')}</Link></div>
      )}

      <section className="card mt-10"><h2 className="display text-2xl">{t('course.what.t')}</h2>
        <ul className="ml-5 mt-2 list-disc space-y-1" style={{ color: 'var(--muted)' }}>{[1, 2, 3, 4, 5].map((n) => <li key={n}>{t(`course.what.${n}` as 'course.what.1')}</li>)}</ul>
      </section>
      <div className="card mt-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">{t('course.before')}</h2><p style={{ color: 'var(--muted)' }}>{t('course.before.p')}</p></div><Link href="/escalas/principiantes/introduccion" className="btn">{t('course.before')}</Link></div>
      <Stuck />
    </div>
  )
}

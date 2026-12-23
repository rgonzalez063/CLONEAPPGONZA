'use client'
import Link from 'next/link'
import { useState } from 'react'
import { useApp } from '@/components/AppProvider'
import { Board, type Hint } from '@/components/Board'
import { Faq } from '@/components/Faq'
import { Pricing } from '@/components/Pricing'
import { ScaleButton } from '@/components/ScaleButton'
import { usePlay } from '@/components/usePlay'
import type { Dir } from '@/lib/accordion'
import { LIMITS_ON } from '@/lib/limits'

export default function Home() {
  const { t, tuning, settings } = useApp()
  const [dir, setDir] = useState<Dir>('pull')
  const [hint, setHint] = useState<Hint | null>(null)
  const play = usePlay({ enabled: false })
  const shownDir = hint ? hint.dir : dir
  return (
    <>
      <section className="container pt-10 sm:pt-16">
        <h1 className="display text-[clamp(2.6rem,9vw,6.5rem)] font-bold">
          {t('hero.line1')}<br />
          <span style={{ color: 'var(--brand)' }}>{t('hero.line2')}</span>
        </h1>
        <div className="mt-8 grid items-start gap-6 pb-4 md:grid-cols-2">
          <div>
            <Link href="/aprender" className="btn btn--primary btn--lg">{t('hero.cta')}</Link>
            {LIMITS_ON && <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>{t('hero.free')}</p>}
          </div>
          <p className="max-w-lg text-lg" style={{ color: 'var(--muted)' }}>{t('hero.sub')}</p>
        </div>
      </section>

      <section className="container mt-10" id="tocar">
        <hr className="rule mb-8" />
        <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
          <Board dir={shownDir} hints={hint ? [hint] : []} pressed={play.pressed} keyProps={play.keyProps} />
          <div className="flex flex-col gap-3 lg:w-72">
            <div className="flex overflow-hidden rounded-full border-2" style={{ borderColor: 'var(--ink)' }} role="group" aria-label="Fuelle">
              <button className={`flex-1 px-4 py-3 font-semibold ${dir === 'pull' ? 'dirbadge--pull text-white' : ''}`} aria-pressed={dir === 'pull'} onClick={() => setDir('pull')}>← {t('board.pull')}</button>
              <button className={`flex-1 px-4 py-3 font-semibold ${dir === 'push' ? 'dirbadge--push text-white' : ''}`} aria-pressed={dir === 'push'} onClick={() => setDir('push')}>{t('board.push')} →</button>
            </div>
            <ScaleButton onHint={setHint} />
            <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('board.caption', { name: tuning.name, letters: tuning.letters, count: settings.count })}</p>
          </div>
        </div>
        <hr className="rule mt-8" />
      </section>

      <section className="container mt-14" id="como">
        <h2 className="display text-4xl">{t('how.title')}</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <li key={n} className="card">
              <span className="display text-4xl" style={{ color: 'var(--accent)' }}>{n}</span>
              <h3 className="mt-1 text-lg font-bold">{t(`how.${n}.t` as 'how.1.t')}</h3>
              <p style={{ color: 'var(--muted)' }}>{t(`how.${n}.p` as 'how.1.p')}</p>
            </li>
          ))}
        </ol>
        <div className="card mt-4">
          <h3 className="font-bold">{t('how.note.t')}</h3>
          <p style={{ color: 'var(--muted)' }}>{t('how.note.p')}</p>
        </div>
      </section>

      <section className="container mt-14" id="escalas">
        <div className="grid gap-4 md:grid-cols-3">
          {([['start', '/escalas'], ['phone', '/tocar'], ['noacc', '/sin-acordeon']] as const).map(([k, href]) => (
            <div key={k} className="card flex flex-col gap-3">
              <h3 className="display text-2xl">{t(`${k}.title` as 'start.title')}</h3>
              <p className="flex-1" style={{ color: 'var(--muted)' }}>{t(`${k}.${k === 'start' ? 'p' : 'p'}` as 'start.p')}</p>
              <Link href={href} className="btn self-start">{t(`${k}.cta` as 'start.cta')}</Link>
            </div>
          ))}
        </div>
      </section>

      {LIMITS_ON && (
        <section className="container mt-14" id="precios">
          <h2 className="display mb-2 text-4xl">{t('pricing.title')}</h2>
          <p className="mb-6" style={{ color: 'var(--muted)' }}>{t('pricing.intro')}</p>
          <Pricing />
        </section>
      )}

      <section className="container mt-14" id="preguntas">
        <h2 className="display mb-3 text-4xl">{t('faq.title')}</h2>
        <Faq />
      </section>
    </>
  )
}

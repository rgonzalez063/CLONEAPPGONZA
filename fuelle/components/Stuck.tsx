'use client'
import { useApp } from './AppProvider'
import type { Key } from '@/lib/i18n'

export function Stuck() {
  const { t } = useApp()
  return (
    <section className="mt-10">
      <h2 className="display mb-2 text-3xl">{t('stuck.title')}</h2>
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <details className="faq" key={n}><summary>{t(`stuck.${n}.q` as Key)}</summary><p className="mt-2" style={{ color: 'var(--muted)' }}>{t(`stuck.${n}.a` as Key)}</p></details>
      ))}
    </section>
  )
}

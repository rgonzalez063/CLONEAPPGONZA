'use client'
import { useApp } from './AppProvider'
import type { Key } from '@/lib/i18n'

export function Faq() {
  const { t } = useApp()
  return (
    <div>
      {[1, 2, 3, 4, 5].map((n) => (
        <details className="faq" key={n}>
          <summary>{t(`faq.q${n}` as Key)}</summary>
          <p className="mt-2" style={{ color: 'var(--muted)' }}>{t(`faq.a${n}` as Key)}</p>
        </details>
      ))}
    </div>
  )
}

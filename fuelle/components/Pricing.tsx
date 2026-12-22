'use client'
import Link from 'next/link'
import { useState } from 'react'
import { useApp, type Plan } from './AppProvider'
import type { Key } from '@/lib/i18n'

const PRICES: Record<'basic' | 'pro', { m: number; y: number }> = { basic: { m: 9.99, y: 99 }, pro: { m: 19.99, y: 199 } }
export const planName = (p: Plan, t: (k: Key) => string) => t(`pricing.${p}.name` as Key)

export function Pricing() {
  const { t, plan } = useApp()
  const [yearly, setYearly] = useState(false)
  const plans: { id: Plan; feats: Key[]; forKey: Key }[] = [
    { id: 'free', forKey: 'pricing.free.for', feats: ['pricing.free.f1', 'pricing.free.f2', 'pricing.free.f3'] },
    { id: 'basic', forKey: 'pricing.basic.for', feats: ['pricing.basic.f1', 'pricing.basic.f2', 'pricing.basic.f3', 'pricing.basic.f4'] },
    { id: 'pro', forKey: 'pricing.pro.for', feats: ['pricing.pro.f1', 'pricing.pro.f2'] },
  ]
  return (
    <div>
      <div className="mb-6 flex items-center gap-2" role="group" aria-label="Periodo">
        <button className="chip" aria-pressed={!yearly} onClick={() => setYearly(false)}>{t('pricing.monthly')}</button>
        <button className="chip" aria-pressed={yearly} onClick={() => setYearly(true)}>{t('pricing.yearly')}</button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((p) => (
          <section key={p.id} className="card flex flex-col gap-3" aria-labelledby={`plan-${p.id}`} style={p.id === 'basic' ? { borderColor: 'var(--brand)', borderWidth: 2 } : undefined}>
            <h3 id={`plan-${p.id}`} className="display text-2xl">{planName(p.id, t)}</h3>
            <p style={{ color: 'var(--muted)' }}>{t(p.forKey)}</p>
            <p className="text-3xl font-bold">
              {p.id === 'free' ? '$0' : `$${(yearly ? PRICES[p.id].y : PRICES[p.id].m).toFixed(p.id === 'basic' && !yearly ? 2 : yearly ? 0 : 2)}`}
              {p.id !== 'free' && <span className="ml-1 text-base font-normal" style={{ color: 'var(--muted)' }}>USD {yearly ? t('pricing.perYear') : t('pricing.perMonth')}</span>}
            </p>
            <ul className="flex-1 space-y-1">
              {p.feats.map((f) => <li key={f} className="flex gap-2"><span aria-hidden style={{ color: 'var(--brand)' }}>✓</span>{t(f)}</li>)}
            </ul>
            {p.id === 'free'
              ? <p className="font-semibold" style={{ color: 'var(--muted)' }}>{plan === 'free' ? t('pricing.current') : ''}</p>
              : plan === p.id
                ? <p className="font-semibold" style={{ color: 'var(--brand)' }}>✓ {t('pricing.current')}</p>
                : <Link className="btn btn--primary" href={`/pago/carrito?plan=${p.id}&periodo=${yearly ? 'a' : 'm'}`}>{t('pricing.choose', { plan: planName(p.id, t) })}</Link>}
          </section>
        ))}
      </div>
      <p className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>{t('pricing.quota')} {t('pricing.demo')}</p>
      <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{t('pricing.disclaimer')}</p>
    </div>
  )
}

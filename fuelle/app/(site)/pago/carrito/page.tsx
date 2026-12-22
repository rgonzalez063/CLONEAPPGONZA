'use client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { useApp, type Plan } from '@/components/AppProvider'
import { planName } from '@/components/Pricing'

function Cart() {
  const { t, plan, setPlan } = useApp()
  const q = useSearchParams()
  const want = (q.get('plan') === 'pro' ? 'pro' : 'basic') as Plan
  const yearly = q.get('periodo') === 'a'
  const price = { basic: yearly ? '$99 USD' : '$9.99 USD', pro: yearly ? '$199 USD' : '$19.99 USD' }[want as 'basic' | 'pro']
  return (
    <div className="container max-w-xl py-10">
      <h1 className="display text-4xl">{t('cart.title')}</h1>
      <p className="mt-2" style={{ color: 'var(--muted)' }}>{t('cart.sub')}</p>
      <div className="card mt-6">
        <p className="display text-2xl">{planName(want, t)}</p>
        <p className="text-xl font-bold">{price} {yearly ? t('pricing.perYear') : t('pricing.perMonth')}</p>
        {plan === want
          ? <p className="mt-4 font-semibold" style={{ color: 'var(--brand)' }}>✓ {t('cart.done', { plan: planName(want, t) })}</p>
          : <button className="btn btn--primary mt-4" onClick={() => setPlan(want)}>{t('cart.confirm')}</button>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link className="btn" href="/escalas">{t('cart.back')}</Link>
        {plan !== 'free' && <button className="btn" onClick={() => setPlan('free')}>{t('cart.remove')}</button>}
      </div>
    </div>
  )
}
export default function CartPage() { return <Suspense><Cart /></Suspense> }

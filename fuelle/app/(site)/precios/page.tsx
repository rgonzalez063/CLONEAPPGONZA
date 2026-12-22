'use client'
import { useApp } from '@/components/AppProvider'
import { Faq } from '@/components/Faq'
import { Pricing } from '@/components/Pricing'

export default function PricingPage() {
  const { t } = useApp()
  return (
    <div className="container py-10">
      <h1 className="display text-5xl">{t('pricing.title')}</h1>
      <p className="mb-8 mt-3 max-w-2xl" style={{ color: 'var(--muted)' }}>{t('pricing.intro')}</p>
      <Pricing />
      <h2 className="display mb-3 mt-14 text-3xl">{t('faq.title')}</h2>
      <Faq />
    </div>
  )
}

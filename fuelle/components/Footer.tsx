'use client'
import Link from 'next/link'
import { useApp } from './AppProvider'

export function Footer() {
  const { t } = useApp()
  return (
    <footer className="mt-16 border-t" style={{ borderColor: 'var(--line)' }}>
      <div className="container flex flex-col gap-4 py-8 text-sm" style={{ color: 'var(--muted)' }}>
        <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Legal">
          <Link href="/terminos">{t('footer.terms')}</Link>
          <Link href="/privacidad">{t('footer.privacy')}</Link>
          <Link href="/derechos-de-autor">{t('footer.copyright')}</Link>
          <Link href="/reembolsos">{t('footer.refunds')}</Link>
          <Link href="/contacto">{t('footer.contact')}</Link>
          <Link href="/sin-acordeon">{t('footer.noacc')}</Link>
        </nav>
        <p>{t('footer.tag')}</p>
        <p>© 2026 Fuelle. {t('footer.demo')}</p>
      </div>
    </footer>
  )
}

'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useApp } from './AppProvider'
import { Logo } from './Logo'

import { LIMITS_ON } from '@/lib/limits'

const LINKS = [
  { href: '/aprender', key: 'nav.song' },
  { href: '/escalas/principiantes/introduccion', key: 'nav.beginners' },
  { href: '/escalas', key: 'nav.scales' },
  { href: '/tocar', key: 'nav.play' },
  ...(LIMITS_ON ? [{ href: '/precios', key: 'nav.pricing' } as const] : []),
] as const

export function Header() {
  const { t, lang, setLang, theme, toggleTheme } = useApp()
  const path = usePathname() ?? '/'
  const current = (href: string) => (href === '/escalas' ? path === '/escalas' || (path.startsWith('/escalas/') && !path.startsWith('/escalas/principiantes')) : path.startsWith(href.split('/').slice(0, 3).join('/')))
  const nav = LINKS.map((l) => <Link key={l.href} href={l.href} aria-current={current(l.href) ? 'page' : undefined}>{t(l.key)}</Link>)
  return (
    <header className="header">
      <div className="container flex items-center justify-between gap-3 py-3">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold" style={{ color: 'var(--brand)' }}>
          <Logo /> <span className="display" style={{ color: 'var(--ink)' }}>{t('brand')}</span>
        </Link>
        <nav className="nav hidden items-center gap-1 lg:flex" aria-label="Principal">{nav}</nav>
        <div className="flex items-center gap-1">
          <div role="group" aria-label="Idioma" className="flex">
            {(['es', 'en'] as const).map((l) => (
              <button key={l} className="chip" aria-pressed={lang === l} onClick={() => setLang(l)} lang={l}>{l.toUpperCase()}</button>
            ))}
          </div>
          <button className="chip" onClick={toggleTheme} aria-label={theme === 'dark' ? t('nav.theme.light') : t('nav.theme.dark')} title={theme === 'dark' ? t('nav.theme.light') : t('nav.theme.dark')}>
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <details className="relative lg:hidden">
            <summary className="chip list-none" aria-label={t('nav.menu')}>☰</summary>
            <nav className="nav card absolute right-0 top-12 z-40 flex w-56 flex-col gap-1" aria-label="Menú">{nav}</nav>
          </details>
        </div>
      </div>
    </header>
  )
}

import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { AppProvider } from '@/components/AppProvider'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Fuelle: cualquier canción en acordeón de botones', template: '%s | Fuelle' },
  description: 'Sube una canción y mira qué botón va en cada nota: fila, botón y fuelle, en tu acordeón de Sol, Fa, Mi y más. Con lecciones desde cero y un acordeón en pantalla.',
  openGraph: { title: 'Fuelle: cualquier canción en acordeón de botones', type: 'website', locale: 'es_MX' },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0e6b57' }

// set the theme before the first paint so the page does not flash
const THEME = `try{var s=JSON.parse(localStorage.getItem('fuelle:v1')||'{}');if(s.theme)document.documentElement.dataset.theme=s.theme;else if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.theme='dark';if(s.lang)document.documentElement.lang=s.lang}catch(e){}`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" data-theme="light" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>
        <AppProvider>
          {children}
        </AppProvider>
      </body>
    </html>
  )
}

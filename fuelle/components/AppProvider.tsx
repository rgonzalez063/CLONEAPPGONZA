'use client'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { translate, type Key, type Lang } from '@/lib/i18n'
import { tuningById, type Tuning } from '@/lib/accordion'
import type { Register } from '@/lib/audio'

export type LabelMode = 'num' | 'solfege' | 'letters' | 'none'
export type SizeMode = 's' | 'm' | 'l'
export type Plan = 'free' | 'basic' | 'pro'
export interface Settings { tuning: string; count: 31 | 34; labels: LabelMode; size: SizeMode; invert: boolean; registers: Register[]; volume: number }
export interface Saved { lang: Lang; theme: 'light' | 'dark'; settings: Settings; plan: Plan; done: string[]; songsUsed: number }

const DEFAULT: Saved = {
  lang: 'es', theme: 'light', plan: 'free', done: [], songsUsed: 0,
  settings: { tuning: 'sol', count: 34, labels: 'solfege', size: 'm', invert: false, registers: ['clarinet', 'violin'], volume: 0.5 },
}
const KEY = 'fuelle:v1'

interface Ctx extends Saved {
  ready: boolean
  tuning: Tuning
  t: (key: Key, vars?: Record<string, string | number>) => string
  setLang: (l: Lang) => void
  toggleTheme: () => void
  setSettings: (patch: Partial<Settings>) => void
  setPlan: (p: Plan) => void
  markDone: (slug: string, done?: boolean) => void
  useSong: () => void
}
const AppCtx = createContext<Ctx | null>(null)

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT
    const p = JSON.parse(raw) as Partial<Saved>
    return { ...DEFAULT, ...p, settings: { ...DEFAULT.settings, ...(p.settings ?? {}) }, done: Array.isArray(p.done) ? p.done : [] }
  } catch { return DEFAULT }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved>(DEFAULT)
  const [ready, setReady] = useState(false)
  const first = useRef(true)

  useEffect(() => {
    const s = load()
    // follow the phone's own light/dark setting the first time
    if (!localStorage.getItem(KEY) && window.matchMedia?.('(prefers-color-scheme: dark)').matches) s.theme = 'dark'
    if (!localStorage.getItem(KEY) && navigator.language?.toLowerCase().startsWith('en')) s.lang = 'en'
    setSaved(s)
    setReady(true)
  }, [])
  useEffect(() => {
    if (!ready) return
    if (first.current) { first.current = false }
    try { localStorage.setItem(KEY, JSON.stringify(saved)) } catch { /* private mode: still works, just not saved */ }
    document.documentElement.dataset.theme = saved.theme
    document.documentElement.lang = saved.lang
  }, [saved, ready])

  const t = useCallback((key: Key, vars?: Record<string, string | number>) => translate(saved.lang, key, vars), [saved.lang])
  const value = useMemo<Ctx>(() => ({
    ...saved, ready, tuning: tuningById(saved.settings.tuning), t,
    setLang: (lang) => setSaved((s) => ({ ...s, lang })),
    toggleTheme: () => setSaved((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' })),
    setSettings: (patch) => setSaved((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    setPlan: (plan) => setSaved((s) => ({ ...s, plan })),
    markDone: (slug, done = true) => setSaved((s) => ({ ...s, done: done ? [...new Set([...s.done, slug])] : s.done.filter((x) => x !== slug) })),
    useSong: () => setSaved((s) => ({ ...s, songsUsed: s.songsUsed + 1 })),
  }), [saved, ready, t])
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp(): Ctx {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp must be used inside AppProvider')
  return c
}

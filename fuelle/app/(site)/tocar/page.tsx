'use client'
import { useState } from 'react'
import { useApp } from '@/components/AppProvider'
import { Board } from '@/components/Board'
import { SettingsPanel } from '@/components/SettingsPanel'
import { usePlay } from '@/components/usePlay'

export default function PlayPage() {
  const { t, settings, tuning } = useApp()
  const play = usePlay()
  const [open, setOpen] = useState(false)
  return (
    <div className="container py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-4xl">{t('play.title')} <span className="text-2xl" style={{ color: 'var(--muted)' }}>· {tuning.name} ({tuning.letters}), {settings.count}</span></h1>
        <span className={`dirbadge dirbadge--${play.dir}`} role="status">{play.dir === 'pull' ? `← ${t('board.pull')}` : `${t('board.push')} →`}</span>
      </div>
      <p className="portrait-hint mt-3 rounded-lg border p-3 text-sm" style={{ borderColor: 'var(--line)' }}>{t('play.rotate')}</p>
      <div className="mt-5">
        <Board dir={play.dir} pressed={play.pressed} keyProps={play.keyProps} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_16rem]">
        <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('play.hint')}<br />{t('play.keys')}</p>
        <div className={`bellows ${play.dir === 'push' ? 'bellows--push' : ''}`} {...play.bellowsProps} role="button" aria-pressed={play.bellows} aria-label={t('play.bellows')}>{t('play.bellows')}</div>
      </div>
      <details className="card mt-6" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
        <summary className="cursor-pointer text-lg font-bold">{t('set.title')}</summary>
        <div className="mt-4"><SettingsPanel /></div>
      </details>
    </div>
  )
}

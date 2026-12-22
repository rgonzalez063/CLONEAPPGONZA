'use client'
import { useApp } from '@/components/AppProvider'
import { SongTool } from '@/components/SongTool'

export default function LearnSong() {
  const { t } = useApp()
  return (
    <div className="container py-10">
      <h1 className="display text-5xl">{t('song.title')}</h1>
      <p className="mb-8 mt-3 max-w-2xl text-lg" style={{ color: 'var(--muted)' }}>{t('song.sub')}</p>
      <SongTool variant="song" />
    </div>
  )
}

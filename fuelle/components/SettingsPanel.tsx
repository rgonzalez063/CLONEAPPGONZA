'use client'
import { REGISTERS, type Register } from '@/lib/audio'
import { TUNINGS } from '@/lib/accordion'
import type { Key } from '@/lib/i18n'
import { useApp, type LabelMode, type SizeMode } from './AppProvider'

export function SettingsPanel({ compact }: { compact?: boolean }) {
  const { t, settings, setSettings } = useApp()
  const toggleReg = (r: Register) => {
    const has = settings.registers.includes(r)
    const next = has ? settings.registers.filter((x) => x !== r) : [...settings.registers, r]
    if (next.length) setSettings({ registers: next })
  }
  const group = (legend: string, children: React.ReactNode) => (
    <fieldset className="flex flex-col gap-2"><legend className="mb-1 font-semibold">{legend}</legend>{children}</fieldset>
  )
  const radio = <T extends string | number>(name: string, value: T, cur: T, label: string, set: (v: T) => void) => (
    <label key={String(value)} className="flex items-center gap-2"><input type="radio" name={name} checked={cur === value} onChange={() => set(value)} /> {label}</label>
  )
  return (
    <div className={`grid gap-5 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
      {group(t('set.tuning'), (
        <select className="field" value={settings.tuning} aria-label={t('set.tuning')} onChange={(e) => setSettings({ tuning: e.target.value })}>
          {TUNINGS.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.letters})</option>)}
        </select>
      ))}
      {group(t('set.buttons'), <div className="flex gap-4">{([31, 34] as const).map((n) => radio('count', n, settings.count, `${n}`, (v) => setSettings({ count: v })))}</div>)}
      {group(t('set.labels'), <div className="flex flex-wrap gap-x-4 gap-y-1">{(['num', 'solfege', 'letters', 'none'] as LabelMode[]).map((m) => radio('labels', m, settings.labels, t(`set.labels.${m === 'solfege' ? 'solfege' : m}` as Key), (v) => setSettings({ labels: v })))}</div>)}
      {group(t('set.size'), <div className="flex gap-4">{(['s', 'm', 'l'] as SizeMode[]).map((m) => radio('size', m, settings.size, t(`set.size.${m}` as Key), (v) => setSettings({ size: v })))}</div>)}
      {group(t('set.registers'), (
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {REGISTERS.map((r) => <label key={r} className="flex items-center gap-2"><input type="checkbox" checked={settings.registers.includes(r)} onChange={() => toggleReg(r)} /> {t(`reg.${r}` as Key)}</label>)}
        </div>
      ))}
      {group(t('set.volume'), <input type="range" min={0.1} max={1} step={0.05} value={settings.volume} aria-label={t('set.volume')} onChange={(e) => setSettings({ volume: Number(e.target.value) })} />)}
      <label className="flex items-center gap-2"><input type="checkbox" checked={settings.invert} onChange={(e) => setSettings({ invert: e.target.checked })} /> {t('set.invert')}</label>
    </div>
  )
}

'use client'
import type { CSSProperties } from 'react'
import { ROW_NAMES, ROW_SIZE, keyOf, labelNumber, noteOf, type Btn, type Dir, type RowId } from '@/lib/accordion'
import { useApp } from './AppProvider'

export interface Hint { btn: Btn; dir: Dir }
interface Props {
  dir: Dir // the bellows direction whose notes the buttons show
  pressed?: { btn: Btn; dir: Dir }[]
  hints?: Hint[]
  next?: Hint[] // the button after this one, drawn as a dashed ring
  keyProps?: (b: Btn) => Record<string, unknown>
  compact?: boolean
  dark?: boolean
  label?: string
}

const SIZE_PX = { s: 38, m: 48, l: 60 } as const

/** The accordion's buttons: three staggered rows, notes for the current bellows direction. */
export function Board({ dir, pressed = [], hints = [], next = [], keyProps, compact, dark = true, label }: Props) {
  const { settings, tuning, t } = useApp()
  const base = compact ? 40 : SIZE_PX[settings.size]
  const style = { '--k': `max(34px, min(${base}px, calc((100vw - 8.5rem) / 12.8)))` } as CSSProperties
  const first = settings.count === 31 ? 2 : 1
  const press = new Map(pressed.map((p) => [keyOf(p.btn), p.dir]))
  const hint = new Map(hints.map((h) => [keyOf(h.btn), h.dir]))
  const nextKeys = new Set(next.map((h) => keyOf(h.btn)))
  const text = (b: Btn) => {
    const n = noteOf(b, dir, tuning)
    return settings.labels === 'solfege' ? n.name : settings.labels === 'letters' ? n.letter : settings.labels === 'num' ? String(labelNumber(b, settings.count)) : ''
  }
  return (
    <div className={`board ${dark ? 'board--dark' : ''}`} style={style} role="group" aria-label={label ?? t('board.label', { count: settings.count, name: tuning.name })}>
      {([0, 1, 2] as RowId[]).map((row) => (
        <div className="board__row" key={row} data-row={row}>
          <span className="board__name">{t('board.row', { row: ROW_NAMES[row] })}</span>
          <div className="board__keys" style={{ marginLeft: row === 1 ? 0 : 'calc(var(--k) * 0.55)' }}>
            {Array.from({ length: ROW_SIZE[row] - first + 1 }, (_, i) => {
              const b: Btn = { row, n: i + first }
              const k = keyOf(b)
              const note = noteOf(b, dir, tuning)
              const hd = hint.get(k)
              const cls = ['key', press.has(k) ? `key--down key--${press.get(k)}` : '', hd ? `key--hint key--hint-${hd}` : '', !hd && nextKeys.has(k) ? 'key--next' : ''].join(' ')
              return (
                <button
                  key={k} type="button" tabIndex={-1} className={cls}
                  aria-label={`${labelNumber(b, settings.count)} ${t('board.row', { row: ROW_NAMES[row] })}: ${note.name}`}
                  data-row={row} data-btn={b.n} data-note={note.letter}
                  {...(keyProps ? keyProps(b) : {})}
                >
                  <span className="key__main">{text(b) || (settings.labels === 'none' ? '' : note.name)}</span>
                  {settings.labels !== 'num' && settings.labels !== 'none' && <span className="key__sub">{labelNumber(b, settings.count)}</span>}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

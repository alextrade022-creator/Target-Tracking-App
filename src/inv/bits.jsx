import { cn } from '../lib/helpers'
import { TONE_CLS, toneOf, LABEL } from './lib'

/** Coloured dropdown for one lead field, used in the table and the drawer. */
export function PillSelect({ k, value, opts, onChange, className = '' }) {
  const list = opts[k] || []
  const known = !value || list.some((o) => o.v === value)
  return (
    <select
      className={cn('pill-select', TONE_CLS[toneOf(k, value, opts)], className)}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      aria-label={LABEL[k]}
    >
      <option value="">—</option>
      {/* A value whose option was removed later still shows. */}
      {!known && <option value={value}>{value}</option>}
      {list.map((o) => <option key={o.v} value={o.v}>{o.v}</option>)}
    </select>
  )
}

export function AppSwitch({ on, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!on}
      aria-label="In Wealthy app"
      title={on ? 'In the Wealthy app' : 'Not in the Wealthy app yet'}
      onClick={(e) => { e.stopPropagation(); onChange(!on) }}
      className={cn('relative h-6 w-11 flex-none rounded-full transition-colors', on ? 'bg-green' : 'bg-hair/[0.18]')}
    >
      <span className={cn('absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow transition-[left]', on ? 'left-[23px]' : 'left-[3px]')} />
      <span className="sr-only">{on ? 'Yes' : 'No'}</span>
    </button>
  )
}

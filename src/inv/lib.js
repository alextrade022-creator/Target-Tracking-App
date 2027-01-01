import { iso } from '../lib/helpers'

/* Investment advising leads (Munavar Wealthy). Each lead is one row of the old
   Google Sheet: contact + status + where they are in the onboarding journey. */

export const arr = (v) => (Array.isArray(v) ? v.filter(Boolean) : [])
export const todayIso = () => iso(new Date())

/* Dropdown fields, in table order. Options are editable in the app and stored in
   invSettings.options. `role` (status only) and `done` tell the journey which
   choices count as finished, so renamed options keep working. */
export const FIELDS = [
  { k: 'status', label: 'Status' },
  { k: 'source', label: 'Source' },
  { k: 'kyc', label: 'KYC' },
  { k: 'account', label: 'Type of account' },
  { k: 'brokerage', label: 'Brokerage' },
  { k: 'mf', label: 'Mutual fund' },
  { k: 'health', label: 'Health insurance' },
]
export const LABEL = Object.fromEntries(FIELDS.map((f) => [f.k, f.label]))

export const ROLES = [
  { k: 'new', label: 'Not contacted yet' },
  { k: 'open', label: 'In progress' },
  { k: 'won', label: 'Onboarded' },
  { k: 'lost', label: 'Closed / not interested' },
]

export const DEFAULT_OPTIONS = {
  status: [
    { v: 'New', role: 'new' },
    { v: 'Contacted', role: 'open' },
    { v: 'Interested', role: 'open' },
    { v: 'Onboarded', role: 'won' },
    { v: 'Not interested', role: 'lost' },
  ],
  source: [{ v: 'WhatsApp' }, { v: 'Referral' }, { v: 'Instagram' }, { v: 'Phone call' }, { v: 'Event' }, { v: 'Other' }],
  kyc: [{ v: 'Pending' }, { v: 'In progress' }, { v: 'KYC Completed', done: true }, { v: 'Rejected' }],
  account: [{ v: 'All in one Account' }, { v: 'Demat + Trading' }, { v: 'Mutual fund only' }],
  brokerage: [{ v: 'Not started' }, { v: 'Pending' }, { v: 'Activated', done: true }],
  mf: [{ v: 'Not started' }, { v: 'SIP setup', done: true }, { v: 'Lumpsum', done: true }, { v: 'SIP + Lumpsum', done: true }],
  health: [{ v: 'Not started' }, { v: 'Quote sent' }, { v: 'Policy taken', done: true }, { v: 'Not needed', done: true }],
}

export function optionsOf(settings) {
  const saved = settings?.options || {}
  const out = {}
  FIELDS.forEach(({ k }) => { out[k] = Array.isArray(saved[k]) ? saved[k].filter((o) => o && o.v) : DEFAULT_OPTIONS[k] })
  return out
}

const find = (opts, k, v) => arr(opts[k]).find((o) => o.v === v)
export const roleOf = (l, opts) => (l.status ? find(opts, 'status', l.status)?.role || 'open' : 'new')
const isDone = (l, opts, k) => !!(l[k] && find(opts, k, l[k])?.done)

/* The onboarding journey, in order. `next` is what to do when the step isn't done. */
export const STEPS = [
  { label: 'Contacted', next: 'First contact', ok: (l, o) => roleOf(l, o) !== 'new' },
  { label: 'Onboarded', next: 'Onboard', ok: (l, o) => roleOf(l, o) === 'won' },
  { label: 'KYC done', next: 'Complete KYC', ok: (l, o) => isDone(l, o, 'kyc') },
  { label: 'Account type set', next: 'Choose account type', ok: (l) => !!l.account },
  { label: 'Brokerage active', next: 'Activate brokerage', ok: (l, o) => isDone(l, o, 'brokerage') },
  { label: 'Mutual fund / SIP', next: 'Set up SIP', ok: (l, o) => isDone(l, o, 'mf') },
  { label: 'Health insurance', next: 'Health insurance', ok: (l, o) => isDone(l, o, 'health') },
  { label: 'In Wealthy app', next: 'Add to Wealthy app', ok: (l) => !!l.app },
]

export const isLost = (l, o) => roleOf(l, o) === 'lost'
export const firstMissing = (l, o) => STEPS.findIndex((s) => !s.ok(l, o))
export const isComplete = (l, o) => firstMissing(l, o) === -1

/** Label + tone for the "Next step" column. */
export function nextStep(l, o) {
  if (isLost(l, o)) return { text: 'Closed', tone: 'mute' }
  const i = firstMissing(l, o)
  return i === -1 ? { text: 'All done ✓', tone: 'green' } : { text: STEPS[i].next, tone: 'amber' }
}

/** Colour for a dropdown value. */
export function toneOf(k, v, o) {
  if (!v) return 'slate'
  if (k === 'status') return { new: 'slate', open: 'blue', won: 'green', lost: 'red' }[roleOf({ status: v }, o)]
  if (k === 'source') return 'slate'
  if (k === 'account') return 'blue'
  return find(o, k, v)?.done ? 'green' : 'amber'
}

export const TONE_CLS = {
  green: 'bg-green/[0.12] text-green',
  amber: 'bg-yellow/[0.14] text-yellow',
  red: 'bg-pink/[0.12] text-pink',
  blue: 'bg-teal/[0.1] text-teal',
  slate: 'bg-hair/[0.07] text-mute',
  mute: 'text-mute2',
}

/** Follow-up is due today or earlier, for a lead that is still being worked. */
export const isDue = (l, o, today = todayIso()) =>
  !!l.followUp && l.followUp <= today && !isLost(l, o) && !isComplete(l, o)

export const code = (n) => 'L' + String(n).padStart(3, '0')

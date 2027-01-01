import { useState } from 'react'
import { Modal } from '../ws/ui'
import { FIELDS, ROLES, DEFAULT_OPTIONS } from './lib'

const DONE_FIELDS = { kyc: 'KYC done', brokerage: 'Brokerage active', mf: 'Mutual fund / SIP', health: 'Health insurance' }

/* Add, rename or remove the choices in each dropdown. Renaming also updates the
   leads that use the old name. */
export default function OptionsDialog({ opts, leads, onClose, onSave }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(FIELDS.map(({ k }) => [k, opts[k].map((o) => ({ ...o, orig: o.v }))])))
  const [adding, setAdding] = useState({})
  const [err, setErr] = useState('')
  const used = (k, v) => leads.filter((l) => l[k] === v).length

  const setRow = (k, i, patch) => setDraft((d) => ({ ...d, [k]: d[k].map((o, j) => (j === i ? { ...o, ...patch } : o)) }))
  const removeRow = (k, i) => setDraft((d) => ({ ...d, [k]: d[k].filter((_, j) => j !== i) }))
  const add = (k) => {
    const v = (adding[k] || '').trim()
    if (!v) return
    if (draft[k].some((o) => o.v.toLowerCase() === v.toLowerCase())) { setErr(`“${v}” is already in ${FIELDS.find((f) => f.k === k).label}.`); return }
    setDraft((d) => ({ ...d, [k]: d[k].concat([k === 'status' ? { v, role: 'open' } : { v }]) }))
    setAdding((x) => ({ ...x, [k]: '' }))
    setErr('')
  }

  const save = () => {
    const options = {}, renames = {}
    for (const { k, label } of FIELDS) {
      const rows = draft[k].map((o) => ({ ...o, v: o.v.trim() })).filter((o) => o.v)
      const names = rows.map((o) => o.v.toLowerCase())
      if (new Set(names).size !== names.length) { setErr(`${label} has the same option twice.`); return }
      options[k] = rows.map(({ orig, ...o }) => o)
      rows.forEach((o) => { if (o.orig && o.orig !== o.v) (renames[k] = renames[k] || {})[o.orig] = o.v })
    }
    onSave(options, renames)
  }

  return (
    <Modal title="Dropdown options" hint="Change the choices in each column. Renaming an option also updates the leads that use it." onClose={onClose} width={620}>
      <div className="grid max-h-[62vh] gap-5 overflow-y-auto pr-1">
        {FIELDS.map(({ k, label }) => (
          <section key={k}>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <h3 className="text-[13.5px] font-semibold">{label}</h3>
              {k === 'status' && <span className="text-[11.5px] text-mute2">Pick what each status means for the journey</span>}
              {DONE_FIELDS[k] && <span className="text-[11.5px] text-mute2">Tick the ones that count as “{DONE_FIELDS[k]}”</span>}
            </div>
            <div className="grid gap-1.5">
              {draft[k].map((o, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <input className="field min-w-[160px] flex-1 py-1.5" value={o.v} aria-label={`${label} option`} onChange={(e) => setRow(k, i, { v: e.target.value })} />
                  {k === 'status' && (
                    <select className="select w-auto py-1.5 text-[12.5px]" value={o.role || 'open'} aria-label="Counts as" onChange={(e) => setRow(k, i, { role: e.target.value })}>
                      {ROLES.map((r) => <option key={r.k} value={r.k}>{r.label}</option>)}
                    </select>
                  )}
                  {DONE_FIELDS[k] && (
                    <label className="flex items-center gap-1.5 text-[12.5px] text-mute">
                      <input type="checkbox" checked={!!o.done} onChange={(e) => setRow(k, i, { done: e.target.checked })} /> Done
                    </label>
                  )}
                  <span className="w-[62px] text-right text-[11.5px] tabular-nums text-mute2">{o.orig ? `${used(k, o.orig)} lead${used(k, o.orig) === 1 ? '' : 's'}` : 'new'}</span>
                  <button type="button" onClick={() => removeRow(k, i)} aria-label={`Remove ${o.v}`} title="Remove option (leads keep their value)" className="rounded px-2 py-1 text-mute hover:bg-pink/[0.08] hover:text-pink">✕</button>
                </div>
              ))}
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(k) }}>
                <input className="field flex-1 py-1.5" placeholder={`Add a ${label.toLowerCase()} option…`} value={adding[k] || ''} onChange={(e) => setAdding((x) => ({ ...x, [k]: e.target.value }))} />
                <button type="submit" className="rounded-lg border border-hair/[0.14] px-3 text-[12.5px] font-medium hover:border-hair/[0.3]">+ Add</button>
              </form>
            </div>
          </section>
        ))}
      </div>
      {err && <p className="mt-3 text-[12.5px] text-pink">{err}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => setDraft(Object.fromEntries(FIELDS.map(({ k }) => [k, DEFAULT_OPTIONS[k].map((o) => ({ ...o, orig: opts[k].some((x) => x.v === o.v) ? o.v : undefined }))])))}
          className="text-[12.5px] text-mute hover:text-fg">Reset to the starting options</button>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-[13px] font-medium text-mute hover:text-fg">Cancel</button>
          <button type="button" onClick={save} className="rounded-lg bg-teal px-4 py-2 text-[13px] font-semibold text-onaccent hover:bg-teal-lt">Save options</button>
        </div>
      </div>
    </Modal>
  )
}

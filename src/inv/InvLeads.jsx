import { useMemo, useState } from 'react'
import { cn, pretty } from '../lib/helpers'
import { PageHeader, Label, Modal } from '../ws/ui'
import { PillSelect, AppSwitch } from './bits'
import LeadDrawer from './LeadDrawer'
import OptionsDialog from './OptionsDialog'
import { arr, FIELDS, STEPS, optionsOf, roleOf, isLost, isDue, nextStep, todayIso, TONE_CLS } from './lib'

const PER_PAGE = 20

export default function InvLeads({ inv, ws }) {
  const { state: s, actions: a } = inv
  const today = todayIso()
  const opts = optionsOf(s.settings)
  const leads = arr(s.leads)
  const f = s.filters
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(false)

  const active = leads.filter((l) => !isLost(l, opts))
  const due = leads.filter((l) => isDue(l, opts, today))
  const sorted = useMemo(() => leads.slice().sort((x, y) => String(x.code).localeCompare(String(y.code), undefined, { numeric: true })), [leads])

  let list = sorted
  if (f.step >= 0) list = list.filter((l) => !isLost(l, opts) && STEPS.slice(0, f.step).every((st) => st.ok(l, opts)) && !STEPS[f.step].ok(l, opts))
  else if (f.status !== 'all') list = list.filter((l) => (l.status || '') === f.status)
  if (f.due) list = list.filter((l) => isDue(l, opts, today))
  const q = f.q.trim().toLowerCase()
  if (q) {
    const digits = q.replace(/\D/g, '')
    list = list.filter((l) => (l.name + ' ' + l.code).toLowerCase().includes(q) || (digits.length >= 3 && String(l.phone).replace(/\D/g, '').includes(digits)))
  }
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const page = Math.min(s.page, pages - 1)
  const shown = list.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE)

  const count = (st) => leads.filter((l) => (l.status || '') === st).length
  const stats = [
    { label: 'Total leads', value: leads.length, sub: `${leads.filter((l) => roleOf(l, opts) === 'new').length} not contacted yet` },
    { label: 'Follow-ups due', value: due.length, sub: due.length ? 'click to show them' : 'nothing due today', tone: due.length ? 'text-yellow' : '', onClick: due.length ? () => a.setFilter({ due: !f.due, step: -1, status: 'all' }) : null },
    { label: 'Onboarded', value: active.filter((l) => STEPS[1].ok(l, opts)).length, sub: `of ${active.length} active` },
    { label: 'SIP running', value: active.filter((l) => STEPS[5].ok(l, opts)).length, sub: 'mutual fund set up' },
    { label: 'In Wealthy app', value: leads.filter((l) => l.app).length, sub: 'fully onboarded', tone: 'text-green' },
  ]
  const open = leads.find((l) => l.id === s.openId) || null

  return (
    <div>
      <PageHeader
        title="Investment leads"
        subtitle="From the first message to SIP running and on the Wealthy app."
        right={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setEditing(true)} className="rounded-lg border border-hair/[0.14] px-3.5 py-2.5 text-[13px] font-medium hover:border-hair/[0.3]">Edit dropdown options</button>
            <button type="button" onClick={() => setAdding(true)} className="rounded-lg bg-teal px-4 py-2.5 text-[13px] font-semibold text-onaccent hover:bg-teal-lt">+ New lead</button>
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {stats.map((x) => {
          const Tag = x.onClick ? 'button' : 'div'
          return (
            <Tag key={x.label} type={x.onClick ? 'button' : undefined} onClick={x.onClick || undefined}
              className={cn('stat px-5 py-4 text-left', x.onClick && 'hover:border-yellow/60', x.onClick && f.due && 'border-yellow')}>
              <div className="text-[12px] font-medium text-mute">{x.label}</div>
              <div className={cn('mt-1 font-head text-[24px] font-bold leading-tight tabular-nums', x.tone)}>{x.value}</div>
              <div className="mt-1 text-[12px] text-mute2">{x.sub}</div>
            </Tag>
          )
        })}
      </div>

      <section className="panel mb-4 px-5 py-4" aria-label="Client journey">
        <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-head text-[15px] font-semibold">Client journey</h2>
          <span className="text-[12px] text-mute2">Click a step to see who is stuck before it</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 xl:grid-cols-8">
          {STEPS.map((st, i) => {
            const c = active.filter((l) => st.ok(l, opts)).length
            const on = f.step === i
            return (
              <button key={st.label} type="button" aria-pressed={on} onClick={() => a.setFilter({ step: on ? -1 : i, status: 'all', due: false })}
                className={cn('rounded-xl border px-3 py-2 text-left transition-colors', on ? 'border-teal bg-teal/[0.08]' : 'border-hair/[0.1] bg-hair/[0.03] hover:border-hair/[0.25]')}>
                <div className="text-[11.5px] font-medium leading-tight text-mute">{i + 1}. {st.label}</div>
                <div className="font-head text-[18px] font-bold tabular-nums">{c}</div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-hair/[0.1]"><div className="h-full rounded-full bg-teal" style={{ width: (active.length ? (c / active.length) * 100 : 0) + '%' }} /></div>
              </button>
            )
          })}
        </div>
      </section>

      <section className="panel">
        <div className="flex flex-wrap items-center gap-2 border-b border-hair/[0.07] px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            {[['all', 'All', leads.length]].concat(opts.status.map((o) => [o.v, o.v, count(o.v)])).map(([k, t, n]) => {
              const on = f.step < 0 && f.status === k
              return (
                <button key={k} type="button" aria-pressed={on} onClick={() => a.setFilter({ status: k, step: -1 })}
                  className={cn('rounded-full border px-3 py-1 text-[12.5px] font-medium', on ? 'border-teal bg-teal text-onaccent' : 'border-hair/[0.14] text-mute hover:text-fg')}>
                  {t} · {n}
                </button>
              )
            })}
          </div>
          <input type="search" className="field ml-auto w-full py-2 sm:w-[240px]" placeholder="Search name, phone or ID…" aria-label="Search leads" value={f.q} onChange={(e) => a.setFilter({ q: e.target.value })} />
        </div>

        {(f.step >= 0 || f.due) && (
          <div className="flex flex-wrap items-center gap-2 border-b border-hair/[0.07] bg-teal/[0.05] px-4 py-2 text-[12.5px]">
            <span>{f.step >= 0 ? <>Showing leads stuck before <b>{STEPS[f.step].label}</b></> : <>Showing follow-ups due today or earlier</>}</span>
            <button type="button" onClick={() => a.setFilter({ step: -1, due: false })} className="font-semibold text-teal">Clear</button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1180px] text-left text-[13px]">
            <thead>
              <tr className="whitespace-nowrap border-b border-hair/[0.07] text-[11px] font-semibold uppercase tracking-[0.06em] text-mute">
                <th className="px-3 py-2.5">Lead ID</th>
                <th className="sticky left-0 z-[1] bg-surface px-3 py-2.5">Name</th>
                <th className="px-3 py-2.5">Phone</th>
                {FIELDS.map((x) => <th key={x.k} className="px-2 py-2.5">{x.label}</th>)}
                <th className="px-3 py-2.5">In Wealthy app</th>
                <th className="px-3 py-2.5">Next step</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((l) => {
                const n = nextStep(l, opts)
                const late = isDue(l, opts, today)
                return (
                  <tr key={l.id} className="group border-b border-hair/[0.06] last:border-b-0 hover:bg-hair/[0.03]">
                    <td className="px-3 py-1.5 tabular-nums text-mute2">{l.code}</td>
                    <td className="sticky left-0 z-[1] bg-surface px-3 py-1.5 group-hover:bg-panel">
                      <button type="button" onClick={() => a.openLead(l.id)} className="max-w-[190px] truncate text-left font-semibold hover:text-teal">{l.name || 'Unnamed'}</button>
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-mute">{l.phone || '—'}</td>
                    {FIELDS.map((x) => (
                      <td key={x.k} className="px-2 py-1.5"><PillSelect k={x.k} value={l[x.k]} opts={opts} onChange={(v) => a.setField(l.id, x.k, v)} /></td>
                    ))}
                    <td className="px-3 py-1.5"><AppSwitch on={l.app} onChange={(v) => a.setField(l.id, 'app', v)} /></td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-[12px]">
                      <span className={cn('font-semibold', TONE_CLS[n.tone].split(' ').filter((c) => c.startsWith('text-')).join(' '))}>{n.text}</span>
                      {l.followUp && n.tone === 'amber' && <span className={cn('ml-1', late ? 'font-semibold text-pink' : 'text-mute2')}>· {l.followUp === today ? 'today' : l.followUp < today ? 'overdue' : pretty(l.followUp)}</span>}
                    </td>
                  </tr>
                )
              })}
              {shown.length === 0 && (
                <tr><td colSpan={FIELDS.length + 5} className="px-4 py-12 text-center text-mute2">
                  {leads.length ? 'No leads match this view.' : <>No investment leads yet. <button type="button" onClick={() => setAdding(true)} className="font-semibold text-teal">+ Add your first lead</button></>}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hair/[0.07] px-4 py-2.5 text-[12.5px] text-mute">
          <span>{list.length ? `${page * PER_PAGE + 1}–${page * PER_PAGE + shown.length} of ${list.length} leads` : '0 leads'}</span>
          {pages > 1 && (
            <div className="flex items-center gap-1">
              <button type="button" disabled={page === 0} onClick={() => a.setPage(page - 1)} className="rounded-md px-2.5 py-1 hover:bg-hair/[0.06] disabled:opacity-30" aria-label="Previous page">‹ Prev</button>
              <span className="px-1 tabular-nums">Page {page + 1} of {pages}</span>
              <button type="button" disabled={page >= pages - 1} onClick={() => a.setPage(page + 1)} className="rounded-md px-2.5 py-1 hover:bg-hair/[0.06] disabled:opacity-30" aria-label="Next page">Next ›</button>
            </div>
          )}
        </div>
      </section>

      {adding && <NewLeadDialog opts={opts} onClose={() => setAdding(false)} onSave={(d) => { const id = a.addLead(d); setAdding(false); a.openLead(id) }} />}
      {editing && <OptionsDialog opts={opts} leads={leads} onClose={() => setEditing(false)} onSave={(o, r) => { a.setOptions(o, r); setEditing(false) }} />}
      {open && <LeadDrawer key={open.id} l={open} inv={inv} ws={ws} opts={opts} onClose={() => a.openLead('')} />}
    </div>
  )
}

function NewLeadDialog({ opts, onClose, onSave }) {
  const firstNew = opts.status.find((o) => o.role === 'new')?.v || opts.status[0]?.v || ''
  const [d, setD] = useState({ name: '', phone: '', source: opts.source[0]?.v || '', status: firstNew, followUp: '' })
  const set = (p) => setD((x) => ({ ...x, ...p }))
  return (
    <Modal title="New investment lead" hint="Only the name is needed. The Lead ID is given automatically." onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (d.name.trim()) onSave(d) }}>
        <div><Label>Name</Label><input className="field" autoFocus value={d.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div><Label>Phone</Label><input className="field" type="tel" inputMode="tel" value={d.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
          <div><Label>Source</Label><select className="select" value={d.source} onChange={(e) => set({ source: e.target.value })}><option value="">—</option>{opts.source.map((o) => <option key={o.v}>{o.v}</option>)}</select></div>
          <div><Label>Status</Label><select className="select" value={d.status} onChange={(e) => set({ status: e.target.value })}><option value="">—</option>{opts.status.map((o) => <option key={o.v}>{o.v}</option>)}</select></div>
          <div><Label>Follow up on (optional)</Label><input className="field" type="date" value={d.followUp} onChange={(e) => set({ followUp: e.target.value })} /></div>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-[13px] font-medium text-mute hover:text-fg">Cancel</button>
          <button type="submit" disabled={!d.name.trim()} className="rounded-lg bg-teal px-4 py-2 text-[13px] font-semibold text-onaccent hover:bg-teal-lt disabled:opacity-40">Add lead</button>
        </div>
      </form>
    </Modal>
  )
}

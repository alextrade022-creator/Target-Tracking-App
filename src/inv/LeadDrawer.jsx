import { useEffect, useRef, useState } from 'react'
import { cn, pretty } from '../lib/helpers'
import { Label } from '../ws/ui'
import { waLink, hasPhone } from '../pay/lib'
import { PillSelect, AppSwitch } from './bits'
import { arr, FIELDS, STEPS, firstMissing, isLost } from './lib'

const when = (at) => {
  const d = new Date(at)
  return isNaN(d) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
}

export default function LeadDrawer({ l, inv, ws, opts, onClose }) {
  const a = inv.actions
  const panel = useRef(null)
  const [note, setNote] = useState('')
  const [meet, setMeet] = useState(null) // { bizId, date, time }
  const [confirm, setConfirm] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef(0)
  const say = (m) => { setToast(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 3200) }
  useEffect(() => { panel.current?.focus(); return () => clearTimeout(timer.current) }, [])

  const cur = isLost(l, opts) ? -2 : firstMissing(l, opts)
  const businesses = ws.sel.businesses
  const defaultBiz = ws.state.bizId !== 'all' ? ws.state.bizId : businesses.find((b) => /wealth|invest|finance/i.test(b.name))?.id || businesses[0]?.id || ''

  const saveMeeting = () => {
    if (!meet?.date) { say('Pick a date for the meeting.'); return }
    ws.actions.addMeeting({ bizId: meet.bizId, date: meet.date, time: meet.time, title: 'Meeting: ' + l.name, attendees: [l.name, l.phone].filter(Boolean).join(' · '), leadId: l.id, stay: true })
    a.logNote(l.id, 'Meeting scheduled for ' + pretty(meet.date) + (meet.time ? ', ' + meet.time : ''))
    if (!l.followUp || meet.date < l.followUp) a.patchLead(l.id, { followUp: meet.date })
    setMeet(null)
    say('Meeting added to your Calendar and Meetings.')
  }
  const addNote = () => { const t = note.trim(); if (!t) return; a.logNote(l.id, t); setNote('') }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30" onClick={onClose} />
      <aside ref={panel} tabIndex={-1} aria-label={`Lead: ${l.name}`} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[480px] flex-col gap-5 overflow-y-auto border-l border-hair/[0.08] bg-surface px-5 pb-8 pt-5 shadow-2xl outline-none">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-semibold tabular-nums text-mute">{l.code} · added {pretty(l.createdAt)}</div>
            <input className="mt-0.5 w-full bg-transparent font-head text-[21px] font-bold leading-tight outline-none" value={l.name} aria-label="Name" onChange={(e) => a.patchLead(l.id, { name: e.target.value })} />
          </div>
          <button type="button" onClick={onClose} aria-label="Close details" className="rounded-lg px-2 py-1 text-[22px] leading-none text-mute hover:bg-hair/[0.06] hover:text-fg">×</button>
        </div>

        <div className="grid gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <PillSelect k="status" value={l.status} opts={opts} onChange={(v) => a.setField(l.id, 'status', v)} />
            <PillSelect k="source" value={l.source} opts={opts} onChange={(v) => a.setField(l.id, 'source', v)} />
          </div>
          <div><Label>Phone</Label><input className="field" type="tel" inputMode="tel" value={l.phone} onChange={(e) => a.patchLead(l.id, { phone: e.target.value })} placeholder="Add a number" /></div>
          <div className="flex flex-wrap gap-2">
            {hasPhone(l.phone) ? (
              <>
                <a href={waLink(l.phone, `Hi ${l.name.split(' ')[0]}, `)} target="_blank" rel="noreferrer" className="rounded-lg bg-green px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90">WhatsApp</a>
                <a href={'tel:' + String(l.phone).replace(/[^\d+]/g, '')} className="rounded-lg border border-hair/[0.14] px-4 py-2 text-[13px] font-medium hover:border-hair/[0.3]">Call</a>
              </>
            ) : <span className="self-center text-[12.5px] text-mute2">Add a phone number to WhatsApp or call.</span>}
            <button type="button" onClick={() => setMeet(meet ? null : { bizId: defaultBiz, date: l.followUp || '', time: '11:00' })} className="rounded-lg border border-hair/[0.14] px-4 py-2 text-[13px] font-medium hover:border-hair/[0.3]">+ Meeting</button>
          </div>
          {meet && (
            <div className="grid gap-2 rounded-xl bg-hair/[0.04] p-3">
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Date</Label><input className="field" type="date" value={meet.date} onChange={(e) => setMeet({ ...meet, date: e.target.value })} /></div>
                <div><Label>Time</Label><input className="field" type="time" value={meet.time} onChange={(e) => setMeet({ ...meet, time: e.target.value })} /></div>
              </div>
              {businesses.length > 1 && (
                <div><Label>Business</Label><select className="select" value={meet.bizId} onChange={(e) => setMeet({ ...meet, bizId: e.target.value })}>{businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setMeet(null)} className="px-3 py-1.5 text-[13px] text-mute hover:text-fg">Cancel</button>
                <button type="button" onClick={saveMeeting} className="rounded-lg bg-teal px-4 py-1.5 text-[13px] font-semibold text-onaccent">Add meeting</button>
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-mute">Journey</div>
          <ol className="grid gap-1.5">
            {STEPS.map((st, i) => {
              const ok = st.ok(l, opts)
              return (
                <li key={st.label} className={cn('flex items-center gap-2.5 rounded-xl border px-3 py-2 text-[13px]', ok ? 'border-hair/[0.08]' : i === cur ? 'border-yellow/60 bg-yellow/[0.08]' : 'border-hair/[0.08]')}>
                  <span className={cn('grid h-5 w-5 flex-none place-items-center rounded-full border-2 text-[11px] text-white', ok ? 'border-green bg-green' : 'border-hair/[0.2]')}>{ok ? '✓' : ''}</span>
                  <span className={cn('flex-1 font-medium', !ok && i !== cur && 'text-mute')}>{st.label}</span>
                  <span className="text-[11.5px] text-mute2">{ok ? 'done' : i === cur ? 'next' : ''}</span>
                </li>
              )
            })}
          </ol>
          {cur === -2 && <p className="mt-2 text-[12.5px] text-mute">This lead is closed. Change the status to work on it again.</p>}
        </div>

        <div className="grid gap-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mute">Details</div>
          {FIELDS.filter((x) => x.k !== 'status' && x.k !== 'source').map((x) => (
            <div key={x.k} className="flex items-center justify-between gap-3 text-[13px]">
              <span>{x.label}</span>
              <PillSelect k={x.k} value={l[x.k]} opts={opts} onChange={(v) => a.setField(l.id, x.k, v)} />
            </div>
          ))}
          <div className="flex items-center justify-between gap-3 text-[13px]"><span>In Wealthy app</span><AppSwitch on={l.app} onChange={(v) => a.setField(l.id, 'app', v)} /></div>
        </div>

        <div className="grid gap-3">
          <div>
            <Label>Next follow-up</Label>
            <div className="flex gap-2">
              <input className="field" type="date" value={l.followUp || ''} onChange={(e) => a.patchLead(l.id, { followUp: e.target.value })} />
              {l.followUp && <button type="button" onClick={() => a.patchLead(l.id, { followUp: '' })} className="px-2 text-[12.5px] text-mute hover:text-fg">Clear</button>}
            </div>
          </div>
          <div><Label>Notes</Label><textarea className="field min-h-[80px]" value={l.notes || ''} onChange={(e) => a.patchLead(l.id, { notes: e.target.value })} placeholder="e.g. Wants ₹5,000 SIP, will send PAN tomorrow" /></div>
        </div>

        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-mute">History</div>
          <form className="mb-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); addNote() }}>
            <input className="field py-2" placeholder="Log a call or update…" aria-label="Add to history" value={note} onChange={(e) => setNote(e.target.value)} />
            <button type="submit" disabled={!note.trim()} className="rounded-lg bg-teal px-3 text-[13px] font-semibold text-onaccent disabled:opacity-40">Add</button>
          </form>
          <ul className="grid gap-2 border-l-2 border-hair/[0.1] pl-3 text-[12.5px]">
            {arr(l.history).map((h) => <li key={h.id}><span className="text-mute2">{when(h.at)}</span> · {h.text}</li>)}
          </ul>
        </div>

        <div className="mt-auto border-t border-hair/[0.07] pt-4 text-[12.5px]">
          {confirm ? (
            <span className="flex flex-wrap items-center gap-3">
              <span>Delete {l.name || 'this lead'} for good?</span>
              <button type="button" onClick={() => a.removeLead(l.id)} className="font-semibold text-pink">Delete</button>
              <button type="button" onClick={() => setConfirm(false)} className="text-mute hover:text-fg">Keep</button>
            </span>
          ) : <button type="button" onClick={() => setConfirm(true)} className="text-mute hover:text-pink">Delete lead</button>}
        </div>

        {toast && <div role="status" className="fixed bottom-5 right-5 z-[60] rounded-xl bg-fg px-4 py-2.5 text-[13px] font-medium text-ink shadow-lg">{toast}</div>}
      </aside>
    </>
  )
}

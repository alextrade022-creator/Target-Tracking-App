import { useCallback, useEffect, useRef, useState } from 'react'
import { getState, putSlice } from '../lib/api'
import { uid } from '../ws/lib'
import { arr, code, LABEL, todayIso } from './lib'

/* Investment leads live in two MongoDB slices: invLeads (one record per lead)
   and invSettings ({ options, next }) where `next` is the next Lead ID number. */

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
const entry = (text) => ({ id: uid('h'), at: new Date().toISOString(), text })

export const DEFAULT_FILTERS = { q: '', status: 'all', step: -1, due: false }

export function useInvLeads() {
  const [s, setS] = useState({ leads: [], settings: {}, filters: DEFAULT_FILTERS, page: 0, openId: '' })
  const update = useCallback((p) => setS((prev) => ({ ...prev, ...(typeof p === 'function' ? p(prev) : p) })), [])

  const hydrated = useRef(false)
  useEffect(() => {
    let alive = true
    getState().then((d) => {
      if (alive && d) update({ leads: arr(d.invLeads), settings: obj(d.invSettings) })
      hydrated.current = true
    })
    return () => { alive = false }
  }, [update])

  const persist = useCallback((k, v) => { if (hydrated.current) putSlice(k, v) }, [])
  useEffect(() => persist('invLeads', s.leads), [s.leads, persist])
  useEffect(() => persist('invSettings', s.settings), [s.settings, persist])

  const setFilter = useCallback((patch) => update((p) => ({ filters: { ...p.filters, ...patch }, page: 0 })), [update])
  const setPage = useCallback((page) => update({ page }), [update])
  const openLead = useCallback((openId) => update({ openId: openId || '' }), [update])
  const edit = useCallback((id, fn) => update((p) => ({ leads: arr(p.leads).map((l) => (l.id === id ? { ...fn(l), updatedAt: Date.now() } : l)) })), [update])

  const addLead = useCallback((d) => {
    const id = uid('iv')
    update((p) => {
      const leads = arr(p.leads)
      // Next free number: never reuse an ID, even after a lead is deleted.
      const used = leads.reduce((m, l) => Math.max(m, Number(String(l.code).slice(1)) || 0), 0)
      const n = Math.max(Number(p.settings.next) || 1, used + 1)
      const lead = {
        id, code: code(n), name: d.name.trim(), phone: (d.phone || '').trim(),
        status: d.status || '', source: d.source || '', kyc: '', account: '', brokerage: '', mf: '', health: '', app: false,
        followUp: d.followUp || '', notes: '', createdAt: todayIso(), updatedAt: Date.now(),
        history: [entry('Lead added' + (d.source ? ' from ' + d.source : ''))],
      }
      return { leads: leads.concat([lead]), settings: { ...p.settings, next: n + 1 } }
    })
    return id
  }, [update])

  /** Change one dropdown / the Wealthy-app switch, and note it in the history. */
  const setField = useCallback((id, k, v) => edit(id, (l) => {
    if (l[k] === v) return l
    const text = k === 'app' ? (v ? 'Added to the Wealthy app' : 'Marked as not in the Wealthy app') : `${LABEL[k]} → ${v || '—'}`
    return { ...l, [k]: v, history: [entry(text)].concat(arr(l.history)) }
  }), [edit])

  /** Plain edits (name, phone, follow-up, notes): no history line. */
  const patchLead = useCallback((id, patch) => edit(id, (l) => ({ ...l, ...patch })), [edit])
  const logNote = useCallback((id, text) => edit(id, (l) => ({ ...l, history: [entry(text)].concat(arr(l.history)) })), [edit])

  const removeLead = useCallback((id) => {
    update((p) => ({ leads: arr(p.leads).filter((l) => l.id !== id), openId: p.openId === id ? '' : p.openId }))
  }, [update])

  /** Save edited dropdown options; `renames` is { field: { oldName: newName } }. */
  const setOptions = useCallback((options, renames = {}) => update((p) => {
    const touched = Object.keys(renames)
    const leads = !touched.length ? p.leads : arr(p.leads).map((l) => {
      const patch = {}
      touched.forEach((k) => { if (l[k] && renames[k][l[k]]) patch[k] = renames[k][l[k]] })
      return Object.keys(patch).length ? { ...l, ...patch } : l
    })
    return { leads, settings: { ...p.settings, options } }
  }), [update])

  return {
    state: s,
    actions: { setFilter, setPage, openLead, addLead, setField, patchLead, logNote, removeLead, setOptions },
  }
}

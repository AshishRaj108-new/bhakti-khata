// Running timers live on the profile, so they keep running across refreshes and devices.
// Stopping one writes exact-time entries into the day it was started on.
import { addEntry, carve, freeParts, uid, TRIGGER_ACT } from './ledger.js'
import { logicalNow, msToDayMin } from './time.js'

export const runningTimers = profile => Object.values(profile?.timers || {}).sort((a, b) => a.start - b.start)
export const lostTimer = profile => runningTimers(profile).find(t => t.kind === 'lost')

/** `at` and `id` are given when the timer was started from a widget while the app was closed. */
export async function startTimer(saveProfile, profile, { act, kind = 'act', label, at = Date.now(), id = uid() }) {
  const t = { id, act: act || null, kind, label: label || '', start: at, date: logicalNow(profile, new Date(at)).date }
  await saveProfile({ timers: { ...(profile.timers || {}), [id]: t } })
  return t
}

/** Stops a timer. `endMs` lets the user correct a timer that was forgotten. Returns minutes saved. */
export async function stopTimer(st, saveProfile, profile, id, { endMs = Date.now(), trigger = 'other', note = '' } = {}) {
  const t = profile.timers?.[id]
  if (!t) return 0
  const timers = { ...profile.timers }; delete timers[id]
  const start = msToDayMin(t.start, t.date), end = msToDayMin(Math.max(endMs, t.start + 60000), t.date)
  let day = (await st.getDay(t.date)) || {}
  let saved = 0
  if (t.kind === 'lost') {
    const act = TRIGGER_ACT[trigger] || 'khali'
    day = carve(day, start, end)
    const r = addEntry(day, { act, start, end, src: 'gaya', note }, profile)
    if (r.day) { day = r.day; saved = end - start }
    if (!(day.gaya || []).some(g => g.timer === id)) day.gaya = [...(day.gaya || []), { t: trigger, min: end - start, note, at: Date.now(), timed: true, entry: r.entry?.id, timer: id }]
  } else {
    for (const [a, b] of freeParts(day, start, end)) {
      const r = addEntry(day, { act: t.act, start: a, end: b, src: 'timer' }, profile)
      if (r.day) { day = r.day; saved += b - a }
    }
  }
  await st.saveDay(t.date, day)
  await saveProfile({ timers })
  // japa: ask how many rounds were chanted, to show the pace of each round
  if (t.kind !== 'lost' && t.act === 'japa' && saved >= 3 && typeof dispatchEvent === 'function')
    dispatchEvent(new CustomEvent('bk-japa-done', { detail: { date: t.date, min: saved, start: t.start, end: Math.max(endMs, t.start + 60000) } }))
  return saved
}

export async function cancelTimer(saveProfile, profile, id) {
  const timers = { ...(profile.timers || {}) }; delete timers[id]
  await saveProfile({ timers })
}

export const elapsed = (t, now = Date.now()) => Math.max(0, now - t.start)
export const fmtElapsed = ms => {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`
}

/** The "doing now" timer: only one runs at a time, and tapping another tag switches to it. */
export const nowTimer = profile => runningTimers(profile).find(t => t.kind === 'now')

let switching = false
/**
 * One activity clock at a time (the time-lost timer is separate).
 * Starting an activity closes whatever activity was running; repeated taps while saving are ignored.
 * Timers that started after the one being kept are fully covered by it, so they are discarded, not logged.
 */
export async function switchNow(st, saveProfile, profile, act, { at = Date.now(), id } = {}) {
  if (switching) return { saved: 0, prev: null, busy: true }
  switching = true
  try {
    const acts = runningTimers(profile).filter(t => t.kind !== 'lost').sort((a, b) => a.start - b.start)
    const keep = act ? (acts.find(t => t.act === act && t.kind === 'now') || acts.find(t => t.act === act)) : null
    let p = profile, saved = 0, prev = null
    for (const t of acts) {
      if (t === keep) continue
      const covered = keep && t.start >= keep.start
      if (covered || at - t.start < 60000) await cancelTimer(saveProfile, p, t.id)
      else { saved += await stopTimer(st, saveProfile, p, t.id, { endMs: at }); prev = prev || t }
      const timers = { ...(p.timers || {}) }; delete timers[t.id]; p = { ...p, timers }
    }
    if (keep && keep.kind !== 'now') {
      const timers = { ...(p.timers || {}), [keep.id]: { ...keep, kind: 'now' } }
      await saveProfile({ timers }); p = { ...p, timers }
    }
    if (act && !keep) await startTimer(saveProfile, p, { act, kind: 'now', at, id })
    return { saved, prev, kept: keep }
  } finally { switching = false }
}

/** Saves the taps made on the widgets and the notification, in order, at the time they were made. */
let applying = false
export async function applyTaps(st, saveProfile, profile, { list, saved }) {
  if (applying) return null
  applying = true
  const out = { profile, lost: null, min: 0, n: 0 }
  const save = async patch => { out.profile = { ...out.profile, ...patch }; return saveProfile(patch) }
  try {
    for (const c of await list()) {
      const p = out.profile
      if (c.type === 'start' && c.kind === 'lost') { if (!lostTimer(p)) await startTimer(save, p, { kind: 'lost', at: c.at, id: c.id }) }
      else if (c.type === 'start') await switchNow(st, save, p, c.act, { at: c.at, id: c.id })
      else {
        const t = p.timers?.[c.id] || (c.kind === 'lost' ? lostTimer(p) : null)
        if (t && (c.type === 'cancel' || c.at - t.start < 5000)) await cancelTimer(save, p, t.id) // tapped by mistake
        else if (t) { out.min += await stopTimer(st, save, p, t.id, { endMs: c.at }); if (t.kind === 'lost') out.lost = t }
      }
      await saved(c.cid); out.n++
    }
    return out
  } finally { applying = false }
}

/** The reason for a time-lost entry that was stopped without the app open. */
export async function setLostReason(st, profile, t, trigger) {
  const day = await st.getDay(t.date); if (!day) return
  const g = (day.gaya || []).find(x => x.timer === t.id); if (!g) return
  await st.saveDay(t.date, { ...day,
    gaya: day.gaya.map(x => (x === g ? { ...x, t: trigger } : x)),
    entries: (day.entries || []).map(e => (e.id === g.entry ? { ...e, act: TRIGGER_ACT[trigger] || 'khali' } : e)) })
}

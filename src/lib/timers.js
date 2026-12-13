// Running timers live on the profile, so they keep running across refreshes and devices.
// Stopping one writes exact-time entries into the day it was started on.
import { addEntry, carve, freeParts, uid, TRIGGER_ACT } from './ledger.js'
import { logicalNow, msToDayMin } from './time.js'

export const runningTimers = profile => Object.values(profile?.timers || {}).sort((a, b) => a.start - b.start)
export const lostTimer = profile => runningTimers(profile).find(t => t.kind === 'lost')

export async function startTimer(saveProfile, profile, { act, kind = 'act', label }) {
  const id = uid()
  const t = { id, act: act || null, kind, label: label || '', start: Date.now(), date: logicalNow(profile).date }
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

export async function switchNow(st, saveProfile, profile, act) {
  const cur = nowTimer(profile)
  let p = profile, saved = 0
  if (cur) {
    // a tap within the first minute is treated as a mis-tap: nothing is logged
    if (Date.now() - cur.start < 60000) await cancelTimer(saveProfile, p, cur.id)
    else saved = await stopTimer(st, saveProfile, p, cur.id)
    const timers = { ...(p.timers || {}) }; delete timers[cur.id]
    p = { ...p, timers }
  }
  if (act && act !== cur?.act) await startTimer(saveProfile, p, { act, kind: 'now' })
  return { saved, prev: cur }
}

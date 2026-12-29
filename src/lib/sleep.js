// Getting up and going to bed, also when the button was forgotten and the time is given later.
import { trimTyped } from './ledger.js'
import { runningTimers } from './timers.js'
import { addDays, msToDayMin } from './time.js'

/** Minute at which the first thing of that day began (saved, or a timer still running), or null. */
export function firstActivity(day, profile, date) {
  const all = [...(day?.entries || []).filter(e => e.act !== 'neend').map(e => e.start), ...runningTimers(profile).filter(t => t.date === date).map(t => msToDayMin(t.start, date))]
  return all.length ? Math.min(...all) : null
}

/** The day with its new times. `p` holds any of wakeAt, sleptAt (the night before) and bedAt (this night). */
export const withSleep = (day, profile, p) => (p.bedAt ? trimTyped({ ...(day || {}), ...p }, profile) : { ...(day || {}), ...p })

/** One night stands in two days: the evening it began (bedAt) and the morning after (sleptAt). Keeps both the same. */
export async function saveNight(st, profile, date, p) {
  if (p.sleptAt) {
    const d = addDays(date, -1), y = await st.getDay(d)
    if (y && y.bedAt !== p.sleptAt) await st.saveDay(d, withSleep(y, profile, { bedAt: p.sleptAt }))
  }
  if (p.bedAt) {
    const d = addDays(date, 1), n = await st.getDay(d)
    if (n?.sleptAt !== p.bedAt) await st.saveDay(d, { ...(n || {}), sleptAt: p.bedAt })
  }
}

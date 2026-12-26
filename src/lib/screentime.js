// Screen time filled in by itself in the Android app, once the person allows it in the phone's settings.
import { NATIVE, phoneScreenTime } from './native.js'
import { addDays, iso, parseIso } from './time.js'

/** Midnight to midnight, like the phone's own Digital Wellbeing. */
export const screenTimeOf = date => phoneScreenTime(parseIso(date).getTime(), parseIso(addDays(date, 1)).getTime())

let last = 0
/** Updates today and yesterday; numbers typed by hand are never replaced. Returns how many days changed. */
export async function autoScreenTime(st) {
  if (!NATIVE || Date.now() - last < 5 * 60000) return 0
  last = Date.now()
  let n = 0
  const today = iso(new Date())
  for (const date of [addDays(today, -1), today]) {
    const r = await screenTimeOf(date)
    if (!r) { last = 0; return 0 } // not allowed (yet)
    const day = await st.getDay(date)
    if (!r.total || (day?.screen && !day.screen.auto) || day?.screen?.total === r.total) continue
    await st.saveDay(date, { ...(day || {}), screen: { total: r.total, apps: r.apps, at: Date.now(), auto: true } })
    n++
  }
  return n
}

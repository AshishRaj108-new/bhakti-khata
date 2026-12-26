// Screen time filled in by itself in the Android app: only after the person says yes in the app and allows it in the phone's settings.
import { NATIVE, phoneScreenTime } from './native.js'
import { addDays, iso, parseIso } from './time.js'

const KEY = 'bk-screen-ok'
/** Did the person say yes to the explanation (ScreenConsent)? Forgotten on sign-out, so the next account is asked again. */
export const screenOk = () => localStorage.getItem(KEY) === '1'
export function setScreenOk(yes) {
  if (yes) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY)
  dispatchEvent(new Event('bk-screen'))
}

/** Midnight to midnight, like the phone's own Digital Wellbeing. Reads nothing without that yes. */
export const screenTimeOf = async date => screenOk() && phoneScreenTime(parseIso(date).getTime(), parseIso(addDays(date, 1)).getTime())

let last = 0
/** Updates today and yesterday; numbers typed by hand are never replaced. Returns how many days changed. */
export async function autoScreenTime(st) {
  if (!NATIVE || !screenOk() || Date.now() - last < 5 * 60000) return 0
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

import { DEMO as BUILD_DEMO } from '../config.js'

/**
 * Demo mode: everything stays in this browser, with sample data, no account needed.
 * It is on when the build has no Firebase keys, or when someone taps "Try the demo"
 * on the sign-in screen (app reviewers, curious visitors). Signing out leaves it.
 */
const KEY = 'bk-demo'
export const PICKED_DEMO = (() => { try { return localStorage.getItem(KEY) === '1' } catch { return false } })()
export const DEMO = BUILD_DEMO || PICKED_DEMO
export const CAN_LEAVE_DEMO = !BUILD_DEMO
export function enterDemo() { try { localStorage.setItem(KEY, '1'); localStorage.setItem('bk:signed', 'true') } catch {} location.reload() }
export function leaveDemo() {
  try {
    localStorage.removeItem(KEY)
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k?.startsWith('bk:')) localStorage.removeItem(k) }
  } catch {}
  location.reload()
}

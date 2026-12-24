import { VAPID_KEY, WORKER_URL } from '../config.js'
import { DEMO } from './demo.js'

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

export async function registerSW() {
  if (!('serviceWorker' in navigator)) return null
  try { return await navigator.serviceWorker.register('./sw.js', { scope: './' }) } catch (e) { console.warn('SW', e); return null }
}

/** Ask permission, get an FCM token and save it with the user's schedule. */
export async function enableNotifications(st, profile) {
  if (DEMO) return { ok: false, msg: 'Notifications are not available in demo mode. Connect Firebase first (see README).' }
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    return { ok: false, msg: isIOS() ? 'On iPhone, add the app to your Home Screen from Safari (Share → Add to Home Screen) and open it from there.' : 'This browser does not support notifications. Please use Chrome.' }
  }
  if (isIOS() && !isStandalone()) return { ok: false, msg: 'On iPhone, add the app to your Home Screen from Safari (Share → Add to Home Screen) and open it from there.' }
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return { ok: false, msg: 'Permission was denied. Allow notifications for this site in your browser settings.' }
  const reg = await registerSW()
  const { getMessaging, getToken, isSupported } = await import('firebase/messaging')
  if (!(await isSupported())) return { ok: false, msg: 'Push messaging is not supported in this browser.' }
  const messaging = getMessaging(st.app)
  const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg })
  if (!token) return { ok: false, msg: 'Could not register this device. Please try again shortly.' }
  const snoozeKey = profile.snoozeKey || crypto.getRandomValues(new Uint32Array(4)).join('')
  await st.saveToken(token, { notify: true, tzOffset: -new Date().getTimezoneOffset(), snoozeKey })
  return { ok: true, msg: 'Reminders are on for this device.', snoozeKey }
}

export async function disableNotifications(st) {
  await st.saveProfile({ notify: false })
  try { await st.removeTokens?.() } catch {}
}

/** Ask the worker to send a test notification right now. */
export async function testNotification(uid, snoozeKey) {
  if (!WORKER_URL || WORKER_URL.startsWith('PASTE')) return 'The reminder service URL is not set in config.js yet (README, step 6).'
  try {
    const r = await fetch(`${WORKER_URL}/test?u=${encodeURIComponent(uid)}&k=${encodeURIComponent(snoozeKey || '')}`)
    return r.ok ? 'Test sent. It should arrive within 20 seconds.' : `The reminder service refused the request (${r.status}).`
  } catch { return 'Could not reach the reminder service. Check the URL.' }
}

/**
 * Keeps one notification in the phone's notification panel for each running timer.
 * Browsers cannot show a live ticking counter, so it shows the start time; Android also shows
 * how long ago it was posted. Each timer is announced once per device, so swiping it away is respected.
 */
export async function syncTimerNotes(timers, labelOf) {
  if (!('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted') return
  const reg = await navigator.serviceWorker.getRegistration()
  if (!reg) return
  const ids = new Set(timers.map(t => t.id))
  let seen = []
  try { seen = JSON.parse(localStorage.getItem('bk-timer-notes') || '[]') } catch {}
  for (const n of await reg.getNotifications()) if (n.data?.timer && !ids.has(n.data.timer)) n.close()
  for (const t of timers) {
    if (seen.includes(t.id)) continue
    const lost = t.kind === 'lost'
    const at = new Date(t.start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    await reg.showNotification(lost ? '⏱ Time is being lost' : `⏱ ${labelOf(t)} timer running`, {
      body: `Started at ${at}. Tap to stop it and save the time.`,
      icon: './icon-192.png', badge: './icon-192.png',
      tag: 'timer-' + t.id, requireInteraction: true, silent: true, timestamp: t.start,
      data: { timer: t.id }, actions: [{ action: 'stop', title: 'Stop' }],
    })
    seen.push(t.id)
  }
  try { localStorage.setItem('bk-timer-notes', JSON.stringify(seen.filter(x => ids.has(x)))) } catch {}
}

import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { VAPID_KEY, WORKER_URL } from '../config.js'
import { DEMO } from './demo.js'
import { Capacitor } from '@capacitor/core'

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

export async function registerSW() {
  if (Capacitor.isNativePlatform()) return null // the Android app carries its own files
  if (!('serviceWorker' in navigator)) return null
  try { return await navigator.serviceWorker.register('./sw.js', { scope: './' }) } catch (e) { console.warn('SW', e); return null }
}

/** Ask permission, get an FCM token and save it with the user's schedule. */
export async function enableNotifications(st, profile) {
  if (DEMO) return { ok: false, msg: 'Notifications are not available in demo mode. Connect Firebase first (see README).' }
  if (Capacitor.isNativePlatform()) return { ok: false, msg: 'In the Android app the phone itself reminds you: Profile → Reminders.' }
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
/* Pictures for a timer's notification, drawn from the tag's own icon and colour:
   a white outline for the status bar (Android shows only its shape) and a coloured circle for the card. */
const art = {}
export async function artFor(a) {
  const key = (a?.icon || 'Tag') + (a?.color || '')
  if (art[key]) return art[key]
  try {
    const { ICONS } = await import('../components/icons.jsx')
    const C = ICONS[a?.icon] || ICONS.Tag
    const svg = c => {
      const box = document.createElement('div'), root = createRoot(box)
      flushSync(() => root.render(createElement(C, { size: 96, color: c, strokeWidth: 2.4 })))
      const text = new XMLSerializer().serializeToString(box.firstChild); root.unmount()
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text)
    }
    const draw = (w, bg) => new Promise(res => {
      const img = new Image()
      img.onload = () => {
        const cv = document.createElement('canvas'); cv.width = cv.height = w; const x = cv.getContext('2d')
        if (bg) { x.fillStyle = bg; x.beginPath(); x.arc(w / 2, w / 2, w / 2, 0, 7); x.fill() }
        const p = bg ? w * 0.22 : w * 0.06; x.drawImage(img, p, p, w - 2 * p, w - 2 * p); res(cv.toDataURL('image/png'))
      }
      img.onerror = () => res(null); img.src = svg('#ffffff')
    })
    const [badge, icon] = await Promise.all([draw(96, null), draw(192, a?.color || '#1b2a6b')])
    return (art[key] = { badge: badge || './badge-96.png', icon: icon || './icon-192.png' })
  } catch { return { badge: './badge-96.png', icon: './icon-192.png' } }
}

/**
 * One notification per running timer, with the tag's icon in the status bar. It stays until the
 * timer is stopped: if it is swiped away, it comes back (the service worker shows it again).
 * `actOf(t)` gives { label, icon, color } for a timer.
 */
export async function syncTimerNotes(timers, actOf, { enabled = true } = {}) {
  if (!('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted') return
  const reg = await navigator.serviceWorker.getRegistration()
  if (!reg) return
  const ids = new Set(enabled ? timers.map(t => t.id) : [])
  const open = await reg.getNotifications()
  for (const n of open) if (n.data?.timer && !ids.has(n.data.timer)) n.close()
  if (!enabled) return
  const shown = new Set(open.filter(n => n.data?.timer).map(n => n.data.timer))
  for (const t of timers) {
    if (shown.has(t.id)) continue
    const lost = t.kind === 'lost'
    const a = lost ? { label: 'Time lost', icon: 'Hourglass', color: '#e0445a' } : (actOf(t) || {})
    const at = new Date(t.start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    const pic = await artFor(a)
    await reg.showNotification(lost ? 'Time is being lost' : `${a.label || 'Activity'} · running`, {
      body: `Since ${at}. Tap to stop and save the time.`,
      icon: pic.icon, badge: pic.badge,
      tag: 'timer-' + t.id, requireInteraction: true, silent: true, renotify: false, timestamp: t.start,
      data: { timer: t.id, sticky: true, title: lost ? 'Time is being lost' : `${a.label || 'Activity'} · running`, body: `Since ${at}. Tap to stop and save the time.`, icon: pic.icon, badge: pic.badge, start: t.start },
      actions: [{ action: 'stop', title: 'Stop' }],
    })
  }
}

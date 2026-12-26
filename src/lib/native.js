// The Android app (Capacitor). On the website every function here is a no-op or is never called.
// Native code: android/app/src/main/java/app/web/bhakti_khata
import { Capacitor, registerPlugin } from '@capacitor/core'
import { activitiesFor } from './catalog.js'
import { artFor } from './notify.js'
import { translate } from './i18n.js'

export const NATIVE = Capacitor.isNativePlatform()
const N = NATIVE ? registerPlugin('BhaktiNative') : null

const WORDS = {
  en: { lost: 'Time is being lost', since: 'Since {t}', stop: 'Stop', ask: 'What are you doing now?', open: 'Open the app once to begin' },
  hi: { lost: 'समय जा रहा है', since: '{t} से', stop: 'बंद करें', ask: 'अभी क्या कर रहे हैं?', open: 'शुरू करने के लिए एक बार ऐप खोलें' },
  hg: { lost: 'Time ja raha hai', since: '{t} se', stop: 'Band karo', ask: 'Abhi kya kar rahe ho?', open: 'Shuru karne ke liye ek baar app kholo' },
}

const sent = new Set()
/** Tell Android which timers run and which tags the widget offers. False: taps are waiting to be saved first. */
export async function syncNative(profile, lang) {
  if (!N) return true
  const { visible, map } = activitiesFor(profile)
  const recent = (profile.recentNow || []).map(id => map[id]).filter(a => a && visible.includes(a))
  const tags = [...recent, ...visible.filter(a => a.kind !== 'waste' && !recent.includes(a))].slice(0, 6)
  const w = WORDS[lang] || WORDS.en
  const timers = Object.values(profile.timers || {}).map(t => t.kind === 'lost'
    ? { id: t.id, kind: 'lost', act: '', start: t.start, label: w.lost, color: '#e0445a' }
    : { id: t.id, kind: 'now', act: t.act, start: t.start, label: map[t.act]?.label || 'Activity', color: map[t.act]?.color || '#1b2a6b' })
  const icons = {}
  const need = [['_lost', { icon: 'Hourglass', color: '#e0445a' }], ...[...tags, ...timers.map(t => map[t.act]).filter(Boolean)].map(a => [a.id, a])]
  for (const [id, a] of need) {
    if (sent.has(id)) continue
    const { badge } = await artFor(a)
    if (badge?.startsWith('data:')) icons[id] = badge.split(',')[1]
  }
  const r = await N.sync({
    timers, icons, tags: tags.map(a => ({ id: a.id, label: a.label, color: a.color })),
    text: { ...w, lostIdle: translate(lang, 'lost.idle'), lostRunning: w.lost },
    pin: profile.timerPin !== false, notes: profile.timerNotes !== false, ready: true,
  })
  if (!r.waiting) Object.keys(icons).forEach(k => sent.add(k))
  return !r.waiting
}
/** Signed out: nothing of this account stays on the widgets. */
export async function clearNative() {
  if (!N) return
  const { list } = await N.commands()
  if (list.length) await N.ack({ ids: list.map(c => c.cid) })
  await N.sync({ timers: [], tags: [], icons: {}, text: {}, ready: false })
}

/** Runs `f` now, whenever a widget or the notification is tapped, and when the app comes back. */
export function onNativeTaps(f) {
  if (!N) return () => {}
  const h = N.addListener('command', f)
  const v = () => document.visibilityState === 'visible' && f()
  document.addEventListener('visibilitychange', v); f()
  return () => { h.then(x => x.remove()); document.removeEventListener('visibilitychange', v) }
}
export const nativeTaps = async () => (await N.commands()).list
export const nativeSaved = cid => N.ack({ ids: [cid] })

export const askNotifications = async () => (N ? (await N.askNotifications()).granted : false)
export const addWidget = async which => (N ? (await N.addWidget({ which })).ok : false)
export const printPage = name => N.print({ name })

const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1]); r.onerror = rej; r.readAsDataURL(blob) })
/** Android's share sheet: { blob, name, text } */
export const shareNative = async ({ blob, name, text }) => N.share({ text, ...(blob ? { data: await b64(blob), name, mime: blob.type || 'application/octet-stream' } : {}) })

/** Google's own sign-in sheet. Returns an ID token for Firebase, or null if the person closed it. */
export async function googleIdToken(apiKey, authDomain) {
  // Firebase itself says which Google client this project uses, so there is nothing to configure
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=${apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ providerId: 'google.com', continueUri: `https://${authDomain}/__/auth/handler` }) })
  const j = await r.json()
  const clientId = j.authUri && new URL(j.authUri).searchParams.get('client_id')
  if (!clientId) throw new Error(j.error?.message || 'Google sign-in is not set up for this app')
  try { return (await N.googleIdToken({ clientId })).idToken } catch (e) { if (e?.code === 'cancelled') return null; throw e }
}

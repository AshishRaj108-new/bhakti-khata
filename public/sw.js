/* Bhakti Khata service worker: offline app shell + block reminders (FCM web push). */
const CACHE = 'bk-v3'
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './logo.svg']

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}))
  self.skipWaiting()
})
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})

self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return // Firebase, fonts etc. handle themselves
  if (req.mode === 'navigate') {
    // network first, fall back to the cached shell when offline
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); return r }).catch(() => caches.match('./index.html')))
    return
  }
  if (url.pathname.includes('/assets/') || /\.(png|woff2|webmanifest)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)) } return r })))
  }
})

// FCM delivers { data: {...} }. We always show the notification ourselves (works on iOS too).
self.addEventListener('push', e => {
  let p = {}
  try { p = e.data ? e.data.json() : {} } catch { p = { data: { body: e.data && e.data.text() } } }
  const d = p.data || p.notification || {}
  const title = d.title || 'Bhakti Khata'
  const actions = []
  if (d.block !== undefined && d.block !== '') {
    actions.push({ action: 'open', title: 'Log now' })
    if (d.snooze) actions.push({ action: 'snooze', title: 'Snooze 30 min' })
  }
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: './icon-192.png',
    badge: './badge-96.png',
    tag: d.tag || 'bk',
    renotify: true,
    data: d,
    actions,
  }))
})

// A running timer's notification: tapping it (or "Stop") opens the app on the stop screen.
async function openStop(id) {
  const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  for (const c of all) {
    if (c.url.startsWith(self.registration.scope)) { await c.focus(); c.postMessage({ type: 'stopTimer', id }); return }
  }
  await self.clients.openWindow(new URL('./?stop=' + encodeURIComponent(id), self.registration.scope).href)
}

// swiped away while the timer still runs: show it again, quietly (the app closes it when the timer stops)
self.addEventListener('notificationclose', e => {
  const d = e.notification.data || {}
  if (!d.timer || !d.sticky) return
  e.waitUntil(new Promise(r => setTimeout(r, 1200)).then(() => self.registration.showNotification(d.title || 'Timer running', {
    body: d.body || '', icon: d.icon || './icon-192.png', badge: d.badge || './badge-96.png', tag: e.notification.tag,
    requireInteraction: true, silent: true, timestamp: d.start, data: d, actions: [{ action: 'stop', title: 'Stop' }],
  })))
})

self.addEventListener('notificationclick', e => {
  const d = e.notification.data || {}
  // the timer's notification stays until the timer is stopped in the app
  if (d.timer) { e.waitUntil(openStop(d.timer)); return }
  e.notification.close()
  if (e.action === 'snooze' && d.snooze) {
    e.waitUntil(fetch(d.snooze, { mode: 'no-cors' }).catch(() => {}))
    return
  }
  const intent = {}
  if (d.block !== undefined && d.block !== '') intent.block = Number(d.block)
  if (d.date) intent.date = d.date
  const qs = new URLSearchParams(Object.entries(intent).map(([k, v]) => [k, String(v)])).toString()
  const target = new URL('./' + (qs ? '?' + qs : '') + (d.route ? '#/' + d.route : ''), self.registration.scope).href
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope)) {
        await c.focus()
        c.postMessage({ type: 'open', intent })
        if (d.route) c.navigate(target).catch(() => {})
        return
      }
    }
    await self.clients.openWindow(target)
  })())
})

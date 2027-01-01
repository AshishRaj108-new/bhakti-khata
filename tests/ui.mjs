// The real screens in a real browser, with sample data, no account and no internet.
//   npm run build && npm i --no-save playwright && npx playwright install chromium && npm run test:ui
// BK_CHROME=/path/to/chrome uses a browser that is already there. BK_SHOTS=folder also saves pictures.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

process.env.TZ = 'Asia/Kolkata'
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dist = path.join(root, 'dist')
const { chromium } = await import('playwright').catch(() => { console.error('First: npm i --no-save playwright && npx playwright install chromium'); process.exit(2) })
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error('First: npm run build'); process.exit(2) }

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', mp3: 'audio/mpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json' }
const server = http.createServer((q, r) => {
  const f = path.join(dist, path.normalize(decodeURIComponent(q.url.split(/[?#]/)[0]))), file = f.endsWith(path.sep) ? f + 'index.html' : f
  if (!file.startsWith(dist) || !fs.existsSync(file)) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'Content-Type': TYPES[file.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(r)
}).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const U = `http://127.0.0.1:${server.address().port}/`
const VERSION = fs.readFileSync(path.join(root, 'src/lib/version.js'), 'utf8').match(/APP_VERSION = '([^']+)'/)[1]
const shots = process.env.BK_SHOTS

/** 45 days of sample logs for a person called Test. */
const seed = ([lang, version, days]) => {
  const pad = n => String(n).padStart(2, '0'), put = (k, v) => localStorage.setItem('bk:' + k, JSON.stringify(v))
  localStorage.setItem('bk-demo', '1'); put('signed', true)
  put('profile', { onboarded: true, seeded: true, name: 'Test', wake: '04:00', bed: '23:30', roundsTarget: 16, guideSeen: true, seenVersion: version, lang })
  for (let k = 1; k <= days; k++) {
    const d = new Date(); d.setDate(d.getDate() - k)
    const id = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    put('day:' + id, { date: id, wakeAt: `04:${pad(k % 50)}`, japa: { rounds: 10 + (k % 8), doneAt: '08:30', quality: ['dhyaan'] }, entries: [{ id: 'a', act: 'japa', start: 300, end: 400 }, { id: 'b', act: 'pathan', start: 560, end: 590 }], gaya: [{ t: 'phone', min: 30 }], lectures: [{ speaker: 'Śrīla Prabhupāda', title: 'x', min: 30 }] })
  }
}
/** Stands in for Android, with the same rules as Timers.java and BhaktiNativePlugin.java. */
const android = () => {
  const get = k => JSON.parse(localStorage.getItem('x:' + k) || '[]'), put = (k, v) => localStorage.setItem('x:' + k, JSON.stringify(v)), cbs = []
  window.__log = []; window.__usage = false
  const M = {
    remind: o => { window.__rem = o.list }, testReminder: () => {}, opened: () => { const r = window.__opened; window.__opened = null; return r ? { reminder: r } : {} },
    info: () => ({ app: 'app.web.bhakti_khata.beta', notifications: true, usage: window.__usage, widgets: window.__widgets || 0 }), openSettings: o => { window.__log.push('settings:' + o.which); window.__usage = true },
    screenTime: () => (window.__usage ? { allowed: true, total: 95, apps: [{ name: 'YouTube', min: 60 }] } : { allowed: false }), listen: () => ({ text: '5 se 7 japa' }),
    sync: o => { if (get('queue').length) return { waiting: true }; window.__tags = o.tags.map(t => t.label); window.__icons = { ...window.__icons, ...o.icons }; put('timers', o.timers); return { waiting: false } }, commands: () => ({ list: get('queue') }),
    ack: o => put('queue', get('queue').filter(c => !o.ids.includes(c.cid))), askNotifications: () => ({ granted: true }), addWidget: () => { window.__log.push('widget'); return { ok: true } }, addTile: o => { window.__log.push('tile:' + o.which); return { result: 'added' } },
    share: o => { window.__log.push('share:' + o.name) }, print: () => {},
  }
  window.androidBridge = { postMessage() {} }
  window.Capacitor = { Plugins: {}, PluginHeaders: [{ name: 'BhaktiNative', methods: [...Object.keys(M).map(name => ({ name, rtype: 'promise' })), { name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'promise' }] }], nativePromise: async (p, m, o) => (M[m] ? M[m](o || {}) || {} : {}), nativeCallback: (p, m, o, f) => { cbs.push(f); return 'c' + cbs.length } }
  window.__tap = (cmd, ago = 0) => {
    const at = Date.now() - ago * 60000; let T = get('timers')
    if (cmd.type === 'start') { cmd.id = 'n' + Math.random().toString(36).slice(2); T = T.filter(t => cmd.kind === 'lost' || t.kind === 'lost').concat({ id: cmd.id, kind: cmd.kind, act: cmd.act || '', start: at }) }
    else { const t = T.find(x => (x.kind === 'lost') === (cmd.kind === 'lost')); cmd.id = t.id; T = T.filter(x => x !== t) }
    put('timers', T); put('queue', [...get('queue'), { ...cmd, at, cid: Math.random().toString(36) }]); cbs.forEach(f => f({}))
  }
}
/** Listens to the sound that really leaves the page. */
const ear = () => {
  const C = window.AudioContext; let last = null
  window.AudioContext = class extends C { constructor() { super(); const a = this.createAnalyser(); a.fftSize = 8192; a.connect(this.destination); Object.defineProperty(this, 'destination', { get: () => a }); last = [this, a] } }
  window.__loud = () => { if (!last || last[0].state === 'closed') return -1; const b = new Float32Array(8192); last[1].getFloatTimeDomainData(b); return Math.sqrt(b.reduce((s, x) => s + x * x, 0) / 8192) }
}

const browser = await chromium.launch(process.env.BK_CHROME ? { executablePath: process.env.BK_CHROME } : {})
let done = 0
async function test(name, { lang = 'hg', days = 45, scripts = [] }, run) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, locale: 'en-IN', timezoneId: 'Asia/Kolkata' })
  await ctx.route(u => u.hostname !== '127.0.0.1', r => r.abort()) // nothing leaves this computer
  for (const s of scripts) await ctx.addInitScript(s)
  const page = await ctx.newPage(), errors = []; page.setDefaultTimeout(8000)
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text()) && errors.push(m.text()))
  const w = ms => page.waitForTimeout(ms), go = async h => { await page.goto(U + '#/' + h); await page.reload(); await w(1300) }
  const button = (n, exact) => page.getByRole('button', { name: n, exact })
  try {
    await page.goto(U); await page.evaluate(seed, [lang, VERSION, days]); await go('')
    await run({ page, w, go, button, dialog: page.locator('[role=dialog]') })
    assert.deepEqual(errors, [], 'errors on the page')
    done++; console.log('✓ ' + name)
  } catch (e) {
    if (shots) await page.screenshot({ path: path.join(shots, 'failed.png') }).catch(() => {})
    console.error(`✗ ${name}\n  ${e.stack}`); await browser.close(); server.close(); process.exit(1)
  }
  await ctx.close()
}
const entries = p => p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('bk:day:')).flatMap(k => (JSON.parse(localStorage[k]).entries || []).filter(e => !['a', 'b'].includes(e.id)).map(e => [e.act, e.end - e.start])))
const running = p => p.evaluate(() => Object.values(JSON.parse(localStorage['bk:profile']).timers || {}).map(t => t.kind))

for (const lang of ['en', 'hi', 'hg']) await test(`every page opens in ${lang}`, { lang }, async ({ page, go }) => {
  for (const h of ['', 'analysis', 'history', 'settings', 'settings/reminders', 'settings/reports', 'settings/tags', 'settings/account', 'settings/help']) {
    await go(h); assert.ok((await page.locator('main').innerText()).length > 60, h + ' is empty')
    if (shots) await page.screenshot({ path: path.join(shots, `${lang}-${h.replace('/', '-') || 'today'}.png`) })
  }
})
await test('no song-like card and no media element on the page', {}, async ({ page, button, w }) => {
  await page.locator('[data-tour=now]').getByRole('button', { name: 'Japa' }).click(); await w(1000)
  assert.deepEqual(await page.evaluate(() => [navigator.mediaSession.metadata, document.querySelectorAll('audio,video').length]), [null, 0]); void button
})
await test('month story: pages, hold, back, share, music', { scripts: [ear] }, async ({ page, w, go, button }) => {
  await go('settings/reports'); const story = page.locator('[aria-label=Story]'), bars = () => page.evaluate(() => [...document.querySelectorAll('[aria-label=Story] .origin-left')].map(e => +(e.style.transform.match(/[\d.]+/) || [0])[0]))
  await button(/ki story/).first().click(); await w(3500)
  assert.ok(await page.evaluate(() => window.__loud()) > 0.01, 'the music is not heard')
  await button('Music').click(); await w(800); assert.ok(await page.evaluate(() => window.__loud()) < 0.001, 'the music did not stop')
  await page.mouse.move(200, 500); await page.mouse.down(); await w(300); const a = await bars(); await w(1000); assert.deepEqual(await bars(), a, 'holding must pause'); await page.mouse.up()
  const [file] = await Promise.all([page.waitForEvent('download'), button('Yeh page share karo').click()]); assert.match(file.suggestedFilename(), /cover\.png$/)
  for (let i = 0; i < 12; i++) { await page.mouse.click(330, 400); await w(60) }
  await page.mouse.click(40, 400); await w(400); assert.equal(await button('Yeh page share karo').count(), 0, 'the time-lost page must not be shareable')
  await page.goBack(); await w(600); assert.equal(await story.count(), 0); assert.match(page.url(), /settings\/reports/)
})
await test('Android: taps on widgets are saved once, also when the app was closed', { days: 0, scripts: [android] }, async ({ page, w }) => {
  const at = new Date(); at.setHours(10, 30, 5, 0); await page.clock.install({ time: at }); await page.goto(U); await w(1300) // far from the half minute, where rounding makes 21 of 20
  await page.evaluate(() => { window.__tap({ type: 'start', kind: 'now', act: 'japa' }, 20) }); await w(1200); assert.deepEqual(await running(page), ['now'])
  await page.goto(U + 'privacy.html'); await page.evaluate(() => window.__tap({ type: 'stop', kind: 'now' })) // the app is closed
  await page.goto(U); await w(2200); assert.deepEqual(await entries(page), [['japa', 20]]); assert.deepEqual(await running(page), [])
  await page.keyboard.press('Escape'); await w(500)
  await page.evaluate(() => { window.__tap({ type: 'start', kind: 'now', act: 'seva' }, 9); window.__tap({ type: 'cancel', kind: 'now' }) }); await w(1500); assert.deepEqual(await entries(page), [['japa', 20]], 'a discarded timer must leave nothing')
})
await test('Android: up at 4, japa from the widget, the buttons forgotten', { days: 0, scripts: [android] }, async ({ page, w, go, button, dialog }) => {
  const at = new Date(); at.setHours(7, 5, 0, 0); await page.clock.install({ time: at }); await go('')
  const pad = n => String(n).padStart(2, '0'), id = `bk:day:${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`, day = () => page.evaluate(k => JSON.parse(localStorage[k] || '{}'), id)
  await button('Abhi uth gaya').waitFor(); await button('Pehle utha tha').waitFor()
  await page.evaluate(() => { window.__tap({ type: 'start', kind: 'now', act: 'japa' }, 125) }); await w(700)
  assert.equal(await button('Abhi uth gaya').count(), 0, 'after a first activity "now" would be wrong')
  await page.evaluate(() => window.__tap({ type: 'stop', kind: 'now' }, 5)); await w(900); await page.keyboard.press('Escape'); await w(500)
  await button(/Aaj kab uthe the/).click(); await w(600); assert.equal(await dialog.getByLabel('Subah kab uthe').inputValue(), '04:00')
  if (shots) await page.screenshot({ path: path.join(shots, 'sleep.png') })
  await dialog.getByLabel('Subah kab uthe').fill('09:00'); await dialog.getByRole('button', { name: 'Save karo' }).click(); assert.match(await dialog.innerText(), /abhi aaya nahi/); assert.match(await dialog.innerText(), /5 am se kuch likha/)
  await dialog.getByLabel('Subah kab uthe').fill('04:00'); await dialog.getByLabel('Pichhli raat kab soye').fill('21:40'); await dialog.getByRole('button', { name: 'Save karo' }).click(); await w(700)
  const d = await day(); assert.equal(d.wakeAt, '04:00'); assert.equal(d.sleptAt, '21:40'); assert.deepEqual(d.entries.map(e => [e.act, e.start, e.end]), [['japa', 300, 420]])
  assert.match(await page.locator('[data-tour=summary]').innerText(), /2h/); assert.match(await page.locator('[data-tour=blocks]').innerText(), /4 am – 8 am/)
  if (shots) await page.screenshot({ path: path.join(shots, 'sleep-after.png') })
})
await test('nothing moves or ticks when nobody looks', { days: 0 }, async ({ page, button, w }) => {
  const moving = () => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect.getTiming().iterations === Infinity).length)
  assert.ok(await moving() > 5, 'the background should move at first')
  await page.locator('[data-tour=now]').getByRole('button', { name: 'Japa' }).click(); await w(1500)
  assert.equal(await moving(), 0, 'while a timer runs the background rests')
  const time = () => page.locator('[data-tour=now] .tabular-nums').innerText(), a = await time(); await w(1300); const b = await time(); assert.notEqual(a, b, 'the clock must tick')
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }); await w(300)
  const c = await time(); await w(2300); assert.equal(await time(), c, 'out of sight it must not tick')
  await page.evaluate(() => { delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')) }); await w(200); assert.notEqual(await time(), c, 'back in sight it is right at once')
  void button
})
await test('Android: screen time is read only after a yes, and stops at a no', { days: 0, scripts: [android] }, async ({ page, w, go, button, dialog }) => {
  const saved = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('bk:day:') && JSON.parse(localStorage[k]).screen).length), look = () => page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
  await page.evaluate(() => { window.__usage = true }); await look(); await w(900); assert.equal(await saved(), 0)
  await go('settings/reminders'); await button(/^Screen time apne aap/).click(); await w(700); assert.deepEqual(await page.evaluate(() => window.__log), [], 'settings opened before the explanation')
  await dialog.getByRole('button', { name: 'Haan, chalu karo' }).click(); await w(600); await look(); await w(1000); assert.equal(await saved(), 2)
  await button(/^Screen time apne aap/).click(); await w(700); await dialog.getByRole('button', { name: 'Band karo' }).click(); await w(500); assert.equal(await page.evaluate(() => localStorage.getItem('bk-screen-ok')), null)
})
await test('Android: the widget offers every tag of the app, the last used first', { days: 0, scripts: [android] }, async ({ page, w }) => {
  const inApp = () => page.locator('[data-tour=now] .no-scrollbar button').allInnerTexts(), sent = () => page.evaluate(() => window.__tags)
  assert.ok((await sent()).length > 15); assert.deepEqual(await sent(), await inApp())
  await page.locator('[data-tour=now]').getByRole('button', { name: 'Rest' }).click(); await w(900)
  assert.equal((await sent())[0], 'Rest'); assert.deepEqual(await sent(), await inApp())
})
await test('Android: the start does nothing twice: pictures and calendar are kept', { days: 0, scripts: [android, () => { const W = window.Worker; window.__sums = 0; window.Worker = class extends W { constructor(...a) { super(...a); window.__sums++ } } }] }, async ({ page, w, go }) => {
  const state = () => page.evaluate(() => [window.__sums, Object.keys(window.__icons || {}).length, JSON.parse(localStorage.getItem('bk:vcal:v2') || '{}').id])
  await w(4000); await page.evaluate(() => { const p = JSON.parse(localStorage['bk:profile']); p.location = { name: 'Mumbai', lat: 19.076, lon: 72.8777, tz: 'Asia/Kolkata' }; localStorage['bk:profile'] = JSON.stringify(p); localStorage.removeItem('bk-icons') })
  await go(''); await w(6000); const [sums, icons, id] = await state(); assert.equal(sums, 1, 'one calculation, for the own city'); assert.match(id, /^19\.076,/); assert.ok(icons > 15)
  assert.ok(await page.evaluate(() => Object.values(window.__icons).every(x => x.length > 300)), 'the pictures must not be empty')
  await go(''); await w(3000); const again = await state(); assert.equal(again[0], 0, 'kept from before'); assert.equal(again[1], 0, 'Android has the pictures')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage['bk:profile']).ekadashi.length > 30), true)
})
await test('Android: a new person is offered the widget, until it is placed or closed', { days: 0, scripts: [android] }, async ({ page, w, go }) => {
  const card = page.locator('[data-tour=tools]')
  await card.getByRole('button', { name: 'Widget lagao' }).click(); await card.getByRole('button', { name: 'Panel button' }).click(); await w(300)
  if (shots) await page.screenshot({ path: path.join(shots, 'tools.png') })
  assert.deepEqual(await page.evaluate(() => window.__log), ['widget', 'tile:now'])
  await page.evaluate(() => { window.__widgets = 1; document.dispatchEvent(new Event('visibilitychange')) }); await w(300); assert.equal(await card.count(), 0)
  await go(''); await card.getByRole('button', { name: 'Close' }).click(); await go(''); assert.equal(await card.count(), 0)
})
await test('Android: reminders are planned, and switched off', { days: 0, scripts: [android] }, async ({ page, w, go }) => {
  await go('settings/reminders'); const count = () => page.evaluate(() => window.__rem.length), sw = page.getByRole('switch', { name: 'Block reminders' })
  assert.ok(await count() > 20); await sw.click(); await w(500); assert.equal(await count(), 0); await sw.click(); await w(500); assert.ok(await count() > 20)
})
await browser.close(); server.close(); console.log(`screens: ${done} tests passed ✓`)

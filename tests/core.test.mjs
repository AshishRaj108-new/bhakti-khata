// The logic everything else stands on, tested without a browser: node tests/core.test.mjs
process.env.TZ = 'Asia/Kolkata' // the same clock on every computer
import assert from 'node:assert/strict'
import { dayBlocks, placeMinutes, addEntry, carve, freeParts, overlaps, trimTyped } from '../src/lib/ledger.js'
import { parseFill, applyFill } from '../src/lib/aifill.js'
import { applyTaps, switchNow, stopTimer, setLostReason } from '../src/lib/timers.js'
import { planReminders } from '../src/lib/reminders.js'
import { analyze } from '../src/lib/analysis.js'
import { buildStory, storyMonth } from '../src/lib/story.js'
import { CITIES } from '../src/lib/vcal.js'
import { computeEvents } from '../src/lib/vcalc.js'
import { dayCache } from '../src/lib/daycache.js'
import { withSleep, saveNight, firstActivity } from '../src/lib/sleep.js'
import { blocksFor as appBlocks, logicalNow } from '../src/lib/time.js'
import { blocksFor as serverBlocks, planForUser } from '../worker/src/logic.js'

const user = { wake: '04:00', bed: '21:30', tzOffset: 330 }
let n = 0
const test = async (name, f) => { try { await f(); n++ } catch (e) { console.error(`✗ ${name}\n  ${e.stack}`); process.exit(1) } }
let seed = 42; const R = k => { seed = (seed * 16807) % 2147483647; return seed % k } // the same "random" days every time
const acts = ['japa', 'padhai', 'phone', 'seva', 'khali'], pick = a => a[R(a.length)]

await test('one moment is never counted twice, whatever is logged in whatever order', () => {
  for (let run = 0; run < 1500; run++) {
    let d = run % 2 ? { bedAt: '21:30' } : {}
    for (let step = 0; step < 25; step++) {
      const op = R(4), s = 240 + R(1050), len = 5 + R(180)
      if (op === 0) d = { ...d, blocks: placeMinutes(d, user, R(5), pick(acts), 5 + R(200)) }
      if (op === 1) for (const [a, b] of freeParts(d, s, s + len)) { const r = addEntry(d, { act: pick(acts), start: a, end: b, src: 'timer' }, user); if (r.day) d = r.day }
      if (op === 2) { d = carve(d, s, s + len); const r = addEntry(d, { act: 'phone', start: s, end: s + len, src: 'gaya' }, user); if (r.day) d = r.day }
      if (op === 3) d = applyFill(d, [{ act: pick(acts), start: s, end: s + len }], user).day
    }
    for (const e of d.entries || []) assert.equal(overlaps(d, e.start, e.end, e.id).length, 0)
    const bl = dayBlocks(d, user)
    for (const b of bl) assert.ok(b.total <= b.len || (b.i === 4 && b.end >= bl[0].start + 1440), `block ${b.i} holds ${b.total} of ${b.len}`)
  }
})
await test('an entry over another one is refused, and touching ones are not', () => {
  const day = { entries: [{ id: 'x', act: 'japa', start: 300, end: 360 }] }
  const r = addEntry(day, { act: 'phone', start: 330, end: 400 }, user)
  assert.equal(r.day, undefined); assert.equal(r.conflict[0].id, 'x')
  assert.equal(addEntry(day, { act: 'phone', start: 360, end: 400 }, user).day.entries.length, 2)
  assert.ok(addEntry(day, { act: 'phone', start: 400, end: 400 }, user).error)
})
await test('typed minutes give way when the day is closed with Good night', () => {
  let d = { blocks: placeMinutes({}, user, 1, 'padhai', 240) }
  d = addEntry(d, { act: 'padhai', start: 540, end: 600, src: 'timer' }, user).day
  assert.equal(dayBlocks(d, user)[1].total, 240)
  const z = trimTyped({ blocks: { 4: { acts: { phone: 400 } } }, bedAt: '21:30' }, user)
  assert.ok(dayBlocks(z, user)[4].total <= dayBlocks(z, user)[4].len)
})
await test('the AI answer is read safely', () => {
  const raw = '```json\n{"entries":[{"act":"japa","start":"04:30","end":"06:30"},{"act":"bogus","start":"07:00","end":"08:00"},{"act":"phone","start":"23:30","end":"00:30"}]}\n```'
  const r = parseFill(raw, user, [{ id: 'japa' }, { id: 'phone' }])
  assert.equal(r.length, 2); assert.equal(r[1].end - r[1].start, 60)
  const a = applyFill({ entries: [{ id: 'x', act: 'japa', start: 300, end: 330 }] }, r, user)
  assert.equal(a.added, 150); assert.equal(a.skipped, 30)
})

/* a small account kept in memory */
const account = () => {
  const days = {}, box = { profile: { ...user, timers: {} } }
  return { days, box, st: { getDay: async d => days[d] || null, saveDay: async (d, v) => { days[d] = structuredClone(v) } }, save: async p => { box.profile = { ...box.profile, ...p } } }
}
const at = (h, m = 0) => new Date(2026, 11, 20, h, m).getTime(), DAY = '2026-12-20'
await test('one activity clock at a time, and switching saves the earlier one', async () => {
  const a = account()
  await switchNow(a.st, a.save, a.box.profile, 'japa', { at: at(5) })
  await switchNow(a.st, a.save, a.box.profile, 'pathan', { at: at(6) })
  assert.deepEqual(Object.values(a.box.profile.timers).map(t => t.act), ['pathan'])
  assert.deepEqual(a.days[DAY].entries.map(e => [e.act, e.start, e.end]), [['japa', 300, 360]])
})
await test('taps on the widgets are saved once, in order, at the time they were made', async () => {
  const a = account()
  let q = [{ cid: '1', type: 'start', kind: 'now', act: 'japa', id: 't1', at: at(5) }, { cid: '2', type: 'start', kind: 'lost', id: 't2', at: at(5, 20) }, { cid: '3', type: 'stop', kind: 'lost', id: 't2', at: at(5, 30) }, { cid: '4', type: 'stop', kind: 'now', id: 't1', at: at(6) }, { cid: '5', type: 'start', kind: 'now', act: 'seva', id: 't3', at: at(7) }, { cid: '6', type: 'cancel', kind: 'now', id: 't3', at: at(8) }]
  const io = { list: async () => [...q], saved: async cid => { q = q.filter(c => c.cid !== cid) } }
  const r = await applyTaps(a.st, a.save, a.box.profile, io)
  assert.equal(r.n, 6); assert.equal(q.length, 0); assert.deepEqual(a.box.profile.timers, {})
  assert.deepEqual(a.days[DAY].entries.map(e => [e.act, e.start, e.end]), [['japa', 300, 320], ['khali', 320, 330], ['japa', 330, 360]]) // the discarded one left nothing
  assert.equal(a.days[DAY].gaya.length, 1)
  await setLostReason(a.st, a.box.profile, r.lost, 'phone')
  assert.equal(a.days[DAY].gaya[0].t, 'phone'); assert.equal(a.days[DAY].entries[1].act, 'phone')
})
await test('stopping the same timer twice adds nothing', async () => {
  const a = account(); a.box.profile.timers = { x: { id: 'x', kind: 'lost', act: null, start: at(9), date: DAY } }
  const p = a.box.profile
  await stopTimer(a.st, a.save, p, 'x', { endMs: at(9, 15) }); await stopTimer(a.st, a.save, p, 'x', { endMs: at(9, 15) })
  assert.equal(a.days[DAY].gaya.length, 1); assert.equal(a.days[DAY].entries.length, 1)
})

await test('up at 4, japa from the widget, “I’m up” pressed only at 7: nothing is lost', () => {
  const japa = d => dayBlocks(d, user).reduce((s, b) => s + (b.acts.japa || 0), 0)
  const day = { wakeAt: '07:00', entries: [{ id: 'j', act: 'japa', start: 300, end: 420 }] }
  assert.equal(dayBlocks(day, user)[0].start, 300); assert.equal(japa(day), 120)
  assert.equal(analyze({ [DAY]: day }, [DAY], user).perDay[0].wake, 300)
  const right = withSleep(day, user, { wakeAt: '04:00' }) // the real time, given later
  assert.equal(dayBlocks(right, user)[0].start, 240); assert.equal(japa(right), 120)
  // no button at all: an activity before the usual time begins the day, a later one leaves the usual time
  assert.equal(dayBlocks({ entries: [{ id: 'j', act: 'japa', start: 200, end: 230 }] }, user)[0].start, 200)
  assert.equal(dayBlocks({ entries: [{ id: 'j', act: 'japa', start: 300, end: 330 }] }, user)[0].start, 240)
  assert.equal(dayBlocks({ wakeAt: '04:00', entries: [{ id: 'n', act: 'neend', start: 200, end: 240 }] }, user)[0].start, 240) // sleeping is not being up
  assert.equal(firstActivity(null, { timers: { t: { id: 't', start: at(5), date: DAY } } }, DAY), 300)
})
await test('Good night, forgotten or too early', async () => {
  const late = { bedAt: '21:30', entries: [{ id: 'j', act: 'japa', start: 1305, end: 1340 }] }
  assert.equal(dayBlocks(late, user)[4].end, 1340); assert.equal(dayBlocks(late, user)[4].acts.japa, 35)
  const forgotten = { bedAt: '21:30', entries: [{ id: 'j', act: 'japa', start: 1260, end: 1700 }] } // a timer left running overnight
  assert.equal(dayBlocks(forgotten, user)[4].end, 1290)
  const a = account(); a.days['2026-12-19'] = { japa: { rounds: 16 } }
  await saveNight(a.st, user, DAY, { sleptAt: '22:10' }); assert.equal(a.days['2026-12-19'].bedAt, '22:10'); assert.equal(a.days['2026-12-19'].japa.rounds, 16)
  await saveNight(a.st, user, DAY, { bedAt: '21:45' }); assert.equal(a.days['2026-12-21'].sleptAt, '21:45')
  await saveNight(a.st, user, '2026-12-10', { sleptAt: '22:00' }); assert.equal(a.days['2026-12-09'], undefined) // no empty day is made
})

/* the same rule is written twice, for the phone and for the server: they must stay the same */
await test('blocks are the same in the app and on the server', () => {
  for (const u of [user, { wake: '06:30', bed: '23:00' }, { wake: '02:15', bed: '00:30' }, {}]) for (const day of [null, { wakeAt: '05:10' }, { wakeAt: '04:40', bedAt: '22:15' }, { wakeAt: '07:00', entries: [{ act: 'japa', start: 300, end: 420 }] }, { bedAt: '21:30', entries: [{ act: 'japa', start: 1305, end: 1340 }, { act: 'neend', start: 1400, end: 1500 }] }])
    assert.deepEqual(appBlocks(u, day).map(b => [b.start, b.end]), serverBlocks(u, day).map(b => [b.start, b.end]))
})
await test('reminders fall at the same moments on the phone and from the server', () => {
  const u = { ...user, ekadashi: ['2026-12-28'], timers: { a: { kind: 'now' } } }, now = Date.parse('2026-12-26T05:00:00+05:30'), end = now + 3.5 * 864e5
  const mine = planReminders(u, null, 'en', { now: new Date(now), days: 5 }).filter(r => r.at < end).map(r => `${r.at} ${r.kind || (r.route ? 'ekadashi' : 'block' + r.block)}`).sort()
  const seen = {}, theirs = []
  for (let t = now; t < end; t += 60000) for (const x of planForUser({ ...u, notified: seen }, t).due) { seen[x.key] = true; theirs.push(`${t} ${x.kind === 'block' ? 'block' + x.block : x.kind}`) }
  assert.deepEqual(mine, theirs.sort())
})
await test('1 am still belongs to yesterday', () => assert.equal(logicalNow(user, new Date(2026, 11, 11, 1)).date, '2026-12-10'))
await test('Ekādaśīs match the published calendar', () => {
  // ISKCON Bengaluru, 2025: Mokṣadā on 1 December, Saphalā on 15 December
  const { events } = computeEvents('2025-11-20', '2025-12-20', CITIES.find(c => c.name === 'Bengaluru'))
  const ek = Object.entries(events).flatMap(([d, e]) => e.filter(x => x.type === 'ekadashi').map(x => `${d} ${x.name}`)).sort()
  assert.deepEqual(ek, ['2025-12-01 Mokṣadā Ekādaśī', '2025-12-15 Saphalā Ekādaśī'])
})
await test('all days are read from the server once, and stay right after a save', async () => {
  let reads = 0, sure = true; const c = dayCache(async () => { reads++; return { days: { a: { v: 1 }, b: { v: 1 } }, sure } })
  assert.equal((await c.get('me')).a.v, 1); c.put('me', 'a', { v: 2 }); c.put('me', 'b', null); c.put('someone', 'a', { v: 9 })
  assert.deepEqual(await c.get('me'), { a: { v: 2 } }); assert.equal(reads, 1)
  ;(await c.get('me')).a = null; assert.equal((await c.get('me')).a.v, 2) // a page cannot spoil it
  await c.get('me', true); assert.equal(reads, 2); await c.get('other'); assert.equal(reads, 3) // a backup and another account read anew
  c.clear(); sure = false; await c.get('me'); await c.get('me'); assert.equal(reads, 5) // without internet nothing is kept
  let bad = true; const e = dayCache(async () => { if (bad) throw new Error('no'); return { days: {}, sure: true } })
  await assert.rejects(e.get('me')); bad = false; assert.deepEqual(await e.get('me'), {})
  const old = dayCache(async () => { reads++; return { days: {}, sure: true } }, -1); reads = 0; await old.get('me'); await old.get('me'); assert.equal(reads, 2)
})
await test('the month story keeps to what was logged', () => {
  const days = {}
  for (let d = 1; d <= 10; d++) days[`2026-12-${String(d).padStart(2, '0')}`] = { wakeAt: '04:10', japa: { rounds: 16 }, entries: [{ id: 'a', act: 'japa', start: 300, end: 400 }], gaya: [{ t: 'phone', min: 30 }] }
  const s = analyze(days, Object.keys(days), user, '2026-12-20'); assert.equal(s.filledDays, 10)
  const story = buildStory(days, '2026-12', user, '2026-12-20', x => x.en, 'en')
  assert.match(story.pages.find(p => p.id === 'japa').say, /^160 rounds.*17,280 times/)
  assert.equal(story.pages.find(p => p.id === 'lost').own, true) // never offered for sharing
  assert.equal(buildStory({}, '2026-12', user, '2026-12-20', x => x.en, 'en').pages[0].id, 'empty')
  assert.equal(storyMonth('2027-01-03'), '2026-12'); assert.equal(storyMonth('2027-01-09'), '2027-01')
})
if (n !== 15) { console.error(`expected 15 tests, ran ${n}`); process.exit(1) }
console.log(`core logic: ${n} tests passed ✓`)

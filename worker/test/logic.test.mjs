import assert from 'node:assert/strict'
import { planForUser, blocksFor, localNow, messageFor, filledSet } from '../src/logic.js'
import { encode, decode } from '../src/codec.js'

// IST user, wake 4:00, bed 21:30
const u = { wake: '04:00', bed: '21:30', tzOffset: 330, ekadashi: ['2026-12-20'] }
const at = (date, hhmm) => Date.parse(`${date}T${hhmm}:00+05:30`)

const bl = blocksFor(u)
assert.deepEqual(bl.map(b => b.remindAt), [480, 720, 960, 1200, 1270])

// 8:05 am -> block 0 due
let p = planForUser(u, at('2026-12-10', '08:05'))
assert.equal(p.date, '2026-12-10'); assert.deepEqual(p.due.map(d => d.key), ['2026-12-10:b0'])
// already notified -> nothing
p = planForUser({ ...u, notified: { '2026-12-10:b0': true } }, at('2026-12-10', '08:05'))
assert.equal(p.due.length, 0)
// 8:20 am -> outside window
assert.equal(planForUser(u, at('2026-12-10', '08:20')).due.length, 0)
// 9:10 pm -> last block (20 min before bed)
assert.deepEqual(planForUser(u, at('2026-12-10', '21:10')).due.map(d => d.block), [4])
// 1 am counts as previous day
assert.equal(localNow(u, at('2026-12-11', '01:00')).date, '2026-12-10')
// Ekadashi at wake+30
assert.deepEqual(planForUser(u, at('2026-12-20', '04:35')).due.map(d => d.kind), ['ekadashi'])
// snooze
p = planForUser({ ...u, snooze: { date: '2026-12-10', block: 1, until: at('2026-12-10', '12:30'), sent: false } }, at('2026-12-10', '12:31'))
assert.deepEqual(p.due.map(d => [d.kind, d.block]), [['snooze', 1]])
// late riser, wake 6:30, bed 23:00 -> blocks shift
const u2 = { wake: '06:30', bed: '23:00', tzOffset: 330 }
assert.deepEqual(planForUser(u2, at('2026-12-10', '10:31')).due.map(d => d.block), [0])
assert.deepEqual(planForUser(u2, at('2026-12-10', '22:40')).due.map(d => d.block), [3])
assert.deepEqual(planForUser(u2, at('2026-12-10', '23:12')).due.map(d => d.block), [4])
// messages mention missed blocks
const m = messageFor({ kind: 'block', block: 2 }, u, filledSet({ blocks: { 0: {} } }))
assert.match(m.body, /1 earlier block/)
// codec round trip
const obj = { a: 1, b: 'x', c: [true, 2.5], d: { e: null } }
assert.deepEqual(decode(encode(obj)), obj)
// per-day wake time moves the blocks
const dayW = { wakeAt: '05:30' }
assert.deepEqual(planForUser(u, at('2026-12-10', '09:31'), dayW).due.map(d => d.block), [0])
assert.equal(planForUser(u, at('2026-12-10', '08:05'), dayW).due.length, 0)
// good night stops block reminders
assert.equal(planForUser(u, at('2026-12-10', '21:10'), { bedAt: '21:00' }).due.length, 0)
// timed entries fill a block
assert.ok(filledSet({ entries: [{ start: 240, end: 400 }] }, u).has(0))
// running timer at bedtime
const ut = { ...u, timers: { a: { kind: 'lost', start: 1 } } }
assert.ok(planForUser(ut, at('2026-12-10', '21:10')).due.some(d => d.kind === 'timer'))
console.log('all worker tests passed ✓')

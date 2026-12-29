// Pure scheduling logic (unit-tested in worker/test). No network here.
export const WINDOW = 15 // cron runs every 15 min

const pad = n => String(n).padStart(2, '0')
export const toMin = s => { if (!s || !String(s).includes(':')) return null; const [h, m] = String(s).split(':').map(Number); return h * 60 + m }
const fmtMin = m => { m = ((m % 1440) + 1440) % 1440; let h = Math.floor(m / 60); const mm = m % 60; const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return mm ? `${h}:${pad(mm)} ${ap}` : `${h} ${ap}` }
const isoUTC = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return isoUTC(d) }

/** Same block layout as the app (src/lib/time.js). */
export function blocksFor(user, day = null) {
  const awake = (day?.entries || []).filter(e => e.act !== 'neend')
  const w = Math.min(toMin(day?.wakeAt) ?? toMin(user.wake || '04:00') ?? 240, ...awake.map(e => e.start))
  let b = toMin(day?.bedAt) ?? toMin(user.bed || '21:30') ?? 1290
  if (b <= w) b += 1440
  if (toMin(day?.bedAt) != null) b = Math.min(w + 1440, Math.max(b, ...awake.filter(e => e.start >= b).map(e => e.end)))
  const lastStart = w + 960
  const lastEnd = Math.max(b, lastStart + 60)
  return [w, w + 240, w + 480, w + 720, lastStart].map((s, i) => {
    const e = i < 4 ? s + 240 : lastEnd
    return { i, start: s, end: e, label: `${fmtMin(s)}–${fmtMin(e)}`, remindAt: i < 4 ? e : e - 20 }
  })
}

/** The user's logical date and minutes-of-day right now (day starts 90 min before wake). */
export function localNow(user, nowMs) {
  const tz = Number.isFinite(Number(user.tzOffset)) ? Number(user.tzOffset) : 330 // default IST
  const t = new Date(nowMs + tz * 60000)
  let date = isoUTC(t)
  let mins = t.getUTCHours() * 60 + t.getUTCMinutes()
  const w = toMin(user.wake || '04:00') ?? 240
  const dayStart = (((w - 90) % 1440) + 1440) % 1440
  if (mins < dayStart) { date = addDays(date, -1); mins += 1440 }
  return { date, mins }
}

/** What is due for this user in the current 15-minute window. */
export function planForUser(user, nowMs, day = null) {
  const { date, mins } = localNow(user, nowMs)
  const notified = user.notified || {}
  const due = []
  const bl = blocksFor(user, day)
  if (day?.bedAt) { /* already said good night: no more block reminders today */ }
  else for (const b of bl) {
    const key = `${date}:b${b.i}`
    if (mins >= b.remindAt && mins < b.remindAt + WINDOW && !notified[key]) due.push({ kind: 'block', block: b.i, key })
  }
  const w = toMin(user.wake || '04:00') ?? 240
  const ekKey = `${date}:ek`
  if ((user.ekadashi || []).includes(date) && mins >= w + 30 && mins < w + 30 + WINDOW && !notified[ekKey]) due.push({ kind: 'ekadashi', key: ekKey })
  // a timer left running at bedtime
  const tmKey = `${date}:tm`
  const last = bl[4]
  const timers = Object.values(user.timers || {})
  if (timers.length && mins >= last.remindAt && mins < last.remindAt + WINDOW && !notified[tmKey]) due.push({ kind: 'timer', key: tmKey, count: timers.length, lost: timers.some(t => t.kind === 'lost') })
  const sz = user.snooze
  if (sz && !sz.sent && Number(sz.until) <= nowMs) due.push({ kind: 'snooze', block: Number(sz.block), date: sz.date || date, key: `${sz.date || date}:s${sz.block}:${sz.until}` })
  return { date, mins, due }
}

const LINES = [
  'Where did these four hours go? Log it in 30 seconds.',
  'Money can be earned back; time cannot. Take a moment to log this block.',
  'Check your books: where did you gain, where did you lose?',
  'Did you lift the anchor, or is the boat still tied? Take a quick look.',
  'Be a miser with your time. Log this block now.',
]

/** Notification text for a due item. filledBlocks: Set of block indices already filled today. */
export function messageFor(item, user, filledBlocks, seed = 0, day = null) {
  const bl = blocksFor(user, day)
  if (item.kind === 'timer') return { title: item.lost ? 'Your time-lost timer is still running' : 'A timer is still running', body: 'Did you forget to stop it? Open the app to stop it and set the real end time before you sleep.', route: '', tag: 'tm' }
  if (item.kind === 'ekadashi') return { title: 'Today is Ekādaśī', body: 'Open your books: review the last fifteen days, find your anchor and set new resolutions.', route: 'analysis', tag: 'ek' }
  const b = bl[item.block]
  const missed = bl.filter(x => x.i < item.block && !filledBlocks.has(x.i)).length
  const extra = missed ? ` (${missed} earlier block${missed > 1 ? 's' : ''} still open)` : ''
  if (item.block === 4) return { title: 'Before you sleep', body: `Log the night block (${b.label}), your japa and a short reflection.${extra}`, block: 4, tag: 'b4' }
  return { title: `${b.label} block ended`, body: LINES[(seed + item.block) % LINES.length] + extra, block: item.block, tag: `b${item.block}` }
}

/** Which blocks are filled: saved in the app, or at least half covered by timed entries. */
export function filledSet(day, user = {}) {
  const set = new Set(Object.keys(day?.blocks || {}).map(Number))
  const bl = blocksFor(user, day)
  for (const b of bl) {
    let cov = 0
    for (const e of day?.entries || []) cov += Math.max(0, Math.min(b.end, e.end) - Math.max(b.start, e.start))
    if (cov >= (b.end - b.start) * 0.5) set.add(b.i)
  }
  return set
}

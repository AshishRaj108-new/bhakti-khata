export const pad = n => String(n).padStart(2, '0')

export const toMin = s => {
  if (!s || typeof s !== 'string' || !s.includes(':')) return null
  const [h, m] = s.split(':').map(Number)
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null
}

export const fromMin = m => {
  m = ((Math.round(m) % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

export const fmtMin = m => {
  if (m == null) return '–'
  m = ((Math.round(m) % 1440) + 1440) % 1440
  let h = Math.floor(m / 60)
  const mm = m % 60
  const ap = h < 12 ? 'am' : 'pm'
  h = h % 12 || 12
  return mm ? `${h}:${pad(mm)} ${ap}` : `${h} ${ap}`
}

export const fmt12 = s => fmtMin(toMin(s))

export const fmtDur = min => {
  if (!min) return '0m'
  min = Math.round(min)
  const h = Math.floor(min / 60), m = min % 60
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`
}

export const fmtHrs = min => {
  const h = min / 60
  return h >= 10 ? `${Math.round(h)} h` : `${Math.round(h * 10) / 10} h`
}

export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (s, n) => { const d = parseIso(s); d.setDate(d.getDate() + n); return iso(d) }
export const daysBetween = (a, b) => Math.round((parseIso(b) - parseIso(a)) / 864e5)
export const dateRange = (start, end) => { const out = []; for (let d = start; d <= end; d = addDays(d, 1)) out.push(d); return out }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const fmtDate = s => { const d = parseIso(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}` }
export const fmtDateLong = s => { const d = parseIso(s); return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}` }
export const dayShort = s => DAYS[parseIso(s).getDay()]

/** Five blocks of the day. If the day has its own wake / bed time (logged that day), they win
 *  over the usual times in the profile, so each day's blocks start when you actually got up.
 *  Whoever logged something was awake: an activity before the wake time, or begun after the bed time,
 *  moves that edge of the day, so it is never left out of the count. worker/src/logic.js has the same rule. */
export function blocksFor(user, day = null) {
  const awake = (day?.entries || []).filter(e => e.act !== 'neend')
  const w = Math.min(toMin(day?.wakeAt) ?? toMin(user?.wake || '04:00') ?? 240, ...awake.map(e => e.start))
  let b = toMin(day?.bedAt) ?? toMin(user?.bed || '21:30') ?? 1290
  if (b <= w) b += 1440
  if (toMin(day?.bedAt) != null) b = Math.min(w + 1440, Math.max(b, ...awake.filter(e => e.start >= b).map(e => e.end)))
  const lastStart = w + 960
  const lastEnd = Math.max(b, lastStart + 60)
  const starts = [w, w + 240, w + 480, w + 720, lastStart]
  const names = ['Early morning', 'Late morning', 'Afternoon', 'Evening', 'Night']
  return starts.map((s, i) => {
    const e = i < 4 ? s + 240 : lastEnd
    return { i, start: s, end: e, len: e - s, name: names[i], label: `${fmtMin(s)} – ${fmtMin(e)}`, short: `${fmtMin(s).replace(/ (am|pm)/, '')}–${fmtMin(e).replace(/ (am|pm)/, '')}` }
  })
}

/** "Logical" date: the day starts 90 min before wake time, so 1 am still counts as yesterday. */
export function logicalNow(user, now = new Date()) {
  const w = toMin(user?.wake || '04:00') ?? 240
  const dayStart = ((w - 90) % 1440 + 1440) % 1440
  let mins = now.getHours() * 60 + now.getMinutes()
  let d = iso(now)
  if (mins < dayStart) { d = addDays(d, -1); mins += 1440 }
  return { date: d, mins }
}

/** Index of the block running now (0..4), -1 before the day, 5 after it ended. */
export function currentBlock(user, now = new Date(), day = null) {
  const { mins } = logicalNow(user, now)
  const bl = blocksFor(user, day)
  if (mins < bl[0].start) return -1
  for (const b of bl) if (mins < b.end) return b.i
  return 5
}

/** "HH:MM" typed for a logical day → minutes from that day's midnight (after-midnight times get +1440). */
export function logicalMin(hhmm, user) {
  const m = toMin(hhmm)
  if (m == null) return null
  const w = toMin(user?.wake || '04:00') ?? 240
  const dayStart = ((w - 90) % 1440 + 1440) % 1440
  return m < dayStart ? m + 1440 : m
}
/** Minutes since the logical day's midnight right now (may exceed 1440 after midnight). */
export function nowLogicalMin(user, now = new Date()) { return logicalNow(user, now).mins }
/** Epoch ms → minutes from midnight of a given ISO date (local time). */
export function msToDayMin(ms, date) { return Math.round((ms - parseIso(date).getTime()) / 60000) }
export const fmtClock = ms => { const d = new Date(ms); return fmtMin(d.getHours() * 60 + d.getMinutes()) }

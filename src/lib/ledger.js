// Time entries: the single, honest record of "from when to when".
// A day keeps two kinds of records:
//   • entries: [{ id, act, start, end, src, note }]  exact times (minutes from the logical day's midnight)
//     created by timers, from–to inputs, japa / lecture / time-lost logs
//   • blocks[i].acts: { act: minutes }  approximate minutes typed into a block
// Everything that reads a block uses dayBlocks(), so both kinds are counted once, in the right block.
import { activitiesFor } from './catalog.js'
import { blocksFor, fmtMin } from './time.js'

export const uid = () => Math.random().toString(36).slice(2, 9)
const ov = (a1, a2, b1, b2) => Math.max(0, Math.min(a2, b2) - Math.max(a1, b1))

/** Blocks of one day with everything that happened in them. */
export function dayBlocks(day, user) {
  const bl = blocksFor(user, day)
  const ACT = activitiesFor(user).map
  const entries = day?.entries || []
  // the last block runs until you actually sleep: time logged after the usual bedtime still counts
  const last = bl[bl.length - 1], lateEnd = Math.max(0, ...entries.map(e => e.end))
  if (!day?.bedAt && last && lateEnd > last.end) { last.end = Math.min(lateEnd, bl[0].start + 1440); last.len = last.end - last.start }
  const out = bl.map(b => {
    const manual = { ...(day?.blocks?.[b.i]?.acts || {}) }
    const timed = {}
    for (const e of entries) {
      const m = ov(b.start, b.end, e.start, e.end)
      if (m > 0) timed[e.act] = (timed[e.act] || 0) + m
    }
    const acts = { ...manual }
    for (const [k, v] of Object.entries(timed)) acts[k] = (acts[k] || 0) + v
    const kinds = { bhakti: 0, duty: 0, body: 0, waste: 0 }
    for (const [k, v] of Object.entries(acts)) if (ACT[k] && v > 0) kinds[ACT[k].kind] += v
    const timedTotal = Object.values(timed).reduce((a, c) => a + c, 0)
    const total = Object.values(acts).reduce((a, c) => a + (c || 0), 0)
    const saved = !!day?.blocks?.[b.i]
    return { ...b, manual, timed, acts, kinds, total, timedTotal, free: Math.max(0, b.len - total), saved, filled: saved || timedTotal >= b.len * 0.5, q: day?.blocks?.[b.i]?.q ?? null, note: day?.blocks?.[b.i]?.note || '' }
  })
  // Before "Good night", more typed time than the night block holds means you stayed up later:
  // the block grows to hold it, but never past the next morning's wake-up.
  const z = out[out.length - 1]
  if (z && !day?.bedAt && z.total > z.len) {
    z.end = Math.min(z.start + z.total, out[0].start + 1440); z.len = z.end - z.start; z.free = Math.max(0, z.len - z.total)
  }
  return out
}

/** Entries overlapping [start, end), except the one being edited. */
export function overlaps(day, start, end, ignoreId = null) {
  return (day?.entries || []).filter(e => e.id !== ignoreId && ov(start, end, e.start, e.end) > 0)
}

export function entryLabel(e, user) {
  const a = activitiesFor(user).map[e.act]
  return `${a?.label || e.act} ${fmtMin(e.start)}–${fmtMin(e.end)}`
}

/** Adds an entry if it doesn't overlap; returns { day } or { conflict: [entries] }. */
export function addEntry(day, entry, user) {
  const e = { id: entry.id || uid(), ...entry, start: Math.round(entry.start), end: Math.round(entry.end) }
  if (!(e.end > e.start)) return { error: 'End time must be after the start time.' }
  const c = overlaps(day, e.start, e.end, e.id)
  if (c.length) return { conflict: c, error: `Overlaps with ${c.map(x => entryLabel(x, user)).join(', ')}. One moment can only be logged once.` }
  const entries = [...(day?.entries || []).filter(x => x.id !== e.id), e].sort((a, b) => a.start - b.start)
  return { day: trimTyped({ ...(day || {}), entries }, user, e.act), entry: e }
}

/**
 * Typed minutes have no clock time, so they can describe the same real minutes as a timer.
 * When exact entries push a block past its length, the typed minutes give way (same activity first),
 * so a block never counts more time than it has.
 */
export function trimTyped(day, user, prefer = null) {
  let blocks = null
  for (const b of dayBlocks(day, user)) {
    let over = b.total - b.len
    const cur = day.blocks?.[b.i]
    if (over <= 0 || !cur?.acts) continue
    blocks = blocks || { ...day.blocks }
    const acts = { ...cur.acts }
    const order = Object.keys(acts).sort((x, y) => (x === prefer ? -1 : y === prefer ? 1 : acts[y] - acts[x]))
    for (const k of order) {
      if (over <= 0) break
      const t = Math.min(acts[k], over)
      acts[k] -= t; over -= t
      if (!acts[k]) delete acts[k]
    }
    blocks[b.i] = { ...cur, acts }
  }
  return blocks ? { ...day, blocks } : day
}

export function removeEntry(day, id) {
  return { ...(day || {}), entries: (day?.entries || []).filter(e => e.id !== id) }
}

/** The free gap a new entry should start in: end of the last entry inside the block, else block start. */
export function suggestStart(day, block) {
  const ins = (day?.entries || []).filter(e => e.end > block.start && e.start < block.end).sort((a, b) => b.end - a.end)
  return ins.length ? Math.min(block.end - 5, ins[0].end) : block.start
}

/**
 * Puts approximate minutes into blocks: whatever doesn't fit in block i moves to the next block
 * (the last block keeps the remainder). Returns a new blocks object.
 */
export function placeMinutes(day, user, startIdx, act, minutes) {
  const blocks = { ...(day?.blocks || {}) }
  const dbs = dayBlocks(day, user)
  let left = minutes, i = startIdx
  while (left > 0 && i < 5) {
    const room = i === 4 && !day?.bedAt ? left : Math.max(0, dbs[i].free)
    const put = Math.min(left, room)
    if (put > 0) {
      const b = { ...(blocks[i] || { acts: {} }) }
      b.acts = { ...(b.acts || {}), [act]: ((b.acts || {})[act] || 0) + put }
      b.at = b.at || Date.now()
      blocks[i] = b
      left -= put
    }
    i++
  }
  return blocks
}

// time-lost triggers → the waste activity they are counted as in blocks
export const TRIGGER_ACT = { phone: 'phone', dost: 'gossip', past: 'khali', paisa: 'khali', gussa: 'khali', aalas: 'khali', khana: 'khali', other: 'khali' }

/** Free parts of [start, end) not yet covered by other entries. */
export function freeParts(day, start, end, ignoreId = null) {
  let parts = [[start, end]]
  for (const e of day?.entries || []) {
    if (e.id === ignoreId) continue
    parts = parts.flatMap(([a, b]) => {
      if (e.end <= a || e.start >= b) return [[a, b]]
      const out = []
      if (e.start > a) out.push([a, e.start])
      if (e.end < b) out.push([e.end, b])
      return out
    })
  }
  return parts.filter(([a, b]) => b - a >= 1)
}

/** Cuts existing entries out of [start, end) (time lost wins over whatever was running). */
export function carve(day, start, end) {
  const entries = []
  for (const e of day?.entries || []) {
    if (e.end <= start || e.start >= end) { entries.push(e); continue }
    if (e.start < start) entries.push({ ...e, end: start })
    if (e.end > end) entries.push({ ...e, id: uid(), start: end })
  }
  return { ...(day || {}), entries: entries.filter(e => e.end - e.start >= 1) }
}

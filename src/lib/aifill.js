import { logicalMin, toMin } from './time.js'
import { freeParts, addEntry } from './ledger.js'

/** The prompt that turns a free-text note about the day into time entries. */
export function fillPrompt(text, { date, wake, acts }) {
  return `Today is ${date}. This person's day starts at about ${wake}.
Turn their note about the day (Hindi, English or Hinglish) into time entries.
Allowed activities (use the id exactly):
${acts.map(a => `- ${a.id}: ${a.label}`).join('\n')}
Rules:
- Use 24-hour "HH:MM". "4 baje subah" = 04:00, "raat 9" = 21:00, "dopahar 2" = 14:00, "shaam 6" = 18:00.
- If only a duration is given ("2 ghante japa"), start it where the previous entry ended, or at ${wake} for the first one.
- Choose the closest allowed activity. Phone, social media and idle time are separate activities: never hide them.
- Entries must not overlap. Skip anything with no time at all.
Reply with JSON only: {"entries":[{"act":"<id>","start":"HH:MM","end":"HH:MM","note":"<a few words>"}]}

Note:
"""${text}"""`
}

/** Reads the AI's JSON into entries in the app's minutes, dropping anything invalid. */
export function parseFill(raw, user, acts) {
  let t = String(raw || '').trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim()
  const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1))
  const ids = new Set(acts.map(a => a.id))
  const out = []
  for (const e of j.entries || []) {
    if (!ids.has(e.act) || toMin(e.start) == null || toMin(e.end) == null) continue
    const start = logicalMin(e.start, user)
    let end = logicalMin(e.end, user)
    if (end <= start) end += 1440
    if (end - start < 1 || end - start > 16 * 60) continue
    out.push({ act: e.act, start, end, note: String(e.note || '').slice(0, 80) })
  }
  return out.sort((a, b) => a.start - b.start)
}

/** Adds the chosen entries only into free time, so nothing already logged is overwritten. */
export function applyFill(day, items, user) {
  let d = { ...(day || {}) }, added = 0, skipped = 0
  for (const it of items) {
    const parts = freeParts(d, it.start, it.end)
    const free = parts.reduce((s, [a, b]) => s + b - a, 0)
    skipped += it.end - it.start - free
    for (const [a, b] of parts) {
      const r = addEntry(d, { act: it.act, start: a, end: b, src: 'ai', note: it.note }, user)
      if (r.day) { d = r.day; added += b - a }
    }
  }
  return { day: d, added, skipped }
}

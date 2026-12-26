// The month as a story, one page after another like Instagram's. Every page is drawn on a 9:16 canvas,
// so the picture that is shared is exactly the page that was seen. `t` runs from 0 to 1 while a page opens.
import { analyze, monthDates, prevMonth } from './analysis.js'
import { addDays, fmtDate, fmtDur, fmtMin, parseIso } from './time.js'
import { verseFor } from './catalog.js'
import { FONT, SITE, loadImg, rr, toBlob, wrap } from './cards.js'

export const W = 1080, H = 1920
const X = 96, IN = W - 2 * X
const GOLD = '#f0dca4'
const MIN_DAYS = 3

const ease = t => 1 - (1 - t) ** 3
/** 0 until `from`, 1 from `to` on: lets the parts of a page arrive one after another. */
const part = (t, from, to) => ease(Math.min(1, Math.max(0, (t - from) / (to - from))))

let icon = null
export async function storyReady(sample = '') {
  try { await Promise.all([document.fonts.load(`800 90px ${FONT}`, 'aāṛṣ' + sample), document.fonts.load(`500 40px ${FONT}`, 'aāṛṣ' + sample)]) } catch { /* the phone's own font is used */ }
  icon ||= await loadImg('./icon-512.png').catch(() => null)
}

/* ───────── drawing helpers ───────── */
function text(c, s, x, y, { size = 40, weight = 500, color = '#fff', max = IN, align = 'left', alpha = 1 } = {}) {
  c.save(); c.globalAlpha *= alpha; c.fillStyle = color; c.textAlign = align
  c.font = `${weight} ${size}px ${FONT}`
  const w = c.measureText(s).width
  if (w > max) c.font = `${weight} ${Math.floor(size * max / w)}px ${FONT}`
  c.fillText(s, x, y); c.restore()
}
/** Lines of text; returns the y below them. */
function para(c, s, y, { size = 44, weight = 500, color = 'rgba(255,255,255,.88)', lead = 1.36, alpha = 1, max = IN, x = X, lines = 6 } = {}) {
  c.save(); c.globalAlpha *= alpha; c.fillStyle = color; c.font = `${weight} ${size}px ${FONT}`
  const all = wrap(c, s, max)
  for (const l of all.slice(0, lines)) { c.fillText(l, x, y); y += size * lead }
  c.restore(); return y
}
/** A lotus of thin gold lines that opens as the page opens. */
function lotus(c, cx, cy, r, t, alpha = 0.5) {
  c.save(); c.translate(cx, cy); c.strokeStyle = GOLD; c.lineWidth = 2.5
  for (const [n, len, wide, turn] of [[8, 0.5, 0.2, 0], [12, 0.76, 0.17, 0.13], [16, 1, 0.14, 0]]) {
    const o = part(t, (len - 0.5) * 0.7, 0.55 + (len - 0.5) * 0.9)
    c.globalAlpha = alpha * o * (1.25 - len * 0.6)
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate((i / n) * Math.PI * 2 + turn + (1 - o) * 0.5)
      const L = r * len * (0.6 + 0.4 * o), w = r * wide
      c.beginPath(); c.moveTo(0, -r * 0.12); c.bezierCurveTo(-w, -L * 0.45, -w * 0.8, -L * 0.8, 0, -L); c.bezierCurveTo(w * 0.8, -L * 0.8, w, -L * 0.45, 0, -r * 0.12); c.stroke(); c.restore()
    }
  }
  c.restore()
}
const grounds = {}
function ground(c, [a, b, d]) {
  const key = a + b + d
  if (!grounds[key]) {
    const k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d')
    const l = g.createLinearGradient(0, 0, W * 0.5, H); l.addColorStop(0, a); l.addColorStop(0.55, b); l.addColorStop(1, d)
    g.fillStyle = l; g.fillRect(0, 0, W, H)
    const glow = g.createRadialGradient(W * 0.9, H * 0.12, 20, W * 0.9, H * 0.12, W * 0.95); glow.addColorStop(0, 'rgba(255,255,255,.20)'); glow.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = glow; g.fillRect(0, 0, W, H); grounds[key] = k
  }
  c.drawImage(grounds[key], 0, 0)
}
function foot(c, right) {
  if (icon) { c.save(); rr(c, X, H - 168, 72, 72, 18); c.clip(); c.drawImage(icon, X, H - 168, 72, 72); c.restore() }
  text(c, 'Bhakti Khata', X + 92, H - 134, { size: 34, weight: 700 })
  text(c, SITE.replace('https://', ''), X + 92, H - 98, { size: 26, color: 'rgba(255,255,255,.72)' })
  if (right) text(c, right, W - X, H - 116, { size: 28, weight: 600, color: 'rgba(255,255,255,.8)', align: 'right', max: 380 })
}
function head(c, small, t) { text(c, small, X, 300 - 24 * (1 - part(t, 0, 0.35)), { size: 46, weight: 600, color: GOLD, alpha: part(t, 0, 0.35) }) }
/** The page's one big value; numbers count up to it. */
function big(c, s, y, t, size = 260) { text(c, s, X - 6, y, { size, weight: 800, alpha: part(t, 0.08, 0.3) }) }
const up = (n, t) => Math.round(n * part(t, 0.08, 0.85)).toLocaleString('en-IN')

/* ───────── the pages ───────── */
/** `days`: all days of this month and the one before. Returns { name, pages: [{ id, say, draw(c, t), own? }] }; `own` pages are not offered for sharing. */
export function buildStory(days, month, profile, today, pick, lang) {
  const dates = monthDates(month, today)
  const s = analyze(days, dates, profile, today), before = analyze(days, monthDates(prevMonth(month), today), profile, today)
  const logged = s.perDay.filter(p => p.filled)
  const first = parseIso(month + '-01')
  const name = first.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-GB', { month: 'long' }), year = String(first.getFullYear())
  const running = month === today.slice(0, 7) && addDays(today, 1).slice(0, 7) === month
  const tag = `${name} ${year}`
  const pages = []
  const page = (id, colors, say, draw, own) => pages.push({ id, say, own: !!own, draw: (c, t) => { ground(c, colors); draw(c, t); foot(c, id === 'cover' ? '' : tag) } })

  if (logged.length < MIN_DAYS) {
    const a = pick({ en: `${name} is just beginning`, hi: `${name} की शुरुआत है`, hg: `${name} ki shuruaat hai` })
    const b = pick({ en: `Write at least ${MIN_DAYS} days and your story appears here.`, hi: `कम से कम ${MIN_DAYS} दिन लिखें, फिर आपकी स्टोरी यहाँ बनेगी।`, hg: `Kam se kam ${MIN_DAYS} din likho, phir aapki story yahan banegi.` })
    page('empty', ['#2f46a6', '#1b2a6b', '#0b123a'], `${a}. ${b}`, (c, t) => { lotus(c, W / 2, 700, 400, t); para(c, a, 1260, { size: 84, weight: 800, color: '#fff', lead: 1.2 }); para(c, b, 1480) }, true)
    return { name: tag, pages }
  }

  const rounds = s.perDay.reduce((x, p) => x + p.rounds, 0)
  const met = s.perDay.filter(p => p.rounds >= s.target).length
  const dev = s.perDay.reduce((x, p) => x + p.bhakti, 0)
  const hear = Math.max(s.actTotals.shravan || 0, s.lectureMin), read = s.pathanTotal || 0
  const lost = s.perDay.reduce((x, p) => x + p.waste, 0)
  const wakes = s.perDay.filter(p => p.wake != null)
  const L = { rounds: pick({ en: 'rounds of japa', hi: 'माला जप', hg: 'mala' }) }

  // 1. cover
  const cover = pick({ en: 'Your month in sādhana', hi: 'साधना का आपका महीना', hg: 'Aapka sādhana ka mahina' })
  const nDays = pick({ en: `${logged.length} days written down${running ? ' so far' : ''}`, hi: `${running ? 'अब तक ' : ''}${logged.length} दिन लिखे`, hg: `${running ? 'Ab tak ' : ''}${logged.length} din likhe` })
  page('cover', ['#3a52b8', '#1b2a6b', '#0a1034'], `${cover}, ${tag}. ${nDays}`, (c, t) => {
    lotus(c, W / 2, 690, 430, t, 0.62)
    const o = part(t, 0.3, 0.7)
    text(c, name, X - 4, 1330 + 30 * (1 - o), { size: 170, weight: 800, alpha: o })
    text(c, year, X, 1420 + 30 * (1 - o), { size: 60, weight: 600, color: GOLD, alpha: o })
    text(c, profile.name ? `${profile.name} · ${cover}` : cover, X, 1530, { size: 44, alpha: part(t, 0.5, 0.9) })
    text(c, nDays, X, 1596, { size: 38, color: 'rgba(255,255,255,.75)', alpha: part(t, 0.6, 1) })
  })

  // 2. japa, with a bead for each day of the month
  if (rounds) {
    const names = rounds * 108
    const a = pick({ en: `The mahā-mantra, ${names.toLocaleString('en-IN')} times`, hi: `यानी महामंत्र ${names.toLocaleString('en-IN')} बार`, hg: `Yaani mahā-mantra ${names.toLocaleString('en-IN')} baar` })
    const b = pick({ en: `${s.target} rounds or more on ${met} ${met === 1 ? 'day' : 'days'}`, hi: `${met} दिन ${s.target} या ज़्यादा माला`, hg: `${met} din ${s.target} ya zyada mala` })
    page('japa', ['#1aa79c', '#0b6f6c', '#06343f'], `${rounds} ${L.rounds}. ${a}. ${b}`, (c, t) => {
      head(c, pick({ en: 'You chanted', hi: 'आपने जपा', hg: 'Aapne japa' }), t); big(c, up(rounds, t), 560, t, 290)
      text(c, L.rounds, X, 660, { size: 64, weight: 700, alpha: part(t, 0.2, 0.5) })
      para(c, a, 760, { alpha: part(t, 0.3, 0.6) })
      const n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), cell = IN / 7
      for (let i = 0; i < n; i++) {
        const o = part(t, 0.25 + i * 0.014, 0.5 + i * 0.014), r = s.perDay[i]?.rounds || 0
        const x = X + cell * (i % 7) + cell / 2, y = 960 + Math.floor(i / 7) * 118
        c.beginPath(); c.arc(x, y, 44 * (0.6 + 0.4 * o), 0, 7); c.fillStyle = r ? `rgba(240,220,164,${(0.25 + 0.75 * Math.min(1, r / s.target)) * o})` : `rgba(255,255,255,${0.1 * o})`; c.fill()
        text(c, String(i + 1), x, y + 11, { size: 30, weight: 700, align: 'center', color: r >= s.target * 0.5 ? '#0b3b40' : 'rgba(255,255,255,.75)', alpha: o })
      }
      para(c, b, 1600, { size: 42, weight: 600, color: GOLD, alpha: part(t, 0.7, 1), lines: 1 })
    })
  }

  // 3. time given to devotion
  if (dev) {
    const acts = Object.entries(s.actTotals).filter(([k, v]) => v > 0 && s.actMap[k]?.kind === 'bhakti').sort((x, y) => y[1] - x[1]).slice(0, 5)
    const hrs = Math.round(dev / 60)
    const unit = dev < 120 ? pick({ en: 'minutes of devotion', hi: 'मिनट भक्ति में', hg: 'minute bhakti mein' }) : pick({ en: 'hours of devotion', hi: 'घंटे भक्ति में', hg: 'ghante bhakti mein' })
    const n = dev < 120 ? dev : hrs
    const a = pick({ en: `About ${fmtDur(dev / logged.length)} on each day you wrote down`, hi: `लिखे हुए हर दिन लगभग ${fmtDur(dev / logged.length)}`, hg: `Likhe hue har din lagbhag ${fmtDur(dev / logged.length)}` })
    page('devotion', ['#b8741f', '#8a4317', '#3d1810'], `${n} ${unit}. ${a}`, (c, t) => {
      head(c, pick({ en: 'For Kṛṣṇa', hi: 'कृष्ण के लिए', hg: 'Kṛṣṇa ke liye' }), t); big(c, up(n, t), 560, t, 290)
      text(c, unit, X, 660, { size: 64, weight: 700, alpha: part(t, 0.2, 0.5) })
      para(c, a, 760, { alpha: part(t, 0.3, 0.6) })
      acts.forEach(([k, v], i) => {
        const y = 930 + i * 140, o = part(t, 0.3 + i * 0.08, 0.75 + i * 0.06)
        text(c, s.actMap[k].label, X, y, { size: 42, weight: 600, alpha: o, max: 560 }); text(c, fmtDur(v), W - X, y, { size: 42, weight: 700, align: 'right', alpha: o, max: 300 })
        c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, X, y + 26, IN, 26, 13); c.fill()
        const w = IN * (v / acts[0][1]) * o; if (w >= 26) { c.fillStyle = GOLD; rr(c, X, y + 26, w, 26, 13); c.fill() }
      })
    })
  }

  // 4. hearing and reading
  if (hear || read) {
    const sp = s.speakerList.find(x => x.name && x.name !== 'Unknown')
    const items = [
      hear && [fmtDur(hear), pick({ en: 'hearing', hi: 'श्रवण', hg: 'śravaṇa' })],
      read && [fmtDur(read), pick({ en: 'reading', hi: 'पठन', hg: 'paṭhana' })],
      s.lectures.length && [String(s.lectures.length), pick({ en: s.lectures.length === 1 ? 'lecture' : 'lectures', hi: 'प्रवचन', hg: 'lecture' })],
    ].filter(Boolean)
    page('hearing', ['#8c6be0', '#4c2f98', '#1d1147'], items.map(i => i.join(' ')).join(', '), (c, t) => {
      head(c, pick({ en: 'Hearing and reading', hi: 'सुना और पढ़ा', hg: 'Suna aur padha' }), t)
      items.forEach(([v, l], i) => { const o = part(t, 0.1 + i * 0.14, 0.45 + i * 0.14), y = 540 + i * 290; text(c, v, X - 4 + 40 * (1 - o), y, { size: 170, weight: 800, alpha: o }); text(c, l, X, y + 72, { size: 48, weight: 600, color: GOLD, alpha: o }) })
      if (sp) {
        const o = part(t, 0.6, 0.95), y = 1370
        c.save(); c.globalAlpha = o; c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, X, y, IN, 230, 36); c.fill(); c.restore()
        text(c, pick({ en: 'Heard most often', hi: 'सबसे ज़्यादा सुना', hg: 'Sabse zyada suna' }), X + 44, y + 82, { size: 36, color: 'rgba(255,255,255,.8)', alpha: o })
        text(c, sp.name, X + 44, y + 162, { size: 60, weight: 800, max: IN - 88, alpha: o })
      }
    })
  }

  // 5. rising
  if (wakes.length >= MIN_DAYS && s.wakeAvg != null) {
    const early = wakes.filter(p => p.wake <= 270).length, best = wakes.reduce((x, p) => (p.wake < x.wake ? p : x))
    const a = pick({ en: `Earliest: ${fmtMin(best.wake)}, on ${fmtDate(best.date)}`, hi: `सबसे जल्दी: ${fmtDate(best.date)} को ${fmtMin(best.wake)}`, hg: `Sabse jaldi: ${fmtDate(best.date)} ko ${fmtMin(best.wake)}` })
    const b = early ? pick({ en: `Up by 4:30 am on ${early} ${early === 1 ? 'day' : 'days'}`, hi: `${early} दिन सुबह 4:30 तक उठे`, hg: `${early} din subah 4:30 tak uthe` }) : ''
    const lo = Math.min(...wakes.map(p => p.wake)), hi = Math.max(lo + 1, ...wakes.map(p => p.wake))
    page('rising', ['#c9573f', '#9c2f62', '#331147'], `${fmtMin(s.wakeAvg)}. ${a}. ${b}`, (c, t) => {
      head(c, pick({ en: 'On average you rose at', hi: 'औसतन आप उठे', hg: 'Average mein aap uthe' }), t); big(c, fmtMin(s.wakeAvg), 540, t, 220)
      para(c, a, 660, { alpha: part(t, 0.25, 0.5), lines: 2 })
      const top = 860, h = 560, n = Math.max(2, dates.length)
      c.save(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2; for (const f of [0, 0.5, 1]) { c.beginPath(); c.moveTo(X, top + h * f); c.lineTo(W - X, top + h * f); c.stroke() } c.restore()
      text(c, fmtMin(lo), X, top - 34, { size: 30, color: 'rgba(255,255,255,.75)' }); text(c, fmtMin(hi), X, top + h + 58, { size: 30, color: 'rgba(255,255,255,.75)' })
      const at = p => [X + 20 + (IN - 40) * (dates.indexOf(p.date) / (n - 1)), top + h * ((p.wake - lo) / (hi - lo))]
      const shown = wakes.slice(0, Math.max(1, Math.round(wakes.length * part(t, 0.2, 0.95))))
      c.save(); c.strokeStyle = GOLD; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); shown.forEach((p, i) => { const [x, y] = at(p); if (i) c.lineTo(x, y); else c.moveTo(x, y) }); c.stroke()
      for (const p of shown) { const [x, y] = at(p); c.beginPath(); c.arc(x, y, p === best ? 20 : 11, 0, 7); c.fillStyle = p === best ? '#fff' : GOLD; c.fill() } c.restore()
      if (b) para(c, b, 1600, { size: 42, weight: 600, color: GOLD, alpha: part(t, 0.75, 1), lines: 1 })
    })
  }

  // 6. the best day
  const top = logged.reduce((x, p) => (p.bhakti > x.bhakti ? p : x))
  if (top.bhakti) {
    const d = parseIso(top.date), wd = d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-GB', { weekday: 'long' })
    const lines = [fmtDur(top.bhakti) + ' ' + pick({ en: 'of devotion', hi: 'भक्ति में', hg: 'bhakti mein' }), top.rounds ? `${top.rounds} ${L.rounds}` : '', top.wake != null ? pick({ en: `Up at ${fmtMin(top.wake)}`, hi: `${fmtMin(top.wake)} पर उठे`, hg: `${fmtMin(top.wake)} par uthe` }) : ''].filter(Boolean)
    page('best', ['#2f86d6', '#1c4a9c', '#0b1c4f'], `${wd} ${d.getDate()} ${name}. ${lines.join(', ')}`, (c, t) => {
      lotus(c, W - 160, 420, 420, t, 0.4)
      head(c, pick({ en: 'The day most given to Kṛṣṇa', hi: 'भक्ति से सबसे भरा दिन', hg: 'Bhakti se sabse bhara din' }), t)
      big(c, String(d.getDate()), 720, t, 430)
      text(c, name, X, 840, { size: 84, weight: 800, alpha: part(t, 0.2, 0.5) }); text(c, wd, X, 912, { size: 46, color: 'rgba(255,255,255,.8)', alpha: part(t, 0.25, 0.55) })
      lines.forEach((l, i) => { const o = part(t, 0.4 + i * 0.12, 0.7 + i * 0.12), y = 1080 + i * 130; c.save(); c.globalAlpha = o; c.fillStyle = GOLD; c.beginPath(); c.arc(X + 12, y - 18, 12, 0, 7); c.fill(); c.restore(); text(c, l, X + 56, y, { size: 56, weight: 700, alpha: o, max: IN - 56 }) })
      if (top.title) para(c, `“${top.title}”`, 1500, { size: 44, color: 'rgba(255,255,255,.85)', alpha: part(t, 0.75, 1), lines: 2 })
    })
  }

  // 7. against the month before
  if (before.filledDays >= MIN_DAYS && s.filledDays >= MIN_DAYS) {
    const pm = parseIso(prevMonth(month) + '-01').toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-GB', { month: 'long' })
    const per = pick({ en: 'a day', hi: 'रोज़', hg: 'roz' }), min = v => `${Math.abs(Math.round(v))} min`
    const rows = [
      [pick({ en: 'Devotion', hi: 'भक्ति', hg: 'Bhakti' }), `${fmtDur(s.bhaktiAvg)} ${per}`, s.bhaktiAvg - before.bhaktiAvg, 5, v => fmtDur(Math.abs(v)), 1],
      [pick({ en: 'Japa', hi: 'जप', hg: 'Japa' }), `${Math.round(s.roundsAvg * 10) / 10} ${pick({ en: 'rounds a day', hi: 'माला रोज़', hg: 'mala roz' })}`, s.roundsAvg - before.roundsAvg, 0.2, v => String(Math.abs(Math.round(v * 10) / 10)), 1],
      s.wakeAvg != null && before.wakeAvg != null && [pick({ en: 'Rising', hi: 'उठना', hg: 'Uthna' }), fmtMin(s.wakeAvg), s.wakeAvg - before.wakeAvg, 5, min, -1],
    ].filter(Boolean)
    const word = (diff, tol, f, dir) => Math.abs(diff) < tol ? pick({ en: 'About the same', hi: 'लगभग वैसा ही', hg: 'Lagbhag waisa hi' })
      : dir < 0 ? (diff < 0 ? pick({ en: `${f(diff)} earlier`, hi: `${f(diff)} जल्दी`, hg: `${f(diff)} jaldi` }) : pick({ en: `${f(diff)} later`, hi: `${f(diff)} देर से`, hg: `${f(diff)} der se` }))
        : (diff > 0 ? pick({ en: `${f(diff)} more`, hi: `${f(diff)} ज़्यादा`, hg: `${f(diff)} zyada` }) : pick({ en: `${f(diff)} less`, hi: `${f(diff)} कम`, hg: `${f(diff)} kam` }))
    page('change', ['#3f8f5a', '#1d5a46', '#0a2a2c'], rows.map(r => `${r[0]}: ${word(r[2], r[3], r[4], r[5])}`).join('. '), (c, t) => {
      head(c, pick({ en: `Compared with ${pm}`, hi: `${pm} के मुक़ाबले`, hg: `${pm} ke muqable` }), t)
      rows.forEach(([l, v, diff, tol, f, dir], i) => {
        const o = part(t, 0.1 + i * 0.16, 0.5 + i * 0.16), y = 420 + i * 380, good = diff * dir > 0 && Math.abs(diff) >= tol
        c.save(); c.globalAlpha = o; c.fillStyle = 'rgba(255,255,255,.1)'; rr(c, X, y, IN, 330, 40); c.fill(); c.restore()
        text(c, l, X + 48, y + 84, { size: 42, color: 'rgba(255,255,255,.8)', alpha: o }); text(c, v, X + 48, y + 176, { size: 76, weight: 800, alpha: o, max: IN - 96 })
        text(c, word(diff, tol, f, dir), X + 48, y + 262, { size: 46, weight: 700, color: good ? GOLD : 'rgba(255,255,255,.85)', alpha: o, max: IN - 96 })
      })
    })
  }

  // 8. time lost: only for the person's own eyes
  if (lost >= 60) {
    const drain = s.lossSources[0]
    const a = pick({ en: `Enough for about ${Math.floor(lost / 7)} rounds of japa`, hi: `इतने में लगभग ${Math.floor(lost / 7)} माला हो सकती थीं`, hg: `Itne mein lagbhag ${Math.floor(lost / 7)} mala ho sakti thi` })
    page('lost', ['#6b2d49', '#3c1a35', '#170d22'], `${fmtDur(lost)}. ${a}`, (c, t) => {
      head(c, pick({ en: 'Time that slipped away', hi: 'जो समय निकल गया', hg: 'Jo samay nikal gaya' }), t); big(c, fmtDur(lost), 540, t, 230)
      para(c, a, 670, { alpha: part(t, 0.3, 0.6), lines: 2 })
      if (drain) { const o = part(t, 0.45, 0.8); text(c, pick({ en: 'Most of it went to', hi: 'सबसे ज़्यादा गया', hg: 'Sabse zyada gaya' }), X, 900, { size: 42, color: 'rgba(255,255,255,.75)', alpha: o }); text(c, drain.label, X, 990, { size: 72, weight: 800, alpha: o }); text(c, fmtDur(drain.min), X, 1064, { size: 48, weight: 600, color: GOLD, alpha: o }) }
      para(c, pick({ en: 'Win back even half of it next month.', hi: 'अगले महीने इसका आधा भी बचा लें तो बहुत है।', hg: 'Agle mahine iska aadha bhi bacha lo toh bahut hai.' }), 1320, { size: 54, weight: 700, color: '#fff', alpha: part(t, 0.65, 1) })
      para(c, pick({ en: 'Only you see this page.', hi: 'यह पेज सिर्फ़ आपके लिए है।', hg: 'Yeh page sirf aapke liye hai.' }), 1600, { size: 36, color: 'rgba(255,255,255,.65)', alpha: part(t, 0.75, 1), lines: 1 })
    }, true)
  }

  // 9. everything on one poster
  const verse = verseFor('general', first.getFullYear() * 12 + first.getMonth())
  const tiles = [
    rounds && [rounds.toLocaleString('en-IN'), L.rounds],
    dev && [fmtDur(dev), pick({ en: 'devotion', hi: 'भक्ति', hg: 'bhakti' })],
    hear && [fmtDur(hear), pick({ en: 'hearing', hi: 'श्रवण', hg: 'śravaṇa' })],
    read && [fmtDur(read), pick({ en: 'reading', hi: 'पठन', hg: 'paṭhana' })],
    s.wakeAvg != null && [fmtMin(s.wakeAvg), pick({ en: 'average rising', hi: 'औसत उठना', hg: 'average uthna' })],
    [`${logged.length}`, pick({ en: 'days written', hi: 'दिन लिखे', hg: 'din likhe' })],
  ].filter(Boolean)
  page('poster', ['#3a52b8', '#1b2a6b', '#0a1034'], `${tag}. ${tiles.map(x => x.join(' ')).join(', ')}`, (c, t) => {
    lotus(c, W - 120, 270, 250, t, 0.45)
    text(c, name, X - 4, 330, { size: 120, weight: 800, max: 720, alpha: part(t, 0, 0.3) }); text(c, `${year}${profile.name ? ' · ' + profile.name : ''}`, X, 400, { size: 44, weight: 600, color: GOLD, max: 720, alpha: part(t, 0.05, 0.35) })
    const w = (IN - 28) / 2
    tiles.forEach(([v, l], i) => { const o = part(t, 0.15 + i * 0.08, 0.5 + i * 0.08), x = X + (i % 2) * (w + 28), y = 510 + Math.floor(i / 2) * 248 + 30 * (1 - o); c.save(); c.globalAlpha = o; c.fillStyle = 'rgba(255,255,255,.1)'; rr(c, x, y, w, 220, 36); c.fill(); c.restore(); text(c, v, x + 36, y + 112, { size: 78, weight: 800, alpha: o, max: w - 72 }); text(c, l, x + 36, y + 172, { size: 36, color: GOLD, alpha: o, max: w - 72 }) })
    const y = para(c, verse.gist, 510 + Math.ceil(tiles.length / 2) * 248 + 84, { size: 40, alpha: part(t, 0.6, 0.95), lines: 5 })
    text(c, `${verse.ref}`, X, y + 14, { size: 32, weight: 700, color: GOLD, alpha: part(t, 0.7, 1) })
  })
  return { name: tag, pages }
}

/** The finished page as a picture. */
export function pageBlob(p) {
  const k = document.createElement('canvas'); k.width = W; k.height = H
  p.draw(k.getContext('2d'), 1)
  return toBlob(k)
}

/** The month to offer first: in the first week of a month, the one that just ended. */
export const storyMonth = today => (Number(today.slice(8)) <= 7 ? prevMonth(today.slice(0, 7)) : today.slice(0, 7))

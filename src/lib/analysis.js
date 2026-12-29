import { TRIG, japaStars, KINDS, activitiesFor, PRABHUPADA } from './catalog.js'
import { dayBlocks } from './ledger.js'
import { blocksFor, toMin, fmtMin, fmtDur, fmtHrs, dateRange, addDays, fmtDate, iso } from './time.js'

const sum = a => a.reduce((x, y) => x + (y || 0), 0)
const avg = a => (a.length ? sum(a) / a.length : null)
const round = (x, d = 0) => (x == null ? null : Math.round(x * 10 ** d) / 10 ** d)

// "time lost" chips, merged with matching triggers
const LOSS_KEY = { phone: 'phone', gossip: 'dost', tv: 'tv', khali: 'khali' }
const LOSS_LABEL = {
  phone: { label: 'Phone / social media', icon: 'Smartphone' },
  dost: { label: 'Idle talk / chatting', icon: 'MessagesSquare' },
  tv: { label: 'TV / streaming', icon: 'Tv' },
  khali: { label: 'Drifting', icon: 'Hourglass' },
}
const lossLabel = k => LOSS_LABEL[k] || TRIG[k] || { label: k, icon: 'PenLine' }

export const dayFilled = d => !!d && (Object.keys(d.blocks || {}).length > 0 || (d.entries || []).length > 0 || d.japa?.rounds > 0 || !!d.diary || (d.gaya || []).length > 0)

/** Full analysis of any list of dates (an Ekādaśī fortnight, a month, ...). */
export function analyze(daysMap, dates, user, today = null) {
  const bl = blocksFor(user)
  const target = Number(user?.roundsTarget) || 16
  const ACT = activitiesFor(user).map

  const perDay = dates.map(date => {
    const d = daysMap[date] || {}
    const own = dayBlocks(d, user)
    const blocks = own.map(x => ({ filled: x.filled, acts: x.acts, kinds: x.kinds, q: x.q, neend: x.acts.neend || 0 }))
    const gaya = d.gaya || []
    const gayaMin = sum(gaya.map(g => g.min))
    const wasteChips = sum(blocks.map(b => b.kinds.waste))
    let slept = toMin(d.sleptAt)
    if (slept != null && slept < 12 * 60) slept += 1440
    const japaDone = toMin(d.japa?.doneAt)
    return {
      date, d, blocks, gaya,
      filled: dayFilled(d),
      filledBlocks: blocks.filter(b => b.filled).length,
      bhakti: sum(blocks.map(b => b.kinds.bhakti)), waste: Math.max(wasteChips, gayaMin),
      wake: toMin(d.wakeAt) == null ? null : own[0].start, slept, // something logged before the wake time corrects it
      rounds: Number(d.japa?.rounds) || 0,
      japaDone, stars: d.japa?.rounds ? japaStars(japaDone) : 0,
      jq: d.japa?.quality || [],
      focus: d.japa?.focus ?? null,
      q: avg(blocks.filter(b => b.q != null).map(b => b.q)),
      vyavhaar: d.vyavhaar?.happened ? d.vyavhaar.response : null,
      lectures: d.lectures || [],
      title: d.title || '',
    }
  })

  // today's half-filled day would drag averages down: count it only when complete
  const complete = p => p.date !== today || p.filledBlocks === 5 || !!p.d.diary
  const filled = perDay.filter(p => p.filled && complete(p))
  const nF = filled.length

  const blockAvg = bl.map(b => {
    const rows = perDay.map(p => p.blocks[b.i]).filter(x => x.filled)
    const loss = rows.map(x => x.kinds.waste + (b.i >= 1 && b.i <= 3 ? x.neend : 0))
    return {
      ...b, n: rows.length,
      bhakti: avg(rows.map(x => x.kinds.bhakti)) || 0,
      waste: avg(rows.map(x => x.kinds.waste)) || 0,
      neend: avg(rows.map(x => x.neend)) || 0,
      loss: avg(loss) || 0,
      badDays: loss.filter(v => v >= 60).length,
    }
  })
  const withData = blockAvg.filter(b => b.n > 0)
  const anchor = withData.length ? withData.reduce((a, b) => (b.loss > a.loss ? b : a)) : null
  const best = withData.length ? withData.reduce((a, b) => (b.bhakti > a.bhakti ? b : a)) : null

  const loss = {}
  for (const p of perDay) {
    // typed minutes and timed entries count by activity; time-lost logs count by trigger (not twice)
    for (const b of Object.values(p.d.blocks || {})) for (const [k, v] of Object.entries(b.acts || {})) if (LOSS_KEY[k] && v > 0) loss[LOSS_KEY[k]] = (loss[LOSS_KEY[k]] || 0) + v
    for (const e of p.d.entries || []) if (e.src !== 'gaya' && LOSS_KEY[e.act]) loss[LOSS_KEY[e.act]] = (loss[LOSS_KEY[e.act]] || 0) + (e.end - e.start)
    for (const g of p.gaya) loss[g.t] = (loss[g.t] || 0) + (g.min || 0)
  }
  const lossSources = Object.entries(loss).map(([k, min]) => ({ key: k, min, ...lossLabel(k) })).sort((a, b) => b.min - a.min)

  const actTotals = Object.fromEntries(Object.keys(ACT).map(k => [k, 0]))
  for (const p of perDay) for (const b of p.blocks) for (const [k, v] of Object.entries(b.acts)) if (k in actTotals) actTotals[k] += v || 0
  const kindTotals = { bhakti: 0, duty: 0, body: 0, waste: 0 }
  for (const [k, v] of Object.entries(actTotals)) kindTotals[ACT[k].kind] += v

  // lectures heard
  const lectures = perDay.flatMap(p => p.lectures.map(l => ({ ...l, date: p.date })))
  const speakers = {}
  for (const l of lectures) { const k = (l.speaker || 'Unknown').trim(); speakers[k] = speakers[k] || { name: k, count: 0, min: 0 }; speakers[k].count++; speakers[k].min += Number(l.min) || 0 }
  const speakerList = Object.values(speakers).sort((a, b) => b.count - a.count || b.min - a.min)
  const lectureDays = perDay.filter(p => p.lectures.length).length
  const prabhupadaLectures = lectures.filter(l => (l.speaker || '').toLowerCase().includes('prabhup')).length
  const loggedTotal = sum(Object.values(kindTotals))

  const wakes = filled.map(p => p.wake).filter(v => v != null)
  const half = Math.floor(wakes.length / 2)
  const pathanLate = sum(perDay.map(p => p.blocks[4]?.acts.pathan || 0))
  const japaDays = filled.filter(p => p.rounds > 0)
  const jqCount = {}
  for (const p of japaDays) for (const q of p.jq) jqCount[q] = (jqCount[q] || 0) + 1

  return {
    dates, n: dates.length, perDay, filledDays: nF, target,
    blockAvg, anchor, best, lossSources, actTotals, kindTotals, loggedTotal,
    bhaktiAvg: avg(filled.map(p => p.bhakti)) || 0,
    wasteAvg: avg(filled.map(p => p.waste)) || 0,
    bhaktiPct: loggedTotal ? kindTotals.bhakti / loggedTotal : null,
    wakeAvg: avg(wakes), wakeBest: wakes.length ? Math.min(...wakes) : null,
    wakeTrend: wakes.length >= 4 ? avg(wakes.slice(half)) - avg(wakes.slice(0, half)) : null,
    sleptAvg: avg(filled.map(p => p.slept).filter(v => v != null)),
    roundsAvg: avg(filled.map(p => p.rounds)) || 0,
    targetHit: filled.filter(p => p.rounds >= target).length,
    fiveStar: japaDays.filter(p => p.stars === 5).length,
    fourPlus: japaDays.filter(p => p.stars >= 4).length,
    japaDays: japaDays.length, jqCount,
    badJapaShare: japaDays.length ? japaDays.filter(p => p.jq.some(q => q === 'screen' || q === 'distract')).length / japaDays.length : 0,
    shravanDays: filled.filter(p => p.blocks.some(b => b.acts.shravan > 0) || p.lectures.length).length,
    lectures, speakerList, lectureDays, prabhupadaLectures, actMap: ACT,
    lectureMin: lectures.reduce((a, l) => a + (Number(l.min) || 0), 0),
    pathanTotal: actTotals.pathan, pathanLateShare: actTotals.pathan ? pathanLate / actTotals.pathan : 0,
    dayNeendAvg: avg(filled.map(p => sum(p.blocks.slice(1, 4).map(b => b.neend)))) || 0,
    vyavhaar: {
      fal: perDay.filter(p => p.vyavhaar === 'fal').length,
      chup: perDay.filter(p => p.vyavhaar === 'chup').length,
      patthar: perDay.filter(p => p.vyavhaar === 'patthar').length,
    },
    todo: (() => {
      const all = perDay.flatMap(p => p.d.todos || [])
      return { total: all.length, done: all.filter(t => t.done).length, days: perDay.filter(p => (p.d.todos || []).length).length }
    })(),
    screen: (() => {
      const ds = perDay.filter(p => p.d.screen?.total > 0)
      const apps = {}
      for (const p of ds) for (const a of p.d.screen.apps || []) { const k = (a.name || '').trim(); if (k) apps[k] = (apps[k] || 0) + (Number(a.min) || 0) }
      const avgS = avg(ds.map(p => p.d.screen.total))
      const hi = ds.filter(p => p.d.screen.total > avgS), lo = ds.filter(p => p.d.screen.total <= avgS)
      return { days: ds.length, avg: avgS || 0, apps: Object.entries(apps).map(([name, min]) => ({ name, min })).sort((a, b) => b.min - a.min), series: perDay.map(p => p.d.screen?.total ?? null), devHigh: avg(hi.map(p => p.bhakti)), devLow: avg(lo.map(p => p.bhakti)) }
    })(),
    diaries: perDay.filter(p => p.d.diary || p.d.kaash || p.title).map(p => ({ date: p.date, title: p.title, diary: p.d.diary || '', kaash: p.d.kaash || '' })),
  }
}

export function compare(cur, prev) {
  if (!prev || !prev.filledDays) return null
  return {
    bhakti: cur.bhaktiAvg - prev.bhaktiAvg,
    waste: cur.wasteAvg - prev.wasteAvg,
    wake: cur.wakeAvg != null && prev.wakeAvg != null ? cur.wakeAvg - prev.wakeAvg : null,
    rounds: cur.roundsAvg - prev.roundsAvg,
  }
}

/** Strengths and gaps in plain language, each gap with a next step. */
export function findings(s, cmp = null) {
  const good = [], lack = []
  const nF = s.filledDays
  if (!nF) return { good, lack: [{ title: 'No entries in this period', detail: 'Nothing was logged for these days.', next: 'Log each block when its reminder arrives. It takes about 30 seconds.', tag: 'general' }] }

  const fr = nF / s.n
  if (fr >= 0.8) good.push({ title: `Consistent logging: ${nF} of ${s.n} days`, detail: 'Daily introspection is becoming a habit. These are your Ekādaśī “account books”.', tag: 'general' })
  else if (fr < 0.6) lack.push({ title: `Logged only ${nF} of ${s.n} days`, detail: 'Without a record it is impossible to see where time goes.', next: 'Fill each block as soon as its reminder arrives.', tag: 'time' })

  if (s.wakeAvg != null) {
    if (s.wakeAvg <= 4 * 60 + 30) good.push({ title: `Rising in brahma-muhūrta: ${fmtMin(s.wakeAvg)} on average`, detail: s.wakeBest != null ? `Earliest: ${fmtMin(s.wakeBest)}.` : '', tag: 'sleep' })
    else if (s.wakeAvg > 5 * 60 + 30) lack.push({ title: `Average wake-up at ${fmtMin(s.wakeAvg)}`, detail: 'The most valuable hours of the morning are slipping away.', next: s.sleptAvg ? `Fix bedtime first (currently ${fmtMin(s.sleptAvg)} on average) and move it 15 minutes earlier each week.` : 'Move your alarm 15 minutes earlier each week.', tag: 'sleep' })
    if (s.wakeTrend != null && s.wakeTrend <= -15) good.push({ title: `Waking ${Math.round(-s.wakeTrend)} min earlier`, detail: 'The second half of this period was earlier than the first.', tag: 'sleep' })
    if (s.wakeTrend != null && s.wakeTrend >= 20) lack.push({ title: `Wake-up drifted ${Math.round(s.wakeTrend)} min later`, detail: 'You started strong and then slipped.', next: 'Watch the night block. It decides tomorrow morning.', tag: 'sleep' })
  }

  if (s.anchor && s.anchor.loss >= 40) {
    const a = s.anchor
    lack.push({ title: `Your anchor: ${a.label}`, detail: `${a.name}: ${fmtDur(a.loss)} a day lost to distractions or daytime sleep on average, with ${a.badDays} days over an hour.`, next: 'Give this block one fixed plan (service, reading or study) and keep the phone in another room.', tag: a.neend > a.waste ? 'sleep' : 'phone', anchor: true })
  }
  if (s.best && s.best.bhakti >= 30) good.push({ title: `Strongest block: ${s.best.label}`, detail: `${fmtDur(s.best.bhakti)} of devotion a day on average. Protect it.`, tag: 'general' })
  if (s.dayNeendAvg >= 45) lack.push({ title: `${fmtDur(s.dayNeendAvg)} of daytime sleep a day`, detail: 'Śrīla Prabhupāda describes excessive sleep as a symptom of the mode of ignorance.', next: 'Limit naps to 20–30 minutes with an alarm.', tag: 'sleep' })

  const top = s.lossSources[0]
  if (top && top.min >= 90) {
    lack.push({ title: `Biggest trigger: ${top.label}`, detail: `${fmtHrs(top.min)} in total, time enough for about ${Math.floor(top.min / 7)} rounds of japa.`, next: top.key === 'phone' ? 'Keep the phone in another room during japa and reading, and set a daily screen-time limit.' : top.key === 'dost' ? 'Keep meeting friends, but fix a time limit and steer conversations towards Kṛṣṇa.' : 'Notice the moment just before this trigger and set one simple rule for it.', tag: top.key })
  }
  if (s.wasteAvg > 0 && s.wasteAvg <= 45) good.push({ title: `Little time lost: ${fmtDur(s.wasteAvg)} a day`, detail: 'You are becoming a miser with your time, as the class recommends.', tag: 'time' })
  if (s.wasteAvg >= 120) lack.push({ title: `${fmtDur(s.wasteAvg)} lost per day`, detail: 'Money lost can be earned back; time lost never returns.', next: 'Focus on your top two triggers and make one small rule for each.', tag: 'time' })

  if (s.japaDays) {
    if (s.targetHit >= 0.8 * nF) good.push({ title: `${s.target} rounds completed on ${s.targetHit} days`, detail: `${round(s.roundsAvg, 1)} rounds a day on average.`, tag: 'japa' })
    else if (s.targetHit < 0.6 * nF) lack.push({ title: `Round target met on only ${s.targetHit} of ${nF} days`, detail: `${round(s.roundsAvg, 1)} rounds a day on average, against a target of ${s.target}.`, next: 'Finish at least half your rounds in the first block of the day.', tag: 'japa' })
    if (s.fiveStar >= Math.ceil(s.japaDays / 2)) good.push({ title: `Japa finished before 7 am on ${s.fiveStar} days`, detail: 'When japa is done early, the whole day feels lighter.', tag: 'japa' })
    else if (s.fourPlus < s.japaDays / 2) lack.push({ title: 'Japa is finishing late', detail: `Finished before 10 am on only ${s.fourPlus} of ${s.japaDays} days.`, next: 'Aim to finish by 10 am (4★), then by 7 am (5★).', tag: 'japa' })
    if (s.badJapaShare >= 0.3) lack.push({ title: `Japa quality: ${Math.round(s.badJapaShare * 100)}% of days with screens or distraction`, detail: 'Quantity matters, but attentive hearing is the essence.', next: 'Chant at least four rounds a day seated, eyes closed, simply hearing the Name.', tag: 'japa' })
    else if ((s.jqCount.dhyaan || 0) >= 0.7 * s.japaDays) good.push({ title: 'Attentive japa', detail: `Seated, attentive chanting on ${s.jqCount.dhyaan} days.`, tag: 'japa' })
  }

  if (s.shravanDays >= 0.7 * nF) good.push({ title: `Hearing on ${s.shravanDays} of ${nF} days`, detail: 'Daily hearing of Kṛṣṇa-kathā cleanses the heart.', tag: 'shravan' })
  else if (s.shravanDays < 0.5 * nF) lack.push({ title: `Hearing on only ${s.shravanDays} of ${nF} days`, detail: 'Hearing is the first limb of devotional service.', next: 'Play a 20-minute Prabhupāda lecture while bathing, commuting or cooking.', tag: 'shravan' })
  if (s.pathanTotal === 0) lack.push({ title: 'No reading logged', detail: 'No time with Śrīla Prabhupāda’s books in this period.', next: 'Start with 15 minutes a day in a morning block.', tag: 'pathan' })
  else if (s.pathanLateShare >= 0.5) lack.push({ title: `${Math.round(s.pathanLateShare * 100)}% of reading happens in the night block`, detail: 'Reading at bedtime tends to end in dozing off, as the class points out.', next: 'Move reading to a morning or afternoon block.', tag: 'pathan' })
  else if (s.pathanTotal >= 15 * nF) good.push({ title: `${fmtHrs(s.pathanTotal)} of reading`, detail: 'Using the śāstra to study yourself: this is svādhyāya.', tag: 'pathan' })

  if (s.lectures.length) {
    const pl = s.prabhupadaLectures
    good.push({ title: `${s.lectures.length} lectures heard on ${s.lectureDays} days`, detail: `${fmtHrs(s.lectureMin)} in total${pl ? `, ${pl} by ${PRABHUPADA}` : ''}.`, tag: 'shravan' })
    if (!pl) lack.push({ title: `No lectures by ${PRABHUPADA} this period`, detail: 'Hearing directly from the founder-ācārya gives the clearest understanding.', next: `Add one ${PRABHUPADA} lecture a week, for example on a weekend morning.`, tag: 'shravan' })
  } else if (nF >= 5) lack.push({ title: 'No lectures logged', detail: 'Regular hearing of Kṛṣṇa-kathā is the foundation of devotional life.', next: 'Log at least one class a day in the Lectures section, even 15 minutes.', tag: 'shravan' })

  if (s.todo.total >= 5) {
    const r = s.todo.done / s.todo.total
    if (r >= 0.8) good.push({ title: `To-dos: ${s.todo.done} of ${s.todo.total} done`, detail: 'You do what you plan. Steady and dependable.', tag: 'duty' })
    else if (r < 0.5) lack.push({ title: `To-dos: only ${s.todo.done} of ${s.todo.total} done`, detail: 'Planning more than the day can hold leads to discouragement.', next: 'Plan at most three important tasks a day, and do the hardest one first.', tag: 'duty' })
  }
  if (s.screen.days >= 3) {
    const sc = s.screen
    if (sc.avg >= 180) lack.push({ title: `Screen time ${fmtDur(sc.avg)} a day`, detail: `Top apps: ${sc.apps.slice(0, 3).map(a => `${a.name} ${fmtHrs(a.min)}`).join(', ')}.`, next: 'Set app timers in Digital Wellbeing for your top two apps, and keep the phone out of the bedroom.', tag: 'phone' })
    if (sc.devHigh != null && sc.devLow != null && sc.devLow - sc.devHigh >= 20) lack.push({ title: 'More screen time, less devotion', detail: `On high-screen days you averaged ${fmtDur(sc.devHigh)} of devotion, against ${fmtDur(sc.devLow)} on low-screen days.`, next: 'Treat screen time as the first lever: less phone, more bhakti.', tag: 'phone' })
    if (sc.avg > 0 && sc.avg <= 90) good.push({ title: `Screen time under control: ${fmtDur(sc.avg)} a day`, detail: 'The phone is serving you, not the other way round.', tag: 'phone' })
  }

  const v = s.vyavhaar
  if (v.fal + v.chup > v.patthar && v.fal + v.chup > 0) good.push({ title: `Responded with sweetness ${v.fal + v.chup} times`, detail: 'Offering fruit in return for stones, tolerant like a tree.', tag: 'vyavhaar' })
  if (v.patthar > 0 && v.patthar >= v.fal + v.chup) lack.push({ title: `Returned stones for stones ${v.patthar} times`, detail: 'The heart should grow sweeter towards those who are bitter.', next: 'Before replying, chant “Hare Kṛṣṇa” three times within.', tag: 'vyavhaar' })

  if (cmp) {
    if (cmp.bhakti >= 15) good.push({ title: `Devotion up ${fmtDur(cmp.bhakti)} a day`, detail: 'Compared with the previous period.', tag: 'general' })
    if (cmp.bhakti <= -15) lack.push({ title: `Devotion down ${fmtDur(-cmp.bhakti)} a day`, detail: 'Compared with the previous period.', next: 'Find the block where it dropped and set one clear rule there.', tag: 'general' })
    if (cmp.waste <= -15) good.push({ title: `Time lost down ${fmtDur(-cmp.waste)} a day`, detail: 'Compared with the previous period.', tag: 'time' })
    if (cmp.waste >= 15) lack.push({ title: `Time lost up ${fmtDur(cmp.waste)} a day`, detail: 'Compared with the previous period.', next: 'Look for new triggers and use the “Time lost” button more often.', tag: 'time' })
  }
  return { good, lack }
}

export function ekadashiPeriods(ekadashi = [], today) {
  const ds = [...new Set(ekadashi)].filter(Boolean).sort()
  const past = ds.filter(d => d <= today)
  const out = []
  const last = past[past.length - 1]
  if (last && last < today) out.push({ id: 'running', start: addDays(last, 1), end: today, label: `Current fortnight (since ${fmtDate(addDays(last, 1))})`, running: true })
  for (let i = past.length - 1; i >= 0 && out.length < 24; i--) {
    const end = past[i]
    const start = i > 0 ? addDays(past[i - 1], 1) : addDays(end, -14)
    out.push({ id: end, start, end, label: `Ekādaśī ${fmtDate(end)} · ${fmtDate(start)} – ${fmtDate(end)}` })
  }
  if (!out.length) out.push({ id: 'last15', start: addDays(today, -14), end: today, label: 'Last 15 days' })
  return out
}

export const monthKey = s => s.slice(0, 7)
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const monthName = k => { const [y, m] = k.split('-').map(Number); return `${MONTH_NAMES[m - 1]} ${y}` }
export const monthShort = k => monthName(k).slice(0, 3)
export function monthDates(k, today) {
  const [y, m] = k.split('-').map(Number)
  const end = iso(new Date(y, m, 0))
  return dateRange(`${k}-01`, end < today ? end : today)
}
export const prevMonth = k => { const [y, m] = k.split('-').map(Number); return iso(new Date(y, m - 2, 1)).slice(0, 7) }

export function monthlyTrend(daysMap, user, today) {
  const keys = [...new Set(Object.keys(daysMap).filter(k => dayFilled(daysMap[k])).map(monthKey))].sort()
  return keys.map(k => {
    const s = analyze(daysMap, monthDates(k, today), user, today)
    return {
      key: k, label: monthShort(k), filledDays: s.filledDays, n: s.n,
      bhakti: s.bhaktiAvg / 60, waste: s.wasteAvg / 60, wake: s.wakeAvg, rounds: s.roundsAvg,
      fiveStarPct: s.japaDays ? (s.fiveStar / s.japaDays) * 100 : 0,
      topLoss: s.lossSources[0] || null,
    }
  })
}

/** Prompt to paste into Claude for a personal, mentor-like review. */
export function claudePrompt(s, f, label, previous = []) {
  const L = []
  L.push('Hare Kṛṣṇa. I keep a daily log of how I spend my time, reviewed every Ekādaśī, following the class "Where Is Your Time Going? An Ekādaśī Self-Check" by Amarendra Prabhu and the teachings of Śrīla Prabhupāda.')
  L.push(`Below is my data for "${label}". Please review it as an experienced, caring Vaiṣṇava mentor would:`)
  L.push('1) three things going well, 2) my real "anchor" and why, 3) three small, practical resolutions for the next 15 days with times, 4) one or two relevant verse references from Śrīla Prabhupāda\'s books (reference only, e.g. BG 6.17). Be direct and kind; do not flatter.')
  L.push('')
  L.push(`--- Data (${s.filledDays} of ${s.n} days logged) ---`)
  L.push(`Round target ${s.target}; average ${round(s.roundsAvg, 1)}; target met on ${s.targetHit} days. Japa finished before 7 am (5★) on ${s.fiveStar} days, before 10 am on ${s.fourPlus} days.`)
  L.push(`Average wake-up ${fmtMin(s.wakeAvg)}; bedtime ${fmtMin(s.sleptAvg)}; daytime sleep ${fmtDur(s.dayNeendAvg)}.`)
  L.push(`Average devotion per day ${fmtDur(s.bhaktiAvg)}; time lost per day ${fmtDur(s.wasteAvg)}.`)
  L.push('Blocks (avg devotion / avg time lost incl. naps):')
  for (const b of s.blockAvg) if (b.n) L.push(`  ${b.label}: ${Math.round(b.bhakti)} min / ${Math.round(b.loss)} min`)
  L.push(`Where time went: ${s.lossSources.slice(0, 5).map(x => `${x.label} ${fmtHrs(x.min)}`).join(', ') || 'nothing logged'}.`)
  L.push(`Hearing on ${s.shravanDays} days; reading ${fmtHrs(s.pathanTotal)} (${Math.round(s.pathanLateShare * 100)}% in the night block); service ${fmtHrs(s.actTotals.seva)}.`)
  L.push(`Japa quality: ${Object.entries(s.jqCount).map(([k, v]) => `${k} ${v} days`).join(', ') || '–'}.`)
  if (s.lectures.length) {
    L.push(`Lectures: ${s.lectures.length} on ${s.lectureDays} days, ${fmtHrs(s.lectureMin)}. Speakers: ${s.speakerList.map(x => `${x.name} (${x.count})`).join(', ')}.`)
    for (const l of s.lectures.slice(-12)) L.push(`  ${fmtDate(l.date)}: ${l.speaker || '?'}${l.title ? ` – ${l.title}` : ''}${l.learning ? `. Learned: ${l.learning}` : ''}`)
  }
  if (s.screen.days) L.push(`Screen time: ${fmtDur(s.screen.avg)} a day on ${s.screen.days} logged days. Top apps: ${s.screen.apps.slice(0, 5).map(a => `${a.name} ${fmtHrs(a.min)}`).join(', ')}.`)
  if (s.todo.total) L.push(`To-dos: ${s.todo.done} of ${s.todo.total} done.`)
  L.push(`When someone was harsh: responded sweetly ${s.vyavhaar.fal}, tolerated silently ${s.vyavhaar.chup}, retaliated ${s.vyavhaar.patthar}.`)
  L.push('')
  L.push('App findings:')
  for (const g of f.good) L.push(`  + ${g.title}`)
  for (const l of f.lack) L.push(`  - ${l.title}`)
  if (s.diaries.length) {
    L.push('')
    L.push('Journal:')
    for (const d of s.diaries.slice(-15)) L.push(`  ${fmtDate(d.date)}${d.title ? ` “${d.title}”` : ''}: ${d.diary}${d.kaash ? ` (I wish: ${d.kaash})` : ''}`)
  }
  if (previous.length) {
    L.push('')
    L.push('Earlier reviews (to check progress and continuity):')
    for (const r of previous.slice(0, 2)) L.push(`--- ${r.label || ''} (${new Date(r.at).toDateString()}) ---\n${String(r.text).slice(0, 1800)}`)
  }
  return L.join('\n')
}

export { KINDS, sum, avg, round }

/** The name shown for a day: the user's own title, else the calendar event, else the tithi and weekday. */
export function dayName(date, day, cal) {
  if (day?.title) return { text: day.title, own: true }
  const ev = (cal?.events?.[date] || [])[0]
  if (ev) return { text: ev.name, own: false }
  const info = cal?.info?.(date)
  const wd = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(date + 'T12:00:00').getDay()]
  return { text: info ? `${wd} · ${info.tithi}` : wd, own: false }
}

// Calculates the Vaiṣṇava calendar; the rules are described in vcal.js. Heavy: about 20 months of sunrises and moon phases.
// Only vcal.worker.js and the tests import this, so it never holds up the screen or the start of the app.
import * as A from 'astronomy-engine'
import { DEFAULT_LOC, addDaysIso, isoParts } from './vcal.js'

const zones = {} // making one is slow, and hundreds are needed
/** Offset of an IANA zone from UTC at instant `date`, in minutes. */
function tzOffset(tz, date) {
  const f = zones[tz] ||= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]))
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - date.getTime()) / 60000
}
/** UTC instant of local midnight for an ISO date in a zone. */
function localMidnight(iso, tz) {
  const [y, m, d] = isoParts(iso)
  let t = Date.UTC(y, m - 1, d)
  t -= tzOffset(tz, new Date(t)) * 60000
  t = Date.UTC(y, m - 1, d) - tzOffset(tz, new Date(t)) * 60000
  return new Date(t)
}

const tithiAt = t => Math.floor(A.MoonPhase(t) / 12) + 1 // 1..30
const ayanamsa = date => 23.853 + 0.013969 * ((date.getTime() - 946728000000) / 31557600000)
const sidSign = date => { const l = (((A.SunPosition(date).elon - ayanamsa(date)) % 360) + 360) % 360; return Math.floor(l / 30) }

// Ekādaśī names by amānta month: [śukla, kṛṣṇa]
const EK_NAMES = [
  ['Kāmadā', 'Varūthinī'], ['Mohinī', 'Aparā'], ['Pāṇḍava Nirjalā', 'Yoginī'], ['Śayana', 'Kāmikā'],
  ['Pavitropanī', 'Annadā'], ['Pārśva', 'Indirā'], ['Pāśāṅkuśā', 'Ramā'], ['Utthāna', 'Utpannā'],
  ['Mokṣadā', 'Saphalā'], ['Putradā', 'Ṣaṭ-tilā'], ['Bhaimī', 'Vijayā'], ['Āmalakī', 'Pāpamocanī'],
]

// Major festivals: amānta month index, tithi (1–30), name, fasting note
const FESTIVALS = [
  [11, 15, 'Gaura Pūrṇimā: Appearance of Śrī Caitanya Mahāprabhu', 'Fast until moonrise'],
  [0, 9, 'Śrī Rāma Navamī', 'Fast until sunset'],
  [1, 3, 'Akṣaya Tṛtīyā · Candana-yātrā begins', ''],
  [1, 14, 'Śrī Nṛsiṁha Caturdaśī', 'Fast until dusk'],
  [2, 15, 'Snāna-yātrā', ''],
  [3, 2, 'Ratha-yātrā', ''],
  [4, 15, 'Śrī Balarāma Jayantī', 'Fast until noon'],
  [4, 23, 'Śrī Kṛṣṇa Janmāṣṭamī', 'Fast until midnight'],
  [4, 24, 'Nandotsava · Appearance of Śrīla Prabhupāda', 'Fast until noon'],
  [5, 8, 'Rādhāṣṭamī: Appearance of Śrīmatī Rādhārāṇī', 'Fast until noon'],
  [5, 12, 'Vāmana Dvādaśī', 'Fast until noon'],
  [6, 10, 'Vijayā Daśamī', ''],
  [6, 15, 'Śarad Pūrṇimā · Kārtika (Dāmodara) month begins tomorrow', ''],
  [7, 1, 'Govardhana Pūjā · Go Pūjā', ''],
  [7, 4, 'Disappearance of Śrīla Prabhupāda', 'Fast until noon'],
  [7, 15, 'Kārtika Pūrṇimā · Rāsa-yātrā', ''],
  [8, 11, 'Gītā Jayantī', ''],
  [10, 5, 'Vasanta Pañcamī', ''],
  [10, 7, 'Śrī Advaita Saptamī', 'Fast until noon'],
  [10, 12, 'Varāha Dvādaśī', 'Fast until noon'],
  [10, 13, 'Śrī Nityānanda Trayodaśī', 'Fast until noon'],
  // Vaiṣṇava ācāryas and other holy days (amānta month; tithi 16–30 is the dark fortnight that
  // the Gauḍīya pūrṇimānta calendar counts in the next month)
  [10, 20, 'Appearance of Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura', 'Fast until noon'],
  [8, 19, 'Disappearance of Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura', 'Fast until noon'],
  [7, 11, 'Disappearance of Śrīla Gaura-kiśora dāsa Bābājī (Utthāna Ekādaśī)', ''],
  [7, 8, 'Gopāṣṭamī', ''],
  [6, 23, 'Bahulāṣṭamī · Appearance of Śrī Rādhā-kuṇḍa', ''],
  [3, 15, 'Guru (Vyāsa) Pūrṇimā · Disappearance of Śrīla Sanātana Gosvāmī', ''],
  [4, 11, 'Jhulana-yātrā begins', ''],
  [4, 12, 'Disappearance of Śrīla Rūpa Gosvāmī', ''],
  [5, 14, 'Ananta Caturdaśī · Disappearance of Śrīla Haridāsa Ṭhākura', ''],
]

/** Day-by-day panchāṅga for [start, end] (ISO dates) at a location. */
export function computeDays(start, end, loc = DEFAULT_LOC) {
  const obs = new A.Observer(loc.lat, loc.lon, 0)
  const from = addDaysIso(start, -40), to = addDaysIso(end, 40)
  // new moons with their amānta month
  const nms = []
  let t = A.MakeTime(localMidnight(addDaysIso(from, -35), loc.tz))
  const stop = localMidnight(addDaysIso(to, 35), loc.tz).getTime()
  while (true) {
    const nm = A.SearchMoonPhase(0, t, 40)
    if (!nm || nm.date.getTime() > stop) break
    nms.push({ date: nm.date, sign: sidSign(nm.date) })
    t = nm.AddDays(5)
  }
  for (let i = 0; i < nms.length; i++) {
    nms[i].masa = (nms[i].sign + 1) % 12
    nms[i].adhika = i + 1 < nms.length && nms[i + 1].sign === nms[i].sign
  }
  const days = []
  for (let d = from; d <= to; d = addDaysIso(d, 1)) {
    const mid = localMidnight(d, loc.tz)
    const sr = A.SearchRiseSet(A.Body.Sun, obs, +1, A.MakeTime(mid), 1)
    const sunrise = sr ? sr.date : new Date(mid.getTime() + 6 * 3600e3)
    const ss = A.SearchRiseSet(A.Body.Sun, obs, -1, A.MakeTime(sunrise), 1)
    let k = 0
    while (k + 1 < nms.length && nms[k + 1].date <= sunrise) k++
    days.push({
      date: d, sunrise, sunset: ss ? ss.date : null,
      tithi: tithiAt(sunrise), tithiAr: tithiAt(new Date(sunrise.getTime() - 96 * 60000)),
      masa: nms[k].masa, adhika: nms[k].adhika,
    })
  }
  return { days, from, to }
}

/** Calendar events (Ekādaśī fasts and festivals) keyed by ISO date. */
export function computeEvents(start, end, loc = DEFAULT_LOC) {
  const { days } = computeDays(start, end, loc)
  const ev = {}
  const add = (date, e) => { if (date >= start && date <= end) (ev[date] = ev[date] || []).push(e) }
  const byDate = Object.fromEntries(days.map((d, i) => [d.date, i]))

  // Ekādaśī
  for (const E of [11, 26]) {
    for (let i = 1; i < days.length - 2; i++) {
      const prev = days[i - 1], cur = days[i], next = days[i + 1]
      const paksha = E === 11 ? 0 : 1
      let fast = null, note = ''
      if (cur.tithi === E && prev.tithi !== E) {
        if (next.tithi === E) { fast = i + 1; note = 'Ekādaśī extends over two sunrises: fast on the second day' }
        else if (cur.tithiAr === E - 1) { fast = i + 1; note = 'Ekādaśī touched by Daśamī at aruṇodaya: fast on Dvādaśī' }
        else fast = i
      } else if (cur.tithi === E + 1 && prev.tithi === E - 1) { fast = i; note = 'Ekādaśī tithi falls between sunrises: fast on Dvādaśī' }
      if (fast == null) continue
      const d = days[fast], src = days[i]
      const nm = src.adhika ? (paksha ? 'Paramā' : 'Padminī') : EK_NAMES[src.masa][paksha]
      const brk = days[fast + 1]
      add(d.date, { type: 'ekadashi', name: `${nm} Ekādaśī`, note, fast: 'Ekādaśī fast', breakFast: brk ? { date: brk.date, after: brk.sunrise } : null })
    }
  }
  // Festivals: first day of the month whose sunrise tithi reaches the festival tithi
  for (const [m, tt, name, fast] of FESTIVALS) {
    for (let i = 1; i < days.length; i++) {
      const d = days[i], p = days[i - 1]
      if (d.adhika || d.masa !== m) continue
      const hit = d.tithi === tt ? p.tithi !== tt || p.masa !== m : d.tithi === (tt % 30) + 1 && p.tithi === ((tt + 28) % 30) + 1
      if (hit) add(d.date, { type: 'festival', name, fast })
    }
  }
  return { events: ev, days: days.filter(d => d.date >= start && d.date <= end), byDate }
}

/** The same, small enough to keep on the phone: times as text. */
export function calendarFor(start, end, loc) {
  const { events, days } = computeEvents(start, end, loc)
  for (const es of Object.values(events)) for (const e of es) if (e.breakFast) e.breakFast = { date: e.breakFast.date, after: e.breakFast.after.toISOString() }
  return { events, days: Object.fromEntries(days.map(d => [d.date, { t: d.tithi, m: d.masa, a: d.adhika ? 1 : 0, sr: d.sunrise.toISOString() }])) }
}

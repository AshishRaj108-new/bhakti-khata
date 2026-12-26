// Vaiṣṇava calendar computed for the user's location.
// Tithi is taken at local sunrise (udaya-tithi). Ekādaśī follows the Vaiṣṇava rule that
// Ekādaśī touched by Daśamī at aruṇodaya (96 min before sunrise) is not observed; the fast
// then moves to Dvādaśī. These are calculations: the app always tells users to confirm
// with their local temple calendar, and manually entered dates always take priority.
import * as A from 'astronomy-engine'

export const CITIES = [
  { name: 'Roorkee', lat: 29.8543, lon: 77.888, tz: 'Asia/Kolkata' },
  { name: 'New Delhi', lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' },
  { name: 'Haridwar', lat: 29.9457, lon: 78.1642, tz: 'Asia/Kolkata' },
  { name: 'Dehradun', lat: 30.3165, lon: 78.0322, tz: 'Asia/Kolkata' },
  { name: 'Vrindavan', lat: 27.5650, lon: 77.6593, tz: 'Asia/Kolkata' },
  { name: 'Mayapur', lat: 23.4231, lon: 88.3884, tz: 'Asia/Kolkata' },
  { name: 'Jagannath Puri', lat: 19.8135, lon: 85.8312, tz: 'Asia/Kolkata' },
  { name: 'Mumbai', lat: 19.076, lon: 72.8777, tz: 'Asia/Kolkata' },
  { name: 'Pune', lat: 18.5204, lon: 73.8567, tz: 'Asia/Kolkata' },
  { name: 'Bengaluru', lat: 12.9716, lon: 77.5946, tz: 'Asia/Kolkata' },
  { name: 'Chennai', lat: 13.0827, lon: 80.2707, tz: 'Asia/Kolkata' },
  { name: 'Hyderabad', lat: 17.385, lon: 78.4867, tz: 'Asia/Kolkata' },
  { name: 'Kolkata', lat: 22.5726, lon: 88.3639, tz: 'Asia/Kolkata' },
  { name: 'Ahmedabad', lat: 23.0225, lon: 72.5714, tz: 'Asia/Kolkata' },
  { name: 'Jaipur', lat: 26.9124, lon: 75.7873, tz: 'Asia/Kolkata' },
  { name: 'Lucknow', lat: 26.8467, lon: 80.9462, tz: 'Asia/Kolkata' },
  { name: 'Chandigarh', lat: 30.7333, lon: 76.7794, tz: 'Asia/Kolkata' },
  { name: 'Patna', lat: 25.5941, lon: 85.1376, tz: 'Asia/Kolkata' },
  { name: 'Bhubaneswar', lat: 20.2961, lon: 85.8245, tz: 'Asia/Kolkata' },
  { name: 'Guwahati', lat: 26.1445, lon: 91.7362, tz: 'Asia/Kolkata' },
  { name: 'Kathmandu', lat: 27.7172, lon: 85.324, tz: 'Asia/Kathmandu' },
  { name: 'Dubai', lat: 25.2048, lon: 55.2708, tz: 'Asia/Dubai' },
  { name: 'Singapore', lat: 1.3521, lon: 103.8198, tz: 'Asia/Singapore' },
  { name: 'London', lat: 51.5072, lon: -0.1276, tz: 'Europe/London' },
  { name: 'New York', lat: 40.7128, lon: -74.006, tz: 'America/New_York' },
  { name: 'Los Angeles', lat: 34.0522, lon: -118.2437, tz: 'America/Los_Angeles' },
  { name: 'Toronto', lat: 43.6532, lon: -79.3832, tz: 'America/Toronto' },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney' },
]
export const DEFAULT_LOC = CITIES[0]

const pad = n => String(n).padStart(2, '0')
const isoParts = s => s.split('-').map(Number)
export const addDaysIso = (s, n) => { const [y, m, d] = isoParts(s); const t = new Date(Date.UTC(y, m - 1, d + n)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}` }

/** Offset of an IANA zone from UTC at instant `date`, in minutes. */
function tzOffset(tz, date) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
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
export function fmtLocalTime(date, tz) {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(date)
}

const tithiAt = t => Math.floor(A.MoonPhase(t) / 12) + 1 // 1..30
const ayanamsa = date => 23.853 + 0.013969 * ((date.getTime() - 946728000000) / 31557600000)
const sidSign = date => { const l = (((A.SunPosition(date).elon - ayanamsa(date)) % 360) + 360) % 360; return Math.floor(l / 30) }

export const MASA = ['Chaitra', 'Vaiśākha', 'Jyeṣṭha', 'Āṣāḍha', 'Śrāvaṇa', 'Bhādrapada', 'Āśvina', 'Kārtika', 'Mārgaśīrṣa', 'Pauṣa', 'Māgha', 'Phālguna']
// Gauḍīya (pūrṇimānta) month names, indexed like MASA
export const VMONTH = ['Viṣṇu', 'Madhusūdana', 'Trivikrama', 'Vāmana', 'Śrīdhara', 'Hṛṣīkeśa', 'Padmanābha', 'Dāmodara', 'Keśava', 'Nārāyaṇa', 'Mādhava', 'Govinda']
const TITHI = ['Pratipat', 'Dvitīyā', 'Tṛtīyā', 'Caturthī', 'Pañcamī', 'Ṣaṣṭhī', 'Saptamī', 'Aṣṭamī', 'Navamī', 'Daśamī', 'Ekādaśī', 'Dvādaśī', 'Trayodaśī', 'Caturdaśī']
export const tithiName = t => (t === 15 ? 'Pūrṇimā' : t === 30 ? 'Amāvasyā' : TITHI[(t - 1) % 15])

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
// one line of explanation for the holy days of the ācāryas
export const FEST_KIND = name => (/Appearance of Śrīla|Disappearance of/.test(name) ? 'acharya' : 'festival')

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

/** Short description of one day (tithi, paksha, month) for the header. */
export function describeDay(day) {
  if (!day) return null
  const paksha = day.tithi <= 15 ? 'Gaura' : 'Kṛṣṇa'
  const pm = day.tithi <= 15 ? day.masa : (day.masa + 1) % 12 // pūrṇimānta month
  return { tithi: tithiName(day.tithi), paksha, month: day.adhika ? 'Puruṣottama (adhika)' : VMONTH[pm], masa: MASA[pm] }
}

export const ekadashiDates = events => Object.entries(events).filter(([, es]) => es.some(e => e.type === 'ekadashi')).map(([d]) => d).sort()

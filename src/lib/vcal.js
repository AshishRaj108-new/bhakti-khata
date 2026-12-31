// Vaiṣṇava calendar computed for the user's location.
// Tithi is taken at local sunrise (udaya-tithi). Ekādaśī follows the Vaiṣṇava rule that
// Ekādaśī touched by Daśamī at aruṇodaya (96 min before sunrise) is not observed; the fast
// then moves to Dvādaśī. These are calculations: the app always tells users to confirm
// with their local temple calendar, and manually entered dates always take priority.
// The calculation itself is in vcalc.js: it takes seconds on a slow phone, so it runs beside the page (vcal.worker.js).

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
export const isoParts = s => s.split('-').map(Number)
export const addDaysIso = (s, n) => { const [y, m, d] = isoParts(s); const t = new Date(Date.UTC(y, m - 1, d + n)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}` }

export function fmtLocalTime(date, tz) {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(date)
}

export const MASA = ['Chaitra', 'Vaiśākha', 'Jyeṣṭha', 'Āṣāḍha', 'Śrāvaṇa', 'Bhādrapada', 'Āśvina', 'Kārtika', 'Mārgaśīrṣa', 'Pauṣa', 'Māgha', 'Phālguna']
// Gauḍīya (pūrṇimānta) month names, indexed like MASA
export const VMONTH = ['Viṣṇu', 'Madhusūdana', 'Trivikrama', 'Vāmana', 'Śrīdhara', 'Hṛṣīkeśa', 'Padmanābha', 'Dāmodara', 'Keśava', 'Nārāyaṇa', 'Mādhava', 'Govinda']
const TITHI = ['Pratipat', 'Dvitīyā', 'Tṛtīyā', 'Caturthī', 'Pañcamī', 'Ṣaṣṭhī', 'Saptamī', 'Aṣṭamī', 'Navamī', 'Daśamī', 'Ekādaśī', 'Dvādaśī', 'Trayodaśī', 'Caturdaśī']
export const tithiName = t => (t === 15 ? 'Pūrṇimā' : t === 30 ? 'Amāvasyā' : TITHI[(t - 1) % 15])

// one line of explanation for the holy days of the ācāryas
export const FEST_KIND = name => (/Appearance of Śrīla|Disappearance of/.test(name) ? 'acharya' : 'festival')

/** Short description of one day (tithi, paksha, month) for the header. */
export function describeDay(day) {
  if (!day) return null
  const paksha = day.tithi <= 15 ? 'Gaura' : 'Kṛṣṇa'
  const pm = day.tithi <= 15 ? day.masa : (day.masa + 1) % 12 // pūrṇimānta month
  return { tithi: tithiName(day.tithi), paksha, month: day.adhika ? 'Puruṣottama (adhika)' : VMONTH[pm], masa: MASA[pm] }
}

export const ekadashiDates = events => Object.entries(events).filter(([, es]) => es.some(e => e.type === 'ekadashi')).map(([d]) => d).sort()

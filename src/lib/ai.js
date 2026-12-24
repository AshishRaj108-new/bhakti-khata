import { WORKER_URL } from '../config.js'
import { DEMO } from './demo.js'

export const aiAvailable = () => !DEMO && WORKER_URL && !WORKER_URL.startsWith('PASTE')

async function call(st, body) {
  if (DEMO) throw new Error('Free AI needs the full setup (Firebase + reminder worker). In demo mode, use “Copy prompt”, ask Claude, and paste the answer back here.')
  if (!aiAvailable()) throw new Error('The reminder worker URL is not set in config.js yet (README, step 6).')
  const token = await st.idToken()
  let r
  try {
    r = await fetch(`${WORKER_URL}/ai`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
  } catch { throw new Error('Could not reach the reminder worker. Check your internet, or the WORKER_URL in config.js.') }
  const text = await r.text()
  let j = {}
  try { j = JSON.parse(text) } catch { j = { error: text } }
  if (!r.ok) throw new Error(String(j.error || text || `Error ${r.status}`).replace(/^error: /, ''))
  return j
}

/** Ask the free AI (Gemini, through the reminder worker) for a review. */
export const generateReview = (st, prompt, opts = {}) => call(st, { prompt, ...opts })

/** Shrinks an image file and returns { mime, data } (base64 without the prefix). */
export function imageToB64(file, max = 1400) {
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file)
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url)
      resolve({ mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.85).split(',')[1] })
    }
    img.onerror = reject; img.src = url
  })
}

/** Reads screen-time screenshots (Digital Wellbeing / Screen Time) into { total, apps }. */
export async function readScreenTime(st, files) {
  const images = await Promise.all([...files].slice(0, 3).map(f => imageToB64(f)))
  const prompt = 'These are phone screen-time screenshots (Android Digital Wellbeing or iPhone Screen Time) for one day. Read them carefully. Reply with JSON only, no other text, in this shape: {"total": <total screen minutes for the day as a number>, "apps": [{"name": "<app name>", "min": <minutes as a number>}]}. List every app you can read, largest first. Convert hours to minutes (1h 25m = 85). If the total is not shown, add up the apps.'
  const r = await call(st, { prompt, images, json: true })
  let t = String(r.text || '').trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim()
  const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1))
  const apps = (j.apps || []).map(a => ({ name: String(a.name || '').slice(0, 40), min: Math.round(Number(a.min) || 0) })).filter(a => a.name && a.min > 0)
  return { total: Math.round(Number(j.total) || apps.reduce((s, a) => s + a.min, 0)), apps }
}

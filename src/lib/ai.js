import { WORKER_URL, DEMO } from '../config.js'

export const aiAvailable = () => !DEMO && WORKER_URL && !WORKER_URL.startsWith('PASTE')

/** Ask the free AI (Gemini, through the reminder worker) for a review. */
export async function generateReview(st, prompt) {
  if (DEMO) throw new Error('Free AI needs the full setup (Firebase + reminder worker). In demo mode, use “Copy prompt”, ask Claude, and paste the answer back here.')
  if (!aiAvailable()) throw new Error('The reminder worker URL is not set in config.js yet (README, step 6).')
  const token = await st.idToken()
  const r = await fetch(`${WORKER_URL}/ai`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ prompt }) })
  const text = await r.text()
  let j = {}
  try { j = JSON.parse(text) } catch { j = { error: text } }
  if (!r.ok) throw new Error(String(j.error || text || `Error ${r.status}`).replace(/^error: /, ''))
  return j
}

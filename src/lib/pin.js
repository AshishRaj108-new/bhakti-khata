// A timer notification that cannot be swiped away (Android).
// Android lets people swipe any website notification, with one exception: the media player card,
// which stays for as long as something is playing. So while a timer runs, the app plays a silent
// track and shows the timer on that card. Its pause button stops the timer.
// Android lets one app play at a time: if another app starts playing, the card goes and the
// ordinary notification takes over. For that reason it is not used for tags that need sound.
import { artFor } from './notify.js'
import { NATIVE } from './native.js'

const NEEDS_SOUND = new Set(['shravan', 'kirtan', 'phone', 'tv'])
export const canPin = () => !NATIVE && /android/i.test(navigator.userAgent) && 'mediaSession' in navigator
export const pinnable = t => !!t && !NEEDS_SOUND.has(t.act)

let audio = null, want = null, shownId = null, onChange = null, waiting = false

/** 20 seconds of silence (cards are only shown for sounds longer than 5 seconds). */
function silence() {
  const rate = 8000, n = rate * 20, b = new ArrayBuffer(44 + n * 2), v = new DataView(b)
  const s = (o, x) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true)
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))
}

export const isPinned = () => !!(want && audio && !audio.paused)

function retryOnTap() {
  // after a reload the browser allows sound only once the page has been touched
  if (waiting) return
  waiting = true
  const f = () => { waiting = false; removeEventListener('pointerup', f, true); if (want) play() }
  addEventListener('pointerup', f, true)
}
async function play() {
  try { await audio.play(); navigator.mediaSession.playbackState = 'playing'; onChange?.() }
  catch (e) { if (e?.name === 'NotAllowedError') retryOnTap() }
}

/** Show this timer on the card. `onStop` runs when the card's pause button is pressed. */
export async function pin(t, act, { onStop, changed }) {
  want = t; onChange = changed
  const lost = t.kind === 'lost'
  const a = lost ? { label: 'Time lost', icon: 'Hourglass', color: '#e0445a' } : (act || {})
  const at = new Date(t.start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const ms = navigator.mediaSession
  const fresh = shownId !== t.id
  shownId = t.id
  if (!audio) {
    audio = new Audio(silence()); audio.loop = true
    audio.addEventListener('pause', () => { if (want) onChange?.() }) // another app took over the sound
  }
  // the pause button stops the timer; for "time lost" the app still has to ask why, so the card stays
  const stop = () => { if (want?.kind === 'lost') play(); onStop?.(want) }
  for (const k of ['pause', 'stop']) try { ms.setActionHandler(k, stop) } catch {}
  try { ms.setActionHandler('play', () => play()) } catch {}
  if (fresh) await play() // start at once, while the tap that started the timer still counts
  const pic = await artFor(a)
  if (want?.id !== t.id) return
  ms.metadata = new MediaMetadata({ title: lost ? 'Time is being lost' : `${a.label || 'Activity'} · running`, artist: `Since ${at}`, album: 'Bhakti Khata', artwork: [{ src: pic.icon, sizes: '192x192', type: 'image/png' }] })
  // the card's own clock then shows the time since the start
  try { ms.setPositionState({ duration: 86400, playbackRate: 1, position: Math.min(86399, Math.max(0, (Date.now() - t.start) / 1000)) }) } catch {}
}

export function unpin() {
  want = null; shownId = null
  if (!audio) return
  audio.pause()
  const ms = navigator.mediaSession
  ms.metadata = null; ms.playbackState = 'none'
  for (const k of ['play', 'pause', 'stop']) try { ms.setActionHandler(k, null) } catch {}
  audio.removeAttribute('src'); audio.load(); audio = null // releases the card and the sound
}

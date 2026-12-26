// Soft music for the month story: tanpura, bansuri and small bells, written for this app.
// Played through Web Audio, not an <audio> element: that would put a music player in the notification panel.
import url from '../assets/story.mp3'

const KEY = 'bk-story-sound', LEVEL = 0.55
const EDGE = 1, LENGTH = 64 // the file holds a second more on each side, so the loop has no seam

export const songOn = () => { try { return localStorage.getItem(KEY) !== '0' } catch { return true } }

/** Starts softly, if sound is on. Returns { set(on), wake(), stop() }. */
export function playSong() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return { set() {}, wake() {}, stop() {} }
  const ctx = new AC(), gain = ctx.createGain()
  gain.gain.value = 0; gain.connect(ctx.destination)
  let on = songOn(), loaded = null, over = false
  const to = (v, s) => { const n = ctx.currentTime; gain.gain.cancelScheduledValues(n); gain.gain.setValueAtTime(gain.gain.value, n); gain.gain.linearRampToValueAtTime(v, n + s) }
  // loaded only when it is wanted: with sound off nothing is downloaded
  const load = () => (loaded ||= fetch(url).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(buf => {
    if (over) return
    const src = ctx.createBufferSource()
    Object.assign(src, { buffer: buf, loop: true, loopStart: EDGE, loopEnd: EDGE + LENGTH }); src.connect(gain); src.start(0, EDGE)
    if (on) to(LEVEL, 2)
  }).catch(e => { loaded = null; console.warn('story music', e) }))
  const wake = () => { if (on && !over && document.visibilityState === 'visible' && ctx.state !== 'running') ctx.resume().catch(() => {}) }
  const seen = () => { if (document.visibilityState === 'visible') wake(); else if (!over) ctx.suspend().catch(() => {}) }
  document.addEventListener('visibilitychange', seen)
  if (on) { load(); wake() }
  return {
    wake, // phones may hold the sound back until the screen is touched
    set(v) { on = v; try { localStorage.setItem(KEY, v ? '1' : '0') } catch { /* only for this time */ } if (v) { load(); wake(); to(LEVEL, 0.6) } else to(0, 0.3) },
    stop() { over = true; document.removeEventListener('visibilitychange', seen); to(0, 0.5); setTimeout(() => ctx.close().catch(() => {}), 600) },
  }
}

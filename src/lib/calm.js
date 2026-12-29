// Saves the battery: nothing repeats while the app is out of sight, and the screen rests when nobody touches it.
// In the Android app this matters most while a timer runs: its notification keeps the app alive in the background.

/** Runs `f` now and every `ms`, but only while the app can be seen. Returns a function that ends it. */
export function whileVisible(f, ms) {
  let t = null
  const look = () => {
    clearInterval(t)
    if (document.visibilityState === 'visible') { f(); t = setInterval(f, ms) }
  }
  document.addEventListener('visibilitychange', look); look()
  return () => { clearInterval(t); document.removeEventListener('visibilitychange', look) }
}

const REST = 15000
/** The moving background stops 15 seconds after the last touch (index.css, `bk-still`), and stays still while a timer runs. */
export function restScreen(timerRuns) {
  const el = document.documentElement.classList
  if (timerRuns) { el.add('bk-still'); return () => el.remove('bk-still') }
  let last = 0, t = null
  const check = () => {
    const left = REST - (Date.now() - last)
    if (left > 0) t = setTimeout(check, left); else { t = null; el.add('bk-still') }
  }
  const touch = () => { last = Date.now(); if (!t) { el.remove('bk-still'); t = setTimeout(check, REST) } }
  const on = { passive: true, capture: true }, kinds = ['pointerdown', 'scroll', 'keydown']
  kinds.forEach(k => addEventListener(k, touch, on)); touch()
  return () => { clearTimeout(t); kinds.forEach(k => removeEventListener(k, touch, on)); el.remove('bk-still') }
}

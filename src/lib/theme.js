/** Light / dark theme. 'system' follows the phone. Applied as a class on <html>. */
const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null
export function initialTheme() { try { return localStorage.getItem('bk-theme') || 'system' } catch { return 'system' } }
export function applyTheme(choice) {
  try { localStorage.setItem('bk-theme', choice) } catch {}
  const dark = choice === 'dark' || (choice === 'system' && mq?.matches)
  document.documentElement.classList.toggle('dark', !!dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b1024' : '#1b2a6b')
  return dark
}
export function watchSystemTheme(cb) { if (!mq) return () => {}; const f = () => cb(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f) }

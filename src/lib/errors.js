import { APP_VERSION } from './version.js'

/**
 * Sends app errors to the developer (a create-only Firestore collection), so problems on
 * someone's phone can be found and fixed. At most 5 per session, no repeats, no personal data.
 */
export function watchErrors(getStore) {
  const seen = new Set()
  const send = (message, stack) => {
    const m = String(message || 'Unknown error').slice(0, 480)
    if (seen.has(m) || seen.size >= 5) return
    if (/ResizeObserver loop|Script error\.?$|Load failed|NetworkError|Failed to fetch|aborted/i.test(m)) return
    seen.add(m)
    const st = getStore()
    st?.reportError?.({ message: m, stack: String(stack || '').slice(0, 1500), version: APP_VERSION, route: location.hash.slice(0, 60), ua: navigator.userAgent.slice(0, 160) }).catch(() => {})
  }
  const onErr = e => send(e.message, e.error?.stack)
  const onRej = e => send(e.reason?.message || e.reason, e.reason?.stack)
  addEventListener('error', onErr); addEventListener('unhandledrejection', onRej)
  return () => { removeEventListener('error', onErr); removeEventListener('unhandledrejection', onRej) }
}

import { useEffect, useMemo, useState } from 'react'
import { describeDay, fmtLocalTime, DEFAULT_LOC, ekadashiDates, addDaysIso } from './vcal.js'

const KEY = 'bk:vcal:v2' // v2: Vaiṣṇava ācāryas' days added
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } }

/** Calculated beside the page, so the screen never freezes; on the page only if the phone cannot do that. */
const calculate = (...args) => new Promise((ok, no) => {
  const w = new Worker(new URL('./vcal.worker.js', import.meta.url), { type: 'module' })
  w.onmessage = e => { w.terminate(); ok(e.data) }
  w.onerror = e => { w.terminate(); no(e) }
  w.postMessage(args)
}).catch(() => import('./vcalc.js').then(m => m.calendarFor(...args)))

/** About 20 months of the Vaiṣṇava calendar for the user's city: calculated once a month, or when the city changes. */
export function useCalendar(profile, today) {
  const loc = profile?.location || DEFAULT_LOC
  const start = addDaysIso(today.slice(0, 8) + '01', -200).slice(0, 8) + '01'
  const city = `${loc.lat},${loc.lon},${loc.tz},`, id = profile ? city + start : null
  const [made, setMade] = useState(null)
  const old = useMemo(() => { const c = id && kept(); return c?.id?.startsWith(city) ? revive(c, loc) : null }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!id || old?.id === id) return // before the profile is here the city is not known
    let live = true
    calculate(start, addDaysIso(start, 620), { lat: loc.lat, lon: loc.lon, tz: loc.tz }).then(r => {
      const n = { id, ...r }
      try { localStorage.setItem(KEY, JSON.stringify(n)) } catch {}
      if (live) setMade(revive(n, loc))
    }).catch(e => console.warn('calendar', e))
    return () => { live = false }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  return made && made.id === id ? made : old // last month's still reaches a year ahead
}

function revive(c, loc) {
  const events = {}
  for (const [d, es] of Object.entries(c.events)) events[d] = es.map(e => (e.breakFast ? { ...e, breakFast: { date: e.breakFast.date, after: new Date(e.breakFast.after) } } : e))
  return {
    id: c.id, events,
    ekadashi: ekadashiDates(events),
    info(date) {
      const d = c.days[date]
      if (!d) return null
      const x = describeDay({ tithi: d.t, masa: d.m, adhika: !!d.a })
      return { ...x, sunrise: fmtLocalTime(new Date(d.sr), loc.tz) }
    },
  }
}

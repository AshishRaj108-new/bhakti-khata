import { useEffect, useState } from 'react'
import { computeEvents, describeDay, fmtLocalTime, DEFAULT_LOC, ekadashiDates, addDaysIso } from './vcal.js'

const KEY = 'bk:vcal:v2' // v2: Vaiṣṇava ācāryas' days added

/** Computes (and caches) about 20 months of the Vaiṣṇava calendar for the user's location. */
export function useCalendar(profile, today) {
  const loc = profile?.location || DEFAULT_LOC
  const start = addDaysIso(today.slice(0, 8) + '01', -200).slice(0, 8) + '01'
  const end = addDaysIso(start, 620)
  const id = `${loc.lat},${loc.lon},${loc.tz},${start}`
  const [cal, setCal] = useState(() => {
    try { const c = JSON.parse(localStorage.getItem(KEY)); if (c?.id === id) return revive(c, loc) } catch {}
    return null
  })
  useEffect(() => {
    if (cal?.id === id) return
    let live = true
    const run = () => {
      try {
        const { events, days } = computeEvents(start, end, loc)
        for (const es of Object.values(events)) for (const e of es) if (e.breakFast) e.breakFast = { date: e.breakFast.date, after: e.breakFast.after.toISOString() }
        const compact = Object.fromEntries(days.map(d => [d.date, { t: d.tithi, m: d.masa, a: d.adhika ? 1 : 0, sr: d.sunrise.toISOString() }]))
        const c = { id, events, days: compact }
        try { localStorage.setItem(KEY, JSON.stringify(c)) } catch {}
        if (live) setCal(revive(c, loc))
      } catch (e) { console.warn('calendar', e) }
    }
    const h = (window.requestIdleCallback || (f => setTimeout(f, 60)))(run)
    return () => { live = false; window.cancelIdleCallback?.(h) }
  }, [id]) // eslint-disable-line
  return cal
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

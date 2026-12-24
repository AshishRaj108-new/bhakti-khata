import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ChevronLeft, ChevronRight, MoonStar, Sparkles } from 'lucide-react'
import { KINDS, activitiesFor } from '../lib/catalog.js'
import { dayBlocks } from '../lib/ledger.js'
import { dayFilled, monthName, dayName } from '../lib/analysis.js'
import { logicalNow, parseIso, iso, fmtDateLong, fmtDur } from '../lib/time.js'
import { Card, Empty, cx, PageHeader, SectionTitle, ease } from '../components/ui.jsx'
import { useT } from '../lib/i18n.js'

export default function History({ st, profile, onOpenDay, cal }) {
  const t = useT()
  const [all, setAll] = useState(null)
  const today = logicalNow(profile).date
  const [month, setMonth] = useState(today.slice(0, 7))
  const [dir, setDir] = useState(0)
  const { map: ACT } = useMemo(() => activitiesFor(profile), [profile])
  useEffect(() => { st.allDays().then(setAll).catch(() => setAll({})) }, [st])
  const [y, m] = month.split('-').map(Number)
  const cells = useMemo(() => {
    const out = []
    const first = new Date(y, m - 1, 1)
    for (let i = 0; i < first.getDay(); i++) out.push(null)
    for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) out.push(iso(new Date(y, m - 1, d)))
    return out
  }, [y, m])
  const shift = n => { setDir(n); setMonth(iso(new Date(y, m - 1 + n, 1)).slice(0, 7)) }
  const filledCount = all ? cells.filter(c => c && dayFilled(all[c])).length : 0
  const manualEk = new Set(profile.ekadashi || [])
  const ev = cal?.events || {}
  const monthEvents = cells.filter(Boolean).flatMap(d => (ev[d] || []).map(e => ({ ...e, date: d })))
  const maxM = iso(new Date(new Date().getFullYear() + 1, 11, 1)).slice(0, 7)

  return (
    <div className="pb-28">
      <PageHeader eyebrow={t('page.history')} title={t('nav.calendar')} />
      <div className="px-4">
        <Card className="p-4 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div><div className="text-[15px] font-semibold">{monthName(month)}</div><div className="text-xs text-mut num">{filledCount} days logged</div></div>
            <div className="flex gap-1">
              <button className="w-9 h-9 grid place-items-center rounded-xl border border-line hover:bg-line2" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={16} /></button>
              <button className="w-9 h-9 grid place-items-center rounded-xl border border-line hover:bg-line2 disabled:opacity-30" disabled={month >= maxM} onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={16} /></button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-mut mb-1.5">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i}>{d}</div>)}</div>
          {!all ? <Empty>Loading…</Empty> : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={month} className="grid grid-cols-7 gap-1" initial={{ opacity: 0, x: dir * 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -dir * 30 }} transition={{ duration: 0.25, ease }}>
                {cells.map((c, i) => c ? <DayCell key={c} date={c} d={all[c]} profile={profile} future={c > today} today={c === today} ek={(ev[c] || []).some(e => e.type === 'ekadashi') || manualEk.has(c)} fest={(ev[c] || []).some(e => e.type === 'festival')} onClick={() => c <= today && onOpenDay(c)} /> : <div key={i} />)}
              </motion.div>
            </AnimatePresence>
          )}
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-4 pt-3 border-t border-line text-[11px] text-mut">
            {Object.values(KINDS).map(k => <span key={k.label} className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: k.color }} />{k.label}</span>)}
            <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-gold" />Ekādaśī</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-shyam" />Festival</span>
          </div>
        </Card>

        <SectionTitle sub="Your own name for each day; days you didn’t name show the date and tithi">Days of {monthName(month).split(' ')[0]}</SectionTitle>
        <Card className="divide-y divide-line">
          {!all ? <Empty>Loading…</Empty> : (() => {
            const ds = cells.filter(c => c && c <= today).reverse()
            return ds.length ? ds.map((d, i) => {
              const x = all[d], n = dayName(d, x, cal)
              const dev = x ? dayBlocks(x, profile).reduce((a, b) => a + b.kinds.bhakti, 0) : 0
              return (
                <motion.button key={d} onClick={() => onOpenDay(d)} className="w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-line2/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(0.4, i * 0.02) }}>
                  <div className="w-10 text-center shrink-0"><div className="text-[17px] font-semibold num leading-none">{parseIso(d).getDate()}</div><div className="text-[10px] text-mut uppercase mt-0.5">{fmtDateLong(d).slice(0, 3)}</div></div>
                  <div className="flex-1 min-w-0">
                    <div className={cx('text-sm truncate', n.own ? 'font-semibold text-ink' : 'text-mut')}>{n.own ? `“${n.text}”` : n.text}</div>
                    <div className="text-xs text-mut truncate">{dayFilled(x) ? `${fmtDur(dev)} devotion${x?.japa?.rounds ? ` · ${x.japa.rounds} rounds` : ''}${x?.lectures?.length ? ` · ${x.lectures.length} lecture${x.lectures.length > 1 ? 's' : ''}` : ''}` : 'Not logged'}</div>
                  </div>
                  <ChevronRight size={16} className="text-faint shrink-0" />
                </motion.button>
              )
            }) : <Empty>No days yet this month.</Empty>
          })()}
        </Card>

        <SectionTitle sub={`Calculated for ${profile.location?.name || 'Roorkee'} · confirm with your temple calendar`}>Vaiṣṇava calendar</SectionTitle>
        <Card className="divide-y divide-line">
          {monthEvents.length ? monthEvents.map((e, i) => (
            <motion.div key={e.date + e.name} className="flex items-center gap-3 px-4 py-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}>
              <span className={cx('w-9 h-9 rounded-xl grid place-items-center shrink-0 text-white', e.type === 'ekadashi' ? 'bg-gold' : 'bg-shyam')}>{e.type === 'ekadashi' ? <MoonStar size={16} /> : <Sparkles size={16} />}</span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{e.name}</div>
                <div className="text-xs text-mut">{fmtDateLong(e.date)}{e.fast ? ` · ${e.fast}` : ''}</div>
              </div>
            </motion.div>
          )) : <Empty>No Ekādaśī or major festival this month.</Empty>}
        </Card>
      </div>
    </div>
  )
}

function DayCell({ date, d, profile, future, today, ek, fest, onClick }) {
  const kinds = { bhakti: 0, duty: 0, body: 0, waste: 0 }
  if (d) for (const b of dayBlocks(d, profile)) for (const k of Object.keys(kinds)) kinds[k] += b.kinds[k]
  const tot = Object.values(kinds).reduce((a, b) => a + b, 0)
  const filled = dayFilled(d)
  return (
    <button disabled={future} onClick={onClick} title={d?.title || ''}
      className={cx('aspect-square rounded-xl p-1.5 flex flex-col justify-between text-left transition border', filled ? 'bg-card border-line hover:border-shyam2' : 'bg-line2 border-transparent hover:border-line', future && 'opacity-50', today && 'ring-2 ring-shyam ring-offset-1')}>
      <div className="flex items-center justify-between text-[11px] num">
        <span className={cx(filled ? 'text-ink font-semibold' : 'text-faint', today && 'text-shyam')}>{parseIso(date).getDate()}</span>
        <span className="flex gap-0.5">{ek && <span className="w-1.5 h-1.5 rounded-full bg-gold" />}{fest && <span className="w-1.5 h-1.5 rounded-full bg-shyam" />}</span>
      </div>
      {tot > 0 && <div className="flex h-1 rounded-full overflow-hidden gap-px">{Object.entries(KINDS).map(([k, v]) => kinds[k] > 0 && <div key={k} style={{ width: `${(kinds[k] / tot) * 100}%`, background: v.color }} />)}</div>}
    </button>
  )
}

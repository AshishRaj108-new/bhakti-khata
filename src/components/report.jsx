import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { FileText, Image as ImageIcon, Printer, MessageCircle, Loader2 } from 'lucide-react'
import { Sheet, Btn, inputCls, toast, cx } from './ui.jsx'
import { analyze } from '../lib/analysis.js'
import { addDays, dateRange, fmtDate, fmtDur, fmtMin, logicalNow, parseIso } from '../lib/time.js'
import { verseOfDay } from '../lib/catalog.js'
import { statementBlob, shareImage, SITE } from '../lib/cards.js'
import { usePick } from '../lib/i18n.js'
import { NATIVE, shareNative, printPage } from '../lib/native.js'

const PRESETS = [['today', { en: 'Today', hi: 'आज', hg: 'Aaj' }], ['yesterday', { en: 'Yesterday', hi: 'कल', hg: 'Kal' }], ['7', { en: '7 days', hi: '7 दिन', hg: '7 din' }], ['15', { en: '15 days', hi: '15 दिन', hg: '15 din' }], ['month', { en: 'This month', hi: 'यह महीना', hg: 'Is mahine' }], ['custom', { en: 'Choose dates', hi: 'तारीख़ चुनें', hg: 'Date chuno' }]]

function rangeFor(key, today, custom) {
  if (key === 'today') return [today, today]
  if (key === 'yesterday') { const y = addDays(today, -1); return [y, y] }
  if (key === '7') return [addDays(today, -6), today]
  if (key === '15') return [addDays(today, -14), today]
  if (key === 'month') return [today.slice(0, 8) + '01', today]
  const [a, b] = [custom.from || today, custom.to || today].sort()
  return [a, b > today ? today : b]
}
const yr = d => parseIso(d).getFullYear()
const period = (a, b) => a === b ? `${fmtDate(a)} ${yr(a)}` : `${fmtDate(a)}${yr(a) !== yr(b) ? ' ' + yr(a) : ''} – ${fmtDate(b)} ${yr(b)}`

/** Builds the statement: summary tiles, one row per day and totals. */
export function buildStatement(days, dates, profile, today) {
  const a = analyze(days, dates, profile, today)
  const target = Number(profile.roundsTarget) || 16
  const rows = a.perDay.map(p => {
    const hear = p.lectures.reduce((x, l) => x + (Number(l.min) || 0), 0)
    return { date: `${fmtDate(p.date)}`, iso: p.date, devotion: p.filled ? fmtDur(p.bhakti) : '–', japa: p.rounds ? `${p.rounds}` : '–', japaMet: p.rounds >= target, hearing: hear ? fmtDur(hear) : '–', lost: p.waste ? fmtDur(p.waste) : '–', lostMin: p.waste, wake: p.wake != null ? fmtMin(p.wake) : '–', wakeMin: p.wake, bh: p.bhakti, rounds: p.rounds, hear, filled: p.filled }
  })
  const logged = rows.filter(r => r.filled)
  const sum = k => rows.reduce((x, r) => x + (r[k] || 0), 0)
  const n = Math.max(1, logged.length)
  const met = rows.filter(r => r.japaMet).length
  const top = a.lossSources[0]
  const summary = [
    { label: 'Devotion', value: fmtDur(sum('bh')), color: '#0e8a83' },
    { label: 'Per logged day', value: fmtDur(Math.round(sum('bh') / n)) },
    { label: 'Days logged', value: `${logged.length} / ${rows.length}` },
    { label: 'Japa rounds', value: `${sum('rounds')}`, color: '#a67a12' },
    { label: `${target}-round days`, value: `${met} / ${rows.length}` },
    { label: 'Hearing', value: fmtDur(sum('hear')) },
    { label: 'Time lost', value: fmtDur(sum('lostMin')), color: '#c0283d' },
    { label: 'Biggest drain', value: top ? top.label.split(' /')[0] : '–' },
    { label: 'Avg wake-up', value: avgWake(rows) },
  ]
  const total = { devotion: fmtDur(sum('bh')), japa: String(sum('rounds')), hearing: fmtDur(sum('hear')), lost: fmtDur(sum('lostMin')) }
  return { rows, summary, total, verse: verseOfDay(dates[dates.length - 1]), name: profile.name, period: period(dates[0], dates[dates.length - 1]), generated: `${fmtDate(today)} ${yr(today)}` }
}
function avgWake(rows) {
  const w = rows.map(r => r.wakeMin).filter(x => x != null).sort((a, b) => a - b)
  return w.length ? fmtMin(w[Math.floor(w.length / 2)]) : '–'
}
function asText(r) {
  const lines = [`🪔 Bhakti Khata · Sādhana statement`, `${r.name || ''} · ${r.period}`, '']
  for (const s of r.summary) lines.push(`${s.label}: ${s.value}`)
  if (r.rows.length > 1) { lines.push('', 'Date · Devotion · Japa · Hearing · Lost'); for (const x of r.rows) lines.push(`${x.date} · ${x.devotion} · ${x.japa} · ${x.hearing} · ${x.lost}`) }
  lines.push('', `“${r.verse.gist}” — ${r.verse.ref}`, SITE)
  return lines.join('\n')
}

export function ReportSheet({ open, onClose, st, profile, initial = '15', date = null }) {
  const pick = usePick()
  const today = logicalNow(profile).date
  const [key, setKey] = useState(initial)
  const [custom, setCustom] = useState({ from: addDays(today, -6), to: today })
  const [days, setDays] = useState(null)
  const [busy, setBusy] = useState('')
  useEffect(() => { if (open) { setKey(initial); if (date) setCustom({ from: date, to: date }) } }, [open, initial, date])
  const [from, to] = rangeFor(key, today, custom)
  const dates = useMemo(() => dateRange(from, to).slice(-92), [from, to])
  useEffect(() => {
    if (!open) return
    let l = true; setDays(null)
    st.listDays(dates[0], dates[dates.length - 1]).then(d => l && setDays(d || {})).catch(() => l && setDays({}))
    return () => { l = false }
  }, [open, dates[0], dates[dates.length - 1]]) // eslint-disable-line
  const r = useMemo(() => (days ? buildStatement(days, dates, profile, today) : null), [days, dates, profile, today])
  const fname = `bhakti-khata-${dates[0]}${dates.length > 1 ? '_' + dates[dates.length - 1] : ''}`

  const image = async () => {
    setBusy('img')
    try { const b = await statementBlob(r); const res = await shareImage(b, fname + '.png', `Sādhana statement · ${r.period}\n${SITE}`); if (res === 'saved') toast(pick({ en: 'Picture saved to your downloads', hi: 'तस्वीर डाउनलोड में सेव हुई', hg: 'Photo downloads mein save hui' })) }
    catch (e) { toast(`Could not make the picture: ${e?.message || e}`) }
    setBusy('')
  }
  const text = async () => {
    const t = asText(r)
    if (NATIVE) return shareNative({ text: t })
    try { if (navigator.share) { await navigator.share({ text: t }); return } } catch (e) { if (e?.name === 'AbortError') return }
    window.open(`https://wa.me/?text=${encodeURIComponent(t)}`, '_blank', 'noopener')
  }
  const print = () => {
    const w = document.getElementById('bk-print'); if (!w) return
    document.documentElement.classList.add('bk-printing')
    const done = () => { document.documentElement.classList.remove('bk-printing'); removeEventListener('afterprint', done) }
    if (NATIVE) { setTimeout(() => printPage(`Bhakti Khata ${r.period}`).catch(e => toast(String(e?.message || e))), 80); setTimeout(done, 6000); return }
    addEventListener('afterprint', done)
    setTimeout(() => { window.print(); setTimeout(done, 1500) }, 50)
  }

  return (
    <Sheet open={open} onClose={onClose} title={pick({ en: 'Report', hi: 'रिपोर्ट', hg: 'Report' })} subtitle={pick({ en: 'Like a bank statement, for your sādhana', hi: 'बैंक स्टेटमेंट जैसा, आपकी साधना का', hg: 'Bank statement jaisa, aapki sādhana ka' })}
      footer={<div className="grid grid-cols-3 gap-2">
        <Btn disabled={!r || !!busy} onClick={image}>{busy === 'img' ? <Loader2 size={15} className="animate-spin" /> : <ImageIcon size={15} />}{pick({ en: 'Picture', hi: 'तस्वीर', hg: 'Photo' })}</Btn>
        <Btn kind="secondary" disabled={!r} onClick={print}><Printer size={15} />PDF</Btn>
        <Btn kind="secondary" disabled={!r} onClick={text}><MessageCircle size={15} />{pick({ en: 'Text', hi: 'टेक्स्ट', hg: 'Text' })}</Btn>
      </div>}>
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map(([k, l]) => (
          <button key={k} onClick={() => setKey(k)} className={cx('h-9 px-3 rounded-xl border text-[13px] font-medium transition-colors', key === k ? 'bg-shyam text-white border-shyam' : 'bg-card border-line text-ink2 hover:bg-line2')}>{pick(l)}</button>
        ))}
      </div>
      {key === 'custom' && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-2 mt-3">
          <label className="text-[12px] text-mut">{pick({ en: 'From', hi: 'से', hg: 'Se' })}<input type="date" max={today} className={cx(inputCls, 'mt-1')} value={custom.from} onChange={e => setCustom(c => ({ ...c, from: e.target.value }))} /></label>
          <label className="text-[12px] text-mut">{pick({ en: 'To', hi: 'तक', hg: 'Tak' })}<input type="date" max={today} className={cx(inputCls, 'mt-1')} value={custom.to} onChange={e => setCustom(c => ({ ...c, to: e.target.value }))} /></label>
          {dateRange(...[custom.from, custom.to].sort()).length > 92 && <p className="col-span-2 text-[12px] text-mut">Up to 92 days at a time: the last 92 are shown.</p>}
        </motion.div>
      )}
      {!r ? <div className="h-40 grid place-items-center text-mut"><Loader2 className="animate-spin" /></div> : <Statement r={r} />}
      {createPortal(<div id="bk-print" className="bk-print-only"><Statement r={r} print /></div>, document.body)}
    </Sheet>
  )
}

export function Statement({ r, print }) {
  if (!r) return null
  return (
    <div className={cx('mt-4 rounded-2xl border border-line overflow-hidden bg-white text-[#141a33]', print && 'border-0 rounded-none')}>
      <div className="bg-[linear-gradient(135deg,#1b2a6b,#2b3f97)] text-white px-4 py-3 flex items-center gap-3">
        <img src="./icon-192.png" alt="" className="w-10 h-10 rounded-xl" />
        <div className="flex-1 min-w-0"><div className="text-[15px] font-bold leading-tight">Bhakti Khata</div><div className="text-[10px] tracking-[.2em] text-[#e9d9a8] font-semibold">SĀDHANA STATEMENT</div></div>
        <div className="text-right"><div className="text-[13px] font-semibold">{r.name}</div><div className="text-[11px] text-white/75">{r.period}</div></div>
      </div>
      <div className="grid grid-cols-3 gap-1.5 p-3">
        {r.summary.map(s => <div key={s.label} className="rounded-xl bg-[#f4f6fb] px-2.5 py-2"><div className="text-[10.5px] text-[#6b7390] font-medium truncate">{s.label}</div><div className="text-[15px] font-bold num truncate" style={{ color: s.color }}>{s.value}</div></div>)}
      </div>
      <table className="w-full text-[12px] num">
        <thead><tr className="bg-[#1b2a6b] text-white text-left">{['Date', 'Devotion', 'Japa', 'Hearing', 'Lost'].map((h, i) => <th key={h} className={cx('px-3 py-2 font-semibold', i && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody>
          {r.rows.map((x, i) => (
            <tr key={x.iso} className={i % 2 ? 'bg-[#f7f8fc]' : ''}>
              <td className="px-3 py-1.5 font-medium">{x.date}</td><td className="px-3 py-1.5 text-right">{x.devotion}</td>
              <td className={cx('px-3 py-1.5 text-right', x.japaMet && 'text-[#0e8a83] font-semibold')}>{x.japa}</td><td className="px-3 py-1.5 text-right">{x.hearing}</td>
              <td className={cx('px-3 py-1.5 text-right', x.lostMin >= 60 && 'text-[#c0283d] font-semibold')}>{x.lost}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-[#d9deea] font-bold"><td className="px-3 py-2">Total</td><td className="px-3 py-2 text-right">{r.total.devotion}</td><td className="px-3 py-2 text-right">{r.total.japa}</td><td className="px-3 py-2 text-right">{r.total.hearing}</td><td className="px-3 py-2 text-right text-[#c0283d]">{r.total.lost}</td></tr>
        </tbody>
      </table>
      <p className="px-4 py-3 text-[11px] italic text-[#6b7390]">“{r.verse.gist}” — {r.verse.ref}</p>
    </div>
  )
}

export function ReportButton({ onClick, className }) {
  const pick = usePick()
  return <Btn kind="secondary" size="sm" className={className} onClick={onClick}><FileText size={14} />{pick({ en: 'Report', hi: 'रिपोर्ट', hg: 'Report' })}</Btn>
}

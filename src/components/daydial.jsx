import { useEffect, useMemo, useState } from 'react'
import { useScrollLock, useBackClose } from './ui.jsx'
import { motion, AnimatePresence } from 'motion/react'
import { X, Sparkles, Clock, Share2 } from 'lucide-react'
import { fmtMin } from '../lib/time.js'
import { KINDS, activitiesFor } from '../lib/catalog.js'
import { dayBlocks } from '../lib/ledger.js'
import { fmtDur } from '../lib/time.js'

/* ───────── 1. Sky that follows the time of day ───────── */
const SKIES = [
  // [from hour, gradient, label]
  [3, 'radial-gradient(120% 120% at 20% 0%, #26306e 0%, #121a4a 50%, #080d2e 100%)', 'brahma'],
  [6, 'radial-gradient(130% 120% at 80% 100%, #d9893a 0%, #7a4a7c 32%, #2b3f97 62%, #16225e 100%)', 'dawn'],
  [10, 'radial-gradient(120% 120% at 0% 0%, #3d63c9 0%, #2b3f97 45%, #1b2a6b 100%)', 'day'],
  [16, 'radial-gradient(130% 120% at 90% 100%, #e07a3f 0%, #a2456d 30%, #3b2f7f 62%, #1b2a6b 100%)', 'dusk'],
  [19, 'radial-gradient(120% 120% at 0% 0%, #2b3f97 0%, #1b2a6b 45%, #0f1847 100%)', 'night'],
]
export function skyFor(date = new Date(), ekadashi = false) {
  if (ekadashi) return { bg: 'radial-gradient(120% 120% at 0% 0%, #1f8a6a 0%, #0f5f55 45%, #0a3b3c 100%)', key: 'ekadashi', stars: false }
  const h = date.getHours()
  let s = SKIES[SKIES.length - 1]
  for (const x of SKIES) if (h >= x[0]) s = x
  if (h < 3) s = SKIES[SKIES.length - 1]
  return { bg: s[1], key: s[2], stars: s[2] === 'brahma' || s[2] === 'night' }
}

/* ───────── 2. Japa mala: one bead per round of your vow ───────── */
export function MalaRing({ value = 0, max = 16, size = 64 }) {
  const n = Math.max(1, Math.min(max, 32)), r = size / 2 - 6, c = size / 2
  const done = Math.min(value, n), full = value >= max
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`${value} of ${max} rounds`}>
      <circle cx={c} cy={c} r={r} fill="none" stroke="#e7dcc0" strokeWidth="1" />
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2 + Math.PI / n
        const on = i < done
        return (
          <motion.circle key={i} cx={c + r * Math.cos(a)} cy={c + r * Math.sin(a)} r={n > 20 ? 2.4 : 3.3}
            initial={{ scale: 0.4, opacity: 0.4 }} animate={{ scale: 1, opacity: 1, fill: on ? (full ? '#0e8a83' : '#c99a2e') : '#f1ebdb' }}
            transition={{ delay: 0.15 + i * 0.04, duration: 0.35 }} stroke={on ? 'none' : '#d9cba3'} strokeWidth="0.8" style={{ transformOrigin: `${c + r * Math.cos(a)}px ${c + r * Math.sin(a)}px` }} />
        )
      })}
      {/* head bead (sumeru) */}
      <path d={`M ${c - 3.5} ${c - r - 1} L ${c} ${c - r - 7.5} L ${c + 3.5} ${c - r - 1} Z`} fill={full ? '#0e8a83' : '#c99a2e'} />
      {full && <motion.circle cx={c} cy={c} r={r} fill="none" stroke="#0e8a83" strokeWidth="2" initial={{ opacity: 0.6, scale: 1 }} animate={{ opacity: 0, scale: 1.25 }} transition={{ duration: 1.8, repeat: Infinity }} style={{ transformOrigin: 'center' }} />}
      <text x={c} y={c + 1} textAnchor="middle" dominantBaseline="middle" fontSize={size * 0.24} fontWeight="650" fill="#141a33" style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</text>
    </svg>
  )
}

/* ───────── 3. Day dial: the whole 24 hours, coloured by what filled them ───────── */
const ang = m => (((m % 1440) + 1440) % 1440) / 1440 * Math.PI * 2 - Math.PI / 2 // midnight at the top
function arc(cx, cy, r0, r1, m0, m1) {
  const a0 = ang(m0), a1 = ang(m0) + ((m1 - m0) / 1440) * Math.PI * 2
  const large = m1 - m0 > 720 ? 1 : 0
  const p = (r, a) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`
  return `M ${p(r1, a0)} A ${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z`
}

export function daySegments(day, profile) {
  const { map } = activitiesFor(profile)
  const blocks = dayBlocks(day, profile)
  const segs = []
  for (const b of blocks) {
    const inB = (day?.entries || []).map(e => [Math.max(b.start, e.start), Math.min(b.end, e.end), e.act, e.src]).filter(([a, z]) => z > a).sort((x, y) => x[0] - y[0])
    for (const [a, z, act, src] of inB) segs.push({ a, z, act, src: src || 'timer', exact: true, kind: map[act]?.kind || 'duty', color: map[act]?.color, label: map[act]?.label || 'Activity' })
    // typed minutes have no clock time: lay them into the block's free time, in order
    const free = []
    let cur = b.start
    for (const [a, z] of inB) { if (a > cur) free.push([cur, a]); cur = Math.max(cur, z) }
    if (cur < b.end) free.push([cur, b.end])
    let fi = 0, pos = free[0]?.[0]
    for (const [act, min] of Object.entries(b.manual || {})) {
      let left = min
      while (left > 0 && fi < free.length) {
        const room = free[fi][1] - pos, take = Math.min(room, left)
        if (take > 0) segs.push({ a: pos, z: pos + take, act, exact: false, kind: map[act]?.kind || 'duty', color: map[act]?.color, label: map[act]?.label || 'Activity' })
        left -= take; pos += take
        if (pos >= free[fi][1]) { fi++; pos = free[fi]?.[0] }
      }
    }
  }
  return { segs, wake: blocks[0]?.start ?? 240, bed: blocks[blocks.length - 1]?.end ?? 1290 }
}

/** A small moon at midnight and a small sun at noon, inside the ring: which half is night is seen at once. */
function SunMoon({ c, r, k = 1 }) {
  return (
    <g aria-hidden="true">
      <path transform={`translate(${c - 5.4 * k} ${c - r - 5.4 * k}) scale(${0.45 * k})`} d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="#7482bd" />
      <g transform={`translate(${c} ${c + r}) scale(${k})`} fill="#c99a2e" stroke="#c99a2e" strokeWidth="1.2" strokeLinecap="round">
        <circle r="2.5" stroke="none" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map(d => <path key={d} d="M0 -4.2V-5.4" transform={`rotate(${d})`} />)}
      </g>
    </g>
  )
}

export function DayDial({ day, profile, isToday, nowMin, size = 210 }) {
  const { segs, wake, bed } = useMemo(() => daySegments(day, profile), [day, profile])
  const c = size / 2, r1 = size / 2 - 14, r0 = r1 - 22
  const tot = k => segs.filter(s => s.kind === k).reduce((x, s) => x + s.z - s.a, 0)
  const bhakti = tot('bhakti')
  const hand = nowMin != null ? ang(nowMin) : null
  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" role="img" aria-label="Your day on a 24-hour dial">
        {/* empty track */}
        <circle cx={c} cy={c} r={(r0 + r1) / 2} fill="none" stroke="#eef0f6" strokeWidth={r1 - r0} />
        {/* sleep */}
        <path d={arc(c, c, r0, r1, bed, wake + 1440)} fill="#1b2a6b" opacity="0.12" />
        {segs.map((s, i) => (
          <motion.path key={i} d={arc(c, c, r0, r1, s.a, s.z)} fill={s.color || KINDS[s.kind]?.color}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 + Math.min(i, 30) * 0.03, duration: 0.4 }} />
        ))}
        {/* hour ticks */}
        {[0, 6, 12, 18].map(h => {
          const a = ang(h * 60), rr = r1 + 8
          return <text key={h} x={c + rr * Math.cos(a)} y={c + rr * Math.sin(a)} textAnchor="middle" dominantBaseline="middle" fontSize="9" fill="#8a91a8">{['12a', '6a', '12p', '6p'][h / 6]}</text>
        })}
        {Array.from({ length: 24 }, (_, h) => { const a = ang(h * 60); return <line key={h} x1={c + (r0 - 4) * Math.cos(a)} y1={c + (r0 - 4) * Math.sin(a)} x2={c + (r0 - (h % 6 ? 6 : 9)) * Math.cos(a)} y2={c + (r0 - (h % 6 ? 6 : 9)) * Math.sin(a)} stroke="#c7ccdb" strokeWidth="1" /> })}
        <SunMoon c={c} r={r0 - 17} />
        {isToday && hand != null && (
          <g>
            <line x1={c} y1={c} x2={c + (r1 + 2) * Math.cos(hand)} y2={c + (r1 + 2) * Math.sin(hand)} stroke="#c99a2e" strokeWidth="2" strokeLinecap="round" />
            <circle cx={c} cy={c} r="3.5" fill="#c99a2e" />
          </g>
        )}
        <text x={c} y={c - 9} textAnchor="middle" fontSize="10.5" fill="#8a91a8">Devotion</text>
        <text x={c} y={c + 10} textAnchor="middle" fontSize="18" fontWeight="650" fill="#0e8a83" style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtDur(bhakti)}</text>
      </svg>
      <ul className="space-y-2 text-[13px] min-w-0">
        {['bhakti', 'duty', 'body', 'waste'].map(k => (
          <li key={k} className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: KINDS[k].color }} /><span className="text-ink2 flex-1">{KINDS[k].label}</span><span className="num font-medium">{fmtDur(tot(k))}</span></li>
        ))}
        <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full shrink-0 bg-shyam/20" /><span className="text-ink2 flex-1">Sleep</span></li>
      </ul>
    </div>
  )
}

/* ───────── Zoomed dial: opens from the small one, spins in, every slice can be tapped ───────── */
export function DayDialZoom({ open, onClose, day, profile, isToday, nowMin, onFill, onReport }) {
  const { segs, wake, bed } = useMemo(() => daySegments(day, profile), [day, profile])
  const [sel, setSel] = useState(null)
  useScrollLock(open)
  useBackClose(open, onClose)
  useEffect(() => { if (!open) setSel(null) }, [open])
  // the dial stays in view while the list scrolls; on short screens it is drawn a little smaller
  const [size, setSize] = useState(300)
  useEffect(() => { const f = () => setSize(innerHeight < 700 ? 230 : innerHeight < 800 ? 260 : 300); f(); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const c = size / 2, r1 = size / 2 - 22, r0 = r1 - (size < 280 ? 32 : 40)
  // merge touching slices of the same activity for the list
  const list = useMemo(() => {
    const out = []
    for (const s of [...segs].sort((a, b) => a.a - b.a)) {
      const l = out[out.length - 1]
      if (l && l.act === s.act && l.z === s.a && l.exact === s.exact) l.z = s.z; else out.push({ ...s })
    }
    return out
  }, [segs])
  const awake = Math.max(0, (bed - wake))
  const logged = segs.reduce((x, s) => x + s.z - s.a, 0)
  const upto = isToday && nowMin != null ? Math.min(bed, Math.max(wake, nowMin)) : bed
  const missing = Math.max(0, (upto - wake) - segs.filter(s => s.a < upto).reduce((x, s) => x + Math.min(s.z, upto) - s.a, 0))
  const cur = sel != null ? list[sel] : null
  const hand = nowMin != null ? ang(nowMin) : null
  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-modal="true" aria-label="Your day" className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-[#0b1030]/60" onClick={onClose} />
          <motion.div layoutId="day-dial" className="relative w-full max-w-lg h-[92dvh] sm:h-auto sm:max-h-[92dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl"
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
            <div className="shrink-0 touch-none">
            <div className="flex items-center justify-between px-5 pt-4 pb-2 bg-white">
               <div><div className="text-[17px] font-semibold">Your day</div><div className="text-[12px] text-mut">Tap a slice to see it</div></div>
              <div className="flex items-center gap-1.5">
              {onReport && <button onClick={onReport} className="h-9 px-3 rounded-full bg-line2 hover:bg-line text-[13px] font-medium inline-flex items-center gap-1.5"><Share2 size={14} />Report</button>}
              <button aria-label="Close" onClick={onClose} className="w-9 h-9 grid place-items-center rounded-full bg-line2 hover:bg-line"><X size={17} /></button>
              </div>
            </div>
            <div className="flex justify-center py-2">
              <motion.svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} initial={{ rotate: -140, scale: 0.6, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 90, damping: 16, delay: 0.05 }} role="img" aria-label="24-hour dial">
                <circle cx={c} cy={c} r={(r0 + r1) / 2} fill="none" stroke="#eef0f6" strokeWidth={r1 - r0} />
                <path d={arc(c, c, r0, r1, bed, wake + 1440)} fill="#1b2a6b" opacity="0.14" />
                {list.map((s, i) => (
                  <motion.path key={i} d={arc(c, c, sel === i ? r0 - 4 : r0, sel === i ? r1 + 6 : r1, s.a, s.z)} fill={s.color || KINDS[s.kind]?.color}
                    opacity={sel == null || sel === i ? (s.exact ? 1 : 0.7) : 0.25} style={{ cursor: 'pointer' }} onClick={() => setSel(x => (x === i ? null : i))}
                    initial={{ opacity: 0 }} animate={{ opacity: sel == null || sel === i ? (s.exact ? 1 : 0.7) : 0.25 }} transition={{ delay: 0.35 + Math.min(i, 40) * 0.035, duration: 0.3 }} />
                ))}
                {Array.from({ length: 24 }, (_, h) => { const a = ang(h * 60); return <line key={h} x1={c + (r0 - 5) * Math.cos(a)} y1={c + (r0 - 5) * Math.sin(a)} x2={c + (r0 - (h % 6 ? 9 : 14)) * Math.cos(a)} y2={c + (r0 - (h % 6 ? 9 : 14)) * Math.sin(a)} stroke="#c7ccdb" strokeWidth="1.2" /> })}
                {[0, 3, 6, 9, 12, 15, 18, 21].map(h => { const a = ang(h * 60), rr = r1 + 13; return <text key={h} x={c + rr * Math.cos(a)} y={c + rr * Math.sin(a)} textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="#8a91a8">{h === 0 ? '12a' : h === 12 ? '12p' : h < 12 ? `${h}a` : `${h - 12}p`}</text> })}
                <SunMoon c={c} r={r0 - 22} k={size < 280 ? 1 : 1.35} />
                {isToday && hand != null && (
                  <motion.g initial={{ rotate: -360 }} animate={{ rotate: 0 }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.2 }} style={{ transformOrigin: `${c}px ${c}px` }}>
                    <line x1={c} y1={c} x2={c + (r1 + 4) * Math.cos(hand)} y2={c + (r1 + 4) * Math.sin(hand)} stroke="#c99a2e" strokeWidth="2.5" strokeLinecap="round" />
                    <circle cx={c} cy={c} r="4.5" fill="#c99a2e" />
                  </motion.g>
                )}
                <AnimatePresence mode="wait">
                  <motion.g key={sel ?? 'all'} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }} style={{ transformOrigin: `${c}px ${c}px` }}>
                    {cur ? <>
                      <text x={c} y={c - 22} textAnchor="middle" fontSize="12" fontWeight="600" fill={cur.color}>{cur.label.length > 18 ? cur.label.slice(0, 17) + '…' : cur.label}</text>
                      <text x={c} y={c + 2} textAnchor="middle" fontSize="22" fontWeight="650" fill="#141a33" style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtDur(cur.z - cur.a)}</text>
                      <text x={c} y={c + 22} textAnchor="middle" fontSize="11" fill="#8a91a8">{cur.exact ? `${fmtMin(cur.a)} – ${fmtMin(cur.z)}` : 'typed, time approximate'}</text>
                    </> : <>
                      <text x={c} y={c - 14} textAnchor="middle" fontSize="11" fill="#8a91a8">Logged today</text>
                      <text x={c} y={c + 10} textAnchor="middle" fontSize="24" fontWeight="650" fill="#141a33" style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtDur(logged)}</text>
                      <text x={c} y={c + 28} textAnchor="middle" fontSize="11" fill="#8a91a8">of {fmtDur(awake)} awake</text>
                    </>}
                  </motion.g>
                </AnimatePresence>
              </motion.svg>
            </div>
            {missing >= 15 && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="mx-5 mb-3 flex items-center gap-3 rounded-2xl bg-gold-soft border border-[#ecd9a6] p-3">
                <Clock size={18} className="text-gold shrink-0" />
                <div className="flex-1 text-[13px]"><b>{fmtDur(missing)}</b> {isToday ? 'so far is' : 'is'} not logged yet.</div>
                {onFill && <button onClick={() => { onClose(); onFill() }} className="h-8 px-3 rounded-lg bg-white text-[12px] font-medium inline-flex items-center gap-1.5 shadow-sm"><Sparkles size={13} />AI fill</button>}
              </motion.div>
            )}
            </div>
            <ul className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-1 space-y-1.5 border-t border-line">
              {list.map((s, i) => (
                <motion.li key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45 + Math.min(i, 20) * 0.04 }}>
                  <button onClick={() => setSel(x => (x === i ? null : i))} className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${sel === i ? 'bg-line2' : 'hover:bg-line2/60'}`}>
                    <span className="w-1.5 self-stretch rounded-full" style={{ background: s.color }} />
                    <span className="flex-1 min-w-0"><span className="block text-[14px] font-medium truncate">{s.label}</span><span className="block text-[12px] text-mut num">{s.exact ? `${fmtMin(s.a)} – ${fmtMin(s.z)}` : 'Typed minutes · time approximate'}</span></span>
                    <span className="text-[13px] num font-medium">{fmtDur(s.z - s.a)}</span>
                  </button>
                </motion.li>
              ))}
              {!list.length && <li className="text-[13px] text-mut text-center py-6">Nothing logged yet.</li>}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

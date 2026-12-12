import { useMemo } from 'react'
import { motion } from 'motion/react'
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
    const inB = (day?.entries || []).map(e => [Math.max(b.start, e.start), Math.min(b.end, e.end), e.act]).filter(([a, z]) => z > a).sort((x, y) => x[0] - y[0])
    for (const [a, z, act] of inB) segs.push({ a, z, kind: map[act]?.kind || 'duty' })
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
        if (take > 0) segs.push({ a: pos, z: pos + take, kind: map[act]?.kind || 'duty' })
        left -= take; pos += take
        if (pos >= free[fi][1]) { fi++; pos = free[fi]?.[0] }
      }
    }
  }
  return { segs, wake: blocks[0]?.start ?? 240, bed: blocks[blocks.length - 1]?.end ?? 1290 }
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
          <motion.path key={i} d={arc(c, c, r0, r1, s.a, s.z)} fill={KINDS[s.kind]?.color}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 + Math.min(i, 30) * 0.03, duration: 0.4 }} />
        ))}
        {/* hour ticks */}
        {[0, 6, 12, 18].map(h => {
          const a = ang(h * 60), rr = r1 + 8
          return <text key={h} x={c + rr * Math.cos(a)} y={c + rr * Math.sin(a)} textAnchor="middle" dominantBaseline="middle" fontSize="9" fill="#8a91a8">{['12a', '6a', '12p', '6p'][h / 6]}</text>
        })}
        {Array.from({ length: 24 }, (_, h) => { const a = ang(h * 60); return <line key={h} x1={c + (r0 - 4) * Math.cos(a)} y1={c + (r0 - 4) * Math.sin(a)} x2={c + (r0 - (h % 6 ? 6 : 9)) * Math.cos(a)} y2={c + (r0 - (h % 6 ? 6 : 9)) * Math.sin(a)} stroke="#c7ccdb" strokeWidth="1" /> })}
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

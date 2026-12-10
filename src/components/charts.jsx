import { motion } from 'motion/react'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { KINDS } from '../lib/catalog.js'
import { fmtDur, dayShort, parseIso } from '../lib/time.js'
import { cx, ease, CountUp } from './ui.jsx'
import { Ico } from './icons.jsx'

const C = { good: '#0e8a83', bad: '#e0445a', gold: '#c99a2e', ink: '#141a33', shyam: '#1b2a6b', line: '#e5e8f1', mut: '#6b7290', empty: '#f1f3f8' }
const grow = (pct, delay = 0) => ({ initial: { width: 0 }, whileInView: { width: `${pct}%` }, viewport: { once: true }, transition: { duration: 0.8, ease, delay } })

function mix(a, b, t) {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const x = p(a), y = p(b)
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

export function Heatmap({ perDay, blocks, mode = 'bhakti', onDay, events = {} }) {
  const color = mode === 'bhakti' ? C.good : C.bad
  return (
    <div>
      <div className="grid gap-1 items-center" style={{ gridTemplateColumns: `3.6rem repeat(${blocks.length}, 1fr)` }}>
        <div />
        {blocks.map(b => <div key={b.i} className="text-[10px] text-mut text-center leading-tight num">{b.short}</div>)}
        {perDay.map((p, r) => (
          <Row key={p.date} p={p} r={r} color={color} mode={mode} onDay={onDay} ek={(events[p.date] || []).some(e => e.type === 'ekadashi')} />
        ))}
      </div>
      <div className="flex items-center gap-1.5 mt-3 text-[11px] text-mut flex-wrap">
        <span>Less</span>
        {[0.15, 0.4, 0.65, 0.9].map(t => <span key={t} className="w-4 h-3 rounded-[3px]" style={{ background: mix('#ffffff', color, t) }} />)}
        <span>More</span>
        <span className="ml-auto inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-gold" />Ekādaśī</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-[3px] border border-line" style={{ background: C.empty }} />Not logged</span>
      </div>
    </div>
  )
}
function Row({ p, r, color, mode, onDay, ek }) {
  return (
    <>
      <button className="text-[11px] text-mut text-left num leading-tight flex items-center gap-1" onClick={() => onDay?.(p.date)}>
        <span className="font-medium text-ink">{parseIso(p.date).getDate()}</span> {dayShort(p.date)}{ek && <span className="w-1.5 h-1.5 rounded-full bg-gold" />}
      </button>
      {p.blocks.map((b, i) => {
        const v = mode === 'bhakti' ? b.kinds.bhakti : b.kinds.waste + (i >= 1 && i <= 3 ? b.neend : 0)
        const t = Math.min(1, v / (mode === 'bhakti' ? 150 : 120))
        return (
          <motion.button key={mode + i} onClick={() => onDay?.(p.date)} title={b.filled ? fmtDur(v) : 'Not logged'} aria-label={b.filled ? fmtDur(v) : 'Not logged'}
            initial={{ opacity: 0, scale: 0.6 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.35, ease, delay: Math.min(0.6, r * 0.025 + i * 0.03) }}
            className="h-6 rounded-[5px]" style={{ background: b.filled ? mix('#ffffff', color, 0.08 + t * 0.92) : C.empty }} />
        )
      })}
    </>
  )
}

export function HBars({ items, max, fmt = v => fmtDur(v), color = C.shyam }) {
  const m = max || Math.max(1, ...items.map(i => i.value))
  return (
    <div className="space-y-3.5">
      {items.map((it, k) => (
        <div key={k}>
          <div className="flex items-center justify-between text-[13px] mb-1.5">
            <span className="inline-flex items-center gap-2 truncate text-ink2">{it.icon && <Ico name={it.icon} size={15} className="text-mut shrink-0" />}{it.label}</span>
            <span className="num text-ink font-medium shrink-0 ml-2">{fmt(it.value)}</span>
          </div>
          <div className="h-2 rounded-full bg-line2 overflow-hidden"><motion.div className="h-full rounded-full" style={{ background: it.color || color }} {...grow(Math.max(2, (it.value / m) * 100), k * 0.05)} /></div>
        </div>
      ))}
    </div>
  )
}

export function BlockBars({ blockAvg, anchorI }) {
  const m = Math.max(60, ...blockAvg.map(b => Math.max(b.bhakti, b.loss)))
  return (
    <div className="divide-y divide-line">
      {blockAvg.map(b => (
        <div key={b.i} className="py-3 first:pt-0 last:pb-0">
          <div className="flex items-center justify-between text-[13px] mb-2">
            <span className="font-medium num">{b.label}</span>
            {b.i === anchorI ? <span className="text-[11px] font-semibold text-bad bg-bad-soft rounded-md px-2 py-0.5">Anchor</span> : !b.n ? <span className="text-[11px] text-mut">No data</span> : <span className="text-[11px] text-mut">{b.name}</span>}
          </div>
          <Bar v={b.bhakti} m={m} color={C.good} label="Devotion" d={b.i * 0.06} />
          <Bar v={b.loss} m={m} color={C.bad} label="Lost + naps" d={b.i * 0.06 + 0.05} />
        </div>
      ))}
    </div>
  )
}
function Bar({ v, m, color, label, d }) {
  return (
    <div className="flex items-center gap-3 text-[12px] text-mut mt-1">
      <span className="w-20 shrink-0">{label}</span>
      <div className="flex-1 h-2 rounded-full bg-line2 overflow-hidden"><motion.div className="h-full rounded-full" style={{ background: color }} {...grow(Math.max(1, (v / m) * 100), d)} /></div>
      <span className="w-14 text-right num text-ink">{fmtDur(v)}</span>
    </div>
  )
}

export function KindBar({ totals }) {
  const tot = Object.values(totals).reduce((a, b) => a + b, 0) || 1
  return (
    <div>
      <div className="flex h-3 rounded-full overflow-hidden bg-line2 gap-0.5">
        {Object.entries(KINDS).map(([k, v], i) => totals[k] > 0 && <motion.div key={k} style={{ background: v.color }} {...grow((totals[k] / tot) * 100, i * 0.08)} title={v.label} />)}
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-3 text-[13px]">
        {Object.entries(KINDS).map(([k, v]) => (
          <div key={k} className="flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: v.color }} /><span className="flex-1 text-ink2">{v.label}</span><span className="num font-medium">{Math.round((totals[k] / tot) * 100)}%</span></div>
        ))}
      </div>
    </div>
  )
}

export function DailyColumns({ perDay }) {
  const W = 320, H = 150, mid = 92, n = perDay.length
  const maxUp = Math.max(120, ...perDay.map(p => p.bhakti))
  const maxDn = Math.max(60, ...perDay.map(p => p.waste))
  const slot = (W - 30) / n
  const bw = Math.min(12, slot - 2)
  const x = i => 28 + i * slot + (slot - bw) / 2
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Daily devotion and time lost">
      <line x1="26" x2={W} y1={mid} y2={mid} stroke={C.line} />
      <text x="0" y="12" fontSize="9" fill={C.mut}>{Math.round(maxUp / 6) / 10}h</text>
      <text x="0" y={mid + 3} fontSize="9" fill={C.mut}>0</text>
      <text x="0" y={H - 14} fontSize="9" fill={C.mut}>{Math.round(maxDn / 6) / 10}h</text>
      {perDay.map((p, i) => {
        const up = (p.bhakti / maxUp) * (mid - 8), dn = (p.waste / maxDn) * (H - mid - 22)
        const d = Math.min(0.8, i * 0.02)
        return (
          <g key={p.date}>
            {!p.filled && <rect x={x(i)} y={mid - 2} width={bw} height="4" rx="1.5" fill={C.line} />}
            {p.bhakti > 0 && <motion.rect x={x(i)} width={bw} rx="2" fill={C.good} initial={{ y: mid, height: 0 }} whileInView={{ y: mid - up, height: up }} viewport={{ once: true }} transition={{ duration: 0.7, ease, delay: d }}><title>{p.date}: devotion {fmtDur(p.bhakti)}</title></motion.rect>}
            {p.waste > 0 && <motion.rect x={x(i)} y={mid + 1} width={bw} rx="2" fill={C.bad} opacity=".85" initial={{ height: 0 }} whileInView={{ height: dn }} viewport={{ once: true }} transition={{ duration: 0.7, ease, delay: d + 0.1 }}><title>{p.date}: lost {fmtDur(p.waste)}</title></motion.rect>}
            {(n <= 16 || i % 5 === 0) && <text x={x(i) + bw / 2} y={H - 2} fontSize="8.5" textAnchor="middle" fill={C.mut}>{parseIso(p.date).getDate()}</text>}
          </g>
        )
      })}
    </svg>
  )
}

export function LineChart({ labels, series, yFmt = v => v, invert = false, height = 150 }) {
  const W = 320, H = height, L = 42, R = 22, T = 10, B = 22
  const all = series.flatMap(s => s.values).filter(v => v != null)
  if (!all.length) return <div className="text-[13px] text-mut py-6 text-center">Not enough data yet</div>
  let lo = Math.min(...all), hi = Math.max(...all)
  if (hi - lo < 1e-6) { lo -= 1; hi += 1 }
  const nonneg = lo >= 0
  const pad = (hi - lo) * 0.12; lo -= pad; hi += pad
  if (nonneg) lo = Math.max(0, lo)
  const n = labels.length
  const xs = i => L + (n === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1))
  const ys = v => { const t = (v - lo) / (hi - lo); return invert ? T + t * (H - T - B) : H - B - t * (H - T - B) }
  const ticks = [0, 0.5, 1].map(t => lo + t * (hi - lo))
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img">
        {ticks.map((v, k) => <g key={k}><line x1={L} x2={W - R} y1={ys(v)} y2={ys(v)} stroke={C.line} strokeDasharray="2 3" /><text x={L - 6} y={ys(v) + 3} fontSize="9" textAnchor="end" fill={C.mut}>{yFmt(v)}</text></g>)}
        {series.map(s => {
          const pts = s.values.map((v, i) => (v == null ? null : [xs(i), ys(v)]))
          const segs = []; let cur = []
          pts.forEach(p => { if (p) cur.push(p); else if (cur.length) { segs.push(cur); cur = [] } })
          if (cur.length) segs.push(cur)
          return (
            <g key={s.name}>
              {segs.map((sg, k) => <motion.path key={k} d={'M' + sg.map(p => p.join(',')).join(' L')} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"
                initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, ease }} />)}
              {pts.map((p, i) => p && <motion.circle key={i} cx={p[0]} cy={p[1]} r="3" fill="#fff" stroke={s.color} strokeWidth="1.8" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.03 }}><title>{labels[i]}: {yFmt(s.values[i])}</title></motion.circle>)}
            </g>
          )
        })}
        {labels.map((l, i) => (n <= 8 || i % Math.ceil(n / 8) === 0) && <text key={i} x={xs(i)} y={H - 6} fontSize="9" textAnchor="middle" fill={C.mut}>{l}</text>)}
      </svg>
      {series.length > 1 && <div className="flex gap-4 text-xs text-mut mt-1 justify-center">{series.map(s => <span key={s.name} className="inline-flex items-center gap-1.5"><span className="w-3 h-0.5 rounded" style={{ background: s.color }} />{s.name}</span>)}</div>}
    </div>
  )
}

export function JapaCalendar({ perDay, target }) {
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {perDay.map((p, i) => {
        const ok = p.rounds >= target
        return (
          <motion.div key={p.date} title={`${p.date}: ${p.rounds} rounds`} initial={{ opacity: 0, y: 6 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: Math.min(0.5, i * 0.02), duration: 0.3 }}
            className={cx('rounded-lg py-1.5 text-center', p.rounds ? (ok ? 'bg-good-soft' : 'bg-gold-soft') : 'bg-line2')}>
            <div className="text-[10px] text-mut num">{parseIso(p.date).getDate()}</div>
            <div className={cx('text-[13px] font-semibold num', p.rounds ? (ok ? 'text-good' : 'text-[#9a7420]') : 'text-faint')}>{p.rounds || '–'}</div>
            <div className="flex justify-center gap-px h-1.5 mt-0.5">{Array.from({ length: p.stars }).map((_, k) => <span key={k} className="w-1 h-1 rounded-full bg-gold" />)}</div>
          </motion.div>
        )
      })}
    </div>
  )
}

export function Delta({ v, better = 'up', fmt = x => x, threshold = 0 }) {
  if (v == null || Math.abs(v) <= threshold) return <span className="text-xs text-mut">No change</span>
  const good = better === 'up' ? v > 0 : v < 0
  const I = v > 0 ? TrendingUp : TrendingDown
  return <span className={cx('inline-flex items-center gap-1 text-xs font-medium', good ? 'text-good' : 'text-bad')}><I size={13} />{fmt(Math.abs(v))}</span>
}

export function Stat({ label, value, raw, format, sub, delta }) {
  return (
    <div className="p-4">
      <div className="text-xs text-mut">{label}</div>
      <div className="text-[22px] font-semibold tracking-tight num mt-1 leading-none">{raw != null && format ? <CountUp value={raw} format={format} /> : value}</div>
      <div className="flex items-center gap-2 mt-2 min-h-4 flex-wrap">{delta}{sub && <span className="text-xs text-mut">{sub}</span>}</div>
    </div>
  )
}

export function StatGrid({ children, className }) {
  const items = (Array.isArray(children) ? children : [children]).filter(Boolean)
  return (
    <div className={cx('grid grid-cols-2', className)}>
      {items.map((c, i) => <div key={i} className={cx(i % 2 === 1 && 'border-l border-line', i >= 2 && 'border-t border-line')}>{c}</div>)}
    </div>
  )
}

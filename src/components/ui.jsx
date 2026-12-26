import { useEffect, useId, useRef, useState } from 'react'
import { buzz } from '../lib/catalog.js'
import { motion, AnimatePresence, animate, useInView, useReducedMotionConfig as useReducedMotion } from 'motion/react'
import { X, Minus, Plus, Star } from 'lucide-react'

export const cx = (...a) => a.filter(Boolean).join(' ')
export const spring = { type: 'spring', stiffness: 420, damping: 34 }
export const ease = [0.22, 1, 0.36, 1]

/** Card that rises into view the first time it is seen. */
// Bento stagger: cards that come into view together rise one after another, 90 ms apart
let batchAt = 0, batchN = 0
const nextSlot = () => { const t = performance.now(); if (t - batchAt > 180) batchN = 0; batchAt = t; return Math.min(batchN++, 5) }
const easeOut = [0.16, 1, 0.3, 1]

export function Card({ className, children, delay = 0, as = 'div', ...p }) {
  const M = motion[as] || motion.div
  const ref = useRef(null)
  const seen = useInView(ref, { once: true, margin: '0px 0px -30px 0px' })
  const reduceCards = useReducedMotion()
  const [slot, setSlot] = useState(null)
  useEffect(() => { if (seen && slot == null) setSlot(nextSlot()) }, [seen, slot])
  return (
    <M ref={ref} initial={reduceCards ? false : { opacity: 0, y: 22 }} animate={slot != null ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 0.6, ease: easeOut, delay: delay + (slot || 0) * 0.09 }}
      whileHover={{ y: -3, transition: { type: 'spring', stiffness: 400, damping: 26 } }} whileTap={p.onClick ? { scale: 0.985 } : undefined}
      className={cx('rounded-2xl bg-white/[0.88] border border-white/70 ring-1 ring-line/70 shadow-[0_1px_2px_rgba(20,26,51,0.04),0_10px_30px_-14px_rgba(27,42,107,0.18)] transition-shadow duration-300 hover:shadow-[0_2px_4px_rgba(20,26,51,0.05),0_22px_44px_-16px_rgba(27,42,107,0.32)] hover:ring-shyam/15', className)} {...p}>
      {children}
    </M>
  )
}

export function Btn({ kind = 'primary', size = 'md', className, children, ...p }) {
  const k = {
    primary: 'bg-shyam text-white hover:bg-shyam2 shadow-[0_6px_16px_-8px_rgba(27,42,107,0.6)]',
    gold: 'bg-gold text-white hover:bg-[#b5891f] shadow-[0_6px_16px_-8px_rgba(201,154,46,0.7)]',
    secondary: 'bg-card text-ink border border-line hover:bg-line2',
    ghost: 'bg-transparent text-ink2 hover:bg-line2',
    danger: 'bg-transparent text-bad hover:bg-bad-soft',
    light: 'bg-white/15 text-white hover:bg-white/25 backdrop-blur',
  }[kind]
  const s = { sm: 'h-8 px-3 text-[13px] rounded-lg', md: 'h-10 px-4 text-sm rounded-xl', lg: 'h-12 px-5 text-[15px] rounded-xl' }[size]
  return (
    <motion.button whileTap={{ scale: 0.97 }} transition={spring}
      className={cx('inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none', k, s, className)} {...p}>
      {children}
    </motion.button>
  )
}

export function Chip({ on, onClick, children, color, className }) {
  return (
    <motion.button type="button" onClick={e => { buzz(); onClick?.(e) }} aria-pressed={!!on} whileTap={{ scale: 0.95 }} whileHover={{ y: -1 }} transition={spring}
      className={cx('inline-flex items-center gap-1.5 rounded-xl border px-3 h-9 text-[13px] font-medium transition-colors select-none', on ? 'text-white border-transparent shadow-sm' : 'bg-card border-line text-ink2 hover:bg-line2', className)}
      style={on ? { background: color || 'var(--color-shyam)' } : undefined}>
      {children}
    </motion.button>
  )
}

export function Segmented({ value, onChange, options, className }) {
  const id = useId()
  return (
    <div className={cx('grid rounded-xl bg-line2 border border-line p-1 text-[13px]', className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(([k, l]) => (
        <button key={k} type="button" onClick={() => onChange(k)} className={cx('relative rounded-lg px-3 h-8 font-medium whitespace-nowrap transition-colors', value === k ? 'text-ink' : 'text-mut hover:text-ink2')}>
          {value === k && <motion.span layoutId={'seg' + id} transition={spring} className="absolute inset-0 rounded-lg bg-card shadow-[0_1px_3px_rgba(20,26,51,0.12)]" />}
          <span className="relative">{l}</span>
        </button>
      ))}
    </div>
  )
}

function NumField({ value, onCommit }) {
  const [v, setV] = useState(String(value))
  useEffect(() => setV(String(value)), [value])
  const commit = () => { const n = parseInt(v, 10); if (Number.isFinite(n)) onCommit(n); else setV(String(value)) }
  return <input aria-label="Value" inputMode="numeric" className="num w-14 text-center text-lg font-semibold bg-transparent outline-none" value={v} onFocus={e => e.target.select()} onChange={e => setV(e.target.value.replace(/\D/g, '').slice(0, 4))} onBlur={commit} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 9999 }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-line bg-card h-11">
      <button type="button" aria-label="Decrease" className="w-11 h-full grid place-items-center text-ink2 hover:bg-line2 rounded-l-xl" onClick={() => onChange(Math.max(min, (value || 0) - step))}><Minus size={16} /></button>
      <NumField value={value || 0} onCommit={n => onChange(Math.min(max, Math.max(min, n)))} />
      <button type="button" aria-label="Increase" className="w-11 h-full grid place-items-center text-ink2 hover:bg-line2 rounded-r-xl" onClick={() => onChange(Math.min(max, (value || 0) + step))}><Plus size={16} /></button>
    </div>
  )
}

/* While a popup is open the page behind must not move, even when you drag on the popup's
   header or picture. overflow:hidden alone is ignored by phone browsers, so the body is pinned
   in place (and put back where it was). Counted, so a popup opened from a popup works. */
let locks = 0, lockY = 0
export function lockScroll() {
  if (locks++ === 0) {
    lockY = window.scrollY
    const b = document.body.style
    Object.assign(b, { position: 'fixed', top: `-${lockY}px`, left: '0', right: '0', width: '100%', overflow: 'hidden' })
    document.documentElement.style.overscrollBehavior = 'none'
  }
  let done = false
  return () => {
    if (done) return; done = true
    if (--locks === 0) {
      const b = document.body.style
      Object.assign(b, { position: '', top: '', left: '', right: '', width: '', overflow: '' })
      document.documentElement.style.overscrollBehavior = ''
      window.scrollTo(0, lockY)
    }
  }
}
export function useScrollLock(open) { useEffect(() => (open ? lockScroll() : undefined), [open]) }

/* Android back button / back gesture closes the popup instead of leaving the page */
export function useBackClose(open, onClose) {
  const ref = useRef(onClose); ref.current = onClose
  useEffect(() => {
    if (!open) return
    const tag = 'bk-pop-' + Math.random().toString(36).slice(2)
    history.pushState({ bkPop: tag }, '')
    let popped = false
    // closing an inner popup steps back onto this popup's own entry: that is not a back for us
    const f = e => { if (e.state?.bkPop === tag) return; popped = true; ref.current?.() }
    addEventListener('popstate', f)
    // step back off our entry only if nothing new was opened on top of it in the meantime
    // (closing one popup to open another must not close the new one)
    return () => { removeEventListener('popstate', f); if (!popped) setTimeout(() => { if (history.state?.bkPop === tag) history.back() }, 0) }
  }, [open])
}

export function Sheet({ open, onClose, title, subtitle, children, footer, right }) {
  useScrollLock(open)
  useBackClose(open, onClose)
  useEffect(() => {
    if (!open) return
    const k = e => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-[#0b1030]/45" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
          <motion.div initial={{ y: '100%', opacity: 0.6 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '100%', opacity: 0.6 }} transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.5 }} onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) onClose() }}
            className="relative w-full max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-card shadow-2xl">
            <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-line cursor-grab" />
            <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-line">
              <div className="min-w-0">
                <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
                {subtitle && <p className="text-[13px] text-mut mt-0.5">{subtitle}</p>}
              </div>
              <div className="flex items-center gap-1 -mr-1.5">{right}<button onClick={onClose} aria-label="Close" className="w-8 h-8 grid place-items-center rounded-lg text-mut hover:bg-line2"><X size={18} /></button></div>
            </div>
            <div className="overflow-y-auto px-5 py-4 flex-1 overscroll-contain" onPointerDownCapture={e => e.stopPropagation()}>{children}</div>
            {footer && <div className="px-5 pt-3 safe-b border-t border-line" onPointerDownCapture={e => e.stopPropagation()}>{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function Label({ children, hint, right }) {
  return <div className="mb-2 flex items-end justify-between gap-2"><div><div className="text-[13px] font-medium text-ink">{children}</div>{hint && <div className="text-xs text-mut mt-0.5">{hint}</div>}</div>{right}</div>
}
export function Field({ label, hint, children }) {
  return <label className="block mb-4"><Label hint={hint}>{label}</Label>{children}</label>
}
export const inputCls = 'w-full rounded-xl border border-line bg-card px-3 h-11 text-sm outline-none transition focus:border-shyam2 focus:ring-4 focus:ring-shyam/10 placeholder:text-faint'

export function Rating({ value, onChange, labels = ['Very scattered', 'Scattered', 'Okay', 'Focused', 'Very focused'] }) {
  return (
    <div>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map(n => (
          <motion.button key={n} type="button" whileTap={{ scale: 0.92 }} onClick={() => onChange(n === value ? null : n)} aria-label={labels[n - 1]}
            className={cx('h-10 rounded-xl border text-[13px] font-semibold num transition-colors', value >= n ? 'bg-shyam border-shyam text-white' : 'bg-card border-line text-mut hover:bg-line2')}>
            {n}
          </motion.button>
        ))}
      </div>
      <div className="text-xs text-mut mt-1.5 h-4">{value ? labels[value - 1] : ''}</div>
    </div>
  )
}

export function Stars({ n, size = 13 }) {
  return (
    <span className="inline-flex items-center gap-px align-[-2px]" aria-label={`${n} of 5`}>
      {[1, 2, 3, 4, 5].map(i => <Star key={i} size={size} strokeWidth={0} fill={i <= n ? '#c99a2e' : '#e5e8f1'} />)}
    </span>
  )
}

/** Number that counts up when it first appears. `format` turns the number into text. */
export function CountUp({ value, format = v => Math.round(v), className }) {
  const ref = useRef(null)
  const seen = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const [v, setV] = useState(reduce ? value : 0)
  const last = useRef(0)
  useEffect(() => {
    if (!seen) return
    if (reduce || value == null) { setV(value); return }
    const c = animate(last.current, value, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: x => setV(x) })
    last.current = value
    return () => c.stop()
  }, [seen, value, reduce])
  return <span ref={ref} className={cx('tabular-nums', className)}>{value == null ? '–' : format(v)}</span>
}

let toastSet = null
export function toast(msg) { toastSet && toastSet({ msg, k: Date.now() }) }
export function Toaster() {
  const [m, setM] = useState(null)
  useEffect(() => { toastSet = setM; return () => (toastSet = null) }, [])
  useEffect(() => { if (!m) return; const t = setTimeout(() => setM(null), 2400); return () => clearTimeout(t) }, [m])
  return (
    <div className="fixed left-1/2 -translate-x-1/2 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[60] pointer-events-none">
      <AnimatePresence>{m && <motion.div key={m.k} initial={{ y: -20, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -12, opacity: 0 }} transition={spring}
        className="rounded-xl bg-ink text-white px-4 py-2.5 text-[13px] font-medium shadow-xl" role="status">{m.msg}</motion.div>}</AnimatePresence>
    </div>
  )
}

export function SectionTitle({ children, right, sub }) {
  return (
    <div className="flex items-end justify-between gap-3 mt-8 mb-3 px-0.5">
      <div className="min-w-0"><h3 className="text-[15px] font-semibold tracking-tight">{children}</h3>{sub && <p className="text-xs text-mut mt-0.5">{sub}</p>}</div>
      {right}
    </div>
  )
}

export function PageHeader({ eyebrow, title, right, children }) {
  return (
    <header className="px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-4">
      <div className="flex items-start justify-between gap-3">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }} className="min-w-0">
          {eyebrow && <div className="text-xs font-semibold text-gold uppercase tracking-wider">{eyebrow}</div>}
          <h1 className="text-[28px] font-semibold tracking-tight leading-tight mt-0.5 truncate">{title}</h1>
        </motion.div>
        {right}
      </div>
      {children}
    </header>
  )
}

export function Empty({ children }) {
  return <div className="text-[13px] text-mut text-center py-6">{children}</div>
}

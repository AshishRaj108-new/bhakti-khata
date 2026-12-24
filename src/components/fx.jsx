import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotionConfig as useReducedMotion, useScroll, useTransform } from 'motion/react'

const out = [0.16, 1, 0.3, 1] // ease-out used by all effects

/** Split text: letters rise from behind a mask one after another (35 ms apart). Tap to replay. */
export function SplitText({ text, className, delay = 0, stagger = 0.035 }) {
  const reduce = useReducedMotion()
  const [k, setK] = useState(0)
  if (reduce) return <span className={className}>{text}</span>
  return (
    <span className={className} onClick={() => setK(x => x + 1)} aria-label={text}>
      {[...String(text)].map((ch, i) => (
        <span key={`${k}-${i}`} aria-hidden="true" className="inline-block overflow-hidden align-bottom" style={{ paddingBottom: '0.08em', marginBottom: '-0.08em' }}>
          <motion.span className="inline-block" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 0.6, ease: out, delay: delay + i * stagger }}>
            {ch === ' ' ? ' ' : ch}
          </motion.span>
        </span>
      ))}
    </span>
  )
}

/** Image reveal: opens from a small centred window while the picture settles from 1.4x to 1x. */
export function Reveal({ children, round = false, className, delay = 0.15 }) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div className={className} style={{ overflow: 'hidden', borderRadius: round ? 9999 : undefined }}
      initial={{ clipPath: round ? 'circle(12% at 50% 50%)' : 'inset(30% 30% 30% 30% round 16px)' }}
      whileInView={{ clipPath: round ? 'circle(75% at 50% 50%)' : 'inset(0% 0% 0% 0% round 16px)' }}
      viewport={{ once: true }} transition={{ duration: 1.1, ease: out, delay }}>
      <motion.div initial={{ scale: 1.4 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: out, delay }}>
        {children}
      </motion.div>
    </motion.div>
  )
}

/** Scroll text fill: the words of a verse light up in reading order as you scroll; key words glow gold. */
const GOLD = /^(kṛṣṇa|krishna|kṛṣṇa’s|krishna's|lord|supreme|devotion|devotional|bhakti|devotee|devotees|god|love)$/i
export function ScrollFill({ text, className }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.92', 'end 0.55'] })
  const words = String(text || '').split(/\s+/).filter(Boolean)
  if (reduce) return <p className={className}>{text}</p>
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => <Word key={i} w={w} p={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />)}
    </p>
  )
}
function Word({ w, p, range }) {
  const opacity = useTransform(p, range, [0.22, 1])
  const gold = GOLD.test(w.replace(/[.,;:!?“”"']/g, ''))
  return <><motion.span style={{ opacity, color: gold ? '#b8891f' : undefined, fontWeight: gold ? 600 : undefined }}>{w}</motion.span>{' '}</>
}

/** Parallax: moves a layer at a fraction of the scroll speed. */
export function Parallax({ speed = 0.3, children, className }) {
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, v => (reduce ? 0 : v * speed))
  return <motion.div className={className} style={{ y }}>{children}</motion.div>
}

/** Glass nav: a frosted pill slides in once you scroll past the top. */
export function GlassPill({ children, after = 140 }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const on = () => setShow(window.scrollY > after)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [after])
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="noprint fixed top-[calc(env(safe-area-inset-top)+0.6rem)] inset-x-0 z-30 flex justify-center pointer-events-none"
          initial={{ y: -40, opacity: 0, scale: 0.94 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -40, opacity: 0, scale: 0.94 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}>
          <div className="pointer-events-auto flex items-center gap-2 h-10 pl-3 pr-4 rounded-full border border-white/70 bg-white/65 backdrop-blur-xl backdrop-saturate-150 shadow-[0_8px_28px_-12px_rgba(15,24,71,.45)] text-[13px] text-ink max-w-[92vw]"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Page wipe: five coloured columns sweep up over the screen and leave through the top. For special moments only. */
let fire = null
export function celebrate(title, sub = '') { fire?.({ title, sub, k: Date.now() }) }
if (typeof window !== 'undefined') window.__bkCelebrate = celebrate
const COLS = ['#0f1847', '#1b2a6b', '#0e8a83', '#c99a2e', '#2b3f97']
export function PageWipe() {
  const [s, setS] = useState(null)
  const reduce = useReducedMotion()
  useEffect(() => { fire = x => !reduce && setS(x); return () => { fire = null } }, [reduce])
  useEffect(() => { if (!s) return; const t = setTimeout(() => setS(null), 2300); return () => clearTimeout(t) }, [s])
  return (
    <AnimatePresence>
      {s && (
        <motion.div key={s.k} className="fixed inset-0 z-[90] flex pointer-events-auto" exit={{ opacity: 1 }} transition={{ duration: 0.9 }}>
          {COLS.map((c, i) => (
            <motion.div key={i} className="flex-1 h-full origin-bottom" style={{ background: c }}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }}
              transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1], delay: i * 0.06 }} />
          ))}
          <motion.div className="absolute inset-0 grid place-items-center text-center text-white px-8"
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.5, duration: 0.5 } }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
            <div>
              <div className="text-[13px] tracking-[0.2em] uppercase text-[#e9d9a8]">Hare Kṛṣṇa</div>
              <div className="text-[28px] font-semibold mt-2">{s.title}</div>
              {s.sub && <div className="text-[14px] text-white/75 mt-1.5">{s.sub}</div>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

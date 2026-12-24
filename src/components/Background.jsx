import { Feather } from './icons.jsx'

/** Original lotus drawing. */
function Lotus({ className, style }) {
  return (
    <svg viewBox="0 0 200 120" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id="lt-p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f9a8d4" /><stop offset="1" stopColor="#ec4899" stopOpacity="0.7" /></linearGradient>
        <linearGradient id="lt-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbcfe8" /><stop offset="1" stopColor="#f472b6" stopOpacity="0.6" /></linearGradient>
      </defs>
      <path d="M100 110 C 60 100, 20 80, 8 52 C 40 58, 70 78, 100 110 Z" fill="url(#lt-g)" />
      <path d="M100 110 C 140 100, 180 80, 192 52 C 160 58, 130 78, 100 110 Z" fill="url(#lt-g)" />
      <path d="M100 110 C 70 90, 45 60, 48 28 C 72 44, 92 72, 100 110 Z" fill="url(#lt-p)" />
      <path d="M100 110 C 130 90, 155 60, 152 28 C 128 44, 108 72, 100 110 Z" fill="url(#lt-p)" />
      <path d="M100 110 C 82 80, 82 40, 100 6 C 118 40, 118 80, 100 110 Z" fill="url(#lt-p)" />
      <ellipse cx="100" cy="112" rx="46" ry="5" fill="#0e8a83" opacity="0.25" />
    </svg>
  )
}

const STARS = Array.from({ length: 12 }, (_, i) => ({
  left: (i * 37 + 11) % 100, top: (i * 53 + 7) % 100, size: 2 + (i % 3), delay: (i % 7) * 0.9, dur: 3 + (i % 5),
}))

/**
 * Fixed, translucent, slowly moving background shown behind every screen:
 * drifting colour fields (śyāma blue, peacock teal, gold, lotus pink),
 * floating peacock feathers and lotuses, and twinkling golden stars.
 * Pure CSS animation, so it stays light; it stops when the phone asks for reduced motion.
 */
export function DivineBackground() {
  return (
    <div aria-hidden="true" className="bk-bg fixed inset-0 -z-10 overflow-hidden pointer-events-none" style={{ contain: 'strict' }}>
      <style>{`
        @keyframes bk-drift1 { 0%,100% { transform: translate(0,0) scale(1) } 50% { transform: translate(8vw,6vh) scale(1.15) } }
        @keyframes bk-drift2 { 0%,100% { transform: translate(0,0) scale(1.1) } 50% { transform: translate(-10vw,-4vh) scale(0.95) } }
        @keyframes bk-drift3 { 0%,100% { transform: translate(0,0) } 50% { transform: translate(6vw,-8vh) } }
        @keyframes bk-float { 0% { transform: translateY(0) rotate(var(--r)) } 50% { transform: translateY(-26px) rotate(calc(var(--r) + 6deg)) } 100% { transform: translateY(0) rotate(var(--r)) } }
        @keyframes bk-rise { 0% { transform: translateY(110vh) rotate(-10deg); opacity: 0 } 10% { opacity: 1 } 90% { opacity: 1 } 100% { transform: translateY(-30vh) rotate(25deg); opacity: 0 } }
        @keyframes bk-twinkle { 0%,100% { opacity: .15; transform: scale(.7) } 50% { opacity: .9; transform: scale(1.15) } }
      `}</style>
      <style>{`@media (prefers-reduced-motion: reduce) { .bk-bg * { animation: none !important } } .bk-lite .bk-bg * { animation: none !important }`}</style>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#f5f7ff_0%,#f6f7fb_40%,#fbf8f1_100%)]" />
      {/* colour fields */}
      <div className="absolute -top-[10vh] -left-[20vw] w-[80vw] h-[80vw] max-w-[640px] max-h-[640px] rounded-full opacity-[0.5]" style={{ background: 'radial-gradient(circle, #6d83f2, transparent 70%)', willChange: 'transform', animation: 'bk-drift1 22s ease-in-out infinite' }} />
      <div className="absolute top-[30vh] -right-[25vw] w-[85vw] h-[85vw] max-w-[680px] max-h-[680px] rounded-full opacity-[0.42]" style={{ background: 'radial-gradient(circle, #2dd4bf, transparent 70%)', willChange: 'transform', animation: 'bk-drift2 26s ease-in-out infinite' }} />
      <div className="absolute bottom-[-15vh] left-[-10vw] w-[75vw] h-[75vw] max-w-[600px] max-h-[600px] rounded-full opacity-[0.45]" style={{ background: 'radial-gradient(circle, #f5c95b, transparent 70%)', willChange: 'transform', animation: 'bk-drift3 30s ease-in-out infinite' }} />
      <div className="absolute top-[55vh] left-[35vw] w-[55vw] h-[55vw] max-w-[440px] max-h-[440px] rounded-full opacity-[0.35]" style={{ background: 'radial-gradient(circle, #f9a8d4, transparent 70%)', willChange: 'transform', animation: 'bk-drift1 34s ease-in-out infinite reverse' }} />
      {/* feathers and lotuses */}
      <div className="absolute top-[18vh] -left-6 w-24 opacity-[0.24]" style={{ '--r': '-24deg', animation: 'bk-float 11s ease-in-out infinite' }}><Feather className="w-full h-auto" /></div>
      <div className="absolute top-[62vh] right-2 w-20 opacity-[0.22]" style={{ '--r': '18deg', animation: 'bk-float 13s ease-in-out infinite 2s' }}><Feather className="w-full h-auto" /></div>
      <div className="absolute left-[60vw] w-14 opacity-[0.2]" style={{ animation: 'bk-rise 38s linear infinite 4s' }}><Feather className="w-full h-auto" /></div>
      <div className="absolute bottom-[6vh] left-[8vw] w-32 opacity-[0.26]" style={{ '--r': '0deg', animation: 'bk-float 12s ease-in-out infinite 1s' }}><Lotus className="w-full h-auto" /></div>
      <div className="absolute top-[40vh] right-[14vw] w-24 opacity-[0.2]" style={{ '--r': '-6deg', animation: 'bk-float 15s ease-in-out infinite 3s' }}><Lotus className="w-full h-auto" /></div>
      {/* golden stars */}
      {STARS.map((s, i) => (
        <span key={i} className="absolute rounded-full bg-[radial-gradient(circle,#f5c95b,#d9b45a_60%,transparent_70%)]" style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animation: `bk-twinkle ${s.dur}s ease-in-out infinite ${s.delay}s` }} />
      ))}
    </div>
  )
}

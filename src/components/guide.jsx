import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence, useReducedMotionConfig } from 'motion/react'
import { Check, ChevronLeft, ChevronRight, X, Sparkles, Compass, ChevronDown, PlayCircle, Map } from 'lucide-react'
import { LANGS } from '../lib/i18n.js'
import { Feather } from './icons.jsx'
import { Sheet, Btn, cx } from './ui.jsx'

const out = [0.16, 1, 0.3, 1]
const P = (o, lang) => o[lang] ?? o.en

/* ───────────── Illustrations (drawn for this app, gently animated) ───────────── */

function IlWelcome() {
  return (
    <div className="relative w-56 h-56">
      <svg viewBox="0 0 200 200" className="absolute inset-0">
        <circle cx="100" cy="100" r="78" fill="none" stroke="#ffffff22" strokeWidth="14" />
        {[0, 1, 2, 3, 4].map(i => (
          <motion.circle key={i} cx="100" cy="100" r="78" fill="none" stroke={['#0e8a83', '#4f6bd8', '#c99a2e', '#0e8a83', '#e0445a'][i]} strokeWidth="14"
            strokeDasharray={`${(490 / 6) - 6} 490`} transform={`rotate(${-90 + i * 60} 100 100)`} strokeLinecap="round"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 + i * 0.25, duration: 0.5 }} />
        ))}
        <motion.line x1="100" y1="100" x2="100" y2="34" stroke="#e9d9a8" strokeWidth="4" strokeLinecap="round" style={{ originX: '100px', originY: '100px' }}
          initial={{ rotate: -120 }} animate={{ rotate: 240 }} transition={{ duration: 6, repeat: Infinity, ease: 'linear' }} />
        <circle cx="100" cy="100" r="6" fill="#e9d9a8" />
      </svg>
      <motion.div className="absolute -right-6 -top-4 w-20" initial={{ y: -20, rotate: 30, opacity: 0 }} animate={{ y: 0, rotate: 14, opacity: 1 }} transition={{ duration: 1, ease: out, delay: 0.2 }}><Feather className="w-full h-auto" /></motion.div>
    </div>
  )
}

function IlBlocks({ lang }) {
  const labels = ['4 am', '8 am', '12 pm', '4 pm', '8 pm']
  return (
    <div className="w-64 space-y-2.5">
      {labels.map((l, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="w-12 text-right text-[12px] text-white/60 num">{l}</span>
          <div className="flex-1 h-7 rounded-lg bg-white/10 overflow-hidden flex">
            {[[0.35, '#0e8a83'], [0.25, '#4f6bd8'], [0.15, '#9aa3b5'], [0.1, '#e0445a']].map(([w, c], k) => (
              <motion.div key={k} style={{ background: c }} initial={{ width: 0 }} animate={{ width: `${w * (i === 4 ? 0.5 : 1) * 100}%` }} transition={{ delay: 0.3 + i * 0.35 + k * 0.08, duration: 0.5, ease: out }} />
            ))}
          </div>
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7 + i * 0.35, type: 'spring' }} className={cx('w-5 h-5 rounded-full grid place-items-center', i < 4 ? 'bg-[#0e8a83]' : 'bg-white/20')}>{i < 4 && <Check size={12} className="text-white" />}</motion.span>
        </div>
      ))}
      <div className="text-center text-[12px] text-white/60 pt-1">{P({ en: 'Five blocks, starting when you wake up', hi: 'पाँच ब्लॉक, आपके उठने से शुरू', hg: 'Paanch blocks, aapke uthne se shuru' }, lang)}</div>
    </div>
  )
}

function IlNow({ lang }) {
  const acts = [['Japa', '#0e8a83'], ['Study', '#4f6bd8'], ['Meals', '#9aa3b5'], ['Reading', '#0e8a83']]
  const [i, setI] = useState(0)
  const [sec, setSec] = useState(0)
  useEffect(() => { const t = setInterval(() => { setI(x => (x + 1) % acts.length); setSec(0) }, 2200); const s = setInterval(() => setSec(x => x + 1), 1000); return () => { clearInterval(t); clearInterval(s) } }, []) // eslint-disable-line
  return (
    <div className="w-72 rounded-3xl bg-white text-[#141a33] p-4 shadow-2xl">
      <div className="flex items-center gap-3">
        <motion.div key={i} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-11 h-11 rounded-2xl" style={{ background: acts[i][1] }} />
        <div className="flex-1"><div className="text-[10px] uppercase tracking-wide text-[#6b7290]">{P({ en: 'Doing now', hi: 'अभी कर रहे हैं', hg: 'Abhi kar rahe hain' }, lang)}</div>
          <AnimatePresence mode="wait"><motion.div key={i} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} className="text-[16px] font-semibold">{acts[i][0]}</motion.div></AnimatePresence></div>
        <span className="num text-[20px] font-semibold">0:{String(sec).padStart(2, '0')}</span>
      </div>
      <div className="flex gap-1.5 mt-3">
        {acts.map(([a, c], k) => (
          <motion.span key={a} animate={{ background: k === i ? c : '#ffffff', color: k === i ? '#fff' : '#3a4160', scale: k === i ? 1.06 : 1 }} className="px-2.5 h-8 rounded-full border border-[#e5e8f1] text-[12px] font-medium grid place-items-center">{a}</motion.span>
        ))}
      </div>
      <motion.div key={'t' + i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-3 text-[11px] text-[#0e8a83] font-medium">✓ {P({ en: 'Previous activity saved to its block', hi: 'पिछला काम अपने ब्लॉक में सेव', hg: 'Pichla kaam apne block mein saved' }, lang)}</motion.div>
    </div>
  )
}

function IlLost({ lang }) {
  const [s, setS] = useState(0)
  useEffect(() => { const t = setInterval(() => setS(x => (x + 7) % 900), 120); return () => clearInterval(t) }, [])
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative w-36 h-36 grid place-items-center">
        {[0, 1, 2].map(k => <motion.span key={k} className="absolute inset-0 rounded-full border-2 border-[#e0445a]" initial={{ scale: 0.7, opacity: 0.7 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 2.4, repeat: Infinity, delay: k * 0.8 }} />)}
        <div className="w-28 h-28 rounded-full bg-[linear-gradient(135deg,#e0445a,#b8263b)] grid place-items-center shadow-[0_20px_50px_-15px_#e0445a]">
          <span className="num text-white text-[24px] font-semibold">{String(Math.floor(s / 60)).padStart(2, '0')}:{String(s % 60).padStart(2, '0')}</span>
        </div>
      </div>
      <div className="flex gap-2">
        {[P({ en: 'Phone call', hi: 'फ़ोन कॉल', hg: 'Phone call' }, lang), P({ en: 'Visitor', hi: 'मेहमान', hg: 'Mehmaan' }, lang), P({ en: 'Scrolling', hi: 'स्क्रॉलिंग', hg: 'Scrolling' }, lang)].map((x, k) => (
          <motion.span key={x} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + k * 0.15 }} className="px-3 h-8 rounded-full bg-white/10 text-white/85 text-[12px] grid place-items-center">{x}</motion.span>
        ))}
      </div>
    </div>
  )
}

function IlMala() {
  const n = 16
  return (
    <div className="relative w-52 h-52">
      <svg viewBox="0 0 200 200" className="absolute inset-0">
        <circle cx="100" cy="100" r="76" fill="none" stroke="#ffffff22" strokeWidth="1.5" />
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2 + Math.PI / n
          return <motion.circle key={i} cx={100 + 76 * Math.cos(a)} cy={100 + 76 * Math.sin(a)} r="8" initial={{ fill: '#ffffff20' }} animate={{ fill: i < 12 ? '#c99a2e' : '#ffffff20' }} transition={{ delay: 0.3 + i * 0.12 }} />
        })}
        <path d="M92 18 L100 4 L108 18 Z" fill="#c99a2e" />
        <text x="100" y="98" textAnchor="middle" fontSize="34" fontWeight="700" fill="#fff">12</text>
        <text x="100" y="122" textAnchor="middle" fontSize="13" fill="#ffffffaa">/ 16</text>
      </svg>
    </div>
  )
}

function IlReview({ lang }) {
  return (
    <div className="w-72 space-y-3">
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 14 }, (_, i) => (
          <motion.div key={i} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 + i * 0.04 }}
            className={cx('relative aspect-square rounded-lg grid place-items-center text-[11px] num', i === 10 ? 'bg-[#c99a2e] text-white font-semibold' : 'bg-white/10 text-white/70')}>
            {i + 1}{i === 10 && <motion.span className="absolute w-9 h-9 rounded-xl border-2 border-[#e9d9a8]" animate={{ scale: [1, 1.25, 1], opacity: [1, 0, 1] }} transition={{ duration: 2, repeat: Infinity }} />}
          </motion.div>
        ))}
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, ease: out, duration: 0.6 }} className="rounded-2xl bg-white text-[#141a33] p-3.5 shadow-2xl">
        <div className="flex items-center gap-2 text-[12px] font-semibold text-[#c99a2e]"><Sparkles size={14} />{P({ en: 'Ekādaśī review', hi: 'एकादशी समीक्षा', hg: 'Ekādaśī review' }, lang)}</div>
        <div className="text-[13px] mt-1.5 leading-snug">{P({ en: 'Devotion up 40 min a day. Mornings are your strongest time; the afternoon slips to the phone.', hi: 'भक्ति रोज़ 40 मिनट बढ़ी। सुबह सबसे अच्छी जाती है; दोपहर फ़ोन में निकल जाती है।', hg: 'Bhakti roz 40 min badhi. Subah sabse achhi jaati hai; dopahar phone mein nikal jaati hai.' }, lang)}</div>
      </motion.div>
    </div>
  )
}

/* ───────────── Slides ───────────── */

const SLIDES = [
  { Il: IlWelcome,
    t: { en: 'Where is your time going?', hi: 'आपका समय कहाँ जा रहा है?', hg: 'Aapka time kahan ja raha hai?' },
    b: { en: 'Bhakti Khata is a daily ledger of your sādhana. Money once lost can be earned back; time cannot. Let’s see how it works, in two minutes.', hi: 'Bhakti Khata आपकी साधना का रोज़ का खाता है। गया पैसा वापस कमाया जा सकता है, गया समय नहीं। आइए दो मिनट में देखें यह कैसे काम करता है।', hg: 'Bhakti Khata aapki sādhana ka roz ka khata hai. Gaya paisa wapas kamaya ja sakta hai, gaya time nahi. Aao do minute mein dekhein ye kaise kaam karta hai.' } },
  { Il: IlBlocks,
    t: { en: 'Your day in five blocks', hi: 'आपका दिन पाँच ब्लॉक में', hg: 'Aapka din paanch blocks mein' },
    b: { en: 'Tap “I’m up now” when you wake; if you forget, give the time later. The day splits into 4-hour blocks from that moment. After each block a reminder asks where the time went, so you never fill it from memory at night.', hi: 'उठते ही “अभी उठ गया” दबाएँ; भूल जाएँ तो समय बाद में डालें। उसी पल से दिन 4-घंटे के ब्लॉक में बँट जाता है। हर ब्लॉक के बाद रिमाइंडर पूछता है कि समय कहाँ गया, ताकि रात को याद से न भरना पड़े।', hg: 'Uthte hi “Abhi uth gaya” dabao; bhool jao toh time baad mein daalo. Usi pal se din 4-ghante ke blocks mein bant jaata hai. Har block ke baad reminder poochta hai ki time kahan gaya, taki raat ko yaad se na bharna pade.' } },
  { Il: IlNow,
    t: { en: 'Tap what you are doing', hi: 'जो कर रहे हैं, उसे छुएँ', hg: 'Jo kar rahe ho, use tap karo' },
    b: { en: '“Doing now” keeps the clock for you. Start japa: tap Japa. Start studying: tap Study. The previous activity is saved to the right block by itself. One moment is never counted twice.', hi: '“अभी कर रहे हैं” आपके लिए घड़ी चलाता है। जप शुरू किया: Japa छुएँ। पढ़ाई शुरू: Study छुएँ। पिछला काम अपने-आप सही ब्लॉक में सेव हो जाता है। एक पल कभी दो बार नहीं गिना जाता।', hg: '“Doing now” aapke liye ghadi chalata hai. Japa shuru kiya: Japa tap karo. Padhai shuru: Study tap karo. Pichla kaam apne aap sahi block mein save hota hai. Ek pal kabhi do baar nahi gina jaata.' } },
  { Il: IlLost,
    t: { en: 'Catch lost time the moment it starts', hi: 'व्यर्थ समय को उसी पल पकड़ें', hg: 'Lost time ko usi pal pakdo' },
    b: { en: 'A phone call, a visitor, a scroll that went on too long: press the red “Something pulled me away” button, and press again when you are back. It goes into its block and into your daily total.', hi: 'फ़ोन कॉल, मेहमान, या लंबी स्क्रॉलिंग: लाल “किसी चीज़ ने ध्यान खींच लिया” बटन दबाएँ, और लौटने पर फिर दबाएँ। यह अपने ब्लॉक और दिन के कुल में जुड़ जाता है।', hg: 'Phone call, mehmaan, ya lambi scrolling: laal “Something pulled me away” button dabao, aur lautne par phir dabao. Ye apne block aur din ke total mein jud jaata hai.' } },
  { Il: IlMala,
    t: { en: 'Japa, hearing and your whole day', hi: 'जप, श्रवण और आपका पूरा दिन', hg: 'Japa, hearing aur aapka poora din' },
    b: { en: 'Each round lights a bead of your mala. Log who you heard and one key learning. The 24-hour dial shows every minute in its colour; tap it to see the details.', hi: 'हर माला आपकी माला का एक मनका जलाती है। किसे सुना और एक मुख्य सीख दर्ज करें। 24 घंटे का चक्र हर मिनट उसके रंग में दिखाता है; विवरण के लिए उसे छुएँ।', hg: 'Har round aapki mala ka ek manka jalata hai. Kise suna aur ek mukhya seekh likho. 24 ghante ka chakra har minute uske rang mein dikhata hai; detail ke liye tap karo.' } },
  { Il: IlReview,
    t: { en: 'Review it every Ekādaśī', hi: 'हर एकादशी पर समीक्षा', hg: 'Har Ekādaśī par review' },
    b: { en: 'Your city’s Vaiṣṇava calendar is built in. On Ekādaśī, see the fortnight in graphs and get a kind, mentor-like review from the free AI. Set one resolution and begin again.', hi: 'आपके शहर का वैष्णव कैलेंडर अंदर ही है। एकादशी पर पखवाड़ा ग्राफ़ में देखें और मुफ़्त AI से एक स्नेही, गुरु जैसी समीक्षा पाएँ। एक संकल्प लें और फिर शुरू करें।', hg: 'Aapke shehar ka Vaiṣṇava calendar andar hi hai. Ekādaśī par fortnight graphs mein dekho aur free AI se ek pyaar bhara, mentor jaisa review pao. Ek sankalp lo aur phir shuru karo.' } },
]

const UI = {
  choose: { en: 'Choose your language', hi: 'अपनी भाषा चुनें', hg: 'Apni bhasha chuno' },
  chooseSub: { en: 'You can change it any time in Profile', hi: 'इसे कभी भी प्रोफ़ाइल में बदल सकते हैं', hg: 'Ise kabhi bhi Profile mein badal sakte ho' },
  sample: { en: 'Where is your time going?', hi: 'आपका समय कहाँ जा रहा है?', hg: 'Aapka time kahan ja raha hai?' },
  cont: { en: 'Continue', hi: 'आगे बढ़ें', hg: 'Aage badho' },
  next: { en: 'Next', hi: 'आगे', hg: 'Aage' },
  back: { en: 'Back', hi: 'पीछे', hg: 'Peeche' },
  skip: { en: 'Skip', hi: 'छोड़ें', hg: 'Skip' },
  ready: { en: 'You are ready, {n}', hi: 'आप तैयार हैं, {n}', hg: 'Aap taiyaar ho, {n}' },
  readySub: { en: 'Shall I show you where everything is on the Today screen? It takes thirty seconds.', hi: 'क्या मैं Today स्क्रीन पर दिखा दूँ कि सब कहाँ है? तीस सेकंड लगेंगे।', hg: 'Kya main Today screen par dikha doon ki sab kahan hai? Tees second lagenge.' },
  showMe: { en: 'Show me around', hi: 'दिखाइए', hg: 'Dikhao' },
  start: { en: 'Start my day', hi: 'मेरा दिन शुरू करें', hg: 'Mera din shuru karo' },
}

/**
 * The first-run guide: language, then six animated slides, then an offer of the on-screen tour.
 * Swipe, use the arrows, or Skip.
 */
export function Guide({ open, lang, setLang, name, onFinish }) {
  const [step, setStep] = useState(0) // 0 = language, 1..6 slides, 7 = ready
  const [dir, setDir] = useState(1)
  const reduce = useReducedMotionConfig()
  useEffect(() => { if (open) setStep(0) }, [open])
  const total = SLIDES.length + 2
  const go = useCallback(d => { setDir(d); setStep(s => Math.max(0, Math.min(total - 1, s + d))) }, [total])
  useEffect(() => {
    if (!open) return
    const k = e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'Escape') onFinish(false) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [open, go, onFinish])
  const s = SLIDES[step - 1]
  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-modal="true" aria-label="Guide" className="fixed inset-0 z-[95] text-white overflow-hidden bg-[radial-gradient(120%_120%_at_0%_0%,#2b3f97,#1b2a6b_50%,#0b1030)]"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }}>
          <div className="absolute inset-0 opacity-50 pointer-events-none" style={{ backgroundImage: 'radial-gradient(rgba(233,217,168,.35) 1px, transparent 1.6px)', backgroundSize: '34px 34px' }} />
          <div className="relative h-full max-w-lg mx-auto flex flex-col px-6 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
            <div className="flex items-center justify-between h-10">
              {step > 0 ? <button onClick={() => go(-1)} className="w-10 h-10 grid place-items-center rounded-full hover:bg-white/10" aria-label={P(UI.back, lang)}><ChevronLeft size={20} /></button> : <span />}
              {step > 0 && step < total - 1 && <button onClick={() => onFinish(false)} className="text-[14px] text-white/70 hover:text-white px-3 h-10">{P(UI.skip, lang)}</button>}
            </div>

            <div className="flex-1 relative">
              <AnimatePresence mode="wait" custom={dir}>
                <motion.div key={step} custom={dir} className="absolute inset-0 flex flex-col"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 60 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -60 }}
                  transition={{ duration: 0.45, ease: out }}
                  drag={step > 0 ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
                  onDragEnd={(_, info) => { if (info.offset.x < -60) go(1); else if (info.offset.x > 60 && step > 0) go(-1) }}>
                  {step === 0 ? (
                    <div className="flex-1 flex flex-col justify-center">
                      <div className="text-[13px] tracking-[0.2em] uppercase text-[#e9d9a8]">Hare Kṛṣṇa</div>
                      <h1 className="text-[28px] font-semibold leading-tight mt-2">{P(UI.choose, lang)}</h1>
                      <p className="text-white/70 text-[14px] mt-1">{P(UI.chooseSub, lang)}</p>
                      <div className="mt-7 space-y-3">
                        {LANGS.map(([id, label, note], i) => (
                          <motion.button key={id} onClick={() => setLang(id)} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08 }} whileTap={{ scale: 0.98 }}
                            className={cx('w-full text-left rounded-2xl p-4 border-2 transition-colors flex items-center gap-4', lang === id ? 'bg-white text-[#141a33] border-white' : 'bg-white/5 border-white/15 hover:bg-white/10')}>
                            <div className="flex-1">
                              <div className="text-[18px] font-semibold">{label}</div>
                              <div className={cx('text-[13px] mt-0.5', lang === id ? 'text-[#6b7290]' : 'text-white/60')}>{UI.sample[id]} · {note}</div>
                            </div>
                            <span className={cx('w-7 h-7 rounded-full grid place-items-center border-2', lang === id ? 'bg-[#0e8a83] border-[#0e8a83]' : 'border-white/30')}>{lang === id && <Check size={15} className="text-white" />}</span>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  ) : step === total - 1 ? (
                    <div className="flex-1 flex flex-col justify-center items-center text-center">
                      <motion.div initial={{ scale: 0.5, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }} className="w-24"><Feather className="w-full h-auto" /></motion.div>
                      <h1 className="text-[27px] font-semibold leading-tight mt-6">{P(UI.ready, lang).replace('{n}', name || 'Devotee')}</h1>
                      <p className="text-white/75 text-[15px] mt-3 leading-relaxed max-w-sm">{P(UI.readySub, lang)}</p>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col">
                      <div className="flex-1 grid place-items-center min-h-[240px]"><s.Il lang={lang} /></div>
                      <div className="pb-2">
                        <h1 className="text-[25px] font-semibold leading-tight">{P(s.t, lang)}</h1>
                        <p className="text-white/75 text-[15px] mt-3 leading-relaxed">{P(s.b, lang)}</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-center gap-1.5 py-4" aria-hidden="true">
              {Array.from({ length: total }, (_, i) => <motion.span key={i} animate={{ width: i === step ? 22 : 7, opacity: i === step ? 1 : 0.35 }} className="h-[7px] rounded-full bg-white" />)}
            </div>
            {step === total - 1 ? (
              <div className="grid gap-2.5">
                <Btn kind="gold" size="lg" className="w-full" onClick={() => onFinish(true)}><Compass size={17} />{P(UI.showMe, lang)}</Btn>
                <button className="h-12 rounded-xl text-[15px] font-medium text-white/85 hover:bg-white/10" onClick={() => onFinish(false)}>{P(UI.start, lang)}</button>
              </div>
            ) : (
              <Btn kind="gold" size="lg" className="w-full" onClick={() => go(1)}>{step === 0 ? P(UI.cont, lang) : P(UI.next, lang)}<ChevronRight size={17} /></Btn>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ───────────── Spotlight tour on the real Today screen ───────────── */

const SPOTS = [
  { sel: 'now', t: { en: 'Doing now', hi: 'अभी कर रहे हैं', hg: 'Doing now' }, b: { en: 'Tap what you are doing. Tap the next thing when you switch. Your blocks fill themselves.', hi: 'जो कर रहे हैं उसे छुएँ। काम बदलें तो अगला छुएँ। ब्लॉक अपने-आप भर जाते हैं।', hg: 'Jo kar rahe ho use tap karo. Kaam badlo toh agla tap karo. Blocks apne aap bharte hain.' } },
  { sel: 'lost', t: { en: 'Time-lost stopwatch', hi: 'व्यर्थ समय की स्टॉपवॉच', hg: 'Time-lost stopwatch' }, b: { en: 'Pulled away by a call or a visitor? Press it now, press again when you are back. Honest, without self-blame.', hi: 'कॉल या मेहमान ने ध्यान खींचा? अभी दबाएँ, लौटकर फिर दबाएँ। ईमानदारी से, ख़ुद को दोष दिए बिना।', hg: 'Call ya mehmaan ne dhyan kheencha? Abhi dabao, lautkar phir dabao. Imaandari se, khud ko dosh diye bina.' } },
  { sel: 'summary', t: { en: 'Today at a glance', hi: 'आज एक नज़र में', hg: 'Aaj ek nazar mein' }, b: { en: 'Devotion, japa rounds and time lost for the day, updated as you go.', hi: 'दिन की भक्ति, जप की माला और व्यर्थ समय, साथ-साथ अपडेट होते हुए।', hg: 'Din ki bhakti, japa rounds aur time lost, saath-saath update hote hue.' } },
  { sel: 'dial', t: { en: 'Your 24-hour dial', hi: 'आपका 24 घंटे का चक्र', hg: 'Aapka 24 ghante ka chakra' }, b: { en: 'Every minute in its colour. Tap it to zoom in, see each slice, and find time you have not logged yet.', hi: 'हर मिनट अपने रंग में। ज़ूम करने, हर हिस्सा देखने और बिना भरा समय ढूँढने के लिए छुएँ।', hg: 'Har minute apne rang mein. Zoom karne, har hissa dekhne aur bina bhara time dhoondhne ke liye tap karo.' } },
  { sel: 'blocks', t: { en: 'Time blocks', hi: 'समय के ब्लॉक', hg: 'Time blocks' }, b: { en: 'Open any block to add minutes, a from–to time or a timer. “AI fill” logs your whole day from one line.', hi: 'किसी भी ब्लॉक को खोलकर मिनट, से–तक समय या टाइमर जोड़ें। “AI से भरें” एक पंक्ति से पूरा दिन भर देता है।', hg: 'Koi bhi block kholkar minutes, se–tak time ya timer add karo. “AI fill” ek line se poora din bhar deta hai.' } },
  { sel: 'japa', t: { en: 'Japa', hi: 'जप', hg: 'Japa' }, b: { en: 'Log your rounds and how attentive you were. Each round lights a bead.', hi: 'अपनी मालाएँ और कितने ध्यान से जप हुआ, दर्ज करें। हर माला एक मनका जलाती है।', hg: 'Apne rounds aur kitne dhyan se japa hua, likho. Har round ek manka jalata hai.' } },
  { sel: 'nav', t: { en: 'Everything else', hi: 'बाकी सब', hg: 'Baaki sab' }, b: { en: 'Analysis shows graphs and the AI review. Calendar has Ekādaśī and festivals. Profile has language, dark mode, reminders and this guide.', hi: 'विश्लेषण में ग्राफ़ और AI समीक्षा है। कैलेंडर में एकादशी और त्योहार। प्रोफ़ाइल में भाषा, डार्क मोड, रिमाइंडर और यह गाइड।', hg: 'Analysis mein graphs aur AI review. Calendar mein Ekādaśī aur tyohaar. Profile mein bhasha, dark mode, reminders aur ye guide.' } },
]

export function Spotlight({ open, lang, onClose }) {
  const [i, setI] = useState(0)
  const [rect, setRect] = useState(null)
  const steps = useMemo(() => SPOTS.filter(s => typeof document === 'undefined' || document.querySelector(`[data-tour="${s.sel}"]`)), [open]) // eslint-disable-line
  const s = steps[i]
  useEffect(() => { if (open) setI(0) }, [open])
  const measure = useCallback(() => {
    const el = s && document.querySelector(`[data-tour="${s.sel}"]`)
    if (!el) return setRect(null)
    const r = el.getBoundingClientRect()
    setRect({ x: r.left, y: r.top, w: r.width, h: r.height })
  }, [s])
  useLayoutEffect(() => {
    if (!open || !s) return
    const el = document.querySelector(`[data-tour="${s.sel}"]`)
    if (el && s.sel !== 'nav') el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const t = setTimeout(measure, 450)
    addEventListener('resize', measure); addEventListener('scroll', measure, { passive: true })
    return () => { clearTimeout(t); removeEventListener('resize', measure); removeEventListener('scroll', measure) }
  }, [open, s, measure])
  useEffect(() => { if (open && !s) onClose() }, [open, s, onClose])
  if (!open || !s) return null
  const pad = 8, vw = typeof window !== 'undefined' ? innerWidth : 400, vh = typeof window !== 'undefined' ? innerHeight : 800
  const hole = rect ? { x: rect.x - pad, y: rect.y - pad, w: rect.w + pad * 2, h: rect.h + pad * 2 } : { x: vw / 2, y: vh / 2, w: 0, h: 0 }
  const below = rect ? hole.y + hole.h + 210 < vh : true
  const tipTop = rect ? (below ? hole.y + hole.h + 14 : Math.max(12, hole.y - 14 - 190)) : vh / 2 - 90
  const last = i === steps.length - 1
  return (
    <div className="fixed inset-0 z-[96]" role="dialog" aria-modal="true" aria-label={P(s.t, lang)}>
      <svg className="absolute inset-0 w-full h-full" onClick={() => (last ? onClose() : setI(i + 1))}>
        <defs>
          <mask id="bk-spot">
            <rect width="100%" height="100%" fill="white" />
            <motion.rect rx="18" fill="black" initial={false} animate={{ x: hole.x, y: hole.y, width: hole.w, height: hole.h }} transition={{ type: 'spring', stiffness: 220, damping: 28 }} />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(8,12,36,0.74)" mask="url(#bk-spot)" />
      </svg>
      {rect && (
        <motion.div className="absolute rounded-[18px] pointer-events-none border-2 border-[#e9d9a8]" initial={false}
          animate={{ left: hole.x, top: hole.y, width: hole.w, height: hole.h }} transition={{ type: 'spring', stiffness: 220, damping: 28 }}>
          <motion.span className="absolute inset-0 rounded-[18px] border-2 border-[#e9d9a8]" animate={{ scale: [1, 1.06], opacity: [0.8, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />
        </motion.div>
      )}
      <motion.div key={i} className="absolute left-4 right-4 max-w-md mx-auto rounded-2xl bg-white text-[#141a33] p-4 shadow-2xl" style={{ top: tipTop }}
        initial={{ opacity: 0, y: below ? -10 : 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35, ease: out }}>
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c99a2e]">{i + 1} / {steps.length}</span>
          <button onClick={onClose} className="w-8 h-8 -mr-1 grid place-items-center rounded-full hover:bg-[#f1f3f8]" aria-label={P(UI.skip, lang)}><X size={16} /></button>
        </div>
        <div className="text-[17px] font-semibold mt-0.5">{P(s.t, lang)}</div>
        <p className="text-[14px] text-[#3a4160] leading-relaxed mt-1">{P(s.b, lang)}</p>
        <div className="flex items-center gap-2 mt-3.5">
          {i > 0 && <button onClick={() => setI(i - 1)} className="h-10 px-4 rounded-xl text-[14px] font-medium text-[#3a4160] hover:bg-[#f1f3f8]">{P(UI.back, lang)}</button>}
          <button onClick={() => (last ? onClose() : setI(i + 1))} className="ml-auto h-10 px-5 rounded-xl bg-[#1b2a6b] text-white text-[14px] font-semibold inline-flex items-center gap-1.5">
            {last ? P({ en: 'Start my day', hi: 'दिन शुरू करें', hg: 'Din shuru karo' }, lang) : P(UI.next, lang)}{!last && <ChevronRight size={15} />}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

/* ───────────── Help: questions and answers ───────────── */

const FAQ = [
  { q: { en: 'How do the 4-hour blocks work?', hi: '4-घंटे के ब्लॉक कैसे काम करते हैं?', hg: '4-ghante ke blocks kaise kaam karte hain?' },
    a: { en: 'When you tap “I’m up now”, the day is split into five 4-hour blocks from that time (the last one runs until you sleep). After each block you get a reminder to log it. If you forget, tap “I got up earlier” or the pencil under Time blocks and give the real time; until then your usual time is used, or your first activity if that was earlier.', hi: '“अभी उठ गया” दबाते ही दिन उसी समय से पाँच 4-घंटे के ब्लॉक में बँटता है (आख़िरी ब्लॉक सोने तक)। हर ब्लॉक के बाद भरने का रिमाइंडर आता है। भूल जाएँ तो “पहले उठा था” या टाइम ब्लॉक के नीचे पेंसिल दबाकर सही समय डालें; तब तक रोज़ का समय माना जाता है, या पहला काम अगर वह उससे पहले हुआ हो।', hg: '“Abhi uth gaya” dabate hi din usi time se paanch 4-ghante ke blocks mein bantta hai (aakhri block sone tak). Har block ke baad reminder aata hai. Bhool jao toh “Pehle utha tha” ya Time blocks ke neeche pencil dabakar sahi time daalo; tab tak roz ka time maana jaata hai, ya pehla kaam agar woh usse pehle hua ho.' } },
  { q: { en: 'What is the difference between typed minutes and exact times?', hi: 'लिखे हुए मिनट और सटीक समय में क्या फ़र्क है?', hg: 'Typed minutes aur exact time mein kya farak hai?' },
    a: { en: 'Typed minutes (“Japa 30m”) have no clock time. Exact times come from Doing now, timers, from–to and AI fill. If both describe the same minutes, the exact time wins, so a block never counts more than it has.', hi: 'लिखे मिनट (“Japa 30m”) का घड़ी का समय नहीं होता। सटीक समय Doing now, टाइमर, से–तक और AI से आता है। दोनों एक ही मिनट बताएँ तो सटीक समय जीतता है, ताकि ब्लॉक अपनी लंबाई से ज़्यादा न गिने।', hg: 'Typed minutes (“Japa 30m”) ka ghadi ka time nahi hota. Exact time Doing now, timer, se–tak aur AI se aata hai. Dono same minutes batayein toh exact time jeetta hai, taki block apni lambai se zyada na gine.' } },
  { q: { en: 'I forgot to stop a timer. What now?', hi: 'टाइमर बंद करना भूल गया। अब क्या?', hg: 'Timer band karna bhool gaya. Ab kya?' },
    a: { en: 'Tap Stop. If it ran very long or from yesterday, you are asked when it really ended. Set the real time and only that is saved. Before bedtime you also get a notification if a timer is still running.', hi: 'Stop दबाएँ। अगर बहुत देर या कल से चल रहा था तो पूछा जाएगा कि असल में कब ख़त्म हुआ। सही समय डालें, वही सेव होगा। सोने से पहले भी टाइमर चलता हो तो सूचना आती है।', hg: 'Stop dabao. Bahut der ya kal se chal raha tha toh poochha jayega ki asal mein kab khatam hua. Sahi time daalo, wahi save hoga. Sone se pehle bhi timer chal raha ho toh notification aata hai.' } },
  { q: { en: 'Does it work without internet?', hi: 'क्या बिना इंटरनेट के चलता है?', hg: 'Kya bina internet ke chalta hai?' },
    a: { en: 'Yes. Everything you log is saved on the phone first and goes to your account when you are back online. The small pill at the top shows “Offline · saved on this phone” meanwhile.', hi: 'हाँ। जो भी दर्ज करें, पहले फ़ोन में सेव होता है और इंटरनेट आने पर अकाउंट में जाता है। तब तक ऊपर छोटा संकेत “ऑफ़लाइन · इस फ़ोन में सेव” दिखाता है।', hg: 'Haan. Jo bhi log karo, pehle phone mein save hota hai aur net aane par account mein jaata hai. Tab tak upar chhota pill “Offline · phone mein saved” dikhata hai.' } },
  { q: { en: 'How does the AI review work? Is it free?', hi: 'AI समीक्षा कैसे काम करती है? क्या मुफ़्त है?', hg: 'AI review kaise kaam karta hai? Kya free hai?' },
    a: { en: 'Yes, it is free. Only when you press an AI button, a summary of your logs is sent to a free AI (Google Gemini, with Cloudflare as backup) and the review is saved with your data. There is a small daily limit.', hi: 'हाँ, मुफ़्त है। सिर्फ़ AI बटन दबाने पर आपके हिसाब का सार एक मुफ़्त AI (Google Gemini, बैकअप में Cloudflare) को जाता है और समीक्षा आपके डेटा के साथ सेव होती है। रोज़ की एक छोटी सीमा है।', hg: 'Haan, free hai. Sirf AI button dabane par aapke logs ka saar ek free AI (Google Gemini, backup mein Cloudflare) ko jaata hai aur review aapke data ke saath save hota hai. Roz ki chhoti limit hai.' } },
  { q: { en: 'Can my mentor see my sādhana?', hi: 'क्या मेरे गुरु/मेंटर मेरी साधना देख सकते हैं?', hg: 'Kya mera mentor meri sādhana dekh sakta hai?' },
    a: { en: 'Only if you want. Write your mentor’s email in Profile → Mentor. They can then read (not change) your logs after signing in with that email. Remove it any time.', hi: 'सिर्फ़ अगर आप चाहें। प्रोफ़ाइल → मेंटर में उनका ईमेल लिखें। वे उसी ईमेल से साइन इन करके आपका हिसाब पढ़ सकते हैं (बदल नहीं सकते)। कभी भी हटा सकते हैं।', hg: 'Sirf agar aap chaho. Profile → Mentor mein unka email likho. Wo usi email se sign in karke aapke logs padh sakte hain (badal nahi sakte). Kabhi bhi hata sakte ho.' } },
  { q: { en: 'Is my data private?', hi: 'क्या मेरा डेटा निजी है?', hg: 'Kya mera data private hai?' },
    a: { en: 'Yes. It is stored in your own account; no ads, no tracking, nothing sold. You can download a backup, restore it, or delete your account and all data from Profile.', hi: 'हाँ। यह आपके अपने अकाउंट में रहता है; कोई विज्ञापन, ट्रैकिंग या बिक्री नहीं। प्रोफ़ाइल से बैकअप डाउनलोड, वापस या अकाउंट और सारा डेटा मिटा सकते हैं।', hg: 'Haan. Ye aapke apne account mein rehta hai; koi ads, tracking ya bikri nahi. Profile se backup download, restore, ya account aur saara data delete kar sakte ho.' } },
  { q: { en: 'The app feels slow on my phone', hi: 'मेरे फ़ोन पर ऐप धीमा लगता है', hg: 'Mere phone par app slow lagta hai' },
    a: { en: 'Turn on Profile → Smooth mode. It stops the moving background and extra animations; the app looks the same, just steadier.', hi: 'प्रोफ़ाइल → स्मूद मोड चालू करें। इससे चलता बैकग्राउंड और अतिरिक्त एनिमेशन रुक जाते हैं; ऐप वैसा ही दिखता है, बस ज़्यादा स्थिर।', hg: 'Profile → Smooth mode on karo. Isse hilta background aur extra animations ruk jaate hain; app waisa hi dikhta hai, bas zyada steady.' } },
]

export function HelpSheet({ open, onClose, lang, onGuide, onSpot }) {
  const [o, setO] = useState(0)
  return (
    <Sheet open={open} onClose={onClose} title={P({ en: 'Help & guide', hi: 'मदद और गाइड', hg: 'Help aur guide' }, lang)} subtitle={P({ en: 'Everything Bhakti Khata can do', hi: 'Bhakti Khata क्या-क्या कर सकता है', hg: 'Bhakti Khata kya-kya kar sakta hai' }, lang)}>
      <div className="grid grid-cols-2 gap-2 mb-5">
        <button onClick={onGuide} className="rounded-2xl p-4 text-left text-white bg-[radial-gradient(120%_120%_at_0%_0%,#2b3f97,#1b2a6b)]">
          <PlayCircle size={22} className="text-[#e9d9a8]" />
          <div className="text-[14px] font-semibold mt-2">{P({ en: 'Watch the guide', hi: 'गाइड देखें', hg: 'Guide dekho' }, lang)}</div>
          <div className="text-[12px] text-white/70">{P({ en: '2 minutes', hi: '2 मिनट', hg: '2 minute' }, lang)}</div>
        </button>
        <button onClick={onSpot} className="rounded-2xl p-4 text-left bg-gold-soft border border-[#ecd9a6]">
          <Map size={22} className="text-gold" />
          <div className="text-[14px] font-semibold mt-2">{P({ en: 'Tour of Today', hi: 'Today की सैर', hg: 'Today ki sair' }, lang)}</div>
          <div className="text-[12px] text-mut">{P({ en: '30 seconds', hi: '30 सेकंड', hg: '30 second' }, lang)}</div>
        </button>
      </div>
      <div className="text-[12px] font-semibold uppercase tracking-wider text-mut mb-2">{P({ en: 'Questions & answers', hi: 'सवाल और जवाब', hg: 'Sawaal aur jawab' }, lang)}</div>
      <div className="divide-y divide-line rounded-2xl border border-line overflow-hidden">
        {FAQ.map((f, k) => (
          <div key={k}>
            <button className="w-full flex items-center gap-3 px-4 py-3.5 text-left text-[14px] font-medium hover:bg-line2/60" onClick={() => setO(o === k ? -1 : k)} aria-expanded={o === k}>
              <span className="flex-1">{P(f.q, lang)}</span>
              <motion.span animate={{ rotate: o === k ? 180 : 0 }}><ChevronDown size={17} className="text-mut" /></motion.span>
            </button>
            <AnimatePresence initial={false}>
              {o === k && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <p className="px-4 pb-4 text-[14px] text-ink2 leading-relaxed">{P(f.a, lang)}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </Sheet>
  )
}

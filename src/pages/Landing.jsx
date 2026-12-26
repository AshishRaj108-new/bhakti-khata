import { NATIVE } from '../lib/native.js'
import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, Download, Timer, Hourglass, CircleDot, Clock3, CalendarHeart, Sparkles, Shield, Smartphone } from 'lucide-react'
import { Feather } from '../components/icons.jsx'
import { LANGS, usePick } from '../lib/i18n.js'
import { cx } from '../components/ui.jsx'
import { DEMO, enterDemo } from '../lib/demo.js'

const out = [0.16, 1, 0.3, 1]

/** The phone's "install this app" offer, kept for our own button. */
let deferred = null
if (typeof window !== 'undefined') addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; dispatchEvent(new Event('bk-installable')) })
export const isInstalled = () => typeof window !== 'undefined' && (NATIVE || matchMedia('(display-mode: standalone)').matches || navigator.standalone || document.referrer.startsWith('android-app://'))

const FEATURES = [
  [Timer, { en: 'Doing now', hi: 'अभी कर रहे हैं', hg: 'Doing now' }, { en: 'One tap per activity. The clock and the blocks look after themselves.', hi: 'हर काम पर एक टैप। घड़ी और ब्लॉक अपने-आप संभलते हैं।', hg: 'Har kaam par ek tap. Ghadi aur blocks apne aap sambhalte hain.' }],
  [Hourglass, { en: 'Time-lost stopwatch', hi: 'व्यर्थ समय स्टॉपवॉच', hg: 'Time-lost stopwatch' }, { en: 'Catch a phone call or a scroll the moment it starts.', hi: 'फ़ोन कॉल या स्क्रॉल को उसी पल पकड़ें।', hg: 'Phone call ya scroll ko usi pal pakdo.' }],
  [CircleDot, { en: 'Japa mala', hi: 'जप माला', hg: 'Japa mala' }, { en: 'Rounds against your vow, and how attentive you were.', hi: 'संकल्प के मुकाबले मालाएँ, और कितने ध्यान से।', hg: 'Vow ke mukable rounds, aur kitne dhyan se.' }],
  [Clock3, { en: '24-hour dial', hi: '24 घंटे का चक्र', hg: '24 ghante ka chakra' }, { en: 'Every minute of the day in its colour.', hi: 'दिन का हर मिनट अपने रंग में।', hg: 'Din ka har minute apne rang mein.' }],
  [CalendarHeart, { en: 'Vaiṣṇava calendar', hi: 'वैष्णव कैलेंडर', hg: 'Vaiṣṇava calendar' }, { en: 'Ekādaśī and festivals for your city.', hi: 'आपके शहर के लिए एकादशी और त्योहार।', hg: 'Aapke shehar ke liye Ekādaśī aur tyohaar.' }],
  [Sparkles, { en: 'Ekādaśī review', hi: 'एकादशी समीक्षा', hg: 'Ekādaśī review' }, { en: 'Graphs and a kind, mentor-like review from free AI.', hi: 'ग्राफ़ और मुफ़्त AI से गुरु जैसी स्नेही समीक्षा।', hg: 'Graphs aur free AI se mentor jaisa review.' }],
]

export function Landing({ lang, setLang, onStart }) {
  const pick = usePick()
  const [canInstall, setCanInstall] = useState(!!deferred)
  useEffect(() => { const f = () => setCanInstall(true); addEventListener('bk-installable', f); return () => removeEventListener('bk-installable', f) }, [])
  const install = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; setCanInstall(false) }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  return (
    <motion.div className="min-h-dvh pb-16" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <header className="relative overflow-hidden text-white bg-[radial-gradient(120%_120%_at_0%_0%,#2b3f97,#1b2a6b_50%,#0f1847)] rounded-b-[2.5rem] px-6 pt-[calc(env(safe-area-inset-top)+1rem)] pb-14">
        <div className="absolute inset-0 opacity-50 pointer-events-none" style={{ backgroundImage: 'radial-gradient(rgba(233,217,168,.35) 1px, transparent 1.6px)', backgroundSize: '34px 34px' }} />
        <motion.div className="absolute -right-6 top-16 w-40 pointer-events-none" initial={{ y: -30, rotate: 26, opacity: 0 }} animate={{ y: 0, rotate: 12, opacity: 1 }} transition={{ duration: 1.2, ease: out }}><Feather className="w-full h-auto" /></motion.div>
        <div className="relative max-w-lg mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5"><img src="./icon-192.png" alt="" className="w-9 h-9 rounded-xl" /><span className="font-semibold">Bhakti Khata</span></div>
            <div className="flex rounded-xl bg-white/10 p-0.5" role="group" aria-label="Language">
              {LANGS.map(([id, label]) => <button key={id} onClick={() => setLang(id)} className={cx('px-2.5 h-8 rounded-lg text-[12px] font-medium', lang === id ? 'bg-white text-[#1b2a6b]' : 'text-white/80')}>{label}</button>)}
            </div>
          </div>
          <motion.h1 className="text-[36px] font-semibold tracking-tight leading-[1.06] mt-12 pr-16" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: out, delay: 0.1 }}>
            {pick({ en: 'Where is your time going?', hi: 'आपका समय कहाँ जा रहा है?', hg: 'Aapka time kahan ja raha hai?' })}
          </motion.h1>
          <motion.p className="text-white/75 text-[16px] leading-relaxed mt-4 pr-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
            {pick({ en: 'A daily ledger of your sādhana, reviewed every Ekādaśī. Free, private, and made for devotees.', hi: 'आपकी साधना का रोज़ का खाता, हर एकादशी पर समीक्षा। मुफ़्त, निजी, और भक्तों के लिए बना।', hg: 'Aapki sādhana ka roz ka khata, har Ekādaśī par review. Free, private, aur bhakton ke liye bana.' })}
          </motion.p>
          <motion.div className="flex flex-wrap gap-2.5 mt-7" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <button onClick={onStart} className="h-12 px-5 rounded-xl bg-[#e9d9a8] text-[#1b2a6b] font-semibold inline-flex items-center gap-2 shadow-lg">{pick({ en: 'Get started', hi: 'शुरू करें', hg: 'Shuru karo' })}<ArrowRight size={17} /></button>
            {canInstall && !isInstalled() && <button onClick={install} className="h-12 px-5 rounded-xl bg-white/12 ring-1 ring-white/25 font-medium inline-flex items-center gap-2"><Download size={17} />{pick({ en: 'Install app', hi: 'ऐप इंस्टॉल करें', hg: 'App install karo' })}</button>}
          </motion.div>
          {ios && !isInstalled() && <p className="text-[12px] text-white/60 mt-3">{pick({ en: 'On iPhone: Share → Add to Home Screen', hi: 'iPhone पर: Share → Add to Home Screen', hg: 'iPhone par: Share → Add to Home Screen' })}</p>}
        </div>
      </header>

      <div className="max-w-lg mx-auto px-5">
        <div className="-mx-5 px-5 flex gap-3 overflow-x-auto no-scrollbar -mt-8 pb-2 snap-x">
          {[1, 2, 3, 4].map(i => (
            <motion.img key={i} src={`./store/screen-${i}.png`} alt="" loading="lazy" className="w-[42%] shrink-0 rounded-2xl ring-1 ring-line shadow-xl snap-start bg-card"
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.1, ease: out, duration: 0.6 }} />
          ))}
        </div>

        <h2 className="text-[20px] font-semibold mt-9">{pick({ en: 'Everything a sādhaka needs', hi: 'साधक के लिए सब कुछ', hg: 'Sādhaka ke liye sab kuch' })}</h2>
        <div className="grid grid-cols-2 gap-3 mt-4">
          {FEATURES.map(([I, ti, bo], i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 2) * 0.08, ease: out, duration: 0.5 }}
              className="rounded-2xl bg-card ring-1 ring-line p-4">
              <span className="w-9 h-9 rounded-xl bg-[#e9edfb] text-shyam2 grid place-items-center"><I size={18} /></span>
              <div className="text-[14px] font-semibold mt-3">{pick(ti)}</div>
              <div className="text-[12.5px] text-mut mt-1 leading-snug">{pick(bo)}</div>
            </motion.div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl bg-good-soft p-4 flex gap-3">
          <Shield size={20} className="text-good shrink-0 mt-0.5" />
          <p className="text-[13.5px] text-ink2 leading-relaxed">{pick({ en: 'No ads, no tracking. Your data stays in your own account; download or delete it any time.', hi: 'कोई विज्ञापन या ट्रैकिंग नहीं। आपका डेटा आपके अपने अकाउंट में रहता है; कभी भी डाउनलोड या मिटा सकते हैं।', hg: 'Koi ads ya tracking nahi. Aapka data aapke apne account mein rehta hai; kabhi bhi download ya delete kar sakte ho.' })} <a href="https://bhakti-khata.web.app/privacy.html" className="text-shyam2 underline underline-offset-2">{pick({ en: 'Privacy policy', hi: 'गोपनीयता नीति', hg: 'Privacy policy' })}</a></p>
        </div>

        <button onClick={onStart} className="mt-6 w-full h-13 py-3.5 rounded-xl bg-shyam text-white font-semibold inline-flex items-center justify-center gap-2">{pick({ en: 'Sign in or create an account', hi: 'साइन इन करें या अकाउंट बनाएँ', hg: 'Sign in karo ya account banao' })}<ArrowRight size={17} /></button>
        {!DEMO && <button onClick={enterDemo} className="mt-3 w-full h-12 rounded-xl ring-1 ring-line bg-card text-ink2 font-medium">{pick({ en: 'Try the demo, no account needed', hi: 'डेमो देखें, अकाउंट की ज़रूरत नहीं', hg: 'Demo try karo, account ki zaroorat nahi' })}</button>}
        <div className="flex items-center justify-center gap-2 text-[12px] text-mut mt-4"><Smartphone size={13} />{pick({ en: 'Works on any phone, even offline', hi: 'हर फ़ोन पर चलता है, ऑफ़लाइन भी', hg: 'Har phone par chalta hai, offline bhi' })}</div>
      </div>
    </motion.div>
  )
}

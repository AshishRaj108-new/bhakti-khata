import { useState } from 'react'
import { motion } from 'motion/react'
import { Feather } from '../components/icons.jsx'
import { ease } from '../components/ui.jsx'
import { Btn, Field, inputCls, Card, Segmented } from '../components/ui.jsx'
import { DEMO, CAN_LEAVE_DEMO, enterDemo, leaveDemo } from '../lib/demo.js'
import { usePick } from '../lib/i18n.js'

const ERR = {
  'auth/email-already-in-use': 'This email is already registered. Sign in instead.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/user-not-found': 'Incorrect email or password.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/invalid-email': 'Please enter a valid email.',
  'auth/too-many-requests': 'Too many attempts. Try again later.',
  'auth/network-request-failed': 'Network error. Check your connection.',
  'auth/popup-closed-by-user': 'Google sign-in was closed.',
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <img src="./icon-192.png" alt="" className="w-9 h-9 rounded-xl" />
      <span className="text-[17px] font-semibold tracking-tight">Bhakti Khata</span>
    </div>
  )
}

export function Login({ st }) {
  const pick = usePick()
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async fn => { setErr(''); setBusy(true); try { await fn() } catch (e) { setErr(ERR[e.code] || e.message) } setBusy(false) }
  const submit = e => { e.preventDefault(); go(() => (mode === 'login' ? st.signIn(email.trim(), pw) : st.register(email.trim(), pw, name.trim()))) }

  return (
    <motion.div className="min-h-dvh flex flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="relative overflow-hidden text-white bg-[radial-gradient(120%_120%_at_0%_0%,#2b3f97,#1b2a6b_55%,#0f1847)] px-6 pt-[calc(env(safe-area-inset-top)+2rem)] pb-20 rounded-b-[2.5rem]">
        <motion.div className="absolute -right-4 -top-2 w-36 pointer-events-none" initial={{ y: -30, rotate: 20, opacity: 0 }} animate={{ y: 0, rotate: 12, opacity: 1 }} transition={{ duration: 1.1, ease }}><Feather className="w-full h-auto" /></motion.div>
        <div className="relative max-w-md mx-auto">
          <div className="text-[13px] font-semibold tracking-wide text-[#e9d9a8]">BHAKTI KHATA</div>
          <motion.h1 className="text-[34px] font-semibold tracking-tight leading-[1.08] mt-10" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.15 }}>{pick({ en: 'Where is your time going?', hi: 'आपका समय कहाँ जा रहा है?', hg: 'Aapka time kahan ja raha hai?' })}</motion.h1>
          <motion.p className="text-[15px] text-white/75 mt-3 leading-relaxed pr-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>{pick({ en: 'A daily ledger of your sādhana, reviewed every Ekādaśī. Money once lost can be earned back. Time cannot.', hi: 'आपकी साधना का रोज़ का खाता, हर एकादशी पर समीक्षा। गया पैसा वापस आ सकता है, गया समय नहीं।', hg: 'Aapki sādhana ka roz ka khata, har Ekādaśī par review. Gaya paisa wapas aa sakta hai, gaya time nahi.' })}</motion.p>
        </div>
      </div>
      <div className="px-5 -mt-12 pb-10 max-w-md w-full mx-auto relative">
      <Card className="p-5">
        {DEMO ? (
          <>
            <p className="text-[13px] text-mut mb-4 leading-relaxed">This build is running in <b className="text-ink">demo mode</b>: data is stored only in this browser. Connect Firebase (see README) for accounts, sync and reminders.</p>
            <Btn className="w-full" size="lg" onClick={() => st.signIn()}>{pick({ en: 'Try the demo', hi: 'डेमो देखें', hg: 'Demo try karo' })}</Btn>
            {CAN_LEAVE_DEMO && <button className="text-[13px] text-mut hover:text-ink mt-4 w-full" onClick={leaveDemo}>{pick({ en: 'Back to sign in', hi: 'साइन इन पर वापस', hg: 'Sign in par wapas' })}</button>}
          </>
        ) : (
          <>
            <Segmented className="w-full mb-5" value={mode} onChange={setMode} options={[['login', pick({ en: 'Sign in', hi: 'साइन इन', hg: 'Sign in' })], ['reg', pick({ en: 'Create account', hi: 'अकाउंट बनाएँ', hg: 'Account banao' })]]} />
            <Btn kind="secondary" size="lg" className="w-full" disabled={busy} onClick={() => go(() => st.google())}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              {pick({ en: 'Continue with Google', hi: 'Google से जारी रखें', hg: 'Google se continue karo' })}
            </Btn>
            <div className="flex items-center gap-3 text-xs text-faint my-5"><span className="flex-1 h-px bg-line" />or<span className="flex-1 h-px bg-line" /></div>
            <form onSubmit={submit}>
              {mode === 'reg' && <Field label={pick({ en: 'Name', hi: 'नाम', hg: 'Naam' })}><input className={inputCls} value={name} onChange={e => setName(e.target.value)} autoComplete="name" required /></Field>}
              <Field label="Email"><input type="email" className={inputCls} value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required /></Field>
              <Field label={pick({ en: 'Password', hi: 'पासवर्ड', hg: 'Password' })}><input type="password" className={inputCls} value={pw} onChange={e => setPw(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={6} /></Field>
              {err && <p className="text-[13px] text-bad mb-3">{err}</p>}
              <Btn className="w-full" size="lg" disabled={busy}>{busy ? pick({ en: 'Please wait…', hi: 'कृपया रुकें…', hg: 'Ruko…' }) : mode === 'login' ? pick({ en: 'Sign in', hi: 'साइन इन', hg: 'Sign in' }) : pick({ en: 'Create account', hi: 'अकाउंट बनाएँ', hg: 'Account banao' })}</Btn>
            </form>
            {mode === 'login' && <button className="text-[13px] text-mut hover:text-ink mt-4 w-full" onClick={() => go(async () => { if (!email) throw { message: 'Enter your email above first.' }; await st.resetPassword(email.trim()); setErr('Password reset email sent.') })}>Forgot password?</button>}
            <div className="flex items-center gap-3 text-xs text-faint mt-6 mb-3"><span className="flex-1 h-px bg-line" />{pick({ en: 'or just look around', hi: 'या बस देखें', hg: 'ya bas dekho' })}<span className="flex-1 h-px bg-line" /></div>
            <Btn kind="secondary" size="lg" className="w-full" onClick={enterDemo}>{pick({ en: 'Try the demo', hi: 'डेमो देखें', hg: 'Demo try karo' })}</Btn>
            <p className="text-[11.5px] text-faint text-center mt-2">{pick({ en: 'No account needed. Sample data, kept only on this phone.', hi: 'अकाउंट की ज़रूरत नहीं। नमूना डेटा, सिर्फ़ इस फ़ोन में।', hg: 'Account ki zaroorat nahi. Sample data, sirf is phone mein.' })}</p>
          </>
        )}
      </Card>
      </div>
    </motion.div>
  )
}

export function Onboarding({ st, user, onDone }) {
  const [name, setName] = useState(user.displayName || '')
  const [wake, setWake] = useState('04:00')
  const [bed, setBed] = useState('21:30')
  const [rounds, setRounds] = useState(16)
  const [busy, setBusy] = useState(false)
  const done = async e => {
    e.preventDefault(); setBusy(true)
    const p = { name: name.trim() || 'Devotee', wake, bed, roundsTarget: Number(rounds) || 16, ekadashi: [], onboarded: true, createdAt: Date.now() }
    await st.saveProfile(p); onDone(p)
  }
  return (
    <div className="min-h-dvh px-5 pt-[calc(env(safe-area-inset-top)+2rem)] pb-10 max-w-md mx-auto">
      <Brand />
      <h1 className="text-[28px] font-semibold tracking-tight mt-12">Set up your day</h1>
      <p className="text-[15px] text-mut mt-2 leading-relaxed">Your day is divided into five blocks: four hours each from wake-up, and a final block until bedtime. You’ll get a reminder at the end of each.</p>
      <form onSubmit={done}>
        <Card className="p-5 mt-6">
          <Field label="Name"><input className={inputCls} value={name} onChange={e => setName(e.target.value)} required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Usual wake-up"><input type="time" className={inputCls} value={wake} onChange={e => setWake(e.target.value)} /></Field>
            <Field label="Usual bedtime"><input type="time" className={inputCls} value={bed} onChange={e => setBed(e.target.value)} /></Field>
          </div>
          <Field label="Daily round target"><input type="number" min="1" inputMode="numeric" className={inputCls} value={rounds} onChange={e => setRounds(e.target.value)} /></Field>
          <Btn className="w-full" size="lg" disabled={busy}>Continue</Btn>
        </Card>
      </form>
    </div>
  )
}

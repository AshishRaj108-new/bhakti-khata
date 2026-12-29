import { useCallback, useEffect, useRef, useState, lazy, Suspense } from 'react'
import { motion, AnimatePresence, MotionConfig } from 'motion/react'
import { NotebookPen, ChartColumn, CalendarDays, Settings as SettingsIcon } from 'lucide-react'
import { getStore } from './lib/store.js'
import { logicalNow } from './lib/time.js'
import { registerSW } from './lib/notify.js'
import { useCalendar } from './lib/useCalendar.js'
import { toast, Toaster, cx, spring, ease } from './components/ui.jsx'
import { Feather } from './components/icons.jsx'
import { DivineBackground } from './components/Background.jsx'
import { TimerBar } from './components/timers.jsx'
import { PageWipe } from './components/fx.jsx'
import { Login, Onboarding } from './pages/Auth.jsx'
import { Landing, isInstalled } from './pages/Landing.jsx'
import { Guide, Spotlight, HelpSheet } from './components/guide.jsx'
import { SyncPill, WhatsNewSheet } from './components/account.jsx'
import { NativeExtras } from './components/nativeextras.jsx'
import { JapaCheck } from './components/japacheck.jsx'
import { LangContext, initialLang, rememberLang, translate } from './lib/i18n.js'
import { initialTheme, applyTheme, watchSystemTheme } from './lib/theme.js'
import { watchErrors } from './lib/errors.js'
import { APP_VERSION } from './lib/version.js'
import { PICKED_DEMO } from './lib/demo.js'
import { clearNative } from './lib/native.js'
import { restScreen } from './lib/calm.js'
import Today from './pages/Today.jsx'
// other tabs load on first visit, so the app opens faster; they are fetched quietly in the background too
const loadAnalysis = () => import('./pages/Analysis.jsx')
const loadHistory = () => import('./pages/History.jsx')
const loadSettings = () => import('./pages/Settings.jsx')
const Analysis = lazy(loadAnalysis)
const History = lazy(loadHistory)
const Settings = lazy(loadSettings)
const Mentor = lazy(() => import('./pages/Mentor.jsx'))

const readHash = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || 'today')
function readIntent() {
  const q = new URLSearchParams(location.search || location.hash.split('?')[1] || '')
  const it = {}
  if (q.has('block')) it.block = Number(q.get('block'))
  if (q.has('gaya')) it.gaya = true
  if (q.has('diary')) it.diary = true
  if (q.has('date')) it.date = q.get('date')
  if (q.has('quick')) it.quick = q.get('quick')
  return Object.keys(it).length ? it : null
}
const TABS = [['today', NotebookPen, 'nav.today'], ['analysis', ChartColumn, 'nav.analysis'], ['history', CalendarDays, 'nav.calendar'], ['settings', SettingsIcon, 'nav.profile']]
const sameList = (a = [], b = []) => a.length === b.length && a.every((x, i) => x === b[i])

export default function App() {
  const [st, setSt] = useState(null)
  const [user, setUser] = useState(undefined)
  const [profile, setProfile] = useState(undefined)
  const [photo, setPhoto] = useState(null)
  const [avatar, setAvatar] = useState(null)
  const [route, setRoute] = useState(readHash())
  const [date, setDate] = useState(null)
  const [intent, setIntent] = useState(readIntent())
  const [reloadKey, setReloadKey] = useState(0)
  const [lang, setLangState] = useState(initialLang())
  const [theme, setThemeState] = useState(initialTheme())
  const [showLogin, setShowLogin] = useState(isInstalled())
  const [guide, setGuide] = useState(false)
  const [spot, setSpot] = useState(false)
  const [help, setHelp] = useState(false)
  const [news, setNews] = useState(false)
  const profileRef = useRef(profile)
  profileRef.current = profile

  useEffect(() => { getStore().then(setSt) }, [])
  useEffect(() => { if (!st) return; return st.onUser(u => { setUser(u || null); if (!u) { setProfile(undefined); clearNative().catch(() => {}) } }) }, [st])
  useEffect(() => {
    if (!st || !user) return
    let l = true
    const take = p => {
      if (!l) return
      // migrate: earlier versions kept manual Ekādaśī dates in `ekadashi`
      if (p && !p.ekadashiManual && (p.ekadashi || []).length && !p.location) p = { ...p, ekadashiManual: p.ekadashi }
      setProfile(p || null)
    }
    // live profile (timers, tags…) so a timer started on the phone shows on the laptop at once
    const unsub = st.watchProfile ? st.watchProfile(take) : (st.getProfile().then(take).catch(e => { console.error(e); l && setProfile(null) }), null)
    st.getPhoto('photo').then(x => l && setPhoto(x)).catch(() => {})
    st.getPhoto('avatar').then(x => l && setAvatar(x)).catch(() => {})
    return () => { l = false; unsub?.() }
  }, [st, user])
  useEffect(() => { const f = () => setRoute(readHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  // language and theme: the account's choice wins once signed in; before that, this phone's
  useEffect(() => { if (profile?.lang && profile.lang !== lang) { setLangState(profile.lang); rememberLang(profile.lang) } }, [profile?.lang]) // eslint-disable-line
  useEffect(() => { if (profile?.theme && profile.theme !== theme) setThemeState(profile.theme) }, [profile?.theme]) // eslint-disable-line
  useEffect(() => { applyTheme(theme); if (theme === 'system') return watchSystemTheme(() => applyTheme('system')) }, [theme])
  useEffect(() => { document.documentElement.lang = lang === 'hi' ? 'hi' : 'en' }, [lang])
  useEffect(() => st ? watchErrors(() => st) : undefined, [st])
  // "Try the demo": fill the app with sample days once, so there is something to explore
  useEffect(() => {
    if (!PICKED_DEMO || !st || !profile?.onboarded || profile.seeded) return
    st.seedDemo(profile).then(() => st.saveProfile({ seeded: true })).then(() => location.reload()).catch(() => {})
  }, [st, profile?.onboarded]) // eslint-disable-line
  // first visit after setup: the guide; after an update: what's new
  useEffect(() => {
    if (!profile?.onboarded) return
    if (!profile.guideSeen) setGuide(true)
    else if (profile.seenVersion !== APP_VERSION) setNews(true)
  }, [profile?.onboarded, profile?.guideSeen]) // eslint-disable-line
  // Smooth mode (Profile): fewer moving parts for older phones
  const lite = !!profile?.lite
  useEffect(() => { document.documentElement.classList.toggle('bk-lite', lite) }, [lite])
  const ticking = Object.keys(profile?.timers || {}).length > 0
  useEffect(() => restScreen(ticking), [ticking])
  useEffect(() => { registerSW() }, [])
  // fetch the other tabs while the phone is idle, so switching tabs is instant
  useEffect(() => { const t = setTimeout(() => { loadAnalysis(); loadHistory(); loadSettings() }, 2500); return () => clearTimeout(t) }, [])
  // a save the server refused (not just a slow one)
  useEffect(() => {
    const f = e => toast(`Could not save to your account (${e.detail || 'error'}). It is kept on this phone; check your connection.`)
    addEventListener('bk-save-error', f); return () => removeEventListener('bk-save-error', f)
  }, [])
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const f = e => { if (e.data?.type === 'open') { setIntent(e.data.intent); location.hash = '#/' } }
    navigator.serviceWorker.addEventListener('message', f)
    return () => navigator.serviceWorker.removeEventListener('message', f)
  }, [])
  useEffect(() => {
    if (!profile) return
    if (intent?.date) setDate(intent.date)
    else if (!date) setDate(logicalNow(profile).date)
    if (location.search) history.replaceState(null, '', location.pathname + location.hash)
  }, [profile, intent]) // eslint-disable-line

  const saveProfile = useCallback(async patch => {
    const next = { ...profileRef.current, ...patch }
    profileRef.current = next // several saves in a row must build on each other
    setProfile(next)
    await st.saveProfile(patch)
    return next
  }, [st])

  const setLang = l => { setLangState(l); rememberLang(l); if (profileRef.current) saveProfile({ lang: l }).catch(() => {}) }
  const setTheme = th => { setThemeState(th); if (profileRef.current) saveProfile({ theme: th }).catch(() => {}) }
  const finishGuide = showAround => {
    setGuide(false)
    saveProfile({ guideSeen: true, seenVersion: APP_VERSION, lang }).catch(() => {})
    if (showAround) { location.hash = '#/'; setTimeout(() => setSpot(true), 500) }
  }
  const openSpot = () => { setHelp(false); location.hash = '#/'; window.scrollTo({ top: 0 }); setTimeout(() => setSpot(true), 600) }
  const closeNews = () => { setNews(false); saveProfile({ seenVersion: APP_VERSION }).catch(() => {}) }

  const today = profile ? logicalNow(profile).date : null
  const cal = useCalendar(profile?.onboarded ? profile : null, today || new Date().toISOString().slice(0, 10))

  // Keep the effective Ekādaśī list (calculated + manual) on the profile; reminders use it.
  useEffect(() => {
    if (!profile?.onboarded || !cal) return
    const eff = [...new Set([...(profile.ekAuto !== false ? cal.ekadashi : []), ...(profile.ekadashiManual || [])])].sort()
    if (!sameList(eff, profile.ekadashi)) saveProfile({ ekadashi: eff }).catch(() => {})
  }, [cal, profile?.ekAuto, profile?.ekadashiManual, profile?.onboarded]) // eslint-disable-line

  // home-screen shortcuts (long-press the app icon): start a timer straight away
  const quickDone = useRef(false)
  useEffect(() => {
    if (!intent?.quick || !st || !profile?.onboarded || quickDone.current) return
    quickDone.current = true
    const q = intent.quick
    import('./lib/timers.js').then(async T => {
      try {
        if (q === 'lost') { if (!T.lostTimer(profile)) { await T.startTimer(saveProfile, profile, { kind: 'lost' }); toast('Time-lost timer started') } }
        else if (q === 'japa') { const r = await T.switchNow(st, saveProfile, profile, 'japa'); if (!r.busy) toast(r.kept ? 'Japa is already running' : 'Japa started') }
        else if (q === 'now') setTimeout(() => document.querySelector('[data-tour=now]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 600)
      } catch (e) { toast(`Could not start: ${e?.message || e}`) }
      setIntent(x => (x ? { ...x, quick: undefined } : x))
    })
  }, [intent?.quick, st, profile?.onboarded]) // eslint-disable-line react-hooks/exhaustive-deps
  const clearIntent = useCallback(() => setIntent(null), [])
  const go = r => (location.hash = '#/' + (r === 'today' ? '' : r))
  const openDay = d => { setDate(d); go('today') }

  let screen
  if (!st || user === undefined || (user && profile === undefined)) screen = <Splash key="splash" />
  else if (!user) screen = showLogin ? <Login key="login" st={st} /> : <Landing key="landing" lang={lang} setLang={setLang} onStart={() => setShowLogin(true)} />
  else if (!profile?.onboarded) screen = <Onboarding key="onb" st={st} user={user} onDone={setProfile} />
  else if (!date) screen = <Splash key="splash2" />

  if (screen) return <LangContext.Provider value={lang}><MotionConfig reducedMotion={lite ? 'always' : 'user'}><DivineBackground /><AnimatePresence mode="wait">{screen}</AnimatePresence><Toaster /><PageWipe /></MotionConfig></LangContext.Provider>

  const [base, sub] = route.split('/')
  let page
  if (base === 'analysis') page = <Analysis st={st} profile={profile} onOpenDay={openDay} cal={cal} />
  else if (base === 'history') page = <History st={st} profile={profile} onOpenDay={openDay} cal={cal} />
  else if (base === 'settings') page = <Settings st={st} user={user} profile={profile} saveProfile={saveProfile} photo={photo} setPhoto={setPhoto} avatar={avatar} setAvatar={setAvatar} goMentor={() => go('mentor')}
    lang={lang} setLang={setLang} theme={theme} setTheme={setTheme} onHelp={() => setHelp(true)} onGuide={() => setGuide(true)} onSpot={openSpot} onNews={() => setNews(true)} sub={sub} />
  else if (base === 'mentor') page = <Mentor st={st} user={user} menteeUid={sub} open={uid => go('mentor/' + uid)} back={() => go('mentor')} />
  else page = <Today st={st} profile={profile} saveProfile={saveProfile} photo={photo} avatar={avatar} date={date} setDate={setDate} intent={intent} clearIntent={clearIntent} go={go} cal={cal} reloadKey={reloadKey} />
  const active = base === 'mentor' ? 'settings' : (base || 'today')

  return (
    <LangContext.Provider value={lang}>
    <MotionConfig reducedMotion={lite ? 'always' : 'user'}>
      <div className="min-h-dvh">
        <SyncPill />
        <DivineBackground />
        <AnimatePresence mode="wait">
          <motion.main key={base || 'today'} className="max-w-lg mx-auto" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28, ease }}><Suspense fallback={<div className="h-[60vh] grid place-items-center text-mut text-sm">{translate(lang, 'common.loading')}</div>}>{page}</Suspense></motion.main>
        </AnimatePresence>
        <TimerBar st={st} profile={profile} saveProfile={saveProfile} onSaved={() => setReloadKey(k => k + 1)} />
        <nav data-tour="nav" className="noprint fixed bottom-0 inset-x-0 z-40 bg-card/[0.97] border-t border-line safe-b">
          <div className="max-w-lg mx-auto grid grid-cols-4 px-2">
            {TABS.map(([r, I, l]) => {
              const on = active === r
              return (
                <button key={r} onClick={() => { if (r === 'today') setDate(logicalNow(profile).date); go(r) }} className={cx('relative flex flex-col items-center gap-1 pt-2.5 pb-1 text-[11px] font-medium transition-colors', on ? 'text-shyam' : 'text-faint hover:text-mut')} aria-current={on ? 'page' : undefined}>
                  {on && <motion.span layoutId="navpill" transition={spring} className="absolute top-1.5 w-12 h-8 rounded-xl bg-[#e9edfb] dark:bg-white/10" />}
                  <I size={21} strokeWidth={on ? 2.1 : 1.75} className="relative" /><span className="relative">{translate(lang, l)}</span>
                </button>
              )
            })}
          </div>
        </nav>
        <Toaster />
        <PageWipe />
        <Guide open={guide} lang={lang} setLang={setLang} name={profile?.name} onFinish={finishGuide} />
        <Spotlight open={spot} lang={lang} onClose={() => setSpot(false)} />
        <HelpSheet open={help} onClose={() => setHelp(false)} lang={lang} onGuide={() => { setHelp(false); setGuide(true) }} onSpot={openSpot} />
        <WhatsNewSheet open={news && !guide} onClose={closeNews} />
        <NativeExtras st={st} profile={profile} lang={lang} saves={reloadKey} onSaved={() => setReloadKey(k => k + 1)}
          onOpen={r => { if (r.route) location.hash = '#/' + r.route; else { location.hash = '#/'; setIntent({ block: r.block, date: r.date }) } }} />
        <JapaCheck st={st} profile={profile} onSaved={() => setReloadKey(k => k + 1)} />
      </div>
    </MotionConfig>
    </LangContext.Provider>
  )
}

function Splash() {
  return (
    <motion.div className="min-h-dvh grid place-items-center bg-[radial-gradient(120%_120%_at_0%_0%,#2b3f97,#1b2a6b_55%,#0f1847)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ scale: 0.8, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ duration: 0.8, ease }} className="w-20"><Feather className="w-full h-auto" /></motion.div>
    </motion.div>
  )
}

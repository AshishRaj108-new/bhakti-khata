import { cloneElement, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Upload, Sun, MoonStar, Smartphone, PlayCircle, Compass, LifeBuoy, MessageSquareHeart, Check, Crop, Bell, CalendarDays, Quote, UserCheck, Download,
  LogOut, X, ImagePlus, ChevronRight, ChevronLeft, MapPin, LocateFixed, Tag, RotateCcw, Trash2, KeyRound, Sparkles, Languages, Palette, Clock, FileText,
  ShieldAlert, User, Bot, HeartHandshake, Info, Gauge,
} from 'lucide-react'
import { Card, Btn, Field, inputCls, toast, cx, PageHeader, Segmented } from '../components/ui.jsx'
import { Photo } from '../components/Photo.jsx'
import { Cropper } from '../components/Cropper.jsx'
import { enableNotifications, disableNotifications, testNotification, isIOS, isStandalone } from '../lib/notify.js'
import { NATIVE, shareNative, addWidget, addTile, askNotifications, openPhoneSettings, testReminder } from '../lib/native.js'
import { planReminders } from '../lib/reminders.js'
import { useNativeInfo, ScreenConsent } from '../components/nativeextras.jsx'
import { blocksFor, fmtDate, fmt12, logicalNow } from '../lib/time.js'
import { CITIES, DEFAULT_LOC } from '../lib/vcal.js'
import { KINDS, DEFAULT_ACTIVITIES, TAG_COLORS, activitiesFor, buzz } from '../lib/catalog.js'
import { aiAvailable } from '../lib/ai.js'
import { DEMO, PICKED_DEMO, leaveDemo } from '../lib/demo.js'
import { useT, usePick, LANGS, useLang } from '../lib/i18n.js'
import { RestoreSheet, DeleteSheet, FeedbackSheet, ShareButtons } from '../components/account.jsx'
import { ReportSheet } from '../components/report.jsx'
import { StoryView, StoryBanner } from '../components/story.jsx'
import { storyMonth } from '../lib/story.js'
import { APP_VERSION, ANDROID_APP } from '../lib/version.js'

/* ───────── building blocks: grouped list rows like the phone's own settings ───────── */
const TILE = { shyam: 'bg-[#2b3f97]', gold: 'bg-[#c99a2e]', teal: 'bg-[#0e8a83]', rose: 'bg-[#e0445a]', violet: 'bg-[#7c5cc4]', slate: 'bg-[#5b6480]', orange: 'bg-[#e07a3f]', sky: 'bg-[#2f86d6]' }
function Row({ icon: I, tone = 'shyam', title, value, onClick, danger, last }) {
  return (
    <motion.button whileTap={{ scale: 0.985 }} onClick={() => { buzz(8); onClick?.() }}
      className={cx('w-full flex items-center gap-3 pl-3.5 pr-3 py-3 text-left transition-colors hover:bg-line2/60', !last && 'border-b border-line')}>
      <span className={cx('w-8 h-8 rounded-[10px] grid place-items-center text-white shrink-0', danger ? 'bg-[#e0445a]' : TILE[tone])}><I size={16} /></span>
      <span className={cx('flex-1 min-w-0 text-[15px] font-medium truncate', danger && 'text-bad')}>{title}</span>
      {value != null && <span className="text-[13px] text-mut truncate max-w-[45%] text-right">{value}</span>}
      <ChevronRight size={16} className="text-faint shrink-0" />
    </motion.button>
  )
}
function Group({ title, children, foot }) {
  const kids = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean)
  return (
    <div className="mt-6">
      {title && <div className="px-1.5 mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-mut">{title}</div>}
      <Card className="overflow-hidden">{kids.map((k, i) => (k.type === Row ? cloneElement(k, { last: i === kids.length - 1 }) : k))}</Card>
      {foot && <p className="px-1.5 mt-1.5 text-[12px] text-mut">{foot}</p>}
    </div>
  )
}
function Switch({ on, onChange, label }) {
  return (
    <button role="switch" aria-checked={!!on} aria-label={label} onClick={() => { buzz(8); onChange(!on) }} className={cx('relative w-12 h-7 rounded-full transition-colors shrink-0', on ? 'bg-good' : 'bg-line')}>
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 34 }} className={cx('absolute top-0.5 w-6 h-6 rounded-full bg-white shadow', on ? 'right-0.5' : 'left-0.5')} />
    </button>
  )
}
function SubPage({ title, sub, children }) {
  const t = useT()
  const back = () => { if (window.__bkSettingsPush) { window.__bkSettingsPush = false; history.back() } else location.hash = '#/settings' }
  return (
    <motion.div initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 36 }} className="pb-28">
      <header className="sticky top-0 z-20 px-2 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2 bg-card/[0.92] border-b border-line">
        <div className="flex items-center gap-1">
          <button onClick={back} className="h-10 pl-1 pr-3 rounded-xl inline-flex items-center gap-0.5 text-shyam2 font-medium text-[15px] hover:bg-line2" aria-label="Back"><ChevronLeft size={22} />{t('nav.profile')}</button>
        </div>
        <h1 className="px-3 mt-1 text-[24px] font-semibold tracking-tight">{title}</h1>
        {sub && <p className="px-3 text-[13px] text-mut">{sub}</p>}
      </header>
      <div className="px-4 pt-4">{children}</div>
    </motion.div>
  )
}

export default function Settings(props) {
  const { st, user, profile, saveProfile, photo, avatar, goMentor, lang, setLang, theme, setTheme, onHelp, onGuide, onSpot, onNews, sub } = props
  const t = useT()
  const pick = usePick()
  const [sheet, setSheet] = useState(null)
  const [report, setReport] = useState(null)
  const open = id => { window.__bkSettingsPush = true; location.hash = '#/settings/' + id }
  useEffect(() => { window.scrollTo({ top: 0 }) }, [sub])
  const exportData = async () => {
    const today = logicalNow(profile).date
    const days = await st.allDays(undefined, true); const reviews = await st.listReviews(); const insights = await st.listInsights()
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), profile, days, reviews, insights }, null, 2)], { type: 'application/json' })
    if (NATIVE) return shareNative({ blob, name: `bhakti-khata-${today}.json` })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bhakti-khata-${today}.json`; a.click()
  }
  const loc = profile.location || DEFAULT_LOC
  const custom = (profile.customActs || []).filter(a => !a.archived)
  const langName = (LANGS.find(l => l[0] === lang) || [])[1]
  const themeName = t(`set.theme.${theme || 'system'}`)
  const shared = { ...props, pick, t, exportData, setSheet, setReport }

  let body
  switch (sub) {
    case 'profile': body = <ProfilePage {...shared} />; break
    case 'day': body = <DayPage {...shared} />; break
    case 'calendar': body = <CalendarPage {...shared} />; break
    case 'tags': body = <TagsPage {...shared} />; break
    case 'language': body = <SubPage title={t('set.language')} sub={t('set.languageSub')}><LangPicker lang={lang} setLang={setLang} /></SubPage>; break
    case 'appearance': body = <AppearancePage {...shared} />; break
    case 'reminders': body = <RemindersPage {...shared} />; break
    case 'reports': body = <ReportsPage {...shared} />; break
    case 'ai': body = <AiPage {...shared} />; break
    case 'quotes': body = <QuotesPage {...shared} />; break
    case 'mentor': body = <MentorPage {...shared} />; break
    case 'help': body = <HelpPage {...shared} />; break
    case 'feedback': body = <FeedbackPage {...shared} />; break
    case 'account': body = <AccountPage {...shared} />; break
    default: body = (
      <div className="pb-28">
        <PageHeader eyebrow={pick({ en: 'Settings', hi: 'सेटिंग्स', hg: 'Settings' })} title={t('nav.profile')} />
        <div className="px-4">
          {DEMO && <Card className="p-3 mb-3 text-[13px] text-ink2 bg-gold-soft border-[#ecd9a6]"><b>Demo mode.</b> Data is stored only in this browser.</Card>}
          {/* who you are */}
          <Card as="button" onClick={() => open('profile')} className="w-full p-4 flex items-center gap-4 text-left bg-[radial-gradient(120%_140%_at_0%_0%,#2b3f97,#1b2a6b_55%,#0f1847)] border-0 text-white">
            <Photo src={avatar} kind="user" size="w-16 h-16" label="You" />
            <div className="flex-1 min-w-0">
              <div className="text-[19px] font-semibold truncate">{profile.name || 'Devotee'}</div>
              <div className="text-[12.5px] text-white/70 truncate">{user.email}</div>
              <div className="flex gap-1.5 mt-2 text-[11.5px]">
                <span className="rounded-md bg-white/15 px-2 py-0.5 num">{profile.roundsTarget || 16} rounds</span>
                <span className="rounded-md bg-white/15 px-2 py-0.5 num">{fmt12(profile.wake || '04:00')} – {fmt12(profile.bed || '21:30')}</span>
              </div>
            </div>
            <ChevronRight size={18} className="text-white/60" />
          </Card>

          {/* website only: the Android app (iPhones cannot install it) */}
          {!NATIVE && !isIOS() && (
            <a href={ANDROID_APP.url} target="_blank" rel="noreferrer" className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5 hover:bg-line2/60 transition-colors">
              <img src="./icon-192.png" alt="" className="w-11 h-11 rounded-xl shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="flex items-center gap-2 text-[15px] font-semibold">{pick({ en: 'Get the Android app', hi: 'Android ऐप डाउनलोड करें', hg: 'Android app download karo' })}{ANDROID_APP.beta && <span className="text-[10.5px] font-semibold rounded-md px-1.5 py-0.5 bg-gold-soft text-[#8a6412]">Beta</span>}</span>
                <span className="block text-[12.5px] text-mut mt-0.5">{pick({ en: 'Widgets and a clock-style timer, same account', hi: 'विजेट और घड़ी जैसा टाइमर, वही अकाउंट', hg: 'Widget aur ghadi jaisa timer, wahi account' })}</span>
              </span>
              <span className="w-9 h-9 rounded-full bg-shyam text-white grid place-items-center shrink-0"><Download size={16} /></span>
            </a>
          )}

          <Group title={pick({ en: 'Sādhana', hi: 'साधना', hg: 'Sādhana' })}>
            <Row icon={Clock} tone="shyam" title={pick({ en: 'Day & schedule', hi: 'दिन और समय', hg: 'Din aur samay' })} value={`${fmt12(profile.wake || '04:00')}`} onClick={() => open('day')} />
            <Row icon={CalendarDays} tone="teal" title={pick({ en: 'Calendar & Ekādaśī', hi: 'पंचांग और एकादशी', hg: 'Calendar aur Ekādaśī' })} value={loc.name} onClick={() => open('calendar')} />
            <Row icon={Tag} tone="gold" title={pick({ en: 'Tags & colours', hi: 'टैग और रंग', hg: 'Tags aur rang' })} value={custom.length ? `${custom.length} yours` : null} onClick={() => open('tags')} />
          </Group>

          <Group title={pick({ en: 'Insights', hi: 'जानकारी', hg: 'Insights' })}>
            <Row icon={FileText} tone="sky" title={pick({ en: 'Reports & statements', hi: 'रिपोर्ट और स्टेटमेंट', hg: 'Report aur statement' })} onClick={() => open('reports')} />
            <Row icon={Bot} tone="violet" title={t('set.ai')} value={aiAvailable() ? pick({ en: 'Connected', hi: 'जुड़ा', hg: 'Connected' }) : pick({ en: 'Off', hi: 'बंद', hg: 'Off' })} onClick={() => open('ai')} />
            <Row icon={Quote} tone="orange" title={t('set.quotes')} value={(profile.quotes || []).length || null} onClick={() => open('quotes')} />
            <Row icon={UserCheck} tone="slate" title={t('set.mentor')} value={profile.mentorEmail ? pick({ en: 'Shared', hi: 'साझा', hg: 'Shared' }) : null} onClick={() => open('mentor')} />
          </Group>

          <Group title={pick({ en: 'App', hi: 'ऐप', hg: 'App' })}>
            <Row icon={Bell} tone="rose" title={t('set.reminders')} value={profile.notify ? pick({ en: 'On', hi: 'चालू', hg: 'On' }) : pick({ en: 'Off', hi: 'बंद', hg: 'Off' })} onClick={() => open('reminders')} />
            <Row icon={Languages} tone="sky" title={t('set.language')} value={langName} onClick={() => open('language')} />
            <Row icon={Palette} tone="violet" title={t('set.theme')} value={themeName + (profile.lite ? ' · Smooth' : '')} onClick={() => open('appearance')} />
          </Group>

          <Group title={pick({ en: 'Support', hi: 'सहायता', hg: 'Support' })}>
            <Row icon={LifeBuoy} tone="teal" title={t('set.help')} onClick={() => open('help')} />
            <Row icon={HeartHandshake} tone="gold" title={pick({ en: 'Feedback & share', hi: 'सुझाव और शेयर', hg: 'Feedback aur share' })} onClick={() => open('feedback')} />
          </Group>

          <Group title={t('set.account')}>
            <Row icon={User} tone="slate" title={pick({ en: 'Account & data', hi: 'अकाउंट और डेटा', hg: 'Account aur data' })} value={pick({ en: 'Backup, restore', hi: 'बैकअप, रीस्टोर', hg: 'Backup, restore' })} onClick={() => open('account')} />
          </Group>

          <div className="mt-8">
            <Btn kind="secondary" className="w-full h-12" onClick={() => (PICKED_DEMO ? leaveDemo() : st.signOut())}><LogOut size={16} />{PICKED_DEMO ? 'Leave the demo' : t('set.signOut')}</Btn>
          </div>
          <div className="text-center text-[11px] text-faint mt-6">Bhakti Khata {APP_VERSION} · <a href="https://bhakti-khata.web.app/privacy.html" target="_blank" rel="noreferrer" className="underline">Privacy</a></div>
        </div>
      </div>
    )
  }
  return (
    <>
      <AnimatePresence mode="wait" initial={false}><motion.div key={sub || 'main'}>{body}</motion.div></AnimatePresence>
      <RestoreSheet open={sheet === 'restore'} onClose={() => setSheet(null)} st={st} />
      <DeleteSheet open={sheet === 'delete'} onClose={() => setSheet(null)} st={st} onBackup={exportData} />
      <FeedbackSheet open={sheet === 'feedback'} onClose={() => setSheet(null)} st={st} />
      <ReportSheet open={!!report} initial={report || '15'} onClose={() => setReport(null)} st={st} profile={profile} />
    </>
  )
}

/* ───────── pages ───────── */
function ProfilePage({ st, profile, saveProfile, photo, setPhoto, avatar, setAvatar, pick }) {
  const [crop, setCrop] = useState(null)
  const [name, setName] = useState(profile.name || '')
  const upload = (which, setter) => e => { const f = e.target.files?.[0]; if (!f) return; setCrop({ which, setter, file: f }); e.target.value = '' }
  const finishCrop = async url => { const c = crop; setCrop(null); try { c.setter(url); await st.savePhoto(url, c.which); toast('Photo updated') } catch { toast('Could not save this image') } }
  return (
    <SubPage title={pick({ en: 'Profile', hi: 'प्रोफ़ाइल', hg: 'Profile' })}>
      <Card className="p-5 bg-[radial-gradient(120%_120%_at_0%_0%,#2b3f97,#1b2a6b_55%,#0f1847)] border-0 text-white">
        <div className="grid grid-cols-2 gap-4">
          {[['photo', 'Śrīla Prabhupāda', photo, setPhoto, 'Shown on your home screen'], ['avatar', 'Your photo', avatar, setAvatar, 'Your profile picture']].map(([which, label, src, setter, hint]) => (
            <div key={which} className="text-center">
              <Photo src={src} kind={which === 'avatar' ? 'user' : 'p'} size="w-20 h-20 mx-auto" label={label} onClick={() => document.getElementById('up-' + which).click()} />
              <div className="text-[13px] font-medium mt-2">{label}</div>
              <div className="text-[11px] text-white/60">{hint}</div>
              <div className="flex justify-center gap-1 mt-2">
                <Btn kind="light" size="sm" onClick={() => document.getElementById('up-' + which).click()}><ImagePlus size={13} />{src ? 'Change' : 'Upload'}</Btn>
                {src && <Btn kind="light" size="sm" aria-label="Adjust" onClick={() => setCrop({ which, setter, file: src })}><Crop size={13} /></Btn>}
                {src && <Btn kind="light" size="sm" aria-label="Remove" onClick={async () => { setter(null); await st.savePhoto(null, which) }}><X size={13} /></Btn>}
              </div>
              <input id={'up-' + which} type="file" accept="image/*" className="hidden" onChange={upload(which, setter)} />
            </div>
          ))}
        </div>
        <p className="text-[11px] text-white/55 mt-4 text-center">Use photos you have the right to use. Śrīla Prabhupāda’s photographs are © The Bhaktivedanta Book Trust.</p>
      </Card>
      <Card className="p-4 mt-4">
        <Field label="Name"><input className={inputCls} value={name} onChange={e => setName(e.target.value)} /></Field>
        <Btn className="w-full" onClick={() => saveProfile({ name: name.trim() }).then(() => toast('Saved'))}>Save</Btn>
      </Card>
      <Cropper open={!!crop} file={crop?.file} title={crop?.which === 'avatar' ? 'Adjust your photo' : 'Adjust Śrīla Prabhupāda’s photo'} onClose={() => setCrop(null)} onDone={finishCrop} />
    </SubPage>
  )
}

function DayPage({ profile, saveProfile, pick }) {
  const [p, setP] = useState(profile)
  useEffect(() => setP(profile), [profile])
  const set = (k, v) => setP(x => ({ ...x, [k]: v }))
  const bl = blocksFor(p)
  return (
    <SubPage title={pick({ en: 'Day & schedule', hi: 'दिन और समय', hg: 'Din aur samay' })} sub={pick({ en: 'Your blocks start from your wake-up time', hi: 'आपके ब्लॉक उठने के समय से शुरू होते हैं', hg: 'Aapke blocks uthne ke time se shuru hote hain' })}>
      <Card className="p-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Wake-up time"><input type="time" className={inputCls} value={p.wake || '04:00'} onChange={e => set('wake', e.target.value)} /></Field>
          <Field label="Bedtime"><input type="time" className={inputCls} value={p.bed || '21:30'} onChange={e => set('bed', e.target.value)} /></Field>
        </div>
        <Field label="Daily round target"><input type="number" min="1" inputMode="numeric" className={inputCls} value={p.roundsTarget || 16} onChange={e => set('roundsTarget', e.target.value)} /></Field>
        <div className="text-xs text-mut mb-4">Your blocks. A reminder arrives as each one ends.
          <div className="flex flex-wrap gap-1.5 mt-2">{bl.map(b => <span key={b.i} className="rounded-lg bg-line2 border border-line px-2 py-1 num text-ink2">{b.label}</span>)}</div>
        </div>
        <Btn className="w-full" onClick={() => saveProfile({ wake: p.wake, bed: p.bed, roundsTarget: Number(p.roundsTarget) || 16 }).then(() => toast('Saved'))}>Save changes</Btn>
      </Card>
      <Card className="p-4 mt-4 flex items-center gap-3">
        <div className="flex-1"><div className="text-[15px] font-medium">{pick({ en: 'To-do suggestions', hi: 'टू-डू सुझाव', hg: 'To-do suggestions' })}</div><p className="text-[12.5px] text-mut mt-0.5">{pick({ en: 'Ideas under your to-do list, from your last two weeks.', hi: 'आपकी टू-डू सूची के नीचे, पिछले दो हफ़्तों से सुझाव।', hg: 'To-do list ke neeche, pichhle do hafton se sujhaav.' })}</p></div>
        <Switch on={profile.todoSuggest !== false} onChange={v => saveProfile({ todoSuggest: v })} label="To-do suggestions" />
      </Card>
    </SubPage>
  )
}

function CalendarPage({ profile, saveProfile, pick, t }) {
  const [ekInput, setEkInput] = useState('')
  const [bulk, setBulk] = useState('')
  const today = logicalNow(profile).date
  const loc = profile.location || DEFAULT_LOC
  const manual = profile.ekadashiManual || []
  const upcoming = (profile.ekadashi || []).filter(d => d >= today)
  const addEk = list => saveProfile({ ekadashiManual: [...new Set([...manual, ...list])].filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort() })
  const parseBulk = () => {
    const found = [...bulk.matchAll(/(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})[./-](\d{1,2})[./-](\d{4})/g)].map(m => m[1] ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : `${m[6]}-${m[5].padStart(2, '0')}-${m[4].padStart(2, '0')}`)
    if (!found.length) return toast('No dates found. Use 2027-01-14 or 14/01/2027')
    addEk(found); setBulk(''); toast(`${found.length} dates added`)
  }
  const gps = () => {
    if (!navigator.geolocation) return toast('Location is not available on this device')
    navigator.geolocation.getCurrentPosition(pos => {
      const l = { name: 'My location', lat: Math.round(pos.coords.latitude * 1e4) / 1e4, lon: Math.round(pos.coords.longitude * 1e4) / 1e4, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }
      saveProfile({ location: l }).then(() => toast('Location updated'))
    }, () => toast('Location permission was denied'), { timeout: 10000 })
  }
  return (
    <SubPage title={pick({ en: 'Calendar & Ekādaśī', hi: 'पंचांग और एकादशी', hg: 'Calendar aur Ekādaśī' })} sub={t('set.locationSub')}>
      <div className="px-1.5 mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-mut">{t('set.location')}</div>
      <Card className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-line2 grid place-items-center text-shyam"><MapPin size={18} /></div>
          <div className="flex-1 min-w-0"><div className="text-sm font-medium">{loc.name}</div><div className="text-xs text-mut num">{loc.lat.toFixed(3)}, {loc.lon.toFixed(3)} · {loc.tz}</div></div>
        </div>
        <div className="flex gap-2">
          <select className={inputCls} value={CITIES.some(c => c.name === loc.name) ? loc.name : ''} onChange={e => { const c = CITIES.find(x => x.name === e.target.value); if (c) saveProfile({ location: c }).then(() => toast(`Calendar set for ${c.name}`)) }} aria-label="City">
            <option value="" disabled>Choose a city</option>
            {CITIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
          <Btn kind="secondary" onClick={gps}><LocateFixed size={15} />GPS</Btn>
        </div>
      </Card>
      <div className="px-1.5 mt-6 mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-mut">{t('set.ekadashi')}</div>
      <Card className="p-4">
        <label className="flex items-center justify-between gap-3 mb-4">
          <span><span className="text-sm font-medium block">Use calculated dates</span><span className="text-xs text-mut">For {loc.name}. Turn off to use only the dates you add.</span></span>
          <Switch on={profile.ekAuto !== false} onChange={v => saveProfile({ ekAuto: v })} label="Use calculated dates" />
        </label>
        <div className="flex gap-2">
          <input type="date" className={inputCls} value={ekInput} onChange={e => setEkInput(e.target.value)} aria-label="Ekādaśī date" />
          <Btn onClick={() => { if (ekInput) { addEk([ekInput]); setEkInput('') } }}>Add</Btn>
        </div>
        <details className="mt-3">
          <summary className="text-[13px] font-medium text-ink2 cursor-pointer select-none">Paste dates from your temple calendar</summary>
          <textarea rows={4} className={cx(inputCls, 'h-auto mt-2 py-2')} value={bulk} onChange={e => setBulk(e.target.value)} placeholder={'2027-01-14\n29/01/2027'} />
          <Btn kind="secondary" size="sm" className="mt-2" onClick={parseBulk}>Add dates</Btn>
        </details>
        <div className="flex items-center gap-2 mt-4 mb-2 text-xs text-mut"><CalendarDays size={14} />Next {Math.min(8, upcoming.length)} of {upcoming.length} upcoming</div>
        <div className="flex flex-wrap gap-1.5">
          {upcoming.slice(0, 8).map(d => (
            <span key={d} className={cx('inline-flex items-center gap-1 rounded-lg border text-[13px] h-7 num', manual.includes(d) ? 'bg-gold-soft border-[#ecd9a6] pl-2 pr-0.5' : 'bg-line2 border-line px-2')}>{fmtDate(d)} {d.slice(0, 4)}
              {manual.includes(d) && <button aria-label="Remove" className="w-6 h-6 grid place-items-center rounded text-mut hover:text-ink" onClick={() => saveProfile({ ekadashiManual: manual.filter(x => x !== d) })}><X size={13} /></button>}
            </span>
          ))}
        </div>
        {manual.length > 0 && <p className="text-[11px] text-mut mt-2">Gold dates were added by you.</p>}
      </Card>
    </SubPage>
  )
}

function TagsPage({ profile, saveProfile, pick, t }) {
  const [newTag, setNewTag] = useState({ label: '', kind: 'bhakti' })
  const [colorFor, setColorFor] = useState(null)
  const custom = (profile.customActs || []).filter(a => !a.archived)
  const hidden = (profile.hiddenActs || []).map(id => DEFAULT_ACTIVITIES.find(a => a.id === id)).filter(Boolean)
  return (
    <SubPage title={pick({ en: 'Tags & colours', hi: 'टैग और रंग', hg: 'Tags aur rang' })} sub={t('set.tagsSub')}>
      <Card className="p-4">
        <div className="flex gap-2">
          <input className={inputCls} placeholder="New tag, e.g. Tulasī pūjā" value={newTag.label} onChange={e => setNewTag({ ...newTag, label: e.target.value })} />
          <Btn onClick={() => { const label = newTag.label.trim(); if (!label) return; saveProfile({ customActs: [...(profile.customActs || []), { id: 'c_' + Date.now().toString(36), label, kind: newTag.kind, icon: 'Tag' }] }).then(() => { toast('Tag added'); setNewTag({ ...newTag, label: '' }) }) }}>Add</Btn>
        </div>
        <Segmented className="mt-2 w-full" value={newTag.kind} onChange={k => setNewTag({ ...newTag, kind: k })} options={Object.entries(KINDS).map(([k, v]) => [k, v.label])} />
        {custom.length > 0 && <div className="mt-4">
          <div className="text-xs text-mut mb-2">Your tags</div>
          <div className="flex flex-wrap gap-1.5">{custom.map(a => (
            <span key={a.id} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card pl-2.5 pr-0.5 h-8 text-[13px]"><span className="w-1.5 h-1.5 rounded-full" style={{ background: (profile.tagColors || {})[a.id] || KINDS[a.kind].color }} /><Tag size={13} className="text-mut" />{a.label}
              <button aria-label={`Delete ${a.label}`} className="w-7 h-7 grid place-items-center rounded-lg text-mut hover:text-bad" onClick={() => saveProfile({ customActs: profile.customActs.map(x => (x.id === a.id ? { ...x, archived: true } : x)) })}><Trash2 size={13} /></button>
            </span>))}
          </div>
        </div>}
        {hidden.length > 0 && <div className="mt-4">
          <div className="text-xs text-mut mb-2">Removed default tags</div>
          <div className="flex flex-wrap gap-1.5">{hidden.map(a => (
            <button key={a.id} className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-line px-2.5 h-8 text-[13px] text-mut hover:text-ink" onClick={() => saveProfile({ hiddenActs: profile.hiddenActs.filter(x => x !== a.id) })}><RotateCcw size={12} />{a.label}</button>))}
          </div>
        </div>}
      </Card>
      <div className="px-1.5 mt-6 mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-mut">{t('set.colors')}</div>
      <Card className="p-4">
        {Object.entries(KINDS).map(([k, v]) => {
          const items = activitiesFor(profile).visible.filter(a => a.kind === k)
          if (!items.length) return null
          return (
            <div key={k} className="mb-3 last:mb-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-mut mb-2">{v.label}</div>
              <div className="flex flex-wrap gap-1.5">
                {items.map(a => (
                  <button key={a.id} onClick={() => setColorFor(c => (c === a.id ? null : a.id))}
                    className={cx('inline-flex items-center gap-2 rounded-xl border px-2.5 h-8 text-[13px] transition-colors', colorFor === a.id ? 'border-ink/40 bg-line2' : 'border-line bg-card hover:bg-line2')}>
                    <span className="w-3.5 h-3.5 rounded-full ring-2 ring-white shadow" style={{ background: a.color }} />{a.label}
                  </button>
                ))}
              </div>
              <AnimatePresence>
                {colorFor && items.some(a => a.id === colorFor) && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="mt-2 rounded-xl bg-line2 p-3 flex flex-wrap gap-2">
                      {TAG_COLORS.map(c => {
                        const on = (profile.tagColors || {})[colorFor] === c
                        return <motion.button key={c} whileTap={{ scale: 0.85 }} aria-label={`Colour ${c}`} onClick={() => { buzz(); saveProfile({ tagColors: { ...(profile.tagColors || {}), [colorFor]: c } }) }}
                          className={cx('w-8 h-8 rounded-full grid place-items-center ring-2', on ? 'ring-ink' : 'ring-white')} style={{ background: c }}>{on && <Check size={14} className="text-white" />}</motion.button>
                      })}
                      <button className="h-8 px-3 rounded-full text-[12px] border border-line bg-white text-ink2" onClick={() => { const x = { ...(profile.tagColors || {}) }; delete x[colorFor]; saveProfile({ tagColors: x }) }}>Default</button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </Card>
    </SubPage>
  )
}

function LangPicker({ lang, setLang }) {
  return (
    <Card className="overflow-hidden">
      {LANGS.map(([id, label, note], i) => (
        <button key={id} onClick={() => { buzz(8); setLang(id) }} aria-pressed={lang === id} className={cx('w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-line2/60', i < LANGS.length - 1 && 'border-b border-line')}>
          <span className="flex-1"><span className="block text-[15px] font-medium">{label}</span><span className="block text-[12px] text-mut">{note}</span></span>
          {lang === id && <Check size={18} className="text-shyam2" />}
        </button>
      ))}
    </Card>
  )
}

function AppearancePage({ profile, saveProfile, theme, setTheme, t, pick }) {
  return (
    <SubPage title={t('set.theme')} sub={t('set.themeSub')}>
      <Card className="p-2 grid grid-cols-3 gap-1.5">
        {[['system', Smartphone, 'set.theme.system'], ['light', Sun, 'set.theme.light'], ['dark', MoonStar, 'set.theme.dark']].map(([id, I, k]) => (
          <button key={id} onClick={() => setTheme(id)} aria-pressed={theme === id}
            className={cx('rounded-xl py-3 flex flex-col items-center gap-1.5 text-[13px] font-medium transition-colors', theme === id ? 'bg-shyam text-white shadow-sm' : 'hover:bg-line2 text-ink2')}>
            <I size={18} />{t(k)}
          </button>
        ))}
      </Card>
      <Card className="p-4 mt-4 flex items-center gap-3">
        <span className="w-8 h-8 rounded-[10px] grid place-items-center text-white bg-[#0e8a83] shrink-0"><Gauge size={16} /></span>
        <div className="flex-1"><div className="text-[15px] font-medium">{t('set.smooth')}</div><p className="text-[12px] text-mut mt-0.5">{pick({ en: 'Fewer animations, for older phones. The app looks the same, just steadier.', hi: 'कम एनिमेशन, पुराने फ़ोन के लिए।', hg: 'Kam animation, purane phone ke liye.' })}</p></div>
        <Switch on={!!profile.lite} onChange={v => saveProfile({ lite: v })} label="Smooth mode" />
      </Card>
    </SubPage>
  )
}

function RemindersPage({ st, user, profile, saveProfile, t, pick }) {
  const [busy, setBusy] = useState(false)
  const [nmsg, setNmsg] = useState('')
  const notifOn = async () => {
    setBusy(true); setNmsg('')
    try { const r = await enableNotifications(st, profile); setNmsg(r.msg); if (r.ok) saveProfile({ notify: true, snoozeKey: r.snoozeKey }) }
    catch (e) { console.error(e); setNmsg('Something went wrong: ' + (e.message || e)) }
    setBusy(false)
  }
  return (
    <SubPage title={t('set.reminders')}>
      {NATIVE ? <PhoneReminders profile={profile} pick={pick} /> : <Card className="p-4">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-[10px] grid place-items-center text-white bg-[#e0445a] shrink-0"><Bell size={16} /></span>
          <div className="flex-1"><div className="text-[15px] font-medium">Block reminders</div><p className="text-[12.5px] text-mut mt-0.5">A notification at the end of every block, and on Ekādaśī morning.</p></div>
          <span className={cx('text-[11px] font-semibold rounded-md px-1.5 py-0.5', profile.notify ? 'text-good bg-good-soft' : 'text-mut bg-line2')}>{profile.notify ? 'On' : 'Off'}</span>
        </div>
        {isIOS() && !isStandalone() && <p className="text-[13px] mt-3 rounded-lg bg-line2 p-3">On iPhone, tap <b>Share → Add to Home Screen</b> in Safari, then open the app from the home-screen icon to enable reminders.</p>}
        <div className="flex gap-2 mt-4 flex-wrap">
          {profile.notify ? <>
            <Btn kind="secondary" size="sm" onClick={async () => setNmsg(await testNotification(user.uid, profile.snoozeKey))}>Send test</Btn>
            <Btn kind="secondary" size="sm" disabled={busy} onClick={notifOn}>Enable on this device</Btn>
            <Btn kind="danger" size="sm" onClick={async () => { await disableNotifications(st); saveProfile({ notify: false }); setNmsg('Reminders turned off') }}>Turn off</Btn>
          </> : <Btn disabled={busy} onClick={notifOn}>{busy ? 'Enabling…' : 'Enable reminders'}</Btn>}
        </div>
        {nmsg && <p className="text-[13px] mt-3 text-ink2">{nmsg}</p>}
      </Card>}
      <Card className="p-4 mt-4 flex items-center gap-3">
        <div className="flex-1"><div className="text-[15px] font-medium">{pick({ en: 'Timer in the notification bar', hi: 'नोटिफ़िकेशन बार में टाइमर', hg: 'Notification bar mein timer' })}</div><p className="text-[12.5px] text-mut mt-0.5">{pick({ en: 'While a timer runs, it stays in the notification bar with its tag’s icon. Stop it from there or from the app.', hi: 'टाइमर चलते समय वह अपने टैग के आइकन के साथ नोटिफ़िकेशन बार में रहता है।', hg: 'Timer chalte waqt wo apne tag ke icon ke saath notification bar mein rehta hai.' })}</p></div>
        <Switch on={profile.timerNotes !== false} onChange={v => saveProfile({ timerNotes: v })} label="Timer notifications" />
      </Card>
      {NATIVE && <Group title={pick({ en: 'Home screen widgets', hi: 'होम स्क्रीन विजेट', hg: 'Home screen widget' })} foot={pick({ en: 'As small as an app icon: one tap starts, one tap stops. Stretch it for the bigger look. If nothing happens here, long-press the home screen and choose Widgets.', hi: 'ऐप आइकन जितना छोटा। बड़ा रूप चाहिए तो खींचकर बड़ा करें। यहाँ से न लगे तो होम स्क्रीन को दबाकर Widgets चुनें।', hg: 'App icon jitna chhota. Bada chahiye toh kheench kar bada kar lo. Yahan se na lage toh home screen daba ke rakho aur Widgets chuno.' })}>
        <Row icon={Clock} tone="rose" title={pick({ en: 'Time lost', hi: 'व्यर्थ समय', hg: 'Time lost' })} onClick={() => addWidget('lost')} />
        <Row icon={PlayCircle} tone="shyam" title={pick({ en: 'Doing now, with tags', hi: 'अभी क्या कर रहे हैं, टैग के साथ', hg: 'Abhi kya kar rahe ho, tags ke saath' })} onClick={() => addWidget('now')} />
      </Group>}
      {NATIVE && <Group title={pick({ en: 'Buttons in the quick settings panel', hi: 'क्विक सेटिंग पैनल में बटन', hg: 'Quick settings panel mein button' })} foot={pick({ en: 'Next to Wi-Fi when you pull down from the top. Works over any app.', hi: 'ऊपर से पैनल खींचने पर Wi-Fi के पास। किसी भी ऐप के ऊपर से चलता है।', hg: 'Upar se panel kheencho toh Wi-Fi ke paas. Kisi bhi app ke upar se chalta hai.' })}>
        <Row icon={Clock} tone="rose" title={pick({ en: 'Time lost', hi: 'व्यर्थ समय', hg: 'Time lost' })} onClick={() => placeTile('lost', pick)} />
        <Row icon={PlayCircle} tone="shyam" title={pick({ en: 'Doing now, with tags', hi: 'अभी क्या कर रहे हैं, टैग के साथ', hg: 'Abhi kya kar rahe ho, tags ke saath' })} onClick={() => placeTile('now', pick)} last />
      </Group>}
    </SubPage>
  )
}

/** Android 13 and later ask the person themselves; on earlier phones the button is placed by hand. */
async function placeTile(which, pick) {
  const r = await addTile(which).catch(() => 'manual')
  if (r === 'added') toast(pick({ en: 'Button added to the panel', hi: 'बटन पैनल में लग गया', hg: 'Button panel mein lag gaya' }))
  if (r === 'already') toast(pick({ en: 'It is already in the panel', hi: 'यह पहले से पैनल में है', hg: 'Yeh pehle se panel mein hai' }))
  if (r === 'manual') toast(pick({ en: 'Pull the panel down fully, tap the pencil (Edit), and drag the Bhakti Khata button up', hi: 'पैनल पूरा नीचे खींचें, पेंसिल (Edit) दबाएँ, और Bhakti Khata का बटन ऊपर खींच लें', hg: 'Panel poora neeche kheencho, pencil (Edit) dabao, aur Bhakti Khata ka button upar kheench lo' }))
}

/** Android app: reminders kept on the phone, and access to the phone's screen time. */
function PhoneReminders({ profile, pick }) {
  const info = useNativeInfo()
  const lang = useLang()
  const [on, setOn] = useState(localStorage.getItem('bk-remind') !== '0')
  const [ask, setAsk] = useState(false)
  const next = on ? planReminders(profile, null, lang, { days: 2 }).find(r => r.kind !== 'timer') : null
  const set = v => { localStorage.setItem('bk-remind', v ? '1' : '0'); setOn(v); dispatchEvent(new Event('bk-remind')); if (v) askNotifications().catch(() => {}) }
  return (
    <>
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-[10px] grid place-items-center text-white bg-[#e0445a] shrink-0"><Bell size={16} /></span>
          <div className="flex-1"><div className="text-[15px] font-medium">{pick({ en: 'Block reminders', hi: 'ब्लॉक रिमाइंडर', hg: 'Block reminder' })}</div><p className="text-[12.5px] text-mut mt-0.5">{pick({ en: 'As each block ends, before bed, and on Ekādaśī morning. They work without internet.', hi: 'हर ब्लॉक के बाद, सोने से पहले और एकादशी की सुबह। बिना इंटरनेट भी।', hg: 'Har block ke baad, sone se pehle aur Ekādaśī ki subah. Bina internet bhi.' })}</p></div>
          <Switch on={on} onChange={set} label="Block reminders" />
        </div>
        {on && info && !info.notifications && <button onClick={() => askNotifications().then(ok => ok || openPhoneSettings('notifications'))} className="mt-3 w-full text-left text-[13px] rounded-xl bg-bad-soft text-bad p-3">{pick({ en: 'Notifications are off for this app. Tap to allow them.', hi: 'इस ऐप की सूचनाएँ बंद हैं। चालू करने के लिए टैप करें।', hg: 'Is app ki notification band hai. On karne ke liye tap karo.' })}</button>}
        {on && <div className="flex items-center gap-3 mt-3"><Btn kind="secondary" size="sm" onClick={() => next && testReminder({ ...next, tag: 'test' })}>{pick({ en: 'Send test', hi: 'जाँच भेजें', hg: 'Test bhejo' })}</Btn>
          {next && <span className="text-[12px] text-mut">{pick({ en: 'Next', hi: 'अगला', hg: 'Agla' })}: {new Date(next.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>}</div>}
      </Card>
      {profile.notify && on && <p className="px-1.5 mt-1.5 text-[12px] text-mut">{pick({ en: 'If the web app also reminds you, turn it off there so each reminder comes once.', hi: 'वेब ऐप भी याद दिलाता हो तो वहाँ बंद कर दें, ताकि हर रिमाइंडर एक ही बार आए।', hg: 'Web app bhi reminder bhejta ho toh wahan band kar do, taaki har reminder ek hi baar aaye.' })}</p>}
      {info && <Card className="mt-4 overflow-hidden"><Row icon={Smartphone} tone="violet" title={pick({ en: 'Screen time by itself', hi: 'स्क्रीन टाइम अपने आप', hg: 'Screen time apne aap' })} value={info.screen ? pick({ en: 'On', hi: 'चालू', hg: 'On' }) : pick({ en: 'Allow', hi: 'अनुमति दें', hg: 'Permission do' })} onClick={() => setAsk(true)} last /></Card>}
      <ScreenConsent open={ask} onClose={() => setAsk(false)} info={info} />
    </>
  )
}

function ReportsPage({ pick, setReport, st, profile }) {
  const [story, setStory] = useState(false)
  const month = storyMonth(logicalNow(profile).date)
  const items = [['today', FileText, { en: 'Today', hi: 'आज', hg: 'Aaj' }, { en: 'One day, like a daily receipt', hi: 'एक दिन', hg: 'Ek din' }], ['7', CalendarDays, { en: 'Last 7 days', hi: 'पिछले 7 दिन', hg: 'Pichhle 7 din' }, { en: 'Your week', hi: 'आपका हफ़्ता', hg: 'Aapka hafta' }], ['15', Sparkles, { en: 'Last 15 days', hi: 'पिछले 15 दिन', hg: 'Pichhle 15 din' }, { en: 'One Ekādaśī to the next', hi: 'एक एकादशी से अगली तक', hg: 'Ek Ekādaśī se agli tak' }], ['month', CalendarDays, { en: 'This month', hi: 'यह महीना', hg: 'Is mahine' }, { en: 'From the 1st until today', hi: '1 तारीख़ से आज तक', hg: '1 tareekh se aaj tak' }], ['custom', Clock, { en: 'Choose dates', hi: 'तारीख़ चुनें', hg: 'Date chuno' }, { en: 'Any dates you pick', hi: 'जो तारीख़ आप चुनें', hg: 'Jo date aap chuno' }]]
  return (
    <SubPage title={pick({ en: 'Reports & statements', hi: 'रिपोर्ट और स्टेटमेंट', hg: 'Report aur statement' })} sub={pick({ en: 'Send your sādhana like a bank statement: as a picture, a PDF or text', hi: 'अपनी साधना बैंक स्टेटमेंट जैसी भेजें: तस्वीर, PDF या टेक्स्ट', hg: 'Apni sādhana bank statement jaisi bhejo: photo, PDF ya text' })}>
      <StoryBanner className="mb-4" month={month} onClick={() => setStory(true)} />
      <StoryView open={story} onClose={() => setStory(false)} st={st} profile={profile} month={month} />
      <Card className="overflow-hidden">
        {items.map(([k, I, l, d], i) => (
          <button key={k} onClick={() => setReport(k)} className={cx('w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-line2/60', i < items.length - 1 && 'border-b border-line')}>
            <span className="w-8 h-8 rounded-[10px] grid place-items-center text-white bg-[#2f86d6] shrink-0"><I size={16} /></span>
            <span className="flex-1"><span className="block text-[15px] font-medium">{pick(l)}</span><span className="block text-[12px] text-mut">{pick(d)}</span></span>
            <ChevronRight size={16} className="text-faint" />
          </button>
        ))}
      </Card>
      <p className="px-1.5 mt-2 text-[12px] text-mut">{pick({ en: 'Tip: you can also send a report from the Insights tab and from “Your day”.', hi: 'आप इनसाइट्स टैब और “आपका दिन” से भी रिपोर्ट भेज सकते हैं।', hg: 'Insights tab aur “Your day” se bhi report bhej sakte ho.' })}</p>
    </SubPage>
  )
}

function AiPage({ t }) {
  return (
    <SubPage title={t('set.ai')}>
      <Card className="p-4 flex gap-3">
        <span className="w-8 h-8 rounded-[10px] grid place-items-center text-white bg-[#7c5cc4] shrink-0"><Bot size={16} /></span>
        <div className="text-[13px] text-mut leading-relaxed">
          <span className="text-[15px] font-medium text-ink block mb-1">{aiAvailable() ? 'Free AI is connected' : 'Free AI is not set up yet'}</span>
          The free option uses Google Gemini through your own reminder service. Google may use free-tier requests to improve its products, so the app sends only your logs, never your email. “Copy prompt” (for Claude or any assistant) always works without setup.
        </div>
      </Card>
    </SubPage>
  )
}

function QuotesPage({ profile, saveProfile, t }) {
  const [q, setQ] = useState({ text: '', source: '' })
  return (
    <SubPage title={t('set.quotes')} sub={t('set.quotesSub')}>
      <Card className="p-4">
        {(profile.quotes || []).map((x, k) => (
          <div key={k} className="flex gap-3 items-start border-b border-line pb-3 mb-3 text-sm">
            <Quote size={15} className="text-gold mt-0.5 shrink-0" />
            <div className="flex-1"><div className="text-ink2">{x.text}</div><div className="text-xs text-mut mt-0.5">{x.source}</div></div>
            <button className="text-faint hover:text-ink" aria-label="Remove" onClick={() => saveProfile({ quotes: profile.quotes.filter((_, i) => i !== k) })}><X size={15} /></button>
          </div>
        ))}
        <textarea rows={2} className={cx(inputCls, 'h-auto py-2')} placeholder="An instruction that inspired you, in your own notes" value={q.text} onChange={e => setQ({ ...q, text: e.target.value })} />
        <input className={cx(inputCls, 'mt-2')} placeholder="Source, e.g. Bhagavad-gītā 6.17, purport" value={q.source} onChange={e => setQ({ ...q, source: e.target.value })} />
        <Btn kind="secondary" size="sm" className="mt-2" onClick={() => { if (!q.text.trim()) return; saveProfile({ quotes: [...(profile.quotes || []), { text: q.text.trim(), source: q.source.trim() }] }); setQ({ text: '', source: '' }) }}>Add</Btn>
      </Card>
    </SubPage>
  )
}

function MentorPage({ st, user, profile, saveProfile, goMentor, t }) {
  const [email, setEmail] = useState(profile.mentorEmail || '')
  return (
    <SubPage title={t('set.mentor')}>
      <Card className="p-4">
        <Field label="Mentor’s email" hint="Your mentor signs in with this email to view your logs and reviews (read-only).">
          <input type="email" className={inputCls} value={email} onChange={e => setEmail(e.target.value)} placeholder="mentor@example.com" />
        </Field>
        <Btn onClick={() => saveProfile({ mentorEmail: email.trim().toLowerCase() }).then(() => toast('Saved'))}>Save</Btn>
        {!DEMO && !user.emailVerified && <p className="text-xs text-bad mt-3">Your email is not verified yet. Verification is required for mentor access. <button className="underline" onClick={async () => { await st.sendVerify(); toast('Verification email sent') }}>Resend</button></p>}
      </Card>
      <Card className="mt-4 overflow-hidden"><Row icon={UserCheck} tone="slate" title="I am a mentor" onClick={goMentor} last /></Card>
    </SubPage>
  )
}

function HelpPage({ onHelp, onGuide, onSpot, onNews, t }) {
  return (
    <SubPage title={t('set.help')} sub={t('set.helpSub')}>
      <Card className="overflow-hidden">
        {[[PlayCircle, 'teal', 'set.tour', onGuide], [Compass, 'shyam', 'set.spot', onSpot], [LifeBuoy, 'gold', 'set.faq', onHelp], [Sparkles, 'violet', 'set.whatsNew', onNews]].map(([I, tone, k, fn], i, a) => <Row key={k} icon={I} tone={tone} title={t(k)} onClick={fn} last={i === a.length - 1} />)}
      </Card>
      <Card className="mt-4 overflow-hidden"><Row icon={Info} tone="slate" title="Privacy policy" onClick={() => window.open('https://bhakti-khata.web.app/privacy.html', '_blank')} last /></Card>
    </SubPage>
  )
}

function FeedbackPage({ setSheet, t, pick }) {
  return (
    <SubPage title={pick({ en: 'Feedback & share', hi: 'सुझाव और शेयर', hg: 'Feedback aur share' })}>
      <Card className="p-4 space-y-3">
        <Btn className="w-full" onClick={() => setSheet('feedback')}><MessageSquareHeart size={15} />{t('set.feedback')}</Btn>
        <ShareButtons />
        <p className="text-[12px] text-mut">{pick({ en: 'Sharing sends a card with a verse of Śrīla Prabhupāda, the app’s logo and its link.', hi: 'शेयर करने पर श्रील प्रभुपाद के श्लोक, ऐप के लोगो और लिंक वाला कार्ड जाता है।', hg: 'Share karne par Śrīla Prabhupāda ke shlok, app ke logo aur link wala card jaata hai.' })}</p>
      </Card>
    </SubPage>
  )
}

function AccountPage({ st, user, profile, exportData, setSheet, t, pick }) {
  return (
    <SubPage title={pick({ en: 'Account & data', hi: 'अकाउंट और डेटा', hg: 'Account aur data' })}>
      <Card className="p-4">
        <div className="text-[12px] text-mut">Signed in as</div>
        <div className="text-[15px] font-medium truncate">{user.email}</div>
        <p className="text-[12.5px] text-mut mt-1">{DEMO ? 'In demo mode, data stays in this browser.' : 'Everything is saved to your account: sign in on any phone or computer to continue.'}</p>
      </Card>
      <Group title={pick({ en: 'Your data', hi: 'आपका डेटा', hg: 'Aapka data' })}>
        <Row icon={Download} tone="teal" title={t('set.backup')} onClick={exportData} />
        <Row icon={Upload} tone="shyam" title={t('set.restore')} onClick={() => setSheet('restore')} />
        {!DEMO && <Row icon={KeyRound} tone="gold" title="Reset password" onClick={async () => { await st.resetPassword(user.email); toast('Password reset email sent') }} />}
        {DEMO && <Row icon={Sparkles} tone="violet" title="Load sample data" onClick={async () => { await st.seedDemo(profile); location.reload() }} />}
        {DEMO && <Row icon={RotateCcw} tone="slate" title="Reset demo" onClick={async () => { if (confirm('Delete all demo data?')) { await st.resetDemo(); location.reload() } }} />}
      </Group>
      {/* kept apart from everything else, at the very bottom, so it is never tapped by mistake */}
      <div className="mt-12">
        <div className="px-1.5 mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-bad">{pick({ en: 'Danger zone', hi: 'सावधान', hg: 'Danger zone' })}</div>
        <Card className="p-4 border-bad/20">
          <div className="flex gap-3">
            <ShieldAlert size={20} className="text-bad shrink-0 mt-0.5" />
            <p className="text-[13px] text-ink2 leading-relaxed">{pick({ en: 'Deleting your account removes all your days, reviews and photos for ever. Download a backup first if you may want them later.', hi: 'अकाउंट मिटाने से आपके सारे दिन, समीक्षाएँ और फ़ोटो हमेशा के लिए मिट जाएँगे। पहले बैकअप ले लें।', hg: 'Account delete karne se aapke saare din, reviews aur photos hamesha ke liye mit jayenge. Pehle backup le lo.' })}</p>
          </div>
          <Btn kind="danger" className="w-full mt-3 border border-bad/30" onClick={() => setSheet('delete')}><Trash2 size={15} />{t('set.delete')}</Btn>
        </Card>
      </div>
    </SubPage>
  )
}

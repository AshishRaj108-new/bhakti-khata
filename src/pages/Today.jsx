import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ChevronLeft, ChevronRight, Check, Timer, Plus, X, MoonStar, Sparkles, ArrowUpRight, Sunrise, Headphones, Pencil, Play, Moon, Smartphone, Clock, Flower2, CalendarHeart } from 'lucide-react'
import { japaPace, KINDS, TRIG, verseOfDay, japaStars, activitiesFor } from '../lib/catalog.js'
import { blocksFor, currentBlock, logicalNow, addDays, fmtDateLong, fmtDate, fmtDur, fmt12, fmtMin, fromMin, toMin, daysBetween } from '../lib/time.js'
import { fmtLocalTime, FEST_KIND } from '../lib/vcal.js'
import { dayName } from '../lib/analysis.js'
import { Card, Btn, cx, toast, Stars, SectionTitle, CountUp, ease, spring } from '../components/ui.jsx'
import { BlockSheet, SleepSheet, JapaSheet, GayaSheet, DiarySheet, LectureSheet } from '../components/sheets.jsx'
import { LostStopwatch, StartTimerSheet } from '../components/timers.jsx'
import { ScreenSheet } from '../components/screen.jsx'
import { NowCard, AiFillSheet } from '../components/now.jsx'
import { PhoneTools } from '../components/nativeextras.jsx'
import { TodoCard } from '../components/todos.jsx'
import { dayBlocks, removeEntry } from '../lib/ledger.js'
import { firstActivity, withSleep, saveNight } from '../lib/sleep.js'
import { runningTimers, nowTimer } from '../lib/timers.js'
import { DayDial, DayDialZoom, MalaRing, skyFor } from '../components/daydial.jsx'
import { ReportSheet } from '../components/report.jsx'
import { SplitText, Reveal, ScrollFill, Parallax, GlassPill, celebrate } from '../components/fx.jsx'
import { Photo } from '../components/Photo.jsx'
import { Ico, Feather } from '../components/icons.jsx'
import { useT, useLang, usePick } from '../lib/i18n.js'
import { whileVisible } from '../lib/calm.js'

const sum = a => a.reduce((x, y) => x + (y || 0), 0)

export default function Today({ st, profile, saveProfile, photo, avatar, date, setDate, intent, clearIntent, go, cal, reloadKey }) {
  const t = useT(), pick = usePick()
  const [day, setDay] = useState(null)
  const [loading, setLoading] = useState(true)
  const [dialOpen, setDialOpen] = useState(false)
  const [repOpen, setRepOpen] = useState(false)
  const [sheet, setSheet] = useState(null)
  const bl = useMemo(() => dayBlocks(day, profile), [day, profile])
  const ln = logicalNow(profile)
  const isToday = date === ln.date
  const cur = isToday ? currentBlock(profile, new Date(), day) : 5
  const target = Number(profile.roundsTarget) || 16
  const info = cal?.info(date)
  const events = cal?.events[date] || []
  const tomorrowFests = (cal?.events[addDays(date, 1)] || []).filter(e => e.type === 'festival')
  const ek = events.find(e => e.type === 'ekadashi') || ((profile.ekadashi || []).includes(date) ? { name: 'Ekādaśī', type: 'ekadashi' } : null)
  const fests = events.filter(e => e.type === 'festival')
  const nextEk = (profile.ekadashi || []).find(d => d > date)

  useEffect(() => {
    let live = true
    setLoading(true)
    st.getDay(date).then(d => { if (live) { setDay(d); setLoading(false) } }).catch(() => live && setLoading(false))
    // live: changes from a timer, another tab or another device appear here at once
    const unsub = st.watchDay?.(date, d => { if (live) { setDay(d); setLoading(false) } })
    return () => { live = false; unsub?.() }
  }, [st, date, reloadKey])

  // the clock on this page moves on each minute, and in the morning an app left open overnight turns to the new day
  const [, minute] = useState(0), seen = useRef(ln.date), shown = useRef({}); shown.current = { date, sheet, profile }
  useEffect(() => whileVisible(() => {
    const { date: d, sheet: s, profile: p } = shown.current, today = logicalNow(p).date
    if (today !== seen.current && !s) { if (d === seen.current) setDate(today); seen.current = today }
    minute(x => x + 1)
  }, 60000), []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!intent || loading) return
    if (intent.block != null && bl[intent.block]) setSheet({ type: 'block', index: intent.block })
    else if (intent.gaya) setSheet({ type: 'gaya' })
    else if (intent.diary) setSheet({ type: 'diary' })
    clearIntent()
  }, [intent, loading, bl, clearIntent])

  // keeps the sheet open (used by the block sheet, which saves every change at once)
  const persist = async patch => {
    setDay(patch)
    try { await st.saveDay(date, patch) } catch (e) { console.error(e); toast('Could not save. Check your connection.') }
  }
  // wake and bed times, from the buttons or given later; the same night is kept right in the day beside it
  const setSleep = async p => {
    if (!Object.keys(p).length) return
    await persist(withSleep(day, profile, p))
    await saveNight(st, profile, date, p).catch(console.error)
  }
  const clock = () => fromMin(logicalNow(profile).mins), first = firstActivity(day, profile, date), usualWake = toMin(profile.wake) ?? 240
  const wakeUp = async () => {
    const hm = clock()
    const y = await st.getDay(addDays(date, -1)).catch(() => null)
    await persist({ ...(day || {}), wakeAt: hm, sleptAt: day?.sleptAt || y?.bedAt || null })
    toast(pick({ en: `Good morning! Your blocks start at ${fmt12(hm)}`, hi: `सुप्रभात! आपके ब्लॉक ${fmt12(hm)} से शुरू हैं`, hg: `Good morning! Blocks ${fmt12(hm)} se shuru hain` }))
  }
  const goodNight = async () => {
    await setSleep({ bedAt: clock() })
    if (runningTimers(profile).length) toast('Good night. A timer is still running: stop it below.')
    else celebrate('Day complete', `${fmtDur(bhakti)} of devotion today. Good night.`)
  }
  const save = async patch => {
    if ((patch?.japa?.rounds || 0) >= target && (day?.japa?.rounds || 0) < target) setTimeout(() => celebrate(`${target} rounds complete`, 'Your japa vow for today is done.'), 350)
    setDay(patch); setSheet(null)
    try {
      await st.saveDay(date, patch)
      toast('Saved')
      const sp = (patch.lectures || []).map(l => l.speaker).filter(Boolean)
      const known = profile.speakers || []
      const fresh = sp.filter(s => !known.includes(s))
      if (fresh.length) saveProfile({ speakers: [...fresh, ...known].slice(0, 12) })
    } catch (e) { console.error(e); toast('Could not save. Check your connection.') }
  }

  const blocks = bl.map(b => {
    const status = b.filled ? 'done' : b.i < cur ? 'missed' : b.i === cur ? 'now' : 'later'
    return { ...b, x: b.saved || b.total > 0, status }
  })
  const bhakti = sum(blocks.map(b => b.kinds.bhakti))
  const gayaMin = sum((day?.gaya || []).map(g => g.min))
  const waste = Math.max(sum(blocks.map(b => b.kinds.waste)), gayaMin)
  const v = verseOfDay(date)
  const sky = skyFor(new Date(), !!ek)
  const nowT = isToday ? nowTimer(profile) : null
  const actMap = activitiesFor(profile).map
  const quotes = profile.quotes || []
  const myQuote = quotes.length && (date.replaceAll('-', '') * 1) % 3 === 0 ? quotes[(date.replaceAll('-', '') * 1) % quotes.length] : null
  const lang = useLang()
  const j = day?.japa
  const jSess = (j?.sessions || []).filter(x => x.rounds > 0)
  const jPace = jSess.length ? (() => { const per = jSess.reduce((a, x) => a + x.min, 0) / jSess.reduce((a, x) => a + x.rounds, 0); const p = japaPace(per); return p && { per, p } })() : null
  const done = blocks.filter(b => b.x).length
  const lectures = day?.lectures || []

  return (
    <div className="pb-32">
      {/* Hero */}
      <header style={{ background: sky.bg, transition: 'background 1.2s ease' }} className="relative overflow-hidden text-white px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-16 rounded-b-[2rem]">
        <Parallax speed={0.35} className="absolute -right-8 top-14 w-32 pointer-events-none"><motion.div className="opacity-90" initial={{ rotate: 18, y: -20, opacity: 0 }} animate={{ rotate: 12, y: 0, opacity: 0.9 }} transition={{ duration: 1.2, ease }}>
          <div className="bk-sway"><Feather className="w-full h-auto" /></div>
        </motion.div></Parallax>
        <Parallax speed={0.15} className="absolute inset-0 pointer-events-none"><div className="absolute inset-0 opacity-60" style={{ backgroundImage: 'radial-gradient(circle at 20% 80%, rgba(201,154,46,.18) 0 1px, transparent 2px), radial-gradient(circle at 70% 30%, rgba(255,255,255,.12) 0 1px, transparent 2px)', backgroundSize: '38px 38px, 53px 53px' }} /></Parallax>
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-1 -ml-1.5 rounded-xl bg-white/10 backdrop-blur px-1 py-0.5">
            <button className="w-8 h-8 grid place-items-center rounded-lg hover:bg-white/10" aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}><ChevronLeft size={18} /></button>
            <span className="text-[13px] font-medium px-1 num">{isToday ? 'Today' : fmtDateLong(date)}</span>
            <button className="w-8 h-8 grid place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30" aria-label="Next day" disabled={date >= ln.date} onClick={() => setDate(addDays(date, 1))}><ChevronRight size={18} /></button>
          </div>
          <Photo src={avatar} kind="user" label="Your profile photo" onClick={() => go('settings')} size="w-10 h-10" />
        </div>
        <div className="relative mt-5 flex items-center gap-4">
          <Reveal round className="shrink-0"><Photo src={photo} label="Śrīla Prabhupāda" onClick={() => go('settings')} size="w-[72px] h-[72px]" /></Reveal>
          <motion.div className="min-w-0 pr-16" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay: 0.1 }}>
            <div className="text-[13px] text-[#e9d9a8] font-medium">Hare Kṛṣṇa</div>
            <h1 className="text-[26px] font-semibold tracking-tight leading-tight truncate"><SplitText text={profile.name || 'Devotee'} delay={0.2} /></h1>
            <div className="text-[13px] text-white/70 mt-0.5">{isToday ? fmtDateLong(date) : 'Viewing a past day'}</div>
          </motion.div>
        </div>
        {info && (
          <motion.div className="relative mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
            <span>{info.tithi} · {info.paksha} pakṣa</span>
            <span className="w-1 h-1 rounded-full bg-white/40" />
            <span>{info.month} month</span>
            {info.sunrise && <><span className="w-1 h-1 rounded-full bg-white/40" /><span className="inline-flex items-center gap-1"><Sunrise size={13} />{info.sunrise}</span></>}
          </motion.div>
        )}
        {!loading && (() => { const n = dayName(date, day, cal); return (
          <button onClick={() => setSheet({ type: 'diary' })} className={cx('relative mt-3 inline-flex items-center gap-1.5 text-[14px] font-medium rounded-lg px-2 py-1 -ml-2 hover:bg-white/10', n.own ? 'text-[#f3e6bd]' : 'text-white/55')}>
            {n.own ? `“${n.text}”` : n.text}<Pencil size={12} className="opacity-70" />
          </button>) })()}
      </header>

      <GlassPill>
        <span className="font-medium">{isToday ? 'Today' : fmtDate(date)}</span>
        {isToday && blocks[cur] && <><span className="w-1 h-1 rounded-full bg-ink/30" /><span className="text-ink2 num">{blocks[cur].label}</span></>}
        {nowT && <><span className="w-1 h-1 rounded-full bg-ink/30" /><span className="inline-flex items-center gap-1.5 text-good font-medium"><span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />{actMap[nowT.act]?.label}</span></>}
      </GlassPill>

      <div className="px-4 -mt-10 relative">
        {/* Summary */}
        <Card data-tour="summary" className="grid grid-cols-3 divide-x divide-line">
          <Metric label={t('today.devotion')} color={KINDS.bhakti.color}><CountUp value={bhakti} format={v => fmtDur(v)} /></Metric>
          <Metric label={t('today.japa')} color="#c99a2e"><CountUp value={j?.rounds || 0} format={v => Math.round(v)} /><span className="text-mut font-medium text-base">/{target}</span></Metric>
          <Metric label={t('today.lost')} color={KINDS.waste.color}><CountUp value={waste} format={v => fmtDur(v)} /></Metric>
        </Card>

        {/* Calendar events */}
        <AnimatePresence>
          {(ek || fests.length > 0) && (
            <Card className="mt-3 p-4 border-[#ecd9a6] bg-[linear-gradient(135deg,#fffaf0,#fbf3df)]">
              {ek && (
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gold text-white grid place-items-center shrink-0 shadow-[0_6px_14px_-6px_rgba(201,154,46,.8)]"><MoonStar size={19} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-semibold">{ek.name}</div>
                    <p className="text-[13px] text-ink2 mt-0.5 leading-relaxed">{ek.note ? ek.note + '. ' : ''}A day for more chanting and hearing. Open your books and review the last fortnight.</p>
                    {ek.breakFast && <p className="text-[12px] text-mut mt-1">Break fast {fmtDate(ek.breakFast.date)} after sunrise ({fmtLocalTime(ek.breakFast.after, profile.location?.tz || 'Asia/Kolkata')}), within the pāraṇa window of your local calendar.</p>}
                    <Btn size="sm" className="mt-3" onClick={() => go('analysis')}>Open fortnight review <ChevronRight size={14} /></Btn>
                  </div>
                </div>
              )}
              {fests.map((f, i) => (
                <div key={i} className={cx('flex items-start gap-3', (ek || i) && 'mt-3 pt-3 border-t border-[#ecd9a6]')}>
                  <div className={cx('w-10 h-10 rounded-xl text-white grid place-items-center shrink-0', FEST_KIND(f.name) === 'acharya' ? 'bg-[#e07a3f]' : 'bg-shyam')}>{FEST_KIND(f.name) === 'acharya' ? <Flower2 size={18} /> : <Sparkles size={18} />}</div>
                  <div><div className="text-[14px] font-semibold">{f.name}</div>{f.fast && <div className="text-[12px] text-mut mt-0.5">{f.fast}</div>}</div>
                </div>
              ))}
              <p className="text-[11px] text-mut mt-3">Calculated for {profile.location?.name || 'Roorkee'}. Please confirm with your local temple calendar.</p>
            </Card>
          )}
        </AnimatePresence>
        {isToday && tomorrowFests.length > 0 && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-[#ecd9a6] bg-gold-soft/70 px-3.5 py-2.5">
            <CalendarHeart size={17} className="text-gold shrink-0 mt-0.5" />
            <div className="text-[13px] text-ink2"><b className="text-ink">Tomorrow:</b> {tomorrowFests.map(f => f.name).join(' · ')}{tomorrowFests[0].fast ? <span className="text-mut"> · {tomorrowFests[0].fast}</span> : null}</div>
          </div>
        )}
        {!ek && nextEk && isToday && (
          <button onClick={() => go('history')} className="mt-3 w-full text-left text-[13px] text-ink2 flex items-center gap-2 px-1">
            <MoonStar size={15} className="text-gold" />Next Ekādaśī {fmtDate(nextEk)}{cal?.events[nextEk]?.[0]?.name ? ` · ${cal.events[nextEk].find(e => e.type === 'ekadashi')?.name || ''}` : ''}<span className="text-mut">in {daysBetween(date, nextEk)} days</span>
          </button>
        )}

        {isToday && <NowCard st={st} profile={profile} saveProfile={saveProfile} onSaved={() => st.getDay(date).then(setDay)} />}
        {isToday && <PhoneTools />}
        {isToday && (
          <div className="mt-3" data-tour="lost"><LostStopwatch st={st} profile={profile} saveProfile={saveProfile} totalToday={waste} onSaved={() => st.getDay(date).then(setDay)} /></div>
        )}
        {isToday && !loading && !day?.wakeAt && (first == null && ln.mins < usualWake + 360
          ? <div className="mt-3 grid grid-cols-2 gap-2">
              <Btn kind="gold" size="lg" className="!px-2 !text-[14px] whitespace-nowrap" onClick={wakeUp}><Sunrise size={17} />{t('today.imUp')}</Btn>
              <Btn kind="secondary" size="lg" className="!px-2 !text-[14px] whitespace-nowrap" onClick={() => setSheet({ type: 'sleep' })}><Clock size={16} />{t('today.upEarlier')}</Btn>
            </div>
          : <AskTime icon={Sunrise} onClick={() => setSheet({ type: 'sleep' })} title={pick({ en: 'When did you get up today?', hi: 'आज कब उठे थे?', hg: 'Aaj kab uthe the?' })}
              sub={first != null
                ? pick({ en: `Your day has begun: first activity at ${fmtMin(first)}. Tap to give the time.`, hi: `दिन शुरू हो चुका है: पहला काम ${fmtMin(first)} पर। समय डालने के लिए दबाएँ।`, hg: `Din shuru ho chuka hai: pehla kaam ${fmtMin(first)} par. Time daalne ke liye dabao.` })
                : pick({ en: `Until then your usual ${fmt12(profile.wake || '04:00')} is used.`, hi: `तब तक रोज़ का ${fmt12(profile.wake || '04:00')} माना गया है।`, hg: `Tab tak roz ka ${fmt12(profile.wake || '04:00')} maana gaya hai.` })} />)}
        {isToday && !loading && day?.wakeAt && !day.sleptAt && ln.mins < usualWake + 360 && (
          <AskTime icon={Moon} onClick={() => setSheet({ type: 'sleep' })} title={pick({ en: 'When did you sleep last night?', hi: 'रात को कब सोए थे?', hg: 'Raat ko kab soye the?' })}
            sub={pick({ en: 'Good night was not pressed. Tap to give the time.', hi: '“शुभ रात्रि” नहीं दबा था। समय डालने के लिए दबाएँ।', hg: '“Good night” nahi daba tha. Time daalne ke liye dabao.' })} />
        )}
        {isToday && !loading && !day?.bedAt && cur >= 3 && (
          <div className="mt-3 flex gap-2">
            <Btn kind="primary" size="lg" className="flex-1 !px-2" onClick={goodNight}><Moon size={17} />{t('today.goodNight', { t: fmt12(clock()) })}</Btn>
            <Btn kind="secondary" size="lg" className="!px-3.5" aria-label={pick({ en: 'Another time', hi: 'दूसरा समय', hg: 'Doosra time' })} onClick={() => setSheet({ type: 'sleep' })}><Clock size={17} /></Btn>
          </div>
        )}

        {/* jump to a section, so the long page needs less scrolling */}
        <div className="mt-3 -mx-4 px-4 flex gap-1.5 overflow-x-auto no-scrollbar">
          {[['sec-blocks', t('today.blocks')], ['sec-japa', t('today.japa')], ['sec-todo', t('todo.title')], ['sec-log', t('today.lectures')], ['sec-verse', t('today.verse')]].map(([id, l]) => (
            <button key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="shrink-0 h-8 px-3 rounded-full border border-line bg-card/80 text-[12.5px] font-medium text-ink2 hover:bg-line2">{l}</button>
          ))}
        </div>
        {/* Blocks */}
        <div id="sec-blocks" className="scroll-mt-4" />
        <SectionTitle sub={<button className="inline-flex items-center gap-1 text-left" onClick={() => setSheet({ type: 'sleep' })}>{day?.wakeAt || blocks[0].start < usualWake ? t('today.fromWake', { t: fmtMin(blocks[0].start) }) : t('today.fromUsual', { t: fmt12(profile.wake || '04:00') })}<Pencil size={11} className="shrink-0" /></button>} right={<div className="flex gap-1.5 shrink-0 whitespace-nowrap"><Btn kind="secondary" size="sm" onClick={() => setSheet({ type: 'aifill' })}><Sparkles size={13} />{t('today.aiFill')}</Btn><Btn kind="secondary" size="sm" onClick={() => setSheet({ type: 'timer' })}><Play size={13} />{t('today.timer')}</Btn></div>}>{t('today.blocks')} <span className="text-xs text-mut font-normal num ml-1">{done}/5</span></SectionTitle>
        <Card data-tour="blocks" className="divide-y divide-line overflow-hidden">
          {blocks.map((b, i) => (
            <motion.button key={b.i} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05, duration: 0.35, ease }}
              className="w-full text-left px-4 py-3.5 flex items-center gap-3 hover:bg-line2/60 transition-colors" onClick={() => setSheet({ type: 'block', index: b.i })}>
              <StatusDot s={b.status} />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium num">{b.label}</span>
                  <span className={cx('text-xs shrink-0', b.status === 'missed' ? 'text-bad' : b.status === 'now' ? 'text-gold font-semibold' : 'text-mut')}>
                    {b.status === 'done' ? `${fmtDur(b.kinds.bhakti)} devotion` : b.total > 0 ? `${fmtDur(b.total)} logged` : b.status === 'missed' ? 'Not logged' : b.status === 'now' ? 'In progress' : 'Upcoming'}
                  </span>
                </div>
                {b.x ? (
                  <div className="flex h-1.5 rounded-full overflow-hidden mt-2 bg-line2 gap-px">
                    {Object.entries(KINDS).map(([k, kv]) => b.kinds[k] > 0 && <motion.div key={k} initial={{ width: 0 }} animate={{ width: `${(b.kinds[k] / b.len) * 100}%` }} transition={{ duration: 0.7, ease }} style={{ background: kv.color }} />)}
                  </div>
                ) : <div className="text-xs text-mut mt-0.5">{b.name}</div>}
              </div>
              <ChevronRight size={16} className="text-faint shrink-0" />
            </motion.button>
          ))}
        </Card>

        {/* 24-hour glance, right under the blocks */}
        <SectionTitle sub={isToday ? t('today.yourDaySub') : t('today.yourDaySubPast')}>{t('today.yourDay')}</SectionTitle>
        <Card data-tour="dial" className="p-4 cursor-pointer" onClick={() => setDialOpen(true)}>
          {!dialOpen && <motion.div layoutId="day-dial"><DayDial day={day} profile={profile} isToday={isToday} nowMin={ln.mins} size={176} /></motion.div>}
          {dialOpen && <div className="h-[176px]" />}
          <div className="text-[11px] text-mut text-center mt-2">{t('today.tapOpen')}</div>
        </Card>
        <DayDialZoom open={dialOpen} onClose={() => setDialOpen(false)} day={day} profile={profile} isToday={isToday} nowMin={ln.mins} onFill={() => setSheet({ type: 'aifill' })} onReport={() => { setDialOpen(false); setRepOpen(true) }} />
        <ReportSheet open={repOpen} onClose={() => setRepOpen(false)} st={st} profile={profile} initial={isToday ? 'today' : 'custom'} date={isToday ? null : date} />

        {/* Japa */}
        <div id="sec-japa" className="scroll-mt-4" />
        <SectionTitle>{t('today.japa')}</SectionTitle>
        <Card data-tour="japa" className="p-4 flex items-center gap-4 cursor-pointer hover:bg-line2/40 transition-colors" onClick={() => setSheet({ type: 'japa' })}>
          <MalaRing value={j?.rounds || 0} max={target} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium">{j?.rounds ? `${j.rounds} of ${target} rounds` : 'Not logged yet'}</div>
            <div className="text-[13px] text-mut mt-0.5 flex items-center gap-2">{j?.doneAt ? <>Finished {fmt12(j.doneAt)} <Stars n={japaStars(toMin(j.doneAt))} /></> : 'Tap to log rounds and finish time'}</div>
            {jPace && <div className={cx('mt-1.5 inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[12px] font-medium', jPace.p.tone === 'good' ? 'bg-good-soft text-good' : jPace.p.tone === 'warn' ? 'bg-gold-soft text-[#8a6412]' : 'bg-bad-soft text-bad')}><span className="num">{jPace.per.toFixed(1)} min/round</span> · {jPace.p.label[lang] || jPace.p.label.en}</div>}
          </div>
          <ChevronRight size={16} className="text-faint" />
        </Card>

        <div id="sec-todo" className="scroll-mt-4" />
        <TodoCard day={day} profile={profile} saveProfile={saveProfile} onSave={persist} date={date} st={st} />

        {/* Lectures */}
        <div id="sec-log" className="scroll-mt-4" />
        <SectionTitle sub={t('today.lecturesSub')} right={<Btn kind="ghost" size="sm" onClick={() => setSheet({ type: 'lecture' })}><Plus size={14} />{t('common.add')}</Btn>}>{t('today.lectures')}</SectionTitle>
        <Card className={cx(lectures.length ? 'divide-y divide-line' : 'p-4')}>
          {lectures.length ? lectures.map((l, k) => (
            <div key={k} className="flex items-start gap-3 px-4 py-3.5">
              <span className="w-9 h-9 rounded-xl bg-good-soft text-good grid place-items-center shrink-0"><Headphones size={16} /></span>
              <button className="flex-1 min-w-0 text-left" onClick={() => setSheet({ type: 'lecture', index: k })}>
                <div className="text-sm font-medium">{l.speaker}<span className="text-mut font-normal"> · {fmtDur(l.min)}</span></div>
                {l.title && <div className="text-[13px] text-ink2 truncate">{l.title}</div>}
                {l.learning && <div className="text-[12px] text-mut mt-0.5 line-clamp-2">“{l.learning}”</div>}
              </button>
              <button className="text-faint hover:text-ink w-7 h-7 grid place-items-center rounded-lg hover:bg-line2" aria-label="Remove" onClick={() => save({ ...removeEntry(day, l.entry), lectures: lectures.filter((_, i) => i !== k) })}><X size={15} /></button>
            </div>
          )) : <p className="text-[13px] text-mut">{t('today.lecturesEmpty')}</p>}
        </Card>

        {/* Time lost */}
        <SectionTitle right={<Btn kind="ghost" size="sm" onClick={() => setSheet({ type: 'gaya' })}><Plus size={14} />{t('common.add')}</Btn>}>{t('today.lost')}</SectionTitle>
        <Card className={cx((day?.gaya || []).length ? 'divide-y divide-line' : 'p-4')}>
          {(day?.gaya || []).length ? day.gaya.map((g, k) => (
            <div key={k} className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="w-9 h-9 rounded-xl bg-bad-soft text-bad grid place-items-center shrink-0"><Ico name={TRIG[g.t]?.icon} size={16} /></span>
              <span className="flex-1 min-w-0"><span className="font-medium">{TRIG[g.t]?.label}</span>{g.note ? <span className="block text-xs text-mut truncate">{g.note}</span> : null}</span>
              <span className="num font-medium">{fmtDur(g.min)}</span>
              <button className="text-faint hover:text-ink w-7 h-7 grid place-items-center rounded-lg hover:bg-line2" aria-label="Remove" onClick={() => save({ ...removeEntry(day, g.entry), gaya: day.gaya.filter((_, i) => i !== k) })}><X size={15} /></button>
            </div>
          )) : <p className="text-[13px] text-mut">{t('today.lostEmpty')}</p>}
        </Card>

        {/* Screen time */}
        <SectionTitle sub={t('today.screenSub')} right={<Btn kind="ghost" size="sm" onClick={() => setSheet({ type: 'screen' })}>{day?.screen ? <><Pencil size={13} />{t('common.edit')}</> : <><Plus size={14} />{t('common.add')}</>}</Btn>}>{t('today.screen')}</SectionTitle>
        <Card className="p-4 cursor-pointer hover:bg-line2/40 transition-colors" onClick={() => setSheet({ type: 'screen' })}>
          {day?.screen?.total ? (
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-bad-soft text-bad grid place-items-center shrink-0"><Smartphone size={20} /></div>
              <div className="flex-1 min-w-0">
                <div className="text-[17px] font-semibold num">{fmtDur(day.screen.total)}</div>
                <div className="text-[12px] text-mut truncate">{(day.screen.apps || []).slice(0, 3).map(a => `${a.name} ${fmtDur(a.min)}`).join(' · ') || 'No apps listed'}</div>
              </div>
            </div>
          ) : <p className="text-[13px] text-mut">{t('today.screenEmpty')}</p>}
        </Card>

        {/* Reflection */}
        <SectionTitle right={<Btn kind="ghost" size="sm" onClick={() => setSheet({ type: 'diary' })}><Pencil size={13} />{t('common.write')}</Btn>}>{t('today.reflection')}</SectionTitle>
        <Card className="p-4 cursor-pointer hover:bg-line2/40 transition-colors" onClick={() => setSheet({ type: 'diary' })}>
          {day?.diary || day?.title ? (
            <>
              {day.title && <div className="text-[15px] font-semibold mb-1">“{day.title}”</div>}
              {day.diary && <p className="text-sm leading-relaxed whitespace-pre-line text-ink2">{day.diary}</p>}
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-mut">
                {day.vyavhaar?.happened && <span>Response: {{ fal: 'kind', chup: 'tolerated', patthar: 'retaliated' }[day.vyavhaar.response] || '–'}</span>}
                {day.kaash && <span>I wish: {day.kaash}</span>}
              </div>
            </>
          ) : <p className="text-[13px] text-mut">{t('today.reflectionEmpty')}</p>}
        </Card>
        {/* Verse: at the end, a quiet close to the page */}
        <div id="sec-verse" className="scroll-mt-4" />
        <Card className="mt-3 p-5 relative overflow-hidden" delay={0.05}>
          <div className="absolute -right-8 -bottom-10 w-28 opacity-[0.07] pointer-events-none"><Feather className="w-full h-auto" /></div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-gold">{t('today.verse')}</div>
          {myQuote ? (
            <>
              <p className="text-[15px] leading-relaxed mt-2 text-ink">“{myQuote.text}”</p>
              <div className="text-xs text-mut mt-2">{myQuote.source}</div>
            </>
          ) : (
            <>
              <p className="verse text-[14px] leading-relaxed mt-3 text-shyam">{v.text}</p>
              <ScrollFill text={v.gist} className="text-[15px] leading-relaxed mt-3 text-ink" />
              <a href={v.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-shyam2 mt-3 hover:underline">{v.ref} · Śrīla Prabhupāda’s translation and purport<ArrowUpRight size={14} /></a>
            </>
          )}
        </Card>

      </div>

      <BlockSheet st={st} open={sheet?.type === 'block'} index={sheet?.index} day={day} profile={profile} saveProfile={saveProfile} onClose={() => setSheet(null)} onChange={persist} onSleep={setSleep} />
      <SleepSheet open={sheet?.type === 'sleep'} day={day} profile={profile} first={first} isToday={isToday} nowMin={ln.mins} askNight={!isToday || !!day?.bedAt || cur >= 3} onClose={() => setSheet(null)} onSave={p => { setSheet(null); setSleep(p).then(() => toast(pick({ en: 'Saved', hi: 'सेव हो गया', hg: 'Save ho gaya' }))) }} />
      <JapaSheet open={sheet?.type === 'japa'} day={day} target={target} profile={profile} onClose={() => setSheet(null)} onSave={save} />
      <GayaSheet open={sheet?.type === 'gaya'} day={day} profile={profile} blockI={Math.max(0, Math.min(4, cur))} onClose={() => setSheet(null)} onSave={save} />
      <LectureSheet open={sheet?.type === 'lecture'} editIndex={sheet?.index ?? null} day={day} profile={profile} speakers={profile.speakers || []} onClose={() => setSheet(null)} onSave={save} />
      <AiFillSheet open={sheet?.type === 'aifill'} st={st} profile={profile} day={day} date={date} onClose={() => setSheet(null)} onSave={save} />
      <StartTimerSheet st={st} open={sheet?.type === 'timer'} profile={profile} saveProfile={saveProfile} onClose={() => setSheet(null)} />
      <ScreenSheet open={sheet?.type === 'screen'} day={day} date={date} st={st} onClose={() => setSheet(null)} onSave={save} />
      <DiarySheet open={sheet?.type === 'diary'} day={day} onClose={() => setSheet(null)} onSave={save} />
    </div>
  )
}

/** A quiet line that asks for a time nobody pressed a button for. */
function AskTime({ icon: I, title, sub, onClick }) {
  return (
    <button onClick={onClick} className="mt-3 w-full flex items-center gap-3 rounded-2xl border border-[#ecd9a6] bg-gold-soft/70 px-3.5 py-3 text-left">
      <I size={19} className="text-gold shrink-0" />
      <span className="flex-1 min-w-0"><span className="block text-[14px] font-semibold">{title}</span><span className="block text-[12px] text-ink2 mt-0.5">{sub}</span></span>
      <ChevronRight size={16} className="text-gold shrink-0" />
    </button>
  )
}

function Metric({ label, color, children }) {
  return (
    <div className="px-4 py-3.5">
      <div className="flex items-center gap-1.5 text-xs text-mut"><span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />{label}</div>
      <div className="text-lg font-semibold tracking-tight num mt-1">{children}</div>
    </div>
  )
}

function StatusDot({ s }) {
  if (s === 'done') return <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring} className="w-6 h-6 rounded-full bg-good text-white grid place-items-center shrink-0"><Check size={14} strokeWidth={2.5} /></motion.span>
  if (s === 'now') return <span className="w-6 h-6 rounded-full border-2 border-gold grid place-items-center shrink-0"><span className="w-2 h-2 rounded-full bg-gold animate-pulse" /></span>
  if (s === 'missed') return <span className="w-6 h-6 rounded-full border-2 border-dashed border-bad/60 shrink-0" />
  return <span className="w-6 h-6 rounded-full border-2 border-line shrink-0" />
}

function Ring({ value, max }) {
  const r = 21, c = 2 * Math.PI * r, t = Math.min(1, value / (max || 16))
  return (
    <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true">
      <circle cx="27" cy="27" r={r} fill="none" stroke="#f1f3f8" strokeWidth="5" />
      <motion.circle cx="27" cy="27" r={r} fill="none" stroke={t >= 1 ? '#0e8a83' : '#c99a2e'} strokeWidth="5" strokeLinecap="round" transform="rotate(-90 27 27)"
        initial={{ strokeDasharray: `0 ${c}` }} animate={{ strokeDasharray: `${c * t} ${c}` }} transition={{ duration: 1, ease }} />
      <text x="27" y="31.5" textAnchor="middle" fontSize="13" fontWeight="600" fill="#141a33">{value}</text>
    </svg>
  )
}

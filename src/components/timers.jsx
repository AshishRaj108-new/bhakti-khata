import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Square, Timer, Play, X } from 'lucide-react'
import { runningTimers, applyTaps, setLostReason, stopTimer, cancelTimer, startTimer, switchNow, elapsed, fmtElapsed } from '../lib/timers.js'
import { activitiesFor, KINDS, TRIGGERS } from '../lib/catalog.js'
import { logicalNow, fmtClock, fmtDur, fromMin } from '../lib/time.js'
import { Sheet, Btn, Chip, Label, inputCls, toast, cx, spring } from './ui.jsx'
import { Ico } from './icons.jsx'
import { syncTimerNotes } from '../lib/notify.js'
import { canPin, pinnable, pin, unpin, isPinned } from '../lib/pin.js'
import { useT, useLang, usePick } from '../lib/i18n.js'
import { NATIVE, syncNative, onNativeTaps, nativeTaps, nativeSaved, askNotifications } from '../lib/native.js'

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}

/** Bar above the tab bar listing running timers, visible on every screen. */
export function TimerBar({ st, profile, saveProfile, onSaved }) {
  const now = useNow()
  const all = runningTimers(profile)
  // on Today the "Doing now" card already shows that timer
  const onToday = !location.hash || location.hash === '#/' || location.hash.startsWith('#/?')
  const timers = onToday ? all.filter(t => t.kind !== 'now') : all
  const [stopping, setStopping] = useState(null)
  const { map } = useMemo(() => activitiesFor(profile), [profile])
  const idsKey = all.map(t => t.id).join(',')
  const timersRef = useRef(all); timersRef.current = all
  // the card's pause button: stop the timer and save its time
  const stopRef = useRef(null)
  stopRef.current = async t => {
    const cur = t && (timersRef.current || []).find(x => x.id === t.id)
    if (!cur) return
    if (cur.kind === 'lost' || cur.date !== logicalNow(profile).date || elapsed(cur) > 4 * 3600e3) { setStopping(cur); return }
    try { const m = await stopTimer(st, saveProfile, profile, cur.id); toast(`${map[cur.act]?.label || 'Timer'}: ${fmtDur(m)} added`); onSaved?.() }
    catch (e) { console.error(e); toast(`Could not stop: ${e?.message || e}`) }
  }
  // notification panel. On Android the timer sits on the media card, which cannot be swiped away;
  // where that is not possible, one ordinary notification per running timer.
  useEffect(() => {
    if (NATIVE) return // the Android app has its own (below)
    const on = profile?.timerNotes !== false
    const notes = () => {
      const list = timersRef.current || []
      syncTimerNotes(isPinned() ? [] : list, t => map[t.act], { enabled: on }).catch(() => {})
    }
    const list = timersRef.current || []
    const main = list.find(t => t.kind === 'lost') || list[0]
    if (on && canPin() && profile?.timerPin !== false && list.length && list.every(pinnable)) pin(main, map[main.act], { onStop: t => stopRef.current?.(t), changed: notes }).catch(() => {})
    else unpin()
    notes()
    const v = () => document.visibilityState === 'visible' && notes()
    const tick = setInterval(v, 20000)
    document.addEventListener('visibilitychange', v); return () => { clearInterval(tick); document.removeEventListener('visibilitychange', v) }
  }, [idsKey, profile?.timerNotes, profile?.timerPin]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => unpin(), [])
  // Android app: save the taps made on the widgets, then show the current timers there
  const lang = useLang()
  const [reason, setReason] = useState(null)
  const live = useRef({}); live.current = { profile, lang }
  const look = JSON.stringify([idsKey, lang, profile?.recentNow, profile?.tagColors, profile?.hiddenActs, profile?.customActs, profile?.timerPin, profile?.timerNotes])
  const catchUp = async () => {
    try {
      const r = await applyTaps(st, saveProfile, live.current.profile, { list: nativeTaps, saved: nativeSaved })
      if (r?.n) { onSaved?.(); if (r.min) toast(`${fmtDur(r.min)} saved`); if (r.lost) setReason(r.lost) }
      // a tap made in between is waiting: save it too
      if (r && !(await syncNative(r.n ? r.profile : live.current.profile, live.current.lang))) setTimeout(catchUp, 50)
    } catch (e) { console.error(e) }
  }
  useEffect(() => { if (NATIVE) catchUp() }, [look]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => (NATIVE ? onNativeTaps(catchUp) : undefined), []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (NATIVE && all.length && !localStorage.getItem('bk-asked-notes')) { localStorage.setItem('bk-asked-notes', '1'); askNotifications().catch(() => {}) } }, [idsKey]) // eslint-disable-line react-hooks/exhaustive-deps
  // tapping that notification opens the stop screen
  useEffect(() => {
    const open = id => { const t = (timersRef.current || []).find(x => x.id === id); if (t) setStopping(t) }
    const q = new URLSearchParams(location.search)
    if (q.get('stop')) {
      const id = q.get('stop'); let n = 0
      const tryOpen = () => { if ((timersRef.current || []).some(x => x.id === id)) open(id); else if (n++ < 20) setTimeout(tryOpen, 300) }
      setTimeout(tryOpen, 300); history.replaceState(null, '', location.pathname + location.hash)
    }
    const onMsg = e => e.data?.type === 'stopTimer' && open(e.data.id)
    navigator.serviceWorker?.addEventListener('message', onMsg)
    return () => navigator.serviceWorker?.removeEventListener('message', onMsg)
  }, [])
  const actTimers = all.filter(t => t.kind !== 'lost').sort((a, b) => a.start - b.start)
  const extra = actTimers.length > 1
  if (!timers.length && !stopping && !extra && !reason) return null
  const today = logicalNow(profile).date
  const keepOne = async () => {
    try { await switchNow(st, saveProfile, profile, actTimers[0].act); toast(`Kept ${map[actTimers[0].act]?.label}. The extra timers were removed.`); onSaved?.() }
    catch (e) { toast(`Could not fix: ${e?.message || e}`) }
  }
  const shown = extra ? timers.filter(t => t.kind === 'lost') : timers
  const quickStop = async t => {
    if (t.kind === 'lost' || t.date !== today || elapsed(t, now) > 4 * 3600e3) { setStopping(t); return }
    try {
      const m = await stopTimer(st, saveProfile, profile, t.id)
      toast(`${map[t.act]?.label || 'Timer'}: ${fmtDur(m)} added`); onSaved?.()
    } catch (e) { console.error(e); toast(`Could not stop: ${e?.message || e}`) }
  }
  return (
    <>
      <div className="noprint fixed inset-x-0 z-40 bottom-[calc(env(safe-area-inset-bottom)+4.25rem)] px-3 pointer-events-none">
        <div className="max-w-lg mx-auto space-y-1.5">
          {extra && (
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="pointer-events-auto rounded-2xl bg-white/95 backdrop-blur-md ring-1 ring-line shadow-[0_10px_28px_-10px_rgba(11,16,48,.45)] p-3">
              <div className="text-[13px] font-semibold">{actTimers.length} activity timers are running</div>
              <p className="text-[12px] text-mut mt-0.5">You can do only one thing at a time. Keep the first one and remove the rest? Nothing is counted twice.</p>
              <Btn className="w-full mt-2" onClick={keepOne}>Keep {map[actTimers[0].act]?.label} (since {fmtClock(actTimers[0].start)})</Btn>
            </motion.div>
          )}
          <AnimatePresence>
            {shown.map(t => {
              const lost = t.kind === 'lost', a = map[t.act]
              return (
                <motion.div key={t.id} layout initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} transition={spring}
                  className={cx('pointer-events-auto flex items-center gap-3 rounded-2xl pl-3 pr-1.5 py-1.5 text-white shadow-[0_10px_28px_-10px_rgba(11,16,48,.7)]', lost ? 'bg-[linear-gradient(135deg,#e0445a,#b8263b)]' : 'bg-[linear-gradient(135deg,#1b2a6b,#2b3f97)]')}>
                  <span className="relative flex w-2.5 h-2.5"><span className="absolute inline-flex h-full w-full rounded-full bg-white/70 animate-ping" /><span className="relative inline-flex rounded-full w-2.5 h-2.5 bg-white" /></span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium truncate">{lost ? 'Time lost' : a?.label || 'Timer'}{t.date !== today && <span className="text-white/70"> · since {fmtClock(t.start)} yesterday</span>}</div>
                    <div className="text-[11px] text-white/70">Started {fmtClock(t.start)}</div>
                  </div>
                  <span className="num text-[17px] font-semibold tabular-nums">{fmtElapsed(elapsed(t, now))}</span>
                  <button onClick={() => quickStop(t)} className="h-9 px-3 rounded-xl bg-white/20 hover:bg-white/30 text-[13px] font-medium inline-flex items-center gap-1.5"><Square size={13} fill="currentColor" />Stop</button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      </div>
      <StopSheet t={stopping} onClose={() => setStopping(null)} st={st} profile={profile} saveProfile={saveProfile} onSaved={onSaved} />
      <ReasonSheet t={reason} onClose={() => setReason(null)} onPick={async x => { const t = reason; setReason(null); try { await setLostReason(st, profile, t, x); onSaved?.() } catch (e) { toast(`Could not save: ${e?.message || e}`) } }} />
    </>
  )
}

/** After stopping "time lost" from the widget or the notification: what was it? The time is already saved. */
function ReasonSheet({ t, onClose, onPick }) {
  const pick = usePick()
  return (
    <Sheet open={!!t} onClose={onClose} title={pick({ en: 'What took the time?', hi: 'समय किसमें गया?', hg: 'Time kisme gaya?' })} subtitle={pick({ en: 'The time is already saved', hi: 'समय सेव हो चुका है', hg: 'Time save ho chuka hai' })}>
      <div className="grid grid-cols-2 gap-1.5">
        {TRIGGERS.map(x => <Chip key={x.id} onClick={() => onPick(x.id)} className="justify-start"><Ico name={x.icon} size={15} className="text-mut" />{x.label}</Chip>)}
      </div>
    </Sheet>
  )
}

/** Stop dialog: lets you choose the trigger (time lost) or correct a forgotten end time. */
function StopSheet({ t, onClose, st, profile, saveProfile, onSaved }) {
  const [trigger, setTrigger] = useState('other')
  const [note, setNote] = useState('')
  const [end, setEnd] = useState('')
  const [busy, setBusy] = useState(false)
  const today = logicalNow(profile).date
  useEffect(() => {
    if (!t) return
    setTrigger('other'); setNote('')
    const long = t.date !== today || Date.now() - t.start > 4 * 3600e3
    const e = new Date(long ? t.start + 30 * 60000 : Date.now())
    setEnd(fromMin(e.getHours() * 60 + e.getMinutes()))
  }, [t, today])
  if (!t) return null
  const lost = t.kind === 'lost'
  const forgot = t.date !== today || Date.now() - t.start > 4 * 3600e3
  const endMs = () => {
    const [h, m] = end.split(':').map(Number)
    const d = new Date(t.start); d.setHours(h, m, 0, 0)
    if (d.getTime() < t.start) d.setDate(d.getDate() + 1)
    return Math.min(d.getTime(), Date.now())
  }
  const save = async () => {
    if (busy) return
    setBusy(true)
    try {
      const m = await stopTimer(st, saveProfile, profile, t.id, { endMs: endMs(), trigger, note: note.trim() })
      toast(`${fmtDur(m)} saved`); onClose(); onSaved?.()
    } catch (e) { console.error(e); toast(`Could not save: ${e?.message || e}`) }
    setBusy(false)
  }
  return (
    <Sheet open={!!t} onClose={onClose} title={lost ? 'Stop time-lost timer' : 'Stop timer'} subtitle={`Started ${fmtClock(t.start)}${t.date !== today ? ' yesterday' : ''}`}
      footer={<div className="grid grid-cols-[auto_1fr] gap-2"><Btn kind="danger" onClick={async () => { await cancelTimer(saveProfile, profile, t.id); onClose() }}><X size={14} />Discard</Btn><Btn size="lg" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</Btn></div>}>
      {forgot && <p className="text-[13px] rounded-xl bg-gold-soft border border-[#ecd9a6] p-3 mb-4">This timer ran for a long time. If you forgot to stop it, set when it really ended.</p>}
      <Label>Ended at</Label>
      <input type="time" className={cx(inputCls, 'mb-5')} value={end} onChange={e => setEnd(e.target.value)} />
      {lost && <>
        <Label>What took the time?</Label>
        <div className="grid grid-cols-2 gap-1.5 mb-4">
          {TRIGGERS.map(x => <Chip key={x.id} on={trigger === x.id} color="#e0445a" onClick={() => setTrigger(x.id)} className="justify-start"><Ico name={x.icon} size={15} className={trigger === x.id ? '' : 'text-mut'} />{x.label}</Chip>)}
        </div>
        <input className={inputCls} value={note} onChange={e => setNote(e.target.value)} placeholder="What happened? (optional)" />
      </>}
    </Sheet>
  )
}

/** Big time-lost stopwatch for Today: one tap to start, one to stop. */
export function LostStopwatch({ st, profile, saveProfile, totalToday, onSaved }) {
  const tr = useT()
  const now = useNow()
  const t = runningTimers(profile).find(x => x.kind === 'lost')
  const [stop, setStop] = useState(null)
  return (
    <>
      <motion.button whileTap={{ scale: 0.97 }} onClick={() => (t ? setStop(t) : startTimer(saveProfile, profile, { kind: 'lost' }).then(() => toast(tr('lost.started'))))}
        className={cx('w-full rounded-2xl p-4 flex items-center gap-4 text-left text-white shadow-[0_12px_28px_-14px_rgba(224,68,90,.9)]', t ? 'bg-[linear-gradient(135deg,#e0445a,#b8263b)]' : 'bg-[linear-gradient(135deg,#3a2140,#7a2e45)]')}>
        <span className="w-12 h-12 rounded-2xl bg-white/15 grid place-items-center shrink-0">{t ? <Square size={18} fill="currentColor" /> : <Timer size={22} />}</span>
        <span className="flex-1 min-w-0">
          <span className="block text-[15px] font-semibold">{t ? tr('lost.running') : tr('lost.idle')}</span>
          <span className="block text-[12px] text-white/75">{t ? tr('lost.runningSub', { t: fmtClock(t.start) }) : tr('lost.idleSub')}</span>
        </span>
        <span className="text-right shrink-0">
          {t ? <span className="num text-[22px] font-semibold">{fmtElapsed(elapsed(t, now))}</span> : <><span className="block text-[11px] text-white/70">Today</span><span className="num text-[17px] font-semibold">{fmtDur(totalToday)}</span></>}
        </span>
      </motion.button>
      <StopSheet t={stop} onClose={() => setStop(null)} st={st} profile={profile} saveProfile={saveProfile} onSaved={onSaved} />
    </>
  )
}

/** Pick an activity and start its timer. */
export function StartTimerSheet({ open, onClose, profile, saveProfile, st }) {
  const { visible } = useMemo(() => activitiesFor(profile), [profile])
  const go = async a => {
    onClose()
    try { const r = await switchNow(st, saveProfile, profile, a.id); if (!r.busy) toast(r.kept ? `${a.label} is already running` : `${a.label} started${r.prev ? ' · previous activity saved' : ''}`) }
    catch (e) { toast(`Could not start: ${e?.message || e}`) }
  }
  return (
    <Sheet open={open} onClose={onClose} title="Start a timer" subtitle="The time goes into the right block automatically when you stop it">
      {Object.entries(KINDS).filter(([k]) => k !== 'waste').map(([k, v]) => (
        <div key={k} className="mb-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-mut mb-2"><span className="w-1.5 h-1.5 rounded-full" style={{ background: v.color }} />{v.label}</div>
          <div className="flex flex-wrap gap-1.5">{visible.filter(a => a.kind === k).map(a => <Chip key={a.id} onClick={() => go(a)}><Play size={12} className="text-mut" /><Ico name={a.icon} size={15} className="text-mut" />{a.label}</Chip>)}</div>
        </div>
      ))}
      <p className="text-xs text-mut">For interruptions, use the red “Something pulled me away” timer on Today.</p>
    </Sheet>
  )
}

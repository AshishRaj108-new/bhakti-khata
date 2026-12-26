import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Square, Sparkles, Mic, MicOff, Check, AlertTriangle } from 'lucide-react'
import { activitiesFor, KINDS, buzz } from '../lib/catalog.js'
import { nowTimer, switchNow, runningTimers, elapsed, fmtElapsed } from '../lib/timers.js'
import { fmtClock, fmtDur, fmtMin } from '../lib/time.js'
import { generateReview } from '../lib/ai.js'
import { fillPrompt, parseFill, applyFill } from '../lib/aifill.js'
import { overlaps } from '../lib/ledger.js'
import { Card, Sheet, Btn, cx, toast, spring, inputCls } from './ui.jsx'
import { Ico } from './icons.jsx'
import { useNow } from './timers.jsx'
import { useT } from '../lib/i18n.js'
import { NATIVE, listenNative } from '../lib/native.js'

/**
 * "Doing now": tap what you are doing; the app keeps the clock and fills the blocks.
 * Tapping another tag closes the current one and starts the new one, so there are no gaps or overlaps.
 */
export function NowCard({ st, profile, saveProfile, onSaved }) {
  const t = useT()
  const now = useNow()
  const { visible, map } = useMemo(() => activitiesFor(profile), [profile])
  const cur = nowTimer(profile)
  const [busy, setBusy] = useState(false)
  // most-used tags first
  const recent = profile.recentNow || []
  const chips = [...recent.map(id => map[id]).filter(a => a && visible.includes(a)), ...visible.filter(a => !recent.includes(a.id))]

  const tap = async act => {
    if (busy) return
    setBusy(true)
    try {
      const before = nowTimer(profile)
      if (act && before?.act === act && runningTimers(profile).filter(t => t.kind !== 'lost').length === 1) { setBusy(false); return }
      const { saved, prev, kept, busy: skip } = await switchNow(st, saveProfile, profile, act)
      if (skip) { setBusy(false); return }
      if (act) saveProfile({ recentNow: [act, ...recent.filter(x => x !== act)].slice(0, 8) })
      const parts = []
      if (prev && saved) parts.push(`${map[prev.act]?.label}: ${fmtDur(saved)} saved`)
      if (act) parts.push(kept ? `${map[act]?.label} continues` : `${map[act]?.label} started`)
      else parts.push('Stopped')
      toast(parts.join(' · '))
      onSaved?.()
    } catch (e) { console.error(e); toast(`Could not save: ${e?.message || 'check your connection'}`) }
    setBusy(false)
  }

  const a = cur && map[cur.act]
  const k = a && { color: a.color }
  return (
    <Card data-tour="now" className="mt-3 overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        {cur ? (
          <motion.div key={cur.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={spring}
            className="flex items-center gap-3 p-4" style={{ background: `linear-gradient(135deg, ${k?.color || '#1b2a6b'}1f, transparent)` }}>
            <div className="w-11 h-11 rounded-2xl grid place-items-center text-white shrink-0" style={{ background: k?.color || '#1b2a6b' }}><Ico name={a?.icon} size={20} /></div>
            <div className="flex-1 min-w-0">
              <div className="text-[11px] uppercase tracking-wide text-mut font-medium">{t('now.label')}</div>
              <div className="text-[16px] font-semibold truncate">{a?.label || 'Activity'}</div>
              <div className="text-[12px] text-mut">{t('now.since', { t: fmtClock(cur.start) })}</div>
            </div>
            <span className="num text-[22px] font-semibold tabular-nums">{fmtElapsed(elapsed(cur, now))}</span>
            <button disabled={busy} onClick={() => tap(null)} aria-label="Stop" className="w-10 h-10 rounded-xl bg-ink/5 hover:bg-ink/10 grid place-items-center"><Square size={15} fill="currentColor" /></button>
          </motion.div>
        ) : (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-4 pb-2">
            <div className="text-[15px] font-semibold">{t('now.title')}</div>
            <p className="text-[12px] text-mut mt-0.5">{t('now.hint')}</p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex gap-2 overflow-x-auto px-4 pb-4 pt-2 no-scrollbar">
        {chips.map(x => {
          const on = cur?.act === x.id, c = x.color
          return (
            <motion.button key={x.id} whileTap={{ scale: 0.92 }} disabled={busy} onClick={() => { buzz(12); tap(x.id) }}
              className={cx('shrink-0 inline-flex items-center gap-1.5 h-9 pl-2.5 pr-3 rounded-full border text-[13px] font-medium transition-colors', on ? 'text-white border-transparent' : 'bg-white border-line hover:border-ink/30')}
              style={on ? { background: c } : undefined}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: on ? '#fff' : c }} />{x.label}
            </motion.button>
          )
        })}
      </div>
    </Card>
  )
}

/** Write or speak the day in one line; the free AI turns it into exact time entries. */
export function AiFillSheet({ open, onClose, st, profile, day, date, onSave }) {
  const { visible, map } = useMemo(() => activitiesFor(profile), [profile])
  const [text, setText] = useState('')
  const [items, setItems] = useState(null)
  const [pick, setPick] = useState({})
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [listening, setListening] = useState(false)
  const rec = useRef(null)
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
  useEffect(() => { if (open) { setItems(null); setErr('') } else rec.current?.stop() }, [open])

  const listen = async () => {
    if (NATIVE) {
      try { const t = await listenNative('4:30 utha, 5 se 7 japa…'); if (t) setText(v => (v ? v + ' ' : '') + t) } catch (e) { setErr(e?.message || String(e)) }
      return
    }
    if (listening) { rec.current?.stop(); return }
    const r = new SR(); r.lang = 'hi-IN'; r.interimResults = false; r.continuous = true
    r.onresult = e => { const t = [...e.results].slice(e.resultIndex).map(x => x[0].transcript).join(' '); setText(v => (v ? v + ' ' : '') + t) }
    r.onend = () => setListening(false); r.onerror = () => setListening(false)
    rec.current = r; r.start(); setListening(true)
  }
  const read = async () => {
    if (!text.trim()) return
    setBusy(true); setErr('')
    try {
      const prompt = fillPrompt(text.trim(), { date, wake: day?.wakeAt || profile.wake || '04:00', acts: visible })
      const r = await generateReview(st, prompt, { json: true })
      const list = parseFill(r.text, profile, visible)
      if (!list.length) throw new Error('The AI could not find any times in that. Add times like “4:30 se 6:30 japa”.')
      setItems(list); setPick(Object.fromEntries(list.map((_, i) => [i, true])))
    } catch (e) { setErr(e.message || 'Could not read it. Please try again.') }
    setBusy(false)
  }
  const save = () => {
    const chosen = items.filter((_, i) => pick[i])
    const r = applyFill(day, chosen, profile)
    onSave(r.day)
    toast(`${fmtDur(r.added)} added${r.skipped ? ` · ${fmtDur(r.skipped)} was already logged, so it was left as it is` : ''}`)
    setText(''); setItems(null)
  }

  return (
    <Sheet open={open} onClose={onClose} title="Fill with AI" subtitle="Write or speak your day in your own words"
      footer={items
        ? <div className="flex gap-2"><Btn kind="secondary" size="lg" onClick={() => setItems(null)}>Back</Btn><Btn size="lg" className="flex-1" onClick={save} disabled={!Object.values(pick).some(Boolean)}><Check size={16} />Add to my blocks</Btn></div>
        : <Btn size="lg" className="w-full" onClick={read} disabled={busy || !text.trim()}><Sparkles size={16} />{busy ? 'Reading…' : 'Read with AI'}</Btn>}>
      {!items ? (
        <>
          <div className="relative">
            <textarea className={cx(inputCls, 'h-36 py-3 resize-none pr-12')} value={text} onChange={e => setText(e.target.value)}
              placeholder={'Example: 4:30 utha, 5 se 7 japa, 7 se 7:30 nahana, 9 se 1 college, 2 se 3 phone chalaya, shaam 6 se 7 mandir'} />
            {(SR || NATIVE) && (
              <button onClick={listen} aria-label={listening ? 'Stop listening' : 'Speak'}
                className={cx('absolute right-2 bottom-2 w-9 h-9 rounded-full grid place-items-center', listening ? 'bg-bad text-white animate-pulse' : 'bg-line2 text-ink2 hover:bg-line')}>
                {listening ? <MicOff size={16} /> : <Mic size={16} />}
              </button>
            )}
          </div>
          <p className="text-[12px] text-mut mt-2">Times you already logged are never overwritten. You will see everything before it is added.</p>
          {err && <p className="text-[13px] text-bad mt-3">{err}</p>}
        </>
      ) : (
        <>
          <p className="text-[13px] text-mut mb-3">Untick anything that is wrong.</p>
          <ul className="space-y-2">
            {items.map((it, i) => {
              const a = map[it.act], busyAlready = overlaps(day, it.start, it.end).length > 0
              return (
                <li key={i}>
                  <button onClick={() => setPick(p => ({ ...p, [i]: !p[i] }))} className={cx('w-full flex items-center gap-3 rounded-xl border p-3 text-left transition-colors', pick[i] ? 'border-shyam/40 bg-[#f5f7ff]' : 'border-line opacity-60')}>
                    <span className={cx('w-5 h-5 rounded-md border-2 grid place-items-center shrink-0', pick[i] ? 'bg-shyam border-shyam text-white' : 'border-line')}>{pick[i] && <Check size={12} strokeWidth={3} />}</span>
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: a?.color }} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[14px] font-medium truncate">{a?.label}</span>
                      <span className="block text-[12px] text-mut num">{fmtMin(it.start)} – {fmtMin(it.end)}{it.note ? ` · ${it.note}` : ''}</span>
                      {busyAlready && <span className="flex items-center gap-1 text-[11px] text-gold mt-0.5"><AlertTriangle size={11} />Part of this is already logged; only the free part is added</span>}
                    </span>
                    <span className="text-[13px] num text-ink2">{fmtDur(it.end - it.start)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Sheet>
  )
}

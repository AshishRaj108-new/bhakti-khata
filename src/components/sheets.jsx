import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Minus, Plus, Pencil, X, Check, Trash2, RotateCcw, Play } from 'lucide-react'
import { KINDS, TRIGGERS, JAPA_QUALITY, japaStars, activitiesFor, DEFAULT_ACTIVITIES, PRABHUPADA, TAG_COLORS, buzz } from '../lib/catalog.js'
import { fmtDur, toMin, fmtMin, fmt12, fromMin, logicalMin, nowLogicalMin } from '../lib/time.js'
import { dayBlocks, addEntry, removeEntry, placeMinutes, suggestStart, carve, TRIGGER_ACT } from '../lib/ledger.js'
import { switchNow } from '../lib/timers.js'
import { Sheet, Btn, Chip, Stepper, Rating, Field, Label, inputCls, cx, Stars, toast, spring, Segmented } from './ui.jsx'
import { Ico } from './icons.jsx'
import { useT, usePick } from '../lib/i18n.js'

const sumVals = o => Object.values(o || {}).reduce((a, b) => a + (b || 0), 0)

/* ------------------------- Getting up and going to bed ------------------------- */
/** For when the button was forgotten: the real times, given later. `first` is the minute of the day's first activity. */
export function SleepSheet({ open, onClose, day, profile, first, isToday, nowMin, askNight, onSave }) {
  const pick = usePick()
  const usual = profile.wake || '04:00', bed = profile.bed || '21:30'
  const [v, setV] = useState({})
  const [err, setErr] = useState('')
  useEffect(() => {
    if (!open) return
    setErr('')
    setV({ sleptAt: day?.sleptAt || '', wakeAt: day?.wakeAt || (first != null && first < toMin(usual) ? fromMin(first) : usual), bedAt: day?.bedAt || '' })
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const now = isToday ? fromMin(nowMin) : null, w = toMin(v.wakeAt)
  const save = () => {
    if (isToday && w != null && w > nowMin) { setErr(pick({ en: 'That time has not come yet.', hi: 'यह समय अभी आया नहीं है।', hg: 'Yeh time abhi aaya nahi hai.' })); return }
    const p = {}
    for (const k of ['sleptAt', 'wakeAt', 'bedAt']) if ((v[k] || null) !== (day?.[k] || null)) p[k] = v[k] || null
    onSave(p)
  }
  const field = (k, label, chips) => (
    <div className="mb-5">
      <Label>{label}</Label>
      <input type="time" aria-label={label} className={inputCls} value={v[k] || ''} onChange={e => { setErr(''); setV(x => ({ ...x, [k]: e.target.value })) }} />
      <div className="flex flex-wrap gap-1.5 mt-2">{chips.map(([t, l]) => <Chip key={l} on={v[k] === t} onClick={() => { setErr(''); setV(x => ({ ...x, [k]: t })) }}>{l} · {fmt12(t)}</Chip>)}</div>
    </div>
  )
  const usually = pick({ en: 'Usual', hi: 'रोज़ का', hg: 'Roz ka' }), just = pick({ en: 'Now', hi: 'अभी', hg: 'Abhi' })
  return (
    <Sheet open={open} onClose={onClose} title={pick({ en: 'When did you get up and sleep?', hi: 'कब उठे, कब सोए?', hg: 'Kab uthe, kab soye?' })}
      subtitle={pick({ en: 'Your blocks are made from the time you got up', hi: 'ब्लॉक आपके उठने के समय से बनते हैं', hg: 'Blocks aapke uthne ke time se bante hain' })}
      footer={<Btn size="lg" className="w-full" onClick={save}>{pick({ en: 'Save', hi: 'सेव करें', hg: 'Save karo' })}</Btn>}>
      {field('wakeAt', pick({ en: 'Got up in the morning at', hi: 'सुबह कब उठे', hg: 'Subah kab uthe' }), [[usual, usually], ...(first != null && fromMin(first) !== usual ? [[fromMin(first), pick({ en: 'First activity', hi: 'पहला काम', hg: 'Pehla kaam' })]] : []), ...(now ? [[now, just]] : [])])}
      {first != null && w != null && w > first && <p className="-mt-2 mb-5 text-[13px] rounded-xl bg-gold-soft border border-[#ecd9a6] p-3">{pick({ en: `Something is already logged from ${fmtMin(first)}, so the day will count from then.`, hi: `${fmtMin(first)} से कुछ लिखा हुआ है, इसलिए दिन वहीं से गिना जाएगा।`, hg: `${fmtMin(first)} se kuch likha hua hai, isliye din wahin se gina jayega.` })}</p>}
      {field('sleptAt', pick({ en: 'Slept the night before at', hi: 'पिछली रात कब सोए', hg: 'Pichhli raat kab soye' }), [[bed, usually]])}
      {askNight && field('bedAt', pick({ en: 'Slept this night at', hi: 'इस रात कब सोए', hg: 'Is raat kab soye' }), [[bed, usually], ...(now ? [[now, just]] : [])])}
      {err && <p role="alert" className="text-[13px] text-bad">{err}</p>}
    </Sheet>
  )
}

/* ------------------------- One 4-hour block ------------------------- */
/** Minutes field that can be cleared and retyped without the tag disappearing. */
export function MinInput({ value, onCommit, className, label }) {
  const [v, setV] = useState(String(value ?? ''))
  useEffect(() => setV(String(value ?? '')), [value])
  const commit = () => { const n = parseInt(v, 10); if (Number.isFinite(n) && n >= 0 && n !== value) onCommit(n); else setV(String(value ?? '')) }
  return <input aria-label={label} inputMode="numeric" className={className} value={v} onFocus={e => e.target.select()} onChange={e => setV(e.target.value.replace(/\D/g, '').slice(0, 3))} onBlur={commit} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
}

const SRC = { timer: 'Timer', range: 'From–to', japa: 'Japa log', lecture: 'Lecture log', gaya: 'Time lost' }

export function BlockSheet({ open, onClose, index, day, onChange, onSleep, profile, saveProfile, st }) {
  const tr = useT()
  const [q, setQ] = useState(null)
  const [note, setNote] = useState('')
  const [edit, setEdit] = useState(false)
  const [adding, setAdding] = useState(null)
  const [newName, setNewName] = useState('')
  const [pick, setPick] = useState(null) // activity being added
  const [colorFor, setColorFor] = useState(null) // tag whose colour is being changed
  const panelRef = useRef(null)
  // keep the opened panel in view, right where you tapped
  useEffect(() => { if (pick) setTimeout(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 260) }, [pick?.id])
  const [mode, setMode] = useState('min')
  const [mins, setMins] = useState(30)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [err, setErr] = useState('')
  const { visible, map: actMap } = useMemo(() => activitiesFor(profile), [profile])
  const dbs = useMemo(() => dayBlocks(day, profile), [day, profile])
  const b = dbs[index]
  useEffect(() => {
    if (!open || !b) return
    setQ(b.q); setNote(b.note); setEdit(false); setAdding(null); setPick(null); setErr('')
  }, [open, index]) // eslint-disable-line
  if (!b) return null

  const groups = Object.entries(KINDS).map(([k, v]) => ({ k, ...v, items: visible.filter(a => a.kind === k) }))
  const blockEntries = (day?.entries || []).filter(e => e.end > b.start && e.start < b.end)
  const manual = Object.entries(b.manual).filter(([, v]) => v > 0)

  const choose = a => {
    setPick(a); setErr(''); setMins(Math.min(30, Math.max(5, b.free || 30)))
    const s = suggestStart(day, b)
    const nowM = nowLogicalMin(profile)
    setFrom(fromMin(s)); setTo(fromMin(Math.max(s + 5, Math.min(b.end, nowM > s && nowM <= b.end ? nowM : s + 30))))
    setMode('min')
  }
  const addNow = async () => {
    setErr('')
    if (mode === 'min') {
      if (!(mins > 0)) return setErr('Enter the minutes.')
      const blocks = placeMinutes(day, profile, index, pick.id, mins)
      const spill = mins - Math.min(mins, index === 4 ? mins : b.free)
      await onChange({ ...(day || {}), blocks })
      toast(spill > 0 && index < 4 ? `${fmtDur(mins - spill)} here, ${fmtDur(spill)} moved to the next block` : `${pick.label}: ${fmtDur(mins)} added`)
    } else if (mode === 'range') {
      const s0 = logicalMin(from, profile), e0 = logicalMin(to, profile)
      if (s0 == null || e0 == null) return setErr('Choose both times.')
      const r = addEntry(day, { act: pick.id, start: s0, end: e0 <= s0 ? e0 + 1440 : e0, src: 'range' }, profile)
      if (r.error) return setErr(r.error)
      await onChange(r.day)
      toast(`${pick.label} ${fmtMin(s0)}–${fmtMin(e0)} added`)
    }
    setPick(null)
  }
  const setManual = async (act, v) => {
    const blocks = { ...(day?.blocks || {}) }
    const cur = { ...(blocks[index] || { acts: {} }) }
    const acts = { ...(cur.acts || {}) }
    const others = b.total - (b.manual[act] || 0)
    const room = index === 4 && !day?.bedAt ? Infinity : Math.max(0, b.len - others)
    let val = Math.max(0, v), spill = 0
    if (val > room) { spill = val - room; val = room }
    if (val > 0) acts[act] = val; else delete acts[act]
    blocks[index] = { ...cur, acts, at: cur.at || Date.now() }
    let next = { ...(day || {}), blocks }
    if (spill > 0) { next = { ...next, blocks: placeMinutes(next, profile, index + 1, act, spill) }; toast(`Block is full: ${fmtDur(spill)} moved to the next block`) }
    await onChange(next)
  }
  const removeTag = async a => {
    if (a.custom) await saveProfile({ customActs: (profile.customActs || []).map(x => (x.id === a.id ? { ...x, archived: true } : x)) })
    else await saveProfile({ hiddenActs: [...new Set([...(profile.hiddenActs || []), a.id])] })
  }
  const createTag = async kind => {
    const label = newName.trim()
    if (!label) return
    const id = 'c_' + Date.now().toString(36)
    await saveProfile({ customActs: [...(profile.customActs || []), { id, label, kind, icon: 'Tag' }] })
    setNewName(''); setAdding(null)
    toast(`Tag “${label}” added`)
  }
  const done = async () => {
    const blocks = { ...(day?.blocks || {}) }
    blocks[index] = { ...(blocks[index] || { acts: {} }), q, note: note.trim(), at: blocks[index]?.at || Date.now() }
    await onChange({ ...(day || {}), blocks })
    onClose()
  }
  const setSleep = (k, v) => { if ((v || null) !== (day?.[k] || null)) onSleep({ [k]: v || null }) }
  const full = index < 4 && b.free <= 0
  const rangeMin = (() => { const s0 = logicalMin(from, profile), e0 = logicalMin(to, profile); return s0 != null && e0 != null ? (e0 <= s0 ? e0 + 1440 : e0) - s0 : 0 })()

  // the add panel, opened right below the tag you tapped (no jumping to the top)
  const panel = pick && (
    <motion.div key={'p' + pick.id} ref={panelRef} initial={{ height: 0, opacity: 0, scale: 0.96 }} animate={{ height: 'auto', opacity: 1, scale: 1 }} exit={{ height: 0, opacity: 0, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }} style={{ transformOrigin: 'top center' }} className="overflow-hidden mt-2">
      <div className="rounded-2xl border-2 p-4" style={{ borderColor: pick.color + '55', background: pick.color + '0f' }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-[15px] font-semibold"><Ico name={pick.icon} size={17} />{pick.label}</div>
                <button aria-label="Cancel" className="w-8 h-8 grid place-items-center rounded-lg text-mut hover:bg-white" onClick={() => setPick(null)}><X size={16} /></button>
              </div>
              <Segmented className="w-full mb-4" value={mode} onChange={m => { setMode(m); setErr('') }} options={[['min', tr('block.minutes')], ['range', tr('block.range')], ['timer', tr('block.timer')]]} />
              {mode === 'min' && <>
                <div className="flex flex-wrap gap-1.5 mb-3">{[5, 10, 15, 20, 30, 45, 60, 90, 120].map(m => <Chip key={m} on={mins === m} onClick={() => setMins(m)}>{fmtDur(m)}</Chip>)}</div>
                <div className="flex items-center gap-3"><Stepper value={mins} onChange={setMins} step={5} max={600} /><span className="text-xs text-mut">{index < 4 && mins > b.free ? `${fmtDur(b.free)} fits here; ${fmtDur(mins - b.free)} goes to the next block` : `${fmtDur(b.free)} free in this block`}</span></div>
              </>}
              {mode === 'range' && <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="From"><input type="time" className={inputCls} value={from} onChange={e => setFrom(e.target.value)} /></Field>
                  <Field label="To"><input type="time" className={inputCls} value={to} onChange={e => setTo(e.target.value)} /></Field>
                </div>
                <p className="text-xs text-mut -mt-2">{rangeMin > 0 ? `${fmtDur(rangeMin)} · split across blocks automatically if it crosses one` : 'Choose when it started and ended'}</p>
              </>}
              {mode === 'timer' && <p className="text-[13px] text-ink2">Starts now. Stop it from the bar at the bottom; the exact time is added to the right block, even if it runs into the next one.</p>}
              {err && <p className="text-[13px] text-bad mt-3">{err}</p>}
              <div className="mt-4">
                {mode === 'timer'
                  ? <Btn className="w-full" onClick={async () => { const a = pick; setPick(null); try { const r = await switchNow(st, saveProfile, profile, a.id); if (!r.busy) toast(r.kept ? `${a.label} is already running` : `${a.label} started${r.prev ? ' · previous activity saved' : ''}`) } catch (e) { toast(`Could not start: ${e?.message || e}`) } }}><Play size={14} />Start {pick.label} timer</Btn>
                  : <Btn className="w-full" onClick={addNow}><Plus size={15} />Add {pick.label}</Btn>}
              </div>
            </div>
          </motion.div>
  )
  return (
    <Sheet open={open} onClose={onClose} title={b.label} subtitle={`${b.name} · ${fmtDur(b.total)} of ${fmtDur(b.len)} logged`}
      right={<Btn kind={edit ? 'primary' : 'secondary'} size="sm" onClick={() => { setEdit(e => !e); setPick(null) }}>{edit ? <><Check size={14} />Done</> : <><Pencil size={13} />{tr('block.tags')}</>}</Btn>}
      footer={
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-line2 overflow-hidden flex gap-px">
              {Object.entries(KINDS).map(([k, v]) => b.kinds[k] > 0 && <motion.div key={k} layout transition={spring} style={{ width: `${Math.min(100, (b.kinds[k] / b.len) * 100)}%`, background: v.color }} />)}
            </div>
            <span className={cx('num text-xs shrink-0', full ? 'text-good font-medium' : 'text-mut')}>{full ? 'Block complete' : `${fmtDur(b.free)} free`}</span>
          </div>
          <Btn className="w-full" size="lg" onClick={done}>Done</Btn>
        </div>
      }>
      {index === 0 && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Slept last night at"><input type="time" className={inputCls} defaultValue={day?.sleptAt || ''} onBlur={e => setSleep('sleptAt', e.target.value)} /></Field>
          <Field label="Woke up at" hint="Your blocks start from this"><input type="time" className={inputCls} defaultValue={day?.wakeAt || ''} onBlur={e => setSleep('wakeAt', e.target.value)} /></Field>
        </div>
      )}

      {blockEntries.length > 0 && (
        <div className="mb-4">
          <Label hint="From timers, from–to entries and your japa / lecture / time-lost logs">Exact times</Label>
          <div className="rounded-xl border border-line divide-y divide-line">
            {blockEntries.map(e => { const a = actMap[e.act]; return (
              <div key={e.id} className="flex items-center gap-3 px-3 py-2">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: KINDS[a?.kind || 'body'].color }} />
                <div className="flex-1 min-w-0"><div className="text-[13px] font-medium truncate">{a?.label || e.act}</div><div className="text-[11px] text-mut num">{fmtMin(e.start)}–{fmtMin(e.end)} · {SRC[e.src] || 'Entry'}</div></div>
                <span className="num text-[13px]">{fmtDur(e.end - e.start)}</span>
                <button aria-label="Remove" className="w-7 h-7 grid place-items-center rounded-lg text-faint hover:text-bad" onClick={() => onChange(removeEntry(day, e.id))}><X size={14} /></button>
              </div>) })}
          </div>
        </div>
      )}

      {manual.length > 0 && !edit && (
        <div className="mb-4">
          <Label hint="Use − / + for 5 minutes, or tap the number to type it">Typed minutes</Label>
          <div className="rounded-xl border border-line divide-y divide-line">
            {manual.map(([id, v]) => { const a = actMap[id]; return (
              <div key={id} className="flex items-center gap-2 px-3 py-1.5">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: KINDS[a?.kind || 'body'].color }} />
                <Ico name={a?.icon} size={15} className="text-mut" />
                <span className="flex-1 text-[13px] font-medium truncate">{a?.label || id}</span>
                <button aria-label="Less" className="w-8 h-8 grid place-items-center rounded-lg border border-line hover:bg-line2" onClick={() => setManual(id, v - 5)}><Minus size={14} /></button>
                <MinInput label={`${a?.label} minutes`} value={v} onCommit={n => setManual(id, n)} className="w-12 h-8 text-center rounded-lg border border-line num text-[14px] font-semibold outline-none focus:border-shyam2" />
                <button aria-label="More" className="w-8 h-8 grid place-items-center rounded-lg border border-line hover:bg-line2" onClick={() => setManual(id, v + 5)}><Plus size={14} /></button>
                <button aria-label="Remove" className="w-7 h-7 grid place-items-center rounded-lg text-faint hover:text-bad" onClick={() => setManual(id, 0)}><X size={14} /></button>
              </div>) })}
          </div>
        </div>
      )}


      <Label hint={edit ? 'Remove tags you don’t use, or add your own in any category.' : full ? 'This block is complete. New minutes go to the next block automatically.' : tr('block.hint')}>{edit ? tr('block.editTags') : tr('block.addTime')}</Label>
      {groups.map(g => (
        <div key={g.k} className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-mut"><span className="w-1.5 h-1.5 rounded-full" style={{ background: g.color }} />{g.label}</div>
            {edit && <button className="text-[12px] font-medium text-shyam2 inline-flex items-center gap-1" onClick={() => { setAdding(g.k); setNewName('') }}><Plus size={13} />New tag</button>}
          </div>
          <AnimatePresence>
            {adding === g.k && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="flex gap-2 mb-2">
                  <input autoFocus className={inputCls} placeholder={`New ${g.label.toLowerCase()} tag`} value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && createTag(g.k)} />
                  <Btn onClick={() => createTag(g.k)}>Add</Btn>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="flex flex-wrap gap-1.5">
            {g.items.map(a => edit ? (
              <span key={a.id} className={cx('inline-flex items-center gap-1.5 rounded-xl border border-dashed bg-line2 pl-1 pr-1 h-9 text-[13px] font-medium text-ink2', colorFor === a.id ? 'border-ink/40' : 'border-line')}>
                <button aria-label={`Colour of ${a.label}`} onClick={() => setColorFor(c => (c === a.id ? null : a.id))} className="w-7 h-7 grid place-items-center rounded-lg hover:bg-white"><span className="w-3.5 h-3.5 rounded-full ring-2 ring-white shadow" style={{ background: a.color }} /></button>
                <Ico name={a.icon} size={15} className="text-mut" />{a.label}
                <button aria-label={`Remove ${a.label}`} className="w-7 h-7 grid place-items-center rounded-lg text-bad hover:bg-bad-soft" onClick={() => removeTag(a)}><Trash2 size={14} /></button>
              </span>
            ) : (
              <Chip key={a.id} on={pick?.id === a.id} color={a.color} onClick={() => (pick?.id === a.id ? setPick(null) : choose(a))}><span className={cx('w-1.5 h-1.5 rounded-full', pick?.id === a.id && 'hidden')} style={{ background: a.color }} /><Ico name={a.icon} size={15} className={pick?.id === a.id ? '' : 'text-mut'} />{a.label}{b.acts[a.id] ? <span className="num text-[11px] opacity-70 ml-0.5">{fmtDur(b.acts[a.id])}</span> : null}</Chip>
            ))}
          </div>
          <AnimatePresence>{!edit && pick && pick.kind === g.k && panel}</AnimatePresence>
          <AnimatePresence>
            {edit && colorFor && g.items.some(a => a.id === colorFor) && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-2 rounded-xl bg-line2 p-3">
                  <div className="text-[12px] text-mut mb-2">Colour for {g.items.find(a => a.id === colorFor)?.label}</div>
                  <div className="flex flex-wrap gap-2">
                    {TAG_COLORS.map(c => (
                      <motion.button key={c} whileTap={{ scale: 0.85 }} aria-label={`Colour ${c}`} onClick={() => { buzz(); saveProfile({ tagColors: { ...(profile.tagColors || {}), [colorFor]: c } }) }}
                        className={cx('w-8 h-8 rounded-full grid place-items-center ring-2', (profile.tagColors || {})[colorFor] === c ? 'ring-ink' : 'ring-white')} style={{ background: c }}>
                        {(profile.tagColors || {})[colorFor] === c && <Check size={14} className="text-white" />}
                      </motion.button>
                    ))}
                    <button className="h-8 px-3 rounded-full text-[12px] border border-line bg-white text-ink2" onClick={() => { const t = { ...(profile.tagColors || {}) }; delete t[colorFor]; saveProfile({ tagColors: t }) }}>Default</button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
      {edit && (profile.hiddenActs || []).length > 0 && (
        <button className="text-[12px] text-mut inline-flex items-center gap-1 mb-4" onClick={() => saveProfile({ hiddenActs: [] })}><RotateCcw size={12} />Restore {profile.hiddenActs.length} removed default tag{profile.hiddenActs.length > 1 ? 's' : ''}</button>
      )}
      {!edit && <>
        <div className="mt-2"><Label>How focused was your mind?</Label><Rating value={q} onChange={setQ} /></div>
        <Field label="Note (optional)"><input className={inputCls} value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. lost an hour on reels after class" /></Field>
      </>}
    </Sheet>
  )
}

/* ------------------------------- Japa ------------------------------- */
export function JapaSheet({ open, onClose, day, target, onSave, profile }) {
  const [rounds, setRounds] = useState(0)
  const [doneAt, setDoneAt] = useState('')
  const [quality, setQuality] = useState([])
  const [focus, setFocus] = useState(null)
  const [startAt, setStartAt] = useState('')
  const [mins, setMins] = useState(0)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (!open) return
    const j = day?.japa || {}
    setRounds(j.rounds || 0); setDoneAt(j.doneAt || ''); setQuality(j.quality || []); setFocus(j.focus ?? null)
    setStartAt(j.startAt || ''); setMins(j.mins || 0); setErr('')
  }, [open, day])
  const save = () => {
    let d = { ...(day || {}), japa: { rounds, doneAt: doneAt || null, quality, focus, startAt: startAt || null, mins: mins || null } }
    d = removeEntry(d, 'japa')
    if (startAt && mins > 0) {
      const s0 = logicalMin(startAt, profile)
      const r = addEntry(d, { id: 'japa', act: 'japa', start: s0, end: s0 + mins, src: 'japa' }, profile)
      if (r.error) return setErr(r.error)
      d = r.day
    }
    onSave(d)
  }
  const st = rounds ? japaStars(toMin(doneAt)) : 0
  const toggle = id => setQuality(q => (q.includes(id) ? q.filter(x => x !== id) : [...q, id]))
  return (
    <Sheet open={open} onClose={onClose} title="Japa" subtitle={`Daily target: ${target} rounds`}
      footer={<div>{err && <p className="text-[13px] text-bad mb-2">{err}</p>}<Btn className="w-full" size="lg" onClick={save}>Save</Btn></div>}>
      <Label>Rounds completed</Label>
      <div className="flex items-center gap-2 flex-wrap mb-5">
        <Stepper value={rounds} onChange={setRounds} max={192} />
        <Btn kind="secondary" onClick={() => setRounds(r => r + 4)}>+4</Btn>
        <Btn kind="secondary" onClick={() => setRounds(target)}>All {target}</Btn>
      </div>
      <Field label="Last round finished at" hint="Before 7 am: 5★ · before 10 am: 4★ · before 1 pm: 3★ · before 9 pm: 2★">
        <div className="flex items-center gap-3"><input type="time" className={inputCls} value={doneAt} onChange={e => setDoneAt(e.target.value)} /><Stars n={st} size={17} /></div>
      </Field>
      <div className="grid grid-cols-[1fr_auto] gap-3 items-end">
        <Field label="Started at (optional)" hint="Fills your time blocks automatically"><input type="time" className={inputCls} value={startAt} onChange={e => { setStartAt(e.target.value); if (!mins) setMins(Math.max(5, rounds * 7)) }} /></Field>
        <Field label="Minutes"><Stepper value={mins} onChange={setMins} step={5} max={600} /></Field>
      </div>
      <Label hint="Select all that apply">How did you chant?</Label>
      <div className="flex flex-wrap gap-1.5 mb-5">
        {JAPA_QUALITY.map(q => <Chip key={q.id} on={quality.includes(q.id)} color={q.good ? '#0e8a83' : q.bad ? '#e0445a' : '#3a4160'} onClick={() => toggle(q.id)}>{q.label}</Chip>)}
      </div>
      <Label>Attention while hearing the Name</Label>
      <Rating value={focus} onChange={setFocus} labels={['None', 'Little', 'Some', 'Good', 'Fully absorbed']} />
    </Sheet>
  )
}

/* ---------------------------- Time lost ---------------------------- */
export function GayaSheet({ open, onClose, day, blockI, onSave, profile }) {
  const [t, setT] = useState(null)
  const [min, setMin] = useState(30)
  const [note, setNote] = useState('')
  const [startAt, setStartAt] = useState('')
  useEffect(() => { if (open) { setT(null); setMin(30); setNote(''); const n = new Date(Date.now() - 30 * 60000); setStartAt(fromMin(n.getHours() * 60 + n.getMinutes())) } }, [open])
  const save = () => {
    let d = { ...(day || {}) }
    let entry = null
    if (startAt) {
      const s0 = logicalMin(startAt, profile)
      d = carve(d, s0, s0 + min)
      const r = addEntry(d, { act: TRIGGER_ACT[t] || 'khali', start: s0, end: s0 + min, src: 'gaya', note: note.trim() }, profile)
      if (r.day) { d = r.day; entry = r.entry.id }
    }
    onSave({ ...d, gaya: [...(d.gaya || []), { t, min, b: blockI, note: note.trim(), at: Date.now(), entry }] })
  }
  return (
    <Sheet open={open} onClose={onClose} title="Log time lost" subtitle="Note it the moment you notice it. Honestly, without self-blame."
      footer={<Btn className="w-full" size="lg" disabled={!t} onClick={save}>Log it</Btn>}>
      <Label>What triggered it?</Label>
      <div className="grid grid-cols-2 gap-1.5 mb-5">
        {TRIGGERS.map(x => <Chip key={x.id} on={t === x.id} color="#e0445a" onClick={() => setT(x.id)} className="justify-start"><Ico name={x.icon} size={15} className={t === x.id ? '' : 'text-mut'} />{x.label}</Chip>)}
      </div>
      <Label right={<Stepper value={min} onChange={setMin} step={5} max={600} />}>How long? (minutes)</Label>
      <div className="flex flex-wrap gap-1.5 mb-5">
        {[10, 15, 30, 45, 60, 90, 120].map(m => <Chip key={m} on={min === m} onClick={() => setMin(m)}>{fmtDur(m)}</Chip>)}
      </div>
      <Field label="It started at" hint="The block for this time is filled automatically. Clear it if you don’t remember."><input type="time" className={inputCls} value={startAt} onChange={e => setStartAt(e.target.value)} /></Field>
      <Field label="What happened? (optional)"><input className={inputCls} value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. someone brought up an old issue" /></Field>
    </Sheet>
  )
}

/* ------------------------------ Lectures ------------------------------ */
export function LectureSheet({ open, onClose, day, onSave, speakers = [], editIndex = null, profile }) {
  const blank = { speaker: PRABHUPADA, title: '', ref: '', min: 30, learning: '', startAt: '' }
  const [err, setErr] = useState('')
  const [l, setL] = useState(blank)
  useEffect(() => { if (open) { setErr(''); setL(editIndex != null ? { ...blank, ...(day?.lectures || [])[editIndex] } : blank) } }, [open, editIndex]) // eslint-disable-line
  const opts = [...new Set([PRABHUPADA, ...speakers])].slice(0, 8)
  const save = () => {
    const list = [...(day?.lectures || [])]
    const old = editIndex != null ? list[editIndex] : null
    const eid = old?.entry || 'lec_' + Date.now().toString(36)
    const item = { ...l, speaker: l.speaker.trim() || 'Unknown', title: l.title.trim(), ref: l.ref.trim(), learning: l.learning.trim(), at: old?.at || Date.now(), entry: l.startAt ? eid : null }
    let d = removeEntry({ ...(day || {}) }, eid)
    if (l.startAt && l.min > 0) {
      const s0 = logicalMin(l.startAt, profile)
      const r = addEntry(d, { id: eid, act: 'shravan', start: s0, end: s0 + l.min, src: 'lecture' }, profile)
      if (r.error) return setErr(r.error)
      d = r.day
    }
    if (editIndex != null) list[editIndex] = item; else list.push(item)
    onSave({ ...d, lectures: list })
  }
  const set = (k, v) => setL(x => ({ ...x, [k]: v }))
  return (
    <Sheet open={open} onClose={onClose} title={editIndex != null ? 'Edit lecture' : 'Add a lecture'} subtitle="What did you hear today, and from whom?"
      footer={<div>{err && <p className="text-[13px] text-bad mb-2">{err}</p>}<Btn className="w-full" size="lg" disabled={!l.speaker.trim()} onClick={save}>Save lecture</Btn></div>}>
      <Label>Speaker</Label>
      <div className="flex flex-wrap gap-1.5 mb-2">{opts.map(s => <Chip key={s} on={l.speaker === s} onClick={() => set('speaker', s)}>{s}</Chip>)}</div>
      <input className={cx(inputCls, 'mb-4')} value={l.speaker} onChange={e => set('speaker', e.target.value)} placeholder="Or type a name, e.g. Amarendra Prabhu" />
      <Field label="Title or topic"><input className={inputCls} value={l.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Bhagavad-gītā 2.13, London 1973" /></Field>
      <Field label="Scripture reference (optional)"><input className={inputCls} value={l.ref} onChange={e => set('ref', e.target.value)} placeholder="BG 2.13" /></Field>
      <div className="grid grid-cols-[1fr_auto] gap-3 items-end">
        <Field label="Started at (optional)" hint="Fills your time blocks"><input type="time" className={inputCls} value={l.startAt || ''} onChange={e => set('startAt', e.target.value)} /></Field>
        <Field label="Minutes"><Stepper value={l.min} onChange={v => set('min', v)} step={5} max={600} /></Field>
      </div>
      <Field label="Key learning" hint="One or two lines you want to remember">
        <textarea rows={3} className={cx(inputCls, 'h-auto py-2.5 leading-relaxed')} value={l.learning} onChange={e => set('learning', e.target.value)} placeholder="e.g. I am not this body; my real interest is service." />
      </Field>
    </Sheet>
  )
}

/* --------------------------- Daily reflection --------------------------- */
export function DiarySheet({ open, onClose, day, onSave }) {
  const [diary, setDiary] = useState('')
  const [title, setTitle] = useState('')
  const [happened, setHappened] = useState(null)
  const [response, setResponse] = useState(null)
  const [kaash, setKaash] = useState('')
  useEffect(() => {
    if (!open) return
    setDiary(day?.diary || ''); setKaash(day?.kaash || ''); setTitle(day?.title || '')
    setHappened(day?.vyavhaar?.happened ?? null); setResponse(day?.vyavhaar?.response ?? null)
  }, [open, day])
  return (
    <Sheet open={open} onClose={onClose} title="Daily reflection" subtitle="One paragraph on how the day went"
      footer={<Btn className="w-full" size="lg" onClick={() => onSave({ ...(day || {}), title: title.trim(), diary: diary.trim(), kaash: kaash.trim(), vyavhaar: { happened: !!happened, response: happened ? response : null } })}>Save</Btn>}>
      <Field label="Name this day (optional)" hint="A few words that capture it, e.g. “Day of steady japa”">
        <input className={inputCls} value={title} onChange={e => setTitle(e.target.value)} maxLength={60} placeholder="Give today a name" />
      </Field>
      <Field label="Today, in your own words">
        <textarea rows={5} className={cx(inputCls, 'h-auto py-2.5 leading-relaxed')} value={diary} onChange={e => setDiary(e.target.value)} placeholder="Morning japa was attentive. Lost two hours with friends in the afternoon…" />
      </Field>
      <Label>Was anyone harsh with you today?</Label>
      <div className="flex gap-1.5 mb-4">
        <Chip on={happened === true} onClick={() => setHappened(true)}>Yes</Chip>
        <Chip on={happened === false} onClick={() => { setHappened(false); setResponse(null) }}>No</Chip>
      </div>
      <AnimatePresence>
        {happened && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mb-5">
              <Label hint="When stones were thrown, what did I return?">How did you respond?</Label>
              <div className="grid gap-1.5">
                <Chip on={response === 'fal'} color="#0e8a83" onClick={() => setResponse('fal')} className="justify-start">Offered fruit: stayed kind</Chip>
                <Chip on={response === 'chup'} color="#3a4160" onClick={() => setResponse('chup')} className="justify-start">Stayed silent and tolerated</Chip>
                <Chip on={response === 'patthar'} color="#e0445a" onClick={() => setResponse('patthar')} className="justify-start">Threw stones back</Chip>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <Field label="I wish I had…" hint="The hunger of great Vaiṣṇavas: what could have been a little better?">
        <input className={inputCls} value={kaash} onChange={e => setKaash(e.target.value)} placeholder="sung one more bhajan" />
      </Field>
    </Sheet>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Minus, Plus, Pencil, X, Check, Trash2, RotateCcw } from 'lucide-react'
import { KINDS, TRIGGERS, JAPA_QUALITY, japaStars, activitiesFor, DEFAULT_ACTIVITIES, PRABHUPADA } from '../lib/catalog.js'
import { fmtDur, toMin } from '../lib/time.js'
import { Sheet, Btn, Chip, Stepper, Rating, Field, Label, inputCls, cx, Stars, toast, spring } from './ui.jsx'
import { Ico } from './icons.jsx'

const sumVals = o => Object.values(o || {}).reduce((a, b) => a + (b || 0), 0)

/* ------------------------- One 4-hour block ------------------------- */
export function BlockSheet({ open, onClose, block, day, onSave, profile, saveProfile }) {
  const [acts, setActs] = useState({})
  const [q, setQ] = useState(null)
  const [note, setNote] = useState('')
  const [wakeAt, setWakeAt] = useState('')
  const [sleptAt, setSleptAt] = useState('')
  const [edit, setEdit] = useState(false)
  const [adding, setAdding] = useState(null) // kind being added
  const [newName, setNewName] = useState('')
  const { visible, map: actMap } = useMemo(() => activitiesFor(profile), [profile])
  useEffect(() => {
    if (!open || !block) return
    const x = day?.blocks?.[block.i] || {}
    setActs({ ...(x.acts || {}) }); setQ(x.q ?? null); setNote(x.note || '')
    setWakeAt(day?.wakeAt || ''); setSleptAt(day?.sleptAt || ''); setEdit(false); setAdding(null)
  }, [open, block, day])
  if (!block) return null
  const total = sumVals(acts)
  const left = block.len - total
  const add = (id, d) => setActs(a => { const v = Math.max(0, (a[id] || 0) + d); const n = { ...a }; if (v) n[id] = v; else delete n[id]; return n })
  const setMin = (id, v) => setActs(a => { const n = { ...a }; if (v > 0) n[id] = Math.min(600, v); else delete n[id]; return n })
  const groups = Object.entries(KINDS).map(([k, v]) => ({ k, ...v, items: visible.filter(a => a.kind === k) }))

  const removeTag = async a => {
    if (a.custom) await saveProfile({ customActs: (profile.customActs || []).map(x => (x.id === a.id ? { ...x, archived: true } : x)) })
    else await saveProfile({ hiddenActs: [...new Set([...(profile.hiddenActs || []), a.id])] })
    setActs(s => { const n = { ...s }; delete n[a.id]; return n })
  }
  const createTag = async kind => {
    const label = newName.trim()
    if (!label) return
    const id = 'c_' + Date.now().toString(36)
    await saveProfile({ customActs: [...(profile.customActs || []), { id, label, kind, icon: 'Tag' }] })
    setNewName(''); setAdding(null); add(id, 30)
    toast(`Tag “${label}” added`)
  }

  const save = () => {
    const blocks = { ...(day?.blocks || {}) }
    blocks[block.i] = { acts, q, note: note.trim(), at: Date.now() }
    const patch = { ...(day || {}), blocks }
    if (block.i === 0) { patch.wakeAt = wakeAt || null; patch.sleptAt = sleptAt || null }
    onSave(patch)
  }

  return (
    <Sheet open={open} onClose={onClose} title={block.label} subtitle={`${block.name} · ${fmtDur(block.len)}`}
      right={<Btn kind={edit ? 'primary' : 'secondary'} size="sm" onClick={() => setEdit(e => !e)}>{edit ? <><Check size={14} />Done</> : <><Pencil size={13} />Edit tags</>}</Btn>}
      footer={
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-line2 overflow-hidden flex gap-px">
              {Object.entries(KINDS).map(([k, v]) => {
                const m = Object.entries(acts).reduce((s, [id, mm]) => s + (actMap[id]?.kind === k ? mm : 0), 0)
                return m > 0 && <motion.div key={k} layout transition={spring} style={{ width: `${Math.min(100, (m / block.len) * 100)}%`, background: v.color }} />
              })}
            </div>
            <span className={cx('num text-xs shrink-0', left < 0 ? 'text-bad font-medium' : 'text-mut')}>{left >= 0 ? `${fmtDur(total)} of ${fmtDur(block.len)}` : `${fmtDur(-left)} over`}</span>
          </div>
          <Btn className="w-full" size="lg" onClick={save}>Save block</Btn>
        </div>
      }>
      {block.i === 0 && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Slept last night at"><input type="time" className={inputCls} value={sleptAt} onChange={e => setSleptAt(e.target.value)} /></Field>
          <Field label="Woke up at"><input type="time" className={inputCls} value={wakeAt} onChange={e => setWakeAt(e.target.value)} /></Field>
        </div>
      )}
      <Label hint={edit ? 'Remove tags you don’t use, or add your own in any category.' : 'Tap a tag to add 30 min. Use − / + for 5-minute steps, or type the minutes.'}>Where did this time go?</Label>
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
                  <input autoFocus className={inputCls} placeholder={`New ${g.label.toLowerCase()} tag, e.g. ${{ bhakti: 'Tulasī pūjā', duty: 'Lab work', body: 'Walk', waste: 'Gaming' }[g.k]}`} value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && createTag(g.k)} />
                  <Btn onClick={() => createTag(g.k)}>Add</Btn>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <motion.div layout className="flex flex-wrap gap-1.5">
            <AnimatePresence initial={false}>
              {g.items.map(a => (
                <motion.div key={a.id} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={spring}>
                  {edit ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-line bg-line2 pl-3 pr-1 h-9 text-[13px] font-medium text-ink2">
                      <Ico name={a.icon} size={15} className="text-mut" />{a.label}
                      <button aria-label={`Remove ${a.label}`} className="w-7 h-7 grid place-items-center rounded-lg text-bad hover:bg-bad-soft" onClick={() => removeTag(a)}><Trash2 size={14} /></button>
                    </span>
                  ) : acts[a.id] ? (
                    <span className="inline-flex items-center rounded-xl text-white text-[13px] font-medium h-9 pl-3 pr-1 shadow-sm" style={{ background: g.color }}>
                      <Ico name={a.icon} size={15} className="mr-1.5" />{a.label}
                      <button type="button" aria-label={`Less ${a.label}`} className="w-7 h-7 ml-1.5 rounded-lg grid place-items-center hover:bg-white/20" onClick={() => add(a.id, -5)}><Minus size={14} /></button>
                      <input aria-label={`${a.label} minutes`} inputMode="numeric" className="w-9 text-center bg-white/15 rounded-md num outline-none h-7" value={acts[a.id]} onChange={e => setMin(a.id, parseInt(e.target.value.replace(/\D/g, '') || '0', 10))} />
                      <span className="text-[11px] opacity-80 ml-0.5">m</span>
                      <button type="button" aria-label={`More ${a.label}`} className="w-7 h-7 rounded-lg grid place-items-center hover:bg-white/20" onClick={() => add(a.id, 5)}><Plus size={14} /></button>
                    </span>
                  ) : (
                    <Chip onClick={() => add(a.id, 30)}><Ico name={a.icon} size={15} className="text-mut" />{a.label}</Chip>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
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
export function JapaSheet({ open, onClose, day, target, onSave }) {
  const [rounds, setRounds] = useState(0)
  const [doneAt, setDoneAt] = useState('')
  const [quality, setQuality] = useState([])
  const [focus, setFocus] = useState(null)
  useEffect(() => {
    if (!open) return
    const j = day?.japa || {}
    setRounds(j.rounds || 0); setDoneAt(j.doneAt || ''); setQuality(j.quality || []); setFocus(j.focus ?? null)
  }, [open, day])
  const st = rounds ? japaStars(toMin(doneAt)) : 0
  const toggle = id => setQuality(q => (q.includes(id) ? q.filter(x => x !== id) : [...q, id]))
  return (
    <Sheet open={open} onClose={onClose} title="Japa" subtitle={`Daily target: ${target} rounds`}
      footer={<Btn className="w-full" size="lg" onClick={() => onSave({ ...(day || {}), japa: { rounds, doneAt: doneAt || null, quality, focus } })}>Save</Btn>}>
      <Label>Rounds completed</Label>
      <div className="flex items-center gap-2 flex-wrap mb-5">
        <Stepper value={rounds} onChange={setRounds} max={192} />
        <Btn kind="secondary" onClick={() => setRounds(r => r + 4)}>+4</Btn>
        <Btn kind="secondary" onClick={() => setRounds(target)}>All {target}</Btn>
      </div>
      <Field label="Last round finished at" hint="Before 7 am: 5★ · before 10 am: 4★ · before 1 pm: 3★ · before 9 pm: 2★">
        <div className="flex items-center gap-3"><input type="time" className={inputCls} value={doneAt} onChange={e => setDoneAt(e.target.value)} /><Stars n={st} size={17} /></div>
      </Field>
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
export function GayaSheet({ open, onClose, day, blockI, onSave }) {
  const [t, setT] = useState(null)
  const [min, setMin] = useState(30)
  const [note, setNote] = useState('')
  useEffect(() => { if (open) { setT(null); setMin(30); setNote('') } }, [open])
  return (
    <Sheet open={open} onClose={onClose} title="Log time lost" subtitle="Note it the moment you notice it. Honestly, without self-blame."
      footer={<Btn className="w-full" size="lg" disabled={!t} onClick={() => onSave({ ...(day || {}), gaya: [...(day?.gaya || []), { t, min, b: blockI, note: note.trim(), at: Date.now() }] })}>Log it</Btn>}>
      <Label>What triggered it?</Label>
      <div className="grid grid-cols-2 gap-1.5 mb-5">
        {TRIGGERS.map(x => <Chip key={x.id} on={t === x.id} color="#e0445a" onClick={() => setT(x.id)} className="justify-start"><Ico name={x.icon} size={15} className={t === x.id ? '' : 'text-mut'} />{x.label}</Chip>)}
      </div>
      <Label right={<Stepper value={min} onChange={setMin} step={5} max={600} />}>How long? (minutes)</Label>
      <div className="flex flex-wrap gap-1.5 mb-5">
        {[10, 15, 30, 45, 60, 90, 120].map(m => <Chip key={m} on={min === m} onClick={() => setMin(m)}>{fmtDur(m)}</Chip>)}
      </div>
      <Field label="What happened? (optional)"><input className={inputCls} value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. someone brought up an old issue" /></Field>
    </Sheet>
  )
}

/* ------------------------------ Lectures ------------------------------ */
export function LectureSheet({ open, onClose, day, onSave, speakers = [], editIndex = null }) {
  const blank = { speaker: PRABHUPADA, title: '', ref: '', min: 30, learning: '' }
  const [l, setL] = useState(blank)
  useEffect(() => { if (open) setL(editIndex != null ? { ...blank, ...(day?.lectures || [])[editIndex] } : blank) }, [open, editIndex]) // eslint-disable-line
  const opts = [...new Set([PRABHUPADA, ...speakers])].slice(0, 8)
  const save = () => {
    const list = [...(day?.lectures || [])]
    const item = { ...l, speaker: l.speaker.trim() || 'Unknown', title: l.title.trim(), ref: l.ref.trim(), learning: l.learning.trim(), at: Date.now() }
    if (editIndex != null) list[editIndex] = item; else list.push(item)
    onSave({ ...(day || {}), lectures: list })
  }
  const set = (k, v) => setL(x => ({ ...x, [k]: v }))
  return (
    <Sheet open={open} onClose={onClose} title={editIndex != null ? 'Edit lecture' : 'Add a lecture'} subtitle="What did you hear today, and from whom?"
      footer={<Btn className="w-full" size="lg" disabled={!l.speaker.trim()} onClick={save}>Save lecture</Btn>}>
      <Label>Speaker</Label>
      <div className="flex flex-wrap gap-1.5 mb-2">{opts.map(s => <Chip key={s} on={l.speaker === s} onClick={() => set('speaker', s)}>{s}</Chip>)}</div>
      <input className={cx(inputCls, 'mb-4')} value={l.speaker} onChange={e => set('speaker', e.target.value)} placeholder="Or type a name, e.g. Amarendra Prabhu" />
      <Field label="Title or topic"><input className={inputCls} value={l.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Bhagavad-gītā 2.13, London 1973" /></Field>
      <div className="grid grid-cols-[1fr_auto] gap-3 items-end">
        <Field label="Scripture reference (optional)"><input className={inputCls} value={l.ref} onChange={e => set('ref', e.target.value)} placeholder="BG 2.13" /></Field>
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

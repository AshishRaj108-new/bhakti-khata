import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Check, Plus, Repeat, X, ArrowRight, Lightbulb } from 'lucide-react'
import { uid } from '../lib/ledger.js'
import { addDays } from '../lib/time.js'
import { Card, SectionTitle, Btn, cx, toast, spring, inputCls } from './ui.jsx'
import { useT, usePick } from '../lib/i18n.js'

/**
 * Daily to-dos. "Every day" items come from the profile's routine and appear on each new day;
 * one-off items belong to the day and can be moved to tomorrow.
 */
const norm = x => (x || '').trim().toLowerCase().replace(/\s+/g, ' ')

/**
 * Suggestions from the last two weeks: what was left unfinished yesterday, tasks you keep writing
 * by hand, and one or two steps from where the sādhana is weakest (round target, hearing, time lost).
 */
const pastCache = new Map() // date -> the 14 days before it, read once
export async function todoSuggestions(st, profile, date, current) {
  const from = addDays(date, -14), to = addDays(date, -1)
  if (!pastCache.has(date)) pastCache.set(date, st.listDays(from, to).catch(() => ({})))
  const days = (await pastCache.get(date)) || {}
  const have = new Set(current.map(x => norm(x.text)))
  const routine = new Set((profile.routine || []).map(r => norm(r.text)))
  const out = [], seen = new Set()
  const push = (text, why) => { const k = norm(text); if (!k || have.has(k) || routine.has(k) || seen.has(k)) return; seen.add(k); out.push({ text, why }) }
  const y = days[addDays(date, -1)]
  for (const x of (y?.todos || []).filter(x => !x.done && !x.routine)) push(x.text, 'left')
  const count = {}
  for (const d of Object.values(days)) for (const x of (d?.todos || [])) if (!x.routine) { const k = norm(x.text); count[k] = count[k] || { n: 0, text: x.text }; count[k].n++ }
  for (const c of Object.values(count).filter(c => c.n >= 2).sort((a, b) => b.n - a.n)) push(c.text, 'often')
  const list = Object.values(days).filter(Boolean)
  if (list.length >= 3) {
    const target = Number(profile.roundsTarget) || 16
    const short = list.filter(d => (Number(d.japa?.rounds) || 0) < target).length
    if (short >= list.length / 2) push(`Finish ${target} rounds before 10 am`, 'japa')
    if (list.filter(d => (d.lectures || []).length).length < list.length / 3) push('Hear one lecture of Śrīla Prabhupāda', 'hear')
    const lost = list.reduce((a, d) => a + (d.gaya || []).reduce((b, g) => b + (g.min || 0), 0), 0) / list.length
    if (lost >= 60) push('Phone in another room during japa and reading', 'lost')
  }
  return out.slice(0, 5)
}

export function TodoCard({ day, profile, saveProfile, onSave, date, st }) {
  const t = useT()
  const pick = usePick()
  const [sugg, setSugg] = useState([])
  const [showSugg, setShowSugg] = useState(false)
  const [text, setText] = useState('')
  const routine = profile.routine || []
  // a day without its own list starts from the routine
  const todos = day?.todos ?? routine.map(r => ({ id: r.id, text: r.text, done: false, routine: true }))
  const doneN = todos.filter(t => t.done).length
  const write = list => onSave({ ...(day || {}), todos: list })

  const add = async daily => {
    const t = text.trim(); if (!t) return
    const item = { id: uid(), text: t, done: false, routine: !!daily }
    await write([...todos, item])
    if (daily) await saveProfile({ routine: [...routine, { id: item.id, text: t }] })
    setText('')
  }
  const key = todos.map(x => x.text).join('|')
  const suggOn = profile.todoSuggest !== false
  useEffect(() => { if (!suggOn) { setSugg([]); return } let l = true; todoSuggestions(st, profile, date, todos).then(x => l && setSugg(x)).catch(() => {}); return () => { l = false } }, [date, key, suggOn]) // eslint-disable-line react-hooks/exhaustive-deps
  const take = async s => { await write([...todos, { id: uid(), text: s.text, done: false, routine: false }]); setSugg(x => x.filter(y => y !== s)) }
  const WHY = { left: { en: 'Left yesterday', hi: 'कल बाकी रहा', hg: 'Kal baaki raha' }, often: { en: 'You add this often', hi: 'आप यह अक्सर लिखते हैं', hg: 'Aap ye aksar likhte ho' }, japa: { en: 'Rounds were short lately', hi: 'हाल में माला कम रहीं', hg: 'Haal mein mala kam rahi' }, hear: { en: 'Little hearing lately', hi: 'हाल में श्रवण कम', hg: 'Haal mein hearing kam' }, lost: { en: 'A lot of time lost lately', hi: 'हाल में बहुत समय गया', hg: 'Haal mein bahut time gaya' } }
  const toggle = id => write(todos.map(t => (t.id === id ? { ...t, done: !t.done } : t)))
  const remove = async t => {
    await write(todos.filter(x => x.id !== t.id))
    if (t.routine) await saveProfile({ routine: routine.filter(r => r.id !== t.id) })
  }
  const makeDaily = async t => {
    await write(todos.map(x => (x.id === t.id ? { ...x, routine: true } : x)))
    await saveProfile({ routine: [...routine.filter(r => r.id !== t.id), { id: t.id, text: t.text }] })
    toast('Added to your daily routine')
  }
  const toTomorrow = async t => {
    const tm = addDays(date, 1)
    const nd = (await st.getDay(tm)) || {}
    const base = nd.todos ?? routine.map(r => ({ id: r.id, text: r.text, done: false, routine: true }))
    await st.saveDay(tm, { ...nd, todos: [...base, { ...t, id: uid(), done: false, routine: false }] })
    await write(todos.filter(x => x.id !== t.id))
    toast('Moved to tomorrow')
  }

  return (
    <>
      <SectionTitle sub={todos.length ? t('todo.count', { a: doneN, b: todos.length }) : t('todo.sub')}>{t('todo.title')}</SectionTitle>
      <Card className="overflow-hidden">
        {todos.length > 0 && (
          <div className="h-1 bg-line2"><motion.div className="h-full bg-good" animate={{ width: `${(doneN / todos.length) * 100}%` }} transition={{ duration: 0.5 }} /></div>
        )}
        <ul className="divide-y divide-line">
          <AnimatePresence initial={false}>
            {todos.map(t => (
              <motion.li key={t.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring} className="group flex items-center gap-3 px-4 py-2.5">
                <motion.button whileTap={{ scale: 0.85 }} onClick={() => toggle(t.id)} aria-label={t.done ? 'Mark not done' : 'Mark done'}
                  className={cx('w-6 h-6 rounded-lg border-2 grid place-items-center shrink-0 transition-colors', t.done ? 'bg-good border-good text-white' : 'border-line hover:border-good')}>
                  {t.done && <Check size={14} strokeWidth={3} />}
                </motion.button>
                <span className={cx('flex-1 text-sm', t.done && 'line-through text-mut')}>{t.text}</span>
                {t.routine
                  ? <Repeat size={13} className="text-faint shrink-0" aria-label="Every day" />
                  : !t.done && <>
                    <button className="text-[11px] text-mut hover:text-ink px-1.5 h-7 rounded-md hover:bg-line2" onClick={() => makeDaily(t)} title="Repeat every day"><Repeat size={13} /></button>
                    <button className="text-[11px] text-mut hover:text-ink px-1.5 h-7 rounded-md hover:bg-line2" onClick={() => toTomorrow(t)} title="Move to tomorrow"><ArrowRight size={13} /></button>
                  </>}
                <button className="w-7 h-7 grid place-items-center rounded-md text-faint hover:text-bad" onClick={() => remove(t)} aria-label="Delete"><X size={14} /></button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {sugg.length > 0 && (
          <div className="px-4 pt-2.5 pb-1 border-t border-line">
            <div className="flex items-center gap-1.5">
              <button onClick={() => setShowSugg(v => !v)} aria-expanded={showSugg} className="flex-1 flex items-center gap-1.5 h-8 text-left text-[12.5px] font-medium text-ink2">
                <Lightbulb size={14} className="text-gold" />{showSugg ? pick({ en: 'Hide suggestions', hi: 'सुझाव छिपाएँ', hg: 'Suggestions chhupao' }) : pick({ en: 'Show suggestions', hi: 'सुझाव देखें', hg: 'Suggestions dekho' })}
                <span className="num text-[11px] rounded-md bg-gold-soft text-[#8a6412] px-1.5">{sugg.length}</span>
              </button>
              {showSugg && <button onClick={() => { saveProfile({ todoSuggest: false }); toast(pick({ en: 'Suggestions turned off. Turn them on again in Profile → Day & schedule.', hi: 'सुझाव बंद। प्रोफ़ाइल → दिन और समय में फिर चालू करें।', hg: 'Suggestions band. Profile → Din aur samay mein phir chalu karo.' })) }} className="text-[11.5px] font-medium text-mut hover:text-ink px-2 h-7 rounded-md hover:bg-line2">{pick({ en: 'Turn off', hi: 'बंद करें', hg: 'Band karo' })}</button>}
            </div>
            <AnimatePresence initial={false}>
              {showSugg && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="flex flex-wrap gap-1.5 pt-1 pb-2">
                    {sugg.map(s => (
                      <motion.button key={s.text} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} onClick={() => take(s)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-line bg-card hover:border-shyam/40 hover:bg-line2 pl-2 pr-2.5 py-1.5 text-left">
                        <Plus size={13} className="text-shyam shrink-0" />
                        <span className="min-w-0"><span className="block text-[13px] font-medium leading-tight">{s.text}</span><span className="block text-[10.5px] text-mut leading-tight">{pick(WHY[s.why])}</span></span>
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        <div className="flex gap-2 p-3 border-t border-line">
          <input className={inputCls} placeholder={t('todo.placeholder')} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && add(false)} />
          <Btn onClick={() => add(false)} aria-label="Add"><Plus size={15} /></Btn>
          <Btn kind="secondary" onClick={() => add(true)} title="Add as a daily task"><Repeat size={14} /></Btn>
        </div>
        <p className="text-[11px] text-mut px-4 pb-3">{t('todo.hint')}</p>
      </Card>
    </>
  )
}

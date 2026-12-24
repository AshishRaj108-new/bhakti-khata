import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Check, Plus, Repeat, X, ArrowRight } from 'lucide-react'
import { uid } from '../lib/ledger.js'
import { addDays } from '../lib/time.js'
import { Card, SectionTitle, Btn, cx, toast, spring, inputCls } from './ui.jsx'
import { useT } from '../lib/i18n.js'

/**
 * Daily to-dos. "Every day" items come from the profile's routine and appear on each new day;
 * one-off items belong to the day and can be moved to tomorrow.
 */
export function TodoCard({ day, profile, saveProfile, onSave, date, st }) {
  const t = useT()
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

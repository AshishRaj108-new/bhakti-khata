import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Sheet, Btn, Stepper, toast, cx } from './ui.jsx'
import { MalaRing } from './daydial.jsx'
import { japaPace } from '../lib/catalog.js'
import { fmtDur } from '../lib/time.js'
import { usePick } from '../lib/i18n.js'

const TONE = { good: 'bg-good-soft text-good border-good/20', warn: 'bg-gold-soft text-[#8a6412] border-[#ecd9a6]', bad: 'bg-bad-soft text-bad border-bad/20' }
const hm = ms => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

/**
 * Opens when a Japa timer stops: "how many rounds?" Then it shows minutes per round and
 * whether the pace was steady (about 6 to 6½ minutes), rushed or drifting, and adds the rounds to the day.
 */
export function JapaCheck({ st, profile, onSaved }) {
  const pick = usePick()
  const [s, setS] = useState(null) // { date, min, start, end }
  const [rounds, setRounds] = useState(0)
  const [busy, setBusy] = useState(false)
  const target = Number(profile?.roundsTarget) || 16
  useEffect(() => {
    const f = e => { const d = e.detail; setS(d); setRounds(Math.max(1, Math.round(d.min / 6.25))) }
    addEventListener('bk-japa-done', f); return () => removeEventListener('bk-japa-done', f)
  }, [])
  if (!s) return null
  const per = rounds ? s.min / rounds : null
  const pace = japaPace(per)
  const close = () => setS(null)
  const save = async () => {
    if (busy || !rounds) return
    setBusy(true)
    try {
      const day = (await st.getDay(s.date)) || {}
      const j = day.japa || {}
      const sessions = [...(j.sessions || []), { start: hm(s.start), end: hm(s.end), min: s.min, rounds, pace: Math.round(per * 10) / 10 }]
      const total = (Number(j.rounds) || 0) + rounds
      const next = { ...day, japa: { ...j, rounds: total, sessions, doneAt: total >= target ? (j.doneAt && Number(j.rounds) >= target ? j.doneAt : hm(s.end)) : (j.doneAt || null) } }
      await st.saveDay(s.date, next)
      toast(pick({ en: `${rounds} rounds added · ${per.toFixed(1)} min a round`, hi: `${rounds} माला जुड़ीं · एक माला ${per.toFixed(1)} मिनट`, hg: `${rounds} mala jud gayi · ek mala ${per.toFixed(1)} min` }))
      close(); onSaved?.()
    } catch (e) { toast(`Could not save: ${e?.message || e}`) }
    setBusy(false)
  }
  return (
    <Sheet open={!!s} onClose={close} title={pick({ en: 'How many rounds?', hi: 'कितनी माला हुईं?', hg: 'Kitni mala hui?' })}
      subtitle={pick({ en: `Japa for ${fmtDur(s.min)}`, hi: `${fmtDur(s.min)} जप`, hg: `${fmtDur(s.min)} japa` })}
      footer={<div className="grid grid-cols-[auto_1fr] gap-2"><Btn kind="ghost" onClick={close}>{pick({ en: 'Skip', hi: 'छोड़ें', hg: 'Skip' })}</Btn><Btn size="lg" disabled={busy || !rounds} onClick={save}>{pick({ en: 'Add rounds', hi: 'माला जोड़ें', hg: 'Mala jodo' })}</Btn></div>}>
      <div className="flex items-center gap-4">
        <MalaRing value={rounds} max={target} size={72} />
        <div className="flex-1">
          <Stepper value={rounds} onChange={setRounds} min={0} max={64} />
          <div className="flex gap-1.5 mt-2">{[1, 2, 4, 8, 16].map(n => <button key={n} onClick={() => setRounds(n)} className={cx('h-8 px-2.5 rounded-lg border text-[12px] font-medium num', rounds === n ? 'bg-shyam text-white border-shyam' : 'bg-card border-line text-ink2')}>{n}</button>)}</div>
        </div>
      </div>
      {pace && (
        <motion.div key={pace.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cx('mt-5 rounded-2xl border p-4', TONE[pace.tone])}>
          <div className="flex items-baseline justify-between gap-3">
            <div className="text-[15px] font-semibold">{pick(pace.label)}</div>
            <div className="num text-[22px] font-semibold">{per.toFixed(1)} <span className="text-[12px] font-medium">{pick({ en: 'min / round', hi: 'मिनट / माला', hg: 'min / mala' })}</span></div>
          </div>
          <p className="text-[13px] mt-1.5 text-ink2">{pick(pace.tip)}</p>
          <PaceBar per={per} />
        </motion.div>
      )}
    </Sheet>
  )
}

/** A small scale from 3 to 10 minutes a round, with the steady zone (5¾ to 7) shaded */
export function PaceBar({ per }) {
  const pick = usePick()
  const x = v => `${Math.min(100, Math.max(0, ((v - 3) / 7) * 100))}%`
  return (
    <div className="mt-3">
      <div className="relative h-2.5 rounded-full bg-[linear-gradient(90deg,#e0445a,#e9b949_25%,#0e8a83_40%,#0e8a83_57%,#e9b949_70%,#e0445a)] opacity-80">
        <motion.span initial={{ left: '50%' }} animate={{ left: x(per) }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} className="absolute -top-1 -ml-2 w-4 h-4 rounded-full bg-white ring-2 ring-ink shadow" />
      </div>
      <div className="flex justify-between text-[10px] text-mut mt-1 num"><span>3</span><span>{pick({ en: 'Rushed', hi: 'जल्दबाज़ी', hg: 'Jaldbaazi' })}</span><span>6–6½</span><span>{pick({ en: 'Drowsy', hi: 'नींद', hg: 'Neend' })}</span><span>10</span></div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { ImageUp, Plus, X, Sparkles } from 'lucide-react'
import { readScreenTime } from '../lib/ai.js'
import { fmtDur } from '../lib/time.js'
import { Sheet, Btn, Field, Label, inputCls, Stepper, cx, toast } from './ui.jsx'

/** Screen time for a day: read from screenshots with the free AI, or typed in. */
export function ScreenSheet({ open, onClose, day, onSave, st }) {
  const [total, setTotal] = useState(0)
  const [apps, setApps] = useState([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (open) { setTotal(day?.screen?.total || 0); setApps(day?.screen?.apps || []); setErr('') } }, [open, day])
  const read = async e => {
    const files = e.target.files; if (!files?.length) return
    setBusy(true); setErr('')
    try { const r = await readScreenTime(st, files); setTotal(r.total); setApps(r.apps); toast('Screenshot read. Check the numbers, then save.') }
    catch (x) { setErr(x.message || 'Could not read the screenshot. Type the numbers instead.') }
    setBusy(false); e.target.value = ''
  }
  const setApp = (i, k, v) => setApps(a => a.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  return (
    <Sheet open={open} onClose={onClose} title="Screen time" subtitle="From your phone’s Digital Wellbeing (Android) or Screen Time (iPhone)"
      footer={<Btn className="w-full" size="lg" onClick={() => onSave({ ...(day || {}), screen: { total, apps: apps.filter(a => a.name && a.min > 0), at: Date.now() } })}>Save</Btn>}>
      <div className="rounded-2xl border border-line bg-[#f5f7ff] p-4 mb-5">
        <div className="flex items-start gap-3">
          <Sparkles size={18} className="text-shyam mt-0.5 shrink-0" />
          <div className="flex-1">
            <div className="text-[14px] font-semibold">Read it from a screenshot</div>
            <p className="text-[12px] text-mut mt-0.5">Open Settings → Digital Wellbeing (or Screen Time), take a screenshot of today’s app list, and choose it here. The free AI reads the minutes for you.</p>
            <label className={cx('mt-3 inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-shyam text-white text-[13px] font-medium cursor-pointer', busy && 'opacity-50 pointer-events-none')}>
              <ImageUp size={15} />{busy ? 'Reading…' : 'Choose screenshots'}
              <input type="file" accept="image/*" multiple className="hidden" onChange={read} />
            </label>
          </div>
        </div>
        {err && <p className="text-[13px] text-bad mt-3">{err}</p>}
      </div>
      <Label right={<Stepper value={total} onChange={setTotal} step={5} max={1440} />}>Total screen time (minutes)</Label>
      <p className="text-xs text-mut -mt-1 mb-4">{fmtDur(total)}</p>
      <Label right={<Btn kind="ghost" size="sm" onClick={() => setApps(a => [...a, { name: '', min: 0 }])}><Plus size={14} />App</Btn>}>Top apps</Label>
      <div className="space-y-2">
        {apps.map((a, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input className={inputCls} placeholder="App name" value={a.name} onChange={e => setApp(i, 'name', e.target.value)} />
            <input className={cx(inputCls, 'w-20 text-center num')} inputMode="numeric" placeholder="min" value={a.min || ''} onChange={e => setApp(i, 'min', parseInt(e.target.value.replace(/\D/g, '') || '0', 10))} />
            <button aria-label="Remove" className="w-8 h-8 grid place-items-center text-faint hover:text-bad" onClick={() => setApps(x => x.filter((_, j) => j !== i))}><X size={15} /></button>
          </div>
        ))}
        {!apps.length && <p className="text-[13px] text-mut">No apps yet. Read a screenshot or add them by hand.</p>}
      </div>
    </Sheet>
  )
}

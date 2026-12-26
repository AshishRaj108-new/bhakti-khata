import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { CheckCircle2, AlertTriangle, ArrowUpRight, Sparkles, Copy, ClipboardPaste, Wand2, Trash2, ChevronDown, Headphones } from 'lucide-react'
import { analyze, compare, findings, ekadashiPeriods, monthlyTrend, monthDates, monthName, prevMonth, claudePrompt, dayFilled, round } from '../lib/analysis.js'
import { KINDS, JAPA_QUALITY, verseFor } from '../lib/catalog.js'
import { blocksFor, dateRange, addDays, logicalNow, fmtMin, fmtDur, fmtHrs, fmtDate, daysBetween } from '../lib/time.js'
import { generateReview } from '../lib/ai.js'
import { Card, Btn, Chip, cx, toast, SectionTitle, Empty, inputCls, Segmented, PageHeader, ease } from '../components/ui.jsx'
import { Heatmap, HBars, BlockBars, KindBar, DailyColumns, LineChart, JapaCalendar, Delta, Stat, StatGrid } from '../components/charts.jsx'
import { useT } from '../lib/i18n.js'
import { ReportSheet, ReportButton } from '../components/report.jsx'
import { StoryView, StoryBanner } from '../components/story.jsx'

export default function Analysis({ st, profile, uid, readOnly, onOpenDay, cal }) {
  const t = useT()
  const [all, setAll] = useState(null)
  const [insights, setInsights] = useState([])
  const [tab, setTab] = useState('ek')
  const [rep, setRep] = useState(false)
  const today = logicalNow(profile).date
  const reloadInsights = () => st.listInsights(uid).then(setInsights).catch(() => {})
  useEffect(() => { let l = true; st.allDays(uid).then(d => l && setAll(d || {})).catch(e => { console.error(e); l && setAll({}) }); reloadInsights(); return () => { l = false } }, [st, uid]) // eslint-disable-line

  return (
    <div className="pb-28">
      {!readOnly && <ReportSheet open={rep} onClose={() => setRep(false)} st={st} profile={profile} initial={tab === 'month' ? 'month' : '15'} />}
      <PageHeader eyebrow={readOnly ? 'Mentor view' : t('page.insights')} title={readOnly ? (profile.name || 'Devotee') : t('nav.analysis')} right={!readOnly && <ReportButton className="mt-2" onClick={() => setRep(true)} />}>
        <Segmented className="mt-4 w-full" value={tab} onChange={setTab} options={[['ek', 'Fortnight'], ['month', 'Month'], ['trend', 'All time']]} />
      </PageHeader>
      <div className="px-4">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease }}>
            {!all ? <Empty>Loading…</Empty> :
              tab === 'ek' ? <EkadashiTab {...{ st, all, profile, today, uid, readOnly, onOpenDay, cal, insights, reloadInsights }} /> :
              tab === 'month' ? <MonthTab {...{ st, all, profile, today, onOpenDay, readOnly, cal, insights, reloadInsights }} /> :
              <TrendTab all={all} profile={profile} today={today} insights={insights} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ------------------------------ Fortnight ------------------------------ */
function EkadashiTab({ st, all, profile, today, uid, readOnly, onOpenDay, cal, insights, reloadInsights }) {
  const periods = useMemo(() => ekadashiPeriods(profile.ekadashi, today), [profile.ekadashi, today])
  const [pid, setPid] = useState(periods[0]?.id)
  const p = periods.find(x => x.id === pid) || periods[0]
  const pi = periods.indexOf(p)
  const prevP = periods[pi + 1] || { start: addDays(p.start, -(daysBetween(p.start, p.end) + 1)), end: addDays(p.start, -1) }
  const s = useMemo(() => analyze(all, dateRange(p.start, p.end), profile, today), [all, p, profile, today])
  const sp = useMemo(() => analyze(all, dateRange(prevP.start, prevP.end), profile, today), [all, prevP, profile, today])
  const cmp = compare(s, sp)
  const f = findings(s, cmp)
  const label = p.running ? `Current fortnight (${fmtDate(p.start)} – ${fmtDate(p.end)})` : p.label
  const key = `ek_${p.start}_${p.end}`

  return (
    <>
      <select className={inputCls} value={p.id} onChange={e => setPid(e.target.value)} aria-label="Period">
        {periods.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}
      </select>
      <Report s={s} f={f} cmp={cmp} cmpLabel="the previous fortnight" profile={profile} onOpenDay={onOpenDay} events={cal?.events || {}} />
      <AiPanel st={st} s={s} f={f} label={label} periodKey={key} insights={insights} reload={reloadInsights} readOnly={readOnly} />
      {!readOnly && <Resolutions st={st} period={p} periods={periods} />}
      {readOnly && <ResolutionsView st={st} uid={uid} period={p} />}
    </>
  )
}

/* -------------------------------- Month -------------------------------- */
function MonthTab({ st, all, profile, today, onOpenDay, readOnly, cal, insights, reloadInsights }) {
  const months = useMemo(() => {
    const ks = new Set(Object.keys(all).filter(k => dayFilled(all[k])).map(k => k.slice(0, 7)))
    ks.add(today.slice(0, 7))
    return [...ks].sort().reverse()
  }, [all, today])
  const [m, setM] = useState(months[0])
  const [story, setStory] = useState(false)
  const s = useMemo(() => analyze(all, monthDates(m, today), profile, today), [all, m, today, profile])
  const sp = useMemo(() => analyze(all, monthDates(prevMonth(m), today), profile, today), [all, m, today, profile])
  const cmp = compare(s, sp)
  const f = findings(s, cmp)
  return (
    <>
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
        {months.map(k => <Chip key={k} on={k === m} onClick={() => setM(k)} className="shrink-0">{monthName(k)}</Chip>)}
      </div>
      {!readOnly && <StoryBanner className="mt-3" month={m} onClick={() => setStory(true)} />}
      {!readOnly && <StoryView open={story} onClose={() => setStory(false)} st={st} profile={profile} month={m} />}
      <Report s={s} f={f} cmp={cmp} cmpLabel={monthName(prevMonth(m))} profile={profile} onOpenDay={onOpenDay} month events={cal?.events || {}} />
      <AiPanel st={st} s={s} f={f} label={monthName(m)} periodKey={`mo_${m}`} insights={insights} reload={reloadInsights} readOnly={readOnly} />
    </>
  )
}

/* ------------------------------- All time ------------------------------- */
function TrendTab({ all, profile, today, insights }) {
  const rows = useMemo(() => monthlyTrend(all, profile, today), [all, profile, today])
  if (rows.length < 1) return <Empty>Trends appear once you have a month of data.</Empty>
  const labels = rows.map(r => r.label)
  const first = rows[0], last = rows[rows.length - 1]
  return (
    <>
      <Card className="mt-1">
        <div className="px-4 pt-4 text-xs text-mut">{rows.length} months · latest month compared with your first</div>
        <StatGrid>
          <Stat label="Devotion per day" raw={last.bhakti} format={v => `${round(v, 1)}h`} delta={<Delta v={last.bhakti - first.bhakti} threshold={0.05} fmt={x => `${round(x, 1)}h`} />} />
          <Stat label="Time lost per day" raw={last.waste} format={v => `${round(v, 1)}h`} delta={<Delta v={last.waste - first.waste} better="down" threshold={0.05} fmt={x => `${round(x, 1)}h`} />} />
          <Stat label="Average wake-up" value={fmtMin(last.wake)} delta={first.wake != null && last.wake != null && <Delta v={last.wake - first.wake} better="down" threshold={3} fmt={x => `${Math.round(x)} min`} />} />
          <Stat label="Average rounds" raw={last.rounds} format={v => round(v, 1)} delta={<Delta v={last.rounds - first.rounds} threshold={0.1} fmt={x => round(x, 1)} />} />
        </StatGrid>
      </Card>
      <SectionTitle sub="Hours per day, monthly average">Devotion vs time lost</SectionTitle>
      <Card className="p-4"><LineChart labels={labels} series={[{ name: 'Devotion', color: '#0e8a83', values: rows.map(r => r.bhakti) }, { name: 'Time lost', color: '#e0445a', values: rows.map(r => r.waste) }]} yFmt={v => `${round(v, 1)}h`} /></Card>
      <SectionTitle sub="Higher is earlier">Average wake-up time</SectionTitle>
      <Card className="p-4"><LineChart labels={labels} series={[{ name: 'Wake-up', color: '#c99a2e', values: rows.map(r => r.wake) }]} yFmt={v => fmtMin(v)} invert /></Card>
      <SectionTitle sub="Average rounds, and share of days finished before 7 am">Japa</SectionTitle>
      <Card className="p-4 space-y-5">
        <LineChart labels={labels} series={[{ name: 'Average rounds', color: '#1b2a6b', values: rows.map(r => r.rounds) }]} yFmt={v => round(v, 1)} height={130} />
        <LineChart labels={labels} series={[{ name: '5★ days', color: '#c99a2e', values: rows.map(r => r.fiveStarPct) }]} yFmt={v => `${Math.round(v)}%`} height={130} />
      </Card>
      <SectionTitle>Month by month</SectionTitle>
      <Card className="overflow-x-auto">
        <table className="w-full text-[13px] num">
          <thead><tr className="text-left text-xs text-mut border-b border-line"><th className="px-4 py-2.5 font-medium">Month</th><th className="px-3 py-2.5 font-medium">Logged</th><th className="px-3 py-2.5 font-medium">Devotion</th><th className="px-3 py-2.5 font-medium">Lost</th><th className="px-3 py-2.5 font-medium">Wake</th><th className="px-4 py-2.5 font-medium">Top trigger</th></tr></thead>
          <tbody>{[...rows].reverse().map(r => (
            <tr key={r.key} className="border-b border-line last:border-0">
              <td className="px-4 py-2.5 font-medium whitespace-nowrap">{r.label} {r.key.slice(0, 4)}</td><td className="px-3 py-2.5 text-mut">{r.filledDays}/{r.n}</td><td className="px-3 py-2.5 text-good font-medium">{round(r.bhakti, 1)}h</td><td className="px-3 py-2.5 text-bad font-medium">{round(r.waste, 1)}h</td><td className="px-3 py-2.5 whitespace-nowrap">{fmtMin(r.wake)}</td><td className="px-4 py-2.5 whitespace-nowrap text-ink2">{r.topLoss ? r.topLoss.label : '–'}</td>
            </tr>))}
          </tbody>
        </table>
      </Card>
      {insights.length > 0 && <>
        <SectionTitle sub="Every AI review you saved, newest first">Review history</SectionTitle>
        <Card className="divide-y divide-line">{insights.map(r => <InsightItem key={r.id} r={r} />)}</Card>
      </>}
    </>
  )
}

/* -------------------------------- Report -------------------------------- */
function Report({ s, f, cmp, cmpLabel, profile, onOpenDay, month, events }) {
  const [mode, setMode] = useState('bhakti')
  const bl = blocksFor(profile)
  const anchorTag = f.lack.find(x => x.anchor)?.tag || f.lack[0]?.tag || 'general'
  const v = verseFor(anchorTag, s.dates.length + (s.dates[0]?.slice(8) * 1 || 0))
  const topActs = Object.values(s.actMap).map(a => ({ label: a.label, icon: a.icon, value: s.actTotals[a.id] || 0, color: KINDS[a.kind].color })).filter(x => x.value > 0).sort((a, b) => b.value - a.value).slice(0, 8)

  if (!s.filledDays) return <Card className="p-6 mt-3 text-center"><p className="text-sm font-medium">No entries in this period</p><p className="text-[13px] text-mut mt-1">Logged days will appear here.</p></Card>

  return (
    <>
      <Card className="mt-3">
        <div className="flex items-baseline justify-between px-4 pt-4"><span className="text-[13px] font-medium num">{fmtDate(s.dates[0])} – {fmtDate(s.dates[s.dates.length - 1])}</span><span className="text-xs text-mut num">{s.filledDays} of {s.n} days logged</span></div>
        <StatGrid className="mt-2 border-t border-line">
          <Stat label="Devotion per day" raw={s.bhaktiAvg} format={fmtDur} delta={cmp && <Delta v={cmp.bhakti} threshold={5} fmt={fmtDur} />} />
          <Stat label="Time lost per day" raw={s.wasteAvg} format={fmtDur} delta={cmp && <Delta v={cmp.waste} better="down" threshold={5} fmt={fmtDur} />} />
          <Stat label="Average wake-up" value={fmtMin(s.wakeAvg)} delta={cmp && <Delta v={cmp.wake} better="down" threshold={5} fmt={x => `${Math.round(x)} min`} />} />
          <Stat label="Average rounds" raw={s.roundsAvg} format={v => round(v, 1)} sub={`target met ${s.targetHit}d`} delta={cmp && <Delta v={cmp.rounds} threshold={0.2} fmt={x => round(x, 1)} />} />
        </StatGrid>
        {cmp && <div className="text-[11px] text-mut px-4 py-2.5 border-t border-line">Changes compared with {cmpLabel}</div>}
      </Card>

      <SectionTitle>What’s going well</SectionTitle>
      <Card className="divide-y divide-line">{f.good.length ? f.good.map((g, k) => <Finding key={k} x={g} good i={k} />) : <Empty>Keep logging. Strengths will show up here.</Empty>}</Card>

      <SectionTitle>Where to improve</SectionTitle>
      <Card className="divide-y divide-line">{f.lack.length ? f.lack.map((g, k) => <Finding key={k} x={g} i={k} />) : <Empty>No major gaps found. Keep the hunger of the great Vaiṣṇavas.</Empty>}</Card>

      <Card className="p-5 mt-4 bg-[linear-gradient(135deg,#ffffff,#fbf3df)] border-[#ecd9a6]">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-gold">From Śrīla Prabhupāda’s books</div>
        <p className="verse text-[14px] leading-relaxed mt-2 text-shyam">{v.text}</p>
        <p className="text-[15px] leading-relaxed mt-2">{v.gist}</p>
        <a href={v.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-shyam2 hover:underline mt-2">{v.ref}<ArrowUpRight size={14} /></a>
      </Card>

      <SectionTitle sub="Devotion above the line, time lost below">Daily overview</SectionTitle>
      <Card className="p-4"><DailyColumns perDay={s.perDay} /></Card>

      <SectionTitle sub="Each row is a day, each column a block" right={<Segmented value={mode} onChange={setMode} options={[['bhakti', 'Devotion'], ['waste', 'Lost']]} />}>Heatmap</SectionTitle>
      <Card className="p-4"><Heatmap perDay={s.perDay} blocks={bl} mode={mode} onDay={onOpenDay} events={events} /></Card>

      <SectionTitle sub="Average minutes per day">By block</SectionTitle>
      <Card className="p-4"><BlockBars blockAvg={s.blockAvg} anchorI={s.anchor && s.anchor.loss >= 40 ? s.anchor.i : -1} /></Card>

      <SectionTitle sub="Activities marked as lost, plus triggers you logged">Where time was lost</SectionTitle>
      <Card className="p-4">{s.lossSources.length ? <HBars items={s.lossSources.slice(0, 6).map(x => ({ ...x, value: x.min, color: '#e0445a' }))} /> : <Empty>Nothing logged.</Empty>}</Card>

      <SectionTitle>Time allocation</SectionTitle>
      <Card className="p-4">
        <KindBar totals={s.kindTotals} />
        <div className="h-px bg-line my-4" />
        <HBars items={topActs} />
      </Card>

      <SectionTitle sub={`${s.lectures.length} lectures · ${fmtHrs(s.lectureMin)}`}>Lectures heard</SectionTitle>
      <Card className="p-4">
        {s.lectures.length ? <>
          <HBars items={s.speakerList.slice(0, 6).map(x => ({ label: x.name, value: x.count, color: x.name.toLowerCase().includes('prabhup') ? '#c99a2e' : '#1b2a6b' }))} fmt={v => `${v} ${v === 1 ? 'lecture' : 'lectures'}`} />
          {s.lectures.some(l => l.learning) && <>
            <div className="h-px bg-line my-4" />
            <div className="text-[12px] font-semibold text-mut uppercase tracking-wider mb-2">Key learnings</div>
            <ul className="space-y-2">{s.lectures.filter(l => l.learning).slice(-5).reverse().map((l, i) => <li key={i} className="text-[13px] flex gap-2"><Headphones size={14} className="text-faint mt-0.5 shrink-0" /><span><span className="text-ink2">“{l.learning}”</span><span className="text-mut"> · {l.speaker}, {fmtDate(l.date)}</span></span></li>)}</ul>
          </>}
        </> : <Empty>No lectures logged in this period.</Empty>}
      </Card>

      {s.screen.days > 0 && <>
        <SectionTitle sub={`${s.screen.days} days logged · ${fmtDur(s.screen.avg)} a day on average`}>Screen time</SectionTitle>
        <Card className="p-4">
          <LineChart labels={s.perDay.map(p => p.date.slice(8) * 1)} series={[{ name: 'Screen time', color: '#e0445a', values: s.screen.series }]} yFmt={v => fmtDur(v)} height={130} />
          <div className="h-px bg-line my-4" />
          <HBars items={s.screen.apps.slice(0, 6).map(a => ({ label: a.name, value: a.min, color: '#e0445a' }))} />
          {s.screen.devHigh != null && s.screen.devLow != null && <p className="text-[13px] text-ink2 mt-4">Devotion on high-screen days: <b>{fmtDur(s.screen.devHigh)}</b> · on low-screen days: <b>{fmtDur(s.screen.devLow)}</b></p>}
        </Card>
      </>}

      {s.todo.total > 0 && <>
        <SectionTitle sub={`${s.todo.days} days with a to-do list`}>To-dos</SectionTitle>
        <Card className="p-4 flex items-center gap-4">
          <div className="text-[28px] font-semibold num">{Math.round((s.todo.done / s.todo.total) * 100)}%</div>
          <div className="flex-1"><div className="h-2 rounded-full bg-line2 overflow-hidden"><motion.div className="h-full bg-good rounded-full" initial={{ width: 0 }} whileInView={{ width: `${(s.todo.done / s.todo.total) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.8 }} /></div><div className="text-xs text-mut mt-1.5">{s.todo.done} of {s.todo.total} tasks done</div></div>
        </Card>
      </>}

      <SectionTitle sub="Higher is earlier">Sleep rhythm</SectionTitle>
      <Card className="p-4 space-y-4">
        <div><div className="text-xs text-mut mb-1">Wake-up</div><LineChart labels={s.perDay.map(p => p.date.slice(8) * 1)} series={[{ name: 'Wake-up', color: '#c99a2e', values: s.perDay.map(p => p.wake) }]} yFmt={v => fmtMin(v)} invert height={120} /></div>
        <div><div className="text-xs text-mut mb-1">Bedtime</div><LineChart labels={s.perDay.map(p => p.date.slice(8) * 1)} series={[{ name: 'Bedtime', color: '#1b2a6b', values: s.perDay.map(p => p.slept) }]} yFmt={v => fmtMin(v)} invert height={120} /></div>
      </Card>

      <SectionTitle sub="Rounds per day · dots show finish-time rating">Japa</SectionTitle>
      <Card className="p-4">
        <JapaCalendar perDay={s.perDay} target={s.target} />
        {s.japaDays > 0 && <>
          <div className="h-px bg-line my-4" />
          <HBars items={JAPA_QUALITY.map(q => ({ label: q.label, value: s.jqCount[q.id] || 0, color: q.good ? '#0e8a83' : q.bad ? '#e0445a' : '#9aa3b5' })).filter(x => x.value)} fmt={v => `${v} days`} />
        </>}
      </Card>

      <SectionTitle sub="When someone was harsh">Responses</SectionTitle>
      <Card className="grid grid-cols-3 divide-x divide-line text-center">
        {[['Kind', s.vyavhaar.fal, 'text-good'], ['Tolerated', s.vyavhaar.chup, 'text-ink'], ['Retaliated', s.vyavhaar.patthar, 'text-bad']].map(([l, n, c]) => (
          <div key={l} className="py-4"><div className={cx('text-[22px] font-semibold num', c)}>{n}</div><div className="text-xs text-mut mt-0.5">{l}</div></div>
        ))}
      </Card>
    </>
  )
}

function Finding({ x, good, i }) {
  return (
    <motion.div className="p-4 flex gap-3" initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.35, ease }}>
      {good ? <CheckCircle2 size={18} className="text-good shrink-0 mt-px" /> : <AlertTriangle size={18} className="text-gold shrink-0 mt-px" />}
      <div className="min-w-0">
        <div className="text-sm font-medium leading-snug">{x.title}</div>
        {x.detail && <div className="text-[13px] text-mut mt-1 leading-relaxed">{x.detail}</div>}
        {x.next && <div className="text-[13px] mt-2 rounded-lg bg-line2 px-3 py-2 leading-relaxed"><span className="font-medium">Next step: </span><span className="text-ink2">{x.next}</span></div>}
      </div>
    </motion.div>
  )
}

/* ------------------------------- AI review ------------------------------- */
function AiPanel({ st, s, f, label, periodKey, insights, reload, readOnly }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [paste, setPaste] = useState(null)
  const mine = insights.filter(r => r.period === periodKey)
  const earlier = insights.filter(r => r.period !== periodKey)
  if (!s.filledDays && !mine.length) return null
  const prompt = () => claudePrompt(s, f, label, earlier)
  const store = async (text, source, model) => {
    const id = `${periodKey}_${Date.now()}`
    await st.saveInsight(id, { period: periodKey, label, source, model: model || null, text, at: Date.now() })
    await reload()
  }
  const gen = async () => {
    setBusy(true); setErr('')
    try { const r = await generateReview(st, prompt()); await store(r.text, 'gemini', r.model); toast('AI review saved') }
    catch (e) { setErr(e.message) }
    setBusy(false)
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(prompt()); toast('Prompt copied. Paste it into Claude, then paste the answer back here.') }
    catch { setErr('Could not copy automatically. Long-press the text below to copy it.'); setPaste(p => p ?? ''); }
    setPaste(p => p ?? '')
  }
  return (
    <>
      <SectionTitle sub="Saved with your data, and used as context for the next review">AI review</SectionTitle>
      {!readOnly && (
        <Card className="p-4 relative overflow-hidden">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[linear-gradient(135deg,#1b2a6b,#0e8a83)] text-white grid place-items-center shrink-0"><Sparkles size={18} /></div>
            <div className="flex-1 min-w-0">
              <div className="text-[15px] font-semibold">Mentor-style review of {label}</div>
              <p className="text-[13px] text-mut mt-0.5 leading-relaxed">Uses every block, lecture, trigger and reflection in this period{earlier.length ? `, plus your last ${Math.min(2, earlier.length)} saved review${earlier.length > 1 ? 's' : ''}` : ''}.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <Btn onClick={gen} disabled={busy}><Wand2 size={15} />{busy ? 'Thinking…' : 'Free AI review'}</Btn>
            <Btn kind="secondary" onClick={copy}><Copy size={15} />Copy prompt</Btn>
          </div>
          {err && <p className="text-[13px] text-bad mt-3">{err}</p>}
          <AnimatePresence>
            {paste != null && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-4 pt-4 border-t border-line">
                  <a href="https://claude.ai/new" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-shyam2 hover:underline">Open Claude in a new tab<ArrowUpRight size={14} /></a>
                  <div className="text-[13px] font-medium mt-3 mb-2 flex items-center gap-1.5"><ClipboardPaste size={14} />Paste Claude’s answer here to save it</div>
                  <textarea rows={6} className={cx(inputCls, 'h-auto py-2.5 leading-relaxed')} value={paste} onChange={e => setPaste(e.target.value)} placeholder="Paste the full review…" />
                  <div className="flex gap-2 mt-2">
                    <Btn size="sm" disabled={!paste.trim()} onClick={async () => { await store(paste.trim(), 'claude'); setPaste(null); toast('Review saved') }}>Save review</Btn>
                    <Btn size="sm" kind="ghost" onClick={() => setPaste(null)}>Cancel</Btn>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      )}
      {mine.length > 0 && <Card className="mt-2 divide-y divide-line">{mine.map(r => <InsightItem key={r.id} r={r} onDelete={readOnly ? null : async () => { await st.deleteInsight(r.id); reload() }} open />)}</Card>}
    </>
  )
}

function InsightItem({ r, onDelete, open: initial = false }) {
  const [open, setOpen] = useState(initial)
  return (
    <div className="p-4">
      <button className="w-full flex items-center gap-2 text-left" onClick={() => setOpen(o => !o)}>
        <span className={cx('text-[11px] font-semibold rounded-md px-1.5 py-0.5', r.source === 'gemini' ? 'bg-good-soft text-good' : 'bg-gold-soft text-[#9a7420]')}>{r.source === 'gemini' ? 'Free AI' : 'Claude'}</span>
        <span className="text-[13px] font-medium flex-1 truncate">{r.label}</span>
        <span className="text-xs text-mut">{new Date(r.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }}><ChevronDown size={16} className="text-faint" /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="text-[13px] leading-relaxed text-ink2 whitespace-pre-wrap mt-3">{r.text}</div>
            {onDelete && <button className="mt-3 text-[12px] text-mut hover:text-bad inline-flex items-center gap-1" onClick={onDelete}><Trash2 size={12} />Delete</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------ Resolutions ------------------------------ */
function Resolutions({ st, period, periods }) {
  const id = period.running ? null : period.id
  const prev = periods[periods.indexOf(period) + 1]
  const [goals, setGoals] = useState(['', '', ''])
  const [prevGoals, setPrevGoals] = useState(null)
  useEffect(() => {
    let l = true
    setGoals(['', '', '']); setPrevGoals(null)
    if (id) st.getReview(id).then(r => l && r?.goals && setGoals([...r.goals.map(g => g.text), '', '', ''].slice(0, 3)))
    if (prev && !prev.running) st.getReview(prev.id).then(r => l && setPrevGoals(r ? { ...r, id: prev.id } : null))
    return () => { l = false }
  }, [st, id, prev])
  if (!id) return <Card className="p-4 mt-6 text-[13px] text-mut">This fortnight is still in progress. Review it and set resolutions on the next Ekādaśī.</Card>
  const togglePrev = async k => {
    const g = prevGoals.goals.map((x, i) => (i === k ? { ...x, done: !x.done } : x))
    setPrevGoals({ ...prevGoals, goals: g })
    await st.saveReview(prevGoals.id, { ...prevGoals, goals: g })
  }
  const save = async () => {
    const g = goals.map(t => t.trim()).filter(Boolean).map(text => ({ text, done: false }))
    await st.saveReview(id, { start: period.start, end: period.end, goals: g, savedAt: Date.now() })
    toast('Resolutions saved')
  }
  return (
    <>
      {prevGoals?.goals?.length > 0 && (
        <>
          <SectionTitle sub="Did you keep them?">Previous resolutions</SectionTitle>
          <Card className="divide-y divide-line">
            {prevGoals.goals.map((g, k) => (
              <label key={k} className="flex items-center gap-3 px-4 py-3 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-[#0e8a83]" checked={!!g.done} onChange={() => togglePrev(k)} />
                <span className={cx('text-sm', g.done && 'line-through text-mut')}>{g.text}</span>
              </label>
            ))}
          </Card>
        </>
      )}
      <SectionTitle sub="Three small, specific commitments">Resolutions for the next fortnight</SectionTitle>
      <Card className="p-4">
        {goals.map((g, k) => <input key={k} className={cx(inputCls, 'mb-2')} value={g} placeholder={['e.g. Phone stays in another room from 12–4 pm', 'e.g. Finish 16 rounds before 10 am', 'e.g. One Prabhupāda lecture every morning'][k]} onChange={e => setGoals(goals.map((x, i) => (i === k ? e.target.value : x)))} />)}
        <Btn className="w-full mt-1" onClick={save}>Save resolutions</Btn>
      </Card>
    </>
  )
}

function ResolutionsView({ st, uid, period }) {
  const [r, setR] = useState(null)
  useEffect(() => { if (!period.running) st.getReview(period.id, uid).then(setR).catch(() => {}) }, [st, uid, period])
  if (!r?.goals?.length) return null
  return <><SectionTitle>Resolutions</SectionTitle><Card className="divide-y divide-line">{r.goals.map((g, k) => <div key={k} className="px-4 py-3 text-sm flex gap-2"><CheckCircle2 size={16} className={g.done ? 'text-good' : 'text-line'} />{g.text}</div>)}</Card></>
}

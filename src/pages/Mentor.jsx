import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Card, Btn, Empty, PageHeader } from '../components/ui.jsx'
import Analysis from './Analysis.jsx'
import { DEMO } from '../lib/demo.js'

export default function Mentor({ st, user, menteeUid, open, back }) {
  const [list, setList] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { st.listMentees().then(setList).catch(e => { setErr(e.code === 'permission-denied' ? 'Please verify your email first (Settings).' : e.message); setList([]) }) }, [st])
  const mentee = list?.find(m => m.uid === menteeUid)

  if (menteeUid && mentee) return (
    <div>
      <div className="px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]"><Btn kind="ghost" size="sm" onClick={back}><ChevronLeft size={16} />All mentees</Btn></div>
      <Analysis st={st} profile={mentee} uid={mentee.uid} readOnly />
    </div>
  )

  return (
    <div className="pb-28">
      <div className="px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]"><Btn kind="ghost" size="sm" onClick={() => (location.hash = '#/settings')}><ChevronLeft size={16} />Settings</Btn></div>
      <PageHeader eyebrow="Mentor view" title="Your mentees" />
      <div className="px-4">
        <p className="text-[13px] text-mut mb-4 -mt-2">Devotees who enter your email ({user.email}) as their mentor appear here. You can view their logs but not edit them.</p>
        {DEMO && <Card className="p-3 mb-3 text-[13px]">Mentor view is empty in demo mode.</Card>}
        {err && <Card className="p-3 mb-3 text-[13px] text-bad">{err}</Card>}
        {!list ? <Empty>Loading…</Empty> : !list.length ? <Empty>No mentees yet.</Empty> : (
          <Card className="divide-y divide-line">
            {list.map(m => (
              <button key={m.uid} className="w-full text-left px-4 py-3.5 flex items-center gap-3 hover:bg-line2/60" onClick={() => open(m.uid)}>
                <span className="w-9 h-9 rounded-full bg-line2 grid place-items-center text-sm font-semibold text-ink2">{(m.name || '?')[0].toUpperCase()}</span>
                <div className="flex-1 min-w-0"><div className="text-sm font-medium">{m.name || 'Devotee'}</div><div className="text-xs text-mut truncate">{m.email}</div></div>
                <ChevronRight size={16} className="text-faint" />
              </button>
            ))}
          </Card>
        )}
      </div>
    </div>
  )
}

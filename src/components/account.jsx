import { NATIVE } from '../lib/native.js'
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Check, CloudOff, Loader2, Upload, AlertTriangle, Bug, Lightbulb, Heart, Share2, Copy, Sparkles } from 'lucide-react'
import { onSync } from '../lib/store.js'
import { useT, useLang, usePick } from '../lib/i18n.js'
import { APP_VERSION, CHANGES } from '../lib/version.js'
import { Sheet, Btn, cx, toast, inputCls } from './ui.jsx'

const SITE = 'https://bhakti-khata.web.app'

/* ───────── Sync status: a small pill at the top that says Saving / Saved / Offline ───────── */
export function SyncPill() {
  const t = useT()
  const [s, setS] = useState({ pending: 0, online: true })
  const [flash, setFlash] = useState(false)
  const prev = useRef(0)
  useEffect(() => onSync(n => {
    if (prev.current > 0 && n.pending === 0) { setFlash(true); setTimeout(() => setFlash(false), 1600) }
    prev.current = n.pending; setS(n)
  }), [])
  const mode = !s.online ? 'off' : s.pending > 0 ? 'saving' : flash ? 'saved' : null
  return (
    <div className="noprint fixed top-[calc(env(safe-area-inset-top)+0.5rem)] right-3 z-[45] pointer-events-none" aria-live="polite">
      <AnimatePresence>
        {mode && (
          <motion.div key={mode} initial={{ opacity: 0, y: -8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.9 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className={cx('inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[11.5px] font-medium shadow-lg', mode === 'off' ? 'bg-[#fff4df] text-[#8a5a00] ring-1 ring-[#f0d49a]' : 'bg-card text-ink2 ring-1 ring-line')}>
            {mode === 'off' && <><CloudOff size={13} />{t('sync.offline')}</>}
            {mode === 'saving' && <><Loader2 size={13} className="animate-spin" />{t('sync.saving')}</>}
            {mode === 'saved' && <><Check size={13} className="text-good" />{t('sync.saved')}</>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ───────── Restore a downloaded backup ───────── */
export function RestoreSheet({ open, onClose, st }) {
  const t = useT()
  const [b, setB] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) { setB(null); setErr('') } }, [open])
  const pick = async f => {
    setErr(''); setB(null)
    try {
      const j = JSON.parse(await f.text())
      if (!j || typeof j !== 'object' || (!j.days && !j.profile)) throw new Error('shape')
      setB(j)
    } catch { setErr(t('restore.bad')) }
  }
  const go = async () => {
    setBusy(true)
    try { await st.restore(b); toast(t('restore.done', { d: Object.keys(b.days || {}).length })); onClose(); setTimeout(() => location.reload(), 900) }
    catch (e) { setErr(e?.message || String(e)) }
    setBusy(false)
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('restore.title')} subtitle={t('restore.sub')}
      footer={b && <Btn size="lg" className="w-full" disabled={busy} onClick={go}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}{t('restore.go')}</Btn>}>
      <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line p-6 text-center cursor-pointer hover:bg-line2/60">
        <Upload size={22} className="text-mut" />
        <span className="text-[14px] font-medium">{t('restore.pick')}</span>
        <span className="text-[12px] text-mut">bhakti-khata-backup-….json</span>
        <input type="file" accept="application/json,.json" className="sr-only" onChange={e => e.target.files?.[0] && pick(e.target.files[0])} />
      </label>
      {b && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-2xl bg-good-soft p-4 text-[14px]">
          <div className="font-medium">{t('restore.found', { d: Object.keys(b.days || {}).length, r: (b.reviews || []).length, i: (b.insights || []).length, at: b.exportedAt ? new Date(b.exportedAt).toLocaleDateString() : '—' })}</div>
          <p className="text-[13px] text-ink2 mt-1.5">{t('restore.how')}</p>
        </motion.div>
      )}
      {err && <p className="text-[13px] text-bad mt-3">{err}</p>}
    </Sheet>
  )
}

/* ───────── Delete account and every piece of data ───────── */
export function DeleteSheet({ open, onClose, st, onBackup }) {
  const t = useT()
  const [word, setWord] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (open) { setWord(''); setPw(''); setErr('') } }, [open])
  const method = st?.signInMethod?.() || 'password'
  const ready = word.trim().toUpperCase() === 'DELETE' && (method !== 'password' || pw.length >= 6)
  const go = async () => {
    setBusy(true); setErr('')
    try {
      await st.reauth(pw)
      await st.deleteAccount()
      toast(t('del.done'))
      setTimeout(() => location.reload(), 1200)
    } catch (e) {
      const c = e?.code || ''
      setErr(c.includes('wrong-password') || c.includes('invalid-credential') ? 'Incorrect password.' : c.includes('popup') ? t('del.reauth') : e?.message || String(e))
    }
    setBusy(false)
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('del.title')}
      footer={<Btn kind="danger" size="lg" className="w-full" disabled={!ready || busy} onClick={go}>{busy ? <><Loader2 size={16} className="animate-spin" />{t('del.working')}</> : t('del.go')}</Btn>}>
      <div className="flex gap-3 rounded-2xl bg-bad-soft p-4">
        <AlertTriangle size={20} className="text-bad shrink-0 mt-0.5" />
        <p className="text-[14px] text-ink leading-relaxed">{t('del.body')}</p>
      </div>
      <button onClick={onBackup} className="mt-3 text-[14px] font-medium text-shyam2 underline underline-offset-2">{t('del.backupFirst')}</button>
      <label className="block text-[13px] font-medium mt-5 mb-1.5">{t('del.type')}</label>
      <input className={inputCls} value={word} onChange={e => setWord(e.target.value)} placeholder="DELETE" autoCapitalize="characters" />
      {method === 'password' && <>
        <label className="block text-[13px] font-medium mt-4 mb-1.5">{t('del.password')}</label>
        <input type="password" className={inputCls} value={pw} onChange={e => setPw(e.target.value)} autoComplete="current-password" />
      </>}
      {err && <p className="text-[13px] text-bad mt-3">{err}</p>}
    </Sheet>
  )
}

/* ───────── Feedback ───────── */
export function FeedbackSheet({ open, onClose, st }) {
  const t = useT()
  const lang = useLang()
  const [type, setType] = useState('idea')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) { setText(''); setType('idea') } }, [open])
  const send = async () => {
    setBusy(true)
    try {
      await st.sendFeedback({ type, text: text.trim().slice(0, 4000), version: APP_VERSION, lang, route: location.hash.slice(0, 60), ua: navigator.userAgent.slice(0, 160) })
      toast(t('fb.thanks')); onClose()
    } catch (e) { toast(e?.message || String(e)) }
    setBusy(false)
  }
  const types = [['bug', Bug, 'fb.bug', '#e0445a'], ['idea', Lightbulb, 'fb.idea', '#c99a2e'], ['love', Heart, 'fb.love', '#0e8a83']]
  return (
    <Sheet open={open} onClose={onClose} title={t('fb.title')} subtitle={t('fb.sub')}
      footer={<Btn size="lg" className="w-full" disabled={!text.trim() || busy} onClick={send}>{busy && <Loader2 size={16} className="animate-spin" />}{t('common.send')}</Btn>}>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {types.map(([id, I, k, c]) => (
          <motion.button key={id} whileTap={{ scale: 0.96 }} onClick={() => setType(id)} className={cx('rounded-2xl border-2 p-3 text-center transition-colors', type === id ? 'border-current' : 'border-line')} style={type === id ? { color: c, background: c + '12' } : undefined}>
            <I size={20} className="mx-auto" /><div className="text-[12px] font-medium mt-1.5 text-ink">{t(k)}</div>
          </motion.button>
        ))}
      </div>
      <textarea className={cx(inputCls, 'h-36 py-3 resize-none')} value={text} onChange={e => setText(e.target.value)} placeholder={t('fb.placeholder')} />
    </Sheet>
  )
}

/* ───────── Share the app ───────── */
export async function shareApp(t, name) {
  const text = `${t('share.text')}\n${SITE}`
  // a card with a verse of Śrīla Prabhupāda, the logo and the link; text-only where pictures cannot be shared
  try {
    const { shareCardBlob, shareImage } = await import('../lib/cards.js')
    const { blob } = await shareCardBlob({ name })
    const file = new File([blob], 'bhakti-khata.png', { type: 'image/png' })
    if (NATIVE || navigator.canShare?.({ files: [file] })) { await shareImage(blob, 'bhakti-khata.png', text); return }
  } catch (e) { if (e?.name === 'AbortError') return }
  try { if (navigator.share) { await navigator.share({ title: 'Bhakti Khata', text: t('share.text'), url: SITE }); return } } catch (e) { if (e?.name === 'AbortError') return }
  try { await navigator.clipboard.writeText(text); toast(t('share.copied')) } catch {}
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
}
export function ShareButtons() {
  const t = useT()
  return (
    <div className="grid grid-cols-2 gap-2">
      <Btn kind="secondary" onClick={() => shareApp(t)}><Share2 size={15} />{t('set.share')}</Btn>
      <Btn kind="secondary" onClick={async () => { try { await navigator.clipboard.writeText(SITE); toast(t('share.copied')) } catch {} }}><Copy size={15} />{SITE.replace('https://', '')}</Btn>
    </div>
  )
}

/* ───────── What's new (shown once after an update) ───────── */
export function WhatsNewSheet({ open, onClose }) {
  const t = useT()
  const pick = usePick()
  return (
    <Sheet open={open} onClose={onClose} title={t('new.title')} subtitle={`Bhakti Khata ${APP_VERSION}`}
      footer={<Btn size="lg" className="w-full" onClick={onClose}>{t('new.ok')}</Btn>}>
      <ul className="space-y-3">
        {CHANGES.map((c, i) => (
          <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.07 }} className="flex gap-3">
            <span className="w-8 h-8 rounded-xl bg-gold-soft text-gold grid place-items-center shrink-0"><Sparkles size={15} /></span>
            <span className="text-[14px] leading-relaxed pt-1">{pick(c)}</span>
          </motion.li>
        ))}
      </ul>
    </Sheet>
  )
}

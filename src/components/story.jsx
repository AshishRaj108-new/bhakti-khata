import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { Loader2, Play, Share2, Volume2, VolumeX, X } from 'lucide-react'
import { useBackClose, useScrollLock, toast, cx } from './ui.jsx'
import { usePick, useLang } from '../lib/i18n.js'
import { monthDates, prevMonth } from '../lib/analysis.js'
import { logicalNow, parseIso } from '../lib/time.js'
import { buildStory, pageBlob, storyReady, W, H } from '../lib/story.js'
import { shareImage, SITE } from '../lib/cards.js'
import { playSong, songOn } from '../lib/song.js'

const OPENING = 1500, STAY = 6500 // milliseconds

/** A month as a story: tap right or left, hold to pause, and share any page as a picture. */
export function StoryView({ open, onClose, st, profile, month }) {
  useScrollLock(open)
  useBackClose(open, onClose)
  return createPortal(
    <AnimatePresence>
      {open && <motion.div key="story" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[60] bg-black" role="dialog" aria-modal="true" aria-label="Story"><Player {...{ onClose, st, profile, month }} /></motion.div>}
    </AnimatePresence>, document.body)
}

function Player({ onClose, st, profile, month }) {
  const pick = usePick(), lang = useLang(), still = useReducedMotion()
  const [story, setStory] = useState(null)
  const [i, setI] = useState(0)
  const [busy, setBusy] = useState(false)
  const [sound, setSound] = useState(songOn)
  const song = useRef(null)
  const canvas = useRef(null), bar = useRef(null)
  const run = useRef({ held: false, busy: false }); run.current.busy = busy

  useEffect(() => {
    let live = true
    const today = logicalNow(profile).date, dates = monthDates(month, today)
    Promise.all([st.listDays(prevMonth(month) + '-01', dates[dates.length - 1]), storyReady(lang === 'hi' ? 'भक्ति' : '')])
      .then(([days]) => live && setStory(buildStory(days || {}, month, profile, today, pick, lang)))
      .catch(e => { if (live) { toast(String(e?.message || e)); onClose() } })
    return () => { live = false }
  }, [month]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const s = song.current = playSong(); return () => s.stop() }, [])

  const n = story?.pages.length || 0, page = story?.pages[i]
  const go = useCallback(d => setI(x => Math.min(n - 1, Math.max(0, x + d))), [n])

  // one clock for the page's opening and for the bar above it; it stands still while the page is held or being shared
  useEffect(() => {
    if (!page) return
    const c = canvas.current.getContext('2d')
    let raf, last = null, at = 0, drawn = -1
    const step = now => {
      if (last != null && !run.current.held && !run.current.busy) at += Math.min(100, now - last)
      last = now
      const t = still ? 1 : Math.min(1, at / OPENING)
      if (t !== drawn) { page.draw(c, t); drawn = t }
      const f = Math.min(1, at / STAY)
      if (bar.current) bar.current.style.transform = `scaleX(${f})`
      if (f >= 1) { if (i < n - 1) setI(i + 1); return } // the last page stays
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [page, i, n, still])

  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [go, onClose])

  const press = useRef(null)
  const down = e => { song.current?.wake(); press.current = { x: e.clientX, y: e.clientY, at: Date.now() }; run.current.held = true }
  const cancel = () => { press.current = null; run.current.held = false }
  const up = e => {
    const p = press.current; cancel(); if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    if (dy > 110 && dy > Math.abs(dx)) return onClose()
    if (Math.abs(dx) > 50) return go(dx < 0 ? 1 : -1)
    if (Date.now() - p.at > 350) return // it was held to read, not tapped
    const r = e.currentTarget.getBoundingClientRect()
    go(e.clientX - r.left < r.width * 0.32 ? -1 : 1)
  }
  const share = async () => {
    setBusy(true)
    try {
      const res = await shareImage(await pageBlob(page), `bhakti-khata-${month}-${page.id}.png`, `${pick({ en: 'My month in sādhana', hi: 'मेरा साधना का महीना', hg: 'Mera sādhana ka mahina' })} · ${story.name}\n${SITE}`)
      if (res === 'saved') toast(pick({ en: 'Picture saved to your downloads', hi: 'तस्वीर डाउनलोड में सेव हो गई', hg: 'Photo downloads mein save ho gayi' }))
    } catch (e) { toast(String(e?.message || e)) }
    setBusy(false)
  }

  return (
    <div className="h-full flex flex-col items-center pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="flex-1 min-h-0 w-full grid place-items-center">
        {!page ? <Loader2 className="animate-spin text-white/70" /> : (
          <div className="relative rounded-2xl overflow-hidden select-none touch-none" style={{ aspectRatio: `${W} / ${H}`, height: `min(100%, calc(100vw * ${H / W}))` }}
            onPointerDown={down} onPointerUp={up} onPointerCancel={cancel} onContextMenu={e => e.preventDefault()}>
            <canvas ref={canvas} width={W} height={H} role="img" aria-label={page.say} className="w-full h-full block" />
            <div className="absolute inset-x-3 top-3 flex gap-1 pointer-events-none">
              {story.pages.map((p, k) => <span key={p.id} className="flex-1 h-[3px] rounded-full bg-white/30 overflow-hidden"><span ref={k === i ? bar : null} className="block h-full bg-white origin-left" style={{ transform: `scaleX(${k < i ? 1 : 0})` }} /></span>)}
            </div>
            <button onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()} onClick={() => { song.current?.set(!sound); setSound(!sound) }} aria-pressed={sound} aria-label={pick({ en: 'Music', hi: 'संगीत', hg: 'Music' })}
              className="absolute right-14 top-6 w-11 h-11 grid place-items-center text-white/90">{sound ? <Volume2 size={22} /> : <VolumeX size={22} />}</button>
            <button onPointerDown={e => e.stopPropagation()} onPointerUp={e => e.stopPropagation()} onClick={onClose} aria-label="Close" className="absolute right-2 top-6 w-11 h-11 grid place-items-center text-white/90"><X size={24} /></button>
          </div>
        )}
      </div>
      <div className="h-[72px] w-full max-w-lg px-4 grid place-items-center">
        {page && (page.own
          ? <span className="text-[13px] text-white/60">{i < n - 1 ? pick({ en: 'Tap for the next page', hi: 'आगे के लिए टैप करें', hg: 'Aage ke liye tap karo' }) : ''}</span>
          : <button onClick={share} disabled={busy} className="h-12 w-full rounded-2xl bg-white text-[#141a33] text-[15px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
              {busy ? <Loader2 size={17} className="animate-spin" /> : <Share2 size={17} />}{pick({ en: 'Share this page', hi: 'यह पेज शेयर करें', hg: 'Yeh page share karo' })}</button>)}
      </div>
    </div>
  )
}

/** The way in: a slim banner in the month's analysis. */
export function StoryBanner({ month, onClick, className }) {
  const pick = usePick(), lang = useLang()
  const name = parseIso(month + '-01').toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-GB', { month: 'long' })
  return (
    <motion.button whileTap={{ scale: 0.985 }} onClick={onClick} className={cx('w-full flex items-center gap-3 rounded-2xl p-3.5 text-left text-white bg-[linear-gradient(120deg,#3a52b8,#1b2a6b_60%,#0b6f6c)] shadow-lg', className)}>
      <span className="w-10 h-10 rounded-full bg-white/15 grid place-items-center shrink-0"><Play size={18} fill="currentColor" /></span>
      <span className="flex-1 min-w-0"><span className="block text-[15px] font-semibold">{pick({ en: `Your ${name} story`, hi: `${name} की आपकी स्टोरी`, hg: `Aapki ${name} ki story` })}</span>
        <span className="block text-[12.5px] text-white/75">{pick({ en: 'The month in a few pages. Share the ones you like.', hi: 'पूरा महीना कुछ पेजों में। जो पसंद आए शेयर करें।', hg: 'Poora mahina kuch pages mein. Jo pasand aaye share karo.' })}</span></span>
    </motion.button>
  )
}

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Download, X } from 'lucide-react'
import { NATIVE, onNativeTaps, nativeOpened, nativeInfo, setReminders, askNotifications, newerBuild, APK_URL } from '../lib/native.js'
import { planReminders } from '../lib/reminders.js'
import { autoScreenTime } from '../lib/screentime.js'
import { logicalNow } from '../lib/time.js'
import { usePick } from '../lib/i18n.js'

/** What the Android app does besides the website: reminders on the phone, screen time, and news of an update. */
export function NativeExtras({ st, profile, lang, saves, onOpen, onSaved }) {
  const pick = usePick()
  const [update, setUpdate] = useState(false)
  const live = useRef({}); live.current = { profile, lang }
  const remind = async () => {
    const { profile: p, lang: l } = live.current
    const on = localStorage.getItem('bk-remind') !== '0'
    const day = on ? await st.getDay(logicalNow(p).date).catch(() => null) : null
    await setReminders(on ? planReminders(p, day, l) : [])
  }
  const key = JSON.stringify([lang, saves, profile.wake, profile.bed, profile.ekadashi])
  useEffect(() => { if (NATIVE) remind().catch(console.error) }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!NATIVE) return
    if (!localStorage.getItem('bk-asked-notes')) { localStorage.setItem('bk-asked-notes', '1'); askNotifications().catch(() => {}) }
    newerBuild().then(setUpdate).catch(() => {})
    const v = () => {
      remind().catch(console.error) // on leaving too: blocks filled just now need no reminder
      if (document.visibilityState === 'visible') autoScreenTime(st).then(n => n && onSaved()).catch(console.error)
    }
    document.addEventListener('visibilitychange', v); addEventListener('bk-remind', v); v()
    const off = onNativeTaps(() => nativeOpened().then(r => r && onOpen(r)).catch(() => {}))
    return () => { document.removeEventListener('visibilitychange', v); removeEventListener('bk-remind', v); off() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <AnimatePresence>
      {update && (
        <motion.div initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }} className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.5rem)] z-50 max-w-lg mx-auto rounded-2xl bg-ink text-white shadow-2xl p-3 flex items-center gap-3">
          <Download size={18} className="shrink-0" />
          <div className="flex-1 text-[13px]">{pick({ en: 'A new version of the app is ready', hi: 'ऐप का नया संस्करण तैयार है', hg: 'App ka naya version aa gaya hai' })}</div>
          <a href={APK_URL} target="_blank" rel="noreferrer" onClick={() => setUpdate(false)} className="h-8 px-3 rounded-lg bg-white text-ink text-[13px] font-semibold inline-flex items-center">{pick({ en: 'Update', hi: 'अपडेट', hg: 'Update' })}</a>
          <button aria-label="Close" onClick={() => setUpdate(false)} className="w-8 h-8 grid place-items-center text-white/70"><X size={16} /></button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Notification and screen-time access, read again whenever the person comes back from the phone's settings. */
export function useNativeInfo() {
  const [info, setInfo] = useState(null)
  useEffect(() => {
    if (!NATIVE) return
    const f = () => document.visibilityState === 'visible' && nativeInfo().then(setInfo).catch(() => {})
    f(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f)
  }, [])
  return info
}

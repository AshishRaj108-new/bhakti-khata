import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Clock, CloudUpload, Download, Eye, LayoutGrid, Lock, X } from 'lucide-react'
import { NATIVE, onNativeTaps, nativeOpened, nativeInfo, setReminders, askNotifications, newerBuild, openPhoneSettings, addWidget, addTile, APK_URL } from '../lib/native.js'
import { planReminders } from '../lib/reminders.js'
import { autoScreenTime, screenOk, setScreenOk } from '../lib/screentime.js'
import { logicalNow } from '../lib/time.js'
import { usePick } from '../lib/i18n.js'
import { Sheet, Btn, toast } from './ui.jsx'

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
    document.addEventListener('visibilitychange', v); addEventListener('bk-remind', v); addEventListener('bk-screen', v); v()
    const off = onNativeTaps(() => nativeOpened().then(r => r && onOpen(r)).catch(() => {}))
    return () => { document.removeEventListener('visibilitychange', v); removeEventListener('bk-remind', v); removeEventListener('bk-screen', v); off() }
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

/** Notification and screen-time access, read again whenever the person comes back from the phone's settings.
 *  `screen`: allowed in the phone and agreed to in the app. */
export function useNativeInfo() {
  const [info, setInfo] = useState(null)
  useEffect(() => {
    if (!NATIVE) return
    const f = () => document.visibilityState === 'visible' && nativeInfo().then(i => setInfo({ ...i, screen: i.usage && screenOk() })).catch(() => {})
    f(); document.addEventListener('visibilitychange', f); addEventListener('bk-screen', f)
    return () => { document.removeEventListener('visibilitychange', f); removeEventListener('bk-screen', f) }
  }, [])
  return info
}

/** Android 13 and later ask the person themselves; on earlier phones the button is placed by hand. */
export async function placeTile(which, pick) {
  const r = await addTile(which).catch(() => 'manual')
  if (r === 'added') toast(pick({ en: 'Button added to the panel', hi: 'बटन पैनल में लग गया', hg: 'Button panel mein lag gaya' }))
  if (r === 'already') toast(pick({ en: 'It is already in the panel', hi: 'यह पहले से पैनल में है', hg: 'Yeh pehle se panel mein hai' }))
  if (r === 'manual') toast(pick({ en: 'Pull the panel down fully, tap the pencil (Edit), and drag the Bhakti Khata button up', hi: 'पैनल पूरा नीचे खींचें, पेंसिल (Edit) दबाएँ, और Bhakti Khata का बटन ऊपर खींच लें', hg: 'Panel poora neeche kheencho, pencil (Edit) dabao, aur Bhakti Khata ka button upar kheench lo' }))
}

const TOOLS_OFF = 'bk-tools-off'
/** On Today until the first widget is placed or it is closed: what this app can do without being opened. */
export function PhoneTools() {
  const pick = usePick(), info = useNativeInfo()
  const [off, setOff] = useState(() => !!localStorage.getItem(TOOLS_OFF))
  if (!NATIVE || off || !info || info.widgets !== 0) return null
  const close = () => { localStorage.setItem(TOOLS_OFF, '1'); setOff(true) }
  const byHand = pick({ en: 'Hold an empty place on the home screen → Widgets → Bhakti Khata', hi: 'होम स्क्रीन की खाली जगह दबाए रखें → Widgets → Bhakti Khata', hg: 'Home screen ki khaali jagah dabaye rakho → Widgets → Bhakti Khata' })
  return (
    <div data-tour="tools" className="mt-3 rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start gap-3">
        <LayoutGrid size={19} className="text-shyam shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <div className="text-[15px] font-semibold">{pick({ en: 'Start a timer without opening the app', hi: 'ऐप खोले बिना टाइमर चलाएँ', hg: 'App khole bina timer chalao' })}</div>
          <p className="text-[13px] text-ink2 mt-0.5 leading-relaxed">{pick({ en: 'From your home screen or the quick settings panel. The running time stays in your notifications.', hi: 'होम स्क्रीन या क्विक सेटिंग पैनल से। चलता हुआ समय नोटिफ़िकेशन में दिखता रहता है।', hg: 'Home screen ya quick settings panel se. Chalta hua time notification mein dikhta rehta hai.' })}</p>
        </div>
        <button aria-label="Close" onClick={close} className="w-8 h-8 -mt-1.5 -mr-1.5 grid place-items-center text-mut"><X size={16} /></button>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <Btn className="!px-2" onClick={() => addWidget('now').then(ok => ok === false && toast(byHand)).catch(() => toast(byHand))}>{pick({ en: 'Add widget', hi: 'विजेट लगाएँ', hg: 'Widget lagao' })}</Btn>
        <Btn kind="secondary" className="!px-2" onClick={() => placeTile('now', pick)}>{pick({ en: 'Panel button', hi: 'पैनल बटन', hg: 'Panel button' })}</Btn>
      </div>
    </div>
  )
}

/** Says what is read, where it goes and how to stop it, before the phone's permission page is opened. */
export function ScreenConsent({ open, onClose, info }) {
  const pick = usePick()
  const on = !!info?.screen
  const phone = () => openPhoneSettings('usage').catch(e => toast(e?.message || String(e)))
  const yes = () => { setScreenOk(true); onClose(); if (!info?.usage) phone() }
  const stop = () => { setScreenOk(false); onClose(); toast(pick({ en: 'Stopped. Days already saved stay.', hi: 'बंद हो गया। पहले के दिन सेव रहेंगे।', hg: 'Band ho gaya. Pehle ke din save rahenge.' })) }
  const rows = [
    [Clock, { en: 'What is read', hi: 'क्या पढ़ा जाएगा', hg: 'Kya padhega' }, { en: 'Which app was open and for how long, today and yesterday, or on a day you choose yourself.', hi: 'कौन-सा ऐप कितनी देर खुला रहा: आज और कल का, या जो दिन आप खुद चुनें।', hg: 'Kaunsi app kitni der khuli rahi: aaj aur kal ka, ya jo din aap khud chuno.' }],
    [Lock, { en: 'What is not read', hi: 'क्या नहीं पढ़ा जाएगा', hg: 'Kya nahi padhega' }, { en: 'Nothing inside any app: no messages, photos, passwords or what you watched.', hi: 'किसी ऐप के अंदर का कुछ नहीं: न मैसेज, न फ़ोटो, न पासवर्ड, न यह कि आपने क्या देखा।', hg: 'Kisi app ke andar ka kuch nahi: na message, na photo, na password, na yeh ki aapne kya dekha.' }],
    [CloudUpload, { en: 'Where it is saved', hi: 'कहाँ सेव होगा', hg: 'Kahan save hoga' }, { en: 'In your own Bhakti Khata account, on the internet: the day’s total and up to eight apps with their minutes.', hi: 'इंटरनेट पर आपके अपने भक्ति खाता अकाउंट में: दिन का कुल समय और ज़्यादा से ज़्यादा आठ ऐप के मिनट।', hg: 'Internet par aapke apne Bhakti Khata account mein: din ka total aur zyada se zyada 8 apps ke minute.' }],
    [Eye, { en: 'Who sees it', hi: 'कौन देखेगा', hg: 'Kaun dekhega' }, { en: 'You, and your mentor if you added one. If you press AI review, the average and top apps are sent to the AI. We never use it for ads.', hi: 'आप, और आपके मेंटर अगर आपने जोड़े हों। AI रिव्यू दबाने पर औसत और मुख्य ऐप AI को भेजे जाते हैं। हम इसे विज्ञापन के लिए कभी इस्तेमाल नहीं करते।', hg: 'Aap, aur aapke mentor agar aapne jode hon. AI review dabane par average aur top apps AI ko jaate hain. Hum ise ads ke liye kabhi use nahi karte.' }],
  ]
  return (
    <Sheet open={open} onClose={onClose} title={pick({ en: 'Screen time by itself', hi: 'स्क्रीन टाइम अपने आप', hg: 'Screen time apne aap' })}
      subtitle={on ? pick({ en: 'It is on', hi: 'अभी चालू है', hg: 'Abhi chalu hai' }) : pick({ en: 'Read this first, then decide', hi: 'पहले यह पढ़ लें, फिर तय करें', hg: 'Pehle yeh padh lo, phir tay karo' })}
      footer={on
        ? <div className="grid grid-cols-2 gap-2.5"><Btn kind="secondary" size="lg" onClick={stop}>{pick({ en: 'Turn off', hi: 'बंद करें', hg: 'Band karo' })}</Btn><Btn size="lg" onClick={onClose}>{pick({ en: 'Keep on', hi: 'चालू रखें', hg: 'Chalne do' })}</Btn></div>
        : <div className="grid grid-cols-2 gap-2.5"><Btn kind="secondary" size="lg" onClick={onClose}>{pick({ en: 'Not now', hi: 'अभी नहीं', hg: 'Abhi nahi' })}</Btn><Btn size="lg" onClick={yes}>{pick({ en: 'Yes, allow', hi: 'हाँ, चालू करें', hg: 'Haan, chalu karo' })}</Btn></div>}>
      <div className="space-y-4">
        {rows.map(([I, head, text]) => (
          <div key={head.en} className="flex gap-3">
            <span className="w-9 h-9 rounded-xl grid place-items-center bg-line2 text-shyam shrink-0"><I size={17} /></span>
            <div><div className="text-[14.5px] font-semibold">{pick(head)}</div><p className="text-[13px] text-ink2 mt-0.5 leading-relaxed">{pick(text)}</p></div>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-2xl bg-line2 p-3.5 text-[13px] text-ink2 leading-relaxed">
        <b>{pick({ en: 'To stop it: ', hi: 'बंद कैसे करें: ', hg: 'Band kaise karein: ' })}</b>{pick({ en: 'come back here any time (Profile → Reminders → Screen time by itself) and press Turn off, or switch off Usage access in the phone’s settings. The rest of the app works the same without it.', hi: 'कभी भी यहीं आकर (प्रोफ़ाइल → रिमाइंडर → स्क्रीन टाइम अपने आप) “बंद करें” दबाएँ, या फ़ोन की सेटिंग में Usage access बंद कर दें। इसके बिना भी बाकी ऐप वैसे ही चलेगा।', hg: 'kabhi bhi yahin aakar (Profile → Reminders → Screen time apne aap) “Band karo” dabao, ya phone ki settings mein Usage access band kar do. Iske bina bhi baaki app waise hi chalegi.' })}
      </div>
      {on
        ? <button onClick={phone} className="mt-3 text-[13px] font-medium text-shyam">{pick({ en: 'Open the phone’s Usage access page', hi: 'फ़ोन का Usage access पेज खोलें', hg: 'Phone ka Usage access page kholo' })}</button>
        : !info?.usage && <p className="mt-3 text-[12.5px] text-mut">{pick({ en: 'After Yes, the phone’s settings open: allow “Bhakti Khata” there. If the switch is grey: App info → ⋮ → Allow restricted settings.', hi: '“हाँ” के बाद फ़ोन की सेटिंग खुलेगी: वहाँ “Bhakti Khata” चालू करें। स्विच न दबे तो: App info → ⋮ → Allow restricted settings।', hg: '“Haan” ke baad phone ki settings khulegi: wahan “Bhakti Khata” on karo. Switch na dabe toh: App info → ⋮ → Allow restricted settings.' })}</p>}
    </Sheet>
  )
}

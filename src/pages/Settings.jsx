import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Upload, Sun, MoonStar, Smartphone, PlayCircle, Compass, LifeBuoy, MessageSquareHeart, Check, Crop, Bell, CalendarDays, Quote, UserCheck, Download, LogOut, X, ImagePlus, ChevronRight, MapPin, LocateFixed, Tag, RotateCcw, Trash2, KeyRound, Sparkles } from 'lucide-react'
import { Card, Btn, Field, inputCls, toast, SectionTitle, cx, PageHeader, Segmented } from '../components/ui.jsx'
import { Photo } from '../components/Photo.jsx'
import { Cropper } from '../components/Cropper.jsx'
import { enableNotifications, disableNotifications, testNotification, isIOS, isStandalone } from '../lib/notify.js'
import { blocksFor, fmtDate, logicalNow } from '../lib/time.js'
import { CITIES, DEFAULT_LOC } from '../lib/vcal.js'
import { KINDS, DEFAULT_ACTIVITIES, TAG_COLORS, activitiesFor, buzz } from '../lib/catalog.js'
import { aiAvailable } from '../lib/ai.js'
import { DEMO, PICKED_DEMO, leaveDemo } from '../lib/demo.js'
import { useT, LANGS } from '../lib/i18n.js'
import { RestoreSheet, DeleteSheet, FeedbackSheet, ShareButtons } from '../components/account.jsx'
import { APP_VERSION } from '../lib/version.js'

export default function Settings({ st, user, profile, saveProfile, photo, setPhoto, avatar, setAvatar, goMentor, lang, setLang, theme, setTheme, onHelp, onGuide, onSpot, onNews }) {
  const t = useT()
  const [sheet, setSheet] = useState(null)
  const [p, setP] = useState(profile)
  const [ekInput, setEkInput] = useState('')
  const [bulk, setBulk] = useState('')
  const [busy, setBusy] = useState(false)
  const [nmsg, setNmsg] = useState('')
  const [q, setQ] = useState({ text: '', source: '' })
  const [newTag, setNewTag] = useState({ label: '', kind: 'bhakti' })
  const [colorFor, setColorFor] = useState(null)
  useEffect(() => setP(profile), [profile])
  const set = (k, v) => setP(x => ({ ...x, [k]: v }))
  const today = logicalNow(profile).date
  const loc = profile.location || DEFAULT_LOC
  const manual = profile.ekadashiManual || []

  const saveBasics = () => saveProfile({ name: p.name, wake: p.wake, bed: p.bed, roundsTarget: Number(p.roundsTarget) || 16 }).then(() => toast('Saved'))
  const addEk = list => saveProfile({ ekadashiManual: [...new Set([...manual, ...list])].filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort() })
  const parseBulk = () => {
    const found = [...bulk.matchAll(/(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})[./-](\d{1,2})[./-](\d{4})/g)].map(m => m[1] ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : `${m[6]}-${m[5].padStart(2, '0')}-${m[4].padStart(2, '0')}`)
    if (!found.length) return toast('No dates found. Use 2027-01-14 or 14/01/2027')
    addEk(found); setBulk(''); toast(`${found.length} dates added`)
  }
  const [crop, setCrop] = useState(null) // { which, setter, file }
  const upload = (which, setter) => e => {
    const f = e.target.files?.[0]; if (!f) return
    setCrop({ which, setter, file: f })
    e.target.value = ''
  }
  const finishCrop = async url => {
    const c = crop; setCrop(null)
    try { c.setter(url); await st.savePhoto(url, c.which); toast('Photo updated') } catch { toast('Could not save this image') }
  }
  const notifOn = async () => {
    setBusy(true); setNmsg('')
    try { const r = await enableNotifications(st, profile); setNmsg(r.msg); if (r.ok) saveProfile({ notify: true, snoozeKey: r.snoozeKey }) }
    catch (e) { console.error(e); setNmsg('Something went wrong: ' + (e.message || e)) }
    setBusy(false)
  }
  const gps = () => {
    if (!navigator.geolocation) return toast('Location is not available on this device')
    navigator.geolocation.getCurrentPosition(pos => {
      const l = { name: 'My location', lat: Math.round(pos.coords.latitude * 1e4) / 1e4, lon: Math.round(pos.coords.longitude * 1e4) / 1e4, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }
      saveProfile({ location: l }).then(() => toast('Location updated'))
    }, () => toast('Location permission was denied'), { timeout: 10000 })
  }
  const exportData = async () => {
    const days = await st.allDays(); const reviews = await st.listReviews(); const insights = await st.listInsights()
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), profile, days, reviews, insights }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bhakti-khata-${today}.json`; a.click()
  }
  const custom = (profile.customActs || []).filter(a => !a.archived)
  const hidden = (profile.hiddenActs || []).map(id => DEFAULT_ACTIVITIES.find(a => a.id === id)).filter(Boolean)
  const bl = blocksFor(p)
  const upcoming = (profile.ekadashi || []).filter(d => d >= today)

  return (
    <div className="pb-28">
      <PageHeader eyebrow="Settings" title={t('nav.profile')} />
      <div className="px-4">
        {DEMO && <Card className="p-3 mb-3 text-[13px] text-ink2 bg-gold-soft border-[#ecd9a6]"><b>Demo mode.</b> Data is stored only in this browser. With the full setup you sign in with Google or email, and everything is saved to your account.</Card>}

        <Card className="p-5 bg-[radial-gradient(120%_120%_at_0%_0%,#2b3f97,#1b2a6b_55%,#0f1847)] border-0 text-white">
          <div className="grid grid-cols-2 gap-4">
            {[['photo', 'Śrīla Prabhupāda', photo, setPhoto, 'Shown on your home screen'], ['avatar', 'Your photo', avatar, setAvatar, 'Your profile picture']].map(([which, label, src, setter, hint]) => (
              <div key={which} className="text-center">
                <Photo src={src} kind={which === 'avatar' ? 'user' : 'p'} size="w-20 h-20 mx-auto" label={label} onClick={() => document.getElementById('up-' + which).click()} />
                <div className="text-[13px] font-medium mt-2">{label}</div>
                <div className="text-[11px] text-white/60">{hint}</div>
                <div className="flex justify-center gap-1 mt-2">
                  <Btn kind="light" size="sm" onClick={() => document.getElementById('up-' + which).click()}><ImagePlus size={13} />{src ? 'Change' : 'Upload'}</Btn>
                  {src && <Btn kind="light" size="sm" aria-label="Adjust" onClick={() => setCrop({ which, setter, file: src })}><Crop size={13} /></Btn>}
                  {src && <Btn kind="light" size="sm" aria-label="Remove" onClick={async () => { setter(null); await st.savePhoto(null, which) }}><X size={13} /></Btn>}
                </div>
                <input id={'up-' + which} type="file" accept="image/*" className="hidden" onChange={upload(which, setter)} />
              </div>
            ))}
          </div>
          <p className="text-[11px] text-white/55 mt-4 text-center">Use photos you have the right to use. Śrīla Prabhupāda’s photographs are © The Bhaktivedanta Book Trust.</p>
        </Card>

        <SectionTitle sub={t('set.languageSub')}>{t('set.language')}</SectionTitle>
        <Card className="p-2 grid grid-cols-3 gap-1.5">
          {LANGS.map(([id, label, note]) => (
            <button key={id} onClick={() => setLang(id)} aria-pressed={lang === id}
              className={cx('rounded-xl px-2 py-3 text-center transition-colors', lang === id ? 'bg-shyam text-white shadow-sm' : 'hover:bg-line2')}>
              <div className="text-[15px] font-semibold">{label}</div>
              <div className={cx('text-[11px] mt-0.5', lang === id ? 'text-white/70' : 'text-mut')}>{note}</div>
            </button>
          ))}
        </Card>

        <SectionTitle sub={t('set.themeSub')}>{t('set.theme')}</SectionTitle>
        <Card className="p-2 grid grid-cols-3 gap-1.5">
          {[['system', Smartphone, 'set.theme.system'], ['light', Sun, 'set.theme.light'], ['dark', MoonStar, 'set.theme.dark']].map(([id, I, k]) => (
            <button key={id} onClick={() => setTheme(id)} aria-pressed={theme === id}
              className={cx('rounded-xl py-3 flex flex-col items-center gap-1.5 text-[13px] font-medium transition-colors', theme === id ? 'bg-shyam text-white shadow-sm' : 'hover:bg-line2 text-ink2')}>
              <I size={18} />{t(k)}
            </button>
          ))}
        </Card>

        <SectionTitle sub={t('set.helpSub')}>{t('set.help')}</SectionTitle>
        <Card className="divide-y divide-line overflow-hidden">
          {[[PlayCircle, 'set.tour', onGuide], [Compass, 'set.spot', onSpot], [LifeBuoy, 'set.faq', onHelp], [Sparkles, 'set.whatsNew', onNews]].map(([I, k, fn]) => (
            <button key={k} onClick={fn} className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-line2/60 transition-colors">
              <span className="w-9 h-9 rounded-xl bg-[#e9edfb] dark:bg-white/10 text-shyam2 grid place-items-center"><I size={17} /></span>
              <span className="flex-1 text-[14px] font-medium">{t(k)}</span><ChevronRight size={16} className="text-faint" />
            </button>
          ))}
        </Card>

        <SectionTitle>{t('set.schedule')}</SectionTitle>
        <Card className="p-4">
          <Field label="Name"><input className={inputCls} value={p.name || ''} onChange={e => set('name', e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Wake-up time"><input type="time" className={inputCls} value={p.wake || '04:00'} onChange={e => set('wake', e.target.value)} /></Field>
            <Field label="Bedtime"><input type="time" className={inputCls} value={p.bed || '21:30'} onChange={e => set('bed', e.target.value)} /></Field>
          </div>
          <Field label="Daily round target"><input type="number" min="1" inputMode="numeric" className={inputCls} value={p.roundsTarget || 16} onChange={e => set('roundsTarget', e.target.value)} /></Field>
          <div className="text-xs text-mut mb-4">Your blocks. A reminder arrives as each one ends.
            <div className="flex flex-wrap gap-1.5 mt-2">{bl.map(b => <span key={b.i} className="rounded-lg bg-line2 border border-line px-2 py-1 num text-ink2">{b.label}</span>)}</div>
          </div>
          <Btn className="w-full" onClick={saveBasics}>Save changes</Btn>
        </Card>

        <SectionTitle sub={t('set.locationSub')}>{t('set.location')}</SectionTitle>
        <Card className="p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-line2 grid place-items-center text-shyam"><MapPin size={18} /></div>
            <div className="flex-1 min-w-0"><div className="text-sm font-medium">{loc.name}</div><div className="text-xs text-mut num">{loc.lat.toFixed(3)}, {loc.lon.toFixed(3)} · {loc.tz}</div></div>
          </div>
          <div className="flex gap-2">
            <select className={inputCls} value={CITIES.some(c => c.name === loc.name) ? loc.name : ''} onChange={e => { const c = CITIES.find(x => x.name === e.target.value); if (c) saveProfile({ location: c }).then(() => toast(`Calendar set for ${c.name}`)) }} aria-label="City">
              <option value="" disabled>Choose a city</option>
              {CITIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
            <Btn kind="secondary" onClick={gps}><LocateFixed size={15} />GPS</Btn>
          </div>
        </Card>

        <SectionTitle sub={t('set.ekadashiSub')}>{t('set.ekadashi')}</SectionTitle>
        <Card className="p-4">
          <label className="flex items-center justify-between gap-3 mb-4">
            <span><span className="text-sm font-medium block">Use calculated dates</span><span className="text-xs text-mut">For {loc.name}. Turn off to use only the dates you add.</span></span>
            <input type="checkbox" className="w-5 h-5 accent-[#1b2a6b]" checked={profile.ekAuto !== false} onChange={e => saveProfile({ ekAuto: e.target.checked })} />
          </label>
          <div className="flex gap-2">
            <input type="date" className={inputCls} value={ekInput} onChange={e => setEkInput(e.target.value)} aria-label="Ekādaśī date" />
            <Btn onClick={() => { if (ekInput) { addEk([ekInput]); setEkInput('') } }}>Add</Btn>
          </div>
          <details className="mt-3">
            <summary className="text-[13px] font-medium text-ink2 cursor-pointer select-none">Paste dates from your temple calendar</summary>
            <textarea rows={4} className={cx(inputCls, 'h-auto mt-2 py-2')} value={bulk} onChange={e => setBulk(e.target.value)} placeholder={'2027-01-14\n29/01/2027'} />
            <Btn kind="secondary" size="sm" className="mt-2" onClick={parseBulk}>Add dates</Btn>
          </details>
          <div className="flex items-center gap-2 mt-4 mb-2 text-xs text-mut"><CalendarDays size={14} />Next {Math.min(8, upcoming.length)} of {upcoming.length} upcoming</div>
          <div className="flex flex-wrap gap-1.5">
            {upcoming.slice(0, 8).map(d => (
              <span key={d} className={cx('inline-flex items-center gap-1 rounded-lg border text-[13px] h-7 num', manual.includes(d) ? 'bg-gold-soft border-[#ecd9a6] pl-2 pr-0.5' : 'bg-line2 border-line px-2')}>{fmtDate(d)} {d.slice(0, 4)}
                {manual.includes(d) && <button aria-label="Remove" className="w-6 h-6 grid place-items-center rounded text-mut hover:text-ink" onClick={() => saveProfile({ ekadashiManual: manual.filter(x => x !== d) })}><X size={13} /></button>}
              </span>
            ))}
          </div>
          {manual.length > 0 && <p className="text-[11px] text-mut mt-2">Gold dates were added by you.</p>}
        </Card>

        <SectionTitle sub={t('set.tagsSub')}>{t('set.tags')}</SectionTitle>
        <Card className="p-4">
          <div className="flex gap-2">
            <input className={inputCls} placeholder="New tag, e.g. Tulasī pūjā" value={newTag.label} onChange={e => setNewTag({ ...newTag, label: e.target.value })} />
            <Btn onClick={() => { const label = newTag.label.trim(); if (!label) return; saveProfile({ customActs: [...(profile.customActs || []), { id: 'c_' + Date.now().toString(36), label, kind: newTag.kind, icon: 'Tag' }] }).then(() => { toast('Tag added'); setNewTag({ ...newTag, label: '' }) }) }}>Add</Btn>
          </div>
          <Segmented className="mt-2 w-full" value={newTag.kind} onChange={k => setNewTag({ ...newTag, kind: k })} options={Object.entries(KINDS).map(([k, v]) => [k, v.label])} />
          {custom.length > 0 && <div className="mt-4">
            <div className="text-xs text-mut mb-2">Your tags</div>
            <div className="flex flex-wrap gap-1.5">{custom.map(a => (
              <span key={a.id} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card pl-2.5 pr-0.5 h-8 text-[13px]"><span className="w-1.5 h-1.5 rounded-full" style={{ background: (profile.tagColors || {})[a.id] || KINDS[a.kind].color }} /><Tag size={13} className="text-mut" />{a.label}
                <button aria-label={`Delete ${a.label}`} className="w-7 h-7 grid place-items-center rounded-lg text-mut hover:text-bad" onClick={() => saveProfile({ customActs: profile.customActs.map(x => (x.id === a.id ? { ...x, archived: true } : x)) })}><Trash2 size={13} /></button>
              </span>))}
            </div>
          </div>}
          {hidden.length > 0 && <div className="mt-4">
            <div className="text-xs text-mut mb-2">Removed default tags</div>
            <div className="flex flex-wrap gap-1.5">{hidden.map(a => (
              <button key={a.id} className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-line px-2.5 h-8 text-[13px] text-mut hover:text-ink" onClick={() => saveProfile({ hiddenActs: profile.hiddenActs.filter(x => x !== a.id) })}><RotateCcw size={12} />{a.label}</button>))}
            </div>
          </div>}
        </Card>

        <SectionTitle sub={t('set.smoothSub')}>{t('set.smooth')}</SectionTitle>
        <Card className="p-4 flex items-center gap-3">
          <div className="flex-1">
            <div className="text-sm font-medium">Fewer animations</div>
            <p className="text-[12px] text-mut mt-0.5">Stops the moving background, card entrances and scroll effects. The app looks the same, just steadier.</p>
          </div>
          <button role="switch" aria-checked={!!profile.lite} aria-label="Smooth mode" onClick={() => saveProfile({ lite: !profile.lite })}
            className={cx('relative w-12 h-7 rounded-full transition-colors shrink-0', profile.lite ? 'bg-good' : 'bg-line')}>
            <span className={cx('absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all', profile.lite ? 'left-[22px]' : 'left-0.5')} />
          </button>
        </Card>

        <SectionTitle sub={t('set.colorsSub')}>{t('set.colors')}</SectionTitle>
        <Card className="p-4">
          {Object.entries(KINDS).map(([k, v]) => {
            const items = activitiesFor(profile).visible.filter(a => a.kind === k)
            if (!items.length) return null
            return (
              <div key={k} className="mb-3 last:mb-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-mut mb-2">{v.label}</div>
                <div className="flex flex-wrap gap-1.5">
                  {items.map(a => (
                    <button key={a.id} onClick={() => setColorFor(c => (c === a.id ? null : a.id))}
                      className={cx('inline-flex items-center gap-2 rounded-xl border px-2.5 h-8 text-[13px] transition-colors', colorFor === a.id ? 'border-ink/40 bg-line2' : 'border-line bg-card hover:bg-line2')}>
                      <span className="w-3.5 h-3.5 rounded-full ring-2 ring-white shadow" style={{ background: a.color }} />{a.label}
                    </button>
                  ))}
                </div>
                <AnimatePresence>
                  {colorFor && items.some(a => a.id === colorFor) && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="mt-2 rounded-xl bg-line2 p-3 flex flex-wrap gap-2">
                        {TAG_COLORS.map(c => {
                          const on = (profile.tagColors || {})[colorFor] === c
                          return (
                            <motion.button key={c} whileTap={{ scale: 0.85 }} aria-label={`Colour ${c}`} onClick={() => { buzz(); saveProfile({ tagColors: { ...(profile.tagColors || {}), [colorFor]: c } }) }}
                              className={cx('w-8 h-8 rounded-full grid place-items-center ring-2', on ? 'ring-ink' : 'ring-white')} style={{ background: c }}>{on && <Check size={14} className="text-white" />}</motion.button>
                          )
                        })}
                        <button className="h-8 px-3 rounded-full text-[12px] border border-line bg-white text-ink2" onClick={() => { const t = { ...(profile.tagColors || {}) }; delete t[colorFor]; saveProfile({ tagColors: t }) }}>Default</button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </Card>

        <SectionTitle>{t('set.reminders')}</SectionTitle>
        <Card className="p-4">
          <div className="flex gap-3">
            <div className="w-10 h-10 rounded-xl bg-line2 grid place-items-center shrink-0 text-shyam"><Bell size={18} /></div>
            <div className="flex-1">
              <div className="text-sm font-medium">Block reminders {profile.notify ? <span className="ml-1.5 text-[11px] font-semibold text-good bg-good-soft rounded-md px-1.5 py-0.5">On</span> : <span className="ml-1.5 text-[11px] font-semibold text-mut bg-line2 rounded-md px-1.5 py-0.5">Off</span>}</div>
              <p className="text-[13px] text-mut mt-0.5 leading-relaxed">A notification at the end of every block, and on Ekādaśī morning. Tap it to log that block, or snooze for 30 minutes.</p>
            </div>
          </div>
          {isIOS() && !isStandalone() && <p className="text-[13px] mt-3 rounded-lg bg-line2 p-3">On iPhone, tap <b>Share → Add to Home Screen</b> in Safari, then open the app from the home-screen icon to enable reminders.</p>}
          <div className="flex gap-2 mt-4 flex-wrap">
            {profile.notify ? <>
              <Btn kind="secondary" size="sm" onClick={async () => setNmsg(await testNotification(user.uid, profile.snoozeKey))}>Send test</Btn>
              <Btn kind="secondary" size="sm" disabled={busy} onClick={notifOn}>Enable on this device</Btn>
              <Btn kind="danger" size="sm" onClick={async () => { await disableNotifications(st); saveProfile({ notify: false }); setNmsg('Reminders turned off') }}>Turn off</Btn>
            </> : <Btn disabled={busy} onClick={notifOn}>{busy ? 'Enabling…' : 'Enable reminders'}</Btn>}
          </div>
          {nmsg && <p className="text-[13px] mt-3 text-ink2">{nmsg}</p>}
        </Card>

        <SectionTitle>{t('set.ai')}</SectionTitle>
        <Card className="p-4 flex gap-3">
          <div className="w-10 h-10 rounded-xl bg-line2 grid place-items-center shrink-0 text-shyam"><Sparkles size={18} /></div>
          <div className="text-[13px] text-mut leading-relaxed">
            <span className="text-sm font-medium text-ink block">{aiAvailable() ? 'Free AI is connected' : 'Free AI is not set up yet'}</span>
            The free option uses Google Gemini through your own reminder service (README, step 6). Google may use free-tier requests to improve its products, so the app sends only your logs, never your email. “Copy prompt” (for Claude or any assistant) always works without setup.
          </div>
        </Card>

        <SectionTitle sub={t('set.quotesSub')}>{t('set.quotes')}</SectionTitle>
        <Card className="p-4">
          {(profile.quotes || []).map((x, k) => (
            <div key={k} className="flex gap-3 items-start border-b border-line pb-3 mb-3 text-sm">
              <Quote size={15} className="text-gold mt-0.5 shrink-0" />
              <div className="flex-1"><div className="text-ink2">{x.text}</div><div className="text-xs text-mut mt-0.5">{x.source}</div></div>
              <button className="text-faint hover:text-ink" aria-label="Remove" onClick={() => saveProfile({ quotes: profile.quotes.filter((_, i) => i !== k) })}><X size={15} /></button>
            </div>
          ))}
          <textarea rows={2} className={cx(inputCls, 'h-auto py-2')} placeholder="An instruction that inspired you, in your own notes" value={q.text} onChange={e => setQ({ ...q, text: e.target.value })} />
          <input className={cx(inputCls, 'mt-2')} placeholder="Source, e.g. Bhagavad-gītā 6.17, purport" value={q.source} onChange={e => setQ({ ...q, source: e.target.value })} />
          <Btn kind="secondary" size="sm" className="mt-2" onClick={() => { if (!q.text.trim()) return; saveProfile({ quotes: [...(profile.quotes || []), { text: q.text.trim(), source: q.source.trim() }] }); setQ({ text: '', source: '' }) }}>Add</Btn>
        </Card>

        <SectionTitle>{t('set.mentor')}</SectionTitle>
        <Card className="p-4">
          <Field label="Mentor’s email" hint="Your mentor signs in with this email to view your logs and reviews (read-only).">
            <input type="email" className={inputCls} value={p.mentorEmail || ''} onChange={e => set('mentorEmail', e.target.value)} placeholder="mentor@example.com" />
          </Field>
          <Btn onClick={() => saveProfile({ mentorEmail: (p.mentorEmail || '').trim().toLowerCase() }).then(() => toast('Saved'))}>Save</Btn>
          {!DEMO && !user.emailVerified && <p className="text-xs text-bad mt-3">Your email is not verified yet. Verification is required for mentor access. <button className="underline" onClick={async () => { await st.sendVerify(); toast('Verification email sent') }}>Resend</button></p>}
        </Card>
        <Card className="mt-2">
          <button className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-line2/60 rounded-2xl" onClick={goMentor}>
            <UserCheck size={17} className="text-mut" /><span className="flex-1 text-sm font-medium">I am a mentor</span><ChevronRight size={16} className="text-faint" />
          </button>
        </Card>

        <SectionTitle>{t('set.account')}</SectionTitle>
        <Card className="p-4">
          <p className="text-[13px] text-mut">Signed in as <b className="text-ink">{user.email}</b>. {DEMO ? 'In demo mode, data stays in this browser.' : 'Everything is saved to your account: open the app link on any phone or computer and sign in to continue.'}</p>
          <div className="flex gap-2 flex-wrap mt-3">
            <Btn kind="secondary" size="sm" onClick={exportData}><Download size={14} />{t('set.backup')}</Btn>
            <Btn kind="secondary" size="sm" onClick={() => setSheet('restore')}><Upload size={14} />{t('set.restore')}</Btn>
            {!DEMO && <Btn kind="secondary" size="sm" onClick={async () => { await st.resetPassword(user.email); toast('Password reset email sent') }}><KeyRound size={14} />Reset password</Btn>}
            {DEMO && <Btn kind="secondary" size="sm" onClick={async () => { await st.seedDemo(profile); location.reload() }}>Load sample data</Btn>}
            {DEMO && <Btn kind="danger" size="sm" onClick={async () => { if (confirm('Delete all demo data?')) { await st.resetDemo(); location.reload() } }}>Reset demo</Btn>}
          </div>
        </Card>

        <SectionTitle>{t('set.feedback')}</SectionTitle>
        <Card className="p-4 space-y-3">
          <Btn className="w-full" onClick={() => setSheet('feedback')}><MessageSquareHeart size={15} />{t('set.feedback')}</Btn>
          <ShareButtons />
        </Card>

        <div className="text-center mt-8 space-y-2">
          <Btn kind="ghost" size="sm" onClick={() => (PICKED_DEMO ? leaveDemo() : st.signOut())}><LogOut size={14} />{PICKED_DEMO ? 'Leave the demo' : t('set.signOut')}</Btn>
          <div><button onClick={() => setSheet('delete')} className="text-[13px] text-bad hover:underline">{t('set.delete')}</button></div>
          <div className="text-[11px] text-faint">Bhakti Khata {APP_VERSION} · <a href="./privacy.html" className="underline">Privacy</a></div>
        </div>
        <RestoreSheet open={sheet === 'restore'} onClose={() => setSheet(null)} st={st} />
        <DeleteSheet open={sheet === 'delete'} onClose={() => setSheet(null)} st={st} onBackup={exportData} />
        <FeedbackSheet open={sheet === 'feedback'} onClose={() => setSheet(null)} st={st} />
        <Cropper open={!!crop} file={crop?.file} title={crop?.which === 'avatar' ? 'Adjust your photo' : 'Adjust Śrīla Prabhupāda’s photo'} onClose={() => setCrop(null)} onDone={finishCrop} />
      </div>
    </div>
  )
}

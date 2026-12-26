// Block reminders for the Android app, planned on the phone (the website's come from worker/).
// Same times as worker/src/logic.js: as each block ends, 20 minutes before bed, and Ekādaśī morning.
import { blocksFor, logicalNow, addDays, parseIso, fmtMin, toMin } from './time.js'
import { dayBlocks } from './ledger.js'

const T = {
  en: { ended: '{b} block ended', lines: ['Where did these four hours go? Log it in 30 seconds.', 'Money can be earned back; time cannot. Take a moment to log this block.', 'Check your books: where did you gain, where did you lose?', 'Be a miser with your time. Log this block now.'], sleep: 'Before you sleep', sleepBody: 'Log the night block ({b}), your japa and a short reflection.', ek: 'Today is Ekādaśī', ekBody: 'Open your books: review the last fifteen days and set new resolutions.', tm: 'A timer is still running', tmBody: 'Did you forget to stop it? Stop it before you sleep.' },
  hi: { ended: '{b} का ब्लॉक पूरा हुआ', lines: ['ये चार घंटे कहाँ गए? 30 सेकंड में लिख लें।', 'पैसा फिर कमाया जा सकता है, समय नहीं। यह ब्लॉक लिख लें।', 'अपना खाता देखें: कहाँ पाया, कहाँ खोया?', 'समय के कंजूस बनें। यह ब्लॉक अभी लिखें।'], sleep: 'सोने से पहले', sleepBody: 'रात का ब्लॉक ({b}), जप और छोटा-सा चिंतन लिख लें।', ek: 'आज एकादशी है', ekBody: 'अपना खाता खोलें: पिछले पंद्रह दिन देखें और नए संकल्प लें।', tm: 'टाइमर अभी चल रहा है', tmBody: 'बंद करना भूल गए? सोने से पहले बंद कर दें।' },
  hg: { ended: '{b} ka block poora hua', lines: ['Ye chaar ghante kahan gaye? 30 second mein likh lo.', 'Paisa phir kamaya ja sakta hai, time nahi. Ye block likh lo.', 'Apna khata dekho: kahan paaya, kahan khoya?', 'Time ke kanjoos bano. Ye block abhi likho.'], sleep: 'Sone se pehle', sleepBody: 'Raat ka block ({b}), japa aur chhota sa reflection likh lo.', ek: 'Aaj Ekādaśī hai', ekBody: 'Apna khata kholo: pichhle pandrah din dekho aur naye sankalp lo.', tm: 'Timer abhi chal raha hai', tmBody: 'Band karna bhool gaye? Sone se pehle band kar do.' },
}

/** The next `days` days of reminders, soonest first. `day` is today's saved day: filled blocks are left out. */
export function planReminders(profile, day, lang = 'en', { now = new Date(), days = 10 } = {}) {
  const w = T[lang] || T.en, out = [], today = logicalNow(profile, now).date
  for (let k = 0; k < days; k++) {
    const date = addDays(today, k), mine = k === 0 ? day : null
    const ms = min => { const d = parseIso(date); d.setMinutes(min); return d.getTime() }
    const bl = blocksFor(profile, mine), filled = mine ? dayBlocks(mine, profile) : []
    if (!mine?.bedAt) for (const b of bl) {
      if (filled[b.i]?.filled) continue
      const label = `${fmtMin(b.start)}–${fmtMin(b.end)}`, last = b.i === 4
      out.push({ at: ms(last ? b.end - 20 : b.end), title: last ? w.sleep : w.ended.replace('{b}', label), body: last ? w.sleepBody.replace('{b}', label) : w.lines[(parseIso(date).getDate() + b.i) % w.lines.length], block: b.i, date, tag: `b${b.i}` })
    }
    out.push({ at: ms(bl[4].end - 20), title: w.tm, body: w.tmBody, kind: 'timer', date, tag: 'tm' }) // shown only if one runs
    if ((profile.ekadashi || []).includes(date)) out.push({ at: ms((toMin(profile.wake || '04:00') ?? 240) + 30), title: w.ek, body: w.ekBody, route: 'analysis', date, tag: 'ek' })
  }
  return out.filter(r => r.at > now.getTime()).sort((a, b) => a.at - b.at)
}

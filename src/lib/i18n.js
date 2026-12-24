import { createContext, useContext, useMemo } from 'react'

/** App languages. Hinglish = Hindi written in English letters, as many devotees text. */
export const LANGS = [
  ['en', 'English', 'English'],
  ['hi', 'हिंदी', 'Hindi'],
  ['hg', 'Hinglish', 'Hindi in English letters'],
]

/** Every visible line, in all three languages. {x} is filled in at runtime. */
const D = {
  // navigation
  'nav.today': { en: 'Today', hi: 'आज', hg: 'Aaj' },
  'nav.analysis': { en: 'Analysis', hi: 'विश्लेषण', hg: 'Analysis' },
  'nav.calendar': { en: 'Calendar', hi: 'कैलेंडर', hg: 'Calendar' },
  'nav.profile': { en: 'Profile', hi: 'प्रोफ़ाइल', hg: 'Profile' },
  'common.loading': { en: 'Loading…', hi: 'लोड हो रहा है…', hg: 'Load ho raha hai…' },
  'common.add': { en: 'Add', hi: 'जोड़ें', hg: 'Add' },
  'common.edit': { en: 'Edit', hi: 'बदलें', hg: 'Edit' },
  'common.write': { en: 'Write', hi: 'लिखें', hg: 'Likho' },
  'common.done': { en: 'Done', hi: 'हो गया', hg: 'Ho gaya' },
  'common.next': { en: 'Next', hi: 'आगे', hg: 'Aage' },
  'common.back': { en: 'Back', hi: 'पीछे', hg: 'Peeche' },
  'common.skip': { en: 'Skip', hi: 'छोड़ें', hg: 'Skip' },
  'common.close': { en: 'Close', hi: 'बंद करें', hg: 'Band karo' },
  'common.cancel': { en: 'Cancel', hi: 'रद्द करें', hg: 'Cancel' },
  'common.send': { en: 'Send', hi: 'भेजें', hg: 'Bhejo' },
  'common.today': { en: 'Today', hi: 'आज', hg: 'Aaj' },

  // today
  'today.devotion': { en: 'Devotion', hi: 'भक्ति', hg: 'Bhakti' },
  'today.japa': { en: 'Japa', hi: 'जप', hg: 'Japa' },
  'today.lost': { en: 'Time lost', hi: 'व्यर्थ समय', hg: 'Time lost' },
  'today.imUp': { en: 'I’m up: start today’s blocks now', hi: 'उठ गया: आज के ब्लॉक अभी से शुरू करें', hg: 'Uth gaya: aaj ke blocks abhi se shuru karo' },
  'today.goodNight': { en: 'Good night: close today at {t}', hi: 'शुभ रात्रि: आज का दिन {t} पर बंद करें', hg: 'Good night: aaj ka din {t} par band karo' },
  'today.verse': { en: 'Verse of the day', hi: 'आज का श्लोक', hg: 'Aaj ka śloka' },
  'today.yourDay': { en: 'Your day', hi: 'आपका दिन', hg: 'Aapka din' },
  'today.yourDaySub': { en: 'Your 24 hours at a glance. The gold hand is now.', hi: 'आपके 24 घंटे एक नज़र में। सुनहरी सुई अभी का समय है।', hg: 'Aapke 24 ghante ek nazar mein. Sunehri sui abhi ka samay hai.' },
  'today.yourDaySubPast': { en: 'That day’s 24 hours at a glance', hi: 'उस दिन के 24 घंटे एक नज़र में', hg: 'Us din ke 24 ghante ek nazar mein' },
  'today.tapOpen': { en: 'Tap to open', hi: 'खोलने के लिए छुएँ', hg: 'Kholne ke liye tap karo' },
  'today.blocks': { en: 'Time blocks', hi: 'समय के ब्लॉक', hg: 'Time blocks' },
  'today.fromWake': { en: 'From your wake-up at {t}', hi: '{t} पर उठने से', hg: '{t} par uthne se' },
  'today.fromUsual': { en: 'From your usual wake-up ({t})', hi: 'आपके रोज़ के उठने के समय ({t}) से', hg: 'Roz ke uthne ke time ({t}) se' },
  'today.aiFill': { en: 'AI fill', hi: 'AI से भरें', hg: 'AI fill' },
  'today.timer': { en: 'Timer', hi: 'टाइमर', hg: 'Timer' },
  'today.lectures': { en: 'Lectures', hi: 'प्रवचन', hg: 'Lectures' },
  'today.lecturesSub': { en: 'Classes and lectures you heard today', hi: 'आज सुनी कक्षाएँ और प्रवचन', hg: 'Aaj sune class aur lectures' },
  'today.lecturesEmpty': { en: 'Who did you hear today: Śrīla Prabhupāda or another speaker? Add the lecture and one key learning.', hi: 'आज किसे सुना: श्रील प्रभुपाद या किसी और वक्ता को? प्रवचन और एक मुख्य सीख जोड़ें।', hg: 'Aaj kise suna: Śrīla Prabhupāda ya koi aur vakta? Lecture aur ek mukhya seekh add karo.' },
  'today.lostEmpty': { en: 'Nothing logged. Use the button below whenever you notice time slipping away.', hi: 'कुछ दर्ज नहीं। जब भी समय हाथ से निकलता दिखे, नीचे का बटन दबाएँ।', hg: 'Kuch log nahi. Jab bhi time haath se nikalta dikhe, neeche ka button dabao.' },
  'today.screen': { en: 'Screen time', hi: 'स्क्रीन टाइम', hg: 'Screen time' },
  'today.screenSub': { en: 'From Digital Wellbeing / Screen Time', hi: 'डिजिटल वेलबीइंग / स्क्रीन टाइम से', hg: 'Digital Wellbeing / Screen Time se' },
  'today.screenEmpty': { en: 'Add today’s screen time. Upload a screenshot and the free AI reads it, or type it in.', hi: 'आज का स्क्रीन टाइम जोड़ें। स्क्रीनशॉट डालें, मुफ़्त AI पढ़ लेगा, या ख़ुद लिखें।', hg: 'Aaj ka screen time add karo. Screenshot daalo, free AI padh lega, ya khud type karo.' },
  'today.reflection': { en: 'Daily reflection', hi: 'दिन का चिंतन', hg: 'Din ka chintan' },
  'today.reflectionEmpty': { en: 'Before sleeping, give the day a name and write one paragraph about it.', hi: 'सोने से पहले दिन को एक नाम दें और उस पर एक अनुच्छेद लिखें।', hg: 'Sone se pehle din ko ek naam do aur us par ek paragraph likho.' },

  // doing now
  'now.label': { en: 'Doing now', hi: 'अभी कर रहे हैं', hg: 'Abhi kar rahe hain' },
  'now.since': { en: 'Since {t}', hi: '{t} से', hg: '{t} se' },
  'now.title': { en: 'What are you doing now?', hi: 'अभी क्या कर रहे हैं?', hg: 'Abhi kya kar rahe ho?' },
  'now.hint': { en: 'Tap it once. When you start something else, tap that. Your blocks fill themselves.', hi: 'एक बार छुएँ। कुछ और शुरू करें तो उसे छुएँ। ब्लॉक अपने-आप भर जाएँगे।', hg: 'Ek baar tap karo. Kuch aur shuru karo toh usse tap karo. Blocks apne aap bhar jayenge.' },

  // time-lost stopwatch
  'lost.idle': { en: 'Something pulled me away', hi: 'किसी चीज़ ने ध्यान खींच लिया', hg: 'Kisi cheez ne dhyan kheench liya' },
  'lost.idleSub': { en: 'Tap to start the time-lost timer (phone call, visitor, scrolling…)', hi: 'व्यर्थ समय का टाइमर शुरू करने के लिए छुएँ (फ़ोन कॉल, मेहमान, स्क्रॉलिंग…)', hg: 'Time-lost timer shuru karne ke liye tap karo (phone call, mehmaan, scrolling…)' },
  'lost.running': { en: 'Time is being lost…', hi: 'समय व्यर्थ जा रहा है…', hg: 'Time waste ho raha hai…' },
  'lost.runningSub': { en: 'Since {t} · tap to stop', hi: '{t} से · रोकने के लिए छुएँ', hg: '{t} se · rokne ke liye tap karo' },
  'lost.started': { en: 'Time-lost timer started', hi: 'व्यर्थ समय का टाइमर शुरू', hg: 'Time-lost timer shuru' },

  // to-do
  'todo.title': { en: 'To-do', hi: 'करने के काम', hg: 'To-do' },
  'todo.sub': { en: 'What must get done today', hi: 'आज क्या ज़रूर करना है', hg: 'Aaj kya zaroor karna hai' },
  'todo.count': { en: '{a} of {b} done', hi: '{b} में से {a} हो गए', hg: '{b} mein se {a} ho gaye' },
  'todo.placeholder': { en: 'Add a task…', hi: 'काम जोड़ें…', hg: 'Task add karo…' },
  'todo.hint': { en: '↻ = every day. Unfinished one-off tasks can be moved to tomorrow with →.', hi: '↻ = रोज़। अधूरे एक बार के काम → से कल पर भेजें।', hg: '↻ = roz. Adhoore one-time kaam → se kal par bhejo.' },

  // block sheet
  'block.addTime': { en: 'Add time', hi: 'समय जोड़ें', hg: 'Time add karo' },
  'block.editTags': { en: 'Edit tags', hi: 'टैग बदलें', hg: 'Tags edit karo' },
  'block.tags': { en: 'Tags', hi: 'टैग', hg: 'Tags' },
  'block.minutes': { en: 'Minutes', hi: 'मिनट', hg: 'Minutes' },
  'block.range': { en: 'From – to', hi: 'से – तक', hg: 'Se – tak' },
  'block.timer': { en: 'Timer', hi: 'टाइमर', hg: 'Timer' },
  'block.hint': { en: 'Tap a tag, then choose minutes, a from–to time, or a timer.', hi: 'एक टैग छुएँ, फिर मिनट, से–तक समय, या टाइमर चुनें।', hg: 'Ek tag tap karo, phir minutes, se–tak time, ya timer chuno.' },

  // sync status
  'sync.saved': { en: 'Saved', hi: 'सेव हो गया', hg: 'Saved' },
  'sync.saving': { en: 'Saving…', hi: 'सेव हो रहा है…', hg: 'Save ho raha hai…' },
  'sync.offline': { en: 'Offline · saved on this phone', hi: 'ऑफ़लाइन · इस फ़ोन में सेव', hg: 'Offline · phone mein saved' },

  // profile: new sections
  'set.language': { en: 'Language', hi: 'भाषा', hg: 'Bhasha' },
  'set.languageSub': { en: 'For the app and the guide', hi: 'ऐप और गाइड के लिए', hg: 'App aur guide ke liye' },
  'set.theme': { en: 'Appearance', hi: 'रूप', hg: 'Appearance' },
  'set.themeSub': { en: 'Dark mode is easier on the eyes at night', hi: 'रात में डार्क मोड आँखों के लिए आरामदायक है', hg: 'Raat mein dark mode aankhon ke liye aaram deta hai' },
  'set.theme.system': { en: 'Auto', hi: 'अपने-आप', hg: 'Auto' },
  'set.theme.light': { en: 'Light', hi: 'हल्का', hg: 'Light' },
  'set.theme.dark': { en: 'Dark', hi: 'डार्क', hg: 'Dark' },
  'set.help': { en: 'Help & guide', hi: 'मदद और गाइड', hg: 'Help aur guide' },
  'set.helpSub': { en: 'Learn every feature in two minutes', hi: 'हर फ़ीचर दो मिनट में सीखें', hg: 'Har feature do minute mein seekho' },
  'set.tour': { en: 'Show the guide again', hi: 'गाइड फिर से दिखाएँ', hg: 'Guide dobara dikhao' },
  'set.spot': { en: 'Show me around Today', hi: 'आज वाले पेज की सैर कराएँ', hg: 'Today page ki sair karao' },
  'set.faq': { en: 'Questions & answers', hi: 'सवाल और जवाब', hg: 'Sawaal aur jawab' },
  'set.feedback': { en: 'Send feedback', hi: 'सुझाव भेजें', hg: 'Feedback bhejo' },
  'set.share': { en: 'Share the app', hi: 'ऐप शेयर करें', hg: 'App share karo' },
  'set.whatsNew': { en: 'What’s new', hi: 'क्या नया है', hg: 'Kya naya hai' },
  'set.data': { en: 'Your data', hi: 'आपका डेटा', hg: 'Aapka data' },
  'set.backup': { en: 'Download backup', hi: 'बैकअप डाउनलोड करें', hg: 'Backup download karo' },
  'set.restore': { en: 'Restore from backup', hi: 'बैकअप से वापस लाएँ', hg: 'Backup se wapas lao' },
  'set.delete': { en: 'Delete my account', hi: 'मेरा अकाउंट मिटाएँ', hg: 'Mera account delete karo' },

  // profile sections
  'set.schedule': { en: 'Daily schedule', hi: 'दिनचर्या', hg: 'Daily schedule' },
  'set.location': { en: 'Location', hi: 'स्थान', hg: 'Location' },
  'set.locationSub': { en: 'Sunrise, tithi, Ekādaśī and festivals are calculated for this place', hi: 'सूर्योदय, तिथि, एकादशी और त्योहार इसी स्थान के लिए निकाले जाते हैं', hg: 'Sunrise, tithi, Ekādaśī aur tyohaar isi jagah ke hisaab se nikalte hain' },
  'set.ekadashi': { en: 'Ekādaśī dates', hi: 'एकादशी की तिथियाँ', hg: 'Ekādaśī ki dates' },
  'set.ekadashiSub': { en: 'Calculated automatically; you can add your temple’s dates too', hi: 'अपने-आप निकलती हैं; आप अपने मंदिर की तिथियाँ भी जोड़ सकते हैं', hg: 'Apne aap nikalti hain; apne mandir ki dates bhi add kar sakte ho' },
  'set.tags': { en: 'Activity tags', hi: 'काम के टैग', hg: 'Activity tags' },
  'set.tagsSub': { en: 'Add your own, or remove defaults you don’t use', hi: 'अपने टैग जोड़ें, या जो काम के नहीं उन्हें हटाएँ', hg: 'Apne tags add karo, ya jo kaam ke nahi unhe hatao' },
  'set.smooth': { en: 'Smooth mode', hi: 'स्मूद मोड', hg: 'Smooth mode' },
  'set.smoothSub': { en: 'For older or slower phones', hi: 'पुराने या धीमे फ़ोन के लिए', hg: 'Purane ya slow phones ke liye' },
  'set.colors': { en: 'Tag colours', hi: 'टैग के रंग', hg: 'Tag colours' },
  'set.colorsSub': { en: 'Tap a tag, then pick its colour. It is used everywhere in the app.', hi: 'टैग छुएँ, फिर उसका रंग चुनें। यह पूरे ऐप में लगेगा।', hg: 'Tag tap karo, phir uska rang chuno. Ye poore app mein lagega.' },
  'set.reminders': { en: 'Reminders', hi: 'रिमाइंडर', hg: 'Reminders' },
  'set.ai': { en: 'AI reviews', hi: 'AI समीक्षा', hg: 'AI reviews' },
  'set.quotes': { en: 'Favourite instructions', hi: 'प्रिय उपदेश', hg: 'Favourite instructions' },
  'set.quotesSub': { en: 'Shown on the home screen from time to time', hi: 'समय-समय पर होम स्क्रीन पर दिखते हैं', hg: 'Time-time par home screen par dikhte hain' },
  'set.mentor': { en: 'Mentor', hi: 'मेंटर', hg: 'Mentor' },
  'set.account': { en: 'Account and data', hi: 'अकाउंट और डेटा', hg: 'Account aur data' },
  'set.signOut': { en: 'Sign out', hi: 'साइन आउट', hg: 'Sign out' },
  'page.insights': { en: 'Insights', hi: 'इनसाइट', hg: 'Insights' },
  'page.history': { en: 'History', hi: 'इतिहास', hg: 'History' },

  // restore
  'restore.title': { en: 'Restore from backup', hi: 'बैकअप से वापस लाएँ', hg: 'Backup se wapas lao' },
  'restore.sub': { en: 'Choose a backup file you downloaded from Bhakti Khata', hi: 'Bhakti Khata से डाउनलोड की हुई बैकअप फ़ाइल चुनें', hg: 'Bhakti Khata se download ki hui backup file chuno' },
  'restore.pick': { en: 'Choose backup file', hi: 'बैकअप फ़ाइल चुनें', hg: 'Backup file chuno' },
  'restore.found': { en: 'This backup has {d} days, {r} reviews and {i} insights, made on {at}.', hi: 'इस बैकअप में {d} दिन, {r} समीक्षाएँ और {i} इनसाइट हैं, {at} को बना।', hg: 'Is backup mein {d} din, {r} reviews aur {i} insights hain, {at} ko bana.' },
  'restore.how': { en: 'Days in the backup replace the same days in your account. Other days stay as they are.', hi: 'बैकअप के दिन आपके अकाउंट के उन्हीं दिनों की जगह लेंगे। बाकी दिन वैसे ही रहेंगे।', hg: 'Backup ke din account ke unhi dino ki jagah lenge. Baaki din waise hi rahenge.' },
  'restore.go': { en: 'Restore now', hi: 'अभी वापस लाएँ', hg: 'Abhi restore karo' },
  'restore.bad': { en: 'This is not a Bhakti Khata backup file.', hi: 'यह Bhakti Khata की बैकअप फ़ाइल नहीं है।', hg: 'Ye Bhakti Khata ki backup file nahi hai.' },
  'restore.done': { en: 'Restored {d} days', hi: '{d} दिन वापस आ गए', hg: '{d} din restore ho gaye' },

  // delete account
  'del.title': { en: 'Delete your account?', hi: 'अपना अकाउंट मिटाएँ?', hg: 'Apna account delete karein?' },
  'del.body': { en: 'This permanently deletes your account and everything in it: every day you logged, reviews, insights, photos and settings. It cannot be undone.', hi: 'इससे आपका अकाउंट और उसका सब कुछ हमेशा के लिए मिट जाएगा: हर दिन का हिसाब, समीक्षाएँ, इनसाइट, फ़ोटो और सेटिंग। यह वापस नहीं होगा।', hg: 'Isse aapka account aur uska sab kuch hamesha ke liye mit jayega: har din ka hisaab, reviews, insights, photos aur settings. Ye wapas nahi hoga.' },
  'del.backupFirst': { en: 'Download a backup first', hi: 'पहले बैकअप डाउनलोड करें', hg: 'Pehle backup download karo' },
  'del.type': { en: 'Type DELETE to confirm', hi: 'पक्का करने के लिए DELETE लिखें', hg: 'Pakka karne ke liye DELETE likho' },
  'del.go': { en: 'Delete forever', hi: 'हमेशा के लिए मिटाएँ', hg: 'Hamesha ke liye delete karo' },
  'del.working': { en: 'Deleting…', hi: 'मिटाया जा रहा है…', hg: 'Delete ho raha hai…' },
  'del.reauth': { en: 'For your safety, please sign in again, then tap Delete forever once more.', hi: 'आपकी सुरक्षा के लिए दोबारा साइन इन करें, फिर “हमेशा के लिए मिटाएँ” फिर से दबाएँ।', hg: 'Suraksha ke liye dobara sign in karo, phir “Delete forever” phir se dabao.' },
  'del.password': { en: 'Your password', hi: 'आपका पासवर्ड', hg: 'Aapka password' },
  'del.done': { en: 'Your account and data were deleted. Hare Kṛṣṇa.', hi: 'आपका अकाउंट और डेटा मिटा दिया गया। हरे कृष्ण।', hg: 'Aapka account aur data delete ho gaya. Hare Kṛṣṇa.' },

  // feedback
  'fb.title': { en: 'Send feedback', hi: 'सुझाव भेजें', hg: 'Feedback bhejo' },
  'fb.sub': { en: 'A bug, an idea, or anything that would help your sādhana', hi: 'कोई गड़बड़, कोई विचार, या कुछ भी जो आपकी साधना में मदद करे', hg: 'Koi bug, koi idea, ya kuch bhi jo sādhana mein madad kare' },
  'fb.bug': { en: 'Something is wrong', hi: 'कुछ गड़बड़ है', hg: 'Kuch gadbad hai' },
  'fb.idea': { en: 'An idea', hi: 'एक विचार', hg: 'Ek idea' },
  'fb.love': { en: 'I like something', hi: 'कुछ अच्छा लगा', hg: 'Kuch achha laga' },
  'fb.placeholder': { en: 'Tell us in your own words…', hi: 'अपने शब्दों में बताइए…', hg: 'Apne shabdon mein batao…' },
  'fb.thanks': { en: 'Thank you! Your feedback was sent.', hi: 'धन्यवाद! आपका सुझाव भेज दिया गया।', hg: 'Dhanyavaad! Aapka feedback bhej diya.' },

  // share
  'share.text': { en: 'Hare Kṛṣṇa! Bhakti Khata: a daily sādhana ledger. Log your day in 4-hour blocks, track japa, hearing and time lost, and review it every Ekādaśī.', hi: 'हरे कृष्ण! Bhakti Khata: रोज़ का साधना खाता। दिन को 4-घंटे के ब्लॉक में दर्ज करें, जप, श्रवण और व्यर्थ समय देखें, और हर एकादशी पर समीक्षा करें।', hg: 'Hare Kṛṣṇa! Bhakti Khata: roz ka sādhana khata. Din ko 4-ghante ke blocks mein log karo, japa, hearing aur time lost dekho, aur har Ekādaśī par review karo.' },
  'share.copied': { en: 'Link copied', hi: 'लिंक कॉपी हो गया', hg: 'Link copy ho gaya' },

  // what's new
  'new.title': { en: 'What’s new', hi: 'क्या नया है', hg: 'Kya naya hai' },
  'new.ok': { en: 'Got it', hi: 'समझ गया', hg: 'Samajh gaya' },
}

const fill = (s, v) => (v ? s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? '')) : s)

export const LangContext = createContext('en')

/** First guess before the person picks: saved choice, else the phone's language. */
export function initialLang() {
  try { const s = localStorage.getItem('bk-lang'); if (s) return s } catch {}
  return (navigator.language || '').toLowerCase().startsWith('hi') ? 'hi' : 'en'
}
export function rememberLang(l) { try { localStorage.setItem('bk-lang', l) } catch {} }

export function translate(lang, key, vars) {
  const e = D[key]
  return fill(e ? e[lang] ?? e.en : key, vars)
}
export function useLang() { return useContext(LangContext) }
export function useT() {
  const lang = useContext(LangContext)
  return useMemo(() => (key, vars) => translate(lang, key, vars), [lang])
}
/** For three-language content written inline: pick({ en, hi, hg }). */
export function usePick() {
  const lang = useContext(LangContext)
  return useMemo(() => o => o[lang] ?? o.en, [lang])
}

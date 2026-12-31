/** Bump this with every release that people should hear about; the "What's new" sheet shows once. */
export const APP_VERSION = '2.8.1'

// Where "Get the Android app" leads. When the app is live on PhonePe Appstore: put its store link here
// and set `beta` to false. Nothing else has to change.
export const ANDROID_APP = {
  url: 'https://github.com/AshishRaj108-new/bhakti-khata/releases/download/beta/Bhakti-Khata-Beta.apk',
  beta: true,
}

export const CHANGES = [
  { en: 'Opens faster, and Analysis and Calendar use less internet', hi: 'ऐप जल्दी खुलता है, और विश्लेषण व कैलेंडर कम इंटरनेट लेते हैं', hg: 'App jaldi khulti hai, aur Analysis aur Calendar kam internet lete hain' },
  { en: 'Forgot “I’m up” or “Good night”? Give the real time later, on Today or on any past day. A timer started before that now counts too', hi: '“उठ गया” या “शुभ रात्रि” दबाना भूल गए? सही समय बाद में डालें, आज या किसी भी पुराने दिन में। उससे पहले चलाया टाइमर भी अब गिना जाता है', hg: '“Uth gaya” ya “Good night” dabana bhool gaye? Sahi time baad mein daalo, aaj ya kisi bhi purane din mein. Usse pehle chalaya timer bhi ab ginta hai' },
  { en: 'Lighter on the battery, most of all while a timer runs', hi: 'बैटरी कम खर्च होती है, ख़ासकर टाइमर चलते समय', hg: 'Battery kam kharch hoti hai, khaaskar timer chalte waqt' },
  { en: 'Your month as a story: rounds, devotion, hearing, rising and your best day, with soft music, to watch and to share. Find it in Insights → Month', hi: 'आपके महीने की स्टोरी: माला, भक्ति, श्रवण, उठना और सबसे अच्छा दिन, मधुर संगीत के साथ; देखें और शेयर करें। इनसाइट्स → Month में', hg: 'Aapke mahine ki story: mala, bhakti, śravaṇa, uthna aur sabse achha din, soft music ke saath; dekho aur share karo. Insights → Month mein' },
  { en: 'Android app: timer buttons in the quick settings panel, next to Wi-Fi. Add them from Profile → Reminders', hi: 'Android ऐप: क्विक सेटिंग पैनल में Wi-Fi के पास टाइमर बटन। प्रोफ़ाइल → रिमाइंडर से जोड़ें', hg: 'Android app: quick settings panel mein Wi-Fi ke paas timer button. Profile → Reminders se jodo' },
  { en: 'The real Android app is here (test version): home-screen widgets and a clock-style timer. Get it from Profile', hi: 'असली Android ऐप आ गया (टेस्ट वर्ज़न): होम स्क्रीन विजेट और घड़ी जैसा टाइमर। प्रोफ़ाइल से डाउनलोड करें', hg: 'Asli Android app aa gaya (test version): home screen widget aur ghadi jaisa timer. Profile se download karo' },
  { en: 'Holy days of the Vaiṣṇava ācāryas in the calendar, and a note the day before', hi: 'कैलेंडर में वैष्णव आचार्यों के पावन दिन, और एक दिन पहले सूचना', hg: 'Calendar mein Vaiṣṇava ācāryon ke din, aur ek din pehle yaad dilana' },
  { en: 'A tidier Today: time blocks first, the 24-hour glance right under them, the verse at the end, and quick jump buttons', hi: 'साफ़ Today: पहले टाइम ब्लॉक, उनके नीचे 24 घंटे का चक्र, श्लोक आख़िर में, और जल्दी पहुँचने के बटन', hg: 'Saaf Today: pehle time blocks, unke neeche 24 ghante ka chakra, verse aakhir mein, aur jump buttons' },
  { en: 'To-do suggestions open only when you tap “Show suggestions”, and can be turned off', hi: 'टू-डू सुझाव “सुझाव देखें” दबाने पर ही खुलते हैं, और बंद भी हो सकते हैं', hg: 'To-do suggestions “Suggestions dekho” dabane par hi khulte hain, aur band bhi ho sakte hain' },
  { en: 'Japa check: after a japa timer, say how many rounds, and see your minutes per round (about 6 to 6½ is steady)', hi: 'जप जाँच: जप टाइमर के बाद माला गिनें और एक माला के मिनट देखें (6–6½ अच्छी गति)', hg: 'Japa check: japa timer ke baad mala bataao, aur ek mala ke minute dekho (6–6½ achhi gati)' },
  { en: 'Reports like a bank statement: today, a week, 15 days, this month or any dates, as a picture, PDF or text', hi: 'बैंक स्टेटमेंट जैसी रिपोर्ट: आज, हफ़्ता, 15 दिन, महीना या कोई भी तारीख़; तस्वीर, PDF या टेक्स्ट', hg: 'Bank statement jaisi report: aaj, hafta, 15 din, mahina ya koi bhi date; photo, PDF ya text' },
  { en: 'A cleaner Profile: every setting on its own page, and Delete account kept apart in a Danger zone', hi: 'साफ़ प्रोफ़ाइल: हर सेटिंग का अपना पेज, और अकाउंट मिटाना अलग “सावधान” हिस्से में', hg: 'Saaf Profile: har setting ka apna page, aur Delete account alag Danger zone mein' },
  { en: 'To-do suggestions from your last two weeks', hi: 'पिछले दो हफ़्तों से टू-डू सुझाव', hg: 'Pichhle do hafton se to-do suggestions' },
  { en: 'Timers stay in the notification bar with their tag’s icon until you stop them', hi: 'टाइमर अपने टैग के आइकन के साथ नोटिफ़िकेशन बार में रुकने तक रहते हैं', hg: 'Timer apne tag ke icon ke saath notification bar mein band karne tak rehte hain' },
  { en: 'Share a card with a verse of Śrīla Prabhupāda; long-press the app icon for quick timers', hi: 'श्रील प्रभुपाद के श्लोक वाला कार्ड शेयर करें; जल्दी टाइमर के लिए ऐप आइकन दबाकर रखें', hg: 'Śrīla Prabhupāda ke shlok wala card share karo; jaldi timer ke liye app icon daba ke rakho' },
  { en: 'Your day: the dial stays in view while you scroll, and the page behind no longer moves', hi: 'आपका दिन: स्क्रॉल करते समय चक्र दिखता रहता है, और पीछे का पेज नहीं हिलता', hg: 'Your day: scroll karte waqt chakra dikhta rehta hai, aur peeche ka page nahi hilta' },
]

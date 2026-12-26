// Activity categories (Krishna theme colours)
export const KINDS = {
  bhakti: { label: 'Devotion', color: '#0e8a83', soft: '#e6f5f3' },
  duty: { label: 'Duties', color: '#4f6bd8', soft: '#eef1fc' },
  body: { label: 'Body care', color: '#9aa3b5', soft: '#f2f4f8' },
  waste: { label: 'Time lost', color: '#e0445a', soft: '#fdeef0' },
}

// `icon` is a Lucide icon name, mapped in components/icons.jsx
export const DEFAULT_ACTIVITIES = [
  { id: 'japa', label: 'Japa', icon: 'CircleDot', kind: 'bhakti' },
  { id: 'shravan', label: 'Hearing', icon: 'Headphones', kind: 'bhakti' },
  { id: 'pathan', label: 'Reading', icon: 'BookOpen', kind: 'bhakti' },
  { id: 'seva', label: 'Service', icon: 'HandHeart', kind: 'bhakti' },
  { id: 'kirtan', label: 'Kirtan / Ārati', icon: 'Music', kind: 'bhakti' },
  { id: 'darshan', label: 'Temple', icon: 'Landmark', kind: 'bhakti' },
  { id: 'padhai', label: 'Study / Classes', icon: 'GraduationCap', kind: 'duty' },
  { id: 'kaam', label: 'Work', icon: 'Briefcase', kind: 'duty' },
  { id: 'ghar', label: 'Household', icon: 'House', kind: 'duty' },
  { id: 'travel', label: 'Commute', icon: 'Bus', kind: 'duty' },
  { id: 'prasad', label: 'Meals', icon: 'Utensils', kind: 'body' },
  { id: 'snan', label: 'Bath / Getting ready', icon: 'ShowerHead', kind: 'body' },
  { id: 'vyayam', label: 'Exercise', icon: 'Dumbbell', kind: 'body' },
  { id: 'neend', label: 'Sleep / Nap', icon: 'Moon', kind: 'body' },
  { id: 'aaram', label: 'Rest', icon: 'Sofa', kind: 'body' },
  { id: 'phone', label: 'Phone / Social media', icon: 'Smartphone', kind: 'waste' },
  { id: 'gossip', label: 'Idle talk', icon: 'MessagesSquare', kind: 'waste' },
  { id: 'tv', label: 'TV / Streaming', icon: 'Tv', kind: 'waste' },
  { id: 'khali', label: 'Drifting', icon: 'Hourglass', kind: 'waste' },
]
// backwards-compatible exports
export const ACTIVITIES = DEFAULT_ACTIVITIES
export const ACT = Object.fromEntries(DEFAULT_ACTIVITIES.map(a => [a.id, a]))

/** Every tag the user may see (defaults minus hidden, plus their own), and a lookup that
 *  also resolves deleted custom tags so old entries keep their category. */
export function activitiesFor(profile) {
  const hidden = new Set(profile?.hiddenActs || [])
  const colors = profile?.tagColors || {}
  // every tag carries its colour: the one you picked, or its category's
  const paint = a => ({ ...a, color: colors[a.id] || KINDS[a.kind]?.color || '#9aa3b5' })
  const custom = (profile?.customActs || []).map(a => paint({ icon: 'Tag', ...a, custom: true }))
  const defaults = DEFAULT_ACTIVITIES.map(paint)
  const visible = [...defaults.filter(a => !hidden.has(a.id)), ...custom.filter(a => !a.archived)]
  const map = Object.fromEntries([...defaults, ...custom].map(a => [a.id, a]))
  return { visible, map }
}

export const TRIGGERS = [
  { id: 'dost', label: 'Friends / chatting', icon: 'Users' },
  { id: 'phone', label: 'Phone', icon: 'Smartphone' },
  { id: 'past', label: 'Dwelling on the past', icon: 'History' },
  { id: 'paisa', label: 'Money / business talk', icon: 'Wallet' },
  { id: 'gussa', label: 'Anger / argument', icon: 'Flame' },
  { id: 'aalas', label: 'Laziness / oversleeping', icon: 'BedDouble' },
  { id: 'khana', label: 'Overeating', icon: 'UtensilsCrossed' },
  { id: 'other', label: 'Other', icon: 'PenLine' },
]
export const TRIG = Object.fromEntries(TRIGGERS.map(t => [t.id, t]))

export const JAPA_QUALITY = [
  { id: 'dhyaan', label: 'Seated, attentive', good: true },
  { id: 'chalte', label: 'While walking' },
  { id: 'travel', label: 'While travelling' },
  { id: 'screen', label: 'With TV / phone', bad: true },
  { id: 'distract', label: 'Often distracted', bad: true },
]

/**
 * Pace of japa: minutes for one round of 108 names. About 6 to 6½ minutes is a steady, attentive
 * pace; much faster usually means the words are rushed, much slower that the mind or body drifted off.
 */
export function japaPace(minPerRound) {
  const m = Number(minPerRound)
  if (!m || !isFinite(m)) return null
  if (m < 4.5) return { key: 'rushed', tone: 'bad', label: { en: 'Too fast', hi: 'बहुत तेज़', hg: 'Bahut tez' }, tip: { en: 'The names may be getting rushed. Slow down and hear each word.', hi: 'नाम जल्दबाज़ी में निकल रहे होंगे। धीरे जपें और हर शब्द सुनें।', hg: 'Naam jaldi-jaldi nikal rahe honge. Dheere japo, har shabd suno.' } }
  if (m < 5.75) return { key: 'quick', tone: 'warn', label: { en: 'A little fast', hi: 'थोड़ा तेज़', hg: 'Thoda tez' }, tip: { en: 'Close to a good pace. A little slower, with clear pronunciation.', hi: 'अच्छी गति के पास। थोड़ा धीमे, साफ़ उच्चारण के साथ।', hg: 'Achhi gati ke paas. Thoda dheere, saaf uchchaaran ke saath.' } }
  if (m <= 7) return { key: 'steady', tone: 'good', label: { en: 'Steady pace', hi: 'अच्छी गति', hg: 'Achhi gati' }, tip: { en: 'A steady, attentive pace (about 6 to 6½ minutes a round).', hi: 'स्थिर और ध्यानपूर्ण गति (एक माला लगभग 6–6½ मिनट)।', hg: 'Sthir aur dhyaan wali gati (ek mala lagbhag 6–6½ minute).' } }
  if (m <= 8.5) return { key: 'slow', tone: 'warn', label: { en: 'A little slow', hi: 'थोड़ा धीमा', hg: 'Thoda dheema' }, tip: { en: 'Did the mind wander, or were there pauses? Sit up straight and keep hearing.', hi: 'क्या मन भटका या बीच में रुकावट आई? सीधे बैठें और सुनते रहें।', hg: 'Kya mann bhatka ya beech mein ruke? Seedhe baitho aur sunte raho.' } }
  return { key: 'drowsy', tone: 'bad', label: { en: 'Very slow', hi: 'बहुत धीमा', hg: 'Bahut dheema' }, tip: { en: 'Much slower than usual: perhaps sleepy or distracted. Chant standing or walking when drowsy.', hi: 'सामान्य से बहुत धीमा: शायद नींद या ध्यान भटका। नींद आए तो खड़े होकर या चलते हुए जपें।', hg: 'Normal se bahut dheema: shayad neend ya dhyaan bhatka. Neend aaye toh khade hokar ya chalte hue japo.' } }
}

export function japaStars(doneMin) {
  if (doneMin == null) return 0
  if (doneMin <= 7 * 60) return 5
  if (doneMin <= 10 * 60) return 4
  if (doneMin <= 13 * 60) return 3
  if (doneMin <= 21 * 60) return 2
  return 1
}

export const PRABHUPADA = 'Śrīla Prabhupāda'

// Verses that Śrīla Prabhupāda explains in his books. The Sanskrit is the original text;
// `gist` is a short summary in our own words. His translation and purport open on vedabase.io.
const VB = 'https://vedabase.io/en/library/'
export const VERSES = [
  { ref: 'Śrīmad-Bhāgavatam 2.3.17', url: VB + 'sb/2/3/17/', text: 'āyur harati vai puṁsām\nudyann astaṁ ca yann asau\ntasyarte yat-kṣaṇo nīta\nuttama-śloka-vārtayā', gist: 'Each sunrise and sunset takes away a person’s lifetime, except the moments spent in topics of the Lord.', tags: ['time', 'general'] },
  { ref: 'Bhagavad-gītā 6.17', url: VB + 'bg/6/17/', text: 'yuktāhāra-vihārasya\nyukta-ceṣṭasya karmasu\nyukta-svapnāvabodhasya\nyogo bhavati duḥkha-hā', gist: 'Regulated eating, recreation, work, sleep and wakefulness make yoga a remover of all misery.', tags: ['sleep', 'time', 'general'] },
  { ref: 'Bhagavad-gītā 6.16', url: VB + 'bg/6/16/', text: 'nāty-aśnatas tu yogo ’sti\nna caikāntam anaśnataḥ\nna cāti-svapna-śīlasya\njāgrato naiva cārjuna', gist: 'Yoga is not possible for one who eats or sleeps too much, or too little.', tags: ['sleep', 'khana', 'aalas'] },
  { ref: 'Bhagavad-gītā 6.5', url: VB + 'bg/6/5/', text: 'uddhared ātmanātmānaṁ\nnātmānam avasādayet\nātmaiva hy ātmano bandhur\nātmaiva ripur ātmanaḥ', gist: 'Lift yourself up with the mind, never degrade yourself. The mind is the friend of the self, and also its enemy.', tags: ['mind', 'general'] },
  { ref: 'Bhagavad-gītā 6.26', url: VB + 'bg/6/26/', text: 'yato yato niścalati\nmanaś cañcalam asthiram\ntatas tato niyamyaitad\nātmany eva vaśaṁ nayet', gist: 'Wherever the flickering, unsteady mind wanders, bring it back under the control of the self.', tags: ['japa', 'mind', 'phone'] },
  { ref: 'Bhagavad-gītā 6.35', url: VB + 'bg/6/35/', text: 'asaṁśayaṁ mahā-bāho\nmano durnigrahaṁ calam\nabhyāsena tu kaunteya\nvairāgyeṇa ca gṛhyate', gist: 'The restless mind is hard to curb, but it is controlled by steady practice and detachment.', tags: ['mind', 'phone', 'japa'] },
  { ref: 'Bhagavad-gītā 2.62', url: VB + 'bg/2/62/', text: 'dhyāyato viṣayān puṁsaḥ\nsaṅgas teṣūpajāyate\nsaṅgāt sañjāyate kāmaḥ\nkāmāt krodho ’bhijāyate', gist: 'Dwelling on sense objects breeds attachment; from attachment comes desire, and from desire, anger.', tags: ['phone', 'trigger', 'gussa'] },
  { ref: 'Bhagavad-gītā 16.21', url: VB + 'bg/16/21/', text: 'tri-vidhaṁ narakasyedaṁ\ndvāraṁ nāśanam ātmanaḥ\nkāmaḥ krodhas tathā lobhas\ntasmād etat trayaṁ tyajet', gist: 'Lust, anger and greed are three gates that degrade the soul. Every sane person should give them up.', tags: ['gussa', 'paisa', 'trigger'] },
  { ref: 'Bhagavad-gītā 5.23', url: VB + 'bg/5/23/', text: 'śaknotīhaiva yaḥ soḍhuṁ\nprāk śarīra-vimokṣaṇāt\nkāma-krodhodbhavaṁ vegaṁ\nsa yuktaḥ sa sukhī naraḥ', gist: 'One who can tolerate the urges of desire and anger in this life is a yogī, and truly happy.', tags: ['gussa', 'past', 'vyavhaar'] },
  { ref: 'Bhagavad-gītā 17.15', url: VB + 'bg/17/15/', text: 'anudvega-karaṁ vākyaṁ\nsatyaṁ priya-hitaṁ ca yat\nsvādhyāyābhyasanaṁ caiva\nvāṅ-mayaṁ tapa ucyate', gist: 'Austerity of speech: words that do not agitate, that are truthful, pleasing and beneficial, and regular study of scripture.', tags: ['gossip', 'dost', 'vyavhaar'] },
  { ref: 'Bhagavad-gītā 12.13', url: VB + 'bg/12/13/', text: 'adveṣṭā sarva-bhūtānāṁ\nmaitraḥ karuṇa eva ca\nnirmamo nirahaṅkāraḥ\nsama-duḥkha-sukhaḥ kṣamī', gist: 'Dear to the Lord is one who envies no one, is a kind friend to all, free from false ego, and forgiving.', tags: ['vyavhaar'] },
  { ref: 'Bhagavad-gītā 9.14', url: VB + 'bg/9/14/', text: 'satataṁ kīrtayanto māṁ\nyatantaś ca dṛḍha-vratāḥ\nnamasyantaś ca māṁ bhaktyā\nnitya-yuktā upāsate', gist: 'Great souls are always chanting, striving with determination and firm vows, bowing down with devotion.', tags: ['japa', 'general'] },
  { ref: 'Bhagavad-gītā 9.22', url: VB + 'bg/9/22/', text: 'ananyāś cintayanto māṁ\nye janāḥ paryupāsate\nteṣāṁ nityābhiyuktānāṁ\nyoga-kṣemaṁ vahāmy aham', gist: 'For those who worship the Lord with exclusive devotion, He carries what they lack and preserves what they have.', tags: ['general'] },
  { ref: 'Bhagavad-gītā 9.27', url: VB + 'bg/9/27/', text: 'yat karoṣi yad aśnāsi\nyaj juhoṣi dadāsi yat\nyat tapasyasi kaunteya\ntat kuruṣva mad-arpaṇam', gist: 'Whatever you do, eat, offer, give or undertake as austerity, do it as an offering to Kṛṣṇa.', tags: ['duty', 'general'] },
  { ref: 'Bhagavad-gītā 10.9', url: VB + 'bg/10/9/', text: 'mac-cittā mad-gata-prāṇā\nbodhayantaḥ parasparam\nkathayantaś ca māṁ nityaṁ\ntuṣyanti ca ramanti ca', gist: 'Devotees fix their minds and lives on Kṛṣṇa, and find great joy in enlightening one another about Him.', tags: ['dost', 'shravan'] },
  { ref: 'Bhagavad-gītā 3.8', url: VB + 'bg/3/8/', text: 'niyataṁ kuru karma tvaṁ\nkarma jyāyo hy akarmaṇaḥ\nśarīra-yātrāpi ca te\nna prasiddhyed akarmaṇaḥ', gist: 'Perform your prescribed duty, for action is better than inaction. Without work one cannot even maintain the body.', tags: ['duty', 'aalas'] },
  { ref: 'Bhagavad-gītā 18.65', url: VB + 'bg/18/65/', text: 'man-manā bhava mad-bhakto\nmad-yājī māṁ namaskuru\nmām evaiṣyasi satyaṁ te\npratijāne priyo ’si me', gist: 'Always think of Me, become My devotee, worship Me and bow to Me. You will surely come to Me, for you are dear to Me.', tags: ['general', 'japa'] },
  { ref: 'Bhagavad-gītā 18.66', url: VB + 'bg/18/66/', text: 'sarva-dharmān parityajya\nmām ekaṁ śaraṇaṁ vraja\nahaṁ tvāṁ sarva-pāpebhyo\nmokṣayiṣyāmi mā śucaḥ', gist: 'Give up all varieties of religion and simply surrender to Kṛṣṇa. He will protect you from all reactions; do not fear.', tags: ['general', 'past'] },
  { ref: 'Śrīmad-Bhāgavatam 1.2.6', url: VB + 'sb/1/2/6/', text: 'sa vai puṁsāṁ paro dharmo\nyato bhaktir adhokṣaje\nahaituky apratihatā\nyayātmā suprasīdati', gist: 'The highest duty is devotional service to the Lord, unmotivated and uninterrupted, which fully satisfies the self.', tags: ['general'] },
  { ref: 'Śrīmad-Bhāgavatam 1.2.17', url: VB + 'sb/1/2/17/', text: 'śṛṇvatāṁ sva-kathāḥ kṛṣṇaḥ\npuṇya-śravaṇa-kīrtanaḥ\nhṛdy antaḥ-stho hy abhadrāṇi\nvidhunoti suhṛt satām', gist: 'When one hears His topics, Kṛṣṇa within the heart, the well-wisher of the devotee, cleanses away material desire.', tags: ['shravan'] },
  { ref: 'Śrīmad-Bhāgavatam 1.2.18', url: VB + 'sb/1/2/18/', text: 'naṣṭa-prāyeṣv abhadreṣu\nnityaṁ bhāgavata-sevayā\nbhagavaty uttama-śloke\nbhaktir bhavati naiṣṭhikī', gist: 'By regular hearing of the Bhāgavatam and service to the devotee, what is inauspicious in the heart is nearly destroyed and fixed devotion arises.', tags: ['shravan', 'pathan'] },
  { ref: 'Śrīmad-Bhāgavatam 7.6.1', url: VB + 'sb/7/6/1/', text: 'kaumāra ācaret prājño\ndharmān bhāgavatān iha\ndurlabhaṁ mānuṣaṁ janma\ntad apy adhruvam arthadam', gist: 'An intelligent person should practise devotional service from early youth. Human life is rare, temporary, yet able to give the highest goal.', tags: ['time', 'general'] },
  { ref: 'Śrīmad-Bhāgavatam 11.2.42', url: VB + 'sb/11/2/42/', text: 'bhaktiḥ pareśānubhavo viraktir\nanyatra caiṣa trika eka-kālaḥ\nprapadyamānasya yathāśnataḥ syus\ntuṣṭiḥ puṣṭiḥ kṣud-apāyo ’nu-ghāsam', gist: 'Devotion, realization of the Lord and detachment grow together, just as each bite of a meal brings satisfaction, nourishment and relief from hunger.', tags: ['general'] },
  { ref: 'Śrīmad-Bhāgavatam 10.14.8', url: VB + 'sb/10/14/8/', text: 'tat te ’nukampāṁ su-samīkṣamāṇo\nbhuñjāna evātma-kṛtaṁ vipākam\nhṛd-vāg-vapurbhir vidadhan namas te\njīveta yo mukti-pade sa dāya-bhāk', gist: 'One who sees difficulties as the Lord’s mercy, accepts the results of past deeds and keeps offering respects with heart, words and body becomes a rightful heir to liberation.', tags: ['vyavhaar', 'past'] },
  { ref: 'Śikṣāṣṭaka 3 (Cc. Antya 20.21)', url: VB + 'cc/antya/20/21/', text: 'tṛṇād api sunīcena\ntaror api sahiṣṇunā\namāninā mānadena\nkīrtanīyaḥ sadā hariḥ', gist: 'Humbler than a blade of grass, more tolerant than a tree, expecting no honour yet offering it to all: in this mood one can always chant the holy name.', tags: ['vyavhaar', 'japa', 'gussa'] },
  { ref: 'Caitanya-caritāmṛta Ādi 17.21', url: VB + 'cc/adi/17/21/', text: 'harer nāma harer nāma\nharer nāmaiva kevalam\nkalau nāsty eva nāsty eva\nnāsty eva gatir anyathā', gist: 'In this age the holy name of the Lord is the only way. There is no other way, no other way, no other way.', tags: ['japa', 'general'] },
  { ref: 'Nectar of Instruction 1', url: VB + 'noi/1/', text: 'vāco vegaṁ manasaḥ krodha-vegaṁ\njihvā-vegam udaropastha-vegam\netān vegān yo viṣaheta dhīraḥ\nsarvām apīmāṁ pṛthivīṁ sa śiṣyāt', gist: 'A sober person who controls the urges of speech, mind, anger, tongue, belly and genitals is qualified to guide the whole world.', tags: ['trigger', 'gussa', 'khana', 'phone'] },
  { ref: 'Nectar of Instruction 2', url: VB + 'noi/2/', text: 'atyāhāraḥ prayāsaś ca\nprajalpo niyamāgrahaḥ\njana-saṅgaś ca laulyaṁ ca\nṣaḍbhir bhaktir vinaśyati', gist: 'Overeating, over-endeavouring, idle talk, rigid or lax rules, worldly company and greed: these six spoil devotion.', tags: ['gossip', 'dost', 'khana', 'paisa'] },
  { ref: 'Nectar of Instruction 3', url: VB + 'noi/3/', text: 'utsāhān niścayād dhairyāt\ntat-tat-karma-pravartanāt\nsaṅga-tyāgāt sato vṛtteḥ\nṣaḍbhir bhaktiḥ prasidhyati', gist: 'Enthusiasm, confidence, patience, following the principles, giving up bad association and following the saintly: these six make devotion succeed.', tags: ['general', 'japa'] },
]

export function verseOfDay(dateStr) {
  const n = dateStr.split('-').join('') * 1
  return VERSES[n % VERSES.length]
}
export function verseFor(tag, seed = 0) {
  const list = VERSES.filter(v => v.tags.includes(tag))
  return (list.length ? list : VERSES)[seed % (list.length || VERSES.length)]
}

/** Colours offered for tags. */
export const TAG_COLORS = ['#0e8a83', '#16a34a', '#65a30d', '#c99a2e', '#ea7a1e', '#e0445a', '#db2777', '#9333ea', '#4f6bd8', '#0284c7', '#475569', '#9aa3b5']

/** A light tap on phones that support it. */
export const buzz = (ms = 8) => { try { navigator.vibrate?.(ms) } catch {} }

// Data layer. Real mode: Firebase Auth + Firestore (offline cache on).
// Demo mode (config not filled): everything in this browser's localStorage.
import { firebaseConfig, DEMO } from '../config.js'
import { addDays, iso, fromMin } from './time.js'

/**
 * Firestore writes land in the phone's local copy at once, but their promise waits for the server.
 * On a slow or patchy connection that made buttons look stuck. So the app waits at most ~1 s:
 * a quick failure is still reported; a slow write keeps syncing in the background.
 */
function quick(p) {
  p.catch(e => { console.error(e); window.dispatchEvent(new CustomEvent('bk-save-error', { detail: e?.code || e?.message })) })
  return Promise.race([p, new Promise(r => setTimeout(r, 1200))])
}

let impl = null

/* ------------------------------ Demo ------------------------------ */
const ls = {
  get: k => { try { return JSON.parse(localStorage.getItem('bk:' + k)) } catch { return null } },
  set: (k, v) => { try { localStorage.setItem('bk:' + k, JSON.stringify(v)) } catch (e) { console.warn(e) } },
  del: k => { try { localStorage.removeItem('bk:' + k) } catch {} },
  keys: p => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('bk:' + p)) out.push(k.slice(3 + p.length)) } } catch {} return out },
}

function demoImpl() {
  const user = { uid: 'demo', email: 'demo@bhakti.local', emailVerified: true, displayName: 'Demo Devotee', demo: true }
  let listeners = []
  let signed = ls.get('signed') ?? false
  const emit = () => listeners.forEach(cb => cb(signed ? user : null))
  return {
    demo: true,
    onUser(cb) { listeners.push(cb); setTimeout(() => cb(signed ? user : null), 0); return () => (listeners = listeners.filter(x => x !== cb)) },
    async signIn() { signed = true; ls.set('signed', true); emit() },
    async register() { signed = true; ls.set('signed', true); emit() },
    async google() { signed = true; ls.set('signed', true); emit() },
    async signOut() { signed = false; ls.set('signed', false); emit() },
    async resetPassword() {},
    async sendVerify() {},
    async reloadUser() { return user },
    async getProfile() { return ls.get('profile') },
    async saveProfile(p) { ls.set('profile', { ...(ls.get('profile') || {}), ...p }) },
    async getDay(date) { return ls.get('day:' + date) },
    async saveDay(date, d) { ls.set('day:' + date, { ...d, date }) },
    async listDays(from, to) { const out = {}; for (const k of ls.keys('day:')) if (k >= from && k <= to) out[k] = ls.get('day:' + k); return out },
    async allDays() { const out = {}; for (const k of ls.keys('day:')) out[k] = ls.get('day:' + k); return out },
    async getReview(id) { return ls.get('review:' + id) },
    async saveReview(id, r) { ls.set('review:' + id, r) },
    async listReviews() { return ls.keys('review:').sort().reverse().map(id => ({ id, ...ls.get('review:' + id) })) },
    async getPhoto(which = 'photo') { return ls.get(which) },
    async savePhoto(dataUrl, which = 'photo') { dataUrl ? ls.set(which, dataUrl) : ls.del(which) },
    async saveInsight(id, r) { ls.set('insight:' + id, r) },
    async listInsights() { return ls.keys('insight:').map(id => ({ id, ...ls.get('insight:' + id) })).sort((a, b) => b.at - a.at) },
    async deleteInsight(id) { ls.del('insight:' + id) },
    async listMentees() { return [] },
    async saveToken() {},
    async resetDemo() { for (const k of ls.keys('')) if (k !== 'signed') ls.del(k) },
    seedDemo,
  }
}

/** Fills ~75 days of realistic sample data so the analysis screens can be explored. */
async function seedDemo(profile) {
  const today = iso(new Date())
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
  const pick = a => a[Math.floor(Math.random() * a.length)]
  for (let i = 75; i >= 1; i--) {
    const date = addDays(today, -i)
    if (Math.random() < 0.1) continue // a few missed days
    const better = i < 30 // recent month a bit better
    const wake = rnd(better ? 225 : 240, better ? 270 : 320)
    const blocks = {
      0: { acts: { japa: rnd(60, 120), snan: 20, kirtan: rnd(0, 30), shravan: rnd(0, 40), phone: better ? rnd(0, 15) : rnd(0, 45) }, q: rnd(3, 5) },
      1: { acts: { padhai: rnd(120, 180), prasad: 30, pathan: rnd(0, 30), phone: rnd(0, 30), travel: rnd(0, 30) }, q: rnd(3, 4) },
      2: { acts: { padhai: rnd(60, 150), prasad: 30, neend: Math.random() < (better ? 0.3 : 0.6) ? rnd(45, 120) : 0, phone: rnd(10, 60), gossip: rnd(0, 40) }, q: rnd(2, 4) },
      3: { acts: { seva: rnd(0, 60), ghar: rnd(0, 45), padhai: rnd(30, 90), gossip: rnd(0, 45), tv: rnd(0, 30), darshan: rnd(0, 30) }, q: rnd(2, 4) },
      4: { acts: { pathan: rnd(0, 40), prasad: 20, phone: rnd(10, 60), shravan: rnd(0, 20) }, q: rnd(2, 4) },
    }
    for (const b of Object.values(blocks)) for (const k of Object.keys(b.acts)) if (!b.acts[k]) delete b.acts[k]
    const rounds = Math.random() < (better ? 0.85 : 0.65) ? 16 : rnd(8, 15)
    const gaya = []
    if (Math.random() < 0.5) gaya.push({ t: pick(['phone', 'dost', 'phone', 'past', 'gussa', 'aalas']), min: pick([15, 30, 45, 60]), b: rnd(1, 4) })
    await impl.saveDay(date, {
      wakeAt: fromMin(wake), sleptAt: fromMin(rnd(1275, 1350)),
      blocks,
      japa: { rounds, doneAt: fromMin(rnd(better ? 390 : 420, better ? 600 : 780)), quality: Math.random() < 0.7 ? ['dhyaan'] : [pick(['chalte', 'screen', 'distract'])], focus: rnd(2, 5) },
      gaya,
      diary: Math.random() < 0.4 ? pick(['Morning japa was attentive; dozed off in the afternoon.', 'Lost two hours with friends after class.', 'Went to the temple; the kirtan was absorbing.', 'Scrolling reels at night, so reading was skipped.']) : '',
      vyavhaar: Math.random() < 0.3 ? { happened: true, response: pick(['fal', 'chup', 'patthar']) } : { happened: false },
      lectures: Math.random() < 0.7 ? [pick([
        { speaker: 'Śrīla Prabhupāda', title: 'Bhagavad-gītā 2.13, London 1973', min: 35, learning: 'I am not this body.' },
        { speaker: 'Śrīla Prabhupāda', title: 'Śrīmad-Bhāgavatam 1.2.6', min: 30, learning: 'Devotion must be unmotivated and uninterrupted.' },
        { speaker: 'Amarendra Prabhu', title: 'Where is your time going?', min: 11, learning: 'Review my books every Ekādaśī.' },
        { speaker: 'Temple class', title: 'Śrīmad-Bhāgavatam morning class', min: 45, learning: '' },
      ])] : [],
      title: Math.random() < 0.25 ? pick(['Day of steady japa', 'Lost the afternoon', 'Temple day', 'Grateful day']) : '',
      todos: [{ id: 'r1', text: '16 rounds', done: rounds >= 16, routine: true }, { id: 'r2', text: 'Read 20 minutes', done: Math.random() < 0.6, routine: true }, { id: 't' + i, text: pick(['Finish assignment', 'Call home', 'Temple seva', 'Lab report']), done: Math.random() < 0.5 }],
      screen: i < 40 && Math.random() < 0.85 ? (() => { const apps = [{ name: 'YouTube', min: rnd(20, better ? 70 : 140) }, { name: 'Instagram', min: rnd(10, better ? 40 : 100) }, { name: 'WhatsApp', min: rnd(15, 50) }, { name: 'Chrome', min: rnd(10, 40) }]; return { total: apps.reduce((a, x) => a + x.min, 0) + rnd(10, 40), apps } })() : undefined,
    })
  }
  await impl.saveProfile({ ...profile, speakers: ['Amarendra Prabhu', 'Temple class'], routine: [{ id: 'r1', text: '16 rounds' }, { id: 'r2', text: 'Read 20 minutes' }] })
}

/* ---------------------------- Firebase ---------------------------- */
async function firebaseImpl() {
  const { initializeApp } = await import('firebase/app')
  const A = await import('firebase/auth')
  const F = await import('firebase/firestore')
  const app = initializeApp(firebaseConfig)
  const auth = A.getAuth(app)
  let db
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }) }
  catch { db = F.getFirestore(app) }
  const me = () => auth.currentUser?.uid
  const u = uid => F.doc(db, 'users', uid || me())
  const clean = o => JSON.parse(JSON.stringify(o)) // drop undefined

  return {
    demo: false, app, auth,
    onUser: cb => A.onAuthStateChanged(auth, cb),
    signIn: (e, p) => A.signInWithEmailAndPassword(auth, e, p),
    async register(e, p, name) {
      const c = await A.createUserWithEmailAndPassword(auth, e, p)
      if (name) await A.updateProfile(c.user, { displayName: name })
      try { await A.sendEmailVerification(c.user) } catch {}
      return c
    },
    google: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()),
    signOut: () => A.signOut(auth),
    resetPassword: e => A.sendPasswordResetEmail(auth, e),
    sendVerify: () => A.sendEmailVerification(auth.currentUser),
    async reloadUser() { await auth.currentUser?.reload(); return auth.currentUser },
    async getProfile(uid) { const s = await F.getDoc(u(uid)); return s.exists() ? s.data() : null },
    async saveProfile(p) {
      const data = clean({ ...p, email: (auth.currentUser.email || '').toLowerCase() })
      if ('mentorEmail' in p) data.mentorEmail = (p.mentorEmail || '').trim().toLowerCase()
      // mergeFields replaces each given top-level field entirely (so removed timers / tags really disappear)
      await quick(F.setDoc(u(), data, { mergeFields: Object.keys(data) }))
    },
    async getDay(date, uid) { const s = await F.getDoc(F.doc(u(uid), 'days', date)); return s.exists() ? s.data() : null },
    // live: every device sees a change within a second, so nobody edits an old copy
    watchProfile: cb => F.onSnapshot(u(), s => cb(s.exists() ? s.data() : null), e => console.error(e)),
    watchDay: (date, cb) => F.onSnapshot(F.doc(u(), 'days', date), s => cb(s.exists() ? s.data() : null), e => console.error(e)),
    saveDay: (date, d) => quick(F.setDoc(F.doc(u(), 'days', date), clean({ ...d, date }))),
    async listDays(from, to, uid) {
      const q = F.query(F.collection(u(uid), 'days'), F.where(F.documentId(), '>=', from), F.where(F.documentId(), '<=', to))
      const s = await F.getDocs(q); const out = {}; s.forEach(d => (out[d.id] = d.data())); return out
    },
    async allDays(uid) { const s = await F.getDocs(F.collection(u(uid), 'days')); const out = {}; s.forEach(d => (out[d.id] = d.data())); return out },
    async getReview(id, uid) { const s = await F.getDoc(F.doc(u(uid), 'reviews', id)); return s.exists() ? s.data() : null },
    saveReview: (id, r) => F.setDoc(F.doc(u(), 'reviews', id), clean(r)),
    async listReviews(uid) { const s = await F.getDocs(F.collection(u(uid), 'reviews')); return s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.id < b.id ? 1 : -1)) },
    async getPhoto(which = 'photo') { const s = await F.getDoc(F.doc(u(), 'meta', which)); return s.exists() ? s.data().dataUrl : null },
    savePhoto: (dataUrl, which = 'photo') => F.setDoc(F.doc(u(), 'meta', which), { dataUrl: dataUrl || null }),
    saveInsight: (id, r) => F.setDoc(F.doc(u(), 'insights', id), clean(r)),
    async listInsights(uid) { const s = await F.getDocs(F.collection(u(uid), 'insights')); return s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.at - a.at) },
    deleteInsight: id => F.deleteDoc(F.doc(u(), 'insights', id)),
    async idToken() { return auth.currentUser?.getIdToken() },
    async listMentees() {
      const email = (auth.currentUser?.email || '').toLowerCase()
      const s = await F.getDocs(F.query(F.collection(db, 'users'), F.where('mentorEmail', '==', email)))
      return s.docs.map(d => ({ uid: d.id, name: d.data().name, email: d.data().email, ekadashi: d.data().ekadashi || [], wake: d.data().wake, bed: d.data().bed, roundsTarget: d.data().roundsTarget }))
    },
    async saveToken(token, extra = {}) { await F.setDoc(u(), { ...clean(extra), fcmTokens: F.arrayUnion(token) }, { merge: true }) },
    async removeTokens() { await F.setDoc(u(), { fcmTokens: [] }, { merge: true }) },
  }
}

export async function getStore() {
  if (!impl) impl = DEMO ? demoImpl() : await firebaseImpl()
  return impl
}
export const store = () => impl

// ============================================================
//  Yahan apni Firebase details daalo (README ka Step 2 dekho)
//  Jab tak ye "PASTE_..." rahega, app DEMO MODE me chalega:
//  sab data sirf isi phone/browser me save hoga.
// ============================================================
export const firebaseConfig = {
  apiKey: 'PASTE_API_KEY',
  authDomain: 'PASTE_PROJECT_ID.firebaseapp.com',
  projectId: 'PASTE_PROJECT_ID',
  storageBucket: 'PASTE_PROJECT_ID.firebasestorage.app',
  messagingSenderId: 'PASTE_SENDER_ID',
  appId: 'PASTE_APP_ID',
}

// Firebase console > Project settings > Cloud Messaging > Web Push certificates > Key pair
export const VAPID_KEY = 'PASTE_VAPID_KEY'

// Cloudflare Worker deploy karne ke baad milne wala URL (README Step 6), jaise
// https://bhakti-khata-reminders.<tumhara-naam>.workers.dev
export const WORKER_URL = 'PASTE_WORKER_URL'

export const DEMO = firebaseConfig.apiKey.startsWith('PASTE')

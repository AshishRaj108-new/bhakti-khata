export const firebaseConfig = {
  apiKey: 'AIzaSyBpRdi3CnWiOvTnnxbcfQP7BPhAdkTMp1o',
  authDomain: 'bhakti-khata.firebaseapp.com',
  projectId: 'bhakti-khata',
  storageBucket: 'bhakti-khata.firebasestorage.app',
  messagingSenderId: '579032470646',
  appId: '1:579032470646:web:d3476ac844ee6abdcf3b57',
}

// Firebase console > Project settings > Cloud Messaging > Web Push certificates > Key pair
export const VAPID_KEY = 'BIQvgHCyqu9GLw-lLvSJuMXVDKLM-V0_rtr1l4dBK-fW_i1ks6adTvDgEghkx4JUnGlNY8wA4qVs4vja6nqPznI'

// Cloudflare Worker URL (Part 3 me milega)
export const WORKER_URL = 'https://bhakti-khata-reminders.ashishraj1075.workers.dev'

export const DEMO = firebaseConfig.apiKey.startsWith('PASTE')
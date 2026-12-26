// Cloudflare Worker: every 15 minutes, sends block reminders through Firebase Cloud Messaging.
// Secrets/vars (see README Step 6): SERVICE_ACCOUNT (JSON), FIREBASE_PROJECT_ID, APP_URL
import { planForUser, messageFor, filledSet, localNow } from './logic.js'
import { decodeFields, encode } from './codec.js'

export default {
  async scheduled(_event, env, ctx) { ctx.waitUntil(run(env)) },
  async fetch(req, env) {
    const url = new URL(req.url)
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Content-Type': 'text/plain; charset=utf-8' }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    try {
      if (url.pathname === '/ai' && req.method === 'POST') return new Response(JSON.stringify(await ai(env, req)), { headers: { ...cors, 'Content-Type': 'application/json' } })
      if (url.pathname === '/snooze') return new Response(await snooze(env, url), { headers: cors })
      if (url.pathname === '/test') return new Response(await test(env, url), { headers: cors })
      if (url.pathname === '/run' && url.searchParams.get('k') === env.RUN_KEY && env.RUN_KEY) return new Response(JSON.stringify(await run(env)), { headers: cors })
      return new Response('Bhakti Khata reminder service is running.', { headers: cors })
    } catch (e) {
      return new Response('error: ' + e.message, { status: e.status || 500, headers: cors })
    }
  },
}

/* ------------------------------ main job ------------------------------ */
async function run(env) {
  const g = await google(env)
  const users = await g.listUsers()
  const now = Date.now()
  let sent = 0, failed = 0
  for (const u of users) try { // one account's trouble must not stop everyone else's reminders
    if (!u.notify || !(u.fcmTokens || []).length) continue
    const date0 = localNow(u, now).date
    // today's own wake / bed times move the blocks
    let day = { ...((await g.getDoc(`users/${u.uid}/days/${date0}`)) || {}), __date: date0 }
    const { date, due } = planForUser(u, now, day)
    if (!due.length) continue
    const notified = Object.fromEntries(Object.entries(u.notified || {}).filter(([k]) => k.startsWith(date)))
    let snoozeDone = false
    for (const item of due) {
      notified[item.key] = true
      if (item.kind === 'snooze') snoozeDone = true
      if (item.kind === 'block' || item.kind === 'snooze') {
        const d = item.kind === 'snooze' ? item.date : date
        day = day.__date === d ? day : { ...((await g.getDoc(`users/${u.uid}/days/${d}`)) || {}), __date: d }
        if (filledSet(day, u).has(item.block)) continue // already filled, no need to remind
      }
      const m = messageFor(item, u, filledSet(day, u), new Date(now).getUTCDate(), day)
      const data = { title: m.title, body: m.body, tag: m.tag, route: m.route || '', date: item.date || date, block: m.block != null ? String(m.block) : '' }
      if (m.block != null && u.snoozeKey && env.SELF_URL) data.snooze = `${env.SELF_URL}/snooze?u=${u.uid}&k=${u.snoozeKey}&b=${m.block}&d=${data.date}`
      const dead = await g.pushAll(u.fcmTokens, data)
      sent++
      if (dead.length) { u.fcmTokens = u.fcmTokens.filter(t => !dead.includes(t)); await g.patch(`users/${u.uid}`, { fcmTokens: u.fcmTokens }) }
    }
    const patch = { notified }
    if (snoozeDone) patch.snooze = null
    await g.patch(`users/${u.uid}`, patch)
  } catch (e) { failed++; console.error('reminder', u.uid, e.message) }
  return { users: users.length, sent, failed }
}

async function snooze(env, url) {
  const uid = url.searchParams.get('u'), k = url.searchParams.get('k')
  const b = Number(url.searchParams.get('b')), d = url.searchParams.get('d')
  if (!uid || !k || !(b >= 0 && b <= 4) || !/^\d{4}-\d{2}-\d{2}$/.test(d || '')) throw Object.assign(new Error('bad request'), { status: 400 })
  const g = await google(env)
  const u = await g.getDoc(`users/${uid}`)
  if (!u || u.snoozeKey !== k) throw Object.assign(new Error('forbidden'), { status: 403 })
  await g.patch(`users/${uid}`, { snooze: { date: d, block: b, until: Date.now() + 30 * 60000, sent: false } })
  return 'ok'
}

async function test(env, url) {
  const uid = url.searchParams.get('u'), k = url.searchParams.get('k')
  const g = await google(env)
  const u = await g.getDoc(`users/${uid}`)
  if (!u || !k || u.snoozeKey !== k) throw Object.assign(new Error('forbidden'), { status: 403 })
  if (!(u.fcmTokens || []).length) return 'No device is registered for this account.'
  const dead = await g.pushAll(u.fcmTokens, { title: 'Hare Kṛṣṇa', body: 'Reminders are working. You will be notified at the end of each block.', tag: 'test', block: '', route: '', date: '' })
  return `sent to ${u.fcmTokens.length - dead.length} device(s)`
}

/* --------------------------- Google APIs --------------------------- */
let tokenCache = null
async function google(env) {
  const sa = JSON.parse(env.SERVICE_ACCOUNT)
  const pid = env.FIREBASE_PROJECT_ID || sa.project_id
  if (!tokenCache || tokenCache.exp < Date.now() + 60000) tokenCache = await accessToken(sa)
  const auth = { Authorization: `Bearer ${tokenCache.token}` }
  const base = `https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents`
  const FIELDS = ['wake', 'bed', 'tzOffset', 'notify', 'fcmTokens', 'ekadashi', 'snoozeKey', 'snooze', 'notified', 'name', 'timers']

  return {
    async listUsers() {
      const out = []
      let pageToken = ''
      do {
        const q = new URLSearchParams({ pageSize: '300' })
        FIELDS.forEach(f => q.append('mask.fieldPaths', f))
        if (pageToken) q.set('pageToken', pageToken)
        const r = await fetch(`${base}/users?${q}`, { headers: auth })
        if (!r.ok) throw new Error('listUsers ' + r.status + ' ' + (await r.text()))
        const j = await r.json()
        for (const d of j.documents || []) out.push({ uid: d.name.split('/').pop(), ...decodeFields(d.fields) })
        pageToken = j.nextPageToken || ''
      } while (pageToken)
      return out
    },
    async getDoc(path) {
      const r = await fetch(`${base}/${path}`, { headers: auth })
      if (r.status === 404) return null
      if (!r.ok) throw new Error('getDoc ' + r.status)
      return decodeFields((await r.json()).fields)
    },
    async patch(path, obj) {
      const q = new URLSearchParams()
      Object.keys(obj).forEach(k => q.append('updateMask.fieldPaths', k))
      const fields = {}
      for (const [k, v] of Object.entries(obj)) if (v !== null && v !== undefined) fields[k] = encode(v)
      const r = await fetch(`${base}/${path}?${q}`, { method: 'PATCH', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) })
      if (!r.ok) throw new Error('patch ' + r.status + ' ' + (await r.text()))
    },
    /** Send to every token; returns the tokens that are no longer valid. */
    async pushAll(tokens, data) {
      const dead = []
      await Promise.all(tokens.map(async token => {
        const r = await fetch(`https://fcm.googleapis.com/v1/projects/${pid}/messages:send`, {
          method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: { token, data, webpush: { headers: { Urgency: 'high', TTL: '3600' } } } }),
        })
        if (!r.ok) {
          const t = await r.text()
          if (r.status === 404 || /UNREGISTERED|registration-token-not-registered|INVALID_ARGUMENT/.test(t)) dead.push(token)
          else console.warn('fcm', r.status, t)
        }
      }))
      return dead
    },
  }
}

async function accessToken(sa) {
  const now = Math.floor(Date.now() / 1000)
  const b64 = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const header = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = b64(JSON.stringify({
    iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging',
  }))
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0))
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${header}.${claim}`)))
  const jwt = `${header}.${claim}.${b64(String.fromCharCode(...sig))}`
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}` })
  if (!r.ok) throw new Error('oauth ' + r.status + ' ' + (await r.text()))
  const j = await r.json()
  return { token: j.access_token, exp: Date.now() + j.expires_in * 1000 }
}


/* ------------------------- Free AI review (Gemini) ------------------------- */
const AI_DAILY_LIMIT = 15
async function ai(env, req) {
  if (!env.GEMINI_API_KEY && !env.AI) throw Object.assign(new Error('AI is not configured on the server (no GEMINI_API_KEY and no [ai] binding).'), { status: 501 })
  const uid = await verifyIdToken(env, (req.headers.get('Authorization') || '').replace(/^Bearer /, ''))
  const body = await req.json()
  const prompt = body.prompt
  if (!prompt || typeof prompt !== 'string' || prompt.length > 60000) throw Object.assign(new Error('bad prompt'), { status: 400 })
  if (JSON.stringify(body.images || []).length > 8e6) throw Object.assign(new Error('Images are too large.'), { status: 413 })
  const g = await google(env)
  const u = (await g.getDoc(`users/${uid}`)) || {}
  const today = new Date().toISOString().slice(0, 10)
  const used = u.aiUsage?.date === today ? Number(u.aiUsage.count) || 0 : 0
  if (used >= AI_DAILY_LIMIT) throw Object.assign(new Error(`Daily AI limit reached (${AI_DAILY_LIMIT}). Try again tomorrow.`), { status: 429 })
  const parts = [{ text: prompt }]
  for (const im of (body.images || []).slice(0, 3)) if (im?.data && /^image\//.test(im.mime || '')) parts.push({ inline_data: { mime_type: im.mime, data: im.data } })
  const { text, model } = await askAI(env, parts, !!body.json)
  await g.patch(`users/${uid}`, { aiUsage: { date: today, count: used + 1 } })
  return { text, model }
}

/** Verify a Firebase Auth ID token (RS256) and return its uid. */
let jwks = null
async function verifyIdToken(env, token) {
  const bad = () => Object.assign(new Error('Please sign in again.'), { status: 401 })
  const parts = token.split('.')
  if (parts.length !== 3) throw bad()
  const dec = x => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))
  const header = dec(parts[0]), claims = dec(parts[1])
  const pid = env.FIREBASE_PROJECT_ID
  const now = Date.now() / 1000
  if (claims.aud !== pid || claims.iss !== `https://securetoken.google.com/${pid}` || !(claims.exp > now) || !claims.sub) throw bad()
  if (!jwks || jwks.exp < Date.now()) {
    const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
    jwks = { keys: (await r.json()).keys, exp: Date.now() + 3600e3 }
  }
  const jwk = jwks.keys.find(k => k.kid === header.kid)
  if (!jwk) throw bad()
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
  const sig = Uint8Array.from(atob(parts[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, new TextEncoder().encode(`${parts[0]}.${parts[1]}`))
  if (!ok) throw bad()
  return claims.sub
}

/**
 * Calls Gemini, trying models in order. Google retires model names over time, and new
 * free-tier projects cannot use some older ones, so a "not found" moves on to the next model.
 */
const MODELS = ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite']
async function gemini(env, parts, json) {
  const list = [...new Set([env.GEMINI_MODEL, ...MODELS].filter(Boolean))]
  // a key pasted with quotes or spaces around it is the most common setup mistake
  const key = String(env.GEMINI_API_KEY || '').trim().replace(/^['"]+|['"]+$/g, '').trim()
  if (!key) throw Object.assign(new Error('The Gemini API key is not set. In the worker folder run: npx wrangler secret put GEMINI_API_KEY'), { status: 502 })
  let lastErr = ''
  for (const model of list) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: json ? 0.1 : 0.6, maxOutputTokens: 8192, ...(json ? { responseMimeType: 'application/json' } : {}) } }),
    })
    const j = await r.json().catch(() => ({}))
    if (r.ok) {
      const text = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim()
      if (text) return { text, model }
      lastErr = `${model}: empty answer (${j.candidates?.[0]?.finishReason || 'no reason'})`
      continue
    }
    lastErr = `${model}: ${j.error?.message || r.status}`
    if (/API key|API_KEY_INVALID|PERMISSION_DENIED|has not been used|is disabled/i.test(lastErr)) throw Object.assign(new Error('Google says the Gemini API key is not valid (' + lastErr + '). Make a new key at aistudio.google.com/apikey, then in the worker folder run: npx wrangler secret put GEMINI_API_KEY and paste it without quotes.'), { status: 502 })
    if (r.status === 429) throw Object.assign(new Error('Free AI limit reached for now. Please try again in a few minutes.'), { status: 429 })
    if (![400, 403, 404].includes(r.status)) break
  }
  throw Object.assign(new Error('AI service error. ' + lastErr), { status: 502 })
}

/**
 * Free AI with a backup: Gemini when its key works, otherwise Cloudflare Workers AI,
 * which runs on this same Cloudflare account and needs no key (10,000 free Neurons a day).
 */
const CF_TEXT = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/qwen/qwen3-30b-a3b-fp8', '@cf/meta/llama-3.1-8b-instruct-fast', '@cf/meta/llama-3.1-8b-instruct']
const CF_VISION = '@cf/meta/llama-3.2-11b-vision-instruct'
async function askAI(env, parts, json) {
  let gErr = null
  if (env.GEMINI_API_KEY) {
    try { return await gemini(env, parts, json) } catch (e) { gErr = e; if (e.status === 429 && !env.AI) throw e }
  }
  if (!env.AI) throw gErr || Object.assign(new Error('No AI is set up. Add the [ai] binding to wrangler.toml and deploy again.'), { status: 502 })
  const prompt = parts.filter(p => p.text).map(p => p.text).join('\n')
  const images = parts.filter(p => p.inline_data)
  const sys = json ? 'Reply with valid JSON only. No markdown, no explanation.' : 'You are a kind, wise mentor in the Gaudiya Vaishnava tradition. Write clearly in simple English.'
  let lastErr = ''
  if (images.length) {
    try {
      // this model asks for its licence to be accepted once
      await env.AI.run(CF_VISION, { prompt: 'agree' }).catch(() => {})
      const r = await env.AI.run(CF_VISION, { messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }], image: images[0].inline_data.data, max_tokens: 2048 })
      const text = cfText(r)
      if (text) return { text, model: CF_VISION }
    } catch (e) { lastErr = `${CF_VISION}: ${e.message}` }
    throw Object.assign(new Error('Could not read the screenshot with the free AI. Please type the numbers instead. ' + lastErr), { status: 502 })
  }
  for (const model of CF_TEXT) {
    try {
      const r = await env.AI.run(model, { messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }], max_tokens: 4096, temperature: json ? 0.1 : 0.6 })
      const text = cfText(r)
      if (text) return { text, model }
      lastErr = `${model}: empty answer`
    } catch (e) {
      lastErr = `${model}: ${e.message}`
      if (/daily free allocation|neurons|4006|exceeded/i.test(e.message)) throw Object.assign(new Error('Today’s free AI limit is used up. It resets at 5:30 am. Please try again then.'), { status: 429 })
    }
  }
  throw Object.assign(new Error('AI service error. ' + (gErr ? gErr.message + ' | ' : '') + lastErr), { status: 502 })
}
const cfText = r => {
  const v = r?.response ?? r?.result?.response ?? r?.choices?.[0]?.message?.content
  const t = typeof v === 'string' ? v : v ? JSON.stringify(v) : ''
  return t.replace(/<think>[\s\S]*?<\/think>/g, '').trim()
}

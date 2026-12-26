// Pictures drawn in the phone itself: the share card (a verse of Śrīla Prabhupāda with the app's logo)
// and the report statement. Drawn on a canvas, so they can be sent to WhatsApp or Instagram as images.
import { VERSES } from './catalog.js'
import { NATIVE, shareNative } from './native.js'

export const SITE = 'https://bhakti-khata.web.app'
export const FONT = '"Inter Variable", Inter, "Noto Sans Devanagari", system-ui, sans-serif'

export const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src })
async function ready() { try { await document.fonts?.ready } catch {} }

export function wrap(ctx, text, maxW) {
  const out = []
  for (const para of String(text).split('\n')) {
    let line = ''
    for (const w of para.split(' ')) {
      const t = line ? line + ' ' + w : w
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w } else line = t
    }
    out.push(line)
  }
  return out
}
export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath() }
function sky(ctx, W, H) {
  const g = ctx.createRadialGradient(W * 0.2, H * 0.05, 40, W * 0.3, H * 0.2, H * 1.05)
  g.addColorStop(0, '#2f46a6'); g.addColorStop(0.45, '#1b2a6b'); g.addColorStop(1, '#0b123a')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(233,217,168,0.10)'
  for (let y = 22; y < H; y += 44) for (let x = 22; x < W; x += 44) { ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill() }
}
export const toBlob = c => new Promise(r => c.toBlob(r, 'image/png'))

/** Square-ish card for sharing the app: a verse, its meaning, the logo and the link. */
export async function shareCardBlob({ verse, name } = {}) {
  await ready()
  const v = verse || VERSES[Math.floor(Math.random() * VERSES.length)]
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H
  const ctx = c.getContext('2d'); sky(ctx, W, H)
  const icon = await loadImg('./icon-512.png').catch(() => null)
  if (icon) { ctx.save(); rr(ctx, 90, 96, 132, 132, 32); ctx.clip(); ctx.drawImage(icon, 90, 96, 132, 132); ctx.restore() }
  ctx.fillStyle = '#fff'; ctx.font = `800 60px ${FONT}`; ctx.fillText('Bhakti Khata', 250, 165)
  ctx.fillStyle = 'rgba(233,217,168,0.9)'; ctx.font = `600 26px ${FONT}`; ctx.fillText('DAILY SĀDHANA LEDGER', 252, 207)
  // verse panel
  const px = 90, pw = W - 180
  ctx.font = `italic 600 40px ${FONT}`
  const sl = wrap(ctx, v.text, pw - 100)
  ctx.font = `500 36px ${FONT}`
  const gl = wrap(ctx, v.gist, pw - 100)
  const ph = 70 + sl.length * 56 + 40 + gl.length * 50 + 90
  const py = Math.max(300, (H - ph) / 2 - 20)
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; rr(ctx, px, py, pw, ph, 40); ctx.fill()
  ctx.strokeStyle = 'rgba(233,217,168,0.35)'; ctx.lineWidth = 2; rr(ctx, px, py, pw, ph, 40); ctx.stroke()
  ctx.fillStyle = '#f2c94c'; ctx.font = `800 110px Georgia, serif`; ctx.fillText('“', px + 36, py + 98)
  let y = py + 90
  ctx.fillStyle = '#f5e7b8'; ctx.font = `italic 600 40px ${FONT}`
  for (const l of sl) { ctx.fillText(l, px + 50, y + 20); y += 56 }
  y += 30; ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = `500 36px ${FONT}`
  for (const l of gl) { ctx.fillText(l, px + 50, y + 20); y += 50 }
  ctx.fillStyle = 'rgba(233,217,168,0.9)'; ctx.font = `700 28px ${FONT}`; ctx.fillText('— ' + v.ref, px + 50, y + 44)
  // footer
  ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.font = `500 32px ${FONT}`
  ctx.fillText(name ? `${name} uses Bhakti Khata to see where the day goes.` : 'Log your day. See where the time goes.', 90, H - 190)
  ctx.fillStyle = '#e9d9a8'; rr(ctx, 90, H - 150, 560, 82, 41); ctx.fill()
  ctx.fillStyle = '#0f1847'; ctx.font = `800 38px ${FONT}`; ctx.fillText(SITE.replace('https://', ''), 126, H - 96)
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = `500 24px ${FONT}`; ctx.fillText('Free · No ads · English, हिंदी, Hinglish', 680, H - 98)
  return { blob: await toBlob(c), verse: v }
}

/** Share a picture with text and the link; falls back to saving it and copying the text. */
export async function shareImage(blob, fileName, text) {
  const file = new File([blob], fileName, { type: blob.type || 'image/png' })
  if (NATIVE) { await shareNative({ blob, name: fileName, text }); return 'shared' }
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text, title: 'Bhakti Khata' }); return 'shared' }
  } catch (e) { if (e?.name === 'AbortError') return 'cancelled' }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  try { await navigator.clipboard.writeText(text) } catch {}
  return 'saved'
}

/** Statement picture: a header, summary tiles and one row per day, like a bank statement. */
export async function statementBlob(r) {
  await ready()
  const W = 1080, rowH = 64, rows = r.rows.length
  const H = 290 + Math.ceil(r.summary.length / 3) * 130 + 30 + 54 + Math.max(1, rows) * rowH + 70 + 150 + 60
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H)
  // header band
  const hb = ctx.createLinearGradient(0, 0, W, 260); hb.addColorStop(0, '#1b2a6b'); hb.addColorStop(1, '#2b3f97')
  ctx.fillStyle = hb; ctx.fillRect(0, 0, W, 250)
  const icon = await loadImg('./icon-512.png').catch(() => null)
  if (icon) { ctx.save(); rr(ctx, 60, 56, 96, 96, 24); ctx.clip(); ctx.drawImage(icon, 60, 56, 96, 96); ctx.restore() }
  ctx.fillStyle = '#fff'; ctx.font = `800 44px ${FONT}`; ctx.fillText('Bhakti Khata', 180, 102)
  ctx.fillStyle = 'rgba(233,217,168,.95)'; ctx.font = `700 22px ${FONT}`; ctx.fillText('SĀDHANA STATEMENT', 182, 138)
  ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = `700 30px ${FONT}`; ctx.fillText(r.name || 'Devotee', W - 60, 96)
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = `500 22px ${FONT}`; ctx.fillText(r.period, W - 60, 132); ctx.fillText(`Generated ${r.generated}`, W - 60, 164); ctx.textAlign = 'left'
  // summary tiles
  const tiles = r.summary, tw = (W - 120 - 30) / 3
  tiles.forEach((t, i) => {
    const x = 60 + (i % 3) * (tw + 15), y = 290 + Math.floor(i / 3) * 130
    ctx.fillStyle = '#f4f6fb'; rr(ctx, x, y, tw, 112, 18); ctx.fill()
    ctx.fillStyle = '#6b7390'; ctx.font = `600 20px ${FONT}`; ctx.fillText(t.label, x + 22, y + 38)
    ctx.fillStyle = t.color || '#141a33'; ctx.font = `800 36px ${FONT}`; ctx.fillText(t.value, x + 22, y + 86)
  })
  // table
  let y = 290 + Math.ceil(tiles.length / 3) * 130 + 30
  const cols = [['Date', 60, 'left'], ['Devotion', 400, 'right'], ['Japa', 540, 'right'], ['Hearing', 700, 'right'], ['Time lost', 860, 'right'], ['Wake', W - 60, 'right']]
  ctx.fillStyle = '#1b2a6b'; ctx.fillRect(40, y, W - 80, 54)
  ctx.fillStyle = '#fff'; ctx.font = `700 21px ${FONT}`
  for (const [l, x, a] of cols) { ctx.textAlign = a; ctx.fillText(l, x, y + 35) }
  y += 54
  r.rows.forEach((row, i) => {
    if (i % 2) { ctx.fillStyle = '#f7f8fc'; ctx.fillRect(40, y, W - 80, rowH) }
    ctx.font = `600 23px ${FONT}`
    const vals = [row.date, row.devotion, row.japa, row.hearing, row.lost, row.wake]
    vals.forEach((v, k) => { const [, x, a] = cols[k]; ctx.textAlign = a; ctx.fillStyle = k === 4 && row.lostMin >= 60 ? '#c0283d' : k === 2 && row.japaMet ? '#0e8a83' : '#1f2540'; ctx.fillText(v, x, y + 41) })
    y += rowH
  })
  ctx.textAlign = 'left'
  ctx.strokeStyle = '#d9deea'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(40, y + 6); ctx.lineTo(W - 40, y + 6); ctx.stroke()
  ctx.fillStyle = '#141a33'; ctx.font = `800 24px ${FONT}`; ctx.fillText('Total', 60, y + 48)
  ctx.textAlign = 'right'; ctx.fillText(r.total.devotion, 400, y + 48); ctx.fillText(r.total.japa, 540, y + 48); ctx.fillText(r.total.hearing, 700, y + 48); ctx.fillStyle = '#c0283d'; ctx.fillText(r.total.lost, 860, y + 48); ctx.textAlign = 'left'
  // verse footer
  ctx.fillStyle = '#6b7390'; ctx.font = `italic 500 22px ${FONT}`
  const fl = wrap(ctx, `“${r.verse.gist}” — ${r.verse.ref}`, W - 120)
  let fy = y + 110; for (const l of fl.slice(0, 3)) { ctx.fillText(l, 60, fy); fy += 32 }
  ctx.fillStyle = '#9aa1b8'; ctx.font = `500 20px ${FONT}`; ctx.fillText(SITE.replace('https://', ''), 60, H - 40)
  return toBlob(c)
}

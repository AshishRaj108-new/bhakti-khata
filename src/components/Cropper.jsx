import { useEffect, useRef, useState } from 'react'
import { RotateCw, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { Sheet, Btn } from './ui.jsx'

const S = 280 // size of the crop window on screen (px)
const OUT = 512 // saved image size (px)

/** Crop / zoom / rotate a photo into a circle. Calls onDone(dataUrl). */
export function Cropper({ file, open, onClose, onDone, title = 'Adjust photo' }) {
  const [src, setSrc] = useState(null)
  const [img, setImg] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [rot, setRot] = useState(0)
  const [off, setOff] = useState({ x: 0, y: 0 })
  const pts = useRef(new Map())
  const pinch = useRef(null)

  useEffect(() => {
    if (!file) return
    const isUrl = typeof file === 'string'
    const u = isUrl ? file : URL.createObjectURL(file)
    setSrc(u); setZoom(1); setRot(0); setOff({ x: 0, y: 0 })
    const i = new Image()
    i.onload = () => setImg(i)
    i.src = u
    return () => { if (!isUrl) URL.revokeObjectURL(u) }
  }, [file])

  const dims = () => {
    if (!img) return { w: S, h: S, base: 1 }
    const side = rot % 180 === 0
    const w = side ? img.naturalWidth : img.naturalHeight
    const h = side ? img.naturalHeight : img.naturalWidth
    return { w, h, base: S / Math.min(w, h) }
  }
  const clamp = (o, z = zoom) => {
    const { w, h, base } = dims()
    const mx = Math.max(0, (w * base * z - S) / 2), my = Math.max(0, (h * base * z - S) / 2)
    return { x: Math.max(-mx, Math.min(mx, o.x)), y: Math.max(-my, Math.min(my, o.y)) }
  }
  const setZ = z => { const nz = Math.max(1, Math.min(5, z)); setZoom(nz); setOff(o => clamp(o, nz)) }
  useEffect(() => { setOff(o => clamp(o)) }, [rot]) // eslint-disable-line

  const down = e => { e.currentTarget.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) }
  const move = e => {
    const p = pts.current.get(e.pointerId)
    if (!p) return
    const now = { x: e.clientX, y: e.clientY }
    if (pts.current.size === 2) {
      pts.current.set(e.pointerId, now)
      const [a, b] = [...pts.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinch.current) setZ(zoom * (d / pinch.current))
      pinch.current = d
      return
    }
    setOff(o => clamp({ x: o.x + now.x - p.x, y: o.y + now.y - p.y }))
    pts.current.set(e.pointerId, now)
  }
  const up = e => { pts.current.delete(e.pointerId); pinch.current = null }

  const save = () => {
    const { base } = dims()
    const c = document.createElement('canvas')
    c.width = c.height = OUT
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, OUT, OUT)
    const k = OUT / S
    ctx.translate(OUT / 2 + off.x * k, OUT / 2 + off.y * k)
    ctx.rotate((rot * Math.PI) / 180)
    ctx.scale(base * zoom * k, base * zoom * k)
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)
    onDone(c.toDataURL('image/jpeg', 0.88))
  }

  const { base } = dims()
  return (
    <Sheet open={open} onClose={onClose} title={title} subtitle="Drag to move · pinch or use the slider to zoom"
      footer={<div className="grid grid-cols-2 gap-2"><Btn kind="secondary" size="lg" onClick={onClose}>Cancel</Btn><Btn size="lg" disabled={!img} onClick={save}>Save photo</Btn></div>}>
      <div className="flex flex-col items-center">
        <div className="relative overflow-hidden rounded-2xl bg-[#0f1847] touch-none select-none cursor-grab active:cursor-grabbing"
          style={{ width: S, height: S }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          onWheel={e => setZ(zoom * (e.deltaY < 0 ? 1.08 : 0.93))}>
          {src && img && (
            <img src={src} alt="" draggable={false} className="absolute left-1/2 top-1/2 max-w-none pointer-events-none"
              style={{ width: img.naturalWidth, height: img.naturalHeight, transform: `translate(-50%,-50%) translate(${off.x}px,${off.y}px) rotate(${rot}deg) scale(${base * zoom})` }} />
          )}
          {/* circular mask with a gold ring */}
          <div className="absolute inset-0 pointer-events-none rounded-full" style={{ boxShadow: '0 0 0 400px rgba(11,16,48,0.55)', border: '2px solid rgba(201,154,46,0.9)' }} />
        </div>
        <div className="flex items-center gap-3 w-full max-w-[300px] mt-5">
          <button aria-label="Zoom out" className="w-9 h-9 grid place-items-center rounded-lg hover:bg-line2" onClick={() => setZ(zoom / 1.15)}><ZoomOut size={18} /></button>
          <input type="range" min="1" max="5" step="0.01" value={zoom} onChange={e => setZ(parseFloat(e.target.value))} className="flex-1 accent-[#1b2a6b]" aria-label="Zoom" />
          <button aria-label="Zoom in" className="w-9 h-9 grid place-items-center rounded-lg hover:bg-line2" onClick={() => setZ(zoom * 1.15)}><ZoomIn size={18} /></button>
        </div>
        <div className="flex gap-2 mt-3">
          <Btn kind="secondary" size="sm" onClick={() => setRot(r => (r + 270) % 360)}><RotateCcw size={14} />Rotate</Btn>
          <Btn kind="secondary" size="sm" onClick={() => setRot(r => (r + 90) % 360)}><RotateCw size={14} />Rotate</Btn>
          <Btn kind="ghost" size="sm" onClick={() => { setZoom(1); setRot(0); setOff({ x: 0, y: 0 }) }}>Reset</Btn>
        </div>
      </div>
    </Sheet>
  )
}

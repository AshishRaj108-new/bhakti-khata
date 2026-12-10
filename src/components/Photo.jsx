import { ImagePlus, User } from 'lucide-react'
import { motion } from 'motion/react'
import { cx } from './ui.jsx'

/** Round photo with a gold ring; empty state invites an upload. */
export function Photo({ src, onClick, size = 'w-11 h-11', className, label = 'Photo', kind = 'prabhupada' }) {
  return (
    <motion.button type="button" onClick={onClick} aria-label={label} whileTap={{ scale: 0.94 }}
      className={cx(size, 'shrink-0 rounded-full overflow-hidden grid place-items-center transition', src ? 'ring-2 ring-gold/80 ring-offset-2 ring-offset-transparent' : 'bg-white/10 border border-white/25 text-white/80', className)}>
      {src ? <img src={src} alt={label} className="w-full h-full object-cover" /> : kind === 'user' ? <User size={18} strokeWidth={1.75} /> : <ImagePlus size={18} strokeWidth={1.75} />}
    </motion.button>
  )
}

export function fileToDataUrl(file, max = 480) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const s = Math.min(img.width, img.height)
      const c = document.createElement('canvas')
      c.width = c.height = Math.min(max, s)
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.86))
    }
    img.onerror = reject
    img.src = url
  })
}

import {
  CircleDot, Headphones, BookOpen, HandHeart, Music, Landmark, GraduationCap, Briefcase, House, Bus,
  Utensils, ShowerHead, Dumbbell, Moon, Sofa, Smartphone, MessagesSquare, Tv, Hourglass, Users, History,
  Wallet, Flame, BedDouble, UtensilsCrossed, PenLine, Tag,
} from 'lucide-react'

const MAP = { CircleDot, Headphones, BookOpen, HandHeart, Music, Landmark, GraduationCap, Briefcase, House, Bus, Utensils, ShowerHead, Dumbbell, Moon, Sofa, Smartphone, MessagesSquare, Tv, Hourglass, Users, History, Wallet, Flame, BedDouble, UtensilsCrossed, PenLine, Tag }

export const ICONS = MAP

export function Ico({ name, size = 16, className, strokeWidth = 1.75 }) {
  const C = MAP[name] || Tag
  return <C size={size} className={className} strokeWidth={strokeWidth} aria-hidden="true" />
}

/** Original peacock-feather illustration (drawn for this app). */
export function Feather({ className, style }) {
  return (
    <svg viewBox="0 0 120 260" className={className} style={style} aria-hidden="true">
      <defs>
        <radialGradient id="fe-eye" cx="50%" cy="45%" r="55%">
          <stop offset="0" stopColor="#0b1a5c" />
          <stop offset="0.35" stopColor="#1d4ed8" />
          <stop offset="0.55" stopColor="#0e8a83" />
          <stop offset="0.75" stopColor="#c99a2e" />
          <stop offset="1" stopColor="#5b8f3a" stopOpacity="0.85" />
        </radialGradient>
        <linearGradient id="fe-vane" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f8f5a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#3f8f5a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M60 255 C 58 200, 60 140, 61 60" stroke="#d9c58a" strokeWidth="2" fill="none" />
      {Array.from({ length: 26 }).map((_, i) => {
        const y = 70 + i * 7
        const w = 46 - i * 1.4
        return <g key={i} opacity={0.75 - i * 0.022}>
          <path d={`M60 ${y} q ${-w * 0.6} ${-6} ${-w} ${-18}`} stroke="url(#fe-vane)" strokeWidth="1.2" fill="none" />
          <path d={`M60 ${y} q ${w * 0.6} ${-6} ${w} ${-18}`} stroke="url(#fe-vane)" strokeWidth="1.2" fill="none" />
        </g>
      })}
      <ellipse cx="60" cy="52" rx="40" ry="50" fill="url(#fe-eye)" opacity="0.95" />
      <ellipse cx="60" cy="50" rx="17" ry="22" fill="#0b1a5c" />
      <ellipse cx="60" cy="47" rx="9" ry="12" fill="#1d4ed8" />
      <ellipse cx="57" cy="44" rx="3" ry="4" fill="#ffffff" opacity="0.35" />
    </svg>
  )
}

/** The Bhakti Khata mark: a Vaiṣṇava tilak (drawn for this app). */
export function Logo({ className, rounded = true }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-label="Bhakti Khata" role="img">
      <defs><radialGradient id="bk-logo-bg" cx="0.2" cy="0.1" r="1.1"><stop offset="0" stopColor="#2b3f97" /><stop offset="0.5" stopColor="#1b2a6b" /><stop offset="1" stopColor="#0f1847" /></radialGradient></defs>
      <rect width="512" height="512" rx={rounded ? 112 : 0} fill="url(#bk-logo-bg)" />
      <g transform="translate(256 262) scale(2.55) translate(-340 -117)">
        <path d="M300 62 C 300 120, 312 158, 340 166 C 368 158, 380 120, 380 62 L 364 62 C 364 112, 356 142, 340 148 C 324 142, 316 112, 316 62 Z" fill="#e9d9a8" />
        <path d="M340 96 C 333 112, 333 128, 340 140 C 347 128, 347 112, 340 96 Z" fill="#c9433f" />
        <path d="M332 172 C 336 166, 344 166, 348 172 C 344 178, 336 178, 332 172 Z" fill="#0e8a83" />
      </g>
    </svg>
  )
}

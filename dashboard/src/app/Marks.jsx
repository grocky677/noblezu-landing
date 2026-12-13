import { useState } from 'react'
import { TEAM } from './data'
import { initials } from '../lib/format'

/** Jet monogram used in the dock and the intro. */
export function BrandLogo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="fx-logo">
      <rect className="fx-logo-c" x="1.2" y="1.2" width="25.6" height="25.6" rx="8" fill="#16181d" stroke="var(--brand)" strokeWidth="1.4" />
      <text
        className="fx-logo-a"
        x="14"
        y="19.2"
        textAnchor="middle"
        fill="#f4f5f7"
        fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
        fontSize="15"
        fontWeight="800"
      >
        J
      </text>
    </svg>
  )
}

export function Face({ id, size = 40, className = '', style }) {
  const p = TEAM[id] ?? { name: '?', hue: 20 }
  const [broken, setBroken] = useState(false)
  return (
    <span className={`photo ${className}`} style={{ width: size, height: size, '--hue': p.hue, fontSize: size * 0.36, ...style }} title={p.name}>
      {p.photo && !broken ? <img src={p.photo} alt="" loading="lazy" draggable="false" onError={() => setBroken(true)} /> : initials(p.name)}
    </span>
  )
}

export function Flag({ code, size = 22 }) {
  const body = {
    us: (
      <>
        <rect width="30" height="20" fill="#fff" />
        {[0, 2, 4, 6, 8, 10, 12].map((i) => (
          <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#d22f3c" />
        ))}
        <rect width="13" height={(20 / 13) * 7} fill="#2a3e8f" />
      </>
    ),
    gb: (
      <>
        <rect width="30" height="20" fill="#24357a" />
        <path d="M0 0 30 20M30 0 0 20" stroke="#fff" strokeWidth="4" />
        <path d="M0 0 30 20M30 0 0 20" stroke="#d22f3c" strokeWidth="1.6" />
        <path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6" />
        <path d="M15 0v20M0 10h30" stroke="#d22f3c" strokeWidth="3.4" />
      </>
    ),
    de: (
      <>
        <rect width="30" height="7" fill="#1d1d1d" />
        <rect y="6.6" width="30" height="7" fill="#dd2a2a" />
        <rect y="13.3" width="30" height="6.7" fill="#f5c400" />
      </>
    ),
    jp: (
      <>
        <rect width="30" height="20" fill="#fff" />
        <circle cx="15" cy="10" r="5.4" fill="#d22f3c" />
      </>
    ),
    in: (
      <>
        <rect width="30" height="7" fill="#f39233" />
        <rect y="6.6" width="30" height="7" fill="#fff" />
        <rect y="13.3" width="30" height="6.7" fill="#2b8a3e" />
        <circle cx="15" cy="10" r="2.4" fill="none" stroke="#24357a" strokeWidth=".9" />
      </>
    ),
    ca: (
      <>
        <rect width="30" height="20" fill="#fff" />
        <rect width="9.5" height="20" fill="#d52b1e" />
        <rect x="20.5" width="9.5" height="20" fill="#d52b1e" />
        <path d="M15 5.2 16 7.6l1.6-.5-.5 2.6 1.6-.9.3 1.2-1.7 1.6.4.9H15.6V14h-1.2v-1.5h-2.1l.4-.9-1.7-1.6.3-1.2 1.6.9-.5-2.6 1.6.5L15 5.2Z" fill="#d52b1e" />
      </>
    ),
    fr: (
      <>
        <rect width="30" height="20" fill="#fff" />
        <rect width="10" height="20" fill="#2a3e8f" />
        <rect x="20" width="10" height="20" fill="#d22f3c" />
      </>
    ),
    nl: (
      <>
        <rect width="30" height="7" fill="#ae1c28" />
        <rect y="6.6" width="30" height="7" fill="#fff" />
        <rect y="13.3" width="30" height="6.7" fill="#21468b" />
      </>
    ),
    ae: (
      <>
        <rect width="30" height="7" fill="#00732f" />
        <rect y="6.6" width="30" height="7" fill="#fff" />
        <rect y="13.3" width="30" height="6.7" fill="#1d1d1d" />
        <rect width="10" height="20" fill="#d22f3c" />
      </>
    ),
    br: (
      <>
        <rect width="30" height="20" fill="#229e45" />
        <path d="M15 3 26 10 15 17 4 10Z" fill="#f8e509" />
        <circle cx="15" cy="10" r="4" fill="#2b49a3" />
      </>
    ),
  }[code]
  return (
    <svg width={size} height={size} viewBox="5 0 20 20" className="fx-flag" aria-hidden="true">
      <defs>
        <clipPath id={`flag-${code}`}>
          <circle cx="15" cy="10" r="10" />
        </clipPath>
      </defs>
      <g clipPath={`url(#flag-${code})`}>{body}</g>
    </svg>
  )
}

/** Tiny skyline postcard used in the “Most Clients by Country” pill. */
export function Postcard({ sky, size = 72 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" className="fx-postcard" aria-hidden="true">
      <defs>
        <linearGradient id={`pc-${sky[0]}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="72" height="72" fill={`url(#pc-${sky[0]})`} />
      <circle cx="50" cy="30" r="8" fill="#fff" opacity=".55" />
      <path d="M0 52 L8 52 L8 38 L14 38 L14 46 L20 46 L20 30 L26 30 L26 46 L34 46 L34 40 L40 40 L40 50 L72 50 L72 72 L0 72Z" fill="#1d1d22" opacity=".55" />
      <path d="M0 58 Q18 48 36 58 T72 56 V72 H0Z" fill="#1d1d22" opacity=".75" />
    </svg>
  )
}

/* Monochrome app marks for the integration bubbles */
export function AppMark({ id, size = 26 }) {
  const paths = {
    whatsapp: (
      <>
        <path d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5Z" />
        <path d="M9.2 8.4c.2-.4.5-.4.8-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.7l-.5.6c-.1.2-.1.4 0 .6.6 1 1.4 1.8 2.4 2.3.2.1.4.1.6-.1l.6-.6c.2-.2.4-.2.7-.1l1.5.7c.3.1.4.3.4.6 0 .9-.6 1.9-2 1.9-2.5 0-6-3.2-6-6.2 0-.9.4-1.6.9-2Z" fill="currentColor" stroke="none" />
      </>
    ),
    telegram: <path d="m20.5 4.5-17 6.6c-.7.3-.7 1.2 0 1.4l4.3 1.4 1.6 5c.2.6 1 .8 1.4.3l2.3-2.4 4.4 3.2c.5.4 1.2.1 1.4-.5l2.8-13.8c.1-.8-.6-1.4-1.2-1.2ZM8 13.7l8.5-5.6-6.5 6.6" />,
    discord: (
      <>
        <path d="M8.5 6.5c-1.5.3-2.8.8-4 1.6-1.6 3.3-2 6.6-1.7 9.8 1.5 1.1 3 1.8 4.6 2.2l1-1.7M15.5 6.5c1.5.3 2.8.8 4 1.6 1.6 3.3 2 6.6 1.7 9.8-1.5 1.1-3 1.8-4.6 2.2l-1-1.7M7 16.5c3.3 1.6 6.7 1.6 10 0M8.5 6.5l.6 1.3c1.9-.4 3.9-.4 5.8 0l.6-1.3" />
        <circle cx="9.3" cy="13" r="1.3" fill="currentColor" stroke="none" />
        <circle cx="14.7" cy="13" r="1.3" fill="currentColor" stroke="none" />
      </>
    ),
  }[id]
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths}
    </svg>
  )
}

export function SlackMark({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 54 54" aria-hidden="true" className="fx-slack">
      <g strokeLinecap="round" strokeWidth="8.5" fill="none">
        <path d="M20 6v15M6 21h15" stroke="#36c5f0" />
        <path d="M48 20H33M33 6v15" stroke="#2eb67d" />
        <path d="M34 48V33M48 33H33" stroke="#ecb22e" />
        <path d="M6 34h15M21 48V33" stroke="#e01e5a" />
      </g>
    </svg>
  )
}

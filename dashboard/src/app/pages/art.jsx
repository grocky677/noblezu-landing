import { memo, useEffect, useId, useState } from 'react'
import { useApp } from '../../lib/store'

/* Art and number pieces ported from v22 for the Files, Recordings and Saved
   pages. Components only (react-refresh). Styles live in styles/pages/files.css
   (odometer) and styles/pages/recordings.css (call art). */

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
const BOOT_LEAD = 1150

/* ---------------- Odometer: v22's mechanical counter ----------------
   Every digit is its own wheel, keyed from the right, so a new value rolls
   each wheel on from where it already is. Until the card has landed the
   wheels rest on 0 at the final width, so nothing around the number shifts. */
export function Odometer({ value, format = (n) => Math.round(n).toLocaleString('en-US'), delay = 0, className = '' }) {
  const { booting } = useApp()
  const [live, setLive] = useState(false)
  const [lead] = useState(() => (booting ? BOOT_LEAD : 0))
  useEffect(() => {
    const t = window.setTimeout(() => setLive(true), delay + lead)
    return () => window.clearTimeout(t)
    // the entrance delay only applies once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const text = format(value)
  const chars = [...(live ? text : text.replace(/\d/g, '0'))]
  return (
    <span className={`files-odo ${className}`}>
      <span className="sr">{text}</span>
      <span aria-hidden="true" className="files-odo-row">
        {chars.map((ch, i) => {
          const fromRight = chars.length - 1 - i
          if (!/\d/.test(ch)) {
            return (
              <span key={`s${fromRight}`} className="files-odo-sym">
                {ch}
              </span>
            )
          }
          return (
            <span key={`d${fromRight}`} className="files-odo-col" style={{ '--v': Number(ch), '--k': fromRight }}>
              <span className="files-odo-size">0</span>
              <span className="files-odo-strip">
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}

/* ---------------- Play / pause: a solid glyph for round media buttons ---------------- */
export function PlayGlyph({ playing = false, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="rec-glyph">
      {playing ? (
        <>
          <rect x="6" y="5" width="4.2" height="14" rx="1.4" />
          <rect x="13.8" y="5" width="4.2" height="14" rx="1.4" />
        </>
      ) : (
        <path d="M8 5.6v12.8c0 .9 1 1.5 1.8 1l10-6.4c.7-.5.7-1.5 0-2L9.8 4.6c-.8-.5-1.8.1-1.8 1Z" />
      )}
    </svg>
  )
}

/* ---------------- Call art: a voice waveform on Jet gradients ----------------
   Replaces v22's scan blobs. Colours come from theme tokens, so every palette
   follows light and dark. `progress` (0–1) paints the played part of the
   waveform; `live` makes the bars talk. */
const PALETTES = {
  jet: { a: 'var(--brand-light)', b: 'var(--brand)', bar: '#fff', barO: 0.42, played: '#fff', glass: 0.16 },
  charcoal: { a: 'var(--fx-dark)', b: 'color-mix(in srgb, var(--fx-dark) 62%, #000)', bar: 'var(--brand-light)', barO: 0.4, played: 'var(--brand)', glass: 0.07 },
  peach: { a: 'var(--brand-soft)', b: 'var(--card)', bar: 'var(--brand)', barO: 0.32, played: 'var(--brand)', glass: 0.4 },
  dusk: { a: 'var(--fx-dark)', b: 'var(--brand)', bar: 'var(--brand-soft)', barO: 0.45, played: '#fff', glass: 0.1 },
  sand: { a: 'var(--soft-2)', b: 'var(--brand-soft)', bar: 'var(--ink)', barO: 0.22, played: 'var(--brand)', glass: 0.35 },
}

const BARS = 46
const X0 = 27
const STEP = (200 - X0 * 2) / (BARS - 1)

/** Deterministic speech-like bar heights for a seed (pure, so it is safe in render). */
function waveOf(seed) {
  let s = (seed * 9301 + 49297) % 233280
  const rand = () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
  const phase = rand() * 6
  return Array.from({ length: BARS }, (_, i) => {
    const t = i / (BARS - 1)
    const envelope = 0.35 + 0.65 * Math.sin(Math.PI * t) ** 0.6
    const speech = 0.55 + 0.45 * Math.sin(i * 0.55 + phase) * Math.sin(i * 0.21 + phase * 2)
    return Math.max(4, Math.min(52, (8 + rand() * 40) * envelope * speech + 4))
  })
}

function Bars({ heights, fill, opacity }) {
  return (
    <g fill={fill} opacity={opacity}>
      {heights.map((h, i) => (
        <rect key={i} x={X0 + i * STEP - 1.15} y={62 - h / 2} width="2.3" height={h} rx="1.15" style={{ '--k': i }} />
      ))}
    </g>
  )
}

export const CallArt = memo(function CallArt({ hue = 'jet', seed = 3, progress = null, live = false }) {
  const id = useId()
  const p = PALETTES[hue] ?? PALETTES.jet
  const heights = waveOf(seed)
  return (
    <svg className={`rec-art ${live ? 'live' : ''}`} viewBox="0 0 200 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: p.a }} />
          <stop offset="1" style={{ stopColor: p.b }} />
        </linearGradient>
        <radialGradient id={`${id}glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        {progress != null ? (
          <clipPath id={`${id}clip`}>
            <rect x="0" y="0" height="124" width={X0 - 2 + progress * (200 - X0 * 2 + 4)} />
          </clipPath>
        ) : null}
      </defs>
      <rect width="200" height="124" fill={`url(#${id}bg)`} />
      {/* frosted glass shapes, as on v22's thumbnails */}
      <circle cx={150 + (seed % 4) * 9} cy="14" r="52" fill="#fff" opacity={p.glass} />
      <rect x="-24" y="80" width="118" height="80" rx="20" fill="#fff" opacity={p.glass * 0.8} transform="rotate(-9)" />
      <ellipse cx="100" cy="62" rx="70" ry="30" fill={`url(#${id}glow)`} opacity="0.35" />
      <line x1={X0 - 6} x2={200 - X0 + 6} y1="62" y2="62" stroke={p.bar} strokeOpacity={p.barO * 0.7} strokeWidth="0.6" strokeDasharray="1.5 2.5" />
      <g className="rec-wave">
        <Bars heights={heights} fill={p.bar} opacity={p.barO} />
        {progress != null ? (
          <g clipPath={`url(#${id}clip)`}>
            <Bars heights={heights} fill={p.played} opacity={1} />
          </g>
        ) : null}
      </g>
    </svg>
  )
})

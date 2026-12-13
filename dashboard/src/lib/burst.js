import { prefersReduced } from './motion'

/** Reads CSS custom properties, so the particles paint in the current theme's colours. */
const readVars = (names) => {
  const css = getComputedStyle(document.documentElement)
  return Object.fromEntries(names.map((n) => [n, css.getPropertyValue(n).trim()]))
}

/* Confetti and sparks (from v22). A single overlay canvas shared by every celebration. It only runs a frame
   loop while particles are alive, and removes itself when they're gone. */
let canvas = null
let ctx = null
let parts = []
let raf = 0
let last = 0

function ensure() {
  if (canvas) return
  canvas = document.createElement('canvas')
  canvas.className = 'burst-layer'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  ctx = canvas.getContext('2d')
  fit()
  window.addEventListener('resize', fit)
}

function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = window.innerWidth * dpr
  canvas.height = window.innerHeight * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000)
  last = now
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
  parts = parts.filter((p) => p.life < p.ttl)
  for (const p of parts) {
    p.life += dt
    p.vy += p.g * dt
    p.vx *= p.drag
    p.vy *= p.drag
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.rot += p.spin * dt
    const k = 1 - p.life / p.ttl
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    ctx.globalAlpha = Math.min(1, k * 2.2)
    ctx.fillStyle = p.color
    if (p.shape === 'dot') {
      ctx.beginPath()
      ctx.arc(0, 0, p.s * (0.45 + k * 0.55), 0, Math.PI * 2)
      ctx.fill()
    } else {
      // confetti ribbon that flips as it falls
      const flip = Math.abs(Math.cos(p.rot * 2.4))
      ctx.beginPath()
      ctx.roundRect(-p.s, (-p.s * 0.5) * flip, p.s * 2, p.s * flip, 1.5)
      ctx.fill()
    }
    ctx.restore()
  }
  if (parts.length) {
    raf = requestAnimationFrame(frame)
  } else {
    raf = 0
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
  }
}

/** Fires particles from a screen point. kind: 'spark' (radial pop) or 'confetti' (upward fountain). */
export function burst(x, y, { kind = 'spark', count = 22 } = {}) {
  if (prefersReduced()) return
  ensure()
  const v = readVars(['--burst-1', '--burst-2', '--burst-3'])
  const colors = [v['--burst-1'], v['--burst-2'], v['--burst-3']]
  for (let i = 0; i < count; i++) {
    const confetti = kind === 'confetti'
    const a = confetti ? -Math.PI / 2 + (Math.random() - 0.5) * 1.5 : Math.random() * Math.PI * 2
    const speed = confetti ? 380 + Math.random() * 520 : 150 + Math.random() * 300
    parts.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      g: confetti ? 900 : 260,
      drag: confetti ? 0.985 : 0.96,
      rot: Math.random() * 6,
      spin: (Math.random() - 0.5) * 9,
      s: confetti ? 4 + Math.random() * 3.5 : 1.8 + Math.random() * 2.6,
      color: colors[i % colors.length],
      shape: confetti ? 'ribbon' : 'dot',
      life: 0,
      ttl: confetti ? 1.5 + Math.random() * 0.7 : 0.55 + Math.random() * 0.5,
    })
  }
  if (!raf) {
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
}

/** Burst from the middle of an element or click event. */
export function burstFrom(source, opts) {
  if (source?.clientX || source?.clientY) {
    burst(source.clientX, source.clientY, opts)
    return
  }
  const el = source?.currentTarget ?? source
  const r = el?.getBoundingClientRect?.()
  if (r) burst(r.left + r.width / 2, r.top + r.height / 2, opts)
}

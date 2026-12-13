import { useEffect } from 'react'
import { prefersReduced, unitScale } from './motion'

/* From v22. Selectors are Jet's; positions are divided by the shell's CSS
   zoom (rect width ÷ offsetWidth) so the light lands under the cursor. */

/* The one global pointer listener behind three effects:
   - spotlight: card edges light up as the cursor gets close
   - tilt:      small tiles lean toward the cursor in 3D
   - magnetic:  buttons drift toward the cursor just before you reach them
   Everything is written once per frame, reads first and writes after, so a
   busy board never forces repeated layout. */
const SPOT = '.card, .rec'
const TILT = '.rec, .crm-kpi, .folder, .saved-card, .cc-stat, .cc-mini button'
const MAG = '.btn, .round-btn, .send-btn, .link-pill, .fx-create'
const RIPPLE = '.btn, .round-btn, .mini-btn, .ctrl, .send-btn, .link-pill, .fx-create, .fx-round'
const REACH = 130
const RESCAN_MS = 500
const MAX_TILT = 5
const MAX_LIT = 4 // at most this many elements glow at once

export function useStageFx() {
  useEffect(() => {
    /* press ripple: touch and mouse alike */
    const onDown = (e) => {
      const host = e.target.closest?.(RIPPLE)
      if (!host || host.disabled || prefersReduced()) return
      const r = host.getBoundingClientRect()
      const z = unitScale(host).kW
      const size = (Math.max(r.width, r.height) * 2.3) / z
      const dot = document.createElement('span')
      dot.className = 'ripple'
      dot.style.cssText = `width:${size}px;height:${size}px;left:${(e.clientX - r.left) / z - size / 2}px;top:${(e.clientY - r.top) / z - size / 2}px`
      host.appendChild(dot)
      dot.animate([{ transform: 'scale(0)', opacity: 0.32 }, { transform: 'scale(1)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => dot.remove()
    }
    document.addEventListener('pointerdown', onDown)

    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return () => document.removeEventListener('pointerdown', onDown)
    }

    let px = 0
    let py = 0
    let target = null
    let queued = false
    let magnet = null
    let nodes = []
    let boxes = []
    let scales = []
    let scanned = 0
    const tilts = new Map()
    let tiltRaf = 0

    const stepTilts = () => {
      tiltRaf = 0
      for (const [el, s] of tilts) {
        s.x += (s.tx - s.x) * 0.14
        s.y += (s.ty - s.y) * 0.14
        const done = Math.abs(s.x - s.tx) < 0.01 && Math.abs(s.y - s.ty) < 0.01
        if (done && s.tx === 0 && s.ty === 0) {
          el.style.removeProperty('transform')
          el.style.removeProperty('transform-origin')
          el.style.removeProperty('will-change')
          tilts.delete(el)
        } else {
          el.style.transform = `perspective(900px) rotateX(${s.x.toFixed(2)}deg) rotateY(${s.y.toFixed(2)}deg)`
        }
      }
      if (tilts.size && !tiltRaf) tiltRaf = requestAnimationFrame(stepTilts)
    }
    const wakeTilts = () => {
      if (!tiltRaf) tiltRaf = requestAnimationFrame(stepTilts)
    }

    const releaseMagnet = () => {
      if (!magnet) return
      magnet.style.removeProperty('--mg-x')
      magnet.style.removeProperty('--mg-y')
      magnet = null
    }

    const frame = () => {
      queued = false
      if (prefersReduced()) return

      /* spotlight. Element boxes are measured only when the list is rescanned and kept
         in page coordinates, so a mouse move costs no layout reads at all — just
         arithmetic against the scroll position. Only the few closest elements glow. */
      const now = performance.now()
      if (now - scanned > RESCAN_MS) {
        nodes = [...document.querySelectorAll(SPOT)]
        const shell = document.querySelector('.fx-shell')
        const k = shell ? unitScale(shell).kW : 1
        scales = nodes.map((n) => (shell?.contains(n) ? k : 1))
        const sx = window.scrollX
        const sy = window.scrollY
        boxes = nodes.map((n) => {
          const r = n.getBoundingClientRect()
          return { left: r.left + sx, top: r.top + sy, right: r.right + sx, bottom: r.bottom + sy, w: r.width }
        })
        scanned = now
      }
      const sx = window.scrollX
      const sy = window.scrollY
      const zooms = scales
      const dist = (b) => Math.max(b.left - sx - px, 0, px - (b.right - sx)) + Math.max(b.top - sy - py, 0, py - (b.bottom - sy))
      const lit = new Set(
        boxes
          .map((b, i) => ({ i, d: b.w ? dist(b) : Infinity }))
          .filter((x) => x.d < REACH)
          .sort((a, b) => a.d - b.d)
          .slice(0, MAX_LIT)
          .map((x) => x.i),
      )
      nodes.forEach((n, i) => {
        const b = boxes[i]
        const r = b && { left: b.left - sx, top: b.top - sy }
        const near = lit.has(i)
        if (near) {
          n.style.setProperty('--mx', `${((px - r.left) / zooms[i]).toFixed(1)}px`)
          n.style.setProperty('--my', `${((py - r.top) / zooms[i]).toFixed(1)}px`)
          if (!n.dataset.lit) {
            n.dataset.lit = '1'
            n.style.setProperty('--glow', '1')
          }
        } else if (n.dataset.lit) {
          delete n.dataset.lit
          n.style.setProperty('--glow', '0')
        }
      })

      /* tilt */
      const hit = target?.closest?.(TILT) ?? null
      for (const [el, s] of tilts) {
        if (el !== hit) {
          s.tx = 0
          s.ty = 0
        }
      }
      if (hit) {
        const r = hit.getBoundingClientRect()
        let s = tilts.get(hit)
        if (!s) {
          s = { x: 0, y: 0, tx: 0, ty: 0 }
          hit.style.willChange = 'transform'
          hit.style.transformOrigin = '50% 50%'
        }
        s.tx = ((py - r.top) / r.height - 0.5) * -2 * MAX_TILT
        s.ty = ((px - r.left) / r.width - 0.5) * 2 * MAX_TILT
        tilts.set(hit, s)
      }
      if (tilts.size) wakeTilts()

      /* magnetic pull */
      const mag = target?.closest?.(MAG) ?? null
      if (mag !== magnet) releaseMagnet()
      if (mag && !mag.disabled) {
        const r = mag.getBoundingClientRect()
        const cx = r.left + r.width / 2 - (parseFloat(mag.style.getPropertyValue('--mg-x')) || 0)
        const cy = r.top + r.height / 2 - (parseFloat(mag.style.getPropertyValue('--mg-y')) || 0)
        mag.style.setProperty('--mg-x', `${((px - cx) * 0.22).toFixed(1)}px`)
        mag.style.setProperty('--mg-y', `${((py - cy) * 0.28).toFixed(1)}px`)
        magnet = mag
      }
    }

    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return
      px = e.clientX
      py = e.clientY
      target = e.target
      if (!queued) {
        queued = true
        requestAnimationFrame(frame)
      }
    }
    const onLeave = () => {
      target = null
      if (!queued) {
        queued = true
        requestAnimationFrame(frame)
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)

    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(tiltRaf)
    }
  }, [])
}

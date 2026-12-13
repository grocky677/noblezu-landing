import { useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'

/* Motion helpers carried over from v22. */

/** True when the user (or the ⚙️ menu) asked for less motion. */
export const prefersReduced = () =>
  document.documentElement.dataset.motion === 'reduced' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Real spring curve for script-driven animations, matching the CSS tokens. */
const canSpring = typeof CSS !== 'undefined' && CSS.supports?.('animation-timing-function', 'linear(0, 1)')
export const SPRING = canSpring
  ? 'linear(0, 0.052, 0.173, 0.326, 0.482, 0.626, 0.749, 0.847, 0.92, 0.972, 1.007, 1.027, 1.036, 1.038, 1.036, 1.031, 1.025, 1.019, 1.014, 1.009, 1.006, 1.003, 1.001, 1, 0.999, 0.999, 1)'
  : 'cubic-bezier(0.22, 1, 0.36, 1)'

/** Runs a state update inside a View Transition, or straight away where that isn't available. */
export function viewTransition(update, type) {
  const root = document.documentElement
  if (!document.startViewTransition || prefersReduced()) {
    update()
    return null
  }
  root.dataset.vt = type
  const vt = document.startViewTransition(() => flushSync(update))
  vt.finished.finally(() => {
    if (root.dataset.vt === type) delete root.dataset.vt
  })
  return vt
}

/**
 * Unit calibration for anything that measures layout and writes px back.
 *
 * The Jet shell uses CSS `zoom: 0.8` on desktop, and browsers disagree on
 * what offsetLeft / offsetWidth report inside a zoomed element and how a px
 * `translate` is applied there. A hidden 100px probe dropped into `container`
 * measures it on the spot, so the maths is right in every browser:
 *   f  — offset units per style px   (divide offset* by f)
 *   kW — screen px per style px of a length (width, left, gradients)
 *   kT — screen px per style px of a translate
 */
export function unitScale(container) {
  if (!container) return { f: 1, kW: 1, kT: 1 }
  const p = document.createElement('span')
  p.setAttribute('aria-hidden', 'true')
  p.dataset.probe = ''
  p.style.cssText = 'position:absolute;left:0;top:0;width:100px;height:100px;visibility:hidden;pointer-events:none;margin:0;padding:0;border:0;transition:none;animation:none'
  container.appendChild(p)
  const r0 = p.getBoundingClientRect()
  const f = p.offsetWidth / 100
  p.style.translate = '100px 0px'
  const r1 = p.getBoundingClientRect()
  p.remove()
  const kW = r0.width / 100
  const kT = (r1.left - r0.left) / 100
  return { f: f > 0 ? f : 1, kW: kW > 0 ? kW : 1, kT: kT > 0 ? kT : kW > 0 ? kW : 1 }
}

/** Screen px per style px inside an element (the shell's CSS zoom), via unitScale. */
export const zoomOf = (el) => (el ? unitScale(el.offsetParent ?? el.parentElement ?? el).kW : 1)

/** First-Last-Invert-Play: rows pushed around by a new item glide to their new spot. */
export function useFlip(ref, dep) {
  const seen = useRef(new Map())
  useLayoutEffect(() => {
    const list = ref.current
    if (!list) return
    const next = new Map()
    const { f, kW, kT } = unitScale(list)
    list.querySelectorAll('[data-flip]').forEach((node) => {
      const id = node.dataset.flip
      const top = node.offsetTop
      const was = seen.current.get(id)
      next.set(id, { node, top })
      if (was && was.node === node && was.top !== top && !prefersReduced()) {
        const dy = ((was.top - top) / f) * (kW / kT)
        node.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 720, easing: SPRING })
      }
    })
    seen.current = next
  }, [ref, dep])
}

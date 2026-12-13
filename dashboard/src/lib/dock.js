import { useEffect } from 'react'
import { prefersReduced, unitScale } from './motion'

/* macOS-style dock magnification (from v22).
   Every icon's size comes from its distance to the cursor along the dock, on a
   smooth cosine curve, so the swell travels with the pointer instead of jumping
   from icon to icon. Only transforms are written, so the layout never changes.
   Positions are calibrated with unitScale() so the maths holds under the
   shell's CSS zoom in every browser. The active disc sits inside its button,
   so it simply rides along with the icon. */
const MAX_SCALE = 1.35
const REACH = 2.3 // how far the swell spreads, in icon pitches
const PUSH = 0.14 // how far neighbours step aside, in icon widths
const FOLLOW = 22 // how tightly icons track the cursor
const RELEASE = 13 // how gently they settle when it leaves

/** An icon's resting centre, from layout, so its own transform never skews the maths. */
function restingY(el, root) {
  let y = el.offsetHeight / 2
  let node = el
  while (node && node !== root) {
    y += node.offsetTop
    node = node.offsetParent
  }
  return y
}

export function useDockMagnify(ref) {
  useEffect(() => {
    const rail = ref.current
    if (!rail) return undefined
    const canMagnify = window.matchMedia('(min-width: 681px) and (hover: hover) and (pointer: fine)')

    let items = []
    let size = 48
    let reach = 150
    let pointerY = 0
    let inside = false
    let raf = 0
    let last = 0
    let units = { f: 1, kW: 1, kT: 1 }

    const measure = () => {
      const nodes = [...rail.querySelectorAll('.rail-logo, .rail-btn')]
      const nav = rail.querySelectorAll('.rail-nav .rail-btn')
      const known = new Map(items.map((it) => [it.el, it]))
      units = unitScale(rail)
      size = nodes[0].offsetWidth / units.f
      reach = ((nav[1].offsetTop - nav[0].offsetTop) / units.f) * REACH
      items = nodes.map((el) => ({ el, y: restingY(el, rail) / units.f, s: known.get(el)?.s ?? 1, dy: known.get(el)?.dy ?? 0 }))
    }

    const clear = () => {
      for (const { el } of items) {
        el.style.removeProperty('scale')
        el.style.removeProperty('translate')
        el.style.removeProperty('--dock-s')
      }
      rail.classList.remove('magnifying')
    }

    const tick = (now) => {
      raf = 0
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const k = 1 - Math.exp(-dt * (inside ? FOLLOW : RELEASE))
      const pushBy = size * PUSH
      let moving = false

      for (const it of items) {
        let aimS = 1
        let aimY = 0
        if (inside) {
          const gap = pointerY - it.y
          const away = Math.abs(gap)
          if (away < reach) aimS = 1 + (MAX_SCALE - 1) * ((Math.cos((Math.PI * away) / reach) + 1) / 2)
          aimY = -Math.sign(gap) * pushBy * Math.sin(Math.PI * Math.min(away / (reach * 1.35), 1))
        }
        it.s += (aimS - it.s) * k
        it.dy += (aimY - it.dy) * k
        if (Math.abs(aimS - it.s) > 0.001 || Math.abs(aimY - it.dy) > 0.05) moving = true
        it.el.style.scale = it.s.toFixed(3)
        it.el.style.translate = `0px ${((it.dy * units.kW) / units.kT).toFixed(2)}px`
        it.el.style.setProperty('--dock-s', it.s.toFixed(3))
      }

      if (moving || inside) raf = requestAnimationFrame(tick)
      else clear()
    }

    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const onMove = (e) => {
      if (e.pointerType !== 'mouse' || !canMagnify.matches || prefersReduced()) return
      if (!inside) {
        inside = true
        measure()
        rail.classList.add('magnifying')
      }
      pointerY = (e.clientY - rail.getBoundingClientRect().top) / units.kW
      wake()
    }
    const onLeave = () => {
      if (!inside) return
      inside = false
      wake()
    }

    rail.addEventListener('pointermove', onMove, { passive: true })
    rail.addEventListener('pointerleave', onLeave)
    return () => {
      rail.removeEventListener('pointermove', onMove)
      rail.removeEventListener('pointerleave', onLeave)
      cancelAnimationFrame(raf)
      clear()
    }
  }, [ref])
}

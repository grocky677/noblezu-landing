import { useLayoutEffect, useRef } from 'react'
import { prefersReduced, unitScale } from './motion'

/**
 * Slides a group's highlight (a pill, disc or underline) onto whichever child
 * matches `selector`. Used by the dock, tabs, segmented controls and the
 * calendar strip.
 *
 * The highlight is measured from layout, so anything that changes a child's
 * size without changing the group's size has to trigger a re-measure too —
 * that was the v29 nav glitch: the pill was measured with the fallback font,
 * the Outfit web font then loaded and narrowed every button, but the nav
 * itself didn't resize, so the pill stayed too wide and off to one side.
 * Now every child is observed and fonts loading re-places it as well, and
 * those corrections snap into place instead of sliding.
 *
 * With `fitHeight` off only the width follows (for underlines). With
 * `stretchy` on, the highlight squashes and stretches as it travels.
 */
export function useSlider(selector, fitHeight = true, stretchy = true) {
  const group = useRef(null)
  const mark = useRef(null)
  const at = useRef(null)
  const sel = useRef(selector)

  // move to the new target (animated)
  useLayoutEffect(() => {
    sel.current = selector
    place(group.current, mark.current, selector, fitHeight, stretchy, at, false)
  }, [selector, fitHeight, stretchy])

  // keep it glued to its target when anything around it changes size (snaps, no slide)
  useLayoutEffect(() => {
    const g = group.current
    if (!g) return undefined
    const snap = () => place(group.current, mark.current, sel.current, fitHeight, false, at, true)
    const ro = new ResizeObserver(snap)
    ro.observe(g)
    for (const child of g.children) ro.observe(child)
    const isProbe = (n) => n.nodeType === 1 && n.dataset.probe != null
    const mo = new MutationObserver((records) => {
      // the unit probe from unitScale() comes and goes inside the group — ignore it
      if (records.every((r) => [...r.addedNodes, ...r.removedNodes].every(isProbe))) return
      for (const child of g.children) ro.observe(child)
      snap()
    })
    mo.observe(g, { childList: true })
    const fonts = document.fonts
    fonts?.ready.then(snap).catch(() => {})
    fonts?.addEventListener?.('loadingdone', snap)
    return () => {
      ro.disconnect()
      mo.disconnect()
      fonts?.removeEventListener?.('loadingdone', snap)
    }
  }, [fitHeight])

  return [group, mark]
}

function place(group, m, selector, fitHeight, stretchy, at, snap) {
  const el = group?.querySelector(selector)
  if (!el || !m) return
  // offset* and px styles don't always share units under CSS zoom — calibrate (see unitScale)
  const { f, kW, kT } = unitScale(group)
  const shift = kW / kT
  const x = (el.offsetLeft / f) * shift
  const y = fitHeight ? (el.offsetTop / f) * shift : 0
  const w = el.offsetWidth / f
  const h = el.offsetHeight / f
  const prev = at.current
  const same = (a, b) => Math.abs(a - b) < 0.5
  if (snap && prev && same(prev.x, x) && same(prev.y, y) && same(prev.w, w) && same(prev.h, h)) return
  at.current = { x, y, w, h }

  if (snap) m.style.transition = 'none'
  m.style.width = `${w}px`
  if (fitHeight) m.style.height = `${h}px`
  m.style.translate = `${x}px ${y}px`
  if (snap) {
    void m.offsetWidth
    m.style.transition = ''
  }

  if (!stretchy || !prev || prefersReduced() || !m.animate) return
  const dx = Math.abs(x - prev.x)
  const dy = Math.abs(y - prev.y)
  if (dx + dy < 4) return
  const stretch = Math.min(0.42, (dx + dy) / 260)
  const squash = dy > dx ? `${1 - stretch * 0.45} ${1 + stretch}` : `${1 + stretch} ${1 - stretch * 0.45}`
  m.animate([{ scale: '1 1' }, { scale: squash, offset: 0.34 }, { scale: '1 1' }], { duration: 560, easing: 'cubic-bezier(.3,.7,.2,1)' })
}

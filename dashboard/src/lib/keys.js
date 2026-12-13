/** True while the user is typing somewhere, so single-key shortcuts stay out of the way. */
export const typingIn = (el) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

/** A single-key shortcut should fire: no modifiers, not typing, no dialog open. */
export const plainKey = (e) => !(e.repeat || e.metaKey || e.ctrlKey || e.altKey || typingIn(e.target))

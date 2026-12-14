/** Allow only real phone numbers and email addresses in links. Visitor text stays text. */

export function safeTel(value) {
  const phone = String(value || '').trim()
  if (!/^\+?[0-9][0-9\s().-]{6,}$/.test(phone)) return ''
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

export function safeMail(value) {
  const email = String(value || '').trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return ''
  return `mailto:${email}`
}

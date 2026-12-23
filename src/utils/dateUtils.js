// Dates are "YYYY-MM-DD" strings in the user's LOCAL calendar. Never use
// toISOString() or new Date("YYYY-MM-DD"): both are UTC and can shift the day.
export function toLocalDateString(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  if (y < 1000 || y > 9999) return false
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
}

export function offsetDate(days, from = new Date()) {
  return toLocalDateString(new Date(from.getFullYear(), from.getMonth(), from.getDate() + days))
}

// Won and Lost leads are closed, so they are never flagged.
export function getFollowUpState({ status, followUpDate }, today = toLocalDateString()) {
  if (!isValidDateString(followUpDate) || status === 'Won' || status === 'Lost') return null
  if (followUpDate < today) return 'overdue' // same-format strings sort by date
  return followUpDate === today ? 'today' : 'upcoming'
}

export function formatDate(value) {
  if (!value) return 'Not set'
  if (!isValidDateString(value)) return 'Invalid date'
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

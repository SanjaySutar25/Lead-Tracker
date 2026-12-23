import { isValidDateString, offsetDate } from './dateUtils.js'

export const STORAGE_KEY = 'leadTracker.leads'
export const STATUSES = ['New', 'Contacted', 'Won', 'Lost']

// Seed dates are relative to the first run, so the demo always has an overdue lead.
const seed = () => [
  ['Aarav Sharma', 'aarav.sharma@example.com', '+91 98200 11223', 'New', -2],
  ['Priya Nair', 'priya.nair@example.com', '', 'Contacted', 0],
  ['Rohan Mehta', '', '+91 99300 44556', 'New', 3],
  ['Sneha Iyer', 'sneha.iyer@example.com', '+91 98765 20011', 'Won', -5],
  ['Vikram Desai', 'vikram.desai@example.com', '', 'Lost', null],
  ['Neha Kapoor', 'neha.kapoor@example.com', '+91 90040 77889', 'Contacted', -1],
].map(([name, email, phone, status, days], i) => ({
  id: `seed-${i + 1}`,
  name,
  email,
  phone,
  status,
  followUpDate: days === null ? '' : offsetDate(days),
}))

const isLead = (l) =>
  l !== null &&
  typeof l === 'object' &&
  !Array.isArray(l) &&
  ['id', 'name', 'email', 'phone', 'followUpDate'].every((k) => typeof l[k] === 'string') &&
  l.id.trim() !== '' &&
  l.name.trim() !== '' &&
  (l.email.trim() !== '' || l.phone.trim() !== '') &&
  (l.followUpDate === '' || isValidDateString(l.followUpDate)) &&
  STATUSES.includes(l.status)

export function saveLeads(leads) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(leads))
    return true
  } catch {
    return false
  }
}

// Seeds only when nothing is stored. A saved empty list is left alone.
export function loadLeads() {
  let raw
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    return { leads: seed(), warning: 'Browser storage is unavailable, so changes will not be saved.' }
  }
  if (raw === null) {
    const leads = seed()
    return { leads, warning: saveLeads(leads) ? '' : 'Could not save to browser storage.' }
  }
  try {
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return recover(raw, seed())
    const valid = data.filter(isLead)
    if (valid.length === data.length) return { leads: valid, warning: '' }
    return recover(raw, data.length > 0 && valid.length === 0 ? seed() : valid)
  } catch {
    return recover(raw, seed())
  }
}

// Keep a copy of damaged data before replacing it.
function recover(raw, leads) {
  let backedUp = false
  try {
    localStorage.setItem(`${STORAGE_KEY}.backup-${Date.now()}`, raw)
    backedUp = true
  } catch {
    backedUp = false
  }
  const saved = saveLeads(leads)
  if (!backedUp && !saved) {
    return { leads, warning: 'Saved data is damaged and could not be backed up or replaced.' }
  }
  if (!backedUp) {
    return { leads, warning: 'Saved data is damaged and could not be backed up.' }
  }
  if (!saved) {
    return { leads, warning: 'Some saved data was damaged. A backup was kept, but recovered data could not be saved.' }
  }
  return { leads, warning: 'Some saved data was damaged. A backup was kept in browser storage.' }
}

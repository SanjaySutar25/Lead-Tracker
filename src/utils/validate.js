import { isValidDateString } from './dateUtils.js'
import { STATUSES } from './constants.js'

// Returns { field: message }. An empty object means the lead can be saved.
export function validateLead(lead = {}, others = []) {
  const errors = {}
  const name = String(lead.name ?? '').trim()
  const email = String(lead.email ?? '').trim().toLowerCase()
  const phone = String(lead.phone ?? '').trim()
  const digits = phone.replace(/\D/g, '')
  const followUpDate = String(lead.followUpDate ?? '').trim()

  if (!name) errors.name = 'Enter the lead’s full name.'
  if (!email && !phone) errors.contact = 'Enter an email or a phone number.'
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email, like name@company.com.'
  } else if (email && others.some((o) => String(o.email ?? '').trim().toLowerCase() === email)) {
    errors.email = 'Another lead already uses this email.'
  }
  if (phone && (!/^\+?[\d\s()-]+$/.test(phone) || digits.length < 7 || digits.length > 15)) {
    errors.phone = 'Enter a phone number with 7 to 15 digits.'
  } else if (phone && others.some((o) => String(o.phone ?? '').replace(/\D/g, '') === digits)) {
    errors.phone = 'Another lead already uses this phone number.'
  }
  if (lead.status !== undefined && !STATUSES.includes(lead.status)) {
    errors.status = 'Choose a valid status.'
  }
  if (followUpDate && !isValidDateString(followUpDate)) {
    errors.followUpDate = 'Enter a valid date.'
  }
  return errors
}

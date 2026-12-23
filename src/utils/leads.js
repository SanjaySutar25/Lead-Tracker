export function normalizeLeadValues(values = {}) {
  return {
    name: String(values.name ?? '').trim(),
    email: String(values.email ?? '').trim(),
    phone: String(values.phone ?? '').trim(),
    status: values.status ?? 'New',
    followUpDate: String(values.followUpDate ?? '').trim(),
  }
}

function generateId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function createLead(leads, values, id = generateId()) {
  return [{ ...normalizeLeadValues(values), id }, ...leads]
}

export function updateLead(leads, id, values) {
  const normalized = normalizeLeadValues(values)
  return leads.map((lead) => (lead.id === id ? { ...normalized, id } : lead))
}

// Search and status apply together.
export function filterLeads(leads, query = '', status = '') {
  const needle = String(query ?? '').trim().toLowerCase()
  return leads.filter(
    (lead) =>
      String(lead.name ?? '').toLowerCase().includes(needle) &&
      (!status || lead.status === status),
  )
}

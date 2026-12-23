import test from 'node:test'
import assert from 'node:assert/strict'
import { api } from '../src/utils/api.js'
import {
  formatDate,
  getFollowUpState,
  isValidDateString,
  offsetDate,
  toLocalDateString,
} from '../src/utils/dateUtils.js'
import { createLead, filterLeads, normalizeLeadValues, updateLead } from '../src/utils/leads.js'
import { validateLead } from '../src/utils/validate.js'

async function withMockFetch(impl, fn) {
  const original = globalThis.fetch
  globalThis.fetch = impl
  try {
    await fn()
  } finally {
    globalThis.fetch = original
  }
}

test('date helpers handle local dates, validation, rollover, and formatting', () => {
  assert.equal(toLocalDateString(new Date(2026, 0, 5)), '2026-01-05')
  assert.equal(offsetDate(1, new Date(2026, 11, 31)), '2027-01-01')
  assert.equal(offsetDate(-1, new Date(2024, 2, 1)), '2024-02-29')

  assert.equal(isValidDateString('2026-12-23'), true)
  assert.equal(isValidDateString('2024-02-29'), true)
  assert.equal(isValidDateString('2026-02-29'), false)
  assert.equal(isValidDateString('2026-02-30'), false)
  assert.equal(isValidDateString('2026-13-01'), false)
  assert.equal(isValidDateString('0099-01-01'), false)
  assert.equal(isValidDateString('not-a-date'), false)
  assert.equal(isValidDateString(''), false)

  assert.equal(formatDate(''), 'Not set')
  assert.equal(formatDate('2026-02-30'), 'Invalid date')
  assert.notEqual(formatDate('2026-12-23'), 'Invalid date')
})

test('overdue detection flags New and Contacted leads accurately and ignores invalid/empty dates', () => {
  const today = '2026-12-23'
  for (const status of ['New', 'Contacted']) {
    assert.equal(getFollowUpState({ status, followUpDate: '2026-12-22' }, today), 'overdue')
    assert.equal(getFollowUpState({ status, followUpDate: '2026-12-23' }, today), 'today')
    assert.equal(getFollowUpState({ status, followUpDate: '2026-12-24' }, today), 'upcoming')
    assert.equal(getFollowUpState({ status, followUpDate: '' }, today), null)
    assert.equal(getFollowUpState({ status, followUpDate: '2025-99-99' }, today), null)
    assert.equal(getFollowUpState({ status, followUpDate: 'not-a-date' }, today), null)
  }
})

test('Won and Lost leads are never marked overdue, today, or upcoming', () => {
  const today = '2026-12-23'
  for (const status of ['Won', 'Lost']) {
    assert.equal(getFollowUpState({ status, followUpDate: '2020-01-01' }, today), null)
    assert.equal(getFollowUpState({ status, followUpDate: '2026-12-22' }, today), null)
    assert.equal(getFollowUpState({ status, followUpDate: '2026-12-23' }, today), null)
    assert.equal(getFollowUpState({ status, followUpDate: '2027-01-01' }, today), null)
    assert.equal(getFollowUpState({ status, followUpDate: '' }, today), null)
  }
})

test('validation covers required fields, formats, statuses, dates, and missing properties', () => {
  const emptyErrors = validateLead({ name: ' ', email: '', phone: '' })
  assert.ok(emptyErrors.name && emptyErrors.contact)

  const undefinedErrors = validateLead()
  assert.ok(undefinedErrors.name && undefinedErrors.contact)

  assert.deepEqual(validateLead({ name: 'Aarav', email: 'a@b.co', phone: '' }), {})
  assert.deepEqual(validateLead({ name: 'Priya', email: '', phone: '+91 98200 11223' }), {})
  assert.deepEqual(
    validateLead({ name: 'Rohan', email: 'rohan@test.com', phone: '9820011223', status: 'New', followUpDate: '2024-02-29' }),
    {},
  )

  assert.ok(validateLead({ name: 'Bad', email: 'not-an-email', phone: '' }).email)
  assert.ok(validateLead({ name: 'Bad', email: '', phone: '12345' }).phone)
  assert.ok(validateLead({ name: 'Bad', email: '', phone: '1234567890123456' }).phone)
  assert.ok(validateLead({ name: 'Bad', email: '', phone: 'abc-1234567' }).phone)
  assert.ok(validateLead({ name: 'Bad', email: 'ok@test.com', phone: '', status: 'Archived' }).status)
  assert.ok(validateLead({ name: 'Bad', email: 'ok@test.com', phone: '', followUpDate: '2026-02-30' }).followUpDate)
  assert.ok(validateLead({ name: 'Bad', email: 'ok@test.com', phone: '', followUpDate: '2026-13-01' }).followUpDate)
})

test('duplicate email and phone validation trims whitespace and ignores phone punctuation', () => {
  const existing = [
    { id: 1, name: 'Aarav', email: '  Aarav@Example.com ', phone: '(982) 001-1223', status: 'New', followUpDate: '' },
    { id: 2, name: 'Priya', email: 'priya@example.com', phone: '', status: 'Contacted', followUpDate: '' },
  ]

  const dupEmail = validateLead({ name: 'Copy', email: 'aarav@example.com', phone: '' }, existing)
  assert.equal(dupEmail.email, 'Another lead already uses this email.')

  const dupPhone = validateLead({ name: 'Copy', email: '', phone: '98200 11223' }, existing)
  assert.equal(dupPhone.phone, 'Another lead already uses this phone number.')

  const othersForLead1 = existing.filter((l) => l.id !== 1)
  assert.deepEqual(
    validateLead({ name: 'Aarav Updated', email: 'aarav@example.com', phone: '9820011223', status: 'Contacted', followUpDate: '' }, othersForLead1),
    {},
  )

  assert.deepEqual(validateLead({ name: 'New Lead', email: 'new@example.com', phone: '' }, existing), {})
})

test('add and edit lead helpers normalize values without mutating existing lists', () => {
  assert.deepEqual(
    normalizeLeadValues({ name: '  Neha  ', email: ' neha@x.com ', phone: ' 9876543210 ', status: 'New', followUpDate: ' 2026-12-25 ' }),
    { name: 'Neha', email: 'neha@x.com', phone: '9876543210', status: 'New', followUpDate: '2026-12-25' },
  )

  const initial = [
    { id: 1, name: 'Existing', email: 'ex@example.com', phone: '', status: 'New', followUpDate: '2026-12-20' },
  ]
  const added = createLead(
    initial,
    { name: '  New Lead ', email: ' new@example.com ', phone: '', status: 'Contacted', followUpDate: '2026-12-30' },
    2,
  )
  assert.equal(initial.length, 1)
  assert.equal(added.length, 2)
  assert.deepEqual(added[0], {
    id: 2,
    name: 'New Lead',
    email: 'new@example.com',
    phone: '',
    status: 'Contacted',
    followUpDate: '2026-12-30',
  })

  const edited = updateLead(added, 1, {
    name: ' Existing Edited ',
    email: 'ex2@example.com',
    phone: ' 9998887776 ',
    status: 'Won',
    followUpDate: '2026-12-20',
  })
  assert.equal(added[1].name, 'Existing')
  assert.deepEqual(edited[1], {
    id: 1,
    name: 'Existing Edited',
    email: 'ex2@example.com',
    phone: '9998887776',
    status: 'Won',
    followUpDate: '2026-12-20',
  })
  assert.equal(edited[0], added[0])
})

test('search and status filtering apply individually and together', () => {
  const leads = [
    { id: 1, name: 'Aarav Sharma', email: 'a@example.com', phone: '', status: 'New', followUpDate: '' },
    { id: 2, name: 'Aarav Verma', email: 'av@example.com', phone: '', status: 'Won', followUpDate: '' },
    { id: 3, name: 'Priya Nair', email: 'p@example.com', phone: '', status: 'Won', followUpDate: '' },
    { id: 4, name: 'Neha Kapoor', email: 'n@example.com', phone: '', status: 'Lost', followUpDate: '' },
  ]

  assert.equal(filterLeads(leads, '', '').length, 4)
  assert.deepEqual(filterLeads(leads, '  aarav ', '').map((l) => l.id), [1, 2])
  assert.deepEqual(filterLeads(leads, '', 'Won').map((l) => l.id), [2, 3])
  assert.deepEqual(filterLeads(leads, 'aarav', 'Won').map((l) => l.id), [2])
  assert.deepEqual(filterLeads(leads, 'aarav', 'Lost'), [])
})

test('API client sends CRUD requests and surfaces server/network errors cleanly', async () => {
  const calls = []
  await withMockFetch(
    async (url, opts) => {
      calls.push({ url, opts })
      if (opts.method === 'DELETE') return { status: 204, ok: true }
      if (opts.method === 'GET') return { status: 200, ok: true, json: async () => [{ id: 1, name: 'Aarav' }] }
      if (opts.method === 'POST') return { status: 201, ok: true, json: async () => ({ id: 2, ...JSON.parse(opts.body) }) }
      if (opts.method === 'PUT') return { status: 200, ok: true, json: async () => ({ id: 2, ...JSON.parse(opts.body) }) }
      throw new Error('Unexpected call')
    },
    async () => {
      assert.deepEqual(await api.list(), [{ id: 1, name: 'Aarav' }])
      const created = await api.create({ name: 'New', email: 'n@example.com', phone: '', status: 'New', followUpDate: '' })
      assert.equal(created.id, 2)
      const updated = await api.update(2, { name: 'Edited', email: 'n@example.com', phone: '', status: 'Won', followUpDate: '' })
      assert.equal(updated.status, 'Won')
      assert.equal(await api.remove(2), null)
    },
  )

  assert.equal(calls[0].url, '/api/leads')
  assert.equal(calls[0].opts.method, 'GET')
  assert.equal(calls[1].opts.method, 'POST')
  assert.equal(calls[2].url, '/api/leads/2')
  assert.equal(calls[2].opts.method, 'PUT')
  assert.equal(calls[3].url, '/api/leads/2')
  assert.equal(calls[3].opts.method, 'DELETE')

  await withMockFetch(
    async () => ({ status: 409, ok: false, json: async () => ({ error: 'Duplicate email' }) }),
    async () => {
      await assert.rejects(() => api.create({ name: 'Dup' }), /Duplicate email/)
    },
  )

  await withMockFetch(
    async () => {
      throw new TypeError('fetch failed')
    },
    async () => {
      await assert.rejects(() => api.list(), /Cannot reach the server/)
    },
  )
})

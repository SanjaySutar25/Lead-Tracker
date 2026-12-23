import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatDate,
  getFollowUpState,
  isValidDateString,
  offsetDate,
  toLocalDateString,
} from '../src/utils/dateUtils.js'
import { createLead, filterLeads, normalizeLeadValues, updateLead } from '../src/utils/leads.js'
import { loadLeads, saveLeads, STORAGE_KEY } from '../src/utils/storage.js'
import { validateLead } from '../src/utils/validate.js'

function withMockLocalStorage(impl, fn) {
  const original = globalThis.localStorage
  Object.defineProperty(globalThis, 'localStorage', {
    value: impl,
    configurable: true,
    writable: true,
  })
  try {
    fn()
  } finally {
    if (original === undefined) {
      delete globalThis.localStorage
    } else {
      Object.defineProperty(globalThis, 'localStorage', {
        value: original,
        configurable: true,
        writable: true,
      })
    }
  }
}

function createMemoryStorage(initial = {}, { failGet = false, failSetMatch = null } = {}) {
  const store = new Map(Object.entries(initial))
  return {
    store,
    getItem(key) {
      if (failGet) throw new Error('Storage read blocked')
      return store.has(key) ? store.get(key) : null
    },
    setItem(key, value) {
      if (failSetMatch && failSetMatch(key, value)) {
        throw new Error('QuotaExceededError')
      }
      store.set(key, String(value))
    },
    removeItem(key) {
      store.delete(key)
    },
    clear() {
      store.clear()
    },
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
  assert.deepEqual(validateLead({ name: 'Rohan', email: 'rohan@test.com', phone: '9820011223', status: 'New', followUpDate: '2024-02-29' }), {})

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
    { id: '1', name: 'Aarav', email: '  Aarav@Example.com ', phone: '(982) 001-1223', status: 'New', followUpDate: '' },
    { id: '2', name: 'Priya', email: 'priya@example.com', phone: '', status: 'Contacted', followUpDate: '' },
  ]

  const dupEmail = validateLead({ name: 'Copy', email: 'aarav@example.com', phone: '' }, existing)
  assert.equal(dupEmail.email, 'Another lead already uses this email.')

  const dupPhone = validateLead({ name: 'Copy', email: '', phone: '98200 11223' }, existing)
  assert.equal(dupPhone.phone, 'Another lead already uses this phone number.')

  // Editing an existing lead excludes itself from `others`, so keeping its own contact is valid.
  const othersForLead1 = existing.filter((l) => l.id !== '1')
  assert.deepEqual(
    validateLead({ name: 'Aarav Updated', email: 'aarav@example.com', phone: '9820011223', status: 'Contacted', followUpDate: '' }, othersForLead1),
    {},
  )

  // Blank phone does not collide with another lead that also has a blank phone.
  assert.deepEqual(validateLead({ name: 'New Lead', email: 'new@example.com', phone: '' }, existing), {})
})

test('add and edit lead helpers normalize values without mutating existing lists', () => {
  assert.deepEqual(
    normalizeLeadValues({ name: '  Neha  ', email: ' neha@x.com ', phone: ' 9876543210 ', status: 'New', followUpDate: ' 2026-12-25 ' }),
    { name: 'Neha', email: 'neha@x.com', phone: '9876543210', status: 'New', followUpDate: '2026-12-25' },
  )

  const initial = [
    { id: 'l-1', name: 'Existing', email: 'ex@example.com', phone: '', status: 'New', followUpDate: '2026-12-20' },
  ]
  const added = createLead(
    initial,
    { name: '  New Lead ', email: ' new@example.com ', phone: '', status: 'Contacted', followUpDate: '2026-12-30' },
    'l-2',
  )
  assert.equal(initial.length, 1)
  assert.equal(added.length, 2)
  assert.deepEqual(added[0], {
    id: 'l-2',
    name: 'New Lead',
    email: 'new@example.com',
    phone: '',
    status: 'Contacted',
    followUpDate: '2026-12-30',
  })

  const edited = updateLead(added, 'l-1', {
    name: ' Existing Edited ',
    email: 'ex2@example.com',
    phone: ' 9998887776 ',
    status: 'Won',
    followUpDate: '2026-12-20',
  })
  assert.equal(added[1].name, 'Existing')
  assert.deepEqual(edited[1], {
    id: 'l-1',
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
    { id: '1', name: 'Aarav Sharma', email: 'a@example.com', phone: '', status: 'New', followUpDate: '' },
    { id: '2', name: 'Aarav Verma', email: 'av@example.com', phone: '', status: 'Won', followUpDate: '' },
    { id: '3', name: 'Priya Nair', email: 'p@example.com', phone: '', status: 'Won', followUpDate: '' },
    { id: '4', name: 'Neha Kapoor', email: 'n@example.com', phone: '', status: 'Lost', followUpDate: '' },
  ]

  assert.equal(filterLeads(leads, '', '').length, 4)
  assert.deepEqual(filterLeads(leads, '  aarav ', '').map((l) => l.id), ['1', '2'])
  assert.deepEqual(filterLeads(leads, '', 'Won').map((l) => l.id), ['2', '3'])
  assert.deepEqual(filterLeads(leads, 'aarav', 'Won').map((l) => l.id), ['2'])
  assert.deepEqual(filterLeads(leads, 'aarav', 'Lost'), [])
})

test('localStorage seeds on first run, persists valid leads, and preserves empty lists', () => {
  const storage = createMemoryStorage()
  withMockLocalStorage(storage, () => {
    const first = loadLeads()
    assert.equal(first.leads.length, 6)
    assert.equal(first.warning, '')
    assert.ok(storage.store.has(STORAGE_KEY))

    const custom = [
      { id: 'c-1', name: 'Custom Lead', email: 'c@example.com', phone: '', status: 'Contacted', followUpDate: '2026-12-30' },
    ]
    assert.equal(saveLeads(custom), true)
    assert.deepEqual(loadLeads(), { leads: custom, warning: '' })

    assert.equal(saveLeads([]), true)
    assert.deepEqual(loadLeads(), { leads: [], warning: '' })
  })
})

test('localStorage recovers from corrupted JSON, non-array data, partial corruption, and invalid entries', () => {
  // Invalid JSON
  const badJson = createMemoryStorage({ [STORAGE_KEY]: '{broken-json' })
  withMockLocalStorage(badJson, () => {
    const result = loadLeads()
    assert.equal(result.leads.length, 6)
    assert.match(result.warning, /backup/i)
    const backupKey = [...badJson.store.keys()].find((k) => k.startsWith(`${STORAGE_KEY}.backup-`))
    assert.ok(backupKey)
    assert.equal(badJson.store.get(backupKey), '{broken-json')
    assert.equal(JSON.parse(badJson.store.get(STORAGE_KEY)).length, 6)
  })

  // Non-array JSON
  const nonArray = createMemoryStorage({ [STORAGE_KEY]: '{"oops":true}' })
  withMockLocalStorage(nonArray, () => {
    const result = loadLeads()
    assert.equal(result.leads.length, 6)
    assert.match(result.warning, /backup/i)
  })

  // Mixed valid and invalid leads keeps valid ones
  const validLead = { id: 'ok-1', name: 'Valid Lead', email: 'v@example.com', phone: '', status: 'New', followUpDate: '2026-12-23' }
  const mixed = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify([
      validLead,
      { id: 'bad-1', name: 'Bad Date', email: 'b@example.com', phone: '', status: 'New', followUpDate: '2026-02-30' },
      { id: 'bad-2', name: 'No Contact', email: '', phone: '   ', status: 'New', followUpDate: '' },
      null,
    ]),
  })
  withMockLocalStorage(mixed, () => {
    const result = loadLeads()
    assert.deepEqual(result.leads, [validLead])
    assert.match(result.warning, /backup/i)
  })

  // All entries invalid recovers with seed leads
  const allInvalid = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify([
      { id: 'x', name: 'Bad Status', email: 'x@example.com', phone: '', status: 'Unknown', followUpDate: '' },
    ]),
  })
  withMockLocalStorage(allInvalid, () => {
    const result = loadLeads()
    assert.equal(result.leads.length, 6)
    assert.match(result.warning, /backup/i)
  })
})

test('localStorage failure modes return safe warnings without throwing', () => {
  const blockedRead = createMemoryStorage({}, { failGet: true })
  withMockLocalStorage(blockedRead, () => {
    const result = loadLeads()
    assert.equal(result.leads.length, 6)
    assert.match(result.warning, /unavailable/i)
  })

  const blockedWrite = createMemoryStorage({ [STORAGE_KEY]: '{broken' }, { failSetMatch: () => true })
  withMockLocalStorage(blockedWrite, () => {
    assert.equal(saveLeads([]), false)
    const result = loadLeads()
    assert.equal(result.leads.length, 6)
    assert.match(result.warning, /could not be backed up/i)
  })

  const backupOnlyWrite = createMemoryStorage(
    { [STORAGE_KEY]: '{broken' },
    { failSetMatch: (key) => key === STORAGE_KEY },
  )
  withMockLocalStorage(backupOnlyWrite, () => {
    const result = loadLeads()
    assert.equal(result.leads.length, 6)
    assert.match(result.warning, /could not be saved/i)
  })
})

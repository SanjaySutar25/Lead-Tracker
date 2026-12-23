import express from 'express'
import { initDb, pool } from './db.js'
import { STATUSES } from '../src/utils/constants.js'
import { isValidDateString } from '../src/utils/dateUtils.js'
import { validateLead } from '../src/utils/validate.js'

// to_char keeps the date a plain string, so no timezone conversion can shift it.
const COLUMNS = `id, name, email, phone, status, COALESCE(to_char(follow_up_date, 'YYYY-MM-DD'), '') AS "followUpDate"`

const app = express()
app.use(express.json())

const fail = (status, message) => Object.assign(new Error(message), { status })

// The server validates too, because requests can bypass the form.
function parse(body) {
  const lead = {}
  for (const key of ['name', 'email', 'phone', 'status', 'followUpDate']) {
    if (typeof body?.[key] !== 'string') throw fail(400, `Missing field: ${key}`)
    lead[key] = body[key].trim()
  }
  const errors = Object.values(validateLead(lead))
  if (errors.length) throw fail(400, errors[0])
  if (!STATUSES.includes(lead.status)) throw fail(400, 'Choose a valid status.')
  if (lead.followUpDate && !isValidDateString(lead.followUpDate)) throw fail(400, 'Enter a valid date.')
  return [lead.name, lead.email, lead.phone, lead.status, lead.followUpDate || null]
}

function parseId(value) {
  if (!/^\d{1,9}$/.test(value)) throw fail(404, 'Lead not found.')
  return Number(value)
}

app.get('/api/leads', async (req, res) => {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM leads ORDER BY id DESC`)
  res.json(rows)
})

app.post('/api/leads', async (req, res) => {
  const { rows } = await pool.query(
    `INSERT INTO leads (name, email, phone, status, follow_up_date) VALUES ($1,$2,$3,$4,$5) RETURNING ${COLUMNS}`,
    parse(req.body),
  )
  res.status(201).json(rows[0])
})

app.put('/api/leads/:id', async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE leads SET name=$1, email=$2, phone=$3, status=$4, follow_up_date=$5 WHERE id=$6 RETURNING ${COLUMNS}`,
    [...parse(req.body), parseId(req.params.id)],
  )
  if (!rows.length) throw fail(404, 'Lead not found.')
  res.json(rows[0])
})

app.delete('/api/leads/:id', async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM leads WHERE id=$1', [parseId(req.params.id)])
  if (!rowCount) throw fail(404, 'Lead not found.')
  res.status(204).end()
})

app.use((error, req, res, next) => {
  if (error.code === '23505') {
    return res.status(409).json({ error: 'Another lead already uses this email or phone number.' })
  }
  if (error.code === '22007' || error.code === '23514') {
    return res.status(400).json({ error: 'Invalid lead data.' })
  }
  if (!error.status) console.error(error)
  res.status(error.status || 500).json({
    error: error.status ? error.message : 'Database error. Check the server terminal.',
  })
})

const port = Number(process.env.PORT) || 3001
await initDb()
app.listen(port, '127.0.0.1', () => console.log(`API ready on http://127.0.0.1:${port}`))

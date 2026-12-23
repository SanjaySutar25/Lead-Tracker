import pg from 'pg'
import { offsetDate } from '../src/utils/dateUtils.js'

try { process.loadEnvFile() } catch { /* no .env file: use the environment */ }
if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL in a .env file (see .env.example).')
}

export let pool

// Creates the database, table and sample rows the first time only.
export async function initDb() {
  const url = new URL(process.env.DATABASE_URL)
  const name = decodeURIComponent(url.pathname.slice(1))
  if (!name) throw new Error('DATABASE_URL must include a database name.')

  const admin = new URL(url)
  admin.pathname = '/postgres'
  try {
    const client = new pg.Client({ connectionString: url.href })
    await client.connect()
    await client.end()
  } catch (error) {
    if (error.code !== '3D000') throw error // 3D000 = database does not exist
    const client = new pg.Client({ connectionString: admin.href })
    await client.connect()
    await client.query(`CREATE DATABASE "${name.replaceAll('"', '""')}"`)
    await client.end()
  }

  pool = new pg.Pool({ connectionString: url.href })
  pool.on('error', (error) => console.error('Database connection lost:', error.message))

  const client = await pool.connect()
  try {
    const { rows } = await client.query("SELECT to_regclass('leads') AS found")
    if (rows[0].found) return
    await client.query('BEGIN')
    await client.query(`
      CREATE TABLE leads (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL CHECK (btrim(name) <> ''),
        email TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL CHECK (status IN ('New', 'Contacted', 'Won', 'Lost')),
        follow_up_date DATE,
        CHECK (btrim(email) <> '' OR btrim(phone) <> '')
      );
      CREATE UNIQUE INDEX leads_email ON leads (lower(btrim(email))) WHERE btrim(email) <> '';
      CREATE UNIQUE INDEX leads_phone ON leads (regexp_replace(phone, '[^0-9]', '', 'g')) WHERE btrim(phone) <> '';
    `)
    const samples = [
      ['Aarav Sharma', 'aarav.sharma@example.com', '+91 98200 11223', 'New', offsetDate(-2)],
      ['Priya Nair', 'priya.nair@example.com', '', 'Contacted', offsetDate(0)],
      ['Rohan Mehta', '', '+91 99300 44556', 'New', offsetDate(3)],
      ['Sneha Iyer', 'sneha.iyer@example.com', '+91 98765 20011', 'Won', offsetDate(-5)],
      ['Vikram Desai', 'vikram.desai@example.com', '', 'Lost', null],
      ['Neha Kapoor', 'neha.kapoor@example.com', '+91 90040 77889', 'Contacted', offsetDate(-1)],
    ]
    for (const row of samples) {
      await client.query(
        'INSERT INTO leads (name, email, phone, status, follow_up_date) VALUES ($1,$2,$3,$4,$5)',
        row,
      )
    }
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

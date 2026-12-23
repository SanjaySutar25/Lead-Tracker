# Mini Lead Follow-Up Tracker

A lightweight CRM-style app for capturing leads and spotting overdue follow-ups. Data is stored in PostgreSQL via an Express API.

## Features
- Create, read, update, and delete leads with client-side and server-side validation
- Duplicate email (trimmed, case-insensitive) and duplicate phone (digit-based) checks, enforced both in the UI and with PostgreSQL unique indexes
- Live search by name combined with status filtering (`New`, `Contacted`, `Won`, `Lost`)
- Summary cards for total leads, per-status counts, and overdue follow-ups
- Local calendar date indicators (`Overdue`, `Today`, `Upcoming`); `Won` and `Lost` leads are never flagged
- Automatic database, table, and 6 sample lead creation on first server start
- Responsive layout across desktop, tablet, and mobile viewports

## Technologies
React 19, Vite 8, JavaScript (ES modules), HTML, CSS, Node.js, Express 5, PostgreSQL (`pg`), Lucide React, Node.js test runner (`node:test`)

## Prerequisites
- Node.js 20.19+ or 22.12+
- npm
- A running PostgreSQL server

## Setup and Installation
```bash
npm install
```

Create your `.env` file from `.env.example` and add your PostgreSQL password:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux / Git Bash:**
```bash
cp .env.example .env
```

Update `DATABASE_URL` inside `.env`:
```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/lead_tracker
```
Special characters in passwords must be URL-encoded (for example, `@` as `%40`).

## Available Commands
```bash
npm run dev      # starts Express API (http://127.0.0.1:3001) and Vite frontend (http://localhost:5173)
npm test         # runs automated unit tests (node --test tests/*.test.js)
npm run build    # builds the frontend production bundle into dist/
npm run preview  # previews the production frontend build
```

## API Endpoints
- `GET /api/leads` — list all leads ordered newest first
- `POST /api/leads` — create a new lead (`201 Created`, `400` validation error, `409` duplicate email/phone)
- `PUT /api/leads/:id` — update an existing lead (`200 OK`, `400`/`404`/`409`)
- `DELETE /api/leads/:id` — delete a lead (`204 No Content`, `404`)

Vite proxies `/api` requests to `http://127.0.0.1:3001` during development.

## Project Structure
```text
server/
  db.js                      # PostgreSQL pool, first-run DB/table creation, and seed rows
  index.js                   # Express API routes, server-side validation, and error handling
src/
  App.jsx                    # main application state, API calls, filtering, and toasts
  index.css                  # styles and responsive breakpoints
  main.jsx                   # React root entrypoint
  components/
    DashboardCards.jsx       # summary metric cards
    LeadForm.jsx             # add/edit lead modal dialog
    LeadTable.jsx            # responsive leads table / mobile card rows with Edit & Delete
    SearchFilter.jsx         # search input, status filter, and clear button
    StatusBadge.jsx          # colored status pill
  utils/
    api.js                   # fetch wrapper for /api/leads
    constants.js             # shared status values
    dateUtils.js             # local calendar date parsing, validation, and follow-up state
    leads.js                 # pure add, edit, normalize, and filter helpers
    validate.js              # shared client/server lead validation and duplicate checks
tests/
  logic.test.js              # automated tests for dates, validation, helpers, filtering, and API client
```

## Manual Verification Walkthrough
1. Ensure PostgreSQL is running and `.env` is configured.
2. Run `npm run dev` and open `http://localhost:5173`. Confirm 6 sample leads load from PostgreSQL.
3. Click **Add New Lead**, enter a name, an email, and yesterday's date. Confirm the row shows the red **Overdue** badge and the **Overdue Follow-ups** card increments.
4. Refresh the page. Confirm the lead persists from PostgreSQL.
5. Edit the lead, change **Status** to **Won**, and save. Confirm the **Overdue** badge disappears.
6. Refresh the page. Confirm it remains **Won**.
7. Search by part of the name and select **Won** in the status filter. Confirm both filters apply together.
8. Submit an empty form to confirm validation errors display and clear while typing.
9. Delete the test lead and refresh to confirm deletion persisted.

To inspect stored rows:
```bash
psql -U postgres -d lead_tracker -c "SELECT * FROM leads;"
```

The database and `leads` table are created automatically on first start (your PostgreSQL user needs permission to create databases, or create `lead_tracker` beforehand).

## Known Limitations
- No authentication or authorization; intended for local development/demo use only.
- `npm run build` builds the frontend only and does not bundle/deploy the Express server.
- Changes made elsewhere appear after a refresh; concurrent edits follow last-save-wins behavior.
- Data from the earlier `localStorage` version is not migrated.
- Phone duplicate checks compare digits only; country-code prefixes (e.g., `+91`) and non-prefixed versions of the same number are not normalized as duplicates.
- Automated tests cover pure utilities and the API client with mocked `fetch`; live PostgreSQL and browser UI flows require manual verification when PostgreSQL/Chrome are available.

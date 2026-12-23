# Mini Lead Follow-Up Tracker

A lightweight CRM-style app for capturing leads and spotting overdue follow-ups. All data is stored locally in your browser via `localStorage`.

## Features
- Add and edit leads with field-level validation (required name, required email or phone, email format, phone format/length, valid status, valid calendar date)
- Case-insensitive duplicate email check (trimmed) and digit-based duplicate phone check (ignoring spaces, dashes, and parentheses)
- Live search by name combined with status filtering (`New`, `Contacted`, `Won`, `Lost`)
- Summary cards for total leads, per-status counts, and overdue follow-ups
- Local calendar date indicators (`Overdue`, `Today`, `Upcoming`); `Won` and `Lost` leads are never flagged
- `localStorage` persistence with 6 sample leads on first run, preserved empty lists, and automatic backup/recovery when stored data is damaged
- Cross-tab sync via the browser `storage` event
- Responsive layout across desktop, tablet, and mobile viewports

## Technologies
React 19, Vite 8, JavaScript (ES modules), HTML, CSS, LocalStorage, Lucide React, Node.js test runner (`node:test`)

## Prerequisites
- Node.js 20.19+ or 22.12+
- npm

## Setup and Installation
```bash
npm install
```

## Available Commands
```bash
npm run dev      # start the local Vite dev server (usually http://localhost:5173)
npm test         # run automated unit tests (node --test tests/*.test.js)
npm run build    # build the production bundle into dist/
npm run preview  # preview the production build locally
```

## Project Structure
```text
src/
  App.jsx                    # main application state, persistence wiring, sync, and toasts
  index.css                  # styles and responsive breakpoints
  main.jsx                   # React root entrypoint
  components/
    DashboardCards.jsx       # summary metric cards
    LeadForm.jsx             # add/edit lead modal dialog
    LeadTable.jsx            # responsive leads table / mobile card rows
    SearchFilter.jsx         # search input, status filter, and clear button
    StatusBadge.jsx          # colored status pill
  utils/
    dateUtils.js             # local calendar date parsing, validation, and follow-up state
    leads.js                 # pure add, edit, normalize, and filter helpers
    storage.js               # localStorage load/save, first-run seeding, and corruption recovery
    validate.js              # lead form validation and duplicate checks
tests/
  logic.test.js              # automated tests for dates, validation, add/edit, filtering, and storage
```

## Manual Verification Walkthrough
1. Click **Add New Lead**, enter a name, an email, and yesterday's date. Confirm the row shows the red **Overdue** badge and the **Overdue Follow-ups** card increments.
2. Refresh the page. Confirm the lead persists.
3. Edit the lead, change **Status** to **Won**, and save. Confirm the **Overdue** badge disappears.
4. Refresh the page. Confirm it remains **Won**.
5. Enter part of the lead's name in search and select **Won** in the status filter. Confirm both filters apply together.
6. Submit an empty form in the modal. Confirm name and contact validation errors display and clear as you type.
7. Press `Escape`, click the close (`×`) button, or click the dimmed backdrop outside the modal to confirm it closes cleanly.
8. Test on a narrow mobile viewport (for example, 375px wide) to verify stacked lead cards, summary cards, filters, modal scrolling, and no horizontal overflow.

To reset the sample data, run `localStorage.removeItem('leadTracker.leads')` in the browser console and refresh (this deletes your current leads).

## Known Limitations
- Data is stored per browser and device with no backend, sync across devices, accounts, or encryption.
- Leads cannot be deleted from the UI; mark them **Lost** instead.
- Sample seed dates are set relative to the first run and age from then on.
- Phone duplicate checks compare digits only; country-code prefixes (e.g., `+91`) and non-prefixed versions of the same number are not normalized as duplicates.
- Cross-tab edits sync on the `storage` event, but simultaneous edits to the same lead follow last-save-wins behavior.
- Automated tests cover pure JavaScript utility/storage logic in Node; interactive browser UI flows still benefit from manual verification.

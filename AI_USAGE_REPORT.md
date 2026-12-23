# AI Usage Report

## Original Generation (to be verified by the user)
| Item | Value |
|---|---|
| AI tool | Confirm from your original chat export (previous draft stated Claude chat, not Claude Code) |
| Model | Unverified — confirm exact model name from your original session export |
| Input tokens | Unavailable |
| Output tokens | Unavailable |
| Total tokens | Unavailable |
| Quota | Unavailable |

## Review and Improvement Pass
| Item | Value |
|---|---|
| AI tool | Antigravity coding assistant |
| Model | Gemini (exact billing/usage metrics not exposed to the assistant) |
| Input tokens | Unavailable |
| Output tokens | Unavailable |
| Total tokens | Unavailable |
| Quota | Unavailable |

## Scope of AI-Assisted Changes
- Original project files (source, styles, tests, README, and initial report) were already present before this review pass.
- In this review pass, existing utilities, React components, CSS responsiveness, automated Node unit tests, `README.md`, and this report were reviewed and updated in place without rebuilding from scratch.

## Checks Actually Executed in This Session
- `npm install`: succeeded (21 packages added, 0 vulnerabilities reported).
- `npm test` (`node --test tests/*.test.js`): **10 of 10 passed** (0 failed, 517.685 ms). Covered:
  - Local calendar date helpers, strict date validation, month/leap-year rollover, and date formatting
  - Overdue, Today, and Upcoming detection for `New` and `Contacted`, plus ignoring empty/invalid dates
  - `Won` and `Lost` leads never marked overdue, today, or upcoming
  - Form validation (required name/contact, email/phone format and length, status validity, calendar date validity, missing properties)
  - Duplicate email (trimmed, case-insensitive) and duplicate phone (punctuation-insensitive) validation, including excluding the edited lead from itself
  - Pure add and edit lead helpers (normalization and immutability)
  - Individual and combined search + status filtering
  - `localStorage` first-run seeding, persistence, empty-list preservation, corrupted JSON/non-array/partial/invalid-entry recovery with backup, and read/write failure warnings
- `npm run build` (`vite build`): **succeeded** in 4.18 s (`dist/index.html`, `dist/assets/index-CT7bMikt.css`, `dist/assets/index-B9gSuVIM.js`).
- `npm run dev`: Vite dev server started at `http://localhost:5173/`.

## Not Executed — Still Requires Manual Verification
- **Interactive browser verification was NOT executed in this session.** The browser subagent could not connect to Chrome (`DevToolsActivePort` not found / Chrome remote debugging not enabled).
- The following flows still need to be tested manually in a real browser at `http://localhost:5173/`:
  - First-run display of 6 sample leads and accurate summary card counts (`Total`, `New`, `Contacted`, `Won`, `Lost`, `Overdue`)
  - Empty-form submission errors, clearing errors while typing, and half-typed date input handling (`validity.badInput`)
  - Modal close behavior (`×` button, `Cancel`, `Escape`, and clicking the dimmed backdrop outside the form) plus focus return to trigger button
  - Adding an overdue lead, refreshing to confirm persistence, editing its status to `Won` to clear Overdue, and refreshing again
  - Live duplicate email and duplicate phone rejection in the modal
  - Combined search + status filtering, empty filter state, and `Clear filters`
  - Cross-tab sync via the `storage` event (including `localStorage.clear()` and corrupted-storage warning toast)
  - Responsive layout and horizontal overflow checks across desktop, tablet, and narrow mobile viewports (e.g. 375 px)
  - Browser console free of runtime errors/warnings
- Verification against the **original external assignment brief** (the brief document was not present in the project directory).

## Evidence to Collect Before Final Submission
- Export or screenshot your original AI chat history showing the exact tool and model name used to generate the project.
- Screenshot your plan's usage page if it reports token/quota figures (do not estimate missing values).
- Record or screenshot the manual browser demonstration steps from `README.md` after running them yourself.

## My Review (to be completed by me)
| Area | Reviewed | Tested | Kept or corrected | Notes |
|---|---|---|---|---|
| Add and edit form | | | | |
| Modal behavior | | | | |
| Search and filters | | | | |
| Overdue logic | | | | |
| LocalStorage & recovery | | | | |
| Responsive UI | | | | |
| Original brief checklist | | | | |

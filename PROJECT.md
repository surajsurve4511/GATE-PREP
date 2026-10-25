# Project: GATE Nexus — User Convenience & Verification Suite

## Architecture
- **Frontend**: React 18 + Vite SPA with Tailwind CSS (`gate-prep-app/client`)
  - State-based tab routing in `App.jsx`
  - Components: `StudyPlanner.jsx` (Timetable), `Library.jsx` (Resource Explorer, PYQ Tracker), `Dashboard.jsx`, `Tools.jsx`, `MindCoach.jsx`
- **Backend**: Node.js Express REST API (`gate-prep-app/server`)
  - Database: PostgreSQL (with fallback resilience)
  - Endpoints: `/api/schedule`, `/api/library/roots`, `/api/library/list`, `/api/library/open`
- **Desktop Shell**: Python 3 PyGObject (GTK + WebKit) (`gate-prep-app/gate-nexus-app.py`)

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Timetable 12h Format | Display and handle daily timetable slots in 12-hour AM/PM format | M1 | ORIGINAL_REQUEST § R1 (DONE) |
| 2 | Timetable Slot Formatter | Utility function to parse 24h / slot strings into clean AM/PM format | M1 | Survey Report § 5.1 (DONE) |
| 3 | Root Library Linux Path Support | Ensure library roots point to valid local Linux paths instead of Windows C:\ paths | M2 | ORIGINAL_REQUEST § R2 (DONE) |
| 4 | Library File Opening | Ensure clicking root library items opens local files via `/api/library/open` in a new tab | M2 | ORIGINAL_REQUEST § R2 (DONE) |
| 5 | PYQ Tracker Local File Trigger | Add direct file-opening triggers in PYQ Tracker for local papers/notes | M2 | ORIGINAL_REQUEST § R2 (DONE) |
| 6 | Active Timetable Slot Highlight | Visual indicator/highlight on the timetable slot matching current time | M3 | ORIGINAL_REQUEST § R3 (DONE) |
| 7 | Library Resource Search Filter | Real-time search filter input in Resource Explorer to quickly find files/folders | M3 | ORIGINAL_REQUEST § R3 (DONE) |
| 8 | Automated Verification Test Suite | Unit/integration test harness verifying 12h format and local path resolution | M4 | ORIGINAL_REQUEST § Acceptance Criteria (DONE) |
| 9 | Client Build & Lint Verification | Ensure `npm run build` succeeds with zero errors | M4 | Survey Report § 3.2 (DONE) |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Timetable 12-Hour Format (R1) | `StudyPlanner.jsx`: 12h time formatter utility and AM/PM schedule slots | none | DONE |
| 2 | Local Content Verification (R2) | `Library.jsx` & `server/index.js`: Linux paths, PYQ file trigger, local open | none | DONE |
| 3 | Proactive Convenience Improvements (R3) | `StudyPlanner.jsx` & `Library.jsx`: active slot badge, resource search | M1, M2 | DONE |
| 4 | Verification Test Suite & Final Audit | Verification against rubrics, unit tests, and forensic integrity | M1, M2, M3 | DONE |

## Interface Contracts
### `formatTo12Hour(timeStr)`
- Input: String (e.g., `'06:00 – 08:00'`, `'20:00+'`, `'09:00'`, `'14:30'`)
- Output: String in 12-hour AM/PM format (e.g., `'6:00 AM – 8:00 AM'`, `'8:00 PM+'`, `'9:00 AM'`, `'2:30 PM'`)
- Robustness: If already in AM/PM or unparseable, return sanitized original string.

### `/api/library/open?path=<resolved_local_path>`
- Query parameter: `path` (string, local filesystem path)
- Response: File stream / inline viewing (`res.sendFile`) with `Content-Disposition: inline` or 404 JSON with helpful error message if not found.
- Client action: `window.open('/api/library/open?path=' + encodeURIComponent(path), '_blank')`

## Code Layout
- `gate-prep-app/client/src/components/StudyPlanner.jsx`: Timetable UI, 12-hour formatter, active slot highlight
- `gate-prep-app/client/src/components/Library.jsx`: Resource Explorer with search filter, PYQ Tracker with local document triggers
- `gate-prep-app/server/index.js`: Library API endpoints, Linux path fallback, and inline file streamer

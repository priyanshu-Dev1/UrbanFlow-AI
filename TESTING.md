# UrbanFlow AI — Testing & QA Report

This document records the tests actually executed against the current codebase, their outcomes, environment details, and items that remain **UNVERIFIED**.

---

## Test Environment

- **Runtime:** Node.js `v22.24.0`
- **Build Tooling:** Vite `8.4.4`, TypeScript `7.0.2`
- **Unit Test Runner:** `node:test` executed via `tsx` (`npm test`)
- **Browser Automation:** Headless Chromium via `playwright-cli`
- **Viewports Tested:** Desktop `1440×900`, Mobile `390×844`
- **Note:** Automated verification was not executed on physical mobile devices, Safari, Firefox, or assistive screen readers.

---

## Unit Tests (`npm test`)

Command: `tsx --test src/lib/analytics.test.ts src/lib/workflow.test.ts`

Covers **24 unit tests** across domain logic, provenance separation, input bounds, CSV security, dynamic seed scenario consistency, and storage fallback behavior:

1. `getRiskTier` maps score bands accurately.
2. Source provenance labels are strictly distinct from workflow status labels.
3. Simulated incidents never enter operational queue and both queues sort strictly descending.
4. Seed dataset separates operational (`8`) and simulated (`2`) queues with descending sort and matching metrics.
5. Simulated drills never generate physical crew dispatch instructions or accept crew assignment.
6. Simulated drills do not inflate operational ward cluster density or ward risk simulations.
7. Filtering and status transitions keep queues separated and counts aligned.
8. `evaluateDataQuality` never treats unverified citizen report as independently verified.
9. `evaluateDataQuality` caps simulated drill confidence clearly (`≤60%`).
10. `calculateIssueRisk` explanation sum equals `rawTotal`, avoids invented values, and flags fallbacks.
11. `simulateWardRisk` increases risk under extreme rainfall/high tide and lowers with desilting.
12. `runCitySimulation` computes aggregate city averages and risk counts.
13. `computeCityDataQuality` and `generateReportsCsv` agree with precomputed `riskMap` and queue partition.
14. `parseStrictNumber` and numeric boundary validators reject malformed (`"12abc"`) and out-of-range inputs.
15. `evaluateDataQuality` refuses to award checkmarks for out-of-range numeric values.
16. `generateReportId` and `generateScenarioId` produce collision-safe IDs with fallback.
17. `computeFilteredStatusCounts` matches selected non-status filters accurately.
18. City Risk Map excludes simulated drills from operational counts/views and filters citizen reports.
19. `computeCityDataQuality` calculates operational index independently of simulated drills.
20. `escapeCsvCell` and `generateReportsCsv` neutralize spreadsheet formula injection (including tab-prefixed `'\t=1+1` quoted as `"'\t=1+1"`) while keeping numeric primitives unquoted.
21. `SEED_SCENARIOS` match shared `runCitySimulation` calculations dynamically.
22. Persistence round-trip preserves newly created report, status change, and descending order on reload.
23. `db` falls back to `localStorage` cleanly when IndexedDB open throws and surfaces error.
24. `db` surfaces corrupt JSON and `QuotaExceededError` cleanly and falls back to memory when storage is absent.

**Latest executed results:**
- `npm test`: **24 / 24 passed, 0 failed** (`~416 ms`)
- `npm run lint` (`tsc --noEmit`): **PASS** (`0` errors)
- `compile_applet` / production build: **PASS** (`0` errors; single JS chunk `~1.24 MB` minified warning remains)
- Browser verification (headless Chromium `1440×900` & `390×844`): **PASS** (`0` console errors, `0` warnings; verified Leaflet HTML-tooltip XSS test did not execute script, `Confirm Delete` cleaned up IndexedDB + `audit_logs`, all 5 mobile views have zero horizontal overflow)

---

## Functional & Security Browser Checklist

| Workflow / Check | Method | Expected Behavior |
| :--- | :--- | :--- |
| Build & TypeScript | `npm run build`, `npm run lint` | `0` errors |
| Console Hygiene | Chromium `console` / `pageerror` listeners | `0` errors, `0` warnings across all 5 modules |
| Command Dashboard | Render, KPI audit, keyboard row activation | `12` total (`8` active op, `2` drills separate, `2` resolved), `Enter`/`Space` open detail modal |
| City Risk Map | Filter buttons, ward tooltip, XSS check | `Citizen Report` filter present; simulated drills isolated; HTML-escaped tooltips |
| Report Issue Validation | Out-of-range & malformed inputs | `lat=999`, `lng="12abc"`, `rain=500`, `blockage=150` rejected; preview drops to `0%` |
| Photo Upload & Compression | `text/plain`, `> 6 MB`, corrupt JPEG, `1600×1200` PNG | Invalid files rejected with specific errors; PNG compresses to JPEG `960×720` |
| IndexedDB Persistence | Create report → full reload | Persists in `urbanflow_ai_db` and displays in Action Center |
| Status Transitions | `reported` → `verified` → `resolved` | Moves from operational queue to resolved archive; updates Dashboard KPIs |
| Queue Separation | `Source = Simulated`, inline `Why?`, detail modal | Tab counts match filter (`All 2 / Reported 2`); `0` crew inputs for drills |
| Delete Confirmation E2E | `Delete` → `Confirm Delete` → reload | Removed from `reports` and matching `audit_logs` cleaned up (`0` orphans) |
| Offline Queue Flow | `Simulate Disconnect` → submit → reload → `Mark Locally Saved` | Stored as `pending_sync`, survives reload, transitions to `local_saved` |
| CSV & JSON Exports | Real browser download inspection | Matching filtered subset; consistent `local_saved` / `local_queue` state (`0` legacy `"synced"`) |
| Accessibility | Skip link, `aria-current`, `Escape` on Reset dialog | Focus lands on `main-content`; active nav marked; `Escape` closes both modals |
| Responsive Layouts | `1440×900` & `390×844` across all 5 modules | `scrollWidth <= innerWidth` with zero horizontal overflow |

---

## Explicitly UNVERIFIED Items

- **Physical mobile devices** (real iOS/Android touch, soft keyboard, viewport safe areas, geolocation permission prompts).
- **Safari & Firefox downloads / IndexedDB behavior** (deferred `URL.revokeObjectURL` was updated per standard practice, not executed in Safari/Firefox).
- **Screen-reader traversal** (VoiceOver, NVDA, TalkBack).
- **Modal Tab focus trapping & focus restoration** (not implemented; `Escape` dismissal is implemented).
- **Cold offline reload** (unsupported—no Service Worker or Web App Manifest exists; `navigator.serviceWorker.getRegistrations()` returns `0`).
- **Real high-volume / multi-user stress testing** (prototype uses illustrative client-side data).

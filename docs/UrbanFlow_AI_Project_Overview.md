# UrbanFlow AI

**Smart Urban Water Intelligence**

*Clearer decisions when every street needs attention.*

**Live Demo:** [https://urban-flow-ai-five.vercel.app/](https://urban-flow-ai-five.vercel.app/)  
**GitHub:** [https://github.com/priyanshu-Dev1/UrbanFlow-AI](https://github.com/priyanshu-Dev1/UrbanFlow-AI)  
**PDF Companion:** [docs/UrbanFlow_AI_Project_Overview.pdf](./UrbanFlow_AI_Project_Overview.pdf)

> **Prototype Disclosure:** UrbanFlow AI is a browser-local decision-support prototype built on an illustrative dataset modeled around eight Mumbai monsoon wards. Scoring is deterministic and rule-based—not machine learning—and no live municipal sensors or backend services are connected.

---

## The Problem

During heavy monsoon rain, cities do not struggle only with water on the streets—they struggle with information. Resident complaints, field patrol notes, and emergency drill exercises often arrive together and end up in the same list.

When that happens, response teams lose clarity on three essentials:
- Which incidents are actually urgent right now?
- Which reports are backed by solid measurements, and which still need verification?
- Are training scenarios accidentally mixing with real operational priorities?

Without clear answers, scarce pumping and drainage crews can be slowed down by incomplete records or misleading signals.

---

## Our Solution

UrbanFlow AI brings waterlogging and drainage reporting, risk prioritization, and rainfall stress testing into one calm workspace built around clarity and honesty.

Rather than claiming to be an automated sensor network, it focuses on making human triage dependable:
- **Separates origin from progress.** Every record keeps its provenance (`Observed`, `Citizen Report`, or `Simulated`) distinct from its workflow status (`Reported`, `Verified`, `In Progress`, or `Resolved`).
- **Protects the operational queue.** Active field and citizen reports are ranked separately from simulated preparedness drills so practice scenarios never trigger physical dispatch actions.
- **Shows its work.** Every risk score expands inline to display the exact five-factor calculation and calls out missing measurements instead of inventing them.

---

## How It Works

1. **Report** — Log a field observation, resident complaint, or tabletop drill with location, category, and optional measurements or photo evidence.
2. **Validate & Grade** — Inputs are checked against realistic bounds and assigned a live completeness score reflecting what is known—and what is still missing.
3. **Assess Risk** — A deterministic five-factor heuristic computes a `0–100` priority score from category hazard, depth and blockage, rainfall load, ward vulnerability, and active operational cluster density.
4. **Separate & Rank** — Operational incidents move into the *Operational Priority Queue*; simulated drills stay in the *Simulated Drill Queue* for plan review only.
5. **Act & Export** — Operators inspect the score rationale, advance incidents through `Reported → Verified → In Progress → Resolved`, record local audit notes, and export filtered records.

---

## Product Experience

UrbanFlow AI is organized into five focused modules sharing the same local dataset and scoring rules.

| Module | Purpose |
| :--- | :--- |
| **Command Dashboard** | Executive snapshot of active reports, ward baseline risk across eight Mumbai demo wards, top operational priorities, and an operational-only data quality index. |
| **City Risk Map** | Interactive OpenStreetMap view plotting incidents by ward, drainage-efficiency overlays, category and source filters (including `Citizen Report`), and dashed rings for simulated drills. |
| **Report Issue** | Guided intake form with strict coordinate and measurement validation, interactive location pin, optional local photo compression, source selection, and live evidence quality preview. |
| **Analytics & Simulation** | Deterministic stress-testing workspace to adjust rainfall, drainage efficiency, desilting coverage, and coastal tide level, compare baseline vs. projected risk, and save local snapshots. |
| **Action Center** | Triage desk with search, ward, risk, and source filters, isolated operational and simulated queues, inline `Why?` score breakdowns, status tracking, and safe CSV/JSON exports. |

---

## Interface Walkthrough (All 9 Original Captures)

Every screenshot below is embedded from the original PNG assets in `docs/screenshots/` at native aspect ratio without upscaling or artificial cropping.

### 1. Command Dashboard

![Command Dashboard showing KPI summary, ward baseline risk chart, and operational priority queue](./screenshots/dashboard-desktop.png)  
*Figure 1 — Command Dashboard (`1351 × 641 px`). Active operational reports (`8`; `10` operational total: `7` observed, `3` citizen), separated drills (`2`), `2` resolved cases, ward baseline risk chart, and operational-only data quality (`81%`).*

---

### 2. City Risk Map *(freshly captured from current build)*

![City Risk Map showing dark OpenStreetMap Mumbai basemap, Citizen Report filter chip, ward zones, dashed simulated drill rings, and UF-2404 inspector panel](./screenshots/city-risk-map.png)  
*Figure 2 — City Risk Map (`1440 × 900 px`). Fresh capture from the current application showing dark OpenStreetMap tiles, the `Citizen Report` filter chip, ward zones enabled, dashed rings identifying simulated drills, the `10 operational · 2 simulated` legend, the `Browser-Local Storage` sidebar label, and the `UF-2404` inspector panel.*

---

### 3. Report Issue — Validation & Live Evidence Preview

![Report Issue form showing validation feedback and Evidence Quality Preview](./screenshots/report-issue-validation.png)  
*Figure 3 — Report Issue (`1351 × 641 px`). Invalid coordinates (`999`, `12abc`) rejected inline, `Citizen Report` provenance selected, and the live Evidence Quality Preview honestly reporting `0% Limited Evidence` while listing each missing field.*

---

### 4. Analytics & Simulation — Controls & Chart

![Analytics and Simulation showing rainfall and tide stress test controls and baseline vs simulated chart](./screenshots/analytics-simulation.png)  
*Figure 4 — Analytics & Simulation, Controls & Chart (`1351 × 641 px`). `135 mm/hr` rainfall, `75%` drainage efficiency, `55%` pre-monsoon desilting, and `High` tide raise the illustrative city average from `47` to `76` (`+29`), pushing all eight wards into High or Critical bands.*

---

### 5. Analytics & Simulation — Full 8-Ward Breakdown

![Analytics and Simulation showing full eight-ward baseline vs simulated comparison table](./screenshots/analytics-simulation-wards.png)  
*Figure 5 — Analytics & Simulation, All Eight Wards (`1351 × 641 px`). Complete projected ward table under the same stress test: four wards reach Critical (`L: 90`, `F/N: 89`, `G/S: 87`, `K/W: 79`) and four reach High (`K/E: 72`, `H/W: 70`, `M/W: 63`, `A: 59`).*

---

### 6. Analytics & Simulation — Saved Scenarios, Trend & Quality Audit

![Analytics and Simulation showing saved simulation scenarios, issue category chart, static 7-day trend, and dataset quality audit](./screenshots/analytics-trend-quality.png)  
*Figure 6 — Saved Scenarios & Data Quality Audit (`1351 × 641 px`). Locally saved stress-test snapshots (`+29` and `+35`), category distribution across `12` reports, static illustrative 7-day trend (clearly separated from IndexedDB records), and dataset audit (`81%` operational average confidence across `7` observed and `3` citizen records; `2` drills excluded).*

---

### 7. Action Center — Operational Priority Queue

![Action Center showing filters, status tabs, export controls, and top rows of the Live/Reported Operational Priority Queue](./screenshots/action-center-dual-queue.png)  
*Figure 7 — Action Center, Operational Queue (`1351 × 641 px`). Search, ward, risk-tier, and source filters alongside `Export CSV (12)` and `JSON` buttons, synced status tabs (`All 12`, `Reported 6`, `Verified 2`, `In Progress 2`, `Resolved 2`), and the top five operational priorities ranked strictly descending (`82` down to `67`).*

---

### 8. Action Center — Explainable `Why?` Score Breakdown

![Action Center showing expanded Why calculation for UF-2404](./screenshots/action-center-why-breakdown.png)  
*Figure 8 — Explainable Score Calculation (`1351 × 641 px`). Expanded `Why?` panel for `UF-2404` showing exact factor arithmetic (`20 + 18 + 17 + 19 + 8 = 82 / 100`), data provenance, and missing photo evidence surfaced directly beneath the heuristic rationale.*

---

### 9. Action Center — Simulated Drill Queue & Resolved Archive

![Action Center showing isolated Simulated Drill Queue and Resolved Incidents archive](./screenshots/action-center-simulated-queue.png)  
*Figure 9 — Queue Isolation & Archive (`1351 × 641 px`). `Simulated Drill Queue (2)` stays separated below operational priorities with plan-review-only guidance and no physical dispatch actions, followed by the `Resolved Incidents (2)` archive holding residual watch scores.*

---

## Key Capabilities

- **Dual-Queue Triage:** Active operational incidents remain ranked by risk score descending, isolated from simulated drills and resolved incidents.
- **Explainable Scoring:** Expand `Why?` on any record to inspect exact point contributions across category hazard (`/20`), depth and blockage (`/25`), rainfall load (`/20`), ward vulnerability (`/20`), and active cluster density (`/15`).
- **Evidence Quality Grading:** Transparent `0–100%` completeness grading—leaving depth or rainfall blank lowers confidence instead of fabricating values, and simulated drills are capped at `60%`.
- **Safe Intake & Local Photo Compression:** Rejects malformed decimals, out-of-range coordinates, non-images, oversized files (`> 6 MB`), and corrupt uploads while compressing valid photos locally.
- **Deterministic Stress Testing:** Adjust rainfall, drainage efficiency, pre-monsoon desilting, and coastal tide level to compare ward-by-ward projections and save snapshots on the device.
- **Clean Filtered Exports:** Download the currently filtered view as JSON or formula-safe CSV matching the exact scores shown on screen.

---

## Technology

Only technologies actively used in the application are listed below (versions and licenses verified from `node_modules`):

- **React 19** (`19.3.1`, MIT) and **TypeScript** (`7.1.2`, Apache-2.0) — Component architecture and strict type safety
- **Vite** (`8.4.4`, MIT) — Development server and production bundling
- **Tailwind CSS v4** (`4.3.5`, MIT) and **Lucide React** (`0.546.0`, ISC) — Interface styling and iconography
- **Recharts** (`3.11.3`, MIT) — Responsive risk, scenario, category, and trend charts
- **Leaflet** (`1.9.4`, BSD-2-Clause) with **OpenStreetMap** tiles (`© OpenStreetMap contributors`, ODbL) — Interactive city map and pin selection
- **Browser IndexedDB** — Local persistence with `localStorage` and in-memory fallbacks
- **Node.js `node:test`** (via `tsx` `4.23.16`, MIT) — Automated unit test suite

---

## Trust and Transparency

All 12 initial records are **illustrative demo data** modeled around eight Mumbai wards—not live municipal feeds.

| Data Type | Meaning | How the App Handles It |
| :--- | :--- | :--- |
| **Observed** | Representative field patrol record *(demo data, not a live sensor)* | Enters the Operational Priority Queue, ward cluster counts, and simulation baseline. |
| **Citizen Report** | Resident-submitted report *(not independently verified until checked)* | Enters the Operational Priority Queue with a prompt to verify before heavy deployment; retains its `Citizen Report` label even after status review. |
| **Simulated** | Synthetic preparedness drill for tabletop planning | Isolated in the Simulated Drill Queue, capped at `60%` evidence quality, excluded from operational KPIs and cluster counts, and blocked from physical crew assignment. |

All submissions, status updates, audit notes, and saved scenarios stay inside **browser-local IndexedDB storage on the current device**. Nothing is uploaded to a remote server; clearing site data or clicking **Reset Demo Dataset** restores the default seed state.

---

## Validation

All `24/24` automated unit tests pass (`npm test`), verifying risk scoring, provenance separation, input validation bounds, CSV export safety, simulation behavior, and local storage fallbacks.

---

## Development Process

### Challenges Encountered
- Keeping source provenance (`Observed`, `Citizen Report`, `Simulated`) strictly separate from workflow status (`Reported` → `Resolved`) so drills never distort KPIs, ward cluster density, or crew assignments.
- Enforcing strict client-side numeric and file validation without fabricating missing depth or rainfall measurements.
- Designing resilient browser-local persistence (`IndexedDB → localStorage → memory`) with legacy `'synced'` normalization, orphan `audit_logs` cleanup, and explicit error surfacing.
- Handling client-side safety and layout edge cases: CSV formula-injection neutralization (including tab-prefixed strings), Leaflet HTML-tooltip escaping, and Recharts `MeasuredChartBox` sizing.
- Keeping documentation and visual captures legible and synchronized with the live application (`city-risk-map.png` freshly re-captured from the current build).

### Key Accomplishments
- Five cohesive modules sharing one memoized canonical dataset and `riskMap`.
- Transparent five-factor heuristic risk score with inline `Why?` arithmetic equations and live Evidence Quality Preview.
- Strict dual-queue separation (`Operational Priority Queue` vs. `Simulated Drill Queue`) and crew-dispatch stripping on drills.
- `24/24` passing unit tests, clean TypeScript checking, clean production build deployed to Vercel, and 9 verified screenshots.

### Lessons Learned
- Honest provenance and uncertainty cues build more operational trust than claiming unverified AI or live sensor accuracy.
- Isolating pure domain rules in `src/lib/analytics.ts` enables fast, deterministic unit testing decoupled from the DOM and browser storage.
- Every claim, license notice, and screenshot in submission docs should be audited directly against the running build and repository files.

---

## Current Scope and Limitations

- **No live municipal sensors or weather APIs:** Initial ward conditions and incidents are illustrative demo data.
- **No backend synchronization:** Data stays locally in each user’s browser with no accounts, roles, or multi-device sync.
- **Rule-based scoring, not machine learning:** Risk and what-if scores are deterministic heuristics intended for transparent triage, not calibrated hydraulic forecasts.
- **Limited offline shell:** Once loaded, the app can queue reports locally under *Simulate Disconnect*, but there is no Service Worker for cold offline reloads, and map tiles require internet access.

---

## Future Direction

- Connect public rainfall and weather feeds with explicit *Live vs. Demo* source labeling.
- Add an authenticated backend supporting citizen, field-inspector, and dispatcher roles.
- Introduce optional human-in-the-loop intake assistance for photo and text drafts while keeping verification manual.
- Package the app as a Progressive Web App with offline app-shell caching and bounded tile caching.
- Upgrade uniform circular ward overlays to official municipal GeoJSON boundaries, add duplicate-report clustering, code-split heavy map/chart chunks, and add modal `Tab` focus trapping.

---

## Originality & External Resource Attribution

- **Original Work:** All UrbanFlow AI UI modules (`src/components/*`), pure domain engine (`src/lib/analytics.ts`), local database layer (`src/lib/db.ts`), illustrative ward seed data (`src/lib/seedData.ts`), unit tests (`src/lib/*.test.ts`), and project documentation were authored for *UrbanForge: Engineering Tomorrow’s Cities* under the MIT License (`Copyright (c) 2026 priyanshu-Dev1`).
- **Unused Starter-Template Dependencies:** `package.json` retains `@google/genai` (`2.32.0`, Apache-2.0), `express` (`4.22.3`, MIT), and `dotenv` (`17.4.2`, BSD-2-Clause) from the starter workspace template; none are imported or called in `src/` (`metadata.json` declares `"majorCapabilities": []`).
- **External Map Data & Web Fonts:**
  - **OpenStreetMap** raster tiles (`tile.openstreetmap.org`) — `© OpenStreetMap contributors`, **ODbL** (attributed in-app inside `CityRiskMap.tsx` and `IssueReportForm.tsx`).
  - **Google Fonts** (`DM Sans`, `IBM Plex Mono`, `Plus Jakarta Sans` loaded via `index.html`) — verify individual font family license terms before self-hosting or redistributing.
- **Bundled Illustrative Demo Photos (`src/assets/images/`):**
  - `report_waterlogging_road_1797753877725.jpg` (`1200 × 896`, `1,075,794 B`)
  - `report_drain_blockage_1797753878708.jpg` (`1200 × 896`, `997,191 B`)
  - `report_underpass_flood_1797753880371.jpg` (`1200 × 896`, `1,015,570 B`)
  - **Verified origin:** All three JPEGs contain embedded **C2PA** manifests (`specVersion 2.4.0`, signed by `Google C2PA Media Services 1P ICA G3`) stating `"Created by Google Generative AI."`, IPTC `trainedAlgorithmicMedia`, and `"Added imperceptible SynthId watermark."` They are **AI-generated illustrative images—not real municipal field photographs.**
  - **License status:** **`UNKNOWN`** — no explicit redistribution license string is embedded in the files or recorded in the repository. Verify platform terms or replace with explicitly licensed images (e.g., CC0 / CC BY or original photographs) before broad public redistribution.

---

## Project Links

- **Live Demo:** [https://urban-flow-ai-five.vercel.app/](https://urban-flow-ai-five.vercel.app/)
- **GitHub Repository:** [https://github.com/priyanshu-Dev1/UrbanFlow-AI](https://github.com/priyanshu-Dev1/UrbanFlow-AI)
- **Screenshots:** `docs/screenshots/` — 9 verified PNGs covering Command Dashboard, City Risk Map (fresh current-build capture), Report Issue, Analytics & Simulation, and Action Center.
- **PDF Companion:** `docs/UrbanFlow_AI_Project_Overview.pdf`
- **License:** MIT — `Copyright (c) 2026 priyanshu-Dev1`

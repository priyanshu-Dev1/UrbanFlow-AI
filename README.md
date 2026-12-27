# UrbanFlow AI

**Smart Urban Water Intelligence**

An interactive urban water intelligence platform for reporting water-related issues, visualizing city risks, analyzing reports, and supporting operational decision-making.

🌐 **Live Demo:** https://urban-flow-ai-five.vercel.app/  
💻 **GitHub Repository:** https://github.com/priyanshu-Dev1/UrbanFlow-AI  
📄 **Documentation:** [Project Overview (PDF)](./docs/UrbanFlow_AI_Project_Overview.pdf) · [Project Overview (Markdown)](./docs/UrbanFlow_AI_Project_Overview.md) · [Architecture](./ARCHITECTURE.md) · [Testing & QA](./TESTING.md) · [Demo Script](./DEMO_SCRIPT.md) · [Technical Dossier](./docs/HACKATHON_SUBMISSION.md)

> **Prototype Transparency Notice:** UrbanFlow AI is a **client-side, browser-local decision-support prototype** built for the *UrbanForge: Engineering Tomorrow’s Cities* hackathon. It uses **illustrative demo seed data** modeled around 8 Mumbai monsoon wards and **deterministic, rule-based heuristic scoring**. It does **not** connect to live municipal sensors, weather APIs, a backend server, or an LLM/ML inference pipeline, and its heuristic risk scores are **not** scientifically validated predictions.

---

## Problem Statement

During intense monsoon rainfall, dense cities suffer localized waterlogging, choked storm drains, sewer overflows, and pump outages. Municipal teams face three operational breakdowns simultaneously:

1. **Fragmented intake:** Resident complaints, field patrol notes, and preparedness drill logs often land in the same undifferentiated list.
2. **Opaque prioritization:** Dispatchers lack a transparent explanation for why one incident ranks above another—especially when depth or rainfall readings are missing.
3. **Weak evidence hygiene:** Unverified citizen submissions or synthetic training drills can distort real dispatch queues, inflate ward severity metrics, or trigger misguided field crew assignments.

## Proposed Solution

**UrbanFlow AI** is a browser-local urban water command prototype that organizes incidents around **operational safety, provenance transparency, and explainable triage**:

- **Strict separation of provenance and workflow status:** Every record tracks *where it came from* (`Observed`, `Citizen Report`, `Simulated`) independently from *where it sits in the workflow* (`Reported`, `Verified`, `In Progress`, `Resolved`).
- **Dual priority queues:** Active operational incidents (`Observed` + `Citizen Report`) and synthetic preparedness drills (`Simulated`) are strictly isolated into separate descending-risk queues. Simulated drills **never** accept physical crew assignments or generate field dispatch instructions.
- **Explainable heuristic scoring:** Every incident exposes its exact arithmetic risk breakdown (`Category + Depth/Blockage + Rainfall + Ward Vulnerability + Cluster Density`), missing-data fallbacks, and evidence completeness score—without inventing missing sensor readings.
- **Browser-local resilience:** Submissions, status updates, audit entries, and saved what-if scenarios persist locally in IndexedDB (with `localStorage` and in-memory fallbacks) and include a simulated disconnect queue workflow.

## Why UrbanFlow AI Matters

Even before integrating expensive municipal IoT hardware, cities need **trustworthy triage software** that prevents bad data from causing bad dispatch decisions. UrbanFlow AI demonstrates how civic-tech tools can stay auditable, honest about uncertainty, and resilient to missing inputs.

---

## Key Features

- **Dual-Queue Operational Action Center** — Separate *Live/Reported Operational Priority Queue*, *Simulated Drill Queue*, and *Resolved Incidents* archive with strict descending risk-score sorting and filter-aligned status tab counts.
- **Explainable “Why?” Score Breakdown** — Inline factor-by-factor point equations, fallback flags when readings are absent, and explicit heuristic disclaimers.
- **Evidence Quality Grading** — Scores input completeness (`0–100%`) without awarding independent-verification credit to unverified citizen reports; simulated drills are capped at `60%`.
- **Interactive City Risk Map** — Dark-themed OpenStreetMap view powered by Leaflet with ward drainage-efficiency circles (excluding simulated drills from operational counts), dashed drill markers, category & source filters (including `Citizen Report`), and HTML-escaped tooltips.
- **Strict Citizen Intake & Local Photo Compression** — Rejects malformed decimals (e.g., `12abc`), out-of-range coordinates/measurements, non-image files, files over `6 MB`, and undecodable corrupt images; resizes valid images client-side to JPEG (`maxWidth: 960px`).
- **Deterministic What-If Simulation** — Adjust rainfall intensity, drainage network efficiency, pre-monsoon desilting coverage, and coastal outfall tide level; save and delete named scenario snapshots locally.
- **Safe CSV & JSON Exports** — Export the currently filtered record slice with matching risk scores, provenance labels, and consistent `local_saved` / `local_queue` storage state. CSV cells neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) and quote tab-containing payloads.
- **Keyboard & Screen-Reader Basics** — Skip-to-main-content link, `aria-current="page"` navigation states, keyboard-activatable Dashboard rows (`Enter`/`Space`), visible focus indicators, and `Escape` dismissal for both detail and reset confirmation dialogs.

---

## Five Modules

| Module | Purpose |
| :--- | :--- |
| **1. Command Dashboard** | Executive KPI summary (`12` demo records: `8` active operational, `2` drills separate, `2` resolved), operational-only Data Quality Index, ward baseline risk bar chart, top operational queue preview, static 7-day demo trend chart, and searchable/filterable keyboard-accessible incident table. |
| **2. City Risk Map** | Interactive Leaflet map over OpenStreetMap tiles with `All`, `High/Critical`, `Pending`, `Observed`, `Citizen Report`, and `Simulated` filters, category dropdown, toggleable ward drainage-efficiency overlays, dark/light basemap toggle, inspector drawer, and click-to-log-nearby shortcut. |
| **3. Report Issue** | Structured civic intake form with strict numeric/bounds validation, interactive pin-picker map, optional geolocation lookup, client-side photo compression, data-source classification selector (`Citizen Report`, `Observed`, `Simulated`), and live Evidence Quality Preview. |
| **4. Analytics & Simulation** | Interactive what-if simulator comparing baseline vs. projected risk across all 8 wards, saveable local scenario snapshots with delete confirmation, category distribution chart, static 7-day demo comparison chart, and Dataset Transparency & Quality Audit (operational vs. simulated confidence separated). |
| **5. Action Center** | Operational triage workspace with ward/risk/source/search filters, filter-synced status tabs, dual separated priority queues, resolved archive, inline `Why?` factor breakdowns, status transitions with audit logging, local-queue management (`Mark Locally Saved`), and CSV/JSON downloads. |

---

## Architecture Overview

UrbanFlow AI is a **single-page React + TypeScript application** bundled with Vite and styled with Tailwind CSS v4. All state, risk scoring, simulation math, exports, and persistence execute entirely in the browser.

```text
User Browser
 ├── UI Modules (Dashboard, City Risk Map, Report Issue, Analytics & Sim, Action Center)
 ├── Pure Domain Engine (src/lib/analytics.ts) — Validation, Scoring, Partitioning, Simulation, CSV
 ├── Seed Dataset (src/lib/seedData.ts) — 8 Mumbai wards, 12 demo reports, dynamic seed scenario
 └── Local Persistence Layer (src/lib/db.ts) — IndexedDB → localStorage → in-memory fallback
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed component boundaries, scoring equations, storage schema, and security controls.

---

## Technology Stack

- **UI Framework:** React 19, TypeScript (`tsc --noEmit`), Vite 8
- **Styling:** Tailwind CSS v4, Lucide React icons
- **Data Visualization:** Recharts 3 (wrapped in `MeasuredChartBox` to guarantee non-zero responsive dimensions)
- **Mapping:** Leaflet 1.9 + OpenStreetMap raster tiles (CSS dark filter)
- **Persistence:** Browser IndexedDB API (`urbanflow_ai_db`) with `localStorage` and in-memory fallbacks
- **Testing:** Node built-in test runner (`node:test`) executed via `tsx`

> **Template Dependencies Note:** `package.json` retains `@google/genai`, `express`, and `dotenv` from the starter workspace template. None of them are imported or executed in `src/`, and `metadata.json` declares `"majorCapabilities": []`.

---

## Data Flow

1. On startup, `App.tsx` calls `hydrateDatabase()` (`src/lib/db.ts`), loading reports, saved scenarios, and audit logs from IndexedDB (falling back to `localStorage` or memory on error) and normalizing legacy `'synced'` values to `'local_saved'`.
2. `computeRiskMap()` computes deterministic `RiskAssessment` objects for every report, counting only active non-simulated reports for ward cluster density.
3. All five views read from the same memoized `reports` and `riskMap` state so KPIs, map tooltips, simulation baselines, queues, and CSV/JSON exports stay consistent.
4. Mutations (create, status change, delete, scenario save/delete, reset) persist via `src/lib/db.ts` and surface any storage error via an alert banner and toast.

---

## Risk Scoring Methodology (Heuristic)

Active risk scores (`0–100`, clamped) are the sum of five deterministic heuristic factors:

| Factor | Max Points | Basis |
| :--- | :---: | :--- |
| Category Hazard | `20` | Fixed weights (`pump_failure: 20`, `road_submersion: 18`, `sewer_overflow: 16`, `waterlogging: 14`, `drainage_blockage: 12`) |
| Depth & Blockage | `25` | Water depth (`0–19 pts`, scaled to `60 cm`) + drain blockage (`0–6 pts`, scaled to `100%`), with explicit fallback notes when missing |
| Rainfall Load | `20` | Recorded rainfall scaled to `120 mm/hr` (falls back to ward baseline or `50 mm/hr` default) |
| Ward Vulnerability | `20` | `round(historicalFloodIndex × 0.12 + (100 - drainageEfficiencyPct) × 0.16)` |
| Cluster Density | `15` | `clamp(activeOperationalReportsInWard × 4, 2, 15)` (simulated drills excluded) |

Resolved incidents drop to a residual monitoring score: `max(8, round(historicalFloodIndex × 0.20))`.

Risk tiers: **Critical** (`75–100`), **High** (`55–74`), **Moderate** (`35–54`), **Low** (`0–34`).

**Disclaimer:** These weights are illustrative heuristics designed for explainable triage ranking—they are **not** hydraulically calibrated, peer-reviewed, or scientifically validated predictions.

---

## Data Integrity & Provenance

- **Source Provenance** (fixed origin of the record):
  - `Observed` (`field_observation`) — Representative demo field patrol record (not a live sensor feed).
  - `Citizen Report` (`citizen_report`) — Resident submission; **never** treated as independently verified evidence even after operator status review.
  - `Simulated` (`simulated_drill`) — Synthetic preparedness exercise; isolated from operational queues, ward pressure metrics, and crew dispatch controls; quality capped at `60%`.
- **Workflow Status** (mutable operational state): `Reported` → `Verified` → `In Progress` → `Resolved`.
- **Storage State** (device-local only): `local_saved` or `pending_sync` (exported as `local_queue` in CSV and JSON `storageState`). No remote server synchronization exists.

---

## Offline Behavior & Actual Limitations

UrbanFlow AI supports **in-session browser-local persistence** (once loaded, you can toggle **Simulate Disconnect**, submit reports to the local queue, reload while online, and persist records in IndexedDB).

**What it does NOT support:**
- **No Service Worker / PWA manifest:** Cold reloads while completely offline will fail to load the application shell (`navigator.serviceWorker.getRegistrations()` is `0`).
- **No offline map tiles:** OpenStreetMap tiles require internet connectivity.
- **No backend synchronization:** `Mark Locally Saved` updates only the local IndexedDB flag on the current device; nothing is uploaded to a remote server.

---

## Installation & Local Setup

### Prerequisites
- Node.js `>= 20` (tested on Node `v22`)
- npm (bundled with Node.js)

### Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Optional: copy environment example (no API keys are required to run)
cp .env.example .env

# 3. Start the Vite development server (port 3000)
npm run dev
```

Open `http://localhost:3000` in your browser.

### Available Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite dev server on port `3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checks (`tsc --noEmit`) |
| `npm test` | Run unit test suite (`node:test` via `tsx`) |
| `npm run clean` | Remove `dist/` and `server.js` |

---

## Testing

```bash
npm test      # 24 unit tests (analytics + persistence/workflow)
npm run lint  # TypeScript strict check
npm run build # Production bundle check
```

See [TESTING.md](./TESTING.md) for the full automated and browser QA report, verified results, and unverified items.

---

## Screenshots

All **9 verified PNG screenshots** are stored in [`docs/screenshots/`](./docs/screenshots/) (index: [docs/screenshots/README.md](./docs/screenshots/README.md)). See the full-width illustrated layout in [`docs/UrbanFlow_AI_Project_Overview.pdf`](./docs/UrbanFlow_AI_Project_Overview.pdf).

### 1. Command Dashboard
![Command Dashboard showing KPI summary, ward baseline risk chart, and operational priority queue](./docs/screenshots/dashboard-desktop.png)
*`1351 × 641 px` — Active operational reports (`8`), separated simulated drills (`2`), ward baseline risk index, and operational-only data quality (`81%`).*

### 2. City Risk Map *(freshly captured from current build)*
![City Risk Map showing dark OpenStreetMap Mumbai basemap, Citizen Report filter chip, ward zones, dashed simulated drill rings, and UF-2404 inspector panel](./docs/screenshots/city-risk-map.png)
*`1440 × 900 px` — Loaded dark OpenStreetMap tiles with `Citizen Report` filter chip, `10 operational · 2 simulated` legend, `Browser-Local Storage` sidebar label, dashed simulated drill rings, and the `UF-2404` inspector panel.*

### 3. Report Issue — Validation & Live Evidence Preview
![Report Issue form showing validation feedback and Evidence Quality Preview](./docs/screenshots/report-issue-validation.png)
*`1351 × 641 px` — Invalid coordinates (`999`, `12abc`) rejected inline, `Citizen Report` selected, and live completeness preview honestly reporting `0% Limited Evidence`.*

### 4. Analytics & Simulation — Controls & Chart
![Analytics and Simulation showing rainfall and tide stress test controls and baseline vs simulated chart](./docs/screenshots/analytics-simulation.png)
*`1351 × 641 px` — `135 mm/hr` rainfall, `75%` drainage efficiency, `55%` desilting, and `High` tide raise the city average from `47` to `76` (`+29`, `8/8` High/Critical wards).*

### 5. Analytics & Simulation — Complete 8-Ward Breakdown
![Analytics and Simulation showing full eight-ward baseline vs simulated comparison table](./docs/screenshots/analytics-simulation-wards.png)
*`1351 × 641 px` — Full projected table for all eight demo wards (`L: 59 → 90 Critical` down to `A: 33 → 59 High`).*

### 6. Analytics & Simulation — Saved Scenarios, Trend & Quality Audit
![Analytics and Simulation showing saved simulation scenarios, issue category chart, static 7-day trend, and dataset quality audit](./docs/screenshots/analytics-trend-quality.png)
*`1351 × 641 px` — Saved local scenarios (`+29` and `+35`), category counts, static illustrative 7-day trend, and Dataset Transparency & Quality Audit (`81%` operational confidence).*

### 7. Action Center — Operational Priority Queue
![Action Center showing filters, status tabs, export controls, and top rows of the Live/Reported Operational Priority Queue](./docs/screenshots/action-center-dual-queue.png)
*`1351 × 641 px` — Filters, `Export CSV (12)` / `JSON`, synced status tabs, and top five operational priorities ranked descending (`82` down to `67`).*

### 8. Action Center — Explainable `Why?` Score Breakdown
![Action Center showing expanded Why calculation for UF-2404](./docs/screenshots/action-center-why-breakdown.png)
*`1351 × 641 px` — Expanded `Why?` calculation for `UF-2404` (`20 + 18 + 17 + 19 + 8 = 82 / 100`) flagging missing photo evidence.*

### 9. Action Center — Simulated Drill Queue & Resolved Archive
![Action Center showing isolated Simulated Drill Queue and Resolved Incidents archive](./docs/screenshots/action-center-simulated-queue.png)
*`1351 × 641 px` — `Simulated Drill Queue (2)` isolated with plan-review-only guidance, followed by `Resolved Incidents (2)`.*

---

## Known Limitations

- Illustrative demo seed data only (no live municipal telemetry, weather API, or real GIS ward polygons—ward zones are uniform `1,350 m` circles).
- No authentication, multi-user accounts, RBAC, or shared backend database.
- No AI/ML vision or natural-language triage pipeline (deterministic client-side rules only).
- No Service Worker for true offline cold reloads or cached map tiles.
- Single production JS chunk (`~1.24 MB` minified, `~347 kB` gzipped) without lazy code-splitting for Leaflet and Recharts.
- No spatial/temporal duplicate-report clustering.
- Browser verification was performed in headless Chromium only (no physical phones, Safari/Firefox download verification, or assistive screen-reader traversal).

---

## Development Process

### Challenges Encountered
- **Separating provenance from status without leakage:** Keeping `Observed`, `Citizen Report`, and `Simulated` distinct from workflow states (`Reported` → `Resolved`) so training drills never distort operational KPIs, ward cluster density, risk simulations, or crew assignments.
- **Strict input validation without guessing:** Rejecting malformed decimals (e.g., `"12abc"`), out-of-range coordinates/measurements, invalid photo MIME types, `> 6 MB` files, and undecodable images while transparently lowering evidence quality instead of fabricating missing values.
- **Browser-local storage resilience:** Supporting `IndexedDB → localStorage → in-memory` fallback paths, surfacing `QuotaExceededError` and corrupt JSON cleanly, normalizing legacy `'synced'` flags to `'local_saved'`, and removing orphaned `audit_logs` entries on report deletion.
- **Client-side safety & chart stability:** Preventing Recharts `0×0` layout warnings (`MeasuredChartBox`), neutralizing spreadsheet formula injection in CSV exports (including tab-prefixed strings), and HTML-escaping Leaflet tooltip content.
- **Documentation & visual evidence consistency:** Producing legible full-width PDF documentation from native-resolution screenshots and keeping documentation notes and captures aligned with the live UI (`city-risk-map.png` refreshed against the current build).

### Key Accomplishments
- Built **five cohesive modules** (`Command Dashboard`, `City Risk Map`, `Report Issue`, `Analytics & Simulation`, `Action Center`) driven by one memoized canonical `riskMap` and local dataset.
- Delivered **explainable rule-based scoring** with expandable inline `Why?` arithmetic equations and a live *Evidence Quality Preview*.
- Implemented **strict dual-queue isolation** separating operational incidents from synthetic drills, with crew-dispatch guardrails enforced in domain logic.
- Verified **`24/24` passing automated unit tests** (`npm test`), clean TypeScript checks (`tsc --noEmit`), clean production build (`vite build`), and live Vercel deployment alongside **9 verified PNG screenshots**.

### Lessons Learned
- **Transparency beats faux automation:** Explicitly marking illustrative data, heuristic weights, missing measurements, and browser-local storage produces a far more trustworthy civic prototype than claiming unverified AI or sensor accuracy.
- **Pure domain logic pays off:** Keeping validation, scoring, partitioning, simulation, and CSV escaping in pure functions (`src/lib/analytics.ts`) made edge cases fast and reliable to test without a browser.
- **Audit documentation against the live build:** Checking every screenshot, README claim, and license notice directly against actual files caught stale placeholders and an outdated map screenshot before submission.

### Future Improvements
1. **Live Environmental Ingestion:** Integrate public rainfall/weather telemetry (e.g., Open-Meteo) with explicit *Live vs. Demo Fallback* provenance badges.
2. **Backend API & Role-Based Workflows:** Add authenticated municipal APIs with distinct citizen, field-inspector, and dispatcher roles plus true server sync.
3. **Human-in-the-Loop Multimodal Triage:** Add optional server-side photo/text extraction to assist intake classification while keeping operator verification mandatory.
4. **True PWA Offline Support:** Add a Web App Manifest, Service Worker app-shell caching, and bounded tile-caching strategy.
5. **Real GIS, Deduplication & Polish:** Replace uniform `1,350 m` circular overlays with official municipal GeoJSON boundaries, add spatio-temporal duplicate-report clustering, code-split Leaflet/Recharts bundles, and add modal `Tab` focus trapping/restoration.

---

## Originality & External Resource Attribution

### Original Implementation
The **UrbanFlow AI** application interface (`src/components/*`), pure risk/validation/simulation/CSV engine (`src/lib/analytics.ts`), local persistence layer (`src/lib/db.ts`), Mumbai ward illustrative seed dataset (`src/lib/seedData.ts`), automated unit test suites (`src/lib/*.test.ts`), and project documentation were authored for the *UrbanForge: Engineering Tomorrow’s Cities* hackathon and are licensed under the [MIT License](./LICENSE) (`Copyright (c) 2026 priyanshu-Dev1`).

### Starter-Template Components & Unused Dependencies
The workspace starter template included three packages that remain in `package.json` but are **not imported or called anywhere in `src/`** (`metadata.json` declares `"majorCapabilities": []`):
- `@google/genai` (`2.32.0`, Apache-2.0)
- `express` (`4.22.3`, MIT)
- `dotenv` (`17.4.2`, BSD-2-Clause)

### Third-Party Libraries & External Resources
Exact installed versions and SPDX licenses verified from `node_modules/*/package.json`:

| Resource | Version | License / Attribution | Role |
| :--- | :--- | :--- | :--- |
| **React** & **React DOM** | `19.3.1` | MIT | UI component framework |
| **Vite** | `8.4.4` | MIT | Dev server & production bundler |
| **Tailwind CSS** & `@tailwindcss/vite` | `4.3.5` | MIT | Utility CSS & design tokens |
| **Lucide React** | `0.546.0` | ISC | Vector UI iconography |
| **Recharts** | `3.11.3` | MIT | Dashboard & analytics charts |
| **Leaflet** | `1.9.4` | BSD-2-Clause | Interactive map rendering |
| **TypeScript** | `7.1.2` | Apache-2.0 | Static type checking |
| **tsx** | `4.23.16` | MIT | Running `node:test` suites |
| **OpenStreetMap** tiles | External service | **ODbL** — `© OpenStreetMap contributors` | Map raster tiles (`tile.openstreetmap.org`, credited in-app in `CityRiskMap.tsx` & `IssueReportForm.tsx`) |
| **Google Fonts** (`DM Sans`, `IBM Plex Mono`, `Plus Jakarta Sans`) | External CDN (`index.html`) | Per-family licenses via Google Fonts (verify individual font terms before self-hosting) | Web typography |

### Bundled Illustrative Demo Photos (`src/assets/images/`)
Three JPEG assets are bundled strictly as illustrative demo photos for seed incidents (`1200 × 896 px` each):
- `report_waterlogging_road_1797753877725.jpg` (`1,075,794 B`)
- `report_drain_blockage_1797753878708.jpg` (`997,191 B`)
- `report_underpass_flood_1797753880371.jpg` (`1,015,570 B`)

- **Verified embedded provenance:** Inspecting file metadata reveals embedded **C2PA** manifests (`specVersion 2.4.0`, signed by `Google C2PA Media Services 1P ICA G3`) recording `"Created by Google Generative AI."`, IPTC `trainedAlgorithmicMedia`, and `"Added imperceptible SynthId watermark."` These are **AI-generated illustrative images—not real municipal field photographs.**
- **License status:** **`UNKNOWN`** — no explicit redistribution license string is embedded in the image metadata or documented in the repository. **Recommendation:** Verify the applicable platform terms of use or replace these three files with explicitly licensed photos (e.g., CC0 / CC BY or original photographs) prior to broad public redistribution.

---

## Project Status, License & Contributions

- **Status:** Hackathon submission prototype (*UrbanForge: Engineering Tomorrow’s Cities*). Not deployed for live municipal emergency operations.
- **License:** Distributed under the [MIT License](./LICENSE) — `Copyright (c) 2026 priyanshu-Dev1`.
- **Contributions:** Issues and pull requests are welcome on [GitHub](https://github.com/priyanshu-Dev1/UrbanFlow-AI).

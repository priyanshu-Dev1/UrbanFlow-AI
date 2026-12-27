# UrbanFlow AI

**Smart Urban Water Intelligence**

An interactive urban water intelligence platform for reporting water-related issues, visualizing city risks, analyzing reports, and supporting operational decision-making.

🌐 **Live Demo:** https://urban-flow-ai-five.vercel.app/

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

> *No fake screenshots are committed in this repository.* Follow [docs/screenshots/README.md](./docs/screenshots/README.md) to capture these five real screenshots manually before submitting:
> - `docs/screenshots/dashboard-desktop.png` — Command Dashboard (KPIs, ward chart, operational queue)
> - `docs/screenshots/city-risk-map.png` — City Risk Map with Ward Zones and dashed Simulated Drill marker
> - `docs/screenshots/report-issue-validation.png` — Report Issue live Evidence Quality Preview & validation
> - `docs/screenshots/analytics-simulation.png` — What-If Rainfall & Drainage Simulation
> - `docs/screenshots/action-center-dual-queue.png` — Separated Operational & Simulated queues with inline `Why?`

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

## Future Roadmap

1. **Live Environmental Ingestion:** Integrate public rainfall/weather telemetry (e.g., Open-Meteo) with explicit *Live vs. Demo Fallback* provenance badges.
2. **Backend API & Role-Based Workflows:** Add authenticated municipal APIs with distinct citizen, field-inspector, and dispatcher roles plus real server sync.
3. **Human-in-the-Loop Multimodal Triage:** Add optional server-side AI photo/text extraction to assist intake classification while keeping operator verification mandatory.
4. **True PWA Offline Support:** Add a Web App Manifest, Service Worker app-shell caching, and tile-caching strategy.
5. **Real GIS & Deduplication:** Replace circular ward overlays with GeoJSON municipal boundaries, drainage contours, and spatio-temporal duplicate-report clustering.

---

## Project Status, License & Contributions

- **Status:** Hackathon submission prototype (*UrbanForge: Engineering Tomorrow’s Cities*). Not deployed for live municipal emergency operations.
- **License:** Distributed under the [MIT License](./LICENSE). **Action required before publishing:** replace `[YEAR]` and `[YOUR NAME OR ORGANIZATION]` inside `LICENSE`.
- **Contributions:** Issues and pull requests are welcome once the repository owner completes the `LICENSE` placeholder and publishes the repo.

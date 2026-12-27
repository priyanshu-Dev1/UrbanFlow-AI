# UrbanFlow AI — Smart Urban Water Intelligence

**Hackathon Submission Documentation**  
**Event:** UrbanForge: Engineering Tomorrow’s Cities  
**Live Demo:** https://urban-flow-ai-five.vercel.app/  
**License:** MIT (`Copyright (c) 2026 priyanshu-Dev1`)  
**Document Type:** Prototype Technical & Product Dossier (PDF-Export Ready)

> **Prototype Transparency Notice:** UrbanFlow AI is a **client-side, browser-local decision-support prototype**. It uses **illustrative demo seed data** modeled around 8 Mumbai monsoon wards and **deterministic, rule-based heuristic scoring**. It does **not** connect to live municipal sensors, external weather APIs, a backend database, or machine-learning / LLM inference pipelines. Risk scores are heuristic triage aids, not scientifically or hydraulically validated predictions.

---

## Table of Contents

1. [Project Overview & Problem Statement](#1-project-overview--problem-statement)
2. [Proposed Solution & Five Modules](#2-proposed-solution--five-modules)
3. [Key Features & End-to-End User Workflow](#3-key-features--end-to-end-user-workflow)
4. [Technology Stack & Architecture](#4-technology-stack--architecture)
5. [Data Provenance: Observed, Citizen Report & Simulated](#5-data-provenance-observed-citizen-report--simulated)
6. [Explainable Rule-Based Risk Scoring](#6-explainable-rule-based-risk-scoring)
7. [Analytics & What-If Simulation Capabilities](#7-analytics--what-if-simulation-capabilities)
8. [Browser-Local IndexedDB Storage & Limitations](#8-browser-local-indexeddb-storage--limitations)
9. [Verified Testing Results](#9-verified-testing-results)
10. [Verified Screenshot Evidence](#10-verified-screenshot-evidence)
11. [Known Limitations & Future Roadmap](#11-known-limitations--future-roadmap)
12. [Live Demo & Quick Links](#12-live-demo--quick-links)

---

## 1. Project Overview & Problem Statement

### Overview
**UrbanFlow AI** is an interactive urban water intelligence prototype built to help civic planners, ward engineers, and hackathon judges examine how flood-related incident intake, spatial risk visualization, transparent prioritization, and rainfall stress testing can work together safely inside a single browser application.

### Problem Statement
During intense monsoon rainfall, dense cities experience localized waterlogging, choked storm drains, sewer overflows, road submersion, and pump outages. Triage workflows commonly break down in three ways:

1. **Fragmented intake:** Resident complaints, field patrol records, and preparedness drill scenarios often merge into a single undifferentiated queue.
2. **Opaque prioritization:** Operators cannot see why one incident outranks another—especially when water depth, rainfall intensity, or drain blockage measurements are missing.
3. **Weak evidence hygiene:** Unverified citizen submissions or synthetic training drills can inflate ward severity counts, skew data-quality averages, or trigger misguided field-crew assignments.

Rather than claiming premature sensor automation or black-box AI predictions, UrbanFlow AI focuses on **auditable triage hygiene, explicit data provenance, and honest uncertainty handling**.

---

## 2. Proposed Solution & Five Modules

UrbanFlow AI enforces three core design rules across every screen:
- **Provenance is separate from workflow status:** Every incident records *where it originated* (`Observed`, `Citizen Report`, `Simulated`) independently from *its operational lifecycle* (`Reported`, `Verified`, `In Progress`, `Resolved`).
- **Dual separated priority queues:** Active operational incidents (`Observed` + `Citizen Report`) are isolated from synthetic preparedness exercises (`Simulated`). Simulated drills never accept physical crew assignments or generate field dispatch instructions.
- **Deterministic explainability:** Every score displays its exact arithmetic formula, fallback notes when measurements are absent, and evidence completeness percentage (`0–100%`).

| Module | Primary Purpose | Key Elements Implemented |
| :--- | :--- | :--- |
| **1. Command Dashboard** | Executive situational overview | KPI strip (`12` demo reports: `8` operational active, `2` drills separate, `2` resolved), operational-only Data Quality Index (`81%`), *Ward Baseline Risk Index* bar chart, *Operational Priority Queue* preview, static *7-Day Rainfall vs Incident Trend* chart, and searchable/keyboard-accessible incident table. |
| **2. City Risk Map** | Spatial incident & ward-capacity view | Leaflet + OpenStreetMap interactive map (dark CSS-filtered basemap with light toggle), `All`, `High/Critical`, `Pending`, `Observed`, `Citizen Report`, and `Simulated` filters, category filter, toggleable `1,350 m` ward drainage-efficiency circles (drills excluded from operational counts), HTML-escaped tooltips, dashed drill rings, inspector drawer, and click-to-log-nearby shortcut. |
| **3. Report Issue** | Validated civic intake | Title/landmark/detail rules, strict decimal and bounds checks, interactive pin-picker map, optional browser geolocation, data-source classification (`Citizen Report`, `Observed`, `Simulated`), client-side photo compression (`JPEG`, max `960 px` width, rejects non-images / `> 6 MB` / corrupt files), and live *Evidence Quality Preview*. |
| **4. Analytics & Simulation** | Scenario stress testing & quality audit | Interactive what-if simulator (rainfall, drainage efficiency, desilting coverage, coastal tide level), baseline vs. simulated grouped bar chart, full 8-ward breakdown table, locally saved scenario snapshots with delete control, category distribution chart, static *Demo 7-Day Trend*, and *Dataset Transparency & Quality Audit*. |
| **5. Action Center** | Operational triage & safe exports | Search bar, ward/risk-tier/source dropdowns, filter-aligned status tabs, strictly descending *Live/Reported Operational Priority Queue*, isolated *Simulated Drill Queue*, *Resolved Incidents* archive, expandable inline `Why?` score calculation, status transitions with audit logging, local-queue toggle (`Mark Locally Saved`), and CSV/JSON exports. |

---

## 3. Key Features & End-to-End User Workflow

### Key Capabilities
- **Strict input hygiene:** Rejects malformed decimals (e.g., `12abc`), out-of-range coordinates (`latitude` outside `[-90, 90]`, `longitude` outside `[-180, 180]`), out-of-bounds measurements (depth `0–300 cm`, rainfall `0–400 mm/hr`, blockage `0–100%`), invalid photo MIME types, files above `6 MB`, and undecodable image payloads.
- **Zero silent fabrication:** Leaving water depth, rainfall, or drain blockage blank transparently lowers evidence completeness and flags heuristic fallbacks instead of inventing sensor readings.
- **Single source of truth:** `App.tsx` computes one memoized `riskMap` consumed across all five modules and CSV/JSON exports, preventing cross-page score drift.
- **Safe exports:** Filtered CSV downloads neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) and RFC-4180 quote tab-containing strings while leaving numeric primitives unquoted. Both CSV and JSON report `local_saved` or `local_queue` (no legacy `"synced"` labels).
- **Accessibility foundations:** Skip-to-main-content link, `aria-current="page"` navigation states, keyboard-activatable Dashboard rows (`Enter`/`Space`), visible focus rings, and `Escape` dismissal on detail and reset dialogs.

### Core User Workflow
1. **Monitor baseline risk** on **Command Dashboard** (KPIs, ward baseline chart, top operational queue preview).
2. **Inspect spatial distribution** on **City Risk Map**, filtering operational vs. citizen vs. simulated markers.
3. **Log a new incident** in **Report Issue**, choosing its provenance, placing a map pin, attaching optional compressed photo evidence, and reviewing the live *Evidence Quality Preview*.
4. **Stress-test ward vulnerability** in **Analytics & Simulation**, adjusting rainfall, drainage efficiency, desilting, and coastal tide, and saving named scenario snapshots locally.
5. **Triage and export** in **Action Center**, opening `Why?` score breakdowns, updating workflow status (logged to `audit_logs`), managing locally queued submissions (`Simulate Disconnect` → `Mark Locally Saved`), and exporting the filtered slice as CSV or JSON.

---

## 4. Technology Stack & Architecture

### Runtime Stack (`package.json`)
| Layer | Technology | Declared Version | Role in `src/` |
| :--- | :--- | :--- | :--- |
| UI Framework | React | `^19.0.1` | Modular functional SPA components & hooks |
| Language | TypeScript | `^7.0.2` | Strict type checking (`tsc --noEmit`) |
| Bundler / Dev | Vite | `^8.3.0` | Dev server (port `3000`), production build (`dist/`), static asset copy via `import.meta.dirname` |
| Styling | Tailwind CSS | `^4.3.3` | Utility styling via `@tailwindcss/vite` & dark theme tokens |
| Icons | Lucide React | `^0.546.0` | UI iconography |
| Charts | Recharts | `^3.11.3` | Bar, horizontal bar, and composed charts inside `MeasuredChartBox` (`ResizeObserver`) |
| Mapping | Leaflet + OSM | `^1.9.4` | Interactive tile map, ward overlays, tooltips, pin picker |
| Persistence | IndexedDB API | Browser-native | `urbanflow_ai_db` with `localStorage` & memory fallbacks |
| Unit Tests | `node:test` + `tsx` | `tsx ^4.21.0` | 24 automated unit tests (`npm test`) |

> **Unused Template Dependencies:** `package.json` retains `@google/genai`, `express`, and `dotenv` from the starter workspace template. None are imported or called in `src/`, and `metadata.json` declares `"majorCapabilities": []`.

### Architectural Structure
All computation, validation, charting, and persistence execute strictly inside the browser:

```text
Browser Client (No Backend Server)
 ├── src/App.tsx                     # Canonical state owner, navigation, modals, offline toggle
 ├── src/components/                 # 5 modules + ReportDetailModal + MeasuredChartBox + format.ts
 ├── src/lib/analytics.ts            # Pure deterministic rules: validation, scoring, partitioning, simulation, CSV
 ├── src/lib/seedData.ts             # 8 Mumbai wards, 12 illustrative demo reports, static 7-day trend, dynamic seed scenarios
 ├── src/lib/db.ts                   # IndexedDB ('urbanflow_ai_db') → localStorage → in-memory fallback
 └── src/assets/images/              # 3 bundled illustrative field photos referenced by demo seed records
```

### Security & Hygiene Controls
- **CSV injection defense:** `escapeCsvCell()` prefixes formula-triggering string cells with `'` and quotes delimiters including `\t` and `\r`.
- **Map tooltip XSS defense:** `escapeHtml()` sanitizes titles, ward names/codes, and source labels before `bindTooltip()` in `CityRiskMap.tsx`.
- **Safe blob downloads:** `URL.revokeObjectURL()` is deferred via `setTimeout(..., 0)` so downloads are not cancelled prematurely.
- **Image validation:** Client-side MIME, `6 MB` cap, and canvas decode check before JPEG compression (`maxWidth: 960px`, quality `0.78`).

---

## 5. Data Provenance: Observed, Citizen Report & Simulated

All seed records are **illustrative demo data** modeled around 8 Mumbai monsoon wards (`L` Kurla & Bail Bazaar, `F/N` Sion & Matunga, `G/S` Lower Parel & Worli, `K/W` Andheri West & DN Nagar, `K/E` Andheri East, `H/W` Bandra West & Khar, `M/W` Chembur, `A` Colaba & Fort). Every record carries an explicit, immutable-by-policy source provenance distinct from its workflow status.

| Provenance (`source` key) | UI Label | Seed Count | Evidence Quality Rule | Queue & Operational Impact |
| :--- | :--- | :---: | :--- | :--- |
| `field_observation` | **Observed** | `7` | `+10` completeness pts (labeled as illustrative demo source, *not* a live sensor feed) | Eligible for *Operational Priority Queue*, ward cluster density, and ward simulation pressure |
| `citizen_report` | **Citizen Report** | `3` | `+0` when unverified; `+5` when workflow status is `Verified` (still retains `Citizen Report` label) | Eligible for *Operational Priority Queue*; unverified `Reported` items prompt rapid scout verification before heavy deployment |
| `simulated_drill` | **Simulated** | `2` | **Hard-capped at `60%`** and flagged as synthetic data | Strictly isolated in *Simulated Drill Queue*; excluded from operational KPIs, ward cluster density, simulation pressure, and crew dispatch (`assignedCrew` stripped) |

**Workflow Status** (`Reported` → `Verified` → `In Progress` → `Resolved`) tracks handling progress separately from source origin.  
**Storage State** (`local_saved` or `pending_sync` / exported as `local_queue`) reflects browser-local persistence only—no remote server synchronization occurs.

---

## 6. Explainable Rule-Based Risk Scoring

UrbanFlow AI computes active incident risk scores (`0–100`, clamped) as a transparent sum of **five deterministic heuristic factors**:

| Factor | Max Points | Formula / Basis |
| :--- | :---: | :--- |
| **Category Hazard** | `20` | Fixed weight: `Pump Failure: 20`, `Road Submersion: 18`, `Sewer Overflow: 16`, `Waterlogging: 14`, `Drainage Blockage: 12` |
| **Depth & Blockage** | `25` | Depth scaled `0–60 cm → 0–19 pts` + blockage scaled `0–100% → 0–6 pts`. Missing inputs apply explicit fallback points (`isFallback: true`) without inventing values |
| **Rainfall Load** | `20` | Recorded rainfall scaled `0–120 mm/hr → 0–20 pts`; falls back to ward baseline or `50 mm/hr` default |
| **Ward Vulnerability** | `20` | `round(historicalFloodIndex × 0.12 + (100 - drainageEfficiencyPct) × 0.16)` |
| **Cluster Density** | `15` | `clamp(activeOperationalReportsInWard × 4, 2, 15)` (*simulated drills excluded*) |

- **Risk Tiers:** **Critical** (`75–100`), **High** (`55–74`), **Moderate** (`35–54`), **Low** (`0–34`).
- **Resolved Archive Rule:** Resolved incidents exit active ranking and drop to a residual watch score: `max(8, round(historicalFloodIndex × 0.20))`.

### Verified Calculation Example (Screenshot 07 — `UF-2404`)
*Mithi River bank auxiliary pump trip* (`Ward L · Kurla & Bail Bazaar`, `Observed`, `Reported`, `80%` completeness):
- Category Hazard (`Pump Failure`): **`+20 / 20`**
- Depth & Blockage (`44 cm` → `14 pts` + `68%` → `4 pts`): **`+18 / 25`**
- Rainfall Load (`104 mm/hr`): **`+17 / 20`**
- Ward Vulnerability (flood index `90/100`, drainage capacity `47%`): **`+19 / 20`**
- Cluster Density (`2` active operational reports in Ward L × 4): **`+8 / 15`**
- **Total:** **`20 + 18 + 17 + 19 + 8 = 82 / 100` (`Critical`)** · Missing evidence flagged: *Photo evidence*.

### Evidence Quality Score (`evaluateDataQuality`)
Completeness (`0–100%`) awards points only for present, strictly valid fields: GPS coordinates (`25`), water depth (`20`), photo evidence (`20`), rainfall reading (`15`), drain blockage (`10`), plus provenance credit (`+10` Observed demo source, `+0/+5` Citizen Report, hard cap `60%` Simulated Drill). City-level **Operational Data Quality Index (`81%`)** excludes synthetic drills (`60%`) so operational confidence is never distorted.

---

## 7. Analytics & What-If Simulation Capabilities

The **Analytics & Simulation** module provides deterministic stress testing against baseline conditions (`65 mm/hr` rainfall, `75%` drainage efficiency, `55%` pre-monsoon desilting coverage, `moderate` tide):

```text
rainLoad             = clamp((rainfallMmHr / 140) * 44, 0, 48)
desiltBoost          = (desiltingCoveragePct - 50) * 0.22
effectiveDrainage    = clamp(ward.drainageEfficiencyPct * (drainageEfficiencyPct / 75) + desiltBoost, 15, 100)
drainStress          = ((100 - effectiveDrainage) / 100) * 32
impermeabilityFactor = (ward.imperviousSurfacePct / 100) * 14
tideFactor           = elevationM < 6 ? TIDE_PENALTY[tide] : round(TIDE_PENALTY[tide] * 0.45)
reportPressure       = clamp(activeOperationalReports * 3.5, 0, 14)    // simulated drills excluded
histLoad             = (ward.historicalFloodIndex / 100) * 12
score                = clamp(round(rainLoad + drainStress + impermeabilityFactor + tideFactor + reportPressure + histLoad - 14), 5, 100)
```

- **Tide penalties:** `low = 0`, `moderate = 6`, `high = 15`.
- **Verified Stress-Test Example (Screenshots 03–05):** At `135 mm/hr` rainfall, `75%` drainage efficiency, `55%` desilting, and `High` tide, the city average rises from **`47` (Baseline)** to **`76` (Simulated, `+29`)**, placing **`8 / 8` wards** in High or Critical bands (`L`: `59 → 90`, `F/N`: `58 → 89`, `G/S`: `56 → 87`, `K/W`: `48 → 79`, `K/E`: `46 → 72`, `H/W`: `39 → 70`, `M/W`: `37 → 63`, `A`: `33 → 59`).
- **Scenario Snapshots:** Users can save and delete named scenarios locally; seed scenarios are computed dynamically from `runCitySimulation()` so saved baselines stay synchronized with the model.
- **Static Demo Trend Notice:** The *7-Day Trend: Observed vs Simulated Projection* chart uses static illustrative data separate from live IndexedDB mutations and is labeled accordingly in the UI.

---

## 8. Browser-Local IndexedDB Storage & Limitations

Persistence runs entirely on the user’s device via **`src/lib/db.ts`**:

- **Database:** `urbanflow_ai_db` (version `1`)
- **Object Stores:**
  - `reports` (`keyPath: 'id'`, indexes: `createdAt`, `wardId`, `status`)
  - `scenarios` (`keyPath: 'id'`)
  - `audit_logs` (`keyPath: 'id'`, index: `reportId`)
- **Fallback Chain:** `IndexedDB` → `localStorage` (`urbanflow_reports_v1`, `urbanflow_scenarios_v1`, `urbanflow_audit_v1`) → ephemeral in-memory state (surfacing explicit storage warnings on failure, corrupt JSON, or `QuotaExceededError`).
- **Consistency:** Deleting a report atomically removes matching `audit_logs` entries in the same read/write transaction. Legacy `'synced'` flags are normalized to `'local_saved'` on hydration.

### Storage & Offline Limitations
- **Device-local only:** Data does not sync across browsers, devices, or users. Clearing browser storage or clicking **Reset Demo Dataset** resets records to defaults.
- **No Service Worker / PWA manifest:** Cold reloads while completely offline fail to load the app shell (`navigator.serviceWorker.getRegistrations()` is `0`).
- **Simulated disconnect queue:** Toggling **Simulate Disconnect** lets a loaded session queue submissions locally (`pending_sync` / `local_queue`), survive reload while online, and mark them `local_saved`—nothing is uploaded to a remote server.
- **Online basemap dependency:** OpenStreetMap raster tiles require internet connectivity.

---

## 9. Verified Testing Results

### Automated Checks Executed Directly
| Check | Command | Verified Result |
| :--- | :--- | :--- |
| **Unit Test Suite** | `npm test` (`tsx --test src/lib/analytics.test.ts src/lib/workflow.test.ts`) | **PASS — 24 / 24 passed, 0 failed, 0 skipped** (`394.72 ms`) |
| **TypeScript Check** | `npm run lint` (`tsc --noEmit`) | **PASS — 0 errors** (recorded in release housekeeping verification) |
| **Production Build** | `npm run build` (`vite build`) | **PASS — 0 errors** (single JS bundle warning remains: `~1.24 MB` minified / `~347 kB` gzipped) |

The **24 passing unit tests** verify: risk tier bands, provenance vs. workflow label separation, strict descending dual-queue sorting, drill exclusion from operational density/simulation/crew dispatch, unverified citizen-report quality rules, `≤60%` simulated drill cap, exact heuristic equation sums and fallback flags, simulation sensitivity, strict decimal/range validation, collision-safe ID generation, filter-synced status tab counts, map filter isolation, CSV formula-injection neutralization (including tab-prefixed strings), dynamic seed scenario parity, persistence round-trips, and IndexedDB → `localStorage` → memory fallback error handling.

### Documented Headless Browser QA (`TESTING.md`)
Previously executed in headless Chromium at `1440×900` (desktop) and `390×844` (mobile) with `0` console errors and `0` warnings:
- Verified Command Dashboard KPIs, keyboard row activation (`Enter`/`Space`), City Risk Map `Citizen Report` filter & HTML-escaped tooltip XSS check, Report Issue validation & `960×720` JPEG photo compression, IndexedDB creation/status/deletion cascade (`Confirm Delete` + `0` orphan audit rows), offline queue flow, CSV/JSON export consistency, skip link/`aria-current`/`Escape` modal dismissal, and zero horizontal overflow on all five mobile views.

### Explicitly Unverified
- Physical mobile devices (iOS/Android touch, soft keyboards, safe areas, GPS prompts).
- Safari and Firefox downloads and IndexedDB edge cases.
- Assistive screen-reader traversal (VoiceOver, NVDA, TalkBack).
- Modal `Tab` focus trapping and focus restoration on close (not yet implemented).
- Cold offline reload (unsupported—no Service Worker).
- High-volume / multi-user production load testing.

---

## 10. Verified Screenshot Evidence

Source attachment: **`UrbanFlow_AI_Screenshot_Evidence_Updated_b8829934.pdf`** (8 captured desktop browser pages from `urban-flow-ai-five.vercel.app`).

| Page | Title | Verified Caption & Visible Evidence |
| :---: | :--- | :--- |
| **01** | **Command Dashboard** | Displays the KPI strip (`12` total reports: `7` observed, `3` citizen, `2` simulated; `8` operational active; `7` high/critical; `2` resolved; `81%` operational-only Data Quality Index), *Ward Baseline Risk Index* bar chart (`L`–`A`), *Operational Priority Queue* preview (`UF-2404` at `82 Critical`), and *Browser-Local Storage* sidebar notice. |
| **02** | **Report Issue: Validation** | Shows inline validation feedback on required fields and invalid coordinates (`999` Latitude, `12abc` Longitude), **`Citizen Report`** selected under *Data Source Classification*, Mumbai Leaflet/OSM pin-picker map, and live **Evidence Quality Preview (`0% Limited Evidence`)** listing all 6 missing inputs. |
| **03** | **Analytics & Simulation: Main** | Shows *What-If Rainfall & Drainage Simulation* set to **`135 mm/hr`** rainfall, `75%` drainage efficiency, `55%` desilting, and **`High`** tide—raising city average risk from **`47` → `76` (`+29`, `8/8` High/Critical wards)** with grouped baseline vs. simulated bars and top-4 ward table rows. |
| **04** | **Analytics & Simulation: Full 8-Ward Breakdown** | Displays the complete 8-ward risk projection table under the `135 mm/hr` + `High` tide stress test (`L` `59→90 Critical` down to `A` `33→59 High`), effective drainage %, and primary risk driver (*Extreme rainfall (135 mm/hr)*). |
| **05** | **Analytics & Simulation: Saved Scenarios, Trend & Audit** | Displays locally saved scenario snapshots (`Cloudburst + High Tide Stress Test` at `+29` and `+35`), *Reports by Issue Category* bar chart (`Waterlogging: 4`, `Drainage: 3`, `Sewer: 2`, `Road Submersion: 2`, `Pump Failure: 1`), static *Demo 7-Day Trend*, and *Dataset Transparency & Quality Audit* (`81% Operational Avg Confidence`, `7` observed, `3` citizen, `2` simulated, `1` missing depth, `5` missing photo). |
| **06** | **Action Center: Operational Priority Queue** | Shows filters, `Export CSV (12)` / `JSON` controls, synced status tabs (`All 12`, `Reported 6`, `Verified 2`, `In Progress 2`, `Resolved 2`), and the top 5 rows of **Live/Reported Operational Priority Queue (8)** sorted descending (`82`, `73`, `71`, `68`, `67`). |
| **07** | **Action Center: Expanded `Why?` Calculation** | Shows the expanded arithmetic breakdown for **`UF-2404`** (*Mithi River bank auxiliary pump trip*): **`20 + 18 + 17 + 19 + 8 = 82 / 100`**, per-factor caps, provenance rationale, *Missing / unreliable evidence: Photo evidence*, and heuristic disclaimer. |
| **08** | **Action Center: Simulated Drill Queue** | Demonstrates strict queue isolation: **Simulated Drill Queue (2)** (`UF-2407` `84 Critical`, `UF-2409` `52 Moderate`, both capped at `60%` quality with plan-review-only actions) separated below the operational queue, followed by **Resolved Incidents (2)** (`UF-2410` `12 Low`, `UF-2411` `9 Low` residual scores). |

> **Evidence Note:** The **City Risk Map** screen is not inside the separate historical 8-page PDF evidence attachment above, but a fresh `1440 × 900 px` capture from the current application (`docs/screenshots/city-risk-map.png`, showing the `Citizen Report` filter chip and `Browser-Local Storage` sidebar label) is committed in [`docs/screenshots/`](./screenshots/) and embedded alongside the other 8 PNGs in [`docs/UrbanFlow_AI_Project_Overview.pdf`](./UrbanFlow_AI_Project_Overview.pdf).

---

## 11. Limitations & Future Roadmap

### Current Limitations
- Illustrative demo seed data only—no live municipal telemetry, weather API, or real GIS ward polygons (`1,350 m` circles used as zone overlays).
- Rule-based heuristic scoring only—no calibrated hydrological model or AI/ML inference pipeline.
- Browser-local storage only—no authentication, RBAC, multi-user sync, or shared backend database.
- No Service Worker or Web App Manifest—cold offline reloads and offline map tiles are unsupported.
- Single minified JS bundle (`~1.24 MB`) without route-level code splitting for Leaflet and Recharts.
- No spatial/temporal duplicate-report clustering, and no modal `Tab` focus trapping / return focus yet.

### Future Roadmap
1. **Live Environmental Ingestion:** Connect public rainfall/weather telemetry (e.g., Open-Meteo) with explicit *Live vs. Demo Fallback* provenance badges.
2. **Authenticated Backend & RBAC:** Add persistent server APIs with citizen, field-inspector, and dispatcher roles plus true cross-device sync.
3. **Human-in-the-Loop Intake Assistance:** Introduce optional server-side photo/text classification as an assistive draft—keeping operator verification mandatory.
4. **Full PWA Offline Capability:** Add a Web App Manifest, Service Worker app-shell caching, and bounded tile caching.
5. **Real GIS & Deduplication:** Replace circular overlays with municipal GeoJSON ward polygons, drainage contours, and spatio-temporal duplicate clustering.

---

## 12. Live Demo & Quick Links

- **Live Deployed Prototype:** https://urban-flow-ai-five.vercel.app/
- **GitHub Repository:** https://github.com/priyanshu-Dev1/UrbanFlow-AI
- **Illustrated Project Overview (PDF):** [`docs/UrbanFlow_AI_Project_Overview.pdf`](./UrbanFlow_AI_Project_Overview.pdf)
- **Local Development:** `npm install && npm run dev` → `http://localhost:3000`
- **Verification Commands:** `npm test` · `npm run lint` · `npm run build`
- **Supporting Repository Docs:** `README.md`, `ARCHITECTURE.md`, `TESTING.md`, `DEMO_SCRIPT.md`, `LICENSE`

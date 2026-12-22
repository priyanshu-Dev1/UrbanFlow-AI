# UrbanFlow AI — Architecture

This document describes the **actual implemented architecture** of UrbanFlow AI as a client-only React + TypeScript application. There is no backend server, database service, or external LLM/sensor API in this repository.

---

## 1. High-Level Structure

```text
/
├── index.html                  # Document metadata, Google Fonts, root mount
├── metadata.json               # App name, description, majorCapabilities: []
├── package.json                # Scripts: dev, build, preview, lint, test, clean
├── vite.config.ts              # Vite 8 + React + Tailwind v4 + static asset copy plugin
├── tsconfig.json               # TypeScript configuration
└── src/
    ├── main.tsx                # React 19 entry point
    ├── index.css               # Tailwind CSS v4 import, theme tokens, OSM dark tile CSS filter
    ├── App.tsx                 # App shell, navigation, state orchestration, modals, toasts
    ├── types/
    │   └── water.ts            # Shared domain TypeScript interfaces & unions
    ├── lib/
    │   ├── analytics.ts        # Validation, ID generation, risk scoring, queues, simulation, CSV
    │   ├── db.ts               # IndexedDB (+ localStorage / memory fallback) persistence layer
    │   ├── seedData.ts         # 8 Mumbai wards, 12 demo reports, 7-day trend, dynamic scenario
    │   ├── analytics.test.ts   # Pure domain & security unit tests (node:test)
    │   └── workflow.test.ts    # Persistence fallback & lifecycle unit tests (node:test)
    ├── components/
    │   ├── DashboardView.tsx   # Command Dashboard KPIs, charts, queue preview, incident table
    │   ├── CityRiskMap.tsx     # Leaflet + OSM interactive map, ward overlays, inspector drawer
    │   ├── IssueReportForm.tsx # Validated intake form, pin-picker map, image compression
    │   ├── AnalyticsView.tsx   # What-if simulator, scenario CRUD, audit summary
    │   ├── ActionCenterView.tsx# Filters, status tabs, dual queues, inline Why?, CSV/JSON export
    │   ├── ReportDetailModal.tsx # Accessible detail drawer, status/crew controls, delete confirm
    │   ├── MeasuredChartBox.tsx # ResizeObserver wrapper preventing Recharts 0×0 warnings
    │   └── format.ts           # Color helpers, timestamp formatting, deferred blob downloads
    └── assets/images/          # 3 bundled illustrative field photos referenced by seed records
```

> **Note on unused template dependencies:** `package.json` includes `@google/genai`, `express`, and `dotenv` inherited from the starter template. None are imported anywhere inside `src/`.

---

## 2. State Ownership & Data Flow

`App.tsx` owns the single canonical in-memory snapshot:

- `reports: WaterIssueReport[]`
- `scenarios: SavedScenario[]`
- `auditLogs: ActionAuditEntry[]`
- `storageBackend: 'indexeddb' | 'localstorage' | 'memory'`
- `storageError: string | null`
- `simulateOffline: boolean` (combined with `navigator.onLine` to derive `isOffline`)

### Derived State (Single Source of Truth)
1. `riskMap = computeRiskMap(reports, SEED_WARDS)` — recomputes every report’s `RiskAssessment` using active non-simulated report counts per ward.
2. `wardMap` — `Map<string, WaterWard>` lookup for labels, metadata, and map centering.
3. All five views consume the same `reports` and `riskMap` references, guaranteeing numerical agreement across KPIs, charts, map tooltips, queues, and CSV/JSON exports.

---

## 3. Domain Engine (`src/lib/analytics.ts`)

All business rules are pure, deterministic functions with zero DOM or storage dependencies, enabling direct testing via `node:test`.

### Input Validation & Safe IDs
- `parseStrictNumber(raw)` accepts only finite decimal strings matching `/^[+-]?(?:\d+\.?\d*|\.\d+)$/`, rejecting trailing garbage like `"12abc"`, scientific notation, whitespace-only strings, `NaN`, and `Infinity`.
- Explicit boundary validators enforce:
  - Latitude: `[-90, 90]`
  - Longitude: `[-180, 180]`
  - Water depth: `[0, 300]` cm
  - Rainfall intensity: `[0, 400]` mm/hr
  - Drain blockage: `[0, 100]` %
- `generateReportId()`, `generateScenarioId()`, and `generateAuditId()` use `crypto.randomUUID()` (falling back to `crypto.getRandomValues()`, then timestamp+random) with collision checks against existing IDs.

### Evidence Quality (`evaluateDataQuality`)
- Awards points only for present, strictly valid fields: GPS (`25`), depth (`20`), photo (`20`), rainfall (`15`), blockage (`10`).
- Source provenance rules:
  - `field_observation`: `+10` (labeled as demo source).
  - `citizen_report`: `+0` when unverified; `+5` when operator workflow status is `verified` (still retains `Citizen Report` provenance).
  - `simulated_drill`: hard-capped at `60%` and explicitly flagged as synthetic data.
- `computeCityDataQuality()` reports **operational-only** average completeness separately from simulated drills so capped drills do not distort real intake metrics.

### Active Risk Scoring (`calculateIssueRisk`)
- Resolved cases return a residual score: `max(8, round(historicalFloodIndex × 0.20))` (or fallback history `30`).
- Active cases sum five factors clamped to `[0, 100]`:
  1. **Category Hazard (0–20):** `pump_failure: 20`, `road_submersion: 18`, `sewer_overflow: 16`, `waterlogging: 14`, `drainage_blockage: 12`.
  2. **Depth & Blockage (0–25):** Depth scaled `0–60 cm → 0–19 pts`, blockage `0–100% → 0–6 pts`, with explicit fallback flags (`isFallback: true`) when omitted.
  3. **Rainfall Load (0–20):** Rainfall scaled `0–120 mm/hr → 0–20 pts`; falls back to ward baseline or `50 mm/hr`.
  4. **Ward Vulnerability (0–20):** `round(historicalFloodIndex × 0.12 + (100 - drainageEfficiencyPct) × 0.16)`.
  5. **Cluster Density (0–15):** `clamp(activeOperationalReportsInWard × 4, 2, 15)` (simulated drills excluded).

### Dual-Queue Separation & Status Transitions
- `filterAndPartitionReports()` splits filtered records into:
  - `operational`: `status !== 'resolved' && source !== 'simulated_drill'`, sorted strictly by `risk.score` descending.
  - `simulated`: `status !== 'resolved' && source === 'simulated_drill'`, sorted strictly by `risk.score` descending.
  - `resolved`: `status === 'resolved'`, sorted strictly by `risk.score` descending.
- `applyStatusTransition()` enforces guardrails: simulated drills **strip any `assignedCrew` value** and receive plan-review-only recommendations.
- `computeFilteredStatusCounts()` computes status-tab counts from the active ward/risk/source/search slice so tab badges never contradict displayed results.

### What-If Ward Simulation (`simulateWardRisk`)
Excludes `simulated_drill` records from ward pressure counts. For each ward:

```text
rainLoad             = clamp((rainfallMmHr / 140) * 44, 0, 48)
desiltBoost          = (desiltingCoveragePct - 50) * 0.22       // -11 to +11
effectiveDrainage    = clamp(ward.drainageEfficiencyPct * (drainageEfficiencyPct / 75) + desiltBoost, 15, 100)
drainStress          = ((100 - effectiveDrainage) / 100) * 32
impermeabilityFactor = (ward.imperviousSurfacePct / 100) * 14
tideFactor           = elevationM < 6 ? TIDE_PENALTY[tide] : round(TIDE_PENALTY[tide] * 0.45)
reportPressure       = clamp(activeOperationalReports * 3.5, 0, 14)
histLoad             = (ward.historicalFloodIndex / 100) * 12
score                = clamp(round(rainLoad + drainStress + impermeabilityFactor + tideFactor + reportPressure + histLoad - 14), 5, 100)
```

Baseline parameters (`BASELINE_SIMULATION`): `65 mm/hr`, `75%` drainage efficiency, `55%` desilting coverage, `moderate` tide (`TIDE_PENALTY`: `low: 0`, `moderate: 6`, `high: 15`). `SEED_SCENARIOS` is built dynamically via `buildSeedScenarios()` so stored averages never drift from the live model.

---

## 4. Persistence Layer (`src/lib/db.ts`)

Database name: `urbanflow_ai_db` (version `1`), object stores:
- `reports` (`keyPath: 'id'`, indexes: `createdAt`, `wardId`, `status`)
- `scenarios` (`keyPath: 'id'`)
- `audit_logs` (`keyPath: 'id'`, index: `reportId`)

### Resilience & Consistency Guarantees
- **Cached connection:** Reuses a single `IDBDatabase` handle (`onversionchange` / `onclose` safe).
- **Fallback chain:** `indexeddb` → `localstorage` (`urbanflow_*_v1` keys with `try/catch` for corrupt JSON and `QuotaExceededError`) → `memory` (ephemeral, surfaced with UI warning).
- **Legacy normalization:** Any stored record carrying legacy `syncState: 'synced'` is normalized to `'local_saved'` on hydration.
- **Orphan cleanup:** `removeReport()` deletes matching `audit_logs` entries in the same read/write transaction via the `reportId` index cursor (and mirrors cleanup in `localStorage` and memory fallbacks).

---

## 5. Security & Hygiene Controls

- **CSV Formula Injection Neutralization (`escapeCsvCell`):** String cells starting with `=`, `+`, `-`, `@`, `\t`, `\r`, or whitespace followed by formula prefixes are prefixed with `'`. Cells containing `,`, `"`, `\n`, `\r`, or `\t` are RFC-4180 quoted. Numeric primitives (e.g., `-72.868`) remain unquoted numbers.
- **Leaflet HTML Tooltip Escaping (`escapeHtml` in `CityRiskMap.tsx`):** User-controlled report titles, ward codes/names, and source labels are HTML-escaped before passing into `bindTooltip()`.
- **Image Upload Validation (`IssueReportForm.tsx`):** Rejects non-image MIME types, files `> 6 MB`, and corrupt/undecodable payloads; compresses valid images via `<canvas>` to JPEG (`maxWidth: 960px`, quality `0.78`).
- **Safe Downloads (`format.ts`):** Defers `URL.revokeObjectURL()` with `setTimeout(..., 0)` so Safari/Firefox do not cancel downloads prematurely.
- **Static Asset Copy (`vite.config.ts`):** Copies `src/assets` into `dist/src/assets` on build using ESM-compatible `import.meta.dirname`.

---

## 6. Accessibility

- Skip-to-main-content link (`<a href="#main-content">`) targeting `main#main-content` (`tabIndex={-1}`).
- `aria-current="page"` on active desktop and mobile navigation buttons.
- Dashboard incident table rows expose `role="button"`, `tabIndex={0}`, `aria-label`, visible focus rings, and `Enter`/`Space` activation.
- Both `ReportDetailModal` and the `Reset Demo Dataset` dialog close on `Escape`.
- Recharts charts are wrapped in `MeasuredChartBox` (`ResizeObserver`) to avoid zero-dimension layout errors across route switches and mobile viewports.

---

## 7. Known Architectural Limitations

- No backend API, authentication, multi-user sync, or RBAC.
- No Service Worker or Web App Manifest (cold offline reloads fail).
- Uniform `1,350 m` radius circles stand in for municipal ward boundaries.
- Single JS bundle without dynamic `import()` route splitting for Leaflet/Recharts.
- Modal Tab focus trapping and focus restoration on close are not yet implemented.

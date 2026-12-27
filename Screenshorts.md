# UrbanFlow AI

**Smart Urban Water Intelligence**

*Clearer decisions when every street needs attention.*

Live Demo: [https://urban-flow-ai-five.vercel.app/](https://urban-flow-ai-five.vercel.app/)  
GitHub: [https://github.com/priyanshu-Dev1/UrbanFlow-AI](https://github.com/priyanshu-Dev1/UrbanFlow-AI)

> **Prototype Note:** UrbanFlow AI is a browser-local decision-support prototype built on an illustrative dataset modeled around eight Mumbai monsoon wards. Scoring is deterministic and rule-based, not machine learning, and no live municipal sensors or backend services are connected.  
> **Document Note:** Retained for repository history (note the filename spelling `Screenshorts.md`). The current primary overview and PDF companion are [`docs/UrbanFlow_AI_Project_Overview.md`](./docs/UrbanFlow_AI_Project_Overview.md) and [`docs/UrbanFlow_AI_Project_Overview.pdf`](./docs/UrbanFlow_AI_Project_Overview.pdf).

---

## The Problem

During heavy monsoon rain, cities do not struggle only with water on the streets—they struggle with information. Resident complaints, field patrol notes, and emergency drill exercises frequently arrive at the same time and end up in the same list.

When that happens, teams lose clarity on three basic questions:
- Which incidents are actually urgent right now?
- Which reports are backed by solid measurements, and which still need verification?
- Are training scenarios accidentally mixing with real operational priorities?

Without clear answers, scarce pumping and drainage crews can be slowed down by incomplete records or misleading signals.

---

## Our Solution

UrbanFlow AI brings waterlogging and drainage reporting, risk prioritization, and rainfall stress testing into one calm workspace built around honesty and clarity.

Instead of pretending to be an automated sensor network, it focuses on making human triage dependable:
- **Separates origin from progress.** Every record keeps its source (`Observed`, `Citizen Report`, or `Simulated`) distinct from its workflow status (`Reported`, `Verified`, `In Progress`, or `Resolved`).
- **Protects the operational queue.** Active field and citizen reports are ranked separately from simulated preparedness drills so practice scenarios never trigger physical dispatch actions.
- **Shows its work.** Every risk score opens inline to reveal the exact point breakdown and highlights missing measurements rather than guessing them.

---

## Product Experience

UrbanFlow AI is organized into five focused modules that share the same underlying dataset and risk calculations.

- **Command Dashboard** — An executive snapshot of active reports, baseline ward risk across eight Mumbai demo wards, the top operational priorities, and an operational-only data quality index.
- **City Risk Map** — An interactive OpenStreetMap view showing incidents by ward, drainage-efficiency overlays, category and source filters (including `Citizen Report`), and clear visual separation for simulated drills.
- **Report Issue** — A guided intake form with strict coordinate and measurement validation, an interactive location pin, optional photo compression, source classification, and a live evidence quality preview.
- **Analytics & Simulation** — A deterministic stress-testing workspace where teams adjust rainfall, drainage efficiency, desilting coverage, and coastal tide level, compare baseline against projected risk, and save named scenarios locally.
- **Action Center** — The triage desk with search, ward and source filters, strictly ranked operational and simulated queues, inline `Why?` score explanations, status updates with an audit trail, and safe CSV/JSON exports.

### Actual Product Screenshots (9 Verified Captures)

![Command Dashboard showing KPI summary, ward baseline risk chart, and operational priority queue](./docs/screenshots/dashboard-desktop.png)
*Command Dashboard (`1351 × 641 px`) — Active operational reports (`8`), separated drills (`2`), baseline ward risk index, and operational-only data quality (`81%`).*

![City Risk Map showing dark OpenStreetMap Mumbai basemap, Citizen Report filter chip, ward zones, dashed simulated drill rings, and UF-2404 inspector panel](./docs/screenshots/city-risk-map.png)
*City Risk Map (`1440 × 900 px`, current build) — Loaded dark OpenStreetMap view with `Citizen Report` filter chip, ward zones, dashed simulated drill rings, `10 operational · 2 simulated` legend, `Browser-Local Storage` sidebar label, and the `UF-2404` inspector panel.*

![Report Issue form showing validation feedback and Evidence Quality Preview](./docs/screenshots/report-issue-validation.png)
*Report Issue (`1351 × 641 px`) — Invalid coordinates rejected inline, `Citizen Report` provenance selected, and live completeness preview honestly reporting `0% Limited Evidence`.*

![Analytics and Simulation showing rainfall and tide stress test controls and baseline vs simulated chart](./docs/screenshots/analytics-simulation.png)
*Analytics & Simulation (`1351 × 641 px`) — `135 mm/hr` rainfall and high tide raise the illustrative city average from `47` to `76` (`+29`), placing all eight demo wards in High or Critical bands.*

![Analytics and Simulation showing full eight-ward baseline vs simulated comparison table](./docs/screenshots/analytics-simulation-wards.png)
*Analytics & Simulation, All 8 Wards (`1351 × 641 px`) — Complete projected ward breakdown (`L: 59 → 90 Critical` down to `A: 33 → 59 High`).*

![Analytics and Simulation showing saved simulation scenarios, issue category chart, static 7-day trend, and dataset quality audit](./docs/screenshots/analytics-trend-quality.png)
*Analytics & Simulation, Scenarios & Audit (`1351 × 641 px`) — Saved local stress-test snapshots (`+29`, `+35`), category counts, static illustrative 7-day trend, and quality audit (`81%`).*

![Action Center showing filters, status tabs, export controls, and top rows of the Live/Reported Operational Priority Queue](./docs/screenshots/action-center-dual-queue.png)
*Action Center, Operational Queue (`1351 × 641 px`) — Filters, `Export CSV (12)` / `JSON`, synced status tabs, and top five operational priorities (`82`–`67`).*

![Action Center showing expanded Why calculation for UF-2404](./docs/screenshots/action-center-why-breakdown.png)
*Action Center, `Why?` Breakdown (`1351 × 641 px`) — Expandable calculation for `UF-2404` (`20 + 18 + 17 + 19 + 8 = 82 / 100`), surfacing missing photo evidence alongside the heuristic score.*

![Action Center showing isolated Simulated Drill Queue and Resolved Incidents archive](./docs/screenshots/action-center-simulated-queue.png)
*Action Center, Queue Isolation (`1351 × 641 px`) — `Simulated Drill Queue (2)` stays isolated below the operational queue with plan-review-only actions, followed by the `Resolved Incidents (2)` archive.*

---

## Key Capabilities

- **Dual-Queue Triage:** Active operational incidents stay ranked by risk score descending, completely separate from simulated drills and resolved incidents.
- **Explainable Scoring:** Click `Why?` on any incident to inspect exact point contributions across category hazard, depth and blockage, rainfall load, ward vulnerability, and local cluster density.
- **Evidence Quality Grading:** Scores completeness (`0–100%`) transparently—leaving depth or rainfall blank lowers confidence instead of fabricating values, and simulated drills are capped at `60%`.
- **Safe Intake & Compression:** Rejects malformed decimals, out-of-range coordinates, non-images, oversized files (`> 6 MB`), and corrupt uploads while compressing valid photos locally.
- **Scenario Stress Testing:** Adjust rainfall, drainage efficiency, pre-monsoon desilting, and tide level to see immediate ward-by-ward projections and save snapshots on the device.
- **Clean Exports:** Download the currently filtered view as JSON or formula-safe CSV matching the exact scores shown on screen.

---

## How It Works

1. **Report** — Log a field observation, resident complaint, or tabletop drill with location, category, and optional measurements or photo evidence.
2. **Validate & Grade** — Inputs are checked against realistic bounds and assigned a live completeness score reflecting what is known—and what is still missing.
3. **Assess Risk** — A transparent five-factor heuristic computes a `0–100` priority score using incident details, ward vulnerability, and active operational cluster density.
4. **Separate & Rank** — Operational incidents move into the *Operational Priority Queue*; simulated drills stay in the *Simulated Drill Queue* for plan review only.
5. **Act & Export** — Operators review the score rationale, move incidents through `Reported → Verified → In Progress → Resolved`, record audit notes locally, and export filtered records when needed.

---

## Technology

Only technologies actively used in the application are listed below:

- **React 19** and **TypeScript** — Component architecture and strict type safety
- **Vite** — Development server and production bundling
- **Tailwind CSS v4** and **Lucide React** — Interface styling and iconography
- **Recharts** — Responsive risk, scenario, category, and trend charts
- **Leaflet** with **OpenStreetMap** tiles — Interactive city map and pin selection
- **Browser IndexedDB** — Local persistence with `localStorage` and in-memory fallbacks
- **Node.js `node:test`** (via `tsx`) — Automated unit test suite

---

## Trust and Transparency

UrbanFlow AI treats data honesty as a core feature. All 12 initial records are **illustrative demo data** modeled around eight Mumbai wards—not live municipal feeds.

| Data Type | Meaning | How the App Handles It |
| :--- | :--- | :--- |
| **Observed** | Representative field patrol record *(demo data, not a live sensor)* | Enters the Operational Priority Queue, ward cluster counts, and simulation baseline. |
| **Citizen Report** | Resident-submitted report *(not independently verified until checked)* | Enters the Operational Priority Queue with a prompt to verify before heavy deployment; retains its `Citizen Report` label even after status review. |
| **Simulated** | Synthetic preparedness drill for tabletop planning | Isolated in the Simulated Drill Queue, capped at `60%` evidence quality, excluded from operational KPIs and cluster counts, and blocked from physical crew assignment. |

All submissions, status changes, audit notes, and saved scenarios stay inside **browser-local IndexedDB storage on the current device**. Nothing is uploaded to a remote server, and clearing site data or clicking **Reset Demo Dataset** restores the default seed state.

---

## Validation

All `24/24` automated unit tests pass (`npm test`), covering risk scoring, provenance separation, input bounds, CSV export safety, simulation behavior, and local storage fallbacks.

---

## Current Scope and Limitations

- **No live municipal sensors or weather APIs:** Initial ward conditions and incidents are illustrative demo data.
- **No backend synchronization:** Data is stored locally in each user’s browser, with no accounts, roles, or multi-device sync.
- **Rule-based scoring, not machine learning:** Risk and what-if scores are deterministic heuristics intended for clear triage, not calibrated hydraulic forecasts.
- **Limited offline shell:** Once loaded, the app can queue reports locally under *Simulate Disconnect*, but there is no Service Worker for cold offline reloads, and map tiles require internet access.

---

## Future Direction

- Connect public rainfall and weather feeds with explicit *Live vs. Demo* source labels.
- Add an authenticated backend supporting distinct citizen, field-inspector, and dispatcher roles.
- Introduce optional human-in-the-loop intake assistance for photo and text drafts while keeping verification manual.
- Package the app as a full Progressive Web App with offline app-shell caching.
- Upgrade uniform circular ward overlays to official municipal GeoJSON boundaries and add duplicate-report clustering.

---

## Project Links

- **Live Demo:** [https://urban-flow-ai-five.vercel.app/](https://urban-flow-ai-five.vercel.app/)
- **GitHub Repository:** [https://github.com/priyanshu-Dev1/UrbanFlow-AI](https://github.com/priyanshu-Dev1/UrbanFlow-AI)
- **Screenshots:** All 9 verified PNGs are stored in [`docs/screenshots/`](./docs/screenshots/) (including the freshly captured `city-risk-map.png`). The separate historical 8-page PDF evidence attachment predates the City Risk Map capture; [`docs/UrbanFlow_AI_Project_Overview.pdf`](./docs/UrbanFlow_AI_Project_Overview.pdf) includes all 9 captures.
- **License:** MIT — `Copyright (c) 2026 priyanshu-Dev1`

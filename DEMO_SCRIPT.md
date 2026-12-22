# UrbanFlow AI — 3-Minute Hackathon Demo Script

**Format:** Live browser walkthrough (`http://localhost:3000`, desktop `1440×900` + optional mobile toggle).  
**Core Rule:** Stay strictly honest—describe the seed data as illustrative demo records, the scores as explainable rule-based heuristics, and storage as browser-local (no live sensors, no LLM inference, no backend sync).

---

### `0:00 – 0:20` | 1. The Real Urban Problem
- **Screen:** Hold on **Command Dashboard**.
- **Action:** Point to the header subtitle (*“Representative demo dataset across Mumbai monsoon wards · Rule-based analytics”*) and the five KPI cards.
- **Narration:**
  > “During heavy monsoons, city water teams don’t just struggle with flooding—they struggle with bad triage data. Resident complaints, field observations, and preparedness drills get mixed together, missing measurements go unnoticed, and dispatchers don’t know *why* one issue outranks another. **UrbanFlow AI** is an explainable, browser-local triage prototype built around data integrity first.”

---

### `0:20 – 0:45` | 2. Command Dashboard & Operational Clarity
- **Screen:** **Command Dashboard**.
- **Action:** Hover over a bar in *Ward Baseline Risk Index* (showing `active operational` count), point to *Data Quality Index (`81%`, operational only, `Drills 60%` separate)*, then click/press `Enter` on an incident row to open the detail drawer and press `Escape` to close.
- **Narration:**
  > “Everything on this dashboard reads from one shared dataset. We have `12` illustrative Mumbai ward records—`8` active operational incidents, `2` simulated drills kept completely separate, and `2` resolved. Notice the Data Quality Index excludes synthetic drills so training exercises never skew real field readiness. And every row is keyboard-accessible.”

---

### `0:45 – 1:10` | 3. City Risk Map & Provenance Separation
- **Screen:** Click **City Risk Map**.
- **Action:** Hover a ward circle (note *Active operational* vs *Drills (separate)*), point to a dashed amber ring (simulated drill), then click **`Citizen Report`** filter chip, then **`All`**.
- **Narration:**
  > “On the map, solid markers show operational records while dashed amber rings flag simulated drills. Operators can filter independently by **Observed**, **Citizen Report**, or **Simulated**, toggle ward drainage overlays, and inspect exact location details without confusing an unverified resident report with an observation.”

---

### `1:10 – 1:40` | 4. Report Issue & Honest Evidence Validation
- **Screen:** Click **Report Issue**.
- **Action:** Briefly type `999` in Latitude and `12abc` in Longitude to show strict inline errors and the Evidence Quality Preview dropping to **`0%` Limited Evidence**. Clear and quickly enter a valid citizen report (e.g., *“Sion West underpass pooling”*, landmark, description, optional photo) and click **Submit Report Locally**.
- **Narration:**
  > “Field intake refuses bad data silently. Malformed coordinates like `12abc` or out-of-range readings trigger explicit errors and immediately drop the Evidence Quality Preview—we never invent missing depth or rainfall values. Valid photos are compressed client-side, and submitting saves locally to IndexedDB with zero false claim of server upload.”

---

### `1:40 – 2:05` | 5. Analytics & What-If Simulation
- **Screen:** Click **Analytics & Sim**.
- **Action:** Drag *Rainfall Intensity* up to `135 mm/hr` and toggle *Coastal Outfall Tide Level* to **High**. Point to the updated baseline-vs-simulated delta and the saved scenario `Cloudburst + High Tide Stress Test`, then click **Reset Baseline**. Point to *Demo 7-Day Trend*.
- **Narration:**
  > “This deterministic what-if engine lets planners test rainfall, drainage efficiency, desilting coverage, and coastal tide stress against the baseline ward profile—excluding simulated drills from operational pressure. Planners can save scenarios locally, and static reference trends are clearly labeled as Demo data.”

---

### `2:05 – 2:35` | 6. Action Center, Dual Queues & Explainable Scoring
- **Screen:** Click **Action Center**.
- **Action:**
  1. Show **Live/Reported Operational Priority Queue** sorted strictly descending.
  2. Click **`Why?`** on the top item to expand its exact equation (`Category + Depth/Blockage + Rainfall + Vulnerability + Cluster`).
  3. Scroll to **Simulated Drill Queue** and click the drill title to prove there is **no physical crew assignment input**. Close with `Escape`.
  4. Select **`Source = Simulated`** in the dropdown to show tab counts updating dynamically (`All 2 | Reported 2 | Verified 0...`). Switch back to **`All`** and briefly click **Export CSV**.
- **Narration:**
  > “This is our core differentiator. Real operational incidents and simulated drills sit in separate descending queues. Clicking **Why?** reveals the exact rule-based arithmetic and any missing-data fallback—explicitly marked as a heuristic, not a scientifically validated prediction. Drills never generate physical crew dispatch instructions. And CSV/JSON exports match the exact filtered slice with formula-injection protection.”

---

### `2:35 – 3:00` | 7. Offline Queue, Honest Limitations & Real-World Value
- **Screen:** Toggle **Simulate Disconnect** in the sidebar.
- **Action:** Point to the amber `Disconnected (Local Queue)` header indicator and sidebar `Browser-Local Storage` note (`No backend server sync configured`), toggle disconnect back off, and mention the footer disclaimer.
- **Narration:**
  > “When connectivity drops, reports queue locally in IndexedDB and persist across reloads until marked locally saved. To be transparent: this prototype has **no backend server sync** and **no Service Worker** yet for cold offline reloads—our roadmap adds authenticated municipal APIs, live weather ingestion, and true PWA caching. UrbanFlow AI shows that responsible smart-city software starts with **transparency, provenance separation, and safe human-in-the-loop triage**.”

---

### Quick Demo Prep Checklist
- Start from a clean dataset (**Reset Demo Dataset** → **Reset Data**) before presenting.
- Confirm internet access is available so OpenStreetMap tiles load.
- Avoid claiming live municipal feeds, AI/ML accuracy scores, or remote server synchronization.

# UrbanFlow AI — Manual Screenshot Capture Guide

No fake or generated screenshots are bundled in this folder. Before submitting to UrbanForge or publishing on GitHub, run the app locally (`npm run dev` → `http://localhost:3000`, reset via **Reset Demo Dataset** → **Reset Data**) and manually save the **five screenshots** below using the exact filenames listed.

Recommended desktop viewport: **`1440×900`** (browser zoom `100%`).

| # | Exact Filename | Module / View | What Must Be Visible in the Capture |
| :---: | :--- | :--- | :--- |
| **1** | `dashboard-desktop.png` | **Command Dashboard** | Top KPI strip (`12` total, `8` operational active, `2` drills separate, `81%` operational-only Data Quality Index), *Ward Baseline Risk Index* bar chart, *Operational Priority Queue* preview, and header demo-dataset subtitle. |
| **2** | `city-risk-map.png` | **City Risk Map** | Loaded dark OpenStreetMap basemap with **Ward Zones** enabled, visible solid operational markers and at least one dashed amber **Simulated Drill** ring, the filter bar showing **`Citizen Report`**, and the right-side inspector panel. |
| **3** | `report-issue-validation.png` | **Report Issue** | Intake form showing validation feedback (e.g., `999` Latitude and `12abc` Longitude displaying inline red error messages), Mumbai mini-map staying centered, and the **Evidence Quality Preview** accurately showing low completeness (`0% Limited Evidence`). |
| **4** | `analytics-simulation.png` | **Analytics & Sim** | Sliders set to a visible stress test (e.g., Rainfall `135 mm/hr`, Tide `High`) with *Baseline vs Simulated* comparison bars, city average delta, saved scenario `Cloudburst + High Tide Stress Test`, and the *Demo 7-Day Trend* heading. |
| **5** | `action-center-dual-queue.png` | **Action Center** | **Live/Reported Operational Priority Queue (8)** sorted descending with one expanded inline **`Why?`** calculation equation, and the separate **Simulated Drill Queue (2)** section visible below (or captured together scrolled to show the boundary). |

## Before Committing
- Crop out personal bookmarks, email addresses, notifications, or browser tabs.
- Confirm no real private addresses or personal photos appear in any capture.
- After adding these five `.png` files, uncomment/update the image embeds in the root `README.md` Screenshots section.

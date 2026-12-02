# NER Landslide Risk Monitoring Platform

> AI-powered early warning and risk monitoring for India's North Eastern Region — covering Assam, Meghalaya, Sikkim, Manipur, Tripura, Nagaland, Mizoram, and Arunachal Pradesh.

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React 18](https://img.shields.io/badge/React-20232A?style=flat&logo=react)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite)](https://vitejs.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Quick Links

| Item | Link |
|---|---|
| Live Demo | *Not deployed yet — run locally* |
| Backend Docs | `http://localhost:8000/docs` after `uvicorn main:app --reload` |
| SIH Submissions | [FrndlyFrags/Landslide-Alert](https://github.com/FrndlyFrags/Landslide-Alert) |

---

## What's Live vs. Simulated

Being upfront matters. Here's what pulls real data versus what is simulated right now:

| Data Source | Status | Provider |
|---|---|---|
| Rainfall (last 24 h + 6 h forecast) | **Live** | [Open-Meteo](https://open-meteo.com) — free, no key needed |
| Slope angle & elevation | **Live** | [Open Topo Data](https://opentopodata.org) — NASA SRTM satellite |
| Driving escape routes | **Live** | [OSRM](https://project-osrm.org) — OpenStreetMap road network |
| 3D terrain mesh | **Live** | MapLibre GL JS elevation tiles |
| Soil moisture (IoT) | Simulated | Requires physical sensors buried on-site |
| Satellite ground displacement (InSAR) | Simulated | Needs paid Sentinel-1 processing pipeline |

Every figure in the Spatial Inspector panel is labelled **LIVE** or **SIM**. If a live call fails (no internet), the app falls back gracefully to simulated values — never an error screen.

---

## System Architecture

```mermaid
flowchart TB
    subgraph browser["Frontend — Browser"]
        LP["Public Landing Page\nNight-sky hero · corridor cards"]
        AP["Admin Portal\nPasscode-gated command center"]
        MAP["Digital Twin Map\nMapLibre GL JS + toggleable layers"]
        TER["Terrain Escape Modal\n3D pitch + OSRM routing"]
        ANAL["Analytics Panel\nRisk gauges · ranked sites · rerouting"]
        COP["AI Copilot Center\nKeyword-driven disaster Q&A"]
        WARN["Warning Blast Flow\nBlastModal → fireBlast() GSAP →\nPOST /trigger-warning → WarningModal"]
    end

    subgraph services["External APIs (called from browser)"]
        OM["Open-Meteo\nRainfall + soil moisture"]
        OTD["Open Topo Data\nElevation & slope"]
        OSRM["OSRM\nDriving routes"]
    end

    subgraph backend["Backend — FastAPI :8000"]
        MAIN["main.py — all REST routes"]
        PREDICT["predict.py — weighted risk scoring engine"]
        CV["cv_crack.py — mock crack-photo CV analysis"]
        TELE["telemetry.py — site registry + mock IMD/IoT"]
        PHRASES["MOCK_ALERT_PHRASES — 8-language phrasebook"]
    end

    %% Frontend ↔ Backend
    AP -->|"GET /api/sites, /regional-risk"| MAIN
    AP -->|"POST /api/trigger-warning"| MAIN
    AP -->|"POST /api/crack-analysis"| MAIN
    AP -->|"POST /api/copilot/ask"| MAIN
    AP -->|"GET /api/reroute/{id}"| MAIN

    %% Frontend → external services (bypasses backend)
    MAP & TER --> OM
    MAP & TER --> OTD
    TER --> OSRM

    %% Backend internals
    MAIN --- PREDICT
    MAIN --- CV
    MAIN --- TELE
    MAIN --- PHRASES

    style browser fill:#0b111f,stroke:#1c2742,color:#dbe3f0
    style services fill:#101830,stroke:#1c2742,color:#8ea0bd
    style backend fill:#101830,stroke:#5cc8e8,color:#dbe3f0
    style OM fill:#0b111f,stroke:#4ade80,color:#4ade80
    style OTD fill:#0b111f,stroke:#4ade80,color:#4ade80
    style OSRM fill:#0b111f,stroke:#4ade80,color:#4ade80
```

---

## Data Flow — From Sensor to Alert

```mermaid
flowchart LR
    subgraph sources["Data Sources"]
        R["Rainfall (Open-Meteo)\n24 h total + 6 h forecast"]
        S["Slope/Elevation\n(NASA SRTM via Open Topo)"]
        IO["IoT Soil Moisture\n(simulated until hardware added)"]
        SAT["Satellite Displacement\n(Sentinel-1 InSAR — simulated)"]
    end

    subgraph process["Risk Engine — predict.py"]
        W["Weighted Scoring Formula\nout of 100 points\nRainfall 30 · Soil 25 · Slope 20\nCreep 15 · Displacement 10"]
        THRESH["Thresholds\n0–40 → Safe (green)\n41–70 → Watch (amber)\n71–100 → Critical (red)"]
    end

    subgraph output["Dashboard Output"]
        REG["Regional Score Badge\nalways-visible in Header"]
        MAP["Map Pins colored by risk\nclick → full inspector panel"]
        ALERT["Warning Blast\nadmin composes → multilingual\nSMS/WhatsApp broadcast"]
    end

    R & S & IO & SAT --> W
    W --> THRESH
    THRESH --> REG & MAP
    MAP -- admin action --> ALERT

    style sources fill:#0b111f,stroke:#1c2742,color:#8ea0bd
    style process fill:#101830,stroke:#5cc8e8,color:#f2f6fc
    style output fill:#0b111f,stroke:#1c2742,color:#dbe3f0
```

### Risk Scoring Weights

| Factor | Max Points | Trigger Threshold |
|---|---|---|
| Rainfall (last 24 h) | 30 | ≥ 200 mm = max danger |
| Soil Saturation | 25 | 100 % = max danger |
| Slope Angle | 20 | ≥ 45° = max danger |
| Land Creep Rate | 15 | ≥ 10 mm/day = max danger |
| Ground Displacement | 10 | ≥ 40 mm/month = max danger |

---

## Features

### Public Landing Page
- Night-sky hero with pure-CSS falling-star animation
- Live-risk corridor status cards fetched from external APIs
- NDMA landslide safety & evacuation guidance

### Admin Command Center (passcode gated)
| Module | Description |
|---|---|
| **Digital Twin Map** | Regional map with toggleable layers: elevation, roads, rainfall heat-map; 3D terrain pitch on zoom |
| **Spatial Inspector** | Click any pin → full telemetry panel with LIVE/SIM badges per field |
| **Analytics Panel** | Ranked high-risk sites list, risk gauge charts, slip-plane diagram, dynamic emergency rerouting |
| **Terrain Escape Modal** | Real 3D terrain view of the selected hillside + live driving route to the nearest safe zone (via OSRM) |
| **Field Intelligence Panel** | Upload crack-photos → mock CV analyzer returns bounding box, width, risk multiplier |
| **AI Disaster Copilot** | Floating chat widget; keyword-matched answers about current risk in any NER state; conversation persists across view switches (`sessionStorage`) |
| **Warning Blast** | Select target site → pick languages (8 supported) → compose message → animated blast confirmation with translated preview cards |
| **Authentication** | Simple passcode gate persisted in `localStorage` |

---

## Project Structure

```
landslide-monitoring-ner/
├── frontend/                              # React 18 + Vite 5 + Tailwind CSS
│   ├── src/
│   │   ├── App.jsx                        # Route orchestrator: landing ↔ dashboard
│   │   ├── main.jsx                       # React root mount
│   │   ├── env.js                         # API_BASE_URL (default http://127.0.0.1:8000)
│   │   ├── motion.js                      # GSAP utilities: intro, KPI count-up, fireBlast, etc.
│   │   ├── index.css                      # Tailwind + design-token import
│   │   ├── components/
│   │   │   ├── AdminShell.jsx             # Sidebar + stat strip layout wrapper
│   │   │   ├── Header.jsx                 # Top bar: score badge, refresh, warning btn
│   │   │   ├── LandingPage.jsx            # Public-facing page
│   │   │   ├── DigitalTwinMap.jsx         # MapLibre regional map (lazy-loaded)
│   │   │   ├── AnalyticsPanel.jsx         # Ranked sites + gauges + rerouting
│   │   │   ├── TerrainEscapeModal.jsx     # 3D terrain + escape route viewer
│   │   │   ├── FieldIntelligencePanel.jsx # Photo upload + CV demo
│   │   │   ├── CopilotCenter.jsx          # AI chat widget
│   │   │   ├── AuthModal.jsx              # Passcode entry dialog
│   │   │   ├── WarningBlastModal.jsx      # Site/language/message composer
│   │   │   ├── WarningModal.jsx           # Blast result & translation preview
│   │   │   └── ErrorBoundary/             # React error boundary wrapper
│   │   ├── data/
│   │   │   ├── mockData.js                # Site registry, risk formula, fallback generator
│   │   │   └── safetyData.js              # Safe-zone list + NDMA safety checklist
│   │   ├── services/
│   │   │   └── liveDataService.js         # Fetch wrappers for Open-Meteo, Open Topo, OSRM
│   │   └── utils/
│   │       └── colorUtils.js              # Risk-color helpers (green→amber→red)
│   └── ...                                # package.json, vite.config, tailwind config
├── backend/                               # Python FastAPI server (:8000)
│   ├── main.py                            # All REST routes (see API Reference below)
│   ├── models/
│   │   ├── predict.py                     # Weighted risk-scoring engine
│   │   └── cv_crack.py                    # Mock crack-photo analyzer
│   ├── services/
│   │   └── telemetry.py                   # Site registry + mock IoT/satellite feeds
│   └── requirements.txt
└── README.md
```

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- Python 3.10+ (backend)

### Backend

```bash
cd backend
# Python 3.14 note: upgrade pydantic if you hit build errors
pip install "pydantic>=2.8" "pydantic-core>=2.23"
pip install -r requirements.txt
uvicorn main:app --reload
```

Backend goes live at **http://127.0.0.1:8000** — visit **/docs** for the interactive Swagger UI.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend opens at **http://127.0.0.1:5173**. The default `API_BASE_URL` in `src/env.js` points at the local backend.

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `GET` | `/api/sites` | List all 12 monitored NER locations |
| `GET` | `/api/sites/{site_id}/risk` | Full risk report for one site (weather + soil + satellite + forecast) |
| `GET` | `/api/regional-risk` | Combined regional score + ranked high-risk list |
| `POST` | `/api/trigger-warning` | Send multilingual warning blast; accepts `{site_id, message_english, languages}` |
| `POST` | `/api/crack-analysis` | Analyze uploaded crack photo (mock CV) |
| `POST` | `/api/copilot/ask` | Ask a disaster question; matches state names against live risk data |
| `GET` | `/api/reroute/{blocked_site_id}` | Alternate relief route when a primary road is blocked |

### Example: Trigger a Warning Blast

```bash
curl -X POST http://127.0.0.1:8000/api/trigger-warning \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "NER-001",
    "message_english": "LANDSLIDE WARNING: Move to higher ground immediately.",
    "languages": ["English", "Assamese", "Khasi"]
  }'
```

Response:
```json
{
  "status": "sent",
  "site": "Sonapur, East Khasi Hills",
  "channels": ["SMS", "WhatsApp"],
  "translated_messages": {
    "English": "LANDSLIDE WARNING: Move to higher ground immediately.",
    "Assamese": "ভূমিষ্খলন সতৰ্কবাণী: অনুগ্ৰহ কৰি তৎক্ষণাৎ ওখ ঠাইলৈ য়াক।",
    "Khasi": "JINGKHUM SHISHA: Wan sha jaka thang naduh mynta."
  },
  "recipients_estimated": 1200
}
```

---

## Supported Languages

The multilingual blast system supports **8 languages** spoken across the NER states:

| Language | State(s) | Script |
|---|---|---|
| English | All (official) | Latin |
| Assamese | Assam | Bengali-Assamese |
| Bengali | Tripura | Bengali |
| Khasi | Meghalaya | Latin |
| Garo | Meghalaya | Latin |
| Manipuri (Meitei) | Manipur | Meetei Mayek |
| Mizo | Mizoram | Latin |
| Nagamese | Nagaland | Latin (creole) |

---

## Design System

Dark "night sky" theme. Every colour lives in [`frontend/src/theme/tokens.css`](frontend/src/theme/tokens.css) and is consumed by Tailwind via `tailwind.config.js`.

| Token | Value | Use |
|---|---|---|
| `--c-bg` | `#05070f` | Deepest background |
| `--c-surface` | `#0b111f` | Panels |
| `--c-surface-2` | `#101830` | Raised cards |
| `--c-line` | `#1c2742` | Borders |
| `--c-text` | `#dbe3f0` | Body text |
| `--c-heading` | `#f2f6fc` | Headings |
| `--c-muted` | `#8ea0bd` | Secondary text |
| `--c-accent` | `#5cc8e8` | Primary accent (live telemetry, CTAs) |
| `--c-ok` | `#4ade80` | Risk-safe (green) |
| `--c-watch` | `#f2b34c` | Risk-watch (amber) |
| `--c-critical` | `#e5696c` | Risk-critical (red) |
| `--font-body` | Inter | Body copy |
| `--font-heading` | Sora | Large headings |
| `--font-mono` | JetBrains Mono | Code, data values |

RGB triples (e.g. `--c-accent-rgb: 92, 200, 232`) are also exposed so Tailwind's alpha utilities like `bg-accent/10` work correctly.

---

## Deployment

### Render (full-stack — recommended)

[`render.yaml`](render.yaml) provisions both services in one click:

- **Backend**: Python web service on port 10000
- **Frontend**: Static site on port 3000 (builds `frontend/dist/`)

Set `API_BASE_URL` in the frontend environment variables to point at the Render-assigned backend URL before building.

### GitHub Pages (frontend only)

The existing workflow (`.github/workflows/deploy.yml`) builds the Vite app and pushes `dist/` to the `gh-pages` branch. Backend must be hosted elsewhere (Render, Railway, Fly.io, etc.).

### Vercel (frontend only)

[`vercel.json`](vercel.json) is configured for SPA routing. Same caveat: backend needs separate hosting.

---

## GSAP Animation Utilities

All animations live in [`frontend/src/motion.js`](frontend/src/motion.js). Key exports:

| Function | Purpose |
|---|---|
| `introTimeline()` | Boot-sequence cinematic on first load |
| `animateKPI(el, target)` | Count-up number animation for stat cards |
| `selectSite(el)` | Flip-plugin highlight glide when a map pin is clicked |
| `fireBlast()` | Siren pulse + scale burst on warning trigger |
| `initMarkerPulses()` | Continuous ring pulse on every map marker |
| `initTerrainDrift()` | Slow parallax drift on the 3D terrain layer |
| `toggleLayer(el, active)` | Layer-pill press + slide animation |
| `drawRoadLine(el)` | Stroke-dasharray road-draw on the map |
| `animateTitle(el)` | SplitText-style character reveal |
| `animateScramble(el)` | ScrambleText-style letter-randomise on hover |
| `initCardGlows()` | Ambient glow on risk cards |
| `initButtonInteractions()` | Hover lift + press scale via Observer |
| `initForecastScrub(track)` | Forecast-strip mouse-wheel scrub |
| `cleanup()` | Kill allGSAP contexts (call on unmount) |

Respects `prefers-reduced-motion` — animations are disabled automatically for users who request it.

---

## Extending This Project

This is intentionally a **demo scaffold**. Here's where a real engineer would plug in production systems:

| Placeholder | Replace With | Effort |
|---|---|---|
| `telemetry.py` mock functions | IMD SOAP API / C-DAC real-time feed | Medium |
| Soil moisture simulation | Physical IoT sensor network (ESP32 + capacitive probe) | High |
| `cv_crack.py` mock | Custom YOLOv8 model trained on crack datasets | Medium |
| `MOCK_ALERT_PHRASES` | Google Translate API / AWS Translate | Low |
| Risk engine (`predict.py`) | Trained XGBoost / Random Forest on historical landslide data | High |
| Copilot keyword match | Claude/GPT API call with live risk context | Low |
| Authentication | JWT + OAuth (government SSO) | Medium |

---

## License

MIT

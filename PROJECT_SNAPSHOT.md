# OCTOPUS — Saved Project Snapshot (Team ETERNALS · NEXITH '26)

**Saved on:** 27 December 2026  
**Project Folder:** `C:\Users\Ramesh.k\.gemini\antigravity\scratch\rail-save-ai`  
**Live Local URL:** http://localhost:8080/  
**Start Server Command:**
```powershell
python 'C:\Users\Ramesh.k\.gemini\antigravity\scratch\rail-save-ai\server\rail_save_server.py'
```

> **Note:** All electrical readings in the web simulation are explicitly labeled **SIMULATED** (`P = V × I × PF / 1000`, `E = P × t`). No physical railway hardware or live 25 kV equipment is connected.

---

## 1. Hackathon & Team Details
- **Event:** NEXITH '26 — 24-Hour Hackathon (29–30 December 2026)
- **Host:** Department of Computer Science and Engineering, Kuppam Engineering College (Autonomous) — NAAC 'A' (CGPA 3.22)
- **Project Name:** **OCTOPUS**
- **Tagline:** *Right power. Right track. Safer railways.*
- **Team Name:** **ETERNALS**
- **Domain:** Sustainability (Software-only hackathon build)
- **Target Users:** Central Government — Ministry of Railways / Indian Railways (Traction Electrical Teams, Control Room & SCADA Operators, Energy & Audit Cells, Training Institutes)
- **Team Members (all CSE, AI & ML, 2nd Year):**
  - **K. Ramesh** (Team Lead · 3D Twin & Web UI) · `+91 63049 21308` · `ramesh37008@gmail.com`
  - **B. Keerthan** (Backend · API & Testing)
  - **V. Pruthvi Narayana** (Backend · Data & Automation)
  - **J. Greeshma** (Demo & Pitch · Story & Live Demo)
- **GitHub:** https://github.com/ramesh37008-cpu/ramesh37008-cpu.github.io
- **Past Achievements:**
  - Chittoor Apollo University hackathon: Top 30 (K. Ramesh's earlier project)
  - Top 15 selected to pitch earlier prototype live
  - Smart India Hackathon: selected for college-level round

---

## 2. Final Pitch Deck & Google Drive Link
- **Final Deck (Style 3 — Royal Blue & Amber Gold, 12 slides, humanized copy):** `OCTOPUS_NEXITH26_ETERNALS.pptx` (1.46 MB)
- **Generator Script:** `build_octopus_final_s3.py`
- **Uploaded Google Drive Link (Verified `anyoneWithLink` = `reader`):**
  https://docs.google.com/presentation/d/1qZYiJXu2ebXSdSiOcACh5UuuwfpsZ_S4/edit?usp=drivesdk&ouid=107235765585347206456&rtpof=true&sd=true
- **Drive File ID:** `1qZYiJXu2ebXSdSiOcACh5UuuwfpsZ_S4`
- **Drive Owner:** `ramesh37008@gmail.com`
- **PPT Framing:** Honest `~40%` ready before hackathon / remaining `60%` built during the 24-hour sprint; `Demo video` placeholder left to fill before final submission if recorded.

---

## 3. Working Web Application (Verified `?v=9`)
- **Offline Zero-CDN Stack:** Three.js r128 + OrbitControls (`vendor/`), vanilla JS/CSS (`index.html`, `css/styles.css`, `js/`), Python stdlib `ThreadingHTTPServer` (`server/rail_save_server.py` with `Cache-Control: no-store`), SQLite3 (`reports/octopus_history.db`).
- **13 Views:**
  1. Overview
  2. 3D Railway (`228m × 88m`, 16 independent zones, dark obsidian-navy theme, `10m` parallel gap, smooth `~30°` horizontal station passing loop at `ST_Z = 16.0`, dynamic 3-aspect Red/Yellow/Green signals, junction rings at `JCT_WEST`/`JCT_EAST`, `One-by-One` vs `Multi-Train`, `Auto Cycle 1→4`, main `Speed` slider `15–150 km/h`, `Follow`, `Auto-Orbit`, `Labels`, `Wires` workflow overlay, `Connections`, `Yard: ON`, `Day/Night`, 16-zone mini-strip, corner **TSS-01 Live Hardware PiP** synced to `OUT_SW · OUT_W · IN_SW · IN_W`, and 5-second momentum E-Stop with instant power cutoff → `STATION IS OFF` & resume on release)
  3. ON/OFF Workflow (7-stage closed-loop live view, `Auto Play`, `Slow Mo`, Zone Safety Decision Matrix, `Watch This Stage in 3D`)
  4. Train Control (`TR-01` Vande Bharat `R1`, `TR-02` WAP-7 `R3`, `TR-03` WAG-9 Freight `R2`, `TR-04` MEMU `R4`, live signal dots, hold reasons, actual/target speed)
  5. Electrical Zones (16 zones, simulation-only switching with occupancy refusal banner)
  6. Energy Monitoring (real formula `kW` / `kWh`, Y-axis chart, editable V/PF/idle/tariff assumptions)
  7. Hardware Architecture (19 components honestly split into `EXISTING` 12 V ESP32 bench vs `PROPOSED` 25 kV industrial stack, category filters, `Role in ON/OFF Management`, dual SVG schematics)
  8. Software Architecture (7 confirmed layers)
  9. Simulation Laboratory (`TEST 01–09`)
  10. Test Reports (SQLite event log + localStorage test history, CSV/JSON export, immediate clear)
  11. Settings (ESP32 WebSocket adapter `ws://192.168.4.1:81`, fault/comm/E-Stop/reset controls)
  12. 3D Parts Gallery (`#parts` — all 20 floating 3D components with names underneath, 360° rotation, front/rear PCB details, click-to-focus inspector)
  13. Live Wired 3D (`#wired` — high-clarity 3D 12 V DC bench prototype with color-coded animated cables, `Trace Wire`, live OLED, RFID Express/Freight, Fault Fail-Safe, 5-second momentum E-Stop, detachable/explode modules, camera presets, and 5-step Guided Tour)
- **Verified Engineering Results:**
  - `node --check`: passed (`0`) on all 4 JS files
  - Route smoothness: `maxStepDeg = 5.65°–5.66°` on all 4 routes (`R1`–`R4`)
  - Clearances: `TSS 13.42m`, `Tower 21.05m`, `City1 31.96m`, `City3 19.63m`, `Plaza 7.79m`
  - 90s 4-train soak test: `minSepM = 10.00m`, zero collisions, zero deadlocks (`1093` junction-lock frames)
  - Head-on reverse test: both trains stop cleanly at `RED / 0 km/h`, `minSepM = 20.90m`
  - Simulation Lab: **9 / 9 PASS** (`TEST 04`: `MinSep=31.3m`)
  - Live browser: `HTTP 200`, `0` console errors, `0` failed requests

---

## 4. Saved Key Files
- Web App: `index.html`, `css/styles.css`, `js/octopus_data.js`, `js/sim_engine.js`, `js/scene3d.js`, `js/ui_views.js`, `js/parts_showcase3d.js`, `js/wired_model3d.js`, `js/tss_pip3d.js`
- Backend & DB: `server/rail_save_server.py`, `reports/octopus_history.db`
- Offline 3D Vendors: `vendor/three.min.js`, `vendor/OrbitControls.js`
- ESP32 Reference Firmware (not connected): `esp32_firmware/rail_save_ai.ino`
- Blender 5.3.1 + FFmpeg 9.1 Setup: `Railway_3D_Prototype/`
- Final Pitch Deck & Script: `OCTOPUS_NEXITH26_ETERNALS.pptx`, `build_octopus_final_s3.py`
- Older Backups: `OCTOPUS_RAIL_NEXITH26_ETERNALS.pptx`, `OCTOPUS_RAIL_NEXITH26_PitchDeck.pptx`, `OCTOPUS_6_Slide_Executive_Deck.pptx`, `index.octopus_v1_backup.html`, `build_nexith26_ppt.py`, `build_ppt.py`

---

## 5. Saved Application Form Text (Humanized)

### Step 3 — Skills & Experience
- **Technical skills:** Frontend and web development, 3D browser visualization, backend API design, database handling, basic AI/rule-based logic, automated testing, and technical presentation.
- **Technologies known:** Python, JavaScript, HTML, CSS, Three.js (WebGL), SQLite, REST APIs, Git/GitHub, and Blender (basics for 3D previews).
- **Previous projects or hackathon experience:** We are 2nd-year CSE (AI & ML) students who like building working software prototypes instead of stopping at slides. Our team lead, K. Ramesh, reached the Top 30 at the Chittoor Apollo University hackathon with an earlier project and was picked in the Top 15 to pitch the prototype live. We were also selected for the college-level round of Smart India Hackathon.
- **Why should your team be selected?** We split our work clearly across frontend, backend, testing, and demo so everyone builds in parallel without wasting time. We are honest about what is already ready (around 40% design and early preview) and what we will actually build during the 24 hours. More importantly, we care about safety and realistic engineering — we won't claim fake savings or unsafe shortcuts just to sound impressive.

### Step 4 — Your Idea & Pitch
- **Project title:** OCTOPUS — Smart Railway Traction Power Monitoring & Safety-First Energy Management
- **Problem statement:** Electrified sections in Indian Railways stay powered around the clock to stay ready, even during quiet gaps when no train is passing through. Right now, electrical teams usually see substation-level totals instead of live power usage for each section. At the same time, you can never just turn off overhead power with a blind timer, because it could clash with signals, approaching trains, or active faults. Teams need a safer, clearer way to see section-level load before making any energy-saving calls.
- **Your proposed solution, in brief:** During the 24-hour hackathon, we will build OCTOPUS, a browser-based software platform with a live 3D railway view and a Python + SQLite backend. It tracks simulated trains across 16 interconnected track sections, calculates voltage, current, and power per section using standard formulas (P = V x I x PF / 1000, E = P x t), and suggests when a clear section can switch to standby. Every suggestion passes safety checks first — occupied, approaching, or faulted sections always stay safely ON. The tool also includes a 7-step workflow view, 9 automated logic tests, and CSV/JSON report export.
- **Who will use it, and what changes for them?** It is built for Central Government teams under the Ministry of Railways and Indian Railways — traction electrical engineers, control room and SCADA operators, energy audit cells, and railway training institutes. Instead of guessing from substation totals or scattered logs, they get section-by-section power visibility, safety-checked ON/STANDBY suggestions, and clean exportable reports to study scenarios safely before any real-world pilot.
- **Pitch deck (PPT) link:** https://docs.google.com/presentation/d/1qZYiJXu2ebXSdSiOcACh5UuuwfpsZ_S4/edit?usp=drivesdk&ouid=107235765585347206456&rtpof=true&sd=true

---

## 6. Pending / Optional Next Steps
- Record a short demo video and add the link on Slide 11 if desired.
- Optionally paste KEC's circular logo PNG onto Slide 1 of the PPTX if organizers require it.
- To restore full context in a new chat later, just point to this file: `PROJECT_SNAPSHOT.md`.

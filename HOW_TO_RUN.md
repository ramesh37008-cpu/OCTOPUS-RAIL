# How to Run OCTOPUS on Your Laptop

1. **Install Python 3** (if not already installed) from https://www.python.org/downloads/ *(check "Add Python to PATH" during setup)*.
2. **Download / Extract** this repository folder (`rail-save-ai` / `OCTOPUS`).
3. **Double-click `START_OCTOPUS.bat`** (Windows) — OR open a terminal inside this folder and run:
   ```bash
   python server/rail_save_server.py
   ```
   *(Mac/Linux: `python3 server/rail_save_server.py`)*
4. Your browser will open **http://localhost:8080/** automatically (works **100% offline** — Three.js is bundled inside `vendor/`).

> **Note:** Portable Blender 5.3.1 & FFmpeg 9.1 binaries (`Railway_3D_Prototype/Software/`, ~1.3 GB) are excluded via `.gitignore` because GitHub rejects files over 100 MB. Everything needed to run the full 11-view 3D website, backend, SQLite database, ESP32 firmware, and pitch deck is included. All electrical readings in the web app are **SIMULATED**.

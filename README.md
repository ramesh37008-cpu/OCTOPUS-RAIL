# RAIL-SAVE AI — Working Prototype Package
> **Tagline:** *Smarter Power. Safer Railways. Less Energy.*

A complete, offline-ready college hackathon prototype combining an **automated traction power control web dashboard**, **ESP32 hardware firmware**, and an **optional local Python telemetry server**.

## Folder Contents
```text
rail-save-ai/
├── index.html                        # Full professional SCADA web dashboard (works offline!)
├── esp32_firmware/
│   └── rail_save_ai.ino              # Ready-to-flash ESP32 firmware (12 V DC safe prototype)
├── server/
│   └── rail_save_server.py           # Zero-dependency Python server + REST telemetry logger
└── README.md                         # This guide
```

## Quick Start

### Option A — Instant Launch (No Installs Needed)
Simply double-click **`index.html`** to open the full dashboard in Chrome, Edge, or Firefox.

### Option B — Run With Local Python Backend
```powershell
python server/rail_save_server.py
```
Then open `http://localhost:8080` in your browser.
- Health API: `http://localhost:8080/api/health`
- Logged Telemetry API: `http://localhost:8080/api/telemetry`
- Backend CSV Export: `http://localhost:8080/api/export`

## Implemented Automated Features
- **Hands-Free Auto-Dispatch Timetable:** Trains automatically arrive, dwell at Station A/B, and depart continuously with zero manual clicking.
- **Speed-Adaptive Moving Power Bubble:** Fast Express trains (`130 km/h` eq.) automatically widen their pre-energized look-ahead zone to **2 sections ahead**; slower Freight trains (`60 km/h` eq.) energize **1 section ahead**.
- **Multi-Coach Tail Clearance & Virtual Axle Counters (`IN / OUT`):** Power never turns off when the engine exits — it waits until the **last coach** clears the boundary gate (`count === 0`).
- **Smart Station-Dwell Auto-Sleep & Predictive Wake-Up:** While a train pauses at a station, look-ahead sections stay OFF until `T-2 s` before scheduled departure.
- **Multi-Train Occupancy Interlock (`LOCKED ON`):** Shared zones stay safely locked ON when another train occupies or approaches.
- **Regenerative Braking Sharing Indicator (`REGEN SHARE`):** Detects coincident braking + accelerating trains across the corridor (simulated energy recovery metric).
- **Sensor Fault Fail-Safe (`FAIL-SAFE ALL-ON`) & Hardwired E-Stop (`0 V` cutoff).**
- **Manual Per-Zone Override, Live Power & Cumulative Energy Charts, Active Alerts with Acknowledge, Movement History, Printable PDF Summary, & Full CSV Report Export.**
- **Live ESP32 WebSocket Client** in the Settings tab (`ws://192.168.4.1:81`).

## ESP32 Hardware Pinout (Safe 12 V DC Prototype Only!)
| Component | ESP32 GPIO | Notes |
|---|---|---|
| Relay / MOSFET Z1 – Z4 | `26, 27, 14, 12` | Active LOW for standard 4-ch opto relay board |
| Boundary Hall/IR Gates B0 – B4 | `32, 33, 25, 34, 35` | `34/35` need external 10 kΩ pull-up resistors |
| Hardware E-Stop Switch (NC) | `39` + **series in 12 V bus** | Cuts rail voltage physically even if MCU freezes |
| Fault Test Switch | `36` | Pull LOW to test Fail-Safe ALL-ON |
| RC522 RFID (`SS / RST`) | `5 / 4` (SPI: `18/19/23`) | Even UID = Express (2-zone), Odd = Freight (1-zone) |
| 4× INA219 + 0.96″ OLED | I²C `SDA=21, SCL=22` | Addresses: `0x40, 0x41, 0x44, 0x45` and `0x3C` |
| Status LED / Buzzer | `2 / 15` | Fault blink + RFID scan chirp |

> **Safety Notice:** The hardware prototype is strictly for **12 V DC low-voltage demonstration**. Never connect Arduino/ESP32 or hobby relays to real 25 kV AC railway equipment.

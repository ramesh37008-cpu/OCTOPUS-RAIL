// OCTOPUS RAIL — Monumental Option B Night Scene (228m × 88m, 16 Spacious Independent Zones)
// Double Oval (10m parallel track gap!) + Smooth Station Passing Loop (30° max turnout!) + Rear Stabling Yard.
(function () {
  const HS = 70.0;    // Half straight length (140m long straight runs!)
  const R_OUT = 44.0; // Outer loop curve radius (total width = 228m, depth = 88m)
  const R_IN = 34.0;  // Inner loop curve radius (10.0m clear parallel separation!)
  const ST_Z = 16.0;  // Station loop center Z (gentle 18m shift over 48m = 30.5° max turnout angle!)
  const ST_HX = 22.0; // Straight station track half-length (44m straight fits 26m train smoothly!)

  function arcPts(cx, cz, r, a0, a1, steps = 28) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const a = a0 + (a1 - a0) * (i / steps);
      out.push([Number((cx + Math.cos(a) * r).toFixed(3)), Number((cz + Math.sin(a) * r).toFixed(3))]);
    }
    return out;
  }

  function sCurvePts(x0, z0, x1, z1, steps = 28) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const t = 0.5 - 0.5 * Math.cos(u * Math.PI);
      out.push([Number((x0 + (x1 - x0) * u).toFixed(3)), Number((z0 + (z1 - z0) * t).toFixed(3))]);
    }
    return out;
  }

  function linePts(x0, z0, x1, z1, steps = 12) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      out.push([Number((x0 + (x1 - x0) * u).toFixed(3)), Number((z0 + (z1 - z0) * u).toFixed(3))]);
    }
    return out;
  }

  function joinPaths(...chunks) {
    const res = [];
    chunks.forEach(c => {
      c.forEach((p, idx) => {
        if (idx === 0 && res.length > 0) {
          const prev = res[res.length - 1];
          if (Math.hypot(prev[0] - p[0], prev[1] - p[1]) < 0.05) return;
        }
        res.push(p);
      });
    });
    if (res.length > 1) {
      const first = res[0], last = res[res.length - 1];
      if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.05) res.pop();
    }
    return res;
  }

  // Outer Oval (CCW — UP Main Line) split cleanly into 6 long zones
  const outSW = linePts(-HS, R_OUT, 0, R_OUT, 14);
  const outSE = linePts(0, R_OUT, HS, R_OUT, 14);
  const outE  = arcPts(HS, 0, R_OUT, Math.PI / 2, -Math.PI / 2, 32);
  const outNE = linePts(HS, -R_OUT, 0, -R_OUT, 14);
  const outNW = linePts(0, -R_OUT, -HS, -R_OUT, 14);
  const outW  = arcPts(-HS, 0, R_OUT, -Math.PI / 2, -1.5 * Math.PI, 32);

  // Inner Oval (CW — DOWN Main Line, 10m parallel separation from Outer!)
  const inSW = linePts(-HS, R_IN, 0, R_IN, 14);
  const inSE = linePts(0, R_IN, HS, R_IN, 14);
  const inE  = arcPts(HS, 0, R_IN, Math.PI / 2, -Math.PI / 2, 32);
  const inNE = linePts(HS, -R_IN, 0, -R_IN, 14);
  const inNW = linePts(0, -R_IN, -HS, -R_IN, 14);
  const inW  = arcPts(-HS, 0, R_IN, -Math.PI / 2, -1.5 * Math.PI, 32);

  // Smooth Station Passing Loop (18m gentle rise over 48m, zero wild diagonal whip!)
  // Connects seamlessly WITH CW traffic flow on Inner Oval at JCT_WEST (-70, +34) & JCT_EAST (+70, +34)!
  const bypW  = sCurvePts(-HS, R_IN, -ST_HX, ST_Z, 28);
  const bypSt = linePts(-ST_HX, ST_Z, ST_HX, ST_Z, 12);
  const bypE  = sCurvePts(ST_HX, ST_Z, HS, R_IN, 28);

  // Spacious Rear Stabling Yard Siding (13m clear inside Inner North!)
  const yardW = sCurvePts(-52, -R_IN, -26, -21.0, 16);
  const yardM = linePts(-26, -21.0, 26, -21.0, 12);
  const yardE = sCurvePts(26, -21.0, 52, -R_IN, 16);

  // All 4 routes are 100% continuous C1 curves obeying unidirectional double-line railway traffic rules!
  const routeOuterLoop    = joinPaths(outSW, outSE, outE, outNE, outNW, outW); // CCW (UP Main)
  const routeInnerLoop    = joinPaths(inSE.slice().reverse(), inSW.slice().reverse(), inW.slice().reverse(), inNW.slice().reverse(), inNE.slice().reverse(), inE.slice().reverse()); // CW (DOWN Main)
  const routeStationLoop  = joinPaths(bypE.slice().reverse(), bypSt.slice().reverse(), bypW.slice().reverse(), inW.slice().reverse(), inNW.slice().reverse(), inNE.slice().reverse(), inE.slice().reverse()); // CW via Station Platform!
  const routeOuterCommute = joinPaths(outSW, outSE, outE, outNE, outNW, outW); // CCW Commuter (same line as R1 -> tests automatic block headway!)

  window.OCTOPUS_DATA = {
    brand: {
      name: 'OCTOPUS RAIL',
      fullName: 'Interactive 3D Railway Traction Power & Energy Management Prototype',
      tagline: 'Operations Control Centre · 228m × 88m Expanded Option B Double Oval',
      notice: 'DATA SOURCE NOTICE: Running in SIMULATED mode unless connected to an actual ESP32 WebSocket stream (ws://192.168.4.1:81). Sample electrical assumptions are clearly labeled; no measured real-world railway savings are claimed.'
    },

    diorama: { HS, R_OUT, R_IN, ST_Z, ST_HX, baseW: 256, baseD: 120 },

    junctions: [
      { id: 'JCT_EAST', name: 'East Diverging Turnout (Inner / Station)', x: HS, z: R_IN },
      { id: 'JCT_WEST', name: 'West Merging Turnout (Station / Inner)', x: -HS, z: R_IN }
    ],

    audit: {
      existingHardware: [
        'ESP32 DevKit V1 (ESP32-WROOM-32, 30-pin) — firmware ready in esp32_firmware/rail_save_ai.ino (12 V DC safe prototype only)',
        '4-Channel Opto-Isolated Relay / MOSFET module (GPIO 26, 27, 14, 12, Active LOW)',
        '5× Boundary Hall-Effect / IR Sensors (A3144 mentioned in comments, GPIO 32, 33, 25, 34, 35)',
        'RC522 RFID Reader (SPI: SS=5, RST=4, SCK=18, MISO=19, MOSI=23)',
        '4× INA219 I²C Current/Voltage Sensors (0x40, 0x41, 0x44, 0x45; SDA=21, SCL=22)',
        '0.96″ SSD1306 I²C OLED Display (0x3C)',
        'NC Hardware E-Stop Switch (GPIO 39 + series 12 V bus) & Fault Test Switch (GPIO 36)',
        'Status LED (GPIO 2) & Buzzer (GPIO 15)'
      ],
      existingSoftware: [
        'Offline Three.js r128 WebGL 3D Engine (vendor/three.min.js + OrbitControls.js)',
        'Python stdlib ThreadingHTTPServer + SQLite3 backend (server/rail_save_server.py → reports/octopus_history.db)',
        'ESP32 Arduino/C++ Firmware (esp32_firmware/rail_save_ai.ino) with Wi-Fi AP "RAIL-SAVE-AI" + WebSocketServer port 81',
        'Portable Blender 5.3.1 + FFmpeg 9.1 + Poly Haven CC0 textures (Railway_3D_Prototype/)',
        'PPT Generator & Deck (build_ppt.py, OCTOPUS_6_Slide_Executive_Deck.pptx)'
      ],
      proposedHardware: [
        '25 kV / 110 V Potential Transformer (VT) & 1000 / 5 A Current Transformer (CT)',
        'Class 0.2S Industrial Multifunction Energy Meter & Power Quality Analyzer',
        'SIL-4 Digital Axle Counters / Track Circuits with Opto-Isolated Read-Only Gateway',
        'EN 50155 Railway-Approved Industrial PLC & IEC 61850 / IEC 60870-5-104 SCADA RTU',
        'Protective Relays (ANSI 50/51 Overcurrent, 21 Distance, 87T Differential) & Interlock Contacts',
        'Existing 25 kV Vacuum Circuit Breakers (VCB), Motorized SSP Interrupters & Isolators',
        'Armored Single-Mode Optical Fiber Ring, Industrial Ethernet Switch & IEC 62443 DMZ Firewall',
        '24 V DC Redundant Industrial PSU + Online UPS & Dedicated OCTOPUS Analytics Edge Server'
      ],
      proposedSoftware: [
        'Centralized Simulation Engine with Block Signalling, Junction Interlocking & Collision Guard',
        'Real Power/Energy Calculation Layer (P = V × I × PF / 1000, E = P × t)',
        'Interactive 7-Stage ON/OFF Workflow Visualizer synced live to simulation state',
        '9-Scenario Interactive Test Laboratory with Persistent Test Reports'
      ],
      missingComponents: [
        'Physical circuit diagram schematic image/CAD file (only pinout table in README.md exists)',
        'Manufacturer & exact datasheet part numbers for relays, Hall sensors, E-Stop switch, and PSU',
        'Live connected physical ESP32 hardware bench (firmware exists on disk; no MCU connected right now)',
        'Certified railway RDSO/CMRS safety approval & field pilot meter datasets'
      ]
    },

    // 16 Spacious Independent Electrical Zones — staggered badge heights for zero overlap!
    sections: [
      { id: 'OUT_SW', shortLabel: 'OUT · SW', name: 'OUTER FRONT WEST (0–70m)', track: 'Outer Oval (UP · CCW)', feeder: 'TSS-01 CB-101', baseIdleKw: 38, tractionKw: 3650, markerPos: [-36, 12.2, R_OUT + 4.0] },
      { id: 'OUT_SE', shortLabel: 'OUT · SE', name: 'OUTER FRONT EAST (70–140m)', track: 'Outer Oval (UP · CCW)', feeder: 'SSP-01 BM-102', baseIdleKw: 38, tractionKw: 3650, markerPos: [36, 12.2, R_OUT + 4.0] },
      { id: 'OUT_E',  shortLabel: 'OUT · E',  name: 'OUTER EAST CURVE', track: 'Outer Oval (UP · CCW)', feeder: 'SSP-02 BM-103', baseIdleKw: 36, tractionKw: 3600, markerPos: [HS + R_OUT + 4.0, 13.5, 4] },
      { id: 'OUT_NE', shortLabel: 'OUT · NE', name: 'OUTER REAR EAST', track: 'Outer Oval (UP · CCW)', feeder: 'SSP-03 BM-104', baseIdleKw: 38, tractionKw: 3650, markerPos: [36, 14.2, -R_OUT - 4.5] },
      { id: 'OUT_NW', shortLabel: 'OUT · NW', name: 'OUTER REAR WEST', track: 'Outer Oval (UP · CCW)', feeder: 'SSP-04 BM-105', baseIdleKw: 38, tractionKw: 3650, markerPos: [-36, 14.2, -R_OUT - 4.5] },
      { id: 'OUT_W',  shortLabel: 'OUT · W',  name: 'OUTER WEST CURVE', track: 'Outer Oval (UP · CCW)', feeder: 'TSS-01 CB-106', baseIdleKw: 36, tractionKw: 3600, markerPos: [-HS - R_OUT - 4.0, 13.5, 4] },

      { id: 'IN_SW', shortLabel: 'IN · SW', name: 'INNER FRONT WEST', track: 'Inner Oval (DOWN · CW)', feeder: 'TSS-01 CB-201', baseIdleKw: 34, tractionKw: 3500, markerPos: [-36, 10.6, R_IN - 2.5] },
      { id: 'IN_SE', shortLabel: 'IN · SE', name: 'INNER FRONT EAST', track: 'Inner Oval (DOWN · CW)', feeder: 'SSP-05 BM-202', baseIdleKw: 34, tractionKw: 3500, markerPos: [36, 10.6, R_IN - 2.5] },
      { id: 'IN_E',  shortLabel: 'IN · E',  name: 'INNER EAST CURVE', track: 'Inner Oval (DOWN · CW)', feeder: 'SSP-06 BM-203', baseIdleKw: 34, tractionKw: 3480, markerPos: [HS + R_IN - 4.0, 11.2, -10] },
      { id: 'IN_NE', shortLabel: 'IN · NE', name: 'INNER REAR EAST', track: 'Inner Oval (DOWN · CW)', feeder: 'SSP-07 BM-204', baseIdleKw: 34, tractionKw: 3500, markerPos: [36, 11.0, -R_IN + 3.8] },
      { id: 'IN_NW', shortLabel: 'IN · NW', name: 'INNER REAR WEST', track: 'Inner Oval (DOWN · CW)', feeder: 'SSP-08 BM-205', baseIdleKw: 34, tractionKw: 3500, markerPos: [-36, 11.0, -R_IN + 3.8] },
      { id: 'IN_W',  shortLabel: 'IN · W',  name: 'INNER WEST CURVE', track: 'Inner Oval (DOWN · CW)', feeder: 'TSS-01 CB-206', baseIdleKw: 34, tractionKw: 3480, markerPos: [-HS - R_IN + 4.0, 11.2, -10] },

      { id: 'BYP_W',  shortLabel: 'BYP · W', name: 'STATION LOOP WEST APPROACH', track: 'Station Loop (CW)', feeder: 'SP-01 BM-301', baseIdleKw: 26, tractionKw: 3100, markerPos: [-46, 11.8, 22.0] },
      { id: 'BYP_ST', shortLabel: 'STATION', name: 'ISLAND STATION PLATFORM (48m)', track: 'Station Loop (CW)', feeder: 'SP-01 BM-302', baseIdleKw: 50, tractionKw: 2950, markerPos: [0, 12.6, ST_Z] },
      { id: 'BYP_E',  shortLabel: 'BYP · E', name: 'STATION LOOP EAST APPROACH', track: 'Station Loop (CW)', feeder: 'SP-01 BM-303', baseIdleKw: 26, tractionKw: 3100, markerPos: [46, 11.8, 22.0] },

      { id: 'YARD', shortLabel: 'YARD', name: 'REAR STABLING YARD SIDING', track: 'Yard Siding (Parked Train)', feeder: 'SSP-09 BM-401', baseIdleKw: 24, tractionKw: 380, markerPos: [0, 11.4, -21.0] }
    ],

    trackSegments: [
      { id: 'out_sw', zone: 'OUT_SW', pts: outSW, mastSide: 1 },
      { id: 'out_se', zone: 'OUT_SE', pts: outSE, mastSide: 1 },
      { id: 'out_e',  zone: 'OUT_E',  pts: outE,  mastSide: 1 },
      { id: 'out_ne', zone: 'OUT_NE', pts: outNE, mastSide: 1 },
      { id: 'out_nw', zone: 'OUT_NW', pts: outNW, mastSide: 1 },
      { id: 'out_w',  zone: 'OUT_W',  pts: outW,  mastSide: 1 },

      { id: 'in_sw', zone: 'IN_SW', pts: inSW, mastSide: -1 },
      { id: 'in_se', zone: 'IN_SE', pts: inSE, mastSide: -1 },
      { id: 'in_e',  zone: 'IN_E',  pts: inE,  mastSide: -1 },
      { id: 'in_ne', zone: 'IN_NE', pts: inNE, mastSide: -1 },
      { id: 'in_nw', zone: 'IN_NW', pts: inNW, mastSide: -1 },
      { id: 'in_w',  zone: 'IN_W',  pts: inW,  mastSide: -1 },

      { id: 'byp_w',  zone: 'BYP_W',  pts: bypW,  mastSide: -1 },
      { id: 'byp_st', zone: 'BYP_ST', pts: bypSt, mastSide: -1 },
      { id: 'byp_e',  zone: 'BYP_E',  pts: bypE,  mastSide: -1 },

      { id: 'yard_w', zone: 'YARD', pts: yardW, mastSide: 1 },
      { id: 'yard_m', zone: 'YARD', pts: yardM, mastSide: 1 },
      { id: 'yard_e', zone: 'YARD', pts: yardE, mastSide: 1 }
    ],

    // Explicit Red/White Neutral Section Boundary Markers
    neutralDividers: [
      [-HS, R_OUT], [0, R_OUT], [HS, R_OUT],
      [-HS, -R_OUT], [0, -R_OUT], [HS, -R_OUT],
      [-HS, R_IN], [0, R_IN], [HS, R_IN],
      [-HS, -R_IN], [0, -R_IN], [HS, -R_IN],
      [-ST_HX, ST_Z], [ST_HX, ST_Z]
    ],

    // Balanced priorities & spread start positions so all 4 trains obey real railway signalling & never collide!
    trains: [
      { id: 'TR-01', name: 'Vande Bharat EMU (22436)', type: 'Semi-High-Speed EMU', style: 'vb', bodyColor: 0xf8fafc, stripeColor: 0x1d4ed8, coachColor: 0xe2e8f0, powerFactor: 0.94, loadScale: 0.95, priority: 1, defaultSpeed: 92, defaultRoute: 'R1', defaultStartDist: 36, autoStart: true },
      { id: 'TR-02', name: 'WAP-7 Express (12951)', type: 'Passenger Express', style: 'wap7', bodyColor: 0xf8fafc, stripeColor: 0xb91c1c, coachColor: 0x1e3a8a, powerFactor: 0.92, loadScale: 1.0, priority: 2, defaultSpeed: 76, defaultRoute: 'R3', defaultStartDist: 82, autoStart: false },
      { id: 'TR-03', name: 'WAG-9 Freight (DFC-44)', type: 'Container Freight', style: 'freight', bodyColor: 0x365314, stripeColor: 0xfacc15, coachColor: 0x475569, powerFactor: 0.88, loadScale: 1.32, priority: 4, defaultSpeed: 58, defaultRoute: 'R2', defaultStartDist: 280, autoStart: false },
      { id: 'TR-04', name: 'MEMU Suburban (64102)', type: 'Commuter EMU', style: 'memu', bodyColor: 0xdbeafe, stripeColor: 0x0f766e, coachColor: 0x94a3b8, powerFactor: 0.91, loadScale: 0.80, priority: 3, defaultSpeed: 64, defaultRoute: 'R4', defaultStartDist: 310, autoStart: false },
      { id: 'T6', name: 'OHE Maintenance Car (TO-09)', type: 'Stabled Yard Train', style: 'insp', bodyColor: 0xfacc15, stripeColor: 0x1e293b, coachColor: 0xeab308, powerFactor: 0.90, loadScale: 0.25, priority: 5, defaultSpeed: 0, defaultRoute: 'R1', defaultStartDist: 0, autoStart: false }
    ],

    routes: [
      { id: 'R1', name: 'Outer Main Oval (UP · CCW)', closed: true, pts: routeOuterLoop },
      { id: 'R2', name: 'Inner Main Oval (DOWN · CW)', closed: true, pts: routeInnerLoop },
      { id: 'R3', name: 'Station Passing Loop (DOWN · CW via Platform)', closed: true, pts: routeStationLoop },
      { id: 'R4', name: 'Outer Commuter Line (UP · CCW w/ Headway)', closed: true, pts: routeOuterCommute }
    ],

    // Complete honest inventory (existing 12 V bench vs. proposed 25 kV real-world components)
    hardware: [
      { id: 'hw_esp32', name: 'ESP32 DevKit V1 Controller', model: 'ESP32-WROOM-32 (30-pin)', manufacturer: 'Not specified (generic DevKit)', rating: '3.3 V logic / 5 V USB', qty: 1, category: 'control', onOffRole: 'Brain of the 12 V prototype: runs virtual axle counter, zone state machine, safety lockouts & Wi-Fi/WebSocket telemetry to OCTOPUS dashboard.', fn: 'Runs zone state machine, virtual axle counter, Wi-Fi AP "RAIL-SAVE-AI" & WebSocket port 81.', conn: 'GPIO, SPI, I²C, Wi-Fi', status: 'EXISTING', origin: 'OCTOPUS RAIL Addition' },
      { id: 'hw_relay', name: '4-Channel Opto-Isolated Relay Board', model: 'Not specified (Active LOW)', manufacturer: 'Not specified', rating: '12 V DC prototype rail switching only', qty: 1, category: 'switching', onOffRole: 'Executes low-voltage ON/OFF commands from ESP32 GPIO; opto-isolation shields the MCU from rail inductive spikes.', fn: 'Switches low-voltage demo zones Z1–Z4 safely under MCU control.', conn: 'GPIO 26, 27, 14, 12', status: 'EXISTING', origin: 'OCTOPUS RAIL Addition' },
      { id: 'hw_hall', name: 'Hall-Effect / IR Boundary Sensors', model: 'A3144 (referenced in firmware comment)', manufacturer: 'Not specified', rating: 'Low-voltage digital active LOW', qty: 5, category: 'sensing', onOffRole: 'Triggers entry/exit axle counts at zone borders so OCTOPUS knows when a train arrives (energize ahead) and clears (de-energize behind).', fn: 'Detects engine & tail magnet passage at zone boundaries B0–B4.', conn: 'GPIO 32, 33, 25, 34, 35 (10 kΩ pull-up on 34/35)', status: 'EXISTING', origin: 'OCTOPUS RAIL Addition' },
      { id: 'hw_rfid', name: 'RC522 RFID Reader', model: 'MFRC522', manufacturer: 'Not specified', rating: '3.3 V SPI', qty: 1, category: 'sensing', onOffRole: 'Reads train tag UID to set dynamic look-ahead bubble size (Express = 2 zones ahead, Freight = 1 zone ahead).', fn: 'Identifies train class (even UID = 2-zone Express, odd UID = 1-zone Freight).', conn: 'SPI: SS=5, RST=4, SCK=18, MISO=19, MOSI=23', status: 'EXISTING', origin: 'OCTOPUS RAIL Addition' },
      { id: 'hw_ina', name: 'Current & Voltage Sensor Modules', model: 'INA219', manufacturer: 'Not specified (Adafruit library)', rating: 'Low-voltage DC I²C', qty: 4, category: 'sensing', onOffRole: 'Continuously verifies real voltage & current draw per zone — confirms ON/OFF switch actually changed power and detects abnormal idle draw.', fn: 'Measures voltage, current (mA), and power (W) for zones Z1–Z4.', conn: 'I²C SDA=21, SCL=22 (0x40, 0x41, 0x44, 0x45)', status: 'EXISTING', origin: 'OCTOPUS RAIL Addition' },
      { id: 'hw_oled', name: '0.96″ Local Status OLED Display', model: 'SSD1306 (128×64)', manufacturer: 'Not specified', rating: '3.3 V I²C', qty: 1, category: 'control', onOffRole: 'Shows local live zone ON/OFF states and fault alarms directly beside the track even without a laptop.', fn: 'Displays local zone states and fault status at the bench prototype.', conn: 'I²C SDA=21, SCL=22 (0x3C)', status: 'EXISTING', origin: 'OCTOPUS RAIL Addition' },
      { id: 'hw_estop', name: 'Emergency Stop Switch (NC) & Fault Test Switch', model: 'Not specified', manufacturer: 'Not specified', rating: 'Series in 12 V DC bus (NC)', qty: 2, category: 'switching', onOffRole: 'Hardwired NC E-Stop physically interrupts 12 V rail power regardless of software; Fault Test forces Fail-Safe ALL-ON verification.', fn: 'E-Stop cuts 12 V rail physically; Fault Test triggers Fail-Safe ALL-ON.', conn: 'GPIO 39 (E-Stop), GPIO 36 (Fault)', status: 'EXISTING', origin: 'OCTOPUS RAIL Addition' },
      { id: 'hw_led', name: 'Status LED & Buzzer', model: 'Not specified', manufacturer: 'Not specified', rating: '3.3 V GPIO', qty: 2, category: 'control', onOffRole: 'Instant audible/visual feedback on RFID tag detection, unsafe switching blocks, and sensor/comm fault trips.', fn: 'Provides audible RFID scan chirp and fault blink alert.', conn: 'GPIO 2 (LED), GPIO 15 (Buzzer)', status: 'EXISTING', origin: 'OCTOPUS RAIL Addition' },

      { id: 'pwr_grid', name: '132 kV Utility Grid & Lattice Tower', model: 'Not specified (substation-specific)', manufacturer: 'Not specified', rating: '132 kV 3-phase AC (typical)', qty: 1, category: 'switching', onOffRole: 'Primary bulk energy source entering the traction substation.', fn: 'Supplies bulk power to railway Traction Substation (TSS).', conn: 'HV transmission bus', status: 'PROPOSED', origin: 'Physical Railway Infrastructure' },
      { id: 'pwr_tx', name: '25 kV Traction Transformer', model: 'Not specified (21.6 MVA sample ref)', manufacturer: 'Not specified', rating: '132 kV / 25 kV single-phase AC', qty: 1, category: 'switching', onOffRole: 'Produces the 25 kV traction supply; no-load core losses remain even when downstream sections are idle.', fn: 'Steps down HV grid supply to 25 kV AC traction feeder.', conn: 'HV switchgear → 25 kV feeder', status: 'PROPOSED', origin: 'Physical Railway Infrastructure' },
      { id: 'pwr_vcb', name: '25 kV Vacuum Circuit Breaker & SSP Interrupters', model: 'Not specified (RDSO-approved)', manufacturer: 'Not specified', rating: '25 kV AC traction class', qty: 16, category: 'switching', onOffRole: 'THE ONLY authorized hardware that opens/closes real 25 kV traction zones — always supervised by railway protection & interlocking, never raw hobby relays.', fn: 'Performs protection tripping & authorized section isolation.', conn: 'Feeder bus → OHE contact wire', status: 'PROPOSED', origin: 'Physical Railway Infrastructure' },
      { id: 'ctl_prot', name: 'Protective Relays (ANSI 50/51/21/87T)', model: 'Not specified (numerical relay class)', manufacturer: 'Not specified', rating: '110 V DC auxiliary / 5 A CT input', qty: 4, category: 'switching', onOffRole: 'Hardwired safety authority that trips VCB instantaneously on short-circuit/earth fault and blocks OCTOPUS from re-closing onto a faulted line.', fn: 'Independent overcurrent, distance & transformer differential protection.', conn: 'CT/VT secondary → VCB trip coil + SCADA status', status: 'PROPOSED', origin: 'Physical Railway Infrastructure' },
      { id: 'mon_vtct', name: 'VT & CT Instrument Transformers', model: 'Not specified', manufacturer: 'Not specified', rating: '25 kV/110 V VT · 1000/5 A CT (sample)', qty: 2, category: 'sensing', onOffRole: 'Steps 25 kV traction voltage & high feeder current down to safe isolated signals for OCTOPUS metering and relays.', fn: 'Galvanically isolates metering & relays from 25 kV conductors.', conn: '25 kV primary → secondary meter', status: 'PROPOSED', origin: 'Physical Railway Infrastructure' },
      { id: 'mon_meter', name: 'Industrial Multifunction Energy Meter', model: 'Class 0.2S (spec target)', manufacturer: 'Not specified', rating: '110 V / 5 A secondary input', qty: 4, category: 'sensing', onOffRole: 'Measures true V, I, PF, kW & kWh for OCTOPUS baseline vs. dynamic comparison and anomaly/idle-loss detection.', fn: 'Measures V, I, PF, kW, kVAR, kWh & power quality.', conn: 'VT/CT → Modbus TCP / IEC 61850', status: 'PROPOSED', origin: 'OCTOPUS RAIL Addition' },
      { id: 'det_axle', name: 'SIL-4 Digital Axle Counter & Signal Interface', model: 'Not specified (existing railway)', manufacturer: 'Not specified', rating: 'Vital signaling grade', qty: 16, category: 'sensing', onOffRole: 'Feeds read-only vital track occupancy & block clearance to OCTOPUS so power is NEVER cut on an occupied or approaching track.', fn: 'Provides read-only occupancy & clearance status to SCADA.', conn: 'Opto-isolated read-only status interface', status: 'PROPOSED', origin: 'Physical Railway Infrastructure' },
      { id: 'ctl_plc', name: 'Industrial PLC & SCADA RTU Cabinet', model: 'EN 50155 / IEC 61850 target', manufacturer: 'Not specified', rating: '24 V DC redundant + UPS', qty: 1, category: 'control', onOffRole: 'Collects meters, CB status & axle counts; forwards OCTOPUS switching requests ONLY through authorized railway SCADA interlocking.', fn: 'Acquires telemetry and relays SCADA-authorized requests.', conn: 'Armored optical fiber ring', status: 'PROPOSED', origin: 'OCTOPUS RAIL Addition' },
      { id: 'ctl_ups', name: 'Redundant 24 V DC PSU & Online UPS', model: 'Not specified (rail-grade target)', manufacturer: 'Not specified', rating: '230 V AC in / 24 V DC + battery backup', qty: 1, category: 'control', onOffRole: 'Keeps monitoring, PLC/RTU & fail-safe comms powered during grid dips so OCTOPUS software never loses visibility.', fn: 'Provides uninterruptible auxiliary power to control cabinet & server.', conn: 'Aux supply → PLC, RTU, Switch, Firewall', status: 'PROPOSED', origin: 'OCTOPUS RAIL Addition' },
      { id: 'com_sw', name: 'Managed Fiber Ring & Industrial Ethernet Switch', model: 'Not specified (IEC 61850-3 target)', manufacturer: 'Not specified', rating: '24 V DC DIN-rail / dual SFP fiber', qty: 2, category: 'control', onOffRole: 'Carries low-latency encrypted meter, occupancy & CB-feedback telemetry between substations and OCTOPUS software server.', fn: 'Redundant optical communication ring connecting TSS, SSP & OCC.', conn: 'Single-mode fiber / RJ45', status: 'PROPOSED', origin: 'OCTOPUS RAIL Addition' },
      { id: 'com_fw', name: 'Cybersecurity DMZ Firewall & OCTOPUS Edge Server', model: 'IEC 62443 target · Industrial rack IPC', manufacturer: 'Not specified', rating: 'Enterprise rack server (redundant storage)', qty: 1, category: 'control', onOffRole: 'Hosts OCTOPUS optimization engine, SQLite/historian DB & dashboard cleanly isolated from vital OT railway SCADA via a DMZ firewall.', fn: 'Separates OT railway SCADA from IT analytics dashboard & runs OCTOPUS software.', conn: 'HTTPS / WebSocket / IEC 60870-5-104 (read/approved)', status: 'PROPOSED', origin: 'OCTOPUS RAIL Addition' }
    ],

    softwareLayers: [
      { id: 'sw_sens', name: '1. Sensors / Virtual Track Detectors', tech: 'Simulated Engine (Active) · A3144 / INA219 / RC522 (ESP32 Firmware)', status: 'EXISTING', file: 'esp32_firmware/rail_save_ai.ino', purpose: 'Detects train occupancy, class, voltage, and current from exact closed-loop rail arc lengths.' },
      { id: 'sw_mcu', name: '2. Microcontroller / Edge State Machine', tech: 'ESP32-WROOM-32 (C++ Arduino) · AP "RAIL-SAVE-AI"', status: 'EXISTING', file: 'esp32_firmware/rail_save_ai.ino', purpose: 'Maintains axle counts, look-ahead bubble (Express=2, Freight=1), E-Stop cutoff, and Fail-Safe ALL-ON watchdog.' },
      { id: 'sw_comm', name: '3. Communication Layer', tech: 'WebSocket (port 81) · REST JSON HTTP (127.0.0.1:8080)', status: 'EXISTING', file: 'server/rail_save_server.py', purpose: 'Bridges ESP32 hardware WebSocket adapter (when connected) or local simulation telemetry to backend storage.' },
      { id: 'sw_back', name: '4. Backend API Server', tech: 'Python 3.13 stdlib ThreadingHTTPServer', status: 'EXISTING', file: 'server/rail_save_server.py', purpose: 'Serves the offline web app and exposes /api/health, /api/events, /api/telemetry, /api/export, and /api/reset.' },
      { id: 'sw_db', name: '5. Local Database Persistence', tech: 'SQLite3 (reports/octopus_history.db) + localStorage Test Reports', status: 'EXISTING', file: 'reports/octopus_history.db', purpose: 'Persists simulation events, telemetry records, and test-lab audit history locally without internet.' },
      { id: 'sw_dash', name: '6. Control Centre Dashboard & Workflow Engine', tech: 'Modular Vanilla JS + Canvas Charts + Dark Navy Industrial CSS', status: 'EXISTING', file: 'js/ui_views.js · css/styles.css', purpose: 'Displays synchronized 11-view railway operations UI + live 7-stage ON/OFF workflow driven by OctopusSimEngine.' },
      { id: 'sw_3d', name: '7. 3D Night Digital Twin & Signalling Renderer', tech: 'Three.js r128 Offline WebGL + OrbitControls', status: 'EXISTING', file: 'js/scene3d.js', purpose: 'Renders the expanded 228m × 88m 16-zone tracks, smooth station loop, dynamic Red/Yellow/Green signals, junction locks, and glowing OHE.' }
    ],

    workflowStages: [
      { id: 1, title: 'Train Detection', hwBench: 'A3144 Hall/IR + RC522 RFID', hwReal: 'SIL-4 Axle Counter + Track Circuit', desc: 'Boundary sensors detect locomotive entry, rear tail exit, and train class (Express vs. Freight) with zero direct contact to traction power.', cam: 'side', conns: true },
      { id: 2, title: 'Power Metering', hwBench: 'INA219 I²C Sensor (×4)', hwReal: 'VT/CT + Class 0.2S Energy Meter', desc: 'Isolated sensors read live Voltage (V), Current (A), and Power Factor (PF) to compute kW = V×I×PF/1000 and verify true wire energization.', cam: 'tss', conns: true },
      { id: 3, title: 'Edge / RTU Acquisition', hwBench: 'ESP32-WROOM-32 + OLED', hwReal: 'EN 50155 PLC + IEC 61850 RTU', desc: 'Collects occupancy counts, meter frames, fault bits, and breaker feedback; pushes structured telemetry over Wi-Fi/Fiber ring.', cam: 'cabinet', conns: true },
      { id: 4, title: 'OCTOPUS Software & AI', hwBench: 'Python Server + SQLite + Web UI', hwReal: 'DMZ Server + Energy Optimization Engine', desc: 'Checks multi-train headway, junction priority, and idle-loss windows; recommends energize-ahead or standby-behind actions.', cam: 'control', conns: true },
      { id: 5, title: 'Safety Interlock Check', hwBench: 'NC E-Stop + Occupied Lockout', hwReal: 'Protective Relay (50/51/21) + SCADA Interlock', desc: 'MANDATORY GATE: Blocks switching OFF if any train occupies/approaches the zone, or if Sensor/Comm Fault holds Fail-Safe ON.', cam: 'corridor', conns: true },
      { id: 6, title: 'Approved ON / OFF Switching', hwBench: '4-Ch Opto Relay (12 V DC only)', hwReal: '25 kV VCB / SSP Motorized Interrupter', desc: 'Energizes approaching section ahead of pantograph contact; drops clear idle rear section to Standby to cut no-load loss.', cam: 'corridor', conns: false },
      { id: 7, title: 'Feedback & Savings Log', hwBench: 'INA219 Readback + SQLite Log', hwReal: 'CB Aux Contact → SCADA Historian', desc: 'Breaker status & meter readback confirm the zone actually changed state; dashboard records baseline vs. dynamic kWh saved.', cam: 'top', conns: false }
    ],

    judgeSteps: [
      { step: 1, title: 'Control Centre Overview', view: 'overview', desc: 'Project introduction, verified Phase 1 inventory, data source indicator (SIMULATED), and live KPIs.' },
      { step: 2, title: 'Expanded 228m 16-Zone Network', view: 'railway', camera: 'corridor', desc: 'Double-loop oval (10m gap), smooth 30° station passing loop, red neutral dividers, and dynamic block signals.' },
      { step: 3, title: 'Active Train & Dynamic OHE Glow', view: 'railway', camera: 'follow', followTrain: 'TR-01', desc: 'TR-01 (Vande Bharat EMU) runs along the Outer Loop; only occupied & approaching zones illuminate warmly.' },
      { step: 4, title: 'End-to-End ON/OFF Workflow', view: 'workflow', desc: 'Live 7-stage pipeline explaining how sensors, PLC/ESP32, safety interlocks, and VCB/relays coordinate ON/OFF.' },
      { step: 5, title: 'Independent Trains & Railway Rules', view: 'trains', desc: '4 trains obey headway braking, Red/Yellow/Green signals, and junction interlocking — zero collisions.' },
      { step: 6, title: 'Electrical Zone Safety Rules', view: 'zones', desc: 'All 16 zones display V, I, PF, kW, kWh, and permission state; unsafe OFF under occupied trains is blocked.' },
      { step: 7, title: 'Real Energy Calculations', view: 'energy', desc: 'Live P = V × I × PF / 1000 and E = P × t comparing Always-ON baseline against OCTOPUS dynamic standby.' },
      { step: 8, title: 'Hardware Architecture (12V vs 25kV)', view: 'hardware', desc: 'Upgraded hardware inventory & dual schematics separating verified ESP32 bench parts from proposed 25 kV systems.' },
      { step: 9, title: 'Software Architecture Stack', view: 'software', desc: 'Inspect every confirmed layer from sensors → ESP32 → REST/WebSocket → SQLite → dashboard → 3D digital twin.' },
      { step: 10, title: 'Interactive Test Laboratory', view: 'lab', desc: 'Run TEST 01–09 live on the simulation engine to verify movement, multi-train interlocking, faults, and reset.' },
      { step: 11, title: 'Test Reports & Export', view: 'reports', desc: 'Review timestamped Pass/Fail outcomes and SQLite audit events, exportable as JSON or CSV.' },
      { step: 12, title: 'Open Live Manual Sandbox', view: 'railway', camera: 'corridor', showConnections: false, desc: 'Demo complete — judges now have full manual control over trains, zones, workflow, Day/Night, and faults.' }
    ]
  };
})();

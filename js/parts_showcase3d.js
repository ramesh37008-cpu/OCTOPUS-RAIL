// OCTOPUS RAIL — Interactive 3D Floating Hardware Parts Gallery
// Shows all 20 project components (9 safe 12V bench + 11 proposed 25kV railway)
// individually floating on one screen with projected names underneath and full 360° orbit.
(function () {
  const PARTS_META = [
    // Row 1 & Row 2 (9 parts): Safe 12 V DC Bench Prototype (rail_save_ai.ino)
    {
      id: 'hw_esp32',
      label: 'ESP32 DevKit V1',
      sub: '30-Pin Controller',
      status: 'EXISTING',
      tier: '12V Bench',
      pinout: 'Wi-Fi AP "RAIL-SAVE-AI" · WS:81 · I²C 21/22 · SPI 5/4/18/19/23',
      rating: '3.3 V logic / 5 V VIN',
      qty: '1 (+1 spare)',
      role: 'Brain of the 12 V prototype: runs virtual axle counter, zone state machine, safety lockouts, and WebSocket telemetry.'
    },
    {
      id: 'hw_relay',
      label: '4-Ch Opto Relay',
      sub: 'Active-LOW Switching',
      status: 'EXISTING',
      tier: '12V Bench',
      pinout: 'GPIO 26 (Z1), 27 (Z2), 14 (Z3), 12 (Z4)',
      rating: '12 V DC demo zones only',
      qty: '1 (+1 spare)',
      role: 'Safely switches low-voltage track zones Z1–Z4 ON/OFF under ESP32 control with optical isolation.'
    },
    {
      id: 'hw_ina',
      label: 'INA219 Sensor (×4)',
      sub: 'I²C Voltage / Current',
      status: 'EXISTING',
      tier: '12V Bench',
      pinout: 'SDA=21, SCL=22 · 0x40, 0x41, 0x44, 0x45',
      rating: 'Low-voltage DC, up to 3.2 A',
      qty: '4 (+1 spare)',
      role: 'Measures live voltage, current (mA), and power (W) per zone to verify actual ON/OFF switching and idle draw.'
    },
    {
      id: 'hw_hall',
      label: 'A3144 Hall Sensor',
      sub: 'Boundary Gate (×5)',
      status: 'EXISTING',
      tier: '12V Bench',
      pinout: 'GPIO 32, 33, 25, 34, 35 (10 kΩ pull-up on 34/35)',
      rating: 'Active LOW digital output',
      qty: '5 (+1 spare)',
      role: 'Detects engine AND rear-coach neodymium magnets at zone borders so power stays ON until tail clears.'
    },
    {
      id: 'hw_rfid',
      label: 'RC522 RFID Reader',
      sub: 'Train Class Scanner',
      status: 'EXISTING',
      tier: '12V Bench',
      pinout: 'SPI: SS=5, RST=4, SCK=18, MISO=19, MOSI=23',
      rating: '3.3 V SPI (13.56 MHz)',
      qty: '1 + tags',
      role: 'Reads train tag UID: even UID = Express (2-zone look-ahead), odd UID = Freight (1-zone look-ahead).'
    },
    {
      id: 'hw_oled',
      label: '0.96″ OLED Display',
      sub: 'SSD1306 I²C 128×64',
      status: 'EXISTING',
      tier: '12V Bench',
      pinout: 'SDA=21, SCL=22 · Addr 0x3C',
      rating: '3.3 V I²C',
      qty: '1',
      role: 'Displays live zone ON/OFF states, mA readings, axle counts, and AUTO / FAILSAFE / E-STOP mode beside the track.'
    },
    {
      id: 'hw_estop',
      label: 'NC E-Stop & Fault Sw',
      sub: 'Hardware Safety Controls',
      status: 'EXISTING',
      tier: '12V Bench',
      pinout: 'E-Stop: GPIO 39 + 12 V series · Fault Sw: GPIO 36',
      rating: 'Series NC in 12 V DC bus',
      qty: '1 + 1',
      role: 'NC E-Stop physically cuts 12 V rail power even if software freezes; Fault Switch forces Fail-Safe ALL-ON.'
    },
    {
      id: 'hw_led',
      label: 'Status LED & Buzzer',
      sub: 'Audio / Visual Alert',
      status: 'EXISTING',
      tier: '12V Bench',
      pinout: 'LED: GPIO 2 · Buzzer: GPIO 15',
      rating: '3.3 V GPIO drive',
      qty: '1 + 1',
      role: 'Gives instant RFID scan chirp and blinks on sensor/comm fault or E-Stop trips.'
    },
    {
      id: 'hw_psu',
      label: '12V SMPS & 5V Buck',
      sub: 'Power Supply + LM2596',
      status: 'EXISTING',
      tier: '12V Bench',
      pinout: '12 V bus → Fuse/E-Stop/Zones · 5 V → ESP32/Relays',
      rating: '12 V 5 A DC → 5.0 V regulated',
      qty: '1 + 2',
      role: 'Supplies clean 12 V traction/LED power and steps down safely to 5 V for the ESP32, relays, and sensors.'
    },

    // Proposed Real-World 25 kV AC Railway Infrastructure (11 parts)
    {
      id: 'pwr_grid',
      label: '132 kV Lattice Tower',
      sub: 'Utility Grid Feed',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: 'HV transmission bus → TSS incoming bay',
      rating: '132 kV 3-phase AC',
      qty: '1',
      role: 'Primary bulk electrical power source feeding the railway Traction Substation (TSS).'
    },
    {
      id: 'pwr_tx',
      label: 'Traction Transformer',
      sub: '132 / 25 kV (21.6 MVA)',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: 'HV switchgear → 25 kV traction bus',
      rating: '132 kV / 25 kV single-phase',
      qty: '1',
      role: 'Steps down HV grid supply to 25 kV AC overhead traction power; has idle core losses when zones sit empty.'
    },
    {
      id: 'pwr_vcb',
      label: '25 kV Feeder VCB',
      sub: 'SSP / SP Interrupter',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: 'Feeder bus → OHE contact wire',
      rating: '25 kV AC traction class',
      qty: '16',
      role: 'Only authorized hardware that opens/closes live 25 kV zones — always supervised by railway protection & interlocking.'
    },
    {
      id: 'ctl_prot',
      label: 'Protective Relays',
      sub: 'ANSI 50/51/21/87T',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: 'CT/VT secondary → VCB trip coil + SCADA',
      rating: '110 V DC aux / 5 A CT',
      qty: '4',
      role: 'Independent hardwired safety authority that trips VCB on faults and vetoes unsafe re-closing.'
    },
    {
      id: 'mon_vtct',
      label: 'VT / CT Transformers',
      sub: 'HV Isolation Tap',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: '25 kV primary → 110 V / 5 A isolated secondary',
      rating: '25 kV/110 V VT · 1000/5 A CT',
      qty: '2',
      role: 'Steps down high voltage and current safely with galvanic isolation for meters and relays.'
    },
    {
      id: 'mon_meter',
      label: 'Class 0.2S Energy Meter',
      sub: 'PQ & Load Analyzer',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: 'VT/CT → Modbus TCP / IEC 61850',
      rating: '110 V / 5 A secondary',
      qty: '4',
      role: 'Measures true V, I, PF, kW & kWh per feeder for OCTOPUS baseline vs. dynamic savings tracking.'
    },
    {
      id: 'det_axle',
      label: 'SIL-4 Axle Counter',
      sub: 'Rail Sensor + Signal',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: 'Opto-isolated read-only link → RTU',
      rating: 'Vital railway signalling grade',
      qty: '16',
      role: 'Provides vital read-only occupancy & clearance status so power is NEVER cut on an occupied/approaching track.'
    },
    {
      id: 'ctl_plc',
      label: 'PLC / SCADA RTU',
      sub: 'Substation Cabinet',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: 'DIN-rail I/O · Optical fiber ring',
      rating: 'EN 50155 · 24 V DC + UPS',
      qty: '1',
      role: 'Collects meters, breaker states & axle counts; forwards OCTOPUS requests strictly via SCADA interlocking.'
    },
    {
      id: 'ctl_ups',
      label: '24V PSU & Online UPS',
      sub: 'Auxiliary Backup',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: 'Aux AC → 24 V DC bus + battery bank',
      rating: '230 V AC in / 24 V DC out',
      qty: '1',
      role: 'Keeps PLC, RTU, fiber switch, and firewall online during power dips so visibility never drops.'
    },
    {
      id: 'com_sw',
      label: 'Fiber Ring Switch',
      sub: 'IEC 61850-3 Ethernet',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: 'Single-mode dual SFP fiber / RJ45',
      rating: '24 V DC DIN-rail industrial',
      qty: '2',
      role: 'Carries low-latency encrypted meter, occupancy, and breaker feedback between TSS, SSP & OCC.'
    },
    {
      id: 'com_fw',
      label: 'DMZ Firewall & Server',
      sub: 'OCTOPUS Edge Rack',
      status: 'PROPOSED',
      tier: '25kV Railway',
      pinout: 'HTTPS / WebSocket / IEC 60870-5-104',
      rating: 'IEC 62443 target · Rack IPC',
      qty: '1',
      role: 'Isolates vital OT railway SCADA from the analytics dashboard and hosts the OCTOPUS engine & historian DB.'
    }
  ];

  // Texture helpers (100% offline canvas textures)
  function makeCanvasTex(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function std(color, rough = 0.55, metal = 0.25, extra = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra));
  }

  function addBox(g, w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  }

  function addCyl(g, rt, rb, h, seg, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  }

  function buildPartMesh(id) {
    const g = new THREE.Group();
    const metal = std(0xb8c4d4, 0.3, 0.85);
    const darkMetal = std(0x334155, 0.4, 0.72);
    const gold = std(0xeab308, 0.28, 0.88);
    const copper = std(0xc87533, 0.32, 0.85);
    const pcbGreen = std(0x0f5132, 0.55, 0.12);
    const pcbBlue = std(0x13428c, 0.5, 0.15);
    const pcbDark = std(0x141b26, 0.55, 0.22);
    const pcbRed = std(0x7f1d1d, 0.52, 0.16);
    const ceramic = std(0x9a3412, 0.35, 0.12);
    const glowGreen = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const glowBlue = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const glowRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const glowAmber = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    switch (id) {
      case 'hw_esp32': {
        addBox(g, 1.55, 0.12, 2.85, pcbDark, 0, 0, 0);
        // RF metal shield
        addBox(g, 0.98, 0.26, 0.98, metal, 0, 0.19, -0.45);
        addBox(g, 0.92, 0.03, 0.36, std(0x1e293b, 0.5, 0.4), 0, 0.07, -1.16); // PCB antenna area
        // PCB gold meander antenna lines
        for (let i = -3; i <= 3; i += 2) {
          addBox(g, 0.06, 0.04, 0.28, gold, i * 0.1, 0.08, -1.15);
        }
        // Micro-USB port
        addBox(g, 0.46, 0.22, 0.36, metal, 0, 0.16, 1.38);
        // EN & BOOT buttons
        addBox(g, 0.18, 0.12, 0.18, darkMetal, -0.45, 0.12, 1.05);
        addBox(g, 0.18, 0.12, 0.18, darkMetal, 0.45, 0.12, 1.05);
        addBox(g, 0.09, 0.05, 0.09, metal, -0.45, 0.19, 1.05);
        addBox(g, 0.09, 0.05, 0.09, metal, 0.45, 0.19, 1.05);
        // CP2102 chip & regulator
        addBox(g, 0.36, 0.1, 0.36, std(0x090d14, 0.5, 0.2), 0, 0.1, 0.62);
        // 30-pin headers (15 each side)
        for (let i = 0; i < 15; i++) {
          const pz = -1.2 + i * 0.17;
          addBox(g, 0.12, 0.12, 0.12, std(0x0b0f17, 0.7, 0.1), -0.66, -0.1, pz);
          addBox(g, 0.12, 0.12, 0.12, std(0x0b0f17, 0.7, 0.1), 0.66, -0.1, pz);
          addCyl(g, 0.025, 0.025, 0.42, 6, gold, -0.66, -0.24, pz);
          addCyl(g, 0.025, 0.025, 0.42, 6, gold, 0.66, -0.24, pz);
        }
        // Status & power LEDs
        addBox(g, 0.1, 0.07, 0.07, glowRed, -0.24, 0.1, 0.92);
        const stLed = addBox(g, 0.1, 0.07, 0.07, glowBlue, 0.24, 0.1, 0.92);
        g.userData.pulseLed = stLed;
        g.rotation.set(0.35, -0.35, 0);
        break;
      }

      case 'hw_relay': {
        addBox(g, 3.0, 0.12, 1.85, pcbBlue, 0, -0.25, 0);
        const relayMat = std(0x1d4ed8, 0.35, 0.18);
        const ledArr = [];
        for (let i = 0; i < 4; i++) {
          const x = -1.05 + i * 0.7;
          // Blue cube relay
          addBox(g, 0.56, 0.64, 0.74, relayMat, x, 0.12, -0.24);
          // Optocoupler IC
          addBox(g, 0.26, 0.12, 0.22, std(0x0f172a, 0.6, 0.1), x, -0.13, 0.32);
          // Status LED (own material so animating doesn't tint other parts)
          const l = addBox(g, 0.09, 0.07, 0.09, new THREE.MeshBasicMaterial({ color: i < 2 ? 0x22c55e : 0x7f1d1d }), x, -0.15, 0.55);
          ledArr.push(l);
          // Green 3-pin screw terminal
          addBox(g, 0.62, 0.38, 0.36, std(0x15803d, 0.5, 0.15), x, -0.02, -0.82);
          for (let s = -1; s <= 1; s++) {
            addCyl(g, 0.06, 0.06, 0.08, 8, metal, x + s * 0.19, 0.18, -0.82);
          }
        }
        // Control header pins
        for (let p = 0; p < 6; p++) {
          addCyl(g, 0.03, 0.03, 0.42, 6, gold, -0.5 + p * 0.2, 0.0, 0.78);
        }
        g.userData.relayLeds = ledArr;
        g.rotation.set(0.32, 0.25, 0);
        break;
      }

      case 'hw_ina': {
        addBox(g, 1.8, 0.14, 1.6, std(0x4c1d95, 0.45, 0.2), 0, -0.05, 0);
        // R100 shunt resistor
        addBox(g, 0.56, 0.16, 0.32, std(0x111827, 0.5, 0.3), 0, 0.1, -0.3);
        addBox(g, 0.08, 0.17, 0.33, metal, -0.26, 0.1, -0.3);
        addBox(g, 0.08, 0.17, 0.33, metal, 0.26, 0.1, -0.3);
        // INA219 IC
        addBox(g, 0.34, 0.1, 0.34, std(0x0b0f17, 0.55, 0.2), 0, 0.08, 0.18);
        // A0 / A1 solder address jumpers
        addBox(g, 0.16, 0.05, 0.12, gold, -0.55, 0.04, 0.12);
        addBox(g, 0.16, 0.05, 0.12, gold, 0.55, 0.04, 0.12);
        // Green screw terminal (Vin+, Vin-)
        addBox(g, 0.85, 0.5, 0.45, std(0x15803d, 0.45, 0.15), 0, 0.24, -0.78);
        addCyl(g, 0.09, 0.09, 0.1, 10, metal, -0.2, 0.5, -0.78);
        addCyl(g, 0.09, 0.09, 0.1, 10, metal, 0.2, 0.5, -0.78);
        // 6-pin I2C header
        for (let i = 0; i < 6; i++) {
          addCyl(g, 0.032, 0.032, 0.45, 6, gold, -0.625 + i * 0.25, -0.25, 0.65);
        }
        // Floating companion mini chip hint (shows ×4 set)
        const clone = addBox(g, 0.9, 0.08, 0.8, std(0x4c1d95, 0.5, 0.2), 0.72, -0.45, -0.55);
        clone.rotation.set(0.15, 0.3, -0.1);
        g.rotation.set(0.35, -0.3, 0);
        break;
      }

      case 'hw_hall': {
        // PCB carrier
        addBox(g, 1.05, 0.1, 2.0, pcbBlue, 0, 0, 0.15);
        // A3144 TO-92 black sensor head extending forward
        addCyl(g, 0.02, 0.02, 0.65, 6, metal, -0.16, 0.02, -0.95, Math.PI / 2);
        addCyl(g, 0.02, 0.02, 0.65, 6, metal, 0, 0.02, -0.95, Math.PI / 2);
        addCyl(g, 0.02, 0.02, 0.65, 6, metal, 0.16, 0.02, -0.95, Math.PI / 2);
        addBox(g, 0.48, 0.32, 0.42, std(0x0f172a, 0.5, 0.25), 0, 0.04, -1.25);
        // Blue potentiometer
        addBox(g, 0.42, 0.32, 0.42, std(0x2563eb, 0.4, 0.15), 0, 0.2, 0.05);
        addCyl(g, 0.12, 0.12, 0.08, 10, gold, 0, 0.38, 0.05);
        // Comparator IC & LED
        addBox(g, 0.28, 0.1, 0.28, std(0x111827, 0.55, 0.2), 0, 0.1, 0.62);
        const hLed = addBox(g, 0.1, 0.08, 0.1, glowBlue, -0.32, 0.1, 0.72);
        // 3 header pins
        for (let i = -1; i <= 1; i++) {
          addCyl(g, 0.03, 0.03, 0.52, 6, gold, i * 0.22, 0, 1.32, Math.PI / 2);
        }
        // Floating neodymium magnet hovering near sensor head
        const mag = addCyl(g, 0.26, 0.26, 0.16, 18, std(0xdbeafe, 0.2, 0.92), 0, 0.85, -1.25);
        g.userData.magnet = mag;
        g.userData.pulseLed = hLed;
        g.rotation.set(0.28, 0.38, 0);
        break;
      }

      case 'hw_rfid': {
        const tex = makeCanvasTex(256, 320, (ctx, w, h) => {
          ctx.fillStyle = '#12408a';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#93c5fd';
          ctx.lineWidth = 4;
          for (let k = 0; k < 4; k++) {
            const p = 18 + k * 14;
            ctx.strokeRect(p, 18 + k * 10, w - p * 2, 160 - k * 20);
          }
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('RFID-RC522', w / 2, 232);
          ctx.fillStyle = '#facc15';
          ctx.font = 'bold 14px monospace';
          ctx.fillText('13.56 MHz · SPI', w / 2, 258);
        });
        const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.2 });
        const backTex = makeCanvasTex(256, 320, (ctx, w, h) => {
          ctx.fillStyle = '#0f326b';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#60a5fa';
          ctx.lineWidth = 2;
          for (let y = 40; y < 220; y += 26) {
            ctx.beginPath(); ctx.moveTo(28, y); ctx.lineTo(w - 28, y); ctx.stroke();
          }
          ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
          ctx.fillText('MFRC522 · 3.3V', w / 2, 260);
          ctx.fillStyle = '#eab308';
          for (let i = 0; i < 8; i++) ctx.fillRect(34 + i * 24, 282, 12, 12);
        });
        const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.48, metalness: 0.2 });
        addBox(g, 2.0, 2.6, 0.14, [pcbBlue, pcbBlue, pcbBlue, pcbBlue, faceMat, backMat], 0, 0, 0);
        // Crystal oscillator & IC
        addCyl(g, 0.12, 0.12, 0.24, 10, metal, 0.45, -0.4, 0.15, Math.PI / 2);
        // 8-pin SPI header at bottom
        for (let i = 0; i < 8; i++) {
          addCyl(g, 0.03, 0.03, 0.46, 6, gold, -0.7 + i * 0.2, -1.15, 0.26, Math.PI / 2);
        }
        // Floating white RFID card
        const cardTex = makeCanvasTex(192, 128, (ctx, w, h) => {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#1d4ed8';
          ctx.fillRect(0, 0, w, 28);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 15px sans-serif';
          ctx.fillText('EXPRESS TAG', 14, 19);
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 14px monospace';
          ctx.fillText('UID: A1 B2 C4', 14, 68);
          ctx.fillStyle = '#16a34a';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText('2-ZONE AHEAD', 14, 98);
        });
        const card = addBox(g, 1.3, 0.85, 0.06, new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.35, metalness: 0.1 }), 0.72, 0.45, 0.72, -0.1, -0.35, 0.12);
        g.userData.rfidCard = card;
        g.rotation.set(-0.08, -0.22, 0);
        break;
      }

      case 'hw_oled': {
        const oledBackTex = makeCanvasTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#0f326b'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center';
          ctx.fillText('SSD1306 I2C', w / 2, 86);
          ctx.fillStyle = '#4ade80'; ctx.font = 'bold 16px monospace';
          ctx.fillText('ADDR: 0x3C', w / 2, 118);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 14px monospace';
          ctx.fillText('GND · VCC · SCL · SDA', w / 2, 154);
          ctx.fillStyle = '#111827'; ctx.fillRect(58, 178, 140, 34);
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.strokeRect(58, 178, 140, 34);
        });
        const oledBackMat = new THREE.MeshStandardMaterial({ map: oledBackTex, roughness: 0.45, metalness: 0.2 });
        addBox(g, 2.2, 2.05, 0.14, [pcbBlue, pcbBlue, pcbBlue, pcbBlue, pcbBlue, oledBackMat], 0, 0, 0);
        const scrTex = makeCanvasTex(256, 128, (ctx, w, h) => {
          ctx.fillStyle = '#020617';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#facc15';
          ctx.font = 'bold 18px monospace';
          ctx.fillText('OCTOPUS RAIL [12V]', 14, 22);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(8, 28, w - 16, 2);
          ctx.font = 'bold 15px monospace';
          ctx.fillText('Z1: ON    540mA N=1', 12, 52);
          ctx.fillText('Z2: PRE   150mA N=0', 12, 72);
          ctx.fillText('Z3: OFF     0mA N=0', 12, 92);
          ctx.fillStyle = '#4ade80';
          ctx.fillText('MODE: AUTO ACTIVE', 12, 118);
        });
        addBox(g, 1.95, 1.32, 0.09, new THREE.MeshBasicMaterial({ map: scrTex }), 0, 0.12, 0.11);
        // 4 corner mounting holes / standoffs
        [[-0.92, -0.82], [0.92, -0.82], [-0.92, 0.82], [0.92, 0.82]].forEach(([cx, cy]) => {
          addCyl(g, 0.08, 0.08, 0.2, 10, gold, cx, cy, 0.02, Math.PI / 2);
        });
        // 4-pin I2C header (VCC, GND, SCL, SDA)
        for (let i = 0; i < 4; i++) {
          addCyl(g, 0.032, 0.032, 0.44, 6, gold, -0.36 + i * 0.24, 0.9, 0.24, Math.PI / 2);
        }
        g.rotation.set(-0.08, 0.24, 0);
        break;
      }

      case 'hw_estop': {
        // Mini yellow/steel safety switch box
        addBox(g, 2.4, 1.15, 1.45, std(0x1e293b, 0.5, 0.4), 0, -0.45, 0);
        // Yellow collar + big red NC mushroom button
        addCyl(g, 0.62, 0.62, 0.22, 20, std(0xeab308, 0.35, 0.1), -0.5, 0.22, 0);
        addCyl(g, 0.3, 0.3, 0.34, 16, darkMetal, -0.5, 0.45, 0);
        addCyl(g, 0.56, 0.5, 0.32, 24, std(0xdc2626, 0.3, 0.12), -0.5, 0.72, 0);
        // Toggle Fault Switch beside it
        addCyl(g, 0.26, 0.28, 0.2, 16, metal, 0.65, 0.2, 0);
        const bat = addCyl(g, 0.08, 0.055, 0.62, 10, metal, 0.65, 0.52, 0, 0, 0, -0.32);
        addBox(g, 0.45, 0.16, 0.06, glowRed, 0.65, 0.13, 0.73);
        g.userData.toggleBat = bat;
        g.rotation.set(0.28, -0.25, 0);
        break;
      }

      case 'hw_led': {
        // 5mm green LED dome
        addCyl(g, 0.38, 0.38, 0.68, 18, std(0x22c55e, 0.2, 0.1, { emissive: 0x16a34a, emissiveIntensity: 0.9 }), -0.68, 0.35, 0);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 12), std(0x4ade80, 0.18, 0.05, { emissive: 0x22c55e, emissiveIntensity: 1.0 }));
        dome.position.set(-0.68, 0.69, 0);
        g.add(dome);
        addCyl(g, 0.43, 0.43, 0.1, 18, std(0x16a34a, 0.3, 0.1), -0.68, 0.02, 0);
        // LED legs (anode longer)
        addCyl(g, 0.032, 0.032, 1.05, 6, metal, -0.56, -0.5, 0);
        addCyl(g, 0.032, 0.032, 0.85, 6, metal, -0.8, -0.4, 0);
        // Active Buzzer cylinder
        addCyl(g, 0.62, 0.62, 0.9, 24, std(0x0f172a, 0.4, 0.2), 0.7, 0.25, 0);
        addCyl(g, 0.16, 0.16, 0.06, 14, gold, 0.7, 0.71, 0);
        addCyl(g, 0.035, 0.035, 0.55, 6, metal, 0.52, -0.45, 0);
        addCyl(g, 0.035, 0.035, 0.45, 6, metal, 0.88, -0.4, 0);
        g.userData.pulseLed = dome;
        g.rotation.set(0.22, -0.25, 0);
        break;
      }

      case 'hw_psu': {
        // 12V Metal SMPS cage
        addBox(g, 1.75, 1.15, 2.25, std(0x94a3b8, 0.35, 0.82), -0.45, 0.05, 0);
        // Vent slots
        for (let i = -3; i <= 3; i++) {
          addBox(g, 1.5, 0.06, 0.12, darkMetal, -0.45, 0.63, i * 0.24);
        }
        // Screw terminal strip
        addBox(g, 1.55, 0.32, 0.36, std(0x0f172a, 0.55, 0.2), -0.45, -0.32, 1.12);
        for (let i = -2; i <= 2; i++) addCyl(g, 0.07, 0.07, 0.08, 8, gold, -0.45 + i * 0.28, -0.14, 1.12);
        // LM2596 5V Buck Converter floating right beside SMPS
        addBox(g, 0.85, 0.1, 1.35, pcbBlue, 1.05, -0.05, 0.2);
        addBox(g, 0.42, 0.3, 0.42, darkMetal, 1.05, 0.15, 0.0); // Inductor
        addCyl(g, 0.16, 0.16, 0.36, 12, metal, 1.05, 0.18, 0.58); // Cap
        addCyl(g, 0.16, 0.16, 0.36, 12, metal, 1.05, 0.18, -0.36); // Cap
        addBox(g, 0.26, 0.22, 0.16, std(0x2563eb, 0.4, 0.1), 1.3, 0.12, 0.22); // Trimpot
        g.rotation.set(0.28, -0.32, 0);
        break;
      }

      case 'pwr_grid': {
        // Galvanized 132 kV Lattice Tower
        [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].forEach(([x, z]) => {
          const rx = z > 0 ? -0.14 : 0.14;
          const rz = x > 0 ? 0.14 : -0.14;
          addBox(g, 0.1, 3.6, 0.1, metal, x * 0.68, 0.0, z * 0.68, rx, 0, rz);
        });
        [-1.3, -0.5, 0.3, 1.05].forEach((hy, idx) => {
          const s = 1.45 - idx * 0.26;
          addBox(g, s, 0.09, s, metal, 0, hy, 0);
        });
        // Crossarms + hanging insulator strings
        addBox(g, 3.1, 0.12, 0.16, metal, 0, 0.85, 0);
        addBox(g, 2.3, 0.11, 0.14, metal, 0, 1.45, 0);
        [-1.4, 1.4].forEach(ix => addCyl(g, 0.09, 0.09, 0.45, 8, ceramic, ix, 0.56, 0));
        [-1.0, 1.0].forEach(ix => addCyl(g, 0.08, 0.08, 0.38, 8, ceramic, ix, 1.2, 0));
        addBox(g, 0.08, 0.6, 0.08, metal, 0, 1.9, 0);
        g.rotation.set(0.12, 0.35, 0);
        break;
      }

      case 'pwr_tx': {
        // Oil tank
        addBox(g, 2.1, 1.45, 1.45, std(0x475569, 0.42, 0.68), 0, -0.15, 0);
        // Cooling radiator fins
        for (let x = -0.88; x <= 0.89; x += 0.28) {
          addBox(g, 0.07, 1.18, 1.88, std(0x64748b, 0.42, 0.68), x, -0.18, 0);
        }
        // Conservator drum on top
        addCyl(g, 0.28, 0.28, 1.65, 16, std(0x1d4ed8, 0.35, 0.5), -0.1, 0.96, 0.25, 0, 0, Math.PI / 2);
        // HV porcelain bushings
        [-0.55, 0, 0.55].forEach(bx => {
          addCyl(g, 0.07, 0.12, 0.85, 10, ceramic, bx, 0.96, -0.35);
          addCyl(g, 0.13, 0.13, 0.06, 10, ceramic, bx, 0.88, -0.35);
          addCyl(g, 0.12, 0.12, 0.06, 10, ceramic, bx, 1.08, -0.35);
        });
        // Base skids
        addBox(g, 2.3, 0.14, 0.22, darkMetal, 0, -0.94, -0.5);
        addBox(g, 2.3, 0.14, 0.22, darkMetal, 0, -0.94, 0.5);
        g.rotation.set(0.22, -0.38, 0);
        break;
      }

      case 'pwr_vcb': {
        // Steel kiosk frame
        addBox(g, 1.6, 1.0, 1.2, std(0x334155, 0.45, 0.6), 0, -0.85, 0);
        addBox(g, 0.18, 0.9, 0.18, darkMetal, -0.68, -0.1, 0);
        addBox(g, 0.18, 0.9, 0.18, darkMetal, 0.68, -0.1, 0);
        // Two ribbed porcelain HV columns + horizontal vacuum interrupter
        [-0.5, 0.5].forEach(cx => {
          addCyl(g, 0.16, 0.22, 1.35, 12, ceramic, cx, 0.25, 0);
          for (let r = -0.3; r <= 0.65; r += 0.24) {
            addCyl(g, 0.25, 0.25, 0.06, 12, ceramic, cx, r, 0);
          }
        });
        addCyl(g, 0.19, 0.19, 1.28, 16, metal, 0, 1.05, 0, 0, 0, Math.PI / 2);
        addBox(g, 0.3, 0.15, 0.15, glowGreen, 0, -0.65, 0.62);
        g.rotation.set(0.18, 0.32, 0);
        break;
      }

      case 'ctl_prot': {
        const tex = makeCanvasTex(256, 160, (ctx, w, h) => {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 4;
          ctx.strokeRect(4, 4, w - 8, h - 8);
          ctx.fillStyle = '#064e3b';
          ctx.fillRect(18, 22, 130, 56);
          ctx.fillStyle = '#86efac';
          ctx.font = 'bold 14px monospace';
          ctx.fillText('ANSI 50/51/21', 24, 44);
          ctx.fillText('TRIP: HEALTHY', 24, 66);
          ctx.fillStyle = '#94a3b8';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText('DIFF 87T · VETO OK', 18, 118);
        });
        const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.25 });
        const rearTex = makeCanvasTex(256, 160, (ctx, w, h) => {
          ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#0f172a';
          for (let x = 20; x < 236; x += 28) ctx.fillRect(x, 20, 18, 120);
          ctx.fillStyle = '#22c55e';
          for (let x = 24; x < 236; x += 28) ctx.fillRect(x, 124, 10, 10);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 12px monospace';
          ctx.fillText('CT/VT · TRIP COIL · SCADA', 22, 14);
        });
        const rear = new THREE.MeshStandardMaterial({ map: rearTex, roughness: 0.45, metalness: 0.35 });
        addBox(g, 2.35, 1.45, 1.25, [darkMetal, darkMetal, darkMetal, darkMetal, face, rear], 0, 0, 0);
        // LED column on right face
        [glowGreen, glowGreen, glowAmber, glowRed].forEach((m, i) => {
          addBox(g, 0.1, 0.08, 0.06, m, 0.85, 0.42 - i * 0.24, 0.64);
        });
        // Rack ears
        addBox(g, 0.16, 1.55, 0.08, metal, -1.24, 0, 0.6);
        addBox(g, 0.16, 1.55, 0.08, metal, 1.24, 0, 0.6);
        g.rotation.set(0.15, -0.28, 0);
        break;
      }

      case 'mon_vtct': {
        // Junction base box
        addBox(g, 1.7, 0.55, 1.1, darkMetal, 0, -0.95, 0);
        // CT ribbed column + top ring head
        addCyl(g, 0.18, 0.24, 1.65, 14, ceramic, -0.45, 0.12, 0);
        for (let y = -0.4; y <= 0.7; y += 0.26) addCyl(g, 0.28, 0.28, 0.06, 14, ceramic, -0.45, y, 0);
        addBox(g, 0.62, 0.52, 0.48, metal, -0.45, 1.1, 0);
        // VT column + oil head
        addCyl(g, 0.14, 0.19, 1.55, 14, ceramic, 0.48, 0.08, 0);
        for (let y = -0.4; y <= 0.65; y += 0.26) addCyl(g, 0.24, 0.24, 0.05, 14, ceramic, 0.48, y, 0);
        addCyl(g, 0.24, 0.24, 0.34, 14, metal, 0.48, 0.98, 0);
        g.rotation.set(0.16, 0.28, 0);
        break;
      }

      case 'mon_meter': {
        const tex = makeCanvasTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#09111f';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = 6;
          ctx.strokeRect(8, 8, w - 16, h - 16);
          ctx.fillStyle = '#93c5fd';
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('CLASS 0.2S METER', w / 2, 42);
          ctx.fillStyle = '#020617';
          ctx.fillRect(22, 58, w - 44, 118);
          ctx.textAlign = 'left';
          ctx.fillStyle = '#4ade80';
          ctx.font = 'bold 24px monospace';
          ctx.fillText('25.00 kV', 34, 92);
          ctx.fillStyle = '#facc15';
          ctx.fillText(' 142.8 A', 34, 126);
          ctx.fillStyle = '#38bdf8';
          ctx.fillText('PF  0.94', 34, 160);
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 14px monospace';
          ctx.fillText('MODBUS · IEC 61850', 46, 212);
        });
        const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, metalness: 0.2 });
        const mRearTex = makeCanvasTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#15803d'; ctx.fillRect(26, 140, 204, 78);
          ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
          ctx.fillText('TERMINAL BLOCK', w / 2, 124);
          ctx.fillStyle = '#eab308';
          for (let i = 0; i < 6; i++) ctx.fillRect(42 + i * 32, 162, 18, 28);
          ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 14px monospace';
          ctx.fillText('VT / CT / RS485 / ETH', w / 2, 70);
        });
        const mRear = new THREE.MeshStandardMaterial({ map: mRearTex, roughness: 0.45, metalness: 0.3 });
        addBox(g, 1.9, 1.9, 0.95, [darkMetal, darkMetal, darkMetal, darkMetal, face, mRear], 0, 0, 0);
        g.rotation.set(0.14, -0.22, 0);
        break;
      }

      case 'det_axle': {
        // Short rail section + sleepers
        addBox(g, 2.75, 0.14, 1.35, std(0x3f3f46, 0.78, 0.15), 0, -0.82, 0);
        [-0.45, 0.45].forEach(z => addBox(g, 2.75, 0.22, 0.12, metal, 0, -0.64, z));
        // Twin axle counter heads clamped to rail
        [-0.25, 0.25].forEach(x => addBox(g, 0.28, 0.34, 0.36, std(0xeab308, 0.4, 0.2), x, -0.56, 0.66));
        // 3-aspect trackside colour-light signal mast
        addCyl(g, 0.08, 0.1, 2.15, 10, metal, 0.85, 0.25, -0.35);
        addBox(g, 0.56, 1.15, 0.38, std(0x0f172a, 0.45, 0.3), 0.85, 1.0, -0.25);
        addCyl(g, 0.13, 0.13, 0.08, 12, glowRed, 0.85, 1.32, -0.05, Math.PI / 2);
        addCyl(g, 0.13, 0.13, 0.08, 12, glowAmber, 0.85, 1.0, -0.05, Math.PI / 2);
        addCyl(g, 0.13, 0.13, 0.08, 12, glowGreen, 0.85, 0.68, -0.05, Math.PI / 2);
        g.rotation.set(0.14, -0.26, 0);
        break;
      }

      case 'ctl_plc': {
        // Grey industrial control cabinet + rear ventilation panel
        addBox(g, 1.85, 2.5, 1.05, std(0x475569, 0.42, 0.5), 0, 0, -0.1);
        for (let vy = -0.6; vy <= 0.6; vy += 0.25) {
          addBox(g, 1.15, 0.08, 0.06, darkMetal, 0, vy, -0.64);
        }
        addBox(g, 1.55, 2.15, 0.12, std(0x0f172a, 0.6, 0.3), 0, 0, 0.42);
        // DIN rails & PLC / RTU modules
        [0.52, -0.28].forEach((ry, ri) => {
          addBox(g, 1.38, 0.12, 0.08, metal, 0, ry, 0.48);
          for (let i = 0; i < 4; i++) {
            const col = i === 0 ? 0x1d4ed8 : (ri === 0 ? 0x0f766e : 0x334155);
            addBox(g, 0.28, 0.58, 0.24, std(col, 0.4, 0.25), -0.48 + i * 0.32, ry, 0.56);
            addBox(g, 0.07, 0.06, 0.05, i % 2 === 0 ? glowGreen : glowBlue, -0.48 + i * 0.32, ry + 0.18, 0.69);
          }
        });
        // Cable duct at bottom
        addBox(g, 1.38, 0.22, 0.16, std(0x1e293b, 0.5, 0.2), 0, -0.82, 0.52);
        g.rotation.set(0.1, -0.32, 0);
        break;
      }

      case 'ctl_ups': {
        // Online UPS rack block + battery bar
        addBox(g, 2.25, 1.5, 1.45, std(0x1e293b, 0.42, 0.55), 0, -0.15, 0);
        for (let b = 0; b < 5; b++) {
          addBox(g, 0.24, 0.22, 0.06, b < 4 ? glowGreen : glowAmber, -0.78 + b * 0.3, 0.2, 0.74);
        }
        addBox(g, 0.8, 0.62, 0.05, std(0x0f172a, 0.4, 0.3), 0.58, -0.15, 0.73);
        // 24V DIN PSU on top
        addBox(g, 0.85, 0.68, 0.72, std(0x64748b, 0.38, 0.7), -0.55, 0.94, 0);
        addBox(g, 0.12, 0.1, 0.05, glowGreen, -0.55, 1.05, 0.37);
        g.rotation.set(0.18, -0.3, 0);
        break;
      }

      case 'com_sw': {
        // Rugged industrial DIN Ethernet switch
        addBox(g, 1.35, 1.95, 1.45, std(0x1e3a5f, 0.4, 0.62), 0, 0, 0);
        // RJ45 ports
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 2; c++) {
            addBox(g, 0.34, 0.28, 0.12, std(0x090d14, 0.5, 0.2), -0.24 + c * 0.48, 0.45 - r * 0.4, 0.72);
            addBox(g, 0.07, 0.05, 0.04, glowGreen, -0.34 + c * 0.48, 0.62 - r * 0.4, 0.75);
          }
        }
        // Dual SFP fiber cages (cyan glow!)
        [-0.24, 0.24].forEach(x => {
          addBox(g, 0.3, 0.3, 0.25, metal, x, -0.68, 0.76);
          addBox(g, 0.14, 0.12, 0.06, glowBlue, x, -0.68, 0.9);
        });
        // Cooling fins on sides
        for (let i = -3; i <= 3; i++) addBox(g, 1.5, 0.08, 1.15, darkMetal, 0, i * 0.24, -0.05);
        g.rotation.set(0.16, 0.32, 0);
        break;
      }

      case 'com_fw': {
        // 1U DMZ Firewall (amber accent) on top of 2U OCTOPUS Edge Server
        addBox(g, 2.55, 0.52, 1.65, std(0x312e81, 0.4, 0.5), 0, 0.65, 0);
        addBox(g, 2.38, 0.08, 0.06, glowAmber, 0, 0.65, 0.84);
        addBox(g, 2.55, 1.05, 1.65, std(0x0f172a, 0.42, 0.58), 0, -0.28, 0);
        // Server drive bays & glowing blue LEDs
        for (let i = 0; i < 4; i++) {
          addBox(g, 0.48, 0.66, 0.06, darkMetal, -0.82 + i * 0.55, -0.32, 0.84);
          addBox(g, 0.08, 0.06, 0.04, glowBlue, -0.82 + i * 0.55, -0.08, 0.87);
        }
        // Server rear power/fan ports
        addBox(g, 0.55, 0.42, 0.06, glowGreen, -0.78, -0.32, -0.84);
        addCyl(g, 0.28, 0.28, 0.08, 16, metal, 0.2, -0.28, -0.84, Math.PI / 2);
        addCyl(g, 0.22, 0.22, 0.08, 16, metal, 0.85, -0.28, -0.84, Math.PI / 2);
        addBox(g, 0.1, 0.1, 0.04, glowGreen, 1.12, 0.65, 0.85);
        g.rotation.set(0.18, -0.32, 0);
        break;
      }

      default:
        addBox(g, 1.4, 1.4, 1.4, pcbBlue, 0, 0, 0);
    }
    return g;
  }

  class PartsShowcase3D {
    constructor(container, labelsLayer, opts = {}) {
      this.container = container;
      this.labelsLayer = labelsLayer;
      this.opts = opts;
      this.filter = 'all';
      this.autoSpinParts = true;
      this.autoOrbitCam = false;
      this.selectedId = null;
      this.partEntries = [];
      this.labelEls = {};
      this.animId = null;
      this.disposed = false;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x050b16);

      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 600;
      this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 200);
      this.overviewPos = new THREE.Vector3(0, 2.0, 32.5);
      this.overviewTarget = new THREE.Vector3(0, -0.4, 0);
      this.camera.position.copy(this.overviewPos);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      container.innerHTML = '';
      container.appendChild(this.renderer.domElement);

      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.07;
      this.controls.minDistance = 2.6;
      this.controls.maxDistance = 68;
      // Full 360° free rotation above, below, front, and back!
      this.controls.minPolarAngle = 0.01;
      this.controls.maxPolarAngle = Math.PI - 0.01;
      this.controls.target.copy(this.overviewTarget);
      this.controls.addEventListener('start', () => {
        this.camLerp = null;
        if (this.autoOrbitCam) {
          this.autoOrbitCam = false;
          if (this.opts.onOrbitStop) this.opts.onOrbitStop();
        }
      });

      this.setupLights();
      this.buildStarField();
      this.buildParts();
      this.layoutParts();

      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();
      this.downPos = { x: 0, y: 0 };
      this.renderer.domElement.addEventListener('pointerdown', (e) => {
        this.downPos = { x: e.clientX, y: e.clientY };
      });
      this.renderer.domElement.addEventListener('pointerup', (e) => {
        const dist = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
        if (dist < 6) this.handlePick(e);
      });

      window.addEventListener('resize', () => this.onResize());
      this.clock = new THREE.Clock();
      this.camLerp = null;
      this.animate();
    }

    setupLights() {
      this.scene.add(new THREE.HemisphereLight(0xeef6ff, 0x334155, 1.25));
      const key = new THREE.DirectionalLight(0xffffff, 1.3);
      key.position.set(16, 22, 26);
      this.scene.add(key);

      const fill = new THREE.DirectionalLight(0xbfdbfe, 0.85);
      fill.position.set(-18, 10, -24);
      this.scene.add(fill);

      const rim = new THREE.DirectionalLight(0x38bdf8, 0.72);
      rim.position.set(0, -18, 16);
      this.scene.add(rim);
    }

    buildStarField() {
      // Subtle floating depth particles so 360° orbit always feels spatially grounded
      const count = 240;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 90;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 60;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 80 - 6;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x3b82f6, size: 0.14, transparent: true, opacity: 0.32 }));
      this.scene.add(pts);
    }

    buildParts() {
      this.labelsLayer.innerHTML = '';
      PARTS_META.forEach((meta, idx) => {
        const holder = new THREE.Group();
        const meshGroup = buildPartMesh(meta.id);
        holder.add(meshGroup);

        // Subtle glowing ring halo beneath each floating component (transparent so bottom view stays clear!)
        const ringColor = meta.status === 'EXISTING' ? 0x22c55e : 0x3b82f6;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.18, 1.3, 36),
          new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -1.35;
        holder.add(ring);

        holder.userData = { partId: meta.id };
        holder.traverse(obj => {
          if (obj.isMesh) obj.userData.partId = meta.id;
        });

        this.scene.add(holder);

        const el = document.createElement('div');
        el.className = 'part-label ' + (meta.status === 'EXISTING' ? 'pl-existing' : 'pl-proposed');
        el.innerHTML = `<div class="pl-name">${meta.label}</div><div class="pl-sub">${meta.sub}</div>`;
        el.addEventListener('click', () => this.focusPart(meta.id));
        this.labelsLayer.appendChild(el);
        this.labelEls[meta.id] = el;

        this.partEntries.push({
          meta,
          holder,
          meshGroup,
          ring,
          basePos: new THREE.Vector3(),
          phase: idx * 0.55
        });
      });
    }

    layoutParts() {
      const visible = this.partEntries.filter(e => this.filter === 'all' || e.meta.status === this.filter);
      const hidden = this.partEntries.filter(e => !(this.filter === 'all' || e.meta.status === this.filter));
      hidden.forEach(e => {
        e.holder.visible = false;
        this.labelEls[e.meta.id].style.display = 'none';
      });

      const cols = this.filter === 'all' ? 5 : (visible.length <= 9 ? 3 : 4);
      const rows = Math.ceil(visible.length / cols);
      const gapX = this.filter === 'all' ? 6.2 : 6.6;
      const gapY = this.filter === 'all' ? 5.1 : 5.4;

      visible.forEach((e, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const colsInRow = (r === rows - 1 && visible.length % cols !== 0) ? (visible.length % cols) : cols;
        const x = (c - (colsInRow - 1) / 2) * gapX;
        const y = ((rows - 1) / 2 - r) * gapY + 0.15;
        e.basePos.set(x, y, 0);
        e.holder.position.copy(e.basePos);
        e.holder.visible = true;
        this.labelEls[e.meta.id].style.display = '';
      });

      const dist = this.filter === 'all' ? 33.5 : (rows >= 3 ? 25.5 : 22.0);
      this.overviewPos.set(0, 1.2, dist);
      this.overviewTarget.set(0, 0, 0);
    }

    setFilter(f) {
      this.filter = f;
      this.selectedId = null;
      this.layoutParts();
      this.resetView();
      if (this.opts.onSelect) this.opts.onSelect(null);
    }

    resetView() {
      this.selectedId = null;
      this.camLerp = {
        pos: this.overviewPos.clone(),
        target: this.overviewTarget.clone()
      };
      this.labelEls && Object.values(this.labelEls).forEach(el => el.classList.remove('active'));
      if (this.opts.onSelect) this.opts.onSelect(null);
    }

    focusPart(partId) {
      const entry = this.partEntries.find(e => e.meta.id === partId);
      if (!entry || !entry.holder.visible) return;
      this.selectedId = partId;
      Object.entries(this.labelEls).forEach(([id, el]) => el.classList.toggle('active', id === partId));
      const t = entry.basePos.clone();
      this.camLerp = {
        pos: new THREE.Vector3(t.x + 1.8, t.y + 1.1, t.z + 6.4),
        target: t
      };
      if (this.opts.onSelect) this.opts.onSelect(entry.meta);
    }

    handlePick(e) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const visibleGroups = this.partEntries.filter(p => p.holder.visible).map(p => p.holder);
      const hits = this.raycaster.intersectObjects(visibleGroups, true);
      if (hits.length > 0 && hits[0].object.userData.partId) {
        this.focusPart(hits[0].object.userData.partId);
      }
    }

    onResize() {
      if (!this.container) return;
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (!w || !h) return;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    projectLabels() {
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (!w || !h) return;
      const v = new THREE.Vector3();
      this.partEntries.forEach(e => {
        const el = this.labelEls[e.meta.id];
        if (!e.holder.visible) {
          el.style.display = 'none';
          return;
        }
        v.copy(e.holder.position);
        v.y -= 1.62; // Place cleanly right underneath each floating component!
        v.project(this.camera);
        if (v.z > 1 || v.z < -1) {
          el.style.display = 'none';
          return;
        }
        const sx = (v.x * 0.5 + 0.5) * w;
        const sy = (-v.y * 0.5 + 0.5) * h;
        if (sx < -80 || sx > w + 80 || sy < -40 || sy > h + 40) {
          el.style.display = 'none';
          return;
        }
        el.style.display = '';
        el.style.left = sx.toFixed(1) + 'px';
        el.style.top = sy.toFixed(1) + 'px';
      });
    }

    animate() {
      if (this.disposed) return;
      this.animId = requestAnimationFrame(() => this.animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;

      // Subtle individual floating hover + optional 360° self-spin
      this.partEntries.forEach(e => {
        if (!e.holder.visible) return;
        e.holder.position.y = e.basePos.y + Math.sin(t * 1.4 + e.phase) * 0.14;
        if (this.autoSpinParts) {
          e.meshGroup.rotation.y += dt * 0.48;
        }
        if (e.meshGroup.userData.pulseLed) {
          const s = 0.85 + 0.25 * Math.sin(t * 5 + e.phase);
          e.meshGroup.userData.pulseLed.scale.setScalar(s);
        }
        if (e.meshGroup.userData.magnet) {
          e.meshGroup.userData.magnet.position.y = 0.78 + Math.sin(t * 2.8) * 0.16;
        }
        if (e.meshGroup.userData.rfidCard) {
          e.meshGroup.userData.rfidCard.position.z = 0.68 + Math.sin(t * 2.0) * 0.18;
        }
        if (e.meshGroup.userData.relayLeds) {
          const activeIdx = Math.floor(t * 0.7) % 4;
          e.meshGroup.userData.relayLeds.forEach((l, li) => {
            l.material.color.setHex(li === activeIdx || li === (activeIdx + 1) % 4 ? 0x22c55e : 0x7f1d1d);
          });
        }
        e.ring.material.opacity = this.selectedId === e.meta.id ? 0.9 : 0.36;
      });

      if (this.autoOrbitCam) {
        const offset = this.camera.position.clone().sub(this.controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.32);
        this.camera.position.copy(this.controls.target).add(offset);
      }

      if (this.camLerp) {
        this.camera.position.lerp(this.camLerp.pos, Math.min(1, dt * 6.0));
        this.controls.target.lerp(this.camLerp.target, Math.min(1, dt * 6.0));
        if (this.camera.position.distanceTo(this.camLerp.pos) < 0.08 && this.controls.target.distanceTo(this.camLerp.target) < 0.08) {
          this.camLerp = null;
        }
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.projectLabels();
    }
  }

  window.OCTOPUS_PARTS_META = PARTS_META;
  window.OctopusPartsShowcase3D = PartsShowcase3D;
})();

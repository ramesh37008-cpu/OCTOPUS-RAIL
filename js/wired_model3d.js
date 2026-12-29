// OCTOPUS RAIL — Live Wired 3D Working Hardware Model (v6 — Industrial TSS-01 Edition)
// Replaces the old breadboard deck with the exact realistic industrial railway traction
// substation equipment from TSS-01 (Transformer, 4× 25kV VCBs, Protection Relay Panel,
// Class 0.2S 3-Phase Digital Energy Meter, Industrial PLC/RTU, Yellow E-Stop Pedestal,
// brushed copper busbars & routed armored cables), wired live to the 4-zone test track!
// Preserves all existing controls: Detach/Explode, Guided 5-Step Tour, Trace Wire,
// RFID Express/Freight, Fault Fail-Safe, 5s momentum E-Stop, Camera presets & Follow Train.
(function () {
  function std(color, rough = 0.45, metal = 0.55, extra = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra));
  }
  function makeTex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (rx > 1 || ry > 1) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }
  function addBox(g, w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    g.add(m);
    return m;
  }
  function addCyl(g, rt, rb, h, seg, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = true) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    g.add(m);
    return m;
  }

  // Oval 4-zone track geometry on rear deck
  const HS = 5.5;
  const TR_R = 3.15;
  const TR_CZ = -2.1;
  const STRAIGHT_LEN = HS * 2;
  const ARC_LEN = Math.PI * TR_R;
  const TOTAL_LEN = 2 * STRAIGHT_LEN + 2 * ARC_LEN;

  function sampleOval(s) {
    let d = ((s % TOTAL_LEN) + TOTAL_LEN) % TOTAL_LEN;
    if (d < STRAIGHT_LEN) return { x: -HS + d, z: TR_CZ + TR_R, tx: 1, tz: 0 };
    d -= STRAIGHT_LEN;
    if (d < ARC_LEN) {
      const a = Math.PI / 2 - (d / ARC_LEN) * Math.PI;
      return { x: HS + Math.cos(a) * TR_R, z: TR_CZ + Math.sin(a) * TR_R, tx: Math.sin(a), tz: -Math.cos(a) };
    }
    d -= ARC_LEN;
    if (d < STRAIGHT_LEN) return { x: HS - d, z: TR_CZ - TR_R, tx: -1, tz: 0 };
    d -= STRAIGHT_LEN;
    const a = -Math.PI / 2 - (d / ARC_LEN) * Math.PI;
    return { x: -HS + Math.cos(a) * TR_R, z: TR_CZ + Math.sin(a) * TR_R, tx: Math.sin(a), tz: -Math.cos(a) };
  }
  function distToZone(s) {
    const u = (((s % TOTAL_LEN) + TOTAL_LEN) % TOTAL_LEN) / TOTAL_LEN;
    return Math.min(3, Math.floor(u * 4));
  }
  const BOUNDARY_S = [0, TOTAL_LEN * 0.25, TOTAL_LEN * 0.5, TOTAL_LEN * 0.75];
  const VCB_LABELS = ['CB-101', 'CB-106', 'CB-201', 'CB-206'];

  const BOARD_INFO = {
    transformer: {
      key: 'transformer',
      title: 'TSS-01 Traction Transformer (21.6 MVA)',
      spec: '132 kV / 25 kV Single-Phase · ONAN/ONAF',
      pins: '3× HV 132 kV Bushings → Oil Tank → 2× 25 kV Bushings → Copper Busbar',
      role: 'Steps down high-voltage grid power to 25 kV AC railway traction supply feeding all 4 VCB switchgear cells.',
      detachedNote: 'Transformer lifted — inspect radiator fins, conservator drum & porcelain bushings.'
    },
    vcb: {
      key: 'vcb',
      title: '25 kV Vacuum Circuit Breaker Bay (×4)',
      spec: 'CB-101 (Z1) · CB-106 (Z2) · CB-201 (Z3) · CB-206 (Z4)',
      pins: 'Copper Busbar Dropper → Vacuum Interrupter → Armored Feeder → OHE Zone',
      role: 'Authorized industrial switchgear that closes (ON/GREEN), opens (STANDBY/AMBER), or trips (FAULT/RED) each zone.',
      detachedNote: 'VCB switchgear bay lifted — inspect vacuum interrupter chambers & mechanical flags.'
    },
    protection: {
      key: 'protection',
      title: 'Protection & Relay Panel (ANSI 50/51/21 · 87T)',
      spec: 'Numerical Protection Cabinet + Fault Test Switch',
      pins: 'CT/VT Secondary → Numerical Relay → VCB Trip Coil + Interlock Status',
      role: 'Monitors overcurrent, distance & differential faults; retains hardwired veto authority. Fault switch forces FAIL-SAFE ALL-ON.',
      detachedNote: 'Protection panel lifted — live relay LCD & Fault toggle remain active.'
    },
    meter: {
      key: 'meter',
      title: 'Class 0.2S 3-Phase Digital Energy Meter',
      spec: 'High-Accuracy PQ & Load Metering Console',
      pins: 'VT/CT Secondary → Meter → Modbus / IEC 61850 → PLC / RTU',
      role: 'Measures live voltage (kV), current (A), active power (kW), PF & energy (kWh) across Z1–Z4 to prove idle savings.',
      detachedNote: 'Energy meter lifted — live kV / A / kW / PF / kWh screen keeps updating!'
    },
    plc: {
      key: 'plc',
      title: 'Industrial PLC / SCADA RTU (IEC 61850)',
      spec: 'Modular DIN-Rail CPU · Digital I/O · Fiber SFP Ports',
      pins: 'Axle Counters + Meter Data + Breaker Status → Optical Fiber → Control Room',
      role: 'Collects occupancy, metering, and VCB status; relays authorized ON/OFF switching commands with live COM/RUN/FLT LEDs.',
      detachedNote: 'PLC / RTU lifted — inspect DIN-rail modules, green terminals & fiber ports.'
    },
    safety: {
      key: 'safety',
      title: 'Safety Station (Sensor Fault + E-Stop)',
      spec: 'Amber Sensor Fault Button · Red NC E-Stop Mushroom',
      pins: 'Fault Button (GPIO 36) → Fail-Safe ALL-ON · E-Stop (NC) → Instant 0V Cut',
      role: 'Click the amber SENSOR FAULT button to force Fail-Safe ALL-ON, or the red E-STOP cap to cut all power (STATION IS OFF, 5s momentum stop).',
      detachedNote: 'Safety station lifted — both buttons still work in the popup below!'
    },
    rfid: {
      key: 'rfid',
      title: 'Trackside RFID / Train-Class Reader',
      spec: '13.56 MHz SPI Station Gate · Express vs. Freight ID',
      pins: 'Reads passing tag UID → PLC / SCADA (2-zone vs. 1-zone look-ahead)',
      role: 'Identifies approaching train class: Express keeps 2 zones ahead ON; Freight keeps 1 zone ahead ON for higher idle savings.',
      detachedNote: 'Station RFID reader lifted — inspect the 13.56 MHz reader module.'
    }
  };

  const CAM_PRESETS = {
    overview: { pos: [4.5, 16.8, 26.2], target: [0.0, 0.8, 1.5] },
    track:    { pos: [-1.8, 8.2, 8.6], target: [-0.6, 0.9, -2.0] },
    power:    { pos: [-9.2, 5.2, 10.2], target: [-7.6, 1.6, 4.6] },
    esp:      { pos: [-1.0, 4.8, 11.4], target: [-0.2, 1.2, 5.8] },
    relay:    { pos: [6.8, 5.2, 11.2], target: [5.4, 1.2, 5.0] },
    top:      { pos: [0, 24.5, 2.2], target: [0, 0, 1.2] }
  };

  const TOUR_STEPS = [
    {
      title: '1. Train & Tail Clearance (Trackside → VCB)',
      desc: 'Front blue magnet & rear red magnet trigger boundary sensors (B0–B3). Each VCB cell keeps its zone GREEN (CLOSED) until the LAST coach exits.',
      cam: 'track', trace: 'hall', mode: 'express'
    },
    {
      title: '2. RFID Express (2Z) vs Freight (1Z)',
      desc: 'Station gate scans the train tag. Switched to FREIGHT (1-zone ahead): only 2 VCBs stay closed instead of 3 — maximizing idle savings!',
      cam: 'track', trace: 'spi', mode: 'freight'
    },
    {
      title: '3. Digital Energy Meter & PLC / RTU',
      desc: 'Cyan telemetry cables link the Class 0.2S 3-Phase Meter and modular PLC/RTU across all 4 feeders, displaying live V, A, kW, PF & kWh.',
      cam: 'esp', trace: 'i2c', mode: 'express'
    },
    {
      title: '4. Protection Panel → Fail-Safe ALL-ON',
      desc: 'Fault Test switch flipped! Protection relay (ANSI 50/51/21/87T) commands ALL 4 VCBs YELLOW (FAIL-SAFE ON) so no moving train is stranded.',
      cam: 'esp', trace: 'ctrl', mode: 'fault'
    },
    {
      title: '5. Hardwired NC E-Stop → 0V Cutoff (5s Momentum)',
      desc: 'Red mushroom E-Stop pressed! Copper busbar cuts dark instantly, all 4 VCBs open red, kW drops to 0, and the train coasts to a stop in 5 seconds.',
      cam: 'overview', trace: 'power12', mode: 'estop'
    }
  ];

  class WiredModel3D {
    constructor(container, labelsLayer, opts = {}) {
      this.container = container;
      this.labelsLayer = labelsLayer;
      this.opts = opts;

      this.playing = true;
      this.trainClass = 'EXPRESS';
      this.speed = 3.2;
      this.eStop = false;
      this.eStopCoastSpeed = 0;
      this.eStopDecelRate = 0;
      this.faultMode = false;
      this.showWires = true;
      this.showLabels = true;
      this.autoOrbit = false;
      this.followTrain = false;
      this.traceCircuit = 'all';
      this.tourIdx = -1;

      this.pickDetachMode = false;
      this.exploded = false;
      this.activeDetachedKey = null;
      this.modules = {};

      this.trainS = 2.5;
      this.coachSpacing = 2.02;
      this.zones = [0, 1, 2, 3].map(i => ({ id: i + 1, state: 'OFF', energized: false, axleCount: 0, v: 0, ma: 0, w: 0, kwh: 0 }));
      this.lastFrontZone = 0;
      this.lastTailZone = 3;
      this.boundaryFlash = [0, 0, 0, 0];
      this.rfidFlash = 0;
      this.disposed = false;
      this.camLerp = null;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x070d18);

      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 600;
      this.camera = new THREE.PerspectiveCamera(37, w / h, 0.1, 180);
      this.defaultPos = new THREE.Vector3(...CAM_PRESETS.overview.pos);
      this.defaultTarget = new THREE.Vector3(...CAM_PRESETS.overview.target);
      this.camera.position.copy(this.defaultPos);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(this.renderer.domElement);

      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.07;
      this.controls.minDistance = 3.0;
      this.controls.maxDistance = 48;
      this.controls.minPolarAngle = 0.06;
      this.controls.maxPolarAngle = Math.PI * 0.49;
      this.controls.target.copy(this.defaultTarget);
      this.controls.addEventListener('start', () => {
        this.camLerp = null;
        if (this.followTrain) { this.followTrain = false; if (this.opts.onControlsSync) this.opts.onControlsSync(); }
        if (this.autoOrbit) { this.autoOrbit = false; if (this.opts.onOrbitStop) this.opts.onOrbitStop(); }
      });

      // Shared realistic industrial PBR materials
      this.matSteel = std(0x94a3b8, 0.34, 0.82);
      this.matAlum = std(0xcbd5e1, 0.28, 0.86);
      this.matDarkEnc = std(0x1f2937, 0.46, 0.58);
      this.matCabBody = std(0x2b3442, 0.48, 0.52);
      this.matCharcoal = std(0x141a24, 0.55, 0.45);
      this.matCopper = std(0xd97736, 0.26, 0.92);
      this.matBrass = std(0xd4a028, 0.28, 0.9);
      this.matPorcelain = std(0x7c2d12, 0.28, 0.12);
      this.matCable = std(0x18202c, 0.72, 0.2);

      this.wiresGroup = new THREE.Group();
      this.scene.add(this.wiresGroup);
      this.pulses = [];
      this.allWireEntries = [];
      this.wireRefs = { power12: [], zoneWires: [[], [], [], []], hallWires: [[], [], [], []], i2c: [], spi: [], ctrl: [] };
      this.labelAnchors = [];
      this.labelEls = {};
      this.vcbRefs = [];
      this.protLedMats = [];
      this.plcLedMats = {};
      this.busMats = [];

      this.setupLightsAndStudio();
      this.buildWorkbench();
      this.buildOvalTrackAndZones();
      this.buildTrain();
      this.buildIndustrialTSSDeck();
      this.buildWireHarness();
      this.buildLabels();

      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();
      this.downPos = { x: 0, y: 0 };
      this.renderer.domElement.addEventListener('pointerdown', (e) => { this.downPos = { x: e.clientX, y: e.clientY }; });
      this.renderer.domElement.addEventListener('pointerup', (e) => {
        if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) < 6) this.handlePick(e);
      });

      window.addEventListener('resize', () => this.onResize());
      this.clock = new THREE.Clock();
      this.lastDisplayTick = 0;
      this.updateLogic(0.016);
      this.animate();
    }

    setupLightsAndStudio() {
      this.scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9));
      const key = new THREE.DirectionalLight(0xfff7ed, 1.38);
      key.position.set(14, 24, 18);
      key.castShadow = true;
      key.shadow.mapSize.width = 2048;
      key.shadow.mapSize.height = 2048;
      key.shadow.camera.near = 4;
      key.shadow.camera.far = 65;
      key.shadow.camera.left = -18;
      key.shadow.camera.right = 18;
      key.shadow.camera.top = 14;
      key.shadow.camera.bottom = -14;
      key.shadow.bias = -0.0005;
      this.scene.add(key);

      const fill = new THREE.DirectionalLight(0x93c5fd, 0.68);
      fill.position.set(-16, 12, -12);
      this.scene.add(fill);

      const rim = new THREE.DirectionalLight(0x38bdf8, 0.45);
      rim.position.set(0, 10, -22);
      this.scene.add(rim);

      const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), std(0x060b14, 0.96, 0.05));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -2.2;
      floor.receiveShadow = true;
      this.scene.add(floor);
    }

    registerModule(key, group, footprintW, footprintD, socketY = 0.02, socketColor = 0x38bdf8) {
      const socket = new THREE.Group();
      socket.position.set(group.position.x, socketY, group.position.z);
      const padMat = new THREE.MeshBasicMaterial({ color: socketColor, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(footprintW, footprintD), padMat);
      pad.rotation.x = -Math.PI / 2;
      pad.userData.socketKey = key;
      socket.add(pad);

      const edgeMat = new THREE.LineBasicMaterial({ color: socketColor, transparent: true, opacity: 0.25 });
      const pts = [
        new THREE.Vector3(-footprintW / 2, 0.02, -footprintD / 2),
        new THREE.Vector3(footprintW / 2, 0.02, -footprintD / 2),
        new THREE.Vector3(footprintW / 2, 0.02, footprintD / 2),
        new THREE.Vector3(-footprintW / 2, 0.02, footprintD / 2),
        new THREE.Vector3(-footprintW / 2, 0.02, -footprintD / 2)
      ];
      socket.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), edgeMat));
      this.scene.add(socket);

      this.modules[key] = { key, group, homePos: group.position.clone(), homeRot: group.rotation.clone(), padMat, edgeMat, detached: false };
    }

    tagPick(group, key, modKey, onlyIfUnset = false) {
      group.traverse(obj => {
        if (obj.isMesh) {
          if (!onlyIfUnset || !obj.userData.boardKey) obj.userData.boardKey = key;
          if (modKey && (!onlyIfUnset || !obj.userData.modKey)) obj.userData.modKey = modKey;
        }
      });
    }

    buildWorkbench() {
      const padTex = makeTex(2048, 1280, (ctx, w, h) => {
        ctx.fillStyle = '#1b222e';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) {
          const x = Math.random() * w, y = Math.random() * h;
          const v = 24 + Math.floor(Math.random() * 24);
          ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
          ctx.fillRect(x, y, 2, 2);
        }
        // Expansion joints
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)'; ctx.lineWidth = 3;
        for (let x = 0; x <= w; x += 256) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 0; y <= h; y += 256) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

        // Rear corridor outline
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
        ctx.strokeRect(48, 36, w - 96, 560); ctx.setLineDash([]);
        ctx.fillStyle = '#bfdbfe'; ctx.font = 'bold 26px sans-serif';
        ctx.fillText('OCTOPUS RAIL — 4-ZONE 25 kV SCALE CORRIDOR (SIMULATED)', 76, 78);
        ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 18px monospace';
        ctx.fillText('Z4 REAR-WEST', 280, 126); ctx.fillText('Z3 REAR-EAST', 1540, 126);
        ctx.fillText('Z1 FRONT-WEST', 280, 574); ctx.fillText('Z2 FRONT-EAST', 1540, 574);

        // Front TSS-01 Concrete & Steel Substation Pad
        ctx.strokeStyle = '#d9a406'; ctx.lineWidth = 6;
        ctx.strokeRect(48, 624, w - 96, 610);
        // Steel cable trench between VCB row and front Control panels
        ctx.fillStyle = '#0f151e';
        ctx.fillRect(68, 922, w - 136, 54);
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
        for (let x = 68; x < w - 68; x += 34) { ctx.beginPath(); ctx.moveTo(x, 922); ctx.lineTo(x, 976); ctx.stroke(); }

        ctx.fillStyle = '#fde047'; ctx.font = 'bold 22px monospace';
        ctx.fillText('TSS-01 · 132/25 kV TRACTION SUBSTATION BAY', 72, 660);
        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 18px monospace';
        ctx.fillText('PROTECTION', 320, 1216);
        ctx.fillText('3-PH METERING', 760, 1216);
        ctx.fillText('PLC / RTU', 1245, 1216);
        ctx.fillText('E-STOP', 1680, 1216);
      });

      const topMat = new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.78, metalness: 0.12 });
      const edgeMat = std(0x283242, 0.55, 0.48);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(27.6, 0.56, 17.2),
        [edgeMat, edgeMat, topMat, edgeMat, edgeMat, edgeMat]
      );
      board.position.set(0, -0.28, 1.85);
      board.receiveShadow = true; board.castShadow = true;
      this.scene.add(board);

      addBox(this.scene, 27.95, 0.18, 17.55, this.matSteel, 0, -0.5, 1.85, 0, 0, 0, false);
      [[-12.8, -5.6], [12.8, -5.6], [-12.8, 9.2], [12.8, 9.2]].forEach(([fx, fz]) => {
        addCyl(this.scene, 0.42, 0.5, 1.65, 16, this.matDarkEnc, fx, -1.38, fz);
      });
      [[-13.2, -6.0], [13.2, -6.0], [-13.2, 9.6], [13.2, 9.6]].forEach(([bx, bz]) => {
        addCyl(this.scene, 0.14, 0.14, 0.08, 6, this.matBrass, bx, 0.02, bz, 0, 0, 0, false);
      });

      // Station platform + glowing signboard inside oval
      const platTex = makeTex(512, 128, (ctx, w, h) => {
        ctx.fillStyle = '#475569'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
        for (let x = 0; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
        ctx.fillStyle = '#facc15'; ctx.fillRect(0, h - 18, w, 14);
      });
      addBox(this.scene, 5.2, 0.38, 1.55, new THREE.MeshStandardMaterial({ map: platTex, roughness: 0.72, metalness: 0.08 }), -2.35, 0.19, TR_CZ + TR_R - 1.48);
      [-4.4, -2.35, -0.3].forEach(px => addCyl(this.scene, 0.065, 0.075, 1.42, 10, this.matAlum, px, 0.94, TR_CZ + TR_R - 1.85));
      addBox(this.scene, 5.2, 0.1, 1.45, std(0x1e40af, 0.38, 0.35), -2.35, 1.66, TR_CZ + TR_R - 1.52, 0.08, 0, 0);
      const signTex = makeTex(512, 80, (ctx, w, h) => {
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5; ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.fillStyle = '#fef08a'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('OCTOPUS STN · RFID GATE', w / 2, 52);
      });
      addBox(this.scene, 3.3, 0.46, 0.08, new THREE.MeshBasicMaterial({ map: signTex }), -2.35, 1.94, TR_CZ + TR_R - 0.85);
      const stL = new THREE.PointLight(0xfef9c3, 0.55, 6.5);
      stL.position.set(-2.35, 1.45, TR_CZ + TR_R - 1.0);
      this.scene.add(stL);

      // Decorative control hut inside oval
      addBox(this.scene, 3.6, 1.24, 2.2, this.matCabBody, 2.4, 0.62, TR_CZ - 0.1);
      addBox(this.scene, 3.85, 0.14, 2.45, this.matSteel, 2.4, 1.29, TR_CZ - 0.1);
      [1.4, 2.4, 3.4].forEach(wx => addBox(this.scene, 0.55, 0.42, 0.06, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), wx, 0.72, TR_CZ + 1.01, 0, 0, 0, false));
      const txSign = makeTex(384, 80, (ctx, w, h) => {
        ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 34px monospace'; ctx.textAlign = 'center';
        ctx.fillText('OCC / SCADA LINK', w / 2, 52);
      });
      addBox(this.scene, 2.5, 0.42, 0.08, new THREE.MeshBasicMaterial({ map: txSign }), 2.4, 1.56, TR_CZ + 0.95);
    }

    buildOvalTrackAndZones() {
      const ballastTex = makeTex(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#474e59'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 650; i++) {
          const x = Math.random() * w, y = Math.random() * h;
          const v = 58 + Math.floor(Math.random() * 56);
          ctx.fillStyle = `rgb(${v},${v + 2},${v + 7})`; ctx.fillRect(x, y, 3, 3);
        }
      });
      const ballastMat = new THREE.MeshStandardMaterial({ map: ballastTex, roughness: 0.92, metalness: 0.04 });
      const railMat = std(0xe2e8f0, 0.22, 0.92);
      const sleeperMat = std(0x6b4f35, 0.85, 0.05);

      for (let s = 0; s < TOTAL_LEN; s += 0.7) {
        const p = sampleOval(s);
        addBox(this.scene, 1.5, 0.08, 0.86, ballastMat, p.x, 0.03, p.z, 0, Math.atan2(p.tx, p.tz), 0, false);
      }
      for (let s = 0; s < TOTAL_LEN; s += 0.56) {
        const p = sampleOval(s);
        const nx = -p.tz, nz = p.tx, angle = Math.atan2(p.tx, p.tz);
        addBox(this.scene, 1.04, 0.08, 0.16, sleeperMat, p.x, 0.09, p.z, 0, angle, 0, false);
        [-0.31, 0.31].forEach(off => addBox(this.scene, 0.08, 0.13, 0.62, railMat, p.x + nx * off, 0.17, p.z + nz * off, 0, angle, 0, false));
      }

      this.zoneMats = []; this.zoneGlowMats = []; this.zonePointLights = [];
      this.hallLeds = []; this.hallPositions = []; this.signalAspects = [];

      for (let zi = 0; zi < 4; zi++) {
        const segPts = [];
        const s0 = zi * TOTAL_LEN * 0.25 + 0.24;
        const s1 = (zi + 1) * TOTAL_LEN * 0.25 - 0.24;
        for (let k = 0; k <= 26; k++) {
          const p = sampleOval(s0 + (s1 - s0) * (k / 26));
          segPts.push(new THREE.Vector3(p.x, 1.92, p.z));
        }
        const curve = new THREE.CatmullRomCurve3(segPts);
        const zMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
        this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.072, 8, false), zMat));
        const glowMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.0 });
        this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.18, 8, false), glowMat));

        [0.24, 0.76].forEach(frac => {
          const mp = sampleOval(s0 + (s1 - s0) * frac);
          const nx = -mp.tz, nz = mp.tx;
          addCyl(this.scene, 0.055, 0.075, 2.15, 8, this.matAlum, mp.x + nx * 1.0, 1.08, mp.z + nz * 1.0);
          addBox(this.scene, 0.26, 0.12, 0.26, this.matSteel, mp.x + nx * 1.0, 0.06, mp.z + nz * 1.0);
          const arm = addBox(this.scene, 1.15, 0.068, 0.068, this.matAlum, mp.x + nx * 0.48, 1.96, mp.z + nz * 0.48);
          arm.rotation.y = Math.atan2(mp.tz, -mp.tx);
          addCyl(this.scene, 0.045, 0.045, 0.14, 8, this.matPorcelain, mp.x, 1.95, mp.z, 0, 0, 0, false);
        });

        const mid = sampleOval((s0 + s1) * 0.5);
        this.labelAnchors.push({ id: `Z${zi + 1}`, pos: new THREE.Vector3(mid.x, 2.65, mid.z), kind: 'zone', zoneIdx: zi });
        const pl = new THREE.PointLight(0x22c55e, 0, 7.2);
        pl.position.set(mid.x, 2.05, mid.z); this.scene.add(pl);
        this.zoneMats.push(zMat); this.zoneGlowMats.push(glowMat); this.zonePointLights.push(pl);
      }

      BOUNDARY_S.forEach(bs => {
        const p = sampleOval(bs);
        const nx = -p.tz, nz = p.tx, ang = Math.atan2(p.tx, p.tz);
        addBox(this.scene, 1.24, 0.22, 0.14, new THREE.MeshBasicMaterial({ color: 0xef4444 }), p.x, 0.22, p.z, 0, ang, 0, false);
        addBox(this.scene, 0.54, 0.16, 0.14, new THREE.MeshBasicMaterial({ color: 0xef4444 }), p.x, 1.92, p.z, 0, ang, 0, false);

        const hx = p.x - nx * 0.96, hz = p.z - nz * 0.96;
        addBox(this.scene, 0.46, 0.16, 0.64, std(0x1e40af, 0.42, 0.35), hx, 0.14, hz);
        const hLed = addBox(this.scene, 0.18, 0.14, 0.18, new THREE.MeshBasicMaterial({ color: 0x1e3a5f }), hx, 0.28, hz, 0, 0, 0, false);
        this.hallLeds.push(hLed); this.hallPositions.push(new THREE.Vector3(hx, 0.22, hz));

        const sx = p.x + nx * 1.18, sz = p.z + nz * 1.18;
        addCyl(this.scene, 0.045, 0.055, 1.38, 8, this.matAlum, sx, 0.69, sz);
        const head = new THREE.Group();
        head.position.set(sx, 1.46, sz); head.rotation.y = ang + Math.PI;
        addBox(head, 0.28, 0.62, 0.2, this.matCharcoal, 0, 0, 0);
        const redM = new THREE.MeshBasicMaterial({ color: 0x3f1010 });
        const yelM = new THREE.MeshBasicMaterial({ color: 0x3f3310 });
        const grnM = new THREE.MeshBasicMaterial({ color: 0x103f20 });
        addCyl(head, 0.075, 0.075, 0.06, 10, redM, 0, 0.18, 0.1, Math.PI / 2, 0, 0, false);
        addCyl(head, 0.075, 0.075, 0.06, 10, yelM, 0, 0.0, 0.1, Math.PI / 2, 0, 0, false);
        addCyl(head, 0.075, 0.075, 0.06, 10, grnM, 0, -0.18, 0.1, Math.PI / 2, 0, 0, false);
        this.scene.add(head); this.signalAspects.push({ redM, yelM, grnM });
      });
    }

    buildTrain() {
      this.cars = [];
      for (let i = 0; i < 3; i++) {
        const car = new THREE.Group();
        const isLoco = i === 0, isTail = i === 2;
        const bodyMat = std(isLoco ? 0xffffff : 0xf1f5f9, 0.28, 0.22);
        const stripeMat = std(0x2563eb, 0.3, 0.2);
        const roofMat = std(0x475569, 0.42, 0.4);
        const winMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

        addBox(car, 0.76, 0.68, 1.72, bodyMat, 0, 0.58, 0);
        addBox(car, 0.78, 0.15, 1.74, stripeMat, 0, 0.45, 0);
        addBox(car, 0.68, 0.1, 1.62, roofMat, 0, 0.96, 0);
        [-0.385, 0.385].forEach(wx => {
          [-0.5, -0.16, 0.16, 0.5].forEach(wz => addBox(car, 0.02, 0.18, 0.22, winMat, wx, 0.68, wz, 0, 0, 0, false));
        });
        [-0.54, 0.54].forEach(wz => {
          [-0.31, 0.31].forEach(wx => addCyl(car, 0.125, 0.125, 0.08, 12, this.matCharcoal, wx, 0.24, wz, 0, 0, Math.PI / 2));
        });
        if (isLoco) {
          addBox(car, 0.74, 0.52, 0.44, bodyMat, 0, 0.48, 0.96, 0.35, 0, 0);
          addBox(car, 0.66, 0.24, 0.08, this.matCharcoal, 0, 0.72, 0.9, -0.25, 0, 0, false);
          addBox(car, 0.44, 0.1, 0.06, new THREE.MeshBasicMaterial({ color: 0xfef08a }), 0, 0.42, 1.18, 0, 0, 0, false);
          const hl = new THREE.PointLight(0xfef9c3, 0.9, 5.8); hl.position.set(0, 0.5, 1.55); car.add(hl); this.headLight = hl;
          addBox(car, 0.05, 0.46, 0.05, this.matAlum, -0.18, 1.25, -0.1);
          addBox(car, 0.05, 0.46, 0.05, this.matAlum, 0.18, 1.25, -0.1);
          addBox(car, 0.54, 0.05, 0.42, this.matCopper, 0, 1.52, -0.1, 0, 0, 0, false);
          addCyl(car, 0.18, 0.18, 0.09, 14, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), 0, 0.19, 0.9, 0, 0, 0, false);
        }
        if (isTail) {
          addBox(car, 0.38, 0.12, 0.06, new THREE.MeshBasicMaterial({ color: 0xef4444 }), 0, 0.58, -0.89, 0, 0, 0, false);
          addCyl(car, 0.18, 0.18, 0.09, 14, new THREE.MeshBasicMaterial({ color: 0xef4444 }), 0, 0.19, -0.78, 0, 0, 0, false);
        }
        car.userData = { stripeMat, bodyMat, isLoco };
        this.scene.add(car); this.cars.push(car);
      }
    }

    buildIndustrialTSSDeck() {
      // Exact industrial TSS-01 equipment mounted across the front substation pad (z: +3.0 .. +9.2)

      // 1. 132/25 kV Traction Transformer (x: -8.6, z: 4.15)
      const tx = new THREE.Group();
      tx.position.set(-8.6, 0, 4.15);
      addBox(tx, 4.8, 0.22, 3.85, std(0x374151, 0.85, 0.1), 0, 0.11, 0);
      addBox(tx, 4.35, 0.14, 3.4, std(0x111827, 0.9, 0.1), 0, 0.2, 0, 0, 0, 0, false);
      [-1.05, 1.05].forEach(sz => addBox(tx, 3.4, 0.22, 0.24, this.matCharcoal, 0, 0.32, sz));

      const tankTex = makeTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3; ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#facc15'; ctx.fillRect(36, 130, 184, 52);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('⚠ DANGER · 25 kV AC', w / 2, 154);
        ctx.font = 'bold 13px monospace'; ctx.fillText('TSS-01 · 21.6 MVA', w / 2, 173);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(58, 42, 140, 62);
        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px monospace';
        ctx.fillText('132 / 25 kV 1-PH', w / 2, 66); ctx.fillText('ONAN / ONAF', w / 2, 88);
      });
      const tankFront = new THREE.MeshStandardMaterial({ map: tankTex, roughness: 0.44, metalness: 0.62 });
      const tankBody = std(0x3a4656, 0.44, 0.66);
      addBox(tx, 2.95, 2.1, 2.05, [tankBody, tankBody, tankBody, tankBody, tankFront, tankBody], 0, 1.48, 0);
      addBox(tx, 3.16, 0.16, 2.24, this.matSteel, 0, 2.58, 0);

      [-1.34, 1.34].forEach(fz => {
        for (let i = -4; i <= 4; i++) addBox(tx, 0.08, 1.56, 0.56, this.matSteel, i * 0.28, 1.46, fz);
        addCyl(tx, 0.085, 0.085, 2.5, 10, this.matDarkEnc, 0, 2.16, fz, 0, 0, Math.PI / 2);
        addCyl(tx, 0.085, 0.085, 2.5, 10, this.matDarkEnc, 0, 0.78, fz, 0, 0, Math.PI / 2);
      });
      addCyl(tx, 0.44, 0.44, 2.15, 20, std(0x1e40af, 0.36, 0.58), -0.45, 3.18, -0.58, 0, 0, Math.PI / 2);
      addBox(tx, 0.12, 0.62, 0.12, this.matDarkEnc, -1.1, 2.86, -0.58);
      addBox(tx, 0.12, 0.62, 0.12, this.matDarkEnc, 0.2, 2.86, -0.58);
      addCyl(tx, 0.12, 0.12, 0.42, 10, this.matAlum, -1.68, 2.86, -0.58);

      [-0.95, 0, 0.95].forEach(bx => {
        addCyl(tx, 0.09, 0.15, 1.35, 12, this.matPorcelain, bx, 3.34, -0.68);
        for (let r = 0; r < 5; r++) addCyl(tx, 0.21 - r * 0.012, 0.22 - r * 0.012, 0.065, 14, this.matPorcelain, bx, 2.88 + r * 0.22, -0.68);
        addCyl(tx, 0.11, 0.11, 0.14, 12, this.matBrass, bx, 4.06, -0.68);
      });
      [0.35, 1.05].forEach(bx => {
        addCyl(tx, 0.08, 0.13, 0.96, 12, this.matPorcelain, bx, 3.14, 0.48);
        for (let r = 0; r < 4; r++) addCyl(tx, 0.17, 0.18, 0.055, 14, this.matPorcelain, bx, 2.84 + r * 0.2, 0.48);
        addCyl(tx, 0.095, 0.095, 0.16, 12, this.matCopper, bx, 3.68, 0.48);
      });
      this.xfmrLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      addCyl(tx, 0.09, 0.09, 0.12, 12, this.xfmrLedMat, 1.25, 2.68, 0.9, 0, 0, 0, false);

      this.tagPick(tx, 'transformer', 'transformer');
      this.scene.add(tx);
      this.registerModule('transformer', tx, 5.1, 4.1, 0.02, 0xfbbf24);
      this.labelAnchors.push({ id: 'transformer', modKey: 'transformer', text: 'Traction Transformer', sub: '132/25 kV · 21.6 MVA', pos: new THREE.Vector3(-8.6, 4.45, 4.15), kind: 'board' });

      // 2. 4× Industrial 25 kV VCB Switchgear Bay (grouped as detachable 'vcb' bay, x: +2.0, z: 3.95)
      const vcbBay = new THREE.Group();
      vcbBay.position.set(2.0, 0, 3.95);
      this.vcbWorldPos = [];
      for (let i = 0; i < 4; i++) {
        const lx = -4.05 + i * 2.7;
        this.vcbWorldPos.push(new THREE.Vector3(2.0 + lx, 0, 3.95));
        const vcb = new THREE.Group();
        vcb.position.set(lx, 0, 0);

        const doorTex = makeTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#242d3b'; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, w - 16, h - 16);
          ctx.fillStyle = '#0f172a'; ctx.fillRect(36, 26, 184, 52);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center';
          ctx.fillText(VCB_LABELS[i], w / 2, 54);
          ctx.fillStyle = '#93c5fd'; ctx.font = 'bold 18px monospace'; ctx.fillText(`ZONE Z${i + 1}`, w / 2, 74);
          ctx.fillStyle = '#0f172a'; for (let y = 166; y < 226; y += 14) ctx.fillRect(42, y, 172, 7);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(204, 108, 12, 42);
        });
        const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.44, metalness: 0.56 });
        addBox(vcb, 1.9, 1.62, 1.48, [this.matCabBody, this.matCabBody, this.matSteel, this.matCharcoal, doorMat, this.matCabBody], 0, 0.81, 0);
        addBox(vcb, 2.02, 0.14, 1.62, this.matCharcoal, 0, 0.07, 0);

        const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        addCyl(vcb, 0.09, 0.09, 0.07, 12, ledMat, -0.45, 0.92, 0.77, Math.PI / 2, 0, 0, false);
        const flagMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        const flagMesh = addBox(vcb, 0.25, 0.09, 0.05, flagMat, 0.0, 0.92, 0.77, 0, 0, 0, false);
        addCyl(vcb, 0.08, 0.08, 0.09, 10, this.matAlum, 0.45, 0.92, 0.77, Math.PI / 2, 0, 0, false);

        [-0.56, 0.56].forEach(cx => {
          addCyl(vcb, 0.12, 0.16, 1.25, 12, this.matPorcelain, cx, 2.25, 0);
          for (let r = 0; r < 4; r++) addCyl(vcb, 0.21, 0.22, 0.055, 14, this.matPorcelain, cx, 1.85 + r * 0.24, 0);
          addCyl(vcb, 0.13, 0.13, 0.12, 12, this.matSteel, cx, 1.66, 0);
        });
        addCyl(vcb, 0.2, 0.2, 1.16, 16, this.matAlum, 0, 2.94, 0, 0, 0, Math.PI / 2);
        addCyl(vcb, 0.22, 0.22, 0.14, 16, this.matCopper, -0.62, 2.94, 0, 0, 0, Math.PI / 2);
        addCyl(vcb, 0.22, 0.22, 0.14, 16, this.matCopper, 0.62, 2.94, 0, 0, 0, Math.PI / 2);
        const barMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
        addBox(vcb, 1.32, 0.08, 0.08, barMat, 0, 3.28, 0, 0, 0, 0, false);
        vcbBay.add(vcb);
        this.vcbRefs.push({ ledMat, flagMat, flagMesh, barMat, zoneIdx: i });
      }
      this.tagPick(vcbBay, 'vcb', 'vcb');
      this.scene.add(vcbBay);
      this.registerModule('vcb', vcbBay, 10.6, 2.1, 0.02, 0x4ade80);
      this.labelAnchors.push({ id: 'vcb', modKey: 'vcb', text: '4× 25 kV VCB Bay', sub: 'CB-101 · 106 · 201 · 206', pos: new THREE.Vector3(2.0, 3.78, 3.95), kind: 'board' });

      // 3. Protection & Relay Panel (x: -7.1, z: 7.55) with live numerical LCD + Fault switch!
      const prot = new THREE.Group();
      prot.position.set(-7.1, 0, 7.55);
      addBox(prot, 3.45, 2.48, 1.55, this.matCabBody, 0, 1.28, 0);
      addBox(prot, 3.58, 0.12, 1.68, this.matCharcoal, 0, 0.06, 0);
      addBox(prot, 3.54, 0.1, 1.64, this.matSteel, 0, 2.54, 0);
      this.protCanvas = document.createElement('canvas'); this.protCanvas.width = 512; this.protCanvas.height = 256;
      this.protCtx = this.protCanvas.getContext('2d');
      this.protTex = new THREE.CanvasTexture(this.protCanvas); this.protTex.anisotropy = 8;
      addBox(prot, 2.85, 1.28, 0.08, new THREE.MeshBasicMaterial({ map: this.protTex }), 0, 1.62, 0.78, 0, 0, 0, false);

      for (let i = 0; i < 4; i++) {
        const lm = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        addCyl(prot, 0.07, 0.07, 0.06, 10, lm, -1.0 + i * 0.67, 0.85, 0.79, Math.PI / 2, 0, 0, false);
        this.protLedMats.push(lm);
      }
      const swGroup = new THREE.Group();
      swGroup.position.set(0.88, 0.44, 0.8);
      addCyl(swGroup, 0.18, 0.2, 0.08, 12, std(0xd9a406, 0.35, 0.25), 0, 0, 0, Math.PI / 2, 0, 0);
      this.faultBat = addCyl(swGroup, 0.05, 0.045, 0.34, 8, this.matAlum, 0, 0.06, 0.17, Math.PI / 2 - 0.35, 0, 0);
      this.tagPick(swGroup, 'faultsw', 'protection');
      prot.add(swGroup);
      addCyl(prot, 0.13, 0.15, 0.08, 10, this.matCharcoal, -0.88, 0.44, 0.8, Math.PI / 2, 0, 0);
      addBox(prot, 0.24, 0.05, 0.06, this.matAlum, -0.88, 0.44, 0.85);
      this.tagPick(prot, 'protection', 'protection', true);
      this.scene.add(prot);
      this.registerModule('protection', prot, 3.8, 1.95, 0.02, 0x38bdf8);
      this.labelAnchors.push({ id: 'protection', modKey: 'protection', text: 'Protection & Relay Panel', sub: 'ANSI 50/51/21 · Fault Sw', pos: new THREE.Vector3(-7.1, 2.95, 7.55), kind: 'board' });

      // 4. Class 0.2S Digital 3-Phase Energy Meter Console (x: -1.1, z: 7.55)
      const mCab = new THREE.Group();
      mCab.position.set(-1.1, 0, 7.55);
      addBox(mCab, 4.1, 2.2, 1.55, this.matDarkEnc, 0, 1.14, 0);
      addBox(mCab, 4.22, 0.12, 1.66, this.matCharcoal, 0, 0.06, 0);
      addBox(mCab, 4.18, 0.09, 1.62, this.matSteel, 0, 2.26, 0);
      this.meterCanvas = document.createElement('canvas'); this.meterCanvas.width = 640; this.meterCanvas.height = 384;
      this.meterCtx = this.meterCanvas.getContext('2d');
      this.meterTex = new THREE.CanvasTexture(this.meterCanvas); this.meterTex.anisotropy = 8;
      const bezel = new THREE.Group();
      bezel.position.set(0, 1.24, 0.8); bezel.rotation.x = -0.16;
      addBox(bezel, 3.65, 1.96, 0.1, this.matCharcoal, 0, 0, 0);
      addBox(bezel, 3.42, 1.76, 0.06, new THREE.MeshBasicMaterial({ map: this.meterTex }), 0, 0, 0.06, 0, 0, 0, false);
      mCab.add(bezel);
      this.tagPick(mCab, 'meter', 'meter');
      this.scene.add(mCab);
      this.registerModule('meter', mCab, 4.4, 1.95, 0.02, 0x22d3ee);
      this.labelAnchors.push({ id: 'meter', modKey: 'meter', text: '3-Phase Energy Meter', sub: 'Class 0.2S Live LCD', pos: new THREE.Vector3(-1.1, 2.7, 7.55), kind: 'board' });

      // 5. Industrial PLC / SCADA RTU Cabinet (x: +4.35, z: 7.55)
      const plc = new THREE.Group();
      plc.position.set(4.35, 0, 7.55);
      addBox(plc, 3.15, 2.28, 1.42, this.matCabBody, 0, 1.18, 0);
      addBox(plc, 3.26, 0.12, 1.54, this.matCharcoal, 0, 0.06, 0);
      addBox(plc, 2.72, 1.82, 0.16, this.matCharcoal, 0, 1.22, 0.68);
      [1.62, 0.88].forEach((ry, ri) => {
        addBox(plc, 2.48, 0.1, 0.08, this.matAlum, 0, ry, 0.76);
        for (let m = 0; m < 4; m++) {
          const mx = -0.88 + m * 0.59;
          const col = ri === 0 && m === 0 ? 0x1e40af : (ri === 0 && m === 3 ? 0x0f766e : 0x334155);
          addBox(plc, 0.48, 0.54, 0.26, std(col, 0.42, 0.4), mx, ry, 0.88);
          addBox(plc, 0.4, 0.08, 0.14, std(0x15803d, 0.5, 0.15), mx, ry - 0.22, 0.96);
        }
      });
      const mkLed = (x, col) => {
        const mat = new THREE.MeshBasicMaterial({ color: col });
        addCyl(plc, 0.06, 0.06, 0.06, 10, mat, x, 2.12, 0.74, Math.PI / 2, 0, 0, false);
        return mat;
      };
      this.plcLedMats.pwr = mkLed(-0.85, 0x22c55e);
      this.plcLedMats.run = mkLed(-0.42, 0x22c55e);
      this.plcLedMats.com = mkLed(0.0, 0x22d3ee);
      this.plcLedMats.flt = mkLed(0.42, 0x3f1010);
      this.tagPick(plc, 'plc', 'plc');
      this.scene.add(plc);
      this.registerModule('plc', plc, 3.45, 1.85, 0.02, 0x4ade80);
      this.labelAnchors.push({ id: 'plc', modKey: 'plc', text: 'PLC / SCADA RTU', sub: 'IEC 61850 · Modular I/O', pos: new THREE.Vector3(4.35, 2.75, 7.55), kind: 'board' });

      // 6. Dual Industrial Safety Pedestal: SENSOR FAULT (amber) + E-STOP (red) (x: +9.15, z: 7.55)
      const es = new THREE.Group();
      es.position.set(9.15, 0, 7.55);
      addBox(es, 1.35, 0.14, 1.08, this.matCharcoal, 0, 0.07, 0);
      addCyl(es, 0.16, 0.19, 1.18, 12, this.matSteel, 0, 0.68, 0);
      const esTex = makeTex(256, 128, (ctx, w, h) => {
        ctx.fillStyle = '#eab308'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(w / 2 - 2, 8, 4, h - 16);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('FAULT', w * 0.25, 114);
        ctx.fillText('E-STOP', w * 0.75, 114);
      });
      const yFace = new THREE.MeshStandardMaterial({ map: esTex, roughness: 0.36, metalness: 0.18 });
      const yBody = std(0xd9a406, 0.38, 0.18);
      addBox(es, 2.52, 0.62, 1.32, [yBody, yBody, yFace, yBody, yFace, yBody], 0, 1.44, 0);

      // Left button: SENSOR FAULT (amber mushroom / push button -> toggleFault!)
      const fltG = new THREE.Group();
      addCyl(fltG, 0.42, 0.42, 0.1, 20, this.matCharcoal, -0.62, 1.78, 0);
      this.faultStem = addCyl(fltG, 0.2, 0.2, 0.26, 16, this.matDarkEnc, -0.62, 1.9, 0);
      this.faultGlowMat = std(0xf59e0b, 0.25, 0.15, { emissive: 0x78350f, emissiveIntensity: 0.35 });
      this.faultCap = addCyl(fltG, 0.4, 0.34, 0.22, 24, this.faultGlowMat, -0.62, 2.08, 0);
      this.faultIndMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      addBox(fltG, 0.48, 0.1, 0.08, this.faultIndMat, -0.62, 1.56, 0.68, 0, 0, 0, false);
      this.tagPick(fltG, 'faultsw', 'safety');
      es.add(fltG);

      // Right button: NC E-STOP (red mushroom -> toggleEStop!)
      const capG = new THREE.Group();
      addCyl(capG, 0.44, 0.44, 0.1, 20, this.matCharcoal, 0.62, 1.78, 0);
      this.estopStem = addCyl(capG, 0.21, 0.21, 0.26, 16, this.matDarkEnc, 0.62, 1.9, 0);
      this.estopGlowMat = std(0xdc2626, 0.25, 0.15, { emissive: 0x7f1d1d, emissiveIntensity: 0.3 });
      this.estopCap = addCyl(capG, 0.42, 0.36, 0.22, 24, this.estopGlowMat, 0.62, 2.08, 0);
      this.tagPick(capG, 'estop', 'safety');
      es.add(capG);

      this.tagPick(es, 'safety', 'safety', true);
      this.scene.add(es);
      this.registerModule('safety', es, 2.8, 1.65, 0.02, 0xef4444);
      this.labelAnchors.push({ id: 'safety', modKey: 'safety', text: 'Fault · E-Stop Station', sub: 'Amber=Fault · Red=0V Cut', pos: new THREE.Vector3(9.15, 2.65, 7.55), kind: 'board' });

      // 7. Trackside RFID / Train Class Gate Reader at Station Platform
      const rfid = new THREE.Group();
      rfid.position.set(-2.35, 0.46, TR_CZ + TR_R - 1.05);
      addBox(rfid, 1.12, 0.14, 0.9, std(0x1d4ed8, 0.45, 0.25), 0, 0, 0);
      this.rfidLed = addBox(rfid, 0.2, 0.1, 0.2, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), 0.32, 0.1, 0.22, 0, 0, 0, false);
      this.tagPick(rfid, 'rfid', 'rfid');
      this.scene.add(rfid);
      this.registerModule('rfid', rfid, 1.35, 1.15, 0.39, 0xc084fc);
      this.labelAnchors.push({ id: 'rfid', modKey: 'rfid', text: 'RFID Gate Reader', sub: 'Express 2Z / Freight 1Z', pos: new THREE.Vector3(-2.35, 2.42, TR_CZ + TR_R - 1.48), kind: 'board' });
    }

    addWire(pts, color, radius, listKey, listSubIdx = null, pulseSpeed = 0, pulseColor = null) {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
      this.wiresGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 26, radius, 6, false), mat));
      this.allWireEntries.push({ mat, listKey });
      if (listSubIdx !== null) this.wireRefs[listKey][listSubIdx].push(mat);
      else this.wireRefs[listKey].push(mat);
      if (pulseSpeed > 0) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(radius * 2.15, 8, 8), new THREE.MeshBasicMaterial({ color: pulseColor || color }));
        this.wiresGroup.add(dot);
        this.pulses.push({ curve, dot, speed: pulseSpeed, t: Math.random(), listKey, listSubIdx });
      }
    }

    buildWireHarness() {
      // Copper overhead busbar rack spanning Transformer -> all 4 VCB cells
      const busMat = this.matCopper.clone(); this.busMats.push(busMat);
      addBox(this.wiresGroup, 16.4, 0.14, 0.18, this.matDarkEnc, -0.45, 3.62, 4.7);
      [-7.6, -2.05, 0.65, 3.35, 6.05].forEach(sx => addCyl(this.wiresGroup, 0.065, 0.08, 0.34, 10, this.matPorcelain, sx, 3.44, 4.7));
      this.addWire([[-7.55, 3.68, 4.62], [-2.05, 3.74, 4.7], [6.05, 3.74, 4.7]], 0xd97736, 0.075, 'power12', null, 0.55, 0xfbbf24);

      // Galvanized cable tray along trench between VCBs and front panels
      addBox(this.wiresGroup, 20.5, 0.08, 0.6, this.matSteel, 0.8, 0.1, 6.1);

      // E-Stop interlock wire back to Protection Panel
      this.addWire([[9.15, 0.5, 6.85], [9.15, 0.18, 6.1], [-7.1, 0.18, 6.1], [-7.1, 0.55, 6.78]], 0xef4444, 0.048, 'ctrl', null, 0.45, 0xfca5a5);

      // Protection <-> Meter <-> PLC cyan telemetry cables
      this.addWire([[-5.4, 0.5, 7.55], [-3.2, 0.25, 7.55]], 0x22d3ee, 0.046, 'i2c', null, 0.65, 0xa5f3fc);
      this.addWire([[0.95, 0.5, 7.55], [2.75, 0.25, 7.55]], 0x22d3ee, 0.046, 'i2c', null, 0.65, 0xa5f3fc);

      // Station RFID -> PLC purple optical link
      this.addWire([[-2.35, 0.48, TR_CZ + TR_R - 0.65], [-2.35, 0.22, 2.2], [4.35, 0.22, 6.2], [4.35, 0.55, 6.85]], 0xa855f7, 0.046, 'spi', null, 0.58, 0xe9d5ff);

      // 4 VCB droppers + armored overhead zone feeders to Z1–Z4
      for (let i = 0; i < 4; i++) {
        const vp = this.vcbWorldPos[i];
        const zMid = sampleOval((i + 0.5) * TOTAL_LEN * 0.25);
        // Copper busbar dropper -> VCB input
        this.addWire([[vp.x - 0.62, 3.74, 4.7], [vp.x - 0.62, 3.3, 4.7], [vp.x - 0.62, 2.94, 3.95]], 0xd97736, 0.044, 'zoneWires', i);
        // VCB output -> Track zone overhead wire
        const midZ = 2.8 - i * 0.22;
        this.addWire([[vp.x + 0.62, 2.94, 3.95], [vp.x + 0.62, 2.5 + i * 0.14, midZ], [zMid.x, 1.92, zMid.z]], 0x475569, 0.048, 'zoneWires', i, 0.52, 0x86efac);

        // Hall sensor Bi -> PLC/RTU
        const hp = this.hallPositions[i];
        this.addWire([[hp.x, 0.22, hp.z], [hp.x * 0.4 + 1.5, 0.15, 2.4 + i * 0.14], [4.35 - 0.6 + i * 0.4, 0.22, 6.6]], 0x0ea5e9, 0.036, 'hallWires', i, 0.42, 0x67e8f9);
      }
    }

    buildLabels() {
      this.labelsLayer.innerHTML = '';
      this.labelAnchors.forEach(a => {
        const el = document.createElement('div');
        el.className = 'wm-label ' + (a.kind === 'zone' ? 'wm-zone' : 'wm-board');
        el.textContent = a.kind === 'zone' ? `Z${a.zoneIdx + 1} · OFF` : a.text;
        if (a.sub) el.innerHTML = `<div class="wm-t">${a.text}</div><div class="wm-s">${a.sub}</div>`;
        if (a.kind === 'board') el.addEventListener('click', () => { if (a.modKey) this.detachModule(a.modKey); });
        this.labelsLayer.appendChild(el); this.labelEls[a.id] = el;
      });
    }

    detachModule(modKey) {
      const m = this.modules[modKey]; if (!m) return;
      if (this.activeDetachedKey === modKey) { this.reattachAll(); return; }
      Object.values(this.modules).forEach(other => { if (other.key !== modKey) other.detached = false; });
      this.exploded = false; m.detached = true; this.activeDetachedKey = modKey;
      const stagePos = new THREE.Vector3(m.homePos.x, m.homePos.y + 3.4, m.homePos.z + 0.8);
      this.followTrain = false;
      this.camLerp = { pos: new THREE.Vector3(stagePos.x + 2.2, stagePos.y + 1.8, stagePos.z + 7.4), target: stagePos.clone() };
      const info = BOARD_INFO[modKey];
      if (info && this.opts.onInspect) this.opts.onInspect(Object.assign({}, info, { modKey, isDetached: true }));
      if (this.opts.onStatus && info) this.opts.onStatus(`DETACHED: ${info.title} — Drag 360° to inspect.`);
      if (this.opts.onControlsSync) this.opts.onControlsSync();
    }
    reattachModule(modKey) {
      const m = this.modules[modKey]; if (!m) return;
      m.detached = false; if (this.activeDetachedKey === modKey) this.activeDetachedKey = null;
      this.setCameraPreset('overview');
      if (this.opts.onInspect) this.opts.onInspect(null);
      if (this.opts.onControlsSync) this.opts.onControlsSync();
    }
    reattachAll() {
      this.exploded = false; this.activeDetachedKey = null;
      Object.values(this.modules).forEach(m => { m.detached = false; });
      this.setCameraPreset('overview');
      if (this.opts.onInspect) this.opts.onInspect(null);
      if (this.opts.onStatus) this.opts.onStatus('All substation equipment snapped back into position.');
      if (this.opts.onControlsSync) this.opts.onControlsSync();
    }
    toggleExplode() {
      this.exploded = !this.exploded; this.activeDetachedKey = null;
      Object.values(this.modules).forEach(m => { m.detached = this.exploded; });
      if (this.exploded) { this.setCameraPreset('overview'); if (this.opts.onStatus) this.opts.onStatus('EXPLODED VIEW — Click any lifted module or socket.'); }
      else if (this.opts.onStatus) this.opts.onStatus('All substation modules re-attached.');
      if (this.opts.onInspect) this.opts.onInspect(null);
      if (this.opts.onControlsSync) this.opts.onControlsSync();
    }

    setCameraPreset(name) {
      if (name === 'follow') { this.followTrain = true; this.autoOrbit = false; this.camLerp = null; if (this.opts.onControlsSync) this.opts.onControlsSync(); return; }
      this.followTrain = false;
      const p = CAM_PRESETS[name] || CAM_PRESETS.overview;
      this.camLerp = { pos: new THREE.Vector3(...p.pos), target: new THREE.Vector3(...p.target) };
      if (this.opts.onControlsSync) this.opts.onControlsSync();
    }
    setTraceCircuit(key) { this.traceCircuit = key || 'all'; }

    applyTourStep(idx) {
      this.reattachAll();
      this.tourIdx = (idx + TOUR_STEPS.length) % TOUR_STEPS.length;
      const st = TOUR_STEPS[this.tourIdx];
      this.setEStop(false); this.faultMode = false; this.playing = true;
      if (st.mode === 'express') this.setTrainClass('EXPRESS', false);
      if (st.mode === 'freight') this.setTrainClass('FREIGHT', false);
      if (st.mode === 'fault') this.faultMode = true;
      if (st.mode === 'estop') this.setEStop(true);
      this.setTraceCircuit(st.trace || 'all');
      this.setCameraPreset(st.cam || 'overview');
      if (this.opts.onControlsSync) this.opts.onControlsSync();
      return { idx: this.tourIdx, total: TOUR_STEPS.length, step: st };
    }

    setTrainClass(cls, notify = true) {
      this.trainClass = cls; this.rfidFlash = 1.0;
      const isExp = cls === 'EXPRESS';
      this.cars.forEach((c, idx) => {
        c.userData.bodyMat.color.setHex(isExp ? (idx === 0 ? 0xffffff : 0xf1f5f9) : (idx === 0 ? 0x3f6212 : 0x475569));
        c.userData.stripeMat.color.setHex(isExp ? 0x2563eb : 0xfacc15);
      });
      if (notify && this.opts.onStatus) this.opts.onStatus(`RFID Tag Scanned: ${cls} (${isExp ? '2-zone' : '1-zone'} look-ahead)`);
    }

    setEStop(active) {
      const next = Boolean(active);
      if (next === this.eStop) return;
      this.eStop = next;
      if (this.eStop) {
        this.eStopCoastSpeed = this.playing ? this.speed : 0;
        this.eStopDecelRate = this.eStopCoastSpeed / 5.0; // exact 5-second momentum stop
      } else {
        this.eStopCoastSpeed = 0; this.eStopDecelRate = 0;
      }
      if (this.opts.onStatus) this.opts.onStatus(this.eStop ? 'STATION IS OFF — 0V Cut, 5s Momentum Stop!' : 'E-Stop released — AUTO resumed.');
      if (this.opts.onControlsSync) this.opts.onControlsSync();
    }
    toggleEStop() { this.setEStop(!this.eStop); }
    toggleFault() {
      this.faultMode = !this.faultMode;
      if (this.opts.onStatus) this.opts.onStatus(this.faultMode ? 'FAULT SWITCH ON — FAIL-SAFE ALL-ON Active!' : 'Fault cleared — AUTO resumed.');
      if (this.opts.onControlsSync) this.opts.onControlsSync();
    }
    resetAll() {
      this.setEStop(false); this.faultMode = false; this.playing = true;
      this.followTrain = false; this.traceCircuit = 'all'; this.tourIdx = -1;
      this.pickDetachMode = false; this.trainS = 2.5;
      this.setTrainClass('EXPRESS', false); this.reattachAll();
    }
    resetCamera() { this.setCameraPreset('overview'); }

    handlePick(e) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.scene.children, true);
      for (const h of hits) {
        if (h.object.userData && h.object.userData.socketKey) {
          const sk = h.object.userData.socketKey;
          if (this.modules[sk] && this.modules[sk].detached) { this.reattachModule(sk); return; }
        }
        const key = h.object.userData && h.object.userData.boardKey;
        const modKey = h.object.userData && h.object.userData.modKey;
        if (!key) continue;
        if (this.pickDetachMode && modKey) { this.detachModule(modKey); return; }
        if (key === 'estop') { this.toggleEStop(); return; }
        if (key === 'faultsw') { this.toggleFault(); return; }
        if (modKey) { this.detachModule(modKey); return; }
      }
    }

    updateLogic(dt) {
      const lookAhead = this.trainClass === 'EXPRESS' ? 2 : 1;
      if (this.eStop) {
        if (this.eStopCoastSpeed > 0) {
          this.trainS = (this.trainS + this.eStopCoastSpeed * dt) % TOTAL_LEN;
          this.eStopCoastSpeed = Math.max(0, this.eStopCoastSpeed - this.eStopDecelRate * dt);
        }
      } else if (this.playing) {
        this.trainS = (this.trainS + this.speed * dt) % TOTAL_LEN;
      }

      const frontS = this.trainS;
      const tailS = ((this.trainS - this.coachSpacing * 2) % TOTAL_LEN + TOTAL_LEN) % TOTAL_LEN;
      const frontZ = distToZone(frontS); const tailZ = distToZone(tailS);
      if (frontZ !== this.lastFrontZone) { this.boundaryFlash[frontZ] = 1.0; if (frontZ === 0) this.rfidFlash = 0.85; this.lastFrontZone = frontZ; }
      if (tailZ !== this.lastTailZone) { this.boundaryFlash[tailZ] = 0.92; this.lastTailZone = tailZ; }

      const occ = [0, 0, 0, 0];
      for (let ci = 0; ci < 3; ci++) {
        const cs = ((this.trainS - ci * this.coachSpacing) % TOTAL_LEN + TOTAL_LEN) % TOTAL_LEN;
        occ[distToZone(cs)] += (ci === 1 ? 0 : 1);
      }
      const pre = [false, false, false, false];
      for (let k = 1; k <= lookAhead; k++) pre[(frontZ + k) % 4] = true;

      const tractionMa = this.trainClass === 'EXPRESS' ? 540 : 680;
      let totalW = 0, activeCount = 0;
      for (let i = 0; i < 4; i++) {
        const z = this.zones[i];
        z.axleCount = occ[i];
        if (this.eStop) { z.state = 'ESTOP'; z.energized = false; }
        else if (this.faultMode) { z.state = 'FAILSAFE'; z.energized = true; }
        else if (z.axleCount > 0) { z.state = 'ON'; z.energized = true; }
        else if (pre[i]) { z.state = 'PRE-ON'; z.energized = true; }
        else { z.state = 'OFF'; z.energized = false; }
        z.v = z.energized ? 12.0 : 0.0;
        z.ma = z.energized ? (z.axleCount > 0 ? tractionMa : 150) : 0;
        z.w = (z.v * z.ma) / 1000.0;
        z.kwh += z.w * (dt / 3600) * 60;
        totalW += z.w;
        if (z.energized) activeCount++;
      }
      const baselineW = (12.0 * (tractionMa + 3 * 150)) / 1000.0;
      const savedPct = baselineW > 0 ? Math.max(0, ((baselineW - totalW) / baselineW) * 100) : 0;
      this.telemetry = { activeCount, totalW, baselineW, savedPct, lookAhead };

      this.cars.forEach((car, ci) => {
        const cs = ((this.trainS - ci * this.coachSpacing) % TOTAL_LEN + TOTAL_LEN) % TOTAL_LEN;
        const p = sampleOval(cs);
        car.position.set(p.x, 0, p.z); car.rotation.y = Math.atan2(p.tx, p.tz);
      });
    }

    updateVisuals(dt, t) {
      const blink = Math.floor(t * 4) % 2 === 0;
      Object.values(this.modules).forEach(m => {
        const isSingle = this.activeDetachedKey === m.key;
        const liftH = isSingle ? 3.4 : (m.detached ? 2.55 : 0);
        const targetPos = new THREE.Vector3(m.homePos.x, m.homePos.y + liftH + (m.detached ? Math.sin(t * 2.2) * 0.1 : 0), m.homePos.z + (isSingle ? 0.8 : 0));
        m.group.position.lerp(targetPos, Math.min(1, dt * 6.5));
        if (isSingle) m.group.rotation.y += dt * 0.45;
        else m.group.rotation.y += (m.homeRot.y - m.group.rotation.y) * Math.min(1, dt * 6.5);
        m.padMat.opacity = m.detached ? (0.28 + 0.14 * Math.sin(t * 4)) : 0.0;
        m.edgeMat.opacity = m.detached ? 0.95 : (this.pickDetachMode ? 0.7 : 0.22);
      });

      for (let i = 0; i < 4; i++) {
        const z = this.zones[i];
        const color = z.state === 'ESTOP' ? 0xef4444
          : z.state === 'FAILSAFE' ? 0xfacc15
          : z.state === 'ON' ? 0x22c55e
          : z.state === 'PRE-ON' ? 0x38bdf8
          : 0x475569;
        this.zoneMats[i].color.setHex(color);
        this.zoneGlowMats[i].color.setHex(color);
        this.zoneGlowMats[i].opacity = z.energized ? (z.state === 'ON' ? 0.34 : 0.22) : (z.state === 'ESTOP' ? 0.18 : 0.0);
        this.zonePointLights[i].color.setHex(color);
        this.zonePointLights[i].intensity = z.energized ? (z.state === 'ON' ? 1.05 : 0.6) : 0;

        // VCB cubicle indicators & mechanical flags
        const vr = this.vcbRefs[i];
        const vCol = this.eStop ? 0xef4444 : (z.state === 'FAILSAFE' ? 0xfacc15 : (z.energized ? 0x22c55e : 0xd97706));
        vr.ledMat.color.setHex(vCol);
        vr.flagMat.color.setHex(vCol);
        vr.barMat.color.setHex(z.energized ? color : (this.eStop ? 0x7f1d1d : 0x334155));
        vr.flagMesh.rotation.z = z.energized ? (Math.PI / 2) : 0;

        this.wireRefs.zoneWires[i].forEach(m => m.color.setHex(z.energized ? color : 0x475569));
        this.boundaryFlash[i] = Math.max(0, this.boundaryFlash[i] - dt * 2.2);
        const flashOn = this.boundaryFlash[i] > 0.15;
        this.hallLeds[i].material.color.setHex(flashOn ? 0x22d3ee : 0x1e3a5f);
        this.wireRefs.hallWires[i].forEach(m => m.color.setHex(flashOn ? 0x67e8f9 : 0x0284c7));

        const sa = this.signalAspects[i];
        sa.redM.color.setHex(z.state === 'ESTOP' ? 0xef4444 : 0x2a0f0f);
        sa.yelM.color.setHex((z.state === 'PRE-ON' || z.state === 'FAILSAFE') ? 0xfacc15 : 0x2e250f);
        sa.grnM.color.setHex(z.state === 'ON' ? 0x22c55e : 0x0e2a18);

        const zEl = this.labelEls[`Z${i + 1}`];
        if (zEl) {
          zEl.className = 'wm-label wm-zone ' + (z.state === 'ON' ? 'z-on' : (z.state === 'PRE-ON' ? 'z-pre' : (z.state === 'FAILSAFE' ? 'z-flt' : (z.state === 'ESTOP' ? 'z-est' : ''))));
          zEl.textContent = `Z${i + 1} · ${z.state} · ${z.ma}mA`;
        }
      }

      if (this.headLight) this.headLight.intensity = this.eStop ? 0.08 : 0.9;
      this.xfmrLedMat.color.setHex(this.eStop ? 0xef4444 : (this.faultMode ? 0xfacc15 : 0x22c55e));
      this.protLedMats[0].color.setHex(this.eStop ? 0x3f1010 : 0x22c55e);
      this.protLedMats[1].color.setHex(this.faultMode ? (blink ? 0xfacc15 : 0x713f12) : 0x334155);
      this.protLedMats[2].color.setHex(this.eStop ? 0xef4444 : 0x334155);
      this.protLedMats[3].color.setHex(0x22d3ee);
      this.faultBat.rotation.x = this.faultMode ? (Math.PI / 2 + 0.35) : (Math.PI / 2 - 0.35);

      this.plcLedMats.pwr.color.setHex(0x22c55e);
      this.plcLedMats.run.color.setHex(this.eStop ? 0xd97706 : 0x22c55e);
      this.plcLedMats.com.color.setHex(blink ? 0x22d3ee : 0x0e7490);
      this.plcLedMats.flt.color.setHex((this.faultMode || this.eStop) ? 0xef4444 : 0x3f1010);

      this.faultCap.position.y = this.faultMode ? 1.94 : 2.08;
      this.faultStem.scale.y = this.faultMode ? 0.55 : 1.0;
      this.faultGlowMat.emissiveIntensity = this.faultMode ? (0.85 + 0.45 * Math.sin(t * 7)) : 0.3;
      this.faultIndMat.color.setHex(this.faultMode ? (blink ? 0xfacc15 : 0x713f12) : 0x22c55e);

      this.estopCap.position.y = this.eStop ? 1.94 : 2.08;
      this.estopStem.scale.y = this.eStop ? 0.55 : 1.0;
      this.estopGlowMat.emissiveIntensity = this.eStop ? (0.85 + 0.45 * Math.sin(t * 7)) : 0.25;

      this.busMats.forEach(m => { m.emissive.setHex(this.eStop ? 0x000000 : 0x7c2d12); m.emissiveIntensity = this.eStop ? 0 : 0.22; });
      this.wireRefs.power12.forEach(m => m.color.setHex(this.eStop ? 0x450a0a : 0xd97736));

      const tc = this.traceCircuit;
      this.allWireEntries.forEach(w => {
        const match = tc === 'all' || (tc === 'hall' ? w.listKey === 'hallWires' : w.listKey === tc);
        w.mat.opacity = match ? 0.98 : 0.14;
      });
      this.rfidFlash = Math.max(0, this.rfidFlash - dt * 1.8);
      this.rfidLed.material.color.setHex(this.rfidFlash > 0.1 ? 0x22d3ee : 0x1d4ed8);

      this.pulses.forEach(p => {
        const traceMatch = tc === 'all' || (tc === 'hall' ? p.listKey === 'hallWires' : p.listKey === tc);
        const active = p.listKey === 'power12' ? !this.eStop
          : p.listKey === 'zoneWires' ? this.zones[p.listSubIdx].energized
          : (!this.eStop || p.listKey !== 'spi');
        p.dot.visible = active && traceMatch && this.showWires;
        if (!active) return;
        p.t = (p.t + p.speed * dt) % 1;
        p.dot.position.copy(p.curve.getPointAt(p.t));
      });

      this.wiresGroup.visible = this.showWires;
      this.labelsLayer.style.display = this.showLabels ? '' : 'none';
      if (t - this.lastDisplayTick > 0.16) { this.lastDisplayTick = t; this.drawDisplays(); }
    }

    drawDisplays() {
      const mctx = this.meterCtx;
      mctx.fillStyle = '#071222'; mctx.fillRect(0, 0, 640, 384);
      mctx.strokeStyle = this.eStop ? '#ef4444' : (this.faultMode ? '#eab308' : '#38bdf8');
      mctx.lineWidth = 6; mctx.strokeRect(6, 6, 628, 372);
      mctx.fillStyle = '#93c5fd'; mctx.font = 'bold 26px monospace';
      mctx.fillText(`TSS-01 · 3-PH METER [${this.trainClass === 'EXPRESS' ? 'EXP·2Z' : 'FRT·1Z'}]`, 22, 42);
      mctx.fillStyle = '#1e3a5f'; mctx.fillRect(20, 56, 600, 3);

      const totA = this.zones.reduce((a, z) => a + z.ma, 0);
      const totKwh = this.zones.reduce((a, z) => a + z.kwh, 0);
      mctx.font = 'bold 42px monospace';
      mctx.fillStyle = this.eStop ? '#f87171' : '#4ade80';
      mctx.fillText(`${this.eStop ? '0.00' : '12.00'} V`, 28, 118);
      mctx.fillStyle = '#facc15'; mctx.fillText(`${totA} mA`, 320, 118);
      mctx.fillStyle = '#38bdf8'; mctx.fillText(`${this.telemetry.totalW.toFixed(1)} W`, 28, 182);
      mctx.fillStyle = '#e2e8f0'; mctx.font = 'bold 34px monospace';
      mctx.fillText(`SAVE ${this.telemetry.savedPct.toFixed(0)}%`, 320, 180);
      mctx.fillStyle = '#cbd5e1'; mctx.font = 'bold 28px monospace';
      mctx.fillText(`ENERGY: ${totKwh.toFixed(3)} Wh (sim)`, 28, 240);

      this.zones.forEach((z, i) => {
        const bx = 26 + i * 150;
        const barCol = z.state === 'ESTOP' ? '#991b1b' : (z.state === 'FAILSAFE' ? '#a16207' : (z.state === 'ON' ? '#16a34a' : (z.state === 'PRE-ON' ? '#0284c7' : '#334155')));
        mctx.fillStyle = barCol; mctx.fillRect(bx, 278, 136, 74);
        mctx.fillStyle = '#ffffff'; mctx.font = 'bold 20px monospace';
        mctx.fillText(VCB_LABELS[i], bx + 12, 308);
        mctx.font = 'bold 16px monospace';
        mctx.fillText(`Z${i + 1} ${z.state}`, bx + 12, 336);
      });
      this.meterTex.needsUpdate = true;

      const pctx = this.protCtx;
      pctx.fillStyle = '#061a14'; pctx.fillRect(0, 0, 512, 256);
      pctx.strokeStyle = this.eStop ? '#ef4444' : (this.faultMode ? '#facc15' : '#22c55e');
      pctx.lineWidth = 6; pctx.strokeRect(6, 6, 500, 244);
      pctx.fillStyle = '#86efac'; pctx.font = 'bold 26px monospace';
      pctx.fillText('ANSI 50/51/21 · 87T', 24, 44);
      pctx.font = 'bold 34px monospace';
      pctx.fillStyle = this.eStop ? '#f87171' : (this.faultMode ? '#facc15' : '#4ade80');
      pctx.fillText(this.eStop ? 'STATION IS OFF' : (this.faultMode ? 'FAIL-SAFE ON' : 'NORMAL · OK'), 24, 118);
      pctx.fillStyle = '#cbd5e1'; pctx.font = 'bold 22px monospace';
      pctx.fillText(`INTERLOCK: ${this.eStop ? 'OPEN (0V)' : 'PERMITTED'}`, 24, 174);
      pctx.fillStyle = '#93c5fd';
      pctx.fillText(`CLOSED VCBs: ${this.telemetry.activeCount} / 4`, 24, 218);
      this.protTex.needsUpdate = true;
    }

    projectLabels() {
      if (!this.showLabels) return;
      const w = this.container.clientWidth, h = this.container.clientHeight;
      if (!w || !h) return;
      const v = new THREE.Vector3();
      this.labelAnchors.forEach(a => {
        const el = this.labelEls[a.id];
        if (a.modKey && this.modules[a.modKey]) {
          const m = this.modules[a.modKey];
          v.set(m.group.position.x, m.group.position.y + (m.detached ? 2.1 : (a.pos.y - m.homePos.y)), m.group.position.z);
        } else v.copy(a.pos);
        v.project(this.camera);
        if (v.z > 1 || v.z < -1) { el.style.display = 'none'; return; }
        el.style.display = '';
        el.style.left = ((v.x * 0.5 + 0.5) * w).toFixed(1) + 'px';
        el.style.top = ((-v.y * 0.5 + 0.5) * h).toFixed(1) + 'px';
      });
    }

    onResize() {
      const w = this.container.clientWidth, h = this.container.clientHeight;
      if (!w || !h) return;
      this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.renderer.setSize(w, h);
    }

    animate() {
      if (this.disposed) return;
      this.animId = requestAnimationFrame(() => this.animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;
      this.updateLogic(dt);
      this.updateVisuals(dt, t);

      if (this.followTrain && this.cars[0]) {
        const p = this.cars[0].position;
        this.controls.target.lerp(new THREE.Vector3(p.x, 0.8, p.z), Math.min(1, dt * 4.5));
        this.camera.position.lerp(new THREE.Vector3(p.x * 0.85, 5.2, p.z + 6.8), Math.min(1, dt * 3.5));
      } else if (this.autoOrbit) {
        const off = this.camera.position.clone().sub(this.controls.target);
        off.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.28);
        this.camera.position.copy(this.controls.target).add(off);
      } else if (this.camLerp) {
        this.camera.position.lerp(this.camLerp.pos, Math.min(1, dt * 5.2));
        this.controls.target.lerp(this.camLerp.target, Math.min(1, dt * 5.2));
        if (this.camera.position.distanceTo(this.camLerp.pos) < 0.08 && this.controls.target.distanceTo(this.camLerp.target) < 0.08) this.camLerp = null;
      }
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.projectLabels();
      if (this.opts.onTelemetry) this.opts.onTelemetry(this.telemetry, this.zones, this);
    }
  }

  window.OctopusWiredModel3D = WiredModel3D;
})();

// OCTOPUS RAIL — Option B Tabletop Diorama 3D Scene (Three.js r128)
// Matches the dark-wood framed scale-model reference with Warm Dusk/Night + Day/Studio toggle.
(function () {
  const DATA = window.OCTOPUS_DATA;
  const { HS, R_OUT, R_IN, ST_Z, ST_HX, baseW, baseD } = DATA.diorama;

  class OctopusScene3D {
    constructor(container, simEngine, callbacks) {
      this.container = container;
      this.sim = simEngine;
      this.cb = callbacks || {};
      this.isDay = false;
      this.showConnections = false;
      this.showWires = false;
      this.showLabels = true;
      this.autoOrbit = false;
      this.camPreset = 'corridor';
      this.followTrainId = 'TR-01';
      this.camAnim = null;

      this.zoneVisuals = {};
      this.signalLights = [];
      this.flowParticles = [];
      this.hwWiresGroup = new THREE.Group();
      this.hwWiresGroup.visible = false;
      this.hwZoneWires = [];
      this.hwBackbonePulses = [];
      this.hwTrainLines = [];
      this.pickables = [];
      this.trainSets = {};
      this.streetLamps = [];

      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();
      this.downPos = { x: 0, y: 0 };

      this.init();
      this.buildDioramaBaseAndRoads();
      this.buildTracksAndOHEFromData();
      this.buildIslandStation();
      this.buildTractionSubstationAndTower();
      this.buildControlTowerAndCity();
      this.buildTreesAndLamps();
      this.buildSignals();
      this.buildAllTrains();
      this.buildParkedYardTrain();
      this.buildConnectionFlows();
      this.buildHardwareWorkflowWires();
      this.bindPicking();

      this.lastFrame = performance.now();
      requestAnimationFrame(() => this.animate());
    }

    init() {
      const w = this.container.clientWidth || 1000;
      const h = this.container.clientHeight || 600;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x040914);
      this.scene.fog = new THREE.FogExp2(0x040914, 0.0014);

      // Wide unclipped framing — all 16 zone badges visible at 1280×800!
      this.camera = new THREE.PerspectiveCamera(44, w / h, 0.5, 760);
      this.camera.position.set(0, 102, 174);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.24;
      this.container.appendChild(this.renderer.domElement);

      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.06;
      this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
      this.controls.minDistance = 12;
      this.controls.maxDistance = 380;
      this.controls.target.set(0, 1.5, 0);
      this.controls.addEventListener('start', () => {
        if (this.autoOrbit && this.cb.onOrbitStop) this.cb.onOrbitStop();
        this.autoOrbit = false;
        this.camAnim = null;
      });

      // Crisp deep-night atmospheric lighting (makes glowing OHE, signals & headlights pop!)
      this.hemi = new THREE.HemisphereLight(0x3a5482, 0x060b16, 0.62);
      this.scene.add(this.hemi);

      this.sun = new THREE.DirectionalLight(0x93c5fd, 0.68);
      this.sun.position.set(55, 95, 65);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      this.sun.shadow.camera.left = -140;
      this.sun.shadow.camera.right = 140;
      this.sun.shadow.camera.top = 95;
      this.sun.shadow.camera.bottom = -95;
      this.scene.add(this.sun);

      this.rim = new THREE.DirectionalLight(0x38bdf8, 0.34);
      this.rim.position.set(-70, 30, -60);
      this.scene.add(this.rim);

      window.addEventListener('resize', () => this.onResize());
    }

    setDayMode(day) {
      this.isDay = Boolean(day);
      if (this.isDay) {
        this.scene.background.setHex(0x1e2b42);
        this.scene.fog.color.setHex(0x1e2b42);
        this.hemi.intensity = 1.1;
        this.hemi.color.setHex(0xe2e8f0);
        this.sun.intensity = 1.15;
        this.sun.color.setHex(0xfff5e4);
      } else {
        this.scene.background.setHex(0x040914);
        this.scene.fog.color.setHex(0x040914);
        this.hemi.intensity = 0.62;
        this.hemi.color.setHex(0x3a5482);
        this.sun.intensity = 0.68;
        this.sun.color.setHex(0x93c5fd);
      }
    }

    onResize() {
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (!w || !h) return;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    mat(color, rough = 0.6, metal = 0.2, extra = {}) {
      return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra));
    }

    tag(mesh, kind, id) {
      mesh.userData = { kind, id };
      this.pickables.push(mesh);
      return mesh;
    }

    box(w, h, d, color, x, y, z, rough = 0.55, metal = 0.2, hwId = null, extra = {}) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.mat(color, rough, metal, extra));
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
      return hwId ? this.tag(m, 'hardware', hwId) : m;
    }

    cyl(rt, rb, h, seg, color, x, y, z, rough = 0.5, metal = 0.25, hwId = null, extra = {}) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), this.mat(color, rough, metal, extra));
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
      return hwId ? this.tag(m, 'hardware', hwId) : m;
    }

    buildDioramaBaseAndRoads() {
      // Sleek dark obsidian-navy architectural ground (no distracting grass/trees/wooden box!)
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(580, 420), this.mat(0x070e1c, 0.88, 0.14));
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.05;
      ground.receiveShadow = true;
      this.scene.add(ground);

      // Subtle precision engineering grid
      const grid = new THREE.GridHelper(380, 76, 0x162947, 0x0d1a30);
      grid.position.y = 0.01;
      this.scene.add(grid);

      // Dark asphalt perimeter & cross-campus access strips scaled to 228m × 88m
      const roadCol = 0x121b2b;
      this.box(240, 0.1, 5.2, roadCol, 0, 0.05, 54.0, 0.85, 0.12);
      this.box(4.8, 0.1, 92, roadCol, -36.0, 0.05, 8.0, 0.85, 0.12);
      this.box(4.8, 0.1, 92, roadCol, 36.0, 0.05, 8.0, 0.85, 0.12);

      // Crisp subtle lane dashes & zebra crossings
      const dashMat = this.mat(0x64748b, 0.6, 0.2);
      for (let rx = -108; rx <= 108; rx += 8) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.04, 0.16), dashMat);
        s.position.set(rx, 0.12, 54.0);
        this.scene.add(s);
      }
      [[-36, 48.8], [-36, 29.0], [36, 48.8], [36, 29.0]].forEach(([zx, zz]) => {
        for (let k = -1.6; k <= 1.6; k += 0.8) {
          const zbar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 1.8), dashMat);
          zbar.position.set(zx + k, 0.13, zz);
          this.scene.add(zbar);
        }
      });

      // Explicit Glowing Red/White Neutral Section Boundary Dividers (separates zones unmistakably!)
      (DATA.neutralDividers || []).forEach(([nx, nz]) => {
        this.box(0.55, 0.35, 3.8, 0xef4444, nx, 0.32, nz, 0.4, 0.3, null, { emissive: 0x991b1b, emissiveIntensity: 0.7 });
        this.box(0.42, 0.38, 0.42, 0xffffff, nx, 7.35, nz, 0.3, 0.2, null, { emissive: 0xef4444, emissiveIntensity: 0.85 });
      });

      // Subtle dark starfield for atmospheric night depth
      const pts = [];
      for (let i = 0; i < 360; i++) pts.push((Math.random() - 0.5) * 420, 32 + Math.random() * 110, (Math.random() - 0.5) * 320);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      this.scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.65, transparent: true, opacity: 0.42 })));
    }

    // Build curved/straight ballast, sleepers, specular rails & OHE directly from exact polylines!
    buildTracksAndOHEFromData() {
      const railMat = this.mat(0xb8c4d4, 0.2, 0.9);
      const sleeperMat = this.mat(0x3f4756, 0.92, 0.05);
      const ballastMat = this.mat(0x52525b, 0.96, 0.02);

      DATA.trackSegments.forEach(seg => {
        const pts = seg.pts;
        if (!this.zoneVisuals[seg.zone]) {
          this.zoneVisuals[seg.zone] = { wires: [], beacons: [], lights: [], pulses: [] };
        }
        const vis = this.zoneVisuals[seg.zone];

        const contactMat = new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0xfbbf24, emissiveIntensity: 0, roughness: 0.25, metalness: 0.7 });
        const catMat = new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0xf59e0b, emissiveIntensity: 0, roughness: 0.3, metalness: 0.65 });

        for (let i = 0; i < pts.length - 1; i++) {
          const [x1, z1] = pts[i];
          const [x2, z2] = pts[i + 1];
          const dx = x2 - x1, dz = z2 - z1;
          const len = Math.hypot(dx, dz);
          if (len < 0.05) continue;
          const ang = Math.atan2(dz, dx);
          const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;

          // Ballast bed
          const bal = new THREE.Mesh(new THREE.BoxGeometry(len + 0.35, 0.28, 3.6), ballastMat);
          bal.position.set(mx, 0.24, mz);
          bal.rotation.y = -ang;
          bal.receiveShadow = true;
          this.scene.add(bal);

          // Sleepers
          const sCount = Math.max(1, Math.round(len / 1.9));
          for (let j = 0; j < sCount; j++) {
            const u = (j + 0.5) / sCount;
            const sl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 2.55), sleeperMat);
            sl.position.set(x1 + dx * u, 0.4, z1 + dz * u);
            sl.rotation.y = -ang;
            this.scene.add(sl);
          }

          // Dual steel running rails
          const nx = -Math.sin(ang) * 0.92, nz = Math.cos(ang) * 0.92;
          const rGeo = new THREE.BoxGeometry(len + 0.12, 0.15, 0.12);
          const r1 = new THREE.Mesh(rGeo, railMat);
          r1.position.set(mx + nx, 0.52, mz + nz); r1.rotation.y = -ang; this.scene.add(r1);
          const r2 = new THREE.Mesh(rGeo, railMat);
          r2.position.set(mx - nx, 0.52, mz - nz); r2.rotation.y = -ang; this.scene.add(r2);

          // OHE Contact & Catenary wire segments strictly tracking the curve!
          const cw = new THREE.Mesh(new THREE.BoxGeometry(len + 0.15, 0.13, 0.13), contactMat);
          cw.position.set(mx, 6.85, mz); cw.rotation.y = -ang;
          this.scene.add(cw); this.tag(cw, 'section', seg.zone);

          const cat = new THREE.Mesh(new THREE.BoxGeometry(len + 0.15, 0.08, 0.08), catMat);
          cat.position.set(mx, 7.82, mz); cat.rotation.y = -ang;
          this.scene.add(cat);
          vis.wires.push(cw, cat);
        }

        // OHE Masts spaced smoothly along seg.pts
        const mastStep = Math.max(2, Math.floor(pts.length / 4));
        for (let m = mastStep; m < pts.length; m += mastStep) {
          const [px, pz] = pts[m];
          const [qx, qz] = pts[Math.max(0, m - 1)];
          const ang = Math.atan2(pz - qz, px - qx);
          const nx = -Math.sin(ang) * 2.55 * seg.mastSide;
          const nz = Math.cos(ang) * 2.55 * seg.mastSide;
          this.box(0.24, 8.4, 0.24, 0x64748b, px + nx, 4.2, pz + nz, 0.45, 0.65, 'pwr_vcb');
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2.75), this.mat(0x94a3b8, 0.4, 0.6));
          arm.position.set(px + nx * 0.5, 6.85, pz + nz * 0.5);
          arm.rotation.y = -ang;
          this.scene.add(arm);
        }

        // Zone Beacon + Localized Glow Pool Light at segment midpoint
        const midPt = pts[Math.floor(pts.length / 2)];
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 10), new THREE.MeshBasicMaterial({ color: 0x334155 }));
        beacon.position.set(midPt[0], 8.65, midPt[1]);
        this.scene.add(beacon);
        this.tag(beacon, 'section', seg.zone);
        vis.beacons.push(beacon);

        const pool = new THREE.PointLight(0xfef08a, 0, 24);
        pool.position.set(midPt[0], 6.4, midPt[1]);
        this.scene.add(pool);
        vis.lights.push(pool);

        // Moving subtle pulse beads inside this curved segment
        for (let p = 0; p < 3; p++) {
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
          bead.visible = false;
          this.scene.add(bead);
          vis.pulses.push({ mesh: bead, pts, t: p / 3 });
        }
      });
    }

    buildIslandStation() {
      // Spacious 48m dual-canopy Island Station centered symmetrically on BYP_ST (z = ST_Z = 16.0)
      const pN = ST_Z - 4.8, pS = ST_Z + 4.8;
      this.box(46, 1.15, 4.4, 0x1e293b, 0, 0.68, pN, 0.85, 0.15, 'det_axle');
      this.box(46, 1.15, 4.4, 0x1e293b, 0, 0.68, pS, 0.85, 0.15, 'det_axle');
      this.box(46, 0.09, 0.34, 0xfacc15, 0, 1.28, pN + 2.0, 0.4, 0.1, null, { emissive: 0xca8a04, emissiveIntensity: 0.45 });
      this.box(46, 0.09, 0.34, 0xfacc15, 0, 1.28, pS - 2.0, 0.4, 0.1, null, { emissive: 0xca8a04, emissiveIntensity: 0.45 });

      [-18, -6, 6, 18].forEach(px => {
        this.cyl(0.18, 0.18, 3.6, 8, 0x475569, px, 3.0, pN);
        this.cyl(0.18, 0.18, 3.6, 8, 0x475569, px, 3.0, pS);
      });
      this.box(44, 0.28, 4.2, 0x1d4ed8, 0, 4.8, pN, 0.4, 0.35);
      this.box(44, 0.28, 4.2, 0x1d4ed8, 0, 4.8, pS, 0.4, 0.35);
      this.box(40, 0.09, 0.28, 0xfef3c7, 0, 4.6, pN, 0.2, 0.1, null, { emissive: 0xfef08a, emissiveIntensity: 1.05 });
      this.box(40, 0.09, 0.28, 0xfef3c7, 0, 4.6, pS, 0.2, 0.1, null, { emissive: 0xfef08a, emissiveIntensity: 1.05 });

      const stL = new THREE.PointLight(0xfef08a, 1.35, 38);
      stL.position.set(0, 4.4, ST_Z);
      this.scene.add(stL);
    }

    buildTractionSubstationAndTower() {
      // Left Interior Campus (x: -66..-44) — Larger TSS Building + Transformer + Tall Lattice Tower
      this.box(22, 0.35, 22, 0x151e2f, -54, 0.18, -3, 0.85, 0.15, 'pwr_grid');
      this.box(12.5, 6.4, 9.2, 0x1e2a40, -58.0, 3.45, 2.0, 0.55, 0.28, 'ctl_plc');
      this.box(12.9, 0.5, 9.6, 0x0f172a, -58.0, 6.8, 2.0, 0.55, 0.35);
      [-61.5, -58.0, -54.5].forEach(wx => {
        this.box(1.9, 1.7, 0.14, 0x38bdf8, wx, 4.1, 6.65, 0.2, 0.1, null, { emissive: 0x0284c7, emissiveIntensity: 0.8 });
      });

      this.box(5.6, 4.2, 4.0, 0x475569, -49, 2.4, -7.5, 0.45, 0.6, 'pwr_tx');
      for (let rx = -51.4; rx <= -46.6; rx += 0.72) this.box(0.18, 3.2, 5.2, 0x64748b, rx, 2.4, -7.5, 0.5, 0.5, 'pwr_tx');
      const cons = this.cyl(0.68, 0.68, 3.8, 12, 0x1d4ed8, -49, 5.5, -6.5, 0.4, 0.5, 'pwr_tx');
      cons.rotation.z = Math.PI / 2;
      [-50.2, -49.0, -47.8].forEach(bx => this.cyl(0.15, 0.22, 1.6, 8, 0xb91c1c, bx, 5.1, -8.5, 0.3, 0.2, 'mon_vtct'));

      [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([dx, dz]) => {
        this.box(0.3, 24.0, 0.3, 0x94a3b8, -47 + dx, 12.2, 4.0 + dz, 0.45, 0.7, 'pwr_grid');
      });
      [6, 11, 16, 21].forEach(hy => this.box(3.5, 0.26, 3.5, 0xcbd5e1, -47, hy, 4.0, 0.5, 0.65, 'pwr_grid'));
      this.box(11.0, 0.36, 0.52, 0xcbd5e1, -47, 19.5, 4.0, 0.45, 0.7, 'pwr_grid');
      this.box(8.2, 0.32, 0.48, 0xcbd5e1, -47, 22.8, 4.0, 0.45, 0.7, 'pwr_grid');

      const tssL = new THREE.PointLight(0xe0f2fe, 1.25, 34);
      tssL.position.set(-54, 9.5, 0);
      this.scene.add(tssL);
    }

    buildControlTowerAndCity() {
      // Right Interior Campus (x: +48..+72) — Larger Control Tower & City Skyline
      this.box(8.8, 8.2, 8.8, 0x162033, 50, 4.1, -4.5, 0.55, 0.3, 'com_fw');
      this.box(10.6, 3.6, 10.6, 0x0f2b5c, 50, 9.8, -4.5, 0.2, 0.5, 'com_fw', { emissive: 0x2563eb, emissiveIntensity: 0.78 });
      this.box(11.4, 0.5, 11.4, 0x0f172a, 50, 11.9, -4.5, 0.5, 0.35);

      [
        { x: 64, z: -8, w: 8.2, h: 12.5, d: 8.2, c: 0x182338 },
        { x: 75, z: -2, w: 7.4, h: 9.2, d: 7.4, c: 0x131c2e },
        { x: 64, z: 7, w: 8.2, h: 8.2, d: 6.8, c: 0x1a263c }
      ].forEach(b => {
        this.box(b.w, b.h, b.d, b.c, b.x, b.h / 2, b.z, 0.55, 0.25);
        for (let wy = 2.4; wy < b.h - 1.5; wy += 2.4) {
          this.box(b.w - 1.4, 0.8, b.d + 0.14, 0xfef3c7, b.x, wy, b.z, 0.2, 0.1, null, { emissive: 0xf59e0b, emissiveIntensity: 0.55 });
        }
      });

      this.cyl(0.35, 0.44, 11.0, 8, 0x334155, 76, 5.5, -13);
      this.cyl(2.8, 2.4, 3.8, 14, 0x1e293b, 76, 12.2, -13);

      // Glowing circular plaza feature
      this.cyl(5.2, 5.2, 0.28, 20, 0x1e293b, 55, 0.2, 13.0);
      this.cyl(4.2, 4.2, 0.32, 20, 0x0ea5e9, 55, 0.25, 13.0, 0.15, 0.4, null, { emissive: 0x0284c7, emissiveIntensity: 0.78 });
    }

    buildTreesAndLamps() {
      // Subtle sleek street light bollards along wide front perimeter strip
      for (let lx = -96; lx <= 96; lx += 24) {
        this.cyl(0.08, 0.1, 4.2, 6, 0x1e293b, lx, 2.1, 50.8);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde68a }));
        bulb.position.set(lx, 4.3, 50.8);
        this.scene.add(bulb);
        this.streetLamps.push(bulb);
      }
    }

    buildSignals() {
      // Dynamic block signals tied to real electrical zone occupancy + explicit junction interlock signals!
      const specs = [
        { x: -70, z: 39.2, zone: 'OUT_SW', next: 'OUT_SE' },
        { x: 0,   z: 39.2, zone: 'OUT_SE', next: 'OUT_E' },
        { x: 70,  z: 39.2, zone: 'OUT_E',  next: 'OUT_NE' },
        { x: -70, z: -39.2, zone: 'OUT_W',  next: 'OUT_SW' },
        { x: 0,   z: -39.2, zone: 'OUT_NW', next: 'OUT_W' },
        { x: 70,  z: -39.2, zone: 'OUT_NE', next: 'OUT_NW' },
        { x: -70, z: 29.8, zone: 'IN_W',   next: 'IN_NW', jct: 'JCT_WEST' },
        { x: 70,  z: 29.8, zone: 'IN_SE',  next: 'BYP_E', jct: 'JCT_EAST' }
      ];
      specs.forEach(s => {
        this.cyl(0.13, 0.15, 5.8, 8, 0x64748b, s.x, 2.9, s.z, 0.4, 0.6, 'det_axle');
        this.box(0.68, 1.9, 0.48, 0x0f172a, s.x, 5.65, s.z);
        const lampG = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
        const lampY = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
        const lampR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
        const fz = s.z + (s.z >= 0 ? 0.27 : -0.27);
        lampR.position.set(s.x, 6.22, fz);
        lampY.position.set(s.x, 5.65, fz);
        lampG.position.set(s.x, 5.08, fz);
        this.scene.add(lampR, lampY, lampG);
        this.signalLights.push({ ...s, lampR, lampY, lampG });
      });

      // Highlight junction turnout switch plates at JCT_WEST (-70, 34) and JCT_EAST (+70, 34)
      (DATA.junctions || []).forEach(j => {
        const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.3, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(j.x, 0.36, j.z);
        this.scene.add(ring);
        this.junctionRings = this.junctionRings || {};
        this.junctionRings[j.id] = ring;
      });
    }

    addBogies(g, wheelArr) {
      const fMat = this.mat(0x1e293b, 0.55, 0.7), wMat = this.mat(0x64748b, 0.25, 0.9);
      [-2.5, 2.5].forEach(bx => {
        const bg = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.32, 2.0), fMat);
        bg.position.set(bx, 0.88, 0); g.add(bg);
        [-0.75, 0.75].forEach(dx => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 2.1, 12), wMat);
          w.rotation.x = Math.PI / 2; w.position.set(bx + dx, 0.85, 0); g.add(w);
          wheelArr.push(w);
        });
      });
    }

    createLoco(meta, wheels, isLead = true) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.6, 2.2), this.mat(meta.bodyColor, 0.32, 0.35));
      body.position.set(-0.2, 2.25, 0); body.castShadow = true; g.add(body);
      const band = new THREE.Mesh(new THREE.BoxGeometry(7.66, 0.5, 2.24), this.mat(meta.stripeColor, 0.35, 0.2));
      band.position.set(-0.2, 1.85, 0); g.add(band);

      if (meta.style === 'vb') {
        const nose = new THREE.Mesh(new THREE.ConeGeometry(1.12, 2.4, 4), this.mat(meta.bodyColor, 0.25, 0.35));
        nose.rotation.z = -Math.PI / 2; nose.rotation.x = Math.PI / 4; nose.position.set(4.5, 2.08, 0); g.add(nose);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.58, 2.25), this.mat(0x0f172a, 0.15, 0.6));
        glass.position.set(-0.2, 2.58, 0); g.add(glass);
      } else {
        const front = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.4, 2.12), this.mat(meta.bodyColor, 0.32, 0.35));
        front.position.set(3.8, 2.12, 0); g.add(front);
        const ws = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 1.78), this.mat(0x0f172a, 0.1, 0.7));
        ws.position.set(4.28, 2.7, 0); g.add(ws);
      }

      if (isLead) {
        const beam = new THREE.SpotLight(0xfef08a, 3.8, 36, Math.PI / 6.5, 0.45, 1.05);
        beam.position.set(4.4, 2.0, 0);
        const tgt = new THREE.Object3D(); tgt.position.set(22, 0.4, 0); g.add(tgt);
        beam.target = tgt; g.add(beam);
      }

      // Pantograph contacting y = 6.85
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.95, 0.1), this.mat(0xf59e0b, 0.3, 0.8));
      p1.position.set(-1.3, 4.75, 0); p1.rotation.z = -0.35; g.add(p1);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.9, 0.09), this.mat(0xf59e0b, 0.3, 0.8));
      p2.position.set(-1.0, 5.95, 0); p2.rotation.z = 0.35; g.add(p2);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 1.45), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      shoe.position.set(-1.0, 6.79, 0); g.add(shoe);

      // Subtle blue-white pantograph contact arc flash light
      const spark = new THREE.PointLight(0xe0f2fe, 0, 9.5);
      spark.position.set(-1.0, 6.82, 0); g.add(spark);
      g.userData.spark = spark;

      this.addBogies(g, wheels);
      return g;
    }

    createCoach(meta, wheels, idx) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.5, 2.15), this.mat(meta.coachColor, 0.36, 0.35));
      body.position.set(0, 2.2, 0); body.castShadow = true; g.add(body);
      const band = new THREE.Mesh(new THREE.BoxGeometry(8.54, 0.36, 2.19), this.mat(meta.stripeColor, 0.35, 0.2));
      band.position.set(0, 1.7, 0); g.add(band);
      for (let wx = -3.2; wx <= 3.2; wx += 1.3) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.6, 2.2), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
        win.position.set(wx, 2.4, 0); g.add(win);
      }
      if (idx === 2) {
        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        tail.position.set(-4.35, 1.85, 0); g.add(tail);
        const tailGlow = new THREE.PointLight(0xef4444, 0.9, 8);
        tailGlow.position.set(-4.75, 1.85, 0); g.add(tailGlow);
      }
      this.addBogies(g, wheels);
      return g;
    }

    buildAllTrains() {
      this.sim.trains.forEach(meta => {
        const wheels = [];
        const cars = [this.createLoco(meta, wheels, true), this.createCoach(meta, wheels, 1), this.createCoach(meta, wheels, 2)];
        cars.forEach(c => {
          c.traverse(n => { if (n.isMesh) { n.userData = { kind: 'train', id: meta.id }; this.pickables.push(n); } });
          this.scene.add(c);
        });
        const gangways = [new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.0, 1.5), this.mat(0x111827, 0.85, 0.1)), new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.0, 1.5), this.mat(0x111827, 0.85, 0.1))];
        gangways.forEach(gw => this.scene.add(gw));
        this.trainSets[meta.id] = { cars, wheels, gangways };
      });
    }

    buildParkedYardTrain() {
      const meta = DATA.trains.find(t => t.id === 'T6') || DATA.trains[3];
      this.parkedTrain = this.createLoco(meta, [], false);
      this.parkedTrain.position.set(0, 0, -21.0);
      this.scene.add(this.parkedTrain);
    }

    buildConnectionFlows() {
      const paths = [
        { type: 'power', color: 0xfbbf24, pts: [[-47, 16, 4.0], [-49, 4.5, -7.5], [-49, 7.0, -34], [0, 7.0, -34]] },
        { type: 'measurement', color: 0x3b82f6, pts: [[-49, 3.0, -7.5], [-58, 4.0, 2.0], [0, 2.5, ST_Z], [50, 9.2, -4.5]] },
        { type: 'occupancy', color: 0x22c55e, pts: [[-70, 1.2, 39.2], [-58, 3.5, 2.0], [50, 9.2, -4.5]] },
        { type: 'control', color: 0xa855f7, pts: [[50, 9.8, -4.5], [0, 5.6, ST_Z], [-58, 4.2, 2.0]] }
      ];
      paths.forEach(p => {
        const curve = new THREE.CatmullRomCurve3(p.pts.map(pt => new THREE.Vector3(...pt)));
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.22, 8, false), new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.6 }));
        tube.visible = false; this.scene.add(tube);
        for (let i = 0; i < 5; i++) {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: p.color }));
          dot.visible = false; this.scene.add(dot);
          this.flowParticles.push({ curve, tube, dot, t: i / 5 });
        }
      });
    }

    buildHardwareWorkflowWires() {
      // Complete hardware-to-train closed-loop wire overlay toggled by "Wires" button
      this.scene.add(this.hwWiresGroup);
      const tssHub = new THREE.Vector3(-58, 5.6, 2.0);
      const txPt = new THREE.Vector3(-49, 4.8, -7.5);
      const towerPt = new THREE.Vector3(50, 9.8, -4.5);

      const addBackbone = (pts, color, radius, speed = 0.28, reverse = false) => {
        const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
        this.hwWiresGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, radius, 6, false), mat));
        for (let i = 0; i < 3; i++) {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(radius * 2.2, 8, 8),
            new THREE.MeshBasicMaterial({ color })
          );
          this.hwWiresGroup.add(dot);
          this.hwBackbonePulses.push({ curve, dot, t: i / 3, speed, reverse });
        }
      };

      // 1) 132kV Grid -> Traction Transformer (amber power in)
      addBackbone([[-47, 19.5, 4.0], [-48, 12.5, -2.0], [-49, 4.8, -7.5]], 0xfbbf24, 0.26, 0.34);
      // 2) Transformer VT/CT -> TSS Hardware Building (cyan metering)
      addBackbone([[-49, 4.6, -7.5], [-54, 6.2, -2.8], [-58, 5.6, 2.0]], 0x38bdf8, 0.22, 0.36);
      // 3) TSS Hardware <-> Control Tower SCADA fiber link (purple control/telemetry)
      addBackbone([[-58, 5.6, 2.0], [-20, 14.5, -8.0], [18, 14.5, -8.0], [50, 9.8, -4.5]], 0xa855f7, 0.24, 0.28);
      // 4) Station & Turnout Axle-Counter Sensing Return -> TSS / Tower (sky-blue occupancy)
      addBackbone([[0, 2.8, ST_Z], [-28, 7.5, 11.0], [-58, 5.2, 2.0]], 0x0ea5e9, 0.18, 0.3);
      addBackbone([[-70, 2.0, R_IN], [-66, 6.0, 19.0], [-58, 5.2, 2.0]], 0x0ea5e9, 0.18, 0.32);
      addBackbone([[70, 2.0, R_IN], [62, 7.5, 15.0], [50, 9.5, -4.5]], 0x0ea5e9, 0.18, 0.32);

      // 5) 16 Live Zone Feeder Wires: TSS Hardware -> Every Track Zone Overhead Line
      DATA.sections.forEach(s => {
        const seg = DATA.trackSegments.find(sg => sg.zone === s.id);
        if (!seg || !seg.pts.length) return;
        const midPt = seg.pts[Math.floor(seg.pts.length / 2)];
        const dest = new THREE.Vector3(midPt[0], 7.0, midPt[1]);
        const isDirectTss = s.feeder && s.feeder.startsWith('TSS');
        const start = isDirectTss ? tssHub : txPt;
        const dist = start.distanceTo(dest);
        const archY = Math.min(26, 9.5 + dist * 0.11);
        const mid = new THREE.Vector3((start.x + dest.x) * 0.5, archY, (start.z + dest.z) * 0.5);
        const curve = new THREE.CatmullRomCurve3([start.clone(), mid, dest]);
        const mat = new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.72 });
        this.hwWiresGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, isDirectTss ? 0.2 : 0.16, 6, false), mat));
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.46, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0x4ade80 })
        );
        this.hwWiresGroup.add(dot);
        this.hwZoneWires.push({ zoneId: s.id, curve, mat, dot, t: Math.random() });
      });

      // 6) Live dynamic sensing/link lines from each running train directly to TSS hardware
      ['TR-01', 'TR-02', 'TR-03', 'TR-04'].forEach(tid => {
        const geo = new THREE.BufferGeometry().setFromPoints([tssHub.clone(), tssHub.clone()]);
        const mat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.8 });
        const line = new THREE.Line(geo, mat);
        line.visible = false;
        this.hwWiresGroup.add(line);
        this.hwTrainLines.push({ tid, line, geo, mat, tssHub });
      });
    }

    bindPicking() {
      const dom = this.renderer.domElement;
      dom.addEventListener('pointerdown', e => { this.downPos = { x: e.clientX, y: e.clientY }; });
      dom.addEventListener('pointerup', e => {
        if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) > 6) return;
        const rect = dom.getBoundingClientRect();
        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.pickables, false);
        if (hits.length > 0 && this.cb.onPick) this.cb.onPick(hits[0].object.userData);
      });
    }

    setCameraPreset(preset) {
      this.camPreset = preset;
      if (preset === 'follow') return;
      const views = {
        corridor: { pos: [0, 102, 174], target: [0, 1.5, 0] },
        reset:    { pos: [0, 102, 174], target: [0, 1.5, 0] },
        top:      { pos: [0, 210, 12], target: [0, 0, 0] },
        side:     { pos: [0, 28, 175], target: [0, 2, 0] },
        tss:      { pos: [-54, 30, 48], target: [-54, 4.0, -2] },
        cabinet:  { pos: [-70, 20, 34], target: [-58, 3.5, 2] },
        server:   { pos: [54, 30, 44], target: [54, 6.0, -4] },
        control:  { pos: [50, 26, 36], target: [50, 8.0, -4.5] }
      };
      const v = views[preset] || views.corridor;
      this.camAnim = { sp: this.camera.position.clone(), ep: new THREE.Vector3(...v.pos), st: this.controls.target.clone(), et: new THREE.Vector3(...v.target), t: 0 };
    }

    projectSectionBadges(badgeEls) {
      const w = this.container.clientWidth, h = this.container.clientHeight;
      if (!w || !h) return;
      DATA.sections.forEach(s => {
        const el = badgeEls[s.id];
        if (!el) return;
        if (!this.showLabels) { el.style.display = 'none'; return; }
        const v = new THREE.Vector3(...s.markerPos);
        v.project(this.camera);
        if (v.z > 1) { el.style.display = 'none'; return; }
        const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
        if (x < 36 || x > w - 36 || y < 24 || y > h - 30) el.style.display = 'none';
        else { el.style.display = 'flex'; el.style.left = x + 'px'; el.style.top = y + 'px'; }
      });
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const now = performance.now();
      const dtSec = Math.min(0.1, (now - this.lastFrame) / 1000);
      this.lastFrame = now;

      this.sim.step(now);
      if (this.cb.onTick) this.cb.onTick(this);
      const w = this.container.clientWidth, h = this.container.clientHeight;
      if (!w || !h) return;

      // Update all 4 independent articulated trains cleanly along closed loops!
      this.sim.trains.forEach(t => {
        const set = this.trainSets[t.id];
        if (!set) return;
        const vis = t.status !== 'STOPPED' || Boolean(t.eStopVisible);
        set.cars.forEach(c => { c.visible = vis; });
        set.gangways.forEach(gw => { gw.visible = vis; });
        if (vis) {
          for (let i = 0; i < 3; i++) {
            const p = t.carPoses[i];
            set.cars[i].position.set(p.x, 0, p.z);
            set.cars[i].rotation.y = p.yaw;
          }
          for (let i = 0; i < 2; i++) {
            const a = t.carPoses[i], b = t.carPoses[i + 1];
            set.gangways[i].position.set((a.x + b.x) / 2, 2.1, (a.z + b.z) / 2);
            set.gangways[i].rotation.y = Math.atan2(-(a.z - b.z), a.x - b.x);
          }
          if (t.actualSpeedKmh > 0) {
            const rd = (t.actualSpeedKmh / 36) * dtSec * t.direction;
            set.wheels.forEach(wh => { wh.rotation.y -= rd * 3.0; });
          }
          // Subtle blue-white pantograph spark on energized moving trains
          const cz = this.sim.zones[t.currentZone];
          const loco = set.cars[0];
          if (loco && loco.userData.spark) {
            loco.userData.spark.intensity = (cz && cz.status === 'ACTIVE' && t.actualSpeedKmh > 5 && Math.random() > 0.72) ? 2.2 : 0.0;
          }
        }
      });

      this.parkedTrain.visible = this.sim.parkedEnabled;

      // Dynamic 3-aspect trackside block & junction signals (RED / YELLOW / GREEN)!
      this.signalLights.forEach(s => {
        const z = this.sim.zones[s.zone];
        const nz = this.sim.zones[s.next];
        const j = s.jct && this.sim.junctions ? this.sim.junctions[s.jct] : null;
        let aspect = 'GREEN';
        if (this.sim.emergencyActive || (z && (z.faultInjected || z.occupied)) || (j && j.state === 'LOCKED' && j.waiting && j.waiting.length > 0)) {
          aspect = 'RED';
        } else if ((nz && (nz.occupied || nz.faultInjected)) || (j && j.state === 'LOCKED')) {
          aspect = 'YELLOW';
        }
        s.lampR.material.color.setHex(aspect === 'RED' ? 0xef4444 : 0x1e293b);
        s.lampY.material.color.setHex(aspect === 'YELLOW' ? 0xeab308 : 0x1e293b);
        s.lampG.material.color.setHex(aspect === 'GREEN' ? 0x22c55e : 0x1e293b);
      });
      if (this.junctionRings && this.sim.junctions) {
        Object.entries(this.junctionRings).forEach(([jid, ring]) => {
          const j = this.sim.junctions[jid];
          if (!j) return;
          ring.material.color.setHex(j.waiting && j.waiting.length ? 0xef4444 : (j.state === 'LOCKED' ? 0xfacc15 : 0x38bdf8));
        });
      }

      // Localized per-zone warm amber OHE illumination!
      DATA.sections.forEach(meta => {
        const z = this.sim.zones[meta.id];
        const vis = this.zoneVisuals[meta.id];
        if (!vis || !z) return;
        const f = z.energizeFactor;
        const isFault = z.status === 'FAULT';
        vis.wires.forEach((wire, idx) => {
          if (isFault) {
            wire.material.color.setHex(0xef4444); wire.material.emissive.setHex(0xdc2626);
            wire.material.emissiveIntensity = 0.75 + 0.55 * Math.sin(now * 0.01);
          } else {
            wire.material.color.setHex(f > 0.2 ? (idx % 2 === 0 ? 0xfef9c3 : 0xfbbf24) : 0x1e293b);
            wire.material.emissive.setHex(z.sharedHold ? 0x06b6d4 : (idx % 2 === 0 ? 0xf59e0b : 0xd97706));
            wire.material.emissiveIntensity = f * (idx % 2 === 0 ? 1.85 : 1.15);
          }
        });
        vis.beacons.forEach(b => b.material.color.setHex(this.sim.emergencyActive ? 0x1e293b : (isFault ? 0xef4444 : (z.sharedHold ? 0x22d3ee : (f > 0.45 ? 0xfbbf24 : 0x1e293b)))));
        vis.lights.forEach(l => { l.color.setHex(z.sharedHold ? 0x22d3ee : 0xfef08a); l.intensity = this.isDay ? f * 0.4 : f * 1.45; });
        vis.pulses.forEach(pl => {
          pl.mesh.visible = !isFault && f > 0.5;
          if (pl.mesh.visible) {
            pl.t = (pl.t + dtSec * 0.35) % 1;
            const fi = pl.t * (pl.pts.length - 1);
            const i0 = Math.floor(fi), u = fi - i0;
            const a = pl.pts[i0], b = pl.pts[Math.min(pl.pts.length - 1, i0 + 1)];
            pl.mesh.position.set(a[0] + (b[0] - a[0]) * u, 6.85, a[1] + (b[1] - a[1]) * u);
          }
        });
      });

      this.flowParticles.forEach(fp => {
        fp.tube.visible = this.showConnections;
        fp.dot.visible = this.showConnections && !this.sim.emergencyActive;
        if (fp.dot.visible) { fp.t = (fp.t + dtSec * 0.25) % 1; fp.dot.position.copy(fp.curve.getPointAt(fp.t)); }
      });

      // Hardware-to-train workflow wires ("Wires" button)
      this.hwWiresGroup.visible = this.showWires;
      if (this.showWires) {
        this.hwBackbonePulses.forEach(bp => {
          bp.dot.visible = !this.sim.emergencyActive;
          if (bp.dot.visible) {
            bp.t = (bp.t + dtSec * bp.speed) % 1;
            const u = bp.reverse ? (1 - bp.t) : bp.t;
            bp.dot.position.copy(bp.curve.getPointAt(u));
          }
        });
        this.hwZoneWires.forEach(zw => {
          const z = this.sim.zones[zw.zoneId];
          if (!z) return;
          const isFault = z.status === 'FAULT';
          const isEStop = z.status === 'SAFE_OFF';
          const isOn = z.status === 'ACTIVE';
          const col = isFault ? 0xef4444 : (isEStop ? 0x7f1d1d : (z.sharedHold ? 0x22d3ee : (isOn ? 0x22c55e : 0x475569)));
          zw.mat.color.setHex(col);
          zw.mat.opacity = (isOn || isFault) ? 0.9 : 0.35;
          zw.dot.visible = isOn && !isFault && !isEStop;
          if (zw.dot.visible) {
            zw.dot.material.color.setHex(z.sharedHold ? 0x67e8f9 : 0x86efac);
            zw.t = (zw.t + dtSec * 0.42) % 1;
            zw.dot.position.copy(zw.curve.getPointAt(zw.t));
          }
        });
        this.hwTrainLines.forEach(tl => {
          const tr = this.sim.getTrain(tl.tid);
          const show = tr && tr.status === 'RUNNING' && tr.carPoses && tr.carPoses[0];
          tl.line.visible = Boolean(show);
          if (show) {
            const p = tr.carPoses[0];
            const pos = tl.geo.attributes.position;
            pos.setXYZ(0, tl.tssHub.x, tl.tssHub.y, tl.tssHub.z);
            pos.setXYZ(1, p.x, 4.4, p.z);
            pos.needsUpdate = true;
            tl.mat.color.setHex(this.sim.emergencyActive ? 0xef4444 : 0x22d3ee);
          }
        });
      }

      if (this.autoOrbit && this.camPreset !== 'follow') {
        const radius = 178;
        const ang = now * 0.00012;
        this.camera.position.set(Math.sin(ang) * radius, 96, Math.cos(ang) * radius);
        this.controls.target.set(0, 1.5, 0);
      } else if (this.camPreset === 'follow') {
        const p = this.sim.getTrain(this.followTrainId).carPoses[0];
        this.camera.position.lerp(new THREE.Vector3(p.x - 16, 16, p.z + 28), 0.06);
        this.controls.target.lerp(new THREE.Vector3(p.x, 2, p.z), 0.08);
      } else if (this.camAnim) {
        this.camAnim.t += 0.04;
        const s = Math.min(1, this.camAnim.t);
        const ease = s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2;
        this.camera.position.lerpVectors(this.camAnim.sp, this.camAnim.ep, ease);
        this.controls.target.lerpVectors(this.camAnim.st, this.camAnim.et, ease);
        if (s >= 1) this.camAnim = null;
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      if (this.cb.onFrame) this.cb.onFrame(this);
    }
  }

  window.OctopusScene3D = OctopusScene3D;
})();

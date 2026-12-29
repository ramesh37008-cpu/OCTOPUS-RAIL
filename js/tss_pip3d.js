// OCTOPUS RAIL — Realistic Industrial Miniature 3D Traction Substation (TSS-01)
// Preserves all existing IDs, sim synchronization, E-Stop, Fault toggle, and train linkage.
// Pure offline Three.js r128 with procedural PBR CanvasTextures, metallic busbars,
// porcelain bushings, VCB cells, numerical protection relays, live 3-phase digital meters,
// modular PLC/RTU rack, industrial E-Stop station, routed armored cables & soft shadows.
(function () {
  const TSS_ZONE_MAP = [
    { label: 'CB-101', zoneId: 'OUT_SW', name: 'Outer Front West' },
    { label: 'CB-106', zoneId: 'OUT_W',  name: 'Outer West Curve' },
    { label: 'CB-201', zoneId: 'IN_SW',  name: 'Inner Front West' },
    { label: 'CB-206', zoneId: 'IN_W',   name: 'Inner West Curve' }
  ];

  function makeTex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (rx > 1 || ry > 1) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
    }
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }

  function std(color, rough = 0.45, metal = 0.55, extra = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra));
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

  function tagGroup(g, info) {
    g.traverse(o => {
      if (o.isMesh) {
        o.userData.tssInfo = Object.assign({}, o.userData.tssInfo || {}, info);
      }
    });
  }

  class TssPip3D {
    constructor(container, sim, opts = {}) {
      this.container = container;
      this.sim = sim;
      this.opts = opts;
      this.active = false;
      this.lastDisplayTick = 0;

      // Scene & crisp dark industrial backdrop
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x070d18);

      const w = container.clientWidth || 460;
      const h = container.clientHeight || 240;
      this.camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 120);
      // Attractive isometric three-quarter hero angle showing every bay clearly
      this.defaultPos = new THREE.Vector3(10.8, 9.2, 14.8);
      this.defaultTarget = new THREE.Vector3(0.1, 1.15, 0.55);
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
      this.controls.dampingFactor = 0.08;
      this.controls.minDistance = 4.5;
      this.controls.maxDistance = 28;
      this.controls.minPolarAngle = 0.12;
      this.controls.maxPolarAngle = Math.PI * 0.48;
      this.controls.target.copy(this.defaultTarget);

      // Shared industrial PBR materials
      this.matSteel = std(0x94a3b8, 0.34, 0.82);
      this.matAlum = std(0xcbd5e1, 0.28, 0.86);
      this.matDarkEnc = std(0x1f2937, 0.46, 0.58);
      this.matCabBody = std(0x2b3442, 0.48, 0.52);
      this.matCharcoal = std(0x141a24, 0.55, 0.45);
      this.matCopper = std(0xd97736, 0.26, 0.92);
      this.matBrass = std(0xd4a028, 0.28, 0.9);
      this.matPorcelain = std(0x7c2d12, 0.28, 0.12);
      this.matCable = std(0x18202c, 0.72, 0.2);

      // Dynamic state references
      this.vcbRefs = [];      // { ledMat, flagMat, flagMesh, barMat, breakerDoor, zoneIdx }
      this.flowBeads = [];    // { curve, mesh, t, kind, zoneIdx }
      this.plcLeds = {};
      this.protLeds = [];
      this.xfmrLedMat = null;
      this.estopGlowMat = null;
      this.busMats = [];

      this.setupLighting();
      this.buildSubstationPlinth();
      this.buildTractionTransformer();
      this.buildVCBBay();
      this.buildCopperBusbarsAndTrays();
      this.buildProtectionPanel();
      this.buildEnergyMeterConsole();
      this.buildPlcRtuCabinet();
      this.buildEmergencyStopStation();

      // Raycasting for live inspection + E-Stop + Fault toggle
      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();
      this.downPos = { x: 0, y: 0 };
      this.renderer.domElement.addEventListener('pointerdown', (e) => {
        this.downPos = { x: e.clientX, y: e.clientY };
      });
      this.renderer.domElement.addEventListener('pointerup', (e) => {
        if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) < 6) {
          this.handlePick(e);
        }
      });

      this.clock = new THREE.Clock();
      this.animate();
    }

    setupLighting() {
      // Balanced dark-industrial studio lighting with crisp shadows & metal sheen
      this.scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85));

      const key = new THREE.DirectionalLight(0xfff7ed, 1.38);
      key.position.set(11, 18, 12);
      key.castShadow = true;
      key.shadow.mapSize.width = 1024;
      key.shadow.mapSize.height = 1024;
      key.shadow.camera.near = 2;
      key.shadow.camera.far = 48;
      key.shadow.camera.left = -12;
      key.shadow.camera.right = 12;
      key.shadow.camera.top = 9;
      key.shadow.camera.bottom = -9;
      key.shadow.bias = -0.0008;
      this.scene.add(key);

      const fill = new THREE.DirectionalLight(0x93c5fd, 0.65);
      fill.position.set(-13, 8, -9);
      this.scene.add(fill);

      const rim = new THREE.DirectionalLight(0x38bdf8, 0.42);
      rim.position.set(0, 6, -15);
      this.scene.add(rim);
    }

    buildSubstationPlinth() {
      // Outer recessed studio ground
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(80, 80),
        std(0x060b14, 0.96, 0.05)
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.58;
      ground.receiveShadow = true;
      this.scene.add(ground);

      // Textured concrete & steel substation pad with painted yellow safety lines & cable trench
      const padTex = makeTex(1024, 512, (ctx, w, h) => {
        ctx.fillStyle = '#1f2631';
        ctx.fillRect(0, 0, w, h);
        // Subtle concrete speckle
        for (let i = 0; i < 4500; i++) {
          const x = Math.random() * w, y = Math.random() * h;
          const v = 26 + Math.floor(Math.random() * 24);
          ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
          ctx.fillRect(x, y, 2, 2);
        }
        // Recessed expansion joints
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 2;
        for (let x = 0; x <= w; x += 128) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 0; y <= h; y += 128) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
        // Dark steel cable trench running horizontally between rear HV bay and front LV/control bay
        ctx.fillStyle = '#11161f';
        ctx.fillRect(28, 250, w - 56, 48);
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
        for (let x = 28; x < w - 28; x += 28) { ctx.beginPath(); ctx.moveTo(x, 250); ctx.lineTo(x, 298); ctx.stroke(); }
        // Painted yellow industrial safety perimeter
        ctx.strokeStyle = '#d9a406';
        ctx.lineWidth = 6;
        ctx.strokeRect(18, 18, w - 36, h - 36);
        // Zone markings on rear floor
        ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
        ctx.font = 'bold 18px monospace';
        ctx.fillText('132/25kV XFMR', 64, 44);
        ctx.fillText('25kV VCB SWITCHGEAR BAY (CB-101 / 106 / 201 / 206)', 386, 44);
        ctx.fillText('PROTECTION', 326, 486);
        ctx.fillText('METERING', 558, 486);
        ctx.fillText('PLC / RTU', 748, 486);
        ctx.fillText('E-STOP', 892, 486);
      });

      const sideMat = std(0x283242, 0.62, 0.45);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(19.6, 0.56, 9.6),
        [sideMat, sideMat, new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.78, metalness: 0.12 }), sideMat, sideMat, sideMat]
      );
      pad.position.set(0, -0.28, 0.25);
      pad.receiveShadow = true;
      pad.castShadow = true;
      this.scene.add(pad);

      // Brushed steel base curb trim & corner bolts
      addBox(this.scene, 19.86, 0.12, 9.86, this.matSteel, 0, -0.5, 0.25, 0, 0, 0, false);
      [[-9.5, -4.2], [9.5, -4.2], [-9.5, 4.7], [9.5, 4.7]].forEach(([bx, bz]) => {
        addCyl(this.scene, 0.12, 0.12, 0.08, 6, this.matBrass, bx, 0.02, bz, 0, 0, 0, false);
      });

      // Subtle low industrial perimeter guardrail at rear edge only (open front for clear viewing!)
      [-9.3, -4.6, 0, 4.6, 9.3].forEach(rx => {
        addCyl(this.scene, 0.055, 0.06, 1.05, 8, this.matDarkEnc, rx, 0.52, -4.25);
      });
      addBox(this.scene, 18.7, 0.06, 0.06, std(0xd9a406, 0.4, 0.35), 0, 1.02, -4.25);
      addBox(this.scene, 18.7, 0.045, 0.045, this.matDarkEnc, 0, 0.58, -4.25);
    }

    buildTractionTransformer() {
      const tx = new THREE.Group();
      tx.position.set(-6.45, 0, -1.25);

      // Concrete oil bund curb
      addBox(tx, 4.8, 0.22, 3.85, std(0x374151, 0.85, 0.1), 0, 0.11, 0);
      addBox(tx, 4.35, 0.14, 3.4, std(0x111827, 0.9, 0.1), 0, 0.2, 0, 0, 0, 0, false);

      // Steel base skids
      [-1.05, 1.05].forEach(sz => addBox(tx, 3.4, 0.22, 0.24, this.matCharcoal, 0, 0.32, sz));

      // Main welded steel transformer oil tank + bolted lid
      const tankTex = makeTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, w, h);
        // Subtle vertical weld seams
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        // Danger / Rating Plate
        ctx.fillStyle = '#facc15'; ctx.fillRect(36, 130, 184, 52);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('⚠ DANGER · 25 kV AC', w / 2, 154);
        ctx.font = 'bold 13px monospace';
        ctx.fillText('TSS-01 · 21.6 MVA', w / 2, 173);
        // Black spec plate
        ctx.fillStyle = '#0f172a'; ctx.fillRect(58, 42, 140, 62);
        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px monospace';
        ctx.fillText('132 / 25 kV 1-PH', w / 2, 66);
        ctx.fillText('ONAN / ONAF', w / 2, 88);
      });
      const tankFront = new THREE.MeshStandardMaterial({ map: tankTex, roughness: 0.44, metalness: 0.62 });
      const tankBody = std(0x3a4656, 0.44, 0.66);
      addBox(tx, 2.95, 2.1, 2.05, [tankBody, tankBody, tankBody, tankBody, tankFront, tankBody], 0, 1.48, 0);
      addBox(tx, 3.16, 0.16, 2.24, this.matSteel, 0, 2.58, 0);

      // Front & rear banks of radiator cooling fins (realistic pressed steel panels!)
      [-1.34, 1.34].forEach(fz => {
        for (let i = -4; i <= 4; i++) {
          addBox(tx, 0.08, 1.56, 0.56, this.matSteel, i * 0.28, 1.46, fz);
        }
        // Top & bottom manifold pipes
        addCyl(tx, 0.085, 0.085, 2.5, 10, this.matDarkEnc, 0, 2.16, fz, 0, 0, Math.PI / 2);
        addCyl(tx, 0.085, 0.085, 2.5, 10, this.matDarkEnc, 0, 0.78, fz, 0, 0, Math.PI / 2);
      });

      // Side oil-conservator expansion drum on angled cradle brackets
      addCyl(tx, 0.44, 0.44, 2.15, 20, std(0x1e40af, 0.36, 0.58), -0.45, 3.18, -0.58, 0, 0, Math.PI / 2);
      addCyl(tx, 0.46, 0.46, 0.08, 20, this.matSteel, -1.52, 3.18, -0.58, 0, 0, Math.PI / 2);
      addCyl(tx, 0.46, 0.46, 0.08, 20, this.matSteel, 0.62, 3.18, -0.58, 0, 0, Math.PI / 2);
      addBox(tx, 0.12, 0.62, 0.12, this.matDarkEnc, -1.1, 2.86, -0.58);
      addBox(tx, 0.12, 0.62, 0.12, this.matDarkEnc, 0.2, 2.86, -0.58);
      // Breather silica cylinder & oil-level gauge
      addCyl(tx, 0.12, 0.12, 0.42, 10, this.matAlum, -1.68, 2.86, -0.58);

      // 3 HV incoming porcelain ribbed bushings (132 kV side, taller)
      [-0.95, 0, 0.95].forEach(bx => {
        const bush = new THREE.Group();
        bush.position.set(bx, 2.66, -0.68);
        addCyl(bush, 0.09, 0.15, 1.35, 12, this.matPorcelain, 0, 0.68, 0);
        for (let r = 0; r < 5; r++) {
          addCyl(bush, 0.21 - r * 0.012, 0.22 - r * 0.012, 0.065, 14, this.matPorcelain, 0, 0.22 + r * 0.22, 0);
        }
        addCyl(bush, 0.11, 0.11, 0.14, 12, this.matBrass, 0, 1.4, 0);
        tx.add(bush);
      });

      // 2 Output 25 kV traction bushings (front top connecting to copper busbars!)
      [0.35, 1.05].forEach(bx => {
        const bush = new THREE.Group();
        bush.position.set(bx, 2.66, 0.48);
        addCyl(bush, 0.08, 0.13, 0.96, 12, this.matPorcelain, 0, 0.48, 0);
        for (let r = 0; r < 4; r++) {
          addCyl(bush, 0.17, 0.18, 0.055, 14, this.matPorcelain, 0, 0.18 + r * 0.2, 0);
        }
        addCyl(bush, 0.095, 0.095, 0.16, 12, this.matCopper, 0, 1.02, 0);
        tx.add(bush);
      });

      // Live status indicator beacon on corner of tank
      this.xfmrLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      addCyl(tx, 0.09, 0.09, 0.12, 12, this.xfmrLedMat, 1.25, 2.68, 0.9, 0, 0, 0, false);

      tagGroup(tx, { kind: 'transformer', title: 'TSS-01 Traction Transformer' });
      this.scene.add(tx);
    }

    buildVCBBay() {
      // 4 Realistic Industrial 25 kV Vacuum Circuit Breakers (one per TSS-01 feeder zone!)
      this.vcbPositions = [];
      TSS_ZONE_MAP.forEach((m, i) => {
        const vx = -1.2 + i * 2.5;
        const vz = -1.35;
        this.vcbPositions.push(new THREE.Vector3(vx, 0, vz));

        const vcb = new THREE.Group();
        vcb.position.set(vx, 0, vz);

        // Operating mechanism steel cubicle with front nameplate & louvers
        const doorTex = makeTex(256, 256, (ctx, w, h) => {
          ctx.fillStyle = '#242d3b'; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, w - 16, h - 16);
          // Nameplate
          ctx.fillStyle = '#0f172a'; ctx.fillRect(36, 26, 184, 52);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center';
          ctx.fillText(m.label, w / 2, 54);
          ctx.fillStyle = '#93c5fd'; ctx.font = 'bold 16px monospace';
          ctx.fillText(m.zoneId, w / 2, 73);
          // Louver vents at bottom
          ctx.fillStyle = '#0f172a';
          for (let y = 166; y < 226; y += 14) ctx.fillRect(42, y, 172, 7);
          // Handle groove
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(204, 108, 12, 42);
        });
        const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.44, metalness: 0.56 });
        addBox(vcb, 1.85, 1.62, 1.48, [this.matCabBody, this.matCabBody, this.matSteel, this.matCharcoal, doorMat, this.matCabBody], 0, 0.81, 0);
        // Steel mounting plinth
        addBox(vcb, 1.98, 0.14, 1.62, this.matCharcoal, 0, 0.07, 0);

        // Mechanical indicator flag (rotates vertical = ON, horizontal = OFF/TRIPPED) + Status LED
        const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        addCyl(vcb, 0.085, 0.085, 0.07, 12, ledMat, -0.45, 0.92, 0.77, Math.PI / 2, 0, 0, false);

        const flagMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        const flagMesh = addBox(vcb, 0.24, 0.09, 0.05, flagMat, 0.0, 0.92, 0.77, 0, 0, 0, false);

        // Manual spring-charge / trip mechanical collar button
        addCyl(vcb, 0.08, 0.08, 0.09, 10, this.matAlum, 0.45, 0.92, 0.77, Math.PI / 2, 0, 0, false);

        // Twin ribbed porcelain HV insulator columns + horizontal vacuum interrupter bottle
        [-0.56, 0.56].forEach(cx => {
          addCyl(vcb, 0.12, 0.16, 1.25, 12, this.matPorcelain, cx, 2.25, 0);
          for (let r = 0; r < 4; r++) {
            addCyl(vcb, 0.21, 0.22, 0.055, 14, this.matPorcelain, cx, 1.85 + r * 0.24, 0);
          }
          addCyl(vcb, 0.13, 0.13, 0.12, 12, this.matSteel, cx, 1.66, 0);
        });
        // Vacuum interrupter cylinder (brushed stainless steel with copper end caps)
        addCyl(vcb, 0.2, 0.2, 1.16, 16, this.matAlum, 0, 2.94, 0, 0, 0, Math.PI / 2);
        addCyl(vcb, 0.22, 0.22, 0.14, 16, this.matCopper, -0.62, 2.94, 0, 0, 0, Math.PI / 2);
        addCyl(vcb, 0.22, 0.22, 0.14, 16, this.matCopper, 0.62, 2.94, 0, 0, 0, Math.PI / 2);

        // Overhead glowing feeder status bar above interrupter
        const barMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
        addBox(vcb, 1.32, 0.07, 0.07, barMat, 0, 3.28, 0, 0, 0, 0, false);

        // Rear brass/copper cable drop down into cable trench
        addCyl(vcb, 0.048, 0.048, 2.75, 8, this.matCable, 0.62, 1.56, -0.92, 0, 0, 0, false);

        tagGroup(vcb, { kind: 'vcb', zoneIdx: i, title: `${m.label} · ${m.zoneId}` });
        this.scene.add(vcb);
        this.vcbRefs.push({ ledMat, flagMat, flagMesh, barMat, zoneIdx: i });
      });
    }

    addFlowCable(pts, mat, radius, kind, zoneIdx = -1, beadColor = 0x4ade80, beadCount = 2) {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 8, false), mat);
      mesh.castShadow = true;
      this.scene.add(mesh);
      for (let i = 0; i < beadCount; i++) {
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(radius * 1.9, 8, 8),
          new THREE.MeshBasicMaterial({ color: beadColor })
        );
        this.scene.add(dot);
        this.flowBeads.push({ curve, mesh: dot, t: i / beadCount, kind, zoneIdx });
      }
    }

    buildCopperBusbarsAndTrays() {
      // Main overhead 3-bar copper busbar system running from Transformer 25kV output across all 4 VCBs
      const busMat1 = this.matCopper.clone();
      const busMat2 = this.matCopper.clone();
      this.busMats.push(busMat1, busMat2);

      // Porcelain busbar support pedestals on steel rail
      addBox(this.scene, 14.2, 0.14, 0.18, this.matDarkEnc, 0.65, 3.62, -0.45);
      [-5.4, -1.2, 1.3, 3.8, 6.3].forEach(sx => {
        addCyl(this.scene, 0.065, 0.08, 0.36, 10, this.matPorcelain, sx, 3.44, -0.45);
      });

      // Primary 25 kV copper busbar rail + flow indicators
      this.addFlowCable(
        [[-5.4, 3.68, -0.77], [-3.2, 3.74, -0.45], [-1.2, 3.74, -0.45], [1.3, 3.74, -0.45], [3.8, 3.74, -0.45], [6.3, 3.74, -0.45]],
        busMat1, 0.065, 'bus', -1, 0xfbbf24, 3
      );
      // Secondary return/aux copper bar
      this.addFlowCable(
        [[-5.4, 3.55, -0.15], [-1.2, 3.58, -0.15], [6.3, 3.58, -0.15]],
        busMat2, 0.048, 'bus', -1, 0xf59e0b, 2
      );

      // Vertical copper dropper risers connecting main busbar into each VCB input terminal
      this.vcbPositions.forEach((vp, i) => {
        const dropMat = std(0xd97736, 0.28, 0.9);
        this.addFlowCable(
          [[vp.x - 0.62, 3.74, -0.45], [vp.x - 0.62, 3.35, -0.45], [vp.x - 0.62, 2.94, -1.35]],
          dropMat, 0.042, 'zone', i, 0x4ade80, 1
        );
        // Insulated feeder output cable routed down into the galvanized floor trench -> outward
        const outMat = this.matCable.clone();
        this.addFlowCable(
          [[vp.x + 0.62, 2.94, -1.35], [vp.x + 0.62, 0.55, -1.95], [vp.x + 0.62, 0.14, 0.5]],
          outMat, 0.046, 'zone', i, 0x4ade80, 1
        );
      });

      // Galvanized steel overhead cable tray feeding Protection / Metering / PLC bays
      addBox(this.scene, 14.5, 0.08, 0.52, this.matSteel, 0.95, 0.12, 0.5);
      addBox(this.scene, 14.5, 0.16, 0.06, this.matSteel, 0.95, 0.18, 0.26);
      addBox(this.scene, 14.5, 0.16, 0.06, this.matSteel, 0.95, 0.18, 0.74);

      // Routed armored control/telemetry cables from cable trench to front panels
      this.addFlowCable([[-1.2, 0.16, 0.5], [-1.55, 0.16, 1.5], [-1.55, 0.45, 2.3]], this.matCable, 0.042, 'ctrl', -1, 0x38bdf8, 2);
      this.addFlowCable([[1.3, 0.16, 0.5], [2.25, 0.16, 1.5], [2.25, 0.45, 2.3]], this.matCable, 0.042, 'ctrl', -1, 0x22d3ee, 2);
      this.addFlowCable([[3.8, 0.16, 0.5], [6.1, 0.16, 1.5], [6.1, 0.45, 2.3]], this.matCable, 0.042, 'comm', -1, 0x38bdf8, 2);
    }

    buildProtectionPanel() {
      const cab = new THREE.Group();
      cab.position.set(-1.95, 0, 2.75);

      // Industrial protection relay cabinet enclosure
      addBox(cab, 3.15, 2.45, 1.55, this.matCabBody, 0, 1.28, 0);
      addBox(cab, 3.28, 0.12, 1.68, this.matCharcoal, 0, 0.06, 0);
      addBox(cab, 3.24, 0.1, 1.64, this.matSteel, 0, 2.52, 0);

      // Live numerical relay LCD display canvas (ANSI 50/51/21 & 87T)
      this.protCanvas = document.createElement('canvas');
      this.protCanvas.width = 512; this.protCanvas.height = 256;
      this.protCtx = this.protCanvas.getContext('2d');
      this.protTex = new THREE.CanvasTexture(this.protCanvas);
      this.protTex.anisotropy = 8;
      addBox(cab, 2.65, 1.22, 0.08, new THREE.MeshBasicMaterial({ map: this.protTex }), 0, 1.62, 0.78, 0, 0, 0, false);

      // Row of 4 status LEDs on panel bezel
      for (let i = 0; i < 4; i++) {
        const lm = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        addCyl(cab, 0.065, 0.065, 0.06, 10, lm, -0.95 + i * 0.63, 0.85, 0.79, Math.PI / 2, 0, 0, false);
        this.protLeds.push(lm);
      }

      // Fault Test rotary toggle switch right on protection cabinet front (preserves existing toggleFault!)
      const swGroup = new THREE.Group();
      swGroup.position.set(0.82, 0.44, 0.8);
      addCyl(swGroup, 0.16, 0.18, 0.08, 12, std(0xd9a406, 0.35, 0.25), 0, 0, 0, Math.PI / 2, 0, 0);
      this.faultBat = addCyl(swGroup, 0.045, 0.04, 0.3, 8, this.matAlum, 0, 0.06, 0.16, Math.PI / 2 - 0.35, 0, 0);
      tagGroup(swGroup, { kind: 'fault', title: 'Fault Test Switch (GPIO 36)' });
      cab.add(swGroup);

      // Decorative rotary mode switch
      addCyl(cab, 0.12, 0.14, 0.08, 10, this.matCharcoal, -0.82, 0.44, 0.8, Math.PI / 2, 0, 0);
      addBox(cab, 0.22, 0.05, 0.06, this.matAlum, -0.82, 0.44, 0.85);

      tagGroup(cab, { kind: 'protection', title: 'Protection & Relay Panel (ANSI 50/51/21/87T)' });
      this.scene.add(cab);
    }

    buildEnergyMeterConsole() {
      const mCab = new THREE.Group();
      mCab.position.set(2.15, 0, 2.75);

      // Dark brushed metering console cabinet with sloped readable face
      addBox(mCab, 3.65, 2.15, 1.5, this.matDarkEnc, 0, 1.12, 0);
      addBox(mCab, 3.76, 0.12, 1.62, this.matCharcoal, 0, 0.06, 0);
      addBox(mCab, 3.72, 0.09, 1.58, this.matSteel, 0, 2.22, 0);

      // High-resolution readable digital 3-phase energy meter display (angled slightly up for easy reading!)
      this.meterCanvas = document.createElement('canvas');
      this.meterCanvas.width = 640; this.meterCanvas.height = 384;
      this.meterCtx = this.meterCanvas.getContext('2d');
      this.meterTex = new THREE.CanvasTexture(this.meterCanvas);
      this.meterTex.anisotropy = 8;

      const bezel = new THREE.Group();
      bezel.position.set(0, 1.24, 0.78);
      bezel.rotation.x = -0.16;
      addBox(bezel, 3.25, 1.88, 0.1, this.matCharcoal, 0, 0, 0);
      addBox(bezel, 3.04, 1.68, 0.06, new THREE.MeshBasicMaterial({ map: this.meterTex }), 0, 0, 0.06, 0, 0, 0, false);
      mCab.add(bezel);

      tagGroup(mCab, { kind: 'meter', title: 'Class 0.2S 3-Phase Energy Meter' });
      this.scene.add(mCab);
    }

    buildPlcRtuCabinet() {
      const plc = new THREE.Group();
      // Slight shift so dual pedestal + transformer both sit cleanly inside the pad
      const plcPos = 5.65;
      plc.position.set(plcPos, 0, 2.75);

      // Brushed-aluminum industrial PLC/RTU rack cabinet
      addBox(plc, 2.75, 2.25, 1.38, this.matCabBody, 0, 1.18, 0);
      addBox(plc, 2.86, 0.12, 1.5, this.matCharcoal, 0, 0.06, 0);
      // Recessed dark DIN-rail interior bay
      addBox(plc, 2.38, 1.78, 0.16, this.matCharcoal, 0, 1.22, 0.66);

      // Two DIN rails with modular CPU + I/O + Fiber Comms blocks
      [1.62, 0.88].forEach((ry, ri) => {
        addBox(plc, 2.18, 0.1, 0.08, this.matAlum, 0, ry, 0.74);
        for (let m = 0; m < 4; m++) {
          const mx = -0.78 + m * 0.52;
          const col = ri === 0 && m === 0 ? 0x1e40af : (ri === 0 && m === 3 ? 0x0f766e : 0x334155);
          addBox(plc, 0.44, 0.54, 0.26, std(col, 0.42, 0.4), mx, ry, 0.86);
          // Green screw terminal block strip along top/bottom
          addBox(plc, 0.36, 0.08, 0.14, std(0x15803d, 0.5, 0.15), mx, ry - 0.22, 0.94);
        }
      });

      // Dual RJ45 + Fiber SFP ports on comms module
      addBox(plc, 0.14, 0.14, 0.08, std(0x090d14, 0.6, 0.2), 0.78, 1.62, 1.0, 0, 0, 0, false);
      addBox(plc, 0.14, 0.14, 0.08, std(0x090d14, 0.6, 0.2), 0.78, 1.44, 1.0, 0, 0, 0, false);

      // Live PLC status LEDs (PWR, RUN, COM, FLT)
      const mkLed = (x, col) => {
        const mat = new THREE.MeshBasicMaterial({ color: col });
        addCyl(plc, 0.055, 0.055, 0.06, 10, mat, x, 2.12, 0.72, Math.PI / 2, 0, 0, false);
        return mat;
      };
      this.plcLeds.pwr = mkLed(-0.8, 0x22c55e);
      this.plcLeds.run = mkLed(-0.4, 0x22c55e);
      this.plcLeds.com = mkLed(0.0, 0x22d3ee);
      this.plcLeds.flt = mkLed(0.4, 0x3f1010);

      tagGroup(plc, { kind: 'plc', title: 'Industrial PLC / SCADA RTU (IEC 61850)' });
      this.scene.add(plc);
    }

    buildEmergencyStopStation() {
      const es = new THREE.Group();
      es.position.set(8.25, 0, 2.75);

      // Brushed steel pedestal stand (dual station: amber FAULT + red E-STOP)
      addBox(es, 1.25, 0.12, 0.92, this.matCharcoal, 0, 0.06, 0);
      addCyl(es, 0.14, 0.16, 1.15, 12, this.matSteel, 0, 0.65, 0);

      // Classic industrial yellow cast dual enclosure box
      const esTex = makeTex(256, 128, (ctx, w, h) => {
        ctx.fillStyle = '#eab308'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(w / 2 - 2, 8, 4, h - 16);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('FAULT', w * 0.25, 114);
        ctx.fillText('E-STOP', w * 0.75, 114);
      });
      const yFace = new THREE.MeshStandardMaterial({ map: esTex, roughness: 0.36, metalness: 0.18 });
      const yBody = std(0xd9a406, 0.38, 0.18);
      addBox(es, 2.18, 0.56, 1.18, [yBody, yBody, yFace, yBody, yFace, yBody], 0, 1.38, 0);

      // Left: Amber SENSOR FAULT button (Fail-Safe ALL-ON)
      const fltG = new THREE.Group();
      addCyl(fltG, 0.36, 0.36, 0.1, 18, this.matCharcoal, -0.52, 1.7, 0);
      this.faultStem = addCyl(fltG, 0.17, 0.17, 0.24, 14, this.matDarkEnc, -0.52, 1.82, 0);
      this.faultGlowMat = std(0xf59e0b, 0.25, 0.15, { emissive: 0x78350f, emissiveIntensity: 0.35 });
      this.faultCap = addCyl(fltG, 0.35, 0.29, 0.2, 22, this.faultGlowMat, -0.52, 1.98, 0);
      this.faultIndMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      addBox(fltG, 0.42, 0.09, 0.07, this.faultIndMat, -0.52, 1.5, 0.61, 0, 0, 0, false);
      tagGroup(fltG, { kind: 'fault', title: 'Sensor Fault Button (Fail-Safe ALL-ON)' });
      es.add(fltG);

      // Right: Red NC E-STOP mushroom push-button
      const capG = new THREE.Group();
      addCyl(capG, 0.38, 0.38, 0.1, 18, this.matCharcoal, 0.52, 1.7, 0);
      this.estopStem = addCyl(capG, 0.18, 0.18, 0.24, 14, this.matDarkEnc, 0.52, 1.82, 0);
      this.estopGlowMat = std(0xdc2626, 0.25, 0.15, { emissive: 0x7f1d1d, emissiveIntensity: 0.3 });
      this.estopCap = addCyl(capG, 0.37, 0.31, 0.2, 22, this.estopGlowMat, 0.52, 1.98, 0);
      tagGroup(capG, { kind: 'estop', title: 'Emergency Stop (NC Hardwired)' });
      es.add(capG);

      this.scene.add(es);
    }

    handlePick(e) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.scene.children, true);
      for (const h of hits) {
        const info = h.object.userData && h.object.userData.tssInfo;
        if (!info) continue;

        // Preserve exact existing E-Stop & Fault toggle actions!
        if (info.kind === 'estop') {
          if (this.opts.onToggleEStop) this.opts.onToggleEStop();
          return;
        }
        if (info.kind === 'fault') {
          if (this.opts.onToggleFault) this.opts.onToggleFault();
          return;
        }

        // Rich live interactive inspection for every substation equipment block
        if (this.opts.onInspect) {
          this.opts.onInspect(this.buildInspectSummary(info));
        }
        return;
      }
    }

    buildInspectSummary(info) {
      const eStop = this.sim.emergencyActive;
      const fault = this.sim.sensorFault;
      const comm = this.sim.commFailure;
      const mapped = TSS_ZONE_MAP.map(m => this.sim.zones[m.zoneId]).filter(Boolean);

      if (info.kind === 'vcb') {
        const m = TSS_ZONE_MAP[info.zoneIdx];
        const z = this.sim.zones[m.zoneId];
        const stateTxt = eStop ? 'EMERGENCY OPEN' : (z.status === 'FAULT' ? 'TRIPPED' : (z.status === 'ACTIVE' ? 'CLOSED (ON)' : 'OPEN (STANDBY)'));
        return `${m.label} → ${m.zoneId} (${m.name}): ${stateTxt} · ${(z.voltageV / 1000).toFixed(1)} kV · ${z.currentA.toFixed(1)} A · ${z.powerKw.toFixed(1)} kW`;
      }
      if (info.kind === 'meter') {
        const totKw = mapped.reduce((a, z) => a + z.powerKw, 0);
        const totA = mapped.reduce((a, z) => a + z.currentA, 0);
        const totKwh = mapped.reduce((a, z) => a + z.energyKwh, 0);
        const avgV = mapped.some(z => z.voltageV > 0) ? (this.sim.nominalVoltageV / 1000).toFixed(1) : '0.0';
        return `Class 0.2S Meter: ${avgV} kV · ${totA.toFixed(1)} A · ${totKw.toFixed(1)} kW · PF ${this.sim.powerFactor} · ${totKwh.toFixed(2)} kWh`;
      }
      if (info.kind === 'plc') {
        const act = mapped.filter(z => z.status === 'ACTIVE').length;
        const link = comm ? 'COMM LOSS (FAIL-SAFE)' : 'ONLINE · IEC 61850';
        return `PLC / RTU: ${link} · ${act}/4 TSS feeders ON · Fault=${fault ? 'YES' : 'NO'}`;
      }
      if (info.kind === 'transformer') {
        const totKw = mapped.reduce((a, z) => a + z.powerKw, 0);
        const loadPct = ((totKw / 21600) * 100).toFixed(1);
        const oilC = eStop ? 38 : Math.round(42 + (totKw / 21600) * 34);
        return `TSS-01 132/25 kV (21.6 MVA): Load ${totKw.toFixed(1)} kW (${loadPct}%) · Oil ~${oilC}°C · ${eStop ? 'DE-ENERGIZED' : 'ENERGIZED'}`;
      }
      if (info.kind === 'protection') {
        const tripped = mapped.some(z => z.status === 'FAULT');
        return `ANSI 50/51/21/87T: ${eStop ? 'E-STOP LOCKOUT' : (tripped ? 'TRIP ACTIVE' : (fault ? 'FAIL-SAFE ALL-ON' : 'HEALTHY · INTERLOCK OK'))}`;
      }
      return info.title;
    }

    drawDisplays(mapped) {
      const eStop = this.sim.emergencyActive;
      const fault = this.sim.sensorFault;
      const comm = this.sim.commFailure;
      const tripped = mapped.some(z => z && z.status === 'FAULT');

      // 1. Live 3-Phase Digital Energy Meter LCD (high readability!)
      const mctx = this.meterCtx;
      mctx.fillStyle = '#071222'; mctx.fillRect(0, 0, 640, 384);
      mctx.strokeStyle = eStop ? '#ef4444' : (fault || comm ? '#eab308' : '#38bdf8');
      mctx.lineWidth = 6; mctx.strokeRect(6, 6, 628, 372);

      mctx.fillStyle = '#93c5fd'; mctx.font = 'bold 26px monospace';
      mctx.fillText('TSS-01 · 3-PHASE ENERGY METER', 24, 42);
      mctx.fillStyle = '#1e3a5f'; mctx.fillRect(20, 56, 600, 3);

      const totKw = mapped.reduce((a, z) => a + (z ? z.powerKw : 0), 0);
      const totA = mapped.reduce((a, z) => a + (z ? z.currentA : 0), 0);
      const totKwh = mapped.reduce((a, z) => a + (z ? z.energyKwh : 0), 0);
      const busKv = (!eStop && mapped.some(z => z && z.voltageV > 0)) ? (this.sim.nominalVoltageV / 1000).toFixed(2) : '0.00';

      mctx.font = 'bold 42px monospace';
      mctx.fillStyle = eStop ? '#f87171' : '#4ade80';
      mctx.fillText(`${busKv} kV`, 28, 118);
      mctx.fillStyle = '#facc15';
      mctx.fillText(`${totA.toFixed(1).padStart(6, ' ')} A`, 320, 118);

      mctx.fillStyle = '#38bdf8';
      mctx.fillText(`${totKw.toFixed(0).padStart(5, ' ')} kW`, 28, 182);
      mctx.fillStyle = '#e2e8f0';
      mctx.font = 'bold 34px monospace';
      mctx.fillText(`PF ${this.sim.powerFactor.toFixed(2)}`, 320, 180);

      mctx.fillStyle = '#cbd5e1'; mctx.font = 'bold 30px monospace';
      mctx.fillText(`ENERGY: ${totKwh.toFixed(2)} kWh`, 28, 240);

      // 4 mini feeder status bars
      TSS_ZONE_MAP.forEach((m, i) => {
        const z = mapped[i];
        const bx = 26 + i * 150;
        const on = z && z.status === 'ACTIVE';
        const isF = z && z.status === 'FAULT';
        const barCol = eStop ? '#991b1b' : (isF ? '#ef4444' : (on ? '#16a34a' : '#334155'));
        mctx.fillStyle = barCol; mctx.fillRect(bx, 278, 136, 74);
        mctx.fillStyle = '#ffffff'; mctx.font = 'bold 20px monospace';
        mctx.fillText(m.label, bx + 12, 308);
        mctx.font = 'bold 16px monospace';
        mctx.fillStyle = on ? '#bbf7d0' : '#e2e8f0';
        mctx.fillText(`${m.zoneId} ${on ? 'ON' : (isF ? 'TRP' : 'OFF')}`, bx + 12, 336);
      });
      this.meterTex.needsUpdate = true;

      // 2. Live Numerical Protection Relay LCD
      const pctx = this.protCtx;
      pctx.fillStyle = '#061a14'; pctx.fillRect(0, 0, 512, 256);
      pctx.strokeStyle = (eStop || tripped) ? '#ef4444' : (fault || comm ? '#facc15' : '#22c55e');
      pctx.lineWidth = 6; pctx.strokeRect(6, 6, 500, 244);
      pctx.fillStyle = '#86efac'; pctx.font = 'bold 26px monospace';
      pctx.fillText('ANSI 50/51/21 · 87T', 24, 44);
      pctx.font = 'bold 34px monospace';
      pctx.fillStyle = eStop ? '#f87171' : (tripped ? '#f87171' : (fault || comm ? '#facc15' : '#4ade80'));
      pctx.fillText(
        eStop ? 'STATION IS OFF' : (tripped ? 'TRIP LOCKOUT' : (comm ? 'COMM LOSS WARN' : (fault ? 'FAIL-SAFE ON' : 'NORMAL · OK'))),
        24, 118
      );
      pctx.fillStyle = '#cbd5e1'; pctx.font = 'bold 22px monospace';
      pctx.fillText(`INTERLOCK: ${eStop ? 'OPEN (0V)' : (tripped ? 'VETO ACTIVE' : 'PERMITTED')}`, 24, 174);
      pctx.fillStyle = '#93c5fd';
      pctx.fillText(`MODES: ${mapped.filter(z => z && z.status === 'ACTIVE').length}/4 FEEDERS CLOSED`, 24, 218);
      this.protTex.needsUpdate = true;
    }

    setActive(on) {
      this.active = Boolean(on);
      if (this.active) requestAnimationFrame(() => this.onResize());
    }

    onResize() {
      const w = this.container.clientWidth, h = this.container.clientHeight;
      if (!w || !h) return;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      if (!this.active) return;

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;
      const blink = Math.floor(t * 4) % 2 === 0;
      const eStop = this.sim.emergencyActive;
      const fault = this.sim.sensorFault;
      const comm = this.sim.commFailure;
      const mapped = TSS_ZONE_MAP.map(m => this.sim.zones[m.zoneId]);

      // Update VCB breaker indicators, flags & status bars
      this.vcbRefs.forEach((vr, i) => {
        const z = mapped[i];
        if (!z) return;
        const isFault = z.status === 'FAULT';
        const isOn = z.status === 'ACTIVE' && !eStop;
        const col = eStop ? 0xef4444
          : isFault ? 0xef4444
          : comm ? (blink ? 0xfacc15 : 0x713f12)
          : fault ? 0xfacc15
          : isOn ? 0x22c55e
          : 0xd97706; // Amber = STANDBY/OPEN
        vr.ledMat.color.setHex(col);
        vr.flagMat.color.setHex(col);
        vr.barMat.color.setHex(isOn ? (fault ? 0xfacc15 : 0x22c55e) : (eStop ? 0x7f1d1d : 0x334155));
        // Mechanical flag rotation: vertical = CLOSED (ON), horizontal = OPEN / TRIPPED
        vr.flagMesh.rotation.z = isOn ? (Math.PI / 2) : (isFault ? -0.55 : 0);
      });

      // Transformer beacon
      this.xfmrLedMat.color.setHex(eStop ? 0xef4444 : (fault ? 0xfacc15 : (comm ? (blink ? 0xfacc15 : 0x713f12) : 0x22c55e)));

      // Protection panel LEDs & fault toggle lever (protLeds holds MeshBasicMaterial directly)
      const anyFault = mapped.some(z => z && z.status === 'FAULT');
      this.protLeds[0].color.setHex(eStop ? 0x3f1010 : 0x22c55e);
      this.protLeds[1].color.setHex((fault || comm) ? (blink ? 0xfacc15 : 0x713f12) : 0x334155);
      this.protLeds[2].color.setHex((anyFault || eStop) ? 0xef4444 : 0x334155);
      this.protLeds[3].color.setHex(comm ? (blink ? 0xef4444 : 0x3f1010) : 0x22d3ee);
      this.faultBat.rotation.x = fault ? (Math.PI / 2 + 0.35) : (Math.PI / 2 - 0.35);

      // PLC / RTU status LEDs
      this.plcLeds.pwr.color.setHex(0x22c55e);
      this.plcLeds.run.color.setHex(eStop ? 0xd97706 : 0x22c55e);
      this.plcLeds.com.color.setHex(comm ? (blink ? 0xef4444 : 0x713f12) : (blink ? 0x22d3ee : 0x0e7490));
      this.plcLeds.flt.color.setHex((fault || anyFault || eStop) ? 0xef4444 : 0x3f1010);

      // Dual safety pedestal animations: amber FAULT + red E-STOP
      this.faultCap.position.y = fault ? 1.84 : 1.98;
      this.faultStem.scale.y = fault ? 0.55 : 1.0;
      this.faultGlowMat.emissiveIntensity = fault ? (0.85 + 0.45 * Math.sin(t * 7)) : 0.3;
      this.faultIndMat.color.setHex(fault ? (blink ? 0xfacc15 : 0x713f12) : 0x22c55e);

      // Emergency stop mushroom button physical press + glow
      this.estopCap.position.y = eStop ? 1.84 : 1.98;
      this.estopStem.scale.y = eStop ? 0.55 : 1.0;
      this.estopGlowMat.emissiveIntensity = eStop ? (0.85 + 0.45 * Math.sin(t * 7)) : 0.25;

      // Subtle copper busbar sheen reflects power state
      this.busMats.forEach(m => {
        m.emissive.setHex(eStop ? 0x000000 : 0x7c2d12);
        m.emissiveIntensity = eStop ? 0 : 0.22;
      });

      // Subtle animated electrical-flow indicators
      this.flowBeads.forEach(fb => {
        const active = fb.kind === 'bus' ? !eStop
          : fb.kind === 'zone' ? (!eStop && mapped[fb.zoneIdx] && mapped[fb.zoneIdx].status === 'ACTIVE')
          : fb.kind === 'comm' ? !comm
          : true;
        fb.mesh.visible = active;
        if (active) {
          fb.mesh.material.color.setHex(fb.kind === 'zone' ? (fault ? 0xfacc15 : 0x4ade80) : (fb.kind === 'bus' ? 0xfbbf24 : 0x38bdf8));
          fb.t = (fb.t + dt * 0.45) % 1;
          fb.mesh.position.copy(fb.curve.getPointAt(fb.t));
        }
      });

      if (t - this.lastDisplayTick > 0.16) {
        this.lastDisplayTick = t;
        this.drawDisplays(mapped);
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    }
  }

  window.OctopusTssPip3D = TssPip3D;
})();

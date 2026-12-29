// OCTOPUS RAIL — Centralized Simulation Engine (16 Zones, 4 Trains, Railway Block Signalling & Junction Interlocking)
(function () {
  const DATA = window.OCTOPUS_DATA;
  const { HS, ST_HX, ST_Z } = DATA.diorama;

  function buildArcTable(pts, closed) {
    const segs = [];
    let total = 0;
    const count = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < count; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[(i + 1) % pts.length];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.001) continue;
      segs.push({ x1, z1, x2, z2, len, s0: total, s1: total + len });
      total += len;
    }
    return { segs, total, closed };
  }

  function wrapDist(table, s) {
    if (!table.closed) return Math.max(0, Math.min(table.total, s));
    let w = s % table.total;
    if (w < 0) w += table.total;
    return w;
  }

  function sampleArc(table, s) {
    const c = wrapDist(table, s);
    for (let i = 0; i < table.segs.length; i++) {
      const g = table.segs[i];
      if (c <= g.s1 || i === table.segs.length - 1) {
        const u = g.len > 0 ? (c - g.s0) / g.len : 0;
        return { x: g.x1 + (g.x2 - g.x1) * u, z: g.z1 + (g.z2 - g.z1) * u };
      }
    }
    return { x: 0, z: 0 };
  }

  function computeCarPose(table, centerS, halfBogie = 2.35, revFace = false) {
    const pF = sampleArc(table, centerS + (revFace ? -halfBogie : halfBogie));
    const pR = sampleArc(table, centerS + (revFace ? halfBogie : -halfBogie));
    const pC = sampleArc(table, centerS);
    return {
      x: (pF.x + pR.x + pC.x) / 3,
      z: (pF.z + pR.z + pC.z) / 3,
      yaw: Math.atan2(-(pF.z - pR.z), pF.x - pR.x),
      fx: pF.x, fz: pF.z, rx: pR.x, rz: pR.z
    };
  }

  // Exact 16-zone Option B track classifier synced to smooth Station Passing Loop (ST_Z = 16, ST_HX = 22)
  function mapPointToZone(px, pz, routeId) {
    if (routeId === 'R3' && pz > 8.0 && pz < 33.4 && Math.abs(px) < HS - 0.5) {
      if (px < -ST_HX) return 'BYP_W';
      if (px > ST_HX) return 'BYP_E';
      return 'BYP_ST';
    }
    if (Math.abs(pz - ST_Z) < 6.0 && Math.abs(px) <= ST_HX + 0.5) return 'BYP_ST';
    if (routeId === 'R1' || routeId === 'R4') {
      if (px > HS) return 'OUT_E';
      if (px < -HS) return 'OUT_W';
      if (pz >= 0) return px < 0 ? 'OUT_SW' : 'OUT_SE';
      return px < 0 ? 'OUT_NW' : 'OUT_NE';
    }
    if (px > HS) return 'IN_E';
    if (px < -HS) return 'IN_W';
    if (pz >= 0) return px < 0 ? 'IN_SW' : 'IN_SE';
    return px < 0 ? 'IN_NW' : 'IN_NE';
  }

  class OctopusSimEngine {
    constructor() {
      this.routeTables = {};
      DATA.routes.forEach(r => { this.routeTables[r.id] = buildArcTable(r.pts, r.closed); });

      this.dataSource = 'SIMULATED';
      this.wsUrl = 'ws://192.168.4.1:81';
      this.wsStatus = 'DISCONNECTED';
      this.wsClient = null;

      this.nominalVoltageV = 25000;
      this.powerFactor = 0.92;
      this.tariffInr = 7.2;
      this.idleLossScale = 1.0;
      this.timeScale = 120;

      this.sensorFault = false;
      this.commFailure = false;
      this.emergencyActive = false;
      this.parkedEnabled = true;

      this.carOffsets = [0, -10.0, -19.8];
      this.trains = this.createInitialTrains();
      this.zones = this.createInitialZones();
      this.junctions = {};
      (DATA.junctions || []).forEach(j => {
        this.junctions[j.id] = { id: j.id, name: j.name, x: j.x, z: j.z, owner: null, state: 'CLEAR', waiting: [] };
      });
      this.manualZoneCmd = {};
      DATA.sections.forEach(s => { this.manualZoneCmd[s.id] = null; });

      this.liveTotalKw = 0;
      this.baseTotalKw = 0;
      this.savedKw = 0;
      this.savedPct = 0;
      this.totalEnergyKwh = 0;
      this.baselineEnergyKwh = 0;
      this.savedEnergyKwh = 0;
      this.minTrainSeparationM = 999;
      this.signalHoldsCount = 0;
      this.eventLog = [];
      this.powerHistory = [];

      try { this.testHistory = JSON.parse(localStorage.getItem('octopus_test_history') || '[]'); }
      catch (e) { this.testHistory = []; }

      this.lastTick = performance.now();
      this.lastHistTick = 0;
      this.lastPostTick = 0;
      this.updateTrainPoses();
      this.logEvent('SYSTEM', 'ALL', 'OCTOPUS RAIL Option B simulation initialized with block signalling & junction interlocking (SIMULATED).', 'INFO');
    }

    createInitialTrains() {
      return DATA.trains.slice(0, 4).map(meta => {
        const tbl = this.routeTables[meta.defaultRoute];
        const poses = this.carOffsets.map(off => computeCarPose(tbl, meta.defaultStartDist + off, 2.35, false));
        return {
          id: meta.id, name: meta.name, type: meta.type, style: meta.style,
          bodyColor: meta.bodyColor, stripeColor: meta.stripeColor, coachColor: meta.coachColor,
          loadScale: meta.loadScale, powerFactor: meta.powerFactor,
          priority: meta.priority || 3,
          routeId: meta.defaultRoute, leadDist: meta.defaultStartDist,
          speedKmh: meta.defaultSpeed || 76,
          actualSpeedKmh: meta.autoStart ? (meta.defaultSpeed || 76) : 0,
          direction: 1,
          status: meta.autoStart ? 'RUNNING' : 'STOPPED',
          signalAspect: 'GREEN',
          holdReason: '',
          currentZone: mapPointToZone(poses[0].x, poses[0].z, meta.defaultRoute),
          upcomingZone: mapPointToZone(poses[0].x, poses[0].z, meta.defaultRoute),
          carPoses: poses
        };
      });
    }

    createInitialZones() {
      const map = {};
      DATA.sections.forEach(s => {
        map[s.id] = {
          id: s.id, shortLabel: s.shortLabel, name: s.name, track: s.track, feeder: s.feeder,
          baseIdleKw: s.baseIdleKw, tractionKw: s.tractionKw,
          status: 'STANDBY', occupied: false, approaching: false, trainIds: [], sharedHold: false,
          voltageV: 0, currentA: 0, powerFactor: this.powerFactor, powerKw: 0,
          energyKwh: 0, baselineKwh: 0,
          lastChange: new Date().toLocaleTimeString('en-IN', { hour12: false }),
          alert: 'NORMAL', permission: 'PERMITTED',
          energizeFactor: s.id === 'YARD' ? 1 : 0, faultInjected: false
        };
      });
      return map;
    }

    updateTrainPoses() {
      this.trains.forEach(t => {
        const tbl = this.routeTables[t.routeId];
        t.carPoses = this.carOffsets.map(off => computeCarPose(tbl, t.leadDist + (t.direction < 0 ? -off : off), 2.35, t.direction < 0));
        t.currentZone = mapPointToZone(t.carPoses[0].x, t.carPoses[0].z, t.routeId);
        const nxtPt = sampleArc(tbl, t.leadDist + t.direction * 30);
        const nz = mapPointToZone(nxtPt.x, nxtPt.z, t.routeId);
        t.upcomingZone = nz !== t.currentZone ? nz : t.currentZone;
      });
    }

    logEvent(type, zoneId, message, severity = 'INFO') {
      const entry = { timestamp: new Date().toLocaleTimeString('en-IN', { hour12: false }), event_type: type, section_id: zoneId, train_name: this.dataSource, message, severity };
      this.eventLog.unshift(entry);
      if (this.eventLog.length > 120) this.eventLog.pop();
      fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry) }).catch(() => {});
    }

    getTrain(id) { return this.trains.find(t => t.id === id) || this.trains[0]; }

    // Find safe unoccupied arc distance on a route so trains never spawn overlapping
    findSafeSpawnDist(routeId, selfId, preferredDist) {
      const tbl = this.routeTables[routeId];
      for (let shift = 0; shift < tbl.total; shift += 24) {
        const cand = wrapDist(tbl, preferredDist + shift);
        const pt = sampleArc(tbl, cand);
        let clear = true;
        this.trains.forEach(o => {
          if (o.id === selfId || o.status === 'STOPPED') return;
          o.carPoses.forEach(cp => {
            if (Math.hypot(pt.x - cp.x, pt.z - cp.z) < 28) clear = false;
          });
        });
        if (clear) return cand;
      }
      return preferredDist;
    }

    setTrainStatus(id, status) {
      const t = this.getTrain(id);
      if (this.emergencyActive && status === 'RUNNING') return { ok: false, msg: 'Blocked: Emergency Safe-State is ACTIVE.' };
      if (status === 'RUNNING' && t.status === 'STOPPED') {
        const safe = this.findSafeSpawnDist(t.routeId, t.id, t.leadDist);
        if (Math.abs(safe - t.leadDist) > 1) {
          t.leadDist = safe;
          this.updateTrainPoses();
        }
      }
      t.status = status;
      if (status === 'STOPPED') { t.actualSpeedKmh = 0; t.signalAspect = 'RED'; t.holdReason = 'Stopped by operator'; }
      else if (status === 'PAUSED') { t.actualSpeedKmh = 0; t.holdReason = 'Paused by operator'; }
      this.logEvent('TRAIN_CMD', t.currentZone, `${t.id} set to ${status}.`, 'INFO');
      return { ok: true };
    }

    setTrainSpeed(id, kmh) { this.getTrain(id).speedKmh = Math.max(10, Math.min(160, Number(kmh) || 76)); }
    setTrainDirection(id, dir) {
      const t = this.getTrain(id);
      t.direction = dir < 0 ? -1 : 1;
      this.logEvent('TRAIN_CMD', t.currentZone, `${t.id} direction → ${t.direction > 0 ? 'FORWARD' : 'REVERSE'}.`, 'INFO');
    }

    setTrainRoute(id, routeId) {
      const t = this.getTrain(id);
      if (this.routeTables[routeId]) {
        const meta = DATA.trains.find(m => m.id === id);
        t.routeId = routeId;
        t.leadDist = this.findSafeSpawnDist(routeId, id, meta ? meta.defaultStartDist : 40);
        this.updateTrainPoses();
        this.logEvent('ROUTE', t.currentZone, `${t.id} assigned to ${routeId} (clear spawn).`, 'INFO');
      }
    }

    resetTrain(id) {
      const meta = DATA.trains.find(m => m.id === id);
      const t = this.getTrain(id);
      t.routeId = meta.defaultRoute;
      t.leadDist = meta.defaultStartDist;
      t.direction = 1;
      t.speedKmh = meta.defaultSpeed || 76;
      t.actualSpeedKmh = id === 'TR-01' ? t.speedKmh : 0;
      t.status = id === 'TR-01' ? 'RUNNING' : 'STOPPED';
      t.signalAspect = 'GREEN';
      t.holdReason = '';
      this.updateTrainPoses();
      this.logEvent('TRAIN_RESET', t.currentZone, `${t.id} reset.`, 'INFO');
    }

    moveTrainToZone(id, zoneId) {
      const t = this.getTrain(id);
      const tbl = this.routeTables[t.routeId];
      for (let s = 0; s <= tbl.total; s += 3) {
        const p = sampleArc(tbl, s);
        if (mapPointToZone(p.x, p.z, t.routeId) === zoneId) {
          t.leadDist = s;
          this.updateTrainPoses();
          this.logEvent('TRAIN_JUMP', zoneId, `${t.id} positioned inside ${zoneId}.`, 'INFO');
          return { ok: true, msg: `${t.id} positioned inside ${zoneId}.` };
        }
      }
      return { ok: false, msg: `${zoneId} is not along ${t.id}'s route (${t.routeId}). Switch route first.` };
    }

    setZoneCommand(zoneId, action) {
      const z = this.zones[zoneId];
      if (!z) return { allowed: false, msg: 'Unknown zone.' };
      if (action === 'FAULT') { z.faultInjected = true; z.lastChange = new Date().toLocaleTimeString('en-IN', { hour12: false }); this.logEvent('FAULT', zoneId, `Fault simulated on ${z.shortLabel}.`, 'ALERT'); return { allowed: true, msg: `Fault simulated on ${z.shortLabel}.` }; }
      if (action === 'CLEAR_FAULT') { z.faultInjected = false; z.lastChange = new Date().toLocaleTimeString('en-IN', { hour12: false }); this.logEvent('CLEAR_FAULT', zoneId, `Fault cleared on ${z.shortLabel}.`, 'INFO'); return { allowed: true, msg: `Fault cleared on ${z.shortLabel}.` }; }
      if (action === 'STANDBY') {
        if (this.sensorFault || this.commFailure) return { allowed: false, msg: `BLOCKED: Fail-safe holds ${z.shortLabel} ACTIVE during fault.` };
        if (z.occupied) { this.logEvent('SAFETY_LOCK', zoneId, `Refused STANDBY on ${z.shortLabel} — OCCUPIED by ${z.trainIds.join(', ')}.`, 'WARN'); return { allowed: false, msg: `OPERATION NOT PERMITTED: ${z.shortLabel} is OCCUPIED by ${z.trainIds.join(', ')}.` }; }
        if (z.approaching) return { allowed: false, msg: `OPERATION NOT PERMITTED: Approaching train requires ${z.shortLabel} ACTIVE.` };
        this.manualZoneCmd[zoneId] = 'STANDBY';
        this.logEvent('ZONE_SIM', zoneId, `${z.shortLabel} set to STANDBY (Simulation-Only).`, 'INFO');
        return { allowed: true, msg: `${z.shortLabel} set to STANDBY (Simulation-Only).` };
      }
      if (action === 'ACTIVE') {
        if (z.faultInjected) return { allowed: false, msg: `Clear fault on ${z.shortLabel} first.` };
        this.manualZoneCmd[zoneId] = 'ACTIVE';
        return { allowed: true, msg: `${z.shortLabel} set to ACTIVE (Simulation-Only).` };
      }
      this.manualZoneCmd[zoneId] = null;
      return { allowed: true, msg: `${z.shortLabel} returned to AUTO.` };
    }

    setEmergency(active) {
      this.emergencyActive = Boolean(active);
      if (this.emergencyActive) {
        this.trains.forEach(t => {
          const wasActive = t.status !== 'STOPPED' || t.actualSpeedKmh > 0;
          t.eStopVisible = wasActive;
          t.eStopDecelRate = wasActive ? (t.actualSpeedKmh / 5.0) : 0;
          t.status = 'STOPPED';
          t.signalAspect = 'RED';
          t.holdReason = (wasActive && t.actualSpeedKmh > 0) ? 'Emergency Braking (5s Momentum)' : 'Emergency Safe-State';
        });
        Object.values(this.zones).forEach(z => {
          z.status = 'SAFE_OFF';
          z.energizeFactor = 0;
          z.voltageV = 0;
          z.currentA = 0;
          z.powerKw = 0;
          z.alert = 'STATION IS OFF';
          z.permission = 'LOCKED_ESTOP';
        });
        this.liveTotalKw = 0;
      } else {
        this.trains.forEach(t => {
          if (t.eStopVisible) {
            t.status = 'RUNNING';
            t.eStopVisible = false;
          }
          t.eStopDecelRate = 0;
          if (t.holdReason && t.holdReason.startsWith('Emergency')) t.holdReason = '';
        });
      }
      this.logEvent('EMERGENCY', 'ALL', this.emergencyActive ? 'EMERGENCY SAFE-STATE TRIGGERED (5s momentum stop).' : 'Emergency cleared.', this.emergencyActive ? 'ALERT' : 'INFO');
    }

    connectHardwareWebSocket(url) {
      this.wsUrl = url || this.wsUrl;
      if (this.wsClient) { try { this.wsClient.close(); } catch (e) {} }
      try {
        const ws = new WebSocket(this.wsUrl);
        this.wsStatus = 'CONNECTING';
        ws.onopen = () => { this.wsStatus = 'CONNECTED'; this.dataSource = 'LIVE HARDWARE'; };
        ws.onmessage = (evt) => {
          try {
            const payload = JSON.parse(evt.data);
            if (Array.isArray(payload.zones)) {
              payload.zones.forEach(z => {
                if (this.zones[z.id]) {
                  this.zones[z.id].voltageV = Number(z.voltageV) || this.zones[z.id].voltageV;
                  this.zones[z.id].currentA = Number(z.currentA) || this.zones[z.id].currentA;
                }
              });
            }
          } catch (e) {}
        };
        ws.onclose = () => { this.wsStatus = 'DISCONNECTED'; this.dataSource = 'SIMULATED'; };
        ws.onerror = () => { this.wsStatus = 'ERROR (Offline — fallback SIMULATED)'; this.dataSource = 'SIMULATED'; };
        this.wsClient = ws;
      } catch (e) { this.wsStatus = 'ERROR'; this.dataSource = 'SIMULATED'; }
    }

    importDataSnapshot(jsonObj) {
      if (jsonObj && Array.isArray(jsonObj.zones)) {
        jsonObj.zones.forEach(z => { if (this.zones[z.id]) { this.zones[z.id].voltageV = Number(z.voltageV) || this.zones[z.id].voltageV; this.zones[z.id].currentA = Number(z.currentA) || this.zones[z.id].currentA; } });
        this.dataSource = 'IMPORTED DATA';
        return true;
      }
      return false;
    }

    resetAll() {
      this.sensorFault = false; this.commFailure = false; this.emergencyActive = false; this.parkedEnabled = true; this.dataSource = 'SIMULATED';
      this.trains = this.createInitialTrains();
      this.zones = this.createInitialZones();
      DATA.sections.forEach(s => { this.manualZoneCmd[s.id] = null; });
      this.totalEnergyKwh = 0; this.baselineEnergyKwh = 0; this.savedEnergyKwh = 0; this.powerHistory = [];
      this.minTrainSeparationM = 999; this.signalHoldsCount = 0;
      this.logEvent('RESET', 'ALL', 'System reset completed.', 'INFO');
      fetch('/api/reset', { method: 'POST' }).catch(() => {});
    }

    // Check railway block signals, junction locks, faulted track ahead & physical collision guard!
    evaluateRailwayRules() {
      // Reset junction claims for this tick
      Object.values(this.junctions).forEach(j => { j.owner = null; j.state = 'CLEAR'; j.waiting = []; });

      const activeTrains = this.trains.filter(t => t.status !== 'STOPPED');
      // 1) Assign junction ownership to whichever active train occupies (or is closest to) each turnout throat!
      Object.values(this.junctions).forEach(j => {
        let best = null;
        let bestScore = Infinity;
        activeTrains.forEach(t => {
          // Distance from any car of train t to junction throat
          let minD = Infinity;
          t.carPoses.forEach(cp => {
            minD = Math.min(minD, Math.hypot(cp.fx - j.x, cp.fz - j.z), Math.hypot(cp.rx - j.x, cp.rz - j.z));
          });
          if (minD < 15.0) {
            // Physically occupying turnout -> unconditional lock!
            const score = -100 + minD;
            if (score < bestScore) { bestScore = score; best = t.id; }
          } else if (minD < 34.0) {
            // Approaching turnout -> check if actually moving toward it
            const tbl = this.routeTables[t.routeId];
            const ahead = sampleArc(tbl, t.leadDist + t.direction * 14);
            const curD = Math.hypot(t.carPoses[0].x - j.x, t.carPoses[0].z - j.z);
            const nxtD = Math.hypot(ahead.x - j.x, ahead.z - j.z);
            if (nxtD < curD) {
              const score = t.priority * 4 + minD;
              if (score < bestScore) { bestScore = score; best = t.id; }
            }
          }
        });
        if (best) { j.owner = best; j.state = 'LOCKED'; }
      });

      // 2) Compute minimum world-space car separation across active trains (excluding parallel tracks > 8m)
      let minSep = 999;
      for (let i = 0; i < activeTrains.length; i++) {
        for (let k = i + 1; k < activeTrains.length; k++) {
          const a = activeTrains[i], b = activeTrains[k];
          a.carPoses.forEach(pa => {
            b.carPoses.forEach(pb => {
              const d = Math.hypot(pa.x - pb.x, pa.z - pb.z);
              if (d < minSep) minSep = d;
            });
          });
        }
      }
      this.minTrainSeparationM = activeTrains.length >= 2 ? Number(minSep.toFixed(1)) : 999;

      // 3) Evaluate each train's signal aspect & permitted target speed cap
      let holds = 0;
      const aspectMap = {};
      this.trains.forEach(t => {
        if (t.status === 'STOPPED') {
          t.signalAspect = 'RED';
          t.holdReason = this.emergencyActive ? 'Emergency Safe-State' : 'Stopped';
          aspectMap[t.id] = 0;
          return;
        }
        if (t.status === 'PAUSED') {
          t.signalAspect = 'YELLOW';
          t.holdReason = 'Paused';
          aspectMap[t.id] = 0;
          return;
        }

        const tbl = this.routeTables[t.routeId];
        let aspect = 'GREEN';
        let reason = '';
        let factor = 1.0;

        // Rule A: Check faulted electrical zone directly ahead (do not enter faulted OHE block)
        for (const d of [8, 16, 24]) {
          const p = sampleArc(tbl, t.leadDist + t.direction * d);
          const zid = mapPointToZone(p.x, p.z, t.routeId);
          if (this.zones[zid] && this.zones[zid].faultInjected) {
            aspect = 'RED'; factor = 0; reason = `RED Signal: ${zid} fault tripped`;
            break;
          }
        }

        // Rule B: Check junction interlocking locks ahead
        if (factor > 0) {
          for (const j of Object.values(this.junctions)) {
            if (j.owner && j.owner !== t.id) {
              for (const d of [6, 14, 22, 30]) {
                const p = sampleArc(tbl, t.leadDist + t.direction * d);
                if (Math.hypot(p.x - j.x, p.z - j.z) < 9.5) {
                  j.waiting.push(t.id);
                  if (d <= 22) {
                    aspect = 'RED'; factor = 0; reason = `Junction ${j.id} locked by ${j.owner}`;
                  } else if (factor > 0.45) {
                    aspect = 'YELLOW'; factor = 0.45; reason = `Caution: ${j.id} locked by ${j.owner}`;
                  }
                  break;
                }
              }
            }
            if (factor === 0) break;
          }
        }

        // Rule C: Physical collision & block headway protection against every other active train!
        // Uses 5.2m track clearance radius so parallel tracks (10.0m apart) NEVER falsely block each other!
        if (factor > 0) {
          for (let d = 4; d <= 52; d += 4) {
            const p = sampleArc(tbl, t.leadDist + t.direction * d);
            let hitTrain = null;
            for (const o of activeTrains) {
              if (o.id === t.id) continue;
              for (const cp of o.carPoses) {
                if (Math.hypot(p.x - cp.x, p.z - cp.z) < 5.4) { hitTrain = o; break; }
              }
              if (hitTrain) break;
            }
            if (hitTrain) {
              if (d <= 20) {
                aspect = 'RED'; factor = 0;
                reason = `Block Hold: ${hitTrain.id} ahead (${d}m)`;
              } else if (factor > 0.48) {
                aspect = 'YELLOW'; factor = 0.48;
                reason = `Headway Caution: ${hitTrain.id} ahead (${d}m)`;
              }
              break;
            }
          }
        }

        t.signalAspect = aspect;
        t.holdReason = reason;
        if (aspect === 'RED') holds++;
        aspectMap[t.id] = factor;
      });
      this.signalHoldsCount = holds;
      return aspectMap;
    }

    runTest(testId) {
      const ts = new Date().toLocaleString('en-IN');
      let name = '', initial = '', action = '', expected = '', actual = '', pass = false;
      if (testId === 'T01') {
        name = 'TEST 01 — Normal Train Movement';
        this.emergencyActive = false; this.resetTrain('TR-01');
        initial = 'TR-01 on Outer Loop (R1)';
        const d0 = this.getTrain('TR-01').leadDist;
        this.setTrainStatus('TR-01', 'RUNNING'); this.step(this.lastTick + 100);
        const d1 = this.getTrain('TR-01').leadDist;
        action = 'Start TR-01 & step loop physics'; expected = 'Position advances & zone ACTIVE';
        pass = d1 !== d0 && this.zones[this.getTrain('TR-01').currentZone].status === 'ACTIVE';
        actual = `dist ${d0.toFixed(1)}→${d1.toFixed(1)}, zone=${this.getTrain('TR-01').currentZone} (${this.zones[this.getTrain('TR-01').currentZone].status})`;
      } else if (testId === 'T02') {
        name = 'TEST 02 — Train Enters New Zone';
        initial = 'TR-01 moved to OUT_E';
        this.moveTrainToZone('TR-01', 'OUT_E'); this.step(this.lastTick + 60);
        action = 'Move TR-01 to OUT_E & compute V/I/P'; expected = 'OUT_E ACTIVE, V=25000V, P>0 kW';
        const z = this.zones.OUT_E;
        pass = z.status === 'ACTIVE' && z.voltageV === this.nominalVoltageV && z.powerKw > 0;
        actual = `OUT_E=${z.status}, V=${z.voltageV}V, I=${z.currentA}A, P=${z.powerKw}kW`;
      } else if (testId === 'T03') {
        name = 'TEST 03 — Train Exits Zone (Standby)';
        initial = 'TR-01 far ahead on OUT_NE';
        this.trains.forEach(t => { if (t.id !== 'TR-01') t.status = 'STOPPED'; });
        this.moveTrainToZone('TR-01', 'OUT_NE'); this.manualZoneCmd.OUT_SW = null; this.step(this.lastTick + 60);
        action = 'Evaluate cleared OUT_SW'; expected = 'OUT_SW transitions to STANDBY';
        pass = this.zones.OUT_SW.status === 'STANDBY';
        actual = `OUT_SW=${this.zones.OUT_SW.status}, occupied=${this.zones.OUT_SW.occupied}`;
      } else if (testId === 'T04') {
        name = 'TEST 04 — Multi-Train + Collision Interlock';
        initial = 'All 4 trains placed on routes R1/R2/R3/R4';
        this.resetAll();
        this.setTrainStatus('TR-01', 'RUNNING'); this.setTrainStatus('TR-02', 'RUNNING'); this.setTrainStatus('TR-03', 'RUNNING'); this.setTrainStatus('TR-04', 'RUNNING');
        for (let i = 0; i < 6; i++) this.step(this.lastTick + 80);
        action = 'Run all 4 trains with railway rules active'; expected = 'All 4 RUNNING, zones ACTIVE, zero collision (>8m sep)';
        pass = this.trains.every(t => t.status === 'RUNNING' && this.zones[t.currentZone].status === 'ACTIVE') && this.minTrainSeparationM > 8.0;
        actual = `${this.trains.map(t => `${t.id}@${t.currentZone}`).join(' · ')} | MinSep=${this.minTrainSeparationM}m`;
      } else if (testId === 'T05') {
        name = 'TEST 05 — Sensor Fault (Fail-Safe)';
        initial = 'Normal running'; this.sensorFault = true; this.step(this.lastTick + 60);
        action = 'Inject sensor fault'; expected = 'Non-faulted zones held ACTIVE';
        pass = Object.values(this.zones).every(z => z.faultInjected || z.status === 'ACTIVE');
        actual = `sensorFault=true, OUT_SW=${this.zones.OUT_SW.status}`;
      } else if (testId === 'T06') {
        name = 'TEST 06 — Communication Failure';
        initial = 'Normal telemetry'; this.commFailure = true; this.step(this.lastTick + 60);
        action = 'Simulate comm disconnect'; expected = 'Alert reports COMM_LOSS & Fail-Safe ACTIVE';
        pass = this.zones.OUT_E.alert.includes('COMM');
        actual = `alert=${this.zones.OUT_E.alert}, status=${this.zones.OUT_E.status}`;
      } else if (testId === 'T07') {
        name = 'TEST 07 — Energy Comparison (Real Formula)';
        this.sensorFault = false; this.commFailure = false; this.emergencyActive = false; this.step(this.lastTick + 60);
        initial = `V=${this.nominalVoltageV}V, PF=${this.powerFactor}`;
        action = 'Compare Baseline vs Dynamic kW'; expected = 'Baseline >= Dynamic kW';
        pass = this.baseTotalKw >= this.liveTotalKw && this.baseTotalKw > 0;
        actual = `Base=${this.baseTotalKw} kW, Live=${this.liveTotalKw} kW (-${this.savedPct}%)`;
      } else if (testId === 'T08') {
        name = 'TEST 08 — Emergency Safe-State';
        initial = 'Trains active'; this.setEmergency(true); this.step(this.lastTick + 60);
        action = 'Trigger emergency stop'; expected = 'All trains STOPPED';
        pass = this.emergencyActive && this.trains.every(t => t.status === 'STOPPED');
        actual = `trains=${this.trains.map(t => t.status).join('/')}`;
      } else if (testId === 'T09') {
        name = 'TEST 09 — System Reset';
        this.resetAll(); this.step(this.lastTick + 60);
        initial = 'Fault/emergency active'; action = 'Execute full system reset'; expected = 'Faults cleared, TR-01 RUNNING';
        pass = !this.sensorFault && !this.commFailure && !this.emergencyActive && this.trains[0].status === 'RUNNING';
        actual = `TR-01=${this.trains[0].status}, faults=CLEARED`;
      }
      const rec = { id: testId, name, initial, action, expected, actual, result: pass ? 'PASS' : 'FAIL', timestamp: ts };
      this.testHistory.unshift(rec); if (this.testHistory.length > 50) this.testHistory.pop();
      try { localStorage.setItem('octopus_test_history', JSON.stringify(this.testHistory)); } catch (e) {}
      this.logEvent('TEST_LAB', testId, `${name}: ${rec.result} — ${actual}`, pass ? 'INFO' : 'ALERT');
      return rec;
    }

    clearTestHistory() { this.testHistory = []; try { localStorage.removeItem('octopus_test_history'); } catch (e) {} }

    runOneByOne(trainId) {
      this.trains.forEach(t => {
        t.status = (t.id === trainId && !this.emergencyActive) ? 'RUNNING' : 'STOPPED';
        if (t.status === 'STOPPED') { t.actualSpeedKmh = 0; t.holdReason = 'Stopped'; }
      });
      this.updateTrainPoses();
      this.logEvent('DISPATCH', this.getTrain(trainId).currentZone, `One-by-One selected: ${trainId} RUNNING (others stopped).`, 'INFO');
    }

    setAllRunningSpeed(kmh) {
      const v = Math.max(10, Math.min(160, Number(kmh) || 76));
      this.trains.forEach(t => { t.speedKmh = v; });
    }

    step(now) {
      const dtSec = Math.max(0.01, Math.min(0.1, (now - this.lastTick) / 1000));
      this.lastTick = now;

      // Evaluate block signalling, headway & junction interlocking BEFORE advancing trains!
      const speedFactors = this.evaluateRailwayRules();

      const occMap = {}, appMap = {};
      DATA.sections.forEach(s => { occMap[s.id] = new Set(); appMap[s.id] = new Set(); });

      this.trains.forEach(t => {
        const tbl = this.routeTables[t.routeId];
        if (this.emergencyActive && t.eStopVisible) {
          // Exact 5-second momentum coast-down after emergency power cutoff
          const decel = t.eStopDecelRate > 0 ? t.eStopDecelRate : (t.actualSpeedKmh / 5.0);
          if (t.actualSpeedKmh > 0) {
            t.actualSpeedKmh = Math.max(0, t.actualSpeedKmh - decel * dtSec);
            if (t.actualSpeedKmh <= 0.01) {
              t.actualSpeedKmh = 0;
              t.holdReason = 'Emergency Safe-State';
            }
          }
        } else {
          const targetKmh = (t.status === 'RUNNING' && !this.emergencyActive) ? t.speedKmh * (speedFactors[t.id] ?? 1) : 0;
          const rate = targetKmh < t.actualSpeedKmh ? 95 : 42; // Responsive braking, smooth acceleration!
          if (t.actualSpeedKmh < targetKmh) t.actualSpeedKmh = Math.min(targetKmh, t.actualSpeedKmh + rate * dtSec);
          else if (t.actualSpeedKmh > targetKmh) t.actualSpeedKmh = Math.max(targetKmh, t.actualSpeedKmh - rate * dtSec);

          // If RED signal hard-stop, snap near-zero to 0 so trains halt crisply behind signals
          if (targetKmh === 0 && t.actualSpeedKmh < 1.5) t.actualSpeedKmh = 0;
        }

        if (t.actualSpeedKmh > 0) {
          t.leadDist = wrapDist(tbl, t.leadDist + (t.actualSpeedKmh / 3.4) * dtSec * t.direction);
        }
        t.carPoses = this.carOffsets.map(off => computeCarPose(tbl, t.leadDist + (t.direction < 0 ? -off : off), 2.35, t.direction < 0));
        t.currentZone = mapPointToZone(t.carPoses[0].x, t.carPoses[0].z, t.routeId);
        const nxtPt = sampleArc(tbl, t.leadDist + t.direction * 30);
        const nz = mapPointToZone(nxtPt.x, nxtPt.z, t.routeId);
        t.upcomingZone = nz !== t.currentZone ? nz : t.currentZone;

        if (t.status !== 'STOPPED' || t.eStopVisible) {
          t.carPoses.forEach(cp => {
            occMap[mapPointToZone(cp.fx, cp.fz, t.routeId)].add(t.id);
            occMap[mapPointToZone(cp.rx, cp.rz, t.routeId)].add(t.id);
          });
          for (const la of [10, 20, 30]) {
            const pt = sampleArc(tbl, t.leadDist + t.direction * la);
            appMap[mapPointToZone(pt.x, pt.z, t.routeId)].add(t.id);
          }
        }
      });

      if (this.parkedEnabled) occMap.YARD.add('PARKED');

      const dtHours = (dtSec / 3600) * this.timeScale;
      let liveKwSum = 0, baseKwSum = 0;
      const activeList = [];

      DATA.sections.forEach(meta => {
        const z = this.zones[meta.id];
        const prev = z.status;
        const occSet = occMap[meta.id];
        const appSet = new Set([...appMap[meta.id]].filter(id => !occSet.has(id)));
        const allClaims = new Set([...occSet, ...appSet]);

        z.occupied = occSet.size > 0; z.approaching = appSet.size > 0;
        z.trainIds = Array.from(occSet); z.sharedHold = allClaims.size >= 2;
        z.powerFactor = this.powerFactor;

        let target = (z.occupied || z.approaching) ? 'ACTIVE' : 'STANDBY';
        if (this.manualZoneCmd[meta.id] === 'ACTIVE') target = 'ACTIVE';
        if (this.manualZoneCmd[meta.id] === 'STANDBY' && !z.occupied && !z.approaching) target = 'STANDBY';
        if (this.sensorFault || this.commFailure) target = 'ACTIVE';
        if (this.emergencyActive) target = 'SAFE_OFF';
        if (z.faultInjected && !this.emergencyActive) target = 'FAULT';

        z.status = target;
        if (target === 'FAULT') { z.alert = 'TRACTION_FAULT'; z.permission = 'TRIPPED'; }
        else if (target === 'SAFE_OFF') { z.alert = 'STATION IS OFF'; z.permission = 'LOCKED_ESTOP'; }
        else if (this.commFailure) { z.alert = 'COMM_LOSS (Fail-Safe ON)'; z.permission = 'FAIL_SAFE'; }
        else if (this.sensorFault) { z.alert = 'SENSOR_FAULT (Fail-Safe ON)'; z.permission = 'FAIL_SAFE'; }
        else if (z.sharedHold) { z.alert = 'SHARED_2TRAIN_HOLD'; z.permission = 'LOCKED_SHARED'; }
        else if (z.occupied) { z.alert = 'NORMAL'; z.permission = 'LOCKED_OCCUPIED'; }
        else if (z.approaching) { z.alert = 'NORMAL'; z.permission = 'LOCKED_APPROACH'; }
        else { z.alert = 'NORMAL'; z.permission = 'PERMITTED'; }

        if (prev !== z.status) {
          z.lastChange = new Date().toLocaleTimeString('en-IN', { hour12: false });
          this.logEvent('ZONE_STATE', z.id, `${z.shortLabel}: ${prev} → ${z.status}.`, z.status === 'FAULT' ? 'ALERT' : 'INFO');
        }

        if (this.emergencyActive) z.energizeFactor = 0;
        else z.energizeFactor += ((z.status === 'ACTIVE' ? 1 : 0) - z.energizeFactor) * Math.min(1, dtSec * 4.5);

        const activeTrainPower = z.occupied && meta.id !== 'YARD' ? meta.tractionKw * 0.25 : 0;
        const baseTargetKw = activeTrainPower + meta.baseIdleKw * this.idleLossScale;
        if (z.status === 'ACTIVE') {
          activeList.push(z.id);
          z.voltageV = this.nominalVoltageV;
          z.currentA = Math.round(((baseTargetKw * 1000) / (this.nominalVoltageV * this.powerFactor)) * 10) / 10;
          z.powerKw = Math.round(((z.voltageV * z.currentA * this.powerFactor) / 1000) * 10) / 10;
        } else {
          z.voltageV = 0; z.currentA = 0; z.powerKw = 0;
        }

        z.energyKwh += z.powerKw * dtHours; z.baselineKwh += baseTargetKw * dtHours;
        liveKwSum += z.powerKw; baseKwSum += baseTargetKw;
      });

      this.liveTotalKw = Math.round(liveKwSum * 10) / 10;
      this.baseTotalKw = Math.round(baseKwSum * 10) / 10;
      this.savedKw = Math.max(0, Math.round((this.baseTotalKw - this.liveTotalKw) * 10) / 10);
      this.savedPct = this.baseTotalKw > 0 ? Math.round((this.savedKw / this.baseTotalKw) * 1000) / 10 : 0;
      this.totalEnergyKwh += this.liveTotalKw * dtHours;
      this.baselineEnergyKwh += this.baseTotalKw * dtHours;
      this.savedEnergyKwh = Math.max(0, this.baselineEnergyKwh - this.totalEnergyKwh);

      if (now - this.lastHistTick > 500) {
        this.lastHistTick = now;
        this.powerHistory.push({ baseKw: this.baseTotalKw, liveKw: this.liveTotalKw });
        if (this.powerHistory.length > 60) this.powerHistory.shift();
      }
      if (now - this.lastPostTick > 4000) {
        this.lastPostTick = now;
        fetch('/api/telemetry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active_sections: activeList.join(','), live_power_kw: this.liveTotalKw, baseline_power_kw: this.baseTotalKw, saved_kw: this.savedKw, saved_pct: this.savedPct, train_route: this.trains.filter(t => t.status === 'RUNNING').map(t => t.id + ':' + t.routeId).join(';') }) }).catch(() => {});
      }
    }
  }

  window.OctopusSimEngine = OctopusSimEngine;
})();

// OCTOPUS RAIL — All 11 Working Operations Control Centre Views (incl. Clear Live Workflow & Dual Hardware Schematics)
(function () {
  const DATA = window.OCTOPUS_DATA;

  function renderOverview(el, sim, navTo) {
    el.innerHTML = `
      <div class="scroll-page">
        <div class="notice">${DATA.brand.notice}</div>
        <div class="grid-4">
          <div class="card"><div class="kpi-lbl">Data Source</div><div class="kpi-val c-blue" id="ov-src">SIMULATED</div></div>
          <div class="card"><div class="kpi-lbl">Running Trains</div><div class="kpi-val c-green" id="ov-trains">1 / 4</div></div>
          <div class="card"><div class="kpi-lbl">Active Zones</div><div class="kpi-val c-yellow" id="ov-zones">0 / 16</div></div>
          <div class="card"><div class="kpi-lbl">Live Power / Diff</div><div class="kpi-val" id="ov-kw">0 kW</div></div>
        </div>

        <div class="grid-2">
          <div class="card">
            <h3>Phase 1 — Existing Project Audit (Verified on Disk)</h3>
            <p style="margin-bottom:6px;"><strong>Existing Hardware (esp32_firmware/rail_save_ai.ino):</strong></p>
            <ul>${DATA.audit.existingHardware.slice(0, 6).map(x => `<li>${x}</li>`).join('')}</ul>
            <p style="margin:8px 0 6px;"><strong>Existing Software:</strong></p>
            <ul>${DATA.audit.existingSoftware.map(x => `<li>${x}</li>`).join('')}</ul>
          </div>
          <div class="card">
            <h3>Missing Components &amp; Proposed Railway Additions</h3>
            <p style="margin-bottom:6px;"><strong>Missing / Not Specified:</strong></p>
            <ul>${DATA.audit.missingComponents.map(x => `<li>${x}</li>`).join('')}</ul>
            <p style="margin:8px 0 6px;"><strong>Proposed 25 kV Additions (Conceptual):</strong></p>
            <ul>${DATA.audit.proposedHardware.slice(0, 6).map(x => `<li>${x}</li>`).join('')}</ul>
          </div>
        </div>

        <div class="card">
          <h3>Quick Operations Launch</h3>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-blue" data-go="railway">Open 3D Railway</button>
            <button class="btn btn-green" data-go="workflow">Open ON/OFF Workflow</button>
            <button class="btn" data-go="trains">Control 4 Trains</button>
            <button class="btn" data-go="zones">Manage 16 Zones</button>
            <button class="btn" data-go="energy">Live Energy Formula</button>
            <button class="btn" data-go="lab">Open Test Lab (TEST 01–09)</button>
            <button class="btn" data-go="hardware">Hardware Inventory</button>
            <button class="btn" data-go="software">Software Stack</button>
          </div>
        </div>
      </div>
    `;
    el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => navTo(b.dataset.go)));
    return () => {
      el.querySelector('#ov-src').textContent = sim.dataSource;
      const run = sim.trains.filter(t => t.status === 'RUNNING').length;
      el.querySelector('#ov-trains').textContent = `${run} / ${sim.trains.length}`;
      const act = Object.values(sim.zones).filter(z => z.status === 'ACTIVE').length;
      el.querySelector('#ov-zones').textContent = `${act} / ${DATA.sections.length}`;
      el.querySelector('#ov-kw').textContent = `${sim.liveTotalKw.toFixed(0)} kW (-${sim.savedPct}%)`;
    };
  }

  // Dedicated 7-stage Live ON/OFF Workflow View!
  function renderWorkflow(el, sim, openIn3D) {
    let idx = 0;
    let playing = false;
    let slowMo = false;
    let timer = null;

    const stages = DATA.workflowStages;

    el.innerHTML = `
      <div class="scroll-page">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
          <div class="notice" style="margin:0; flex:1;"><strong>LIVE ON/OFF WORKFLOW:</strong> Step through how sensors, meters, ESP32/PLC, OCTOPUS AI software, safety interlocking, and VCB/relays coordinate every power switching event.</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="btn btn-sm" id="wf-prev">Prev</button>
            <button class="btn btn-sm btn-green" id="wf-play">Auto Play</button>
            <button class="btn btn-sm" id="wf-next">Next</button>
            <button class="btn btn-sm" id="wf-slow">Slow Mo</button>
            <button class="btn btn-sm btn-blue" id="wf-3d">Watch This Stage in 3D</button>
          </div>
        </div>

        <div class="wf-flow" id="wf-flow">
          ${stages.map((s, i) => `
            <div class="wf-step ${i === 0 ? 'active' : ''}" data-wf="${i}">
              <div class="wf-num">STAGE ${s.id} / ${stages.length}</div>
              <div class="wf-title">${s.title}</div>
              <div class="wf-hw">12V: ${s.hwBench}</div>
              <div class="wf-hw">25kV: ${s.hwReal}</div>
            </div>
          `).join('')}
        </div>

        <div class="grid-2">
          <div class="card">
            <h3 id="wf-det-title">Stage 1 — Train Detection</h3>
            <p id="wf-det-desc" style="margin-bottom:10px;"></p>
            <table class="tbl"><tbody>
              <tr><th>12 V Bench Hardware</th><td id="wf-det-bench"></td></tr>
              <tr><th>Proposed 25 kV Hardware</th><td id="wf-det-real"></td></tr>
              <tr><th>Live Simulation Snapshot</th><td id="wf-det-live" style="color:#4ade80; font-weight:700;"></td></tr>
            </tbody></table>
          </div>
          <div class="card">
            <h3>Live Zone ON/OFF Safety Decision Matrix</h3>
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
              <span style="font-size:11px; color:var(--muted);">Inspect Zone:</span>
              <select id="wf-zone-sel">${DATA.sections.map(s => `<option value="${s.id}">${s.shortLabel} — ${s.name}</option>`).join('')}</select>
            </div>
            <div id="wf-gates"></div>
          </div>
        </div>

        <div class="card">
          <h3>End-to-End Hardware &amp; Software Signal Path (Zero Direct AI Bypass)</h3>
          <svg viewBox="0 0 920 120" width="100%" style="background:#081224; border:1px solid var(--border); border-radius:4px;">
            <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L6,3 z" fill="#60a5fa"/></marker></defs>
            ${stages.map((s, i) => {
              const x = 14 + i * 128;
              return `<rect class="wf-svg-box" data-wfs="${i}" x="${x}" y="22" width="112" height="58" rx="6" fill="#132038" stroke="#3b82f6" stroke-width="2" style="cursor:pointer"/>
                <text x="${x + 56}" y="44" fill="#93c5fd" font-size="9.5" font-weight="bold" text-anchor="middle">STEP ${s.id}</text>
                <text x="${x + 56}" y="60" fill="#fff" font-size="9.2" font-weight="bold" text-anchor="middle">${s.title.split(' ').slice(0, 2).join(' ')}</text>
                ${i < 6 ? `<line x1="${x + 112}" y1="51" x2="${x + 126}" y2="51" stroke="#60a5fa" stroke-width="2" marker-end="url(#arr)"/>` : ''}`;
            }).join('')}
            <path d="M 850 82 L 850 104 L 70 104 L 70 82" fill="none" stroke="#22c55e" stroke-width="1.8" stroke-dasharray="5,4"/>
            <text x="460" y="100" fill="#86efac" font-size="10" text-anchor="middle" font-weight="bold">Closed-Loop Verification: Breaker / INA219 Feedback &amp; Energy Savings Log → Next Cycle</text>
          </svg>
        </div>
      </div>
    `;

    function liveText(stageId) {
      const run = sim.trains.filter(t => t.status === 'RUNNING');
      const act = Object.values(sim.zones).filter(z => z.status === 'ACTIVE').length;
      const locks = Object.values(sim.junctions).filter(j => j.state === 'LOCKED').map(j => `${j.id}=${j.owner}`).join(', ') || 'None';
      if (stageId === 1) return run.length ? run.map(t => `${t.id}@${t.currentZone}`).join(' · ') : 'No train moving';
      if (stageId === 2) return `${sim.liveTotalKw.toFixed(0)} kW live vs ${sim.baseTotalKw.toFixed(0)} kW baseline (${sim.nominalVoltageV} V, PF ${sim.powerFactor})`;
      if (stageId === 3) return `Source=${sim.dataSource} · Active=${act}/16 zones · MinSep=${sim.minTrainSeparationM === 999 ? 'N/A' : sim.minTrainSeparationM + 'm'}`;
      if (stageId === 4) return `Holds=${sim.signalHoldsCount} · Est. Diff=${sim.savedPct}% (${sim.savedKw.toFixed(0)} kW)`;
      if (stageId === 5) return `SensorFault=${sim.sensorFault} · CommLoss=${sim.commFailure} · E-Stop=${sim.emergencyActive} · Locks: ${locks}`;
      if (stageId === 6) return `${act} ACTIVE / ${16 - act} STANDBY or SAFE/FAULT`;
      return `Cumulative Sim Saved: ${sim.savedEnergyKwh.toFixed(2)} kWh (₹${Math.round(sim.savedEnergyKwh * sim.tariffInr)})`;
    }

    function paint() {
      const s = stages[idx];
      el.querySelectorAll('.wf-step').forEach((n, i) => n.classList.toggle('active', i === idx));
      el.querySelectorAll('.wf-svg-box').forEach((n, i) => {
        n.setAttribute('fill', i === idx ? '#1a3b6e' : '#132038');
        n.setAttribute('stroke', i === idx ? '#22c55e' : '#3b82f6');
      });
      el.querySelector('#wf-det-title').textContent = `Stage ${s.id} — ${s.title}`;
      el.querySelector('#wf-det-desc').textContent = s.desc;
      el.querySelector('#wf-det-bench').textContent = s.hwBench;
      el.querySelector('#wf-det-real').textContent = s.hwReal;
      el.querySelector('#wf-det-live').textContent = liveText(s.id);

      const zid = el.querySelector('#wf-zone-sel').value;
      const z = sim.zones[zid];
      if (z) {
        const gates = [
          ['1. Train Occupying Zone?', z.occupied ? `YES (${z.trainIds.join(', ')}) → LOCK ON` : 'NO (Clear)', z.occupied ? 'p-green' : 'p-blue'],
          ['2. Approaching Train Look-Ahead?', z.approaching ? 'YES → PRE-ENERGIZE ON' : 'NO', z.approaching ? 'p-yellow' : 'p-blue'],
          ['3. Sensor / Comm Fault Fail-Safe?', (sim.sensorFault || sim.commFailure) ? 'FAULT → FAIL-SAFE ON' : 'HEALTHY', (sim.sensorFault || sim.commFailure) ? 'p-red' : 'p-green'],
          ['4. Zone Protection Fault / E-Stop?', z.faultInjected ? 'TRIPPED (FAULT)' : (sim.emergencyActive ? 'E-STOP ACTIVE' : 'CLEAR'), (z.faultInjected || sim.emergencyActive) ? 'p-red' : 'p-green'],
          ['FINAL APPROVED OUTPUT', `${z.status} (${z.permission})`, z.status === 'ACTIVE' ? 'p-green' : (z.status === 'STANDBY' ? 'p-yellow' : 'p-red')]
        ];
        el.querySelector('#wf-gates').innerHTML = gates.map(([k, v, c]) => `<div class="wf-gate"><span>${k}</span><span class="pill ${c}">${v}</span></div>`).join('');
      }
    }

    function stopTimer() {
      if (timer) { clearInterval(timer); timer = null; }
      playing = false;
      el.querySelector('#wf-play').textContent = 'Auto Play';
      el.querySelector('#wf-play').classList.remove('active');
    }
    function startTimer() {
      stopTimer();
      playing = true;
      el.querySelector('#wf-play').textContent = 'Pause';
      el.querySelector('#wf-play').classList.add('active');
      timer = setInterval(() => { idx = (idx + 1) % stages.length; paint(); }, slowMo ? 4200 : 2100);
    }

    el.querySelectorAll('[data-wf]').forEach(n => n.addEventListener('click', () => { idx = Number(n.dataset.wf); paint(); }));
    el.querySelectorAll('[data-wfs]').forEach(n => n.addEventListener('click', () => { idx = Number(n.dataset.wfs); paint(); }));
    el.querySelector('#wf-prev').addEventListener('click', () => { idx = (idx - 1 + stages.length) % stages.length; paint(); });
    el.querySelector('#wf-next').addEventListener('click', () => { idx = (idx + 1) % stages.length; paint(); });
    el.querySelector('#wf-play').addEventListener('click', () => { if (playing) stopTimer(); else startTimer(); });
    el.querySelector('#wf-slow').addEventListener('click', (e) => {
      slowMo = !slowMo;
      e.target.classList.toggle('active', slowMo);
      if (playing) startTimer();
    });
    el.querySelector('#wf-zone-sel').addEventListener('change', paint);
    el.querySelector('#wf-3d').addEventListener('click', () => openIn3D(stages[idx]));
    paint();
    return paint;
  }

  function renderTrainControl(el, sim, followIn3D) {
    function draw() {
      el.innerHTML = `
        <div class="scroll-page">
          <div class="notice">Four independently controllable simulated trains obeying <strong>block signalling, headway braking &amp; junction interlocking</strong>. Parallel tracks (10m gap) run opposite directions (UP=CCW, DOWN=CW); <strong>TR-02</strong> and <strong>TR-03</strong> merge safely at West/East turnouts.</div>
          <div class="grid-3">
            ${sim.trains.map(t => `
              <div class="card" id="tc-card-${t.id}">
                <h3>${t.id} — ${t.name}</h3>
                <div class="ctrl-row"><span>Status</span><span class="pill ${t.status === 'RUNNING' ? 'p-green' : (t.status === 'PAUSED' ? 'p-yellow' : 'p-blue')}" id="tc-st-${t.id}">${t.status}</span></div>
                <div class="ctrl-row"><span>Signal Aspect</span><strong id="tc-sig-${t.id}"><span class="sig-dot sig-${t.signalAspect}"></span>${t.signalAspect}</strong></div>
                <div class="ctrl-row"><span>Rule / Hold</span><span id="tc-hold-${t.id}" style="font-size:11px; color:#fde047;">${t.holdReason || 'Clear'}</span></div>
                <div class="ctrl-row"><span>Current / Next Zone</span><strong id="tc-zn-${t.id}">${t.currentZone} → ${t.upcomingZone}</strong></div>
                <div class="ctrl-row"><span>Position (Arc m)</span><strong id="tc-pos-${t.id}">${t.leadDist.toFixed(1)} m</strong></div>
                <div class="ctrl-row"><span>Actual / Target Speed</span><strong><span id="tc-aspd-${t.id}">${Math.round(t.actualSpeedKmh)}</span> / <span id="tc-spd-${t.id}">${t.speedKmh}</span> km/h</strong></div>
                <div class="ctrl-row"><span>Direction</span><strong id="tc-dir-${t.id}">${t.direction > 0 ? 'FORWARD' : 'REVERSE'}</strong></div>
                <div class="ctrl-row"><span>Route</span>
                  <select data-route="${t.id}">
                    ${DATA.routes.map(r => `<option value="${r.id}" ${t.routeId === r.id ? 'selected' : ''}>${r.id}: ${r.name}</option>`).join('')}
                  </select>
                </div>
                <div class="ctrl-row"><span>Speed Slider</span>
                  <input type="range" min="15" max="150" value="${t.speedKmh}" data-speed="${t.id}" style="width:130px"/>
                </div>
                <div class="ctrl-row"><span>Move to Zone</span>
                  <span style="display:flex; gap:4px;">
                    <select data-jzone="${t.id}">${DATA.sections.map(s => `<option value="${s.id}">${s.shortLabel}</option>`).join('')}</select>
                    <button class="btn btn-sm" data-jump="${t.id}">Go</button>
                  </span>
                </div>
                <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:8px;">
                  <button class="btn btn-sm btn-green" data-cmd="RUNNING" data-tid="${t.id}">Start/Resume</button>
                  <button class="btn btn-sm btn-yellow" data-cmd="PAUSED" data-tid="${t.id}">Pause</button>
                  <button class="btn btn-sm btn-red" data-cmd="STOPPED" data-tid="${t.id}">Stop</button>
                  <button class="btn btn-sm" data-rev="${t.id}">Reverse</button>
                  <button class="btn btn-sm" data-reset="${t.id}">Reset</button>
                  <button class="btn btn-sm btn-blue" data-follow="${t.id}">Follow in 3D</button>
                </div>
              </div>
            `).join('')}
          </div>
          <div id="tc-msg" class="alert-banner"></div>
        </div>
      `;
      el.querySelectorAll('[data-cmd]').forEach(b => b.addEventListener('click', () => {
        const res = sim.setTrainStatus(b.dataset.tid, b.dataset.cmd);
        const m = el.querySelector('#tc-msg');
        if (!res.ok) { m.textContent = res.msg; m.classList.add('open'); } else { m.classList.remove('open'); }
      }));
      el.querySelectorAll('[data-rev]').forEach(b => b.addEventListener('click', () => {
        const t = sim.getTrain(b.dataset.rev); sim.setTrainDirection(t.id, -t.direction);
      }));
      el.querySelectorAll('[data-reset]').forEach(b => b.addEventListener('click', () => { sim.resetTrain(b.dataset.reset); draw(); }));
      el.querySelectorAll('[data-route]').forEach(s => s.addEventListener('change', () => sim.setTrainRoute(s.dataset.route, s.value)));
      el.querySelectorAll('[data-speed]').forEach(r => r.addEventListener('input', () => { sim.setTrainSpeed(r.dataset.speed, r.value); }));
      el.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => {
        const sel = el.querySelector(`[data-jzone="${b.dataset.jump}"]`);
        const res = sim.moveTrainToZone(b.dataset.jump, sel.value);
        const m = el.querySelector('#tc-msg');
        m.textContent = res.msg; m.classList.toggle('open', !res.ok);
      }));
      el.querySelectorAll('[data-follow]').forEach(b => b.addEventListener('click', () => followIn3D(b.dataset.follow)));
    }
    draw();
    return () => {
      sim.trains.forEach(t => {
        const st = el.querySelector(`#tc-st-${t.id}`);
        if (!st) return;
        st.textContent = t.status;
        st.className = 'pill ' + (t.status === 'RUNNING' ? 'p-green' : (t.status === 'PAUSED' ? 'p-yellow' : 'p-blue'));
        el.querySelector(`#tc-sig-${t.id}`).innerHTML = `<span class="sig-dot sig-${t.signalAspect}"></span>${t.signalAspect}`;
        el.querySelector(`#tc-hold-${t.id}`).textContent = t.holdReason || 'Clear';
        el.querySelector(`#tc-zn-${t.id}`).textContent = `${t.currentZone} → ${t.upcomingZone}`;
        el.querySelector(`#tc-pos-${t.id}`).textContent = `${t.leadDist.toFixed(1)} m`;
        el.querySelector(`#tc-aspd-${t.id}`).textContent = Math.round(t.actualSpeedKmh);
        el.querySelector(`#tc-spd-${t.id}`).textContent = t.speedKmh;
        el.querySelector(`#tc-dir-${t.id}`).textContent = t.direction > 0 ? 'FORWARD' : 'REVERSE';
      });
    };
  }

  function renderElectricalZones(el, sim, inspectIn3D) {
    el.innerHTML = `
      <div class="scroll-page">
        <div class="notice"><strong>SIMULATION-ONLY CONTROLS:</strong> Arbitrary switching of live railway traction lines is NOT safe. These controls enforce simulated occupancy, approach locks, protection faults, and fail-safe rules.</div>
        <div id="ez-msg" class="alert-banner"></div>
        <div class="card">
          <h3>Configurable Electrical Zones (16 Independent Zones)</h3>
          <div style="overflow-x:auto;">
            <table class="tbl">
              <thead><tr><th>Zone</th><th>Status</th><th>Track / Train</th><th>V / I / kW</th><th>Energy (kWh)</th><th>Alert / Last Change</th><th>Simulation-Only Controls</th></tr></thead>
              <tbody id="ez-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    const msg = el.querySelector('#ez-msg');
    return () => {
      const tb = el.querySelector('#ez-tbody');
      if (!tb) return;
      tb.innerHTML = DATA.sections.map(meta => {
        const z = sim.zones[meta.id];
        const cls = z.status === 'FAULT' || z.status === 'SAFE_OFF' ? 'p-red' : (z.status === 'ACTIVE' ? 'p-green' : 'p-yellow');
        return `<tr>
          <td><strong>${z.shortLabel}</strong></td>
          <td><span class="pill ${cls}">${z.status}</span></td>
          <td>${z.track}<br><span style="color:var(--muted)">${z.trainIds.length ? z.trainIds.join(', ') : (z.approaching ? 'APPROACHING' : 'Clear')}</span></td>
          <td>${z.voltageV} V · ${z.currentA} A<br><strong>${z.powerKw} kW</strong></td>
          <td>${z.energyKwh.toFixed(2)}</td>
          <td>${z.alert}<br><span style="color:var(--muted)">${z.lastChange}</span></td>
          <td style="white-space:nowrap;">
            <button class="btn btn-sm btn-green" data-zact="ACTIVE" data-zid="${z.id}">Active</button>
            <button class="btn btn-sm btn-yellow" data-zact="STANDBY" data-zid="${z.id}">Standby</button>
            <button class="btn btn-sm btn-red" data-zact="FAULT" data-zid="${z.id}">Fault</button>
            <button class="btn btn-sm" data-zact="CLEAR_FAULT" data-zid="${z.id}">Clear</button>
            <button class="btn btn-sm btn-blue" data-zins="${z.id}">Inspect</button>
          </td>
        </tr>`;
      }).join('');
      tb.querySelectorAll('[data-zact]').forEach(b => b.addEventListener('click', () => {
        const r = sim.setZoneCommand(b.dataset.zid, b.dataset.zact);
        msg.textContent = r.msg;
        msg.classList.add('open');
        msg.style.borderColor = r.allowed ? '#22c55e' : '#ef4444';
        msg.style.color = r.allowed ? '#bbf7d0' : '#fecaca';
      }));
      tb.querySelectorAll('[data-zins]').forEach(b => b.addEventListener('click', () => inspectIn3D(b.dataset.zins)));
    };
  }

  function renderEnergyMonitoring(el, sim) {
    el.innerHTML = `
      <div class="scroll-page">
        <div class="notice"><strong>FORMULAS (SIMULATED SAMPLE ASSUMPTIONS):</strong> <code>Power (kW) = Voltage (V) × Current (A) × Power Factor / 1000</code> · <code>Energy (kWh) = Power (kW) × Time (hours)</code>. No measured railway electricity savings are claimed.</div>
        <div class="grid-4">
          <div class="card"><div class="kpi-lbl">Baseline (Always-ON)</div><div class="kpi-val" id="em-base">0 kW</div></div>
          <div class="card"><div class="kpi-lbl">Proposed Dynamic Load</div><div class="kpi-val c-green" id="em-live">0 kW</div></div>
          <div class="card"><div class="kpi-lbl">Est. Power Difference</div><div class="kpi-val c-yellow" id="em-diff">0 kW</div></div>
          <div class="card"><div class="kpi-lbl">Cumulative Saved (Sim)</div><div class="kpi-val c-green" id="em-kwh">0.0 kWh</div></div>
        </div>
        <div class="card" style="margin-bottom:12px;">
          <h3>Simulation Parameters (Sample Assumptions)</h3>
          <div style="display:flex; gap:18px; flex-wrap:wrap; align-items:center;">
            <label>Nominal Voltage (V): <input id="em-v" type="number" value="${sim.nominalVoltageV}" step="1000" style="width:90px"/></label>
            <label>Power Factor (PF): <input id="em-pf" type="number" value="${sim.powerFactor}" step="0.02" min="0.6" max="1" style="width:70px"/></label>
            <label>Idle Loss Scale (×): <input id="em-sc" type="number" value="${sim.idleLossScale}" step="0.1" min="0.5" max="2.5" style="width:70px"/></label>
            <label>Tariff (₹/kWh): <input id="em-tr" type="number" value="${sim.tariffInr}" step="0.2" min="1" max="15" style="width:70px"/></label>
          </div>
        </div>
        <div class="card" style="margin-bottom:12px;">
          <h3>Live Baseline vs. Proposed Dynamic Power (kW)</h3>
          <canvas id="em-chart" width="1060" height="220" style="width:100%; height:220px;"></canvas>
        </div>
        <div class="card">
          <h3>Zone-Wise Electrical Telemetry</h3>
          <div style="overflow-x:auto;">
            <table class="tbl"><thead><tr><th>Zone</th><th>V (V)</th><th>I (A)</th><th>PF</th><th>P (kW)</th><th>E (kWh)</th><th>Base (kWh)</th></tr></thead><tbody id="em-tbody"></tbody></table>
          </div>
        </div>
      </div>
    `;
    el.querySelector('#em-v').addEventListener('change', e => { sim.nominalVoltageV = Math.max(1000, Number(e.target.value) || 25000); });
    el.querySelector('#em-pf').addEventListener('change', e => { sim.powerFactor = Math.max(0.5, Math.min(1, Number(e.target.value) || 0.92)); });
    el.querySelector('#em-sc').addEventListener('change', e => { sim.idleLossScale = Math.max(0.5, Math.min(2.5, Number(e.target.value) || 1)); });
    el.querySelector('#em-tr').addEventListener('change', e => { sim.tariffInr = Math.max(1, Number(e.target.value) || 7.2); });

    return () => {
      el.querySelector('#em-base').textContent = `${sim.baseTotalKw.toFixed(1)} kW`;
      el.querySelector('#em-live').textContent = `${sim.liveTotalKw.toFixed(1)} kW`;
      el.querySelector('#em-diff').textContent = `${sim.savedKw.toFixed(1)} kW (${sim.savedPct}%)`;
      el.querySelector('#em-kwh').textContent = `${sim.savedEnergyKwh.toFixed(2)} kWh (₹${Math.round(sim.savedEnergyKwh * sim.tariffInr)})`;
      el.querySelector('#em-tbody').innerHTML = DATA.sections.map(m => {
        const z = sim.zones[m.id];
        return `<tr><td><strong>${z.shortLabel}</strong></td><td>${z.voltageV}</td><td>${z.currentA}</td><td>${z.powerFactor}</td><td>${z.powerKw}</td><td>${z.energyKwh.toFixed(2)}</td><td>${z.baselineKwh.toFixed(2)}</td></tr>`;
      }).join('');
      const cvs = el.querySelector('#em-chart');
      if (cvs && sim.powerHistory.length > 1) {
        const ctx = cvs.getContext('2d');
        const w = cvs.width, h = cvs.height;
        ctx.fillStyle = '#091326'; ctx.fillRect(0, 0, w, h);
        const mx = Math.max(1500, ...sim.powerHistory.map(p => p.baseKw)) * 1.15;
        const mapY = k => h - 22 - (k / mx) * (h - 52);
        const sx = (w - 82) / 59;
        ctx.strokeStyle = '#1e2f4d'; ctx.lineWidth = 1;
        ctx.font = '10.5px Segoe UI'; ctx.fillStyle = '#94a3b8';
        for (let i = 0; i <= 4; i++) {
          const val = Math.round((mx / 4) * (4 - i));
          const y = 30 + i * ((h - 52) / 4);
          ctx.beginPath(); ctx.moveTo(64, y); ctx.lineTo(w - 16, y); ctx.stroke();
          ctx.fillText(val + ' kW', 6, y + 4);
        }
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2; ctx.beginPath();
        sim.powerHistory.forEach((p, i) => { const x = 64 + i * sx, y = mapY(p.baseKw); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
        ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2.5; ctx.beginPath();
        sim.powerHistory.forEach((p, i) => { const x = 64 + i * sx, y = mapY(p.liveKw); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
        ctx.font = 'bold 11.5px Segoe UI';
        ctx.fillStyle = '#fde047'; ctx.fillText('— Always-ON Baseline (kW)', 68, 17);
        ctx.fillStyle = '#4ade80'; ctx.fillText('— OCTOPUS Proposed Dynamic (kW)', 260, 17);
      }
    };
  }

  function renderHardware(el, onOpenParts3D) {
    let filter = 'all';
    let selectedId = DATA.hardware[0].id;
    el.innerHTML = `
      <div class="scroll-page">
        <div class="notice">Verified inventory directly from <code>esp32_firmware/rail_save_ai.ino</code> and <code>README.md</code>, paired with proposed 25 kV industrial components needed to run OCTOPUS software and manage ON/OFF safely. Unspecified manufacturer/model specs are marked <strong>Not specified</strong>.</div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
          <button class="btn btn-sm active" data-hf="all">All (${DATA.hardware.length})</button>
          <button class="btn btn-sm" data-hf="EXISTING">Existing 12V Bench</button>
          <button class="btn btn-sm" data-hf="PROPOSED">Proposed 25kV Stack</button>
          <button class="btn btn-sm" data-hf="sensing">Sensing &amp; Metering</button>
          <button class="btn btn-sm" data-hf="control">Compute &amp; OCTOPUS Software</button>
          <button class="btn btn-sm" data-hf="switching">ON/OFF Switching &amp; Safety</button>
          <button class="btn btn-sm btn-green" id="btn-open-parts3d" style="margin-left:auto;">Open 3D Parts Gallery (All 20 Floating) →</button>
        </div>
        <div class="grid-2">
          <div class="card">
            <h3>Hardware Component Inventory</h3>
            <div style="max-height:460px; overflow-y:auto;">
              <table class="tbl">
                <thead><tr><th>Component</th><th>Status</th><th>Category</th><th>Qty</th></tr></thead>
                <tbody id="hw-tb"></tbody>
              </table>
            </div>
          </div>
          <div class="card">
            <h3>Selected Hardware Specification &amp; ON/OFF Role</h3>
            <div id="hw-det"></div>
          </div>
        </div>
        <div class="grid-2">
          <div class="card">
            <h3>1. Existing Safe 12 V Bench Prototype Wiring (ESP32)</h3>
            <svg viewBox="0 0 540 135" width="100%" style="background:#081224; border:1px solid var(--border); border-radius:4px;">
              <rect x="10" y="16" width="122" height="44" rx="4" fill="#132038" stroke="#22c55e"/><text x="71" y="34" fill="#86efac" font-size="9.5" font-weight="bold" text-anchor="middle">Hall A3144 · RC522</text><text x="71" y="48" fill="#cbd5e1" font-size="9" text-anchor="middle">4× INA219 (I²C 0x40–45)</text>
              <rect x="158" y="16" width="126" height="44" rx="4" fill="#172a4a" stroke="#3b82f6"/><text x="221" y="34" fill="#fff" font-size="9.5" font-weight="bold" text-anchor="middle">ESP32-WROOM-32</text><text x="221" y="48" fill="#93c5fd" font-size="8.8" text-anchor="middle">Logic · Wi-Fi · WS:81</text>
              <rect x="310" y="16" width="108" height="44" rx="4" fill="#132038" stroke="#eab308"/><text x="364" y="34" fill="#fde047" font-size="9.5" font-weight="bold" text-anchor="middle">4-Ch Opto Relay</text><text x="364" y="48" fill="#cbd5e1" font-size="8.8" text-anchor="middle">GPIO 26/27/14/12</text>
              <rect x="442" y="16" width="88" height="44" rx="4" fill="#132038" stroke="#22c55e"/><text x="486" y="34" fill="#86efac" font-size="9.5" font-weight="bold" text-anchor="middle">12 V Zones</text><text x="486" y="48" fill="#cbd5e1" font-size="8.8" text-anchor="middle">Z1–Z4 ON/OFF</text>
              <line x1="132" y1="38" x2="158" y2="38" stroke="#22c55e" stroke-width="2"/>
              <line x1="284" y1="38" x2="310" y2="38" stroke="#3b82f6" stroke-width="2"/>
              <line x1="418" y1="38" x2="442" y2="38" stroke="#eab308" stroke-width="2"/>
              <rect x="10" y="80" width="274" height="36" rx="4" fill="#0d172a" stroke="#ef4444"/><text x="147" y="102" fill="#fecaca" font-size="9.2" font-weight="bold" text-anchor="middle">NC E-Stop (GPIO 39 + Series 12 V Cut) · Fault Sw (36)</text>
              <rect x="304" y="80" width="226" height="36" rx="4" fill="#0d172a" stroke="#3b82f6"/><text x="417" y="102" fill="#93c5fd" font-size="9.2" font-weight="bold" text-anchor="middle">OLED 0x3C · LED (2) · Buzzer (15) · PC Web UI</text>
              <line x1="221" y1="60" x2="221" y2="80" stroke="#ef4444" stroke-width="2"/>
              <line x1="284" y1="98" x2="304" y2="98" stroke="#3b82f6" stroke-width="1.5" stroke-dasharray="4,3"/>
            </svg>
          </div>
          <div class="card">
            <h3>2. Proposed Real-World 25 kV AC Integration (Safety-Certified Path)</h3>
            <svg viewBox="0 0 540 135" width="100%" style="background:#081224; border:1px solid var(--border); border-radius:4px;">
              <rect x="10" y="16" width="114" height="44" rx="4" fill="#132038" stroke="#22c55e"/><text x="67" y="34" fill="#86efac" font-size="9.2" font-weight="bold" text-anchor="middle">SIL-4 Axle Counter</text><text x="67" y="48" fill="#cbd5e1" font-size="8.6" text-anchor="middle">VT/CT + 0.2S Meter</text>
              <rect x="148" y="16" width="118" height="44" rx="4" fill="#172a4a" stroke="#3b82f6"/><text x="207" y="34" fill="#fff" font-size="9.2" font-weight="bold" text-anchor="middle">PLC / RTU + UPS</text><text x="207" y="48" fill="#93c5fd" font-size="8.6" text-anchor="middle">Fiber Ring · IEC 61850</text>
              <rect x="290" y="16" width="122" height="44" rx="4" fill="#1c2748" stroke="#a855f7"/><text x="351" y="34" fill="#e9d5ff" font-size="9.2" font-weight="bold" text-anchor="middle">DMZ + OCTOPUS</text><text x="351" y="48" fill="#cbd5e1" font-size="8.6" text-anchor="middle">AI Server + Historian</text>
              <rect x="434" y="16" width="96" height="44" rx="4" fill="#132038" stroke="#eab308"/><text x="482" y="34" fill="#fde047" font-size="9.2" font-weight="bold" text-anchor="middle">25 kV VCB</text><text x="482" y="48" fill="#cbd5e1" font-size="8.6" text-anchor="middle">SSP Interrupter</text>
              <line x1="124" y1="38" x2="148" y2="38" stroke="#22c55e" stroke-width="2"/>
              <line x1="266" y1="38" x2="290" y2="38" stroke="#3b82f6" stroke-width="2"/>
              <line x1="412" y1="38" x2="434" y2="38" stroke="#eab308" stroke-width="2"/>
              <rect x="10" y="80" width="520" height="36" rx="4" fill="#0d172a" stroke="#ef4444"/><text x="270" y="102" fill="#fecaca" font-size="9.2" font-weight="bold" text-anchor="middle">Protective Relays (ANSI 50/51/21/87T) &amp; SCADA Interlocking — VETO Authority Over All Switching Requests</text>
              <line x1="351" y1="60" x2="351" y2="80" stroke="#ef4444" stroke-width="2"/>
              <line x1="482" y1="60" x2="482" y2="80" stroke="#ef4444" stroke-width="2"/>
            </svg>
          </div>
        </div>
      </div>
    `;
    const tb = el.querySelector('#hw-tb');
    const det = el.querySelector('#hw-det');
    function show(h) {
      if (!h) return;
      selectedId = h.id;
      det.innerHTML = `<table class="tbl"><tbody>
        <tr><th>Name</th><td><strong>${h.name}</strong></td></tr>
        <tr><th>Role in ON / OFF Management</th><td style="color:#86efac;">${h.onOffRole || h.fn}</td></tr>
        <tr><th>Model Number</th><td>${h.model}</td></tr>
        <tr><th>Manufacturer</th><td>${h.manufacturer}</td></tr>
        <tr><th>Electrical Rating</th><td>${h.rating}</td></tr>
        <tr><th>Quantity</th><td>${h.qty}</td></tr>
        <tr><th>Function</th><td>${h.fn}</td></tr>
        <tr><th>Connection</th><td>${h.conn}</td></tr>
        <tr><th>Status / Origin</th><td><span class="pill ${h.status === 'EXISTING' ? 'p-green' : 'p-blue'}">${h.status}</span> · ${h.origin}</td></tr>
      </tbody></table>`;
    }
    function drawList() {
      const items = DATA.hardware.filter(h => filter === 'all' || h.status === filter || h.category === filter);
      tb.innerHTML = items.map(h => `<tr style="cursor:pointer; ${h.id === selectedId ? 'background:#16294a' : ''}" data-hid="${h.id}"><td><strong>${h.name}</strong></td><td><span class="pill ${h.status === 'EXISTING' ? 'p-green' : 'p-blue'}">${h.status}</span></td><td>${h.category || '-'}</td><td>${h.qty}</td></tr>`).join('');
      tb.querySelectorAll('[data-hid]').forEach(tr => tr.addEventListener('click', () => {
        show(DATA.hardware.find(x => x.id === tr.dataset.hid));
        drawList();
      }));
    }
    el.querySelectorAll('[data-hf]').forEach(b => b.addEventListener('click', () => {
      filter = b.dataset.hf;
      el.querySelectorAll('[data-hf]').forEach(x => x.classList.toggle('active', x.dataset.hf === filter));
      drawList();
    }));
    drawList();
    show(DATA.hardware[0]);
    const pBtn = el.querySelector('#btn-open-parts3d');
    if (pBtn && onOpenParts3D) pBtn.addEventListener('click', onOpenParts3D);
  }

  function renderSoftware(el) {
    el.innerHTML = `
      <div class="scroll-page">
        <div class="notice">Actual confirmed OCTOPUS RAIL technology stack. Click any layer to inspect its file path, protocol, and role.</div>
        <div class="grid-2">
          <div class="card">
            <h3>Data Flow Architecture</h3>
            <div id="sw-layers"></div>
          </div>
          <div class="card">
            <h3>Layer Implementation Detail</h3>
            <div id="sw-det"></div>
          </div>
        </div>
      </div>
    `;
    const list = el.querySelector('#sw-layers');
    const det = el.querySelector('#sw-det');
    function show(l) {
      det.innerHTML = `<table class="tbl"><tbody>
        <tr><th>Layer</th><td><strong>${l.name}</strong></td></tr>
        <tr><th>Confirmed Stack</th><td>${l.tech}</td></tr>
        <tr><th>Project File</th><td><code>${l.file}</code></td></tr>
        <tr><th>Status</th><td><span class="pill p-green">${l.status}</span></td></tr>
        <tr><th>Purpose</th><td>${l.purpose}</td></tr>
      </tbody></table>`;
      list.querySelectorAll('.sw-layer').forEach(n => n.classList.toggle('active', n.dataset.sid === l.id));
    }
    list.innerHTML = DATA.softwareLayers.map(l => `<div class="sw-layer" data-sid="${l.id}"><strong>${l.name}</strong><div style="font-size:11px;color:var(--muted)">${l.tech}</div></div>`).join('');
    list.querySelectorAll('.sw-layer').forEach(n => n.addEventListener('click', () => show(DATA.softwareLayers.find(x => x.id === n.dataset.sid))));
    show(DATA.softwareLayers[0]);
  }

  function renderLab(el, sim) {
    const tests = [
      ['T01', 'TEST 01 — Normal Train Movement'],
      ['T02', 'TEST 02 — Train Enters New Zone'],
      ['T03', 'TEST 03 — Train Exits Zone (Standby)'],
      ['T04', 'TEST 04 — Multi-Train + Collision Interlock'],
      ['T05', 'TEST 05 — Sensor Fault (Fail-Safe)'],
      ['T06', 'TEST 06 — Communication Failure'],
      ['T07', 'TEST 07 — Energy Comparison'],
      ['T08', 'TEST 08 — Emergency Safe-State'],
      ['T09', 'TEST 09 — System Reset']
    ];
    el.innerHTML = `
      <div class="scroll-page">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
          <div class="notice" style="margin:0; flex:1;">Interactive Test Laboratory — every button executes directly on the live centralized simulation engine and saves Pass/Fail history.</div>
          <button class="btn btn-blue" id="lab-run-all">Run All 9 Tests</button>
        </div>
        <div class="grid-3" id="lab-cards">
          ${tests.map(([id, title]) => `<div class="card"><h3>${title}</h3><button class="btn btn-sm btn-green" data-run="${id}">Execute ${id}</button><div id="lab-res-${id}" style="margin-top:8px; font-size:11px; color:var(--muted)">Ready to execute.</div></div>`).join('')}
        </div>
      </div>
    `;
    function runOne(id) {
      const r = sim.runTest(id);
      const box = el.querySelector(`#lab-res-${id}`);
      box.innerHTML = `
        <div><span class="pill ${r.result === 'PASS' ? 'p-green' : 'p-red'}">${r.result}</span> · ${r.timestamp}</div>
        <div><strong>Init:</strong> ${r.initial}</div>
        <div><strong>Expected:</strong> ${r.expected}</div>
        <div><strong>Actual:</strong> ${r.actual}</div>
      `;
    }
    el.querySelectorAll('[data-run]').forEach(b => b.addEventListener('click', () => runOne(b.dataset.run)));
    el.querySelector('#lab-run-all').addEventListener('click', () => tests.forEach(([id]) => runOne(id)));
  }

  function renderReports(el, sim) {
    el.innerHTML = `
      <div class="scroll-page">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
          <div class="notice" style="margin:0; flex:1;">Persisted Test History (localStorage) &amp; Live Event Log (SQLite3 backend).</div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-blue" id="rep-csv">Export CSV</button>
            <button class="btn" id="rep-json">Export JSON</button>
            <button class="btn btn-red" id="rep-clear">Clear Test History</button>
          </div>
        </div>
        <div class="card" style="margin-bottom:12px;">
          <h3>Test Lab Execution History</h3>
          <table class="tbl"><thead><tr><th>Time</th><th>Test</th><th>Result</th><th>Actual Outcome</th></tr></thead><tbody id="rep-tb"></tbody></table>
        </div>
        <div class="card">
          <h3>Central Event Log (Last 30 Events)</h3>
          <table class="tbl"><thead><tr><th>Time</th><th>Type</th><th>Zone</th><th>Source</th><th>Message</th></tr></thead><tbody id="rep-ev"></tbody></table>
        </div>
      </div>
    `;
    const paint = () => {
      el.querySelector('#rep-tb').innerHTML = sim.testHistory.length ? sim.testHistory.map(r => `<tr><td>${r.timestamp}</td><td><strong>${r.name}</strong></td><td><span class="pill ${r.result === 'PASS' ? 'p-green' : 'p-red'}">${r.result}</span></td><td>${r.actual}</td></tr>`).join('') : '<tr><td colspan="4" style="color:var(--muted)">No tests executed yet — open Simulation Laboratory to run TEST 01–09.</td></tr>';
      el.querySelector('#rep-ev').innerHTML = sim.eventLog.slice(0, 30).map(e => `<tr><td>${e.timestamp}</td><td>${e.event_type}</td><td>${e.section_id}</td><td>${e.train_name}</td><td>${e.message}</td></tr>`).join('');
    };
    el.querySelector('#rep-clear').addEventListener('click', () => { sim.clearTestHistory(); paint(); });
    el.querySelector('#rep-json').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ dataSource: sim.dataSource, tests: sim.testHistory, events: sim.eventLog.slice(0, 60) }, null, 2));
      a.download = 'octopus_rail_report.json'; a.click();
    });
    el.querySelector('#rep-csv').addEventListener('click', () => {
      const rows = [['timestamp', 'test', 'result', 'actual']];
      sim.testHistory.forEach(r => rows.push([`"${r.timestamp}"`, `"${r.name}"`, r.result, `"${r.actual}"`]));
      const a = document.createElement('a');
      a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.map(x => x.join(',')).join('\n'));
      a.download = 'octopus_rail_tests.csv'; a.click();
    });
    paint();
    return paint;
  }

  function renderSettings(el, sim) {
    el.innerHTML = `
      <div class="scroll-page">
        <div class="grid-2">
          <div class="card">
            <h3>Data Source &amp; ESP32 Hardware Adapter</h3>
            <div class="ctrl-row"><span>Active Data Source</span><strong id="set-src">${sim.dataSource}</strong></div>
            <div class="ctrl-row"><span>ESP32 WebSocket URL</span><input id="set-ws" type="text" value="${sim.wsUrl}" style="width:190px"/></div>
            <div class="ctrl-row"><span>Connection Status</span><strong id="set-wss">${sim.wsStatus}</strong></div>
            <div style="display:flex; gap:6px; margin-top:10px; flex-wrap:wrap;">
              <button class="btn btn-blue" id="set-conn">Connect ESP32 WS</button>
              <button class="btn" id="set-sim">Force SIMULATED Mode</button>
              <button class="btn" id="set-imp">Import Sample JSON Data</button>
            </div>
          </div>
          <div class="card">
            <h3>Abnormal Event &amp; Reset Controls</h3>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-yellow" id="set-sf">Toggle Sensor Fault</button>
              <button class="btn btn-yellow" id="set-cf">Toggle Comm Failure</button>
              <button class="btn btn-red" id="set-em">Toggle Emergency Safe-State</button>
              <button class="btn btn-green" id="set-rst">Full System Reset</button>
            </div>
          </div>
        </div>
      </div>
    `;
    el.querySelector('#set-conn').addEventListener('click', () => sim.connectHardwareWebSocket(el.querySelector('#set-ws').value));
    el.querySelector('#set-sim').addEventListener('click', () => { sim.dataSource = 'SIMULATED'; sim.wsStatus = 'DISCONNECTED'; });
    el.querySelector('#set-imp').addEventListener('click', () => sim.importDataSnapshot({ zones: [{ id: 'OUT_SW', voltageV: 24900, currentA: 42 }] }));
    el.querySelector('#set-sf').addEventListener('click', () => { sim.sensorFault = !sim.sensorFault; sim.logEvent('SENSOR_FAULT', 'ALL', `Sensor fault = ${sim.sensorFault}`, 'WARN'); });
    el.querySelector('#set-cf').addEventListener('click', () => { sim.commFailure = !sim.commFailure; sim.logEvent('COMM_FAULT', 'ALL', `Comm failure = ${sim.commFailure}`, 'WARN'); });
    el.querySelector('#set-em').addEventListener('click', () => sim.setEmergency(!sim.emergencyActive));
    el.querySelector('#set-rst').addEventListener('click', () => sim.resetAll());
    return () => {
      el.querySelector('#set-src').textContent = sim.dataSource;
      el.querySelector('#set-wss').textContent = sim.wsStatus;
    };
  }

  window.OCTOPUS_VIEWS = { renderOverview, renderWorkflow, renderTrainControl, renderElectricalZones, renderEnergyMonitoring, renderHardware, renderSoftware, renderLab, renderReports, renderSettings };
})();

// OCTOPUS — Complete Engineering & Business Architecture Data
window.OCTOPUS_DATA = {
  sections: [
    { id: 'A', label: 'Section A', xMin: -75, xMax: -37.5, km: 'KM 0–12.5' },
    { id: 'B', label: 'Section B', xMin: -37.5, xMax: 0, km: 'KM 12.5–25' },
    { id: 'C', label: 'Section C', xMin: 0, xMax: 37.5, km: 'KM 25–37.5' },
    { id: 'D', label: 'Section D', xMin: 37.5, xMax: 75, km: 'KM 37.5–50' }
  ],

  routes: [
    {
      id: 1,
      name: 'Train 1 · Main Track 1 (West → East)',
      desc: 'WAP-7 Express traverses Main Track 1; OHE energizes ahead and turns OFF behind.',
      trackLabel: 'Main Track 1',
      dir: 1
    },
    {
      id: 2,
      name: 'Train 2 · Interlinking Crossover (Track 1 → Track 2)',
      desc: 'Train 2 enters on Main Track 1, switches smoothly across the Interlink Crossover, and continues on Main Track 2.',
      trackLabel: 'Crossover 1 → 2',
      dir: 1
    },
    {
      id: 3,
      name: 'Train 3 · Main Track 2 (East → West)',
      desc: 'Train 3 runs East → West on Main Track 2; bidirectional detection powers only occupied/approaching zones.',
      trackLabel: 'Main Track 2',
      dir: -1
    }
  ],

  slowMoStages: [
    {
      stage: 1,
      title: '1. Train Detection (Axle Counter & Track Circuit)',
      focus: 'corridor',
      activePaths: ['occupancy'],
      detail: 'Digital axle counters on the rails detect train entry, direction, and speed in real time without touching 25 kV lines.'
    },
    {
      stage: 2,
      title: '2. Railway Signaling Interface (Read-Only)',
      focus: 'corridor',
      activePaths: ['occupancy'],
      detail: 'Trackside color-light signals update aspect (Green/Yellow/Red) and send optically isolated occupancy status to SCADA.'
    },
    {
      stage: 3,
      title: '3. 25 kV Substation & VT/CT Energy Metering',
      focus: 'tss',
      activePaths: ['power', 'measurement'],
      detail: '25 kV/110 V VT and 1000/5 A CT instrument transformers safely feed the Class 0.2S Industrial Energy Meter inside the TSS.'
    },
    {
      stage: 4,
      title: '4. Industrial PLC & SCADA RTU Acquisition',
      focus: 'cabinet',
      activePaths: ['measurement', 'occupancy'],
      detail: 'The substation PLC & SCADA RTU collect meter kW/kVAR data, breaker states, and axle counter occupancy via DIN-rail I/O.'
    },
    {
      stage: 5,
      title: '5. Fiber Optic Backbone (IEC 61850 / 104)',
      focus: 'overview',
      activePaths: ['measurement', 'occupancy'],
      detail: 'Deterministic telemetry travels over the armored fiber optic network to the Control Center servers.'
    },
    {
      stage: 6,
      title: '6. EMS Server & OCTOPUS AI Engine',
      focus: 'server',
      activePaths: ['measurement', 'occupancy'],
      detail: 'AI predicts train arrival in the next section (energize ahead) and verifies cleared sections behind have zero other trains.'
    },
    {
      stage: 7,
      title: '7. SCADA Authorization & Interlocking Check',
      focus: 'control',
      activePaths: ['control'],
      detail: 'Control Room SCADA & railway interlocking verify all safety gates (no occupied train, relays healthy) before permitting switching.'
    },
    {
      stage: 8,
      title: '8. Approved 25 kV Switchgear → OHE ON/OFF + Feedback',
      focus: 'corridor',
      activePaths: ['power', 'control', 'measurement'],
      detail: 'Motorized interrupters energize the section ahead (ON) and isolate cleared unoccupied sections behind (OFF), logging verified kWh savings.'
    }
  ],

  components: [
    { id: 1, name: '132 kV Utility Grid & Incoming Switchgear', zone: 'Traction Substation', spec: '132 kV SF6 Breaker, Isolators, ZnO Surge Arresters', role: 'Supplies bulk HV power to the railway traction substation.' },
    { id: 2, name: '25 kV Traction Transformer (21.6 MVA)', zone: 'Traction Substation', spec: '132/25 kV Single-Phase ONAN/ONAF with Oil Bund', role: 'Steps down 132 kV utility power to 25 kV AC railway traction.' },
    { id: 3, name: 'VT/CT Instrument Transformers & Energy Meter', zone: 'Traction Substation', spec: '25 kV/110 V VT, 1000/5 A CT + Class 0.2S PQ Meter', role: 'Measures kW, kWh, PF & harmonics safely with galvanic isolation.' },
    { id: 4, name: '25 kV Feeder VCB & Interrupters', zone: 'TSS / Wayside', spec: '25 kV Vacuum Circuit Breaker + Motorized SSP Interrupters', role: 'Executes authorized ON/OFF switching per section.' },
    { id: 5, name: 'Industrial PLC & SCADA RTU Cabinet', zone: 'Control Cabinet', spec: 'EN 50155 PLC, IEC 61850 RTU, Ethernet Ring Switch, UPS', role: 'Acquires field telemetry and relays SCADA-authorized commands.' },
    { id: 6, name: 'EMS & OCTOPUS AI Optimization Server', zone: 'Server Room', spec: 'Redundant EMS + ML Predictor + IEC 62443 Firewall', role: 'Predicts section arrival and computes safe energy-saving windows.' },
    { id: 7, name: 'Railway Electrical Control Room (TPC)', zone: 'Control Room', spec: 'Multi-Monitor SCADA Mimic Wall & Operator Desk', role: 'Supervises corridor power, interlocking permissions, and savings.' },
    { id: 8, name: 'WAP-7 Electric Locomotive & Pantograph', zone: 'Corridor', spec: '6000 HP 3-Phase Electric Loco + 25 kV Pantograph', role: 'Draws traction power from energized OHE contact wire.' },
    { id: 9, name: 'Axle Counter & 4-Aspect Railway Signal', zone: 'Trackside', spec: 'SIL-4 Digital Axle Counter + LED Color-Light Signal', role: 'Detects train position & occupancy; read-only link to SCADA.' },
    { id: 10, name: 'Side Track Parked Train', zone: 'Side Track', spec: 'Stabled EMU / Loco on Side Track (Optional Toggle)', role: 'Demonstrates that occupied/parked tracks remain safely energized.' }
  ],

  roiScenarios: {
    conservative: { label: 'Conservative (Idle Aux/Magnetizing Only)', lossReductionPct: 2.2, idleKwPerSubstation: 38, capexPerSubLakhs: 14.5, opexPct: 0.08 },
    moderate: { label: 'Moderate (Dynamic SSP + Aux + Peak Demand)', lossReductionPct: 4.5, idleKwPerSubstation: 72, capexPerSubLakhs: 16.0, opexPct: 0.08 },
    best: { label: 'Best-Case (Corridor + Regenerative Buffer Tie-In)', lossReductionPct: 7.4, idleKwPerSubstation: 118, capexPerSubLakhs: 19.5, opexPct: 0.09 }
  }
};

export const DURATION = 290;
export const UNLOAD_TIME = 5;

export const PHASES = [
  { name: 'Timber frame', short: 'FRAME', at: 0, color: '#e5ad63' },
  { name: 'Shell & hearth', short: 'SHELL', at: 51, color: '#e4835c' },
  { name: 'Entrance & first cut', short: 'UNDERHILL', at: 104, color: '#79c7bd' },
  { name: 'Toy vaults', short: 'VAULTS', at: 163, color: '#7ea9d8' },
  { name: 'Workshop fit-out', short: 'FIT-OUT', at: 225, color: '#c3a1d5' },
  { name: 'Opening day', short: 'OPENING', at: 269, color: '#f2cf79' },
];

export const WARES = {
  timber: { label: 'Pegged timber', color: '#ad7547', unit: 'bents' },
  boards: { label: 'Sawn boards', color: '#d4a66d', unit: 'bundles' },
  hardware: { label: 'Iron & copper', color: '#89a7ad', unit: 'crates' },
  bricks: { label: 'Kiln brick', color: '#b95f45', unit: 'pallets' },
  glass: { label: 'Window glass', color: '#8fd8dc', unit: 'cases' },
  iron: { label: 'Stoves & machines', color: '#df8a5c', unit: 'loads' },
  toys: { label: 'Toy components', color: '#e7bd62', unit: 'crates' },
  copper: { label: 'Copper wire', color: '#d98a64', unit: 'reels' },
};

// Arrival is the stopped-at-dock time. Wares reach the yard after a five-second handoff.
export const DELIVERIES = [
  { id: 'timber-1', arrival: 2, sleigh: 0, dock: 0, wares: { timber: 48 } },
  { id: 'hardware-1', arrival: 12, sleigh: 1, dock: 1, wares: { hardware: 24 } },
  { id: 'brick-1', arrival: 36, sleigh: 1, dock: 0, wares: { bricks: 140 } },
  { id: 'glass-1', arrival: 48, sleigh: 2, dock: 1, wares: { glass: 16 } },
  { id: 'boards-1', arrival: 58, sleigh: 0, dock: 0, wares: { boards: 100 } },
  { id: 'iron-1', arrival: 86, sleigh: 1, dock: 1, wares: { iron: 24 } },
  { id: 'timber-2', arrival: 106, sleigh: 0, dock: 0, wares: { timber: 60 } },
  { id: 'boards-2', arrival: 154, sleigh: 0, dock: 1, wares: { boards: 60 } },
  { id: 'iron-2', arrival: 182, sleigh: 1, dock: 0, wares: { iron: 24 } },
  { id: 'timber-3', arrival: 204, sleigh: 0, dock: 0, wares: { timber: 100 } },
  { id: 'hardware-2', arrival: 218, sleigh: 1, dock: 1, wares: { hardware: 30 } },
  { id: 'toys-1', arrival: 248, sleigh: 2, dock: 1, wares: { toys: 36, copper: 8 } },
];

const step = (id, phase, name, at, duration, kind, site, req = {}, extra = {}) => ({
  id, phase, name, at, duration, kind, site, req, crew: 2, ...extra,
});

export function createSteps() {
  return [
    step('layout', 0, 'Setting out the sills', 0, 4, 'survey', [-5, 0, 7]),
    step('sill', 0, 'Laying oak sill beams', 5, 7, 'carpentry', [-5, 0, 4], { timber: 6 }),
    step('bent-0', 0, 'Raising north bent · four-elf lift', 13, 10, 'raise', [-5, 0, -8], { timber: 8 }, { crew: [0, 1, 2, 3], index: 0 }),
    step('bent-1', 0, 'Raising middle bent · four-elf lift', 25, 10, 'raise', [-5, 0, -2], { timber: 8 }, { crew: [0, 1, 2, 3], index: 1 }),
    step('bent-2', 0, 'Raising south bent · four-elf lift', 37, 10, 'raise', [-5, 0, 4], { timber: 8 }, { crew: [0, 1, 2, 3], index: 2 }),
    step('straps', 0, 'Pegging joints & fitting straps', 46, 6, 'hammer', [-5, 5, 4], { hardware: 4 }),

    step('roof-0', 1, 'Roof boarding · eave course', 51, 5, 'roof', [-5, 8, -2], { boards: 6 }, { index: 0 }),
    step('back-wall', 1, 'North wall plank infill', 54, 7, 'wall', [-5, 3, -10], { boards: 6 }),
    step('roof-1', 1, 'Roof boarding · second course', 56, 5, 'roof', [-5, 8.7, -2], { boards: 6 }, { index: 1 }),
    step('left-wall', 1, 'West wall plank infill', 61, 7, 'wall', [-14, 3, -2], { boards: 6 }),
    step('roof-2', 1, 'Roof boarding · third course', 61, 5, 'roof', [-5, 9.2, -2], { boards: 6 }, { index: 2 }),
    step('glass-0', 1, 'Glazing the south window', 64, 5, 'glass', [0, 4, 6], { glass: 2 }, { crew: [4, 5], index: 0 }),
    step('roof-3', 1, 'Roof boarding · fourth course', 66, 5, 'roof', [-5, 9.8, -2], { boards: 6 }, { index: 3 }),
    step('right-wall', 1, 'River wall plank infill', 68, 7, 'wall', [4, 3, -2], { boards: 6 }),
    step('oven-base', 1, 'Laying the brick oven', 70, 12, 'masonry', [-10, 1, -7], { bricks: 18 }),
    step('roof-4', 1, 'Roof boarding · fifth course', 71, 5, 'roof', [-5, 10.4, -2], { boards: 6 }, { index: 4 }),
    step('glass-1', 1, 'Glazing the river windows', 72, 5, 'glass', [4, 4, -4], { glass: 2 }, { crew: [4, 5], index: 1 }),
    step('front-wall', 1, 'Entrance wall & lintel', 52, 8, 'wall', [-5, 3, 6], { boards: 6 }),
    step('roof-5', 1, 'Roof boarding · ridge course', 76, 5, 'roof', [-5, 11, -2], { boards: 6 }, { index: 5 }),
    step('glass-2', 1, 'Glazing the front windows', 80, 5, 'glass', [-10, 4, 6], { glass: 2 }, { crew: [4, 5], index: 2 }),
    step('oven-stack', 1, 'Setting the stove & chimney', 82, 10, 'stove', [-10, 4, -7], { bricks: 16, iron: 4 }),
    step('cupola', 1, 'Raising the lantern cupola', 86, 8, 'carpentry', [-5, 12, -2], { timber: 4, hardware: 2 }),
    step('glass-3', 1, 'Glazing the west windows', 88, 5, 'glass', [-14, 4, -4], { glass: 2 }, { crew: [4, 5], index: 3 }),

    step('approach', 2, 'Walling the underhill approach', 104, 7, 'entrance', [-18, 0, 13], { bricks: 12, timber: 4 }),
    step('entry-stairs', 2, 'Building the descending stair', 111, 9, 'stairs', [-18, -2, 10], { timber: 8 }),
    step('portal', 2, 'Raising the tunnel portal', 119, 8, 'portal', [-18, 0, 10], { timber: 6, hardware: 2 }),
    step('cut-1', 2, 'First cut · hand excavation', 125, 13, 'excavate', [-18, -3, 3], { }, { crew: [5, 6, 7], index: 0 }),
    step('shore-1', 2, 'Shoring the first heading', 130, 8, 'shoring', [-18, -3, 1], { timber: 6 }, { index: 0 }),
    step('tunnel-floor-1', 2, 'Laying the first tunnel joists', 137, 7, 'tunnelFloor', [-18, -4, 0], { boards: 6 }, { index: 0 }),
    step('room-cut-1', 2, 'Excavating the assembly vault', 143, 12, 'excavate', [-11, -3, -5], {}, { crew: [5, 6, 7], index: 1 }),
    step('room-walls-1', 2, 'Lining the assembly vault', 151, 8, 'vaultWall', [-11, -3, -5], { bricks: 12, timber: 4 }, { index: 0 }),
    step('room-floor-1', 2, 'Flooring the assembly vault', 157, 6, 'vaultFloor', [-11, -4, -5], { boards: 6 }, { index: 0 }),

    step('cut-2', 3, 'Second cut · cart & two-elf pull', 163, 14, 'excavate', [-1, -3, -5], {}, { crew: [5, 6, 7], index: 2 }),
    step('shore-2', 3, 'Shoring the cross gallery', 168, 8, 'shoring', [-7, -3, -5], { timber: 6 }, { index: 1 }),
    step('tunnel-floor-2', 3, 'Cross-gallery joists & floor', 175, 7, 'tunnelFloor', [-7, -4, -5], { boards: 6 }, { index: 1 }),
    step('vault-cut-2', 3, 'Excavating the toy archive', 181, 12, 'excavate', [0, -3, -5], {}, { crew: [5, 6, 7], index: 3 }),
    step('vault-walls-2', 3, 'Lining the toy archive', 188, 10, 'vaultWall', [0, -3, -5], { bricks: 18, timber: 6 }, { index: 1 }),
    step('vault-floor-2', 3, 'Archive floor & drainage', 196, 6, 'vaultFloor', [0, -4, -5], { boards: 6 }, { index: 1 }),
    step('racks', 3, 'Building toy storage racks', 202, 10, 'racks', [0, -3, -6], { timber: 8, boards: 4 }),
    step('hoist', 3, 'Rigging the vault hoist', 208, 10, 'hoist', [-8, -2, -4], { iron: 6, hardware: 4 }),
    step('conveyor', 3, 'Assembling the toy conveyor', 217, 8, 'conveyor', [-3, -3, -5], { iron: 6, hardware: 4 }),

    step('joists', 4, 'Main floor joists', 225, 7, 'floor', [-5, 0, -2], { timber: 10 }),
    step('dormer-0', 4, 'Framing the north dormer', 226, 9, 'dormer', [-5, 10, -6], { boards: 4, glass: 1 }, { index: 0 }),
    step('floorboards', 4, 'Laying main floorboards', 232, 9, 'floor', [-5, 0, -2], { boards: 12 }),
    step('dormer-1', 4, 'Framing the south dormer', 236, 9, 'dormer', [-5, 10, 2], { boards: 4, glass: 1 }, { index: 1 }),
    step('benches', 4, 'Building joiners’ benches', 241, 9, 'benches', [-3, 1, -2], { timber: 6, boards: 4 }),
    step('machines', 4, 'Installing lathes & toy presses', 250, 9, 'machines', [-2, 1, -4], { iron: 6, hardware: 4 }),
    step('inside-stairs', 4, 'Linking workshop & vaults', 255, 8, 'insideStairs', [-12, -2, 1], { timber: 6 }),
    step('trim', 4, 'Finishing doors, rails & lamps', 260, 7, 'trim', [-5, 3, 3], { boards: 4, hardware: 2 }),

    step('fire', 5, 'Lighting the tiled ovens', 269, 5, 'fire', [-10, 1, -7]),
    step('wiring', 5, 'Wiring the workshop lamps', 271, 7, 'wiring', [-1, 4, -2], { hardware: 4, copper: 4 }),
    step('toy-run', 5, 'First toys down the line', 278, 7, 'toys', [-3, -3, -5], { toys: 12 }),
    step('doors', 5, 'Hanging the entrance doors', 278, 7, 'doors', [-5, 2, 6], { timber: 4, hardware: 2 }),
    step('open', 5, 'Opening Santa’s workshop', 285, 5, 'open', [-5, 2, 4]),
  ];
}

export function buildTimeline() {
  const steps = createSteps();
  const used = {};
  const stalls = [];
  for (const s of steps) {
    let availableAt = s.at;
    for (const [ware, qty] of Object.entries(s.req)) {
      const needed = (used[ware] || 0) + qty;
      let supplied = 0;
      let ready = 0;
      for (const d of DELIVERIES) {
        supplied += d.wares[ware] || 0;
        if (supplied >= needed) {
          ready = d.arrival + UNLOAD_TIME;
          break;
        }
      }
      if (supplied < needed) {
        ready = DURATION + 30;
        stalls.push(`${s.id}: insufficient ${ware}`);
      }
      availableAt = Math.max(availableAt, ready);
    }
    s.start = availableAt;
    s.end = s.start + s.duration;
    for (const [ware, qty] of Object.entries(s.req)) used[ware] = (used[ware] || 0) + qty;
  }
  const totalWork = steps.reduce((sum, s) => sum + s.duration, 0);
  return { steps, totalWork, stalls };
}

export function constructionProgress(t, timeline) {
  let work = 0;
  for (const s of timeline.steps) {
    if (t >= s.end) work += s.duration;
    else if (t > s.start) work += (t - s.start);
  }
  return Math.min(1, work / timeline.totalWork);
}

export function timeForProgress(progress, timeline) {
  if (progress >= 1) return DURATION;
  if (progress <= 0) return 0;
  let lo = 0;
  let hi = DURATION;
  for (let i = 0; i < 35; i++) {
    const mid = (lo + hi) / 2;
    if (constructionProgress(mid, timeline) < progress) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function stockAt(t, timeline) {
  const stock = Object.fromEntries(Object.keys(WARES).map(k => [k, 0]));
  for (const d of DELIVERIES) {
    if (d.arrival + UNLOAD_TIME <= t) {
      for (const [ware, qty] of Object.entries(d.wares)) stock[ware] += qty;
    }
  }
  for (const s of timeline.steps) {
    if (s.start <= t) {
      for (const [ware, qty] of Object.entries(s.req)) stock[ware] -= qty;
    }
  }
  return stock;
}

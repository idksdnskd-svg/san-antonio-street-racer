'use strict';
// The San Antonio River, Lady Bird Lake, the bayou and the Arroyo Colorado: water that runs below the street, between banks. rivers3d.js draws them.
// Runs before parks.js. The bends are rounded off here, after the buildings have been placed.
rivers = (() => {
  const WATER = -58, WALK = -50, BANK = 32, HALF = 45; // how far down the water and the River Walk paths are, how wide each bank is, and half the width of the water
  for (const line of WATERS) { // each corner becomes a gentle curve
    const out = [line[0]]; for (let i = 1; i < line.length - 1; i++) { const p = line[i], to = q => { const d = dist(p, q), k = Math.min(110, d * .4) / d; return {x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k}; }, a = to(line[i - 1]), b = to(line[i + 1]); for (const t of [0, .25, .5, .75, 1]) out.push({x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * p.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * p.y + t * t * b.y}); }
    out.push(line.at(-1)); line.splice(0, line.length, ...out);
  }
  riverSegs.length = 0; for (const w of WATERS) for (let i = 1; i < w.length; i++) riverSegs.push(boxed({a: w[i - 1], b: w[i]}));
  // Downtown San Antonio has stone walls and paths beside the water, as the real River Walk does. Everywhere else the banks are earth and grass
  const stone = p => p.x < SIZE && dist(p, N.DC) < 1900;
  // Points along each river: the middle, the way across, and where the water meets each bank
  function trace(left, right) {
    const mid = left.map((p, i) => ({x: (p.x + right[i].x) / 2, y: (p.y + right[i].y) / 2, half: dist(p, right[i]) / 2 + HALF})), out = []; for (let i = 1; i < mid.length; i++) { const a = mid[i - 1], b = mid[i], n = Math.max(1, Math.ceil(dist(a, b) / 48)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const t = k / n; out.push({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, half: a.half + (b.half - a.half) * t}); } }
    let l = 0; out.forEach((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], d = dist(a, b); p.tx = (b.x - a.x) / d; p.ty = (b.y - a.y) / d; p.nx = -p.ty; p.ny = p.tx; if (i) l += dist(out[i - 1], p); p.l = l; p.stone = stone(p); }); return out;
  }
  const lines = [trace(RIVER, RIVER), trace(LADY[0], LADY[2]), trace(ARROYO, ARROYO)];
  // Docks float beside one bank, near places people know: [name, where it should go]. The first straight, open stretch nearby gets it
  const docks = [], onDock = (p, grow = 0) => docks.find(d => { const x = p.x - d.x, y = p.y - d.y; return Math.abs(x * d.tx + y * d.ty) < d.long + grow && Math.abs(x * d.nx + y * d.ny) < d.half + grow; });
  const bridge = p => segs.some(s => within(p, s, s.w / 2 + 17));
  function edge(p) { let e = 99; for (const s of riverSegs) if (within(p, s, HALF + BANK)) e = Math.min(e, segDist(p, s) - HALF); return e; } // below zero is water, up to BANK is the bank
  function floor(p) { const e = edge(p); if (e >= BANK) return 0; if (e <= 0) return WATER; if (stone(p)) return e > BANK - 4 ? 0 : WALK; const t = 1 - e / BANK; return WATER * t * t * (3 - 2 * t); } // the bank and the water, as if no bridge were there
  const sink = p => { const y = floor(p); return y && bridge(p) ? 0 : y; };
  function level(p) { // how low this person, car or boat is. Whoever reached a bridge from the water passes under it, everyone else crosses on top
    if (Math.abs(p.x - p.lastX) + Math.abs(p.y - p.lastY) > 80) p.under = false; p.lastX = p.x; p.lastY = p.y; if (p.boat) { p.under = p.boat.lake ? false : true; return p.under ? WATER : 0; }
    const y = floor(p); if (!y) { p.under = false; return 0; } const d = onDock(p); if (d) { p.under = true; return WATER + 6; } for (const d of docks) { const u = (p.x - d.x) * d.tx + (p.y - d.y) * d.ty, e = (p.x - d.x) * d.nx + (p.y - d.y) * d.ny - 7; if (d.stone && u > -46 && u < 36 && e > 17 && e < BANK) { p.under = true; return clamp((u + 46) / 76, 0, 1) * WALK; } } // the steps down to a River Walk dock
    if (bridge(p)) return p.under ? y : 0; p.under = y < -12; return y;
  }
  const at = (p, side, e) => ({x: p.x + p.nx * side * (p.half + e), y: p.y + p.ny * side * (p.half + e)});

  // Nothing may stand over the opening: a few buildings and street lamps were close enough to the old flat river to do so
  for (let i = buildings.length - 1; i >= 0; i--) { const b = buildings[i]; if (b.tree || ![-1, 0, 1].some(u => [-1, 0, 1].some(v => edge({x: b.x + u * b.w, y: b.y + v * b.d}) < BANK + 2))) continue; buildings.splice(i, 1); const c = cells.get(cellKey(b.x, b.y)); if (c?.includes(b)) c.splice(c.indexOf(b), 1); }
  for (let i = LAMPS.length - 1; i >= 0; i--) if (sink(LAMPS[i]) < 0) LAMPS.splice(i, 1);

  for (const [name, x, y] of [['Pearl Dock', 6260, 4650], ['River Walk Dock', 5960, 5950], ['Mission Dock', 6500, 8900], ['Elmendorf Dock', 9500, 13900], ['Zilker Dock', 44700, 4700], ['Lady Bird Dock', 46980, 4750], ['East Austin Dock', 49600, 4850], ['Bayou Dock', 56900, 14700], ['Arroyo Dock', 19300, 36600]]) {
    let best = null; for (const l of lines) l.forEach((p, i) => { const d = dist(p, {x, y}); if (d > 1100 || !l[i - 3] || !l[i + 3] || (best && d >= best.score) || Math.abs(angle(Math.atan2(l[i + 3].ty, l[i + 3].tx) - Math.atan2(l[i - 3].ty, l[i - 3].tx))) > .22) return;
      for (const s of [1, -1]) { const spot = (u, e) => { const q = at(p, s, e); return {x: q.x + p.tx * u, y: q.y + p.ty * u}; }, road = Math.min(...segs.map(q => segDist(spot(0, BANK), q) - q.w / 2)), score = d + Math.max(0, road - 60) * .8 + (docks.some(k => dist(k, p) < 900) ? 1e4 : 0); if (best && score >= best.score) continue;
        if ([-150, -75, 0, 75, 150].some(u => segs.some(q => within(spot(u, -p.half), q, q.w / 2 + 50))) || [-80, -40, 0, 40, 80].some(u => [BANK, BANK + 24, BANK + 48].some(e => { const q = spot(u, e); return roadAt(q) || near9(q).some(b => Math.abs(q.x - b.x) < b.w + 8 && Math.abs(q.y - b.y) < b.d + 8) || SHOPS.some(k => dist(k, q) < 130) || LANDMARKS.some(k => dist(k, q) < 135) || LOTS.some(k => Math.abs(q.x - k.x) < k.w + 6 && Math.abs(q.y - k.y) < k.h + 6); }))) continue;
        const c = spot(0, -7), top = spot(-52, BANK + 16); best = {name, score, x: c.x, y: c.y, tx: p.tx, ty: p.ty, nx: p.nx * s, ny: p.ny * s, side: s, line: l, l: p.l, long: 66, half: 11, stone: p.stone, foot: top}; } });
    if (best) docks.push(best);
  }

  // Cypress trees along the top of the banks
  seedCity(1536); for (const line of lines) line.forEach((p, i) => { if (i % 5) return; const side = i % 10 ? 1 : -1, q = at(p, side, BANK + 16 + rand(14)); if (offMap(q, 60) || Math.random() < .25 || segs.some(s => within(q, s, s.w / 2 + 45)) || edge(q) < BANK + 10 || docks.some(d => dist(d, q) < 125) || LOTS.some(l => Math.abs(q.x - l.x) < l.w + 24 && Math.abs(q.y - l.y) < l.h + 24 || (l.way && within(q, l.way, 50))) || near9(q).some(b => Math.abs(q.x - b.x) < b.w + 34 && Math.abs(q.y - b.y) < b.d + 34) || SHOPS.some(s => dist(s, q) < 150) || LANDMARKS.some(l => dist(l, q) < 170)) return; buildings.push({x: q.x, y: q.y, tree: true, bank: true, r: 24 + rand(9), h: .13, seed: Math.floor(rand(997)), leaf: ['#3f6b38', '#5d9148', '#86b45f']}); }); Math.random = chance;
  function draw2d(line2) { for (const [c, w] of [['#7f8a55', 170], ['#6d6a45', 152], ['#4e4a34', 124], ['#33402f', 100], ['#17707c', 90], ['#1f8b93', 62], ['#2f9da0', 26]]) for (const q of WATERS) line2(g, q, c, w); }
  return {WATER, WALK, BANK, HALF, lines, stone, bridge, edge, floor, sink, level, docks, onDock, at, draw2d};
})();

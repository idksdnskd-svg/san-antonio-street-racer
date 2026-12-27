'use strict';
// The San Antonio River, Lady Bird Lake and the bayou: water that runs below the street, between banks. rivers3d.js draws them.
// Runs before parks.js. The bends are rounded off here, after the buildings have been placed.
rivers = (() => {
  const WATER = -30, WALK = -24, BANK = 32, HALF = 45; // how far down the water and the River Walk paths are, how wide each bank is, and half the width of the water
  for (const line of WATERS) { // each corner becomes a gentle curve
    const out = [line[0]]; for (let i = 1; i < line.length - 1; i++) { const p = line[i], to = q => { const d = dist(p, q), k = Math.min(110, d * .4) / d; return {x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k}; }, a = to(line[i - 1]), b = to(line[i + 1]); for (const t of [0, .25, .5, .75, 1]) out.push({x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * p.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * p.y + t * t * b.y}); }
    out.push(line.at(-1)); line.splice(0, line.length, ...out);
  }
  riverSegs.length = 0; for (const w of WATERS) for (let i = 1; i < w.length; i++) riverSegs.push({a: w[i - 1], b: w[i]});
  // Downtown San Antonio has stone walls and paths beside the water, as the real River Walk does. Everywhere else the banks are earth and grass
  const stone = p => p.x < SIZE && dist(p, N.DC) < 1900;
  // Points along each river: the middle, the way across, and where the water meets each bank
  function trace(left, right) {
    const mid = left.map((p, i) => ({x: (p.x + right[i].x) / 2, y: (p.y + right[i].y) / 2, half: dist(p, right[i]) / 2 + HALF})), out = []; for (let i = 1; i < mid.length; i++) { const a = mid[i - 1], b = mid[i], n = Math.max(1, Math.ceil(dist(a, b) / 48)); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const t = k / n; out.push({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, half: a.half + (b.half - a.half) * t}); } }
    let l = 0; out.forEach((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], d = dist(a, b); p.tx = (b.x - a.x) / d; p.ty = (b.y - a.y) / d; p.nx = -p.ty; p.ny = p.tx; if (i) l += dist(out[i - 1], p); p.l = l; p.stone = stone(p); }); return out;
  }
  const lines = [trace(RIVER, RIVER), trace(LADY[0], LADY[2])];
  const bridge = p => segs.some(s => within(p, s, s.w / 2 + 17));
  function edge(p) { let e = 99; for (const s of riverSegs) if (within(p, s, HALF + BANK)) e = Math.min(e, segDist(p, s) - HALF); return e; } // below zero is water, up to BANK is the bank
  function sink(p) { const e = edge(p); if (e >= BANK || bridge(p)) return 0; if (e <= 0) return WATER; if (stone(p)) return e > BANK - 4 ? 0 : WALK; const t = 1 - e / BANK; return WATER * t * t * (3 - 2 * t); }
  const at = (p, side, e) => ({x: p.x + p.nx * side * (p.half + e), y: p.y + p.ny * side * (p.half + e)});

  // Nothing may stand over the opening: a few buildings and street lamps were close enough to the old flat river to do so
  for (let i = buildings.length - 1; i >= 0; i--) { const b = buildings[i]; if (b.tree || ![-1, 0, 1].some(u => [-1, 0, 1].some(v => edge({x: b.x + u * b.w, y: b.y + v * b.d}) < BANK + 2))) continue; buildings.splice(i, 1); const c = cells.get(cellKey(b.x, b.y)); if (c?.includes(b)) c.splice(c.indexOf(b), 1); }
  for (let i = LAMPS.length - 1; i >= 0; i--) if (sink(LAMPS[i]) < 0) LAMPS.splice(i, 1);

  // Cypress trees along the top of the banks
  seedCity(1536); for (const line of lines) line.forEach((p, i) => { if (i % 5) return; const side = i % 10 ? 1 : -1, q = at(p, side, BANK + 16 + rand(14)); if (q.y < 60 || q.y > SIZE - 60 || Math.random() < .25 || segs.some(s => within(q, s, s.w / 2 + 45)) || edge(q) < BANK + 10 || LOTS.some(l => Math.abs(q.x - l.x) < l.w + 24 && Math.abs(q.y - l.y) < l.h + 24 || (l.way && within(q, l.way, 50))) || near9(q).some(b => Math.abs(q.x - b.x) < b.w + 34 && Math.abs(q.y - b.y) < b.d + 34) || SHOPS.some(s => dist(s, q) < 150) || LANDMARKS.some(l => dist(l, q) < 170)) return; buildings.push({x: q.x, y: q.y, tree: true, bank: true, r: 24 + rand(9), h: .13, seed: Math.floor(rand(997)), leaf: ['#3f6b38', '#5d9148', '#86b45f']}); }); Math.random = chance;
  function draw2d(line2) { for (const [c, w] of [['#7f8a55', 170], ['#6d6a45', 152], ['#4e4a34', 124], ['#33402f', 100], ['#17707c', 90], ['#1f8b93', 62], ['#2f9da0', 26]]) for (const q of WATERS) line2(g, q, c, w); }
  return {WATER, WALK, BANK, HALF, lines, stone, bridge, edge, sink, at, draw2d};
})();

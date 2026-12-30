'use strict';
// How things stand along the streets once everything has its place: buildings turn to face their road, light posts step out of doorways and driveways,
// and every parking lot gets a proper way in. entries: where each driveway leaves its lot (i), where it meets the road (e), and the way it runs (ux, uy)
const frontage = (() => {
  const solid = (p, q, own) => near9(p).some(b => { if (b === own || b.tree) return false; const v = inward(b, p); return Math.abs(v.x - b.x) < b.w + q && Math.abs(v.y - b.y) < b.d + q; }) || SHOPS.some(o => { if (o === own || o.type === 'weed' || Math.abs(o.x - p.x) > 420 || Math.abs(o.y - p.y) > 420) return false; const v = inward(o, p); return Math.abs(v.x - o.x) < SHOP_HALF(o) + q && v.y > o.y - 80 - q && v.y < o.y + (o.gas ? 172 : 4) + q; }) || LANDMARKS.some(l => Math.hypot(l.x - p.x, l.y - 30 - p.y) < 112 + q);

  // ---------- Buildings beside a slanted road turn with it, if there is room to ----------
  for (const b of buildings) {
    if (b.tree || b.old || b.solid) continue; let best = null, gap = 250;
    for (const s of roadsBy(b)) { const d = segDist(b, s) - s.w / 2; if (d < gap) { gap = d; best = s; } } if (!best) continue;
    const a = Math.atan2(best.b.y - best.a.y, best.b.x - best.a.x), turn = a - Math.round(a / (Math.PI / 2)) * Math.PI / 2; if (Math.abs(turn) < .03) continue;
    const own = {...b, turn}, edge = o => [-1, -.5, 0, .5, 1].flatMap(k => [[k, -1], [k, 1], [-1, k], [1, k]]).map(([u, v]) => outward(o, u * o.w, v * o.d));
    if (edge(own).some(p => roadsBy(p).some(s => within(p, s, s.w / 2 + 24)) || RAMPS.some(s => within(p, s, s.w / 2 + 12)) || onLot(p, 5) || riversBy(p).some(s => within(p, s, 92)) || solid(p, 7, b)) || near9(b).some(o => o !== b && !o.tree && edge(o).some(p => { const v = inward(own, p); return Math.abs(v.x - b.x) < b.w + 7 && Math.abs(v.y - b.y) < b.d + 7; }))) continue;
    b.turn = turn;
  }

  // ---------- Driveways ----------
  const roads = [...segs, ...RAMPS], entries = [];
  for (const l of LOTS) {
    if (!l.way) continue; const {a, b} = l.way, d = dist(a, b); if (d < 1) continue; const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, s = roads.reduce((m, q) => { const g = segDist(b, q); return !m || g < m.g ? {g, q} : m; }, null).q, sl = dist(s.a, s.b) || 1, slant = Math.max(.35, Math.abs(ux * (s.b.y - s.a.y) - uy * (s.b.x - s.a.x)) / sl);
    const out = Math.min(ux ? l.w / Math.abs(ux) : 1e9, uy ? l.h / Math.abs(uy) : 1e9), far = d - s.w / 2 / slant; if (far - out < 12) continue;
    entries.push({l, ux, uy, len: far - out, i: {x: a.x + ux * out, y: a.y + uy * out}, e: {x: a.x + ux * far, y: a.y + uy * far}});
  }
  for (const p of SHOPS) { // gas stations get a way in and a way out, and dealers and body shops one straight to the front
    if (p.site || !(p.gas || p.type === 'cars' || p.type === 'custom')) continue; const from = p.gas ? 158 : 34, f = outward({x: 0, y: 0, turn: p.turn}, 0, 1);
    for (const u of p.gas ? [-62, 62] : [p.type === 'cars' ? 15 : 0]) { const i = outward(p, u, from); let len = 0; while (len < 320 && !segs.some(s => within({x: i.x + f.x * len, y: i.y + f.y * len}, s, s.w / 2))) len += 2; if (len < 10 || len >= 320) continue; const e = {x: i.x + f.x * len, y: i.y + f.y * len}, way = {a: i, b: e}; if (LOTS.some(l => segDist(l, way) < Math.min(l.w, l.h) + 24 || (l.way && (segDist(e, l.way) < 50 || segDist(i, l.way) < 50))) || [.2, .5, .8].some(t => solid({x: i.x + f.x * len * t, y: i.y + f.y * len * t}, 26, p))) continue; entries.push({l: null, ux: f.x, uy: f.y, len, i, e}); }
  }
  const cells = new Map(), key = (x, y) => Math.floor(x / 300) + ',' + Math.floor(y / 300); for (const q of entries) for (const p of [q.i, q.e]) { const k = key(p.x, p.y); if (!cells.has(k)) cells.set(k, new Set()); cells.get(k).add(q); }
  const close = p => { const all = new Set(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of cells.get(key(p.x + i * 300, p.y + j * 300)) || []) all.add(q); return [...all]; };
  const inWay = (p, q = 0) => close(p).some(o => segDist(p, {a: o.i, b: o.e}) < 23 + q || Math.hypot(p.x - o.e.x, p.y - o.e.y) < 44 + q), blocked = (l, p) => l.way && segDist(p, l.way) < 42; // blocked: a parking space that the driveway runs through
  for (let i = lotCars.length - 1; i >= 0; i--) { const c = lotCars[i]; if (LOTS.some(l => Math.abs(l.x - c.x) < l.w && Math.abs(l.y - c.y) < l.h && l.keep && blocked(l, c))) lotCars.splice(i, 1); }

  // The view of a shop from its road: nothing tall stands between the door, the sign and you
  const faces = p => SHOPS.some(q => { if (q.type === 'weed' || Math.abs(q.x - p.x) > 260 || Math.abs(q.y - p.y) > 260) return false; const o = inward(q, p), u = Math.abs(o.x - q.x), v = o.y - q.y; return v > -4 && v < 190 && u < Math.min(SHOP_HALF(q) * .72, 84); });
  // ---------- Street lights: along the road to the first clear spot, or gone when there is none ----------
  const bad = p => inWay(p, 12) || faces(p) || onLot(p, 6) || solid(p, 9) || roads.some(s => within(p, s, s.w / 2 + 10)) || inRiver(p) || inLake(p);
  for (let i = LAMPS.length - 1; i >= 0; i--) {
    const l = LAMPS[i]; if (!bad(l)) continue; const ux = -l.dy / 34, uy = l.dx / 34, by = [30, -30, 60, -60, 90, -90, 120, -120].find(d => { const p = {x: l.x + ux * d, y: l.y + uy * d}; return !bad(p) && !LAMPS.some(o => o !== l && dist(o, p) < 150); });
    if (by) { l.x += ux * by; l.y += uy * by; } else LAMPS.splice(i, 1);
  }
  return {entries, inWay, blocked, solid, close, faces};
})();

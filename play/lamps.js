'use strict';
// Lamps for every dark corner: lanterns by the water and the paths, lights over the parking lots, wall lamps on the buildings.
// Each one is {x, y: where the light lands, px, py: where the post stands, h: how high, r: how wide, kind}
GLOWS = (() => {
  const list = [], cells = new Map(), G = 400, key = (x, y) => Math.floor(x / G) + ',' + Math.floor(y / G), hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return v - Math.floor(v); };
  const keep = l => { const k = key(l.x, l.y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(l); return l; }, around = (x, y, q) => { const all = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const l of cells.get(key(x + i * G, y + j * G)) || []) if (Math.hypot(l.x - x, l.y - y) < q) all.push(l); return all; };
  const add = (kind, x, y, h, r, o = {}) => list.push(keep({kind, x, y, px: x, py: y, h, r, power: 1, ...o}));
  for (const l of LAMPS) keep({kind: 'street', x: l.x + l.dx, y: l.y + l.dy, h: 104, r: 330, power: 1.2});
  // A lantern needs a patch of open ground
  const open = p => p.x > 80 && p.y > 80 && p.x < WIDE - 80 && !RUNWAYS.some(k => p.x > k.x0 && p.x < k.x1 && p.y > k.y - 150 && p.y < k.y + 440) && p.y < SIZE - 80 && !roadAt(p) && !inYard(p) && fromShore(p) > 22 && !riverSegs.some(s => segDist(p, s) < 82) && !onLot(p, 14) && !near9(p).some(b => b.tree ? dist(b, p) < 22 : Math.abs(b.x - p.x) < b.w + 14 && Math.abs(b.y - p.y) < b.d + 14) && !SHOPS.some(o => Math.abs(o.x - p.x) < SHOP_HALF(o) + 26 && p.y > o.y - 110 && p.y < o.y + (o.gas ? 175 : o.type === 'cars' ? 160 : 46)) && !LANDMARKS.some(o => Math.abs(o.x - p.x) < 135 && p.y > o.y - 150 && p.y < o.y + 20);
  const lantern = (x, y, gap = 0) => { const p = {x, y}; if (!open(p) || (gap && around(x, y, gap).length)) return false; add('lantern', x, y, 50, 270); return true; };

  // Parking lots
  for (const l of LOTS) { if (campus.lots.includes(l)) for (const s of [-1, 1]) for (const v of [-1, 1]) add('lot', l.x + s * l.w * .5, l.y + v * 34, 92, 400, {bare: true}); else for (const s of [-1, 1]) add('lot', l.x + s * (l.w - 26), l.y, 92, 330, {px: l.x + s * (l.w + 9), dx: -s}); }
  // Both banks of the river, the shore of the lake and the pier
  let turn = 0; for (const s of riverSegs.filter(q => q.a.x < SIZE || (q.a.x < 53000 && (LADY[2].includes(q.a) || LADY[0].includes(q.a))))) { const n = Math.max(1, Math.round(dist(s.a, s.b) / 250)), a = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x); for (let i = 0; i < n; i++) { const t = (i + .5) / n, side = turn++ % 2 ? 92 : -92; lantern(s.a.x + (s.b.x - s.a.x) * t - Math.sin(a) * side, s.a.y + (s.b.y - s.a.y) * t + Math.cos(a) * side, 150); } }
  for (const p of lakeRing(62, 26)) lantern(p.x, p.y, 190); for (const v of [40, 170, 300]) for (const s of [-1, 1]) if ((v / 130 | 0) % 2 === (s > 0 ? 1 : 0)) add('lantern', LAKE.x + s * 20, DOCK + v, 50, 230);
  // In front of every landmark and shop
  for (const o of LANDMARKS) for (const s of [-1, 1]) lantern(o.x + s * 105, o.y + 46, 90); for (const o of SHOPS) if (o.type !== 'weed') for (const s of [-1, 1]) lantern(o.x + s * (SHOP_HALF(o) + 34), o.y + 26, 90); for (const p of PUMPS) keep({kind: 'street', x: p.x, y: p.y, h: 72, r: 250, power: 1.2});
  // East Central: the walk with the banners, a lamp over every door, and tall lights at the ball field
  for (let i = 0; i < 24; i++) add('globe', i < 12 ? 13300 + (i % 2) * 100 : 12900 + (i - 12) * 86, i < 12 ? 8840 + (i >> 1) * 56 : 8428, 62, 200, {bare: true, power: .6});
  for (const d of campus.doors) add('wall', d.x, d.y + 26, 47, 190, {px: d.x, py: d.y + 2.5, power: .8}); for (const [x, y] of [[-340, -150], [340, -150], [-490, -570], [490, -570]]) add('flood', campus.PLATE.x + x * .7, campus.PLATE.y + y * .74, 210, 900, {px: campus.PLATE.x + x, py: campus.PLATE.y + y, power: 1.4});
  for (const v of [-76, 76]) add('lantern', campus.POD.x + v, campus.POD.y - 14, 50, 200, {power: 1.5});
  // A lamp on each side of every shopfront
  for (const b of buildings) if (!b.tree) for (const s of [-1, 1]) add('wall', b.x + s * (b.w - 5), b.y + b.d + 22, 46, 150, {py: b.y + b.d + 2, power: .55});
  for (const l of airport.lamps) add('lot', l.x, l.y, 92, l.r, {px: l.px, py: l.py, dx: 0, bare: true}); // the airports: airport3d.js draws the posts
  // Whatever is still dark gets a lantern
  for (let i = 0; i * 290 < WIDE; i++) for (let j = 0; j * 290 < SIZE; j++) if (i * 290 < SIZE || SETTLED.has(squareOf(i * 290 + 145, j * 290 + 145))) for (let n = 0; n < 5; n++) { const x = (i + .15 + hash(i + n * 7, j) * .7) * 290, y = (j + .15 + hash(j, i + n * 13) * .7) * 290; if (campus.zone({x, y}) || ((x > 15500 || y > 15500) && !cityAt({x, y}) && !inTown({x, y}) && !segs.some(s => within({x, y}, s, 260)))) continue; if (around(x, y, 235).length) continue; if (lantern(x, y)) break; }

  // The few lamps closest to you shine real light on people, cars and walls. A lamp that is no longer close fades out first
  const beams = Array.from({length: 3}, () => ({at: null, k: 0})); let when = -9;
  function tick(dt) {
    if (Math.abs(clock - when) > .25) { when = clock; const best = around(me.x, me.y, 460).map(l => ({l, d: Math.hypot(l.x - me.x, l.y - me.y) / Math.sqrt(l.r)})).sort((a, b) => a.d - b.d), want = []; for (const {l} of best) if (want.length < 3 && !want.some(o => Math.hypot(o.x - l.x, o.y - l.y) < 40)) want.push(l); for (const b of beams) b.on = want.includes(b.at); for (const l of want) if (!beams.some(b => b.at === l)) { const free = beams.find(b => !b.on && b.k < .02); if (free) { free.at = l; free.on = true; free.k = 0; } } }
    for (const b of beams) b.k = b.at ? clamp(b.k + (b.on ? dt : -dt) * 4, 0, 1) : 0; return beams;
  }
  // Seen from above
  const holes = (seen, hole) => { for (const l of list) if (seen(l)) hole(l.x, l.y, l.r * .62); for (const x of [-420, 0, 420]) for (const y of [-190, 190]) hole(campus.ST.x + x, campus.ST.y + y, 520); }, glow2d = seen => { for (const l of list) if (seen(l)) { const q = l.r * .36; g.drawImage(GLOW, l.x - q, l.y - q, q * 2, q * 2); } };
  const tops2d = (seen, dark) => { for (const l of list) if (l.kind !== 'wall' && l.kind !== 'globe' && seen(l)) { C('#0003', l.px + 4, l.py + 5, 5); C('#23252b', l.px, l.py, l.kind === 'flood' ? 8 : 5); C(dark > .25 ? '#ffe2a0' : '#d9dde0', l.bare ? l.x : l.px, l.bare ? l.y : l.py, 3); } };
  return {list, tick, holes, glow2d, tops2d, around};
})();

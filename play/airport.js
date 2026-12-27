'use strict';
// The five airports: a terminal with three gates, a hangar, a control tower, a drop-off road and two parking lots each. airport3d.js draws them.
// Runs before parks.js, once the buildings are in place, so nothing else is built here. Everything is measured from the middle of the terminal.
airport = (() => {
  const box = (x, y, w, h) => ({x, y, w, h}), quad = r => [r.x - r.w, r.y - r.h, r.x + r.w, r.y - r.h, r.x + r.w, r.y + r.h, r.x - r.w, r.y + r.h];
  const GATES = [-300, 0, 300], NOSE = -92, HALL = {x0: -112, x1: 112, z0: -62, z1: 34}, PIER = 302, CURB = 138; // where the planes stand, how far the building reaches, and the middle of the drop-off road
  // Bergstrom's road is closer to its terminal, so its parking has one row in place of two
  const fields = [['San Antonio Airport', 'SAN ANTONIO INTERNATIONAL', '#1f8f8c', ['#2458c9', '#d81e6a', '#2b9c9a'], 100, 2], ['Austin Airport', 'AUSTIN-BERGSTROM', '#bf5700', ['#2458c9', '#bf5700', '#3b4a5a'], 66, 1], ['Dallas Airport', 'DALLAS FORT WORTH', '#1f3a68', ['#2458c9', '#c22a3c', '#5b6b7a'], 100, 2], ['Houston Airport', 'HOUSTON INTERCONTINENTAL', '#b3262e', ['#1f3f8f', '#e0862a', '#b3262e'], 100, 2], ['Harlingen Airport', 'VALLEY INTERNATIONAL', '#1f7a8c', ['#2458c9', '#e0862a', '#1f7a8c'], 100, 2]].map(([name, title, accent, liveries, deep, rows], i) => {
    const at = LANDMARKS.find(l => l.name === name), x = at.x, y = at.y - 30, strip = RUNWAYS[i], rect = (cx, cz, w, h) => box(x + cx, y + cz, w, h), top = strip.y + 70 - y;
    const f = {at, x, y, strip, title, accent, liveries, rect, yard: rect(-20, -90, 560, 350), apron: rect(-30, -243, 560, 183), hall: rect(0, -14, 112, 48), piers: [-1, 1].map(s => rect(s * 207, -27, 95, 31)), hangar: rect(-438, -22, 78, 62), tower: rect(388, -14, 30, 30), lawns: [-1, 1].flatMap(s => [rect(s * 212, 46, 82, 24), rect(s * 462, 118, 92, 50)])};
    f.taxiways = [-480, 420].map(u => rect(u, (top - 426) / 2 - 4, 36, (-426 - top) / 2 + 10)); f.lots = [-148, 148].map(u => ({...rect(u, CURB + 40 + deep, 140, deep), rows, keep: true, place: at}));
    return f;
  });
  const over = (r, b, q = 0) => Math.abs(b.x - r.x) < r.w + (b.w || 40) + q && Math.abs(b.y - r.y) < r.h + (b.d || 40) + q;
  // A box you cannot walk or drive through, in pieces small enough for the quick lookup
  const solid = (r, tall) => { const n = Math.ceil(r.w / 55), m = Math.ceil(r.h / 55); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const b = {x: r.x - r.w + (i * 2 + 1) * r.w / n, y: r.y - r.h + (j * 2 + 1) * r.h / m, w: r.w / n, d: r.h / m, h: 0, tall, solid: true}, k = cellKey(b.x, b.y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); } };
  seedCity(1941); // the year San Antonio's airport was founded. The same parked cars for every player
  for (const f of fields) {
    // Take away the old parking lot and whatever stood on the new grounds
    for (let i = LOTS.length - 1; i >= 0; i--) if (LOTS[i].place === f.at) { for (let j = lotCars.length - 1; j >= 0; j--) if (Math.abs(lotCars[j].x - LOTS[i].x) < LOTS[i].w && Math.abs(lotCars[j].y - LOTS[i].y) < LOTS[i].h) lotCars.splice(j, 1); LOTS.splice(i, 1); }
    f.road = driveway({x: f.x, y: f.y + CURB}).b; const reach = s => driveway({x: f.x + s * 316, y: f.y + CURB}).b; f.arms = [-1, 1].map(s => [{x: f.x + s * 316, y: f.y + CURB}, {x: f.x + s * 316, y: segs.reduce((best, q) => { const lo = Math.min(q.a.x, q.b.x), hi = Math.max(q.a.x, q.b.x), u = f.x + s * 316; if (u < lo || u > hi) return best; const v = q.a.y + (q.b.y - q.a.y) * (u - q.a.x) / (q.b.x - q.a.x); return v > f.y + CURB && v < best ? v : best; }, reach(s).y + 400)}]);
    const last = f.lots[0], ground = [f.yard, box(f.x, (f.y + last.y + last.h - f.y) / 2 + f.y / 2, 352, (last.y + last.h - f.y) / 2 + 20)];
    for (let i = buildings.length - 1; i >= 0; i--) { const b = buildings[i]; if (!ground.some(r => over(r, b))) continue; buildings.splice(i, 1); const c = cells.get(cellKey(b.x, b.y)); if (c?.includes(b)) c.splice(c.indexOf(b), 1); }
    for (const l of f.lots) { l.way = {a: {x: l.x, y: l.y}, b: {x: l.x, y: f.y + CURB}}; addLot(l, .55); }
    solid(f.hall, 90); for (const r of f.piers) solid(r, 46); solid(f.hangar, 80); solid(box(f.tower.x, f.tower.y, 26, 26), 200); for (const u of GATES) solid(box(f.x + u, f.y + NOSE - 128, 15, 122), 50); // the planes
    YARDS.push({x0: f.yard.x - f.yard.w, y0: f.yard.y - f.yard.h, x1: f.yard.x + f.yard.w, y1: f.y + CURB + 30}); WINGS.push(...f.piers.map(r => ({x: r.x, y: r.y, w: r.w, d: r.h, color: '#dcd8cf'})), {x: f.hangar.x, y: f.hangar.y, w: f.hangar.w, d: f.hangar.h, color: '#aeb7bd'});
    // Taxis wait at the kerb
    for (const u of [-215, -155, 160]) lotCars.push({x: f.x + u, y: f.y + CURB - 16, a: 0, color: '#f2b91f', stripe: '#1b1d22', kind: 'car', v: 0, vx: 0, vy: 0});
  }
  Math.random = chance;
  const plaza = f => box(f.x, f.y + 62, 352, 62), lane = f => box(f.x, f.y + CURB + 6, 336, 31); // the sidewalk in front of the doors, and the drop-off road
  // Lights along the kerb and over the apron
  const lamps = fields.flatMap(f => [...[-262, -178, 178, 262].map(u => ({x: f.x + u, y: f.y + CURB, px: f.x + u, py: f.y + CURB - 34, r: 300})), ...[-345, -150, 150, 345].map(u => ({x: f.x + u, y: f.y - 190, px: f.x + u, py: f.y - 72, r: 420}))]);
  // Travelers with their bags
  const crowd = fields.map(f => [[-78, 100, 1.2, '#3f62d8'], [-52, 103, 3.6, '#d8517f'], [92, 99, 2.2, '#2b7a5b'], [170, 104, .4, '#e08a1e'], [196, 100, 2.8, '#6b3fa0'], [-190, 98, 1.6, '#c2272d']].map(([u, v, a, shirt], i) => ({x: f.x + u, y: f.y + v, a, step: 0, shirt, skin: SKIN[i % 4], hair: HAIR[i % 3], cut: ['short', 'long', 'curly'][i % 3], bag: ['#2458c9', '#23252b', '#d42a2a'][i % 3]})));
  const near = () => fields.findIndex(f => Math.abs(me.x - f.x) < 2000 && Math.abs(me.y - f.y) < 1700), folks = () => { const i = inside ? -1 : near(); return i < 0 ? [] : crowd[i]; };
  const cover = t => { for (const f of fields) { for (const r of [f.yard, box(f.x, f.y + 200, 360, 200)]) t.fillRect(r.x - r.w, r.y - r.h, r.w * 2, r.h * 2); } }; // no wild grass here
  function ground2d(g) { // seen from above
    const f = fields[near()]; if (!f) return; const put = (c, r) => R(c, r.x - r.w, r.y - r.h, r.w * 2, r.h * 2); put('#a9a49a', f.apron); for (const r of f.taxiways) put('#4d4c52', r); put('#cdc6b8', plaza(f)); for (const r of f.lawns) put('#6d9450', r); put('#4d4c52', lane(f)); for (const [a, b] of f.arms) R('#4d4c52', a.x - 20, a.y - 25, 40, b.y - a.y + 25);
    for (const u of GATES) { R('#d9a936', f.x + u - 1.5, f.y - 420, 3, 330); g.save(); g.translate(f.x + u, f.y + NOSE - 140); g.rotate(Math.PI / 2); air?.plane2d(g, f.liveries[GATES.indexOf(u)]); g.restore(); } C('#e9e4d8', f.tower.x, f.tower.y, 24); C('#6d8794', f.tower.x, f.tower.y, 15); put('#dcd8cf', f.hall); R(f.accent, f.hall.x - f.hall.w, f.y + 26, f.hall.w * 2, 8); for (const u of [-66, 0, 66]) R('#2f363c', f.x + u - 18, f.y + 31, 36, 5);
  }
  return {fields, GATES, NOSE, PIER, CURB, box, quad, plaza, lane, lamps, crowd, near, folks, cover, ground2d};
})();

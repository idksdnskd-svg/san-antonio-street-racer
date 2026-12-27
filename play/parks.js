'use strict';
// The ground of the five cities: paved blocks instead of prairie, named parks with their own parking, and street trees.
// Runs after campus.js, once the roads, shops and buildings are in place. parks3d.js draws the parks in 3D.
parks = (() => {
  const CELL = 130, rect = (x, y, w, h) => ({x, y, w, h}), quad = r => [r.x - r.w, r.y - r.h, r.x + r.w, r.y - r.h, r.x + r.w, r.y + r.h, r.x - r.w, r.y + r.h];
  seedCity(1718); // the year San Antonio was founded. The same parks and lots for every player

  // How much of each real downtown is parking: Parking Reform Network, as reported by Axios and Strong Towns
  const DOWNTOWNS = [{x: N.DC.x, y: N.DC.y, r: 1900, share: .26}, ...[['Austin', .17], ['Dallas', .25], ['Houston', .26], ['Harlingen', .16]].map(([name, share]) => { const c = CITIES.find(c => c.name === name); return {x: c.x, y: c.y, r: c.main ? 1700 : 2100, share, name}; })];
  const urban = p => cityAt(p) || (p.x < SIZE && !RURAL(p));
  // name, where it should go (the real spot, as near as this map allows), half sizes and what stands in the middle
  const WANTED = [
    ['Travis Park', 6640, 5380, 150, 130, 'square'], ['Milam Park', 5140, 5720, 150, 130, 'gazebo'], ['Civic Park at Hemisfair', 6500, 6800, 190, 130, 'springs'], ['San Pedro Springs Park', 5680, 4350, 210, 190, 'pool'],
    ['Pearsall Park', 3500, 9300, 330, 260, 'play'], ['Southside Lions Park', 8700, 7900, 280, 230, 'play'],
    ['Republic Square', 45500, 3050, 130, 120, 'square'], ['Wooldridge Square', 45500, 2500, 130, 120, 'gazebo'], ['Brush Square', 47900, 3150, 130, 110, 'square'], ['Waterloo Park', 47900, 2250, 190, 170, 'stage'],
    ['Klyde Warren Park', 69400, 1600, 260, 120, 'springs'], ['Main Street Garden', 70900, 3900, 150, 130, 'square'], ['Dealey Plaza', 68000, 3900, 170, 130, 'pool'], ['Carpenter Park', 71100, 2700, 170, 140, 'play'],
    ['Discovery Green', 61900, 15900, 250, 200, 'pool'], ['Market Square Park', 60000, 14500, 150, 130, 'square'], ['Buffalo Bayou Park', 58900, 14400, 260, 180, 'play'], ['Hermann Park', 60900, 17700, 270, 220, 'pool']
  ], HARLINGEN = [['Lon C. Hill Park', 17400, 34200, 230, 180, 'pool'], ['Centennial Park', 18600, 35250, 150, 130, 'stage'], ['McKelvey Park', 17400, 37000, 260, 170, 'play'], ['Victor Park', 15000, 34200, 220, 180, 'play']];
  // Landmarks that sit on park land in real life get a lawn around them
  const GROUNDS = {'San Antonio Zoo': 'Brackenridge Park', 'Mission San José': '', 'Mission Concepción': '', 'Texas State Capitol': '', 'Zilker Park': '', 'Fair Park': '', 'Iwo Jima Monument': '', 'Hugh Ramsey Nature Park': ''};

  // ---------- Finding room ----------
  const list = [], extra = [], covers = (r, p, q = 0) => Math.abs(p.x - r.x) < r.w + q && Math.abs(p.y - r.y) < r.h + q, meet = (a, b, q = 0) => Math.abs(a.x - b.x) < a.w + b.w + q && Math.abs(a.y - b.y) < a.h + b.h + q;
  const boxOf = b => rect(b.x, b.y, b.w, b.d), towers = () => tall ||= buildings.filter(b => !b.tree); let tall = null;
  const walls = [...WINGS.map(boxOf), ...SHOPS.map(o => o.type === 'weed' ? rect(o.x, o.y, 40, 40) : o.type === 'cars' ? rect(o.x, o.y + 25, 215, 125) : rect(o.x, o.y + (o.gas ? 42 : -15), SHOP_HALF(o) + 22, o.gas ? 143 : 85)), ...YARDS.map(k => rect((k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2, (k.x1 - k.x0) / 2, (k.y1 - k.y0) / 2)), rect((CAMPUS.x0 + CAMPUS.x1) / 2, (CAMPUS.y0 + CAMPUS.y1) / 2, (CAMPUS.x1 - CAMPUS.x0) / 2, (CAMPUS.y1 - CAMPUS.y0) / 2), ...RUNWAYS.map(k => rect((k.x0 + k.x1) / 2, k.y + 170, (k.x1 - k.x0) / 2 + 60, 340))];
  function crosses(r, s, gap) { // does the rectangle come closer than gap to this road or river? The box is widened, then cut by the line
    const w = r.w + gap, h = r.h + gap, dx = s.b.x - s.a.x, dy = s.b.y - s.a.y; let t0 = 0, t1 = 1;
    for (const [p, q] of [[-dx, s.a.x - r.x + w], [dx, r.x + w - s.a.x], [-dy, s.a.y - r.y + h], [dy, r.y + h - s.a.y]]) { if (!p) { if (q < 0) return false; } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p); if (t0 > t1) return false; } return true;
  }
  const mids = segs.map(s => [s, rect((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, Math.abs(s.a.x - s.b.x) / 2 + s.w / 2 + 30, Math.abs(s.a.y - s.b.y) / 2 + s.w / 2 + 30)]);
  const free = (r, skip) => urban(r) && r.x - r.w > 80 && r.y - r.h > 80 && r.y + r.h < (r.y > SIZE ? DEEP : SIZE) - 80 && !mids.some(([s, m]) => meet(m, r) && crosses(r, s, s.w / 2 + 26)) && !riverSegs.some(s => crosses(r, s, 85)) && !walls.some(k => meet(k, r, 8)) && !LANDMARKS.some(l => l !== skip && meet(rect(l.x, l.y - 30, 120, 120), r)) && !LOTS.some(l => meet(l, r, 14) || (l.way && crosses(r, l.way, 26))) && !list.some(p => meet(p, r, 14));
  function entry(l, most) { // a short driveway that does not run through anything
    const way = driveway(l); if (dist(way.a, way.b) > most + Math.max(l.w, l.h)) return null; const cut = b => crosses(b, way, 26);
    return walls.some(cut) || list.some(cut) || LANDMARKS.some(o => cut(rect(o.x, o.y - 30, 100, 100))) || LOTS.some(cut) || riverSegs.some(s => { for (let t = .1; t <= 1; t += .1) { const p = {x: way.a.x + (way.b.x - way.a.x) * t, y: way.a.y + (way.b.y - way.a.y) * t}; if (segDist(p, s) < 80 && !roadAt(p)) return true; } return false; }) ? null : way;
  }
  const blocked = l => towers().filter(b => Math.abs(b.x - l.x) < 700 && Math.abs(b.y - l.y) < 700 && (meet(boxOf(b), l, 16) || crosses(boxOf(b), l.way, 28)));
  function clear(gone) { if (!gone.length) return; tall = null; const set = new Set(gone); for (let i = buildings.length - 1; i >= 0; i--) if (set.has(buildings[i])) buildings.splice(i, 1); for (const b of gone) { const c = cells.get(cellKey(b.x, b.y)); if (c?.includes(b)) c.splice(c.indexOf(b), 1); } }
  const SIZES = [[160, 100, 2], [130, 66, 1], [92, 66, 1]];
  function parkingFor(p) { // against one of the four sides of the park, with the shortest driveway
    list.push(p); const found = [];
    for (const [w, h, rows] of SIZES) { for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const k of [0, -.5, .5, -1, 1]) { const l = {...rect(p.x + (sx ? sx * (p.w + w + 24) : k * Math.max(0, p.w - w)), p.y + (sy ? sy * (p.h + h + 24) : k * Math.max(0, p.h - h)), w, h), rows, keep: true}; if (free(l) && (l.way = entry(l, 420))) found.push([dist(l.way.a, l.way.b) + blocked(l).length * 60, l]); } if (found.length) break; }
    list.pop(); return found.sort((a, b) => a[0] - b[0])[0]?.[1];
  }

  // ---------- Parks, each with a parking lot beside it ----------
  const plant = wanted => { for (const [name, x, y, w, h, kind] of wanted) {
    let best = null; const rings = Array.from({length: 21}, (_, i) => i * 50), tries = w > 240 ? [1, .8, .62].flatMap(k => rings.map(q => [k, q])) : rings.flatMap(q => [1, .8, .62].map(k => [k, q])); // big parks look for space, small squares for the right corner
    for (const [k, q] of tries) { if (best) break; for (let i = 0, n = q ? Math.ceil(q / 16) : 1; i < n && !best; i++) { const a = i * TAU / n, p = {...rect(x + Math.cos(a) * q, y + Math.sin(a) * q, w * k, h * k), name, kind}; if (!free(p)) continue; const lot = parkingFor(p); if (lot) best = {p, lot}; } }
    if (!best) { console.warn('No room for', name); continue; } clear([...towers().filter(b => meet(boxOf(b), best.p, 16)), ...blocked(best.lot)]); list.push(best.p); best.p.lot = addLot(best.lot, .5);
  } }; plant(WANTED);
  for (const o of LANDMARKS) if (o.name in GROUNDS) { // grow a lawn from the landmark until something is in the way
    const side = {l: 125, r: 125, t: 125, b: 125}, box = () => rect(o.x + (side.r - side.l) / 2, o.y - 30 + (side.b - side.t) / 2, (side.l + side.r) / 2, (side.t + side.b) / 2); if (!free(box(), o)) continue;
    for (let i = 0; i < 14; i++) for (const k in side) { side[k] += 20; const r = box(); if (!free(r, o) || towers().some(b => meet(boxOf(b), r, 20))) side[k] -= 20; } list.push({...box(), name: GROUNDS[o.name] || o.name, kind: 'grounds', at: o, lot: LOTS.find(l => l.place === o)});
  }

  // ---------- Downtown parking, up to the share the real downtown has ----------
  const area = l => l.w * l.h * 4;
  for (const c of DOWNTOWNS) { if (c.name === 'Harlingen') plant(HARLINGEN);
    let land = 0; for (let x = -c.r; x < c.r; x += 100) for (let y = -c.r; y < c.r; y += 100) { const p = {x: c.x + x, y: c.y + y}; if (Math.hypot(x, y) < c.r && urban(p) && !roadAt(p) && !inRiver(p)) land += 10000; }
    c.land = land; c.parking = LOTS.filter(l => dist(l, c) < c.r).reduce((n, l) => n + area(l), 0);
    for (let i = 0; i < 1500 && c.parking < land * c.share; i++) { const a = rand(TAU), q = Math.sqrt(Math.random()) * c.r, [w, h, rows] = SIZES[i < 700 ? 0 : i < 1100 ? 1 : 2], l = {...rect(c.x + Math.cos(a) * q, c.y + Math.sin(a) * q, w, h), rows, keep: true}; if (Math.hypot(l.x - c.x, l.y - c.y) > c.r || !free(l) || !(l.way = entry(l, 380))) continue; const gone = blocked(l); if (gone.length > 3 || gone.some(b => b.h > .3)) continue; clear(gone); addLot(l, .4); c.parking += area(l); }
  }

  // ---------- Paving ----------
  const paved = new Map(), key = (i, j) => i * 1000 + j, HUES = 4; // which paving each square has: two shades of concrete, tan pavers or old asphalt
  for (const s of segs) for (let l = dist(s.a, s.b), d = 0; d <= l; d += 100) { const px = s.a.x + (s.b.x - s.a.x) * d / l, py = s.a.y + (s.b.y - s.a.y) * d / l, reach = 5;
    for (let i = Math.floor(px / CELL) - reach; i <= Math.floor(px / CELL) + reach; i++) for (let j = Math.floor(py / CELL) - reach; j <= Math.floor(py / CELL) + reach; j++) { const k = key(i, j); if (i < 0 || j < 0 || paved.has(k)) continue; const p = {x: (i + .5) * CELL, y: (j + .5) * CELL}, town = TOWNS.some(t => dist(p, t) < t.r * .7) || dist(p, N.EM) < 700;
      if (!(urban(p) || (town && within(p, s, 210)))) continue; if (campus.zone(p) || inYard(p) || RUNWAYS.some(r => p.x > r.x0 - 60 && p.x < r.x1 + 60 && Math.abs(p.y - r.y) < 170)) continue; const v = Math.sin((i >> 1) * 127.1 + (j >> 1) * 311.7) * 43758.5; const u = v - Math.floor(v), old = [LANDMARKS[0], LANDMARKS[3], LANDMARKS[6]].some(l => dist(l, p) < 420); paved.set(k, old ? 2 : u < .42 ? 0 : u < .8 ? 1 : u < .84 ? 2 : 3); } }
  const slabs = Array.from({length: HUES}, () => []); { const rows = new Map(); for (const [k, hue] of paved) { const i = Math.floor(k / 1000), j = k % 1000; if (!rows.has(j)) rows.set(j, []); rows.get(j).push([i, hue]); } for (const [j, row] of rows) { row.sort((a, b) => a[0] - b[0]); for (let a = 0, b; a < row.length; a = b) { for (b = a + 1; b < row.length && row[b][0] === row[b - 1][0] + 1 && row[b][1] === row[a][1];) b++; const n = (b - a) * CELL / 2; slabs[row[a][1]].push(rect(row[a][0] * CELL + n, (j + .5) * CELL, n, CELL / 2)); } } }
  const onPaving = p => paved.has(key(Math.floor(p.x / CELL), Math.floor(p.y / CELL))), at = p => list.find(k => covers(k, p));

  // ---------- Trees: fewer on the blocks, planted in wells along the streets, and shade trees in the parks ----------
  const wells = [], LEAF = [['#3f6b38', '#5d9148', '#86b45f'], ['#4a7040', '#6b9a4c', '#9dbb62']], tree = (x, y, r) => buildings.push({x, y, tree: true, r, h: .13, seed: Math.floor(rand(997)), leaf: pick(LEAF)});
  { const keep = buildings.filter(b => !b.tree || !onPaving(b) || (!at(b) && !LOTS.some(l => covers(l, b, 40)) && b.seed % 10 < 3)); buildings.length = 0; buildings.push(...keep); for (const b of buildings) if (b.tree && onPaving(b)) wells.push({x: b.x, y: b.y, q: 15}); }
  const near = (x, y) => near9({x, y}).some(b => Math.abs(b.x - x) < b.w + 24 && Math.abs(b.y - y) < b.d + 24);
  for (const s of segs) if (s.w < 150) { const l = dist(s.a, s.b), ux = (s.b.x - s.a.x) / l, uy = (s.b.y - s.a.y) / l; for (let d = 300; d < l - 280; d += 260) for (const side of [-1, 1]) { const o = side * (s.w / 2 + 42), p = {x: s.a.x + ux * d - uy * o, y: s.a.y + uy * d + ux * o}; if (!urban(p) || !DOWNTOWNS.some(c => dist(c, p) < c.r * 1.5) || !onPaving(p) || near(p.x, p.y) || inRiver(p) || riverSegs.some(q => within(p, q, 85)) || segs.some(q => q !== s && within(p, q, q.w / 2 + 34)) || walls.some(k => covers(k, p, 14)) || LANDMARKS.some(k => Math.abs(k.x - p.x) < 130 && p.y > k.y - 160 && p.y < k.y + 190) || LOTS.some(k => covers(k, p, 30) || (k.way && within(p, k.way, 50))) || at(p)) continue; tree(p.x, p.y, 20 + rand(5)); wells.push({...p, q: 13}); } }

  // ---------- What is in each park ----------
  const benches = [], solids = [], paths = [], plazas = [], courts = [];
  const solid = (x, y, w, d, tall) => { const n = Math.ceil(w / 55), m = Math.ceil(d / 55); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const b = {x: x - w + (i * 2 + 1) * w / n, y: y - d + (j * 2 + 1) * d / m, w: w / n, d: d / m, h: 0, tall, solid: true}, k = cellKey(b.x, b.y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); } solids.push(rect(x, y, w, d)); };
  const line = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; paths.push([x0 + nx, y0 + ny, x0 - nx, y0 - ny, x1 - nx, y1 - ny, x1 + nx, y1 + ny]); };
  for (const p of list) {
    const {x, y, w, h, kind} = p, e = 22; if (kind === 'grounds') { p.sign = {x: x - w + 60, y: y + h - 16}; for (let i = 0; i < 40; i++) { const q = {x: x + (rand(2) - 1) * (w - 30), y: y + (rand(2) - 1) * (h - 30)}; if (Math.abs(q.x - p.at.x) > 150 && !buildings.some(b => b.tree && dist(b, q) < 85)) tree(q.x, q.y, 32 + rand(10)); } paths.push(quad(rect(p.at.x, (p.at.y + 20 + y + h) / 2, 22, (y + h - p.at.y - 20) / 2))); continue; }
    const small = w < 140; if (!small) for (const s of [-1, 1]) { line(x - w + e - 6, y + s * (h - e), x + w - e + 6, y + s * (h - e), 13); line(x + s * (w - e), y - h + e, x + s * (w - e), y + h - e, 13); }
    if (w > 200) { line(x - w, y, x + w, y, 15); line(x, y - h, x, y + h, 15); } else { line(x - w + 4, y - h + 4, x + w - 4, y + h - 4, 15); line(x - w + 4, y + h - 4, x + w - 4, y - h + 4, 15); }
    const mid = kind === 'pool' ? [Math.min(120, w * .5), 44] : kind === 'springs' ? [Math.min(110, w * .5), small ? 20 : 46] : small ? [34, 34] : [46, 46], rim = small ? 10 : 22; plazas.push(rect(x, y, mid[0] + rim, mid[1] + rim)); p.mid = {x, y, w: mid[0], h: mid[1]};
    if (kind === 'pool') solid(x, y, mid[0], mid[1], 8); else if (kind === 'square') solid(x, y, 24, 24, 20); else if (kind === 'gazebo') solid(x, y, 34, 34, 60); else if (kind === 'stage') solid(x, y - 14, 46, 22, 60);
    if (kind === 'play') { p.play = {x: x - w * .5, y: y - h * .5}; plazas.push(rect(p.play.x, p.play.y, 58, 42)); solid(p.play.x, p.play.y, 26, 10, 40); const c = rect(x + w * .5, y - h * .5, Math.min(92, w * .36), Math.min(50, h * .34)); courts.push(c); }
    for (const s of [-1, 1]) for (const t of [-1, 1]) benches.push({x: x + s * (mid[0] + 2) * .7, y: y + t * (mid[1] + rim + 10), t: t > 0 ? Math.PI : 0}); if (w > 180) for (const s of [-1, 1]) benches.push({x: x + s * w * .5, y: y + h - e - 16, t: 0});
    p.sign = {x: x - Math.min(70, w * .5), y: y + h - 8};
    const taken = q => plazas.some(k => covers(k, q, small ? 12 : 26)) || courts.some(k => covers(k, q, 24)) || benches.some(b => dist(b, q) < 34) || (!small && (Math.abs(Math.abs(q.x - x) - (w - e)) < 14 || Math.abs(Math.abs(q.y - y) - (h - e)) < 14)) || dist(p.sign, q) < (small ? 45 : 80); let placed = [];
    for (let i = 0; i < 260 && placed.length < Math.max(6, w * h / 2400); i++) { const q = {x: x + (rand(2) - 1) * (w - (small ? 16 : 34)), y: y + (rand(2) - 1) * (h - (small ? 16 : 34))}; if (taken(q) || placed.some(k => dist(k, q) < (small ? 48 : 72))) continue; if (w > 200 ? Math.abs(q.x - x) < 20 || Math.abs(q.y - y) < 20 || (q.x > x + 40 && q.y > y + 30 && q.x < x + w * .8 && q.y < y + h * .75) : Math.abs(Math.abs((q.x - x) / w) - Math.abs((q.y - y) / h)) < .14) continue; placed.push(q); tree(q.x, q.y, small ? 20 + rand(5) : 28 + rand(10)); }
  }
  // Bins and hydrants along the sidewalks downtown
  const kerbs = {bins: [], hydrants: []}; for (const s of segs) { const l = dist(s.a, s.b), ux = (s.b.x - s.a.x) / l, uy = (s.b.y - s.a.y) / l; for (let d = 250, i = 0; d < l - 230; d += 330, i++) { const side = i % 2 ? 1 : -1, o = side * (s.w / 2 + 14), p = {x: s.a.x + ux * d - uy * o, y: s.a.y + uy * d + ux * o}; if (s.w > 150 || !DOWNTOWNS.some(c => dist(c, p) < c.r * 1.4) || !onPaving(p) || inRiver(p) || LOTS.some(k => k.way && within(p, k.way, 34)) || segs.some(q => q !== s && within(p, q, q.w / 2 + 8))) continue; (i % 3 ? kerbs.bins : kerbs.hydrants).push(p); } }
  for (const b of buildings) if (b.tree && b.seed % 10 < 7 && cityAt(b)?.name === 'Harlingen') b.palm = true; // most trees down there are palms
  Math.random = chance;

  // ---------- Seen from above, and on the map ----------
  const TONES = ['#b5afa3', '#a8a298', '#bba78a', '#87827b'], LAWN = '#6d9450', PATH = '#cdbd9c', WATER = '#3f9aa3', poly = (c, q) => P(c, ...q);
  function floor2d(seen) {
    const hit = r => Math.abs(r.x - me.x) < r.w + seen.hw && Math.abs(r.y - me.y) < r.h + seen.hh; slabs.forEach((l, i) => { for (const r of l) if (hit(r)) R(TONES[i], r.x - r.w, r.y - r.h, r.w * 2 + 1, r.h * 2 + 1); });
    for (const w of wells) if (hit({...w, w: 20, h: 20})) R('#5d4a36', w.x - w.q, w.y - w.q, w.q * 2, w.q * 2); const show = list.filter(hit); if (!show.length) return;
    for (const p of show) { R('#d4cdbf', p.x - p.w - 6, p.y - p.h - 6, p.w * 2 + 12, p.h * 2 + 12); R(LAWN, p.x - p.w, p.y - p.h, p.w * 2, p.h * 2); } const mine = q => show.some(p => covers(p, {x: (q[0] + q[4]) / 2, y: (q[1] + q[5]) / 2}));
    for (const q of paths) if (mine(q)) poly(PATH, q); for (const r of plazas) if (hit(r)) R('#d8cdb8', r.x - r.w, r.y - r.h, r.w * 2, r.h * 2); for (const r of courts) if (hit(r)) { R('#2f6b8f', r.x - r.w, r.y - r.h, r.w * 2, r.h * 2); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(r.x - r.w + 6, r.y - r.h + 6, r.w * 2 - 12, r.h * 2 - 12); }
    for (const p of show) if (p.mid) { const {x, y, w, h} = p.mid; if (p.kind === 'pool') { R('#e6dfd0', x - w, y - h, w * 2, h * 2); R(WATER, x - w + 6, y - h + 6, w * 2 - 12, h * 2 - 12); } else if (p.kind === 'square') { C('#e6dfd0', x, y, 26); C(WATER, x, y, 20); } else if (p.kind === 'gazebo') { C('#8c3f2e', x, y, 36); C('#a9523c', x, y, 20); } else if (p.kind === 'springs') for (let i = 0; i < 5; i++) C(WATER, x + (i - 2) * w * .4, y, 13); else if (p.kind === 'stage') R('#e9e4d8', x - 46, y - 36, 92, 44); if (p.play) R('#e2574c', p.play.x - 26, p.play.y - 10, 52, 20); }
    for (const b of benches) if (hit({...b, w: 20, h: 20})) R('#8a5c33', b.x - 17, b.y - 5, 34, 10);
  }
  const town = new Path2D(), green = new Path2D(), black = new Path2D(); for (const l of slabs) for (const r of l) town.rect(r.x - r.w - 4, r.y - r.h - 4, r.w * 2 + 8, r.h * 2 + 8); for (const p of list) green.rect(p.x - p.w, p.y - p.h, p.w * 2, p.h * 2); for (const l of LOTS) black.rect(l.x - l.w, l.y - l.h, l.w * 2, l.h * 2);
  const map2d = c => { c.fillStyle = '#c9c0b0'; c.fill(town); c.fillStyle = '#a59d92'; c.fill(black); c.fillStyle = '#6f9a50'; c.fill(green); };
  const cover = t => { for (const l of slabs) for (const r of l) t.fillRect(r.x - r.w, r.y - r.h, r.w * 2, r.h * 2); for (const p of list) t.fillRect(p.x - p.w, p.y - p.h, p.w * 2, p.h * 2); }; // no wild grass here
  return {list, slabs, wells, paths, plazas, courts, benches, solids, kerbs, quad, at, onPaving, floor2d, map2d, cover, DOWNTOWNS};
})();

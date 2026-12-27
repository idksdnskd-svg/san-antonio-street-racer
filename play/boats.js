'use strict';
// Boats: the ones tied up at the docks, which you can take out, and the river barges and kayaks that go up and down by themselves.
// rivers.js decides where the docks are and boats3d.js draws everything in 3D
boats = (() => {
  const lerp = (a, b, t) => a + (b - a) * t, COLORS = ['#d42a2a', '#ffc531', '#2f7de1', '#2fb6a8', '#e8641b', '#d81e6a'], KINDS = { // length, width, top speed, how fast it gets there, how quickly it turns and how high the seat is
    skiff: {name: 'fishing boat', L: 54, W: 20, top: 250, pull: 130, turn: 1.7, seat: 5}, speed: {name: 'speedboat', L: 62, W: 22, top: 420, pull: 210, turn: 1.55, seat: 5}, pontoon: {name: 'pontoon boat', L: 64, W: 26, top: 180, pull: 90, turn: 1.25, seat: 7}};
  const {docks, lines, stone} = rivers, all = [], cruise = [], near = (b, p = me) => Math.hypot(b.x - p.x, b.y - p.y);
  const moor = (kind, x, y, a, color, lake) => all.push({kind, x, y, a, color, lake, v: 0, side: 0, home: {x, y, a}, seed: all.length * 1.7});
  docks.forEach((d, i) => [-1, 1].forEach((s, k) => { const kind = k ? ['speed', 'pontoon'][i % 2] : 'skiff', out = d.half + 3 + KINDS[kind].W / 2; moor(kind, d.x + d.tx * s * 34 - d.nx * out, d.y + d.ty * s * 34 - d.ny * out, Math.atan2(d.ty, d.tx) + (k ? 0 : Math.PI), COLORS[(i * 2 + k * 3) % 6]); }));
  [['skiff', -46, 370, 2, '#4d6b58'], ['speed', 42, 371, 0, '#d42a2a'], ['skiff', 128, 318, 1, '#a5352c'], ['pontoon', -132, 318, 1, '#2f7de1']].forEach(([kind, x, y, out, color]) => moor(kind, LAKE.x + x, DOCK + y, out * Math.PI / 2, color, true));
  docks.push({name: 'Calaveras Pier', x: LAKE.x, y: DOCK + 120, foot: {x: LAKE.x, y: DOCK - 30}, pier: true, long: 0, half: 0, tx: 1, ty: 0, nx: 0, ny: 1});

  // ---------- How much open water there is around a point: below zero is land, a dock or the pier ----------
  function middle(p, keep) { // the nearest point along the rivers
    let best = null, far = 1e12; const try1 = (l, i) => { const q = l[i]; if (!q) return; const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < far) { far = d; best = {l, i}; } };
    if (keep?.on) for (let i = -5; i < 6; i++) try1(keep.on.l, keep.on.i + i); if (far > 40000) for (const l of lines) for (let i = 0; i < l.length; i++) try1(l, i); if (keep) keep.on = best; return best;
  }
  function room(p, b) {
    if (b.lake) return Math.min(-fromShore(p), ...PIER.map(s => segDist(p, s) - 24)); const {l, i} = middle(p, b), q = l[i], x = p.x - q.x, y = p.y - q.y, along = x * q.tx + y * q.ty; let w = q.half - Math.abs(x * q.nx + y * q.ny); if (!i) w = Math.min(w, along); if (i === l.length - 1) w = Math.min(w, -along);
    for (const d of docks) if (!d.pier && Math.abs(d.x - p.x) < 200 && Math.abs(d.y - p.y) < 200) { const u = Math.abs((p.x - d.x) * d.tx + (p.y - d.y) * d.ty) - d.long, v = Math.abs((p.x - d.x) * d.nx + (p.y - d.y) * d.ny) - d.half; w = Math.min(w, u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v)); } return Math.min(w, p.y - 40, ...(p.y > SIZE ? [DEEP - 40 - p.y, p.x - SOUTH.x0 - 40, SOUTH.x1 - 40 - p.x] : [SIZE - 40 - p.y]));
  }
  const ribs = (b, L) => { const c = Math.cos(b.a), s = Math.sin(b.a); return [.38, 0, -.38].map(k => ({x: b.x + c * L * k, y: b.y + s * L * k})); };
  function shove(b, at, nx, ny, d) { // push the boat out of something it touches: it slides along and its nose swings away
    b.x += nx * d; b.y += ny * d; const c = Math.cos(b.a), s = Math.sin(b.a), hit = (b.v * c - b.side * s) * nx + (b.v * s + b.side * c) * ny; if (hit < 0) { const vx = b.v * c - b.side * s - nx * hit * 1.15, vy = b.v * s + b.side * c - ny * hit * 1.15; b.v = vx * c + vy * s; b.side = -vx * s + vy * c; if (hit < -90) { splash(at.x, at.y, .5); splash(at.x, at.y, .5); } }
    b.a += clamp(((at.x - b.x) * ny - (at.y - b.y) * nx) * d * .0011, -.06, .06);
  }
  function steer(b) {
    const {L, W} = KINDS[b.kind], r = W / 2; for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) { const p = ribs(b, L)[i], d = r - room(p, b); if (d <= 0) continue; const gx = room({x: p.x + 2, y: p.y}, b) - room({x: p.x - 2, y: p.y}, b), gy = room({x: p.x, y: p.y + 2}, b) - room({x: p.x, y: p.y - 2}, b), g = Math.hypot(gx, gy) || 1; shove(b, p, gx / g, gy / g, Math.min(d, 8)); }
    const solid = [...all.filter(o => o !== b && near(o, b) < 90).flatMap(o => ribs(o, KINDS[o.kind].L).map(q => [q, KINDS[o.kind].W / 2 - 1])), ...cruise.filter(o => near(o, b) < 110).flatMap(o => ribs(o, o.kind === 'barge' ? 76 : 40).map(q => [q, o.kind === 'barge' ? 13 : 5])), ...(b.lake ? [] : (rivers.columns || []).filter(q => near(q, b) < 60).map(q => [q, 6]))];
    for (const [q, w] of solid) for (const p of ribs(b, L)) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d > 0 && d < r + w) shove(b, p, (p.x - q.x) / d, (p.y - q.y) / d, r + w - d); }
  }

  // ---------- Driving ----------
  function sail(b, dt, on) { // on: someone is at the wheel
    const k = KINDS[b.kind], gas = on ? +keys.up || 0 : 0, back = on ? +keys.down || 0 : 0, fast = on && keys.boost && me.boost > 0 && gas > 0, top = k.top * (fast ? 1.3 : 1) * (gas || 1);
    if (on) me.boost = clamp(me.boost + (fast ? -.35 : .09) * dt, 0, 1); if (gas && b.v < top) b.v += k.pull * gas * (fast ? 1.6 : 1) * Math.max(.12, 1 - Math.max(0, b.v) / top) * 1.5 * dt; if (back) b.v = b.v > 0 ? Math.max(0, b.v - 190 * back * dt) : Math.max(-65, b.v - 60 * back * dt);
    b.v *= Math.exp(-(gas && b.v <= top ? .02 : .55) * dt); b.side *= Math.exp(-2.1 * dt); const want = on ? (+keys.right || 0) - (+keys.left || 0) : 0; b.wheel = (b.wheel || 0) + (want - (b.wheel || 0)) * (1 - Math.exp(-5 * dt));
    const bite = clamp(b.v / 90, -.7, 1), spin = b.wheel * k.turn * (gas && Math.abs(bite) < .35 ? .35 : bite) * (1 - .3 * clamp(b.v / 420, 0, 1)) * dt; b.a += spin; b.side += -spin * b.v * .55; // a boat slides wide in a turn
    const c = Math.cos(b.a), s = Math.sin(b.a); b.x += (b.v * c - b.side * s) * dt; b.y += (b.v * s + b.side * c) * dt; steer(b); b.go = b.v; const quick = Math.abs(b.v); if (quick > 60 && Math.random() < dt * quick / 9) { const {L, W} = k, o = (Math.random() < .5 ? -1 : 1) * W * .4; splash(b.x - c * L * .5 - s * o, b.y - s * L * .5 + c * o, .35 + quick / 900); }
  }
  const adrift = () => { const b = me.boat; if (!b || (me.foot && !inside && b.at && Math.hypot(me.x - b.at.x, me.y - b.at.y) < 30)) return false; off(); return true; }; // something else has moved you: the map, a flight, the police
  function drive(dt) {
    if (dt && adrift()) return; const b = me.boat; sail(b, dt, true); Object.assign(me, {x: b.x, y: b.y, a: b.a, vx: b.v * Math.cos(b.a) - b.side * Math.sin(b.a), vy: b.v * Math.sin(b.a) + b.side * Math.cos(b.a), swim: false, gun: false, back: false, sit: 1, lift: KINDS[b.kind].seat, act: null}); me.lastX = me.x; me.lastY = me.y; me.under = !b.lake; b.at = {x: b.x, y: b.y};
  }

  // ---------- Getting in and out ----------
  function handy() { // the boat you could step into: from its dock, from the edge of the water or while you swim beside it
    if (!me.foot || me.boat || inside || me.fishing || (me.gun && stars())) return null; const list = all.filter(b => near(b) < (me.swim ? 52 : 60) && (b.lake || me.under)); return list.sort((a, b) => near(a) - near(b))[0] || null;
  }
  function board() {
    const b = handy(); if (!b) return false; Object.assign(me, {boat: b, gun: false, swim: false}); b.v = b.side = b.wheel = 0; drive(0); chime([392, 523]); const said = save.sailed; save.sailed = true;
    say(b.kind === 'skiff' ? 'Fishing boat' : b.kind === 'speed' ? 'Speedboat' : 'Pontoon boat', said ? 'Slow down any time to fish from it.' : controls?.touch() ? '\u200bGas and the thumbstick drive it. It fits under every bridge. Slow down to fish.' : controls?.pad() ? '\u200bRT is gas, LT is reverse. It fits under every bridge. Slow down to fish.' : 'It drives like a car and fits under every bridge. Slow down to fish.', 6); return true;
  }
  const off = () => { Object.assign(me, {boat: null, sit: 0, lift: 0, vx: 0, vy: 0}); };
  function leave() {
    const b = me.boat; if (Math.abs(b.v) > 110) return say('Too fast', 'Slow down before you get out.'); let to = null, far = 70; const c = Math.cos(b.a), s = Math.sin(b.a);
    if (b.lake) { for (const q of PIER) { const l = dist(q.a, q.b), t = clamp(((b.x - q.a.x) * (q.b.x - q.a.x) + (b.y - q.a.y) * (q.b.y - q.a.y)) / (l * l), 0, 1), p = {x: q.a.x + (q.b.x - q.a.x) * t, y: q.a.y + (q.b.y - q.a.y) * t}, d = near(p, b); if (d < far) { far = d; to = p; } } }
    else for (const d of docks) { if (d.pier) continue; const u = clamp((b.x - d.x) * d.tx + (b.y - d.y) * d.ty, -d.long + 6, d.long - 6), p = {x: d.x + d.tx * u, y: d.y + d.ty * u}, r = near(p, b); if (r < far) { far = r; to = p; } }
    b.v = b.side = 0; off(); if (to) { me.x = to.x; me.y = to.y; } else { const o = KINDS[b.kind].W / 2 + 13, side = room({x: b.x - s * o, y: b.y + c * o}, b) > room({x: b.x + s * o, y: b.y - c * o}, b) ? 1 : -1; me.x = b.x - s * o * side; me.y = b.y + c * o * side; me.swim = !b.lake || inLake(me); }
    me.under = !b.lake; me.lastX = me.x; me.lastY = me.y;
  }
  const action = () => me.fishing ? {wait: {label: 'Stop fishing', run: stopFishing}, bite: {label: 'Hook it!', run: hookFish}}[me.fishing.stage] || {label: '', run: () => {}} : Math.abs(me.boat.v) < 60 && castSpot() ? {label: 'Go fishing', run: () => { me.boat.v = me.boat.side = 0; startFishing(); }} : {label: '', run: () => {}};
  const where = () => { const d = docks.find(d => dist(d, me) < 160); return d ? d.name : me.boat.lake ? 'Calaveras Lake' : me.y > SIZE ? 'Arroyo Colorado' : me.x < SIZE ? 'San Antonio River' : me.x < 50500 && me.y < 5800 ? 'Lady Bird Lake' : 'Colorado River'; };

  // ---------- Barges on the River Walk and kayaks on Lady Bird Lake. They keep to the right, turn round at the ends and give docks a wide berth ----------
  function launch(kind, l, from, to, n, gap, v) { const first = l.findIndex(from), last = l.length - 1 - [...l].reverse().findIndex(to), a = l[first].l + 60, b = l[last].l - 60; for (let i = 0; i < n; i++) cruise.push({kind, i, l, a, long: b - a, at: gap ? i * gap : (i + .5) / n * 2 * (b - a), v: v + (gap ? 0 : i % 3 * 6), lane: kind === 'barge' ? 29 : 20, x: 0, y: 0}); }
  launch('barge', lines[0], p => stone(p), p => stone(p), 5, 230, 26); launch('kayak', lines[1], p => p.x > 43500 && p.y > 4000, p => p.x < 49000 && p.y > 4000, 6, 0, 22);
  function float(o, dt) {
    const ahead = me.boat || me.swim ? (me.x - o.x) * Math.cos(o.a) + (me.y - o.y) * Math.sin(o.a) : 0; if (!(ahead > 0 && ahead < 95 && near(o) < 100)) o.at = (o.at + o.v * dt) % (o.long * 2); // they wait for you
    const back = o.at > o.long, d = o.a0 + (back ? o.long * 2 - o.at : o.at), {l} = o; let lo = 0, hi = l.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (l[m].l > d) hi = m; else lo = m; } const p = l[lo], q = l[hi], t = (d - p.l) / (q.l - p.l || 1), s = back ? -1 : 1; let lane = s * o.lane;
    if (o.kind === 'barge') for (const k of docks) if (k.line === l) { const w = clamp((240 - Math.abs(k.l - d)) / 110, 0, 1); lane = lerp(lane, -k.side * 30, w * w * (3 - 2 * w)); }
    const x = p.x + (q.x - p.x) * t + (p.nx + (q.nx - p.nx) * t) * lane, y = p.y + (q.y - p.y) * t + (p.ny + (q.ny - p.ny) * t) * lane; o.a = Math.atan2((p.ty + (q.ty - p.ty) * t) * s, (p.tx + (q.tx - p.tx) * t) * s); o.x = x; o.y = y;
  }
  for (const o of cruise) { o.a0 = o.a; o.a = 0; float(o, 0); }
  function tick(dt) {
    adrift(); if (!me.boat && !inside) rivers.level(me);
    if (!dt) return; for (const o of cruise) float(o, dt); for (const o of all) { if (o === me.boat) { if (me.fishing) o.go = 0; continue; } if (Math.abs(o.v) > 1) sail(o, dt, false); else o.v = o.go = 0; if (near(o) > 2600 && dist(o.home, me) > 2600) Object.assign(o, o.home, {on: null}); }
  }

  // ---------- Seen from above ----------
  function top(b, L, W, color) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = '#0003'; g.beginPath(); g.ellipse(2, 5, L / 2, W / 2 + 2, 0, 0, TAU); g.fill(); g.fillStyle = color; g.beginPath(); if (b.kind === 'pontoon' || b.kind === 'barge') g.roundRect(-L / 2, -W / 2, L, W, 5); else { g.moveTo(-L / 2, -W / 2); g.lineTo(L * .12, -W / 2); g.quadraticCurveTo(L * .4, -W * .4, L / 2, 0); g.quadraticCurveTo(L * .4, W * .4, L * .12, W / 2); g.lineTo(-L / 2, W / 2); } g.fill(); R('#efe6d2', -L / 2 + 4, -W / 2 + 3, L * .62, W - 6); if (b.kind === 'barge') for (let i = 0; i < 6; i++) for (const s of [-1, 1]) C(COLORS[(i + b.i + (s > 0 ? 3 : 0)) % 6], -26 + i * 10, s * 8, 4); else { R('#6b4a32', -L * .12, -W / 2 + 3, 6, W - 6); R('#24262b', -L / 2 - 4, -4, 7, 8); } g.restore(); }
  function draw2d(seen) {
    for (const d of docks) if (!d.pier && seen(d)) { g.save(); g.translate(d.x, d.y); g.rotate(Math.atan2(d.ty, d.tx)); const s = d.nx * -d.ty + d.ny * d.tx > 0 ? 1 : -1; R('#0003', -d.long + 3, -d.half + 4, d.long * 2, d.half * 2); R('#a37d58', -d.long, -d.half, d.long * 2, d.half * 2); for (let u = -d.long; u < d.long; u += 11) R('#7a5a3e', u, -d.half, 1.5, d.half * 2); for (let i = 0; i < 12; i++) R(i % 2 ? '#c9b48f' : '#b59c74', -48 + i * 7, s * (36 - i * 2) - 7, 7, 14); g.restore(); }
    for (const o of cruise) if (seen(o)) top(o, o.kind === 'barge' ? 78 : 44, o.kind === 'barge' ? 26 : 9, COLORS[o.i % 6]); for (const b of all) if (seen(b)) top(b, KINDS[b.kind].L, KINDS[b.kind].W, b.color); if (me.boat) drawPerson(me);
  }
  const tags = () => me.boat || inside ? [] : docks.map(d => ({t: d.name, x: d.foot.x, y: d.foot.y, h: 66, c: '#bff0ea', far: 800}));
  return {KINDS, COLORS, all, cruise, docks, drive, board, leave, handy, action, where, tick, draw2d, tags, room, mate: kind => KINDS[kind] ? {kind, mate: true} : null};
})();

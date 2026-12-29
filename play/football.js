'use strict';
// Football: the grounds around the Alamodome and the New Braunfels field, throwing and catching with your friends, and a game you can watch together from the stands.
// Watching works the same way for basketball at the Frost Bank Center, so that arena is in here too.
// The arenas in arenas.js work like that one, and hoops.js is for playing in them yourself.
// gridiron.js and basketball.js play the games themselves, and football3d.js and basketball3d.js draw everything here. Runs right after airport.js, once the buildings are in place
football = (() => {
  // ---------- The fields ----------
  // Inside a stadium everything is bigger, because people are drawn 1.45 times as big indoors. yd is how long a yard is, k how big people are
  const HALL = {w: 2464, h: 1580, cx: 1232, cy: 790, hx: 900, hy: 455, round: 150, rows: 14, deep: 23, rise: 11, base: 34, gate: 72}; // hx, hy: half of the floor. The stands rise from there
  const ARENA = {w: 1800, h: 1290, cx: 900, cy: 640, hx: 590, hy: 350, round: 110, rows: 15, deep: 22, rise: 11.5, base: 14, gate: 72}; // the Frost Bank Center
  const TEAMS = {stallions: ['Stallions', '#8f1f2a', '#f4f1ea', '#d9b04a'], drillers: ['Drillers', '#1f5fa8', '#f4f1ea', '#d42a2a'], stars: ['Lone Stars', '#16305c', '#c9d1d8', '#c9d1d8'], hornets: ['Hornets', '#1b1a1e', '#f2b51d', '#f2b51d'], unicorns: ['Unicorns', '#1f4fa3', '#f4f1ea', '#f4f1ea'], rattlers: ['Rattlers', '#2f6b3c', '#f4f1ea', '#e08a1e']}; // name, shirt, pants, helmet. None of these are real teams
  const hall = (sight, name, home, away, paint, look) => ({look, key: 'sight' + sight, name, x: HALL.cx, y: HALL.cy, yd: 14, k: 1.45, hall: HALL, sim: gridiron, sport: 'football', edge: [62.5, 28.8], teams: [home, away].map(t => TEAMS[t]), paint});
  const grass = {sim: gridiron, sport: 'football', edge: [62.5, 28.8]};
  const ec = {key: 'ec', name: 'Hornet stadium', x: campus.ST.x, y: campus.ST.y, yd: campus.YARD, k: 1, ...grass, teams: [TEAMS.hornets, TEAMS.rattlers], wide: 560, up: 640, down: 420}, nb = {key: 'nb', name: 'Unicorn field', x: 24300, y: 1455, yd: 6.6, k: 1, ...grass, teams: [TEAMS.unicorns, TEAMS.rattlers], wide: 440, up: 340, down: 185};
  const halls = [hall(2, 'Alamodome', 'stallions', 'drillers', '#1f7d7b', 'alamo'), hall(29, 'AT&T Stadium', 'stars', 'stallions', '#1f3a68', 'star'), hall(32, 'Astrodome', 'drillers', 'stars', '#c8571b', 'astro')], yards9 = [ec, nb, ...(schools?.fields(grass) || [])], fields = [...yards9, ...halls]; // schools.js lists the fields at the other schools
  // The basketball court. One yd here is a foot. Another city visits each time: RIVALS holds [name, jersey, numbers and trim]
  const SPURS = ['Spurs', '#15161a', '#c4ced4'], RIVALS = [['Houston', '#f3f1ec', '#c8202e'], ['Dallas', '#f3f1ec', '#1f5fc0'], ['New York', '#f3f1ec', '#e8722a'], ['Los Angeles', '#f0c044', '#55308d'], ['Oklahoma City', '#f3f1ec', '#1f8fd0'], ['Boston', '#f3f1ec', '#1f8a4c']];
  const court = {key: 'sight9', name: 'Frost Bank Center', x: ARENA.cx, y: ARENA.cy, yd: 9.6, k: 1.45, hall: ARENA, court: true, sim: basketball, sport: 'basketball', edge: [50, 27.5], tv: [245, 425], home: SPURS, rivals: RIVALS, city: 'San Antonio', teams: [SPURS, RIVALS[0]], paint: '#15161a',
    blocks: [[-352, -308, 352, -262], [-560, 268, -84, 334], [84, 268, 560, 334], [-566, -236, -500, 236], [500, -236, 566, 236]]}; const courts = [court, ...arenas.ARENAS.map(a => ({...court, key: a.sight, name: a.name, city: a.city, home: a.team, rivals: a.rivals, teams: [a.team, a.rivals[0]], paint: a.look.paint, hall: {...ARENA, ...a.hall}, look: a.look}))]; halls.push(...courts); fields.push(...courts); // blocks: the benches and the seats along the floor, as x0, y0, x1, y1 from the middle
  const lift = [[6, 5], [5, 4], [3, 2]]; // which rows the seats are in: stadium, campus, New Braunfels
  const seat = (f, i) => { const col = [3, 4, 2, 5, 1, 6, 0, 7][i % 8] - 3.5, row = lift[f.hall ? 0 : f === ec ? 1 : 2][i >> 3 & 1]; if (f.hall) return {x: f.x + col * 30, y: f.y - f.hall.hy - (row + .5) * f.hall.deep, top: f.hall.base + row * f.hall.rise + 14}; if (f === ec) return {x: f.x + col * 17, y: f.y - 430 - (row + .5) * 14.7, top: 17 + row * 11}; const s = f.stand || STANDS; return {x: f.x + col * 17, y: s.y + s.h - (row + .5) * s.deep, top: 20 + row * s.rise}; };
  const STANDS = {x: nb.x, y: 1182, w: 270, h: 56, rows: 8, deep: 14, rise: 9}, DOME = {x: 7500, y: 6420, w: 350, h: 210}, dome = LANDMARKS[2], FROST = {x: 9280, y: 5165, w: 310, h: 212}, frost = LANDMARKS[9], FRONT = 6630; // the New Braunfels bleachers, and the outside of the Alamodome
  for (let i = campus.crowd.length - 1; i >= 0; i--) { const c = campus.crowd[i]; if (c.up && c.row > 3 && Math.abs(c.x - ec.x) < 104) campus.crowd.splice(i, 1); } // your seats, and the ones behind them that the camera looks over

  // ---------- The grounds: a much bigger Alamodome, and a full field in New Braunfels ----------
  const over = (r, b, q = 0) => Math.abs(b.x - r.x) < r.w + (b.w || 40) + q && Math.abs(b.y - r.y) < r.h + (b.d || 40) + q;
  const solid = (r, tall) => { const n = Math.ceil(r.w / 55), m = Math.ceil(r.h / 55); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const b = {x: r.x - r.w + (i * 2 + 1) * r.w / n, y: r.y - r.h + (j * 2 + 1) * r.h / m, w: r.w / n, d: r.h / m, h: 0, tall, solid: true}, k = cellKey(b.x, b.y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); } };
  const masts = [-1, 1].flatMap(s => [-1, 1].map(e => ({x: DOME.x + s * 372, y: DOME.y + e * 214}))), lot = {x: DOME.x, y: 6772, w: 330, h: 66, rows: 1, keep: true, place: dome}, lot2 = {x: 9130, y: 5604, w: 290, h: 92, rows: 2, keep: true, place: frost};
  const yards = [{x: DOME.x, y: 6442, w: 384, h: 262}, {x: nb.x, y: 1360, w: 450, h: 280}, {x: FROST.x, y: 5200, w: 366, h: 290}], clearing = [...yards, ...[lot, lot2].map(l => ({x: l.x, y: l.y, w: l.w + 14, h: l.h + 14}))];
  seedCity(1993); // the year the Alamodome opened
  for (let i = LOTS.length - 1; i >= 0; i--) if (LOTS[i].place === dome || LOTS[i].place === frost) { for (let j = lotCars.length - 1; j >= 0; j--) if (Math.abs(lotCars[j].x - LOTS[i].x) < LOTS[i].w && Math.abs(lotCars[j].y - LOTS[i].y) < LOTS[i].h) lotCars.splice(j, 1); LOTS.splice(i, 1); }
  for (let i = buildings.length - 1; i >= 0; i--) { const b = buildings[i]; if (!clearing.some(r => over(r, b))) continue; buildings.splice(i, 1); const c = cells.get(cellKey(b.x, b.y)); if (c?.includes(b)) c.splice(c.indexOf(b), 1); }
  dome.x = DOME.x; for (const l of [lot, lot2]) { l.way = driveway(l); addLot(l, .6); } solid(DOME, 190); solid(FROST, 170); for (const m of masts) solid({x: m.x, y: m.y, w: 9, h: 9}, 300); solid(STANDS, 60);
  for (const r of yards) YARDS.push({x0: r.x - r.w, y0: r.y - r.h, x1: r.x + r.w, y1: r.y + r.h}); WINGS.push({x: DOME.x, y: DOME.y, w: DOME.w, d: DOME.h, color: '#e9e2d2'}, {x: FROST.x, y: FROST.y, w: FROST.w, d: FROST.h, color: '#cdbb98'}, {x: STANDS.x, y: STANDS.y, w: STANDS.w, d: STANDS.h, color: '#c3bdb1'}); Math.random = chance;
  const cover = t => { for (const r of clearing) t.fillRect(r.x - r.w, r.y - r.h, r.w * 2, r.h * 2); arenas.cover(t); }; // no wild grass here
  // Paint for a whole field, as [colour, boxes, layer]. A box is x0, y0, x1, y1 in yards from the middle
  const lines = () => { const across = (x, w = .16) => [x - w, -26.67, x + w, 26.67]; return [['#ffffff', [[-60.6, -27.3, 60.6, -26.67], [-60.6, 26.67, 60.6, 27.3], [-60.6, -27.3, -60, 27.3], [60, -27.3, 60.6, 27.3], ...Array.from({length: 21}, (_, i) => across(i * 5 - 50)), ...Array.from({length: 99}, (_, i) => [-26.2, -8.8, 8, 25.4].map(y => [i - 49.08, y, i - 48.92, y + .8])).flat()], 30]]; };
  const turf = (a, b, ends) => [[a, Array.from({length: 5}, (_, i) => [i * 20 - 50, -26.67, i * 20 - 40, 26.67]), 1], [b, Array.from({length: 5}, (_, i) => [i * 20 - 40, -26.67, i * 20 - 30, 26.67]), 1], [ends, [[-60, -26.67, -50, 26.67], [50, -26.67, 60, 26.67]], 2], ...lines()];

  // ---------- Where you are ----------
  let F = null, ball = null, game = null, vote = false, stop = false, mySeat = -1, tv = false, charge = -1, was = false, grab = -9, pal = null, late = 0, loud = 0, shown = 0, heard = -1, ended = new Set(), told = {}, overAt = 0, zone6 = true, eye = {x: 0, y: 0}, flash = 0, rang = 0, bounce = 0, streak = 0, result = null;
  const at = () => inside || me, body = m => F.hall ? m.in : m, off = f => ({x: (at().x - f.x) / f.yd, y: (at().y - f.y) / f.yd});
  const here = () => { if (inside) return halls.find(f => f.key === inside.kind) || null; if (!me.foot || me.boat || me.swim || me.hidden || race || air?.busy()) return null; return yards9.find(f => Math.abs(me.x - f.x) < f.wide && me.y > f.y - f.up && me.y < f.y + f.down) || null; };
  const mates = () => !F || !net?.on() ? [] : net.all().filter(m => !m.fb?.q && (F.hall ? m.in : m.foot && !m.where && m.fb?.f === F.key)), playing = () => !!game, passing = () => game?.you >= 0 ? game : null, seated = () => cozy?.state()?.kind === 'stands', rowdy = () => campus.busy() || boss?.busy() || street?.busy() || runover?.busy();
  const crowdNoise = n => { loud = Math.max(loud, n); if (!au) return; const t = au.ctx.currentTime; hiss(au.fx, t, .07 * n, 1 + n * .7, 'bandpass', 1100); hiss(au.fx, t + .2, .05 * n, 1 + n * .7, 'bandpass', 1900); }, whistle = () => au && note(au.fx, au.ctx.currentTime, 2300, .05, .3, 'square', .01), thump = () => au && hiss(au.fx, au.ctx.currentTime, .25, .1, 'lowpass', 500);

  // ---------- The ball. Whoever touched it last says where it is, and everyone else works out the same flight ----------
  const fresh = (n = 0) => F.court ? null : ({n, kind: 'rest', by: '', x: F.x, y: F.y, h: 4 * F.k, vx: 0, vy: 0, vh: 0, t: 0, calm: true}), mine = () => ball?.kind === 'held' && ball.by === 'me', G = () => 10.7 * F.yd;
  const put = o => { ball = {vx: 0, vy: 0, vh: 0, t: 0, ...o, n: ball.n + 1}; };
  const handOf = p => ({x: p.x + (Math.cos(p.a) * 7 - Math.sin(p.a) * 5) * F.k, y: p.y + (Math.sin(p.a) * 7 + Math.cos(p.a) * 5) * F.k, h: 26 * F.k + (p.hop || 0) * F.k}), self = () => ({x: at().x, y: at().y, a: me.a, hop: me.hop}), holder = () => ball.by === 'me' ? self() : ball.by === 'pal' ? pal : mates().find(m => m.id === ball.by) && body(mates().find(m => m.id === ball.by));
  function take() { me.gun = false; me.fight = null; me.act = 'carry'; charge = -1; put({kind: 'held', by: 'me', x: at().x, y: at().y, h: 0}); zone6 = Math.abs(off(F).x) > 50; tip('hold', 'You have the ball', 'Press E to pass to a friend. Hold Space, or the Throw button, to throw it deep.'); }
  function drop() { if (me.act === 'carry') me.act = null; charge = -1; }
  const flight = d => .4 + d / F.yd / 30, reach = () => (8 + 52 * clamp(charge - .15, 0, 1)) * F.yd; // how long a throw takes, and how far you are winding up to throw
  const partners = () => [...mates().map(body), ...(pal ? [pal] : [])].filter(Boolean);
  function pass(from, x, y, by) { const d = Math.max(20, Math.hypot(x - from.x, y - from.y)), T = flight(d), h = 34 * F.k; put({kind: 'air', by, x: from.x, y: from.y, h, vx: (x - from.x) / T, vy: (y - from.y) / T, vh: (22 * F.k - h) / T + G() * T / 2, T, tx: x, ty: y}); thump(); }
  const ahead = (p, from) => { let x = p.x, y = p.y; const v = p.go || {x: 0, y: 0}; for (let i = 0; i < 3; i++) { const T = flight(Math.hypot(x - from.x, y - from.y)); x = p.x + v.x * T; y = p.y + v.y * T; } return {x: clamp(x, F.x - 60 * F.yd, F.x + 60 * F.yd), y: clamp(y, F.y - 28 * F.yd, F.y + 28 * F.yd)}; };
  function target() { // the friend closest to where you are looking
    const p = at(); return partners().map(q => ({q, d: dist(q, p), off: Math.abs(angle(Math.atan2(q.y - p.y, q.x - p.x) - me.a))})).filter(o => o.d > 24 * F.k && o.off < 1.2).sort((a, b) => a.off + a.d / 3e3 - b.off - b.d / 3e3)[0]?.q || null; }
  function toss(deep) { // quick passes lead your friend. A deep one goes as far as you wound up
    const p = self(), who = !deep && target(), to = who ? ahead(who, p) : {x: p.x + Math.cos(me.a) * (deep || 16 * F.yd), y: p.y + Math.sin(me.a) * (deep || 16 * F.yd)}; if (who) me.a = Math.atan2(to.y - p.y, to.x - p.x); pass(p, to.x, to.y, 'me'); me.act = 'throw'; me.actAt = clock; flash = clock; charge = -1; }
  function fly(b, dt) { // the same arithmetic for everyone, so the ball lands in the same place
    b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.h += b.vh * dt - G() * dt * dt / 2; b.vh -= G() * dt; const low = 4 * F.k; if (b.h < low) { b.h = low; if (Math.abs(b.vh) < 30) { b.kind = 'rest'; b.vx = b.vy = b.vh = 0; } else { if (!b.hit) thump(); b.hit = true; b.vh = Math.abs(b.vh) * .42; b.vx *= .55; b.vy *= .55; } }
    if (F.hall) { const q = {x: b.x, y: b.y}; bound(q, true); if (q.x !== b.x || q.y !== b.y) { b.x = q.x; b.y = q.y; b.vx *= -.3; b.vy *= -.3; } } else if (Math.abs(b.x - F.x) > 66 * F.yd || Math.abs(b.y - F.y) > 34 * F.yd) { b.x = clamp(b.x, F.x - 66 * F.yd, F.x + 66 * F.yd); b.y = clamp(b.y, F.y - 34 * F.yd, F.y + 34 * F.yd); b.vx = b.vy = 0; } }
  function caught() { const deep = Math.hypot(ball.x - (ball.sx ?? ball.x), ball.y - (ball.sy ?? ball.y)) / F.yd, from = ball.by; take(); if (from === 'me') return; crowdNoise(deep > 25 ? 2 : 1); chime([659, 880]); const who = from === 'pal' ? 'your practice partner' : mates().find(m => m.id === from)?.name; say('Caught it!', who ? `A ${Math.max(1, Math.round(deep))} yard pass from ${who}.` : '', 2); }
  function handle(dt) { // once a frame while nobody is watching a game
    const p = at(), down = !!(keys.drift || mouse.down), free = !rowdy() && !cozy?.busy() && !me.gun && !me.fight;
    if (ball.sx === undefined && ball.kind === 'air') { ball.sx = ball.x; ball.sy = ball.y; }
    if (ball.kind === 'air') fly(ball, dt); if (ball.kind === 'held') { const h = holder(); if (!h || (mine() && (cozy?.busy() || rowdy()))) { if (mine()) drop(); ball = {...fresh(ball.n), n: ball.n + (mine() ? 1 : 0)}; } else Object.assign(ball, handOf(h)); }
    if (mine()) { if (me.gun) me.gun = false; if (me.act !== 'carry') me.act = 'carry'; if (down) charge = charge < 0 ? was ? -1 : 0 : charge + dt; else if (charge >= 0) toss(charge > .22 ? reach() : 0); }
    else { charge = -1; const near = Math.hypot(ball.x - p.x, ball.y - p.y), open = clock - grab < .4; if (free && ball.kind === 'air' && !(ball.by === 'me' && ball.t < .7) && near < (open ? 44 : 25) * F.k && ball.h < 50 * F.k + (me.hop || 0) * F.k) caught(); else if (free && ball.kind === 'rest' && !ball.calm && near < 16 * F.k) take(); }
    if (me.act === 'throw' && clock - flash > .5 && flash) { me.act = null; flash = 0; }
    if (mine()) { const o = off(F), scored = Math.abs(o.x) > 50 && Math.abs(o.x) < 61 && Math.abs(o.y) < 27; if (scored && !zone6) { say('Touchdown!', 'Take it back out and go again.', 3); crowdNoise(3); chime([523, 659, 784, 1047]); } if (scored) zone6 = true; else if (Math.abs(o.x) < 45) zone6 = false; }
    was = down; practice(dt);
  }

  // ---------- A practice partner, for when no friends are around ----------
  function practice(dt) {
    const want = !mates().length && ball && !(ball.kind === 'rest' && ball.calm) && !rowdy() && !cozy?.busy(), p = at(); if (!want) { if (pal) { if (ball.by === 'pal') ball = fresh(ball.n + 1); dismiss(); } return; }
    if (!pal) { const a = me.a; pal = {x: p.x + Math.cos(a) * 14 * F.yd, y: p.y + Math.sin(a) * 14 * F.yd, a: a + Math.PI, step: 0, shirt: F.teams[0][1], pants: F.teams[0][2], skin: SKIN[2], hair: HAIR[0], cut: 'fade', style: 'tee', act: null, practice: true, go: {x: 0, y: 0}, wait: 0}; if (inside) inside.people.push(pal); tip('pal', 'A practice partner jogs out', 'They run routes and throw the ball back. With friends here, you pass to them instead.'); }
    const top = 13 * F.yd, o = {x: pal.x, y: pal.y}; let to = null;
    if (ball.kind === 'air' && ball.by !== 'pal') { to = {x: ball.tx ?? ball.x, y: ball.ty ?? ball.y}; if (ball.hit) to = ball; if (Math.hypot(ball.x - pal.x, ball.y - pal.y) < 25 * F.k && ball.h < 50 * F.k && ball.t > .3) { put({kind: 'held', by: 'pal', x: pal.x, y: pal.y, h: 0}); pal.wait = 1; pal.act = 'carry'; if (!ball.hit) crowdNoise(1); } }
    else if (ball.kind === 'rest') to = ball; else if (ball.by === 'pal' && ball.kind === 'held') { pal.wait -= dt; pal.a += angle(Math.atan2(p.y - pal.y, p.x - pal.x) - pal.a) * Math.min(1, 8 * dt); if (pal.wait < 0) { const q = ahead({x: p.x, y: p.y, go: speed.me}, pal); pass(pal, q.x, q.y, 'pal'); pal.act = 'throw'; pal.actAt = clock; pal.wait = 1; } }
    else if (mine()) { const a = me.a + Math.sin(clock * .7) * .35, d = (17 + 5 * Math.sin(clock * .43)) * F.yd; to = {x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d}; }
    if (ball.kind === 'rest' && Math.hypot(ball.x - pal.x, ball.y - pal.y) < 20 * F.k) { put({kind: 'held', by: 'pal', x: pal.x, y: pal.y, h: 0}); pal.wait = 1; pal.act = 'carry'; }
    if (pal.act === 'throw' && clock - pal.actAt > .5) pal.act = null; if (to) { const x = clamp(to.x, F.x - 59 * F.yd, F.x + 59 * F.yd) - pal.x, y = clamp(to.y, F.y - 26 * F.yd, F.y + 26 * F.yd) - pal.y, d = Math.hypot(x, y); if (d > 6) { const v = Math.min(top, d * 5) * dt; pal.x += x / d * v; pal.y += y / d * v; pal.step += v / (14 * F.k); pal.a += angle((d > 40 ? Math.atan2(y, x) : Math.atan2(p.y - pal.y, p.x - pal.x)) - pal.a) * Math.min(1, 9 * dt); } }
    if (dt) pal.go = {x: (pal.x - o.x) / dt, y: (pal.y - o.y) / dt};
  }
  function dismiss() { if (!pal) return; const list = inside?.people, i = list ? list.indexOf(pal) : -1; if (i >= 0) list.splice(i, 1); pal = null; }
  const speed = {me: {x: 0, y: 0}}, trail = new Map(); // how fast everyone is running, so passes can lead them
  function pacing(dt) { if (!dt) return; const seen = (key, p) => { let t = trail.get(key); if (!t) trail.set(key, t = {x: p.x, y: p.y, v: {x: 0, y: 0}}); const k = Math.min(1, 9 * dt), u = (p.x - t.x) / dt, v = (p.y - t.y) / dt; if (Math.hypot(u, v) < 700) { t.v.x += (u - t.v.x) * k; t.v.y += (v - t.v.y) * k; } t.x = p.x; t.y = p.y; return t.v; }; speed.me = seen('me', at()); for (const m of mates()) { const b = body(m); if (b) b.go = seen(m.id, b); } }

  // ---------- Watching a game: everyone in the stadium has to say yes ----------
  const all = () => mates().length + 1, ready = () => mates().filter(m => m.fb?.v).length + (vote ? 1 : 0), lead = () => mates().every(m => net.id() < m.id);
  const tip = (key, name, text) => { if (told[key]) return; told[key] = true; say(name, controls?.words(text) ?? text, 6); };
  function kickoff(seed, steps, sit, you = -1, opt) { drop(); dismiss(); ball = fresh((ball?.n || 0) + 1); if (F.court) if (!own) F.teams = [F.home, F.rivals[seed % F.rivals.length]]; game = F.sim.create(seed, F.teams.map(t => t[0]), you, opt); if (you >= 0) versus.tape(game, {seed, you, opt, field: F, teams: F.teams}); late = 0; heard = -1; overAt = rang = 0; result = null; vote = stop = false; for (let i = 0; i < Math.min(steps, 30000); i++) game.step(); eye = {x: F.x + game.ball.x * F.yd, y: F.y + game.ball.y * F.yd}; if (sit) sitDown(true); if (you >= 0) player().start(); else say(`${F.teams[0][0]} vs ${F.teams[1][0]}`, controls?.words('Everyone is in their seat. Press X to change the view and E to cheer.') ?? '', 5); crowdNoise(2); whistle(); }
  // A game or a drill that the story asks for: {teams: two of them, yours first, opt: for gridiron.create, title and text: what the bar says, done: gets {over, won, score, stats}}. False when you cannot play here
  const player = (f = F) => f.court ? hoops : quarterback; // whoever has the buttons, the play and the camera while you are in a game
  let own = null; function stage(o) {
    if (!canPlay(o.court)) return false; if (cozy?.busy()) cozy.clear(); if (me.act === 'throw') me.act = null; flash = 0; vote = false; own = {...o, field: F, was: F.teams}; if (o.teams) F.teams = o.teams;
    kickoff(o.seed || 1 + Math.floor(Math.random() * 1e9), 0, true, o.you || 0, o.opt); if (o.title) game.title = o.title; if (o.text) game.text = o.text; return true;
  }
  function settle(g) { if (!own) return; const o = own; own = null; o.field.teams = o.was; o.done?.({over: g.over, won: g.score[o.you || 0] > g.score[1 - (o.you || 0)], score: o.you ? [g.score[1], g.score[0]] : [...g.score], stats: o.see ? null : player(o.field).stats()}); }
  function spectate(o) { // a friend's game, from the stands. o: {teams, sim: the game itself, done}. versus.js brings what your friend presses
    if (!F || passing() || !me.foot || rowdy()) return false; if (game) finish(true); if (cozy?.busy()) cozy.clear(); drop(); dismiss(); me.act = null; vote = stop = false; own = {see: true, done: o.done, field: F, was: F.teams}; F.teams = o.teams; game = o.sim; ball = fresh((ball?.n || 0) + 1); late = 0; heard = -1; overAt = rang = 0; tv = true; eye = {x: F.x + game.ball.x * F.yd, y: F.y + game.ball.y * F.yd}; sitDown(); return true; }
  function sitDown(start) { // side by side: your place in line decides your seat
    const taken = new Set((game?.link ? net.all().filter(m => m.fb?.f === F.key) : mates()).map(m => m.fb?.s).filter(s => s >= 0)); let i = start ? [net?.id() || '', ...mates().map(m => m.id)].sort().indexOf(net?.id() || '') : 0; if (!start) while (taken.has(i)) i++; mySeat = i % 16; const s = seat(F, mySeat), p = at(), edge = F.y - (F.edge[1] + .7) * F.yd; if (cozy.busy()) cozy.clear(); me.gun = false; me.fight = null; if (Math.abs(p.y - F.y) < (F.edge[1] + .2) * F.yd && Math.abs(p.x - F.x) < (F.edge[0] + .5) * F.yd) p.y = edge; cozy.settle({kind: 'stands', mode: 'sit', out: !F.hall, x: s.x, y: s.y, a: Math.PI / 2, top: s.top}); }
  function finish(quiet) { if (!game) return; const solo = passing() || game.link, was = game; if (!solo) ended.add(game.seed); if (!quiet && !own) say(game.over ? `Final: ${game.title()}` : 'The game is over', solo ? player().line() : game.over ? game.note + '.' : 'Everyone voted to stop.', solo ? 9 : 6); game = null; stop = vote = false; tv = false; ball = fresh((ball?.n || 0) + 1); if (solo && cozy?.busy()) cozy.leave(); settle(was); }
  function watch(dt) {
    if (passing()) { if (!seated()) return finish(true); if (game.link.live) dt = game.link.time(); if (player().advance(dt)) heard = game.cheer; return follow(dt); }
    if (game?.link) { dt = game.link.time(); game.link.play(dt); return follow(dt); }
    const pals = mates(), theirs = pals.filter(m => m.fb?.g && !ended.has(m.fb.g[0])).sort((a, b) => a.id < b.id ? -1 : 1)[0];
    if (!game) { if (theirs) kickoff(theirs.fb.g[0], theirs.fb.g[1] * 60, vote); else if (vote && ready() === all() && lead()) kickoff(1 + Math.floor(Math.random() * 1e9), 0, true); return; }
    if (theirs && theirs.fb.g[0] !== game.seed && theirs.id < net.id()) return kickoff(theirs.fb.g[0], theirs.fb.g[1] * 60, seated());
    if (pals.some(m => m.fb?.z === game.seed) || (stop && pals.every(m => m.fb?.e))) return finish();
    late += dt; let due = Math.floor(late / F.sim.STEP); late -= due * F.sim.STEP; if (theirs && theirs.id < net.id()) { const gap = theirs.fb.g[1] * 60 - Math.round(game.t * 30); if (gap > 75) due += gap; else if (gap < -150) due = 0; } for (let i = 0; i < due; i++) game.step(); follow(dt);
  }
  function follow(dt) { // the noise, where the camera looks, and staying off the field
    if (game.cheer !== heard) { heard = game.cheer; if (game.loud) crowdNoise(game.loud); } if (F.court) courtside(dt); else if (game.phase !== shown) { if (game.phase === 'dead') whistle(); if (game.phase === 'play' && /kickoff|punt|fg|xp/.test(game.kind)) thump(); shown = game.phase; }
    const x = F.x + game.ball.x * F.yd, y = F.y + game.ball.y * F.yd, q = 1 - Math.exp(-2.6 * dt); eye.x += (x - eye.x) * q; eye.y += (y - eye.y) * q; if (game.over && (overAt += dt) > (own ? game.drill ? .3 : 3.5 : 10)) return finish();
    if (!cozy?.busy()) { mySeat = -1; const p = at(), u = p.x - F.x, v = p.y - F.y, a = F.edge[0] * F.yd - Math.abs(u), b = F.edge[1] * F.yd - Math.abs(v); if (a > 0 && b > 0) { if (a < b) p.x += Math.sign(u) * a; else p.y += (Math.sign(v) || 1) * b; me.vx = me.vy = 0; tip('off', `Stay off the ${F.court ? 'court' : 'field'}`, 'Watch from the sideline, or press E to go back to your seat.'); } }
  }

  // The court makes its own noises: the net, the rim, the whistle, the buzzer and the ball on the floor
  function courtside(dt) {
    if (!au) return; const {n, kind} = game.sound, t = au.ctx.currentTime; if (n !== rang) { if (n > rang) { if (kind === 'swish') hiss(au.fx, t, .16, .22, 'highpass', 2600); if (kind === 'dunk') { thump(); note(au.fx, t, 190, .1, .3, 'triangle', .004); } if (kind === 'clang') { note(au.fx, t, 410, .07, .22, 'triangle', .003); note(au.fx, t, 655, .04, .16, 'triangle', .003); } if (kind === 'whistle') whistle(); if (kind === 'buzzer') note(au.fx, t, 220, .09, 1.1, 'sawtooth', .01); if (kind === 'squeak') hiss(au.fx, t, .05, .07, 'bandpass', 3400); if (kind === 'thump') thump(); } rang = n; }
    if (!game.dribbling()) return; const was = bounce; bounce = game.t * 1.9 % 1; if (bounce < was) hiss(au.fx, t, .09, .06, 'lowpass', 320);
  }
  function shootaround() { // no game on: shoot at the nearest hoop. The closer you are, the more go in
    const p = at(), s = Math.sign(p.x - F.x) || 1, hx = F.x + s * F.sim.RIM * F.yd, far = Math.hypot(p.x - hx, p.y - F.y) / F.yd, hit = Math.random() < clamp(.86 - far * .017, .08, .86); me.a = Math.atan2(F.y - p.y, hx - p.x); me.act = 'throw'; me.actAt = clock; flash = clock; inside.toss = {t: clock, x: p.x, y: p.y, hit, hx, hy: F.y, high: 10 * F.yd, secs: clamp(.7 + far * .02, .8, 1.5)}; streak = hit ? streak + 1 : 0; const three = far > 23.75, n = streak; result = {at: clock + inside.toss.secs, text: hit ? three ? 'Three!' : 'Swish!' : 'Off the rim', more: hit ? n > 1 ? `${n} in a row.` : 'Nothing but net.' : 'Try again.', hit};
  }

  // ---------- Every frame ----------
  function leave() { drop(); dismiss(); trail.clear(); if (me.act === 'throw') me.act = null; const was = game; F = ball = game = null; if (was) settle(was); vote = stop = tv = false; mySeat = -1; flash = streak = 0; result = null; }
  function tick(dt) {
    loud = Math.max(0, loud - dt); const f = here(); if (f !== F) { if (F) leave(); F = f; if (F) { ball = fresh(); ended = new Set(); tip('field' + F.key, F.name, F.court ? 'Press X to play a game or watch one, or walk onto the court and shoot around.' : 'Pick up the football at midfield to play catch, or press Q to play a whole game as the quarterback.'); } } if (!F) return;
    pacing(dt); if (!dt && !game?.link?.live) return; watch(dt); if (F && !game) { if (!cozy?.busy()) mySeat = -1; if (ball) handle(dt); else if (result && clock > result.at) { say(result.text, result.more, 2); if (result.hit) { crowdNoise(.6); if (au) hiss(au.fx, au.ctx.currentTime, .16, .22, 'highpass', 2600); } result = null; } if (F.court && me.act === 'throw' && clock - flash > .5) { me.act = null; flash = 0; } }
    if (!F.hall && ball?.kind === 'held') { const m = mates().find(m => m.id === ball.by); if (m && !m.act && !game) m.act = 'carry'; }
  }
  // What friends hear about: which field, your vote, your seat, the game and the ball. Everything that arrives is checked before use
  const num = (v, lo, hi) => Number.isFinite(v) ? clamp(v, lo, hi) : 0, R = v => Math.round(v * 10) / 10;
  function write() {
    if (!F) return undefined; const o = {f: F.key}; if (passing() || game?.link) { if (mySeat >= 0) o.s = mySeat; o.q = 1; return o; } if (vote) o.v = 1; if (stop) o.e = 1; if (mySeat >= 0 && seated()) o.s = mySeat; if (game) o.g = [game.seed, Math.floor(game.t / 2)]; const last = [...ended].at(-1); if (last) o.z = last;
    if (!game && ball?.n && ball.by !== 'pal') { const by = ball.by === 'me' ? net.id() : ball.by, b = ball; o.b = b.kind === 'held' ? [b.n, 'held', by] : b.start || (b.start = [b.n, b.kind, by, ...[b.x, b.y, b.h, b.vx, b.vy, b.vh].map(R)]); } return o;
  }
  function read(m, v) {
    if (!v || typeof v !== 'object' || !fields.some(f => f.key === v.f)) { m.fb = null; return; } const o = m.fb = {f: v.f, q: v.q === 1, v: v.v === 1, e: v.e === 1, s: Number.isInteger(v.s) && v.s >= 0 && v.s < 16 ? v.s : -1, z: Number.isFinite(v.z) ? v.z : 0, g: Array.isArray(v.g) && Number.isInteger(v.g[0]) && v.g[0] > 0 && Number.isFinite(v.g[1]) ? [v.g[0], Math.floor(num(v.g[1], 0, 900))] : null};
    const f = fields.find(q => q.key === o.f); if (!f.hall && o.s >= 0 && !m.boat) { m.sit = 1; m.lift = (seat(f, o.s).top - 8.1) * .8; m.fbSat = true; } else if (m.fbSat) { m.fbSat = false; if (!m.boat) m.sit = m.lift = 0; }
    if (!F || f !== F || game || !ball || !Array.isArray(v.b)) return; const [n, kind, by, x, y, h, vx, vy, vh] = v.b; if (!Number.isInteger(n) || n < 0 || n > 1e6 || !['held', 'air', 'rest'].includes(kind)) return; const who = by === net.id() ? 'me' : by && net.all().some(q => q.id === by) ? by : '', had = ball.by === 'me' ? net.id() : ball.by; if (n < ball.n || n === ball.n && !(who && who !== 'me' && by < had)) return; // two people grabbed it at once: the lower id keeps it
    if (kind === 'held') { if (who !== m.id) return; if (mine()) drop(); ball = {n, kind, by: m.id, x: m.x, y: m.y, h: 0, t: 0}; return; } if (mine()) drop();
    ball = {n, kind, by: who, calm: !who, x: num(x, f.x - 90 * f.yd, f.x + 90 * f.yd), y: num(y, f.y - 60 * f.yd, f.y + 60 * f.yd), h: num(h, 0, 900), vx: num(vx, -2500, 2500), vy: num(vy, -2500, 2500), vh: num(vh, -2500, 2500), t: 0}; if (kind === 'air') { const b = ball, T = (b.vh + Math.sqrt(b.vh * b.vh + 2 * G() * Math.max(0, b.h - 22 * f.k))) / G(); b.tx = b.x + b.vx * T; b.ty = b.y + b.vy * T; }
  }

  // ---------- The buttons ----------
  function action() { // E
    if (passing()) return player().action();
    if (!F || !me.foot || rowdy() || cozy?.busy()) return null; if (game) return Math.abs(off(F).y) < 40 || F.hall ? roomNear() ? null : {label: 'Take your seat', run: () => sitDown()} : null; if (F.court) return !result && !me.gun && Math.abs(off(F).x) < 47 && Math.abs(off(F).y) < 25 ? {label: 'Shoot', run: shootaround} : null; if (!ball) return null; if (mine()) return {label: 'Pass', run: () => toss(0)};
    const d = Math.hypot(ball.x - at().x, ball.y - at().y); if (ball.kind === 'air' && ball.by !== 'me' && Math.hypot((ball.tx ?? ball.x) - at().x, (ball.ty ?? ball.y) - at().y) < 130 * F.k) return {label: 'Catch!', run: () => { grab = clock; }}; if (ball.kind === 'rest' && d < 40 * F.k) return {label: 'Pick up the ball', run: take}; return null;
  }
  const roomNear = () => inside && roomThing();
  function alt() { // X
    if (passing()) return player().alt(); if (!F || !me.foot || rowdy() || me.gun) return null; if (game?.link && !seated()) return {label: 'Stop watching', run: () => finish(true)}; if (game) return seated() ? {label: tv ? 'Seat view' : 'TV view', run: () => { tv = !tv; }} : F.court ? {label: stop ? 'Keep watching' : 'End the game', run: () => { stop = !stop; }} : {label: 'Play or watch', run: () => choose({disc: '#fff', name: stop ? 'Keep watching' : 'End the game', info: all() > 1 ? 'It ends when everyone agrees' : 'Stop the game you are watching', button: stop ? 'Keep' : 'End', run: () => { closeMenu(); stop = !stop; }})};
    if (cozy?.busy()) return null; if (F.court && !vote) return {label: 'Play or watch', run: () => hoops.choose({disc: '#fff', name: 'Watch a game', info: ready() ? `${ready()} of ${all()} ready` : 'Take a seat and see the whole game', button: 'Watch', run: () => { closeMenu(); ask(); }})}; return vote ? {label: 'Not now', run: ask} : {label: 'Play or watch', run: () => choose({disc: '#fff', name: 'Watch a game', info: ready() ? `${ready()} of ${all()} ready` : 'Take a seat and see the whole game', button: 'Watch', run: () => { closeMenu(); ask(); }})};
  }
  function choose(other) { openMenu(F.name, `${F.teams[0][0]} vs ${F.teams[1][0]}`, [quarterbackRow(), ...versus.rows('football'), other]); $('rows').querySelector('button').focus({preventScroll: true}); } // Enter, or A, plays right away
  const canPlay = (court = false) => !!F && !!F.court === court && !passing() && !game?.link && me.foot && !rowdy() && (!cozy?.busy() || !!game && seated());
  function ask() { vote = !vote; if (vote && all() > 1) say('You are ready to watch', `The game starts when everyone in the ${F.court ? 'arena' : 'stadium'} is ready.`, 4); }
  const quarterbackRow = () => ({disc: '#ffd23f', name: 'Play quarterback', info: 'Call the plays, throw and run. You against the computer', button: 'Play', run: () => { closeMenu(); playQuarterback(); }});
  function playQuarterback() { // on whichever field you are standing. False when you cannot right now
    if (!canPlay()) return false; if (stars()) { say('Not now', 'Lose the police first.'); return false; } if (cozy?.busy()) cozy.clear(); if (me.act === 'throw') me.act = null; flash = 0; vote = false; kickoff(1 + Math.floor(Math.random() * 1e9), 0, true, 0); return true;
  }
  function panel() { // the bar at the top of the screen
    if (!F || F.court && passing()) return null; if (game) return {title: game.title(), text: game.text() + (stop && all() > 1 ? ' Waiting for everyone to end the game.' : '')}; const n = ready(), no = mates().filter(m => !m.fb?.v).map(m => m.name); if (n && all() > 1) return {title: `Watch a ${F.sport} game?`, text: `${n} of ${all()} ready. ${vote ? `Waiting for ${no.slice(0, 3).join(', ')}` : 'Press X to join in'}`};
    if (charge > .22) return {title: `Deep throw, ${Math.round(reach() / F.yd)} yards`, text: 'Let go to throw', at: clamp(charge - .15, 0, 1), lo: 0, hi: 0}; return null;
  }
  function bound(q, loose) { // the walls around a stadium floor, and the tunnel out
    const {arena} = inside.room, {cx, cy, hx, hy, round, gate, h} = arena.hall, pad = loose ? 6 : 18, u = q.x - cx, v = q.y - cy; if (!loose && Math.abs(u) < gate - 4 && v > hy - pad - 2) { q.x = clamp(q.x, cx - gate + 16, cx + gate - 16); q.y = Math.min(q.y, h - 6); return; } if (v > hy + 6 && !loose) { q.x = clamp(q.x, cx - gate + 16, cx + gate - 16); q.y = Math.min(q.y, h - 6); return; }
    for (const [x0, y0, x1, y1] of arena.blocks || []) if (u > x0 - pad && u < x1 + pad && v > y0 - pad && v < y1 + pad) { const w = u - x0 + pad, e = x1 + pad - u, n = v - y0 + pad, s = y1 + pad - v, m = Math.min(w, e, n, s); if (loose) break; if (m === w) q.x -= w; else if (m === e) q.x += e; else if (m === n) q.y -= n; else q.y += s; }
    const a = Math.abs(u) - (hx - round), b = Math.abs(v) - (hy - round), r = round - pad; if (a > 0 && b > 0) { const d = Math.hypot(a, b); if (d > r) { q.x = cx + Math.sign(u) * (hx - round + a / d * r); q.y = cy + Math.sign(v) * (hy - round + b / d * r); } } else { q.x = clamp(q.x, cx - hx + pad, cx + hx - pad); q.y = clamp(q.y, cy - hy + pad, cy + hy - pad); }
  }
  function keep(eye, head) { const HALL = inside.room.arena.hall; // the camera behind you never backs into the stands. It comes closer and rises a little instead
    const clear = k => { const q = {x: head.x + (eye.x - head.x) * k, y: head.z + (eye.z - head.z) * k}, u = Math.abs(q.x - HALL.cx), v = q.y - HALL.cy; if (u < HALL.gate - 5 && v > HALL.hy - 40) return true; const x = q.x, y = q.y; bound(q, true); return Math.abs(q.x - x) + Math.abs(q.y - y) < .5; }; if (clear(1)) return; let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const k = (lo + hi) / 2; if (clear(k)) lo = k; else hi = k; } eye.x = head.x + (eye.x - head.x) * lo; eye.z = head.z + (eye.z - head.z) * lo; eye.y += (1 - lo) * 22;
  }
  function cam(tall) { // from your seat, or from the TV camera above the sideline: [eye x, height, y, look x, height, y]
    if (!game || !F) return null; if (passing()) return player().cam(tall); const far = tall ? 1.35 : 1, {yd, k} = F; if (tv && F.court) { const x = F.x + (eye.x - F.x) * .72; return [x, F.tv[0] * far, F.y - F.tv[1] * far, x, 20, F.y + 10 + (eye.y - F.y) * .25]; } if (tv) return [eye.x, 25 * yd * far, F.y - 37 * yd * far, eye.x, 0, eye.y * .8 + F.y * .2]; const s = seat(F, Math.max(0, mySeat)); const back = F === nb || F.stand ? 48 : 84; return [s.x + 26 * k, s.top + (back - 14) * k * far, s.y - back * k * far, s.x + (eye.x - s.x) * .6, 8, F.y + (eye.y - F.y) * .5 - (F.court ? 30 : 6 * yd)];
  }
  const yell = () => { me.act = 'up'; me.actAt = clock; crowdNoise(1.2); say(pick([`Go ${F.teams[0][0]}!`, 'Defense!', F.court === court ? 'Go Spurs Go!' : 'What a play!', 'Let’s go!']), '', 1.6); };

  // ---------- The rooms: one big field, with the concession stand and the trophies back in the tunnel, well away from the sideline ----------
  halls.forEach(f => { const {cx, cy, hy, w, h} = f.hall, room = ROOMS[f.key] ||= {}, shirt = f.teams[0][1]; if (f.court) return Object.assign(room, {name: f.name, w, h, arena: f, calm: true, floor: ['tile', '#5d6166', '#55595e'], people: [[cx + 60, cy + hy + 128, Math.PI, {shirt: '#2b2e34'}], [cx - 420, cy + hy - 98, -1.2, {shirt}], [cx + 455, cy + hy - 98, -1.8, {shirt: f.teams[0][2]}]], items: [['trophies', cx - 70, cy + hy + 70, 26, 150, 'learn'], ['counter', cx + 20, cy + hy + 78, 28, 100, 'snack']]}); Object.assign(room, {name: room.name || f.name, w, h, arena: f, calm: true, floor: ['tile', '#8b9096', '#82878d'], people: [[cx + 60, cy + hy + 128, Math.PI, {shirt}], [cx - 330, cy + hy - 60, -1.2, {shirt}], [cx + 420, cy - hy + 50, 1.6, {shirt}]], items: [['trophies', cx - 70, cy + hy + 70, 26, 150, 'learn'], ['counter', cx + 20, cy + hy + 78, 28, 100, 'snack']]}); });
  if (typeof net !== 'undefined') addEventListener('load', () => net?.channel('fb', {write, read}));
  return {HALL, ARENA, DOME, FROST, court, STANDS, FRONT, TEAMS, fields, halls, courts, ec, nb, masts, lot, seat, turf, cover, tick, action, alt, panel, bound, keep, cam, yell, field: () => F, ball: () => ball, game: () => game, passing, canPlay, playQuarterback, stage, spectate, quarterbackRow, stopPassing: () => finish(true), pal: () => pal, folks: () => pal && !inside ? [pal] : [], holding: () => mine(), busy: () => mine() || !!flash, winding: () => mine() && charge > .22 ? {x: at().x + Math.cos(me.a) * reach(), y: at().y + Math.sin(me.a) * reach()} : null, landing: () => ball?.kind === 'air' && !ball.hit && ball.tx ? {x: ball.tx, y: ball.ty} : null, target: () => mine() && charge < .22 ? target() : null, loud: () => loud, votes: () => [ready(), F ? all() : 0], quit: leave};
})();

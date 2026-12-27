'use strict';
// The big map: every place has its name, and clicking its dot or its name takes you there
atlas = (() => {
  const map = $('map'), SHORT = {store: '#d42a2a', weed: '#2f8f3a', cars: '#7b2fc0', home: '#0b7f8a', barber: '#2458c9', job: '#b35a00', diner: '#c1502e', garage: '#4a5f6c'};
  const places = [...LANDMARKS.map(l => ({name: l.name, x: l.x, y: l.y, at: l, rank: 0, color: '#3a1d4a'})), {name: 'East Central High', x: 13350, y: 8900, foot: {x: 13350, y: 8850}, rank: 0, color: '#8a5a00'},
    ...TOWNS.filter(t => t.x > SIZE).map(t => ({name: t.name, x: t.x, y: t.y, dot: true, rank: 0, color: '#54405c'})), ...(boats?.docks || []).map(d => ({name: d.name, x: d.foot.x, y: d.foot.y, foot: d.foot, dock: true, rank: 1, color: '#0f6f7a'})), ...SHOPS.map(p => ({name: p.name, x: p.x, y: p.y, at: p, shop: true, rank: p.half ? 1 : 2, color: p.dot || SHORT[p.type]}))].sort((a, b) => a.rank - b.rank);
  const spots9 = () => net ? [...net.places(), ...places] : places; // friends in multiplayer first
  let side = null, over = null, spots = []; // which part of the map you asked to see, the place under the pointer, and where each name was drawn
  const isBig = () => map.classList.contains('big'), VIEWS = {home: ['San Antonio', null], road: ['I-35', {x: 20700, y: -6400, s: 22000}], austin: ['Austin', {x: 42400, y: -2300, s: 11200}], dallas: ['Dallas', {x: 64100, y: -2300, s: 10400}], houston: ['Houston', {x: 55400, y: 11200, s: 10400}], harlingen: ['Harlingen', {x: 12800, y: 29300, s: 10400}], texas: ['Texas', {x: -500, y: -26500, s: 75000}]}, ORDER = Object.keys(VIEWS), shown = () => { if (side) return side; const n = nearCity(me), c = cityAt(me) || ((me.x > 43400 || me.y > SIZE) && dist(me, n) < 5500 && n); /* the airports are just outside */ return c ? c.name.toLowerCase() : me.y > SIZE + 100 ? 'texas' : me.x < SIZE + 100 ? 'home' : me.x < 42400 && me.y < 7600 ? 'road' : 'texas'; };
  const frame = () => isBig() ? VIEWS[shown()][1] : air?.frame();
  function toggle() { const big = map.classList.toggle('big'); side = null; over = null; map.width = map.height = big ? 1200 : 600; renderMap(); if (big && !save.mapped) { save.mapped = true; say('Pick a place', 'Click a dot or its name to go there. Click an empty part of the map to close it.', 6); } }

  // ---------- Names, placed so they never cover each other ----------
  const TABS = ORDER.map((k, i) => ({k, x: .02 + i % 4 * .2425, y: .885 + Math.floor(i / 4) * .055, w: .2325, h: .048})), BUTTON = {x: .02, y: .885, w: .96, h: .105}; // one button for each part of the map, as parts of the map
  function draw(c, B, u) {
    const inside = p => p.x > B.x && p.x < B.x + B.s && p.y > B.y && p.y < B.y + B.s, used = [{x: B.x + B.s * BUTTON.x, y: B.y + B.s * BUTTON.y, w: B.s * BUTTON.w, h: B.s * BUTTON.h}], clash = r => used.some(q => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y); spots = []; c.textAlign = 'center'; c.lineJoin = 'round';
    for (const p of places) if (p.dot && inside(p)) { c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 215 * u, 0, TAU); c.fill(); c.fillStyle = '#54405c'; c.beginPath(); c.arc(p.x, p.y, 165 * u, 0, TAU); c.fill(); }
    const write = (p, size, bold) => { const h = size * u; c.font = `700 ${h}px Barlow,sans-serif`; const w = c.measureText(p.name).width + 60 * u; let r = null; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [.75, 1], [-.75, 1], [.75, -1], [-.75, -1]]) { const q = {x: clamp(p.x + dx * (w / 2 + 230 * u) - w / 2, B.x + 60 * u, B.x + B.s - w - 60 * u), y: p.y + dy * (h / 2 + 235 * u) - h / 2, w, h}; if (q.y > B.y && q.y + h < B.y + B.s && (bold || !clash(q))) { r = q; break; } } if (!r) return; used.push(r); spots.push({...r, p}); if (bold) { c.fillStyle = '#3a1d4a'; c.beginPath(); c.roundRect(r.x - 50 * u, r.y - 45 * u, w + 100 * u, h + 110 * u, 90 * u); c.fill(); c.fillStyle = '#ffd23f'; } else { c.lineWidth = 95 * u; c.strokeStyle = '#fff'; c.strokeText(p.name, r.x + w / 2, r.y + h * .82); c.fillStyle = p.color; } c.fillText(p.name, r.x + w / 2, r.y + h * .82); };
    for (const p of spots9()) if (inside(p)) used.push({x: p.x - 150 * u, y: p.y - 150 * u, w: 300 * u, h: 300 * u}); // keep every dot clear
    for (const p of spots9()) if (inside(p) && p !== over) write(p, p.rank ? 300 : 370);
    if (over && inside(over)) { c.strokeStyle = '#ffd23f'; c.lineWidth = 90 * u; c.beginPath(); c.arc(over.x, over.y, 330 * u, 0, TAU); c.stroke(); write(over, 440, true); }
for (const t of TABS) { const x = B.x + B.s * t.x, y = B.y + B.s * t.y, w = B.s * t.w, h = B.s * t.h, on = t.k === shown(); c.fillStyle = on ? '#ffd23f' : '#d81e6a'; c.beginPath(); c.roundRect(x, y, w, h, h * .3); c.fill(); c.fillStyle = on ? '#3a1d4a' : '#fff'; c.font = `700 ${h * .58}px Barlow,sans-serif`; c.fillText(VIEWS[t.k][0], x + w / 2, y + h * .7); }
  }
  function hit(e) { // what is under the pointer: the button, a dot or a name
    const r = map.getBoundingClientRect(), edge = map.clientLeft, fx = (e.clientX - r.left - edge) / map.clientWidth, fy = (e.clientY - r.top - edge) / map.clientHeight; const tab = TABS.find(t => fx > t.x && fx < t.x + t.w && fy > t.y && fy < t.y + t.h); if (tab) return {tab: tab.k}; if (fy > BUTTON.y && fx > BUTTON.x && fx < BUTTON.x + BUTTON.w && fy < BUTTON.y + BUTTON.h) return {tab: shown()};
    const B = frame() || {x: 0, y: 0, s: SIZE}, q = {x: B.x + fx * B.s, y: B.y + fy * B.s}, reach = (e.pointerType === 'touch' ? 24 : 14) / map.clientWidth * B.s; let best = null, far = reach; for (const p of spots9()) { const d = dist(p, q); if (d < far) { far = d; best = p; } } if (best) return best; const s = spots.find(s => q.x > s.x && q.x < s.x + s.w && q.y > s.y && q.y < s.y + s.h); return s ? s.p : null;
  }
  function click(e) {
    if (!isBig() || !e.detail) return toggle(); const p = hit(e); if (!p) return toggle(); if (p.tab) { side = p.tab; over = null; return renderMap(); } go(p);
  }
  map.addEventListener('pointermove', e => { if (!isBig() || e.pointerType === 'touch') return; const p = hit(e), q = p?.tab ? null : p; if (q !== over) { over = q; renderMap(); } });
  map.addEventListener('pointerleave', () => { if (over) { over = null; renderMap(); } });

  // ---------- Getting there ----------
  const why = () => air?.busy() ? 'You are already on your way somewhere.' : stars() ? 'Lose the police first.' : race ? 'Finish your race first.' : job ? 'You are on shift. Clock off first.' : story?.busy() && !story.roam() ? 'Finish your mission first, or drop it in the Story app.' : story?.talking() ? 'Finish your call first.' : !me.foot && me.flooded ? 'Your car is flooded. Call the mechanic first.' : phone?.tow() ? 'Wait until the mechanic is done with your car.' : '';
  const open = (q, r) => !near9(q).some(b => Math.abs(q.x - b.x) < b.w + r && Math.abs(q.y - b.y) < b.d + r) && !(inRiver(q) && !roadAt(q)) && !inLake(q);
  function kerb(p, taken = []) { // the nearest bit of road with room to stop, on the right-hand side. taken: more things to keep clear of
    let best = null; for (const s of segs) { const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, l = Math.hypot(dx, dy), t = ((p.x - s.a.x) * dx + (p.y - s.a.y) * dy) / (l * l); for (const shift of [0, 90, -90, 200, -200]) { const k = clamp(t + shift / l, Math.min(.5, 150 / l), Math.max(.5, 1 - 150 / l)), x = s.a.x + dx * k, y = s.a.y + dy * k, turn = (p.x - x) * -dy + (p.y - y) * dx >= 0 ? 1 : -1, a = Math.atan2(dy * turn, dx * turn), off = s.w / 2 - 26, q = {x: x - Math.sin(a) * off, y: y + Math.cos(a) * off, a}, d = dist(q, p) + Math.abs(shift) * .3; if ((!best || d < best.d) && !traffic.some(c => dist(c, q) < 70) && !RIVALS.some(c => dist(c, q) < 70) && !taken.some(c => dist(c, q) < 70)) best = {...q, d}; } } return best;
  }
  function step(p) { // where to stand: at the front door, or beside it if something is in the way
    if (p.foot) return p.foot; const gap = LANDMARKS.includes(p.at) ? 105 : p.at?.type === 'weed' ? 40 : 62; for (const [x, y] of [[0, 0], [45, 0], [-45, 0], [0, 40], [90, 20], [-90, 20], [0, 80], [140, 40], [-140, 40]]) { const q = {x: p.x + x, y: p.y + gap + y}; if (p.at && open(q, 14)) return q; } const k = kerb(p); return {x: k.x - Math.sin(k.a) * 30, y: k.y + Math.cos(k.a) * 30};
  }
  function go(p) {
    const no = why(); if (no) { toggle(); return say('You cannot travel yet', no, 4); } if (isBig()) toggle(); phone?.close(); closeMenu(); leaveRoom(); street?.reset(); towns?.stop(); boss?.stop(); me.fishing = null;
    const car = kerb(p); if (me.foot) { street?.claim(); if (parked && !parked.flooded && !parked.towed) Object.assign(parked, {x: car.x, y: car.y, a: car.a, vx: 0, vy: 0}); const q = step(p); Object.assign(me, {x: q.x, y: q.y, a: -Math.PI / 2, swim: false}); } else Object.assign(me, {x: car.x, y: car.y, a: car.a});
    Object.assign(me, {vx: 0, vy: 0, hidden: false}); trail = []; air?.arrive(); chime([523, 784, 1047]); say(p.name, me.foot ? parked && dist(parked, me) < 900 ? 'Your car is parked on the street nearby.' : 'You are here.' : 'You are parked right outside.', 4);
  }
  return {frame, draw, click, toggle, isBig, go, places, why, kerb};
})();

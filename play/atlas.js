'use strict';
// The big map: every place has its name, and clicking its dot or its name takes you there
atlas = (() => {
  const map = $('map'), SHORT = {store: '#d42a2a', weed: '#2f8f3a', cars: '#7b2fc0', home: '#0b7f8a', barber: '#2458c9', job: '#b35a00', diner: '#c1502e', garage: '#4a5f6c'};
  const places = [...LANDMARKS.map(l => ({name: l.name, x: l.x, y: l.y, at: l, rank: 0, color: '#3a1d4a'})), {name: 'East Central High', x: 13350, y: 8900, foot: {x: 13350, y: 8850}, rank: 0, color: '#8a5a00'}, ...(festival ? [festival.spot] : []), ...(youngins ? [youngins.spot] : []),
    ...TOWNS.filter(t => t.x > SIZE).map(t => ({name: t.name, x: t.x, y: t.y, dot: true, rank: 0, color: '#54405c'})), ...(boats?.docks || []).map(d => ({name: d.name, x: d.foot.x, y: d.foot.y, foot: d.foot, dock: true, rank: 1, color: '#0f6f7a'})), ...SHOPS.map(p => ({name: p.name, x: p.x, y: p.y, at: p, shop: true, rank: p.half ? 1 : 2, color: p.dot || SHORT[p.type]}))].sort((a, b) => a.rank - b.rank);
  const spots9 = () => net ? [...net.places(), ...places] : places; // friends in multiplayer first
  let side = null, over = null, spots = []; // which part of the map you asked to see, the place under the pointer, and where each name was drawn
  const isBig = () => map.classList.contains('big'), VIEWS = {home: ['San Antonio', null], road: ['I-35', {x: 20700, y: -6400, s: 22000}], austin: ['Austin', {x: 42400, y: -2300, s: 11200}], dallas: ['Dallas', {x: 64100, y: -2300, s: 10400}], houston: ['Houston', {x: 55400, y: 11200, s: 10400}], harlingen: ['Harlingen', {x: 12800, y: 29300, s: 10400}], texas: ['Texas', {x: -500, y: -26500, s: 75000}]}, ORDER = Object.keys(VIEWS), shown = () => { if (side) return side; const n = nearCity(me), c = cityAt(me) || ((me.x > 43400 || me.y > SIZE) && dist(me, n) < 5500 && n); /* the airports are just outside */ return c ? c.name.toLowerCase() : me.y > SIZE + 100 ? 'texas' : me.x < SIZE + 100 ? 'home' : me.x < 42400 && me.y < 7600 ? 'road' : 'texas'; };
  const frame = () => isBig() ? near || VIEWS[shown()][1] : air?.frame();

  // ---------- Zooming and moving: near is the square you see once you zoom in, always inside the part of the map you picked ----------
  const CLOSEST = 2600, WHOLE = {x: 0, y: 0, s: SIZE}; let near = null, steered = false, due = 0; // steered: you have moved the map yourself, so + and - work on its middle and no longer on you
  const later = () => { due ||= requestAnimationFrame(() => { due = 0; renderMap(); }); }, middle = {x: .5, y: .5};
  const spotAt = e => { const r = map.getBoundingClientRect(); return {x: (e.clientX - r.left - map.clientLeft) / map.clientWidth, y: (e.clientY - r.top - map.clientTop) / map.clientHeight}; }; // a place on the screen as part of the map, from 0 to 1
  function see(x, y, s) {
    side = shown(); const all = VIEWS[side][1] || WHOLE; over = null; if (s > all.s * .995) { near = null; steered = false; return later(); }
    s = Math.max(s, CLOSEST); near = {x: clamp(x, all.x, all.x + all.s - s), y: clamp(y, all.y, all.y + all.s - s), s}; later();
  }
  function zoom(times, at) { // at: the place that stays where it is, from 0 to 1
    const B = frame() || WHOLE; if (at) steered = true; else { at = {x: (me.x - B.x) / B.s, y: (me.y - B.y) / B.s}; if (steered || at.x < 0 || at.x > 1 || at.y < 0 || at.y > 1) at = middle; }
    const s = Math.max(CLOSEST, B.s / times); see(B.x + at.x * (B.s - s), B.y + at.y * (B.s - s), s);
  }
  function pan(x, y) { if (!near) return; steered = true; see(near.x + x * near.s, near.y + y * near.s, near.s); } // 1 is the whole width of what you see
  function reset() { near = null; steered = false; fingers.clear(); }
  function key(e) { // true when the key was for the map
    const way = {Equal: 1, NumpadAdd: 1, Minus: -1, NumpadSubtract: -1}[e.code]; if (!way || !isBig() || e.ctrlKey || e.metaKey) return false; e.preventDefault(); zoom(way > 0 ? 1.5 : 1 / 1.5); return true;
  }
  function toggle() { const big = map.classList.toggle('big'); side = null; over = null; reset(); map.width = map.height = big ? 1200 : 600; renderMap(); if (big && save.mapped !== 2) { save.mapped = 2; say('Pick a place', 'Click a dot or its name to go there. Scroll, or press + and -, to zoom. Drag to move the map.', 8); } }

  // ---------- Names, placed so they never cover each other ----------
  const TABS = ORDER.map((k, i) => ({k, x: .02 + i % 4 * .2425, y: .885 + Math.floor(i / 4) * .055, w: .2325, h: .048})), BUTTON = {x: .02, y: .885, w: .96, h: .105}; // one button for each part of the map, as parts of the map
  const KNOBS = ['close', 'in', 'out']; // big enough for a finger on a small screen, in the corners where no part of the map has a place
  const knobs = () => { const w = clamp(46 / (map.clientWidth || 800), .055, .12); return KNOBS.map((act, i) => ({act, x: i ? .02 : .98 - w, y: i ? .87 - w * (i === 1 ? 2.12 : 1) : .02, w, h: w})); };
  function draw(c, B, u) {
    const inside = p => p.x > B.x && p.x < B.x + B.s && p.y > B.y && p.y < B.y + B.s, used = [{x: B.x + B.s * BUTTON.x, y: B.y + B.s * BUTTON.y, w: B.s * BUTTON.w, h: B.s * BUTTON.h}, ...knobs().map(k => ({x: B.x + B.s * k.x, y: B.y + B.s * k.y, w: B.s * k.w, h: B.s * k.h}))], clash = r => used.some(q => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y); spots = []; c.textAlign = 'center'; c.lineJoin = 'round';
    for (const p of places) if (p.dot && inside(p)) { c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 215 * u, 0, TAU); c.fill(); c.fillStyle = '#54405c'; c.beginPath(); c.arc(p.x, p.y, 165 * u, 0, TAU); c.fill(); }
    const grow = near ? clamp(Math.sqrt((VIEWS[side][1] || WHOLE).s / B.s), 1, clamp(13 * SIZE / 300 / (map.clientWidth || 800), 1, 2.4)) : 1; // names get bigger as you zoom in, until they are easy to read on this screen
    const write = (p, size, bold) => { const h = size * u * grow; c.font = `700 ${h}px Barlow,sans-serif`; const w = c.measureText(p.name).width + 60 * u; let r = null; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [.75, 1], [-.75, 1], [.75, -1], [-.75, -1]]) { const q = {x: clamp(p.x + dx * (w / 2 + 230 * u) - w / 2, B.x + 60 * u, B.x + B.s - w - 60 * u), y: p.y + dy * (h / 2 + 235 * u) - h / 2, w, h}; if (q.y > B.y && q.y + h < B.y + B.s && (bold || !clash(q))) { r = q; break; } } if (!r) return; used.push(r); spots.push({...r, p}); if (bold) { c.fillStyle = '#3a1d4a'; c.beginPath(); c.roundRect(r.x - 50 * u, r.y - 45 * u, w + 100 * u, h + 110 * u, 90 * u); c.fill(); c.fillStyle = '#ffd23f'; } else { c.lineWidth = 95 * u * Math.sqrt(grow); c.strokeStyle = '#fff'; c.strokeText(p.name, r.x + w / 2, r.y + h * .82); c.fillStyle = p.color; } c.fillText(p.name, r.x + w / 2, r.y + h * .82); };
    for (const p of spots9()) if (inside(p)) used.push({x: p.x - 150 * u, y: p.y - 150 * u, w: 300 * u, h: 300 * u}); // keep every dot clear
    for (const p of spots9()) if (inside(p) && p !== over) write(p, p.rank ? 300 : 370);
    if (over && inside(over)) { c.strokeStyle = '#ffd23f'; c.lineWidth = 90 * u; c.beginPath(); c.arc(over.x, over.y, 330 * u, 0, TAU); c.stroke(); write(over, 440, true); }
for (const t of TABS) { const x = B.x + B.s * t.x, y = B.y + B.s * t.y, w = B.s * t.w, h = B.s * t.h, on = t.k === shown(); c.fillStyle = on ? '#ffd23f' : '#d81e6a'; c.beginPath(); c.roundRect(x, y, w, h, h * .3); c.fill(); c.fillStyle = on ? '#3a1d4a' : '#fff'; c.font = `700 ${h * .58}px Barlow,sans-serif`; c.fillText(VIEWS[t.k][0], x + w / 2, y + h * .7); }
    for (const k of knobs()) { // on a controller, + and - also say which trigger does it
      const x = B.x + B.s * k.x, y = B.y + B.s * k.y, w = B.s * k.w, off = k.act === 'out' ? !near : k.act === 'in' && B.s <= CLOSEST * 1.001, tag = controls?.pad() && {in: 'RT', out: 'LT', close: 'B'}[k.act], m = w * .2, my = y + w * (tag ? .36 : .5);
      c.fillStyle = off ? '#6b5277' : k.act === 'close' ? '#3a1d4a' : '#d81e6a'; c.beginPath(); c.roundRect(x, y, w, w, w * .24); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = w * .05; c.stroke(); c.lineWidth = w * .11; c.beginPath();
      if (k.act === 'close') { c.moveTo(x + w / 2 - m, my - m); c.lineTo(x + w / 2 + m, my + m); c.moveTo(x + w / 2 + m, my - m); c.lineTo(x + w / 2 - m, my + m); } else { c.moveTo(x + w / 2 - m, my); c.lineTo(x + w / 2 + m, my); if (k.act === 'in') { c.moveTo(x + w / 2, my - m); c.lineTo(x + w / 2, my + m); } } c.stroke();
      if (tag) { c.fillStyle = '#fff'; c.font = `700 ${w * .3}px Barlow,sans-serif`; c.fillText(tag, x + w / 2, y + w * .9); }
    }
  }
  function hit(e) { // what is under the pointer: the button, a dot or a name
    const {x: fx, y: fy} = spotAt(e), knob = knobs().find(k => fx > k.x && fx < k.x + k.w && fy > k.y && fy < k.y + k.h); if (knob) return {act: knob.act}; const tab = TABS.find(t => fx > t.x && fx < t.x + t.w && fy > t.y && fy < t.y + t.h); if (tab) return {tab: tab.k}; if (fy > BUTTON.y && fx > BUTTON.x && fx < BUTTON.x + BUTTON.w && fy < BUTTON.y + BUTTON.h) return {tab: shown()};
    const B = frame() || {x: 0, y: 0, s: SIZE}, q = {x: B.x + fx * B.s, y: B.y + fy * B.s}, reach = (e.pointerType === 'touch' ? 24 : 14) / map.clientWidth * B.s; let best = null, far = reach; for (const p of spots9()) { const d = dist(p, q); if (d < far) { far = d; best = p; } } if (best) return best; const s = spots.find(s => q.x > s.x && q.x < s.x + s.w && q.y > s.y && q.y < s.y + s.h); return s ? s.p : null;
  }
  function click(e) {
    if (!isBig() || !e.detail) return toggle(); if (e.isTrusted && dragged) return; const p = hit(e); if (!p) return near ? undefined : toggle(); /* zoomed in, a near miss does not close the map */
    if (p.act) return p.act === 'close' ? toggle() : zoom(p.act === 'in' ? 1.7 : 1 / 1.7); if (p.tab) { reset(); side = p.tab; over = null; return renderMap(); } go(p);
  }
  map.addEventListener('pointermove', e => { if (!isBig() || e.pointerType === 'touch' || (fingers.size && dragged)) return; const p = hit(e), q = p?.tab || p?.act ? null : p; if (q !== over) { over = q; renderMap(); } });
  map.addEventListener('pointerleave', () => { if (over) { over = null; renderMap(); } });

  // Drag with a finger or the mouse to move the map, pinch or scroll to zoom
  const fingers = new Map(); let dragged = false; // dragged: letting go is not a click
  const grip = () => { const all = [...fingers.values()].slice(0, 2), a = all[0], b = all[1] || a; return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y)}; };
  map.addEventListener('pointerdown', e => { if (!isBig() || e.button) return; if (!fingers.size) dragged = false; fingers.set(e.pointerId, {...spotAt(e), fromX: e.clientX, fromY: e.clientY}); if (fingers.size > 1) dragged = true; });
  map.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f || !isBig()) return; if (!dragged) { if (Math.hypot(e.clientX - f.fromX, e.clientY - f.fromY) < 8) return; dragged = true; }
    try { map.setPointerCapture(e.pointerId); } catch {} const was = grip(); Object.assign(f, spotAt(e)); const now = grip();
    if (fingers.size > 1 && was.apart > .02 && now.apart > .02) zoom(now.apart / was.apart, was); pan(was.x - now.x, was.y - now.y);
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => fingers.delete(e.pointerId)); addEventListener('blur', () => fingers.clear());
  map.addEventListener('wheel', e => { if (!isBig()) return; e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 33 : 1), -150, 150) * .003), spotAt(e)); }, {passive: false});

  // ---------- Getting there ----------
  const why = () => air?.busy() ? 'You are already on your way somewhere.' : stars() ? 'Lose the police first.' : race ? 'Finish your race first.' : job ? 'You are on shift. Clock off first.' : story?.busy() && !story.roam() ? 'Finish this part of the mission first, or put it on hold in the Career app.' : story?.talking() ? 'Finish your call first.' : !me.foot && me.flooded ? 'Your car is flooded. Call the mechanic first.' : phone?.tow() ? 'Wait until the mechanic is done with your car.' : '';
  const open = (q, r) => !near9(q).some(b => Math.abs(q.x - b.x) < b.w + r && Math.abs(q.y - b.y) < b.d + r) && !(inRiver(q) && !roadAt(q)) && !inLake(q);
  function kerb(p, taken = []) { // the nearest bit of road with room to stop, on the right-hand side. taken: more things to keep clear of
    let best = null; for (const s of [...segs, ...roadside.kerbs]) { const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, l = Math.hypot(dx, dy), t = ((p.x - s.a.x) * dx + (p.y - s.a.y) * dy) / (l * l); for (const shift of [0, 90, -90, 200, -200]) { const k = clamp(t + shift / l, Math.min(.5, 150 / l), Math.max(.5, 1 - 150 / l)), x = s.a.x + dx * k, y = s.a.y + dy * k, turn = (p.x - x) * -dy + (p.y - y) * dx >= 0 ? 1 : -1, a = Math.atan2(dy * turn, dx * turn), off = s.w / 2 - 26, q = {x: x - Math.sin(a) * off, y: y + Math.cos(a) * off, a}, d = dist(q, p) + Math.abs(shift) * .3; if ((!best || d < best.d) && !traffic.some(c => dist(c, q) < 70) && !RIVALS.some(c => dist(c, q) < 70) && !taken.some(c => dist(c, q) < 70)) best = {...q, d}; } } return best;
  }
  function step(p) { // where to stand: at the front door, or beside it if something is in the way
    if (p.foot) return p.foot; const gap = LANDMARKS.includes(p.at) ? 105 : p.at?.type === 'weed' ? 40 : 62; for (const [x, y] of [[0, 0], [45, 0], [-45, 0], [0, 40], [90, 20], [-90, 20], [0, 80], [140, 40], [-140, 40]]) { const q = {x: p.x + x, y: p.y + gap + y}; if (p.at && open(q, 14)) return q; } const k = kerb(p); return {x: k.x - Math.sin(k.a) * 30, y: k.y + Math.cos(k.a) * 30};
  }
  function go(p) {
    const no = why(); if (no) { toggle(); return say('You cannot travel yet', no, 4); } if (isBig()) toggle(); phone?.close(); closeMenu(); leaveRoom(); street?.reset(); towns?.stop(); boss?.stop(); me.fishing = null;
    rides?.drop(); const car = kerb(p.kerb || p); if (me.foot) { street?.claim(); if (parked && !parked.flooded && !parked.towed) Object.assign(parked, {x: car.x, y: car.y, a: car.a, vx: 0, vy: 0}); const q = step(p); Object.assign(me, {x: q.x, y: q.y, a: -Math.PI / 2, swim: false}); } else Object.assign(me, {x: car.x, y: car.y, a: car.a});
    Object.assign(me, {vx: 0, vy: 0, hidden: false}); trail = []; air?.arrive(); chime([523, 784, 1047]); say(p.name, p.note ? p.note : me.foot ? parked && dist(parked, me) < 900 ? 'Your car is parked on the street nearby.' : 'You are here.' : 'You are parked right outside.', 4);
  }
  return {frame, draw, knobs, click, key, zoom, pan, spotAt, toggle, isBig, go, places, why, kerb};
})();

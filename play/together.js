'use strict';
// Sharing the traffic with friends. Friends who are near each other see the same cars: one of them runs the traffic, and the others show it.
// Whoever crashes into a car, steals it or races it moves that car until it is over, and everybody else watches that happen on their own screen.
// Four things travel with every note in net.js: 'fo' says whose traffic you see, 'tr' is the traffic itself, 'cx' is the cars you are moving, and 'bp' is you driving into a friend's car
together = (() => {
  const NEAR = 2400, FAR = 3200 /* friends this close share traffic, until they are this far apart */, SEEN = 2700, MANY = 20, LOOSE = 8, r = Math.round, idle = {boss: '', rank: 0, cars: null, wrecks: []};
  const info = new WeakMap(), held = new Map() /* mate: the cars that mate is moving */, claims = new Map() /* cars I am moving: where they were last */, taken = [] /* cars I took out of traffic */, KIND = c => Math.max(0, net.KINDS.indexOf(c.kind || 'car'));
  let boss = '', rank = 0, since = 0, rested = false, last = null, nextLook = 0, ids = 0;
  const of = m => info.get(m) || idle, mate = id => net.all().find(m => m.id === id), world = m => of(m).boss || m.id, myWorld = () => boss || net.id(), mine = c => (!!c.crash && !c.crash.far) || !!c.held || race?.foe === c;

  // ---------- Whose traffic: the friend who has been here longest. Whoever pauses goes to the back of the line, because a paused city stands still ----------
  function look() {
    if (!since) since = performance.now(); if (performance.now() - since < 500) return; const last9 = () => 1 + Math.max(0, ...net.all().map(m => of(m).rank));
    if (net.resting()) { rested = true; return; } if (!rank || rested) { rank = last9(); rested = false; }
    const fits = m => { const q = of(m); return q.rank && !q.boss && !m.away && !m.flying && (q.rank < rank || (q.rank === rank && m.id < net.id())) && Math.hypot(m.tx - me.x, m.ty - me.y) < (m.id === boss ? FAR : NEAR); };
    if (boss && mate(boss) && fits(mate(boss))) return; const best = net.all().filter(fits).sort((a, b) => of(a).rank - of(b).rank || (a.id < b.id ? -1 : 1))[0], id = best?.id || ''; if (id !== boss) swap(id);
  }
  function swap(id) { for (const m of held.keys()) drop(m, []); boss = id; last = null; if (!id) for (const c of traffic) if (c.lent) back(c); }
  function back(c) { // this car is mine again: drive on from here, or start somewhere else if it was not on any road
    const hidden = c.lent?.hidden; c.lent = null; c.linger = 0; if (hidden) return street.renew(c); const s = segs.reduce((a, b) => segDist(c, a) - a.w / 2 < segDist(c, b) - b.w / 2 ? a : b); if (segDist(c, s) > s.w / 2 + 60) return street.renew(c);
    const on = Math.cos(c.a - Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x)) >= 0; Object.assign(c, {from: on ? s.a : s.b, to: on ? s.b : s.a, leg: null});
  }

  function hide(c) { if (!c || mine(c) || c.lent?.hidden) return; if (c.crash) crash.release(c); c.lent = {hidden: true}; Object.assign(c, {x: -9000, y: -9000, v: 0, wreck: 0}); } // not anywhere near on the page that runs the traffic

  // ---------- The cars somebody else is driving ----------
  function mirror(list) { // the latest word from whoever runs the traffic
    const now = performance.now(), all = new Map(list.map(q => [q.i, q])); traffic.forEach((c, i) => {
      if (mine(c) || c.crash) return; const q = all.get(i);
      if (q) { const jump = !c.lent || c.lent.hidden || Math.hypot(c.x - q.x, c.y - q.y) > 400; Object.assign(c, {color: q.color, kind: q.kind, linger: clock + 1.5, lent: {x: q.x, y: q.y, a: q.a, v: q.v, when: now}}); if (jump) Object.assign(c, {x: q.x, y: q.y, a: q.a}); c.v = q.v; if (q.smoke) c.wreck = clock + .6; }
      else if (c.lent && !c.lent.hidden && c.linger > clock) { c.lent = {x: c.x, y: c.y, a: c.a, v: 0, when: now}; c.v = 0; } else if (!c.lent?.hidden) hide(c);
    });
  }
  function glide(dt) {
    const now = performance.now(), k = 1 - Math.exp(-11 * dt); for (const c of traffic) { const q = c.lent; if (!q || q.hidden || mine(c) || c.crash) continue; const age = Math.min(.4, (now - q.when) / 1000), x = q.x + Math.cos(q.a) * q.v * age, y = q.y + Math.sin(q.a) * q.v * age; c.x += (x - c.x) * k; c.y += (y - c.y) * k; c.a += angle(q.a - c.a) * k; }
  }

  // ---------- The cars I am moving ----------
  function key(c) { // a name for this car that means the same thing on every page
    let i = traffic.indexOf(c); if (i >= 0) return 'T' + i; i = RIVALS.indexOf(c); if (i >= 0) return 'R' + i; if (c.home && lotCars.includes(c)) return `L${r(c.home.x)},${r(c.home.y)}`; return 'G' + (c.tagged ||= ++ids);
  }
  const tell = (k, c, how, b) => { const q = b?.q || crash.facing(c.a), v = b ? b.v : [Math.cos(c.a) * (c.v || 0), 0, Math.sin(c.a) * (c.v || 0)]; return [k, c.turn || 0, how, c.color, c.stripe || 0, KIND(c), c.cop ? 1 : 0, r(b ? b.x : c.x), r((b ? b.y : crash.LOW + crash.depth(c)) * 10) / 10, r(b ? b.z : c.y), ...q.map(n => r(n * 1000)), ...v.map(r), b?.hits || 0, r(b?.speed || 0)]; };
  function moving() { // for the note: 0 tumbling, 1 come to rest, 2 driven by me, 3 taken out of traffic, 4 shot to a stop
    if (!net.all().length) { claims.clear(); return; } const out = [], now = new Set(), near = c => Math.min(...net.all().map(m => dist(m, c)));
    for (const b of crash.loose().sort((a, b) => a.asleep - b.asleep || dist(a.c, me) - dist(b.c, me))) if (near(b.c) < 3600) { now.add(b.c); if (out.length < LOOSE) out.push(tell(key(b.c), b.c, b.asleep ? 1 : 0, b)); }
    if (boss) for (const c of traffic) if (!c.crash && (c.held || race?.foe === c)) { if (!claims.has(c)) c.turn = (c.turn || 0) + 1; now.add(c); out.push(tell(key(c), c, 2)); } else if (!c.crash && c.wreck > clock + 1.5) out.push(tell(key(c), c, 4));
    for (const [c, at] of claims) if (!now.has(c)) { claims.delete(c); if (boss && traffic.includes(c) && dist(c, at) > 400) { taken.push({row: tell(key(c), c, 3), until: clock + 1.5}); hide(c); } } // it jumped away, so it is mine now, or it was towed
    for (const c of now) claims.set(c, {x: c.x, y: c.y}); for (let i = taken.length; i--;) if (taken[i].until < clock) taken.splice(i, 1); else out.push(taken[i].row); return out.length ? out : undefined;
  }

  // ---------- The cars my friends are moving ----------
  function drop(m, keep) { // m has let go of these
    const all = held.get(m); if (!all) return; for (const [k, c] of all) { if (keep.includes(k)) continue; all.delete(k); if (c.crash?.far && c.crash.by === m.id) { const ok = crash.release(c); if (k[0] === 'T') { if (boss) { c.lent = {x: c.x, y: c.y, a: c.a, v: 0, when: performance.now()}; c.linger = clock + 1.5; } else if (ok && roadAt(c)) back(c); else street.renew(c); } } } if (!all.size) held.delete(m);
  }
  function watch(m, rows) {
    const same = world(m) === myWorld(), seen = []; for (const q of rows) {
      const k = q.k, T = k[0] === 'T' && same; let c = null; if (T) c = traffic[+k.slice(1)]; else if (k[0] === 'R') c = RIVALS[+k.slice(1)]; else if (k[0] === 'L') { c = held.get(m)?.get(k); if (!c) { const [x, y] = k.slice(1).split(',').map(Number); c = lotCars.find(o => Math.abs((o.home || o).x - x) < 1 && Math.abs((o.home || o).y - y) < 1); } }
      if (q.how === 3) { if (T && c && !boss && of(m).boss === net.id() && !mine(c) && m.took !== k + q.turn) { m.took = k + q.turn; if (c.crash) crash.release(c); held.get(m)?.delete(k); street.renew(c); } }
      if (q.how === 3 && T && boss) hide(c); if (q.how === 3) continue;
      if (q.how === 4) { if (T && c && !mine(c)) c.wreck = clock + 1; continue; } if (q.how === 2 && !T) continue; if (c === race?.foe) c = null;
      if (Math.hypot(q.x - me.x, q.z - me.y) > 3600) continue; if (c) { const rival = mine(c) ? net.id() : c.crash?.far && c.crash.by !== m.id && mate(c.crash.by) ? c.crash.by : ''; if (rival && ((c.turn || 0) > q.turn || ((c.turn || 0) === q.turn && rival < m.id))) continue; if (c.held) continue; } // two people hit it: the last one to do so has it
      if (!held.has(m)) held.set(m, new Map()); const all = held.get(m); c ||= all.get(k); if (!c || (k[0] === 'T') !== T && traffic.includes(c)) c = {x: q.x, y: q.z, a: 0, v: 0, color: q.color, stripe: q.stripe, kind: q.kind, cop: q.cop, copy: true}; all.set(k, c); seen.push(k);
      const b = crash.follow(c, {x: q.x, y: q.y, z: q.z, q: q.q, v: q.v, asleep: q.how === 1, driven: q.how === 2, hits: q.hits, speed: q.speed}, m.id); if (!c.at) Object.assign(c, {color: q.color, kind: q.kind}); c.turn = q.turn; b.by = m.id;
    }
    drop(m, seen);
  }

  // ---------- What travels, and making sure that what arrives makes sense ----------
  const {num, tint} = net, list = (v, most) => Array.isArray(v) ? v.slice(0, most).filter(Array.isArray) : [], kindAt = i => net.KINDS[num(i, 0, net.KINDS.length - 1) | 0], note = m => { let q = info.get(m); if (!q) info.set(m, q = {...idle}); return q; };
  net.channel('fo', {write: () => rank ? [boss, rank] : undefined, read: (m, v) => { const q = note(m); q.boss = Array.isArray(v) && typeof v[0] === 'string' ? v[0].slice(0, 64) : ''; q.rank = Array.isArray(v) ? num(v[1], 0, 1e9) : 0; m.flying = !!m.raw?.at?.h; }});
  net.channel('tr', {
    write: () => { if (boss) return; const fans = net.all().filter(m => of(m).boss === net.id()); if (!fans.length) return; return traffic.map((c, i) => [c, i, Math.min(...fans.map(m => dist(m, c)))]).filter(([c, , d]) => d < SEEN && !c.crash).sort((a, b) => a[2] - b[2]).slice(0, MANY).map(([c, i]) => [i, r(c.x), r(c.y), r(angle(c.a) * 100), r(c.v), c.color, KIND(c), ...(c.wreck > clock ? [1] : [])]); },
    read: (m, v) => { note(m).cars = Array.isArray(v) ? list(v, MANY).filter(q => Number.isInteger(q[0]) && traffic[q[0]]).map(q => ({i: q[0], x: num(q[1], -1e4, WIDE), y: num(q[2], -1e4, DEEP), a: num(q[3], -700, 700) / 100, v: num(q[4], -200, 900), color: tint(q[5], '#8b939b'), kind: kindAt(q[6]), smoke: q[7] === 1})) : null; }});
  net.channel('cx', {write: moving, read: (m, v) => {
    note(m).wrecks = list(v, LOOSE + 6).filter(q => typeof q[0] === 'string' && (/^[TRG]\d{1,6}$/.test(q[0]) || /^L-?\d{1,6},-?\d{1,6}$/.test(q[0]))).map(q => { const s = [10, 11, 12, 13].map(i => num(q[i], -1000, 1000)), l = Math.hypot(...s); return {k: q[0], turn: num(q[1], 0, 1e9), how: num(q[2], 0, 4) | 0, color: tint(q[3], '#8b939b'), stripe: tint(q[4], null), kind: kindAt(q[5]), cop: q[6] === 1, x: num(q[7], 0, WIDE), y: num(q[8], -200, 900), z: num(q[9], 0, DEEP), q: l > 1 ? s.map(n => n / l) : [0, 0, 0, 1], v: [14, 15, 16].map(i => num(q[i], -1500, 1500)), hits: num(q[17], 0, 1e6), speed: num(q[18], 0, 1500)}; });
    watch(m, v === undefined ? [] : note(m).wrecks);
  }});
  // Driving into a friend: your car stops at theirs, and their page is told how hard they were hit, so that it can shove them
  let hits = 0, blow = null; const bump = (m, n, speed) => { if (blow && blow.to === m.id && clock - blow.at < .35 || !m.id) return; blow = {at: clock, to: m.id, row: [++hits, m.id, r(n[0] * 100), r(n[1] * 100), r(speed)]}; };
  net.channel('bp', {write: () => blow && clock - blow.at < 1 ? blow.row : undefined, read: (m, v) => {
    if (!Array.isArray(v) || v[1] !== net.id() || m.blow === v[0]) return; m.blow = v[0]; if (me.foot || me.boat || inside || race?.live || dist(m, me) > 170) return; const x = num(v[2], -100, 100), y = num(v[3], -100, 100), l = Math.hypot(x, y); if (!l) return;
    const n = [x / l, y / l], speed = num(v[4], 0, 1000), more = speed * .6 - (me.vx * n[0] + me.vy * n[1]); if (more <= 0) return; me.vx += n[0] * more; me.vy += n[1] * more; if ((m.bumped || 0) > clock) return; m.bumped = clock + .35; crash.thump({x: me.x - n[0] * 22, y: me.y - n[1] * 22}, n, speed);
  }});
  function tick(dt) {
    if (!net.on()) { if (since) { swap(''); since = rank = 0; rested = false; claims.clear(); taken.length = 0; } return; }
    if (performance.now() > nextLook) { nextLook = performance.now() + 250; look(); }
    if (boss) { const cars = of(mate(boss) || {}).cars; if (cars && cars !== last) { last = cars; mirror(cars); } if (dt) glide(dt); }
  }
  return {tick, bump, boss: () => boss, cars: () => [...held.values()].flatMap(all => [...all.values()].filter(c => c.copy)), held: () => [...held].map(([m, all]) => [m.name, [...all.keys()]])};
})();

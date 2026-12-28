'use strict';
// Car crashes. Hit a car and it is shoved, spun, rolled over or thrown, depending on how fast you were going and where you hit it.
// While that happens the car is a loose body that tumbles under its own weight. Afterwards the driver carries on, or it stays there as a wreck.
// Space here is the 3D view's: x and z lie along the ground (the game calls z "y") and y points up. 5 units a second is 1 mph
crash = (() => {
  const G = 300, LOW = 9 /* how high the weight sits */, NUDGE = 25 /* slower than this and you only lean on it */, FLIP = 140 /* from here on it starts to leave the ground */, MOST = 16;
  const bodies = [], astray = new Set(), HEAVY = {pickup: 1.3, c1500: 1.3, suv: 1.25, boxy: 1.2}, movers = () => [...traffic, ...RIVALS, ...cops, ...lotCars, ...(street?.still() || [])];
  const sizeOf = c => isBike(c) ? {l: 21, w: 6, h: 20, m: .3} : {l: 32, w: 14, h: 23, m: HEAVY[c.kind] || HEAVY[MODEL_OF[c.kind]?.shape] || (c.cop ? 1.1 : 1)}, about = n => n * (.85 + Math.random() * .3);
  let jolt = 0, hooked = false;

  // ---------- Small vector helpers ----------
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const turn = (q, v, s = 1) => { const u = [q[0] * s, q[1] * s, q[2] * s], t = cross(u, v).map(n => n * 2), k = cross(u, t); return [v[0] + q[3] * t[0] + k[0], v[1] + q[3] * t[1] + k[1], v[2] + q[3] * t[2] + k[2]]; }; // s of -1 turns it back
  const unit = q => { const l = Math.hypot(...q); return q.map(n => n / l); }, facing = a => [0, Math.sin(-a / 2), 0, Math.cos(a / 2)];
  const upright = b => turn(b.q, [0, 1, 0])[1] > .7, heading = b => { const f = turn(b.q, [1, 0, 0]); return Math.hypot(f[0], f[2]) > .2 ? Math.atan2(f[2], f[0]) : b.c.a; };

  // ---------- A loose car: sixteen points that can touch the ground, and one weight ----------
  function loosen(c) {
    if (c.crash?.far) { c.crash.far = null; c.turn++; } // somebody else was moving it, and now you are
    if (c.crash) { Object.assign(c.crash, {asleep: false, still: 0, rest: 0, age: 0, back: null}); if (c.crash.lot) c.gone = true; return c.crash; }
    const {l, w, h, m} = sizeOf(c), pts = []; for (const z of [-1, 1]) for (const [x, y, k, wheel] of [[-.62, 0, .94, 1], [.62, 0, .94, 1], [-1, 6, 1], [1, 6, 1], [-1, 14, .95], [1, 14, .92], [-.5, h, .68], [.1, h, .68]]) pts.push({p: [x * l, y - LOW, z * w * k], wheel: !!wheel});
    const b = {c, m, pts, x: c.x, y: LOW + depth(c), z: c.y, v: [Math.cos(c.a) * (c.v || 0), 0, Math.sin(c.a) * (c.v || 0)], w: [0, 0, 0], q: facing(c.a), inertia: [(h * h + 4 * w * w) / 12, (4 * l * l + 4 * w * w) / 12, (4 * l * l + h * h) / 12], asleep: false, still: 0, rest: 0, age: 0, hard: 0, hits: 0, speed: 0, met: new Map(), lot: lotCars.includes(c)};
    if (b.lot) { c.home ||= {x: c.x, y: c.y, a: c.a, at: c.at?.clone()}; c.gone = true; } c.v = 0; c.turn = (c.turn || 0) + 1; c.crash = b; bodies.push(b); return b;
  }
  const inWater = c => !!rivers && rivers.edge(c) < 0 && c.under !== false && !(rivers.bridge(c) && !c.under), depth = c => (rivers?.level(c) || 0) - (inWater(c) ? 15 : 0); // it sinks up to its windows
  const swing = (b, t) => { const k = turn(b.q, t, -1); return turn(b.q, [k[0] / b.inertia[0], k[1] / b.inertia[1], k[2] / b.inertia[2]]); }; // how a twist changes its spin
  function press(b, r, d, j) { for (let i = 0; i < 3; i++) b.v[i] += d[i] * j; const s = swing(b, cross(r, d.map(n => n * j))); for (let i = 0; i < 3; i++) b.w[i] += s[i]; }
  const give = (b, r, d) => 1 + dot(cross(swing(b, cross(r, d)), r), d), speedAt = (b, r) => { const s = cross(b.w, r); return [b.v[0] + s[0], b.v[1] + s[1], b.v[2] + s[2]]; };
  function step(b, dt, floor) {
    b.v[1] -= G * dt; b.x += b.v[0] * dt; b.y += b.v[1] * dt; b.z += b.v[2] * dt;
    { const [x, y, z] = b.w, q = b.q, k = dt / 2; b.q = unit([q[0] + k * (x * q[3] + y * q[2] - z * q[1]), q[1] + k * (y * q[3] + z * q[0] - x * q[2]), q[2] + k * (z * q[3] + x * q[1] - y * q[0]), q[3] - k * (x * q[0] + y * q[1] + z * q[2])]); }
    const f = turn(b.q, [1, 0, 0]), l = Math.hypot(f[0], f[2]) || 1, along = [f[0] / l, 0, f[2] / l], across = [-along[2], 0, along[0]], onWheels = turn(b.q, [0, 1, 0])[1] > .5; let deep = 0, touch = 0;
    for (const {p, wheel} of b.pts) {
      const r = turn(b.q, p), gap = b.y + r[1] - floor; if (gap > 0) continue; deep = Math.max(deep, -gap); touch++; const v = speedAt(b, r), up = [0, 1, 0]; if (v[1] >= 0) continue;
      const j = -(v[1] < -45 ? 1.28 : 1) * v[1] / give(b, r, up); press(b, r, up, j); if (v[1] < -90) b.bang = Math.max(b.bang || 0, -v[1]);
      const rolls = wheel && onWheels; for (const [d, grip] of rolls ? [[along, .3], [across, .8]] : [[along, .7], [across, .7]]) { const s = dot(speedAt(b, r), d); press(b, r, d, clamp(-s / give(b, r, d), -grip * j, grip * j)); } if (!rolls) b.scrape = true;
    }
    b.y += deep * .5; b.touch = touch; const calm = Math.exp(-(touch ? 1.1 : .15) * dt), drag = Math.exp(-(b.scrape ? .9 : 0) * dt); b.v[0] *= drag; b.v[2] *= drag; for (let i = 0; i < 3; i++) b.w[i] = clamp(b.w[i] * calm, -13, 13);
  }

  // ---------- The blow ----------
  function strike(c, n, speed, at, mass) { // n points from whoever hit it, speed is how fast they closed in, at is where they met
    const b = loosen(c); b.hits++; b.speed = speed; const dv = (speed < 350 ? speed : 350 + (speed - 350) * .6) * Math.min(1.35, 2.1 * mass / (mass + b.m)), k = clamp((dv - FLIP) / 400, 0, 1.3), f = turn(b.q, [1, 0, 0]), end = Math.min(1, Math.abs(f[0] * n[0] + f[2] * n[1])), side = Math.sqrt(1 - end * end), arm = (at.y - b.z) * n[0] - (at.x - b.x) * n[1];
    b.v[0] += n[0] * dv; b.v[2] += n[1] * dv; b.v[1] += about(k * 215); b.hard = Math.max(b.hard, k); b.w[1] += clamp(dv * arm / b.inertia[1] * .4, -6, 6);
    const over = about(k * (side * 10 + end * 3)); b.w[0] += n[1] * over; b.w[2] -= n[0] * over; // the top goes over, away from the blow
    const twist = about(k * end * clamp(arm / 10, -1, 1) * 6); for (let i = 0; i < 3; i++) b.w[i] += f[i] * twist; return b;
  }
  const corners = (c, s) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => ({x: c.x + Math.cos(c.a) * s.l * i - Math.sin(c.a) * s.w * j, y: c.y + Math.sin(c.a) * s.l * i + Math.cos(c.a) * s.w * j}));
  const covers = (c, s, p) => { const x = p.x - c.x, y = p.y - c.y; return Math.abs(x * Math.cos(c.a) + y * Math.sin(c.a)) <= s.l && Math.abs(y * Math.cos(c.a) - x * Math.sin(c.a)) <= s.w; };
  function meet(a, c, rel) { // do these two cars overlap? Gives the way from a to c along the side that was reached first, and how deep they are
    const x = c.x - a.x, y = c.y - a.y; if (x * x + y * y > 5200) return null; const p = sizeOf(a), q = sizeOf(c); let best = null, soon = Infinity;
    for (const t of [a.a, a.a + Math.PI / 2, c.a, c.a + Math.PI / 2]) {
      const ux = Math.cos(t), uy = Math.sin(t), d = x * ux + y * uy, far = (o, s) => Math.abs(Math.cos(o.a) * ux + Math.sin(o.a) * uy) * s.l + Math.abs(Math.cos(o.a) * uy - Math.sin(o.a) * ux) * s.w, deep = far(a, p) + far(c, q) - Math.abs(d); if (deep <= 0) return null;
      const s = d < 0 ? -1 : 1, when = deep / Math.max(15, s * (rel[0] * ux + rel[1] * uy)); if (when < soon) { soon = when; best = {n: [ux * s, uy * s], deep}; }
    }
    const pts = [...corners(a, p).filter(o => covers(c, q, o)), ...corners(c, q).filter(o => covers(a, p, o))], k = pts.length; best.at = k ? {x: pts.reduce((s, o) => s + o.x, 0) / k, y: pts.reduce((s, o) => s + o.y, 0) / k} : {x: a.x + best.n[0] * p.w, y: a.y + best.n[1] * p.w}; return best;
  }
  const speedOf = c => c.crash ? [c.crash.v[0], c.crash.v[2]] : c.vx || c.vy ? [c.vx, c.vy] : [Math.cos(c.a) * (c.v || 0), Math.sin(c.a) * (c.v || 0)], above = c => !!c.crash && c.crash.y - LOW - (rivers?.sink(c) || 0) > 24; // flying over your roof
  function ram(car) { // you, driving. index.html calls this in place of its plain pushing apart
    const fixed = race?.live ? [] : [...(net?.cars() || []), ...(together?.cars() || [])]; // other players' cars belong to them, so those only stop you or shove you
    for (const c of [...movers(), ...fixed]) {
      if (Math.abs(c.x - car.x) > 72 || Math.abs(c.y - car.y) > 72 || above(c)) continue; const v = speedOf(c), rel = [car.vx - v[0], car.vy - v[1]], m = meet(car, c, rel); if (!m) continue;
      const {n, deep, at} = m, closing = rel[0] * n[0] + rel[1] * n[1], mine = car.vx * n[0] + car.vy * n[1], b = c.crash;
      if (fixed.includes(c)) { bump2(car, c, n, deep, at, closing, mine, v[0] * n[0] + v[1] * n[1]); continue; }
      if (c.held || closing < NUDGE || mine < 20) { // too gentle to move it, or it ran into you
        car.x -= n[0] * deep; car.y -= n[1] * deep; if (b && closing > 0 && mine < 20) { b.v[0] += n[0] * closing * 1.2; b.v[2] += n[1] * closing * 1.2; } else if (mine > 0) { car.vx -= n[0] * mine * 1.2; car.vy -= n[1] * mine * 1.2; } if (!b) c.v = (c.v || 0) * .8; continue;
      }
      const {m: mass} = sizeOf(car), hit = strike(c, n, closing, at, mass), lost = closing * .75 * hit.m / (mass + hit.m); hit.x += n[0] * deep; hit.z += n[1] * deep; c.x = hit.x; c.y = hit.z;
      car.vx -= n[0] * lost; car.vy -= n[1] * lost; if (closing > 60) { bits(at, n, closing); jolt = Math.min(1, Math.max(jolt, closing / 650)); } crunch(closing, 1);
    }
  }
  function bump2(car, c, n, deep, at, closing, mine, theirs) { // you and a friend's car. Their page does the same for them, so each of you is shoved by the other
    car.x -= n[0] * deep; car.y -= n[1] * deep; let after = mine > 0 ? -.2 * mine : mine; if (theirs < -20) after = Math.min(after, theirs * .6); car.vx += n[0] * (after - mine); car.vy += n[1] * (after - mine); if (mine > 40) together?.bump(c, n, mine);
    if (closing < 60 || (c.bumped || 0) > clock) return; c.bumped = clock + .35; if (theirs < -20) car.a += clamp(((at.y - car.y) * n[0] - (at.x - car.x) * n[1]) * closing / 40000, -.3, .3); thump(at, n, closing);
  }
  function thump(at, n, speed) { bits(at, n, speed); jolt = Math.min(1, Math.max(jolt, speed / 650)); crunch(speed, 1); }
  function blow(c, n, speed, at, mass) { // a blast, or a shot heavy enough to move a car
    if ((!c.crash && bodies.filter(b => !b.asleep).length >= MOST) || c.crash?.far) return; strike(c, n, speed, at, mass); bits(at, n, speed); crunch(speed, clamp(1 - dist(c, me) / 1400, 0, 1));
  }
  const jar = k => { jolt = Math.min(1, Math.max(jolt, k)); }; // shakes the camera
  const flatten = (c, v, a) => { if (v > 90) for (const p of people) if (!p.down && !p.held && dist(p, c) < 28) knock(p, a, v * .8); };
  function spill(b) { // a loose car runs into others, and into people
    const {c} = b, v = Math.hypot(b.v[0], b.v[2]); if (v < 50 || above(c)) return; const awake = bodies.filter(o => !o.asleep).length;
    for (const o of movers()) {
      if (o === c || o.held || Math.abs(o.x - c.x) > 72 || Math.abs(o.y - c.y) > 72 || above(o) || (b.met.get(o) || 0) > clock) continue; const u = speedOf(o), rel = [b.v[0] - u[0], b.v[2] - u[1]], m = meet(c, o, rel); if (!m) continue; const {n, deep, at} = m, closing = rel[0] * n[0] + rel[1] * n[1];
      if (closing > 40 && (o.crash || awake < MOST)) { const hit = strike(o, n, closing * .8, at, b.m), lost = closing * 1.1 * hit.m / (b.m + hit.m); b.v[0] -= n[0] * lost; b.v[2] -= n[1] * lost; hit.met.set(c, clock + .3); b.met.set(o, clock + .3); bits(at, n, closing); crunch(closing, clamp(1 - dist(c, me) / 1400, 0, 1)); }
      else { b.x -= n[0] * deep; b.z -= n[1] * deep; if (closing > 0) { b.v[0] -= n[0] * closing; b.v[2] -= n[1] * closing; } }
    }
    flatten(c, v, Math.atan2(b.v[2], b.v[0]));
  }

  // ---------- What you see and hear ----------
  function bits(at, n, speed) { // glass and sparks
    const count = Math.round(clamp(speed / 30, 4, 18)); for (let i = 0; i < count; i++) { const a = Math.atan2(n[1], n[0]) + rand(2.6) - 1.3, v = speed * (.15 + rand(.5)), life = .25 + rand(.4); puffs.push({x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, h: 5 + rand(16), q: .5 + rand(.9), color: pick(['#ffd97a', '#fff3d0', '#dfeef2', '#8f979c']), life, full: life}); }
    if (speed > 220) for (let i = 0; i < 4; i++) puff(at.x + rand(20) - 10, at.y + rand(20) - 10, '#8d8a88', .7);
  }
  let heard = -9; function crunch(speed, near) {
    if (!au || near <= 0 || clock - heard < .07) return; heard = clock; const t = au.ctx.currentTime, k = clamp(speed / 500, .12, 1) * near; note(au.fx, t, 120, .9 * k, .16 + .14 * k, 'triangle', .002, 38); hiss(au.fx, t, .9 * k, .12 + .2 * k, 'lowpass', 1500); hiss(au.fx, t, .4 * k, .08, 'bandpass', 2600);
    if (speed > 200) { hiss(au.fx, t + .05, .3 * k, .4, 'highpass', 4200); note(au.fx, t + .02, 340, .16 * k, .22, 'square', .002, 130); } // glass, and metal folding
  }
  function shake() { // the camera is placed afresh every frame, so this never adds up
    if (jolt < .02 || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const {camera} = view3d.kit, k = jolt * jolt * 7; camera.position.x += Math.sin(clock * 61) * k; camera.position.y += Math.sin(clock * 73 + 1) * k * .8; camera.position.z += Math.sin(clock * 67 + 2) * k;
  }
  function place(b, m) { const o = turn(b.q, [0, LOW, 0]); m.position.set(b.x - o[0], b.y - o[1], b.z - o[2]); m.quaternion.set(...b.q); } // the model's own middle is on the ground between its wheels
  const pose = (m, c) => { if (c.crash) { place(c.crash, m); if (m.beam && !upright(c.crash)) m.beam.visible = false; } else if (m.rotation.x) m.rotation.x = 0; }; // world3d.js calls this for every car it draws

  // ---------- Afterwards ----------
  function done(b) { const {c} = b; bodies.splice(bodies.indexOf(b), 1); if (c.crash !== b) return; c.crash = null; c.v = 0; if (b.lot) c.gone = false; if (b.lot || RIVALS.includes(c)) astray.add(c); }
  function park(b) { const {c} = b; if (c.at) { place(b, view3d.kit.scratch ||= new view3d.kit.T.Object3D()); view3d.kit.scratch.updateMatrix(); c.at.copy(view3d.kit.scratch.matrix); } c.gone = false; } // cars in parking lots are drawn all together, wherever their own matrix says
  function goHome(c) { Object.assign(c, {x: c.home.x, y: c.home.y, a: c.home.a}); if (c.home.at) c.at.copy(c.home.at); }
  function righted(b, dt) { // back onto its wheels
    const to = b.back ||= {t: 0, from: b.q, q: facing(b.c.a), y: b.y}; if (dot(to.from, to.q) + to.from[3] * to.q[3] < 0) to.q = to.q.map(n => -n); to.t = Math.min(1, to.t + dt / .8); const k = to.t * to.t * (3 - 2 * to.t);
    b.q = unit(to.from.map((n, i) => n + (to.q[i] - n) * k)); b.y = to.y + (LOW + depth(b.c) - to.y) * k + Math.sin(k * Math.PI) * 12; if (to.t === 1) { crunch(60, .5); done(b); }
  }
  function after(b, dt) {
    const {c} = b, ok = upright(b), d = dist(c, me), foe = race?.foe === c; b.rest += dt;
    if (foe || RIVALS.includes(c) || street?.still().includes(c)) { if (ok) done(b); else if (b.rest > (foe ? .7 : 3) || b.back) righted(b, dt); return; } // rivals and your own cars always get back on their wheels
    if (b.lot) { if (c.gone) park(b); if (ok) done(b); else if (d > 1900) done(b); return; }
    if (cops.includes(c)) { if (ok && !inWater(c)) { if (b.rest > .5 + b.hard * 1.5) done(b); } else if (!b.wrecked) { b.wrecked = true; c.wreck = clock + 25; } return; }
    if (ok && roadAt(c) && !inWater(c)) { // shaken, but it still drives: off again, whichever way it ended up facing
      if (b.rest < .6 + b.hard * 2.5) return; done(b); c.leg = null; if (Math.cos(c.a - Math.atan2(c.to.y - c.from.y, c.to.x - c.from.x)) < -.2) [c.from, c.to] = [c.to, c.from]; return;
    }
    const near = Math.min(d, ...(net?.all() || []).map(m => dist(m, c))); c.wreck = clock + 1; if (near > 1500 || (b.rest > 40 && near > 700)) { done(b); c.wreck = 0; street?.renew(c); } // towed away once you have left
  }
  // ---------- Multiplayer: whoever knocked a car loose works out how it tumbles. together.js passes that on, and here everybody else's page follows it ----------
  function follow(c, to, by) { // to: {x, y, z, q, v, asleep, hits, speed}
    const fresh = !c.crash, b = c.crash || loosen(c); if (fresh) { b.x = to.x; b.z = to.z; b.hits = to.asleep ? to.hits : to.hits - 1; } b.far = {...to, when: performance.now()}; b.by = by;
    if (to.hits > b.hits && to.speed) { const v = Math.hypot(to.v[0], to.v[2]) || 1, n = [to.v[0] / v, to.v[2] / v]; bits({x: to.x - n[0] * 18, y: to.z - n[1] * 18}, n, to.speed); crunch(to.speed, clamp(1 - dist(c, me) / 1600, 0, 1)); } b.hits = to.hits; return b;
  }
  function trail(b, dt) { // glide to where it is on the other page
    const {c, far} = b, age = Math.min(.25, (performance.now() - far.when) / 1000), x = far.x + far.v[0] * age, z = far.z + far.v[2] * age, y = Math.max(Math.min(far.y, LOW + depth(c)), far.y + far.v[1] * age - (far.y > LOW + depth(c) + 4 ? G * age * age / 2 : 0)), k = Math.hypot(x - b.x, z - b.z) > 400 ? 1 : 1 - Math.exp(-16 * dt), was = {x: b.x, y: b.z};
    b.x += (x - b.x) * k; b.y += (y - b.y) * k; b.z += (z - b.z) * k; { const s = b.q.reduce((t, n, i) => t + n * far.q[i], 0) < 0 ? -1 : 1; b.q = unit(b.q.map((n, i) => n + (far.q[i] * s - n) * k)); } b.v = far.v; b.asleep = far.asleep; c.x = b.x; c.y = b.z; c.a = heading(b); c.v = 0;
    const v = Math.hypot(b.v[0], b.v[2]); if (v > 60 && !far.driven && b.y < LOW + depth(c) + 14) { if (skids.length < 400) skids.push([was, {x: b.x, y: b.z}]); if (!upright(b) && Math.random() < dt * 30) bits(c, [-b.v[0] / v, -b.v[2] / v], 110); } if (!above(c)) flatten(c, v, Math.atan2(b.v[2], b.v[0]));
    if (b.lot) { if (!b.asleep) c.gone = true; else if (c.gone && Math.hypot(x - b.x, z - b.z) < 1) park(b); }
  }
  function release(c) { const b = c.crash; if (!b?.far) return true; const ok = upright(b); if (b.lot && c.gone) park(b); done(b); return ok; } // the other page is finished with it. Says whether it ended on its wheels
  const loose = () => bodies.filter(b => !b.far);
  function tick(dt) {
    if (view3d && !hooked) { hooked = true; view3d.hook(shake); } if (!dt) return; jolt *= Math.exp(-5 * dt);
    for (const c of astray) if (c === race?.foe || c.crash) continue; else if (!(RIVALS.includes(c) || lotCars.includes(c))) astray.delete(c); else if (dist(c, me) > 1900 && dist(c.home, me) > 1900) { goHome(c); astray.delete(c); } // rivals and parked cars are back in their spots once you are far away
    const all = new Set(movers()); if (race) all.add(race.foe);
    for (const b of [...bodies]) {
      const {c} = b; if (b.far) { trail(b, dt); continue; } if (!all.has(c) || c.crash !== b || Math.hypot(c.x - b.x, c.y - b.z) > 30) { done(b); continue; } // gone, or something else moved it
      if (c.held && upright(b)) { done(b); continue; } if (b.asleep) { after(b, dt); continue; }
      const floor = depth(c), n = Math.ceil(dt / .006), wasDry = !b.wet; b.scrape = false; b.bang = 0; for (let i = 0; i < n; i++) step(b, dt / n, floor); b.age += dt; b.wet = inWater(c) && b.y - LOW < floor + 8;
      if (b.wet) { const s = Math.exp(-2.4 * dt); b.v[0] *= s; b.v[2] *= s; b.w = b.w.map(w => w * s); if (wasDry) for (let i = 0; i < 14; i++) splash(b.x + rand(60) - 30, b.z + rand(60) - 30, .6); }
      if (b.bang > 90) crunch(b.bang, clamp(1 - dist(c, me) / 1200, 0, .8));
      { const o = {x: b.x, y: b.z, vx: b.v[0], vy: b.v[2]}; if (b.y - LOW < 70) walls(o, 20, (nx, ny, deep) => { o.x += nx * deep; o.y += ny * deep; const v = o.vx * nx + o.vy * ny; if (v < 0) { o.vx -= nx * v * 1.3; o.vy -= ny * v * 1.3; if (v < -60) { crunch(-v, clamp(1 - dist(c, me) / 1200, 0, .8)); bits({x: o.x - nx * 18, y: o.y - ny * 18}, [nx, ny], -v); } } }); keepIn(o); [b.x, b.z, b.v[0], b.v[2]] = [o.x, o.y, o.vx, o.vy]; }
      const v = Math.hypot(b.v[0], b.v[2]); if (b.touch && v > 60 && skids.length < 400) { skids.push([{x: c.x, y: c.y}, {x: b.x, y: b.z}]); if (b.scrape && Math.random() < dt * 30) bits(c, [-b.v[0] / v, -b.v[2] / v], 110); }
      c.x = b.x; c.y = b.z; c.a = heading(b); spill(b);
      b.still = b.touch && v < 9 && Math.abs(b.v[1]) < 12 && Math.hypot(...b.w) < .35 ? b.still + dt : 0; if (b.still > .25 || b.age > 12) { b.asleep = true; b.v = [0, 0, 0]; b.w = [0, 0, 0]; }
    }
  }
  const busy = c => !!c.crash && !(c.crash.asleep && upright(c.crash)); // nobody can get into it like this
  return {thump, blow, jar, follow, release, loose, facing, LOW, depth, ram, tick, pose, busy, above, list: () => bodies.map(b => b.c), cars: () => bodies.filter(b => b.lot && b.c.gone).map(b => b.c), size: sizeOf, movers, speedOf};
})();

'use strict';
// Police on foot. When you are on foot too, officers stop their cars nearby, get out and run after you. They arrest you if they can hold on to you,
// and now and then one stops to aim and shoot. Guns and fists both work on them. If you drive off, they run back to their cars.
// They are a little quicker than you walk and slower than you run, even if you never lift or have had a beer. They never follow you into a building: they wait outside
// index.html drives the police cars (updatePolice). A car has crew: how many officers are sitting in it. Officers have the same fields as anybody else on foot
police = (() => {
  const LIFE = 3 /* pistol shots */, BLOWS_TO_DROP = 4, MOST = 8, SPOT = 440 /* how far they notice you */, GRAB = 40, RANGE = 400, WAIT = 130 /* how far from the door they wait */, PACE = level => FEET.walk + level /* you walk at 100 and run at 150, before any gym, or at 112 after a beer */, NAVY = '#1d2742';
  let officers = [], nextShot = 0;
  const alive = () => officers.filter(p => !p.down), ours = c => officers.filter(p => !p.down && p.car === c), afoot = () => me.foot && !me.ride && !me.boat && !air?.busy();
  const indoors = () => !!inside || !!(street?.gate() && street.busy()); // in a building, or still coming out of its door
  const manned = c => c.crew > 0 || ours(c).length > 0; // is anybody left to drive this car
  const wet = p => !roadAt(p) && inRiver(p);
  const solid = (x, y, r = 0) => near9({x, y}).some(b => { const q = inward(b, {x, y}); return Math.abs(b.x - q.x) < b.w + r && Math.abs(b.y - q.y) < b.d + r; }) || LANDMARKS.some(l => Math.hypot(l.x - x, l.y - 30 - y) < 110 + r) || SHOPS.some(s => { const q = inward(s, {x, y}); return s.type !== 'weed' && Math.abs(s.x - q.x) < SHOP_HALF(s) + r && q.y > s.y - 76 - r && q.y < s.y - 2 + r; });
  function clearShot(p, q) { const d = dist(p, q), n = Math.ceil(d / 14); if ([...traffic, ...RIVALS, ...cops].some(c => Math.abs(c.x - p.x) < d + 24 && Math.abs(c.y - p.y) < d + 24 && segDist(c, {a: p, b: q}) < 22)) return false; for (let i = 1; i < n; i++) { const x = p.x + (q.x - p.x) * i / n, y = p.y + (q.y - p.y) * i / n; if (solidAt(x, y) || solid(x, y)) return false; } return true; } // cars are cover, and solidAt is whatever else stops a bullet
  const beside = (c, side, out) => ({x: c.x + Math.cos(c.a) * 2 + Math.sin(c.a) * out * side, y: c.y + Math.sin(c.a) * 2 - Math.cos(c.a) * out * side}); // side 1 is the driver's

  // ---------- In and out of the car ----------
  const roomy = (c, side) => { const p = beside(c, side, 36); return !solid(p.x, p.y, 8) && !wet(p); }, door = (c, side) => roomy(c, side) || !roomy(c, -side) ? side : -side; // not into a wall or the river
  const recruit = (c, side) => ({...beside(c, side, 14), a: c.a - Math.PI / 2 * side, car: c, side, uniform: true, shirt: NAVY, style: 'shirt', pants: '#161c2e', shoes: '#14151a', skin: pick(SKIN), hair: pick(HAIR.slice(0, 3)), ...pick([{sex: 'm', cut: 'short'}, {sex: 'm', cut: 'fade'}, {sex: 'f', cut: 'bun'}, {sex: 'f', cut: 'pony'}]), step: 0, vx: 0, vy: 0, panic: 0, down: 0, life: LIFE, reload: 1 + rand(1.5), hold: 0, aim: 0});
  function getOut(c) {
    c.v = 0; c.empty = true; for (let i = 0; i < c.crew; i++) officers.push(Object.assign(recruit(c, door(c, i ? -1 : 1)), {move: {t: 0, way: 1}, act: 'getin', bend: 1})); c.crew = 0;
    if (!save.footcops) { save.footcops = true; say('Police on foot', 'Run, or fight back with your fists or your gun.', 5); }
  }
  function pulledOut(c) { // you are stealing their car. street.js moves the driver, and a partner gets out on the other side
    const [p, mate] = [recruit(c, 1), c.crew > 1 && recruit(c, -1)]; Object.assign(p, {act: 'getin', bend: 1, held: true, car: null}); officers.push(p); if (mate) officers.push(Object.assign(mate, {car: null, move: {t: 0, way: 1}, act: 'getin', bend: 1})); c.crew = 0; return p;
  }
  function moving(p, dt) { // climbing out, or back in
    const {move: m, car: c, side} = p, at = c || m.from; m.from = {x: at.x, y: at.y, a: at.a}; m.t = Math.min(1, m.t + dt / .45); const k = m.way > 0 ? m.t : 1 - m.t, s = beside(at, side, 14 + 22 * k); p.x = s.x; p.y = s.y; p.bend = 1 - k; p.a = at.a - Math.PI / 2 * side; if (c && side > 0) c.ajar = m.t < 1 ? Math.sin(m.t * Math.PI) : 0;
    if (m.t < 1) return; p.move = p.act = null; if (m.way < 0) { p.gone = true; if (c) { c.crew++; c.empty = false; } }
  }

  // ---------- Running: straight there, and around whatever is in the way ----------
  function run(p, to, speed, dt) {
    const was = wet(p), want = Math.atan2(to.y - p.y, to.x - p.x), open = (a, r = 12) => { for (const d of [12, 28]) { const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (solid(x, y, r) || (wet({x, y}) && !wet(p))) return false; } return true; };
    let go = null; if (open(want)) { if (clock > (p.keep || 0)) p.turn = 0; go = want; } else {
      const tries = p.turn ? [p.turn] : [1, -1]; for (let k = 1; k < 7 && go === null; k++) for (const s of tries) if (open(want + s * k * .42)) { go = want + s * k * .42; p.turn = s; p.keep = clock + 1; break; }
      if (go === null) for (let k = 0; k < 8 && go === null; k++) for (const s of p.turn ? [p.turn, -p.turn] : [1, -1]) if (open(want + s * k * .4, 1)) { go = want + s * k * .4; break; } // a tight gap: squeeze through
    }
    if (p.slip > clock) for (const k of [0, .4, .8, 1.2]) { go = want + p.slide + Math.sign(p.slide) * k; if (open(go)) break; } if (go === null) return; const x = p.x, y = p.y; p.a += clamp(angle(go - p.a), -9 * dt, 9 * dt); p.x += Math.cos(go) * speed * dt; p.y += Math.sin(go) * speed * dt; p.vx = p.vy = 0;
    for (const q of officers) { const d = dist(p, q); if (q !== p && !q.down && d > 0 && d < 20) { const n = Math.min((20 - d) * .5, 90 * dt); p.x += (p.x - q.x) / d * n; p.y += (p.y - q.y) / d * n; } } bump(p, 12, 26); if (!was && wet(p)) { p.x = x; p.y = y; } p.swim = wet(p); // they stay on the bank
    const gone = Math.hypot(p.x - x, p.y - y); p.step += Math.min(gone, speed * dt) / strideOf(speed); p.jam = gone < speed * dt * .35 ? (p.jam || 0) + dt : 0; if (p.jam > .35) { p.jam = 0; p.slip = clock + .6; p.slide = (Math.random() < .5 ? 1 : -1) * 1.5; } // caught on a car or a pump
    if (clock > (p.check || 0)) { const d = dist(p, to); if (p.check && p.was - d < 25 && d > 60 && dist(to, p.goal) < 60) { p.way = -(p.way || p.turn || 1); p.slip = clock + 1.3; p.slide = p.way * 1.7; } p.check = clock + 4.5; p.was = d; p.goal = {x: to.x, y: to.y}; } // getting nowhere: try the other way around for a while
  }

  // ---------- Chasing and shooting ----------
  function shoot(p) {
    const a = Math.atan2(me.y - p.y, me.x - p.x) + (rand(1) - .5) * (Math.hypot(me.vx, me.vy) > 106 ? .36 : .17); p.a = a; gunshot(.45); puff(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, '#ffd23f', .08); bullets.push({x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16, a, life: .45, cop: true});
  }
  function chase(p, level, dt) { // true while this officer has hold of you
    const within = indoors(), d = dist(p, me), sees = !within && d < SPOT && clock - seenTime < .1, armed = me.gun && !within, slow = !aboard() || Math.hypot(me.vx, me.vy) < 70, face = () => { p.a += clamp(angle(Math.atan2(me.y - p.y, me.x - p.x) - p.a), -10 * dt, 10 * dt); };
    if (p.aim) { p.gun = true; face(); if (clock < p.aim) return false; if (sees && clearShot(p, me)) shoot(p); p.aim = 0; p.rest = clock + .25; p.reload = 3.4 - level * .35 + rand(2); nextShot = clock + 4.2 - level * .5; return false; }
    if (p.rest > clock) { face(); return false; } p.gun = armed && sees && d < RANGE;
    if (sees) p.reload -= dt; if (sees && p.reload < 0 && clock > nextShot && d > 55 && d < RANGE && afoot() && clearShot(p, me)) { p.aim = clock + .5; nextShot = clock + .7; return false; }
    if (sees && d < (armed ? 95 : 24) && clearShot(p, me)) { face(); return !armed && d < GRAB && slow; } // they keep their distance from a gun, and come right up to you without one
    const to = within || sees || !seenAt ? me : seenAt; if (dist(p, to) > (within ? WAIT : 20)) run(p, to, PACE(level), dt); return sees && !armed && d < GRAB && slow;
  }
  function tick(dt) { // returns how many officers have hold of you
    const level = stars(); let holding = 0; if (!dt) return 0;
    for (const p of officers) {
      if (p.down) { if (clock > p.down) p.stun ? arsenal.wake(p) : p.gone = true; continue; } if (p.car && (!cops.includes(p.car) || p.car.wreck > clock)) p.car = null; if (p.held) continue; if (p.act === 'getin' && !p.move) p.act = null;
      const d = dist(p, me); if (d > 1900 || (d > 1000 && (!level || !p.car))) { p.gone = true; continue; } if (p.move) { moving(p, dt); continue; }
      if (!me.foot && !me.boat && !me.under && d < 30 && Math.hypot(me.vx, me.vy) > 110) { const v = Math.hypot(me.vx, me.vy); kill(p); gore?.struck(p, v, Math.atan2(me.vy, me.vx)); me.vx *= .9; me.vy *= .9; continue; }
      if (p.hurt && clock - p.hurt.at < .6) { const k = 1 - (clock - p.hurt.at) / .6; p.aim = 0; p.x += Math.cos(p.hurt.a) * 55 * k * k * dt; p.y += Math.sin(p.hurt.a) * 55 * k * k * dt; bump(p, 12, 26); continue; }
      if (!level) { p.gun = false; p.aim = 0; continue; }
      if (!afoot() && p.car && (d > 120 || Math.hypot(me.vx, me.vy) > 120)) { p.gun = false; p.aim = 0; const door = beside(p.car, p.side, 36); if (dist(p, door) < 16 || (dist(p, door) < 50 && p.jam > .2)) { p.move = {t: 0, way: -1}; p.act = 'getin'; } else run(p, door, PACE(5), dt); continue; } // you are driving: back to the car
      if (chase(p, level, dt)) holding++;
    }
    officers = officers.filter(p => !p.gone); return holding;
  }

  // ---------- Cars: when to stop and let them out ----------
  function park(c, sees, dt) { // called for each police car that is after you. True when it should not drive on
    c.crew ??= stars() >= 3 ? 2 : 1; if (c.held) { c.v = 0; return true; } if (!c.crew) { c.v = Math.max(0, c.v - 600 * dt); return true; } if (ours(c).length) { c.v = 0; return true; } // waiting for a partner
    if (!afoot() || !(sees || inside)) return false; const d = dist(c, me), stop = d < 240 + c.v * c.v / 1200 || (d < 620 && (c.stuck > .8 || (!wet(c) && wet({x: c.x + Math.cos(c.a) * (50 + c.v * c.v / 1200), y: c.y + Math.sin(c.a) * (50 + c.v * c.v / 1200)})))); // or at the edge of the water
    if (!stop && !c.stopping) return false; if (d > 620) { c.stopping = false; return false; }
    c.stopping = true; c.v = Math.max(0, c.v - 650 * dt); c.x += Math.cos(c.a) * c.v * dt; c.y += Math.sin(c.a) * c.v * dt; if (c.v < 5) { c.stopping = false; if (alive().length < MOST) getOut(c); } return true;
  }

  // ---------- Fighting them ----------
  function kill(p) { p.down = clock + 25; p.gun = false; p.aim = 0; p.act = p.move = null; if (p.car) p.car.ajar = 0; p.car = null; crime(.5); }
  function shot(p, b) { // one of your bullets hits an officer
    p.life -= b.power || 1; if (p.life > .01) { crime(.1); p.hurt = {at: clock, n: 1, a: b.a, back: Math.cos(angle(b.a - p.a)) > 0}; gore?.spray(p.x, p.y, 22, b.a, 9, 130, .8); return; } kill(p); if (gore) gore.shot(p, b.a);
  }
  function punched(p, n, a, force = 1) { crime(BLOWS[n].crime); p.blows = (p.blows || 0) + force; if (p.blows < BLOWS_TO_DROP - .01) return; kill(p); gore?.floor(p, a); }
  const has = p => p.uniform && officers.includes(p);
  return {clearShot, tick, park, manned, getOut, pulledOut, shot, punched, has, alive, all: () => officers, sees: () => officers.some(p => !p.down && dist(p, me) < SPOT), indoors, near: r => officers.some(p => !p.down && dist(p, me) < r), clear: all => { officers = all ? [] : officers.filter(p => p.down); }};
})();

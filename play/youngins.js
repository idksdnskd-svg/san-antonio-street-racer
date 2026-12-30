'use strict';
// Ptt Youngin$, the gang on the northeast edge of Houston. Ten of them hang out at a run-down house where Telephone Road ends, most of them inside its open garage.
// They leave you alone until you pull out a gun near their garage, or attack them. Then they shoot at you with assault rifles, and only at you: never at people in the street or at a friend who kept their gun away.
// They never leave the property: each one only steps to his own spot at the front of it, and goes back to chilling once you put the gun away or leave.
// Runs after parks.js, so no park, parking lot or street tree moved to make room. youngins3d.js builds the house, police.js has the officers who do chase you
youngins = (() => {
  const NAME = 'Ptt Youngin$', X = 62840, Y = 13800; // the front corner between the house and the garage. The front faces west, toward the road
  const SEEN = 300 /* how close to the garage you can pull out a gun before they shoot */, REACH = 560 /* how far they keep shooting once they are angry */, CALM = 4 /* seconds until they relax */, AT_ONCE = 3 /* how many fire at the same moment */;
  const HARM = {foot: .032, car: .018} /* what one bullet takes from your health */, LIFE = 3 /* pistol shots */, BLOWS_TO_DROP = 4, BACK = 240 /* seconds until somebody new takes the place of one who went down */;
  // Spots on the property are [u, v]: u runs along the front, with the house below 0 and the garage above it, and v comes out of the front toward the road
  const at = (u, v) => ({x: X - v, y: Y + u}), way = (u, v) => Math.atan2(u, -v), GARAGE = {w: 120, deep: 130, open: [9, 111], tall: 56}, HOUSE = {w: 150, back: -124, front: -12, tall: 50}, MOUTH = at(60, 0), LOT = {u0: -172, u1: 152, v0: -146, v1: 172};

  // ---------- The ground they own ----------
  const yard = {x0: X - LOT.v1, x1: X - LOT.v0, y0: Y + LOT.u0, y1: Y + LOT.u1};
  for (let i = buildings.length - 1; i >= 0; i--) { const b = buildings[i], w = b.tree ? 34 : b.w + 14, d = b.tree ? 34 : b.d + 14; if (b.x + w < yard.x0 || b.x - w > yard.x1 || b.y + d < yard.y0 || b.y - d > yard.y1) continue; buildings.splice(i, 1); const c = cells.get(cellKey(b.x, b.y)); if (c?.includes(b)) c.splice(c.indexOf(b), 1); }
  YARDS.push(yard);
  function solid(u0, u1, v0, v1, tall) { // a wall or a piece of furniture you cannot walk through
    const n = Math.ceil((u1 - u0) / 100), m = Math.ceil((v1 - v0) / 100), d = (u1 - u0) / n / 2, w = (v1 - v0) / m / 2; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = at(u0 + (i * 2 + 1) * d, v0 + (j * 2 + 1) * w), b = {...p, w, d, h: 0, tall, solid: true}, k = cellKey(b.x, b.y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); }
  }
  const {w: GW, deep: GD, open: [O0, O1]} = GARAGE; solid(-HOUSE.w, 0, HOUSE.back, HOUSE.front, 84); solid(0, 6, -GD, 0, 56); solid(GW - 6, GW, -GD, 0, 56); solid(6, GW - 6, -GD, -GD + 6, 56); solid(6, O0, -6, 0, 56); solid(O1, GW - 6, -6, 0, 56);
  solid(20, 72, -122, -100, 14); solid(68, 90, -66, -48, 13); solid(98, 113, -124, -108, 34); /* the couch, the table and the fridge */ solid(LOT.u0, LOT.u0 + 3, -130, 60, 15); solid(LOT.u1 - 3, LOT.u1, -130, 60, 15); // the fence only stops you at the sides
  const ride = {...at(136, 62), a: Math.PI, color: '#1f6b45', stripe: '#d9b04a', kind: 'low', v: 0, vx: 0, vy: 0}; lotCars.push(ride); // their lowrider. Like any parked car, you can take it

  // ---------- The ten of them, all grown men. chill: where he hangs out, which way he faces there and what he does. post: where he shoots from ----------
  const CREW = [
    [[34, -106], [0, 1], 'sit', [30, -12], {wear: 'hoodie-bolt.jeans-ripped.high-black.beanie', shirt: '#1b1c22', skin: SKIN[2], hair: HAIR[2], cut: 'fade', beard: true}],
    [[57, -106], [.2, 1], 'sit', [56, -6], {wear: 'tee.puffer-black.joggers-track.sneakers', shirt: '#1f2126', skin: SKIN[2], hair: HAIR[0], cut: 'afro'}],
    [[61, -57], [1, 0], 'crate', [78, -10], {wear: 'hoodie-texas.jeans-black.sneakers-black.cap-black', shirt: '#9a9ea3', skin: SKIN[1], hair: HAIR[0], cut: 'short', beard: true}],
    [[97, -57], [-1, 0], 'crate', [101, -12], {wear: 'tee.track-black.joggers-track.high-black', shirt: '#1e1e23', skin: SKIN[2], hair: HAIR[2], cut: 'curls'}],
    [[92, -92], [-.4, 1], 'talk', [104, 18], {wear: 'tee-red.jeans-ripped.high-red.snap', shirt: '#cc1f2d', skin: SKIN[2], hair: HAIR[2], cut: 'fade', beard: true}],
    [[24, -44], [1, -.1], 'talk', [14, 20], {wear: 'jersey.shorts-hoops.high-black', shirt: '#5b2a86', skin: SKIN[2], hair: HAIR[0], cut: 'mohawk'}],
    [[50, -40], [-1, -.2], 'talk', [42, 24], {wear: 'hoodie-royal.jeans.sneakers-royal.cap-back', shirt: '#1c4fa3', skin: SKIN[3], hair: HAIR[0], cut: 'short', beard: true}],
    [[84, 24], [1, .3], 'talk', [74, 34], {wear: 'tee.coach.olive.sneakers-black.way-black', shirt: '#1c1c22', skin: SKIN[2], hair: HAIR[2], cut: 'bald', beard: true}],
    [[107, 30], [-1, .2], null, [110, 48], {wear: 'tee.bomber-green.jeans-black.high-black.beanie', shirt: '#2f6b3c', skin: SKIN[1], hair: HAIR[0], cut: 'short', beard: true}],
    [[-52, 14], [.3, 1], 'stoop', [-40, 34], {wear: 'henley.cargo-camo.work.bucket', shirt: '#8f959b', skin: SKIN[2], hair: HAIR[0], cut: 'curls', beard: true}]
  ].map(([chill, face, act, post, look], i) => ({i, chill: at(...chill), faces: way(...face), act9: act, post: at(...post), sex: 'm', ...look, holds: 'carbine', common: true, lod: 130 /* people.js builds each look once, and draws the simple one from this far away */}));
  const LIFTS = {sit: 3.4, crate: 3, stoop: 4}; // how high each kind of seat is
  function rest(p) { Object.assign(p, {act: p.act9 in LIFTS ? null : p.act9, sit: p.act9 in LIFTS ? 1 : 0, lift: LIFTS[p.act9] || 0, a: p.faces, gun: false}); }
  function born(p) { Object.assign(p, {...p.chill, step: 0, vx: 0, vy: 0, down: 0, due: 0, stun: false, fall: null, hurt: null, wound: null, air: 0, blows: 0, blowsAt: 0, life: LIFE, cash: 20 + Math.floor(rand(60)), burst: 0, next: 0, ready: 0, mine: false}); rest(p); }
  const foes = new Map(); /* who they are after, and until when */ let warned = false, swept = false; const alive = () => CREW.filter(p => !p.down), has = p => CREW.includes(p); CREW.forEach(born);

  // ---------- Who they can see ----------
  const home = p => dist(p, MOUTH), open = () => !inside && !air?.busy() && !street?.busy() && health > 0;
  const marks = () => [...(open() ? [me] : []), ...(net?.all() || []).filter(m => !m.gone && !m.away)].filter(p => home(p) < REACH).sort((a, b) => home(a) - home(b));
  function clear(p, q) { const d = dist(p, q), n = Math.ceil(d / 11); for (let i = 1; i < n; i++) if (i * 11 > 12 && d - i * 11 > 14 && solidAt(p.x + (q.x - p.x) * i / n, p.y + (q.y - p.y) * i / n)) return false; return true; } // walls and parked cars are cover
  const angry = () => foes.size > 0;
  function anger(q = me) { // q is after them: everybody up
    if (!angry()) for (const p of CREW) { p.ready = clock + (p.i > 6 ? .1 : .25) + rand(p.i > 6 ? .25 : .8); p.next = 0; p.burst = 0; } foes.set(q, clock + CALM);
  }

  // ---------- What they do ----------
  function walk(p, to, speed, dt) { // true once he is there
    const d = dist(p, to); if (d < 3) return true; const a = Math.atan2(to.y - p.y, to.x - p.x), go = Math.min(d, speed * dt); p.sit = p.lift = 0; p.act = null; p.a += clamp(angle(a - p.a), -11 * dt, 11 * dt); p.x += Math.cos(a) * go; p.y += Math.sin(a) * go; p.step += go / strideOf(speed); return false;
  }
  function shoot(p, q) { // one round. He leads you a little, and not always by the right amount
    const d = dist(p, q), t = d / 1300 * (.5 + rand(.6)), a = Math.atan2(q.y + (q.vy || 0) * t - p.y, q.x + (q.vx || 0) * t - p.x) + rand(.13) - .065; p.a = a; const x = p.x + Math.cos(a) * 22, y = p.y + Math.sin(a) * 22;
    gunshot(.5 * clamp(1.15 - dist(p, me) / 900, .12, 1), 'carbine'); puff(x, y, '#ffd23f', .07); bullets.push({x, y, a, life: REACH * 1.15 / 1300, cop: true, gun: 'carbine', harm: me.foot ? HARM.foot : HARM.car, foe: q}); for (const o of people) if (!o.down && dist(o, p) < 420) scare(o, 3);
  }
  function fight(p, list, dt) {
    if (clock < p.ready) return; p.sit = p.lift = 0; p.act = null; p.gun = true; const there = walk(p, p.post, FEET.run, dt), q = list[0]; if (!there || !q) return;
    p.a += clamp(angle(Math.atan2(q.y - p.y, q.x - p.x) - p.a), -9 * dt, 9 * dt); if (clock < p.next) return;
    if (!p.burst) { if (CREW.filter(o => !o.down && o.burst).length >= AT_ONCE) return; const seen = list.find(o => clear(p, o)); if (!seen) { p.next = clock + .4 + rand(.3); return; } p.burst = 3 + Math.floor(rand(3)); p.prey = seen; }
    if (!list.includes(p.prey)) { p.burst = 0; return; } shoot(p, p.prey); p.next = clock + (--p.burst ? .11 : .8 + rand(1.3)); // then he lets the others have a go
  }
  function tick(dt) {
    if (!dt) return; const far = home(me);
    for (const p of CREW) {
      if (!p.down) continue; if (p.stun && clock > p.down) { arsenal.wake(p); p.stun = false; p.ready = clock + .6; continue; } if (me.foot && !inside && p.cash && !p.stun && dist(p, me) < 34) { save.cash += p.cash; say('Picked up $' + p.cash, '', 2); p.cash = 0; }
      if (clock > p.due && far > 1500) born(p);
    }
    if (far > 2400) { if (angry()) { foes.clear(); for (const p of alive()) { Object.assign(p, p.chill); rest(p); } } return; }
    if (!warned && far < 1000 && open() && clock > msgUntil) { warned = true; say(NAME + ' turf', 'Keep your gun away near their garage and they leave you alone. Pull it out and they shoot.', 5); }
    const near = marks(); if (alive().length) for (const q of near) if (q.foot && q.gun && home(q) < (foes.has(q) ? REACH : SEEN)) anger(q); // only a player with a gun out
    for (const [q, until] of foes) if (until < clock) foes.delete(q); const list = near.filter(q => foes.has(q)), up = angry();
    for (const p of CREW) {
      if (p.down) continue; const v = Math.hypot(me.vx, me.vy); if (open() && !me.foot && !me.boat && dist(p, me) < 30 && v > 110) { kill(p); gore?.struck(p, v, Math.atan2(me.vy, me.vx)); me.vx *= .9; me.vy *= .9; continue; }
      if (p.hurt && clock - p.hurt.at < .45) { p.burst = 0; continue; } // reeling from a hit
      if (up) fight(p, list, dt); else { p.gun = false; p.burst = 0; if (p.sit || p.act === p.act9 && dist(p, p.chill) < 1) continue; if (walk(p, p.chill, 62, dt)) { Object.assign(p, p.chill); rest(p); } }
    }
  }

  // ---------- Fighting back. The police do not come running for this gang ----------
  function kill(p, by = me) {
    Object.assign(p, {down: clock + BACK, due: clock + BACK, stun: false, gun: false, act: null, sit: 0, lift: 0, burst: 0, mine: by === me}); anger(by);
    if (!alive().length && !swept) { swept = true; say(`You took down all of ${NAME}`, 'The house is quiet for now. New ones move in after a few minutes.', 6); } else if (alive().length) swept = false;
  }
  function shot(p, b) { // one of your bullets hits him
    p.life -= b.power || 1; if (p.life > .01) { p.hurt = {at: clock, n: 1, a: b.a, back: Math.cos(angle(b.a - p.a)) > 0}; gore?.spray(p.x, p.y, 22, b.a, 9, 130, .8); return anger(); } kill(p); gore?.shot(p, b.a);
  }
  function punched(p, a, force = 1) { anger(); if (p.blows < BLOWS_TO_DROP - .01) return; kill(p); gore?.floor(p, a); }
  function heard(from) { if (home(from) < SEEN) anger(from); }

  // Friends near each other see the same ones go down. What travels is one number, with a bit for each of the ten that you took down yourself
  const met = new WeakMap(); addEventListener('load', () => net?.channel('yg', {
    write: () => CREW.reduce((n, p) => n | (p.down && p.mine && !p.stun ? 1 << p.i : 0), 0) || undefined,
    read: (m, v) => { const now = Number.isInteger(v) && v > 0 && v < 1024 ? v : 0, was = met.get(m) || 0; met.set(m, now); for (const p of CREW) if ((now & ~was) >> p.i & 1 && !p.down) { kill(p, m); p.cash = 0; if (dist(p, me) < 2400) gore?.shot(p, rand(TAU)); } }
  }));

  const folks = () => inside || home(me) > 2400 ? [] : CREW.filter(p => !p.down || p.stun || clock < p.due - BACK + 25);
  const spot = {name: NAME, x: MOUTH.x, y: MOUTH.y, foot: {x: 62180, y: 13884}, kerb: {x: 62150, y: 13800}, note: 'Their garage is at the end of the road. Keep your gun away when you get close.', rank: 0, color: '#17161a'}; // picking it on the map leaves you down the street, out of range
  function fresh() { foes.clear(); warned = swept = false; CREW.forEach(born); } // another saved game
  return {NAME, X, Y, LOT, GARAGE, HOUSE, MOUTH, CREW, SEEN, REACH, at, yard, tick, folks, alive, has, shot, punched, heard, fresh, spot, stunned: () => anger(), angry, lamps: [at(24, 12), at(60, -40), at(-75, 20)]};
})();

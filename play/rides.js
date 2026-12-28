'use strict';
// Riding with friends: getting into a friend's car, or onto the back of their motorcycle, and going along while they drive.
// The friend's page moves the car and yours only says which seat you are in, so everybody near you sees the same thing. rides3d.js draws the passengers.
// Two things travel with every note in net.js: 'rd' is whose car you are in, which seat, and how far you are, and 'rn' lists who you do not want in your car
rides = (() => {
  const WALKING = 0, DOOR = 1, SITTING = 2, NEAR = 95, SLOW = 90 /* a friend has to slow down this much to pick you up */, SIDE = [-1, -1, 1] /* the side each seat's door is on: 1 is the driver's */, KEPT_OUT = 45, KNOWS = 2 /* the first version of net.js's notes whose players are sure to see passengers */;
  const refused = new Map(); // friends you dropped off, and when they may get in again
  let boarding = null, leaving = null;
  const seatsOf = c => isBike(c) ? 1 : ['pickup', 'c1500', 'sport'].includes(bodyOf(c.kind)) ? 1 : 3, all = () => net?.on() ? net.all() : [], driving = c => c === me ? !me.foot && !me.boat : !c.foot && !c.boat && !c.gone && !c.where;
  const mine = () => me.ride ? [me.ride.m.id, me.ride.seat, SITTING] : boarding ? [boarding.m.id, boarding.seat, boarding.stage] : undefined;
  const taken = m => all().filter(q => q.fare?.to === m.id).map(q => q.fare.seat), room = m => { const full = taken(m); for (let i = 0; i < seatsOf(m); i++) if (!full.includes(i)) return i; return -1; };
  const unwanted = m => !!m.shuts?.includes(net.id());

  // ---------- Which friend could take you along ----------
  function reach() {
    if (!me.foot || me.ride || inside || race || me.swim || me.boat || me.fishing || campus?.busy() || boss?.busy() || runover?.busy()) return null;
    const m = all().filter(m => driving(m) && m.v < SLOW && dist(m, me) < NEAR && !unwanted(m) && !net.quiet(m) && room(m) >= 0).sort((a, b) => dist(a, me) - dist(b, me))[0]; if (!m) return null;
    const other = street?.reach(); return other && dist(other.car, me) < dist(m, me) - 20 ? null : m; // a friend who pulls up wins from a car that happens to stand a bit closer
  }
  const label = () => { if (me.ride) return isBike(me.ride.m) ? 'Get off' : 'Get out'; const m = street?.busy() ? null : reach(); return m ? controls?.touch() ? 'Ride along' : `Ride with ${m.name}` : ''; };

  // ---------- Getting in ----------
  function board() { // F on foot. True when a friend is taking you along
    const m = reach(), {play, cancel, walk, place, seat, clunk} = street.scene; if (!m || street.busy()) return false;
    if (m.version < KNOWS) { say(`${m.name} has an older version of the game`, `On their screen you would run behind the car. Ask them to reload the game and join again, then hop in.`, 7); return true; }
    const n = room(m), side = SIDE[n], bike = isBike(m), at = (out, along = -3) => seat(m, side * out, along);
    const dx = me.x - m.x, dy = me.y - m.y, u = dx * Math.cos(m.a) + dy * Math.sin(m.a), v = (dx * Math.sin(m.a) - dy * Math.cos(m.a)) * side, end = u >= 0 ? 48 : -48, path = []; if (v < 18) { if (Math.abs(u) < 40) path.push(at(Math.min(v, -28), end)); path.push(at(34, end)); } path.push(at(34)); // around the car to the right door
    const lost = () => { if (all().includes(m) && driving(m) && dist(m, me) < 125 && m.v < SLOW * 2 && !unwanted(m)) return false; boarding = null; cancel(); say(`${m.name} drove off`, 'Catch them the next time they stop.', 3); return true; }, step = s => { const go = s.go; s.go = k => { if (!lost()) go.call(s, k); }; return s; };
    street.bye(); if (cozy?.busy()) cozy.clear(); boarding = {m, seat: n, stage: WALKING};
    play([step(walk(path, 290)), step({t: bike ? .1 : .32, begin() { boarding.stage = DOOR; net.hurry(); me.act = 'open'; if (!bike) clunk(); }, go() { me.a += angle(Math.atan2(m.y - me.y, m.x - me.x) - me.a) * .3; }, end() { me.act = null; }}),
      step({t: .36, begin() { me.act = 'getin'; }, go(k) { const e = k * k * (3 - 2 * k), s = at(34 - (bike ? 26 : 21) * e, -3 - (bike ? 4 : 0) * e); me.bend = bike ? 0 : e; place(s.x, s.y, m.a); me.hidden = k > .85; }, end() { cancel(); boarding = null; sit(m, n); }})]); return true;
  }
  function sit(m, seat) {
    Object.assign(me, {ride: {m, seat, since: clock, v: m.v, push: 0, at: {x: m.x, y: m.y, a: m.a, kind: m.kind}}, hidden: true, gun: false, fight: null, act: null, hop: 0, leap: null, swim: false, under: false}); net.hurry();
    say(`Riding with ${m.name}`, isBike(m) ? 'Hold on tight! Press F to get off when they slow down.' : 'They are driving. Press F to get out when they slow down.', 4);
  }

  // ---------- Along for the ride, and getting out ----------
  function hold(dt) { // walkMe calls this first. True while a friend is driving you
    const r = me.ride; if (!r) return false; const {m} = r;
    if (!all().includes(m) || !driving(m)) { getOut(); return true; } if (unwanted(m)) { getOut(); say(`${m.name} dropped you off`, 'You can ride with them again later.', 4); return true; }
    const clash = all().some(q => q.fare?.to === m.id && q.fare.seat === r.seat && q.id < net.id()); if (clash || r.seat >= seatsOf(m)) { const n = room(m); if (n < 0) { getOut(); say('That seat is taken', `There is no more room with ${m.name}.`, 4); return true; } r.seat = n; r.since = clock; } // two people got in at once, or your friend changed cars
    if (dt) { r.push += (clamp((m.v - r.v) / dt, -900, 900) - r.push) * Math.min(1, dt * 5); r.v = m.v; } Object.assign(r.at, {x: m.x, y: m.y, a: m.a, kind: m.kind});
    Object.assign(me, {x: m.x, y: m.y, a: m.a, vx: m.vx, vy: m.vy, hidden: true}); if (dt) sightsee(); return true;
  }
  function leave() { // F in a friend's car
    if (!me.ride) return false; if (me.ride.m.v > 150) say('Too fast', `Wait until ${me.ride.m.name} slows down.`); else getOut(); return true;
  }
  function getOut() {
    const {m, seat: n, at} = me.ride, {play, place, seat, clunk, clear} = street.scene, bike = isBike(at), live = () => all().includes(m) && driving(m) && dist(m, at) < 300 ? Object.assign(at, {x: m.x, y: m.y, a: m.a}) : at;
    const side = clear(seat(at, SIDE[n] * 36, 0), null) || !clear(seat(at, -SIDE[n] * 36, 0), null) ? SIDE[n] : -SIDE[n], put = k => { const e = k * k * (3 - 2 * k), c = live(), s = seat(c, side * (13 + 23 * e), 1 - e); me.bend = bike ? 0 : 1 - e; place(s.x, s.y, c.a + Math.PI / 2 * -side * e); };
    me.ride = null; me.vx = me.vy = 0; leaving = {m, side, until: clock + .5}; net?.hurry?.();
    play([{t: bike ? .05 : .26, begin() { if (!bike) clunk(); me.hidden = true; }, go() { const c = live(); place(c.x, c.y, c.a); }}, {t: .34, begin() { me.hidden = false; me.act = 'getin'; }, go: put, end() { me.act = null; me.bend = 0; bump(me, 12, 30); }}]);
  }
  function drop() { boarding = leaving = null; if (me.ride) { me.ride = null; me.hidden = false; me.vx = me.vy = 0; } } // you are somewhere else now

  // ---------- Your own passengers ----------
  const aboard = m => m.rides?.car === me;
  function dropOff(m) { refused.set(m.id, clock + KEPT_OUT); net.hurry(); say(`You dropped off ${m.name}`, '', 3); }
  const told = m => m.rides.car === me ? 'riding with you' : `riding with ${m.rides.car.name}`;

  // ---------- Every frame, once net.js has moved everybody ----------
  let before = performance.now();
  function tick() {
    const now = performance.now(), dt = Math.min(.1, (now - before) / 1000); before = now; if (boarding && !street?.busy()) boarding = null; if (leaving && clock > leaving.until) leaving = null; for (const [id, t] of refused) if (clock > t) refused.delete(id);
    const mates = all(), cars = [me, ...mates], doors = new Map(), open = (c, side) => { if (c && !isBike(c)) doors.set(c, {...doors.get(c), [side]: true}); }, list = new Map();
    for (const m of mates) {
      if (me.ride) m.aimed = null; // nobody can punch you in there
      const f = m.fare, car = !f ? null : f.to === net.id() ? me : mates.find(q => q.id === f.to), was = m.rides, on = car && car !== m && f.stage === SITTING && driving(car) && f.seat < seatsOf(car);
      if (on) { if (!was || was.car !== car || was.seat !== f.seat) { m.rides = {car, seat: f.seat, since: f.first ? -9 : clock}; if (car === me && was?.car !== me) { say(`${m.name} ${isBike(me) ? 'got on behind you' : 'got in'}`, 'They ride along while you drive. The players list can drop them off.', 4); chime([523, 659]); } } m.x = car.x; m.y = car.y; m.a = car.a; list.set(car, [...(list.get(car) || []), {p: m, ...m.rides}]); }
      else if (was) { m.rides = null; m.stepped = {car: was.car, side: SIDE[was.seat], until: clock + .5}; }
      if (f) f.first = false; if (car && f.stage === DOOR) open(car, SIDE[f.seat]); if (m.stepped) if (clock > m.stepped.until) m.stepped = null; else open(m.stepped.car, m.stepped.side);
    }
    if (me.ride) list.set(me.ride.m, [...(list.get(me.ride.m) || []), {p: me, seat: me.ride.seat, since: me.ride.since}]); if (boarding?.stage === DOOR) open(boarding.m, SIDE[boarding.seat]); if (leaving) open(leaving.m, leaving.side);
    for (const c of cars) { c.fares = list.get(c) || null; const want = doors.get(c); if (want || c.doors) { const d = c.doors ||= {[-1]: 0, 1: 0}; for (const s of [-1, 1]) d[s] = clamp(d[s] + (want?.[s] ? dt / .3 : -dt / .3), 0, 1); if (!want && !d[-1] && !d[1]) c.doors = null; } }
  }

  // ---------- What travels ----------
  const met = new WeakSet();
  net.channel('rd', {write: mine, read: (m, v) => { const ok = Array.isArray(v) && typeof v[0] === 'string' && [0, 1, 2].includes(v[1]) && [0, 1, 2].includes(v[2]) && v[0] !== m.id; m.fare = ok ? {to: v[0].slice(0, 64), seat: v[1], stage: v[2], first: !met.has(m)} : null; met.add(m); }});
  net.channel('rn', {write: () => { const ids = [...refused.keys(), ...all().filter(m => net.quiet(m)).map(m => m.id)].slice(0, 12); return ids.length ? ids : undefined; }, read: (m, v) => { m.shuts = Array.isArray(v) ? v.slice(0, 12).filter(id => typeof id === 'string') : null; }});
  return {on: () => !!me.ride, label, board, leave, hold, drop, tick, aboard, dropOff, told, reach, seatsOf};
})();

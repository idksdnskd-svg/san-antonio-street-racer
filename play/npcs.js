'use strict';
// How the city moves: people keep to the sidewalks, and drivers keep to the right-hand lane.
// Loaded before the game itself, so everything here is a function that runs once the map exists.

// ---------- Sidewalks: every block has a path around it that never crosses a street ----------
const WALK = 11, KERB = 5; // how far from the edge of the road the path runs, and how close to the road anybody may step
let sidewalks = null; // {cells}: the points of every path, by the square of the map they are in
const inStreet = (p, q = KERB) => segs.some(s => within(p, s, s.w / 2 + q));
function laySidewalks() {
  const walked = new Set(STREETS), arms = new Map(), cells = new Map(), sizes = new Map(), turn = a => ((a % TAU) + TAU) % TAU;
  for (const s of segs) for (const [n, m] of [[s.a, s.b], [s.b, s.a]]) {
    if (!arms.has(n)) arms.set(n, []); arms.get(n).push({n, m, s, a: Math.atan2(m.y - n.y, m.x - n.x), l: dist(n, m)}); sizes.set(n, Math.max(sizes.get(n) || 0, s.w / 2));
  }
  // The corner where the right side of one road meets the road next to it
  const corner = (back, all) => {
    let out = back, gap = TAU; for (const o of all) { const g = turn(back.a - o.a); if (o !== back && g > 0 && g < gap) { gap = g; out = o; } }
    const p = back.s.w / 2 + WALK, q = out.s.w / 2 + WALK, sharp = gap < Math.PI - .05;
    return {out, gap, sharp, before: sharp ? Math.max(0, (q + p * Math.cos(gap)) / Math.sin(gap)) : 0, after: sharp ? Math.max(0, (p + q * Math.cos(gap)) / Math.sin(gap)) : 0, p, q};
  };
  const ends = new Map(), starts = new Map(); for (const [n, all] of arms) for (const back of all) { const c = corner(back, all), to = arms.get(back.m).find(o => o.m === n && o.s === back.s); ends.set(to, c); starts.set(c.out, c); }
  const done = new Set();
  for (const all of arms.values()) for (const first of all) {
    if (done.has(first)) continue; const line = []; let arm = first; // follow the right side of the road, corner after corner, until it closes
    do {
      done.add(arm); const {n, m, s, a, l} = arm, c = ends.get(arm), from = starts.get(arm).after, to = l - c.before, ux = Math.cos(a), uy = Math.sin(a), o = s.w / 2 + WALK, near = segs.filter(k => k.x0 - k.w < s.x1 + 220 && k.x1 + k.w > s.x0 - 220 && k.y0 - k.w < s.y1 + 220 && k.y1 + k.w > s.y0 - 220);
      const put = (x, y) => {
        const p = {x, y}; for (const k of [n, m]) { const d = dist(p, k), r = sizes.get(k) + WALK; if (d > 1 && d < r) { p.x = k.x + (p.x - k.x) * r / d; p.y = k.y + (p.y - k.y) * r / d; } } // around the outside of a wide junction
        line.push(near.some(k => within(p, k, k.w / 2 + KERB + 2)) || offMap(p, 40) || onRunway(p, 10) || LANDMARKS.some(k => Math.hypot(k.x - p.x, k.y - 30 - p.y) < 118) || SHOPS.some(k => { const q = inward(k, p); return k.type !== 'weed' && Math.abs(q.y - k.y + 39) < 45 && Math.abs(q.x - k.x) < SHOP_HALF(k) + 8; }) || near9(p).some(b => { const q = inward(b, p); return Math.abs(q.x - b.x) < b.w + 8 && Math.abs(q.y - b.y) < b.d + 8; }) ? null : p);
      };
      if (to > from) { const steps = Math.max(1, Math.ceil((to - from) / 36)); for (let i = 0; i <= steps; i++) { const d = from + (to - from) * i / steps; put(n.x + ux * d - uy * o, n.y + uy * d + ux * o); } } else line.push(null);
      if (!c.sharp) { const back = a + Math.PI, wide = c.gap - Math.PI, turns = Math.ceil(Math.max(0, wide) / .3); for (let i = 1; i < turns; i++) { const k = i / turns, b = back - Math.PI / 2 - wide * k, r = c.p + (c.q - c.p) * k; put(m.x + Math.cos(b) * r, m.y + Math.sin(b) * r); } } // the outside of a bend
      if (walked.has(s) !== walked.has(c.out.s)) line.push(null); arm = c.out;
    } while (!done.has(arm));
    const cut = line.indexOf(null), loop = cut < 0, runs = [[]]; for (const p of loop ? line : [...line.slice(cut), ...line.slice(0, cut)]) if (p) { const was = runs.at(-1).at(-1); if (!was || dist(was, p) > 3) runs.at(-1).push(p); } else runs.push([]);
    for (const pts of runs) { if (pts.length < 4) continue; const way = {pts, loop}; pts.forEach((p, i) => { const k = cellKey(p.x, p.y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push({p, i, way}); }); }
  }
  return {cells};
}
function sidewalkNear(p, reach = 400) { // the closest bit of sidewalk: {p, i, way}
  sidewalks ||= laySidewalks(); let best = null, far = reach; const n = Math.ceil(reach / 200);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const k of sidewalks.cells.get(cellKey(p.x + i * 200, p.y + j * 200)) || []) { const d = dist(k.p, p); if (d < far) { far = d; best = k; } }
  return best;
}
const rejoin = (p, spot) => Object.assign(p, {way: spot.way, i: spot.i, dir: p.dir || (Math.random() < .5 ? 1 : -1), loose: false, stuck: 0});
function nextStep(p) { // on to the next point of the path. Where a path ends, people turn around
  const {pts, loop} = p.way, n = pts.length; let i = p.i + p.dir; if (loop) i = (i + n) % n; else if (i < 0 || i >= n) { p.dir = -p.dir; i = p.i + p.dir; } p.i = i;
}
function stepTo(p) { // where to put the next foot: a little right of the middle, so people pass each other
  const {pts, loop} = p.way, n = pts.length, at = i => pts[loop ? (i + n) % n : clamp(i, 0, n - 1)], q = pts[p.i], a = at(p.i - p.dir), b = at(p.i + p.dir), l = dist(a, b) || 1;
  return {x: q.x - (b.y - a.y) / l * 4, y: q.y + (b.x - a.x) / l * 4};
}
function stroll(p, dt) { // one person, one frame. Returns how fast they moved
  const running = p.panic > clock, road = (running || p.loose || !p.way) && inStreet(p, 0); // whoever is on the path is not in the road
  if (running && !road) { // run from the player, but never out into traffic
    p.loose = true; p.a += clamp(angle(Math.atan2(p.y - me.y, p.x - me.x) - p.a), -6 * dt, 6 * dt);
    for (const turn of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.2, -2.2]) { const x = p.x + Math.cos(p.a + turn) * FEET.flee * dt, y = p.y + Math.sin(p.a + turn) * FEET.flee * dt, ahead = {x: p.x + Math.cos(p.a + turn) * 14, y: p.y + Math.sin(p.a + turn) * 14}; if (inStreet({x, y}) && inStreet(ahead)) continue; if (inStreet(ahead, 1)) continue; p.a += turn; p.x = x; p.y = y; p.vx = p.vy = 0; bump(p, 12, 26); return FEET.flee; }
    return 0;
  }
  if (!p.way || p.loose) { const spot = sidewalkNear(p) || sidewalkNear(p, 2400); if (!spot) return 0; rejoin(p, spot); }
  let to = stepTo(p), d = dist(to, p); for (let n = 0; d < 7 && n < 3; n++) { nextStep(p); to = stepTo(p); d = dist(to, p); }
  const v = running || road ? FEET.flee : p.pace, off = d > 60, x = p.x, y = p.y; let a = Math.atan2(to.y - p.y, to.x - p.x); if (off && p.around > clock) a += p.turn; // off the path: walk back to it, around whatever is in the way
  p.x += Math.cos(a) * Math.min(d, v * dt); p.y += Math.sin(a) * Math.min(d, v * dt); p.a += clamp(angle(a - p.a), -7 * dt, 7 * dt);
  if (off) { p.vx = p.vy = 0; bump(p, 12, 26); p.stuck = Math.hypot(p.x - x, p.y - y) < v * dt * .4 ? (p.stuck || 0) + dt : 0; if (p.stuck > .4) { p.stuck = 0; p.turn = (Math.random() < .5 ? 1 : -1) * 1.5; p.around = clock + 1; } }
  return v;
}

// ---------- Traffic: a lane on the right, a smooth turn at each junction, and room for the car in front ----------
const roadsOf = new Map(), roadFrom = (a, b) => { if (!roadsOf.size) for (const s of segs) { roadsOf.set(s.a.id + '>' + s.b.id, s); roadsOf.set(s.b.id + '>' + s.a.id, s); } return roadsOf.get(a.id + '>' + b.id); };
const laneOf = (c, a, b) => roadFrom(a, b).w > 150 ? (c.outer ??= Math.random() < .55) ? 63 : 24 : 32; // how far right of the middle line. The highways have two lanes each way
function laneSpot(c, a, b, t) { const h = Math.atan2(b.y - a.y, b.x - a.x), o = laneOf(c, a, b); return {x: a.x + (b.x - a.x) * t - Math.sin(h) * o, y: a.y + (b.y - a.y) * t + Math.cos(h) * o, a: h}; }
function planLeg(c) { // the road this car is on, and its way through the junction at the end of it
  const {from, to} = c, a = Math.atan2(to.y - from.y, to.x - from.x), len = dist(from, to), bend = n => Math.abs(angle(Math.atan2(n.y - to.y, n.x - to.x) - a));
  const ways = to.links.filter(n => n !== from), easy = ways.filter(n => bend(n) < 2.1), next = ways.length ? pick(easy.length ? easy : ways) : from;
  const b = Math.atan2(next.y - to.y, next.x - to.x), back = next === from, turn = back ? Math.PI : bend(next), o = laneOf(c, from, to), q = laneOf(c, to, next), right = angle(b - a) > .15, room = back ? 10 : to.size + (right ? 12 : 30) + Math.max(0, turn - 1.6) * 90, r = Math.min(room, len * .45), e = Math.min(room, dist(to, next) * .45);
  const p0 = {x: to.x - Math.cos(a) * r - Math.sin(a) * o, y: to.y - Math.sin(a) * r + Math.cos(a) * o}, p3 = {x: to.x + Math.cos(b) * e - Math.sin(b) * q, y: to.y + Math.sin(b) * e + Math.cos(b) * q}, chord = dist(p0, p3), k = turn < .1 ? chord / 3 : chord * 2 / 3 * Math.tan(turn / 4) / Math.sin(turn / 2);
  const p1 = {x: p0.x + Math.cos(a) * k, y: p0.y + Math.sin(a) * k}, p2 = {x: p3.x - Math.cos(b) * k, y: p3.y - Math.sin(b) * k}, curve = Array.from({length: 15}, (_, i) => { const t = i / 14, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return {x: w[0] * p0.x + w[1] * p1.x + w[2] * p2.x + w[3] * p3.x, y: w[0] * p0.y + w[1] * p1.y + w[2] * p2.y + w[3] * p3.y}; });
  let l = 0; curve.forEach((p, i) => { if (i) l += dist(p, curve[i - 1]); p.l = l; });
  return {from, to, next, a, b, o, q, e, in: len - r, end: len - r + l, curve, p3, slow: turn < .15 ? 1e4 : clamp(Math.sqrt(250 * chord / 2 / Math.sin(turn / 2)), 62, 400), mine: false};
}
function onLeg(g, q) { // the point this far along, and which way the road goes there
  if (q < g.in) return {x: g.from.x + Math.cos(g.a) * q - Math.sin(g.a) * g.o, y: g.from.y + Math.sin(g.a) * q + Math.cos(g.a) * g.o, a: g.a};
  if (q >= g.end) return {x: g.p3.x + Math.cos(g.b) * (q - g.end), y: g.p3.y + Math.sin(g.b) * (q - g.end), a: g.b};
  const l = q - g.in, i = g.curve.findIndex((p, i) => i && p.l >= l), a = g.curve[i - 1], b = g.curve[i], t = (l - a.l) / (b.l - a.l || 1); return {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: Math.atan2(b.y - a.y, b.x - a.x)};
}
const alongLane = (c, g) => clamp((c.x - g.from.x) * Math.cos(g.a) + (c.y - g.from.y) * Math.sin(g.a), 0, g.in);
function mayEnter(c, g) { // a junction takes several cars at once, as long as their paths stay apart
  const n = g.to; n.cars = (n.cars || []).filter(o => o !== c && o.leg?.mine && o.leg.to === n && o.from === o.leg.from && !o.held && !(o.wreck > clock) && dist(o, n) < 600);
  if (n.cars.some(o => o.from !== g.from && o.leg.curve.some(p => g.curve.some(q => Math.abs(p.x - q.x) < 34 && Math.abs(p.y - q.y) < 34)))) return false; n.cars.push(c); return g.mine = true;
}
let curbside = {at: -1, list: []}; // everything standing still at the side of the road, looked up once a frame
function parkedCars() { if (curbside.at !== clock) curbside = {at: clock, list: [...RIVALS, ...(me.foot && parked ? [parked] : []), ...(street?.still() || [])]}; return curbside.list; }
const notices = (c, dt) => { if (c.looked !== clock) { c.looked = clock; c.saw = (c.saw || 0) + dt; } return c.saw > (c.wits ??= .35 + Math.random() * .5) || c.v < 60; }; // has this driver had someone on foot in front of them for long enough to react
function drive(c, dt) {
  if (c.crash || c.lent) return; // knocked loose, so crash.js moves it, or driven on a friend's page, so together.js does
  let g = c.leg; if (!g || g.from !== c.from || g.to !== c.to) { g = c.leg = planLeg(c); c.q = alongLane(c, g); }
  let at = onLeg(g, c.q); if (dist(at, c) > 160) { c.q = alongLane(c, g); at = onLeg(g, c.q); } // it was moved, or it just finished a race
  c.q = Math.max(0, c.q + (c.x - at.x) * Math.cos(at.a) + (c.y - at.y) * Math.sin(at.a));
  if (c.q >= g.end) { const over = c.q - g.end + g.e; c.from = g.to; c.to = g.next; g = c.leg = planLeg(c); c.q = over; }
  let top = c.held || c.wreck > clock || c.shock > clock ? 0 : c.cruise; const cos = Math.cos(c.a), sin = Math.sin(c.a), stop = room => Math.sqrt(480 * Math.max(0, room));
  top = Math.min(top, c.q < g.in ? Math.hypot(g.slow, stop(g.in - c.q)) : g.slow); // ease off before a corner
  if (!g.mine && g.to.links.length > 2) { const room = g.in - 60 - c.q; if (room < 60 + c.v * c.v / 480 && !mayEnter(c, g)) { if (room > -30) top = Math.min(top, stop(room)); else g.mine = true; } } // wait at the line for whoever got there first
  if (!(c.pushy > 0)) for (const o of traffic) { // keep a gap to the car in front
    const dx = o.x - c.x, dy = o.y - c.y; if (o === c || o.crash || Math.abs(dx) > 330 || Math.abs(dy) > 330) continue; const f = dx * cos + dy * sin; if (f <= 0 || f > 330 || Math.abs(dy * cos - dx * sin) > 24 || Math.cos(o.a - c.a) < .4) continue; top = Math.min(top, Math.max(0, o.v + (f - 78) * 1.3));
  }
  for (const o of crash?.list() || []) { const dx = o.x - c.x, dy = o.y - c.y, f = dx * cos + dy * sin; if (f > 0 && f < 330 && Math.abs(dy * cos - dx * sin) < 46) top = Math.min(top, o.crash.asleep ? Math.max(90, stop(f - 110)) : stop(f - 120)); } // stop for a crash, then creep past the wreck
  let mine = false, spotted = false; { const dx = me.x - c.x, dy = me.y - c.y, f = dx * cos + dy * sin, s = Math.abs(dy * cos - dx * sin); if (f > 0 && f < 360 && s < (me.foot ? 24 : 30) && !me.under && !me.hidden) { spotted = true; if (!me.foot || notices(c, dt)) { const v = Math.max(0, me.vx * cos + me.vy * sin), t = Math.max(0, Math.hypot(v, stop(f - (me.foot ? 62 : 84)))); if (t < top) { top = t; mine = true; } } } } // stop for the player too, but a driver needs a moment to notice someone on foot. runover.js is what happens when that is too late
  for (const o of net?.road() || []) { const dx = o.x - c.x, dy = o.y - c.y, f = dx * cos + dy * sin; if (f > 0 && f < 360 && Math.abs(dy * cos - dx * sin) < (o.foot ? 24 : 30)) { if (o.foot) { spotted = true; if (!notices(c, dt)) continue; } const t = Math.hypot(Math.max(0, o.vx * cos + o.vy * sin), stop(f - (o.foot ? 62 : 84))); if (t < top) { top = t; mine = true; } } } if (!spotted) c.saw = 0; // the same goes for your friends
  c.wait = c.v < 6 && !mine && !c.held && !(c.wreck > clock) ? (c.wait || 0) + dt : 0; if (c.wait > 7) { c.wait = 0; c.pushy = 2.5; g.mine = true; } c.pushy = Math.max(0, (c.pushy || 0) - dt); // nobody waits forever
  const goal = onLeg(g, c.q + (c.q > g.in - 90 && c.q < g.end ? 24 + c.v * .1 : 34 + c.v * .2)), right = {x: -Math.sin(goal.a), y: Math.cos(goal.a)}; let shift = 0;
  for (const o of parkedCars()) if (Math.abs(o.x - goal.x) < 150 && Math.abs(o.y - goal.y) < 150 && o !== race?.foe) { const s = (o.x - goal.x) * right.x + (o.y - goal.y) * right.y; if (Math.abs(s) < 31) shift = Math.min(shift, Math.max(s - 31, -36)); } // around a parked car, on the side of the middle line
  let past = 0; for (const o of crash?.list() || []) if (Math.abs(o.x - goal.x) < 150 && Math.abs(o.y - goal.y) < 150) { // around a wreck, on whichever side is shorter
    const s = (o.x - goal.x) * right.x + (o.y - goal.y) * right.y, t = o.a - goal.a, wide = 18 + Math.abs(Math.sin(t)) * 32 + Math.abs(Math.cos(t)) * 14; if (Math.abs(s) < wide) past = s < -14 ? Math.max(past, Math.min(s + wide, 34)) : Math.min(past, Math.max(s - wide, -60));
  } if (past) shift = past;
  c.shift = (c.shift || 0) + clamp(shift - (c.shift || 0), -70 * dt, 70 * dt); goal.x += right.x * c.shift; goal.y += right.y * c.shift;
  steer(c, goal, top, 3, dt);
}

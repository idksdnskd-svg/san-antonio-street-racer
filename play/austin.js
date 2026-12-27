'use strict';
// The way to Austin: flights between the two airports, traffic on the long road, the map up there, and the food at Panera and Jersey Mike's
air = (() => {
  const SAT = {code: 'SAT', city: 'San Antonio', at: LANDMARKS.find(l => l.name === 'San Antonio Airport'), strip: RUNWAYS[0]}, AUS = {code: 'AUS', city: 'Austin', at: LANDMARKS.find(l => l.name === 'Austin Airport'), strip: RUNWAYS[1]};
  const here = () => me.x > 32000 ? AUS : SAT, other = a => a === SAT ? AUS : SAT, FARES = {economy: ['Economy', 79, 'A window seat and a small bag of peanuts'], first: ['First class', 240, 'A wide seat and a hot meal. You land with full health and full boost']};

  // ---------- Tickets ----------
  let route = false; // the long drive, when you ask for directions
  const ticket = () => save.ticket || null, lot = a => LOTS.find(l => l.place === a.at), gate = a => ({x: a.at.x, y: a.at.y + 105, r: 95});
  function buy(kind) {
    const a = here(), cost = FARES[kind][1]; if (save.cash < cost) return say('Not enough cash', `That seat costs $${cost}.`, 3); if (ticket()) refund(true);
    save.cash -= cost; save.ticket = {from: a.code, kind, paid: cost}; route = false; chime([659, 880, 1047]); say(`${FARES[kind][0]} to ${other(a).city}`, inside?.place === a.at ? 'Press E at the desk to board.' : `Go to the ${a.city} airport and board at the desk inside. It is on your map.`, 6);
  }
  function refund(quiet) { const t = ticket(); if (!t) return; save.cash += t.paid; save.ticket = null; if (!quiet) say('Ticket cancelled', `You got $${t.paid} back.`, 3); }
  function why() { return stars() ? 'Security will not let you through while the police are after you.' : race ? 'Finish your race first.' : job ? 'You are on shift. Clock off first.' : story?.busy() ? 'Finish your mission first, or drop it in the Story app.' : phone?.tow() ? 'Beto still has your car on the hook.' : ''; }
  function desk() { // at the counter inside an airport
    const a = here(), t = ticket(); if (t && t.from === a.code) return {label: `Board flight to ${other(a).city}`, run: () => why() ? say('You cannot board yet', why(), 4) : fly(t.kind)}; return {label: 'Book a flight', run: counter};
  }
  function counter() {
    const a = here(), b = other(a); openMenu(`Flights to ${b.city}`, `You have $${save.cash}. Your car rides along on a truck and will be waiting in the lot when you land.`, Object.entries(FARES).map(([k, [name, cost, info]]) => ({pic: () => { g.scale(.36, .36); plane2d(g, k === 'first' ? '#c9983a' : '#d81e6a'); }, name, info, button: `Fly $${cost}`, off: save.cash < cost, run: () => { closeMenu(); buy(k); if (!why()) fly(k); else say('You cannot board yet', why(), 4); }})));
  }
  function page({btn, close, draw}) { // the Flights app
    if (trip) return '<div class="card"><b>You are in the air</b>Please keep your phone in airplane mode.</div>';
    const a = here(), b = other(a), t = ticket(), good = t && t.from === a.code; let out = t ? `<div class="card"><b>${FARES[t.kind][0]}, ${t.from} to ${t.from === 'SAT' ? 'AUS' : 'SAT'}</b>${good ? `Go to the ${a.city} airport and board at the desk inside. Follow the line on your map.` : 'This ticket leaves from the other city.'}<div class="acts">${btn('Cancel, get $' + t.paid + ' back', () => { refund(); draw(); }, false, 'quiet')}</div></div>` : '';
    if (!good) for (const [k, [name, cost, info]] of Object.entries(FARES)) out += `<div class="card"><b>${a.city} to ${b.city}, ${name.toLowerCase()}</b>${info}.<div class="acts">${btn('Book for $' + cost, () => { buy(k); draw(); }, save.cash < cost)}</div></div>`;
    return out + `<div class="card"><b>Or drive it</b>${route ? `The line on your map leads to downtown ${route.city}.` : `Take I-35 through New Braunfels and San Marcos. It is a long road, so fill up first.`}<div class="acts">${btn(route ? 'Stop directions' : `Directions to ${b.city}`, () => { route = route ? false : b; if (route) { close(); say(`On the way to ${b.city}`, 'Follow the line. I-35 is the long road northeast.', 5); } else draw(); }, false, route ? 'quiet' : '')}</div></div>`;
  }
  const goal = () => { if (race || job || trip) return null; const t = ticket(); if (t && t.from === here().code) return gate(here()); if (!route) return null; const p = route === AUS ? N.g3 : N.DC; return {x: p.x, y: p.y, r: 200}; };

  // ---------- The flight: take off, cruise over the ranches, land ----------
  let trip = null, fade = 0; const T0 = 7.2, T1 = 13.2, T2 = 20.4, E = k => k * k * (3 - 2 * k);
  function fly(kind) {
    const a = here(), b = other(a); save.ticket = null; phone?.close(); closeMenu(); leaveRoom(); street?.reset(); me.gun = false;
    trip = {a, b, kind, t: 0, leg: -1, cut: true, x: 0, y: 0, h: 0, a0: 0, dir: b.at.x > a.at.x ? 1 : -1, bank: 0}; fade = 1; me.hidden = true; me.vx = me.vy = 0; place(); engineRoar(); say(`Flight ${a === SAT ? 281 : 282} to ${b.city}`, 'Press E or F to skip ahead.', 5);
  }
  function engineRoar() { if (!au || !save.sound) return; const t = au.ctx.currentTime; hiss(au.fx, t, 6.5, .16, 'lowpass', 520); note(au.fx, t, 70, 6.5, .05, 'sawtooth', 2, 150); }
  function place() { // where the plane is right now. You stay put on each leg, so the scenery loads once
    const q = trip, t = q.t, leg = t < T0 ? 0 : t < T1 ? 1 : 2, d = q.dir, s = leg ? q.b.strip : q.a.strip, mid = (s.x0 + s.x1) / 2; if (leg !== q.leg) { q.leg = leg; q.cut = true; if (leg === 2 && au && save.sound) hiss(au.fx, au.ctx.currentTime + 3.1, .5, .22, 'highpass', 1600); }
    if (leg === 0) { const k = t, run = 62 * k * k, up = Math.max(0, k - 4); q.x = mid - d * 1500 + d * run; q.y = s.y; q.h = 34 * up * up; q.pitch = .24 * E(clamp((k - 3.6) / 1.1, 0, 1)); q.gear = k < 5.6; }
    else if (leg === 1) { const k = t - T0; q.x = 29500 + d * (k - 3) * 230; q.y = 3400; q.h = 1000 + Math.sin(k * .8) * 8; q.pitch = .03; q.gear = false; q.bank = Math.sin(k * .7) * .07; }
    else { const k = t - T1, fall = clamp(1 - k / 3.1, 0, 1), roll = Math.max(0, k - 3.1), brake = Math.min(roll, 4.1); q.x = mid - d * 1650 + d * (Math.min(k, 3.1) * 430 + brake * 430 - brake * brake * 50); q.y = s.y; q.h = 300 * Math.pow(fall, 1.35); q.pitch = fall > 0 ? .07 : .07 * clamp(1 - roll * 2, 0, 1); q.gear = true; q.bank = 0; }
    q.a0 = d > 0 ? 0 : Math.PI; if (in3d()) { me.x = leg === 1 ? 29500 : mid + d * (leg ? 0 : 200); me.y = leg === 1 ? 3300 : s.y + 160; } else { me.x = q.x; me.y = q.y; }
  }
  function land() {
    const {a, b, kind} = trip, l = lot(b); trip = null; fade = 1; me.hidden = false; street?.claim(); const own = parked; // your own car came along. Anything you borrowed stays behind
    if (own) { const p = l ? {x: l.x, y: l.rows > 1 ? l.y : l.y + l.h - 24, a: 0} : {x: b.at.x - 200, y: b.at.y + 160, a: 0}; Object.assign(own, p, {vx: 0, vy: 0, flooded: false, towed: false}); phone?.reset(); }
    Object.assign(me, {x: b.at.x, y: b.at.y + 105, a: Math.PI / 2, vx: 0, vy: 0, foot: true, hidden: false}); save.time = (save.time + 1) % 24; save.flights = (save.flights || 0) + 1; if (kind === 'first') { health = 1; me.boost = 1; } arrive();
    say(`Welcome to ${b.city}`, own ? 'Your car is waiting in the airport lot.' : 'Your own car is not here, so you will have to find a ride.', 7);
  }
  function arrive() { fade = 1; rehome(true); for (let i = 0; i < people.length; i++) for (let n = 0; n < 30; n++) { const q = newPerson(300 + rand(900)); if (q) { people[i] = q; break; } } } // cars and people for wherever you just turned up
  const skip = () => { if (trip) land(); };
  function cam() { // [eye x, height, y, look x, height, y]
    if (!trip) return null; const q = trip, d = q.dir, t = q.t; let v; if (q.leg === 0) v = t < 2.6 ? [q.x - d * 330, 60, q.y + 210, q.x + d * 40, 40 + q.h, q.y] : [q.x + d * (250 - t * 30), 34 + q.h * .75, q.y + 390, q.x, 45 + q.h, q.y];
    else if (q.leg === 1) { const k = (t - T0) / (T1 - T0), a = 2.2 - k * 1.5; v = [q.x + Math.cos(a) * 430 * d, q.h + 390 - k * 30, q.y + Math.sin(a) * 430, q.x, q.h - 25, q.y]; }
    else { const s = q.b.strip, k = t - T1; v = k < 4.6 ? [(s.x0 + s.x1) / 2 - d * 20 + d * k * 40, 42, q.y + 400, q.x, 40 + q.h, q.y] : [q.x + d * 420, 90, q.y + 260, q.x, 40, q.y]; }
    if (q.cut) { v.cut = true; q.cut = false; } return v;
  }

  // ---------- Traffic follows you: cars you left far behind turn up on the road ahead, out of sight ----------
  const I35 = segs.filter(s => ['I-35 North', 'I-35 to Dallas', 'I-45', 'I-10 East'].includes(s.name)), CITY = segs.filter(s => s.a.x > SIZE || s.b.x > SIZE || I35.includes(s)); let when = 0;
  function rehome(now) {
    const away = me.x > SIZE - 700 || (me.x > 14000 && me.y < 3700), near = away ? CITY.filter(s => segDist(me, s) < 4700) : HOME_SEGS, n = !away ? traffic.length : cityAt(me) ? 48 : 20; if (!near.length) return;
    traffic.forEach((c, i) => { if (c === race?.foe || c.held || i >= n) return; const d = dist(c, me); if (away ? d < 5000 : c.x < SIZE + 400 || d < 5000) return;
      for (let k = 0; k < 24; k++) { const s = near[Math.floor(Math.random() * near.length)], t = .04 + rand(.92), flip = Math.random() < .5, a = flip ? s.b : s.a, b = flip ? s.a : s.b, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, q = Math.hypot(x - me.x, y - me.y); if (q < (now ? 500 : 2750) || (away && q > 4900)) continue; const h = Math.atan2(b.y - a.y, b.x - a.x); Object.assign(c, {from: a, to: b, x: x - Math.sin(h) * 34, y: y + Math.cos(h) * 34, a: h, wreck: 0, hits: 0}); c.v = c.cruise; break; } });
  }
  const pace = () => { for (const c of traffic) { c.town ||= c.cruise; const fast = I35.some(s => (s.a === c.from && s.b === c.to) || (s.b === c.from && s.a === c.to)); c.cruise = fast ? c.town + 130 : c.town; } }; // 60 to 80 on the interstate
  function tick(dt) {
    if (!dt) return; if (fade > 0) fade = Math.max(0, fade - dt / .7);
    if (trip) { trip.t += dt; if (trip.t >= T2) return land(); place(); const left = [T0, T1, T2].map(v => v - trip.t).filter(v => v > 0)[0]; if (left < .45) fade = Math.max(fade, 1 - left / .45); }
    else if (route && dist(me, route === AUS ? N.g3 : N.DC) < (route === AUS ? 1500 : 1200)) { const {city} = route; route = false; say(`You made it to ${city}`, city === 'Austin' ? 'The Capitol, Sixth Street and the bat bridge are all close by.' : 'Welcome home.', 6); }
    if ((when -= dt) < 0) { when = .5; rehome(false); pace(); }
  }
  // The map shows San Antonio, or a window that slides along with you once you are on the road
  const frame = () => me.x < SIZE + 100 ? null : {x: clamp(me.x - 5600, SIZE - 3200, WIDE + 600 - 11200), y: clamp(me.y - 7600, -2300, SIZE + 700 - 11200), s: 11200};

  // ---------- Panera Bread and Jersey Mike's ----------
  const slab = (c, x, y, w, h, q = 4) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); }, sub = (...fill) => () => { slab('#c98f4a', -24, -11, 48, 10, 5); fill.forEach((c, i) => slab(c, -23, -2 + i * 4, 46, 4, 2)); slab('#b97c39', -24, -2 + fill.length * 4, 48, 7, 4); for (let i = 0; i < 6; i++) R('#e8bd7c', -18 + i * 7, -8, 3, 1.5); };
  const bowl = (c, dots) => () => { C('#b97c39', 0, 2, 19); C('#dba763', 0, 0, 17); C(c, 0, 0, 12); for (let i = 0; i < 6; i++) C(dots, Math.cos(i * 2.4) * i * 1.8, Math.sin(i * 2.4) * i * 1.8, 1.8); }, plate = (...cs) => () => { C('#e9e6df', 0, 0, 19); C('#fff', 0, 0, 16); cs.forEach((c, i) => C(c, Math.cos(i * 2.1) * 7, Math.sin(i * 2.1) * 6, 6)); }, cup = c => () => { P('#f4efe2', -10, -15, 10, -15, 7, 17, -7, 17); P(c, -9, -5, 9, -5, 8, 8, -8, 8); slab('#5b4330', -11, -18, 22, 5, 2); };
  const MENUS = {
    panera: ['Panera Bread', 'Order at the counter. Food heals you, and coffee fills your boost bar.', [['Broccoli cheddar soup', 'In a sourdough bread bowl. Full health', 11, 1, 0, bowl('#e0a43a', '#4e8c3a')], ['Fuji apple chicken salad', 'Most of your health back', 12, .8, 0, plate('#6fae4a', '#f0e2c0', '#d8452f', '#8fc25a')], ['Mac and cheese', 'Warm and heavy. Most of your health back', 9, .7, 0, bowl('#f2b93a', '#ffdf80')], ['Bagel and cream cheese', 'A bit of health', 4, .3, 0, () => { C('#c98f4a', 0, 0, 17); C('#fff8ea', 0, 0, 10); C('#c98f4a', 0, 0, 7); C('#3b3540', 0, 0, 4); }], ['Dark roast coffee', 'Fills the boost bar', 3, 0, 1, cup('#4d6a35')], ['Kitchen sink cookie', 'A little health and some boost', 4, .25, .5, () => { C('#c08a4a', 0, 0, 17); for (let i = 0; i < 8; i++) C(i % 3 ? '#4a2c1c' : '#f2e2c0', Math.cos(i * 2.4) * i * 1.9, Math.sin(i * 2.4) * i * 1.9, 2.6); }]]],
    jersey: ['Jersey Mike\'s', 'Every sub comes Mike\'s Way: onions, lettuce, tomatoes, vinegar, oil and spices.', [['#13 The Original Italian', 'Five meats and provolone. Full health', 11, 1, 0, sub('#6fae4a', '#d8452f', '#e79a94', '#f4e3a0')], ['#7 Turkey and provolone', 'Most of your health back', 10, .8, 0, sub('#6fae4a', '#d8452f', '#eed2b4', '#f4e3a0')], ['#17 Philly cheesesteak', 'Hot off the grill. Full health', 12, 1, 0, sub('#f4e3a0', '#7a4a30', '#8d5a3a')], ['#56 Big Kahuna cheesesteak', 'With jalapenos. Full health and half the boost bar', 13, 1, .5, sub('#f4e3a0', '#7a4a30', '#5d9a3a', '#8d5a3a')], ['Chips and a drink', 'Some health and some boost', 5, .3, .4, () => { slab('#f2b51d', -20, -16, 20, 32, 3); C('#fff', -10, -2, 6); P('#d42a2a', 4, -12, 20, -12, 17, 16, 7, 16); R('#fff', 11, -19, 2, 8); }], ['Brownie', 'A little health', 3, .25, 0, () => { slab('#5b3420', -15, -10, 30, 22, 3); slab('#7a4a30', -15, -10, 30, 7, 3); }]]]};
  function order() {
    if (inside?.place?.room === 'candelas') return candelas.order();
    const m = MENUS[inside?.place?.room] || MENUS.panera, [name, text, list] = m; openMenu(name, `You have $${save.cash}. ${text}`, list.map(([name, info, cost, heal, zip, pic]) => ({pic, name, info, button: 'Order $' + cost, off: save.cash < cost, run: () => { save.cash -= cost; health = Math.min(1, health + heal); me.boost = Math.min(1, me.boost + zip); chime([660, 880]); say(name, heal ? health < 1 ? 'That helped. You feel better.' : 'Delicious. You are at full health.' : 'You are wide awake now.', 3); }})), order);
  }

  // ---------- Seen from above ----------
  function plane2d(g, c = '#d81e6a') { const p = (c, ...q) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.fill(); }; for (const s of [-1, 1]) { p('#d5dbdf', 16, 0, -26, s * 92, -42, s * 92, -20, 0); p(c, -66, 0, -86, s * 34, -96, s * 34, -84, 0); g.fillStyle = '#8f9aa2'; g.fillRect(0, s * 34 - 6, 26, 12); } g.fillStyle = '#fbfcfd'; g.beginPath(); g.ellipse(0, 0, 94, 11, 0, 0, TAU); g.fill(); g.fillStyle = '#24456b'; g.fillRect(74, -6, 7, 12); g.fillStyle = c; g.fillRect(-90, -2.5, 34, 5); }
  function under(g) { airport?.ground2d(g); for (const k of RUNWAYS) if (me.x > k.x0 - 1600 && me.x < k.x1 + 1600 && Math.abs(me.y - k.y) < 1500) { R('#8a857c', k.x0 - 8, k.y - 78, k.x1 - k.x0 + 16, 156); R('#4d4c52', k.x0, k.y - 70, k.x1 - k.x0, 140); for (let x = k.x0 + 260; x < k.x1 - 260; x += 150) R('#f4f4f0', x, k.y - 3, 80, 6); for (const s of [k.x0 + 40, k.x1 - 130]) for (let i = 0; i < 8; i++) R('#f4f4f0', s, k.y - 58 + i * 15.5, 90, 7); } }
  function over(g) { if (!trip || in3d()) return; const q = trip, up = Math.min(q.h, 700); g.save(); g.translate(q.x + up * .3, q.y + up * .3); g.rotate(q.a0); g.scale(1, 1); g.globalAlpha = .25; g.fillStyle = '#000'; g.beginPath(); g.ellipse(0, 0, 90, 12, 0, 0, TAU); g.ellipse(-20, 0, 14, 88, 0, 0, TAU); g.fill(); g.restore(); g.save(); g.translate(q.x, q.y); g.rotate(q.a0); g.scale(1 + up / 900, 1 + up / 900); plane2d(g); g.restore(); }
  const draw = () => { if (fade > .01) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(6,4,8,${fade})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); } };
  const reset = () => { if (trip) me.hidden = false; trip = null; route = false; fade = 0; when = 0; };
  return {plane2d, busy: () => !!trip, trip: () => trip, skip, cam, tick, under, over, draw, desk, order, page, goal, frame, reset, buy, fly, rehome, arrive};
})();

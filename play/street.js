// Life on the street: doors that swing open, getting in and out of cars, taking other people's cars, and talking to strangers
street = (() => {
  const E = v => v * v * (3 - 2 * v), mix = (a, b, t) => a + (b - a) * t, line = a => a[Math.floor(Math.random() * a.length)], sound = f => { if (au) f(au.ctx.currentTime); };
  const latch = () => sound(t => { note(au.fx, t, 420, .07, .05, 'square', .004, 260); note(au.fx, t + .07, 150, .05, .3, 'sawtooth', .05, 210); }), shut = () => sound(t => { note(au.fx, t, 95, .22, .12, 'triangle', .004, 55); hiss(au.fx, t, .07, .12, 'lowpass', 700); }), clunk = () => sound(t => { note(au.fx, t, 300, .08, .05, 'square', .003, 180); hiss(au.fx, t, .05, .1, 'lowpass', 1400); });

  // ---------- Short scenes: a list of steps, each with a length. You cannot walk while one plays ----------
  let steps = null, at = 0, put = null, fade = 0, gate = null, view = null, swing = 0; // gate: the door in use. swing: the door on the inside of a room
  function play(list) { cancel(); steps = list; at = 0; put = null; me.vx = me.vy = 0; me.gun = false; steps[0].begin?.(); }
  function cancel() { if (steps?.car) steps.car.held = false; steps = null; view = null; me.hidden = false; me.act = null; me.bend = 0; put = null; fade = 0; if (gate) gate.want = 0; }
  const place = (x, y, a) => { if (put) { const d = Math.hypot(x - me.x, y - me.y); me.step += d / 14; } me.x = x; me.y = y; if (a != null) me.a = a; put = {x, y}; };
  const walk = (path, speed, after) => { // follow a few points, looking where you are going
    let p = null, len = 0; return {t: 0, begin() { p = [{x: me.x, y: me.y}, ...path]; len = p.slice(1).reduce((n, q, i) => n + dist(q, p[i]), 0); this.t = len / speed; }, go(k) { let d = k * len; for (let i = 1; i < p.length; i++) { const l = dist(p[i], p[i - 1]); if (d <= l || i === p.length - 1) { const u = l ? clamp(d / l, 0, 1) : 1, turn = l > 3 ? Math.atan2(p[i].y - p[i - 1].y, p[i].x - p[i - 1].x) : me.a; place(mix(p[i - 1].x, p[i].x, u), mix(p[i - 1].y, p[i].y, u), me.a + angle(turn - me.a) * .35); return; } d -= l; } }, end: after}; };

  // ---------- Building doors ----------
  function doorOf(o, kind) { // where the door is, which way it faces and how big it is
    if (campus?.doors.includes(o)) return {x: o.x, y: o.y + 4.8, a: Math.PI / 2, w: [8340, 8110, 7880, 8290].includes(o.y) ? 19 : 34, h: 39, pair: ![8340, 8110, 7880, 8290].includes(o.y), color: '#1c1b20', trim: '#e6b422'};
    const real = view3d?.doors?.(o) || [], one = real.reduce((a, d) => !a || dist(d, me) < dist(a, me) ? d : a, null); // the closest of the doors you can see
    if (one) return {...one, a: Math.PI / 2, ...(LANDMARKS.includes(o) ? {big: true, out: Math.abs(one.x - o.x) > 130 ? 40 : Math.max(40, o.y + 92 - one.y)} : {})};
    if (SHOPS.includes(o)) return o.type === 'cars' ? {x: o.x + 15, y: o.y - 4, a: Math.PI / 2, w: 44, h: 52, pair: true, color: '#2b2f36', trim: '#f7f1e6'} : {x: o.x, y: o.y - 1, a: Math.PI / 2, w: o.type === 'home' ? 20 : 22, h: o.type === 'home' ? 36 : 44, color: o.type === 'home' ? '#6b3a2c' : '#4a2c2a', trim: '#e8dfcd'};
    if (LANDMARKS.includes(o)) return {x: o.x, y: o.y + 14, a: Math.PI / 2, w: 32, h: 38, pair: true, color: '#4a2c22', trim: '#d8c39a', big: true, out: 78};
    if (o.w == null || o.d == null) return null; const dx = Math.abs(me.x - o.x) - o.w, dy = Math.abs(me.y - o.y) - o.d, sx = Math.sign(me.x - o.x) || 1, sy = Math.sign(me.y - o.y) || 1, wall = (side, s) => side ? {x: o.x + s * (o.w + 3.6), y: o.y, a: s > 0 ? 0 : Math.PI, w: 20, h: 32, color: '#4a2c22', trim: '#efe6d6'} : {x: o.x, y: o.y + s * (o.d + 3.6), a: s * Math.PI / 2, w: 20, h: 32, color: '#4a2c22', trim: '#efe6d6'}; // buildings have a door in the middle of every wall
    const near = dx > dy ? [[true, sx], [false, sy], [false, -sy], [true, -sx]] : [[false, sy], [true, sx], [true, -sx], [false, -sy]], all = near.map(q => wall(...q)); return all.find(d => clear(out(d, 25), o) && clear(out(d, 33), o)) || all[0]; // the closest one with room in front of it
  }
  const clear = (p, o) => !near9(p).some(b => b !== o && Math.hypot(p.x - clamp(p.x, b.x - b.w, b.x + b.w), p.y - clamp(p.y, b.y - b.d, b.y + b.d)) < 13) && !SHOPS.some(b => b.type !== 'weed' && Math.hypot(p.x - clamp(p.x, b.x - SHOP_HALF(b), b.x + SHOP_HALF(b)), p.y - clamp(p.y, b.y - 76, b.y - 2)) < 13) && ![...lotCars, ...still(), parked].some(c => c && dist(c, p) < 31) && !LANDMARKS.some(l => Math.hypot(l.x - p.x, l.y - 30 - p.y) < 111);
  const out = (d, n) => ({x: d.x + Math.cos(d.a) * n, y: d.y + Math.sin(d.a) * n});
  const room = (x, y, q) => Math.min(...near9(q).map(b => b.tree ? segDist(b, {a: {x, y}, b: q}) - b.r * 1.5 - 8 : Math.abs(b.x - x) < b.w + 8 && Math.abs(b.y - y) < b.d + 8 ? -60 : 40), 40); // how clear the view is
  const doorView = cut => { // the clearest of a few places to watch the door from
    const d = gate, big = d.big || d.h > 45 ? 1.35 : 1, t = d.a + Math.PI / 2, front = out(d, 12); let best = null, top = -999; for (const [n, along] of [[96, 54], [96, -54], [72, 78], [72, -78], [44, 92], [44, -92], [58, 24], [30, 70], [30, -70]]) { const e = out(d, n * big), m = along * big * d.turn, x = e.x + Math.cos(t) * m, y = e.y + Math.sin(t) * m, free = room(x, y, front); if (free > top + 4) { top = free; best = [x, y]; } if (free >= 0) break; }
    const v = [best[0], top < 0 ? 26 : 30 + 16 * big, best[1], d.x + Math.cos(d.a) * 10, 19, d.y + Math.sin(d.a) * 10]; v.cut = cut; return v;
  };
  function open(o, kind, name) { // walk to the door, pull it open and go through
    if (steps) return; const d = doorOf(o, kind); if (!d || me.swim) return enter(o, kind, name); talkOver(); const front = out(d, 25), far = dist(me, front) > 100; gate = {...d, ajar: 0, want: 0, turn: angle(Math.atan2(me.y - d.y, me.x - d.x) - d.a) > 0 ? 1 : -1}; view = doorView(far);
    play([far ? {t: .12, begin: () => { put = null; place(front.x, front.y, d.a + Math.PI); }, go: () => {}} : walk([front], 230), {t: .42, begin: () => { latch(); me.act = 'open'; }, go: k => { me.a += angle(d.a + Math.PI - me.a) * .4; gate.ajar = E(k); }}, {t: .42, begin: () => { me.act = null; }, go: k => { const p = out(d, 25 - k * 34); place(p.x, p.y, d.a + Math.PI); fade = clamp(k * 1.7 - .7, 0, 1); }, end: () => { const g = gate; steps = null; put = null; view = null; enter(o, kind, name); inside.gate = g; g.ajar = 1; fade = 1; shut(); }}]); view = doorView(far);
  }
  function leave() { // out through the room's own doors, then out of the building
    if (steps) return true; if (!inside) return false; const g = inside.gate, near = inside.y > ROOM_H - 70 && Math.abs(inside.x - 320) < 90; talkOver();
    const outside = () => { leaveRoom(); swing = 0; if (!g) { steps = null; put = null; fade = 0; return; } gate = g; gate.ajar = 1; gate.want = 1; view = doorView(true); const p = out(g, 4); put = null; place(p.x, p.y, g.a); };
    const list = [{t: near ? .4 : .22, begin: () => { if (near) { latch(); me.a = Math.PI / 2; me.act = 'open'; } }, go: k => { if (near) { swing = E(k); if (k > .45) { me.act = null; me.step += .25; inside.y = Math.min(ROOM_H + 14, inside.y + 1.6); } } fade = near ? clamp(k * 2.4 - 1.4, 0, 1) : k; }, end: outside}];
    if (g) list.push({t: .55, go: k => { const p = out(g, 4 + k * ((g.out || 33) - 4)); place(p.x, p.y, g.a); fade = clamp(1 - k * 2.4, 0, 1); }}, {t: .34, begin: () => { gate.want = 0; }, go: k => { gate.ajar = 1 - E(k); }, end: () => { shut(); gate.ajar = 0; view = null; }});
    const was = {x: me.x, y: me.y}; play(list); put = null; me.x = was.x; me.y = was.y; return true;
  }

  // ---------- Cars: yours, the ones you took, and everybody else's ----------
  let left = null, strays = [], taken = []; // left: your own car while you drive somebody else's
  const STATS = {car: ['Sedan', 0, 0, 1], pickup: ['Pickup', 10, 40, .95], low: ['Lowrider', -20, 10, 1], sport: ['Sports car', 110, 90, 1.08], cop: ['Police cruiser', 90, 80, 1.05]};
  const pickKind = () => { const r = Math.random(); return r < .7 ? 'car' : r < .84 ? 'pickup' : r < .92 ? 'low' : 'sport'; }; for (const c of traffic) c.kind = pickKind(); // more than sedans on the road
  const hotOf = c => { const kind = c.cop ? 'cop' : STATS[c.kind] ? c.kind : 'car', [name, top, pull, turn] = STATS[kind]; return {name, top, pull, turn, price: 0, color: c.color, stripe: c.stripe || null, kind: c.kind || 'car'}; };
  const still = () => left ? [left, ...strays] : strays, seat = (c, side, along = 1) => ({x: c.x + Math.cos(c.a) * along + Math.sin(c.a) * side, y: c.y + Math.sin(c.a) * along - Math.cos(c.a) * side}); // side counts from the middle of the car to the driver's side
  function reach() { // the car you could get into from here
    if (!me.foot || inside || race || me.swim || campus?.busy() || boss?.busy()) return null; const list = [];
    if (parked && dist(parked, me) < 95) list.push([dist(parked, me) - 24, parked, 'mine']); for (const c of still()) if (dist(c, me) < 80) list.push([dist(c, me), c, c === left ? 'left' : 'stray']);
    for (const [cars, how, d] of [[lotCars, 'lot', 70], [traffic, 'driver', 74], [cops, 'cop', 74], [RIVALS, 'rival', 64]]) for (const c of cars) if (Math.abs(c.x - me.x) < d && Math.abs(c.y - me.y) < d && dist(c, me) < d && !(c.wreck > clock && c.cop)) list.push([dist(c, me) + 4, c, how]);
    list.sort((a, b) => a[0] - b[0]); return list[0] ? {car: list[0][1], how: list[0][2]} : null;
  }
  const label = () => { const r = reach(); return !r || r.how === 'mine' || r.how === 'left' || r.how === 'stray' ? isBike(r?.car) ? 'Get on' : 'Get in' : 'Steal car'; };
  const route = c => { // around the car to the driver's door
    const dx = me.x - c.x, dy = me.y - c.y, u = dx * Math.cos(c.a) + dy * Math.sin(c.a), v = dx * Math.sin(c.a) - dy * Math.cos(c.a), end = u >= 0 ? 48 : -48, pts = []; if (v < 18) { if (Math.abs(u) < 40) pts.push(seat(c, Math.min(v, -28), end)); pts.push(seat(c, 34, end)); } return [...pts, seat(c, 34, -3)];
  };
  function board() { // F on foot
    if (steps) return true; const r = reach(); if (!r) return false; const {car: c, how} = r, facing = () => Math.atan2(c.y - me.y, c.x - me.x); talkOver();
    if (how === 'rival') { say(`${c.name} locks the doors`, 'That one you have to beat in a race.', 4); return true; } if (parked && phone?.tow() && how !== 'mine') { say('Not now', 'Beto is still working on your car.', 3); return true; }
    const theft = how === 'lot' || how === 'driver' || how === 'cop', gun = me.gun, ajar = k => { c.ajar = k; }; let target = c, victim = null; c.held = true; if (theft) c.v = 0; if (how === 'lot') { lotCars.splice(lotCars.indexOf(c), 1); c.gone = true; taken.push(c); strays.push(c); }
    const list = [walk(route(c), 290), {t: isBike(c) ? .1 : how === 'lot' ? 1.1 : .32, begin() { me.act = how === 'lot' ? 'cook' : 'open'; if (how !== 'lot' && !isBike(c)) clunk(); }, go: k => { me.a += angle(facing() - me.a) * .3; ajar(how === 'lot' ? E(clamp(k * 4 - 3, 0, 1)) : E(k)); if (how === 'lot' && k > .3 && !c.popped) { c.popped = true; clunk(); } }, end: () => { me.act = null; }}];
    if (how === 'driver' || how === 'cop') list.push({t: .6, begin() { c.empty = true; clunk(); victim = driver(c); say(...(how === 'cop' ? ['That was a police car', 'Did you just take a police car?'] : gun ? ['Take it, take it!', 'They ran before you could ask twice.'] : line([['Hey! That is my car!', 'Every siren in town is about to hear about it.'], ['Are you serious?', 'My groceries are in there!'], ['Get off me!', 'You pulled the driver out.'], ['Not again', 'This is the second time this month.']])), 4); }, go: k => { me.act = 'open'; const s = seat(c, 14 + E(k) * 34, 6 + k * 18); victim.x = s.x; victim.y = s.y; victim.bend = 1 - k; victim.a = Math.atan2(victim.y - c.y, victim.x - c.x); }, end() { victim.act = null; victim.held = false; victim.loose = true; scare(victim, 9); me.act = null; }});
    list.push({t: .36, begin() { me.act = 'getin'; }, go: k => { const s = seat(c, 34 - (isBike(c) ? 28 : 21) * E(k), -3 + 4 * k); me.bend = E(clamp(k * 1.3, 0, 1)); place(s.x, s.y, c.a); me.hidden = k > .85; }, end: () => { steps = null; swap(target, how, theft); }}); play(list); steps.car = c; return true;
  }
  function driver(c) { // whoever was behind the wheel is now on foot
    const s = seat(c, 14, 6), p = {x: s.x, y: s.y, a: c.a - Math.PI / 2, seg: segs.reduce((a, b) => segDist(c, a) < segDist(c, b) ? a : b), panic: 0, down: 0, step: 0, pace: 45 + rand(20), offer: 0, wants: 1, cash: 10 + Math.floor(rand(40)), shirt: c.cop ? '#1d2742' : pick(CAR_COLORS), skin: pick(SKIN), hair: pick(HAIR), cut: pick(Object.keys(CUTS)), act: 'getin', bend: 1, held: true};
    let far = 0; people.forEach((q, i) => { if (dist(q, me) > dist(people[far], me)) far = i; }); people[far] = p; return p;
  }
  function swap(c, how, theft) { // from now on you are driving this one
    const seen = how !== 'lot' || people.some(p => !p.down && dist(p, me) < 420) || cops.some(p => dist(p, me) < 700); cancel();
    if (how !== 'mine' && parked) { if (parked.hot) strays.push(parked); else left = parked; } parked = null; const own = how === 'mine' ? !c.hot : how === 'left';
    Object.assign(me, {foot: false, gun: false, swim: false, vx: 0, vy: 0, x: c.x, y: c.y, a: c.a, flooded: c.flooded, towed: c.towed, soak: 0, ajar: 1, hot: own ? null : c.hot || hotOf(c), cop: !own && !!c.cop}); if (how === 'left') left = null; paint(me); strays = strays.filter(s => s !== c); while (strays.length > 6) strays.shift(); c.held = false; c.ajar = 0; c.empty = false;
    if (how === 'driver') renew(c); if (how === 'cop') cops = cops.filter(q => q !== c); if (!theft) return;
    save.stolen = (save.stolen || 0) + 1; if (seen) crime(how === 'cop' ? 2.2 : how === 'driver' ? 1 : .6); if (how === 'lot') say(`You took the ${me.hot.name.toLowerCase()}`, seen ? 'Somebody saw you and called it in.' : 'Nobody saw a thing.', 4); else if (save.stolen < 3) say(`You are driving the ${me.hot.name.toLowerCase()}`, 'Your own car stays where you left it, and it is marked on the map.', 5);
  }
  function renew(c) { // a different car joins traffic somewhere out of sight
    for (let i = 0; i < 60; i++) { const s = pick(HOME_SEGS), t = .15 + rand(.7), x = s.a.x + (s.b.x - s.a.x) * t, y = s.a.y + (s.b.y - s.a.y) * t; if (i < 59 && Math.hypot(x - me.x, y - me.y) < 1900) continue; Object.assign(c, {from: s.a, to: s.b, x, y, a: Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x), v: 0, hits: 0, wreck: 0, color: pick(CAR_COLORS), kind: pickKind()}); return; }
  }
  function getOut() { // the car has just been parked and you are standing beside it: play how you got there
    const c = parked, to = {x: me.x, y: me.y}, from = seat(c, 13, 1); c.full = true; talkOver(); play([{t: isBike(c) ? .05 : .26, begin: () => { if (!isBike(c)) clunk(); me.hidden = true; }, go: k => { c.ajar = E(k); }}, {t: .34, begin: () => { me.hidden = false; c.full = false; me.act = 'getin'; put = null; }, go: k => { me.bend = 1 - E(k); const u = E(k); place(mix(from.x, to.x, u), mix(from.y, to.y, u), c.a - Math.PI / 2 * u); }, end: () => { me.act = null; }}]); put = {...to};
  }
  const own = () => left || (parked && !parked.hot ? parked : null);
  function claim() { if (!left) return; if (me.foot) { if (parked) strays.push(parked); parked = left; } else Object.assign(me, {hot: null, cop: false}); left = null; } // your own car is wherever a dealer or garage needs it

  // ---------- Strangers ----------
  const NAMES = ['Alex', 'Jo', 'Chuy', 'Sam', 'Lupe', 'Robin', 'Pat', 'Guadalupe', 'Taylor', 'Jessie', 'Cruz', 'Charlie', 'Angel', 'Morgan', 'Rene', 'Casey', 'Ariel', 'Frankie', 'Jamie', 'Trini', 'Dakota', 'Noel', 'Sky', 'Reyes'];
  const KINDS = {
    cheerful: {hi: ['Hey, friend!', 'Beautiful day, isn\'t it?'], chat: ['I waved at eleven people today. Nine waved back.', 'I am learning the accordion. My neighbors are moving.', 'Every morning I say hi to the Tower of the Americas. It never answers.'], good: 'You just made my whole week.', bad: 'Wow. I was having such a good day.'},
    busy: {hi: ['Make it quick, I am late.', 'Yes? I have a meeting.'], chat: ['Loop 410 took forty minutes. For two exits.', 'I have had three coffees and one tortilla.', 'My boss thinks I am at the dentist.'], good: 'Okay, that was actually nice. Thank you.', bad: 'I do not have time for this.'},
    tourist: {hi: ['Excuse me, is this downtown?', 'Hello! We are visiting.'], chat: ['Is the River Walk a river or a walk?', 'We looked for the basement of the Alamo. They laughed at us.', 'I bought four cowboy hats. I have one head.'], good: 'People here are so friendly!', bad: 'The guidebook did not mention you.'},
    foodie: {hi: ['Do you smell that? Fajitas.', 'I am walking to my second lunch.'], chat: ['Puffy tacos on the Westside. Do not argue with me.', 'If the tortilla is not handmade, I leave.', 'Big Red and barbacoa. Sunday. That is the rule.'], good: 'You get the last bite of my taco. Almost.', bad: 'I hope your salsa is always watery.'},
    racer: {hi: ['Nice ride you had there.', 'You drive, right? I can tell.'], chat: ['Broadway Bea has never lost on a Tuesday.', 'Lift before the corner, not in it.', 'Drift on Military, but watch for the cops by the bridge.'], good: 'Respect. See you out on the Loop.', bad: 'Say that again at a red light.'},
    fan: {hi: ['Go Spurs go!', 'Did you see the game?'], chat: ['I still have my shirt from 1999. It still fits. Mostly.', 'Hornets on Friday night. The whole east side goes.', 'I yelled so loud at the last game that I scared the mascot.'], good: 'You are on my team now.', bad: 'Boo. Boo!'}};
  let talk = null, tip = null; const met = p => p.who ||= {name: pick(NAMES), kind: pick(Object.keys(KINDS)), mood: 0, n: Math.floor(rand(3)), hz: 130 + rand(230)};
  const here = () => inside || me, free = () => me.foot && !me.swim && !me.fishing && !steps && !race && !campus?.busy() && !boss?.busy();
  function near(r = 48, facing = true) { // the person in front of you
    if (!free() || inside) return null; const list = [...people, ...(campus?.near(me, 200) ? campus.folks() : [])].filter(p => !p.down && !p.held && !(p.jog != null) && dist(p, me) < r && (!facing || Math.abs(angle(Math.atan2(p.y - me.y, p.x - me.x) - me.a)) < 1.2)); return list.sort((a, b) => dist(a, me) - dist(b, me))[0] || null;
  }
  const greet = (r, facing) => { const p = near(r, facing); return !p ? null : me.gun ? {label: 'Rob them', run: () => mug(p)} : p.panic > clock ? null : {label: p.who ? 'Talk to ' + p.who.name : 'Talk', run: () => meet(p)}; };
  let poses = []; const pose = (p, name, secs) => { rest(p); poses.push({p, was: p.act, t: clock + secs}); p.act = name; p.actAt = clock; p.freeze = clock + secs; }, rest = p => { poses = poses.filter(q => { if (p ? q.p !== p : q.t > clock) return true; q.p.act = q.was; q.p.freeze = 0; }); }; // hold a pose for a moment, then go back to what they were doing
  function mug(p) { pose(p, 'up', 1.6); const n = p.cash; p.cash = 0; crime(.7); say(n ? `They hand over $${n}` : 'Their pockets are empty', n ? '"Please, just take it."' : 'You already took everything.', 3); save.cash += n; }
  function voice(p) { const {hz} = met(p); sound(t => { for (let i = 0; i < 5; i++) note(au.fx, t + i * .075, hz * (.9 + rand(.25)), .06, .07, 'triangle', .01); }); }
  function meet(p) {
    if (stars()) return say('They back away', 'Nobody wants to chat while the police are after you.', 3); rest(p); const w = met(p), k = KINDS[w.kind]; phone?.close(); for (const q in keys) keys[q] = false; mouse.down = false; me.vx = me.vy = 0; talk = {p, a: p.a, side: Math.random() < .5 ? 1 : -1, act: p.act}; if (!p.sit) p.act = 'talk'; w.met ? reply(w.mood < 0 ? 'Oh. You again.' : line(['You again! Good.', 'Hey, back already?'])) : reply(line(k.hi)); w.met = true;
  }
  const feel = (w, n) => { w.mood = clamp(w.mood + n, -3, 5); if (w.mood >= 4 && !w.pal) { w.pal = true; save.friends = (save.friends || 0) + 1; phone?.text(w.name, line(['It was good meeting you! Save my number.', 'Saved your number. Tacos soon?', 'That was fun. Say hi if you see me around.'])); } };
  function reply(words) { if (!talk) return; talk.words = words; voice(talk.p); show(); }
  const act = (p, name, secs = 1.2) => { if (!p.sit) { p.act = name; p.actAt = clock; if (p !== me) talk.back = clock + secs; } if (p === me) { me.act = name; me.actAt = clock; talk.mine = clock + secs; } };
  function choices() {
    const {p} = talk, w = met(p), k = KINDS[w.kind], outdoors = !inside, list = [['How is it going?', () => { feel(w, w.n < 3 ? .5 : 0); reply(k.chat[w.n++ % k.chat.length]); }], ['Give a compliment', () => { if (w.nice) return reply('You already said that. I still liked it.'); w.nice = true; feel(w, 1.5); act(p, 'wave'); reply(k.good); }],
      ['High five', () => { if (w.mood < 0) return reply('No. Hand down.'); act(me, 'five', .9); act(p, 'five', .9); sound(t => hiss(au.fx, t + .3, .06, .3, 'highpass', 900)); feel(w, .5); reply(line(['Yes! Up top!', 'Solid. Nine out of ten.', 'Ow. Good one, though.'])); }]];
    if (!p.sit) list.push(['Dance together', () => { if (w.mood < 0) return reply('With you? No.'); act(me, 'dance', 4); act(p, 'dance', 4); chime([523, 659, 784, 659]); feel(w, 1); reply(line(['Okay, one song!', 'I only know cumbia. Follow me!'])); }]);
    list.push(['Take a selfie', () => { if (w.mood < 0) return reply('Put that phone away.'); act(me, 'selfie', 1.6); const n = w.pic ? 0 : 5 + Math.floor(rand(30)); w.pic = true; save.followers += n; sound(t => hiss(au.fx, t + .5, .05, .25, 'highpass', 3000)); feel(w, .5); reply(n ? `Tag me in it! (+${n} followers)` : 'Another one? Fine, get my good side.'); }]);
    if (outdoors) list.push(['What should I see here?', () => { const fresh = LANDMARKS.filter(l => !save.found.includes(l.name)), l = [...(fresh.length ? fresh : LANDMARKS)].sort((a, b) => dist(a, me) - dist(b, me))[fresh.length ? 0 : 1 + Math.floor(rand(5))], a = Math.atan2(l.y - me.y, l.x - me.x), way = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'][(Math.round(a / (Math.PI / 4)) + 8) % 8]; tip = {x: l.x, y: l.y + 60, r: 150, t: clock + 300}; reply(`${l.name}! Head ${way}. I put it on your map.`); }]);
    if (outdoors && p.offer && save.weed) list.push(['Offer weed', () => { bye(); sell(p); }]); list.push(['Give $5', () => { if (save.cash < 5) return reply('You look like you need it more than me.'); save.cash -= 5; feel(w, 2); chime([659, 880]); act(p, 'wave'); reply(line(['For me? You are too kind.', 'Lunch is on you, then. Thank you!', 'Bless you. Really.'])); }]);
    list.push(['Insult them', () => { feel(w, -2.5); if (!inside && !p.sit && Math.random() < .45) { const a = Math.atan2(me.y - p.y, me.x - p.x); act(p, 'open', .5); talk.shove = {a, t: .22}; health = Math.max(.1, health - .12); sound(t => hiss(au.fx, t, .08, .3, 'lowpass', 500)); talk.end = clock + 1.4; return reply(line(['Get out of my face!', 'Say it to my hand!'])); } talk.end = clock + 1.8; reply(k.bad); }]);
    return [...list.slice(0, 9), ['Say bye', bye]];
  }
  function show() { const w = met(talk.p); $('who').textContent = w.name + (w.pal ? ', your friend' : ''); $('words').textContent = talk.words; portrait($('face'), talk.p); talk.list = choices(); const last = talk.list.length - 1, was = [...$('picks').children].indexOf(document.activeElement); $('picks').replaceChildren(...talk.list.map(([t, run], i) => Object.assign(document.createElement('button'), {textContent: i === last ? controls.words(t + ' (E)') : `${i + 1}. ${t}`, className: i === last ? 'only' : '', onclick: () => choose(i)}))); $('talk').hidden = false; if (was >= 0) $('picks').children[Math.min(was, last)].focus(); }
  const choose = i => { if (talk && !talk.end) talk.list[i]?.[1](); };
  function bye() { if (!talk) return; const {p} = talk; talkOver(); if (!p.sit && met(p).mood >= 0) pose(p, 'wave', .9); }
  function talkOver() { if (!talk) return; const {p} = talk; p.act = p.sit || p.auto ? talk.act : null; if (p.sit) p.a = talk.a; else if (p.still || inside) p.a = talk.a; if (talk.mine) me.act = null; talk = null; $('talk').hidden = true; document.activeElement?.blur?.(); }
  function key(e) {
    if (e.code === 'Escape' || (!e.repeat && (e.code === 'KeyE' || e.code === 'KeyF'))) { e.preventDefault(); return bye(); } const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code); if (n && +n[1] && +n[1] < talk.list.length && !e.repeat) return choose(n[1] - 1);
    const step = {ArrowDown: 2, KeyS: 2, ArrowUp: -2, KeyW: -2, ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1}[e.code]; if (!step) return; e.preventDefault(); const all = [...$('picks').children], i = all.indexOf(document.activeElement); all[i < 0 ? 0 : clamp(i + step, 0, all.length - 1)]?.focus();
  }
  function portrait(c, p) { // a small drawn face
    const old = g; g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#54405c'; g.fillRect(0, 0, 168, 168); g.translate(84, 80); g.scale(1.75, 1.75); const {skin, hair, cut, shirt} = p, slab = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, oval = (c, x, y, w, h) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill(); }, sad = met(p).mood < 0;
    if (cut === 'long') oval(hair, 0, 4, 25, 33); if (cut === 'afro') oval(hair, 0, -9, 31, 28); slab(shirt, -31, 29, 62, 40, 14); R(skin, -7, 17, 14, 17); oval(skin, 0, 0, 19, 24); C(skin, -19, 2, 4); C(skin, 19, 2, 4); if (cut !== 'bald' && cut !== 'mohawk') { g.fillStyle = hair; g.beginPath(); g.ellipse(0, -13, 20, cut === 'fade' ? 12 : 15, 0, Math.PI, TAU); g.fill(); slab(hair, -20, -17, 40, 7, 3); } if (cut === 'curly' || cut === 'curls') for (let i = 0; i < 7; i++) C(hair, -18 + i * 6, -20 - Math.sin(i / 6 * Math.PI) * 9, 7); if (cut === 'mohawk') slab(hair, -5, -35, 10, 22, 4);
    for (const q of [-8, 8]) { C('#fff', q, 0, 3.6); C('#1b1310', q, .4, 2); R(hair, q - 4.5, -7.5, 9, 2.2); } g.strokeStyle = '#00000040'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 3); g.lineTo(-2.5, 9); g.lineTo(1.5, 9); g.stroke(); g.strokeStyle = '#7c2f2a'; g.lineWidth = 2.2; g.beginPath(); if (sad) g.arc(0, 20, 6, Math.PI + .35, TAU - .35); else g.arc(0, 10, 6, .35, Math.PI - .35); g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0); g = old;
  }
  function chatting(dt) {
    const {p} = talk, m = here(); if (stars() || p.down || p.panic > clock || !me.foot || dist(p, m) > 120 || steps) return talkOver(); if (talk.end && clock > talk.end) { const w = met(p); talkOver(); if (!inside && !p.sit) { p.a = Math.atan2(p.y - me.y, p.x - me.x); p.loose = false; } return w; }
    const to = Math.atan2(p.y - m.y, p.x - m.x); if (me.act !== 'dance') me.a += angle(to - me.a) * Math.min(1, dt * 9); if (!p.sit) { p.a += angle(to + Math.PI - p.a) * Math.min(1, dt * 7); if (talk.back && clock > talk.back) { talk.back = 0; p.act = 'talk'; } } if (talk.mine && clock > talk.mine) { talk.mine = 0; me.act = null; }
    if (talk.shove) { me.vx = Math.cos(talk.shove.a) * 190; me.vy = Math.sin(talk.shove.a) * 190; moveMe(dt); if ((talk.shove.t -= dt) < 0) { talk.shove = null; me.vx = me.vy = 0; } }
  }

  // ---------- Every frame ----------
  function tick(dt) {
    if (tip && (clock > tip.t || dist(tip, me) < 330)) tip = null; if (!dt) return; if (poses.length) rest(); if (talk) chatting(dt); if (me.ajar && !me.foot) { const was = me.ajar; me.ajar = Math.max(0, me.ajar - dt / .28); if (was && !me.ajar) shut(); }
    for (const c of [parked, ...still()]) if (c?.ajar && steps?.car !== c && !c.full) { c.ajar = Math.max(0, c.ajar - dt / .3); if (!c.ajar) shut(); } if (!steps) { if (fade) fade = Math.max(0, fade - dt / .35); return; }
    if (put && Math.hypot(me.x - put.x, me.y - put.y) > 70 && !inside) { for (const c of [steps.car, parked]) if (c) { c.full = c.empty = false; } return cancel(); } // something else moved you, so stop pretending
    const s = steps, q = s[0]; at += dt; const k = q.t > 0 ? Math.min(1, at / q.t) : 1; q.go?.(k); if (k < 1 || steps !== s) return; at = 0; q.end?.(); if (steps !== s) return; s.shift(); if (s.length) s[0].begin?.(); else cancel();
  }
  const aside = (ex, ey, x, y, by, up = 18) => { const wide = innerWidth > 700, l = Math.hypot(x - ex, y - ey) || 1, k = wide ? by : 0; return [x - (y - ey) / l * k, wide ? up : up - 34, y + (x - ex) / l * k]; }; // the panel sits on the right of a wide screen, or below on a tall one, so aim the camera to leave room
  const cam = () => { if (inside) return null; if (view) { const v = view;  if (v.cut) { view = [...v]; } return v; } if (!talk) return null; const {p, side} = talk, x = (p.x + me.x) / 2, y = (p.y + me.y) / 2, a = Math.atan2(p.y - me.y, p.x - me.x) + Math.PI / 2 * side; const f = a - Math.PI / 2 * side; return [x + Math.cos(a) * 88 - Math.cos(f) * 30, 46, y + Math.sin(a) * 88 - Math.sin(f) * 30, ...aside(x + Math.cos(a) * 88, y + Math.sin(a) * 88, x, y, 34)]; };
  const roomCam = () => { if (!talk || !inside || cozy?.busy()) return null; const {p} = talk, x = (p.x + inside.x) / 2, y = (p.y + inside.y) / 2, a = Math.atan2(p.y - inside.y, p.x - inside.x), s = [1, -1].map(s => ({x: x - Math.sin(a) * 135 * s - Math.cos(a) * 40, y: y + Math.cos(a) * 135 * s - Math.sin(a) * 40})), over = q => Math.max(0, 14 - q.x, q.x - 626) + Math.max(0, 14 - q.y); const q = over(s[0]) - s[0].y * .01 < over(s[1]) - s[1].y * .01 ? s[0] : s[1]; return [clamp(q.x, 14, 626), 82, Math.max(14, q.y), ...aside(q.x, q.y, x, y, 52, 24)]; };
  const draw = () => { if (fade > .01) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(6,4,8,${fade})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); } air?.draw(); };
  function door2d() { // the door in use, seen from above
    if (!gate?.ajar || inside) return; g.save(); g.translate(gate.x, gate.y); g.rotate(gate.a - Math.PI / 2); const w = gate.w / 2; R('#120c0a', -w, -5, w * 2, 6); R('#ffd98a', -w + 2, -4, w * 2 - 4, 3); for (const s of gate.pair ? [-1, 1] : [-1]) { g.save(); g.translate(s * w, 1); g.rotate(-s * (gate.ajar * 1.7)); R(gate.color, s < 0 ? 0 : -(gate.pair ? w : 2 * w), -1.6, gate.pair ? w : 2 * w, 3.6); g.restore(); } g.restore();
  }
  const reset = () => { talkOver(); cancel(); gate = null; swing = 0; for (const c of [parked, me]) if (c) c.ajar = 0; };
  const fresh = () => { reset(); left = null; strays = []; tip = null; Object.assign(me, {hot: null, cop: false}); for (const c of taken) { c.gone = c.popped = false; if (!lotCars.includes(c)) lotCars.push(c); } taken = []; for (const p of people) if (p.who) p.who = null; };
  return {open, leave, board, getOut, label, reach, own, claim, still, near, greet, meet, choose, bye, talking: () => !!talk, partner: () => talk?.p, with: p => talk?.p === p || p.held || p.freeze > clock, key, tick, cam, roomCam, draw, door2d, gate: () => gate?.ajar > 0 && !inside ? gate : null, swing: () => swing, busy: () => !!steps || !!air?.busy(), hold: () => !!steps || !!talk || !!air?.busy(), goal: () => tip && !race && !job ? tip : null, reset, fresh, say: () => talk?.words, doorOf};
})();

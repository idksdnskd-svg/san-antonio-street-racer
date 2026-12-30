'use strict';
// Multiplayer. Everyone in the same room shares one city: you see each other's cars, names, shots and chat, and can race.
// Each player's own page decides what happens to that player. All that travels is a small "here I am" note, sent about 12 times a second.
// Whatever arrives comes from someone else's page, so it is cleaned before use and only ever drawn as text
net = (() => {
  const VERSION = 7; // sent with every note. Raise it when friends with an older copy of the game still open would see something wrong, such as a new way to move around. rides.js checks it
  const KINDS = ['car', 'pickup', 'low', 'sport', 'c1500', ...VEHICLES.map(v => v.kind), ...MARKET_CARS.map(v => v.kind)], OPEN = 'city', GREEN = '#7dffa8', KEYS = Object.keys(N), KEYOF = new Map(KEYS.map(k => [N[k], k]));
  const mates = new Map(), muted = new Set(), log = []; let room = null, code = '', mine = '', state = 'off', off = [], sentAt = 0, was = '', count = 0, invite = null, asked = null, waveUntil = 0, safe = 0, score = 0, lastTime = 0, lastWhere = '', sayUntil = 0, held = null, session = 0, since = 0;
  const line = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, max);
  const num = (v, lo, hi, or = 0) => Number.isFinite(v) ? clamp(v, lo, hi) : or, tint = (v, or) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : or, obj = v => v && typeof v === 'object' ? v : {};
  const chans = new Map(); // other files can send something along with every note: channel('key', {write: () => value or undefined, read: (mate, value) => {}}). What arrives is not checked here, so read() has to
  const direct = new Set(); // functions that get (mate, value) when something arrives straight from one friend. It is not checked here either
  const channel = (key, c) => { chans.set(key, c); };
  let name = ''; try { name = line(localStorage.getItem('sa-racer-name'), 14); } catch {} if (!name) name = 'Racer ' + Math.floor(100 + rand(900));
  function rename(v) { name = line(v, 14) || name; try { localStorage.setItem('sa-racer-name', name); } catch {} if (room) tell({n: name}); }
  const tell = patch => { room?.presence(patch).catch(() => {}); };

  // ---------- Coming and going ----------
  let service = null; const reach = () => service ||= window.p2p ? Promise.resolve(window.p2p) : Promise.race([Promise.resolve(window.claude?.use?.('room') ?? null), new Promise(r => setTimeout(r, 15000, null))]).catch(() => null).then(s => { if (!s) service = null; return s; });
  async function join(want) { // resolves with '' when you are in, or with what went wrong
    leave(); const id = want ? 'crew-' + want.toLowerCase() : OPEN, turn = ++session; state = 'joining'; let got = null, why = '';
    const all = await reach(); if (turn !== session) return 'Cancelled.';
    if (!all) why = 'Multiplayer could not connect. It works on the game\'s claude.ai page, for people who are signed in and invited to it.';
    else try { got = await all.join(id); } catch (e) { why = e?.code === 'not_permitted' || e?.code === 'not_granted' ? 'You are not allowed into multiplayer here. Ask the owner of the game to invite you.' : e?.code === 'limit_reached' ? 'That room is full.' : 'That did not connect. Try again in a moment.'; }
    if (turn !== session) { got?.leave(); return 'Cancelled.'; } if (!got) { state = 'off'; return why; }
    room = got; code = want.toUpperCase(); state = 'on'; score = 0; count = 0; was = ''; held = null; safe = clock + 4; since = performance.now(); almanac.fresh(); save.pvp ??= true;
    const lost = () => { if (turn !== session) return; leave(); say('Multiplayer disconnected', 'You are playing on your own now. Join again from the main menu.', 6); };
    off = [room.onPeers(c => { if (turn === session) meet(c.peers); }, lost)]; room.onDirect?.((from, d) => { const m = mates.get(from); if (turn === session && m) for (const f of direct) f(m, d); }); tell({n: name, sc: 0}); push(true); return '';
  }
  function leave() { session++; if (race?.live) endRace(); for (const f of off) f(); off = []; room?.leave().catch(() => {}); room = null; state = 'off'; mates.clear(); mine = ''; invite = asked = null; log.length = 0; drawLog(); closeChat(); }

  // ---------- Reading what the others say ----------
  function meet(peers) {
    const here = new Set(); for (const p of peers) {
      if (p.sameTab) { mine = p.peer; continue; } if (p.kind !== 'viewer') continue; const q = obj(p.presence); if (!q.at) continue; here.add(p.peer);
      let m = mates.get(p.peer); const at = obj(q.at), first = !m, now = performance.now();
      if (first) { m = {id: p.peer, x: num(at.x, 0, WIDE), y: num(at.y, 0, DEEP), a: num(at.a, -1e4, 1e4), step: 0, v: 0, shots: num(q.sh?.i, 0, 1e9), chat: num(q.m?.i, 0, 1e9), kos: num(q.ko?.i, 0, 1e9), waves: num(q.wv, 0, 1e9), jabs: num(q.ph?.i, 0, 1e9)}; mates.set(p.peer, m); }
      if (m.raw !== q) { m.raw = q; read(m, q, at, now); } if (first) { note2(`${m.name} joined`); chime([523, 784]); }
    }
    for (const [id, m] of mates) if (!here.has(id)) { mates.delete(id); for (const c of chans.values()) c.read?.(m, undefined); note2(`${m.name} left`); if (invite?.from === id) invite = null; if (asked?.to === id) asked = null; if (race?.foe === m) { endRace(); say(`${m.name} left`, 'The race is off.', 4); } }
  }
  const armed = id => typeof id === 'string' && Object.hasOwn(pack.GUNS, id) ? pack.GUNS[id] : null; // which gun they say they have
  let behind = false; // a friend has a newer copy of the game than this page
  function read(m, q, at, now) {
    m.name = line(q.n, 14) || 'Someone'; m.version = num(q.vn, 0, 1e6); if (m.version > VERSION && !behind) { behind = true; say('Your game is out of date', `${m.name} has a newer version. Open the players list to update yours.`, 9); } const look = obj(q.lk), car = obj(q.cr); if (m.at !== q.at) { m.at = q.at; m.when = now; m.tx = num(at.x, 0, WIDE); m.ty = num(at.y, 0, DEEP); m.ta = num(at.a, -1e4, 1e4); m.vx = num(at.u, -1500, 1500); m.vy = num(at.w, -1500, 1500); m.foot = !!at.f; m.gun = !!at.g; m.holds = armed(at.g)?.id; m.swim = !!at.s; if (at.j && !m.air && m.foot) { m.hop = 0; spring(m, Math.hypot(m.vx, m.vy)); } m.air = !!at.j; if (m.swim || !m.foot) { m.leap = null; m.hop = 0; } m.boat = boats?.mate(at.b) || null; m.sit = m.boat ? 1 : 0; m.lift = m.boat ? boats.KINDS[m.boat.kind].seat : 0; if (m.boat) m.boat.lake = fromShore(m) < 0; const was = m.where; m.where = line(at.i, 40); m.away = !!at.z; m.gone = !!at.h || !!m.where; indoors(m, at); if (m.where && was === '' && !m.in && dist(m, me) < 1400) note2(`${m.name} went into ${m.where}`); }
    m.shirt = tint(look.s, '#d81e6a'); m.skin = SKIN[1]; m.sex = look.g === 'f' ? 'f' : 'm'; m.hair = tint(look.h, '#2a1a14'); m.cut = CUTS[look.c] ? look.c : 'short'; m.style = 'jacket'; m.wear = clothes?.read(look.w); /* the actual pieces. Friends on an older version of the game only send colors */ if (look.p) m.pants = tint(look.p, '#33435f'); if (look.o) m.shoes = tint(look.o, '#ecebe6');
    m.color = tint(car.c, '#8b939b'); m.stripe = tint(car.s, null); m.kind = KINDS.includes(car.k) ? car.k : 'car'; m.mods = typeof car.m === 'string' && car.m.length < 200 ? modText(modsOf(car.m)) : ''; m.score = num(q.sc, 0, 9999); m.fair = q.pv === false; if (Number.isFinite(q.hr) && q.hr !== m.hr) { m.hr = q.hr; m.hrAt = now; const up = num(q.up, 0, 1e7); m.since = Math.min(m.since ?? Infinity, now - up * 1000); }
    for (const [key, c] of chans) c.read?.(m, q[key]);
    { const k = obj(q.pk); m.park = q.pk ? Object.assign(m.park || {empty: true, v: 0}, {x: num(k.x, 0, WIDE), y: num(k.y, 0, DEEP), a: num(k.a, -1e4, 1e4), color: m.color, stripe: m.stripe, kind: m.kind, mods: m.mods}) : null; }
    const quiet = muted.has(m.id), s = obj(q.sh), i = num(s.i, 0, 1e9), new1 = Math.min(3, i - m.shots); m.shots = i; const gun = armed(s.k);
    if (new1 > 0 && s.r) { if (m.in && inside) { const x = num(s.x, 0, roomW()), y = num(s.y, 0, roomH()), a = num(s.a, -1e4, 1e4), up = num(s.u, -3, 3), ray = {a: {x, y}, b: {x: x + Math.cos(a) * 700, y: y + Math.sin(a) * 700}}, h = 36 + up * dist({x, y}, inside); gunshot(.7, gun?.id); inside.shot = {t: clock, x, y, a, up}; if (segDist(inside, ray) < 18 && h > -6 && h < 55) wound({harm: fights(m), mate: m, a, x: inside.x, y: inside.y, room: true, hurt: gun?.harm}); } }
    else if (new1 > 0 && !m.gone && !inside) { const b = {x: num(s.x, 0, WIDE), y: num(s.y, 0, DEEP), a: num(s.a, -1e4, 1e4)}; if (Number.isFinite(s.u)) Object.assign(b, {h: num(s.h, 0, 60), up: num(s.u, -3, 3)}); if (dist(b, me) < 1600) { gunshot(.5, gun?.id); if (!gun?.quiet) puff(b.x + Math.cos(b.a) * 14, b.y + Math.sin(b.a) * 14, '#ffd23f', .08); const more = {mate: m, harm: fights(m), hurt: gun?.harm, gun: gun?.id}; bullets.push(gun?.lob && b.up !== undefined ? {...b, ...more, lob: true, life: 6, low: 0} : {...b, ...more, life: gun ? gun.range / gun.speed : .55}); } }
    { const k = obj(q.ph), i = num(k.i, 0, 1e9), n = Math.floor(num(k.n, 0, 2)); if (i > m.jabs) { m.jabs = i; if ((m.in || !m.gone) && m.foot) { m.fight = {n, at: clock, until: clock + 1.8}; if (k.to === mine && mine && apart(m) < 90) m.aimed = {n, force: num(k.s, 1, 1.5, 1), t: clock + BLOWS[n].hit}; } } }
    { const c = obj(q.m), i = num(c.i, 0, 1e9), text = line(c.t, 90); if (i > m.chat) { m.chat = i; if (text && !quiet) { m.words = text; m.wordsUntil = now + 7000; note2(text, m.name); } } }
    { const k = obj(q.ko), i = num(k.i, 0, 1e9); if (i > m.kos) { m.kos = i; if (k.by === mine) { score++; save.cash += 100; tell({sc: score}); say(`You took down ${m.name}`, '+$100', 4); chime([392, 523, 659]); } else note2(`${mates.get(k.by)?.name || 'Someone'} took down ${m.name}`); } }
    { const i = num(q.wv, 0, 1e9); if (i > m.waves) { m.waves = i; m.waving = now + 2200; if (dist(m, me) < 900) note2(`${m.name} waved`); } }
    races(m, q, quiet);
  }
  // Inside a building. Everyone in the same store shares its room: at.r holds which store it is and where in it they stand
  const roomKey = (p, kind) => p && Number.isFinite(p.x) ? `${kind}@${Math.round(p.x)},${Math.round(p.y)}` : '', myRoom = () => inside ? inside.key ||= roomKey(inside.place, inside.kind.replace(/^home\d$/, 'home')) : '';
  function indoors(m, at) {
    const r = Array.isArray(at.r) && m.where ? at.r : null; m.room = r ? line(r[0], 60) : ''; if (!r) { m.in = null; return; }
    const big = ROOMS[m.room.split('@')[0]], x = num(r[1], 0, roomW(big), 320), y = num(r[2], 0, roomH(big) + 14, 384), act = typeof r[3] === 'string' && /^[a-z]{1,8}$/.test(r[3]) ? r[3] : null; m.spot = {x, y, act, sit: r[4] === 1 ? 1 : 0, lie: r[4] === 2 ? 1 : 0, lift: num(r[5], 0, big?.arena ? 200 : 60)};
    m.in = m.room && m.room === myRoom() ? m.in || Object.assign(Object.create(m), {mate: m, x, y, step: 0, boat: null, swim: false, foot: true, hop: 0}) : null;
  }
  function mingle(m, dt) { // once a frame, for a friend in the same room
    if (!m.where || !inside || m.room !== myRoom()) { m.in = null; return; } const s = m.spot, p = m.in ||= Object.assign(Object.create(m), {mate: m, x: s.x, y: s.y, step: 0, boat: null, swim: false, foot: true, hop: 0}), k = 1 - Math.exp(-11 * dt), x = p.x, y = p.y;
    p.x += (s.x - x) * k; p.y += (s.y - y) * k; { const gone = Math.hypot(p.x - x, p.y - y) / 1.45; p.step += Math.min(1, gone / strideOf(dt ? gone / dt : 0)); } if (p.did !== s.act) { p.did = s.act; p.actAt = clock; } p.act = performance.now() < (m.waving || 0) ? 'wave' : s.act; p.sit = s.sit; p.lie = s.lie; p.lift = s.lift;
  }
  const apart = m => m.in && inside ? dist(m.in, inside) / 1.45 : m.where || inside ? Infinity : dist(m, me); // people are drawn bigger indoors
  let onRoad = {at: -1, list: []}; const road = () => { if (!room) return []; if (onRoad.at !== clock) onRoad = {at: clock, list: near(4500)}; return onRoad.list; }; // friends whom traffic has to stop for, looked up once a frame
  const guests = foes => inside && room ? [...mates.values()].filter(m => m.in && (!foes || fights(m))).map(m => m.in) : [];
  const doorway = (place, kind) => { const key = roomKey(place, kind), n = room ? [...mates.values()].filter(m => m.room === key).length : 0; return n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 30 : 0; }; // so nobody walks in on top of somebody else
  const says = m => { const now = performance.now(); return now < (m.wordsUntil || 0) ? `${m.name}: ${m.words.length > 34 ? m.words.slice(0, 33) + '…' : m.words}` : m.name; };
  const fights = m => save.pvp !== false && !m.fair && !muted.has(m.id);

  // ---------- Racing each other ----------
  function lineUp(route, st, side) { me.vx = me.vy = 0; Object.assign(me, {x: st[0] - Math.sin(st[2]) * side, y: st[1] + Math.cos(st[2]) * side, a: st[2], boost: 1}); }
  const why = m => race ? 'Finish the race you are in first.' : me.foot ? 'Get in your car first.' : me.flooded ? 'Your car is flooded.' : stars() ? 'Lose the police first.' : inside || air?.busy() || job || campus?.busy() ? 'Finish what you are doing first.' : m.foot || m.gone ? `${m.name} is not in a car.` : '';
  function challenge(m) {
    const no = why(m); if (no) return say('No race yet', no, 4); const s = segs.reduce((a, b) => segDist(me, a) - a.w / 2 < segDist(me, b) - b.w / 2 ? a : b), ahead = Math.cos(me.a) * (s.b.x - s.a.x) + Math.sin(me.a) * (s.b.y - s.a.y) >= 0; let from = ahead ? s.a : s.b, to = ahead ? s.b : s.a;
    const options = () => Object.values(N).filter(n => dist(n, to) < 9000).map(n => routeTo(to, n, from)).filter(r => r[0] === to && r.length > 1 && r.length < 11); let all = options(); if (!all.length) { [from, to] = [to, from]; all = options(); } if (!all.length) return say('No room for a race here', 'Drive into town and try again.', 4);
    const long = all.filter(r => r.length > 4), route = pick(long.length ? long : all), a = Math.atan2(to.y - from.y, to.x - from.x), len = dist(from, to), t = clamp((me.x - from.x) * Math.cos(a) + (me.y - from.y) * Math.sin(a), Math.min(200, len / 2), Math.max(200, len - 500));
    asked = {to: m.id, id: Date.now() % 1e9 + Math.floor(rand(1000)), route: route.map(n => KEYOF.get(n)), st: [Math.round(from.x + Math.cos(a) * t), Math.round(from.y + Math.sin(a) * t), +a.toFixed(3)], until: performance.now() + 20000}; tell({rq: {id: asked.id, to: m.id, r: asked.route, st: asked.st}}); say(`You challenged ${m.name}`, 'Waiting for an answer.', 5);
  }
  function begin(m, id, keys2, st, side) {
    const route = keys2.map(k => N[k]); lineUp(route, st, side); invite = asked = null; closeMenu(); race = {foe: m, live: id, route, mine: 0, theirs: 0, start: clock + 3, top: 0, prize: 300}; held = {id, m, done: 0, told: 0}; tell({rg: {id, n: 0, t: 0}, rq: null}); say(`You and ${m.name}`, `First to the end of ${roadAt(route.at(-1))?.name || 'the road'} takes $300.`, 4);
  }
  function accept() { const i = invite, m = mates.get(i?.from); if (!m) { invite = null; return; } const no = why(m); if (no) return say('No race yet', no, 4); tell({ok: i.id}); begin(m, i.id, i.route, i.st, 36); }
  function races(m, q, quiet) {
    const r = obj(q.rq); if (r.to === mine && mine && r.id !== m.seen && !quiet && !race) { m.seen = r.id; const route = Array.isArray(r.r) ? r.r.filter(k => typeof k === 'string' && Object.hasOwn(N, k)).slice(0, 12) : [], st = Array.isArray(r.st) && r.st.length === 3 && r.st.every(Number.isFinite) ? [num(r.st[0], 40, WIDE - 40), num(r.st[1], 40, DEEP - 40), num(r.st[2], -7, 7)] : null; if (route.length > 1 && st && Number.isFinite(r.id)) { invite = {from: m.id, id: r.id, route, st, until: performance.now() + 18000}; say(`${m.name} wants to race`, me.foot ? 'Get in a car or on a motorcycle, then press E to accept.' : 'Press E to accept. You both line up on the road.', 8); chime([659, 880, 659]); } }
    if (asked && asked.to === m.id && q.ok === asked.id && !race) begin(m, asked.id, asked.route, asked.st, -36);
    const g = obj(q.rg); if (race?.live && race.foe === m && g.id === race.live) { race.theirs = num(g.n, -1, race.route.length); race.theirTime = num(g.t, 0, 1e7); }
  }
  function tickRace() { // called by updateRace in place of the computer driver
    const m = race.foe, t = clock - race.start; if (race.theirs < 0) { save.cash += 150; endRace(); return say(`${m.name} quit the race`, 'You get $150 for showing up.', 5); }
    if (dist(me, race.route[Math.min(race.mine, race.route.length - 1)]) < 210 && race.mine < race.route.length) { race.mine++; if (race.mine === race.route.length) held.done = Math.max(1, Math.round(t * 1000)); tell({rg: {id: race.live, n: race.mine, t: held.done}}); }
    const theirs = race.theirs >= race.route.length ? race.theirTime || 1 : 0; if (held.done && !held.wait) held.wait = clock + .7; if (!(held.done && (theirs || clock > held.wait)) && !(theirs && !held.done)) return;
    const win = held.done && (!theirs || held.done <= theirs), prize = race.prize; held.over = true; if (win) { save.cash += prize; say(`You beat ${m.name}`, `+$${prize}`, 6); chime([523, 659, 784, 1047]); } else say(`${m.name} wins this one`, 'Challenge them again any time.', 6); endRace();
  }

  // ---------- Every frame ----------
  let before = performance.now(); function tick() {
    const now = performance.now(), dt = Math.min(.1, (now - before) / 1000); before = now; if (!room) return;
    for (const m of mates.values()) { const age = Math.min(.35, (now - m.when) / 1000), x = m.tx + m.vx * age + (m.aside?.x || 0), y = m.ty + m.vy * age + (m.aside?.y || 0), far = Math.hypot(x - m.x, y - m.y), k = far > 500 ? 1 : 1 - Math.exp(-11 * dt), ox = m.x, oy = m.y; m.x += (x - m.x) * k; m.y += (y - m.y) * k; m.a += angle(m.ta - m.a) * (1 - Math.exp(-12 * dt)); m.v = Math.hypot(m.vx, m.vy); if (far < 500) m.step += (m.foot && !m.swim ? legs(m, m.vx, m.vy, dt) : 1) * Math.hypot(m.x - ox, m.y - oy) / strideOf(m.v); hopping(m, dt); if (m.swim) { m.back = m.vx * Math.cos(m.a) + m.vy * Math.sin(m.a) < -5; paddle(m, dt); } m.act = now < (m.waving || 0) ? 'wave' : m.play?.act; mingle(m, dt); }
    for (const m of mates.values()) if (m.aimed && clock >= m.aimed.t) { const {n, force} = m.aimed; m.aimed = null; if (!me.foot || me.boat || clock < safe || !fights(m) || apart(m) > 60) continue; const at = inside || me, from = m.in || m, a = Math.atan2(at.y - from.y, at.x - from.x); vitals?.hurt([.07, .09, .14][n] * force, a, {from: m}); me.hurt = {at: clock, n, a, back: Math.cos(angle(a - me.a)) > 0}; thud(n); if (n) gore?.spray(at.x, at.y, 27, a, n * 3, 80, .8); }
    if (invite && now > invite.until) invite = null; if (asked && now > asked.until) { say('No answer', 'They did not take the race this time.', 4); asked = null; tell({rq: null}); }
    if (held && !race) { if (!held.over) tell({rg: {id: held.id, n: -1, t: 0}}); held = null; }
    { let host = null; for (const m of mates.values()) if (m.since !== undefined) { const a = host || {id: mine, since}; if (m.since < a.since - 3000 || Math.abs(m.since - a.since) <= 3000 && m.id < a.id) host = m; } if (host && mine) almanac.follow(clamp(host.hr, -1e6, 1e6) + (now - host.hrAt) / 1000 / almanac.HOUR); } // the clock belongs to whoever has been here the longest. Somebody new takes over the time and the date they find
    if (me.act === 'wave' && now > waveUntil && !campus?.busy()) me.act = null; /* on the podium campus.js decides when the waving ends */ if (now - sentAt > (crash?.loose().some(b => !b.asleep) ? 50 : 80) || lastWhere !== myRoom()) push(); if (sayUntil && now > sayUntil) drawLog();
  }
  function downed(by) { count++; tell({ko: {i: count, by: by.id}}); note2(`${by.name} took you down`); safe = clock + 5; caught('You are down', `${by.name} got you.`, ...vitals.BILL); } // health.js calls this when another player landed the last hit
  const resting = () => !!title?.shown() || !$('menu').hidden || document.hidden || !!story?.talking(); // your game stands still
  function push(all) {
    sentAt = performance.now(); lastWhere = myRoom(); const r = Math.round, away = resting(), go = sports?.pace() || me, at = {x: r(me.x), y: r(me.y), a: +me.a.toFixed(2), u: away ? 0 : r(go.vx || 0), w: away ? 0 : r(go.vy || 0)}; if (me.foot) at.f = 1; if (me.gun) at.g = pack.gun().id; if (me.swim) at.s = 1; if (me.leap && !me.leap.land) at.j = 1; if (me.boat) at.b = me.boat.kind; if (inside) { at.i = line(inside.name, 40) || 'a building'; at.r = [myRoom(), r(inside.x), r(inside.y), me.act || 0, me.sit ? 1 : me.lie ? 2 : 0, +(me.lift || 0).toFixed(1)]; } if (away) at.z = 1; if (air?.busy() || (me.hidden && !me.ride)) at.h = 1;
    const body = {at, cr: {c: (me.foot && parked || me).color, s: (me.foot && parked || me).stripe || '', k: (me.foot && parked || me).kind || 'car', m: (me.foot && parked || me).mods || ''}, lk: {g: me.sex || 'm', s: save.look.shirt || '#d81e6a', h: save.look.color, c: save.look.cut, p: save.look.pants || '', o: save.look.shoes || '', w: me.wear}, pk: me.foot && parked ? {x: r(parked.x), y: r(parked.y), a: +parked.a.toFixed(2)} : null, pv: save.pvp !== false, vn: VERSION}; for (const [key, c] of chans) body[key] = c.write?.() ?? null; const text = JSON.stringify(body);
    if (all || sentAt - lastTime > 2000) { lastTime = sentAt; body.hr = +almanac.shown().toFixed(3); body.up = Math.round((sentAt - since) / 1000); } else if (text === was) return; was = text; tell(body);
  }
  let shots = 0; const fired = b => { if (room) tell({sh: {i: ++shots, x: Math.round(b.x), y: Math.round(b.y), a: +b.a.toFixed(3), k: b.gun, ...(inside ? {r: 1} : {}), ...(b.up === undefined ? {} : {h: Math.round(b.h), u: +b.up.toFixed(3)})}}); };
  let jabs = 0; const swung = (n, foe) => { if (room) tell({ph: {i: ++jabs, n, to: mates.has(foe?.id) ? foe.id : '', s: gym?.power() || 1}}); };
  const near = r => [...mates.values()].filter(m => !m.gone && dist(m, me) < r).sort((a, b) => dist(a, me) - dist(b, me)), live = () => near(2600).slice(0, 14);
  function wound(b) { if (!b.harm || clock < safe || !!inside !== !!b.room || !fights(b.mate)) return; if (b.room) gore?.spray(b.x, b.y, 36, b.a, 9, 130, .8); else puff(b.x, b.y, '#ff5a4d', .2); vitals?.hurt(b.lob ? b.hurt : (b.hurt || .12) * (aboard() ? .5 : 1), b.a, {from: b.mate, blood: b.room ? 0 : 9}); }
  function struck(path, b) { const m = live().find(m => !m.rides && segDist(m, path) < (m.foot ? 16 : 24) && meets(b, path, m, 38)); if (!m) return false; puff(m.x, m.y, m.foot ? '#ff5a4d' : '#ffd23f', .18); if (m.foot && fights(m)) gore?.spray(m.x, m.y, 22, b.a, 6, 120, .7); return true; }

  // ---------- Chat ----------
  const box = $('chat'), field = $('chatbox'); let lines = 0;
  function note2(text, who) { log.push({text, who, until: performance.now() + 12000}); if (log.length > 5) log.shift(); drawLog(); }
  function drawLog() { const now = performance.now(), list = log.filter(l => l.until > now); sayUntil = list.length ? list[0].until : 0; $('chatlog').replaceChildren(...list.map(l => { const p = document.createElement('p'); if (l.who) p.append(Object.assign(document.createElement('b'), {textContent: l.who + ' '})); else p.className = 'news'; p.append(l.text); return p; })); }
  function openChat() { if (!room || !$('menu').hidden) return; for (const k in keys) keys[k] = false; box.hidden = false; field.value = ''; field.focus({preventScroll: true}); }
  function closeChat() { box.hidden = true; field.blur(); }
  let words = 0; box.onsubmit = e => { e.preventDefault(); const t = line(field.value, 90); if (t && room && performance.now() - (box.last || -9e3) > 700) { box.last = performance.now(); tell({m: {i: ++words, t}}); note2(t, 'You'); } closeChat(); }; field.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); closeChat(); } }; field.onblur = () => { setTimeout(() => { if (document.activeElement !== field) box.hidden = true; }, 200); };

  // ---------- The list of players ----------
  const spot = m => ({name: m.name, x: m.tx, y: m.ty, rank: 0, color: '#0d6b33'}), place = m => m.rides ? rides.told(m) : m.where ? 'inside ' + m.where : cityAt(m)?.name || roadAt(m)?.name || 'off road';
  function panel() {
    if (!room) return; const all = [...mates.values()];
    const update = {name: 'Update your game', info: 'A friend has a newer version. Your game is saved. Join them again afterwards', disc: '#ffd23f', button: 'Update', run: () => { title?.keep(); location.reload(); }};
    openMenu(code ? `Room ${code}` : 'Open city', `${all.length + 1} ${all.length ? 'players' : 'player'} here. ${code ? 'Friends join with this code from Multiplayer on the main menu.' : all.length ? 'Pull up beside someone to race them.' : 'You are the first one in. Others show up here when they join.'}`, [...(behind ? [update] : []),
      {name: `${name} (you)`, info: `${score} ${score === 1 ? 'takedown' : 'takedowns'}. Player fights are ${save.pvp !== false ? 'on' : 'off'}`, car: {color: me.color, stripe: me.stripe, kind: me.kind, mods: me.mods}, button: save.pvp !== false ? 'Turn fights off' : 'Turn fights on', run: () => { save.pvp = save.pvp === false; }},
      ...all.map(m => ({name: m.name, info: `${m.version < VERSION ? 'Has an older version and should reload the game. ' : ''}${m.away ? 'Paused, ' : ''}${versus?.about(m) || place(m)}. ${m.score} ${m.score === 1 ? 'takedown' : 'takedowns'}`, car: {color: m.color, stripe: m.stripe, kind: m.kind, mods: m.mods}, button: 'Go to', run: () => { closeMenu(); atlas.go(spot(m)); }, more: [...(m.show && m.show.t < 5 ? [{text: 'See the show', run: () => { closeMenu(); setTimeout(() => star.page(m.show.id)); }}] : []), ...(versus?.watchable(m) ? [{text: 'Watch', run: () => { closeMenu(); setTimeout(() => versus.watch(m)); }}] : []), {text: 'Play a game', run: () => { closeMenu(); setTimeout(() => versus?.choose(m)); }}, ...(rides?.aboard(m) ? [{text: 'Drop off', run: () => { closeMenu(); rides.dropOff(m); }}] : []), {text: 'Race', run: () => { closeMenu(); challenge(m); }}, {text: 'Sports', run: () => { closeMenu(); setTimeout(() => compete?.choose('', m)); }}, ...(pro?.on() ? [{text: 'Pro duel', run: () => { closeMenu(); setTimeout(() => pro.versus(m)); }}] : []), {text: muted.has(m.id) ? 'Unmute' : 'Mute', run: () => { muted.has(m.id) ? muted.delete(m.id) : muted.add(m.id); }}]})),
      {name: 'Leave multiplayer', info: 'Keep playing on your own', disc: '#d81e6a', button: 'Leave', run: () => { leave(); closeMenu(); say('You left multiplayer', 'You are playing on your own again.', 4); }}], () => { if (!$('menu').hidden && room) panel(); });
  }
  function action() {
    if (!room) return null; if (inside) { const p = roomThing() || inside.room.gym || me.gun || me.act ? null : guests().find(p => dist(p, inside) < 90); return p ? {label: `Wave at ${p.mate.name}`, run: () => { waveUntil = performance.now() + 2200; me.act = 'wave'; tell({wv: ++waves}); }} : null; } if (invite && mates.has(invite.from)) return {label: `Race ${mates.get(invite.from).name}`, run: accept}; const m = near(me.foot ? 110 : 210).find(m => !m.rides); if (!m || stars()) return null;
    if (!me.foot && !m.foot) return {label: asked ? 'Waiting for an answer' : `Challenge ${m.name}`, run: () => { if (!asked) challenge(m); }}; return me.foot && m.foot && !me.gun && !me.act && !campus?.action() && !boss?.action() && !towns?.action() ? /* starting a sport comes first, even with a friend standing there */ {label: `Wave at ${m.name}`, run: () => { waveUntil = performance.now() + 2200; me.act = 'wave'; tell({wv: ++waves}); }} : null;
  }
  let waves = 0; $('crowd').onclick = e => { e.currentTarget.blur(); panel(); }; $('talkto').onclick = openChat;
  function hud() { $('online').hidden = !room; if (room) $('crowd').textContent = `Players ${mates.size + 1}${controls?.mode() === 'keyboard' ? ' (O)' : ''}`; }
  return {join, leave, rename, tick, tickRace, fired, swung, downed, wound, struck, action, panel, openChat, hud, challenge, accept, on: () => !!room, state: () => state, name: () => name, code: () => code, all: () => [...mates.values()], targets: () => near(520).filter(m => !m.rides && fights(m)),
    folks: () => live().filter(m => m.foot && !m.rides), cars: () => live().flatMap(m => m.foot ? m.park ? [m.park] : [] : [m]), places: () => [...mates.values()].map(spot), tags: () => live().map(m => ({t: says(m) + (pro?.badge(m) || ''), x: m.x, y: m.y, h: m.rides ? 62 + 14 * m.rides.seat : m.foot ? 54 : 48, c: GREEN, far: 1600})),
    channel, direct, fast: () => !!room?.direct, send: (m, d) => { room?.direct?.(m.id, d); }, news: t => note2(line(t, 90)), hurry: () => { sentAt = 0; }, quiet: m => muted.has(m.id), fights, muted: m => muted.has(m.id), guests, doorway, says, resting, id: () => mine, KINDS, tint, num, road};
})();

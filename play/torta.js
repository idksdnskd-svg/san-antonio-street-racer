'use strict';
// Torta Finder, the dating app on your phone: profiles, matches, texting, picking somebody up, dinner, and what happens after.
// singles.js holds the people and their words. Everything you did is kept in save.torta, and time is counted in seconds played plus the nights you slept, so nothing happens while the game is closed
torta = (() => {
  const DAY = 600, line = a => a[Math.floor(Math.random() * a.length)], who = id => SINGLES.find(p => p.id === id), now = () => almanac.lived(), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), first = s => s[0].toUpperCase() + s.slice(1);
  const globalMe = () => me, S = () => save.torta ||= {rel: {}, out: {}, wait: {}, likes: 0}; // rel: everyone you matched with. out: who you passed on, and when they come back. wait: likes still being decided
  const rels = () => Object.entries(S().rel).map(([id, r]) => ({p: who(id), r})).filter(q => q.p), rel = id => S().rel[id], loved = (r, n) => { r.love = clamp(r.love + n, 0, 100); };
  const LIVE = ['match', 'dating', 'steady'], live = r => LIVE.includes(r.stage), steadies = () => rels().filter(q => q.r.stage === 'steady');
  let night = 0, view = 'deck', open = '', date = null, panel = null, buzz = 0, flash = null; // view: the page of the app. open: whose chat. date: the one you are on. panel: what she is saying

  // ---------- Places to eat. Each kind of place has a price for one plate ----------
  const EATS = {subs: ['Jersey Mike\'s', 9, 'Quick and easy'], cafe: ['Panera Bread', 11, 'Soup, bread and quiet'], taqueria: ['Taquerias', 10, 'Loud, hot and good'], candelas: ['Candela\'s', 13, 'Pink walls and sweet things'], lodge: ['Twin Peaks', 18, 'Burgers, wings and the game on TV'], tower: ['Dinner up high', 45, 'White napkins, high above the city']};
  const kindOf = s => s.type === 'diner' ? 'taqueria' : {jersey: 'subs', panera: 'cafe', candelas: 'candelas', twinpeaks: 'lodge'}[s.room];
  let tables = null; const spots = () => tables ||= [...SHOPS.filter(kindOf).map(s => ({kind: kindOf(s), name: s.name, place: s, room: s.type === 'diner' ? 'taqueria' : s.room, x: s.x, y: s.y})), ...['Tower of the Americas', 'Reunion Tower'].map(n => { const i = LANDMARKS.findIndex(l => l.name === n), l = LANDMARKS[i]; return {kind: 'tower', name: n, place: l, room: 'sight' + i, x: l.x, y: l.y}; })];
  const closest = list => list.reduce((a, b) => !a || dist(b, me) < dist(a, me) ? b : a, null), miles = d => (d / 1700).toFixed(1) + ' mi';
  const eats = () => Object.keys(EATS).map(k => closest(spots().filter(s => s.kind === k))).filter((s, i, all) => s && (dist(s, me) < 13000 || s === closest(all))).sort((a, b) => dist(a, me) - dist(b, me));
  const views = () => LANDMARKS.map((l, i) => ({kind: 'view', name: l.name, place: l, x: l.x, y: l.y})).filter(l => !/Airport/.test(l.name)).sort((a, b) => dist(a, me) - dist(b, me)).slice(0, 4);

  // ---------- Texting ----------
  const log = (r, mine, words) => { r.log.push({m: mine ? 1 : 0, w: words}); if (r.log.length > 30) r.log.splice(0, r.log.length - 30); };
  const later = (r, words, wait = 2.5, more = {}) => { const last = r.q.at(-1); r.q.push({at: Math.max(now() + wait, last ? last.at + 2 : 0), w: words, ...more}); }; // she types for a moment first
  const reading = id => phone?.shown() && phone.on() === 'torta' && view === 'chat' && open === id;
  function arrive(p, r, m) {
    log(r, false, m.w); if (m.ask != null) r.ask = m.ask; if (m.stage) r.stage = m.stage; if (m.end) { r.q = []; r.ask = null; r.stage = 'over'; r.until = now() + DAY * 4; }
    chime([988, 1319], .09); if (reading(p.id)) return; r.fresh = (r.fresh || 0) + 1; if (clock > msgUntil && !panel) say(p.name, m.w, 4.5);
  }
  const touch = r => { r.last = now(); r.nag = r.sent = 0; }, chatsLeft = (p, r) => r.told < p.chats.length;
  function nextChat(p, r, wait) { if (!chatsLeft(p, r)) return false; const i = r.told++; later(r, p.chats[i][0], wait, {ask: i}); return true; }
  const topic = (p, i) => i[0] === 'h' ? SWEET.asks[+i.slice(1)] : p.chats[i]; // a number is one of her own chats, h and a number is something she asks about you once she is your girlfriend
  const answers = (p, i) => { const all = topic(p, i).slice(1), n = p.id.length + p.age + (+String(i).replace('h', '')) * 2; return [0, 1, 2].map(k => all[(n % 2 ? 2 * k + n : k + n) % 3]); }; // the best answer is not always the first one
  function answer(p, r, k) { const [words, like, back, after] = answers(p, r.ask)[k]; r.ask = null; if (after) r.recall = {at: now() + DAY * (1 + Math.random()), w: after}; log(r, true, words); loved(r, [-9, 5, 13][like]); touch(r); later(r, back); if (r.love <= 0) { later(r, 'I do not think we are a match after all. Good luck out there.', 3, {end: 1}); } }
  function small(p, r) { // a little text, once in a while. Too many in a row and she tells you
    const quick = now() - (r.sweet ?? -1e9) < DAY * .35, [mine, back] = line(SWEET.smalltalk); log(r, true, mine); touch(r); if (quick) return later(r, line(SWEET.busy)); r.sweet = now(); loved(r, r.stage === 'steady' ? 6 : 4); later(r, back);
  }
  // ---------- Your girlfriend texts you first. She asks about you, remembers what you said, and wants to come over ----------
  const homes = () => [...(story?.on() ? [story.homes.shop()] : []), ...SHOPS.filter(h => h.type === 'home' && save.houses.includes(h.id ?? h.tier))], nearHome = () => inside && homes().includes(inside.place) ? inside.place : closest(homes()), WISH = ['over', 'drive'];
  function starts(p, r) { // one text, whichever fits best right now
    const t = now(), send = (w, more = {}) => { buzz = t; r.sent = (r.sent || 0) + 1; r.next = t + DAY * (.4 + Math.random() * .35); r.q.push({at: t + .5, w, ...more}); }; if (r.recall && t > r.recall.at) { const {w} = r.recall; r.recall = null; return send(w); }
    if (!date && t > (r.wish || 0)) { r.wish = t + DAY * 1.3; return homes().length ? send(line(SWEET.over2), {ask: 'over'}) : send(line(SWEET.drive), {ask: 'drive'}); }
    let left = SWEET.asks.map((_, i) => i).filter(i => !(r.asked ||= []).includes(i)); if (!left.length) { r.asked = []; left = SWEET.asks.map((_, i) => i); } if (Math.random() < .25) return send(line(SWEET.news)); const i = line(left); r.asked.push(i); send(SWEET.asks[i][0], {ask: 'h' + i});
  }
  function wish(p, r, yes) { // you answer when she asks to come over, or to go for a drive
    const over = r.ask === 'over'; r.ask = null; if (yes) return over ? invite(p, r, 'Come over!') : hang(p, r, 'I am on my way'); log(r, true, 'Not tonight, but soon'); touch(r); loved(r, -2); later(r, line(SWEET.another));
  }
  function flowers(p, r) { if (save.cash < 30) return; save.cash -= 30; log(r, true, 'I sent you something. Look outside.'); const soon = now() - (r.bloom ?? -1e9) < DAY; r.bloom = now(); touch(r); loved(r, soon ? 2 : 12); later(r, soon ? 'More flowers? My kitchen is a garden now.' : line(SWEET.flowers), 4); chime([659, 880]); }

  // ---------- Matching ----------
  const deck = () => { const s = S(), t = now(); return SINGLES.filter(p => !s.rel[p.id] && !(s.wait[p.id]) && !(s.out[p.id] > t)); };
  function like(p) { const s = S(), sure = !s.likes, yes = sure || Math.random() < .72; s.likes++; s.wait[p.id] = {at: now() + 2.5 + rand(sure ? 1 : 9), yes}; flash = null; chime([784, 988]); }
  const pass = p => { S().out[p.id] = now() + DAY * .6; };
  function matched(p) { const t = now(); S().rel[p.id] = {stage: 'match', love: 12, dates: 0, good: 0, told: 0, ask: null, log: [], q: [], last: t, lastDate: t, met: t, fresh: 0, nag: 0}; const r = rel(p.id); later(r, p.hi, 3); nextChat(p, r, 6); flash = p.id; chime([659, 784, 988, 1319]); if (!(phone?.shown() && phone.on() === 'torta')) say(`You matched with ${p.name}!`, 'Say hi in Torta Finder on your phone.', 5); else view = 'deck'; }

  // ---------- Ghosting, and being forgiven ----------
  function ghost(p, r) { const was = r.stage; Object.assign(r, {stage: 'ghosted', was, ask: null, q: [], ghostAt: now(), waves: 0}); if (date?.p === p) date = null; }
  function haunt(p, r) { // she keeps texting for a while, less and less kindly
    const wait = now() - r.ghostAt; if (r.waves < 3 && wait > [75, 260, 600][r.waves] && !r.q.length) { const n = r.waves++; later(r, line(SWEET.ghosted[n]), .5, n === 2 ? {end: 1} : {}); if (n === 2 && r.was === 'steady' && save.followers > 20) { const lost = Math.min(400, Math.round(save.followers * .12)); save.followers -= lost; phone?.text('TikTok', `${p.name} posted a video about you. You lost ${lost} followers.`); } }
  }
  function sorry(p, r, gift) {
    if (gift) { if (save.cash < 60) return; save.cash -= 60; } log(r, true, gift ? 'I am sorry. I sent flowers. The big ones.' : 'Sorry! My phone fell in the river.'); const yes = Math.random() < (gift ? .85 : .4);
    if (yes) { Object.assign(r, {stage: r.dates ? 'dating' : 'match', love: Math.max(20, r.love * .55), ask: null}); touch(r); r.lastDate = now(); later(r, line(SWEET.forgive)); } else later(r, line(SWEET.refuse), 3, {end: 1});
  }
  const breakup = (p, r, words = line(SWEET.over)) => { r.q = []; later(r, words, 1, {end: 1}); if (date?.p === p) date = null; };

  // ---------- Every so often: who misses you, who gives up on you, and who leaves something nice in your bag ----------
  let slow = 0; function upkeep() {
    if (!story?.on()) planned();
    const s = S(), t = now(); for (const [id, w] of Object.entries(s.wait)) if (t > w.at) { delete s.wait[id]; const p = who(id); if (!p || s.rel[id]) continue; if (w.yes) matched(p); else s.out[id] = t + DAY * .7; }
    for (const {p, r} of rels()) {
      while (r.q.length && r.q[0].at <= t) { const m = r.q.shift(); arrive(p, r, m); if (m.end) break; }
      if (r.stage === 'ghosted') { haunt(p, r); continue; } if (r.stage === 'over') { if (t > r.until) delete s.rel[p.id]; continue; } if (date?.p === p || r.q.length) continue;
      const steady = r.stage === 'steady'; if (steady && r.next == null) { r.next = t + 35; r.wish = t + 90; } const gap = (t - r.last) / DAY, calm = t - buzz > 100; // calm: never more than one worried text at a time
      if (gap > [steady ? 1.6 : 2.6, steady ? 3 : 4.5, steady ? 5 : 6.5][r.nag] && calm) { buzz = t; const n = r.nag++; if (n > 1) { breakup(p, r); continue; } loved(r, steady ? [-7, -14][n] : -5); r.q.push({at: t + .5, w: line(n ? SWEET.slower : SWEET.slow)}); }
      else if (steady && calm && (t - Math.max(r.lastDate, r.moan || 0)) / DAY > 3.5) { buzz = r.moan = t; loved(r, -9); r.q.push({at: t + .5, w: line(SWEET.restless)}); }
      else if (steady && r.ask == null && t > r.next && (r.sent || 0) < 3 && calm) starts(p, r);
      else if (steady && !r.nag && r.love >= 60 && calm && (t - (r.gift || 0)) / DAY > 1.5) { r.gift = t; const id = line(['brisket', 'pandulce', 'fruitbowl', 'taquito']); if (pack?.add(id)) { buzz = t; r.q.push({at: t + .5, w: `${line(SWEET.gift)} (${pack.ITEMS[id].name})`}); } }
      if (r.stage !== 'match' && r.love <= 0 && !r.q.length) breakup(p, r);
    }
  }

  // ---------- Going out: pick her up, drive there, walk in ----------
  const body = p => ({x: 0, y: 0, a: 0, step: 0, skin: p.look.skin, hair: p.look.hair, cut: {pony: 'pony', bob: 'bob', bun: 'bun'}[p.look.do] || p.look.cut, sex: p.look.sex || 'f', shirt: p.look.shirt, style: p.look.style, fine: true, bare: true, who: {name: p.name, kind: p.vibe, mood: 2, n: 0, hz: 250, met: true}});
  const busy = () => race ? 'Finish your race first.' : stars() ? 'Lose the police first.' : air?.busy() ? 'Wait until you land.' : story?.busy() ? 'Finish your mission first.' : date ? 'You already have a date.' : '';
  // ---------- Dates on the calendar: ask her for tonight or tomorrow, and be there. save.torta.plan is {id, kind, name, x, y, at: hours like almanac.now()}. Story mode has its own, in life/romance.js ----------
  const plan = () => S().plan, NIGHT = 19, nights = () => { const at = almanac.next(NIGHT, almanac.now() + 1.5); return [at, at + 24]; }, spotOf = q => (q.kind === 'view' ? views() : eats()).find(s => s.name === q.name && s.x === q.x && s.y === q.y) || (q.kind === 'view' ? LANDMARKS.map(l => ({kind: 'view', name: l.name, place: l, x: l.x, y: l.y})) : spots()).find(s => s.name === q.name && s.x === q.x && s.y === q.y);
  almanac.plans.push(() => { const q = save.torta?.plan, p = q && who(q.id); return p ? [{at: q.at, words: `Date with ${p.name}`, mine: true, c: '#c22f55'}] : []; });
  function book(p, r, spot, at) {
    const day = almanac.when(at); view = 'chat'; log(r, true, spot.kind === 'view' ? `Want to go see ${spot.name} ${day}?` : `Dinner ${day}? I was thinking ${spot.name}.`); touch(r); if (r.love < 20) return later(r, line(SWEET.shy));
    S().plan = {id: p.id, kind: spot.kind, name: spot.name, x: spot.x, y: spot.y, at}; loved(r, 2); later(r, line(SWEET.planned)); chime([659, 880]);
  }
  function unplan() { const q = plan(); if (!q) return; const p = who(q.id), r = p && rel(q.id); S().plan = null; if (!r || !live(r)) return; log(r, true, 'I am so sorry, I cannot make it.'); touch(r); loved(r, q.at - almanac.now() < 3 ? -8 : -3); later(r, line(SWEET.cancelled)); }
  function planned() { // the calendar, twice a second
    const q = plan(); if (!q) return; const p = who(q.id), r = p && rel(q.id), late = almanac.now() - q.at; if (!r || !live(r)) { S().plan = null; return; }
    if (late < 0) { if (late > -2 && !q.told) { q.told = true; later(r, line(SWEET.soon), .5); } return; } if (date?.p === p) { S().plan = null; return; }
    if (late > 4) { S().plan = null; loved(r, -22); r.last = now(); return later(r, line(SWEET.stood), .5); }
    const spot = spotOf(q); if (!spot) { S().plan = null; return; } if (busy() || !free()) { if (!q.warned && late > 1.5) { q.warned = true; later(r, line(SWEET.waiting), .5); } return; }
    S().plan = null; pickup(p, r, spot); say(`Your date with ${p.name}`, 'Go pick her up. Follow the line.', 6);
  }
  const free = () => !job && !football?.game() && !campus?.busy() && !boss?.busy() && !gigs?.on() && !street?.busy();
  const meal = () => save.time > 4 && save.time < 10.5 ? 'Breakfast?' : save.time < 16 && save.time >= 10.5 ? 'Lunch?' : save.time >= 16 && save.time < 22 ? 'Dinner tonight?' : 'Are you hungry?';
  function ask(p, r, spot) {
    const words = spot.kind === 'view' ? `Want to go see ${spot.name}?` : `${meal()} I was thinking ${spot.name}.`; view = 'chat'; log(r, true, words); touch(r); if (r.love < 20) return later(r, line(SWEET.shy));
    later(r, line(spot.kind === 'view' ? SWEET.sure : SWEET.yes)); pickup(p, r, spot);
  }
  function pickup(p, r, spot) { // she waits at the side of a road near you
    const at = curb(me, 500, 2300), her = Object.assign(body(p), {x: at.stand.x, y: at.stand.y, a: Math.PI / 2}); date = {p, r, spot, her, at, stage: 'pickup', until: clock + 420, fun: spot.kind === p.fav ? 2 : spot.kind === p.nope ? -2 : 1, path: [], quiet: 6, v: 0};
  }
  // Hanging out: no plan. She comes to your house, or you pick her up, and she stays with you until one of you says goodnight
  function hang(p, r, words) { view = 'chat'; log(r, true, words); touch(r); later(r, line(SWEET.sure2)); const at = curb(me, 500, 2300); date = {p, r, spot: {kind: 'hang', name: 'Hang out'}, her: Object.assign(body(p), {girl: true, x: at.stand.x, y: at.stand.y, a: Math.PI / 2}), at, stage: 'pickup', until: clock + 420, fun: 1, path: [], quiet: 6, v: 0, did: {}}; }
  function invite(p, r, words) {
    const h = nearHome(); if (!h) return; view = 'chat'; log(r, true, words); touch(r); const here = inside?.place === h; later(r, line(here ? SWEET.near : SWEET.coming)); const door = view3d?.doors?.(h)?.[0] || {x: h.x, y: h.y}, at = outward({...door, turn: h.turn}, 26, 28);
    date = {p, r, spot: {kind: 'home', name: h.name, place: h}, her: Object.assign(body(p), {girl: true, ...at, a: Math.PI / 2}), at, stage: 'porch', until: clock + 900, knock: here ? clock + 9 : 0, fun: 1, path: [], quiet: 6, v: 0, did: {}}; if (!here) say(`${p.name} is coming over`, `Meet her at ${h.name}. Follow the line.`, 6);
  }
  function outing(p, r, spot, at) { // for the people in your story: life/romance.js keeps how they feel, and this runs the evening. r is only for tonight. at: they are standing right there, so there is nobody to pick up
    if (busy()) return null; if (spot.kind === 'hang') hang(p, r, 'I am on my way'); else if (spot.kind === 'home') invite(p, r, 'Come over!'); else ask(p, r, spot); if (date) { if (at && date.stage === 'pickup') { date.at = {x: at.x, y: at.y}; Object.assign(date.her, {x: at.x, y: at.y}); r.q = []; } view = 'deck'; } return date;
  }
  function porch() { // she is at your door
    const d = date, {her, p, r, spot} = d; if (clock > d.until) { loved(r, -12); later(r, 'I waited on your porch for a while. I went home.'); date = null; return; }
    if (inside?.place === spot.place) { if (!d.knock) d.knock = clock + .8; if (clock > d.knock && !street?.busy() && !stars()) { chime([196, 196, 196], .14); begin(line(SWEET.hello)); } return; } if (inside) return;
    const n = dist(me, her); if (n < 330) { her.act = me.foot ? null : 'wave'; her.a += angle(Math.atan2(me.y - her.y, me.x - her.x) - her.a) * .1; if (!d.told) { d.told = true; const door = view3d?.doors?.(spot.place)?.[0]; if (door) Object.assign(her, outward({x: door.x, y: door.y, turn: spot.place.turn}, 26, 28)); /* a house is only built once you are near */ say(p.name, line(SWEET.door), 4); } } else her.act = null;
  }
  function begin(words) { const d = date; d.stage = 'hang'; d.path = []; d.since = clock; d.quiet = 12; d.her.act = null; d.riding = !me.foot || !!me.boat; msgUntil = 0; say(d.p.name, words, 5); cheated(); }
  function indoors(dt) { // she walks where you walk, sits down next to you, and dances when you dance
    const d = date, {her} = d; if (d.room !== inside) { d.room = inside; d.path = []; Object.assign(her, {x: clamp(inside.x + (inside.y > roomH() - 60 ? 30 : 0), 24, roomW() - 24), y: inside.y > roomH() - 60 ? inside.y : roomH() - 34, a: -Math.PI / 2, sit: 0, lift: 0, set: null, auto: true, act: null}); if (dist(her, inside) > 60) d.path = [{x: her.x, y: her.y}]; if (!inside.people.includes(her)) inside.people.push(her); }
    if (her.act === 'dance' || her.act === 'cook') { if (her.act === 'dance' && cozy.state()?.mode !== 'dance') her.act = null; return; } const seat = cozy.state();
    if (seat && seat.mode === 'sit') { if (!her.sit && !her.tried) { her.tried = true; const s = cozy.seats().filter(s => s.item === seat.item && s.mode === 'sit' && dist(s, inside) > 12 && !inside.people.some(q => q !== her && !q.down && dist(q, s) < 18)).sort((a, b) => dist(a, inside) - dist(b, inside))[0]; if (s && dist(her, inside) < 170) Object.assign(her, {x: s.x, y: s.y, a: s.a, sit: 1, set: s, lift: (s.top / 1.45 - 8.1) * .8, back: {x: her.x, y: her.y}}); } return; }
    her.tried = false; if (her.sit) { Object.assign(her, her.back, {sit: 0, set: null, lift: 0}); d.path = []; } follow(dt);
  }
  const spare = kind => inside?.room.items.some(i => i[0] === kind), ours = () => !!inside && homes().includes(inside.place), over = () => date?.stage === 'hang' && !!inside && inside.people.includes(date.her) && !date.her.down;
  const credit = (what, n) => { if (!date.did[what]) { date.did[what] = true; date.fun += 1; loved(date.r, n); } touch(date.r); };
  function together() { // what the two of you can do
    if (!date) return {label: '', run: () => {}}; const {p, her} = date;
    return {label: `Talk to ${p.name}`, run: () => {
      her.a = Math.atan2((inside || me).y - her.y, (inside || me).x - her.x); const picks = [['Talk for a while', () => { const n = line(SWEET.asks.map((q, i) => i).filter(i => i !== date.lastTalk)); date.lastTalk = n; quiz(p, SWEET.asks[n], () => { shut(); credit('talk', 4); }); }]], stove = inside?.room.items.find(i => ['stove', 'cabinets', 'kitchen'].includes(i[0]));
      if (inside && spare('sofa') && spare('tv')) picks.push(['Watch TV together', () => { shut(); const s = cozy.seats().filter(s => s.kind === 'sofa' && !inside.people.some(q => q !== her && dist(q, s) < 18))[0]; if (!s) return; if (her.sit) Object.assign(her, her.back, {sit: 0, lift: 0}); her.tried = false; Object.assign(her, {x: s.x + 60, y: s.y + 30}); cozy.settle(s); if (!cozy.channel()) cozy.action()?.run(); after(2.6, () => date && say(p.name, line(SWEET.tv), 4)); credit('tv', 5); }]);
      if (ours() && stove) picks.push(['Cook together', () => { shut(); const [, x, y, w, h] = stove, u = clamp(x + w / 2, 60, roomW() - 60), v = y + h + 17; cozy.clear(); Object.assign(inside, {x: u - 14, y: v}); Object.assign(her, {x: u + 16, y: v, a: -Math.PI / 2, sit: 0, lift: 0, act: 'cook', actAt: clock}); Object.assign(me, {a: -Math.PI / 2, act: 'cook', actAt: clock}); date.path = []; date.still = date.rest = date.mine = clock + 4; after(4, () => { if (!date) return; health = 1; say(p.name, line(SWEET.cook), 4); }); credit('cook', 5); }]);
      if (inside) picks.push(['Dance', () => { shut(); cozy.clear(); if (her.sit) Object.assign(her, her.back, {sit: 0, lift: 0}); cozy.settle({kind: 'dance', mode: 'dance', x: inside.x, y: inside.y, a: Math.PI / 2, top: 0}); Object.assign(her, {act: 'dance', actAt: clock, a: Math.PI / 2}); if (dist(her, inside) < 30) her.x += her.x > inside.x ? 22 : -22; date.rest = 0; say(p.name, line(SWEET.dance), 4); credit('dance', 5); }]); else picks.push(['Take a picture together', () => { shut(); me.act = 'selfie'; me.actAt = clock; date.still = date.mine = clock + 1.6; const n = 8 + Math.floor(rand(25)); save.followers += n; say(p.name, `Send me that one! (+${n} followers)`, 4); credit('photo', 4); }]);
      picks.push(['Say goodnight', () => bye()], ['Never mind', shut]); tell(line(SWEET.hangs), picks); }};
  }
  function bye(words = line(SWEET.bye)) { // she goes home happy
    const {p, r, her} = date, long = clock - date.since > 90; loved(r, long ? 8 : 3); r.lastDate = now(); r.moan = 0; r.wish = now() + DAY * 1.3; touch(r); shut(); cozy?.clear(); Object.assign(her, {sit: 0, lift: 0, set: null, act: 'wave', actAt: clock, girl: false}); leaving = {her, t: clock + 14, room: inside}; date = null; say(p.name, words, 5); chime([523, 659, 784]); later(r, line(SWEET.home), 40);
  }
  const rider = () => date && !inside && !me.foot && !me.boat && (date.stage === 'ride' || date.stage === 'hang') ? date.her : null; // who is in the seat next to you
  const action = () => date?.stage === 'hang' && !inside && me.foot && !me.gun && dist(date.her, me) < 70 && !stars() ? together() : null;

  // ---------- By the bed. You both sit down, lie back and pull the covers up, and the screen goes dark the moment you are lying down ----------
  let scene = null; const E3 = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, STEPS = {walk: 1.5, sit: 2.4, scoot: 4.2, cover: 5.1, down: 8.3, dark: 9.1, wake: 10.6, end: 11.6};
  const bedside = item => !story?.minor() && over() && ours() && date.r.stage === 'steady' && !panel && !cozy.busy() ? {label: 'Get freaky', run: () => freaky(item)} : null;
  function freaky(item) { if (story?.minor()) return;
    if (stars()) return say('Not now', 'Lose the police first.', 3); const [, x, y, w, h] = inside.room.items[item], {her, p} = date, side = inside.x <= her.x ? -1 : 1, gap = Math.min(w / 4, 27), mid = x + w / 2, tight = inside.room.items.some(i => i[0] !== 'rug' && i[1] < x + w && i[1] + i[3] > x && i[2] > y + h - 5 && i[2] < y + h + 28); for (const k in keys) keys[k] = false; mouse.down = false; me.gun = false; me.vx = me.vy = 0; if (phone?.shown()) phone.close(); msgUntil = 0;
    scene = {t: 0, bed: {x: mid, y: y + h / 2, w, h, rest: y + 48}, room: inside, who: [[me, inside, side], [her, her, -side]].map(([q, at, s]) => ({q, at, s, from: {x: at.x, y: at.y}, x: mid + s * gap, foot: y + h + (tight ? 9 : 17)}))}; Object.assign(her, {act: null, sit: 0, lift: 0, set: null}); me.act = null; date.path = []; say(p.name, line(SWEET.bed), 3);
  }
  function play(dt) {
    const c = scene, was = c.t, S1 = STEPS; c.t += dt; const {t, bed} = c; if (inside !== c.room || !date || date.her.down) { stop(); return; }
    if (t < S1.dark) for (const {q, at, s, from, x, foot} of c.who) {
      const walk = E3(t / S1.walk), sit = E3((t - S1.walk) / (S1.sit - S1.walk)), scoot = E3((t - S1.sit) / (S1.scoot - S1.sit)), back = E3((t - S1.cover) / (S1.down - S1.cover)), way = Math.hypot(x - from.x, foot - from.y); at.x = from.x + (x - from.x) * walk; const edge = foot - 26 * sit; at.y = t < S1.walk ? from.y + (foot - from.y) * walk : edge + (bed.rest - edge) * scoot;
      if (t < S1.walk) { q.a = walk < .8 && way > 12 ? Math.atan2(foot - from.y, x - from.x) : q.a + angle(Math.PI / 2 - q.a) * .25; if (way > 12) q.step += dt * way / S1.walk / 1.45 / 8; } else q.a += angle(Math.PI / 2 - q.a) * Math.min(1, dt * 9);
      if (t >= S1.walk) { q.lie = scoot > .5 ? 1 : 0; q.lift = 11.9 + (25 / 1.45 - 11.9) * sit; q.bedding = {back: back * .84, thigh: sit, knee: 1 - scoot, look: s * .5 * (1 - back * .3)}; }
    }
    c.up = .42 * E3((t - S1.sit - .5) / (S1.cover - S1.sit - .5)) + .58 * E3((t - S1.cover) / (S1.down - S1.cover)); if (was < S1.dark && t >= S1.dark) { c.up = 0; sleep(); msgUntil = 0; $('msg').replaceChildren(); for (const {q, at, from} of c.who) { Object.assign(q, {bedding: null, lie: 0, sit: 0, lift: 0, a: Math.PI / 2}); Object.assign(at, from); } }
    if (was < S1.wake && t >= S1.wake) { const {p, r} = date; credit('bed', 6); r.lastDate = now(); say(p.name, line(save.time < 12 ? SWEET.morning : SWEET.evening), 5); } if (t > S1.end) stop();
  }
  function stop() { if (!scene) return; for (const {q} of scene.who) Object.assign(q, {bedding: null, lie: 0, lift: 0}); scene = null; if (date) date.path = []; }
  const covers = () => scene && scene.up > 0 ? {...scene.bed, top: 25.5, up: scene.up, color: inside.room.pal?.quilt || inside.room.pal?.accent || '#c2336d', folk: scene.who.map(w => w.at)} : null;
  function draw() { if (!scene) return; const S1 = STEPS, a = clamp(Math.min((scene.t - S1.down) / (S1.dark - S1.down - .1), (S1.end - scene.t) / (S1.end - S1.wake)), 0, 1); if (a <= 0) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(6,4,8,${a})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
  function cancel(cost = 12) { if (!date) return; if (date.stage === 'hang') return bye(); if (date.stage === 'porch') { const {p, r} = date; loved(r, -cost); log(r, true, 'Something came up. Can we do it another day?'); later(r, 'Oh. Okay. Sure.'); date = null; return; } const {p, r} = date; loved(r, -cost); if (date.stage === 'pickup') { log(r, true, 'Something came up. Can we do it another day?'); later(r, 'Oh. Okay. Sure.'); } else later(r, 'I got a ride home. We should talk.'); shut(); date = null; }
  function bail(title, words, cost) { const {p, r, her} = date; loved(r, -cost); say(title, words, 6); shut(); stop(); if (inside && !her.down) inside.people = inside.people.filter(q => q !== her); later(r, 'I got home safe. That was a LOT.', 8); r.lastDate = now(); touch(r); date = null; }
  const speak = words => { if (clock < msgUntil && date.quiet > -8) return; say(date.p.name, words, 4); date.quiet = 13 + rand(12); };
  function follow(dt) { // on foot she walks where you walked, a few steps behind
    const {her, path} = date, me = inside || globalMe(), near = inside ? 46 : 34; if (!me.swim && (!path.length || dist(path.at(-1), me) > 9)) path.push({x: me.x, y: me.y}); while (path.length > 90) path.shift(); if (dist(her, me) > 700 && path.length) Object.assign(her, path[0]);
    const go = path[0], far = dist(her, me); if (!go || far < near) { her.a += angle(Math.atan2(me.y - her.y, me.x - her.x) - her.a) * Math.min(1, dt * 5); return; } const d = dist(her, go), v = Math.min(d, clamp(far * 1.6, 40, inside ? 240 : 300) * dt); her.a += angle(Math.atan2(go.y - her.y, go.x - her.x) - her.a) * Math.min(1, dt * 9); if (d > .01) { her.x += (go.x - her.x) / d * v; her.y += (go.y - her.y) / d * v; her.step += v / (inside ? 1.45 : 1) / strideOf(dt ? v / dt : 0); } if (d < 7) path.shift();
  }
  const beside = c => ({x: c.x - Math.sin(c.a) * 34, y: c.y + Math.cos(c.a) * 34}); // the passenger's side
  function out(dt) {
    const d = date, {her, p, spot} = d, riding = aboard() || !!me.boat, v = Math.hypot(me.vx, me.vy); d.quiet -= dt;
    if (d.stage === 'pickup') {
      if (clock > d.until) { const {r} = d; loved(r, -22); later(r, line(SWEET.stood)); date = null; return; } if (inside) return; const n = dist(me, d.at); if (n < 260) { her.act = 'wave'; her.a += angle(Math.atan2(me.y - her.y, me.x - her.x) - her.a) * Math.min(1, dt * 5); } else her.act = null;
      if (n > (me.foot ? 75 : 110) || v > 70 || me.gun || me.swim) return; if (stars()) { if (clock > msgUntil) say(p.name, 'Lose the police first. I will be right here.', 3); return; }
      if (spot.kind === 'hang') return begin(line(SWEET.pick)); her.act = null; d.stage = 'ride'; d.riding = riding; d.path = []; d.quiet = 9; chime([659, 784, 988]); say(p.name, `Hi! You look nice. ${spot.kind === p.fav ? `${spot.name}! How did you know?` : spot.kind === p.nope ? `So, ${spot.name}. Okay. I will find something.` : `${spot.name}? Let us go.`}`, 5); return;
    }
    if (stars()) { d.heat = (d.heat || 0) + dt; if (!d.law) { d.law = true; const wild = p.vibe === 'racer'; d.fun += wild ? 1 : -2; msgUntil = 0; d.quiet = -9; speak(line(SWEET.law[wild ? 'racer' : 'calm'])); } if (d.heat > (p.vibe === 'racer' ? 90 : 40)) return bail(`${p.name} got out`, 'This is too much police for one evening.', 18); }
    if (d.stage === 'hang') { if (clock - d.since > DAY * 1.5) return bye('I have work early. This was the best night. Text me!'); if (d.room && !inside) { d.room = null; d.riding = riding; d.path = []; Object.assign(her, {x: me.x - 20, y: me.y + 14, sit: 0, lift: 0, set: null, act: null, auto: false}); } if (inside) return inside.room.arena ? undefined : indoors(dt); }
    if (inside) { if (d.stage === 'ride' && inside.place === spot.place && spot.kind !== 'view' && !street?.busy()) sitDown(); return; }
    if (riding !== d.riding) { d.riding = riding; d.path = []; if (!riding && parked && dist(parked, me) < 95) Object.assign(her, beside(parked), {a: parked.a}); else if (!riding) Object.assign(her, {x: me.x - 20, y: me.y + 14}); }
    if (!riding) follow(dt);
    else { // how you drive matters
      if (d.v > 260 && v < d.v * .55 && d.quiet < 20) { d.fun -= .7; d.bumps = (d.bumps || 0) + 1; msgUntil = 0; d.quiet = -9; speak(line(SWEET.crash)); if (d.bumps > 7) return bail(`${p.name} got out`, 'She would rather walk than crash again.', 15); } else if (v > 640 && !d.zoom) { d.zoom = true; const wild = p.vibe === 'racer'; d.fun += wild ? 1.5 : -.5; speak(line(SWEET.quick[wild ? 'racer' : 'calm'])); } else if (d.quiet < 0 && clock > msgUntil) speak(line(SWEET.ride)); d.v += (v - d.v) * Math.min(1, dt * 9);
    }
    if (d.stage === 'hang') return; const near = dist(me, goal()); if (near < 330 && !d.told) { d.told = true; say(spot.name, spot.kind === 'view' ? 'Park, get out and walk up to it together.' : 'Park, get out and go inside together.', 5); }
    if (spot.kind === 'view' && !riding && (near < 150 || dist(me, spot) < 230) && dist(her, me) < 70 && v < 60 && !me.gun && !stars() && !street?.busy() && !street?.talking() && !story?.talking()) lookAround();
  }
  const goal = () => { if (!date || race) return null; if (date.stage === 'porch') { const {place} = date.spot; if (inside || dist(me, place) < 130) return null; return me.foot || !place.road ? {...outward(place, 0, 25), r: 60} : {x: place.road.x, y: place.road.y, r: 95}; } if (date.stage === 'pickup') return {x: date.at.x, y: date.at.y, r: 95}; if (date.stage !== 'ride') return null; const {place, kind} = date.spot; if (kind === 'view' || !place.road) return {x: place.x, y: place.y + 70, r: 120}; return me.foot ? {...outward(place, 0, 25), r: 60} : {x: place.road.x, y: place.road.y, r: 95}; };

  // ---------- What she says, and what you can answer. It uses the same panel as every other conversation ----------
  const shut = () => { if (!panel) return; panel = null; $('talk').hidden = true; document.activeElement?.blur?.(); };
  function tell(words, picks, name) { // picks: [text, what it does]
    for (const k in keys) keys[k] = false; mouse.down = false; if (phone?.shown()) phone.close(); me.vx = me.vy = 0; panel = {picks, at: clock}; $('who').textContent = name || date.p.name; $('words').textContent = words; portrait($('face'), date.p, 168, 168, true);
    $('picks').replaceChildren(...picks.map(([t], i) => Object.assign(document.createElement('button'), {textContent: picks.length > 1 ? `${i + 1}. ${t}` : controls.words(t + ' (E)'), className: picks.length > 1 ? '' : 'only', onclick: () => choose(i)}))); $('talk').hidden = false; if (controls?.pad()) $('picks').firstChild.focus();
    if (au) { const t = au.ctx.currentTime; for (let i = 0; i < 5; i++) note(au.fx, t + i * .075, 250 * (.9 + rand(.25)), .06, .07, 'triangle', .01); }
  }
  const choose = i => { const run = panel?.picks[i]?.[1]; if (run && clock - panel.at > .12) run(); };
  function key(e) {
    if (e.repeat || !panel) return; const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (n) { e.preventDefault(); return choose(n[1] - 1); } if (panel.picks.length === 1 && ['KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); return choose(0); }
    const step = {ArrowDown: 2, KeyS: 2, ArrowUp: -2, KeyW: -2, ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1}[e.code]; if (!step) return; e.preventDefault(); const all = [...$('picks').children], i = all.indexOf(document.activeElement); all[i < 0 ? 0 : clamp(i + step, 0, all.length - 1)]?.focus();
  }
  const mixed = list => list.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  const react = (words, next) => tell(words, [['Next', next]]);
  const quiz = (p, [words, ...picks], next) => tell(words, mixed(picks).map(([t, fun, back]) => [t, () => { date.fun += [-1.5, .7, 1.6][fun]; gesture(fun); react(back, next); }]));
  function gesture(fun) { const {her} = date; her.act = fun === 2 ? 'clap' : fun ? 'eat' : null; her.actAt = clock; date.rest = clock + 1.6; }
  function memory(p) { // does he or she remember the profile?
    const [q, key, right] = line([['So, do you even remember what I do for work?', 'job', 'You read my profile! The WHOLE profile!'], ['Quick test. Where am I from?', 'from', 'You remembered. Okay. Points for you.'], ['Bet you do not know what I love most.', 'loves', 'I talk about it that much? I do. You are right.']]), wrong = [...SINGLES].filter(o => o !== p && o[key] !== p[key]), all = [p, ...mixed(wrong).slice(0, 2)];
    return [q, ...all.map(o => [first(o[key]), o === p ? 2 : 0, o === p ? right : `That is not me. Who is that? Who else are you TEXTING?`])];
  }

  // ---------- Dinner ----------
  function sitDown() {
    const all = cozy.seats().filter(s => s.mode === 'sit' && !['sofa', 'counter'].includes(s.kind) && !inside.people.some(q => !q.down && dist(q, s) < 18)), pairs = []; for (const a of all) for (const b of all) if (a !== b && a.item === b.item && dist(a, b) > 40 && dist(a, b) < 120 && Math.abs(angle(Math.atan2(b.y - a.y, b.x - a.x) - a.a)) < .4 && Math.abs(angle(a.a - b.a)) > 2.6) pairs.push([a, b]);
    const {her, p} = date, [mine, hers] = pairs.sort((q, w) => tidy(q) - tidy(w))[0] || []; date.stage = 'dinner'; date.indoors = inside; Object.assign(her, {step: 0, act: null});
    if (mine) { cozy.settle(mine); Object.assign(her, {x: hers.x, y: hers.y, a: hers.a, sit: 1, set: hers, lift: (hers.top / 1.45 - 8.1) * .8}); } else Object.assign(her, {x: inside.x + 34, y: inside.y, a: Math.PI, sit: 0}); inside.people.push(her); cheated();
    const [, price] = EATS[date.spot.kind], pay = (n, fun, act) => () => { if (save.cash < n) return react('It is okay. I have got this one. You get the next one.', () => { date.fun -= 1; course(0); }); save.cash -= n; date.fun += fun; health = 1; chime([660, 880]); her.act = me.act = 'eat'; her.actAt = me.actAt = clock; date.rest = clock + 3; react(act, () => course(0)); };
    tell('This is nice. What should we get?', [[`One plate, two forks ($${price})`, pay(price, p.vibe === 'foodie' ? 1 : 0, 'Sharing already? Cute. I get the bigger half.')], [`A plate each ($${price * 2})`, pay(price * 2, .8, 'Perfect. No, do not look at what I ordered. It is a lot.')], [`Everything, and dessert ($${price * 4})`, pay(price * 4, 2, 'EVERYTHING? Who are you? I love it here.')]]);
  }
  const tidy = ([a, b]) => Math.abs((a.y + b.y) / 2 - 240) + (a.x > b.x ? 5 : 0) + Math.abs(a.y - b.y); // a table near the middle of the room, side on to the camera
  function course(n) {
    const {p} = date; if (n === 0) return quiz(p, p.recall ? line(p.recall) : memory(p), () => course(1)); const ex = n === 1 && rels().filter(q => q.r.stage === 'ghosted' && q.p !== p)[0]; if (ex && Math.random() < .45) return surprise(ex, () => course(2));
    if (n < 3) { date.had ||= []; const q = line([...(p.table || []), ...SWEET.table].filter(q => !date.had.includes(q))); date.had.push(q); return quiz(p, [q[0], ...q.slice(1)], () => course(n + 1)); } wrap();
  }
  function surprise({p: old, r}, next) { // somebody you ghosted eats here too
    const x = Object.assign(body(old), {x: (inside.x + date.her.x) / 2, y: Math.max(inside.y, date.her.y) + 46, a: -Math.PI / 2}); inside.people.push(x); const gone = () => { if (inside) inside.people = inside.people.filter(q => q !== x); }, end = (fun, words) => () => { gone(); date.fun += fun; r.q = []; r.stage = 'over'; r.until = now() + DAY * 4; react(words, next); };
    tell(`"Oh, so your phone DOES work." It is ${old.name}. You never texted back.`, [['Say you are sorry, and mean it', end(.5, 'That was awkward. But you said sorry like a grown-up.')], ['Hide behind the menu', end(-1, 'I can still see you. So can she. So can everyone.')], ['"Do I know you?"', end(-2.5, 'You did that to her? Are you going to do that to me?')]], old.name); portrait($('face'), old, 168, 168, true);
  }
  function cheated() { // word gets around when you already have a girlfriend
    for (const {p, r} of steadies()) if (p !== date.p && Math.random() < .55) { loved(r, -38); r.moan = r.last = now(); if (r.love < 25) breakup(p, r, `${line(SWEET.caught)} Do not answer. We are done.`); else later(r, line(SWEET.caught), 50); return; }
  }
  function lookAround() { // at a landmark: a view and a picture together
    const {her} = date; date.stage = 'view'; me.a = Math.atan2(her.y - me.y, her.x - me.x); her.a = me.a + Math.PI; const pic = () => { me.act = 'selfie'; me.actAt = clock; date.mine = clock + 1.6; const n = 8 + Math.floor(rand(25)); save.followers += n; date.fun += 1; react(`Send me that one! (+${n} followers)`, wrap); }, ends = [['Take a picture together', pic], ['Just enjoy it', () => { date.fun += .6; react('Yeah. Let us just stand here a minute.', wrap); }]];
    if (!save.found.includes(date.spot.name)) save.found.push(date.spot.name); const {asks = [line(SWEET.view)], close = 'The light is really good right now.'} = date.spot, more = i => i < asks.length ? quiz(date.p, asks[i], () => more(i + 1)) : tell(close, ends); more(0); // a night from the story brings its own questions
  }
  function wrap() { // how did it go?
    const {p, r, fun} = date, good = fun >= 3, okay = fun >= 1, debut = !r.dates; if (!date.done) { date.done = true; r.dates++; if (good) r.good++; loved(r, Math.round(clamp(fun * 5 + 6, -20, 34))); r.lastDate = now(); r.moan = 0; touch(r); if (r.stage === 'match') r.stage = 'dating'; }
    const picks = [[okay ? 'Hug her goodnight' : 'Wave goodnight', () => finish(okay ? 'Goodnight! Text me when you are home. I mean it.' : 'Okay. Well. Drive safe.')]]; if (ready(r) && okay) picks.unshift(['Ask her to be your girlfriend', () => { official(p, r); finish('YES. Obviously yes. I was going to ask you if you took one more week.'); }]);
    if (r.stage !== 'steady' && !r.story) picks.push(['Say "I will call you", and never call', () => { finish('Okay! Talk soon!'); ghost(p, r); }]);
    tell(good ? debut ? 'I almost did not come tonight. I am so glad I did.' : 'I always have the best time with you.' : okay ? 'That was fun. We should do it again some time.' : 'So. That happened. My ride is almost here.', picks);
  }
  const ready = r => r.stage === 'dating' && r.love >= 65 && r.good >= 2;
  function official(p, r) { r.stage = 'steady'; r.since = now(); r.gift = now(); loved(r, 10); chime([523, 659, 784, 1047, 1319]); }
  function finish(words) { const {p, r, her} = date; chime([523, 659, 784]); her.act = her.sit ? 'hand' : 'wave'; her.actAt = clock; const steady = r.stage === 'steady', n = hearts(r); shut(); if (inside) { her.auto = true; } else { leaving = {her, t: clock + 14}; } say(p.name, words, 5); after(6, () => { if (rel(p.id) === r && r.stage !== 'ghosted') say(steady ? `You and ${p.name} are together` : `Date with ${p.name}`, steady ? 'Text her now and then, and take her out, or she will feel forgotten.' : `${n} of 5 hearts. ${ready(r) ? 'You could ask her to be your girlfriend.' : 'Keep in touch in Torta Finder, or ghost her.'}`, 6); }); date = null; me.act = null; }
  let leaving = null, soon = []; const after = (secs, run) => soon.push({t: clock + secs, run}), hearts = r => clamp(Math.round(r.love / 20), 0, 5);

  // ---------- Every frame ----------
  function tick(dt) {
    if (!dt) return; if ((slow += dt) > .5) { slow = 0; upkeep(); } if (soon.length) { const due = soon.filter(q => clock > q.t); soon = soon.filter(q => clock <= q.t); for (const q of due) q.run(); }
    if (scene) return play(dt);
    if (leaving?.room) { const h = leaving.her, u = roomW() / 2, v = roomH() - 10; h.act = clock < leaving.t - 12 ? 'wave' : null; if (inside !== leaving.room) leaving = null; else if (!h.act) { const d = Math.hypot(u - h.x, v - h.y); h.a = Math.atan2(v - h.y, u - h.x); if (d < 10) { inside.people = inside.people.filter(q => q !== h); leaving = null; } else { h.x += (u - h.x) / d * 80 * dt; h.y += (v - h.y) / d * 80 * dt; h.step += 80 * dt / 1.45 / 8; } } }
    else if (leaving) { const h = leaving.her; h.act = clock < leaving.t - 12 ? 'wave' : null; if (!h.act) { h.x += Math.cos(h.a) * 60 * dt; h.y += Math.sin(h.a) * 60 * dt; h.step += 60 * dt / 8; } if (clock > leaving.t || dist(h, me) > 900) leaving = null; }
    if (!date) return; if (date.rest && clock > date.rest) { date.rest = 0; date.her.act = null; } if (date.mine && clock > date.mine) { date.mine = 0; me.act = null; } if (date.stage === 'porch') return porch(); if (date.stage === 'hang' && date.her.down) return bail('What did you do?', `${date.p.name} is hurt, and it is your fault.`, 100);
    if (date.stage === 'dinner' || date.stage === 'view') { const {p} = date; if (date.her.down) return bail('What did you do?', `${p.name} is hurt, and it is your fault.`, 100); if (date.stage === 'dinner' ? inside !== date.indoors : inside || !me.foot) return date.done ? (shut(), date = null) : bail(`${p.name} is still at the table`, 'You walked out in the middle of your date.', 25); if (stars()) return bail('Date over', `${p.name} saw the police and left.`, 20); return; } out(dt);
  }
  const hold = () => !!panel || !!scene || (date?.still || 0) > clock;
  const folks = () => [...(leaving && !leaving.room ? [leaving.her] : []), ...(date && !inside && (date.stage === 'pickup' || date.stage === 'view' || date.stage === 'porch' || ((date.stage === 'ride' || date.stage === 'hang') && !date.riding)) ? [date.her] : [])];
  function shot(cx, cy, room, home) { // you and her, side on, with room left for the panel
    const wide = innerWidth > 700, side = room && cy > 285 ? -1 : 1, far = (room ? 128 : 92) * (wide ? 1 : 1.25), look = wide ? (room ? 40 : 26) * side : 0; return [cx + look, home ? side < 0 ? 122 : 88 : room ? 74 : 50, cy + far * side * (home && side < 0 ? .8 : 1), cx + look, wide ? room ? 36 : 22 : room ? 14 : 2, cy];
  }
  const roomCam = () => scene ? bedCam() : panel && inside && (date?.stage === 'dinner' || date?.stage === 'hang') ? shot((inside.x + date.her.x) / 2, (inside.y + date.her.y) / 2, true, date.stage === 'hang') : null;
  const bedCam = () => { const {bed} = scene, s = bed.x > 320 ? -1 : 1, k = innerWidth < innerHeight ? 1.3 : 1, near = 1 - .14 * E3(scene.t / STEPS.down); return Object.assign([bed.x + s * 104 * k * near, 112 * k * near, bed.y + 118 * k * near, bed.x, 24, bed.y + 34 - 34 * E3((scene.t - STEPS.sit) / 3)], {cut: scene.t < .15}); };
  const cam = () => { if (!panel || inside || date?.stage !== 'view') return null; const {her} = date, x = (me.x + her.x) / 2, y = (me.y + her.y) / 2, a = Math.atan2(her.y - me.y, her.x - me.x), s = Math.cos(a) >= 0 ? 1 : -1, wide = innerWidth > 700, far = wide ? 88 : 105, u = Math.cos(a) * s, v = Math.sin(a) * s, o = wide ? 26 : 0; return [x + u * o - v * far, 44, y + v * o + u * far, x + u * o, wide ? 24 : 6, y + v * o]; };

  // ---------- Pictures ----------
  const SCENES = {papel: ['#f7a04c', '#d9447a'], city: ['#5a6fa8', '#e9a17c'], garage: ['#6a7684', '#39414d'], ranch: ['#8fc7e8', '#e8cf8f'], court: ['#d08a4e', '#8a4f2a'], tower: ['#2c3563', '#c8698a'], night: ['#1c1436', '#4c2a6b'], studio: ['#7a2f3f', '#3a1a2a'], zoo: ['#9fd6a2', '#4f8f63'], river: ['#2f6d7c', '#e79a54'], truck: ['#6fc3d8', '#f1d9a0']};
  const slab = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, oval = (c, x, y, w, h, t = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, h, t, 0, TAU); g.fill(); }, stroke = (c, w, f) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); f(); g.stroke(); }, shape = (c, f) => { g.fillStyle = c; g.beginPath(); f(); g.fill(); };
  function backdrop(kind, W, H) {
    const [a, b] = SCENES[kind], f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, W, H); const low = H * .72;
    if (kind === 'papel') for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) { const x = i * W / 7 - 14, y = 14 + j * 44 + Math.sin(i * 1.1) * 7; slab(['#2fd0c5', '#ffd23f', '#d81e6a', '#6fae45', '#fff'][(i + j * 2) % 5], x, y, W / 8, 26, 2); for (let k = 0; k < 3; k++) C('#00000022', x + 7 + k * 9, y + 14, 3); }
    if (kind === 'city' || kind === 'tower' || kind === 'night') for (let i = 0; i < 11; i++) { const h = 50 + i * 47 % 90; R(kind === 'city' ? '#4a4f7a' : '#171633', i * W / 10 - 12, low - h, W / 11, h + H); for (let k = 0; k < 6; k++) if ((i * 3 + k) % 2) R('#ffd98acc', i * W / 10 - 7 + k % 2 * 10, low - h + 9 + Math.floor(k / 2) * 14, 4, 6); }
    if (kind === 'tower') { P('#171633', W * .84, H, W * .855, 46, W * .885, 46, W * .9, H); P('#e9527f', W * .79, 46, W * .95, 46, W * .92, 62, W * .82, 62); } if (kind === 'night') C('#f4efd8', W * .82, 44, 19);
    if (kind === 'garage') { for (let i = 0; i < 6; i++) R('#ffffff12', 0, i * 34, W, 3); slab('#b3261e', W * .72, low - 60, 90, 120, 6); for (let i = 0; i < 4; i++) R('#7d1a15', W * .72 + 7, low - 46 + i * 24, 76, 3); stroke('#c9ced4', 5, () => { g.moveTo(26, 40); g.lineTo(26, 92); }); C('#c9ced4', 26, 38, 9); C('#6a7684', 26, 34, 5); }
    if (kind === 'ranch') { C('#fff3c4', W * .8, 50, 24); oval('#7fa35a', W * .3, H, W * .7, H * .42); oval('#96b56a', W * .9, H, W * .6, H * .36); for (let i = 0; i < 7; i++) R('#6b4a2e', i * W / 6 - 3, low - 24, 6, 70); R('#6b4a2e', 0, low - 14, W, 5); R('#6b4a2e', 0, low + 10, W, 5); }
    if (kind === 'court') { slab('#fff', W * .66, 26, 78, 56, 3); g.strokeStyle = '#d4482a'; g.lineWidth = 4; g.strokeRect(W * .66 + 25, 48, 28, 20); stroke('#ff5a2a', 5, () => { g.moveTo(W * .66 + 20, 84); g.lineTo(W * .66 + 58, 84); }); for (let i = 0; i < 6; i++) R('#0000000f', i * W / 6, low, 2, H); }
    if (kind === 'studio') { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) R((i + j) % 2 ? '#ffffff0d' : '#0000001c', i * W / 6, j * W / 6, W / 6, W / 6); C('#17161a', W * .84, 62, 32); C('#e8a52b', W * .84, 62, 11); C('#17161a', W * .84, 62, 3); }
    if (kind === 'zoo') { for (let i = 0; i < 9; i++) oval(i % 2 ? '#3f7d50' : '#5fa36e', i * W / 8, 22 + i % 3 * 12, 34, 24); oval('#6fb9c9', W * .8, low + 40, 80, 34); }
    if (kind === 'river') { for (let i = 0; i < 9; i++) C(['#ffd23f', '#ff7a5a', '#fff'][i % 3], i * W / 8, 26 + Math.sin(i * .9) * 10, 5); R('#1f4f5c', 0, low, W, H); for (let i = 0; i < 8; i++) R('#ffffff2e', i * 53 % W, low + 10 + i * 12, 38, 2); P('#d81e6a', W * .78, 92, W * .89, 66, W, 92); R('#5b4030', W * .888, 92, 4, 90); }
    if (kind === 'truck') { slab('#f2f0ea', W * .5, 40, W * .62, 150, 10); slab('#e4633a', W * .5, 96, W * .62, 14, 0); slab('#2a3440', W * .6, 54, W * .34, 38, 4); for (let i = 0; i < 6; i++) P(i % 2 ? '#fff' : '#d42a2a', W * .58 + i * 19, 46, W * .58 + i * 19 + 19, 46, W * .58 + i * 19 + 15, 62, W * .58 + i * 19 - 4, 62); }
  }
  function face(p) { // centred on her face, about 60 wide
    const {skin, hair, shirt, do: cut, extra, style} = p.look, dark = '#00000024', shine = '#ffffff1f';
    // hair behind
    if (cut === 'straight' || cut === 'bangs') shape(hair, () => { g.moveTo(-31, -10); g.bezierCurveTo(-37, 30, -36, 60, -33, 84); g.lineTo(33, 84); g.bezierCurveTo(36, 60, 37, 30, 31, -10); }); if (cut === 'waves') { shape(hair, () => { g.moveTo(-30, -12); g.bezierCurveTo(-46, 14, -30, 34, -42, 54); g.bezierCurveTo(-46, 72, -34, 80, -26, 80); g.lineTo(26, 80); g.bezierCurveTo(34, 80, 46, 72, 42, 54); g.bezierCurveTo(30, 34, 46, 14, 30, -12); }); }
    if (cut === 'curls') for (let i = 0; i < 26; i++) { const t = i / 25, s = i % 2 ? 1 : -1; C(hair, s * (30 + Math.sin(i * 2.1) * 6), -18 + t * 74, 11); } if (cut === 'afro') { C(hair, 0, -16, 45); for (let i = 0; i < 18; i++) C(hair, Math.cos(i * .35 + 2.9) * 42, -16 + Math.sin(i * .35 + 2.9) * 42, 9); } if (cut === 'bob') shape(hair, () => { g.moveTo(-32, -10); g.bezierCurveTo(-39, 14, -38, 30, -31, 38); g.lineTo(31, 38); g.bezierCurveTo(38, 30, 39, 14, 32, -10); }); if (cut === 'bun') C(hair, 0, -47, 15); if (cut === 'pony') shape(hair, () => { g.moveTo(18, -34); g.bezierCurveTo(56, -30, 48, 30, 40, 62); g.bezierCurveTo(30, 40, 34, 0, 20, -14); });
    // shoulders, neck and clothes
    shape(shirt, () => { g.moveTo(-62, 110); g.bezierCurveTo(-60, 62, -40, 56, -17, 50); g.lineTo(17, 50); g.bezierCurveTo(40, 56, 60, 62, 62, 110); }); slab(skin, -11, 22, 22, 32, 8); oval(dark, 0, 33, 13, 6);
    if (style === 'dress') { shape(skin, () => { g.moveTo(-22, 50); g.quadraticCurveTo(0, 76, 22, 50); }); } else if (style === 'jacket') { P('#f4f2ec', -13, 50, 13, 50, 0, 80); P(shirt, -18, 49, -11, 48, 0, 82, -10, 92); P(shirt, 18, 49, 11, 48, 0, 82, 10, 92); stroke('#00000030', 1.5, () => { g.moveTo(-12, 50); g.lineTo(0, 82); g.lineTo(12, 50); }); } else if (style === 'shirt') { P(skin, -10, 50, 10, 50, 0, 66); P('#ffffff40', -15, 48, -9, 47, 0, 66, -12, 64); P('#ffffff40', 15, 48, 9, 47, 0, 66, 12, 64); } else { oval(skin, 0, 50, 15, 7); if (style === 'hoodie') for (const s of [-1, 1]) stroke('#ffffffb0', 2, () => { g.moveTo(s * 7, 56); g.lineTo(s * 8, 78); }); }
    if (extra === 'pearls') for (let i = 0; i < 9; i++) C('#fbf7ee', -14 + i * 3.5, 47 + Math.sin(i / 8 * Math.PI) * 7, 2.3); if (extra === 'choker') slab('#17161a', -11, 38, 22, 5, 2);
    // face
    for (const s of [-1, 1]) oval(skin, s * 26.5, 3, 4.5, 7); shape(skin, () => { g.moveTo(-26, -8); g.bezierCurveTo(-27, 16, -16, 33, 0, 33); g.bezierCurveTo(16, 33, 27, 16, 26, -8); g.bezierCurveTo(25, -40, -25, -40, -26, -8); }); for (const s of [-1, 1]) oval('#e0505030', s * 15.5, 11, 6, 4);
    if (extra === 'freckles') for (let i = 0; i < 12; i++) C('#a5562f80', (i % 2 ? 1 : -1) * (9 + i * 7 % 11), 6 + i * 5 % 8, .9);
    for (const s of [-1, 1]) { const x = s * 10.5; shape('#fff', () => { g.moveTo(x - 6.5, 0); g.quadraticCurveTo(x, -6.5, x + 6.5, 0); g.quadraticCurveTo(x, 5, x - 6.5, 0); }); C('#4a2c18', x, -.6, 3.2); C('#120b08', x, -.6, 1.7); C('#fff', x + 1.2, -1.9, .9); stroke('#120b08', 1.8, () => { g.moveTo(x - 6.8, .2); g.quadraticCurveTo(x, -7, x + 6.8, .2); }); stroke('#120b08', 1.3, () => { g.moveTo(x + s * 6.3, -.4); g.lineTo(x + s * 9, -3); }); stroke(hair === '#c9a35a' ? '#8f6b33' : hair === '#7b2f8f' ? '#2a1a2f' : hair, 2.2, () => { g.moveTo(x - s * 5.5, -9.5); g.quadraticCurveTo(x + s * 2, -13, x + s * 8, -9); }); }
    stroke('#00000038', 1.5, () => { g.moveTo(-3, 10); g.quadraticCurveTo(0, 12.5, 3, 10); }); shape('#fff', () => { g.moveTo(-8, 18); g.quadraticCurveTo(0, 20, 8, 18); g.quadraticCurveTo(0, 26, -8, 18); }); stroke('#b23a48', 2.4, () => { g.moveTo(-9, 17.6); g.quadraticCurveTo(-3, 17, 0, 18.4); g.quadraticCurveTo(3, 17, 9, 17.6); }); stroke('#c44a58', 2.8, () => { g.moveTo(-7.5, 20); g.quadraticCurveTo(0, 27.5, 7.5, 20); });
    // hair in front
    if (cut === 'afro') shape(hair, () => { g.moveTo(-28, -4); g.bezierCurveTo(-26, -26, 26, -26, 28, -4); g.bezierCurveTo(36, -46, -36, -46, -28, -4); }); else if (cut === 'bangs' || cut === 'bob') { shape(hair, () => { g.moveTo(-32, 6); g.bezierCurveTo(-38, -46, 38, -46, 32, 6); g.lineTo(25, 4); g.quadraticCurveTo(26, -8, 23, -13); g.quadraticCurveTo(0, -18, -23, -13); g.quadraticCurveTo(-26, -8, -25, 4); }); } else shape(hair, () => { g.moveTo(-31, 8); g.bezierCurveTo(-39, -46, 39, -46, 31, 8); g.quadraticCurveTo(27, -18, 6, -29); g.quadraticCurveTo(-20, -24, -31, 8); });
    if (cut === 'curls') for (let i = 0; i < 11; i++) C(hair, -28 + i * 5.6, -22 - Math.sin(i / 10 * Math.PI) * 14, 8.5); stroke(shine, 4, () => { g.arc(0, -4, 23, -2.1, -1.3); });
    if (extra === 'hoops') for (const s of [-1, 1]) stroke('#e6b93c', 2, () => { g.arc(s * 28, 16, 6, 0, TAU); }); if (extra === 'glasses') { for (const s of [-1, 1]) stroke('#23252b', 2, () => { g.roundRect(s * 11 - 9, -7, 18, 14, 5); }); stroke('#23252b', 2, () => { g.moveTo(-2, -1); g.lineTo(2, -1); }); }
    if (extra === 'hat') { oval('#c9a06a', 0, -28, 46, 9); shape('#d9b27c', () => { g.moveTo(-24, -28); g.bezierCurveTo(-24, -58, -10, -58, 0, -52); g.bezierCurveTo(10, -58, 24, -58, 24, -28); }); R('#6b3d22', -24, -35, 48, 6); } if (extra === 'bandana') { shape('#c4182a', () => { g.moveTo(-29, -16); g.bezierCurveTo(-26, -40, 26, -40, 29, -16); g.quadraticCurveTo(0, -31, -29, -16); }); for (let i = 0; i < 6; i++) C('#fff', -19 + i * 7.6, -27 - Math.sin(i / 5 * Math.PI) * 3, 1.5); }
    if (extra === 'flower') { for (let i = 0; i < 5; i++) C('#ff4f6d', 25 + Math.cos(i * 1.26) * 6, -26 + Math.sin(i * 1.26) * 6, 5.5); C('#ffd23f', 25, -26, 4); }
  }
  function portrait(c, p, W, H, tight) { const old = g; g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.save(); backdrop(p.scene, W, H); const k = tight ? W / 104 : W / 142; g.translate(W / 2, tight ? H * .47 : H * .42); g.scale(k, k); face(p); g.restore(); g = old; }

  // ---------- The app ----------
  const HEART = '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>', svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, meter = r => `<span class="hearts" role="img" aria-label="${hearts(r)} of 5 hearts">${Array.from({length: 5}, (_, i) => `<svg viewBox="0 0 24 24" class="${i < hearts(r) ? 'on' : ''}">${HEART}</svg>`).join('')}</span>`;
  const mood = r => ({match: 'New match', dating: r.dates > 1 ? `${r.dates} dates so far` : 'One date so far', steady: 'Your girlfriend', ghosted: 'You are ghosting her', over: 'It is over'})[r.stage], unread = () => rels().reduce((n, q) => n + (q.r.fresh || 0), 0);
  const avatar = (p, size = 116) => `<canvas class="mug" width="${size}" height="${size}" data-mug="${p.id}"></canvas>`;
  const go = (v, id) => { view = v; if (id) open = id; };
  function status() { if (!date) { const q = !story?.on() && plan(), p = q && who(q.id); return p ? `<div class="card datecard"><b>Date with ${p.name}</b>${esc(q.name)}, ${almanac.when(q.at)}.` : ''; } const {p, spot, stage} = date; if (stage === 'hang' || stage === 'porch') return `<div class="card datecard"><b>${stage === 'hang' ? `Hanging out with ${p.name}` : `${p.name} is at your house`}</b>${stage === 'hang' ? 'She goes where you go. Walk up to her to talk or do something together.' : `Meet her at ${esc(spot.name)}.`}`; return `<div class="card datecard"><b>${spot.kind === 'hang' ? 'Picking up' : 'Date with'} ${p.name}</b>${stage === 'pickup' ? `She is waiting for you. Follow the line and stop beside her. ${Math.max(1, Math.ceil((date.until - clock) / 60))} min left.` : `Take her to ${esc(spot.name)}.`}`; }
  function page({btn, close, draw}) {
    if (story?.minor()) return '<h3>Torta Finder</h3><div class="body"><p>Torta Finder is for adults. It opens once you are 18 and out of high school.</p></div>'; // story mode starts in high school
    const does = (v, id) => () => { go(v, id); draw(); }, soon = status(), banner = soon ? `${soon}<div class="acts">${btn(date?.stage === 'hang' ? 'Say goodnight' : 'Cancel the date', () => { date ? cancel() : unplan(); draw(); }, false, 'quiet')}</div></div>` : '';
    if (view === 'chat' && rel(open)) return chat(btn, close, draw, banner); if (view === 'eat' && rel(open)) return where(btn, draw, close); if (view === 'chat' || view === 'eat') view = 'list';
    const n = unread(), top = `<div class="tortahead">${svg(HEART)}<h3>Torta Finder</h3></div><div class="tabs">${btn('Meet', does('deck'), false, view === 'deck' ? '' : 'quiet')}${btn(`Chats${n ? ` (${n})` : ''}`, does('list'), false, view === 'list' ? '' : 'quiet')}</div>`;
    if (view === 'list') { const all = rels().sort((a, b) => (b.r.fresh || 0) - (a.r.fresh || 0) || LIVE.indexOf(b.r.stage) - LIVE.indexOf(a.r.stage) || b.r.last - a.r.last); return `${top}<div class="body">${banner}${all.map(({p, r}) => `<div class="card item date${r.fresh ? ' new' : ''}">${avatar(p)}<div><b>${p.name}, ${p.age}</b>${mood(r)}${live(r) ? meter(r) : ''}<div class="acts">${btn(r.fresh ? `Read (${r.fresh})` : 'Open chat', does('chat', p.id))}</div></div></div>`).join('') || '<div class="card"><b>No matches yet</b>Tap the heart on somebody you like under Meet. If she likes you too, you can text and take her out.</div>'}</div>`; }
    if (flash) { const p = who(flash); return `${top}<div class="body match"><div class="big">It is a match!</div>${avatar(p, 260)}<p>You and ${p.name} go together like bread and avocado.</p><div class="acts">${btn('Say hi', () => { flash = null; go('chat', p.id); draw(); })}${btn('Keep looking', () => { flash = null; draw(); }, false, 'quiet')}</div></div>`; }
    const p = deck()[0], waiting = Object.keys(S().wait).length; if (!p) return `${top}<div class="body">${banner}<div class="card"><b>That is everyone near you</b>${waiting ? 'Somebody is still looking at your profile.' : 'New people show up after a while. Check your chats.'}</div></div>`;
    return `${top}<div class="body profile">${banner}<div class="shot"><canvas width="520" height="500" data-shot="${p.id}"></canvas><div class="name"><b>${p.name}, ${p.age}</b>${first(p.job)}</div></div><p>${p.bio}</p><p class="facts"><span>From ${p.from}</span><span>Loves ${p.loves}</span><span>Favorite: ${EATS[p.fav][0]}</span></p></div>
      <div class="swipe"><button class="no" aria-label="Pass on ${p.name}" data-act="${phone.act(() => { pass(p); draw(); toTop(); })}">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button>${waiting ? '<span>Waiting to hear back</span>' : '<span></span>'}<button class="yes" aria-label="Like ${p.name}" data-act="${phone.act(() => { like(p); draw(); toTop(); })}">${svg(HEART)}</button></div>`;
  }
  const toTop = () => { const b = $('phone').querySelector('.body'); if (b) b.scrollTop = 0; };
  function chat(btn, close, draw, banner) {
    const p = who(open), r = rel(open), then = f => () => { f(); draw(); }, typing = r.q.length && r.q[0].at - now() < 4, idle = !r.q.length, no = busy(); r.fresh = 0; let picks = '';
    if (r.stage === 'ghosted') picks = btn('"My phone fell in the river"', then(() => sorry(p, r, false)), !idle) + btn('Say sorry with flowers, $60', then(() => sorry(p, r, true)), !idle || save.cash < 60) + btn('Stay quiet', () => { go('list'); draw(); }, false, 'quiet');
    else if (r.stage === 'over') picks = '<span class="hint">She is not reading your texts any more.</span>';
    else if (WISH.includes(r.ask)) picks = btn(r.ask === 'over' ? 'Come over!' : 'I am on my way', then(() => wish(p, r, true)), !!no || (r.ask === 'over' && !homes().length)) + btn('Not tonight, but soon', then(() => wish(p, r, false)), false, 'quiet') + (no ? `<span class="hint">${no}</span>` : '');
    else if (r.ask != null) picks = answers(p, r.ask).map(([t], k) => btn(esc(t), then(() => answer(p, r, k)))).join('');
    else picks = (chatsLeft(p, r) ? btn('Keep talking', then(() => { log(r, true, line(['So, what else is going on?', 'Tell me something.', 'How is your day going?'])); touch(r); nextChat(p, r, 2.5); }), !idle) : btn('Text something nice', then(() => small(p, r)), !idle)) + btn('Ask her out', then(() => { night = 0; go('eat'); }), !idle || !!no || !!plan()) + (ready(r) ? btn('Ask her to be your girlfriend', then(() => { log(r, true, 'I do not want to see anybody else. Be my girlfriend?'); official(p, r); later(r, 'YES. I am telling everybody. I am telling my BOSS.'); }), !idle, 'love') : '') + (r.dates ? btn('Send flowers, $30', then(() => flowers(p, r)), !idle || save.cash < 30, 'quiet') : '') + btn(r.stage === 'steady' ? 'Break up and ghost her' : 'Ghost her', then(() => { ghost(p, r); go('list'); }), false, 'quiet') + (no && idle && !date ? `<span class="hint">${no}</span>` : '');
    return `<div class="chathead">${avatar(p, 84)}<div><b>${p.name}, ${p.age}</b>${mood(r)}${live(r) ? meter(r) : ''}</div></div><div class="body chat">${banner}${r.log.map(m => `<div class="bub${m.m ? ' mine' : ''}">${esc(m.w)}</div>`).join('')}${typing ? `<div class="bub typing">${p.name} is typing</div>` : ''}${r.stage === 'steady' && now() - r.last > DAY ? '<div class="hint">She has not heard from you in a while.</div>' : ''}</div><div class="answers">${picks}</div>`;
  }
  function where(btn, draw) {
    const p = who(open), r = rel(open), at = !story?.on() && night ? nights()[night - 1] : 0, pick2 = s => () => { at ? book(p, r, s, at) : ask(p, r, s); draw(); }, day = i => { const w = almanac.when(nights()[i]); return w[0].toUpperCase() + w.slice(1); }, tabs = story?.on() ? '' : `<div class="card"><b>When?</b><div class="acts">${['Right now', day(0), day(1)].map((w, i) => btn(w, () => { night = i; draw(); }, false, night === i ? '' : 'quiet')).join('')}</div></div>`; return `<h3>Take ${p.name} out</h3><div class="body">${tabs}${r.stage === 'steady' && !at ? `${homes().length ? `<div class="card"><b>Invite her over</b>Watch TV, cook, dance or just talk at ${esc(nearHome().name)}.<div class="acts">${btn('Ask her to come over', () => { invite(p, r, 'Want to come over?'); draw(); })}</div></div>` : ''}<div class="card"><b>Just hang out</b>Pick her up and go anywhere. ${homes().length ? '' : 'Buy a house and she can come over, too.'}<div class="acts">${btn('Ask her to hang out', () => { hang(p, r, 'Want to hang out? I will come get you.'); draw(); })}</div></div>` : ''}<div class="card">You drive, she picks the music. Dinner costs more at nicer places, and everybody has a favorite.</div>${eats().map(s => { const [name, price, info] = EATS[s.kind]; return `<div class="card"><b>${s.kind === 'tower' ? 'Dinner at ' : ''}${esc(s.name)}</b>${info}. About $${price * 2} for two, ${miles(dist(s, me))} away.<div class="acts">${btn(at || meal() === 'Dinner tonight?' ? 'Ask her to dinner' : 'Ask her to eat', pick2(s), !at && save.cash < price)}</div></div>`; }).join('')}${r.dates ? `<div class="card"><b>See the sights, free</b>Walk around somewhere pretty and take a picture.<div class="acts">${views().map(s => btn(esc(s.name), pick2(s), false, 'quiet')).join('')}</div></div>` : ''}</div>`;
  }
  let seen = ''; function paint(box) { // after the phone draws a page: the photos, and the newest message in view
    for (const c of box.querySelectorAll('[data-mug]')) portrait(c, who(c.dataset.mug), c.width, c.height, true); for (const c of box.querySelectorAll('[data-shot]')) portrait(c, who(c.dataset.shot), c.width, c.height);
    const r = view === 'chat' && rel(open), mark = r ? open + r.log.length + (r.log.at(-1)?.w || '') + r.q.length : ''; if (mark && mark !== seen) { const b = box.querySelector('.body'); if (b) b.scrollTop = b.scrollHeight; } seen = mark;
  }
  function back() { if (view === 'eat') { view = 'chat'; return true; } if (view === 'chat') { view = 'list'; return true; } flash = null; return false; } // true when there was a page to go back to
  const fresh = () => { shut(); stop(); date = leaving = flash = null; soon = []; buzz = 0; view = 'deck'; open = seen = ''; }, caught = () => { if (date) { shut(); stop(); const {r} = date; loved(r, -15); later(r, 'So you got arrested. On our date. I took a cab.', 6); date = null; } leaving = null; };
  return {page, paint, back, unread, tick, folks, goal, hold, talking: () => !!panel || !!scene, action, together, bedside, rider, covers, draw, invite: id => invite(who(id), rel(id), 'Come over!'), hang: id => hang(who(id), rel(id), 'Want to hang out?'), scene: () => scene, key, cam, roomCam, fresh, caught, portrait, choose, state: () => ({view, open, date, panel}), rel, matched: id => matched(who(id)), ask: (id, spot) => ask(who(id), rel(id), spot), eats, views, outing, busy, current: () => date, cancel, homes};
})();

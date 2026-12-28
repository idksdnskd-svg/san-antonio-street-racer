'use strict';
// Story mode: the engine that every path and chapter runs on. It keeps your life (stats, money, calendar, people, missions), runs conversations and
// missions, and saves it all with the rest of the game. What happens in the story is data: see README.md in this folder for how to add a chapter
story = (() => {
  const {CAST, face, person, onCanvas} = lifeCast;
  const PATHS = new Map(), CHAPTERS = [], MISSIONS = new Map(), PLACES = {}, BILLS = [], EVENTS = [], ASKS = {}, CHATS = {}, STEPS = {};
  const on = () => save.mode === 'life', L = () => save.life, whole = v => Math.max(0, Math.round(v));

  // ---------- One life. Saved inside the game's own save as save.life, and only in story saves ----------
  const VERSION = 1, TOP = 100, KEEP = 40; // KEEP: how many lines of money history to remember
  const NEW = () => ({v: VERSION, path: '', day: 0, cur: null, done: [], flags: {}, grad: false, out: false, school: '', home: 'home', bank: 0, ledger: [], totals: {}, bills: {}, people: {}, seen: {}, inbox: [], events: {next: 3, last: {}}, awards: [],
    stats: {energy: 85, happiness: 60, intelligence: 40, fitness: 40, charisma: 40, discipline: 40, reputation: 0}, career: null, street: null, biz: null, was: null});
  const merge = old => { const base = NEW(), out = {...base, ...old}; for (const k of ['flags', 'totals', 'bills', 'people', 'seen', 'stats', 'events']) out[k] = {...base[k], ...old?.[k]}; return out; };

  // ---------- Days ----------
  const EPOCH = Date.UTC(2026, 7, 3), WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']; // day 0 is Monday, August 3, 2026
  const dayOf = (year, month, date) => Math.round((Date.UTC(year, month - 1, date) - EPOCH) / 864e5);
  const dateOf = (day = L().day) => { const d = new Date(EPOCH + day * 864e5); return {y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay()}; };
  const short = day => { const d = dateOf(day); return `${WEEK[d.w]}, ${MONTHS[d.m].slice(0, 3)} ${d.d}`; }, long = day => { const d = dateOf(day); return `${MONTHS[d.m]} ${d.d}, ${d.y}`; };
  const BIRTHDAY = dayOf(2027, 3, 14), left = (l = L()) => !l || l.grad || l.out, OUT = dayOf(2027, 5, 28), adult = (l = L()) => !on() || left(l) && l.day >= OUT, minor = () => !adult(); // you turn 18 in March of your senior year. adult: 18 and out of high school. Dating, bars and dealers wait for that, on every path and until the school year is over (OUT). left: high school is behind you, with a diploma (grad) or without one (out)

  // ---------- Money: what you carry (save.cash), your account (bank) and a list of where it all went ----------
  const cash = n => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`, funds = () => save.cash + L().bank;
  const CATS = {income: 'Income', food: 'Food', vehicle: 'Vehicle', phone: 'Phone', rent: 'Rent and housing', tuition: 'School', scholarship: 'Scholarships', sponsor: 'Sponsorships', legal: 'Police and court', property: 'Property', health: 'Health', gifts: 'Gifts', other: 'Everything else'};
  let purse = 0, tag = null; // purse: the cash we already know about
  function book(n, what, cat = 'other') { // write one line of history. The same thing twice in one day becomes one line
    if (!n) return; const l = L(), top = l.ledger[0]; if (top && top.what === what && top.day === l.day && Math.sign(top.n) === Math.sign(n)) top.n += n; else l.ledger.unshift({day: l.day, n, what, cat}); l.ledger.length = Math.min(l.ledger.length, KEEP); l.totals[cat] = (l.totals[cat] || 0) + n;
  }
  function earn(n, what, cat = 'income') { save.cash += n; purse = save.cash; book(n, what, cat); }
  function spend(n, what, cat, fromBank) { // false when you cannot afford it
    if (funds() < n) return false; const l = L(), a = fromBank ? Math.min(l.bank, n) : Math.max(0, n - save.cash); l.bank -= a; save.cash -= n - a; purse = save.cash; book(-n, what, cat); return true;
  }
  const deposit = (n, what, cat = 'income') => { L().bank += n; book(n, what, cat); }; // straight into your account, for pay that is too big to carry
  function audit() { // money that the rest of the game took or gave: work out what it was for
    const n = save.cash - purse; if (!n) return; purse = save.cash; const act = inside && roomThing()?.act; let what = n > 0 ? 'Money you made' : 'Shopping', cat = n > 0 ? 'income' : 'other';
    if (tag) [what, cat] = tag; else if (job && n > 0) what = JOBS[job.kind].name; else if (n < 0 && inside && ['snack', 'tacos', 'drink', 'food', 'peaks', 'heb'].includes(act)) { what = 'Food'; cat = 'food'; } else if (n < 0 && !me.foot || act === 'garage') { what = 'Truck and gas'; cat = 'vehicle'; } else if (race || clock - raced < 2) { what = 'Street racing'; }
    book(n, what, cat); tag = null;
  }
  const worth = () => funds() + (save.stash?.cash || 0) + save.cars.reduce((n, i) => n + Math.round((CARS[i]?.price || 2400) * .6), 0) + SHOPS.filter(p => p.type === 'home' && save.houses.includes(p.id)).reduce((n, p) => n + housePrice(p), 0) - Object.values(L().bills).reduce((n, b) => n + (b.owed || 0), 0);

  // ---------- Bills. The calendar charges them, and falling behind never ends the story ----------
  const live = b => !b.if || b.if(L()), dueAfter = (dom, day) => { const d = dateOf(day); let at = dayOf(d.y, d.m + 1, dom); if (at <= day) at = dayOf(d.y, d.m + 2, dom); return at; }, billState = b => L().bills[b.id] ||= {due: dueAfter(b.dom, L().day), owed: 0, missed: 0};
  function charge(b, quiet) {
    const s = billState(b), amount = Math.round(typeof b.amount === 'function' ? b.amount(L()) : b.amount); if (spend(amount, b.name, b.cat, true)) { if (!quiet) text(b.from, `${b.name}: ${cash(amount)} paid. Thank you.`); s.missed = 0; b.paid?.(amount); return amount; }
    const fee = Math.max(5, Math.round(amount * .1)); s.owed += amount + fee; s.missed++; gain({happiness: -4}); if (s.missed >= 2 && b.rescue) { const paid = s.owed; s.owed = s.missed = 0; b.rescue(paid); } else text(b.from, `${b.name} is late. You owe ${cash(s.owed)}, and that includes a ${cash(fee)} late fee. You can pay it in the Bank app.`); return 0;
  }
  const payOwed = b => { const s = billState(b), n = s.owed; if (!n || !spend(n, b.name, b.cat, true)) return false; s.owed = s.missed = 0; b.paid?.(n); return true; };
  const upcoming = () => BILLS.filter(live).map(b => ({bill: b, ...billState(b), amount: Math.round(typeof b.amount === 'function' ? b.amount(L()) : b.amount)})).sort((a, b) => a.due - b.due);
  function newDay() {
    const l = L(); l.day++; for (const b of BILLS) if (live(b)) { const s = billState(b); if (s.due - l.day === 1) text(b.from, `Reminder: ${b.name.toLowerCase()} is due tomorrow, ${cash(typeof b.amount === 'function' ? b.amount(l) : b.amount)}.`); else if (s.due <= l.day) { s.due = dueAfter(b.dom, l.day); charge(b); } }
    for (const id of Object.keys(l.people)) { const days = l.day - (l.seen[id] ?? l.day); if (days > 6) love(id, -1); if (days === 4 && CHATS[id]?.miss) text(id, CHATS[id].miss); } for (const f of DAILY) f(l);
  }
  function skipTo(day, hour, free) { // the story moves ahead. However long that is, no bill is charged more than once, and between chapters none are
    const l = L(), from = l.day; if (day > from) { l.day = day; let total = 0; for (const b of BILLS) if (live(b)) { const s = billState(b); if (s.due <= day) { s.due = dueAfter(b.dom, day); if (!free) total += charge(b, true); } } for (const id in l.seen) l.seen[id] = day; l.stats.energy = Math.max(l.stats.energy, 90); health = 1; if (total) text('note', `While you were busy, ${cash(total)} of bills were paid from your money.`); l.events.next = Math.max(l.events.next, day + 2); }
    if (hour != null) { if (day <= from && hour < save.time - .1) newDay(); save.time = hour; } hourWas = save.time;
  }

  // ---------- Who you are, and who you know ----------
  const STATS = {energy: 'Energy', happiness: 'Happiness', intelligence: 'Intelligence', fitness: 'Fitness', charisma: 'Charisma', discipline: 'Discipline', reputation: 'Reputation'};
  const loveOf = id => L().people[id] ?? CAST[id]?.love ?? 30, love = (id, n) => { L().people[id] = clamp(loveOf(id) + n, 0, TOP); }, met = id => { const l = L(); l.people[id] ??= CAST[id]?.love ?? 30; l.seen[id] = l.day; };
  function gain(o = {}) { // {fitness: 2, mom: 5}: stats and people. Gives back the words for it
    const l = L(), out = []; for (const [k, n] of Object.entries(o)) { if (!n) continue; if (k in STATS) { const was = l.stats[k]; l.stats[k] = clamp(was + n, 0, TOP); if (Math.round(l.stats[k]) !== Math.round(was)) out.push(`${n > 0 ? '+' : ''}${Math.round(n * 10) / 10} ${STATS[k].toLowerCase()}`); } else { love(k, n); out.push(`${CAST[k].name} ${n > 0 ? 'thinks more of you' : 'is let down'}`); } } return out.join(', ');
  }
  const fame = (n = L().stats.reputation) => n < 5 ? 'Unknown' : n < 20 ? 'Known at school' : n < 40 ? 'Known on the east side' : n < 65 ? 'Known across San Antonio' : n < 85 ? 'Known across Texas' : 'Famous';

  // ---------- Texts. They stay in the save, and some of them wait for an answer ----------
  const phoneName = id => CAST[id]?.name || id, text = (from, words, ask) => { if (CAST[from] && from !== 'note') L().people[from] ??= CAST[from].love ?? 30; phone?.text(phoneName(from), words, ask && {ask, day: L().day}); };
  function reply(m, i) { const a = ASKS[m.ask]?.picks[i]; if (!a || m.done) return; m.done = a.t; const l = L(), who = Object.keys(CAST).find(k => CAST[k].name === m.from); if (who) l.seen[who] = l.day; const out = a.run?.(l); if (out) say(m.from, out, 6); }

  // ---------- Achievements. They stay in the save, and the Statistics app lists them ----------
  const AWARDS = {}, awarded = id => L().awards.includes(id); // story.awards({id: {name, words}}) adds some, and story.award(id) gives one
  function award(id) { if (awarded(id) || !AWARDS[id]) return false; L().awards.push(id); chime([523, 659, 784, 1047, 1319], .12); say(`Achievement: ${AWARDS[id].name}`, AWARDS[id].words, 7); title?.keep(); return true; }

  // ---------- Places in the story, and the people standing in them ----------
  const placeOf = p => typeof p === 'string' ? PLACES[p] : p, bodies = new Map(), body = id => { if (!bodies.has(id)) bodies.set(id, person(id)); return bodies.get(id); };
  const inRoom = p => !!inside && (p.shop ? inside.place === p.shop : p.room ? inside.kind === p.room : false), indoors = p => !!(p.shop || p.room);
  const outsideOf = p => p.shop && p.door ? p.door : p.shop ? {x: p.shop.x, y: p.shop.y + 25} : p.door ? p.door : {x: p.x, y: p.y};
  function goalAt(p, r) { // where the orange line should lead for this place
    if (!p || inside) return null; const at = outsideOf(p); return !me.foot && p.shop?.road ? {x: p.shop.road.x, y: p.shop.road.y, r: 95} : {...at, r: r || (indoors(p) ? 50 : 90)};
  }
  const near = (p, r) => { p = placeOf(p); return indoors(p) ? inRoom(p) : !inside && dist(me, p) < (r || p.r || (me.foot ? 90 : 130)); };
  function crowd() { // who is around right now, as [id, place]
    const out = new Map(); for (const [k, p] of Object.entries(PLACES)) for (const id of p.people || []) if (!p.if || p.if(L())) out.set(id, k); const cur = L().cur, n = cur ? cur.fail && mission() : upNext(); if (n && n.at) out.set(n.giver, n.at); for (const [id, at] of st?.people || (st?.meet ? [[st.meet, st.at]] : [])) out.set(id, at); return out;
  }
  let around = [], room = null, stood = new Set();
  function settle(dt) { // put everyone where they belong. In a room they join the people already in it
    around = []; const eye = inside || me, now = new Set(), full = !!football?.game(); for (const [id, at] of crowd()) { const p = placeOf(at); if (!p) continue; const b = body(id), spot = p.stand?.[id] || p, here = indoors(p) ? inRoom(p) : !inside; if (!here || (full && !p.shop)) continue; if (b.at !== at) { b.at = at; Object.assign(b, {x: spot.x, y: spot.y, a: spot.a ?? Math.PI / 2}); } const d = dist(b, eye); if (d < 200) b.a += angle(Math.atan2(eye.y - b.y, eye.x - b.x) - b.a) * Math.min(1, dt * 5); around.push(b); now.add(b); }
    if (inside) { if (room !== inside) { room = inside; stood = new Set(); } inside.people = inside.people.filter(q => !stood.has(q) || now.has(q)); for (const b of now) if (!inside.people.includes(b)) inside.people.push(b); stood = now; } else { room = null; stood = new Set(); }
  }

  // ---------- Conversations. A line is [who, words], ['do', function] or ['pick', option, option...] ----------
  // An option is {t: the words, say: lines that follow, run: function (it may give back more lines), then: function for when the conversation is over, go: the label of the step to jump to, note: small print, off: why not, if: false hides it}
  let lines = null, after = null, now = null, jump = null, asked = 0, heard = '';
  function talk(list, done) { lines = [...(typeof list === 'function' ? list(L()) : list)]; after = done; jump = null; now = null; heard = ''; for (const k in keys) keys[k] = false; mouse.down = false; me.vx = me.vy = 0; phone?.close(); next(); }
  const button = (label, run, cls = '', small = '', off = false) => { const b = Object.assign(document.createElement('button'), {textContent: label, className: cls, disabled: off, onclick: run}); if (small) b.append(Object.assign(document.createElement('small'), {textContent: small})); return b; };
  function next() {
    if (!lines || now?.[0] === 'pick') return; now = lines.shift(); if (!now) { lines = null; $('talk').hidden = true; document.activeElement?.blur?.(); const f = after; after = null; return f?.(jump); }
    if (now[0] === 'do') { const more = now[1](L()); if (Array.isArray(more)) lines = [...more, ...lines]; return next(); }
    if (now[0] === 'pick') { now = ['pick', ...now.slice(1).filter(o => o.if !== false)]; asked = clock; $('who').textContent = 'What do you say?'; $('words').textContent = heard; /* what you are answering stays in view */ face($('face'), 'me'); $('picks').replaceChildren(...now.slice(1).map((o, i) => button(`${i + 1}. ${o.t}`, () => choose(i), o.note || o.off ? 'noted' : '', o.off || o.note, !!o.off))); }
    else { const who = CAST[now[0]] || CAST.note; if (on() && now[0] !== 'me' && now[0] !== 'note') met(now[0]); $('who').textContent = who.name; $('words').textContent = now[1]; heard = now[0] === 'me' ? '' : CAST[now[0]] && now[0] !== 'note' ? `${who.name}: ${now[1]}` : now[1]; face($('face'), CAST[now[0]] ? now[0] : 'note'); if (au) { const t = au.ctx.currentTime; for (let i = 0; i < 5; i++) note(au.fx, t + i * .075, who.hz * (.9 + rand(.25)), .06, .07, 'triangle', .01); } $('picks').replaceChildren(button(controls.words(lines.length ? 'Next (E)' : 'Done (E)'), next, 'only')); }
    $('talk').hidden = false; $('talk').scrollTop = 0; if (controls.pad()) $('picks').querySelector('button:not(:disabled)')?.focus();
  }
  function choose(i) { const o = now?.[0] === 'pick' && now[i + 1]; if (!o || o.off) return; now = null; if (o.go) jump = o.go; const more = o.run?.(L()); if (o.then) { const f = after; after = to => { f?.(to); o.then(L()); }; } lines = [...(o.say || []), ...(Array.isArray(more) ? more : []), ...lines]; next(); }

  // ---------- Full screen cards: a new part of your life, game day, and how a chapter ended ----------
  const era = document.createElement('div'); era.id = 'era'; era.hidden = true; era.setAttribute('role', 'dialog'); document.body.append(era); let shut = null, press = null; // press: gets the keys while a board is up
  // With picks the card asks something, and done gets the number of the answer. picks: words, or {t, note, off}. secs: how long you have, and running out gives -1. quick: no fade, for one card right after another. input: {label, value, max} adds a line to write on, and done gets it second
  function card({small = '', title: name, words = '', rows = [], button: label = 'Continue', paint, picks, secs, quick, input}, done) {
    for (const k in keys) keys[k] = false; mouse.down = false; me.vx = me.vy = 0; phone?.close(); $('msg').replaceChildren(); msgUntil = 0; const el = (t, textContent, cls = '') => Object.assign(document.createElement(t), {textContent, className: cls}), box = el('div', ''), scene = Object.assign(document.createElement('canvas'), {width: 960, height: 300}); if (paint) box.append(scene);
    box.append(el('small', small), el('h2', name)); if (words) box.append(el('p', words)); if (rows.length) { const list = el('dl', ''); for (const [k, v] of rows) list.append(el('dt', k), el('dd', v)); box.append(list); } const close = i => { if (!shut || shut !== mine) return; const f = shut; shut = null; clearTimeout(alarm); era.hidden = true; document.activeElement?.blur?.(); f(i, field?.value.trim()); }, field = input && Object.assign(el('input', ''), {value: input.value || '', maxLength: input.max || 20, autocomplete: 'off', spellcheck: false, onkeydown: e => { if (e.code === 'Enter' && !e.repeat) { e.preventDefault(); close(0); } }}), all = picks ? picks.map((p, i) => { const o = typeof p === 'string' ? {t: p} : p; return button(`${i + 1}. ${o.t}`, () => close(i), o.note || o.off ? 'noted' : '', o.off || o.note, !!o.off); }) : [button(label, () => close(0))], go = all.find(b => !b.disabled) || all[0]; if (field) { const wrap = el('label', input.label); wrap.append(field); box.append(wrap); } if (picks) { const list = el('div', '', 'picks'); list.append(...all); box.append(list); } else box.append(go); era.classList.toggle('quick', !!quick); era.replaceChildren(box); era.setAttribute('aria-label', name); era.hidden = false; const mine = (i, words) => done?.(i, words); let alarm = 0; shut = mine; if (secs) { const bar = el('div', '', 'clock'); bar.append(Object.assign(el('i', ''), {style: `animation-duration:${secs}s`})); box.prepend(bar); alarm = setTimeout(() => close(-1), secs * 1000); } asked = clock; go.focus({preventScroll: true}); if (!quick) chime([392, 494, 587, 784], .14);
    if (paint) { const run = shut, draw = () => { if (shut !== run) return; onCanvas(scene, 960, 300, () => paint(performance.now() / 1000)); requestAnimationFrame(draw); }; draw(); }
  }

  // A full screen of your own, such as a mini game: node fills the screen, and onKey(e) gets every key. Gives back the function that closes it
  function board(node, onKey) {
    for (const k in keys) keys[k] = false; mouse.down = false; me.vx = me.vy = 0; phone?.close(); $('msg').replaceChildren(); msgUntil = 0; era.classList.remove('quick'); era.replaceChildren(node); era.hidden = false; era.scrollTop = 0; const mine = shut = () => {}; press = onKey; return () => { if (shut !== mine) return; shut = press = null; era.hidden = true; document.activeElement?.blur?.(); };
  }

  // ---------- Missions ----------
  const DAILY = []; let st = null, list = [], idle = 4, told = '', raced = -9, hourWas = 0, watch = {};
  const mission = () => L().cur && MISSIONS.get(L().cur.id), chapters = (path = L().path) => CHAPTERS.filter(c => !c.path || c.path === path).sort((a, b) => a.n - b.n), finished = id => L().done.includes(id), built = path => CHAPTERS.some(c => c.path === path);
  const chapter = () => { const all = chapters(); return all.find(c => c.missions.some(m => !finished(m.id))) || null; }, upNext = () => { if (L().cur) return null; const c = chapter(); return c?.missions.find(m => !finished(m.id)) || null; };
  const free = () => !race && !job && !torta?.talking() && !torta?.current() && !street?.talking() && !street?.busy() && !campus?.busy() && !cozy?.asleep?.() && !boss?.busy() && !football?.passing() && !stars() && !me.fishing && !me.swim && !air?.busy() && !talking();
  function start(id) { // from the person who gives it, from a text, or by itself
    const m = MISSIONS.get(id); if (!m || L().cur) return false; if (torta?.current()) { say('You are on a date', 'See it through first, or say goodnight.', 4); return false; } if (job) stopJob(); L().cur = {id, step: 0}; list = []; phone?.close(); run(); return true;
  }
  const label = m => typeof m.title === 'function' ? m.title(L()) : m.title;
  function run() { // begin the step you are on
    const cur = L().cur, m = mission(); if (!m) { L().cur = null; return; } if (!list.length) list = typeof m.steps === 'function' ? m.steps(L()) : m.steps; let s = list[cur.step]; if (typeof s === 'function') s = s(L()); if (!s && cur.step < list.length) return advance(); if (!s) return finish();
    const kind = Object.keys(STEPS).find(k => k in s); if (!kind) { console.error('No such step in', cur.id, s); return advance(); } st = {...s, kind, t: 0, calm: STEPS[kind].calm !== false && !s.time}; const mine = st, done = to => { if (st === mine) advance(to || mine.then); }; st.done = done; st.lose = why => { if (st === mine) fail(why); }; STEPS[kind].start?.(st, done, st.lose); if (st === mine && st.text) say(label(m), wordsOf(st), 6); title?.keep();
  }
  const wordsOf = s => typeof s.text === 'function' ? s.text(L()) : s.text || '';
  function drop() { if (st) STEPS[st.kind].stop?.(st); st = null; }
  function advance(to) { const cur = L().cur; if (!cur) return; drop(); const i = to ? list.findIndex(s => s?.label === to) : -1; cur.step = i >= 0 ? i : cur.step + 1; run(); }
  function finish() {
    const m = mission(), l = L(), c = CHAPTERS.find(c => c.missions.includes(m)); drop(); l.cur = null; list = []; if (!m.side) l.done.push(m.id); const got = []; const pay = typeof m.pay === 'function' ? m.pay(l) : m.pay; if (pay) { earn(pay, label(m)); got.push(`+${cash(pay)}`); } const words = gain(m.gain); if (words) got.push(words); idle = 7; told = ''; const more = m.after?.(l); if (typeof more === 'string' && more) got.push(more); chime([523, 659, 784, 1047]); say(`${m.side ? 'Done' : 'Mission complete'}: ${label(m)}`, [got.join(', '), m.next].filter(Boolean).join('. '), 7);
    if (c && c.missions.every(q => finished(q.id))) c.end?.(l); title?.keep();
  }
  function fail(why) { // you keep your place in the mission, and it costs you something
    const l = L(), m = mission(); if (!m) return; drop(); if (race?.foe.story) endRace(); lines = now = after = null; $('talk').hidden = true; l.cur.fail = why; const cost = gain(m.cost || {happiness: -3}); say(`${label(m)}: not this time`, `${why}. ${cost ? cost + '. ' : ''}Try again from the Career app, or talk to ${phoneName(m.giver)}.`, 8); title?.keep();
  }
  function hold() { const cur = L().cur; if (!cur) return; drop(); if (race?.foe.story) endRace(); cur.fail = 'On hold'; say(label(mission()), 'On hold. Pick it up again in the Career app whenever you like.', 5); }
  function retry() { const cur = L().cur; if (!cur) return; if (!free()) return say('Not right now', 'Finish what you are doing first.', 4); if (mission()?.side && mission().stale?.(L())) { L().cur = null; return say('Too late', 'That moment has passed.', 4); } cur.fail = ''; list = []; run(); }
  function giveUp() { const m = mission(); if (!m?.side) return; drop(); L().cur = null; list = []; const words = gain(m.skip); say(label(m), words ? `You let it go. ${words}.` : 'You let it go.', 5); }
  function greet(id) { // E next to somebody
    if (st?.meet === id) return talk(st.talk || [], st.done); const cur = L().cur, m = cur ? mission() : upNext(); if (cur?.fail && m.giver === id) return retry(); if (!cur && m && m.giver === id) { if (m.need && !m.need(L())) return talk(m.wait || [[id, 'Not yet. Come back later.']]); if (L().seen[id] == null || !CHATS[id]?.talk) return start(m.id); return talk([[id, CHATS[id].hey || 'You ready?'], ['pick', {t: label(m), note: 'Start this mission', then: () => start(m.id)}, {t: 'Something else', run: () => chat(id)}]]); }
    talk(chat(id));
  }
  function chat(id) { // what they say when there is no mission to talk about
    const c = CHATS[id], fresh = L().seen[id] !== L().day; met(id); if (fresh) love(id, 2); return c?.talk ? c.talk(L(), fresh) : [[id, 'Good to see you.']];
  }

  // ---------- Every frame ----------
  function look() { // things you did in the rest of the game that change you
    const l = L(), fit = (save.fit?.arms || 0) + (save.fit?.legs || 0), quiz = (save.school?.passed?.length || 0) + (schools?.passed?.length || 0), w = watch; if (w.fit != null && fit > w.fit) { gain({fitness: (fit - w.fit) * .25, discipline: (fit - w.fit) * .08, energy: -(fit - w.fit) * .5}); } if (w.quiz != null && quiz > w.quiz) say('Good student', gain({intelligence: 2 * (quiz - w.quiz), discipline: 1}), 3); w.fit = fit; w.quiz = quiz; l.flags.classes = quiz;
    if (w.shifts != null && total() > w.shifts) gain({energy: -4, discipline: .5}); w.shifts = total();
  }
  const total = () => Object.values(save.shifts || {}).reduce((a, b) => a + b, 0);
  function pass(dt) { // time
    const l = L(), gone = save.time - hourWas, leap = (gone + 24) % 24; if (leap > .4 && leap < 23.6) { gain({energy: leap * 10, happiness: 1}); } else if (dt) l.stats.energy = clamp(l.stats.energy - dt / 25 * 2.2, 0, TOP); if (gone < -.5) newDay(); hourWas = save.time;
    if (l.stats.energy < 8 && !l.flags.tired) { l.flags.tired = true; say('You are worn out', 'Eat something or get some sleep. You cannot train like this.', 5); } if (l.stats.energy > 25) l.flags.tired = false;
  }
  function tick(dt) {
    if (!on()) return; settle(dt); if (!dt || talking()) return; pass(dt); audit(); if ((watch.t = (watch.t || 0) - dt) < 0) { watch.t = .5; look(); } if (race) raced = clock; const cur = L().cur;
    if (cur) { if (cur.fail) return; if (!st) { if ((idle -= dt) < 0 || list.length) { if (free()) { list = []; run(); } } return; } st.t += dt; const mine = st; if (st.time && !(parked || me).flooded && st.t > st.time) return fail(st.late || 'Time ran out'); STEPS[st.kind].tick?.(mine, dt, mine.done, mine.lose); return; }
    if ((idle -= dt) > 0) return; idle = 1; const m = upNext(); if (m && told !== m.id && !phone?.ringing()) { told = m.id; if (m.auto) return free() ? start(m.id) : (told = ''); if (m.invite && l1(m)) text(m.giver, typeof m.invite === 'function' ? m.invite(L()) : m.invite); say('Next: ' + label(m), `${phoneName(m.giver)} is waiting ${placeOf(m.at).where || 'at ' + placeOf(m.at).name}. Follow the line, or use the Career app on your phone to go there.`, 7); return; }
    if (free()) luck();
  }
  const l1 = m => { const f = L().flags; if (f.invited === m.id) return false; f.invited = m.id; return true; }; // each invitation is sent once, even if you reload
  function luck() { // life happens, but only now and then
    const l = L(); if (!l.path || l.day < l.events.next || save.time < 8 || save.time > 21) return; const open = EVENTS.filter(e => (!e.if || e.if(l)) && l.day - (l.events.last[e.id] ?? -99) > (e.every || 30)); l.events.next = l.day + 2 + Math.floor(rand(2)); if (!open.length) return; let n = rand(open.reduce((a, e) => a + (e.odds || 1), 0)), e = open[0]; for (const q of open) if ((n -= q.odds || 1) < 0) { e = q; break; } happen(e);
  }
  function happen(e) { const l = L(); l.events.last[e.id] = l.day; if (e.run) return e.run(l); text(e.from, typeof e.words === 'function' ? e.words(l) : e.words, e.id); }

  // ---------- What the rest of the game asks for ----------
  const talking = () => !!lines || !!shut || ending, busy = () => on() && !!st, person3 = () => { const eye = inside || me, cur = L().cur, want = st ? st.meet : (cur ? mission() : upNext())?.giver; return around.filter(b => dist(b, eye) < (inside ? 64 : 70)).sort((a, b) => (b.life === want) - (a.life === want) || dist(a, eye) - dist(b, eye))[0]; }; // the one your mission needs comes first, or the one who has the next mission
  function action() { // E
    if (!on() || talking() || !me.foot || me.gun || me.swim || race || stars() || cozy?.busy() || campus?.busy() || boss?.busy() || street?.busy() || street?.talking() || torta?.talking() || football?.passing()) return null; const own = st && STEPS[st.kind].action?.(st, st.done, st.lose); if (own) return own; const b = person3(); if (b) return {label: 'Talk to ' + CAST[b.life].name, run: () => greet(b.life)}; for (const f of ACTS) { const a = f(L()); if (a) return a; } return null;
  }
  function goal() {
    if (!on() || job || race) return null; if (st) { const s = STEPS[st.kind]; return s.goal ? s.goal(st) : st.at ? goalAt(placeOf(st.at)) : null; } const cur = L().cur, m = cur ? cur.fail && mission() : upNext(); return m && !m.auto ? goalAt(placeOf(m.at)) : null;
  }
  const task = () => { if (!st) return ''; const s = STEPS[st.kind], t = s.task ? s.task(st) : wordsOf(st); return st.time ? `${t}, ${Math.max(0, Math.ceil(st.time - st.t))}s` : t; };
  function status() { // the corner of the screen
    const l = L(), top = `$${save.cash}, ${short()}`, cur = l.cur, m = cur ? mission() : upNext(); if (cur && m) return `${top}\n${label(m)}${cur.fail ? ', on hold' : task() ? `: ${task()}` : ''}`; if (m) return `${top}\nNext: ${label(m)}, talk to ${phoneName(m.giver)}`; return settings?.off() ? '' : top;
  }
  const mark = {x: 0, y: 0}; let point = null; function onScreen(x, y, h) { point ||= new view3d.kit.T.Vector3(); point.set(x, h, y).project(view3d.lens()); return point.z < 1 && Math.abs(point.x) < 1.1 && Math.abs(point.y) < 1.1 ? [(point.x + 1) * cv.clientWidth / 2, (1 - point.y) * cv.clientHeight / 2] : null; }
  function gem(x, y, s, color) { g.save(); g.translate(x, y); g.scale(s, s); P('#1c0b27', 0, -17, 13, 0, 0, 17, -13, 0); P(color, 0, -12, 9, 0, 0, 12, -9, 0); P('#ffffff80', 0, -12, 9, 0, 0, 0); g.restore(); }
  function draw() { // gold markers over the people and spots that matter, on top of the picture
    if (!on() || talking() || title?.shown() || !$('menu').hidden || !in3d() || phone?.shown() && innerWidth < 500 || football?.passing()) return; const bob = Math.sin(clock * 3) * 4, k = inside ? 1.45 : 1, cur = L().cur, m = cur ? mission() : upNext(), who = st ? st.meet : m?.giver;
    for (const b of around) { const d = dist(b, inside || me); if (d > 900) continue; const at = onScreen(b.x, b.y, 58 * k); if (!at) continue; const s = clamp(1.15 - d / 900, .5, 1); if (b.life === who) gem(at[0], at[1] - 12 * s + bob, s, '#ffc21f'); if (d < 320) { g.font = `700 ${Math.round(16 * s + 2)}px Barlow,sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#1c0b27'; g.fillStyle = '#fff'; const y = at[1] + (b.life === who ? 22 * s : 0); g.strokeText(CAST[b.life].name, at[0], y); g.fillText(CAST[b.life].name, at[0], y); } }
    const spots = st && STEPS[st.kind].marks?.(st); for (const p of spots || []) { const at = onScreen(p.x, p.y, p.h || 26); if (at) gem(at[0], at[1] + bob, p.s || .9, p.c || '#ffc21f'); }
  }

  // ---------- The end of a chapter. It uses the same screen as a finished story ----------
  let ending = false; function finale({count, name, words, paint, stay = 'Keep playing', done}) {
    ending = true; for (const k in keys) keys[k] = false; phone?.close(); $('msg').replaceChildren(); msgUntil = 0; $('endcount').textContent = count; $('endname').textContent = name; $('endtext').textContent = words; $('again').hidden = true; $('stay').textContent = stay; $('finale').hidden = false; $('stay').focus({preventScroll: true}); chime([392, 494, 587, 784, 988], .16); over = done;
    const mine = {}; painting = mine; const draw = () => { if (!ending || painting !== mine) return; onCanvas($('scene'), 960, 420, () => paint(performance.now() / 1000)); requestAnimationFrame(draw); }; draw();
  }
  let over = null, painting = null; const endIt = () => { if (!ending) return; ending = false; $('finale').hidden = true; document.activeElement?.blur?.(); const f = over; over = null; f?.(); }; $('stay').onclick = endIt;

  function key(e) {
    if (ending) { if (['Escape', 'Enter', 'Space', 'KeyE'].includes(e.code)) { e.preventDefault(); if (!e.repeat) endIt(); } return; } if (press) return press(e); if (shut) { const all = [...era.querySelectorAll('button:not(:disabled)')], pick = era.querySelector('.picks'), at = all.indexOf(document.activeElement), n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code), go = {ArrowDown: 1, KeyS: 1, ArrowRight: 1, KeyD: 1, ArrowUp: -1, KeyW: -1, ArrowLeft: -1, KeyA: -1}[e.code]; if (pick && n) { e.preventDefault(); if (!e.repeat) pick.children[n[1] - 1]?.click(); } else if (pick && go) { e.preventDefault(); all[at < 0 ? 0 : (at + go + all.length) % all.length]?.focus(); } else if (['Enter', 'Space', 'KeyE', ...(pick ? [] : ['Escape'])].includes(e.code)) { e.preventDefault(); if (!e.repeat) (at >= 0 ? all[at] : pick ? null : all[0])?.click(); } return; }
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (n) { e.preventDefault(); return choose(n[1] - 1); } if (now?.[0] !== 'pick') { if (['KeyE', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); if (!e.repeat) next(); } return; }
    const step = {ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1, ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1}[e.code]; if (!step) { if (['KeyE', 'Space'].includes(e.code)) { e.preventDefault(); if (!e.repeat && clock >= asked && $('picks').contains(document.activeElement)) document.activeElement.click(); } return; } e.preventDefault(); const all = [...$('picks').querySelectorAll('button:not(:disabled)')], i = all.indexOf(document.activeElement); all[i < 0 ? 0 : (i + step + all.length) % all.length]?.focus();
  }

  function fresh() { // a save was loaded. Everything that is not in the save starts clean
    st = lines = now = after = shut = press = over = null; ending = false; list = []; idle = 3; told = ''; tag = null; watch = {}; around = []; room = null; stood = new Set(); bodies.clear(); era.hidden = $('talk').hidden = $('finale').hidden = true; for (const f of LOADED) f(on()); if (!on()) return;
    save.life = merge(save.life); const cur = L().cur; if (cur && !MISSIONS.has(cur.id)) L().cur = null; purse = save.cash; hourWas = save.time;
  }
  const LOADED = [], begins = [], ACTS = []; // what chapters want to do when a save is loaded, and when a new story starts
  function travel(p) { p = placeOf(p); const at = outsideOf(p); if (indoors(p) && !me.foot && !me.boat && !inside && !race) { me.vx = me.vy = 0; footKey(); } /* you go through a door on foot, and the car waits outside */ phone?.close(); atlas.go({name: p.name, x: at.x, y: at.y, at: p.shop, ...(p.shop || !me.foot ? {} : {foot: {x: at.x + (p.door ? 0 : 40), y: at.y + (p.door ? 24 : 40)}})}); }

  const api = {
    // for the rest of the game
    on, talking, busy, panel: () => on() && !talking() && st && STEPS[st.kind].panel?.(st) || null, face, next, key, tick, draw, action, goal, status, task, fresh, choose, chat: talk, adult, minor, left, title: () => mission() ? label(mission()) : '', roam: () => !on() || !st || st.calm, waiting: () => on() && (!!L().cur?.fail || !L().cur && !!upNext()), done: () => false, beast: () => false, landed() {}, beaten() {}, posted() { if (on()) gain({charisma: .5, happiness: 1}); },
    ate(n = 8) { if (on()) gain({energy: n, happiness: .5}); }, owns: p => on() && p === PLACES[L().home]?.shop, won(name) { raced = clock; if (st?.kind === 'race' && name === st.foe.name) st.won = true; }, caught() { if (!on()) return; tag = ['Police fines', 'legal']; audit(); gain({reputation: -2, happiness: -6, discipline: -2, mom: -4}); if (st && !st.calm) fail('The police got you'); },
    cars: () => on() && st && STEPS[st.kind].cars?.(st) || [], folks: () => on() && !inside ? around : [], boxes: () => on() && st && STEPS[st.kind].boxes?.(st) || [], begin: () => { for (const f of begins) f(); }, tale: l => { const p = PATHS.get(l?.path); if (!p) return 'Story, just starting'; const all = CHAPTERS.filter(c => c.path === l.path).sort((a, b) => a.n - b.n), c = all.find(c => c.missions.some(m => !l.done.includes(m.id))) || all.at(-1); return `Story: ${p.name}${c ? `, chapter ${c.n}` : ''}`; },
    // for chapters
    path: (id, p) => { PATHS.set(id, {id, ...p}); }, chapter: c => { CHAPTERS.push(c); for (const m of c.missions) MISSIONS.set(m.id, m); }, side: m => { MISSIONS.set(m.id, {...m, side: true}); }, cast: o => Object.assign(CAST, o), place: (id, p) => { PLACES[id] = {id, ...p}; }, bill: b => BILLS.push(b), event: e => { EVENTS.push(e); if (e.picks) ASKS[e.id] = e; }, ask: (id, picks) => { ASKS[id] = {picks}; }, talkTo: (id, c) => { CHATS[id] = {...CHATS[id], ...c}; }, step: (kind, s) => { STEPS[kind] = s; }, daily: f => DAILY.push(f), loaded: f => LOADED.push(f), starts: f => begins.push(f), act: f => ACTS.push(f), board,
    // for chapters, steps and the phone apps
    L, gain, earn, deposit, AWARDS, awards: o => Object.assign(AWARDS, o), award, awarded, spend, funds, record: book, text, reply, card, finale, talk, start, fail, retry, hold, giveUp, skipTo, dayOf, dateOf, short, long, cash, worth, upcoming, payOwed, settleUp: () => { purse = save.cash; }, billState, fame, love, loveOf, met, near, inRoom, indoors, placeOf, goalAt, travel, free, mission, upNext, current: chapter, chapters, built, finished, label, phoneName, happen, whole,
    PATHS, CHAPTERS, MISSIONS, PLACES, BILLS, EVENTS, ASKS, CHATS, CAST, STATS, CATS, MONTHS, WEEK, BIRTHDAY, state: () => ({cur: L()?.cur, st, now, lines, around}), skip: ms => { idle = ms; }};
  return api;
})();

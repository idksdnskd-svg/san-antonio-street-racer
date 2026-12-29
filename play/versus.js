'use strict';
// Whole games against a friend, in football and basketball, and watching a friend play from the stands.
// Both pages run the very same game from the same seed. All that travels is what each of you presses, a few numbers 15 times a second, and a moment of a game only goes by
// once both pages know what both of you pressed in it. gridiron.js and basketball.js give the same result everywhere, so everything you see is the same too.
// Everything anybody presses in any game goes through a tape. A friend who watches gets that tape, and their page plays the whole game back from it, then keeps up live.
// Whatever arrives comes from someone else's page, so all of it is checked before use. Runs right after pro.js
versus = (() => {
  const {num, tint} = net, KINDS = ['football', 'hoops'], NAME = {football: 'football', hoops: 'basketball'}, STEP = 1 / 30, LEN = {football: [900, 450], hoops: [180, 90]}, PRIZE = 200, FLEX = [1, 9]; // FLEX: how many turns ahead your buttons are sent, at least and at most. A turn is 1/15 of a second
  const now = () => performance.now(), mate = id => net.all().find(m => m.id === id), whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, short = (v, n) => typeof v === 'string' ? v.replace(/[^\p{L}\p{N} .'’&@:,-]/gu, '').slice(0, n) : '', sportOf = f => f.court ? 'hoops' : 'football', fieldOf = key => football.fields.find(f => f.key === key);
  const box = Object.assign(document.createElement('p'), {id: 'versus', hidden: true}); document.body.append(box); const note = text => { if (box.textContent !== text) box.textContent = text; box.hidden = !text; };

  // ---------- The tape: [your side's turn, the other side's] for every turn. A side is 0 when nothing changed, or [x, y, buttons held, then what was pressed] ----------
  const WORDS = new Set(['press', 'release', 'pass', 'move', 'swipe', 'swap', 'pick', 'call', 'audible', 'snap', 'throwTo', 'dump', 'dodge', 'grab', 'defend', 'lunge', 'cross', 'spin', 'hesi', 'back', 'juke', 'stiff', 'hurdle', 'dive', 'blitz', 'run', 'deep', ...Object.keys(quarterback.plays)]);
  const side = v => { // one side of a turn, or undefined when it is not one
    if (v === 0) return 0; if (!Array.isArray(v) || v.length < 3 || v.length > 11 || !whole(v[0], -20, 20) || !whole(v[1], -20, 20) || !whole(v[2], 0, 3)) return undefined;
    for (const c of v.slice(3)) if (!Array.isArray(c) || !c.length || c.length > 4 || typeof c[0] !== 'string' || !c.every(q => q === null || typeof q === 'boolean' || Number.isFinite(q) && Math.abs(q) < 100 || typeof q === 'string' && WORDS.has(q))) return undefined; return v; };
  function press(g, t, [k, ...q]) { // one button, for one side
    const own = i => { const m = whole(i, 0, g.men.length - 1) ? g.men[i] : null; return m && m.team === t ? m : null; }; if (k === 'pass') { q[0] = own(q[0]); if (q[0] === g.sides[t]?.user) q[0] = null; q[1] = q[1] === true; }
    if (k === 'throwTo') { q[0] = own(q[0]); q[1] = num(q[1], 0, 1); } if (k === 'call' && g.huddle !== undefined) { const p = Object.hasOwn(quarterback.plays, q[0]) && quarterback.plays[q[0]]; if (!p || !p.kick && !p.routes && p.hole == null) return; q[0] = p; } if (k === 'release') q[0] = num(q[0], 0, 3); if (k === 'dodge') { if (!['juke', 'spin', 'stiff', 'hurdle', 'dive'].includes(q[0])) return; q[1] = num(q[1], -1, 1); }
    if (k === 'move') { if (!['cross', 'spin', 'hesi', 'back'].includes(q[0])) return; q[1] = q[1] === -1 ? -1 : 1; } if (k === 'defend' && !['blitz', 'run', 'deep'].includes(q[0])) return; g.order(t, k, ...q);
  }
  const every = g => g.versus ? 2 : 1; // steps in a turn. Alone, every step is one, so that nothing waits
  function apply(g, held, turn) { [0, 1].forEach(t => { const v = turn[t], s = g.sides[t]; if (v) held[t] = v; if (!s || !held[t]) return; const [x, y, f] = held[t]; s.pad = {x: x / 20, y: y / 20, sprint: !!(f & 1), stay: !!(f & 2)}; if (v) for (const c of v.slice(3)) press(g, t, c); }); }

  let taped = null, D = null, W = null; // the game you are playing, the friend you are playing it with, and the friend you are watching
  function tape(g, {seed, you, opt = {}, field, teams}) { // football.js calls this when you start playing anything
    const log = [], held = [0, 0], n = every(g), due = []; let sub = 0, now1 = [0, 0, 0], last = ''; const duel = g.versus && D?.stage === 2 ? D : null;
    const L = g.link = {log, live: !!duel, time: () => duel ? beat(duel) : 0, order: (k, ...q) => { if (due.length < 8) due.push([k, ...q.map(v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v === undefined ? null : v)]); }, pad: (x, y, f) => { now1 = [Math.round(clamp(x, -1, 1) * 20), Math.round(clamp(y, -1, 1) * 20), f]; },
      take: () => { const text = now1.join(); if (text === last && !due.length) return 0; last = text; return [...now1, ...due.splice(0)]; },
      ready: () => { if (g.over) return true; if (!sub) { let t; if (duel) { t = duel.next(); if (!t) return false; } else { t = [0, 0]; t[you] = L.take(); } apply(g, held, t); log.push(t); duel?.check(g, log.length); } sub = (sub + 1) % n; return true; },
      skip: () => { log.push('S'); return quarterback.rush(g, you); }};
    if (duel) duel.link = L; taped = opt.drill ? null : {id: `${Math.floor(Math.random() * 1e9)}`, g, L, info: {seed, you, field: field.key, teams: teams.map(t => [...t]), opt: Object.fromEntries(Object.entries(opt).filter(([k, v]) => k !== 'drill' && v !== undefined))}};
  }
  const playing = () => taped && football.game() === taped.g ? taped : null;

  // ---------- A game against a friend. D.stage: 0 you asked, 1 getting ready, 2 playing, 3 just finished ----------
  let bid = null, count = 0, turns = 0; const heard = new Set();
  function connect() { // both of you are ready: the two lines of turns, and what keeps them together
    const own = [], foe = []; let turn = 0, base = 0, delay = 3, slack = 9, theirs = 3, low = 0, calm = 0, sent = 0, stuck = 0, clockAt = now(), warp = 1, mark = null; const marks = new Map(), d = D;
    d.got = now(); d.next = () => { if (own.length <= turn || foe.length <= turn) return null; slack = Math.min(slack, foe.length - turn - 1); const t = [0, 0]; t[d.me] = own[turn]; t[1 - d.me] = foe[turn]; turn++; stuck = 0; return t; };
    d.check = (g, n) => { if (n % 45) return; let v = g.score[0] * 7 + g.score[1] * 131; for (const m of g.men) v = (v * 31 + Math.round(m.x * 100) * 3 + Math.round(m.y * 100)) % 1e9; mark = [n, v]; marks.set(n, v); if (marks.size > 40) marks.delete(marks.keys().next().value); };
    d.pack = () => ({k: 'in', id: d.id, b: base, l: own.slice(base, base + 60), a: foe.length, s: Math.max(0, Math.min(99, slack)), h: mark});
    d.read = v => { if (!Array.isArray(v.l) || !whole(v.b, 0, 1e6) || !whole(v.a, 0, 1e6)) return; d.got = now(); for (let i = 0; i < Math.min(60, v.l.length); i++) if (v.b + i === foe.length) { const q = side(v.l[i]); if (q === undefined) return; foe.push(q); } base = Math.max(base, Math.min(v.a, own.length)); theirs = num(v.s, 0, 99); if (Array.isArray(v.h) && marks.has(v.h[0]) && marks.get(v.h[0]) !== v.h[1]) d.split = true; };
    d.pump = () => { // once a frame: put what you press on the line, a little ahead of the game, and send it
      const t = now(); if (d.link) while (own.length < turn + delay + 1) { own.push(d.link.take()); d.fresh = true; } if (t > low) { low = t + 1000; if (theirs < 1 && delay < FLEX[1]) { delay++; calm = 0; } else if (theirs > 1 && ++calm > 5 && delay > FLEX[0]) { delay--; calm = 0; } warp = slack < theirs - 1 ? .96 : slack > theirs + 1 ? 1.03 : 1; slack = Math.max(0, foe.length - turn); } // theirs: how many of your turns they had waiting. Whoever is ahead slows down a touch
      if (d.fresh && t - sent > 40 || t - sent > 200) { sent = t; d.fresh = false; const m = mate(d.foe); if (m) net.send(m, d.pack()); } if (!net.fast() || t - d.got > 900) net.hurry(); };
    d.beat = () => { const t = now(), dt = Math.min(.1, (t - clockAt) / 1000) * warp; clockAt = t; return dt; }; d.stuck = () => d.link && foe.length <= turn ? stuck ||= now() : stuck = 0; d.buffer = () => ({turn, delay, slack, theirs, own: own.length, foe: foe.length}); // what the tests look at
  }
  const beat = d => d.beat();
  const row = () => [D.id, KINDS.indexOf(D.k), D.foe, D.stage, D.team, D.ready ? 1 : 0, D.len, D.season ? 1 : 0, Math.round(D.r), D.aim, D.seed || 0, D.field || '', D.quit ? 1 : 0];
  const other = () => { const m = mate(D.foe); return m?.vs?.id === D.id ? m.vs : null; }, league = k => pro.teams(k), byId = (k, id) => league(k).find(t => t.id === id) || league(k)[0];
  const say2 = (a, b, s) => say(a, b, s), busy = () => pro.free(), mine = k => pro.season2(k), openTeam = k => mine(k)?.team || league(k).find(t => t.at)?.id;
  const other1 = (k, id) => { const t = openTeam(k); return t !== id ? t : league(k).find(q => q.at && q.id !== id)?.id || t; }; // not the team your friend has
  function invite(k, m, more) { // more: {season, q, done} from pro.js
    const no = busy(); if (no) return say2('Not right now', no, 4); if ((m.version || 0) < 4) return say2(`${m.name} has an older version`, 'They have to reload the game first. Their save is kept.', 5); if (!free(m)) return say2(`${m.name} is in a game`, 'You can watch it from the players list, and ask again afterward.', 5);
    const s = more && mine(k); D = {id: `${net.id().slice(0, 10)}-${Date.now().toString(36)}-${++count}`, k, foe: m.id, name: m.name, host: true, me: 0, stage: 0, team: s ? s.team : openTeam(k), ready: false, len: 0, season: !!more, more, r: s ? s.r : 70, aim: s ? s.aim : .8, since: now()}; net.hurry(); say2(more ? more.q.title : `A ${NAME[k]} game`, `Waiting for ${m.name} to answer.`, 6); chime([523, 659]);
  }
  function accept() { const b = bid, m = b && mate(b.from), v = m?.vs; bid = null; if (!v || v.id !== b.id || v.stage) return say2('Too late', 'That invitation is over.', 4); const no = busy(); if (no) return say2('Not right now', no, 4); const s = v.season && mine(v.k); D = {id: v.id, k: v.k, foe: m.id, name: m.name, host: false, me: 1, stage: 1, team: s ? s.team : other1(v.k, v.team), ready: false, len: v.len, season: v.season, r: s ? s.r : 70, aim: s ? s.aim : .8, since: now()}; net.hurry(); chime([523, 784]); lobby(); }
  let shown = ''; const title1 = () => D.season ? `${NAME[D.k] === 'football' ? 'Football' : 'Basketball'} season game` : `${NAME[D.k] === 'football' ? 'Football' : 'Basketball'} against ${D.name}`;
  function lobby() { // both of you pick a team and say that you are ready
    const v = other(), t = byId(D.k, D.team), u = v && byId(D.k, v.team), list = league(D.k), f = where(D.host ? t : u, D.host ? u : t), words = v?.ready ? `${D.name} is ready` : `Waiting for ${D.name} to ready up`; shown = JSON.stringify([D.team, D.ready, D.len, v?.team, v?.ready, v?.len]);
    openMenu(title1(), `${f ? f.name + '. ' : ''}The game starts when you are both ready.`, [{disc: D.ready ? '#2fe06f' : '#ffd23f', name: D.ready ? 'You are ready' : 'Ready up', info: words, button: D.ready ? 'Wait' : 'Ready', run: () => { D.ready = !D.ready; net.hurry(); lobby(); }},
      {disc: t.look[1], name: `You: ${pro.full(t)}`, info: D.season ? 'The team you are signed to' : 'Pick any team in the league', button: 'Change', off: D.season || D.ready, run: () => { D.team = list[(list.indexOf(t) + 1) % list.length].id; net.hurry(); lobby(); }}, {disc: u?.look[1] || '#8a8d92', name: `${D.name}: ${u ? pro.full(u) : 'choosing'}`, info: words, button: v?.ready ? 'Ready' : 'Not yet', off: true, run: () => {}},
      ...(D.host ? [{disc: '#8a8d92', name: D.len ? 'Quick game' : 'Full game', info: `Four quarters. About ${D.k === 'football' ? D.len ? '12' : '25' : D.len ? '6' : '11'} minutes`, button: 'Change', off: D.ready, run: () => { D.len = 1 - D.len; net.hurry(); lobby(); }}] : [{disc: '#8a8d92', name: v?.len ? 'Quick game' : 'Full game', info: `${D.name} picks how long it is`, button: 'OK', off: true, run: () => {}}]), {disc: '#d81e6a', name: 'Not now', info: 'Call it off', button: 'Leave', run: () => { closeMenu(); cancel(); }}]);
  }
  const inLobby = () => !$('menu').hidden && $('mt').textContent === title1();
  function cancel(why) { if (!D) return; const d = D; D = null; note(''); if (inside || !$('menu').hidden) { if (d.stage === 1 && !$('menu').hidden) closeMenu(); } net.hurry(); if (why) say2('No game this time', why, 4); }
  const where = (a, b) => { const f = a?.at?.key || b?.at?.key; return f && fieldOf(f); }, bright = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, close = (a, b) => { const p = bright(a), q = bright(b); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 130; };
  function kits(k, a, b) { // the visitors change into white when the two shirts look alike
    const A = [...a.look], B = [...b.look]; if (close(A[1], B[1])) { const own = B[1]; B[1] = close(A[1], '#f3f1ec') ? '#23252b' : '#f3f1ec'; B[2] = k === 'hoops' ? close(own, B[1]) ? '#c8202e' : own : B[2]; } if (A[0] === B[0]) B[0] += ' B'; return [A, B]; }
  function begin() { // from here on nothing may be decided by one page alone
    const v = other(), {k, me: i} = D, hostTeam = byId(k, i ? v.team : D.team), awayTeam = byId(k, i ? D.team : v.team), f = i ? fieldOf(v.field) : where(hostTeam, awayTeam) || fieldOf(k === 'hoops' ? 'sight9' : 'sight2'); if (!f || !!f.court !== (k === 'hoops')) return cancel('That field is not in your version of the game.'); if (!i) { D.seed = 1 + Math.floor(Math.random() * 1e9); D.field = f.key; } else D.seed = v.seed; const len = i ? v.len : D.len, r = [D.r, v.r], aim = [D.aim, v.aim]; if (i) { r.reverse(); aim.reverse(); }
    D.stage = 2; D.foeTeam = v.team; D.since = now(); connect(); net.hurry(); closeMenu(); const d = D, opt = {versus: true, quarter: LEN[k][len], ...(k === 'hoops' ? {skills: r, ...(D.season ? {lock: 0} : {})} : {aims: aim})}, teams = kits(k, hostTeam, awayTeam);
    if (!pro.travel(f, () => D === d && football.stage({court: k === 'hoops', teams, you: i, seed: d.seed, opt, done: r => finished(d, r)}))) return over('left');
  }
  function finished(d, r) { if (D !== d) return; if (r.over) return over('done', r); over(d.why || 'left', r); }
  function over(why, r) { // done: played to the end. left: you left. gone: they left. lost: the connection dropped. split: the two pages did not agree
    const d = D; if (!d || d.stage === 3) return; d.stage = 3; d.quit = why === 'left'; d.end = now() + 9000; d.why = why; note(''); net.hurry(); const g = taped?.g, sc = r?.score || (g?.versus ? [g.score[d.me], g.score[1 - d.me]] : [0, 0]), v = {over: why === 'done', score: sc, stats: r?.stats || {}, won: why === 'done' ? sc[0] > sc[1] : why === 'gone', forfeit: why === 'left' || why === 'gone'};
    const count1 = why === 'done' || why === 'left' || why === 'gone', text = `${sc[0]} to ${sc[1]}`; if (count1 && d.season) { if (d.more) d.more.done(v); else pro.guest(d.k, d.foeTeam, v); if (why !== 'done') say2(why === 'gone' ? `${d.name} left` : 'You left the game', why === 'gone' ? 'The win is yours.' : 'It goes down as a loss.', 5); return; }
    if (why === 'done') { if (v.won) { save.cash += PRIZE; chime([523, 659, 784, 1047]); } else chime([392, 330]); say2(sc[0] === sc[1] ? `A tie with ${d.name}` : v.won ? `You beat ${d.name}! +$${PRIZE}` : `${d.name} won`, `${text}. ${(d.k === 'hoops' ? hoops : quarterback).line()}`, 9); setTimeout(() => { if (D === d && $('menu').hidden && mate(d.foe)) again(d); }, 4500); return; }
    if (why === 'gone') { save.cash += PRIZE; say2(`${d.name} left the game`, `The win and $${PRIZE} are yours.`, 6); } else if (why === 'lost') say2(`${d.name} lost the connection`, `The game stops at ${text}, and it does not count.`, 7); else if (why === 'split') say2('The game got out of step', 'Your screens stopped matching, so it does not count. Start another one any time.', 8); else say2('You left the game', `${d.name} gets the win.`, 5);
  }
  const again = d => openMenu('Final', `You and ${d.name}`, [{disc: '#2fe06f', name: 'Play again', info: 'Same friend, any teams', button: 'Invite', run: () => { closeMenu(); const m = mate(d.foe); D = null; if (m) invite(d.k, m); }}, {disc: '#54405c', name: 'Done', info: 'Back to the city', button: 'Close', run: closeMenu}]);
  function duel(t) { // once a frame
    for (const m of net.all()) { const v = m.vs; if (!v || v.stage || v.to !== net.id() || heard.has(v.id) || net.muted(m)) continue; heard.add(v.id); if (D && D.stage < 3 || !pro.on() || playing()) continue; const mineToo = v.season && !mine(v.k); if (mineToo) continue; bid = {from: m.id, id: v.id, until: t + 32000}; say2(v.season ? `${m.name} meets your team` : `${m.name} wants to play you`, `${v.season ? `A ${NAME[v.k]} season game` : `A full ${NAME[v.k]} game`}. ${busy() ? 'Finish what you are doing, then press E.' : 'Press E to get ready.'}`, 10); chime([659, 880, 659]); }
    if (bid && (t > bid.until || mate(bid.from)?.vs?.id !== bid.id)) bid = null; if (!D) return; const v = other(), m = mate(D.foe);
    if (D.stage === 0) { if (v && v.stage === 1) { D.stage = 1; net.hurry(); chime([523, 784]); lobby(); } else if (t - D.since > 35000 || !m) cancel(`${D.name} did not answer.`); return; }
    if (D.stage === 1) { if (v) D.seen = t; if (!m || t - (D.seen || D.since) > 5000) return cancel(`${D.name} is not ready to play.`); if (v?.stage === 2 && !D.host || D.host && D.ready && v?.ready && v.stage === 1) return begin(); if (!inLobby()) { if (!D.ready) return cancel(); note(`Ready. Waiting for ${D.name}`); } else note(''); if (inLobby() && v && JSON.stringify([D.team, D.ready, D.len, v.team, v.ready, v.len]) !== shown) lobby(); return; }
    if (D.stage === 3) { if (t < D.end) D.pump?.(); else if (!inside || $('menu').hidden || $('mt').textContent !== 'Final') D = null; return; }
    D.pump(); if (D.split) return stop('split'); if (v?.quit) return stop('gone'); if (!D.link && t - D.since > 30000) return over('left'); if (D.link && football.game()?.link !== D.link) return over('left'); const g = football.game(), wait = !g?.over && D.stuck(), long = wait ? t - wait : 0; if (long > (m ? 45000 : 6000)) return stop('lost'); note(long > 700 ? `Waiting for ${D.name}` : '');
  }
  function stop(why) { D.why = why; const d = D; if (football.game()?.link === d.link && d.link) football.stopPassing(); if (D === d && d.stage === 2) over(why); }

  // ---------- Watching. The one who plays sends the tape, and the one who watches asks for what they are missing ----------
  const fans = new Map(); // who watches you: how much of the tape they have been sent
  const squeeze = l => { const out = []; for (const t of l) { if (t === 'S') out.push('S'); else if (!t[0] && !t[1]) { if (typeof out.at(-1) === 'number') out[out.length - 1]++; else out.push(1); } else out.push(t); } return out; };
  function feed(t) {
    const P = playing(); if (!P) { fans.clear(); return; } for (const [id, f] of fans) { const m = mate(id); if (!m || t - f.heard > 9000) { fans.delete(id); continue; } if (t < f.next) continue; f.next = t + 90; if (f.sent >= P.L.log.length) continue; let n = Math.min(P.L.log.length - f.sent, 700), l; do { l = squeeze(P.L.log.slice(f.sent, f.sent + n)); if (JSON.stringify(l).length < 3300) break; n = Math.ceil(n * .6); } while (n > 1); net.send(m, {k: 'tape', id: P.id, b: f.sent, l}); f.sent += n; f.moved = t; }
  }
  function asked(m, v) { // a friend wants to see your game, or says how much they have
    const P = playing(); if (!P || v.id !== P.id) return net.send(m, {k: 'none', id: short(v.id, 20)}); const t = now(); let f = fans.get(m.id); if (!f) { if (fans.size > 7) return; fans.set(m.id, f = {sent: 0, next: 0, moved: t}); net.news(`${m.name} is watching you play`); } f.heard = t; if (v.n === -1) { f.sent = 0; return net.send(m, {k: 'game', id: P.id, ...P.info}); } if (whole(v.n, 0, 1e6) && v.n < f.sent && t - f.moved > 1200) f.sent = v.n; }
  function clean(v) { // the start of a friend's game, checked
    const f = fieldOf(v.field); if (!f || !whole(v.seed, 1, 2e9) || !(v.you === 0 || v.you === 1) || !Array.isArray(v.teams) || v.teams.length !== 2) return null; const o = v.opt && typeof v.opt === 'object' ? v.opt : {}, opt = {}, two = a => Array.isArray(a) && a.length === 2 && a.every(n => Number.isFinite(n) && n >= 0 && n < 101) ? [...a] : undefined;
    for (const [k, lo, hi] of [['quarter', 30, 1800], ['edge', .5, 2], ['help', .5, 2], ['skill', 0, 100], ['burn', 0, 5], ['aim', 0, 5], ['last', 1, 4], ['lock', 0, 4]]) if (Number.isFinite(o[k])) opt[k] = num(o[k], lo, hi); for (const k of ['versus', 'loud']) if (o[k] === true) opt[k] = true; for (const k of ['skills', 'aims']) if (two(o[k])) opt[k] = two(o[k]);
    if (o.start && typeof o.start === 'object') { const s = o.start; opt.start = {}; for (const [k, lo, hi] of [['quarter', 1, 4], ['clock', 1, 1800], ['spot', 1, 99]]) if (Number.isFinite(s[k])) opt.start[k] = num(s[k], lo, hi); if (two(s.score)) opt.start.score = two(s.score); }
    return {f, seed: v.seed, you: v.you, opt, teams: v.teams.map((t, i) => { t = Array.isArray(t) ? t : []; const l = [short(t[0], 24) || 'Team', tint(t[1], i ? '#f3f1ec' : '#1f4fa3'), tint(t[2], '#c9d1d8')]; if (!f.court) l.push(tint(t[3], l[2])); return l; })};
  }
  const watchable = m => net.fast() && (m.version || 0) >= 4 && !!m.game && D?.foe !== m.id;
  function watch(m) { if (!watchable(m)) return say2('Nothing to watch', `${m.name} is not in a game right now.`, 4); const no = busy(); if (no) return say2('Not right now', no, 4); W = {from: m.id, name: m.name, id: m.game.id, log: [], at: 0, since: now(), ask: 0}; say2(`Going to watch ${m.name}`, `${m.game.title}.`, 4); }
  function arrive(v) { // the game itself is here: go to the stands
    const c = clean(v), w = W; if (!c) { W = null; return say2('That game did not open', 'Your version of the game may be older than theirs.', 5); } w.c = c; const g = c.f.sim.create(c.seed, c.teams.map(t => t[0]), c.you, c.opt), held = [0, 0], n = every(g); let sub = 0, late = 0, at = now(); g.you = -1; if (g.user !== undefined && c.f.court) g.star = true;
    const step = () => { // false when the tape has nothing more yet
      if (!sub && !g.over) { while (w.log[w.at] === 'S') { w.at++; quarterback.rush(g, c.you); } if (w.at >= w.log.length) return false; apply(g, held, w.log[w.at++]); } sub = (sub + 1) % n; g.step(); return true; };
    g.link = {live: true, time: () => { const t = now(), dt = Math.min(.1, (t - at) / 1000); at = t; return dt; }, play: dt => {
      const back = (w.log.length - w.at) * n * STEP; if (back > 5) { note(`Catching up with ${w.name}`); const until = now() + 14; while (now() < until && (w.log.length - w.at) * n * STEP > .6) if (!step()) break; late = 0; w.dry = 0; return; } if (w.dry && back < .5 && now() - w.dry < 2500 && !g.over) return; w.dry = 0; late += dt * (back > 1.2 ? 1.06 : back < .2 ? .95 : 1);
      while (late >= STEP) { if (!step()) { late = 0; w.dry ||= now(); break; } late -= STEP; } const lag = now() - (w.heard || 0); note(!g.over && w.dry && lag > 2500 ? `Waiting for ${w.name}` : ''); }};
    if (!pro.travel(c.f, () => W === w && football.spectate({teams: c.teams, sim: g, done: r => { if (W === w) { W = null; note(''); say2(r.over ? 'Final' : 'You stopped watching', r.over ? `${g.title()}.` : `${w.name} is still playing.`, 5); } }}))) { W = null; } w.g = g;
  }
  function watching(t) {
    const w = W; if (!w) return; const m = mate(w.from); if (t > w.ask) { w.ask = t + (w.c ? 500 : 1500); if (m) net.send(m, {k: 'watch', id: w.id, n: w.c ? w.log.length : -1}); } if (!w.c && t - w.since > 9000) { W = null; return say2('That did not connect', `Try to watch ${w.name} again in a moment.`, 5); }
    if (w.done && w.at >= w.log.length && !w.g?.over || !m && t - (w.heard || t) > 8000) { W = null; note(''); if (football.game()?.link === w.g?.link && w.g) football.stopPassing(); say2('The game is over', `${w.name} stopped playing.`, 5); } else if (w.g && w.c && t - w.since > 20000 && football.game() !== w.g) { W = null; note(''); }
  }
  net.direct.add((m, v) => { if (!v || typeof v !== 'object') return; if (v.k === 'in') { if (D?.read && m.id === D.foe && v.id === D.id) D.read(v); return; } if (v.k === 'watch') return asked(m, v); if (!W || m.id !== W.from || v.id !== W.id) return; if (v.k === 'game' && !W.c) { W.heard = now(); return arrive(v); } if (v.k === 'none') { W.done = true; return; }
    if (v.k === 'tape' && Array.isArray(v.l) && whole(v.b, 0, 1e6)) { W.heard = now(); let i = v.b; if (i > W.log.length) return; for (const q of v.l.slice(0, 900)) { const n = whole(q, 1, 900) ? q : 1, t = typeof q === 'number' ? [0, 0] : q === 'S' ? 'S' : Array.isArray(q) && q.length === 2 && side(q[0]) !== undefined && side(q[1]) !== undefined ? q : null; if (!t) return; for (let j = 0; j < n; j++, i++) if (i === W.log.length && i < 1e5) W.log.push(t); } } });

  // ---------- What everybody in the room hears: the game you are in, and the friend you are playing or asking ----------
  function write() { const o = {}, P = playing(); if (P) o.g = [P.id, P.info.field, P.g.title().slice(0, 60)]; if (D) { o.m = row(); if (D.stage > 1 && D.pack && (!net.fast() || now() - D.got > 900)) o.i = D.pack(); } return P || D ? o : undefined; }
  function read(m, v) {
    v = v && typeof v === 'object' ? v : {}; const a = Array.isArray(v.m) ? v.m : null, g = Array.isArray(v.g) ? v.g : null, was = m.game, f = g && fieldOf(g[1]); m.game = f && typeof g[0] === 'string' && g[0].length < 21 ? {id: g[0], k: sportOf(f), at: f.name, title: short(g[2], 60)} : null;
    if (m.game && was !== undefined && was?.id !== m.game.id && !net.quiet(m) && D?.foe !== m.id) net.news(`${m.name} started a ${NAME[m.game.k]} game. Watch it from the players list`);
    m.vs = a && typeof a[0] === 'string' && a[0].length < 41 && KINDS[a[1]] ? {id: a[0], k: KINDS[a[1]], to: typeof a[2] === 'string' ? a[2].slice(0, 64) : '', stage: Math.floor(num(a[3], 0, 3)), team: short(a[4], 20), ready: a[5] === 1, len: a[6] === 1 ? 1 : 0, season: a[7] === 1, r: num(a[8], 0, 100, 70), aim: num(a[9], .3, 2, .8), seed: Math.floor(num(a[10], 0, 2e9)), field: typeof a[11] === 'string' ? a[11] : '', quit: a[12] === 1} : null;
    if (v.i && D?.read && m.id === D.foe && v.i.id === D.id) D.read(v.i);
  }
  net.channel('vs', {write, read});

  // ---------- Menus ----------
  const free = m => (m.version || 0) >= 4 && !m.game && !(m.vs && m.vs.stage), about = m => m.game ? `Playing ${NAME[m.game.k]}: ${m.game.title}` : '';
  function choose(m) { const live = mate(m.id); if (!live) return; openMenu(`Play ${m.name}`, `Pick your teams, ready up and play all four quarters. The winner gets $${PRIZE}.`, [{disc: '#8f1f2a', name: 'Football', info: 'Quarterback on offense, and a defender of your choice when they have the ball', button: 'Invite', run: () => { closeMenu(); invite('football', live); }}, {disc: '#e07b2a', name: 'Basketball', info: 'Your whole team against theirs', button: 'Invite', run: () => { closeMenu(); invite('hoops', live); }}, ...(watchable(live) ? [watchRow(live)] : [])]); }
  const watchRow = m => ({disc: '#4fa3ff', name: `Watch ${m.name}`, info: `${m.game.title}. At ${m.game.at}`, button: 'Watch', run: () => { closeMenu(); watch(m); }});
  function rows(k, only) { // for the menu on the X button at every field and arena
    if (!net.on()) return []; const all = net.all().filter(m => m.vs !== undefined), can = all.filter(free); return [...(only || !can.length || !pro.on() ? [] : [{disc: '#2fe06f', name: 'Play a friend', info: can.length === 1 ? `A whole game against ${can[0].name}` : 'A whole game against somebody in your room', button: 'Pick', run: () => { closeMenu(); setTimeout(() => can.length === 1 ? invite(k, can[0]) : openMenu('Play a friend', 'Who do you want to play?', can.map(m => ({disc: m.color, name: m.name, info: 'Not in a game', button: 'Invite', run: () => { closeMenu(); invite(k, m); }})))); }}]), ...all.filter(m => watchable(m) && m.game.k === k).slice(0, 4).map(watchRow)]; }
  const action = () => { const m = bid && !busy() && mate(bid.from); return m ? {label: `Play ${m.name}`, run: accept} : null; };
  function tick() { const t = now(); if (!net.on()) { if (D?.stage === 2) stop('lost'); if (W) { W = null; note(''); if (football.game()?.link && !football.passing()) football.stopPassing(); } if (D) { D = null; note(''); } bid = null; return; } duel(t); feed(t); watching(t); }
  const unwatch = () => { if (football.game()?.link && !football.passing()) football.stopPassing(); }; // before you go anywhere else to play
  return {unwatch, tape, tick, action, choose, invite, season: (k, m, more) => invite(k, m, more), rows, watch, watchable, about, free, state: () => D, seen: () => W, playing, fans: () => fans.size};
})();

'use strict';
// Competing with friends: shot put, discus and the track races at East Central High School, hurdles and the long jump at the pro track, for a little prize money.
// One player opens an event and their friends join it. campus.js still plays the sport itself. This file decides who is in, whose turn it is and who won.
// There is no referee: everyone sends their own marks, and because every page has the same marks, every page works out the same turns and the same winner
compete = (() => {
  const EVENTS = {shot: ['shot', 'Shot put', 'Three throws each, taking turns. The farthest one wins'], disc: ['disc', 'Discus', 'Three throws each, taking turns. The farthest one wins'], run100: ['run', '100 m dash', 'One straight, flat out'], run400: ['run', '400 m lap', 'Once around the stadium'], run800: ['run', '800 m run', 'Two laps'], run110: ['run', '110 m hurdles', 'Ten hurdles, one button'], jump: ['jump', 'Long jump', 'Three jumps each, taking turns. The farthest one wins']};
  const MOST = 6, THROWS = 3, LANES = [2, 3, 1, 4, 0, 5], NTH = ['1st', '2nd', '3rd', '4th', '5th', '6th'], {num} = net, prize = n => 100 + Math.max(0, n - 2) * 25, SPOT = {run100: 'Track', run400: 'Track', run800: 'Track', run110: 'Pro track', shot: 'Shot put', disc: 'Discus', jump: 'Long jump'}, spotOf = key => [...campus.spots, ...campus.proSpots].find(q => q.name === SPOT[key]);
  const LIMIT = 15000, GONE = 35000, LATE = 15000, LOST = 24000, AWAY = 8000; // how long you have to throw, when the others stop waiting for a silent page, how long a race goes on after its first finisher, and how long you may pause in one
  let my = null, invite = null, count = 0, before = performance.now(); const seen = new Set(), askedAt = new Map();
  const kindOf = key => EVENTS[key][0], nameOf = key => EVENTS[key][1], race1 = () => kindOf(my.key) === 'run', state = () => campus.state(), mate = id => net.all().find(m => m.id === id), inMine = m => !!my && m?.meet?.i === my.id, who = id => id === net.id() ? 'You' : my?.names[id] || 'Someone';
  const others = () => net.on() ? net.all() : [], open = (key, m) => { const w = m.meet; return !!w && w.h && !w.s && w.p.length < MOST && (!key || w.e === key) && (!w.v.length || w.v.includes(net.id())) && !net.muted(m); };

  // ---------- What travels: which event you are in, who is in it, and your own marks ----------
  function write() {
    if (!my) return undefined; const s = state(); if (my.stage !== 'lobby' && race1()) my.row = [Math.round(clamp((s?.pos || 0) - (s?.from || 0), 0, 1e5)), my.row[1] || 0];
    return {i: my.id, e: my.key, s: my.stage === 'lobby' ? 0 : 1, h: my.host ? 1 : 0, p: my.order, v: my.only, r: my.row};
  }
  const ids = v => (Array.isArray(v) ? v : []).filter(k => typeof k === 'string' && k.length < 65).slice(0, MOST);
  function read(m, v) {
    if (!v || typeof v !== 'object' || typeof v.i !== 'string' || v.i.length > 40 || typeof v.e !== 'string' || !Object.hasOwn(EVENTS, v.e)) { m.meet = null; return; }
    const run = kindOf(v.e) === 'run', r = Array.isArray(v.r) ? v.r : []; m.meet = {i: v.i, e: v.e, s: v.s === 1 ? 1 : 0, h: v.h === 1, p: ids(v.p), v: ids(v.v), at: performance.now(), r: run ? [num(r[0], 0, 1e5), num(r[1], -1, 1e6)] : r.slice(0, THROWS).map(q => num(q, 0, 300))};
  }
  net.channel('mt', {write, read});

  // ---------- Getting in and out ----------
  function why() { // what stops you from joining right now
    const s = state(); return atlas.why() || (inside || me.boat || me.swim || me.fishing || me.hidden || boss?.busy() || football?.busy() || towns?.running() || street?.busy() || runover?.busy() || cozy?.busy() || torta?.talking() || s && !(my && (my.stage === 'over' || my.stage === 'lobby' && my.order.length < 2)) ? 'Finish what you are doing first.' : '');
  }
  function enter(key, more) { // to the ring or the start line, wherever you are now
    const kind = kindOf(key), q = spotOf(key); closeMenu(); phone?.close(); invite = null;
    if (!me.foot || dist(me, q) > 1500) { if (!me.foot) { me.vx = me.vy = 0; footKey(); if (!me.foot) return false; } atlas.go({name: q.name, x: q.x, y: q.y, foot: {x: q.x, y: q.y}}); }
    my = {key, stage: 'lobby', order: [net.id()], names: {}, rows: {}, out: new Set(), row: [], since: performance.now(), idle: 0, ...more}; campus.begin(kind, {key: kind === 'run' ? key : undefined, meet: true, lane: LANES[0]}); if (!state()) { my = null; return false; } net.hurry(); return true;
  }
  function host(key, only = []) {
    const no = why(); if (no) return say('Not right now', no, 4); if (!others().length) return say('Nobody else is here', 'Friends have to be in the same multiplayer room.', 4);
    if (enter(key, {id: `${net.id().slice(0, 12)}-${Date.now().toString(36)}-${++count}`, host: true, hostId: net.id(), only})) { say(nameOf(key), only.length === 1 ? `${mate(only[0])?.name || 'Your friend'} was invited.` : 'Everyone in your room was invited.', 4); chime([523, 659]); }
  }
  function join(m) {
    const w = m?.meet; if (!w || !open('', m)) { invite = null; return say('Too late', 'That one already started or was called off.', 4); } const no = why(); if (no) return say('Not right now', no, 4);
    if (enter(w.e, {id: w.i, host: false, hostId: m.id, only: []})) { say(`You joined ${m.name}`, `${nameOf(w.e)}. The winner gets the prize money.`, 4); chime([523, 659]); }
  }
  function left() { my = null; net?.hurry(); } // campus.js calls this when you step out, for whatever reason
  function drop(title1, text) { my = null; campus.reset(); net.hurry(); say(title1, text, 5); }

  // ---------- The menus ----------
  const choose = (kind, m) => openMenu(m ? `Compete with ${m.name}` : nameOf(kind), m ? 'You both go straight there.' : `${kind === 'jump' ? 'Jump' : 'Throw'} by yourself, or see who goes the farthest.`, m ? Object.keys(EVENTS).map(key => ({disc: '#f2b51d', name: nameOf(key), info: `${EVENTS[key][2]}. The winner gets $${prize(2)}`, button: 'Invite', run: () => { closeMenu(); host(key, [m.id]); }}))
    : [{disc: '#f2b51d', name: 'Compete with friends', info: `${EVENTS[kind][2]}. The winner gets $${prize(2)}, and more with more players`, button: 'Invite', run: () => { closeMenu(); host(kind); }}, {disc: '#fff', name: 'On your own', info: 'Three tries for medals and records', button: 'Start', run: () => campus.begin(kind)}]);
  function at(q) { // standing at a sport: join the friend who opened it, or open it yourself
    const key = Object.keys(SPOT).find(k => SPOT[k] === q.name), kind = key && kindOf(key); if (!kind || !others().length) return null; const m = others().find(m => open('', m) && SPOT[m.meet.e] === q.name); if (m) return {label: `Join ${m.name}`, run: () => join(m)}; return kind === 'run' ? null : {label: q.label, run: () => choose(kind)};
  }
  const more = key => others().length ? [{text: 'Against friends', run: () => { closeMenu(); host(key); }}] : null;
  function invited() { const m = invite && !my && mate(invite.from); return m && open('', m) && !why() ? {label: `Join ${m.name}`, run: () => join(m)} : null; }

  // ---------- Before the start ----------
  function listen(now) {
    for (const m of others()) {
      const w = m.meet; if (!w || seen.has(w.i) || !open('', m)) continue; seen.add(w.i); if (now - (askedAt.get(m.id) ?? -1e9) < 8000 && !my) continue; askedAt.set(m.id, now); const again = my?.stage === 'over'; if (my && !again) continue;
      if (!again) invite = {from: m.id, until: now + 25000}; say(`${m.name} wants to compete`, `${nameOf(w.e)}. ${again ? 'Press E to go again.' : why() ? 'Finish what you are doing, then press E to join.' : 'Press E to join. You go straight there.'}`, 9); chime([659, 880, 659]);
    }
    if (invite && (now > invite.until || !mate(invite.from) || !open('', mate(invite.from)))) invite = null;
  }
  function lobby(now) {
    const s = state(), me1 = net.id(); if (my.host) {
      const had = my.order.length, here = others().filter(m => inMine(m)), stay = my.order.filter(id => id === me1 || here.some(m => m.id === id)); for (const m of here) if (!stay.includes(m.id) && stay.length < MOST) { stay.push(m.id); say(`${m.name} is in`, '', 3); chime([523, 784]); } my.order = stay; if (had !== stay.length) net.hurry();
      if (stay.length < 2) { const same = others().find(m => open(my.key, m) && m.id < me1 && m.meet.p.length); if (same) return join(same); /* you both opened the same event at once: one of you moves over */ if (now - my.since > 120000) return drop('Nobody came', 'Try again when your friends are around.'); } else my.since = now;
    } else {
      const h = mate(my.hostId), w = h?.meet; if (!inMine(h) || !w.h) return drop('It was called off', 'Whoever opened it has left.'); if (w.s) return w.p.includes(me1) ? start(w.p) : drop('It started without you', 'Join the next one.'); my.order = w.p.includes(me1) ? w.p : [...w.p, me1]; if (!w.p.includes(me1) && w.p.length >= MOST) return drop('That one is full', `${MOST} is the most that can compete at once.`);
    }
    names(); const lane = LANES[clamp(my.order.indexOf(me1), 0, MOST - 1)]; if (s.lane !== lane) { s.lane = lane; campus.sideline(); }
  }
  const names = () => { for (const id of my.order) { const m = mate(id); if (m) my.names[id] = m.name; } };
  function start(order) { const s = state(); my.order = [...order]; names(); my.stage = 'go'; my.row = race1() ? [0, 0] : []; my.rows = {}; my.turn = ''; s.lane = LANES[my.order.indexOf(net.id())]; campus.sideline(); s.stage = race1() ? 'set' : 'watch'; s.t = 0; msgUntil = 0; chime([392, 523]); net.hurry(); }

  // ---------- While it is on ----------
  const finished = row => race1() ? !!row?.[1] : row?.length >= THROWS, playing = () => my.order.filter(id => !my.out.has(id)), rowOf = id => id === net.id() ? my.row : my.rows[id] || (race1() ? [0, 0] : []), best = row => race1() ? row[1] > 0 ? row[1] / 1000 : 0 : Math.max(0, ...row);
  function go(now) {
    const s = state(), me1 = net.id(); for (const id of my.order) { if (id === me1 || my.out.has(id)) continue; const m = mate(id); if (inMine(m)) { if (m.meet.s) my.rows[id] = m.meet.r; } else if (!finished(my.rows[id])) { my.out.add(id); say(`${who(id)} left`, '', 3); } }
    if (playing().length < 2) { const pay = Math.round(prize(my.order.length) / 2); save.cash += pay; return drop('Everyone else left', `You win by default. +$${pay}`); }
    if (race1()) running(now, s); else turns(now, s); if (!my || !playing().every(id => finished(rowOf(id)))) { if (my) my.overAt = 0; return; } my.overAt ||= now + 700; if (now > my.overAt) judge(s); // the short wait lets the last mark reach everyone
  }
  function turns(now, s) {
    const id = playing().filter(id => !finished(rowOf(id))).sort((a, b) => rowOf(a).length - rowOf(b).length || my.order.indexOf(a) - my.order.indexOf(b))[0]; if (id !== my.turn) { my.turn = id; my.turnAt = now; } if (!id) return; const t = now - my.turnAt;
    if (id !== net.id()) { if (t > GONE) { my.out.add(id); say(`${who(id)} is not answering`, 'The rest of you go on.', 4); } return; }
    if (s.stage === 'watch') { if (t > 1200) { campus.stepUp(my.row.length); chime([660, 880]); } } else if (t > LIMIT && ['power', 'angle', 'spin'].includes(s.stage)) { say('Out of time', `You have ${LIMIT / 1000} seconds for each try.`, 3); mark(0); }
  }
  function mark(ft) { const v = +ft.toFixed(1), s = state(); my.row.push(v); s.best = Math.max(...my.row); s.n = my.row.length; s.stage = 'watch'; s.t = 0; campus.sideline(); net.hurry(); } // campus.js calls this after each of your throws
  function running(now, s) {
    const first = my.order.some(id => rowOf(id)[1] > 0); if (first) my.firstAt ||= now; if (!my.firstAt) return; const t = now - my.firstAt; if (!my.row[1] && t > LATE) crossed(-1); if (t > LOST) for (const id of playing()) if (id !== net.id() && !rowOf(id)[1]) my.out.add(id);
  }
  function crossed(secs) { // you reached the line, or ran out of time
    const s = state(); if (my.row[1]) return; my.row = [my.row[0], secs > 0 ? Math.max(1, Math.round(secs * 1000)) : -1]; if (secs > 0) campus.finish(my.key, my.row[1] / 1000, 'You ran'); else { s.stage = 'done'; s.t = 0; s.result = 'Time ran out.'; } net.hurry();
  }
  function judge(s) {
    const run = race1(), all = my.order.filter(id => !my.out.has(id)).map(id => { const row = rowOf(id); return {id, name: who(id), v: best(row), next: run ? 0 : [...row].sort((a, b) => b - a)[1] || 0}; }), good = all.filter(q => q.v > 0).sort((a, b) => run ? a.v - b.v : b.v - a.v || b.next - a.next), pay = prize(my.order.length), won = good[0]?.id === net.id();
    my.stage = 'over'; my.board = [...good, ...all.filter(q => !q.v)]; my.pay = won ? pay : 0; if (!run) campus.finish(my.key, s.best, my.key === 'jump' ? 'Your best jump was' : 'Your best throw was'); if (won) { save.cash += pay; chime([523, 659, 784, 1047]); } else if (good.length) chime([392, 330]);
    s.t = 0; my.note = s.result; if (good.length) s.rank = good.map(q => ({p: q.id === net.id() ? me : {step: 0}, name: q.name})); s.medal = 1; // campus.js walks the top three up to the podium from here
  }
  function tick(dt) {
    const now = performance.now(), real = now - before; before = now; if (!net?.on()) { if (my) { my = null; campus.reset(); } invite = null; return; } listen(now); if (!my) return; const s = state(); if (!s?.meet) return left();
    if (my.stage === 'go') { const on = race1() ? !my.row[1] : my.turn === net.id(); if (on && (!dt || real > 1000)) my.idle += real; if (my.idle > (race1() ? AWAY : GONE)) return drop('You were away too long', 'The others went on without you.'); }
    if (my.stage === 'lobby') lobby(now); else if (my.stage === 'go') go(now);
  }

  // ---------- Buttons and words. campus.js asks here first while you are competing ----------
  function again() { const m = others().find(m => open(my.key, m)); if (m) return join(m); const back = my.order.filter(id => id !== net.id() && mate(id)); if (!back.length) return say('Your friends left', 'Press F to step down.', 3); host(my.key, back); }
  const rest = s => s.stage === 'podium' ? s.t > 3.6 : my.stage === 'over' && !s.rank && s.t > 1.5;
  function press(s) { // true when the press meant something here, so that the sport itself ignores it
    if (!my) return false; if (my.stage === 'lobby') { if (my.host && my.order.length > 1) { start(my.order); } return true; } if (my.stage === 'over') { if (rest(s)) again(); return true; } if (s.stage === 'watch' || s.stage === 'done') return true;
    if (s.kind === 'run') { if (s.stage === 'set') { if (s.t > 1.4 && !s.early) { s.early = true; say('False start', 'You lose a moment at the gun.', 2); } return true; } return !!s.early && s.t < .5; } return false;
  }
  function action(s) {
    if (!my) return null; if (my.stage === 'lobby') return {label: my.host && my.order.length > 1 ? 'Start' : '', run: campus.press}; if (my.stage === 'over') return {label: rest(s) ? 'Go again' : '', run: campus.press}; return s.stage === 'watch' || s.stage === 'done' ? {label: '', run: () => {}} : null;
  }
  const show = v => campus.score(my.key, v), table = () => my.board.map((q, i) => `${q.v ? i + 1 + '. ' : ''}${q.name} ${q.v ? show(q.v) : 'no mark'}`).join(', ');
  function standings() { const all = playing().map(id => [who(id), best(rowOf(id))]).filter(q => q[1]).sort((a, b) => b[1] - a[1]); return all.length ? all.map(([n, v]) => `${n} ${show(v)}`).join(', ') : 'No marks yet'; }
  function panel(s) {
    if (!my) return null; const n = my.order.length;
    if (my.stage === 'lobby') { const list = my.order.map(who).join(', '); return {title: `${nameOf(my.key)}, ${n} in`, text: my.host ? n > 1 ? `${list}. The winner gets $${prize(n)}. E to start, F to call it off` : 'Waiting for friends to join. F to call it off' : `${list}. Waiting for ${who(my.hostId)} to start. F to leave`}; }
    if (my.stage === 'over') { const top = my.board[0], won = my.pay > 0; return {title: !top?.v ? 'Nobody put up a mark' : won ? `You won! +$${my.pay}` : `${top.name} won`, text: `${table()}.${s.stage === 'podium' || !s.rank ? ' E to go again, F to leave.' : ` ${my.note}`}`}; }
    if (s.kind === 'run') { if (s.stage === 'done') return {title: my.row[1] > 0 ? show(my.row[1] / 1000) : 'Time ran out', text: 'Waiting for the others to finish'}; if (s.stage !== 'go') return null; const mine = s.pos - s.from, ahead = playing().filter(id => { if (id === net.id()) return false; const m = mate(id), [d, t] = rowOf(id); return t > 0 || d + (m ? m.v * Math.min(.4, (performance.now() - m.meet?.at || 0) / 1000) : 0) > mine; }).length, long = +my.key.slice(3); return {title: `${(s.t * s.k).toFixed(1)} s, ${NTH[ahead]} of ${playing().length}`, text: `${Math.max(0, Math.round((1 - mine / (s.end - s.from)) * long))} m to go`, ...(my.key === 'run110' ? campus.hurdleBar() : {at: clamp(s.v / 235, 0, 1), lo: .78, hi: 1})}; }
    if (s.stage === 'watch') { const id = my.turn; return {title: !id ? standings() !== 'No marks yet' ? 'Adding it up' : 'Get ready' : id === net.id() ? 'You are up' : `${who(id)}, ${s.kind === 'jump' ? 'jump' : 'throw'} ${rowOf(id).length + 1} of ${THROWS}`, text: standings()}; } return null;
  }
  const ball = () => { const m = my?.turn && my.turn !== net.id() ? mate(my.turn) : null; return m?.shot && !m.shot.gone ? m.shot : null; }; // the throw everyone is watching
  return {tick, invited, at, more, choose, host, join, left, mark, crossed, press, action, panel, ball, with: m => inMine(m), busy: () => !!my, state: () => my};
})();

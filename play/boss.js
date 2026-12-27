'use strict';
// The final boss: Michael Pinones, and the two shot put rings inside Mike A. Myers Stadium
boss = (() => {
  const NAME = 'Michael Pinones', FT = 6, RECORD = 61.2, FAN = .115, X = TRACK.x - TRACK.S - 40, MINE = {x: X, y: TRACK.y - 46}, HIS = {x: X, y: TRACK.y + 46};
  const HIM = {x: HIS.x - 2, y: HIS.y, a: 0, step: 0, shirt: '#17161a', skin: '#c08a5e', hair: '#2a1a12', cut: 'curls', beard: true, fine: true, big: 1.14, style: 'tee', pants: '#7a5f1e'}; // black and gold, like his school
  // ---------- Rings, sectors, distance lines and stop boards, painted with the rest of the stadium ----------
  { const add = (color, quads, order) => towns.paint.push({color, order, quads: quads.map(q => { let s = 0; for (let i = 0; i < 8; i += 2) s += q[i] * q[(i + 3) % 8] - q[(i + 2) % 8] * q[i + 1]; return s < 0 ? [q[0], q[1], q[6], q[7], q[4], q[5], q[2], q[3]] : q; })});
    const band = (o, r0, r1, a0, a1, n) => Array.from({length: n}, (_, i) => { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, f = (a, r) => [o.x + Math.cos(a) * r, o.y + Math.sin(a) * r]; return [...f(p, r0), ...f(p, r1), ...f(q, r1), ...f(q, r0)]; });
    for (const o of [MINE, HIS]) { add('#b99a6c', band(o, 20, 70 * FT, -FAN, FAN, 8), 4.16); add('#ffffff', [...[-1, 1].flatMap(s => band(o, 20, 70 * FT, s * FAN - .0026, s * FAN + .0026, 1)), ...[20, 30, 40, 50].flatMap(d => band(o, d * FT - .8, d * FT + .8, -FAN, FAN, 6))], 4.165); add('#ffc21f', band(o, 60 * FT - 1.2, 60 * FT + 1.2, -FAN, FAN, 6), 4.166); add('#a9a59c', band(o, 0, 21, 0, TAU, 28), 4.168); add('#ffffff', band(o, 21, 23, 0, TAU, 36), 4.17); } }

  let s = null, wave = 0, fans = 0, called = 0; const marks = {me: null, him: null}, swing = t => 1 - Math.abs(1 - t % 2), won = () => !!save.boss;
  const LEVEL = [null, {lo: 56.4, hi: 60.6, speed: 1.22, name: 'Final round. This is his best'}, {lo: 53, hi: 57.4, speed: 1.1, name: 'He is warmed up now'}, {lo: 48.5, hi: 54, speed: 1, name: 'He is loosening up'}];
  const throwIt = (p, ft, deg) => { const a = (Math.random() - .5) * FAN * 1.5, D = ft * FT, tilt = clamp(deg, 25, 65) * Math.PI / 180, h = 34; p.a = a; p.act = 'throw'; p.actAt = clock; const v = Math.sqrt(300 * D * D / (2 * Math.cos(tilt) ** 2 * (h + D * Math.tan(tilt)))); s.ball = {x: p.x, y: p.y, h, vx: Math.cos(a) * v * Math.cos(tilt), vy: Math.sin(a) * v * Math.cos(tilt), vh: v * Math.sin(tilt)}; s.ft = ft; chime([330]); };
  const fly = dt => { const b = s.ball; b.x += b.vx * dt; b.y += b.vy * dt; b.vh -= 300 * dt; b.h += b.vh * dt; if (b.h < 3) { b.h = 3; b.vx *= .35; b.vy *= .35; b.vh = Math.abs(b.vh) * .2; if (!b.down) { b.down = {x: b.x, y: b.y}; au && note(au.fx, au.ctx.currentTime, 70, .5, .25, 'sine', .01, 40); return true; } } return false; };
  const stage = (k, extra) => { s.stage = k; s.t = 0; Object.assign(s, extra); }, stand = () => Object.assign(me, {x: MINE.x, y: MINE.y, a: 0, vx: 0, vy: 0, act: null});
  const rest = () => Object.assign(HIM, {x: HIS.x, y: HIS.y, a: 0, act: null});

  // ---------- Starting ----------
  const TALK = () => won() ? [['mike', 'Champ. You want to go again?'], ['me', 'Same rules?'], ['mike', 'Same rules. I have been training.']] : save.tried ? [['mike', 'Back again. Good. Nobody gets this right the first time.'], ['mike', 'Three hearts each. Beat my mark and I lose one.']] : [['mike', 'So you made it. Michael Pinones, East Central High School.'], ['me', 'I saw your statue.'], ['mike', 'Then you know what is on it. 61.2 feet. Still standing.'], ['mike', 'Here is how this works. Three hearts each. I throw, then you throw. Short throw loses a heart.'], ['me', 'And if I win?'], ['mike', 'Then you are the champion of Texas, and I shake your hand. Step in the ring.']];
  function challenge() { story.chat(TALK(), () => { save.tried = true; me.gun = false; s = {kind: 'boss', him: 3, you: 3, round: 0, stage: '', t: 0}; marks.me = marks.him = null; stand(); rest(); $('big').textContent = 'Final boss'; chime([196, 233, 294, 392], .14); stage('intro'); }); }
  function practice() { me.gun = false; s = {kind: 'solo', n: 0, best: 0, t: 0}; marks.me = null; stand(); stage('power'); }
  function stop() { if (!s) return; s = null; me.act = null; me.medal = 0; rest(); $('big').textContent = ''; }
  function quit() { const boss = s?.kind === 'boss' && s.stage !== 'won'; stop(); if (boss) say('You stepped out of the ring', `${NAME} is still waiting for you.`, 4); }

  // ---------- Each throw ----------
  function press() {
    if (!s) return; if (s.stage === 'won' || s.stage === 'lost' || s.stage === 'solo') { const again = s.stage === 'lost', solo = s.kind === 'solo'; stop(); if (again) challenge(); else if (solo) practice(); return; }
    const v = s.kind === 'boss' ? LEVEL[s.him].speed : 1; if (s.stage === 'power') { s.power = swing(s.t * 1.45 * v); if (s.power > .965) { me.act = 'throw'; me.actAt = clock; s.ft = 0; s.ball = null; chime([220, 165]); return stage('landed', {foul: true}); } stage('angle'); chime([500]); } else if (s.stage === 'angle') { const deg = 12 + swing(s.t * 1.25 * v) * 60; throwIt(me, Math.max(5, (16 + 50 * s.power) * Math.sin(2 * deg * Math.PI / 180)), deg); stage('air', {foul: false}); }
  }
  function judge() { // who loses a heart
    const good = s.ft > s.mark; if (good) { s.him--; chime([523, 659, 784]); fans = 2; } else { s.you--; chime([262, 208]); } if (!s.him) return triumph(); if (!s.you) return defeat(); s.line = good ? s.him === 1 ? 'He nods. "Alright. Now I throw for real."' : '"Not bad," he says, and rolls his shoulders.' : s.foul ? 'You stepped over the board. That throw does not count.' : `You were ${(s.mark - s.ft).toFixed(1)} ft short.`; stage('judge', {good});
  }
  function triumph() {
    const first = !won(), cash = first ? 5000 : 250; save.boss = {at: Date.now(), mark: Math.max(save.boss?.mark || 0, s.ft)}; save.cash += cash; s.cash = cash; s.first = first; stage('won'); fans = 9; me.act = 'champ'; me.actAt = clock; me.medal = 1; HIM.act = 'clap'; HIM.a = -Math.PI / 2; HIM.actAt = clock; chime([523, 659, 784, 1047, 784, 1047, 1319], .13);
    if (first) story?.beaten();
  }
  function defeat() { stage('lost'); HIM.act = 'champ'; HIM.actAt = clock; chime([262, 233, 196]); }
  function tick(dt) {
    if (!dt) return; fans = Math.max(0, fans - dt); const near = !inside && dist(me, HIM) < 900; if (near && !s) { const d = dist(me, HIM), to = d < 260 ? Math.atan2(me.y - HIM.y, me.x - HIM.x) : 0; HIM.a += angle(to - HIM.a) * Math.min(1, dt * 4); HIM.act = d > 120 && d < 420 && Math.floor(clock / 4) % 3 === 0 ? 'wave' : null; if (d < 420 && !won() && called !== 2) { called = 2; say('The final boss', `${NAME} is at the shot put rings. Walk up and press E.`, 6); } }
    if (!s && !called && !won() && save.mode !== 'story' && clock > 150 && !race && !inside && !stars() && !phone?.ringing()) { called = 1; phone?.text(NAME, 'I hold the shot put record, 61.2 feet. You never threw against me. I am at Mike A. Myers Stadium in Austin. Come beat me.'); }
    const down = !!(keys.drift || mouse.down); if (s && down && !wave) press(); wave = down; if (!s) return; if (stars() || !me.foot || inside) return stop();
    s.t += dt; me.vx = me.vy = 0; if (s.stage !== 'won') { me.x = MINE.x; me.y = MINE.y; }
    if (s.stage === 'intro') { if (s.t > 2.4) { $('big').textContent = ''; stage('his'); } }
    else if (s.stage === 'his') { HIM.act = 'aim'; me.a = .5; if (s.t > 1.5) { const l = LEVEL[s.him]; throwIt(HIM, l.lo + rand(l.hi - l.lo), 44); s.mark = s.ft; stage('hisair'); } }
    else if (s.stage === 'hisair') { if (fly(dt)) { marks.him = {...s.ball.down}; stage('hisdown'); } }
    else if (s.stage === 'hisdown') { fly(dt); if (s.t > 1.5) { s.ball = null; rest(); stand(); stage('power'); s.round++; } }
    else if (s.stage === 'air') { if (fly(dt)) { marks.me = {...s.ball.down}; if (s.ft > (save.put || 0)) save.put = s.ft; if (s.ft > 58) fans = 2; stage('landed'); } }
    else if (s.stage === 'landed') { if (s.ball) fly(dt); if (s.t > 1.3) { s.ball = null; stand(); if (s.kind === 'boss') return judge(); s.best = Math.max(s.best, s.ft); if (++s.n < 3) stage('power'); else { if (s.best >= 50 && !save.putpaid) { save.putpaid = true; save.cash += 100; s.paid = true; } stage('solo'); } } }
    else if (s.stage === 'judge') { if (s.t > 2.6) stage('his'); }
    else if (s.stage === 'won') { me.vx = me.vy = 0; }
  }

  // ---------- What the screen shows ----------
  const row = document.createElement('div'); row.id = 'hearts'; row.hidden = true; $('sport').prepend(row); let last = '';
  const HEART = on => `<svg viewBox="0 0 24 22" width="20" height="18" aria-hidden="true"><path d="M12 21C4 14 1 10 1 6a5.5 5.5 0 0 1 11-1.500A5.500 5.500 0 0 1 23 6c0 4-3 8-11 15z" fill="${on ? '#ff4d5e' : '#ffffff2b'}"/></svg>`;
  function hearts() { const k = s?.kind === 'boss' ? s.him + '/' + s.you : ''; if (k === last) return; last = k; row.hidden = !k; if (k) row.innerHTML = [[NAME, s.him], ['You', s.you]].map(([n, h]) => `<span aria-label="${n}, ${h} of 3 hearts"><em>${n}</em>${[0, 1, 2].map(i => HEART(i < h)).join('')}</span>`).join(''); }
  function panel() {
    hearts(); if (!s) return null; const f = v => v.toFixed(1) + ' ft', v = s.kind === 'boss' ? LEVEL[s.him]?.speed || 1 : 1, meter = s.stage === 'power' ? {at: swing(s.t * 1.45 * v), lo: .84, hi: .965} : s.stage === 'angle' ? {at: swing(s.t * 1.25 * v), lo: .45, hi: .65} : {};
    if (s.kind === 'solo') return s.stage === 'solo' ? {title: `Best throw, ${f(s.best)}`, text: `${s.paid ? 'First 50 footer. +$100. ' : ''}Your record here is ${f(save.put || 0)}. E to go again, F to leave.`} : {title: `Shot put, throw ${Math.min(3, s.n + 1)} of 3`, text: s.stage === 'power' ? 'Press E in the green. The very end is a foul' : s.stage === 'angle' ? 'Now the angle. Halfway up flies best' : s.stage === 'landed' ? s.foul ? 'Foul, you stepped over the board' : f(s.ft) : '', ...meter};
    if (s.stage === 'intro') return {title: LEVEL[3].name, text: 'Throw farther than he does. Three hearts each.'}; if (s.stage === 'his') return {title: LEVEL[s.him].name, text: 'Michael steps into the ring'}; if (s.stage === 'hisair') return {title: 'Michael throws', text: 'Watch the line'}; if (s.stage === 'hisdown') return {title: `Michael threw ${f(s.mark)}`, text: 'Now beat it'};
    if (s.stage === 'power') return {title: `Beat ${f(s.mark)}`, text: 'Press E in the green. The very end is a foul', ...meter}; if (s.stage === 'angle') return {title: `Beat ${f(s.mark)}`, text: 'Now the angle. Halfway up flies best', ...meter}; if (s.stage === 'air') return {title: `Beat ${f(s.mark)}`, text: 'Go, go, go'}; if (s.stage === 'landed') return {title: s.foul ? 'Foul' : `You threw ${f(s.ft)}`, text: `Michael threw ${f(s.mark)}`};
    if (s.stage === 'judge') return {title: s.good ? 'Michael loses a heart' : 'You lose a heart', text: s.line}; if (s.stage === 'lost') return {title: 'Michael wins this time', text: 'Nobody gets it the first time. E to try again, F to leave.'};
    return {title: s.first ? 'You beat the final boss' : 'You beat Michael again', text: `${s.first ? 'You are the champion of Texas. ' : ''}${s.ft > RECORD ? `${f(s.ft)} is farther than his school record. ` : ''}+$${s.cash}. E or F to leave.`};
  }
  function action() {
    if (inside || !me.foot || me.swim) return null; if (s) { const label = {power: 'Set the power', angle: 'Throw', won: 'Shake hands', lost: 'Try again', solo: 'Throw again'}[s.stage] || ''; return {label, run: label ? press : () => {}}; }
    if (stars() || race || towns.running() || story?.talking()) return null; if (dist(me, HIM) < 74) return {label: won() ? 'Rematch with Michael' : 'Fight the final boss', run: challenge}; return dist(me, MINE) < 48 ? {label: 'Throw the shot put', run: practice} : null;
  }
  const cam = () => { if (!s) return null; const b = s.ball, tall = innerWidth < innerHeight ? 1.25 : 1; if (s.stage === 'won') { const u = Math.min(1, s.t / 5); return [X + 118 * tall, 52 - u * 6, TRACK.y - 70 + u * 60, X, 30, TRACK.y - 6]; } if (s.stage === 'lost' || s.stage === 'intro') { const u = Math.min(1, s.t / 2.4); return [X + (84 - u * 32) * tall, 42, HIS.y - 36 + u * 22, X, 34, HIS.y]; } if (b) return [X + (b.x - X) * .72 - 40, 74 + b.h * .55, TRACK.y + (b.y < TRACK.y ? -190 : 190), b.x, b.h * .9 + 8, b.y]; if (s.stage === 'his') return [X + 86 * tall, 44, HIS.y - 62, X, 30, HIS.y]; return [X - 128 * tall, 66, MINE.y - 34, X + 130, 26, MINE.y + 6]; };
  function tops2d() { if (dist(me, TRACK) > 1500) return; for (const o of [MINE, HIS]) R('#f4efe6', o.x + 21, o.y - 14, 5, 28); for (const [k, c] of [['him', '#ffc21f'], ['me', '#ff3f8e']]) if (marks[k]) { R(c, marks[k].x, marks[k].y - 14, 10, 7); R('#fff', marks[k].x - 1, marks[k].y - 14, 2, 15); } if (s?.ball) { C('#0004', s.ball.x + 4, s.ball.y + 5, 4); C('#3a3d44', s.ball.x, s.ball.y - s.ball.h * .4, 4.5); } }
  const me3 = {NAME, HIM, MINE, HIS, X, tick, action, press, stop, quit, panel, cam, tops2d, marks, busy: () => !!s, ball: () => s?.ball, party: () => s?.stage === 'won' ? s.t : -1, cheer: () => fans, holding: () => s && (s.stage === 'power' || s.stage === 'angle') ? me : s?.stage === 'his' || !s ? HIM : null, state: () => s,
    folks: () => inside || dist(me, TRACK) > 1500 ? [] : [HIM], tags: () => inside || s ? [] : [{t: won() ? NAME : 'Final boss', x: HIM.x, y: HIM.y, h: 52, c: won() ? '#fff' : '#ffc21f', far: 700}]};
  atlas.places.unshift({name: NAME, x: HIM.x, y: HIM.y, dot: true, foot: {x: HIM.x - 66, y: HIM.y + 8}, rank: 0, color: '#b3261e'});
  return me3;
})();

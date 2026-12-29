'use strict';
// A basketball game that plays itself: 5 on 5, with a tip-off, passes, screens, drives, dunks, threes, rebounds, steals, fouls, free throws and a clock.
// football.js starts one when everyone in the arena is ready, and basketball3d.js draws it. Everything is in feet from the middle of the court, x along it and y across it.
// The same seed always gives the same game, so friends who start together see the same plays. For that to hold, nothing in here may use Math.random,
// Math.sin (it can differ between phones), the clock or anything about the player.
// create(seed, names, you, {versus: true}) is two friends, one for each team: every page runs the same game, and versus.js brings the other one's buttons. Nothing in here may then depend on you, which only says whose view this is
// create(seed, names, 0, opt) lets somebody play for the first team: hoops.js has the buttons, and the part called "Somebody is playing" below has the rules
const basketball = (() => {
  const STEP = 1 / 30, HALF = 47, SIDE = 25, RIM = 41.75, QUARTER = 720, RUSH = 4.4, G = 32.2; // RIM: how far the hoops are from the middle. RUSH: how much faster the game clock runs than a real one
  const round = v => Math.round(v * 1e4) / 1e4, len = (a, b) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)), lim = (v, a, b) => Math.max(a, Math.min(b, v)); // rounding keeps different phones and computers in step
  // Guards to center: top speed in feet a second, then how often threes, middle shots and shots at the rim go in when nobody is near, and how tall
  const ROLES = [[20, .43, .52, .68, .96], [19.6, .45, .54, .68, 1], [19.2, .43, .52, .72, 1.03], [18.2, .40, .50, .76, 1.07], [17.4, .33, .50, .82, 1.13]], NUMBERS = [[4, 7, 15, 24, 41], [3, 11, 22, 33, 45]];
  // Where the five stand on offense, as [feet out from the hoop, feet across]
  const SETS = [[[25, 0], [17, -18], [17, 18], [1, -22.6], [5, 8]], [[25, -5], [1, 22.6], [18, -17.5], [14, 9], [4.5, -8]], [[26, 0], [18, 17.5], [1, -22.6], [1, 22.6], [13, -7]], [[25, 6], [18, -17.5], [1, 22.6], [6, -8.5], [14, 6]]];
  const BRIEF = {cross: .4, spin: .5, hesi: .4, back: .45, steal: .4, fake: .4, fall: 1.5}; // how long the quick moves last
  const ORD = ['', '1st', '2nd', '3rd', '4th'];

  // you: 0 when somebody plays for the first team. opt: {versus: somebody plays for each team, skills: how good each of the two is, quarter: seconds, edge: how good the other team is, skill: 0 to 100, lock: play as this one man (0 to 4) instead of the whole team}
  function create(seed, names, you = -1, opt = {}) {
    const human = you >= 0, versus = human && !!opt.versus, LONG = opt.quarter || (human ? 120 : QUARTER), PACE = human ? 1.5 : RUSH, edge = human && !versus ? opt.edge ?? 1 : 1, GRACE = versus ? .3 : 0 /* a friend's buttons take a moment to get here */, locked = human && Number.isInteger(opt.lock);
    let s = seed >>> 0; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, any = l => l[Math.floor(rnd() * l.length)], bell = () => rnd() + rnd() + rnd() - 1.5;
    const g = {t: 0, seed, quarter: 1, clock: LONG, shot: 24, score: [0, 0], team: 0, phase: 'tip', at: 0, note: 'Tip-off is next', noteAt: 0, cheer: 0, loud: 0, over: false, play: null, sound: {n: 0, kind: ''}, ball: {x: 0, y: 0, h: 4, a: 0, by: null, air: null}, men: []};
    for (const team of [0, 1]) for (let i = 0; i < 5; i++) g.men.push({team, i, num: NUMBERS[team][i], size: ROLES[i][4], x: (team ? 1 : -1) * (8 + i * 2), y: -12 + i * 5, vx: 0, vy: 0, a: 0, step: rnd() * 6, skill: .96 + rnd() * .08, act: '', actAt: 0, h: 0, jump: null, stun: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, threes: 0, made: 0, shots: 0});
    // Everything that belongs to somebody who plays: their player, their stick, their energy, their shot meter. S[team] is null for the computer's team. g.user, g.pad and so on are yours
    const S = [0, 1].map(team => human && (versus || team === you) ? {team, user: g.men[team * 5 + (locked ? opt.lock : 0)], pad: {x: 0, y: 0, sprint: false, stay: false}, gas: 1, read: null, meter: null, manual: false, called: -9, talent: lim((opt.skills?.[team] ?? opt.skill ?? 60) / 100, 0, 1)} : null), mine = S[you] || {user: null, pad: {x: 0, y: 0}, gas: 1, read: null, meter: null, called: -9}, isUser = m => S[m.team]?.user === m;
    Object.assign(g, {you, locked, versus, sides: S}); for (const k of ['user', 'pad', 'gas', 'read', 'meter', 'called']) Object.defineProperty(g, k, {get: () => mine[k], set: v => { mine[k] = v; }, enumerable: true});
    const dir = team => (team ? -1 : 1) * (g.quarter < 3 ? 1 : -1), five = team => g.men.slice(team * 5, team * 5 + 5), hoop = (team = g.team) => ({x: dir(team) * RIM, y: 0}), P = () => g.play;
    const act = (m, a) => { m.act = a; m.actAt = g.t; }, leap = (m, T, H, wait = 0) => { m.jump = {at: g.t + wait, T, H}; }, noise = kind => { g.sound = {n: g.sound.n + 1, kind}; }, tell = text => { g.note = text; g.noteAt = g.t; }, cheer = (team, n) => { g.cheer = g.t; g.loud = n; g.fan = team; };

    // ---------- Moving ----------
    function run(m, x, y, v, hold = true, own = false) { // head for a spot. hold: slow down on arrival
      if (!own && S[m.team]?.manual && isUser(m)) return; // you are moving this one yourself
      if (m.act === 'fall') { m.vx = m.vy = 0; return; }
      const dx = x - m.x, dy = y - m.y, d = Math.sqrt(dx * dx + dy * dy), slow = m.stun > g.t ? .35 : m.jump ? .5 : 1, want = d < .2 ? 0 : slow * (hold ? Math.min(v, d * 4.5) : v), ux = d ? dx / d * want : 0, uy = d ? dy / d * want : 0, ax = ux - m.vx, ay = uy - m.vy, k = Math.min(1, 46 * STEP / (Math.sqrt(ax * ax + ay * ay) || 1));
      m.vx = round(m.vx + ax * k); m.vy = round(m.vy + ay * k); m.x = round(m.x + m.vx * STEP); m.y = round(m.y + m.vy * STEP); const sp = Math.sqrt(m.vx * m.vx + m.vy * m.vy); m.step = round(m.step + sp * STEP * .42); if (sp > 3) m.a = round(Math.atan2(m.vy, m.vx));
    }
    const face = (m, q) => { m.a = round(Math.atan2(q.y - m.y, q.x - m.x)); };
    function apart() { const thrower = g.phase === 'play' && P().stage === 'inbound' ? five(g.team)[3] : null; /* nobody blocks the way of the one throwing it in */ for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) { const a = g.men[i], b = g.men[j], dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy; if (q > 5.3 || q === 0 || a.h > 1 || b.h > 1 || a === thrower || b === thrower) continue; const d = Math.sqrt(q), k = (2.3 - d) / 2 / d; a.x = round(a.x - dx * k); a.y = round(a.y - dy * k); b.x = round(b.x + dx * k); b.y = round(b.y + dy * k); } }
    const gapOf = m => g.men.reduce((n, q) => q.team === m.team ? n : Math.min(n, len(q, m)), 40), far = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, k = lim(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return len(p, {x: a.x + dx * k, y: a.y + dy * k}); }; // how close the nearest defender is, and how far somebody is from a line

    // ---------- The ball ----------
    function send(x, y, h1, T, kind, more) { const b = g.ball; b.by = null; b.air = {x0: b.x, y0: b.y, h0: b.h, x, y, h1, T, t: 0, kind, ...more}; b.a = round(Math.atan2(y - b.y, x - b.x)); }
    function fly() { const b = g.ball, a = b.air; a.t += STEP; const k = Math.min(1, a.t / a.T); b.x = round(a.x0 + (a.x - a.x0) * k); b.y = round(a.y0 + (a.y - a.y0) * k); b.h = round(a.h0 + (a.h1 - a.h0) * k + G / 2 * a.T * a.T * k * (1 - k)); return k === 1; }
    function pass(from, to, quick = 1) {
      const p = P(), d = len(from, to), T = lim(d / 44 + .14, .22, 1) * quick; let aim = {x: lim(to.x + to.vx * T, -45.5, 45.5), y: lim(to.y + to.vy * T, -23.5, 23.5)}, who = to; act(from, 'pass'); face(from, aim);
      if (p.stage === 'set') { const thief = five(1 - from.team).find(q => len(q, from) > 3.5 && len(q, aim) > 1.5 && far(q, from, aim) < 2.4); if (thief && rnd() < .3) { who = thief; aim = {x: thief.x, y: thief.y}; p.stolen = true; } }
      if (who === to) control(to); p.feed = {from, to: who, at: g.t}; Object.assign(g.ball, {x: from.x, y: from.y, h: 4.6}); send(aim.x, aim.y, 4.4, T, 'pass', {to: who}); p.drive = p.screen = null;
    }
    function drop(x, y, T) { send(lim(x, -45, 45), lim(y, -23, 23), 7.6, T, 'loose'); P().stage = 'loose'; P().drive = P().screen = P().try = null; } // a rebound, a blocked shot or a tipped ball
    function gain(m) { // somebody has the ball in their hands
      const p = P(), b = g.ball; b.air = null; b.by = m; m.stun = 0; if (p.stage === 'loose') m.reb++; if (p.stolen && m.team !== g.team) { m.stl++; if (p.feed && p.feed.from.team !== m.team) p.feed.from.tov++; } if (m.act === 'catch' || m.act === 'rebound') m.act = '';
      if (m.team !== g.team || p.first !== m.team) { if (p.stolen) { tell(`${names[m.team]} steal it!`); cheer(m.team, 1); } start(m.team, 'bring', m); } else { if (p.stage === 'loose') { g.shot = Math.max(g.shot, 14); p.stage = 'set'; } else if (p.stage === 'inbound') p.stage = 'bring'; p.think = g.t + .28 + rnd() * .3; p.got = g.t; p.stolen = false; }
      if (m.oop && g.t - m.oop < 2 && len(m, hoop(m.team)) < 12) { P().try = {m, kind: 'dunk', at: g.t, r: len(m, hoop(m.team)), gap: gapOf(m), points: 2, p: .9, x: m.x, y: m.y, off: .4}; P().drive = null; act(m, 'dunk'); leap(m, .8, 3.3, 0); } m.oop = 0; // up for the alley-oop
    }
    function start(team, stage, m) { // a new possession
      g.team = team; g.shot = 24; g.phase = 'play'; const flip = rnd() < .5 ? -1 : 1; g.play = {first: team, stage, t: 0, spots: any(SETS).map(([a, b]) => [a, b * flip]), via: {}, think: g.t + .4, got: g.t, stir: g.t + 3, passes: 0, fast: false}; for (const u of S) if (u) control(team === u.team ? m || five(u.team)[0] : five(u.team)[m ? m.i : 0]); for (const q of g.men) if (q.act !== 'cheer') q.act = '';
      if (m && m.i > 2) P().outlet = true; // a big man hands the rebound to a guard
    }
    function inbound(team, x, y, wait = 1.5, stop = false) { start(team, 'inbound'); Object.assign(P(), {x, y, wait, stop, at: g.t}); g.ball.air = g.ball.by = null; }

    // ---------- Shooting ----------
    const three = m => { const h = hoop(m.team), r = len(m, h); return r > 23.75 || Math.abs(m.y) > 21.9; };
    function odds(m) { const r = len(m, hoop(m.team)), [, long, mid, rim] = ROLES[m.i], gap = gapOf(m), base = three(m) ? long * lim(1.5 - (r - 23.7) * .055, .1, 1) : r < 6 ? rim : mid + (r < 13 ? .04 : 0); return base * 1.08 * (human && !S[m.team] ? edge : 1) * (.58 + .42 * lim((gap - 1.5) / 5, 0, 1)); }
    function shoot(m) {
      const h = hoop(m.team), r = len(m, h), gap = gapOf(m), close = r < 9, dunk = close && r > 2 && (m.i > 1 || m.skill > 1.01) && gap > 2.1 && rnd() < .72, kind = dunk ? 'dunk' : close ? 'layup' : 'shoot'; face(m, h);
      P().try = {m, kind, at: g.t, r, gap, points: three(m) ? 3 : 2, p: dunk ? .95 : odds(m) + (close ? .1 : 0), x: m.x, y: m.y, off: close ? .5 : .46}; P().drive = P().screen = null; act(m, kind); if (close) leap(m, .92, dunk ? 3.1 : 2.3, .1); else leap(m, .62, m.i ? 1.7 : 1.9, .2);
      const foe = five(1 - m.team).sort((a, b) => len(a, m) - len(b, m))[0]; if (gap < 6) { act(foe, 'block'); leap(foe, .6, 2, .24); face(foe, m); }
    }
    function trying() { // from the first step of a shot until the ball leaves the hands
      const p = P(), q = p.try, m = q.m, h = hoop(m.team), d = dir(m.team), age = g.t - q.at, b = g.ball; if (q.mine && winding(q, age)) return; if (q.kind !== 'shoot') { const k = lim(age / q.off, 0, 1), x = h.x - d * (q.kind === 'dunk' ? 1.7 : 2.4), y = lim(q.y * .16, -1.8, 1.8); m.x = round(q.x + (x - q.x) * k); m.y = round(q.y + (y - q.y) * k); m.vx = m.vy = 0; if (Math.abs(q.x - x) + Math.abs(q.y - y) > 1) face(m, h); }
      Object.assign(b, {x: m.x, y: m.y, h: 7 + m.h}); if (age < q.off || GRACE && q.mine && !q.done) return; const foe = five(1 - m.team).sort((a, c) => len(a, m) - len(c, m))[0]; p.try = null; m.shots++; if (S[1 - m.team] && denied(q, S[1 - m.team])) return drop(m.x - d * (3 + rnd() * 9), m.y + bell() * 9, .8);
      if (q.kind !== 'dunk' && !q.green && q.gap < 3.4 && rnd() < (q.kind === 'layup' ? .12 : .04)) { tell(`Blocked by No. ${foe.num}!`); foe.blk++; if (q.mine) S[m.team].read = {text: 'Blocked', at: g.t}; cheer(1 - m.team, 2); noise('thump'); return drop(m.x - d * (3 + rnd() * 9), m.y + bell() * 9, .8); }
      const hacked = q.gap < 4.5 && rnd() < (q.kind === 'shoot' ? .025 : .17), hit = rnd() < q.p * (hacked && !q.green ? .55 : 1); p.done = {...q, hit, hacked}; if (hacked && !hit) m.shots--; if (hacked) { noise('whistle'); }
      if (q.kind === 'dunk') { Object.assign(b, {x: h.x, y: 0, h: 10.4}); return landed(); } send(round(h.x + (hit ? 0 : any([-.72, .72]))), round(hit ? 0 : any([-.7, .7]) + bell() * .3), hit ? 10.2 : 10.5, q.kind === 'layup' ? .34 : lim(.78 + q.r * .026, .8, 1.7), 'shot');
    }
    function landed() { // the shot reaches the rim
      const p = P(), q = p.done, m = q.m, d = dir(m.team), h = hoop(m.team), b = g.ball; p.done = null;
      if (q.hit) {
        g.score[m.team] += q.points; m.pts += q.points; m.made++; if (q.points === 3) m.threes++; if (p.feed?.to === m && q.at - p.feed.at < 4) p.feed.from.ast++; noise(q.kind === 'dunk' ? 'dunk' : 'swish'); g.net = g.t; tell(q.kind === 'dunk' ? any([`No. ${m.num} throws it down!`, `Slam dunk, No. ${m.num}!`]) : q.points === 3 ? any([`No. ${m.num} for three!`, `Three pointer by No. ${m.num}!`]) : q.kind === 'layup' ? `Layup by No. ${m.num}` : `No. ${m.num} hits the jumper`); cheer(m.team, m.team ? (q.points === 3 || q.kind === 'dunk' ? 1 : 0) : q.kind === 'dunk' ? 3 : q.points === 3 ? 2 : 1); if (q.points === 3 || q.kind === 'dunk') act(m, 'cheer');
        Object.assign(b, {x: h.x, y: 0, h: 9.4}); send(h.x + d * 1.5, bell() * 2, .4, .62, 'net'); if (q.hacked) { p.shots = {m, n: 1, plus: true}; return; } p.next = 1 - m.team; return; }
      if (q.hacked) { tell(`No. ${m.num} is fouled`); send(h.x - d * 6, bell() * 8, .4, 1, 'net'); p.shots = {m, n: q.points}; return; }
      noise('clang'); g.rim = g.t; const long = lim(q.r / 24, .35, 1.2); drop(h.x - d * (1.5 + rnd() * 9 * long), bell() * 10 * long, .72 + rnd() * .35);
    }

    // ---------- Free throws ----------
    function free({m, n, plus}) { g.phase = 'free'; g.at = g.t; g.team = m.team; g.ft = {m, left: n, of: n, plus, at: g.t, up: false}; g.ball.air = null; g.ball.by = null; for (const q of g.men) { q.act = ''; q.jump = null; } control(m); }
    function line() {
      const f = g.ft, m = f.m, u = S[m.team], d = dir(m.team), h = hoop(m.team), b = g.ball, age = g.t - f.at, slot = (depth, y) => [h.x - d * depth, y]; if (f.go === undefined) { f.go = true; const mates = five(m.team).filter(q => q !== m).reverse(), foes = five(1 - m.team).reverse(); f.spots = new Map([[m, slot(13.6, 0)], [foes[0], slot(1.5, -9.4)], [foes[1], slot(1.5, 9.4)], [mates[0], slot(5, -9.4)], [mates[1], slot(5, 9.4)], [foes[2], slot(8.6, -9.4)], [mates[2], slot(26, -9)], [mates[3], slot(26, 9)], [foes[3], slot(23, -4)], [foes[4], slot(23, 5)]]); }
      for (const [q, [x, y]] of f.spots) { run(q, x, y, 11); if (len(q, {x, y}) < 1) face(q, q === m || Math.abs(y) > 10 ? h : {x: h.x - d * 6, y: 0}); }
      if (b.air) { if (!fly()) return; if (b.air.kind === 'back') { b.air = null; b.by = m; f.at = g.t - 1.2; return; }
        b.air = null; f.left--; if (f.hit) { g.score[m.team]++; m.pts++; noise('swish'); g.net = g.t; tell(`${f.of - f.left} of ${f.of} at the line`); cheer(m.team, m.team ? 0 : 1); } else { noise('clang'); g.rim = g.t; tell('Free throw is no good'); }
        if (f.left > 0) { b.h = 9; send(m.x, m.y, 4.4, .8, 'back'); m.act = ''; return; } if (f.hit) { g.play = {}; return inbound(1 - m.team, -dir(1 - m.team) * 48.8, 4, 1.4); } start(m.team, 'loose'); for (const q of g.men) q.jump = null; return drop(h.x - d * (2 + rnd() * 6), bell() * 7, .8); }
      if (!f.up) { if (len(b, m) > 2 && age < 2.2) { b.h = 4; b.x = round(b.x + (m.x - b.x) * .08); b.y = round(b.y + (m.y - b.y) * .08); } else { b.by = m; f.up = true; } } else if (isUser(m) && !f.shot && age < 14) { if (f.wind) { const held = g.t - f.wind; if (held > .8 + GRACE || f.let !== undefined) { const {hit} = judge(f.let ?? .8, .52, .05 + u.talent * .03, .3 + u.talent * .45); f.hit = hit; f.wind = 0; f.let = undefined; u.meter = null; Object.assign(b, {x: m.x, y: m.y, h: 7.2}); send(h.x + (hit ? 0 : d * .8), hit ? 0 : any([-.7, .7]), 10.2, 1.08, 'shot'); f.at = g.t; } } } else if (age > (human ? 2 : 3.4) && len(m, {x: h.x - d * 13.6, y: 0}) < 1 && !f.shot) { f.shot = g.t; act(m, 'shoot'); leap(m, .5, .5, .2); } else if (f.shot && g.t - f.shot > .46) { f.shot = 0; f.hit = rnd() < .84 - m.i * .03; Object.assign(b, {x: m.x, y: m.y, h: 7.2}); send(h.x + (f.hit ? 0 : d * .8), f.hit ? 0 : any([-.7, .7]), 10.2, 1.08, 'shot'); }
    }

    // ---------- Offense ----------
    function decide(m) { // the one with the ball: shoot, drive, pass or wait
      const u = S[m.team]; if (locked && u && g.t - u.called < 1.6 && len(m, u.user) < 45) { u.called = -9; return pass(m, u.user); }
      const p = P(), h = hoop(), d = dir(g.team), r = len(m, h), mates = five(g.team).filter(q => q !== m), foes = five(1 - g.team), gap = gapOf(m), late = Math.min(g.shot / 2, g.clock / RUSH), worth = q => odds(q) * (three(q) ? 2.75 : 2) + (three(q) || len(q, h) < 9 ? 0 : .2), need = late < 1.1 ? 0 : late < 3 ? .75 : late < 7 ? 1 : 1.12; p.think = g.t + .22 + rnd() * .3;
      if (r < 30 && (worth(m) > need + bell() * .12 || (late < 1.1 && r < 40)) && (r < 27 || late < 1.1)) return shoot(m); if (p.stage === 'bring') return;
      const open = mates.map(q => ({q, w: worth(q) + (three(q) || len(q, h) < 8 ? .1 : -.1) - (foes.some(f => far(f, m, q) < 2.2 && len(f, m) > 3) ? .35 : 0) + (locked && isUser(q) ? .16 : 0) + bell() * .08})).sort((a, b) => b.w - a.w)[0], held = g.t - p.got;
      if (open.w > 1.12 && len(open.q, m) < 38) return pass(m, open.q); // somebody is wide open
      const ahead = foes.filter(f => far(f, m, h) < 3.4 && len(f, m) > 1).length; if (r < 30 && m.i < 4 && rnd() < (ahead < 2 ? .42 : .16) + (held > 1.5 ? .15 : 0)) { p.drive = {m, side: rnd() < .5 ? -1 : 1, at: g.t}; const own = foes[m.i]; if (rnd() < .5) own.stun = g.t + .35 + rnd() * .3; return; }
      if (!p.screen && m.i < 3 && r > 18 && rnd() < .3) { p.screen = {at: g.t, big: five(g.team)[4]}; return; }
      if (held > .9 && rnd() < .55) { const near = mates.filter(q => len(q, m) < 30 && len(q, h) < 32 && gapOf(q) > 3.2 && !foes.some(f => far(f, m, q) < 1.8 && len(f, m) > 3)); if (near.length) { p.passes++; return pass(m, any(near)); } }
    }
    function driving(m) { // straight at the rim, around whoever is in the way
      const p = P(), h = hoop(), r = len(m, h), foes = five(1 - g.team), wall = foes.filter(f => len(f, m) < 6 && len(f, h) < r + 1).sort((a, b) => len(a, m) - len(b, m))[0], side = p.drive.side; if (r < 7.4 || (r < 9 && gapOf(m) > 4)) { const crowd = foes.filter(f => len(f, m) < 5.5).length, kick = five(g.team).filter(q => q !== m && gapOf(q) > 6 && len(q, h) > 12); if (crowd > 1 && kick.length && rnd() < .6) return pass(m, any(kick)); return shoot(m); }
      if (g.t - p.drive.at > 2.4) { p.drive = null; if (r < 20 && gapOf(m) > 3) shoot(m); return; } let x = h.x, y = h.y; if (wall) { const d = len(wall, m) || 1, k = side * (6.5 - d) * .9; x += -(wall.y - m.y) / d * k * 1.6; y += (wall.x - m.x) / d * k * 1.6; } run(m, x, y, ROLES[m.i][0] * .93 * m.skill, false);
    }
    function attack() {
      const p = P(), d = dir(g.team), h = hoop(), o = five(g.team), b = g.ball, m = b.by, to = b.air?.to; if (p.stage === 'set' && g.t > p.stir) { // keep everyone moving
        p.stir = g.t + 1.7 + rnd() * 1.6; const idle = [0, 1, 2, 3].filter(i => o[i] !== m && o[i] !== to), a = any(idle), c = any(idle.filter(i => i !== a)); if (rnd() < .6 && c !== undefined) { [p.spots[a], p.spots[c]] = [p.spots[c], p.spots[a]]; if (rnd() < .5) p.via[a] = [4, 0]; } else p.spots[4] = [p.spots[4][0], -p.spots[4][1]]; }
      o.forEach((q, i) => { if (q === m || q === to || q === p.try?.m) return; let [a, y] = p.spots[i]; if (p.via[i]) { [a, y] = p.via[i]; if (len(q, {x: h.x - d * a, y}) < 4) delete p.via[i]; }
        if (p.screen?.big === q && m) { const foe = five(1 - g.team)[m.i]; if (g.t - p.screen.at > 2.2) p.screen = null; else if (len(q, foe) < 3) { q.act = 'screen'; foe.stun = g.t + .55; p.screen = null; p.spots[4] = [2.5, (rnd() < .5 ? -1 : 1) * 4]; p.drive = {m, side: m.y > q.y ? 1 : -1, at: g.t}; return; } else return run(q, foe.x + (foe.x - m.x) * .1, foe.y + (foe.y > 0 ? -1 : 1), 16); } if (q.act === 'screen') q.act = '';
        if (p.drive && len(q, h) < 9 && i === 4) { a = 3; y = q.y > 0 ? 9 : -9; } const back = (h.x - q.x) * d > 45; run(q, h.x - d * a, y, (back ? (p.fast ? 1 : .82) : .74) * ROLES[i][0] * q.skill); if (Math.abs(q.vx) + Math.abs(q.vy) < 3) face(q, b); });
      if (!m) return; if (p.try) return trying(); if (isUser(m)) return holding(m); if (p.drive) return driving(m);
      if (p.stage === 'bring') { if (p.outlet && p.t > .5) { const pg = o[rnd() < .75 ? 0 : 1]; if (p.t > 2.6 || (gapOf(pg) > 3 && len(pg, m) < 30 && !five(1 - g.team).some(f => far(f, m, pg) < 2 && len(f, m) > 3))) { p.outlet = false; return pass(m, pg); } } const x = h.x - d * p.spots[m.i][0], clear = five(1 - g.team).filter(f => (f.x - m.x) * d > -2).length; p.fast = clear < 3; if (clear < 2 && !p.outlet) { p.drive = {m, side: 1, at: g.t + 3}; return; } run(m, x, p.spots[m.i][1], (p.outlet ? 7 : p.fast ? 19.5 : 16.5) * m.skill); if ((h.x - m.x) * d < 29) { p.stage = 'set'; p.stir = g.t + .8; p.got = g.t; } if (g.t > p.think) decide(m); return; }
      const [a, y] = p.spots[m.i], wander = p.screen ? 0 : Math.abs(((g.t * .4 + m.i) % 2) - 1) * 4 - 2; run(m, h.x - d * Math.max(a, 3), y + wander, 8); face(m, h); if (g.t > p.think) decide(m);
    }

    // ---------- Defense: everyone stays between their own man and the hoop ----------
    function defend() {
      const p = P(), o = five(g.team), f = five(1 - g.team), h = hoop(), b = g.ball; f.forEach((q, i) => { const m = o[i], ball = m === b.by, r = len(m, h); let k = ball ? lim(3.4 / Math.max(r, 3.4), 0, .8) : lim(.13 + len(m, b) / 160, .13, .34), x = m.x + (h.x - m.x) * k, y = m.y + (h.y - m.y) * k; if (!ball && p.drive && i > 2 && len(q, h) < 16) { x = (p.drive.m.x + h.x * 2) / 3; y = p.drive.m.y / 3; } // the big men help at the rim
        const back = Math.abs(q.x - h.x) > Math.abs(m.x - h.x) + 1; run(q, x, y, ROLES[i][0] * q.skill * (back ? .98 : ball ? human ? S[g.team] ? .84 + .1 * edge : .86 : .78 : .74)); const near = len(q, m) < 9 && r < 32; if (Math.abs(q.vx) + Math.abs(q.vy) < 13 && r < 34) face(q, ball ? m : b); if (q.act === '' && near && ball) q.act = 'guard'; else if (q.act === 'guard' && !(near && ball)) q.act = ''; });
    }

    // ---------- One step of play ----------
    function playOn() {
      const p = P(), b = g.ball, o = five(g.team), d = dir(g.team); p.t += STEP;
      if (p.stage === 'inbound') { // the ball comes in from out of bounds
        const m = o[3], pg = o[0], spot = {x: p.x, y: p.y}, side = Math.abs(p.y) > SIDE; if (b.air) { if (fly()) return gain(b.air.to); } else if (!b.by) { b.h = Math.max(.4, b.h - .3); if (len(m, b) < 2.4 || p.t > 1.6) b.by = m; else { run(m, b.x, b.y, 15); } }
        if (b.by === m) { run(m, spot.x, spot.y, 13); if (len(m, spot) < 1.2) { face(m, pg); p.ready ??= p.t; if (p.t > p.wait && p.t - p.ready > .5 && len(pg, m) < 26) pass(m, pg); } if (p.t > 7) pass(m, pg); }
        const x = side ? lim(p.x, -40, 40) : -d * 34, y = side ? Math.sign(p.y) * 13 : -5; for (const q of o) if (q !== m && q !== b.air?.to) { if (q === pg) { run(q, x, y, 14); if (Math.abs(q.vx) < 3) face(q, m); } else run(q, hoop().x - d * (p.spots[q.i][0] + (side ? 0 : 8)), p.spots[q.i][1], 12.5); } if (b.air?.to === pg) run(pg, b.air.x, b.air.y, 14); defend(); return;
      }
      if (b.air) { const a = b.air, there = fly(); attack(); if (p.stage !== 'loose' && a.kind !== 'net') defend();
        if (a.kind === 'pass') { a.to.act = 'catch'; run(a.to, a.x, a.y, 17); face(a.to, {x: a.x0, y: a.y0}); if (there) { a.to.act = ''; gain(a.to); } return; }
        if (a.kind === 'shot') { const left = a.T - a.t; if (left < .5) for (const q of g.men) if (len(q, hoop()) < 16) run(q, q.x + (hoop().x - d * 4 - q.x) * .5, q.y * .75, 12); if (there) landed(); return; }
        if (a.kind === 'net') { if (!there) return; b.air = null; b.h = .4; if (p.shots) return free(p.shots); const t = p.next; return inbound(t, -dir(t) * 48.8, (bell() > 0 ? 1 : -1) * 4, .9); }
        const all = g.men.slice().sort((q, w) => len(q, a) - len(w, a)); all.slice(0, 6).forEach((q, i) => { run(q, a.x + (i % 3 - 1) * 1.6, a.y + (i >> 1) - 1, 18); if (i < 2 && a.T - a.t < .34 && a.h1 > 5 && !q.jump && len(q, a) < 5) { act(q, 'rebound'); leap(q, .6, 2.1); } }); for (const q of all.slice(6)) run(q, q.x + (a.x - q.x) * .2, q.y, 9);
        if (!there) return; const near = all.filter(q => len(q, a) < (a.h1 > 5 ? 4.6 : 3)); if (!near.length) { if (a.h1 > 5) { noise('thump'); return send(lim(a.x + (a.x - a.x0) * .3, -45, 45), lim(a.y + (a.y - a.y0) * .3, -23, 23), .5, .55, 'loose'); } return send(a.x, a.y, .5, .3, 'loose'); }
        const w = q => (isUser(q) ? g.t - (q.leapt ?? -9) < .75 ? 4 : 1.4 : 1) * (q.team === p.first ? 1 : 2.6) * (1 + q.i * .16) / (1 + len(q, a)); let pickAt = rnd() * near.reduce((n, q) => n + w(q), 0), got = near[0]; for (const q of near) { pickAt -= w(q); if (pickAt <= 0) { got = q; break; } } if (got.team === p.first && got.i > 1 && len(got, hoop()) < 7) tell(`Offensive rebound, No. ${got.num}`); p.stolen = false; for (const q of g.men) if (q.act === 'rebound') q.act = ''; return gain(got);
      }
      attack(); defend(); const m = b.by; if (g.phase !== 'play' || g.play !== p || !m || p.try) return;
      if ((p.stage === 'set' || p.stage === 'bring') && g.shot <= 0) { noise('buzzer'); m.tov++; tell('Shot clock violation'); return inbound(1 - g.team, lim(m.x, -28, 28), -26.6, 2.4, true); }
      if (p.stage === 'set' && rnd() < (human ? .0009 : .0022)) { noise('whistle'); tell(`Foul on No. ${five(1 - g.team)[m.i].num}`); const n = g.shot; inbound(g.team, lim(m.x, -40, 40), 26.6, 2.6, true); g.shot = Math.max(14, n); }
    }

    // ---------- Somebody is playing: hoops.js calls these ----------
    const control = m => { const u = m && !locked && S[m.team]; if (u) u.user = m; }, busy = m => m.stun > g.t || m.act === 'fall', live = () => human && g.phase === 'play' && !!P();
    function yours(u) { // once a step, before anybody moves: your player goes where the stick points
      const m = u.user, p = P(), b = g.ball, {x, y, sprint, stay} = u.pad, push = Math.sqrt(x * x + y * y), ball = b.by === m; u.manual = false; const going = sprint && push > .3; u.gas = lim(u.gas + (going ? -.075 : .13) * STEP, 0, 1); if (g.phase !== 'play') return;
      const thrower = p.stage === 'inbound' && m.team === g.team && (m.i === 3 || (m.i === 0 && b.air)); if (thrower || (b.air?.kind === 'pass' && b.air.to === m) || p.try?.m === m || (stay && m.team !== g.team) || (!ball && push < .12)) return; // the pass finds you, and with your hands off the stick your player knows what to do
      u.manual = true; if (g.t < (m.slide || 0)) { m.x = round(m.x + m.vx * STEP); m.y = round(m.y + m.vy * STEP); return; } const top = ROLES[m.i][0] * (.94 + u.talent * .1) * (going ? .84 + .2 * Math.min(1, u.gas * 3) : .7) * (ball ? .95 : 1), k = Math.min(1, push); if (push < .12) run(m, m.x, m.y, 0, true, true); else run(m, m.x + x / push * 20, m.y + y / push * 20, top * k, false, true); if (!ball && g.team !== m.team && Math.abs(m.vx) + Math.abs(m.vy) < 12) face(m, b);
    }
    function holding(m) { // you have the ball
      const p = P(), h = hoop(), d = dir(g.team), r = len(m, h), sp = Math.sqrt(m.vx * m.vx + m.vy * m.vy), close = r > .1 ? ((h.x - m.x) * m.vx - m.y * m.vy) / r : 0; p.outlet = false; if (p.stage === 'bring' && (h.x - m.x) * d < 29) { p.stage = 'set'; p.stir = g.t + .8; p.got = g.t - 1; } if (sp < 3 && r < 32) face(m, h); if (r < 20 && close > 9) p.drive ||= {m, side: 1, at: g.t}; else p.drive = null;
      const u = S[m.team], foe = five(1 - m.team).filter(q => len(q, m) < 2.9 && !busy(q))[0]; if (foe && sp > 13 && rnd() < .003 * edge * (u.gas < .2 ? 2.5 : 1)) { m.tov++; u.read = {text: 'Stripped', at: g.t}; strip(foe); } // dribbling hard into somebody can cost you the ball
    }
    function strip(m) { P().stolen = true; P().feed = null; act(m, ''); noise('thump'); gain(m); }
    function judge(held, ideal, wide, base) { // how well you timed it. wide: half of the green part of the meter
      const off = held - ideal, miss = Math.abs(off), green = miss <= wide, q = lim(1 - (miss - wide) / .24, 0, 1), word = green ? 'Perfect release' : miss < wide + .05 ? off < 0 ? 'Slightly early' : 'Slightly late' : off < 0 ? 'Early' : 'Late'; return {green, word, hit: green || rnd() < base * (.3 + .8 * q), p: green ? .99 : base * (.3 + .8 * q)}; }
    function wide(q) { // how big the green part is: open shots, good shooters and fresh legs get more of it
      const m = q.m, u = S[m.team], gap = gapOf(m), far = q.kind === 'shoot' ? q.r > 27 ? .45 : q.points === 3 ? .85 : 1 : 1.5; return (.034 + u.talent * .03) * (.35 + .65 * lim((gap - 1.8) / 4, 0, 1)) * far * (.65 + .35 * u.gas); }
    function wind(m) { // the shoot button goes down with the ball in your hands
      const u = S[m.team], p = P(), h = hoop(m.team), r = len(m, h), sp = Math.sqrt(m.vx * m.vx + m.vy * m.vy), close = r > .1 ? ((h.x - m.x) * m.vx - m.y * m.vy) / r : 0, gap = gapOf(m), near = r < 8.5 || (r < 13 && close > 11), away = r > .1 ? -((h.x - m.x) * u.pad.x - m.y * u.pad.y) / r : 0, dunk = near && r > 1.8 && (close > 10 || (r < 6 && m.i > 2)) && gap > 1.9 && (m.i > 1 || u.talent > .35) && u.gas > .12, kind = dunk ? 'dunk' : near ? 'layup' : 'shoot';
      const q = p.try = {m, kind, at: g.t, r, gap, points: three(m) ? 3 : 2, p: 0, x: m.x, y: m.y, off: kind === 'shoot' ? 9 : dunk ? .5 : .56, mine: true, fade: kind === 'shoot' && away > .4, ideal: kind === 'shoot' ? .52 : .36}; p.drive = p.screen = null; act(m, kind); face(m, h); if (near) leap(m, .92, dunk ? 3.1 : 2.3, .1); else { leap(m, .62, m.i ? 1.7 : 1.9, .2); m.vx *= .3; m.vy *= .3; }
      if (dunk) { q.p = gap > 3 ? .97 : .84; q.done = true; } else u.meter = {at: g.t, ideal: q.ideal, wide: wide(q), full: kind === 'shoot' ? .8 : .54}; u.read = null;
    }
    function winding(q, age) { // true while the ball is still in your hands
      const m = q.m, u = S[m.team], h = hoop(m.team), foe = five(1 - m.team).slice().sort((a, c) => len(a, m) - len(c, m))[0], gap = len(foe, m); if (q.done && q.off !== 9) return false; if (!q.met && age > (q.kind === 'shoot' ? .2 : .1) && gap < 6.5 && !busy(foe)) { q.met = true; if (rnd() < .55 + .25 * edge) { act(foe, 'block'); leap(foe, .6, 2, .04); face(foe, m); } }
      if (q.kind === 'shoot') { if (q.fade && age > .12) { const r = len(m, h) || 1; m.x = round(m.x - (h.x - m.x) / r * 6.5 * STEP); m.y = round(m.y + m.y / r * 6.5 * STEP); } Object.assign(g.ball, {x: m.x, y: m.y, h: 7 + m.h}); }
      const full = q.kind === 'shoot' ? .8 : .54; if (q.let === undefined && age < full + GRACE) return q.kind === 'shoot'; const held = q.let ?? full;
      const base = (odds(m) + (q.kind === 'layup' ? .1 : 0)) * (.8 + u.talent * .35) * (q.fade ? .9 : 1), j = judge(held, q.ideal, wide(q), base); q.gap = gap; q.done = true; q.green = j.green && !(gap < 1.7 && foe.h > .4 && rnd() < .4); q.p = q.green ? 1 : Math.min(j.p, base * 1.1); if (q.kind === 'shoot') q.off = 0; u.meter = null; u.read = {text: j.word, at: g.t, green: q.green, more: gap < 3 ? 'Smothered' : gap < 5 ? 'Contested' : 'Wide open'}; return false;
    }
    function denied(q, u) { // you jumped at somebody else's shot
      const m = u.user, d = len(m, q.m); if (g.t - (m.leapt ?? -9) > .6 || d > 5.5) return false; if (d < 4.6 && rnd() < (q.kind === 'dunk' ? .22 : .42) * (.7 + u.talent * .6)) { m.blk++; if (q.mine) S[q.m.team].read = {text: 'Blocked', at: g.t}; tell(`Blocked by No. ${m.num}!`); cheer(m.team, 3); noise('thump'); return true; } q.p *= .72; return false; }
    const DO = {}; // what each button does, for whoever pressed it: u is their side
    DO.press = u => { // the shoot button: shoot with the ball, jump without it
      const m = u.user, p = P(), f = g.ft; if (g.phase === 'tip') { u.tipAt = g.t; return; } if (g.phase === 'free') { if (f.m === m && f.up && !g.ball.air && !f.wind) { f.wind = g.t; act(m, 'shoot'); leap(m, .5, .5, .2); u.meter = {at: g.t, ideal: .52, wide: .05 + u.talent * .03, full: .8}; u.read = null; } return; }
      if (!live() || busy(m)) return; if (g.ball.by === m) { if (!p.try && p.stage !== 'inbound') wind(m); return; } if (g.team === u.team && !g.ball.air) { u.called = g.t; return; } if (m.jump || g.t - (m.leapt ?? -9) < .9) return; m.leapt = g.t; act(m, P().stage === 'loose' || g.ball.air?.kind === 'shot' ? 'rebound' : 'block'); leap(m, .62, 2.3); m.vx *= .6; m.vy *= .6; };
    DO.release = (u, held) => { // you let go of it, after holding it this long
      const f = g.ft, q = P()?.try; if (g.phase === 'free') { if (f.wind && f.m === u.user) { if (held < .17) { f.wind = 0; u.meter = null; f.m.jump = null; f.m.act = ''; } else f.let = held; } return; } if (!q?.mine || q.m !== u.user || q.let !== undefined || q.done) return;
      if (q.kind !== 'shoot' || held >= .17) { q.let = held; return; } const m = q.m, foe = five(1 - u.team).slice().sort((a, c) => len(a, m) - len(c, m))[0]; P().try = null; u.meter = null; m.jump = null; act(m, 'fake'); if (len(foe, m) < 7 && !busy(foe) && rnd() < .3 + u.talent * .25) { act(foe, 'block'); leap(foe, .6, 2.1, .05); foe.stun = g.t + 1; u.read = {text: 'He bit on the fake', at: g.t}; } };
    DO.pass = (u, to, lob) => { // to: one of your men, or nobody to throw it where the stick points. lob: up at the rim for a dunk
      const m = u.user, p = P(); if (!live()) return false; if (g.ball.by !== m) { if (g.team === u.team) u.called = g.t; return false; } if (p.stage === 'inbound') return false; if (p.try) { if (!p.try.mine || p.try.kind === 'dunk' || g.t - p.try.at > .45) return false; p.try = null; u.meter = null; } const h = hoop(u.team), mates = five(u.team).filter(q => q !== m), {x, y} = u.pad, push = Math.sqrt(x * x + y * y);
      if (lob) { to = mates.filter(q => len(q, h) < 17 && q.i > 1).sort((a, c) => gapOf(c) - len(c, h) * .2 - gapOf(a) + len(a, h) * .2)[0]; if (!to || len(m, h) > 40) return DO.pass(u, null); pass(m, {...to, x: h.x - dir(u.team) * 3, y: to.y * .3, vx: 0, vy: 0}, 1.35); const a = g.ball.air; if (a.to.team === u.team) { a.to = p.feed.to = to; control(to); to.oop = g.t; } else p.feed.to = a.to; return true; }
      const ux = push > .3 ? x / push : Math.cos(m.a), uy = push > .3 ? y / push : Math.sin(m.a), score = q => { const d = len(q, m) || 1; return ((q.x - m.x) * ux + (q.y - m.y) * uy) / d * 3 + Math.min(gapOf(q), 8) * .12 - d * .03; }; to ||= mates.sort((a, c) => score(c) - score(a))[0]; pass(m, to); return true; };
    DO.move = (u, kind, side = 1) => { // a dribble move. side: 1 or -1, to the right or the left of where your player faces
      const m = u.user, p = P(), b = g.ball; if (!live() || b.by !== m || p.try || p.stage === 'inbound' || busy(m) || g.t < (m.next || 0)) return; const h = hoop(u.team), r = len(m, h) || 1, sp = Math.sqrt(m.vx * m.vx + m.vy * m.vy), ux = kind === 'back' || sp < 4 ? (h.x - m.x) / r : m.vx / sp, uy = kind === 'back' || sp < 4 ? -m.y / r : m.vy / sp, tired = u.gas < .15; m.next = g.t + .42; act(m, kind); m.side = side; u.gas = Math.max(0, u.gas - .07);
      const [fore, over, T] = {cross: [7, 14, .2], spin: [12, 11, .26], hesi: [2, 0, .2], back: [-17, 0, .26]}[kind]; m.vx = round(ux * fore - uy * over * side); m.vy = round(uy * fore + ux * over * side); m.slide = g.t + T; noise('squeak');
      const foe = five(1 - u.team).filter(q => len(q, m) < 7).sort((a, c) => len(a, m) - len(c, m))[0]; if (!foe) return; if (tired && len(foe, m) < 3.6 && rnd() < .22) { m.tov++; u.read = {text: 'Too tired to protect it', at: g.t}; return strip(foe); } if (busy(foe)) return; const beat = (.34 + u.talent * .3) * (m.last === kind ? .6 : 1) / edge; m.last = kind; if (rnd() > beat) return; foe.stun = g.t + .55 + rnd() * .35; if (rnd() < .05 + u.talent * .07) { act(foe, 'fall'); foe.stun = g.t + 1.6; foe.vx = foe.vy = 0; tell(`No. ${m.num} breaks some ankles!`); u.read = {text: 'Ankle breaker!', at: g.t, green: true}; cheer(u.team, 3); } };
    DO.swipe = u => { // reach for the ball, or for a pass going by
      const m = u.user, p = P(), b = g.ball; if (!live() || g.team === u.team || busy(m) || g.t < (m.next || 0)) return; m.next = g.t + .65; act(m, 'steal'); if (b.air?.kind === 'pass' && b.air.to.team !== u.team) { if (len(m, b) < 7 && far(m, b, b.air) < 3.8 && rnd() < .5 + u.talent * .3) strip(m); return; }
      const q = b.by; if (!q || p.stage === 'inbound' || p.try || len(q, m) > 4.2) return; if (rnd() < (.11 + u.talent * .13) * (p.drive ? 1.35 : 1)) { q.tov++; return strip(m); } if (rnd() < .13) { noise('whistle'); tell(`Foul on No. ${m.num}`); const n = g.shot; inbound(g.team, lim(q.x, -40, 40), 26.6, 1.6, true); g.shot = Math.max(14, n); return; } m.stun = g.t + .4; };
    DO.swap = u => { if (!live() || locked || g.team === u.team && !g.ball.air) return; const spot = g.ball.air || g.ball; u.user = five(u.team).filter(q => q !== u.user).sort((a, c) => len(a, spot) - len(c, spot))[0]; };
    DO.pick = u => { const p = P(); if (live() && g.ball.by === u.user && u.user.i !== 4 && !p.screen && p.stage === 'set') p.screen = {at: g.t, big: five(u.team)[4]}; };
    DO.call = u => { u.called = g.t; };
    for (const k in DO) g[k] = (...q) => S[you] ? DO[k](S[you], ...q) : false; g.order = (team, k, ...q) => S[team] && Object.hasOwn(DO, k) ? DO[k](S[team], ...q) : false; // g.order is for versus.js: the same buttons, for either side
    g.stats = () => { const all = locked ? [mine.user] : human ? five(you) : [], sum = k => all.reduce((n, m) => n + m[k], 0); return Object.fromEntries(['pts', 'reb', 'ast', 'stl', 'blk', 'threes', 'made', 'shots', 'tov'].map(k => [k, sum(k)])); };

    // ---------- Every step ----------
    function tip() { // the two centers jump for it
      const age = g.t - g.at, b = g.ball; for (const m of g.men) { const d = dir(m.team), [x, y] = m.i === 4 ? [-d * 2, 0] : [[-d * 13, 0], [-d * 5, -12], [-d * 5, 12], [d * 9, m.team ? 9 : -9]][m.i]; run(m, x, y, 9); if (len(m, {x, y}) < 1.4) face(m, {x: 0, y: 0}); }
      if (b.air) { if (!fly()) return; if (b.air.kind === 'toss') { const timed = u => u && g.t - (u.tipAt ?? -9) < .45 ? .28 : 0, team = rnd() < (human ? (versus ? .5 : .4) + timed(S[0]) - timed(S[1]) : .5) ? 0 : 1, to = five(team)[0]; start(team, 'bring'); b.air = null; noise('thump'); send(to.x, to.y, 4.4, .7, 'pass', {to}); tell(`${names[team]} win the tip`); g.first = team; } return; }
      Object.assign(b, {x: 0, y: 0, h: 5}); if (age > 3.8) { noise('whistle'); send(0, 0, 10.6, 1, 'toss'); for (const t of [0, 1]) { const c = five(t)[4]; act(c, 'rebound'); leap(c, .8, 2.6, .6); } }
    }
    function buzzer() {
      noise('buzzer'); g.ball.by = null; g.ball.air = null; g.at = g.t; for (const m of g.men) { m.act = ''; m.jump = null; m.h = 0; } const [a, b] = g.score;
      if (g.quarter >= 4 && a !== b) { g.over = true; g.phase = 'over'; g.won = a > b ? 0 : 1; tell(`${names[g.won]} win!`); cheer(g.won, g.won ? 1 : 3); for (const m of five(g.won)) act(m, 'cheer'); return; }
      g.phase = 'break'; g.clock = 0; tell(g.quarter >= 4 ? 'Tied up. Overtime!' : g.quarter === 2 ? 'Halftime' : `End of the ${ORD[g.quarter]} quarter`); cheer(0, 1);
    }
    function rest() { // between quarters everyone walks over to their bench
      const age = g.t - g.at, long = human ? 4 : g.quarter === 2 ? 11 : 7; Object.assign(g.ball, {x: 0, y: -21, h: .4}); for (const m of g.men) { if (age < long - 3) { run(m, (m.team ? 1 : -1) * (15 + m.i * 4), -22 + (m.i % 2) * 2, 7); if (Math.abs(m.vx) < 1.5) face(m, {x: (m.team ? 1 : -1) * 23, y: -30}); } else run(m, (m.team ? 1 : -1) * (4 + m.i * 3), m.i * 4 - 8, 10); }
      if (age < long) return; g.quarter++; g.clock = g.quarter > 4 ? human ? LONG / 2 : 300 : LONG; inbound(g.quarter === 4 || g.quarter > 4 ? g.first : 1 - g.first, 0, 26.6, 1.6, true);
    }
    function step() {
      g.t = round(g.t + STEP); for (const u of S) if (u) yours(u); for (const m of g.men) if (m.jump) { const u = (g.t - m.jump.at) / m.jump.T; m.h = u <= 0 ? 0 : u >= 1 ? 0 : round(4 * m.jump.H * u * (1 - u)); if (u >= 1) { m.jump = null; if (['shoot', 'layup', 'dunk', 'block', 'rebound', 'fall'].includes(m.act)) m.act = ''; } } for (const m of g.men) if (m.act === 'cheer' && !g.over && g.t - m.actAt > 1.3 || m.act === 'pass' && g.t - m.actAt > .35 || BRIEF[m.act] < g.t - m.actAt) m.act = '';
      if (g.over) { for (const m of g.men) run(m, m.x, m.y, 0); return; } const was = g.phase;
      if (was === 'tip') tip(); else if (was === 'free') line(); else if (was === 'break') rest(); else if (was === 'play') playOn();
      const b = g.ball, m = b.by; if (m) { b.x = m.x; b.y = m.y; b.a = m.a; if (!P()?.try) b.h = 3.4; } if (was !== 'break') apart(); for (const q of g.men) { const out = g.phase === 'play' && P().stage === 'inbound' && q === five(g.team)[3]; if (!out) { q.x = lim(q.x, -47, 47); q.y = lim(q.y, -25, 25); } }
      if (g.phase !== 'play') return; const p = P(); if (!(p.stage === 'inbound' && p.stop && !b.air)) g.clock = Math.max(0, round(g.clock - STEP * PACE)); if (p.stage === 'set' || p.stage === 'bring') { if (b.air?.kind !== 'shot') g.shot = Math.max(0, round(g.shot - STEP * (human ? PACE : 2))); }
      if (g.clock <= 0 && !p.try && !p.done && !p.shots) buzzer();
    }
    const time = () => { const c = Math.ceil(g.clock); return `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`; }, period = () => g.quarter > 4 ? 'OT' : 'Q' + g.quarter;
    g.step = step; g.dir = dir; g.time = time; g.period = period; g.dribbling = () => { const m = g.ball.by, p = P(); return !!m && g.phase === 'play' && !p.try && p.stage !== 'inbound' && !p.outlet && (p.stage === 'bring' || !!p.drive || g.t - p.got > .45); };
    g.title = () => `${names[0]} ${g.score[0]}, ${names[1]} ${g.score[1]}`; g.best = team => five(team).reduce((a, b) => b.pts > a.pts ? b : a);
    g.text = () => g.over ? `Final. ${g.note}` : `${period()} ${time()}. ${g.phase !== 'play' || g.t - g.noteAt < 3.2 ? g.note : `${names[g.team]} ball`}`;
    return g;
  }
  return {create, STEP, HALF, SIDE, RIM};
})();
if (typeof module !== 'undefined') module.exports = basketball;

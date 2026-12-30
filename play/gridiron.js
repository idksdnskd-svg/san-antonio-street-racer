'use strict';
// A football game that plays itself: 11 on 11, kickoffs, runs, passes, punts, field goals and a clock. football.js starts one and football3d.js draws it.
// Everything is in yards from the middle of the field, x along it and y across it. The same seed always gives the same game, so friends who
// start together see the same plays. When you play quarterback (you: your team's number), quarterback.js calls the plays and moves the ball carrier.
// Two friends can play each other (opt.versus). Whoever has the ball plays as always, and the other one calls the defense and runs one defender: see "Playing defense" and versus.js.
// For friends to see the same game, nothing in here may use Math.random, Math.sin (it can differ between phones), the clock or anything about the player
const gridiron = (() => {
  const STEP = 1 / 30, HALF = 50, SIDE = 26.67, FULL = 900, RUSH = 10, EASY = 8; // FULL: seconds in a quarter. RUSH: how much faster the game clock runs than a real one, in a game you watch. EASY: the same in a game you play, slower so that you get more plays
  const G = 10.7, round = v => Math.round(v * 1e4) / 1e4, len = (a, b) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)), lim = (v, a, b) => Math.max(a, Math.min(b, v)); // rounding keeps different phones and computers in step
  // Who plays where, as [yards behind the ball, yards across]
  const OFF = [['QB', 5, 0, 6.6], ['RB', 5.4, 2.6, 8.3], ['C', .8, 0, 5], ['G', 1, -1.9, 5], ['G', 1, 1.9, 5], ['T', 1.3, -3.8, 5], ['T', 1.3, 3.8, 5], ['WR', 1, -19, 8.8], ['WR', 1.4, 19, 8.8], ['SL', 1.6, 11.5, 8.5], ['TE', 1.2, 5.9, 7.6]];
  const DEF = [['DE', -1.3, -5, 6], ['DT', -1.2, -1.4, 5.4], ['DT', -1.2, 1.4, 5.4], ['DE', -1.3, 5.6, 6], ['LB', -5, -4.4, 7.6], ['LB', -4.8, .4, 7.6], ['LB', -5, 5.2, 7.6], ['CB', -6, -18.6, 8.6], ['CB', -6, 18.6, 8.6], ['S', -7.5, 11, 8.4], ['S', -13, -4, 8.5]];
  // Pass routes: how far downfield, then how far toward the middle, for each turn
  const ROUTES = {go: [[34, 0]], slant: [[4, 0], [15, 10]], out: [[10, 0], [12, -6]], post: [[12, 0], [28, 9]], curl: [[12, 0], [9.5, 1]], cross: [[6, 0], [9, 26]], corner: [[11, 0], [22, -8]], flat: [[2, -7], [6, -9]], seam: [[24, 2]],
    hitch: [[5.5, 0], [4.5, .5]], dig: [[12, 0], [13, 20]], fade: [[8, -2], [32, -4]], wheel: [[1, -8], [7, -11], [28, -12]], screen: [[-2.5, -5], [-2, -8]]}; // this row is only for the plays you call
  const ORD = ['1st', '2nd', '3rd', '4th'];

  const path = (i, y, route) => { const side = i === 1 ? -1 : y > 0 ? -1 : 1; return ROUTES[route].map(([x, u]) => [x, y + side * u]); }; // where a route goes, from a receiver who starts y yards across from the ball
  const MOVES = {juke: [.42, .42], spin: [.5, .42], stiff: [.6, .46], hurdle: [.55, .42], dive: [.34, 1]}; // how long each takes, and how likely a tackler still brings you down

  // opt is for the story, and only for games you play alone. quarter: seconds on the clock. edge and help: how good the other team and your own team are, 1 is normal. burn: how fast the clock runs while the other team has the ball. aim: how far your throws stray, 1 is normal.
  // start: begin in the middle of a game, {quarter, clock, score, spot: yards from your own goal line when you have the ball. Without it there is a kickoff}. last: the quarter it ends after. loud: the crowd is too loud to change the play at the line.
  // drill: practice from the same spot over and over, {spot, defense: 'none', 'cover' or 'rush', plays, over: () => true when it is finished, log: what happened on each play}
  // versus: a friend plays the other team, on their own page with their own you. Nothing that happens may then depend on you. aims: how far each one's throws stray
  // star: you are one player for the whole game, {role: a key of ROLES, speed, acc, arm, moves, hands, tackle, stam: 0 to 99, 60 is normal}. The computer runs everybody else, and calls the plays unless you are the quarterback.
  // drive: the game ends when the team that starts with the ball loses it or scores. start.theirs: that is the other team. style: how often the other team passes, 0 to 1
  const ROLES = {QB: 0, RB: 1, WR: 7, LB: 5, CB: 7}, WIND = 8 * STEP; // where each one plays, by place in OFF or DEF. WIND: from the start of a throw until the ball leaves the hand, the same as RELEASE in footballer3d.js
  function create(seed, names, you = -1, opt = {}) {
    const star = you >= 0 && opt.star || null, role = star ? star.role : 'QB', solo = !!star && role !== 'QB', guards = solo && /LB|CB/.test(role), hero = m => !!star && m.team === you && m.i === ROLES[role], over60 = k => star ? star[k] - 60 : 0; // guards: you play defense
    const QUARTER = opt.quarter || FULL, {drill} = opt, versus = you >= 0 && !!opt.versus, human = team => versus || (guards ? team !== you : team === you);
    let s = seed >>> 0; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, any = l => l[Math.floor(rnd() * l.length)], bell = () => rnd() + rnd() + rnd() - 1.5;
    const g = {t: 0, seed, quarter: 1, clock: QUARTER, score: [0, 0], team: 0, spot: 0, lane: 0, down: 1, goal: 10, phase: 'line', at: 0, note: 'Kickoff is next', plays: 0, cheer: 0, loud: 0, over: false, play: null, ball: {x: 0, y: 0, h: 0, a: 0, by: null, air: null}, men: [],
      you, versus, huddle: false, away: false, pick: null, hike: false, fling: null}; // the second line is only for playing quarterback. away: a play that nobody calls, or the computer does
    // What belongs to whoever plays each team. pad: where they push, in field directions. On defense, user is the defender they run and call the defense they picked. g.pad, g.wind and so on are yours
    const S = [0, 1].map(team => ({team, pad: {x: 0, y: 0, sprint: false}, wind: 1, move: null, moved: -9, grab: -9, user: null, manual: false, call: '', lunge: -9})), mine = S[Math.max(0, you)]; g.sides = S; g.solo = solo; g.guards = guards; g.role = role; for (const k of ['pad', 'wind', 'move', 'moved', 'grab']) Object.defineProperty(g, k, {get: () => mine[k], set: v => { mine[k] = v; }, enumerable: true});
    for (const team of [0, 1]) for (let i = 0; i < 11; i++) g.men.push({team, i, x: (i - 5) * 3, y: team ? 24 : -24, vx: 0, vy: 0, a: 0, step: rnd() * 6, skill: .95 + rnd() * .1, act: '', actAt: 0, down: false, stun: 0, tx: 0, ty: 0});
    if (opt.edge) for (const m of g.men) m.skill *= m.team === you ? opt.help || 1 : opt.edge; g.drill = drill;
    g.receive = rnd() < .5 ? 0 : 1; if (you >= 0 && !versus) g.receive = you; // who gets the first kickoff
    const dir = team => (team ? -1 : 1) * (g.quarter < 3 ? 1 : -1), off = () => g.men.filter(m => m.team === g.team), def = () => g.men.filter(m => m.team !== g.team), P = () => g.play;
    const act = (m, a) => { m.act = a; m.actAt = g.t; }, cheer = (team, n) => { g.cheer = g.t; g.loud = n; g.fan = team; };

    // ---------- Moving ----------
    function run(m, x, y, v, hold, grip = 16, own = false) { // head for a spot. hold: slow down on arrival
      if (!own && S[m.team].manual && S[m.team].user === m) return; // a friend is moving this one
      if (m.stun > g.t || m.down) { m.vx = round(m.vx * .8); m.vy = round(m.vy * .8); m.x = round(m.x + m.vx * STEP); m.y = round(m.y + m.vy * STEP); return; }
      const dx = x - m.x, dy = y - m.y, d = Math.sqrt(dx * dx + dy * dy), want = d < .15 ? 0 : hold ? Math.min(v, d * 4) : v, ux = d ? dx / d * want : 0, uy = d ? dy / d * want : 0, ax = ux - m.vx, ay = uy - m.vy, k = Math.min(1, grip * STEP / (Math.sqrt(ax * ax + ay * ay) || 1));
      m.vx = round(m.vx + ax * k); m.vy = round(m.vy + ay * k); m.x = round(m.x + m.vx * STEP); m.y = round(m.y + m.vy * STEP); const sp = Math.sqrt(m.vx * m.vx + m.vy * m.vy); m.step = round(m.step + sp * STEP * 1.05); if (sp > .8) m.a = round(Math.atan2(m.vy, m.vx));
    }
    const face = (m, x, y) => { m.a = round(Math.atan2(y - m.y, x - m.x)); };
    function apart() { for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) { const a = g.men[i], b = g.men[j]; if (a.down || b.down) continue; const dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy; if (q > 1.1 || q === 0) continue; const d = Math.sqrt(q), k = (1.05 - d) / 2 / d; a.x = round(a.x - dx * k); a.y = round(a.y - dy * k); b.x = round(b.x + dx * k); b.y = round(b.y + dy * k); } }

    // ---------- Between plays ----------
    function lineUp(kind) { // where all 22 stand before the snap
      const o = off(), d = def(), f = dir(g.team); g.kind = kind; g.phase = 'line'; g.at = g.t; for (const u of S) { u.manual = false; u.call = ''; u.user = versus ? g.men[u.team * 11 + 5] : solo && u.team === you ? g.men[you * 11 + ROLES[role]] : null; } g.ball.air = null; g.ball.by = null; Object.assign(g.ball, {x: g.spot, y: g.lane, h: .2}); for (const m of g.men) { m.down = false; m.stun = 0; m.act = ''; }
      const put = (m, back, y) => { m.tx = g.spot - f * back; m.ty = lim(g.lane + y, -25.6, 25.6); };
      if (kind === 'kickoff') { // the team in g.team kicks from its own 35
        o.forEach((m, i) => i ? put(m, 1.4, (i - 5.5) * 4.6) : put(m, 9, -2)); d.forEach((m, i) => i < 5 ? put(m, -11, (i - 2) * 8) : i < 9 ? put(m, -26, (i - 6.5) * 9) : put(m, -52 - (i - 9) * 7, (i - 9) * 7 - 3)); return;
      }
      if (kind === 'fg' || kind === 'xp') { o.forEach((m, i) => i === 0 ? put(m, 7, .6) : i === 1 ? put(m, 10, -2) : put(m, .9 + Math.abs(i - 6) * .1, (i - 6) * 1.55)); d.forEach((m, i) => i < 8 ? put(m, -1.2, (i - 3.5) * 1.7) : put(m, -5, (i - 9) * 6)); return; }
      OFF.forEach(([, back, y], i) => put(o[i], back, y)); DEF.forEach(([, back, y], i) => put(d[i], back, y)); if (kind === 'punt') { put(o[0], 13, 0); put(o[1], 6, 2); d[10].tx = lim(g.spot + f * 41, -47, 47); d[10].ty = 0; }
      const wall = f * HALF; for (const m of d) if ((m.tx - wall) * f > 6) m.tx = wall + f * 6; // nobody lines up behind the end zone
      if (drill) for (const m of g.men) { const sits = m.team !== g.team && (drill.defense === 'none' || drill.defense === 'cover' && m.i < 5); if (sits) { m.stun = 1e9; m.x = m.tx = g.spot + (m.i - 3) * 1.6; m.y = m.ty = 31; m.vx = m.vy = 0; } }
    }
    function again() { g.team = you; g.spot = drill.spot || 0; g.lane = 0; g.clock = QUARTER; firstDown(); next(); } // the next try of a drill
    function choose() { // what the offense calls
      const f = dir(g.team), left = HALF - g.spot * f, late = (g.quarter === 4 || g.quarter === 2) && g.clock < 200, behind = g.score[g.team] < g.score[1 - g.team];
      if (g.down === 4 && !(g.quarter === 4 && g.clock < 260 && behind && g.score[1 - g.team] - g.score[g.team] > 3)) { if (left < 36) return 'fg'; if (!(g.goal < 2 && left < 60 && rnd() < .5)) return 'punt'; }
      const pass = (g.goal > 7 ? .68 : g.goal < 3 ? .3 : .54) + (opt.style !== undefined && g.team !== you ? (opt.style - .55) * .8 : 0) + (solo && g.team === you ? role === 'WR' ? .16 : -.2 : 0); return rnd() < pass + (late && behind ? .25 : 0) ? 'pass' : 'run';
    }
    const WIDE = ['go', 'slant', 'out', 'post', 'curl', 'corner', 'cross', 'dig', 'hitch'];
    function coach(kind) { // when you are a runner or a receiver, the computer picks the play before you line up, so that you can see where to go
      if (kind === 'run') return {hole: any([-8, -4, -2, 1, 3, 8, 12])}; const deep = g.goal > 12; return {routes: {7: deep ? any(['go', 'post', 'dig', 'corner', 'curl']) : any(WIDE), 8: any(WIDE), 9: any(['slant', 'out', 'curl', 'cross', 'seam']), 10: any(['seam', 'out', 'curl', 'cross']), 1: role === 'RB' ? any(['flat', 'screen', 'wheel', 'flat']) : 'flat'}};
    }
    function next(kind) { if (opt.drive && g.plays && (kind === 'kickoff' || g.team !== g.opened)) return finish(); if (you < 0) return lineUp(kind || choose()); if (solo && !kind && human(g.team)) { const k = choose(); g.away = /fg|punt/.test(k); g.huddle = g.hike = false; g.pick = !g.away && !guards ? coach(k) : null; return lineUp(k); } g.away = !!kind || !human(g.team); g.huddle = !g.away; g.hike = false; g.pick = null; lineUp(kind || (g.away ? choose() : 'pass')); }
    const yours = () => you >= 0 && !g.away;
    function firstDown() { const left = HALF - g.spot * dir(g.team); g.down = 1; g.goal = Math.min(10, left); }
    function turnover(x) { g.team = 1 - g.team; g.spot = lim(x, -49, 49); firstDown(); }
    function kickoff(team) { g.team = team; g.spot = -15 * dir(team); g.lane = 0; next('kickoff'); }

    // ---------- The snap ----------
    function snap() {
      const f = dir(g.team), o = off(), d = def(); g.phase = 'play'; g.at = g.t; g.plays++; g.play = {kind: g.kind, f, t: 0, from: g.spot, carrier: null, thrown: false, blocks: new Map(), shed: new Map(), miss: new Map(), lane: g.lane, first: g.team};
      const p = P(); for (const m of g.men) m.act = ''; p.mine = yours() && !!g.pick && !solo; p.solo = yours() && solo; g.fling = null; for (const u of S) u.move = null; const call = versus || guards ? S[1 - g.team].call : ''; p.call = call; if (p.mine) { p.side = g.team; p.blitz = versus ? call === 'blitz' : drill ? drill.defense === 'rush' : rnd() < .22; g.clock = Math.max(1, g.clock - (opt.drive ? 8 : 25)); } if (p.solo) { p.side = g.team; p.blitz = call === 'blitz'; g.clock = Math.max(1, g.clock - (opt.drive ? 8 : 25)); }
      const picked = p.mine || p.solo && g.pick; if (picked && g.kind === 'run') p.hole = g.lane + (g.pick.hole || 0); else if (g.kind === 'run') p.hole = g.lane + any([-8, -3, -1, 1, 3, 8]) + bell(); if (g.kind === 'pass' || g.kind === 'run') g.ball.by = o[0];
      if (g.kind === 'pass') { const wide = ['go', 'slant', 'out', 'post', 'curl', 'corner', 'cross'], deep = g.goal > 12; p.routes = new Map([[o[7], any(wide)], [o[8], any(wide)], [o[9], any(['slant', 'out', 'curl', 'cross', 'seam'])], [o[10], any(['seam', 'out', 'curl', 'cross'])], [o[1], 'flat']]); if (deep) p.routes.set(o[7], 'go'); if (picked) p.routes = new Map(Object.entries(g.pick.routes).map(([i, route]) => [o[i], route])); p.legs = new Map(); p.wait = 1.35 + rnd() * .7; p.start = new Map([...p.routes.keys()].map(m => [m, {x: m.x, y: m.y}])); }
      if (p.mine && g.pick.keeper) carry(o[0]);
      if (g.kind === 'punt') g.ball.by = o[0]; if (g.kind === 'fg' || g.kind === 'xp') Object.assign(g.ball, {x: g.spot - f * 7, y: g.lane, h: .3});
    }
    const throwTo = (x, y, T, h1 = 1.4, h0 = 2) => { const b = g.ball; b.by = null; b.air = {x0: b.x, y0: b.y, h0, x, y, h1, T, t: 0}; };
    function flyBall() { const b = g.ball, a = b.air; a.t += STEP; const k = Math.min(1, a.t / a.T); b.x = round(a.x0 + (a.x - a.x0) * k); b.y = round(a.y0 + (a.y - a.y0) * k); b.h = round(a.h0 + (a.h1 - a.h0) * k + G / 2 * a.T * a.T * k * (1 - k)); b.a = round(Math.atan2(a.y - a.y0, a.x - a.x0)); return k === 1; }
    function carry(m, team = g.team) { const p = P(); g.ball.by = m; g.ball.air = null; p.carrier = m; p.side = team; p.got = p.t; m.act = 'carry'; if (versus) { const u = S[1 - team]; if (!u.user || u.user.down || len(u.user, m) > 14) nearest(u, m); } }
    const end = (x, y, result) => { const p = P(); p.done = true; g.phase = 'dead'; g.at = g.t; p.x = x; p.y = lim(y, -25, 25); result(p); };

    // ---------- Blocking, chasing and tackling ----------
    function block(m, foes, home) { // get in front of the closest rusher that nobody else has
      const p = P(); let foe = p.blocks.get(m); if (!foe || foe.down || (p.shed.get(foe) || 0) > p.t || len(foe, m) > 9) { const taken = new Set(p.blocks.values()); foe = foes.filter(q => !q.down && !taken.has(q) && !((p.shed.get(q) || 0) > p.t)).sort((a, b) => len(a, m) - len(b, m))[0]; if (foe && len(foe, m) < 8) p.blocks.set(m, foe); else { p.blocks.delete(m); foe = null; } }
      if (!foe) return run(m, home.x, home.y, 5, true); const x = foe.x + (home.x - foe.x) * .22, y = foe.y + (home.y - foe.y) * .22; run(m, x, y, 7 * m.skill, true); face(m, foe.x, foe.y); if (len(m, foe) < 1.5) m.act = 'block';
    }
    const held = q => { const p = P(); if ((p.shed.get(q) || 0) > p.t) return false; for (const [m, foe] of p.blocks) if (foe === q && !m.down && len(m, q) < 1.55) return true; return false; };
    function chase(m, who, v, luck) { // run to where the ball carrier will be, unless somebody is in the way
      if (hero(m)) luck *= 1.5 + over60('tackle') * .02; const p = P(), caught = held(m), d = len(m, who), lead = lim(d / 9, 0, 1.6); if (caught && rnd() < luck * STEP * (p.mine && p.kind === 'pass' && !p.catch ? .3 : 1)) p.shed.set(m, p.t + 2.5); const quick = v * m.skill; if (caught) run(m, m.x + (p.kind === 'run' ? p.f * 2 : (who.x - m.x) * .3), m.y + (who.y - m.y) * .2, p.kind === 'run' ? 1.5 : .8); else run(m, who.x + who.vx * lead, who.y + who.vy * lead, quick); if (caught) m.act = 'block'; else if (m.act === 'block') m.act = '';
    }
    const moving = (u = mine) => u.move && g.t - u.move.t < MOVES[u.move.kind][0] ? u.move.kind : '';
    function push(m, top) { // you run with this player
      const u = S[m.team], c = u.pad, k = Math.min(1, Math.sqrt(c.x * c.x + c.y * c.y)), fast = c.sprint && k > .3 && u.wind > 0; const me1 = hero(m); u.wind = lim(u.wind + (fast ? -.34 * (me1 ? 1 - over60('stam') * .011 : 1) : .22) * STEP, 0, 1); if (!u.wind) c.sprint = false; run(m, m.x + c.x * 6, m.y + c.y * 6, k * (top + (fast ? 1.5 : 0)) * m.skill * (me1 ? 1 + over60('speed') * .0032 : 1), false, 22, true);
    }
    function dodge(u, kind, side = 0) { // a move to get past a tackler. False when it is too soon for another one
      const p = P(); if (p?.wind) return false; if (g.phase === 'play' && p?.solo && !p.carrier) return release(u, side); const m = g.phase === 'play' && (p?.mine || versus || p?.solo && hero(p.carrier)) ? p.carrier || (p.mine && p.kind === 'pass' && !g.ball.air && g.men[u.team * 11]) : null; if (!m || p.side !== u.team || m.down || g.t - u.moved < .85 || (kind === 'dive' && !p.carrier)) return false; u.move = {kind, side, t: g.t}; u.moved = g.t; if (p) p.cock = null; act(m, kind); if (kind === 'juke') { m.vy = round(m.vy * .3 + side * 8.5); m.vx = round(m.vx * .7); } if (kind === 'dive') { const f = dir(u.team), d = Math.sqrt(m.vx * m.vx + m.vy * m.vy); m.vx = round(d > 2 ? m.vx / d * 8.5 : f * 8.5); m.vy = round(d > 2 ? m.vy / d * 8.5 : 0); } return true;
    }
    function release(u, side) { // a receiver shakes the man covering him before the ball is thrown
      const p = P(), m = u.user; if (guards || p.kind !== 'pass' || g.ball.air || !m || m.down || g.t - u.moved < 1.2) return false; u.moved = g.t; act(m, 'juke'); m.act = 'juke'; m.vy = round(m.vy * .3 + (side || 1) * 7); for (const q of g.men) if (q.team !== u.team && len(q, m) < 3.4 && q.stun <= g.t && rnd() < .42 + over60('moves') * .007) { q.stun = g.t + .6; p.shook = (p.shook || 0) + 1; } return true;
    }
    function steer(m) { // you have the ball in the open field. True once you are down
      const p = P(), u = S[p.side], f = dir(p.side), kind = moving(u); if (u.move?.kind === 'dive') { if (kind) { m.x = round(m.x + m.vx * STEP); m.y = round(m.y + m.vy * STEP); return false; } m.down = true; m.actAt = g.t; return true; }
      if (kind !== 'juke' || g.t - u.move.t > .2) { const c = u.pad; if (Math.abs(c.x) + Math.abs(c.y) < .15) run(m, m.x + f * 6, m.y, 5.5); else push(m, m.i ? 8.1 : 7); } else { m.x = round(m.x + m.vx * STEP); m.y = round(m.y + m.vy * STEP); m.step = round(m.step + 8 * STEP); } if (!kind) m.act = 'carry';
      for (const q of g.men) { if (q.team === p.side || q.down || q.stun > g.t || len(q, m) > reach(q, 1.5) || held(q) || (p.miss.get(q) || 0) > p.t) continue; const front = (q.x - m.x) * f > -.4, luck = (kind && (front || kind === 'spin') ? MOVES[kind][1] : .93) - (hero(m) ? over60('moves') * (kind ? .0045 : .003) : 0); if (rnd() < luck) { q.down = m.down = true; p.tackler = q; q.actAt = m.actAt = g.t; m.x = round(m.x + f * (.3 + rnd() * .9)); return true; } p.miss.set(q, p.t + 1.4); q.stun = g.t + .9; p.broke = (p.broke || 0) + 1; } return false;
    }
    function carryOn(m) { // the ball carrier looks for space
      if (versus || (P().solo ? hero(m) : P().mine && P().side === you)) return steer(m); const p = P(), f = dir(p.side), foes = g.men.filter(q => q.team !== p.side && !q.down && q.stun <= g.t); let gy = 0, aim = p.kind === 'run' && (m.x - p.from) * f < 1 ? lim((p.hole - m.y) * .9, -5, 5) : 0;
      for (const q of foes) { const ahead = (q.x - m.x) * f, d = len(q, m); if (d > 9 || ahead < -1.5) continue; const w = (held(q) ? .8 : 2.6) * (9 - d) / 9; gy += (m.y >= q.y ? 1 : -1) * w * (Math.abs(m.y - q.y) < 4 ? 1.3 : .4); }
      if (m.y > 21) gy -= (m.y - 21) * .9; if (m.y < -21) gy -= (m.y + 21) * .9; run(m, m.x + f * 6, m.y + aim + lim(gy, -6.5, 6.5), 8.2 * m.skill * (p.kind === 'run' && p.t < 1 ? .92 : 1)); m.act = 'carry';
      for (const q of foes) { if (len(q, m) > reach(q, 1.55) || held(q) || (p.miss.get(q) || 0) > p.t) continue; if (rnd() < (p.kind === 'kickoff' || p.kind === 'punt' ? .62 : p.kind === 'run' ? .52 : .78) + (hero(q) ? .14 + over60('tackle') * .005 : 0)) { q.down = m.down = true; p.tackler = q; q.actAt = m.actAt = g.t; m.x = round(m.x + f * (.3 + rnd() * 1.3)); return true; } p.miss.set(q, p.t + 1.2); q.stun = g.t + .7; } return false;
    }
    // ---------- Playing defense, when two friends play each other ----------
    const reach = (q, near) => (versus || solo) && S[q.team].user === q && g.t - S[q.team].lunge < .35 ? near + 1 : near, nearest = (u, to, not) => { u.user = g.men.filter(m => m.team === u.team && !m.down && m !== not).sort((a, b) => len(a, to) - len(b, to))[0] || u.user; };
    function guard(u) { // once a step: the defender goes where the stick points. With the stick at rest he does his own job
      const p = P(), m = u.user, side = p.carrier ? p.side : p.first, c = u.pad; u.manual = false; if (solo && u.team === side) { // your own team has the ball, and you do not: run your route, get open or block somebody
        if (!m || m.down || m.stun > g.t || p.carrier === m || Math.abs(c.x) + Math.abs(c.y) < .15 || !p.carrier && p.kind !== 'pass' && !(p.kind === 'run' && role === 'WR')) return; u.manual = true; push(m, OFF[m.i][3]); if (m.act === 'block') m.act = ''; return; } if (u.team === side || !m || !p.carrier && p.kind !== 'pass' && p.kind !== 'run') return; if (m.down) return solo || nearest(u, g.ball.by || g.ball); if (m.stun > g.t) return;
      if (g.t - u.lunge < .35) { u.manual = true; m.x = round(m.x + m.vx * STEP); m.y = round(m.y + m.vy * STEP); return; } if (u.lunge > 0 && m.act === 'dive') { m.act = ''; m.stun = g.t + .8; return; }
      if (Math.abs(c.x) + Math.abs(c.y) < .15) return; u.manual = true; push(m, held(m) ? 1.4 : DEF[m.i][3]); if (m.act !== 'set') m.act = ''; if (g.ball.air && Math.abs(m.vx) + Math.abs(m.vy) < 3) face(m, g.ball.x, g.ball.y);
    }
    function open(list, home, foes) { for (const m of list) if (!m.down) block(m, foes, home); }

    // ---------- What happens after the whistle ----------
    const where = x => { const t = Math.round(HALF - Math.abs(x)); return t >= 50 ? 'midfield' : `the ${Math.max(1, t)}`; };
    function score(team, points, text) { g.score[team] += points; g.note = text; cheer(team, points > 2 ? 3 : 2); }
    function down(p) { // a play from scrimmage ended with the ball at p.x
      const f = p.f, gain = Math.round((p.x - p.from) * f), left = HALF - p.x * f; if (p.side === p.first && (p.x * f) < -HALF) { score(1 - p.first, 2, 'Safety! Two points'); p.then = () => kickoff(p.first); return; }
      const what = p.sack ? `Sacked for a loss of ${Math.max(1, -gain)}` : p.catch ? gain > 0 ? `${gain} yard pass` : gain ? `Caught for a loss of ${-gain}` : 'Caught for no gain' : gain > 0 ? `Run for ${gain} yard${gain > 1 ? 's' : ''}` : gain ? `Tackled for a loss of ${-gain}` : 'No gain'; if (gain > 14) cheer(p.first, 1); if (p.sack) cheer(1 - p.first, 1);
      const spot = p.x, togo = g.goal - (p.x - p.from) * f; g.lane = lim(p.y, -3, 3); p.then = () => { g.spot = lim(spot, -49.4, 49.4); if (togo <= 0) firstDown(); else { g.down++; g.goal = togo; if (g.down > 4) turnover(spot); } next(); }; g.note = togo <= 0 ? what + ', first down!' : g.down === 4 ? what + '. Turned over on downs' : what;
    }
    const touchdown = p => { score(p.side, 6, `Touchdown ${names[p.side]}!`); for (const m of g.men) if (m.team === p.side) act(m, 'cheer'); p.then = () => { g.team = p.side; g.spot = 35 * dir(p.side); g.lane = 0; next('xp'); }; };
    function returned(p) { const team = p.side, x = p.x; g.note = `Brought back to ${where(x)}`; g.lane = lim(p.y, -3, 3); p.then = () => { g.team = team; g.spot = lim(x, -49, 49); firstDown(); next(); }; }
    function ended(m) { // is the ball carrier out of bounds or in the end zone?
      const p = P(), f = dir(p.side); if (m.x * f > HALF) return end(m.x, m.y, touchdown), true; if (Math.abs(m.y) > SIDE) return end(m.x, m.y, p.side === p.first && p.kind !== 'kickoff' ? down : returned), true; return false;
    }
    const stopped = m => end(m.x, m.y, P().side === P().first && P().kind !== 'kickoff' && P().kind !== 'punt' ? down : returned);

    // ---------- One step of a play ----------
    function playOn() {
      const p = P(), f = p.f, o = off(), d = def(), b = g.ball; p.t += STEP; if (versus) for (const u of S) guard(u); else if (p.solo) guard(S[you]);
      if (p.kind === 'fg' || p.kind === 'xp') return kick(p, o, d);
      if (p.carrier) { // somebody is running with it
        const m = p.carrier, mine = g.men.filter(q => q.team === p.side && q !== m), foes = g.men.filter(q => q.team !== p.side); if (carryOn(m)) return (p.mine || versus || p.solo) && m.x * dir(p.side) > HALF ? end(m.x, m.y, touchdown) : stopped(m); if (ended(m)) return;
        const front = {x: m.x + dir(p.side) * 4, y: m.y}; if (p.kind === 'run') { open(mine.filter(q => q.i > 1), front, foes); const qb = mine.find(q => q.i === 0); if (qb) run(qb, p.from - f * 8, p.lane - 4, 3, true); } else open(mine, front, foes);
        foes.forEach(q => chase(q, m, q.i > 6 ? 9.2 : q.i > 3 ? 8.4 : 7.2, p.kind === 'run' && (m.x - p.from) * p.f < 3 ? .15 : 1.2)); if (p.t - p.got > 14) stopped(m); return;
      }
      if (p.kind === 'run') { // hand it off
        const [qb, rb] = o, late = p.mine && g.pick.draw; run(qb, p.from - f * 4.6, p.lane + .6, 4, true); run(rb, qb.x - f * .6, qb.y + .4, 7.5); open(o.slice(2), {x: p.from, y: p.hole}, d.slice(0, 7)); d.forEach(q => q.i < 4 ? chase(q, qb, 4, .2) : run(q, q.tx + (late && q.i < 7 ? f * 4 : 0), q.ty + (late ? 0 : (p.hole - p.lane) * .3), late ? 5 : p.call === 'run' ? 6 : 3, true)); if (p.call === 'run') for (const q of d) if (q.i > 3 && q.i < 7 && p.t > .3) chase(q, rb, 7, .2); if (p.t > (late ? .9 : .35) && (len(qb, rb) < 1.4 || p.t > (late ? 1.4 : .9))) { carry(rb); act(qb, 'hand'); } return;
      }
      if (p.kind === 'pass') return pass(p, o, d);
      if (p.kind === 'punt') { const k = o[0]; if (!b.air && !p.kicked) { open(o.slice(1), {x: k.x + f * 3, y: k.y}, d.slice(0, 7)); d.forEach(q => q.i < 7 ? chase(q, k, 5, .3) : run(q, q.tx, q.ty, 3, true)); if (p.t > 1.5) { p.kicked = true; act(k, 'kick'); throwTo(lim(k.x + f * (50 + bell() * 9), -58, 58), lim(k.y + bell() * 14, -22, 22), 3.5, 1.4, 1); } return; } return coming(p, o, d, d[10]); }
      if (p.kind === 'kickoff') { const k = o[0]; if (!p.kicked) { run(k, b.x - f * .8, b.y, 7); if (len(k, b) < 1.4 || p.t > 2.6) { p.kicked = true; act(k, 'kick'); throwTo(f * (43 + rnd() * 15), bell() * 13, 3.6, 1.4, .3); } return; } return coming(p, o, d, d.slice(9).sort((x, y) => len(x, b.air) - len(y, b.air))[0]); }
    }
    function coming(p, o, d, back) { // a kick is on its way down to the man waiting for it
      const b = g.ball, f = p.f, spot = b.air; const there = flyBall(); run(back, spot.x, spot.y, 9, true); if (len(back, spot) < 1.5) face(back, spot.x0, spot.y0); if (spot.T - spot.t < .5) back.act = 'catch'; for (const m of o) run(m, spot.x - f * 1.5 + (m.i % 3) * f * -1.2, lim(m.y * .8 + spot.y * .2, -24, 24), (p.kind === 'punt' ? 7 : 7.9) * m.skill); for (const m of d) if (m !== back) run(m, m.x + (spot.x - m.x) * .35, m.y * .7 + spot.y * .3, 6.4, true);
      if (!there) return; if (spot.x * f > HALF) return end(spot.x, spot.y, q => { q.side = 1 - p.first; q.then = () => { g.team = q.side; g.spot = -25 * dir(q.side); g.lane = 0; firstDown(); next(); }; g.note = 'Touchback. The ball comes out to the 25'; });
      p.side = 1 - p.first; if (o.some(m => len(m, back) < 5) && p.kind === 'punt') { g.ball.air = null; g.ball.by = back; return end(back.x, back.y, q => { returned(q); g.note = `Fair catch at ${where(back.x)}`; }); } carry(back, 1 - p.first);
    }
    const dropped = (p, at, note) => end(at.x, at.y, q => { g.ball.air = null; g.ball.h = .2; g.note = note; q.then = () => { if (++g.down > 4) turnover(p.from); next(); }; if (g.down === 4) g.note += '. Turned over on downs'; });
    // Your own throw starts when you press: the arm goes back and waits there (p.cock) until you let go, and then the ball is gone in two steps. A quick tap takes QUICK altogether
    const QUICK = 6 * STEP, BACK = 5 * STEP, RELEASE = WIND; // BACK: how far into the throw the arm waits
    g.arm = t => { const p = P(), c = p?.cock, w = p?.wind; return w?.wait ? w.from + (RELEASE - w.from) * lim((t - w.g) / w.wait, 0, 1) : c && !w ? Math.min(BACK, (t - c.at) * RELEASE / QUICK) : null; }; // how far into the throw they are, for football3d.js
    const windUp = (p, qb, more) => { p.wind = {at: p.t, ...more}; g.fling = null; if (p.mine) { const held = p.cock ? g.t - p.cock.at : STEP; Object.assign(p.wind, {g: g.t, from: Math.min(BACK, held * RELEASE / QUICK), wait: Math.max(STEP, QUICK - held)}); } if (!p.cock) act(qb, 'throw'); p.cock = null; if (more.to) face(qb, more.to.x, more.to.y); }; // the arm goes back, and a moment later the ball is gone
    function fling(p, qb) { // your throw leaves the hand. A bullet gets there sooner but stays low, and a lob goes over the defenders
      const {to, power, away} = p.wind, f = p.f, b = g.ball, c = S[p.first].pad; p.wind = null; qb.actAt = g.t - RELEASE; b.x = qb.x; b.y = qb.y; if (away) { p.toss = true; p.target = g.men[p.first * 11 + 7]; return throwTo(lim(qb.x + f * 12, -58, 58), (qb.y < p.lane ? -1 : 1) * (SIDE + 5), 1.3); }
      let x = to.x, y = to.y, T = 1; for (let i = 0; i < 4; i++) { const d = Math.sqrt((x - qb.x) * (x - qb.x) + (y - qb.y) * (y - qb.y)); T = lim(d / 17 + .3, .85, 2.9) * (1 - power) + lim(d / 29, .3, 2.1) * power; if (hero(qb)) T *= 1 - over60('arm') * .0045; x = to.x + to.vx * T; y = to.y + to.vy * T; } face(qb, x, y);
      const quick = Math.sqrt(qb.vx * qb.vx + qb.vy * qb.vy), wild = .15 + T * .35 + (quick > 4 ? .5 : 0) + (p.near < 2 ? .5 : 0), stray = wild * (opt.aims?.[p.first] ?? opt.aim ?? 1); p.target = to; throwTo(lim(x + c.x * 2.2 + bell() * stray, -59.5, 59.5), lim(y + c.y * 2.2 + bell() * stray, -26, 26), T);
    }
    function pass(p, o, d) {
      const f = p.f, qb = o[0], b = g.ball, legs = m => { // the receivers run their routes
        if (p.mine && g.pick.fake && m.i === 1 && p.t < .7) return run(m, qb.x + f * .4, qb.y + 1.2, 6); const from = p.start.get(m), side = m.i === 1 ? -1 : from.y > p.lane ? -1 : 1, list = ROUTES[p.routes.get(m)], n = p.legs.get(m) || 0, leg = list[Math.min(n, list.length - 1)], x = from.x + f * leg[0], y = lim(from.y + side * leg[1], -24.5, 24.5); if (n < list.length && Math.abs(m.x - x) + Math.abs(m.y - y) < 1.3) p.legs.set(m, n + 1); const curl = /curl|hitch|screen/.test(p.routes.get(m)) && n > 1; if (n >= list.length && !curl) run(m, lim(m.x + (m.vx || f) * 2, -56, 56), lim(m.y + m.vy, -24.5, 24.5), 7.8); else run(m, x, y, OFF[m.i][3] * m.skill, curl); if (curl) face(m, qb.x, qb.y); };
      const cover = [[7, 7], [8, 8], [9, 9], [6, 10], [5, 1]], air = b.air;
      if (air) { // the ball is in the air: whoever is near its landing spot goes there
        const there = flyBall(), to = p.target; for (const m of o) if (p.routes.has(m)) { if (m === to) { run(m, air.x, air.y, 9.2, true); if (air.T - air.t < .45) { m.act = 'catch'; face(m, air.x0, air.y0); } } else legs(m); } else if (m !== qb) block(m, d.slice(0, 4), qb); for (const q of d) if (q.i > 3) { const near = len(q, air) < (q.i > 6 ? 22 : 9); run(q, near ? air.x - f * .5 : q.x + (air.x - q.x) * .5, near ? air.y : q.y + (air.y - q.y) * .5, (near ? 9.2 : 6.5) * q.skill); } else run(q, qb.x, qb.y, 3); qb.vx = round(qb.vx * .9);
        if (p.mine && !there && !p.toss && b.h < 2.7 && air.t > .12 && air.T - air.t > .15) for (const q of d) if (!q.down && !p.miss.has(q) && len(q, b) < 1.05) { p.miss.set(q, 99); if (rnd() < .4) { act(q, 'catch'); cheer(1 - p.first, 1); return dropped(p, b, (b.x - p.from) * f > 2 ? 'Batted down' : 'Batted down at the line'); } }
        if (!there) return; const rival = S[1 - p.first], jump = (versus || p.solo && rival.team === you) && g.t - rival.grab < .5 && !rival.user.down && len(rival.user, air) < 2.6 /* the friend on defense went up for it */, foe = jump ? rival.user : d.filter(q => !q.down).sort((x, y) => len(x, air) - len(y, air))[0], gap = len(to, air), hug = len(foe, air), out = Math.abs(air.y) > SIDE || air.x * f > 60; const p1 = out || gap > 2 ? 0 : .95 - gap * .1 - air.T * .06 - (hug < 2.4 ? .36 * (1 - hug / 2.4) + .04 : 0) + ((p.mine || p.solo && hero(to)) && g.t - S[p.first].grab < .4 ? .14 : 0) + (hero(to) ? over60('hands') * .0035 : 0) - (jump ? .34 + (hero(foe) ? over60('hands') * .003 : 0) : 0); p.near2 = foe; p.first === g.team && (p.side = p.first);
        if (rnd() < p1) { p.catch = true; carry(to); if (drill) return stopped(to); if (hug < 1.1 && rnd() < .55) { to.down = foe.down = true; p.tackler = foe; to.actAt = foe.actAt = g.t; if (to.x * f > HALF) return end(to.x, to.y, touchdown); return stopped(to); } if (to.x * f > HALF) return end(to.x, to.y, touchdown); return; }
        if (!out && (jump || hug < 1.3) && rnd() < (jump ? .42 + (hero(foe) ? over60('hands') * .006 : 0) : p.mine ? .2 : .13)) { cheer(1 - p.first, 2); p.kind = 'pick'; g.note = 'Intercepted!'; carry(foe, 1 - p.first); if (foe.x * f > HALF) return end(foe.x, foe.y, q => { q.then = () => { g.team = q.side; g.spot = -25 * dir(q.side); firstDown(); next(); }; g.note = 'Intercepted in the end zone!'; }); return; }
        if (!p.toss && !out && (hug < 1.6 || jump)) p.breaker = foe; return dropped(p, air, p.toss ? 'Thrown away' : hug < 1.6 ? 'Broken up, incomplete' : 'Incomplete');
      }
      const drop = p.t < 1.3 ? 8.5 : 7.6; const me1 = S[p.first]; if (p.mine) { const c = me1.pad; if (p.wind) push(qb, 3.2); else if (p.cock) push(qb, 5); else if (!moving(me1) || g.t - me1.move.t > .2) { if (p.t < .7 && Math.abs(c.x) + Math.abs(c.y) < .15) run(qb, p.from - f * 7, p.lane, 4.2, true); else push(qb, 6.3); } else { qb.x = round(qb.x + qb.vx * STEP); qb.y = round(qb.y + qb.vy * STEP); } if (!moving(me1) && !p.wind && !p.cock) qb.act = 'ready'; } else if (p.wind) run(qb, qb.x, qb.y, 1, true); else run(qb, p.from - f * drop, p.lane + (Math.abs((p.t * .55 + p.wait * 9) % 2 - 1) * 2 - 1) * 1.4, 4.2, true); if (p.cock || p.wind?.wait && p.wind.to) { const m = (p.cock || p.wind).to; face(qb, m.x, m.y); } else if (!p.wind && !moving(me1) && !(p.mine && Math.abs(me1.pad.x) + Math.abs(me1.pad.y) > .15)) face(qb, p.from + f * 10, p.lane); /* when you run with them, they face where they run */ for (const m of o) if (p.routes.has(m)) legs(m); else if (m !== qb) block(m, d.slice(0, 5), {x: qb.x + f * 2.6, y: qb.y});
      for (const q of d) { const job = cover.find(c => c[0] === q.i); if (p.mine && g.pick.fake && q.i > 3 && q.i < 7 && p.t < 1) run(q, p.from + f, p.lane + (q.i - 5) * 3, 5); else if (q.i < 4 || (p.blitz && (q.i === 5 || versus && q.i === 6))) chase(q, qb, 6, p.mine ? .25 : .34); else if (q.i === 4) p.t < .8 ? run(q, q.tx, q.ty, 2, true) : run(q, p.from + f * 7, p.lane - 6, 5, true); else if (p.call === 'deep' && q.i > 6 && q.i < 10) { const m = o[job[1]]; run(q, Math.max(p.from * f + 9, m.x * f + 4.5) * f, m.y + m.vy * .3, DEF[q.i][3] * q.skill, true); } else if (q.i === 10) { const deep = o.slice(7, 11).sort((x, y) => (y.x - x.x) * f)[0]; run(q, Math.max(p.from * f + 14, deep.x * f + 3) * f, deep.y * .5, 8.3, true); } else if (job) { const m = o[job[1]], cushion = q.i === 5 ? 1.5 : 1.1; run(q, m.x + m.vx * .42 + f * cushion, m.y - m.vy * .1 + (p.lane - m.y) * .03, DEF[q.i][3] * q.skill * (p.t < .4 ? .8 : 1.02), true); } }
      const rush = d.filter(q => !held(q)).reduce((n, q) => Math.min(n, len(q, qb)), 99); if (p.mine) { p.near = rush; if (moving(me1) && rush < 1.4) for (const q of d) if (!held(q) && len(q, qb) < 1.4 && q.stun <= g.t && !p.miss.has(q)) { p.miss.set(q, 99); if (rnd() < .65) { q.stun = g.t + 1; return; } } } const hit = !(p.wind && p.t - p.wind.at > .1) /* too late, the ball is on its way */ && d.find(q => q.stun <= g.t && !held(q) && len(q, qb) < reach(q, 1.15)); if (hit) { p.sack = true; p.sacker = p.tackler = hit; if (p.wind) p.target = null; if (Math.abs(hit.x - qb.x) + Math.abs(hit.y - qb.y) < 3) { hit.down = true; hit.actAt = g.t; } p.side = p.first; qb.down = true; qb.actAt = g.t; return stopped(qb); }
      if (p.mine) { // it is up to you now: throw it, or run
        if (Math.abs(qb.y) > SIDE || qb.x * f < -60) return stopped(qb); if (p.wind) { if (p.t - p.wind.at >= p.wind.wait - .01) fling(p, qb); return; } if ((qb.x - p.from) * f > .4) { p.kind = 'run'; p.hole = qb.y; p.scramble = true; p.cock = null; return carry(qb); } if (g.fling) windUp(p, qb, g.fling); return;
      }
      const soon = m => { const T = lim(len(m, qb) / 21, .5, 2.4); return {x: m.x + m.vx * T, y: lim(m.y + m.vy * T, -25.4, 25.4), T}; }; if (p.wind) { if (p.t - p.wind.at < WIND - .01) return; const at = soon(p.wind.to), {wild} = p.wind; p.wind = null; b.x = qb.x; b.y = qb.y; return throwTo(at.x + bell() * wild, at.y + bell() * wild, at.T); }
      if (rush < 3.2 && p.stuck === undefined) p.stuck = rnd() < .09; if (p.stuck || p.t < p.wait && rush > 3.2) return; const asked = p.solo && !guards ? g.t - S[you].grab < 1.8 ? 3 : .7 : 0, look = [...p.routes.keys()].map(m => { const at = soon(m), gap = d.reduce((n, q) => Math.min(n, len({x: q.x + q.vx * at.T * .8, y: q.y + q.vy * at.T * .8}, at)), 9); return {m, at, gap, gain: (at.x - p.from) * f, worth: gap * 1.5 + lim((at.x - p.from) * f, -4, 26) * .075 - Math.abs(at.y) * .02 + (hero(m) ? asked + (m.i === 1 ? .4 : 0) : m.i === 1 ? -1.5 : 0)}; }).filter(q => q.at.x * f < 58).sort((x, y) => y.worth - x.worth)[0]; if (!look) return; const need = 3.6 - (p.t - p.wait) * 1.5 - (hero(look.m) && asked > 1 ? 1.2 : 0); if (look.gap < need && rush > 2.9 && p.t < 5) return;
      p.target = look.m; windUp(p, qb, {to: look.m, wild: .35 + look.at.T * .55 + (rush < 2.4 ? .5 : 0)});
    }
    function kick(p, o, d) { // a field goal or an extra point
      const f = p.f, k = o[1], b = g.ball; if (!p.kicked) { for (const m of o.slice(2)) block(m, d.slice(0, 8), {x: b.x, y: b.y}); d.forEach(q => chase(q, b.by || {x: b.x, y: b.y, vx: 0, vy: 0}, 4, .1)); o[0].act = 'kneel'; if (p.t < 1) return; run(k, b.x - f * .5, b.y - .2, 5); if (len(k, b) > 1 && p.t < 2) return; p.kicked = true; act(k, 'kick'); const far = 60 - b.x * f, good = rnd() < lim(1.32 - far / 78, .3, .985); p.good = good; p.far = Math.round(far); const wide = good ? bell() * 3.2 : (rnd() < .5 ? -1 : 1) * (4.5 + rnd() * 3); throwTo(f * 63, wide, lim(far / 21, 1.1, 2.6), 5.5 + rnd() * 3, .3); return; }
      const there = flyBall(); for (const m of g.men) run(m, m.x, m.y, 0, true); if (!there) return;
      end(b.x, b.y, q => { q.side = p.first; b.air = null; if (p.good) score(p.first, p.kind === 'xp' ? 1 : 3, p.kind === 'xp' ? 'The extra point is good' : `Good from ${p.far} yards!`); else g.note = p.kind === 'xp' ? 'The extra point is wide' : `No good from ${p.far} yards`; q.then = p.good || p.kind === 'xp' ? () => kickoff(p.first) : () => { turnover(p.from - f * 7); next(); }; if (p.kind === 'xp') g.loud = Math.min(g.loud, 1); });
    }

    // ---------- Every step ----------
    function step() {
      g.t = round(g.t + STEP); const {phase} = g, age = g.t - g.at; if (g.over) { for (const m of g.men) if (m.team === g.won || g.won < 0) { if (m.act !== 'cheer') act(m, 'cheer'); } return; }
      if (phase === 'line') { for (const m of g.men) { const left = Math.max(.4, (yours() ? 2 : 3.1) - age), d = len({x: m.tx, y: m.ty}, m); run(m, m.tx, m.ty, lim(d / left * 1.3, 2.6, 12), true); if (d < .5) { const f = dir(g.team); m.a = m.team === g.team ? (f > 0 ? 0 : round(Math.PI)) : f > 0 ? round(Math.PI) : 0; if (g.kind !== 'kickoff' && m.i > 1 && m.i < 7 && m.team === g.team || (m.team !== g.team && m.i < 4)) m.act = 'set'; } } if (yours() && solo) { if (g.hike && age > .9 || age > (guards ? 3.4 : 3)) { if (age > 5 || g.men.every(m => len({x: m.tx, y: m.ty}, m) < .8)) snap(); } } else if (yours() && !/fg|punt/.test(g.kind)) { if (versus && age > 30) { if (g.huddle) DO.call(S[g.team], g.down === 4 && g.goal > 2 ? {kick: g.far() < 50 ? 'fg' : 'punt'} : {routes: {7: 'slant', 8: 'slant', 9: 'out', 10: 'seam', 1: 'flat'}}); g.hike = true; } /* the play clock */ if (g.hike && !g.huddle && age > .8 && (age > 4 || g.men.every(m => len({x: m.tx, y: m.ty}, m) < .8))) snap(); } else if (age > 4.1 && (age > 7 || g.men.every(m => len({x: m.tx, y: m.ty}, m) < 1))) snap(); }
      else if (phase === 'play') { playOn(); if (g.ball.by) { const m = g.ball.by; Object.assign(g.ball, {x: m.x, y: m.y, h: 1.1, a: m.a}); } apart(); }
      else if (phase === 'dead') { for (const m of g.men) if (m.act === 'cheer') run(m, m.x, m.y, 0, true); else if (!m.down) run(m, m.x + m.vx * .4, m.y + m.vy * .4, 1.5, true); if (g.ball.by) { const m = g.ball.by; Object.assign(g.ball, {x: m.x, y: m.y, h: m.down ? .3 : 1.1}); } if (drill) { if (age > .9) { if (drill.over()) { g.over = true; g.phase = 'over'; g.won = -1; for (const m of g.men) m.down = false; } else again(); } return; } if (age > (g.loud > 1 && g.cheer >= g.at - .1 ? 3.6 : 1.9)) { const then = g.play.then; if (g.clock <= 0 && !/^Touchdown/.test(g.note) && whistle()) return; then(); } }
      if (g.phase === 'play' || g.phase === 'line' && !/kickoff|xp/.test(g.kind) && !yours()) g.clock = Math.max(0, round(g.clock - STEP * (you >= 0 ? EASY : RUSH) * (g.away ? opt.burn || 1 : 1)));
    }
    function finish() { g.over = true; g.phase = 'over'; g.won = g.score[0] === g.score[1] ? -1 : g.score[0] > g.score[1] ? 0 : 1; for (const m of g.men) { m.down = false; m.act = ''; } cheer(Math.max(0, g.won), 2); }
    function whistle() { // the end of a quarter. True when play does not simply go on
      if (g.quarter === 4 && opt.last !== 4 && g.score[0] === g.score[1] && !g.extra) { g.extra = true; g.clock = QUARTER; g.quarter = 5; g.note = 'Tied up. Overtime!'; kickoff(g.receive); return true; }
      if (g.quarter >= (opt.last || 4)) { g.over = true; g.phase = 'over'; g.won = g.score[0] === g.score[1] ? -1 : g.score[0] > g.score[1] ? 0 : 1; g.note = g.won < 0 ? 'It ends in a tie' : `${names[g.won]} win!`; for (const m of g.men) { m.down = false; m.act = ''; } cheer(g.won, 3); return true; }
      if (g.quarter === 2) { g.quarter = 3; g.clock = QUARTER; kickoff(g.receive); g.note = 'The second half'; return true; } g.quarter++; g.clock = QUARTER; return false;
    }
    if (drill) { again(); for (const m of g.men) { m.x = m.tx; m.y = m.ty; } } else if (opt.start) { const {quarter = 1, clock = QUARTER, score, spot, theirs} = opt.start; Object.assign(g, {quarter, clock}); if (score) g.score = [...score]; if (spot == null) { kickoff(1 - g.receive); g.note = 'Kickoff is next'; } else { g.team = g.opened = theirs ? 1 - you : you; g.spot = (spot - HALF) * dir(g.team); firstDown(); next(); for (const m of g.men) { m.x = m.tx; m.y = m.ty; } } } else { kickoff(1 - g.receive); g.note = 'Kickoff is next'; }
    const time = () => { const c = Math.ceil(g.clock); return `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`; };
    // ---------- What quarterback.js can do ----------
    const DO = { // what each button does, for whoever pressed it: u is their side
      call: (u, play) => { if (!g.huddle || u.team !== g.team || !play) return; g.huddle = false; g.pick = play; if (play.kick) lineUp(play.kick); else g.kind = play.routes ? 'pass' : 'run'; }, audible: u => { if (!opt.loud && yours() && u.team === g.team && g.phase === 'line' && !g.pick?.kick) { g.huddle = true; g.hike = false; } }, snap: u => { if (yours() && u.team === g.team) g.hike = true; },
      cock: (u, to) => { const p = P(), qb = g.men[u.team * 11]; if (!to || to.team !== u.team || g.phase !== 'play' || !p?.mine || p.first !== u.team || p.kind !== 'pass' || p.carrier || p.toss || p.wind || p.cock || g.ball.air || qb.down || moving(u)) return; p.cock = {at: g.t, to}; act(qb, 'throw'); }, uncock: u => { const p = P(); if (p?.cock && p.first === u.team) p.cock = null; },
      throwTo: (u, to, power) => { if (to && u.team === g.team && to.team === g.team) g.fling = {to, power}; }, dump: u => { if (u.team === g.team) g.fling = {away: true}; }, dodge, grab: u => { u.grab = g.t; },
      defend: (u, call) => { if ((versus || guards) && u.team !== g.team && g.phase === 'line') u.call = call; }, swap: u => { if (versus && u.team !== (P()?.carrier ? P().side : g.team)) nearest(u, g.ball.air || g.ball, u.user); },
      lunge: u => { const p = P(), m = u.user, b = g.ball; if (!versus && !guards || g.phase !== 'play' || !m || m.down || m.stun > g.t || u.team === (p.carrier ? p.side : p.first) || g.t - u.lunge < 1.4 || !p.carrier && p.kind !== 'pass' && p.kind !== 'run') return; const d = len(m, b) || 1; u.lunge = g.t; act(m, 'dive'); m.vx = round((b.x - m.x) / d * 10); m.vy = round((b.y - m.y) / d * 10); face(m, b.x, b.y); }};
    for (const k of ['call', 'audible', 'throwTo', 'dump', 'dodge', 'defend', 'swap', 'lunge']) g[k] = (...q) => DO[k](mine, ...q); g.order = (team, k, ...q) => Object.hasOwn(DO, k) && DO[k](S[team], ...q); // g.order is for versus.js: the same buttons, for either side
    g.moving = moving; g.far = () => Math.round(67 - g.spot * dir(g.team)); // how long a field goal would be
    g.step = step; g.dir = dir; g.noisy = !!opt.loud; g.time = time; g.title = () => `${names[0]} ${g.score[0]}, ${names[1]} ${g.score[1]}`;
    g.text = () => g.over ? `Final. ${g.note}` : `${g.quarter > 4 ? 'OT' : 'Q' + g.quarter} ${time()}. ${g.phase === 'dead' || g.kind === 'kickoff' || g.kind === 'xp' ? g.note : `${names[g.team]} ball, ${ORD[g.down - 1]} and ${g.goal >= HALF - g.spot * dir(g.team) - .01 ? 'goal' : Math.max(1, Math.round(g.goal))} at ${where(g.spot)}`}`;
    return g;
  }
  return {create, path, ROLES, OFF, DEF, STEP, SIDE, HALF};
})();
if (typeof module !== 'undefined') module.exports = gridiron;

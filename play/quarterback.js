'use strict';
// Playing quarterback: you pick the plays, snap, throw, scramble and run after the catch. It works on every football field, and the computer plays defense and the other team's drives.
// gridiron.js holds the rules and moves all 22 players, football.js starts and ends the game, and football3d.js draws it. This file is the buttons, the play cards, the receivers' buttons and the camera.
// A controller plays like Madden. On a keyboard and a phone three buttons do everything, and each one says what it does right now. Runs right after football.js
quarterback = (() => {
  // Who runs where, by place in gridiron.OFF: 7 and 8 are the wide receivers, 9 the slot, 10 the tight end and 1 the running back
  const PLAYS = {
    slants: {name: 'Slants', info: 'Quick pass', routes: {7: 'slant', 8: 'slant', 9: 'out', 10: 'seam', 1: 'flat'}}, curls: {name: 'Curls', info: 'Medium pass', routes: {7: 'curl', 8: 'curl', 9: 'cross', 10: 'out', 1: 'flat'}}, cross: {name: 'Crossers', info: 'Medium pass', routes: {7: 'cross', 8: 'go', 9: 'cross', 10: 'seam', 1: 'flat'}},
    deep: {name: 'Go deep', info: 'Long pass', routes: {7: 'go', 8: 'go', 9: 'seam', 10: 'seam', 1: 'flat'}}, corner: {name: 'Corner', info: 'Long pass', routes: {7: 'post', 8: 'curl', 9: 'corner', 10: 'cross', 1: 'flat'}}, outs: {name: 'Sidelines', info: 'Medium pass', routes: {7: 'out', 8: 'out', 9: 'post', 10: 'curl', 1: 'flat'}},
    hitch: {name: 'Hitches', info: 'Quick pass', routes: {7: 'hitch', 8: 'hitch', 9: 'hitch', 10: 'flat', 1: 'flat'}}, screen: {name: 'Screen', info: 'Quick pass', routes: {7: 'go', 8: 'go', 9: 'post', 10: 'seam', 1: 'screen'}}, dig: {name: 'Digs', info: 'Medium pass', routes: {7: 'dig', 8: 'post', 9: 'flat', 10: 'curl', 1: 'flat'}},
    fake: {name: 'Play action', info: 'Fake the run, go long', fake: true, routes: {7: 'post', 8: 'go', 9: 'corner', 10: 'cross', 1: 'flat'}}, wheel: {name: 'Wheel', info: 'Back runs long', routes: {7: 'slant', 8: 'go', 9: 'cross', 10: 'seam', 1: 'wheel'}}, mary: {name: 'Hail Mary', info: 'Everyone goes long', routes: {7: 'fade', 8: 'fade', 9: 'go', 10: 'go', 1: 'wheel'}},
    counter: {name: 'Counter', info: 'Hand it off', hole: -6}, sweep: {name: 'Sweep', info: 'Hand it off', hole: 13}, draw: {name: 'Draw', info: 'Late handoff', hole: -1, draw: true},
    inside: {name: 'Inside run', info: 'Hand it off', hole: 1}, outside: {name: 'Outside run', info: 'Hand it off', hole: 8}, keeper: {name: 'QB run', info: 'Keep it yourself', hole: -2, keeper: true},
    punt: {name: 'Punt', info: 'Kick it away', kick: 'punt'}, fg: {name: 'Field goal', kick: 'fg'}, go: {name: 'Go for it', info: 'Pick a play'}};
  const PAGES = [['slants', 'deep', 'inside'], ['curls', 'corner', 'outside'], ['cross', 'outs', 'keeper'], ['hitch', 'fake', 'draw'], ['screen', 'dig', 'counter'], ['wheel', 'mary', 'sweep']], PAD = ['X', 'A', 'Y', 'B', 'RB'], CARDS = ['X', 'A', 'B'];
  const B = {A: 0, B: 1, X: 2, Y: 3, RB: 5}, box = document.createElement('div'), cards = document.createElement('div'), tag = document.createElement('p'); box.id = 'qb'; cards.id = 'plays'; box.hidden = cards.hidden = true; box.append(cards, tag); document.body.append(box);
  const LIST = { // the list of controls while you play
    pad: [['X A B', 'Pick a play. RB shows more, Y leaves'], ['A', 'Snap the ball'], ['B', 'Before the snap, change the play'], ['X A Y B RB', 'Throw to that receiver. Tap for a lob, hold for a bullet'], ['LS', 'Move. Push it as you throw to lead your receiver'], ['RT', 'Sprint'], ['RS', 'Juke left or right'], ['RS press', 'Throw it away'], ['A', 'While the ball is coming down, catch. With the ball, stiff arm'], ['B', 'With the ball, spin'], ['Y', 'With the ball, hurdle'], ['X', 'With the ball, dive']],
    keyboard: [['1 2 3', 'Pick a play'], ['Space', 'Snap. Catch while the ball is coming down. Dodge when you run'], ['1 to 5', 'Throw to that receiver. Tap for a lob, hold for a bullet. Clicking works too'], ['W A S D', 'Move. Hold a direction as you throw to lead your receiver'], ['Shift', 'Sprint'], ['E', 'Dive'], ['X', 'More plays, change the play, or throw it away'], ['F', 'Leave the game']],
    touch: [['Play cards', 'Tap one to pick it'], ['Big button', 'Snap, then Catch, then Dodge'], ['Receivers', 'Tap one to lob it to them, hold for a bullet'], ['Thumbstick', 'Move. Push it as you throw to lead your receiver'], ['Run', 'Sprint'], ['Pink button', 'Dive'], ['Teal button', 'More plays, change the play, or throw it away'], ['Purple button', 'Leave the game']]};

  let page = 0, late = 0, aim = null, was = false, shown = '', cut = true, slots = [], bubbles = [], told = new Set(), stats = null, flick = false;
  const stick = {x: 0, y: 0}, view = {x: 0, y: 0, back: 0, up: 0, look: 0, vx: 0, vy: 0, at: 0};
  const game = () => football?.passing() || null, on = () => !!game(), mode = () => controls?.mode() || 'keyboard', way = g => g.dir(g.you), tell = (key, title, words, secs = 6) => { if (told.has(key)) return; told.add(key); say(title, '\u200b' + words[mode()], secs); };
  function stage(g = game()) { // huddle: pick a play. line: waiting for the snap. pocket: you can throw. air: your pass is on its way. run: you have the ball. Anything else you only watch
    if (!g || g.away || g.over) return 'watch'; if (g.phase === 'line') return g.huddle ? 'huddle' : g.pick?.kick ? 'watch' : 'line'; const p = g.play; if (g.phase !== 'play' || !p?.mine) return 'watch'; if (p.carrier) return p.side === g.you ? 'run' : 'watch'; return p.kind !== 'pass' || p.toss ? 'watch' : g.ball.air ? 'air' : 'pocket';
  }
  const hand = g => { const s = stage(g); return s === 'run' ? g.play.carrier : s === 'pocket' ? g.men[g.you * 11] : s === 'air' ? g.play.target : null; }; // the player you are, or are about to be
  const choices = g => g.drill ? g.drill.plays : page < 0 ? ['punt', g.far() <= 58 ? 'fg' : 'deep', 'go'] : PAGES[page];

  // ---------- What the buttons do. Every device ends up here ----------
  function pickPlay(i) { const g = game(); if (stage(g) !== 'huddle') return; const key = choices(g)[i]; if (!key) return; if (key === 'go') { page = 0; return; } g.call(PLAYS[key]); if (PLAYS[key].kick) return; tell('line', 'At the line', {pad: 'Press A to snap the ball. B changes the play.', keyboard: 'Press Space to snap the ball. X changes the play.', touch: 'Tap Snap to start the play. The teal button changes it.'}); }
  const more = () => { if (game().drill) return; page = page < 0 ? 0 : (page + 1) % PAGES.length; };
  const snap = () => { const g = game(); g.hike = true; };
  function wind(i, by) { const g = game(); if (stage(g) !== 'pocket' || aim || !slots[i]) return; aim = {i, by, t: 0}; } // the longer you hold, the harder the throw
  function loose(by) { if (!aim || aim.by !== by) return; const g = game(), {i, t} = aim; aim = null; if (g && stage(g) === 'pocket') g.throwTo(g.men[g.you * 11 + slots[i]], clamp((t - .12) / .3, 0, 1)); }
  const side = g => { const x = (+keys.right || 0) - (+keys.left || 0); return Math.abs(x) > .35 ? Math.sign(x) * way(g) : 0; };
  const dodge = () => { const g = game(), s = side(g); g.dodge(s ? 'juke' : 'spin', s); }, reachUp = () => { const g = game(); g.grab = g.t; };
  const MAIN = {line: ['Snap', snap], air: ['Catch', reachUp], run: ['Dodge', dodge], pocket: ['Dodge', dodge]}, main = () => MAIN[stage()]?.[1]();
  function action() { // E, or the pink button
    const s = stage(), quiet = run => ({label: '', run}); if (mode() === 'pad') return quiet(() => {}); return s === 'run' ? {label: 'Dive', run: () => game().dodge('dive')} : quiet(s === 'line' || s === 'air' ? main : () => {});
  }
  function alt() { // X, or the teal button
    const s = stage(), plain = mode() === 'pad'; return s === 'huddle' ? {label: 'More plays', run: more, plain} : s === 'line' ? {label: 'Change play', run: () => { page = Math.max(0, page); game().audible(); }, plain} : s === 'pocket' ? {label: 'Throw it away', run: () => { aim = null; game().dump(); }, plain} : null;
  }
  function key(e) { // the number keys. True when the key was for us
    const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (!on() || !n) return false; if (!e.repeat) { const i = n[1] - 1; if (stage() === 'huddle') pickPlay(i); else wind(i, e.code); } return true;
  }
  addEventListener('keyup', e => loose(e.code)); addEventListener('blur', () => { aim = null; });
  function pad(hit, down, rx) { // a controller, the way Madden does it
    const g = game(), s = stage(g), flicked = Math.abs(rx) > .6 && !flick; flick = Math.abs(rx) > (flick ? .3 : .6); if (aim && typeof aim.by === 'number' && !down(aim.by)) loose(aim.by);
    if (s === 'huddle') { if (hit(B.Y)) return leave(); if (hit(B.RB)) return more(); CARDS.forEach((b, i) => { if (hit(B[b])) pickPlay(i); }); } else if (s === 'line') { if (hit(B.A)) snap(); else if (hit(B.B)) alt().run(); }
    else if (s === 'pocket') { PAD.forEach((b, i) => { if (hit(B[b])) wind(i, B[b]); }); if (hit(11)) alt().run(); if (flicked) g.dodge('juke', Math.sign(rx) * way(g)); } else if (s === 'air') { if (hit(B.A) || hit(B.X) || hit(B.Y)) reachUp(); }
    else if (s === 'run') { if (flicked) g.dodge('juke', Math.sign(rx) * way(g)); if (hit(B.A)) g.dodge('stiff'); if (hit(B.B)) g.dodge('spin'); if (hit(B.Y)) g.dodge('hurdle'); if (hit(B.X)) g.dodge('dive'); }
  }
  function leave() { // F, the purple button, or Y between plays. True when it was for us
    if (!on()) return false; openMenu('Leave the game?', 'The score will not be kept.', [{disc: '#1f9d55', name: 'Keep playing', info: 'The game is paused while you decide', button: 'Play', run: closeMenu}, {disc: '#d81e6a', name: 'Leave', info: 'Go back to the field', button: 'Leave', run: () => { closeMenu(); football.stopPassing(); }}]); return true;
  }

  // ---------- The game goes on ----------
  function start() { page = 0; late = 0; aim = null; cut = true; shown = ''; was = true; stats = {tries: 0, caught: 0, yards: 0, scores: 0, picks: 0, sacks: 0, runs: 0, ran: 0, dashes: 0}; tell('start', 'You are the quarterback', {pad: 'Pick a play with X, A or B. D-pad down lists every button.', keyboard: 'Pick a play with 1, 2 or 3. Your settings list every key.', touch: 'Tap a play to pick it.'}, 7); }
  function skip(g) { // kickoffs, extra points and the other team's drives go by in a moment
    const [mine, theirs] = [g.score[g.you], g.score[1 - g.you]], first = !g.plays; let drive = false; for (let i = 0; g.away && !g.over && i < 60000; i++) { g.step(); if (g.team !== g.you && !/kickoff|xp/.test(g.kind)) drive = true; }
    cut = true; page = 0; if (g.over) return; for (const m of g.men) { m.x = m.tx; m.y = m.ty; m.vx = m.vy = 0; } const them = football.field().teams[1 - g.you][0], n = g.score[1 - g.you] - theirs, us = g.score[g.you] - mine, at = `Your ball${first ? '. Pick a play' : ''}.`; if (us > 1) say(us > 2 ? 'Your defense scored!' : 'Two points!', at, 4); else if (n > 5) say(`${them} touchdown`, at, 4); else if (n > 2) say(`${them} field goal`, at, 4); else if (drive) say(`You stopped the ${them}`, at, 4);
  }
  function advance(dt) { // football.js calls this every frame while you play. True when the crowd has nothing new to cheer for
    const g = game(); if (g.away && g.phase === 'line') { skip(g); return true; } const s = stage(g), f = way(g), x = (+keys.right || 0) - (+keys.left || 0), y = (+keys.up || 0) - (+keys.down || 0), far = Math.max(1, Math.hypot(x, y)); const ease = mode() === 'keyboard' ? 1 - Math.exp(-13 * dt) : 1 - Math.exp(-24 * dt); stick.x += (x / far - stick.x) * ease; stick.y += (y / far - stick.y) * ease; if (Math.abs(stick.x) + Math.abs(stick.y) < .04) stick.x = stick.y = 0; g.pad = {x: stick.y * f, y: stick.x * f, sprint: !!keys.boost}; // turns are curves, not corners
    const press = !!keys.drift; if (press && !was && mode() !== 'pad') main(); was = press; if (aim) { aim.t += dt; if (s !== 'pocket') aim = null; else if (aim.t > .5) loose(aim.by); }
    if (s === 'pocket') tell('pocket', 'Find someone open', {pad: 'Each receiver has a button. Tap it for a lob, hold it for a bullet.', keyboard: 'Each receiver has a number. Tap it for a lob, hold it for a bullet.', touch: 'Tap a receiver for a lob, or hold for a bullet.'}); if (s === 'run') tell('run', 'You have the ball', {pad: 'RT sprints. A stiff arms, B spins, Y hurdles, X dives, and the right stick jukes.', keyboard: 'Shift sprints, Space dodges a tackler and E dives.', touch: 'Run sprints, Dodge gets past a tackler and Dive ends the run.'});
    late += dt; while (late >= gridiron.STEP) { late -= gridiron.STEP; const before = g.phase; for (const m of g.men) { m.px = m.x; m.py = m.y; } g.step(); if (before === 'play' && g.phase === 'dead') count(g); if (before === 'dead' && g.phase === 'line') { cut = g.away; page = !g.away && g.down === 4 ? -1 : g.plays % PAGES.length; break; } } return false;
  }
  function count(g) {
    const p = g.play, gain = Math.round((p.x - p.from) * p.f), mine = p.mine && (p.scramble || g.pick?.keeper); if (p.mine && p.sack) stats.sacks++; if (mine && !p.sack) { stats.runs++; stats.ran += gain; if (/^Touchdown/.test(g.note)) stats.dashes++; }
    if (p.mine) g.drill?.log({sack: !!p.sack, away: !!p.toss, caught: !!p.catch, pick: p.kind === 'pick', threw: !!p.target && !p.toss, ran: !!mine, gain}); if (!p.mine || p.sack || p.toss || !p.target) return; stats.tries++; if (p.kind === 'pick') stats.picks++; if (!p.catch) return; stats.caught++; stats.yards += Math.min(gain, Math.round(50 - p.from * p.f)); if (Math.abs(p.x) >= 50) stats.scores++;
  }
  const line = () => `You threw ${stats.caught} of ${stats.tries} for ${stats.yards} yards, ${stats.scores} touchdown${stats.scores === 1 ? '' : 's'} and ${stats.picks} interception${stats.picks === 1 ? '' : 's'}.`;

  // ---------- The camera: behind you, looking downfield ----------
  function cam(tall) {
    const g = game(), F = football.field(), f = way(g), s = stage(g), p = g.play, m = hand(g), b = g.ball; let x = g.spot, y = g.lane, back = 21.5, up = 11.5; if (s === 'pocket') { x = p.from + Math.min(0, (m.x - p.from) * f + 7) * f; y = g.lane + (m.y - g.lane) * .5; } else if (g.phase !== 'line') { x = b.x; y = b.y * .85; back = s === 'air' ? 17 : 13; up = s === 'air' ? 10 : 7.5; }
    if (tall) { back *= 1.5; up *= 1.5; } const dt = clamp(clock - view.at, 0, .05), far = g.phase === 'line' || s === 'pocket' ? 5 : 9, to = {x, y, back, up, look: far}; view.at = clock;
    // The spot it follows moves like a weight on a spring, so a snap, a catch or a cut never jerks the picture
    if (cut) { cut = false; Object.assign(view, to, {vx: 0, vy: 0}); } else { const w = s === 'run' ? 7 : 5; for (const [p, v] of [['x', 'vx'], ['y', 'vy']]) { view[v] += (w * w * (to[p] - view[p]) - 2 * w * view[v]) * dt; view[p] += view[v] * dt; } for (const p of ['back', 'up', 'look']) view[p] += (to[p] - view[p]) * (1 - Math.exp(-3 * dt)); }
    const q = [F.x + clamp(view.x - f * view.back, -68, 68) * F.yd, view.up * F.yd, F.y + view.y * F.yd * .9, F.x + (view.x + f * view.look) * F.yd, F.yd, F.y + view.y * F.yd]; q.cut = true; return q;
  }

  // ---------- What is drawn over the picture ----------
  let spot = null; const onScreen = (F, x, y, h) => { spot ||= new view3d.kit.T.Vector3(); spot.set(F.x + x * F.yd, h, F.y + y * F.yd).project(view3d.lens()); return spot.z < 1 ? [(spot.x + 1) * cv.clientWidth / 2, (1 - spot.y) * cv.clientHeight / 2] : null; };
  const COLORS = ['#4fa3ff', '#ffd23f', '#ff7a5a', '#7dffa8', '#e6d9ec']; // one for each receiver, on the cards, on the grass and on their buttons
  const order = g => [7, 8, 9, 10].sort((a, b) => (gridiron.OFF[a][2] - gridiron.OFF[b][2]) * way(g)).concat(1); // left to right as you see them, then the running back
  function sketch(c, play, g) { // the little drawing on a card
    const t = c.getContext('2d'), f = way(g), at = (x, y) => [80 + y * f * 2.75, 66 - x * 1.75]; t.clearRect(0, 0, 160, 88); t.lineWidth = 3; t.lineCap = t.lineJoin = 'round'; t.strokeStyle = '#ffffff66'; t.beginPath(); t.moveTo(4, 66); t.lineTo(156, 66); t.stroke(); if (play.kick || (!play.routes && play.hole == null)) { t.strokeStyle = '#ffd23f'; t.beginPath(); if (play.kick) { t.moveTo(80, 78); t.quadraticCurveTo(84, 26, 80, 10); if (play.kick === 'fg') { t.moveTo(62, 6); t.lineTo(62, 26); t.lineTo(98, 26); t.lineTo(98, 6); } } else { t.moveTo(80, 76); t.lineTo(80, 14); t.moveTo(68, 28); t.lineTo(80, 14); t.lineTo(92, 28); } t.stroke(); return; }
    t.fillStyle = '#fff'; for (const [, back, y] of gridiron.OFF) { const [u, v] = at(-back, y); t.beginPath(); t.arc(u, v, 3, 0, TAU); t.fill(); } const draw = (from, list, color) => { t.strokeStyle = color; t.beginPath(); t.moveTo(...from); for (const q of list) t.lineTo(clamp(q[0], 5, 155), Math.max(5, q[1])); t.stroke(); };
    if (play.routes) order(g).forEach((i, n) => { const [, back, y] = gridiron.OFF[i]; draw(at(-back, y), gridiron.path(i, y, play.routes[i]).map(q => at(...q)), COLORS[n]); }); else { const [, back, y] = gridiron.OFF[play.keeper ? 0 : 1]; draw(at(-back, y), [at(-1, play.hole), at(14, play.hole * 1.2), at(10, play.hole * 1.2 - 3), at(14, play.hole * 1.2), at(10, play.hole * 1.2 + 3)], '#ffd23f'); }
  }
  function deal(g) { // the play cards
    const list = choices(g), key = list.join() + mode() + way(g) + g.far(); if (key === shown) return; shown = key; cards.replaceChildren(...list.map((k, i) => { const p = PLAYS[k], b = document.createElement('button'), c = Object.assign(document.createElement('canvas'), {width: 160, height: 88}), m = mode(); sketch(c, p, g); b.append(c, Object.assign(document.createElement('b'), {textContent: p.name}), Object.assign(document.createElement('span'), {textContent: k === 'fg' ? `${g.far()} yards` : p.info})); if (m !== 'touch') { const n = Object.assign(document.createElement('kbd'), {textContent: m === 'pad' ? CARDS[i] : i + 1}); n.dataset.b = n.textContent; b.append(n); } b.onclick = e => { pickPlay(i); if (e.detail) b.blur(); }; return b; }));
  }
  for (let i = 0; i < 5; i++) { const b = document.createElement('button'); b.className = 'catcher'; b.hidden = true; b.tabIndex = -1; b.style.setProperty('--c', COLORS[i]); b.append(document.createElement('b')); b.onpointerdown = e => { if (e.button) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} wind(i, 'p' + e.pointerId); }; b.onpointerup = e => loose('p' + e.pointerId); b.onpointercancel = () => { aim = null; }; box.append(b); bubbles.push(b); }
  function draw() { // once a frame, after the picture
    const g = game(), s = stage(g); box.hidden = !g || !$('menu').hidden; document.body.classList.toggle('passing', !!g); document.body.classList.toggle('huddling', s === 'huddle'); if (!g) { if (shown) shown = ''; return; } const F = football.field(), m = mode(), W = cv.clientWidth, H = cv.clientHeight; slots = order(g); cards.hidden = s !== 'huddle'; if (s === 'huddle') deal(g); else shown = '';
    const p = g.play, f = way(g), team = g.men.slice(g.you * 11, g.you * 11 + 11), foes = g.men.slice((1 - g.you) * 11, (1 - g.you) * 11 + 11), see = g.pick?.routes && (s === 'line' || s === 'pocket');
    if (s === 'line' && (g.pick.routes || g.pick.hole != null)) { // the play, drawn on the grass
      const g2 = flat(), trace = (from, list, color) => { const pts = [from, ...list].map(q => onScreen(F, ...q, 1)).filter(Boolean); if (pts.length < 2) return; g2.lineCap = g2.lineJoin = 'round'; for (const [c, w] of [['#14071f99', 8], [color, 4]]) { g2.strokeStyle = c; g2.lineWidth = w; g2.beginPath(); pts.forEach((q, i) => g2[i ? 'lineTo' : 'moveTo'](...q)); g2.stroke(); } const [x, y] = pts.at(-1); g2.fillStyle = color; g2.beginPath(); g2.arc(x, y, 6, 0, TAU); g2.fill(); }; if (g.pick.routes) slots.forEach((i, n) => { const [, , y] = gridiron.OFF[i], q = team[i]; trace([q.tx, q.ty], gridiron.path(i, y, g.pick.routes[i]).map(([u, v]) => [g.spot + u * f, clamp(g.lane + v, -25, 25)]), COLORS[n]); }); else { const q = team[g.pick.keeper ? 0 : 1], y = g.lane + g.pick.hole; trace([q.tx, q.ty], [[g.spot - f, y], [g.spot + f * 9, y]], '#ffd23f'); }
    }
    const small = m === 'touch' ? 54 : 40, at = []; bubbles.forEach((b, n) => { const q = team[slots[n]], back = n === 4, seen = see && q ? onScreen(F, q.x, q.y, back ? 0 : 42 * F.k) : null; b.hidden = !seen; if (!seen) return; let [x, y] = seen; x = clamp(x, small / 2 + 6, W - small / 2 - 6); y = clamp(y + small * (back ? .6 : -.4), small / 2 + 70, H - small); for (const o of at) if (Math.abs(o[0] - x) < small && Math.abs(o[1] - y) < small) y = o[1] + (back ? small + 2 : -small - 2); at.push([x, y]); const gap = Math.min(...foes.map(d => Math.hypot(d.x + d.vx * .4 - q.x - q.vx * .4, d.y + d.vy * .4 - q.y - q.vy * .4))); b.dataset.open = s === 'line' ? '' : gap > 3.2 ? 'yes' : gap > 1.8 ? 'maybe' : 'no'; const name = m === 'pad' ? PAD[n] : m === 'touch' ? gridiron.OFF[slots[n]][0].replace('SL', 'WR') : String(n + 1); if (b.firstChild.textContent !== name) { b.firstChild.textContent = name; b.setAttribute('aria-label', `Throw to receiver ${n + 1}`); } b.style.transform = `translate(${x - small / 2}px,${y - small / 2}px)`; b.style.setProperty('--hold', aim?.i === n ? clamp((aim.t - .12) / .3, 0, 1) : 0); });
    const text = m === 'touch' ? '' : {huddle: m === 'pad' ? 'RB  More plays     Y  Leave' : '', line: m === 'pad' ? 'A  Snap     B  Change play' : 'Space  Snap', pocket: m === 'pad' ? 'RT  Run     RS press  Throw it away' : 'Shift  Run     Space  Dodge', air: m === 'pad' ? 'A  Catch' : 'Space  Catch', run: m === 'pad' ? 'A  Stiff arm     B  Spin     Y  Hurdle     X  Dive     RS  Juke' : 'Shift  Sprint     Space  Dodge'}[s] || ''; if (tag.textContent !== text) tag.textContent = text; tag.hidden = !text;
  }
  const flat = () => g; // the flat canvas on top of the 3D picture
  return {on, start, advance, between: () => clamp(late / gridiron.STEP, 0, 1), cam, draw, key, pad, action, alt, leave, stage, hand: () => { const g = game(); return g && hand(g); }, line, stats: () => stats && {...stats}, label: () => MAIN[stage()]?.[0] || '', controls: m => LIST[m] || LIST.keyboard, plays: PLAYS};
})();

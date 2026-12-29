'use strict';
// Seeing your friends play: shot put, discus, batting, kicking, football, races, basketball, lifting, fishing and the medal podium.
// Every game still runs on the page of whoever is playing it. What travels is the move they are making, the people they play against,
// and one line for each ball that says where it started and how fast. Everyone else works out the same flight from that.
// sports3d.js draws the balls, what people hold and the fishing lines
sports = (() => {
  const {num, tint} = net, MOVES = new Set(['throw', 'spin', 'kick', 'bat', 'carry', 'aim', 'champ', 'clap', 'wave', 'up']), KINDS = ['run', 'shot', 'disc', 'kick', 'drive', 'bat', 'stand', 'boss', 'jump'], BALLS = ['shot', 'disc', 'football', 'baseball', 'put'], STAGES = ['wait', 'bite', 'reel', 'show'];
  const VENUE = {run: 'run', kick: 'field', drive: 'field', bat: 'bat'}, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, list = v => Array.isArray(v) ? v : [];

  // ---------- What you send ----------
  let moves = 0, movedAt = 0, late = 0, balls = 0, ball = null, row = null, tosses = 0, toss = null, tossRow = null, his = 0, hisAt = 0;
  const playing = () => campus?.state() || boss?.state() || null, kindOf = s => !s || inside ? '' : s === boss?.state() ? 'boss' : s.kind;
  function notice() { // once a frame: has a new move or a new ball started?
    const s = playing(), b = inside ? null : s?.ball || null, at = me.actAt || 0;
    if (Math.abs(at - movedAt) > .05) { movedAt = at; if (at) { moves++; late = r2(clamp(at - clock, -1, 1)); net.hurry(); } }
    if (b !== ball) { ball = b; row = null; if (b) { const boss1 = s === boss?.state(), kind = boss1 ? 'put' : b.kind; row = b.vx !== undefined ? [++balls, kind, 'fly', ...[b.x, b.y, b.h, b.vx, b.vy, b.vh, s.kind === 'kick' ? s.wind * 3.4 : 0].map(r1)] : s.stage === 'pitch' ? [++balls, kind, 'pitch', r2(s.need), r1(s.bend)] : [++balls, kind, 'still', ...[b.x, b.y, b.h].map(r1)]; } net.hurry(); }
    if (inside?.toss !== toss) { toss = inside?.toss; tossRow = toss ? [++tosses, r1(toss.x), r1(toss.y), toss.hit ? 1 : 0, ...['hx', 'hy', 'high', 'secs'].map(k => toss[k] === undefined ? 0 : r2(toss[k]))] : null; if (toss) net.hurry(); }
    if (boss?.state() && Math.abs((boss.HIM.actAt || 0) - hisAt) > .05) { hisAt = boss.HIM.actAt || 0; his++; }
  }
  function held(s, kind) { // what is in your hand
    if (kind === 'shot') return s.stage === 'power' || s.stage === 'angle' ? 'shot' : ''; if (kind === 'disc') return s.stage === 'spin' ? 'disc' : ''; if (kind === 'drive') return s.stage === 'done' ? '' : 'football'; return kind === 'boss' && boss.holding() === me ? 'put' : '';
  }
  const watched = () => net.all().some(m => !m.gone && dist(m, me) < 2600);
  function write() {
    const s = playing(), kind = kindOf(s), f = me.fishing, o = {}, act = !inside && MOVES.has(me.act) ? me.act : ''; const tread = inside && cozy?.state()?.mode === 'run' ? [0, 6, 10, 13.5][cozy.state().speed] || 0 : 0; if (!kind && !act && !f && !tread && !(inside && me.act) && !(tossRow && clock - toss.t < 3)) return moves ? {n: moves, z: 1} : undefined; // z: nothing to show
    o.n = moves; o.d = late; if (act) o.a = act; if (me.racked) o.r = 1; if (me.slow > 1) o.w = r2(me.slow); if (tread) o.g = tread; if (inside && tossRow && clock - toss.t < 3) o.t = tossRow;
    if (kind) { o.k = kind; const h = held(s, kind); if (h) o.h = h; if (row) o.b = row; if (kind === 'run') o.q = s.lane; if (s.stage === 'podium') { o.p = 1; o.l = r1(me.lift || 0); } if (me.medal) o.m = me.medal;
      if (kind === 'boss') o.i = [his, ['aim', 'throw', 'champ', 'clap'].includes(boss.HIM.act) ? boss.HIM.act : '', r2(boss.HIM.a)];
      const cast = [...(s.foes || []), ...(s.mates || []), ...(s.pitcher ? [s.pitcher] : [])]; if (cast.length && watched()) o.c = cast.slice(0, 12).map(p => [Math.round(p.x), Math.round(p.y), r2(p.a), p.shirt, p.act || '', r1(p.lift || 0), p.medal || 0]); }
    if (f) { o.f = [STAGES.indexOf(f.stage), Math.round(f.x), Math.round(f.y), f.again ? 1 : 0, r2(f.load || 0), r2(f.pull || 0), r2(f.won || 0)]; if (f.stage === 'show') o.f.push(f.fish.name, f.fish.lb, f.fish.color, f.fish.belly); }
    return o;
  }

  // ---------- What arrives. All of it is checked before use ----------
  const px = (v, m, r = 3200) => num(v, m.tx - r, m.tx + r, m.tx), py = (v, m, r = 3200) => num(v, m.ty - r, m.ty + r, m.ty);
  function read(m, v) {
    const idle = !v || typeof v !== 'object' || v.z === 1, n = num(v?.n, 0, 1e9); m.medal = 0; if (n !== (m.moves ?? n)) m.movedAt = clock + num(v?.d, -1, 1); m.movedAt ??= -99; m.moves = n; // a move made before you met is not played again
    if (idle) { m.play = m.shot = m.fishing = m.tossed = null; return; } const o = m.play ||= {cast: []};
    o.act = MOVES.has(v.a) ? v.a : undefined; o.kind = KINDS.includes(v.k) ? v.k : ''; o.held = BALLS.includes(v.h) ? v.h : ''; o.racked = v.r === 1; o.slow = num(v.w, 1, 2, 1); o.tread = num(v.g, 0, 20); o.lane = num(v.q, 0, 5, 2); o.podium = v.p === 1; if (!o.act && (o.held === 'shot' || o.held === 'put')) o.act = 'aim';
    if (o.podium && !m.boat) m.lift = aside(m) ? 0 : num(v.l, 0, 25); m.medal = Math.floor(num(v.m, 0, 3));
    { const b = list(v.b); if (!BALLS.includes(b[1])) m.shot = null; else if (m.shot?.id !== b[0]) { const [id, kind, how] = b; m.shot = how === 'pitch' ? {id, kind, how, need: num(b[3], .3, 2, .8), bend: num(b[4], -12, 12), x: campus.MOUND.x, y: campus.MOUND.y, h: 32, t: 0} : {id, kind, how: how === 'fly' ? 'fly' : 'still', x: px(b[3], m), y: py(b[4], m), h: num(b[5], 0, 900), vx: num(b[6], -1500, 1500), vy: num(b[7], -1500, 1500), vh: num(b[8], -1500, 1500), wind: num(b[9], -60, 60), t: 0}; if (kind === 'baseball' && how === 'fly') crack(m.shot); } }
    { const b = list(v.t); if (!b.length) m.tossed = null; else if (m.tossed?.id !== b[0]) { const W = inside ? roomW() : 640, H = inside ? roomH() : 420; m.tossed = {id: b[0], t: clock, x: num(b[1], 0, W), y: num(b[2], 0, H), hit: b[3] === 1, ...(b[5] ? {hx: num(b[4], 0, W), hy: num(b[5], 0, H), high: num(b[6], 40, 300, 86), secs: num(b[7], .5, 2, .85)} : {})}; } }
    { const i = list(v.i); if (o.kind === 'boss' && i.length) { const at = num(i[0], 0, 1e9); if (at !== o.his) { o.hisAt = o.his === undefined ? -99 : clock; o.his = at; } o.hisAct = ['aim', 'throw', 'champ', 'clap'].includes(i[1]) ? i[1] : null; o.hisA = num(i[2], -7, 7); } else o.his = undefined; }
    { const now = performance.now(), rows = list(v.c).slice(0, 12).filter(Array.isArray), gap = clamp((now - (o.heard || 0)) / 1000, .04, 1); o.heard = now; o.cast.length = Math.min(o.cast.length, rows.length); rows.forEach((q, i) => {
      const x = px(q[0], m), y = py(q[1], m), a = num(q[2], -1e4, 1e4), act = MOVES.has(q[4]) ? q[4] : null; let p = o.cast[i]; if (!p || Math.hypot(x - p.tx, y - p.ty) > 300) p = o.cast[i] = {x, y, a, tx: x, ty: y, vx: 0, vy: 0, step: i, skin: SKIN[(i * 3 + 1) % SKIN.length], hair: HAIR[i % HAIR.length], cut: ['short', 'fade', 'curly', 'afro'][i % 4], style: 'tee', act: null, actAt: -99}; else { p.vx += ((x - p.tx) / gap - p.vx) * .5; p.vy += ((y - p.ty) / gap - p.vy) * .5; }
      Object.assign(p, {tx: x, ty: y, ta: a, shirt: tint(q[3], '#8f2a2a'), lift: num(q[5], 0, 25), medal: Math.floor(num(q[6], 0, 3))}); if (p.act !== act) { p.act = act; p.actAt = clock; } }); }
    { const f = list(v.f), stage = STAGES[f[0]]; if (!stage) m.fishing = null; else { const w = m.fishing; if (!w || w.stage !== stage) m.fishing = {stage, t: f[3] === 1 && stage === 'wait' ? 1.4 : 0}; Object.assign(m.fishing, {x: px(f[1], m, 700), y: py(f[2], m, 700), again: f[3] === 1, load: num(f[4], 0, 1), pull: num(f[5], 0, 3), won: num(f[6], 0, 1)}); if (stage === 'show') m.fishing.fish = {name: String(f[7] ?? '').slice(0, 24), lb: num(f[8], .1, 400, 1), color: tint(f[9], '#7d8a5a'), belly: tint(f[10], '#e6e2cc')}; } }
  }

  // ---------- When you are both at it, your friend plays right beside you instead of inside you ----------
  const BESIDE = {shot: [-62, 0], disc: [-84, 0], bat: [-78, 0], jump: [0, 44], kick: [0, -62], stand: [-96, 0], boss: [0, -58]};
  function aside(m) {
    const s = playing(), kind = kindOf(s), k = m.play?.kind; if (!kind || !k || compete?.with(m)) return null; /* when you compete, everyone stands where they really are */ const podium = s.stage === 'podium'; if (podium && m.play.podium) return {x: BESIDE.stand[0], y: 0}; if (kind !== k || podium || m.play.podium || !BESIDE[k]) return null;
    const n = 1 + net.all().filter(q => q.play?.kind === k && q.id < m.id).length; return {x: BESIDE[k][0] * n, y: BESIDE[k][1] * n};
  }
  const lane = () => { const taken = net?.on() ? net.all().filter(m => m.play?.kind === 'run' && !m.gone).map(m => m.play.lane) : []; return taken.includes(2) && !taken.includes(5) ? 5 : 2; }; // the other lanes belong to the runners you race

  // ---------- Every frame ----------
  const loudness = b => clamp(1 - dist(b, me) / 900, 0, 1), thump = b => { const v = inside ? 0 : loudness(b); if (au && v) hiss(au.fx, au.ctx.currentTime, .3 * v, .12, 'lowpass', 500); }, crack = b => { const v = inside ? 0 : loudness(b); if (au && v) { hiss(au.fx, au.ctx.currentTime, .3 * v, .12, 'lowpass', 500); note(au.fx, au.ctx.currentTime, 900, .1 * v, .05, 'square', .005); } };
  function fly(b, dt) { // the same arithmetic as campus.js and boss.js
    b.t += dt; if (b.how === 'still') return; if (b.how === 'pitch') { const u = b.t / b.need, {PLATE, MOUND} = campus, bow = Math.sin(Math.min(1, u) * Math.PI); b.x = PLATE.x + bow * b.bend; b.y = MOUND.y + (PLATE.y - 8 - MOUND.y) * Math.min(u, 1.3); b.h = 32 - 9 * u + bow * 5; b.gone = u > 1.3; return; }
    const put = b.kind === 'put'; if (!b.down) b.vy += b.wind * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vh -= 300 * dt; b.h += b.vh * dt; if (b.h < 3) { b.h = 3; b.vh = Math.abs(b.vh) * (put ? .2 : .3); b.vx *= put ? .35 : .5; b.vy *= put ? .35 : .5; if (!b.down) { b.down = true; thump(b); } }
  }
  let before = performance.now(); function tick() {
    const now = performance.now(), real = Math.min(.25, (now - before) / 1000); before = now; if (!net?.on()) return; notice(); // real: your friend's game goes on while yours is paused or slow
    for (const m of net.all()) {
      const o = m.play; m.aside = o ? aside(m) : null; if (!o) continue; m.actAt = m.movedAt; if (m.shot) fly(m.shot, real); if (m.fishing) m.fishing.t += real; if (m.in) { Object.assign(m.in, {actAt: m.movedAt, racked: o.racked, slow: o.slow}); if (o.tread) m.in.step += o.tread * real; }
      const age = Math.min(.3, (now - o.heard) / 1000), k = 1 - Math.exp(-11 * real); for (const p of o.cast) { const x = p.x, y = p.y; p.x += (p.tx + p.vx * age - x) * k; p.y += (p.ty + p.vy * age - y) * k; p.a += angle(p.ta - p.a) * k; p.step += Math.hypot(p.x - x, p.y - y) / 14; }
    }
  }
  const close = () => net?.on() && !inside ? net.all().filter(m => m.play && !m.gone && dist(m, me) < 2600) : [];
  // The people a friend plays against. While you play the same thing you see your own
  const folks = () => { const mine = VENUE[kindOf(playing())], podium = playing()?.stage === 'podium'; return close().filter(m => !(mine && VENUE[m.play.kind] === mine) && !(podium && m.play.podium)).flatMap(m => m.play.cast); };
  const using = venue => close().some(m => VENUE[m.play.kind] === venue), him = () => close().find(m => m.play.hisAct)?.play || null; // him: what the final boss is doing in a friend's match
  const flying = () => close().filter(m => m.shot && !m.shot.gone).map(m => ({...m.shot, x: m.shot.x + (m.aside?.x || 0), y: m.shot.y + (m.aside?.y || 0)})), hands = () => close().filter(m => m.foot && m.play.held), anglers = () => close().filter(m => m.foot && m.fishing);
  const pace = () => { const s = campus?.state(); return s?.kind === 'run' && (s.stage === 'go' || s.stage === 'done') ? {vx: Math.cos(me.a) * s.v, vy: Math.sin(me.a) * s.v} : me; }; // campus.js moves you along the track without setting your speed
  net.channel('sp', {write, read});
  return {tick, folks, using, him, flying, hands, anglers, lane, pace, tosses: () => (net?.guests() || []).map(p => p.mate.tossed).filter(Boolean)};
})();

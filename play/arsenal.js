'use strict';
// The five guns that each do something of their own. items.js keeps them with the others, and people.js holds their shapes.
// Stun gun: drops people without hurting them, and they get back up. Crossbow: silent. Fifty-cal rifle: goes through people and cars.
// Minigun: the barrels have to spin up first. Grenade launcher: lobs a shell that blows up
arsenal = (() => {
  const {define, arm, DRAW} = pack, slab = (c, x, y, w, h, q = 1) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); }, tilted = (a, f) => () => { g.save(); g.rotate(a); f(); g.restore(); };
  const FALL = 700 /* how fast a grenade drops */, REACH = 130 /* how far a blast gets */, SLEEP = 9 /* seconds someone stays down after the stun gun */, SPIN_UP = .6;

  // ---------- Ammo and guns ----------
  for (const [id, name, price, box, max, c, tip] of [['bolts', 'Crossbow bolts', 18, 8, 80, '#4a4f3a', '#d42a2a'], ['a50', '.50 rounds', 40, 5, 60, '#2b2d32', '#c9793a'], ['belt', 'Minigun rounds', 60, 150, 900, '#5b5f3a', '#d8a640'], ['grenades', 'Grenades', 75, 3, 24, '#3f5a3a', '#ffd23f']]) define(id, {kind: 'ammo', name, price, box, max, info: 'Ammo', pic: DRAW.box(c, tip)});
  // speed: how fast it flies. heavy: how quickly you walk with it. scope: how much of the view is left when you aim. harm: what it does to another player. look: its length, width and color in the air
  arm('stun', {name: 'Stun gun', price: 350, power: .5, range: 260, rate: 1.7, stun: true, quiet: 250, harm: .04, look: [16, .7, '#8fe8ff'], info: 'Drops people without hurting them. Recharges, so it never runs out', pic: tilted(-.2, () => { slab('#ffd23f', -11, -10, 25, 10, 2); slab('#23252b', 11, -9, 5, 8); P('#23252b', -11, -1, -2, -1, -5, 14, -14, 13); line(g, [{x: 17, y: -7}, {x: 20, y: -10}, {x: 21, y: -5}, {x: 25, y: -8}], '#8fe8ff', 1.8); })});
  arm('crossbow', {name: 'Crossbow', price: 600, power: 4, range: 900, rate: 1.4, speed: 950, ammo: 'bolts', quiet: 110, scope: .55, harm: .3, look: [17, .9, '#5b4a35'], info: 'Silent. Nobody around hears it', pic: tilted(-.5, () => { P('#7a5230', -21, -2, 4, -4, 4, 2, -20, 7); slab('#4b4f45', 0, -4, 19, 3.5); for (const s of [-1, 1]) line(g, [{x: 17, y: -2}, {x: 13, y: -2 + s * 9}, {x: 6, y: -2 + s * 15}], '#9aa58a', 3); line(g, [{x: 6, y: -17}, {x: -2, y: -2}, {x: 6, y: 13}], '#f1ece0', 1); slab('#d42a2a', 19, -3.4, 4, 2.4); })});
  arm('fifty', {name: 'Fifty-cal rifle', price: 2500, power: 9, range: 2300, rate: 2, ammo: 'a50', through: true, heavy: .78, scope: .28, harm: .4, look: [60, 2, '#ffe9a8'], info: 'Goes straight through people and cars', pic: tilted(-.5, () => { slab('#767d86', -23, -4, 17, 7); slab('#a3abb5', -7, -4, 14, 6); R('#8a92a0', 6, -3, 19, 2.6); slab('#a3abb5', 23, -5, 5, 6.5); slab('#c3cad2', -7, -11, 16, 5, 2); R('#c3cad2', -1, -7, 3, 4); R('#767d86', -3, 2, 6, 7); line(g, [{x: 13, y: 0}, {x: 10, y: 11}], '#8a92a0', 2); line(g, [{x: 13, y: 0}, {x: 18, y: 10}], '#8a92a0', 2); })});
  arm('minigun', {name: 'Minigun', price: 6000, power: 1, range: 900, rate: .055, ammo: 'belt', spin: true, heavy: .62, wild: .07, harm: .06, look: [34, 1.5, '#ffd76a'], info: 'Spins up, then never lets go. Slow to carry', pic: tilted(-.35, () => { slab('#767d86', -19, -6, 17, 12, 3); for (const y of [-5, -1.6, 1.8]) R('#a3abb5', -3, y, 26, 2.4); slab('#767d86', 4, -6.5, 3, 12); slab('#767d86', 18, -6.5, 3, 12); slab('#5b5f3a', -17, 6, 11, 9); line(g, [{x: -13, y: -6}, {x: -10, y: -12}, {x: -1, y: -12}, {x: 1, y: -6}], '#c3cad2', 2.4); })});
  arm('launcher', {name: 'Grenade launcher', price: 4000, power: 9, range: 950, rate: 1.5, speed: 560, ammo: 'grenades', lob: true, heavy: .85, harm: .5, look: [6, 4.6, '#3f5a3a'], info: 'Lobs a shell that blows up. Stand well back', pic: tilted(-.4, () => { slab('#767d86', -22, -2, 13, 6, 2); slab('#8a9068', 3, -5, 20, 8, 2); C('#a3abb5', -2, 0, 8); for (let i = 0; i < 5; i++) C('#33363c', -2 + Math.cos(i * TAU / 5) * 4.6, Math.sin(i * TAU / 5) * 4.6, 1.7); P('#33363c', -10, 4, -5, 5, -8, 14, -13, 12); })});

  // ---------- The minigun's barrels ----------
  let spin = 0, turned = 0, whirred = -9, dazed = [];
  const trigger = () => !!me.gun && (mouse.down || !!keys.drift), ready = () => !pack.gun().spin || spin >= 1;
  const pace = () => me.gun ? (pack.gun().heavy || 1) * (spin > .3 ? .75 : 1) : 1; // how quickly you walk with what you are holding
  function tick(dt) { // every frame
    if (!dt) return; drift(dt); const on = me.foot && pack.gun().spin && trigger() && pack.rounds() > 0; if (on && spin < .1 && clock - whirred > .4) { whirred = clock; if (au) note(au.fx, au.ctx.currentTime, 70, .16, SPIN_UP, 'sawtooth', .05, 330); }
    spin = clamp(spin + (on ? dt / SPIN_UP : -dt / .9), 0, 1); turned += spin * dt * 30;
    for (const p of dazed) if (p.down && Math.random() < dt * 16) puffs.push({x: p.x + rand(26) - 13, y: p.y + rand(26) - 13, h: 4 + rand(8), q: .7, color: '#aef0ff', life: .12, full: .12}); dazed = dazed.filter(p => p.down && clock < p.zapped + 2.4);
  }

  // ---------- Hits that are not plain bullets ----------
  function stun(p, b) { // out cold for a few seconds, and then they run
    p.stun = true; p.zapped = clock; p.down = clock + SLEEP; p.gun = false; p.aim = 0; gore?.floor(p, b.a); dazed.push(p); youngins?.has(p) ? youngins.stunned() : crime(.3);
  }
  function wake(p) { Object.assign(p, {stun: false, down: 0, fall: null, hurt: null, air: 0, vx: 0, vy: 0}); }
  const seen = (p, b) => !pack.GUNS[b.gun]?.quiet || people.some(q => q !== p && !q.down && dist(q, p) < 300) || !!police?.near(500) || cops.some(c => dist(c, p) < 500); // did anybody notice this one?
  function pierce(c, b) { if (c.held || race) return; const n = [Math.cos(b.a), Math.sin(b.a)]; crash?.blow(c, n, 150, {x: c.x + rand(12) - 6, y: c.y + rand(12) - 6}, 1); } // a fifty-cal round shoves the car it goes through

  // ---------- Grenades ----------
  const climb = (far, up) => up + FALL * far / (2 * pack.GUNS.launcher.speed ** 2); // how steeply to fire so that it comes down that far away
  function lob(b, far, line) { // turns a bullet that just left the launcher into a shell on its way to something far away
    far = clamp(far, 70, pack.GUNS.launcher.range); return Object.assign(b, {lob: true, life: 6, h: line ? line.h : 27, low: line ? line.low : b.low || 0, up: climb(far, line ? line.up : -27 / far)});
  }
  function fly(b, dt) {
    const v = pack.GUNS.launcher.speed; b.vh ??= b.up * v; b.life -= dt;
    for (let n = Math.ceil(v * dt / 8), t = dt / n; n > 0; n--) {
      b.x += Math.cos(b.a) * v * t; b.y += Math.sin(b.a) * v * t; b.vh -= FALL * t; b.h += b.vh * t; if (calm(b)) { b.life = 0; return; }
      const near = (list, r) => list.some(o => !o.down && o !== b.mate && Math.abs(o.x - b.x) < r && Math.abs(o.y - b.y) < r && dist(o, b) < r);
      if (b.h <= 1 || solidAt(b.x, b.y, b.h) || (b.h < 38 && (near([...people, ...(police?.alive() || []), ...(youngins?.alive() || []), ...(hunting?.all() || [])], 15) || near([...traffic, ...RIVALS, ...cops], 24) || near(b.mate ? inside ? [] : [me] : net?.targets() || [], 18)))) { b.life = 0; return blast(b); }
    }
    b.up = b.vh / v; if (Math.random() < dt * 40) puffs.push({x: b.x, y: b.y, h: b.h + b.low, q: 1.5, color: '#b9b4ae', life: .35, full: .35});
  }
  function blast(b) { // a shell of yours, or of another player: b.mate. Theirs can only hurt you, because everything else is worked out on their page
    const at = {x: b.x, y: b.y}, high = (b.low || 0) + Math.max(4, b.h), from = p => Math.atan2(p.y - at.y, p.x - at.x), force = p => clamp(1 - dist(p, at) / REACH, 0, 1); boomSeen(at, high);
    const mine = inside ? 0 : force(me); if (mine) { const n = (.12 + .6 * mine) * (me.foot ? 1 : .5); if (b.mate) net?.wound({...b, hurt: n}); else vitals?.hurt(n, from(me), {blood: 14}); }
    if (b.mate) return; let hit = 0;
    for (const p of people) { const k = force(p); if (k && !p.down && !p.held && !calm(p)) { hit++; knock(p, from(p), 260 + 420 * k); } else if (dist(p, at) < 1000) scare(p, 8); }
    for (const p of police?.alive() || []) { const k = force(p); if (!k) continue; police.shot(p, {a: from(p), power: k > .25 ? 9 : 1}); if (p.down) gore?.struck(p, 260 + 420 * k, from(p)); }
    for (const p of youngins?.alive() || []) { const k = force(p); if (!k) continue; youngins.shot(p, {a: from(p), power: k > .25 ? 9 : 1}); if (p.down) gore?.struck(p, 260 + 420 * k, from(p)); }
    for (const p of hunting?.all() || []) if (!p.down && force(p)) hunting.struck({a: p, b: {x: p.x + .1, y: p.y}}, {a: from(p), power: 9}); hunting?.heard(at, 1500);
    for (const c of crash?.movers() || []) {
      const k = clamp(1 - dist(c, at) / (REACH + 20), 0, 1); if (!k || c.held || race) continue; const a = from(c); crash.blow(c, [Math.cos(a), Math.sin(a)], 160 + 330 * k, {x: c.x + rand(16) - 8, y: c.y + rand(16) - 8}, 2);
      if (!c.boss && k > .3 && [...traffic, ...cops].includes(c)) { c.hits = 0; c.wreck = clock + 12; crime(c.cop ? .8 : .3); }
    }
    if (hit) crime(Math.min(2.5, hit)); if (!hunting?.wild(at) || hit) crime(.5);
  }
  // Fire and smoke are soft round pictures that always face you. x and y lie on the ground, h is up
  let clouds = [], sprites = null;
  function makeSprites() { // the first time something blows up
    if (!clouds.length) return false; const {T, scene} = view3d.kit, map = new T.CanvasTexture(sprite(64, 64, t => { const s = t.createRadialGradient(32, 32, 2, 32, 32, 32); s.addColorStop(0, '#ffffffff'); s.addColorStop(.45, '#ffffffe8'); s.addColorStop(1, '#ffffff00'); t.fillStyle = s; t.fillRect(0, 0, 64, 64); }));
    sprites = Array.from({length: MANY}, () => { const s = new T.Sprite(new T.SpriteMaterial({map, transparent: true, depthWrite: false, fog: false})); s.visible = false; scene.add(s); return s; }); return true;
  }
  function drift(dt) {
    for (const c of clouds) { c.wait -= dt; if (c.wait > 0) continue; const slow = Math.exp(-3 * dt); c.life -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.h += c.vh * dt; c.vx *= slow; c.vy *= slow; c.vh = Math.max(9, c.vh * slow); } clouds = clouds.filter(c => c.life > 0);
  }
  function drawClouds() {
    if (!sprites && !makeSprites()) return;
    sprites.forEach((s, i) => { const c = clouds[i]; s.visible = !!c && !(c.wait > 0); if (!s.visible) return; const t = 1 - c.life / c.full; s.position.set(c.x, c.h, c.y); s.scale.setScalar(c.q * (c.fire ? .7 + t * .9 : .7 + t * 1.3)); s.material.color.set(c.color); s.material.opacity = (c.fire ? .95 : .8) * Math.min(1, (1 - t) * 1.8); });
  }
  let hooked = false; const MANY = 64;
  function boomSeen(at, high) {
    if (!hooked && view3d) { hooked = true; view3d.hook(drawClouds); }
    const near = clamp(1 - dist(at, me) / 2200, 0, 1), between = (a, b) => a + rand(b - a), cloud = (fire, color, q, life, out, up, wait = 0) => { const a = rand(TAU), d = rand(12); clouds.push({x: at.x + Math.cos(a) * d, y: at.y + Math.sin(a) * d, h: high + 6 + rand(10), vx: Math.cos(a) * out, vy: Math.sin(a) * out, vh: up, fire, color, q, life, full: life, wait}); };
    for (let i = 0; i < 12; i++) cloud(false, pick(['#2e2a2c', '#3f3a3c', '#221f23']), between(46, 80), between(1.1, 2), between(20, 130), between(30, 150), between(.05, .22)); for (let i = 0; i < 13; i++) cloud(true, pick(['#ff5a10', '#ff3d08', '#ff8a1f', '#ffb52e']), between(34, 62), between(.3, .6), between(30, 210), between(20, 190)); cloud(true, '#fff6d8', 120, .16, 0, 0); clouds = clouds.slice(-MANY);
    for (let i = 0; i < 16; i++) { const a = rand(TAU), v = between(170, 360), life = between(.35, .7); puffs.push({x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, h: high + 4 + rand(30), q: between(.8, 1.8), color: pick(['#ffd97a', '#fff3d0', '#8f979c']), life, full: life}); } crash?.jar(near ** 2);
    if (au && near && !inside) { const t = au.ctx.currentTime; hiss(au.fx, t, 1.3 * near, .9, 'lowpass', 700); hiss(au.fx, t, .7 * near, .12, 'lowpass', 3200); note(au.fx, t, 95, 1.1 * near, .7, 'sine', .002, 24); hiss(au.fx, t + .12, .25 * near, .8, 'bandpass', 1800); }
  }

  // ---------- What they sound like. False for a gun that sounds like any other ----------
  function sound(id, vol) {
    if (!au) return false; const t = au.ctx.currentTime, f = au.fx;
    if (id === 'stun') { hiss(f, t, .3 * vol, .04, 'highpass', 3000); for (let i = 0; i < 9; i++) note(f, t + .03 + i * .035, 95 + rand(40), .1 * vol, .025, 'square', .001); } else if (id === 'crossbow') { note(f, t, 210, .32 * vol, .13, 'triangle', .002, 88); hiss(f, t, .22 * vol, .07, 'bandpass', 1300); }
    else if (id === 'fifty') { hiss(f, t, 1.3 * vol, .5, 'lowpass', 1700); hiss(f, t, .8 * vol, .06, 'highpass', 2200); note(f, t, 120, 1.1 * vol, .36, 'sine', .002, 28); hiss(f, t + .18, .2 * vol, .9, 'lowpass', 900); } else if (id === 'minigun') { hiss(f, t, .55 * vol, .08, 'lowpass', 2900); note(f, t, 190, .4 * vol, .06, 'sine', .002, 70); }
    else if (id === 'launcher') { note(f, t, 150, .7 * vol, .17, 'sine', .003, 62); hiss(f, t, .4 * vol, .12, 'lowpass', 900); } else return false; return true;
  }
  return {tick, ready, pace, stun, wake, seen, pierce, lob, fly, blast, sound, REACH, turned: () => turned, spin: () => spin};
})();

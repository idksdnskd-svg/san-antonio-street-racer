'use strict';
// Austin City Limits: the festival grounds between Zilker Park and the river. Where every stage and every person stands, the songs, and watching a show.
// festival3d.js draws it. Runs right after football.js, once the buildings are in place. All the bands and songs here are made up
festival = (() => {
  // ---------- The grounds ----------
  const rect = (x0, y0, x1, y1) => ({x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2}), within = (p, r, q = 0) => Math.abs(p.x - r.x) < r.w + q && Math.abs(p.y - r.y) < r.h + q;
  const YARD = [rect(42620, 4620, 43920, 5195), rect(42620, 4140, 43480, 4620)], EDGE = [[42620, 4140], [43480, 4140], [43480, 4620], [43920, 4620], [43920, 5195], [42620, 5195]]; // EDGE: the fence, once around
  const GATES = [{x: 43250, y: 5195, half: 80, name: 'Main gate'}, {x: 43920, y: 4850, half: 45, name: 'Park gate'}], lot = {x: 43640, y: 5390, w: 240, h: 100, rows: 2, keep: true}, path = rect(43170, 5195, 43400, 5300), lobby = rect(43400, 5195, 43880, 5490);
  // a: which way the stage faces. w, d: half its width and depth. h: how high the floor is
  const STAGES = [
    {key: 'main', name: 'Main stage', band: 'Caliche Road', song: 'Gravel in My Boots', x: 43040, y: 4240, a: Math.PI / 2, w: 210, d: 75, h: 26, bpm: 116, far: 640, watch: 'the country band'},
    {key: 'tejano', name: 'Bluebonnet stage', band: 'Los Primos de la Loma', song: 'Polka de la Loma', x: 43600, y: 4692, a: Math.PI / 2, w: 62, d: 38, h: 12, bpm: 126, far: 215, color: '#2f5fc4', watch: 'the Tejano band'},
    {key: 'rock', name: 'Pecan stage', band: 'The Paper Armadillos', song: 'Porch Light Radio', x: 43826, y: 5010, a: Math.PI, w: 62, d: 38, h: 12, bpm: 138, far: 215, color: '#d8452f', watch: 'the rock band'},
    {key: 'blues', name: 'Moonlight stage', band: 'Slow Mesquite', song: 'Low Water Blues', x: 42704, y: 4990, a: 0, w: 62, d: 38, h: 12, bpm: 84, far: 215, color: '#6b3fb0', watch: 'the blues trio'},
    {key: 'grass', name: 'Cedar stage', band: 'The Cedar Fever Pickers', song: 'Pollen Season', x: 43050, y: 5126, a: -Math.PI / 2, w: 62, d: 38, h: 12, bpm: 132, far: 215, color: '#3f8a4a', watch: 'the bluegrass band'}];
  const main = STAGES[0], BOOTH = {x: 43040, y: 4640, w: 40, h: 30}, RAIL = {x: 43040, y: 4366, w: 214, h: 3};
  const TRUCKS = [{x: 43450, name: 'Taco truck', color: '#e0452f', food: ['tacos', 'elote', 'chips']}, {x: 43590, name: 'Raspa truck', color: '#1f9aa8', food: ['raspa', 'mangonada', 'fresca']}, {x: 43730, name: 'Burger truck', color: '#f2a51d', food: ['burger', 'chips', 'fruit']}].map(t => ({...t, y: 5152, w: 52, h: 23}));
  const TREES = [[42680, 4560], [42672, 4330], [43440, 4300], [43440, 4560], [43500, 4990], [43720, 4900], [42880, 4900], [43880, 4680], [42930, 5150]].map(([x, y], i) => ({x, y, q: .85 + i % 3 * .15})), LOOS = Array.from({length: 7}, (_, i) => ({x: 42644, y: 4680 + i * 25, w: 11, h: 11})), TENT = {x: 43390, y: 4690, w: 34, h: 24};
  const at = (s, out, side) => ({x: s.x + Math.cos(s.a) * out - Math.sin(s.a) * side, y: s.y + Math.sin(s.a) * out + Math.cos(s.a) * side}); // a spot measured from a stage: out in front, and to its side
  const box = s => Math.abs(Math.cos(s.a)) > .5 ? {x: s.x, y: s.y, w: s.d, h: s.w} : {x: s.x, y: s.y, w: s.w, h: s.d};

  // Make room, then put up what you cannot walk through
  const over = (r, b, q = 0) => Math.abs(b.x - r.x) < r.w + (b.w || 40) + q && Math.abs(b.y - r.y) < r.h + (b.d || 40) + q;
  const solid = (r, tall) => { const n = Math.ceil(r.w / 55), m = Math.ceil(r.h / 55); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const b = {x: r.x - r.w + (i * 2 + 1) * r.w / n, y: r.y - r.h + (j * 2 + 1) * r.h / m, w: r.w / n, d: r.h / m, h: 0, tall, solid: true}, k = cellKey(b.x, b.y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); } };
  const clearing = [...YARD, path, rect(lot.x - lot.w - 14, lot.y - lot.h - 14, lot.x + lot.w + 14, lot.y + lot.h + 14)];
  seedCity(2002); // the year of the first festival
  for (let i = buildings.length - 1; i >= 0; i--) { const b = buildings[i]; if (!clearing.some(r => over(r, b))) continue; buildings.splice(i, 1); const c = cells.get(cellKey(b.x, b.y)); if (c?.includes(b)) c.splice(c.indexOf(b), 1); }
  lot.way = driveway(lot); addLot(lot, .7); for (const r of YARD) YARDS.push({x0: r.x - r.w, y0: r.y - r.h, x1: r.x + r.w, y1: r.y + r.h});
  const FENCE = []; EDGE.forEach(([x0, y0], i) => { // the fence, with an opening at each gate
    const [x1, y1] = EDGE[(i + 1) % EDGE.length], flat = y0 === y1, lo = flat ? Math.min(x0, x1) : Math.min(y0, y1), hi = flat ? Math.max(x0, x1) : Math.max(y0, y1), g = GATES.find(g => flat ? g.y === y0 && g.x > lo && g.x < hi : g.x === x0 && g.y > lo && g.y < hi), m = g && (flat ? g.x : g.y);
    for (const [a, b] of g ? [[lo, m - g.half], [m + g.half, hi]] : [[lo, hi]]) FENCE.push(flat ? rect(a, y0 - 3, b, y0 + 3) : rect(x0 - 3, a, x0 + 3, b)); });
  const POSTS = GATES.flatMap(g => { const n = g.half > 60 ? 5 : 3, flat = g.y === 5195; return Array.from({length: n - 1}, (_, i) => { const o = (i + 1) * g.half * 2 / n - g.half; return {x: g.x + (flat ? o : 0), y: g.y + (flat ? 0 : o)}; }); }); // wide enough for people, too narrow for cars, and never one in the middle
  for (const r of FENCE) solid(r, 36); for (const p of POSTS) solid({...p, w: 2, h: 2}, 16); solid(box(main), 230); for (const s of STAGES.slice(1)) solid(box(s), 90); solid(RAIL, 22); solid(BOOTH, 90); for (const s of [-1, 1]) solid({x: main.x + s * 262, y: main.y + 20, w: 34, h: 16}, 160);
  for (const t of TRUCKS) solid(t, 52); for (const t of TREES) solid({...t, w: 6, h: 6}, 60); for (const l of LOOS) solid(l, 44); solid(TENT, 50);

  // ---------- Everyone who came. The same crowd for every player ----------
  const LOOKS = 16, fans = [], fan = (s, x, y, o = {}) => { const a = Math.atan2(s.y - y, s.x - x); fans.push({s: STAGES.indexOf(s), x, y, a: a + rand(.24) - .12, look: Math.floor(rand(LOOKS)), k: .93 + rand(.13), beat: rand(.16) - .08, amp: .75 + rand(.5), up: 0, sway: rand(1), sx: 0, sy: 0, ...o}); };
  for (let r = 0; r < 19; r++) for (let i = -13; i <= 13; i++) { const y = 4386 + r * 22 + rand(9), x = main.x + (i + (r % 2) / 2) * 20.5 + rand(8) - 4, thin = 1.2 - r * .032 - Math.max(0, Math.abs(i) - 7) * .06; if (within({x, y}, BOOTH, 16) || (r > 4 && Math.abs(Math.abs(x - main.x) - 150) < 11)) continue; if (Math.random() < thin) fan(main, x, y, {look: (r * 5 + (i + 13) * 3) % LOOKS, up: Math.random() < (r < 5 ? .3 : .1) ? 1 : 0}); }
  for (const s of STAGES.slice(1)) { const n = 7 + Math.floor(rand(3)); for (let i = 0; i < n; i++) { const p = at(s, s.d + 44 + (i % 3) * 27 + rand(12), (i - (n - 1) / 2) * 15 + rand(8) - 4); fan(s, p.x, p.y, {up: i === 2 ? 1 : 0}); } }
  for (const t of TRUCKS) for (let i = 0; i < 3; i++) fans.push({s: 0, x: t.x + 14 + rand(6) - i * 3, y: t.y - 42 - i * 21, a: Math.PI / 2 + rand(.5) - .25, look: Math.floor(rand(LOOKS)), k: .95 + rand(.1), beat: 0, amp: .35, up: 0, sway: rand(1), sx: 0, sy: 0}); // waiting to order
  Math.random = chance;
  const grid = new Map(), G = 60, key = (x, y) => Math.floor(x / G) + ',' + Math.floor(y / G); for (const f of fans) { const k = key(f.x, f.y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(f); }
  const moved = new Set(); // people who made room for you, until they are back in place
  function part(dt) { // the crowd steps aside as you walk through
    if (me.foot && !me.boat) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const f of grid.get(key(me.x + i * G, me.y + j * G)) || []) if (Math.hypot(f.x - me.x, f.y - me.y) < 34) moved.add(f);
    const q = 1 - Math.exp(-7 * dt); for (const f of moved) { const dx = f.x - me.x, dy = f.y - me.y, d = Math.hypot(dx, dy) || 1, k = me.foot ? Math.max(0, 19 - d) : 0; f.sx += (dx / d * k - f.sx) * q; f.sy += (dy / d * k - f.sy) * q; f.stir = true; if (!k && Math.hypot(f.sx, f.sy) < .05) { f.sx = f.sy = 0; moved.delete(f); } } }

  // ---------- The songs. Each one is written out in steps, sixteen to a bar, for the sounds of an old game console ----------
  const A = [0, 4, 7], m = [0, 3, 7]; // major and minor
  // Main stage: an original country two-step in A. Every note is [step, pitch, how many steps it rings]
  const VERSE = [[[2, 64, 2], [4, 69, 2], [6, 71, 2], [8, 73, 4], [12, 71, 2], [14, 69, 2]], [[0, 73, 3], [4, 76, 6], [12, 73, 2], [14, 71, 2]], [[0, 74, 4], [4, 78, 4], [8, 76, 2], [10, 74, 2], [12, 73, 2], [14, 74, 2]], [[0, 73, 8], [10, 71, 2], [12, 69, 2], [14, 66, 2]], [[0, 69, 4], [4, 73, 4], [8, 71, 2], [10, 69, 2], [12, 66, 4]], [[0, 69, 2], [2, 71, 2], [4, 74, 6], [12, 73, 2], [14, 71, 2]], [[0, 71, 6], [6, 73, 2], [8, 71, 4], [12, 68, 4]], [[0, 71, 10], [12, 64, 2], [14, 68, 2]]];
  const CHORUS = [[[0, 78, 6], [6, 76, 2], [8, 74, 4], [12, 76, 2], [14, 78, 2]], [[0, 80, 4], [4, 78, 2], [6, 76, 6], [12, 74, 2], [14, 76, 2]], [[0, 81, 6], [6, 80, 2], [8, 76, 4], [12, 73, 4]], [[0, 78, 3], [3, 76, 1], [4, 73, 8], [14, 73, 2]], [[0, 74, 4], [4, 78, 4], [8, 81, 4], [12, 78, 4]], [[0, 76, 2], [2, 78, 2], [4, 80, 4], [8, 83, 4], [12, 80, 4]], [[0, 81, 12], [12, 78, 2], [14, 76, 2]], [[0, 73, 2], [2, 71, 2], [4, 69, 10]]];
  const LICK = [[[0, 81, 2], [2, 78, 1], [3, 76, 1], [4, 73, 2], [6, 76, 2], [8, 72, 1], [9, 73, 3], [12, 71, 2], [14, 69, 2]], [[0, 64, 2], [2, 66, 2], [4, 69, 2], [6, 71, 2], [8, 73, 1], [9, 76, 3], [12, 78, 2], [14, 81, 2]]];
  const vc = [[57, A], [57, A], [50, A], [57, A], [54, m], [50, A], [52, A], [52, A]], cc = [[50, A], [52, A], [57, A], [54, m], [50, A], [52, A], [57, A], [57, A]], ic = [[57, A], [50, A], [52, A], [57, A]];
  const PARTS = [['intro', 4, ic], ['verse', 8, vc], ['chorus', 8, cc], ['verse', 8, vc], ['chorus', 8, cc], ['solo', 8, vc], ['chorus', 8, cc], ['finale', 4, ic], ['cheer', 4, null]], BARS = PARTS.reduce((n, p) => n + p[1], 0);
  const place = bar => { let b = bar % BARS; for (let i = 0; i < PARTS.length; i++) { const [name, n, chords] = PARTS[i]; if (b < n) return {name, i, bar: b, of: n, chord: chords?.[b % chords.length] || null}; b -= n; } };
  // One note, the way an old console plays it: a thin or a hollow square, or a stepped triangle for the bass
  const shapes = {}; function pulse(duty) { return shapes[duty] ||= (() => { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) { re[i] = 2 / (i * Math.PI) * Math.sin(Math.PI * i * duty) * Math.cos(Math.PI * i * duty); im[i] = 2 / (i * Math.PI) * Math.sin(Math.PI * i * duty) ** 2; } return au.ctx.createPeriodicWave(re, im); })(); }
  function chip(out, t, n, vol, len, duty = .25, from = n, shake = 0) { const c = au.ctx, o = c.createOscillator(), v = c.createGain(); if (duty) o.setPeriodicWave(pulse(duty)); else o.type = 'triangle'; o.frequency.setValueAtTime(midi(from), t); if (from !== n) o.frequency.linearRampToValueAtTime(midi(n), t + .05); if (shake) for (let q = .16; q < len; q += .045) o.frequency.setValueAtTime(midi(n + Math.sin(q * 38) * shake), t + q); v.gain.setValueAtTime(vol, t); v.gain.setValueAtTime(vol * .72, t + Math.min(.05, len * .4)); v.gain.linearRampToValueAtTime(vol * .45, t + len * .85); v.gain.linearRampToValueAtTime(0, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len + .01); }
  const boom = (o, t, v = .5) => note(o, t, 150, v, .13, 'triangle', .001, 45), crack = (o, t, v = .2) => hiss(o, t, v, .09, 'bandpass', 2400), tick8 = (o, t, v = .05) => hiss(o, t, v, .03, 'highpass', 8000);
  const TUNES = {
    main(o, i, bar, t, d) {
      const s = place(bar), ch = s.chord; if (!ch) { if (i === 0 && s.bar < 3) cheer(o, t, s.bar ? .5 : 1); if (s.bar === 3 && i % 4 === 0) tick8(o, t, .3); return; } const [root, kind] = ch, big = s.name === 'chorus' || s.name === 'finale', solo = s.name === 'solo', last = s.bar === s.of - 1;
      const line = s.name === 'verse' ? VERSE[s.bar] : s.name === 'chorus' ? CHORUS[s.bar] : solo ? null : LICK[s.bar % 2]; if (s.name === 'finale' && s.bar === 3) { if (i) return; for (const n of [57, 61, 64, 69, 73]) chip(o, t, n, .07, d * 15, .5); chip(o, t, 33, .34, d * 15, 0); boom(o, t, .6); crack(o, t, .4); cheer(o, t + d * 4, 1); return; }
      if (line) for (const [k, n, len] of line) if (k === i) { chip(o, t, n, .13, d * len * .94, .25, len > 3 ? n - 1 : n, len > 5 ? .22 : 0); if (big && len > 1) chip(o, t, n - (kind === m || has([80, 83, 78], n) ? 4 : 5), .06, d * len * .9, .5); }
      if (solo) { const roll = [0, 2, 1, 0, 2, 3, 1, 2, 0, 2, 1, 3, 2, 1, 0, 1][i], n = [root + 12, root + 12 + kind[1], root + 19, root + 24][roll]; chip(o, t, n + 12, .1, d * .9, .125, i % 8 === 0 ? n + 11 : n + 12); }
      if (i % 8 === 0) chip(o, t, (i ? root - 5 : root) - 12, .34, d * 3.4, 0); if (last && i > 11 && i % 2 === 0) chip(o, t, root - 12 + (i - 10), .28, d * 1.8, 0); // boom...
      if (i % 8 === 4 || (big && i % 8 === 6)) kind.forEach(k => chip(o, t, root + 12 + k, .036, d * 1.5, .5)); // ...chick
      if (i % 8 === 0) boom(o, t, .55); if (i % 8 === 4) crack(o, t, .26); else crack(o, t, i % 2 ? .035 : .06); if (big && i % 4 === 2) tick8(o, t, .12); if (last && i > 12) crack(o, t, .2); if (big && s.bar === 0 && i === 0) { hiss(o, t, .22, 1.2, 'highpass', 5000); cheer(o, t, .6); }
    },
    tejano(o, i, bar, t, d) { // a polka: bass on the beat, bajo sexto between, accordion on top
      const root = [55, 55, 50, 50, 50, 50, 55, 55][bar % 8], n = [[71, 74, 71, 67, 69, 71, 74, 79], [78, 76, 74, 71, 74, 71, 67, 0], [69, 72, 69, 66, 67, 69, 72, 78], [76, 74, 72, 69, 72, 69, 66, 0], [69, 0, 66, 69, 72, 0, 69, 72], [78, 76, 74, 72, 71, 69, 66, 69], [67, 71, 74, 79, 83, 79, 74, 71], [79, 0, 74, 0, 67, 0, 0, 0]][bar % 8][i / 2];
      if (i % 4 === 0) chip(o, t, (i % 8 ? root - 5 : root) - 12, .3, d * 2, 0); if (i % 4 === 2) [0, 4, 7].forEach(k => chip(o, t, root + 12 + k, .04, d, .5)); if (n) for (const k of [0, .12]) chip(o, t, n + k, .075, d * 1.8, .5); if (i % 4 === 0) boom(o, t, .4); if (i % 4 === 2) crack(o, t, .16);
    },
    rock(o, i, bar, t, d) {
      const root = [52, 48, 55, 50][bar % 4], n = [[71, 0, 71, 74, 76, 0, 74, 71], [72, 0, 72, 76, 74, 0, 72, 0], [71, 74, 0, 79, 78, 0, 74, 0], [69, 0, 74, 0, 78, 76, 74, 0]][bar % 4][i / 2];
      if (i % 2 === 0) { chip(o, t, root - 12, .26, d * 1.8, 0); chip(o, t, root, .06, d * 1.7, .5); chip(o, t, root + 7, .05, d * 1.7, .5); tick8(o, t, .1); } if (n && bar % 8 > 1) chip(o, t, n, .1, d * 1.9, .25); if (has([0, 6, 10], i)) boom(o, t, .5); if (has([4, 12], i)) crack(o, t, .32);
    },
    blues(o, i, bar, t, d) { // twelve bars, with a lazy swing
      const root = 52 + [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7][bar % 12]; if (i % 4 === 2) t += d * .67; else if (i % 2) return; if (i % 4 === 0) { chip(o, t, root - 12 + [0, 4, 7, 9][i / 4], .32, d * 3.4, 0); if (i % 8 === 0) boom(o, t, .4); else crack(o, t, .2); } tick8(o, t, .08);
      const n = [[76, 0, 74, 71, 70, 69, 67, 0], [64, 0, 67, 0, 69, 70, 71, 0], [0, 0, 79, 76, 0, 74, 71, 0], [0, 0, 0, 0, 0, 67, 69, 70]][bar % 4][i / 2]; if (n) chip(o, t, n, .11, d * 2.6, .25, n - 1, .25); if (i === 4) [0, 4, 10].forEach(k => chip(o, t, root + 12 + k, .04, d * 1.6, .5));
    },
    grass(o, i, bar, t, d) { // banjo rolls and a chopping mandolin
      const root = [55, 55, 60, 55, 55, 52, 50, 55][bar % 8], minor = root === 52, roll = [0, 1, 2, 3, 1, 2, 0, 3, 2, 1, 3, 0, 2, 1, 3, 2][i], third = minor ? 3 : 4; chip(o, t, root + 12 + [0, third, 7, 12][roll], i % 4 ? .07 : .11, d * .9, .125); if (i % 8 === 0) chip(o, t, (i ? root - 5 : root) - 12, .34, d * 3, 0); if (i % 8 === 4) { [0, third, 7].forEach(k => chip(o, t, root + 24 + k, .04, d * .6, .5)); crack(o, t, .08); }
      const n = [[79, 83, 86, 83], [81, 79, 78, 79], [84, 88, 86, 84], [83, 81, 79, 0], [79, 83, 86, 91], [88, 86, 83, 79], [81, 78, 81, 84], [79, 0, 0, 0]][bar % 8][i / 4]; if (n && bar % 16 > 7) chip(o, t, n, .08, d * 3.7, .5, n - 1, .2);
    }};
  const cheer = (o, t, v) => { hiss(o, t, .16 * v, 2.4, 'bandpass', 1100); hiss(o, t + .15, .12 * v, 2, 'bandpass', 1900); for (let i = 0; i < 4; i++) note(o, t + Math.random() * 1.3, 1500 + Math.random() * 500, .02 * v, .35, 'sine', .04, 2300); };
  // Everyone hears the same bar at the same moment, because the show runs on the time of day
  const now = () => Date.now() / 1000, beat = i => now() % 86400 * STAGES[i].bpm / 60, section = () => { const b = beat(0), bar = Math.floor(b / 4), s = place(bar); return {...s, beat: b, along: (s.bar + b / 4 % 1) / s.of, song: Math.floor(bar / BARS)}; };

  // ---------- Your radio stops at the gate, and the bands take over. Outside, whatever you had on comes back ----------
  let on = false, buses = null; const spots = STAGES.map(() => ({step: null, level: 0}));
  const inArea = (p, q = 0) => [...YARD, path, lobby].some(r => within(p, r, q)), zone = (p, q = 0) => YARD.some(r => within(p, r, q));
  const levels = () => { const d = STAGES.map(s => Math.hypot(s.x + Math.cos(s.a) * s.d - me.x, s.y + Math.sin(s.a) * s.d - me.y)), side = d.map((v, i) => i ? clamp((250 - v) / 170, 0, 1) : 0), near = Math.max(...side), stand = me.under || inside ? 0 : 1; return d.map((v, i) => stand * (i ? side[i] * .8 : clamp(1.12 - v / 1100, .3, 1) * (1 - .88 * near))); };
  function mix() { // called often: how loud each stage is from where you are, and the notes that are coming up
    if (!au || au.ctx.state !== 'running') return; const c = au.ctx; if (!buses) { if (!on) return; const all = c.createGain(); all.gain.value = 0; all.connect(au.fx); buses = STAGES.map(() => { const g = c.createGain(), p = c.createStereoPanner?.(); g.gain.value = 0; if (p) { g.connect(p); p.connect(all); } else g.connect(all); return {g, p}; }); buses.all = all; }
    buses.all.gain.setTargetAtTime(on ? .62 : 0, c.currentTime, on ? .25 : .35); if (!on) { for (const s of spots) s.step = null; return; } const want = levels(), t0 = now() % 86400;
    STAGES.forEach((s, i) => { const {g, p} = buses[i], q = spots[i]; q.level = want[i]; g.gain.setTargetAtTime(want[i], c.currentTime, .15); if (p) p.pan.setTargetAtTime(clamp((Math.cos(me.a + Math.PI / 2) * (s.x - me.x) + Math.sin(me.a + Math.PI / 2) * (s.y - me.y)) / 500, -.55, .55), c.currentTime, .2); if (want[i] < .01) { q.step = null; return; }
      const d = 15 / s.bpm, first = Math.ceil((t0 + .04) / d); if (q.step === null || q.step < first || q.step > first + 60) q.step = first; if (q.lag === undefined || Math.abs(c.currentTime - t0 - q.lag) > .06) q.lag = c.currentTime - t0; // the sound card's clock and the wall clock drift apart, so line them up again now and then
      while (q.step * d < t0 + .4) { TUNES[s.key](g, q.step % 16, Math.floor(q.step / 16), q.step * d + q.lag, d); q.step++; } });
  }
  setInterval(mix, 100);
  function enter() { on = true; if (!au) return; au.gate.gain.setTargetAtTime(0, au.ctx.currentTime, .12); }
  function exit() { on = false; if (!au) return; au.gate.gain.setTargetAtTime(1, au.ctx.currentTime, .25); if (STATIONS[save.radio].own && songs.length) player.play().catch(() => {}); }

  // ---------- Watching a show ----------
  let seen = null, cut = 0, from = 0, yelled = -9, told = false; const busy = () => !!seen;
  const free = () => me.foot && !me.boat && !me.swim && !me.hidden && !inside && !race && !me.fishing && !cozy?.busy() && !street?.busy() && !air?.busy() && !runover?.busy();
  const near = () => { let best = null; STAGES.forEach(s => { const o = {x: me.x - s.x, y: me.y - s.y}, out = o.x * Math.cos(s.a) + o.y * Math.sin(s.a), d = Math.hypot(o.x, o.y); if (out > 0 && d < s.far && (!best || d / s.far < best.d)) best = {s, d: d / s.far}; }); return best?.s; };
  function watch(s) { seen = s; cut = 0; from = clock; me.vx = me.vy = 0; me.gun = false; me.fight = null; me.act = 'nod'; me.a = Math.atan2(s.y - me.y, s.x - me.x); say(s.band, `Playing "${s.song}". ${controls?.words('Press E to cheer and F to stop watching.') ?? ''}`, 5); }
  function leave() { if (!seen) return false; seen = null; if (['nod', 'up'].includes(me.act)) me.act = null; return true; }
  function yell() { me.act = 'up'; yelled = clock; if (au) cheer(au.fx, au.ctx.currentTime, .7); say(pick(['Woo!', 'Yeehaw!', 'Turn it up!', 'One more song!', 'Austin, Texas!']), '', 1.4); }
  function order(t) { openMenu(t.name, `You have $${save.cash}. Your food goes into the bar at the bottom of the screen.`, t.food.map(id => pack.row(id)), () => order(t)); }
  function action() { // E
    if (!free() || !zone(me, 10)) return null; if (seen) return {label: 'Cheer', run: yell}; const t = TRUCKS.find(t => Math.abs(me.x - t.x) < 60 && me.y < t.y && me.y > t.y - 75); if (t) return {label: 'Order food', run: () => order(t)}; const s = near(); return s ? {label: `Watch ${s.watch}`, run: () => watch(s)} : null;
  }
  // The camera moves around the stage and cuts to a new view every few seconds: [eye x, height, y, look x, height, y]
  const SHOTS = [(t, s, k) => [at(s, 250 * k + 60, -90 * k + t * 5 * k), 74 * k + 14, at(s, 0, 0), s.h + 38 * k], (t, s, k) => [at(s, s.d + 34, s.w * .45 - t * 5 * k), s.h + 22, at(s, -s.d * .1, 0), s.h + 26], (t, s, k) => [at(s, s.d + 330 * k - t * 7 * k, 0), 150 * k + 6, at(s, 0, 0), s.h + 44 * k], (t, s, k) => [at(s, s.d * .2, s.w * .8 - t * 3 * k), s.h + 44, at(s, s.d + 160 * k, -s.w * .3), 20], (t, s, k) => [at(s, s.d + 26, -s.w * .55 + t * 6 * k), s.h + 14, at(s, 0, -s.w * .12), s.h + 30]];
  function cam() {
    if (!seen) return null; const t = clock - from, n = Math.floor(t / 7), s = seen, big = s === main, k = big ? 1 : .42, [e, h, l, v] = SHOTS[n % SHOTS.length](t % 7, s, k), q = [e.x, h, e.y, l.x, v, l.y]; q.cut = n !== cut || t < .05; cut = n; return q;
  }

  // ---------- Every frame ----------
  function tick(dt) {
    const show = !title?.shown(), was = on, there = show && !inside && !me.under && !air?.busy() && inArea(me, on ? 40 : 0); if (there && !was) enter(); else if (!there && was) exit(); if (on && !player.paused) player.pause(); if (on && !buses && au) enter();
    if (!there) { told &&= false; if (seen) leave(); if (moved.size && dt) part(dt); return; }
    if (!told && dt && zone(me)) { told = true; say('Austin City Limits', save.sound && save.music ? 'Your radio is off while the bands play. It comes back on when you leave.' : 'Walk up to any stage to watch the band.', 6); } if (zone(me)) me.gun = false;
    if (!dt) return; part(dt); if (seen) { if (!free() || keys.up || keys.down || keys.left || keys.right || Math.hypot(me.vx, me.vy) > 25) leave(); else if (me.act !== 'nod' && clock - yelled > 1.3) me.act = 'nod'; }
  }
  const tags = () => Math.hypot(me.x - 43250, me.y - 4700) > 1900 || seen ? [] : [{t: 'Austin City Limits', x: 43250, y: 5195, h: 150, c: '#ffd23f', far: 1700}, ...STAGES.map((s, i) => ({t: s.name, x: s.x, y: s.y, h: i ? 104 : 300, c: '#fff', far: i ? 420 : 800})), ...TRUCKS.map(t => ({t: t.name, x: t.x, y: t.y, h: 68, c: '#fff', far: 230}))];
  const lamps = [[42760, 4700], [43330, 4700], [43318, 5150], [43560, 5090], [43760, 4800], [42780, 5110], [43420, 4920], [42980, 4960]].map(([x, y]) => ({x, y, px: x, py: y, r: 420})); // tall lights around the grounds, for lamps.js
  const cover = t => { for (const r of clearing) t.fillRect(r.x - r.w, r.y - r.h, r.w * 2, r.h * 2); }; // no wild grass here
  return {YARD, GATES, FENCE, POSTS, STAGES, BOOTH, RAIL, TRUCKS, TREES, LOOS, TENT, LOOKS, fans, moved, lamps, lot, path, at, beat, section, cover, zone, inArea, action, leave, cam, tick, tags, busy, on: () => on, spot: {name: 'Austin City Limits', x: 43250, y: 4700, foot: {x: 43250, y: 5240}, rank: 0, color: '#c2272d'}};
})();

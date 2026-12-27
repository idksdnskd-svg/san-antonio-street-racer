'use strict';
// Hunting: wild animals in the open country between the towns. They graze in small groups, look up when you come close and run from noise.
// Shoot one, pick it up and sell it. Each has a weight, like the fish, and the giants are rare. hunting3d.js draws them
hunting = (() => {
  // lb: smallest and biggest. pay: dollars a pound. odds: how common. group: how many together. hits: pistol shots it takes. wary: how close you get at a walk before it runs. run: its speed. size and wide: for hitting it
  const KINDS = {
    rabbit: {name: 'Cottontail rabbit', short: 'rabbit', lb: [2, 4], pay: 9, odds: 26, group: [1, 3], hits: 1, wary: 130, run: 235, wide: 13, fur: '#9a7f5e'},
    turkey: {name: 'Wild turkey', short: 'turkey', lb: [8, 24], pay: 4, odds: 20, group: [2, 5], hits: 1, wary: 190, run: 190, wide: 15, fur: '#4a3527'},
    doe: {name: 'White-tailed doe', short: 'deer', lb: [75, 130], pay: 1.2, odds: 24, group: [2, 4], hits: 2, wary: 215, run: 300, wide: 19, fur: '#a9774a'},
    buck: {name: 'White-tailed buck', short: 'deer', lb: [110, 200], pay: 1.6, odds: 9, group: [1, 1], hits: 3, wary: 235, run: 305, wide: 20, fur: '#96683f', giant: ['Trophy buck', 220, 300, 2.4]},
    hog: {name: 'Wild hog', short: 'hog', lb: [70, 320], pay: .8, odds: 18, group: [2, 5], hits: 4, wary: 160, run: 215, wide: 20, fur: '#3f3733', giant: ['Giant hog', 400, 650, 1.1]},
    coyote: {name: 'Coyote', short: 'coyote', lb: [20, 46], pay: 2.2, odds: 11, group: [1, 2], hits: 2, wary: 230, run: 275, wide: 16, fur: '#a08a6c'}};
  const LIMIT = 8, MOST = 11, NEAR = 850, FAR = 1500, GONE = 1950, ONE_IN = 30, SELLER = 'the bait shop on Calaveras Lake', bag = () => save.game ||= [], total = Object.values(KINDS).reduce((s, k) => s + k.odds, 0);
  let herd = [], next = 0;

  // ---------- Where they live ----------
  const wild = p => RURAL(p) && !inTown(p) && !offMap(p, 150) && !campus?.zone(p) && !parks?.onPaving(p) && !inYard(p, 160) && !RUNWAYS.some(k => p.x > k.x0 - 300 && p.x < k.x1 + 300 && p.y > k.y - 400 && p.y < k.y + 800); // open country
  const clear = p => !near9(p).some(b => Math.abs(b.x - p.x) < b.w + 24 && Math.abs(b.y - p.y) < b.d + 24) && fromShore(p) > 40 && !riverSegs.some(s => within(p, s, 120)), offRoad = p => !segs.some(s => within(p, s, s.w / 2 + 70)), quiet = p => ![...SHOPS, ...LANDMARKS].some(o => Math.abs(o.x - p.x) < 330 && Math.abs(o.y - p.y) < 330) && !onLot(p, 80);
  function choose() { let n = rand(total); for (const id in KINDS) if ((n -= KINDS[id].odds) < 0) return id; return 'rabbit'; }
  function arrive() { // a group turns up out of reach, ahead of you if you are driving
    const lead = me.foot ? 0 : 1.6, a = rand(TAU), d = NEAR + rand(FAR - NEAR), at = {x: me.x + me.vx * lead + Math.cos(a) * d, y: me.y + me.vy * lead + Math.sin(a) * d}; if (dist(at, me) < NEAR || !wild(at) || !clear(at) || !offRoad(at) || !quiet(at)) return;
    const id = choose(), k = KINDS[id], n = k.group[0] + Math.floor(rand(k.group[1] - k.group[0] + 1)), way = rand(TAU);
    for (let i = 0; i < n && herd.length < MOST; i++) { const p = {x: at.x + (i ? rand(150) - 75 : 0), y: at.y + (i ? rand(150) - 75 : 0)}; if (clear(p) && offRoad(p)) herd.push(born(id, p, way + rand(1) - .5)); }
  }
  function born(id, p, a = rand(TAU), giant = Math.random() < 1 / ONE_IN) {
    const k = KINDS[id], big = giant && k.giant, [lo, hi] = big ? [big[1], big[2]] : k.lb, size = Math.pow(Math.random(), 1.7), lb = Math.round((lo + (hi - lo) * size) * 10) / 10, mid = (k.lb[0] + k.lb[1]) / 2;
    return {id, kind: k, name: big ? big[0] : k.name, lb, value: Math.max(1, Math.round(lb * (big ? big[3] : k.pay))), giant: !!big, x: p.x, y: p.y, a, want: a, step: rand(6), v: 0, pace: 0, wait: rand(4), graze: 0, alert: 0, flee: 0, life: big ? k.hits * 1.8 : k.hits * (id === 'hog' ? .6 + size * .8 : 1), scale: clamp(Math.cbrt(lb / mid), .82, 1.5), shade: .86 + rand(.24), down: 0, vx: 0, vy: 0};
  }

  // ---------- What they do ----------
  function scared(p, from, secs) { if (p.down) return; const away = Math.atan2(p.y - from.y, p.x - from.x); if (p.flee < clock) p.bolt = away + rand(.9) - .45; p.flee = Math.max(p.flee, clock + secs); }
  function heard(from, reach = 950) { for (const p of herd) if (dist(p, from) < reach) scared(p, from, 4 + rand(2)); }
  function roam(p, dt) {
    const k = p.kind, d = dist(p, me), speed = Math.hypot(me.vx, me.vy), near = k.wary * (!me.foot ? speed > 40 ? 1.35 : .6 : speed > 180 ? 1.5 : speed > 20 ? 1 : .55); if (d < near) scared(p, me, 2.5 + rand(1.5));
    const running = p.flee > clock; let go = 0;
    if (running) { const off = angle(Math.atan2(p.y - me.y, p.x - me.x) - p.bolt); if (Math.abs(off) > .8 && d < 700) p.bolt += off * dt; p.want = p.bolt + (p.id === 'rabbit' ? Math.sin(clock * 5 + p.shade * 40) * .7 : 0); go = k.run * (p.hurt ? .72 : 1); p.alert = clock + 2; p.graze = 0; }
    else if (d < near * 1.6 && d > near) { p.alert = clock + 1; p.graze = 0; } // it has noticed you: head up, standing still
    else if (p.alert < clock && (p.wait -= dt) < 0) { p.wait = 2 + rand(5); p.graze = Math.random() < .62 ? 1 : 0; if (!p.graze) p.want = p.a + rand(2.4) - 1.2; }
    else if (p.alert < clock && !p.graze) go = k.run * .13;
    p.v += (go - p.v) * (1 - Math.exp(-(running ? 6 : 3) * dt)); p.a += clamp(angle(p.want - p.a), -(running ? 6 : 1.8) * dt, (running ? 6 : 1.8) * dt); if (p.v < 1) return;
    const to = {x: p.x + Math.cos(p.a) * p.v * dt, y: p.y + Math.sin(p.a) * p.v * dt}, ahead = {x: p.x + Math.cos(p.a) * 40, y: p.y + Math.sin(p.a) * 40};
    if (!clear(ahead) || offMap(ahead, 60) || (!running && !offRoad(ahead))) { const turn = (p.shade > .98 ? 1 : -1) * (running ? 7 : 2.5) * dt; p.a += turn; p.want = p.a; if (running) p.bolt = p.a; if (!clear(to) || offMap(to, 60)) return; }
    p.x = to.x; p.y = to.y; p.step += p.v * dt / (p.id === 'rabbit' ? 7 : p.id === 'turkey' ? 8 : 13);
  }
  function tick(dt) {
    if (!dt || inside || air?.busy()) return; herd = herd.filter(p => dist(p, me) < GONE && !(p.down && clock > p.down));
    if (clock > next) { next = clock + (herd.length ? 1.1 : .35); if (herd.filter(p => !p.down).length < MOST - 2 && Math.hypot(me.vx, me.vy) < 520 && !race) arrive(); }
    for (const p of herd) { if (p.down) continue; const speed = Math.hypot(me.vx, me.vy); if (!me.foot && speed > 130 && dist(p, me) < p.kind.wide + 14) { drop(p, Math.atan2(me.vy, me.vx), speed); p.value = Math.max(1, Math.round(p.value / 2)); p.road = true; me.vx *= .9; me.vy *= .9; continue; } roam(p, dt); }
    if (!save.hunted && me.foot && clock > msgUntil && herd.some(p => !p.down && dist(p, me) < 1300)) { save.hunted = true; say('Animals live out here', 'Look for the orange dots. Walk up slowly, then draw your gun. Running scares them.', 7); }
  }

  // ---------- Shooting them ----------
  function drop(p, a, speed = 0) { p.down = clock + 90; p.v = 0; p.graze = 0; if (gore) speed ? gore.struck(p, speed, a) : gore.shot(p, a); }
  function struck(path, b) { // a bullet on its way from path.a to path.b. True if it hit an animal
    const p = herd.filter(o => !o.down && segDist(o, path) < o.kind.wide * o.scale).sort((q, o) => dist(q, path.a) - dist(o, path.a))[0]; if (!p) return false; p.life -= b.power || 1;
    if (p.life > .01) { p.hurt = clock; p.flee = 0; scared(p, me, 6); gore?.spray(p.x, p.y, 15, b.a, 7, 110, .8); puff(p.x, p.y, p.kind.fur, .16); return true; }
    drop(p, b.a); const label = `${p.name}, ${p.lb} lb`; say(label, `Pick it up. It is worth $${p.value}.`, 4); return true;
  }
  function aim(reach = 520) { // for mobile and the controller: the angle to the closest animal, a little ahead of it if it is running
    if (inside) return null; const p = herd.filter(o => !o.down && dist(o, me) < reach).sort((q, o) => dist(q, me) - dist(o, me))[0]; if (!p) return null; const t = Math.max(0, dist(p, me) - 20) / 1300; return Math.atan2(p.y + Math.sin(p.a) * p.v * t - me.y, p.x + Math.cos(p.a) * p.v * t - me.x);
  }
  const legal = () => !inside && wild(me) && !people.some(p => !p.down && dist(p, me) < 260); // out here nobody calls the police about a gunshot

  // ---------- Picking up and selling ----------
  const close = () => herd.filter(p => p.down && dist(p, me) < 58).sort((a, b) => dist(a, me) - dist(b, me))[0];
  function take(p) {
    if (bag().length >= LIMIT) return say(`You can carry ${LIMIT} animals`, `Sell them at ${SELLER}.`, 4);
    const {id, name, lb, value} = p, tops = save.trophies ||= {}, best = lb > (tops[name] || 0); herd = herd.filter(q => q !== p); bag().push({id, name, lb, value}); if (best) tops[name] = lb; chime([392, 523]);
    say(`${name}, ${lb} lb`, `${best ? 'Your biggest yet. ' : ''}${p.road ? 'A car hit it, so it is worth half: ' : 'Worth '}$${value} at ${SELLER}. Carrying ${bag().length} of ${LIMIT}.`, 5);
  }
  const action = () => { const p = me.foot && !me.swim && close(); return p ? {label: 'Pick up ' + p.kind.short, run: () => take(p)} : null; };
  const pic = () => { g.fillStyle = '#a9774a'; g.beginPath(); g.ellipse(-3, 1, 11, 5.5, 0, 0, TAU); g.fill(); for (const x of [-11, -8, 2, 5]) R('#8a5f3a', x, 3, 2, 12); P('#a9774a', 4, 0, 9, -11, 13, -10, 9, 3); C('#a9774a', 12, -11, 3.4); R('#a9774a', 13, -12, 6, 3.4); C('#1a1410', 13, -12, .8); C('#fff', -14, -1, 2.2); for (const s of [0, 3]) { line(g, [{x: 10 + s, y: -14}, {x: 8 + s * 1.5, y: -20}, {x: 11 + s * 1.5, y: -23}], '#d9c9a6', 1.3); } };
  function sellRow() { // one row for openMenu: sells everything you are carrying
    const list = bag(), worth = list.reduce((s, q) => s + q.value, 0), top = Object.entries(save.trophies || {}).sort((a, b) => b[1] - a[1])[0];
    return {pic, name: 'Sell your animals', info: list.length ? list.map(q => `${q.name} ${q.lb} lb`).join(', ') : top ? `None right now. Your biggest is a ${top[1]} lb ${top[0].toLowerCase()}.` : 'Hunt them in the country between the towns', button: 'Sell $' + worth, off: !list.length, run: () => { save.cash += worth; save.game = []; chime([523, 659, 784]); }};
  }

  // ---------- The flat view, and the dots in the 3D view ----------
  function draw2d(seen) {
    for (const p of herd) if (seen(p)) { const k = p.kind, q = p.scale * (k.wide / 19), bird = p.id === 'turkey', out = p.down ? 1.4 : 1; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(q, q); C('#0003', 0, 3, 12); const dark = '#2b211a';
      if (!bird) for (const [x, y] of [[-9, -5], [-9, 5], [9, -5], [9, 5]]) C(dark, x + (p.down ? 0 : Math.sin(p.step + x + y) * Math.min(4, p.v * .05)), y * out, 2.2); g.fillStyle = k.fur; g.beginPath(); g.ellipse(0, 0, bird ? 11 : 15, bird ? 9 : p.id === 'hog' ? 8.5 : 6.5, 0, 0, TAU); g.fill(); C(k.fur, 17, 0, bird ? 2.6 : 4.6); if (bird) { P('#6d4a30', -8, -9, -18, -7, -18, 7, -8, 9); C('#c0392b', 18, 0, 2); } else P(k.fur, 19, -2.5, 26, 0, 19, 2.5); if (['doe', 'buck'].includes(p.id)) C('#fff', -15, 0, 2.6); if (p.id === 'buck') for (const s of [-1, 1]) line(g, [{x: 17, y: s * 2}, {x: 13, y: s * 9}, {x: 20, y: s * 13}], '#d9c9a6', 1.6); g.restore(); }
  }
  function marks(spot) { // a small dot over each animal, so you can find them from far away on a phone
    if (me.foot && !inside) for (const p of herd) { const d = dist(p, me); if (d > 1600 || (d < 160 && !p.down)) continue; const at = spot(p.x, p.y, p.down ? 22 : 16 + p.kind.wide * 1.6 * p.scale); if (at) { C('#2a1a10b0', at[0], at[1], 4.6); C(p.down ? '#fff' : '#ffa53d', at[0], at[1], 3); } }
  }
  return {KINDS, LIMIT, tick, struck, aim, heard, legal, action, sellRow, pic, draw2d, marks, wild, all: () => herd, fresh: () => { herd = []; next = 0; }, place: (id, p, giant = false) => { const q = born(id, p, rand(TAU), giant); herd.push(q); return q; }};
})();

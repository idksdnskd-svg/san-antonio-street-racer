'use strict';
// Getting hit by a car while you are on foot, whoever is driving it. How far you are sent, how high and how much it hurts all follow the car's speed,
// and all of them have a ceiling, so even the fastest car only throws you a few car lengths. Then you lie there for a moment and get up by yourself.
// Your own page decides whether you were hit, also by friends online. They only get told how you fell, so they can watch it. 5 units a second is 1 mph
runover = (() => {
  const LEAST = 75 /* slower than this and a car only pushes you aside */, REST = .45, RISE = .6, SPARE = 1.6 /* after you get up, nothing hits you for this long */, FAR = 165 /* a car is 64 long */;
  let safe = 0, seen = null;
  const reach = v => Math.min(FAR, 22 + v * .27), harm = v => clamp((v - 35) / 1000, .04, .5), airborne = v => clamp(.4 + v / 1100, .45, .85), height = v => clamp(6 + v * .055, 10, 36);

  // ---------- The fall itself, the same for you and for friends you see ----------
  function start(p, v, sign) { const secs = airborne(v); p.toss = {t: 0, v, sign, secs, slide: .35, high: height(v), way: 0, far: 0, gone: 0}; p.leap = null; p.fight = null; p.down = 1; p.fall = {t: 0, secs, turns: v > 330 ? 1 : 0, sign, k: 0}; return p.toss; }
  function play(p, dt) { // moves the body through the air, onto the ground and back up. True once it is standing again
    const f = p.toss; f.t += dt; const u = Math.min(1, f.t / f.secs), up = f.t - f.secs - f.slide - REST; p.hop = 4 * f.high * u * (1 - u);
    if (up <= 0) { p.fall.k = u * (2 - u); return false; } p.fall.turns = 0; p.fall.k = Math.max(0, 1 - up / RISE); if (up < RISE) return false; stand(p); return true;
  }
  function stand(p) { p.toss = p.fall = null; p.down = 0; p.hop = 0; }

  // ---------- You ----------
  const free = () => me.foot && !inside && !me.boat && !me.swim && !me.under && !me.hidden && !me.toss && clock > safe && !race && !street?.busy() && !campus?.busy() && !boss?.busy();
  function touching(c) { // is this car's bodywork on you, and is it coming your way? Gives its speed
    const dx = me.x - c.x, dy = me.y - c.y; if (Math.abs(dx) > 60 || Math.abs(dy) > 60 || crash.above(c)) return 0; const {l, w} = crash.size(c), cos = Math.cos(c.a), sin = Math.sin(c.a);
    if (Math.abs(dx * cos + dy * sin) > l + 9 || Math.abs(dy * cos - dx * sin) > w + 6) return 0; const [x, y] = crash.speedOf(c), v = Math.hypot(x, y); return v >= LEAST && x * dx + y * dy > 0 ? v : 0;
  }
  const shock = c => { c.v *= .55; c.shock = clock + 2.6; };
  function hit(c, v, friend) {
    const [x, y] = crash.speedOf(c), way = Math.atan2(y, x), off = ((me.y - c.y) * Math.cos(way) - (me.x - c.x) * Math.sin(way)) / crash.size(c).w, a = way + clamp(off, -1, 1) * .45; // off to the side you were standing on
    street?.bye(); if (cozy?.busy()) cozy.clear(); if (me.fishing) stopFishing(); me.act = null; const gun = me.gun; me.gun = false; me.hurt = null;
    Object.assign(start(me, v, Math.cos(angle(a - me.a)) < 0 ? 1 : -1), {way: a, far: reach(v), gun}); thud(2); if (au) hiss(au.fx, au.ctx.currentTime, clamp(v / 700, .2, .6), .18, 'lowpass', 900);
    if (!friend) { if (c.crash) { if (!c.crash.far) { c.crash.v[0] *= .8; c.crash.v[2] *= .8; } } else if (!c.lent) shock(c); } // the driver stops to look
    for (const p of people) if (!p.down && dist(p, me) < 260) scare(p, 3); vitals?.hurt(harm(v), a, {from: friend, blood: Math.round(clamp(v / 28, 4, 18))});
  }
  function hold(dt) { // index.html calls this in place of walking. True while you are off your feet
    const f = me.toss; if (!f) return false; if (!dt) return true;
    if (seen && Math.hypot(me.x - seen.x, me.y - seen.y) > 90) { stop(); return false; } // something else has moved you
    const flying = f.t < f.secs, u = clamp((f.t + dt) / f.secs, 0, 1), s = clamp((f.t + dt - f.secs) / f.slide, 0, 1), to = f.far * (.78 * u + .22 * (1 - (1 - s) * (1 - s))), go = Math.max(0, to - f.gone); f.gone = to; // most of the way through the air, and the rest sliding
    me.x += Math.cos(f.way) * go; me.y += Math.sin(f.way) * go; me.vx = Math.cos(f.way) * go / dt; me.vy = Math.sin(f.way) * go / dt; keepIn(me);
    walls(me, 12, (nx, ny, deep) => { me.x += nx * deep; me.y += ny * deep; const into = Math.cos(f.way) * nx + Math.sin(f.way) * ny; if (into < 0 && f.gone < f.far) f.far = f.gone + (f.far - f.gone) * .4; }); // a wall takes most of what is left
    const up = play(me, dt); seen = {x: me.x, y: me.y};
    if (flying && f.t >= f.secs) { if ((me.under || !roadAt(me)) && inRiver(me)) { stop(); spurt(me.x, me.y, 26, 26, 46); if (au) hiss(au.fx, au.ctx.currentTime, .3, .4, 'bandpass', 800); return false; } thud(1); for (let i = 0; i < 4; i++) puff(me.x + rand(20) - 10, me.y + rand(20) - 10, '#cfc6ba', .4); }
    if (up) { me.gun = f.gun && !inside; done(); } return true;
  }
  function done() { safe = clock + SPARE; seen = null; me.vx = me.vy = 0; }
  function stop() { if (me.toss) { stand(me); done(); } }
  function tick(dt) { // every frame, once all the cars have moved
    for (const m of net?.all() || []) if (m.toss) { if (!m.foot || m.gone || m.swim) stand(m); else play(m, dt); }
    if (me.toss && (!me.foot || inside || me.boat)) stop(); if (!dt || !crash || !free()) return;
    for (const c of [...crash.movers(), ...(together?.cars() || [])]) { if (c.held) continue; const v = touching(c); if (v) return hit(c, v, null); }
    for (const m of net?.cars() || []) { if (m.vx === undefined || m.boat || !net.fights?.(m)) continue; const v = touching(m); if (v) return hit(m, v, m); } // with player fights off, friends cannot run you over either
  }

  // ---------- Friends online: one number says how fast the car was, and its sign which way you fell ----------
  net?.channel?.('fl', {
    write: () => me.toss ? Math.round(me.toss.v) * me.toss.sign : undefined,
    read(m, n) { if (!Number.isFinite(n) || !n) { m.fell = 0; return; } if (m.fell === n) return; m.fell = n; if (m.foot && !m.gone && !m.toss) { start(m, clamp(Math.abs(n), LEAST, 1500), Math.sign(n)); if (dist(m, me) < 900) thud(2); { const c = traffic.find(c => !c.lent && !c.crash && c.v >= LEAST && dist(c, m) < 90); if (c) shock(c); } gore?.spray(m.x, m.y, 22, Math.atan2(m.vy, m.vx), 8, 130, .8); } }
  });
  return {hold, tick, stop, busy: () => !!me.toss, reach, harm};
})();

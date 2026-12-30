'use strict';
// How your car or motorcycle holds the road. Each axle's tires grip sideways only up to a point: past it they slide, squeal, smoke and leave marks.
// Braking puts weight on the front tires and lifts it off the back ones, the handbrake lets the back end go, and dirt holds on less than asphalt.
// index.html works out the engine and the brakes, and hands over here for everything sideways. The world is 5 units a second to 1 mph, and about 11 units to a meter
handling = (() => {
  const GRIP = 530 /* how hard the tires can push sideways, in units a second, every second */, PEAK = .15 /* the slip angle where they hold best */, NOSE = 20, TAIL = 20 /* from the middle to each axle */, SWING = 430 /* how hard it is to turn the car around */, STEP = 1 / 120;
  const calm = {front: 0, rear: 0, lock: 0}, slip = {...calm}; let load = 0, last = null, bitten = 0, squeal = null;
  const curve = x => { const k = Math.abs(x), s = Math.sign(x); return k < 1 ? s * k * (1.5 - .5 * k * k) : s * Math.max(.8, 1 - .16 * (k - 1)); }; // more grip up to the peak, then a little less once they slide
  const grip = road => GRIP * ride().turn * (road ? 1 : .35 + .55 * (ride().rough || .55));

  function drive(dt, fwd, side, push, road, wet) { // push: how hard the engine or the brakes work right now
    const bike = isBike(me), hold = grip(road) * (wet ? .5 : 1 - .15 * weather.now().wet), rearHold = clamp(.68 + .057 * (ride().slide || 7), .75, 1.15) * (bike ? 1.1 : 1), brake = !!keys.drift; let spin = me.spin || 0, a = me.a, left = Math.min(dt, .05);
    load += (clamp(-push / 1300, -.16, .2) - load) * (1 - Math.exp(-9 * dt)); // weight moves to the front under braking and to the back when you speed up
    while (left > 1e-5) {
      const h = Math.min(STEP, left), u = fwd, v = Math.abs(u), live = u > 0 ? clamp((v - 45) / 90, 0, 1) : 0; left -= h;
      const mu = hold * (1 + .35 * Math.min(1, (v / 800) ** 2)), agile = 1.75 * ride().turn /* never turns quicker than this, in radians a second */, bend = Math.min(.62, (NOSE + TAIL) * Math.min(mu / Math.max(v, 1), agile) / Math.max(v, 1) + PEAK * Math.min(1, agile * v / mu * .62)), want = (me.steer || 0) * (.65 + .35 * Math.abs(me.steer || 0)), r = Math.atan2(side - TAIL * spin, Math.max(v, 1));
      const wheels = clamp(want * (live < 1 ? lerpTo(.62, bend, live) : bend) + r * .8 * live, -.75, .75), f = Math.atan2(side + NOSE * spin, Math.max(v, 1)) - wheels; me.wheels = wheels; // when the back slides out, the front wheels turn into the slide by themselves, as they do in a real car
      const power = push > 0 ? Math.min(.9, push / (mu * .55)) : 0, F = -mu * .5 * (1 + load) * curve(f / PEAK), R = -mu * .5 * (1 - load) * rearHold * (brake ? .4 : Math.sqrt(1 - power * power * .8)) * curve(r / PEAK);
      side += (F + R - spin * u) * h; fwd += (spin * side - F * Math.sin(wheels) * .5) * h; spin += (NOSE * F - TAIL * R) / SWING * h; spin *= Math.exp(-(1.1 + (Math.abs(r) > .75 ? 5 : 0)) * h); // it is hard to spin all the way around
      if (live < 1) { const slow = u * Math.tan(want * .55) / (NOSE + TAIL), k = 1 - live; spin += (slow - spin) * (1 - Math.exp(-30 * k * h)); side *= Math.exp(-14 * k * h); } // at walking pace nothing slides
      a += spin * h; slip.front = Math.abs(f) / PEAK * live; slip.rear = Math.abs(r) / PEAK * live;
    }
    me.a = a; me.spin = spin; slip.lock = push < -180 && fwd > 220 ? 1 : 0; const c = Math.cos(a), s = Math.sin(a); me.vx = c * fwd - s * side; me.vy = s * fwd + c * side; tracks(dt, fwd, push, road, bike);
  }
  const lerpTo = (p, q, k) => p + (q - p) * k;

  // ---------- Marks on the road, smoke, dust and the sound ----------
  const past = (v, from, to) => clamp((v - from) / (to - from), 0, 1);
  function tracks(dt, fwd, push, road, bike) {
    const c = Math.cos(me.a), s = Math.sin(me.a), v = Math.hypot(me.vx, me.vy), launch = push > 60 && fwd > 4 && fwd < 80 && (me.gas || 0) > .5 ? .8 : 0;
    const rear = Math.max(past(slip.rear, 1.05, 2.4), launch, slip.lock * .7, keys.drift && v > 60 ? .5 : 0), front = Math.max(past(slip.front, 1.25, 2.6) * .7, slip.lock * .8), dry = !inRiver(me), now = [];
    for (const [x, k] of [[-18, rear], [19, front]]) for (const z of bike ? [0] : [-11, 11]) now.push({x: me.x + c * x - s * z, y: me.y + s * x + c * z, k: dry ? k : 0});
    if (last && last.length === now.length && Math.hypot(now[0].x - last[0].x, now[0].y - last[0].y) < 60) now.forEach((p, i) => { if (p.k > .06 && road) { skids.push([{x: last[i].x, y: last[i].y}, {x: p.x, y: p.y}, p.k * (i < now.length / 2 ? 1 : .8), clock]); } }); last = now;
    if (skids.length > 600) skids.splice(0, skids.length - 600); if (!dry) return hush();
    const plume = slip.lock && !keys.drift ? 9 : 34; /* braking hard leaves a wisp, a slide leaves a cloud */ for (const p of now) if (p.k > .15 && Math.random() < dt * plume * p.k) smoke(p.x - c * 4, p.y - s * 4, road ? '#d9d7d4' : '#b59a72', .7 + p.k * .7, road ? .5 : .6);
    if (!road && v > 90 && Math.random() < dt * v / 16) { const p = now[Math.random() * now.length | 0]; smoke(p.x, p.y, '#b9a07a', .9 + Math.random() * .7, clamp(v / 900, .15, .55)); } // dust off the road
    screech(road ? clamp(Math.max(rear, front) * past(v, 20, 160), 0, 1) : 0);
  }
  const smoke = (x, y, color, life, thick) => puffs.push({x: x + rand(4) - 2, y: y + rand(4) - 2, vx: me.vx * .16 + rand(16) - 8, vy: me.vy * .16 + rand(16) - 8, color, life, full: life, soft: thick});
  function screech(k) { // one sound that is always there and only gets louder
    if (!au) return; if (!squeal) { if (k < .1) return; const {ctx} = au, src = ctx.createBufferSource(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), v = ctx.createGain(); src.buffer = au.noise; src.loop = true; a.type = b.type = 'bandpass'; a.Q.value = 7; b.Q.value = 3; v.gain.value = 0; src.connect(a); a.connect(b); b.connect(v); v.connect(au.fx); src.start(); squeal = {a, b, v}; }
    const t = au.ctx.currentTime, hz = 880 + 260 * k + Math.sin(clock * 23) * 30; squeal.a.frequency.setTargetAtTime(hz, t, .05); squeal.b.frequency.setTargetAtTime(hz * 1.04, t, .05); squeal.v.gain.setTargetAtTime(k > .12 ? k * .55 : 0, t, .06);
  }
  const hush = () => { if (squeal && au) squeal.v.gain.setTargetAtTime(0, au.ctx.currentTime, .05); };

  // ---------- Walls: a glancing blow scrapes and turns the car along the wall, instead of stopping it like a cushion ----------
  function struck(vx, vy) { // the speed just before the wall was looked at
    const dx = me.vx - vx, dy = me.vy - vy, hit = Math.hypot(dx, dy); if (hit < 45 || !me.hero) return; const off = angle(Math.atan2(me.vy, me.vx) - me.a), n = [-dx / hit, -dy / hit];
    if (Math.abs(off) < 1.5 && Math.hypot(me.vx, me.vy) > 40) me.spin = clamp((me.spin || 0) * .4 + off * 3.2, -2.6, 2.6); if (hit > 110 && clock > bitten) { bitten = clock + .3; crash?.thump({x: me.x + n[0] * 20, y: me.y + n[1] * 20}, n, hit * .7); }
  }
  function rest() { me.spin = 0; me.wheels = 0; load = 0; last = null; Object.assign(slip, calm); hush(); } // out of the car, or put somewhere else
  return {drive, struck, rest, hush, slip: () => slip};
})();

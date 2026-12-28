// Passengers: how a friend sits in your car, and how they hold on behind you on a motorcycle. rides.js says who sits where.
// They are attached to the body of the car or motorcycle, so they lean, tip and bounce with it
(() => {
  if (typeof GFX === 'undefined' || !GFX || !rides) return;
  const {T, M} = GFX, {makeNear, pose, reachTo, lookKey} = GFX.people, V = new T.Vector3(), mix = (a, b, t) => a + (b - a) * t, ease = v => v * v * (3 - 2 * v), HIP = 17;
  const clear = Object.assign(M.glass.clone(), {opacity: .3}); // clearer windows, so you can see who is riding along
  const still = {sit: 1, lie: 0, lift: 0, step: 0, act: null, gun: false, tool: null, fight: null, hurt: null, leap: null, toss: null, fall: null, down: 0, hop: 0, swim: false, boat: null, fishing: null, slant: 0, bend: 0, vx: 0, vy: 0, snack: null};
  const throwAway = g => { g.parent?.remove(g); g.traverse(o => { if (o.userData.baked) o.geometry.dispose(); }); };

  function foot(m, i, x, y, out) { // bends a leg so the ankle is at x, y from the hip. out: how far the knee points to the side
    const a = 8.74, b = 7.4, d = clamp(Math.hypot(x, y), 3, a + b - .05); m.legs[i].rotation.set((i ? -1 : 1) * out, 0, Math.atan2(x, -y) + Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1))); m.knees[i].rotation.set(0, 0, Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)) - Math.PI);
  }
  function hand(m, i, space, x, y, z, px, py, pz) { // a hand goes to a place on the car, however the shoulders are turned
    V.set(x, y, z); space.localToWorld(V); m.chest.worldToLocal(V); V.sub(m.arms[i].position); reachTo(m, i, V.x, V.y, V.z, px, py, pz);
  }

  // ---------- On the back of a motorcycle: arms around the rider, who blocks the view, so they look past one shoulder ----------
  function pillion(k, bike, e, c) {
    const s = bike.saddle, S = .84, low = s.bar[0] < 3, [px, py] = s.hip, hx = px - 5.7, hy = py + (low ? 2 : 2.7), t = clock + k.seed, inK = ease(clamp((clock - e.since) / .55, 0, 1)), up = 1 - inK;
    const go = Math.abs(bike.speed || 0), rush = clamp((bike.push || 0) / 420, -1, 1); k.rush = mix(k.rush || 0, rush, .1); k.grip = mix(k.grip ?? 0, go > 12 ? 1 : 0, .07); const g = k.grip, tip = bike.tip || 0, bent = -(.1 + s.lean * .06) * g - .03 + clamp(k.rush, -.5, .7) * .14, glance = clamp(tip * 1.5, -.7, .7);
    k.scale.setScalar(S); k.position.set(hx - up * 1.5, hy - HIP * S + Math.sin(inK * Math.PI) * 3.4, up * 5.5); k.inner.position.set(0, 0, 0); k.inner.rotation.set(0, 0, 0);
    k.chest.rotation.set(tip * .12, 0, bent); const side = Math.sin(t * .31) > 0 ? 1 : -1; k.look = mix(k.look || 0, g ? side * .42 : Math.sin(t * .6) * .8, .05); k.head.rotation.set(-tip * .35, k.look - glance * .5, -bent * .75 + .04);
    const peg = [s.rear + (low ? 7.5 : 6.4), s.peg[1] + (low ? 1.6 : 2.6)]; for (const i of [0, 1]) foot(k, i, (peg[0] - hx) / S, (peg[1] + 1 - hy) / S, .42);
    if (up > .01) { k.legs[0].rotation.x = mix(.42, 1.35, Math.sin(inK * Math.PI)); k.knees[0].rotation.z = mix(k.knees[0].rotation.z, -.5, Math.sin(inK * Math.PI)); } // the far leg swings over the seat
    k.updateWorldMatrix(true, true); const squeeze = Math.max(0, -k.rush) * .5, lx = px + s.lean * .3 + 2.9 - squeeze, ly = py + 4.1 - s.lean * .08; for (const i of [0, 1]) { const f = i ? 1 : -1, w = g * inK; hand(k, i, bike.body, mix(hx + 4.6, lx, w), mix(hy + 1.9, ly + f * .35, w) + Math.sin(w * Math.PI) * 1.2, f * mix(3.1, .9, w) + f * Math.sin(w * Math.PI) * 3.4, -.5, -.45, f * 1.1); }
  }

  // ---------- In a car: an arm on the window ledge in front, hands in the lap in the back, and swaying against every corner ----------
  function seated(k, car, e, c, dt) {
    const {x, y, fit, sill} = car.seats, S = .5 * fit, f = e.seat === 2 ? -1 : 1, z = f * 4.3, sx = x + (e.seat ? -7.6 : 1.5), t = clock + k.seed, inK = ease(clamp((clock - e.since) / .45, 0, 1)), up = 1 - inK, go = Math.abs(car.speed || 0);
    const turn = dt > .001 && car.faced !== undefined ? clamp(angle(c.a - car.faced) / dt, -3, 3) : 0; k.sway = mix(k.sway || 0, clamp(turn * go / 900, -1, 1), .1); k.rush = mix(k.rush || 0, clamp((car.push || 0) / 500, -1, 1), .1); const bob = Math.sin(t * 13) * Math.min(.05, go / 12000);
    k.scale.setScalar(S); k.position.set(sx, y + .3 - 11.07 * fit + bob, z + f * up * 3); k.inner.position.set(0, 0, 0); k.inner.rotation.set(0, 0, 0); k.chest.rotation.set(-k.sway * .22, 0, .1 + k.rush * .12 - up * .35);
    const chat = Math.sin(t * .37) > .35 ? -f * .75 : Math.sin(t * .23) * .55; k.look = mix(k.look || 0, chat, .05); k.head.rotation.set(k.sway * .16, k.look, -.08 - k.rush * .1 + (chat === -f * .75 ? Math.sin(t * 5) * .04 : 0)); // now and then they turn to talk to whoever is driving
    for (const i of [0, 1]) { k.legs[i].rotation.set((i ? -1 : 1) * .1, 0, 1.42); k.knees[i].rotation.set(0, 0, -1.2); }
    k.updateWorldMatrix(true, true); const ledge = e.seat === 0 ? 1 : -1, air = clamp((go - 140) / 160, 0, 1); for (const i of [0, 1]) { const q = i ? 1 : -1; if (i === ledge) hand(k, i, car.detail, sx + 3.1, y + 1.5 + air * (.9 + Math.sin(t * 4.2) * .55), f * (sill + mix(-.2, 1.7, air)), -.5, -.8, q * .9); else hand(k, i, car.detail, sx + 3, y - 1.9, z + q * 1.1, -.6, -.7, q * .6); } // with some speed, a hand rides the wind
  }

  GFX.riders = (m, c) => { // world3d.js calls this for every car it has just placed
    const list = c.fares, had = m.fares; if (!list && !had && !c.doors && !m.wing) return;
    const {doors} = c; if ((doors || m.wing) && !m.bike && !m.far) for (const s of [-1, 1]) { m.wing ||= {}; if (!m.wing[s]) { if (!doors?.[s]) continue; const w = m.wing[s] = GFX.flap(c); w.scale.z = s; m.body.add(w); } m.wing[s].visible = !!doors?.[s]; m.wing[s].hinge.rotation.y = -1.15 * ease(doors?.[s] || 0); }
    const all = m.fares ||= new Map(), here = m.far && !m.bike ? [] : list || []; for (const [p, k] of all) if (!here.some(e => e.p === p && k.key === lookKey(p))) { throwAway(k); all.delete(p); }
    if (!m.bike && !m.far && !!m.airy !== here.length > 0) { m.airy = here.length > 0; m.body.traverse(o => { if (o.material === (m.airy ? M.glass : clear)) o.material = m.airy ? clear : M.glass; }); }
    const dt = clock - (m.rode ?? clock); m.rode = clock; if (here.length) m.updateWorldMatrix(true, false);
    for (const e of here) { let k = all.get(e.p); if (!k) { k = makeNear(e.p); k.key = lookKey(e.p); k.traverse(o => { if (o.isMesh) o.castShadow = m.bike; }); (m.bike ? m.body : m.detail).add(k); all.set(e.p, k); } pose(k, Object.assign(Object.create(e.p), still)); m.bike ? pillion(k, m, e, c) : seated(k, m, e, c, dt); }
    m.faced = c.a; if (!all.size) m.fares = null;
  };
})();

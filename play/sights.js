'use strict';
// Aiming. Hold LT on a controller or the right mouse button, or tap Aim on a phone, while your gun is drawn: the camera moves in over your shoulder,
// a small white reticle shows in the middle of the screen, and your shots go where it points. Without a gun in your hand it does nothing
sights = (() => {
  const dot = $('reticle'), wants = new Set() /* what is asking to aim: pad, mouse or button */, NEAR = .7, LEVEL = -.04 /* a touch down, so the reticle starts on people and not over their heads */; let k = 0 /* 0 is the normal camera, 1 is all the way in */, aiming = false, pitch = 0, close = NEAR, back = 46, side = 13, from = null, base = 0, then = 0;
  const able = () => me.foot && me.gun && !me.boat && !me.swim && !inside?.room.calm && !campus?.zone(me) && !wheel?.open() && !wheel?.away();
  function hold(who, on) { if (on) wants.add(who); else wants.delete(who); if (who === 'button') hud(); }
  const lens = () => 1 + (close - 1) * k; // how much of the normal view is left
  function tick(now) { // every frame, before anything moves
    const dt = clamp((now - then) / 1000, 0, .05), can = able(), on = can && wants.size > 0; then = now; if (!can) wants.delete('button');
    if (on !== aiming) { aiming = on; dot.hidden = !on; document.body.classList.toggle('aiming', on); if (on) { pitch = LEVEL; close = pack.gun().scope || NEAR; } hud(); if (!on) unlock(); }
    k += ((on ? 1 : 0) - k) * (1 - Math.exp(-13 * dt)); if (Math.abs((on ? 1 : 0) - k) < .004) k = on ? 1 : 0;
  }
  function turn(x, y) { me.a = angle(me.a + x * lens()); pitch = clamp(pitch + y * lens(), -.5, .5); } // right and up. The closer you zoom in, the finer it gets
  function place(eye, at, x, z, ground, size, blocked, dt) { // moves the normal camera toward the one over your shoulder. blocked says whether something solid is at a spot
    if (!k) { from = null; return; } base = ground; const c = Math.cos(me.a), s = Math.sin(me.a), flat = Math.cos(pitch), rise = Math.sin(pitch), high = ground + 39 * size, spot = (b, r) => [x - c * flat * b * size - s * r * size, Math.max(ground + 9, high - rise * b * size), z - s * flat * b * size + c * r * size];
    let b = 46, r = 13; while (b > 14 && blocked(...spot(b, r))) b -= 4; if (b <= 14) { b = 46; r = 0; while (b > 14 && blocked(...spot(b, r))) b -= 4; }
    const e = from && dt ? 1 - Math.exp(-14 * dt) : from ? 0 : 1; back += (b - back) * e; side += (r - side) * e; const p = spot(back, side); from = {x: p[0], y: p[2], h: p[1] - ground};
    eye.x += (p[0] - eye.x) * k; eye.y += (p[1] - eye.y) * k; eye.z += (p[2] - eye.z) * k; at.x += (p[0] + c * flat * 100 - at.x) * k; at.y += (p[1] + rise * 100 - at.y) * k; at.z += (p[2] + s * flat * 100 - at.z) * k;
  }
  // Which way a shot has to leave your gun to land on what the reticle covers: a is the angle, up how far it climbs for every step forward. The camera sits beside you and
  // above the gun, so this is not quite the way you face. list holds [who, how wide, how tall], solid says whether a wall is somewhere, and muzzle is how high you hold the gun
  function shot(you, list, reach, solid, muzzle) {
    if (!from) return {a: me.a, up: 0, h: muzzle, low: base, far: reach}; const c = Math.cos(me.a), s = Math.sin(me.a), climb = Math.tan(pitch), own = (you.x - from.x) * c + (you.y - from.y) * s, high = d => from.h + climb * d; let far = own + reach;
    if (climb < 0) far = Math.min(far, from.h / -climb); // the ground
    for (const [t, wide, tall] of list) { const x = t.x - from.x, y = t.y - from.y, ahead = x * c + y * s; if (ahead > own + 8 && ahead < far && Math.abs(y * c - x * s) < wide && high(ahead) > -4 && high(ahead) < tall) far = ahead; }
    for (let d = own + 12; d < far; d += 12) if (solid(from.x + c * d, from.y + s * d, high(d))) far = d;
    far = Math.max(far, own + 24); const x = from.x + c * far - you.x, y = from.y + s * far - you.y; return {a: Math.atan2(y, x), up: (Math.max(0, high(far)) - muzzle) / Math.max(12, Math.hypot(x, y) - 20), h: muzzle, low: base, far: Math.hypot(x, y)};
  }

  // The mouse: the right button aims, moving it looks around, and the left button shoots. The browser holds on to the pointer meanwhile, so it never runs into the edge of the screen
  const unlock = () => { if (document.pointerLockElement === cv) document.exitPointerLock(); };
  addEventListener('mousedown', e => {
    if (e.target !== cv || controls?.touch()) return; if (e.button === 0 && wants.has('mouse')) mouse.down = true; if (e.button !== 2 || !able()) return; hold('mouse', true);
    try { cv.requestPointerLock?.()?.catch?.(() => {}); } catch {}
  });
  addEventListener('mouseup', e => { if (e.button === 0) mouse.down = false; if (e.button === 2) { hold('mouse', false); unlock(); } });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === cv && !aiming && !wants.has('mouse')) unlock(); }); // you let go before the browser was ready
  addEventListener('mousemove', e => { if (aiming && wants.has('mouse')) turn(e.movementX * .0026, -e.movementY * .0022); });
  cv.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => wants.clear());
  $('aim').onclick = e => { hold('button', !wants.has('button')); e.currentTarget.blur(); };
  return {hold, tick, turn, place, shot, lens, able, on: () => aiming, amount: () => k, tip: () => pitch * k};
})();

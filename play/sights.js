'use strict';
// Aiming. Hold LT on a controller or the right mouse button, or tap Aim on a phone, while your gun is drawn: the camera moves in over your shoulder,
// a small white reticle shows in the middle of the screen, and your shots go where it points. Without a gun in your hand it does nothing
sights = (() => {
  const dot = $('reticle'), wants = new Set() /* what is asking to aim: pad, mouse or button */, NEAR = .7, SCOPE = .42, LEVEL = -.04 /* a touch down, so the reticle starts on people and not over their heads */; let k = 0 /* 0 is the normal camera, 1 is all the way in */, aiming = false, pitch = 0, close = NEAR, back = 46, side = 13, from = null, then = 0;
  const able = () => me.foot && me.gun && !me.boat && !me.swim && !inside?.room.calm && !campus?.zone(me) && !wheel?.open() && !wheel?.away();
  function hold(who, on) { if (on) wants.add(who); else wants.delete(who); if (who === 'button') hud(); }
  const lens = () => 1 + (close - 1) * k; // how much of the normal view is left
  function tick(now) { // every frame, before anything moves
    const dt = clamp((now - then) / 1000, 0, .05), can = able(), on = can && wants.size > 0; then = now; if (!can) wants.delete('button');
    if (on !== aiming) { aiming = on; dot.hidden = !on; document.body.classList.toggle('aiming', on); if (on) { pitch = LEVEL; close = pack.gun().id === 'rifle' ? SCOPE : NEAR; } hud(); if (!on) unlock(); }
    k += ((on ? 1 : 0) - k) * (1 - Math.exp(-13 * dt)); if (Math.abs((on ? 1 : 0) - k) < .004) k = on ? 1 : 0;
  }
  function turn(x, y) { me.a = angle(me.a + x * lens()); pitch = clamp(pitch + y * lens(), -.5, .5); } // right and up. The closer you zoom in, the finer it gets
  function place(eye, at, x, z, ground, size, blocked, dt) { // moves the normal camera toward the one over your shoulder. blocked says whether something solid is at a spot
    if (!k) { from = null; return; } const c = Math.cos(me.a), s = Math.sin(me.a), flat = Math.cos(pitch), rise = Math.sin(pitch), high = ground + 39 * size, spot = (b, r) => [x - c * flat * b * size - s * r * size, Math.max(ground + 9, high - rise * b * size), z - s * flat * b * size + c * r * size];
    let b = 46, r = 13; while (b > 14 && blocked(...spot(b, r))) b -= 4; if (b <= 14) { b = 46; r = 0; while (b > 14 && blocked(...spot(b, r))) b -= 4; }
    const e = from && dt ? 1 - Math.exp(-14 * dt) : from ? 0 : 1; back += (b - back) * e; side += (r - side) * e; const p = spot(back, side); from = {x: p[0], y: p[2], h: p[1] - ground};
    eye.x += (p[0] - eye.x) * k; eye.y += (p[1] - eye.y) * k; eye.z += (p[2] - eye.z) * k; at.x += (p[0] + c * flat * 100 - at.x) * k; at.y += (p[1] + rise * 100 - at.y) * k; at.z += (p[2] + s * flat * 100 - at.z) * k;
  }
  function shot(me2, list, reach) { // the angle from you to what the reticle covers. The camera sits beside you, so that is a little different from the way you face
    const c = Math.cos(me.a), s = Math.sin(me.a); if (!from) return me.a; const own = (me2.x - from.x) * c + (me2.y - from.y) * s; let far = pitch < -.01 ? clamp(from.h / Math.tan(-pitch), own + 60, reach) : reach, best = null;
    for (const t of list) { const x = t.x - from.x, y = t.y - from.y, ahead = x * c + y * s; if (ahead > own + 8 && ahead < reach && Math.abs(y * c - x * s) < 16 && (!best || ahead < best)) best = ahead; }
    if (best) far = best; return Math.atan2(from.y + s * far - me2.y, from.x + c * far - me2.x);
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
  return {hold, tick, turn, place, shot, lens, able, on: () => aiming, amount: () => k};
})();

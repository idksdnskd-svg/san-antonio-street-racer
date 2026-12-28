'use strict';
// The weapon wheel. A quick press of the gun button (C, LB on a controller, Draw gun on a phone) draws your gun or puts it away.
// Holding it opens the wheel: point at a gun and let go. Every gun keeps its own place, and the ones you have not bought are dark
wheel = (() => {
  const HOLD = 240, DEEP = 10 /* how far the pointer has to move before it picks */, box = $('wheel'), ring = box.firstElementChild, name = $('wheelname'), info = $('wheelinfo'), all = Object.values(pack.GUNS), turn = TAU / all.length;
  let since = 0, open = false, hot = 0, how = '', moved = false, tapped = false, from = null, size = 0; const at = {x: 0, y: 0};
  const away = () => title?.shown() || !in3d() || !$('menu').hidden || !$('talk').hidden || !$('finale').hidden || !$('chat').hidden || phone?.shown() || atlas?.isBig() || street?.busy() || campus?.busy() || boss?.busy() || cozy?.busy() || air?.busy() || !!me.fishing;

  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2), old = g, mid = size / 2, far = mid - 4, hole = mid * .44, gap = .025; if (ring.width !== Math.round(size * dpr)) ring.width = ring.height = Math.round(size * dpr);
    g = ring.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, size, size); g.translate(mid, mid); C('#1c0b27b0', 0, 0, hole - 5);
    all.forEach((q, i) => {
      const a = i * turn - Math.PI / 2, mine = pack.owns(q.id), on = i === hot; g.beginPath(); g.arc(0, 0, far, a - turn / 2 + gap, a + turn / 2 - gap); g.arc(0, 0, hole, a + turn / 2 - gap * 2, a - turn / 2 + gap * 2, true); g.closePath();
      g.fillStyle = on ? mine ? '#d81e6a' : '#54405c' : mine ? '#3a1d4af0' : '#1c0b27c0'; g.fill(); if (on) { g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.stroke(); }
      g.save(); g.translate(Math.cos(a) * mid * .79, Math.sin(a) * mid * .79); g.scale(size / 248, size / 248); g.globalAlpha = mine ? 1 : .28; q.pic(); g.restore();
      g.fillStyle = mine ? '#fff' : '#cdbbd6'; g.font = `700 ${Math.max(13, size * .036)}px Barlow,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(mine ? q.ammo ? pack.rounds(q) : '∞' : '$' + q.price, Math.cos(a) * mid * .54, Math.sin(a) * mid * .54); // the number is closer to the middle than the picture
    }); g = old;
    const q = all[hot], mine = pack.owns(q.id); name.textContent = q.name; info.textContent = !mine ? 'Not bought yet' : q.ammo ? `${pack.rounds(q)} ${pack.ITEMS[q.ammo].name.toLowerCase()}` : q.info;
  }
  function show() {
    open = true; moved = false; from = {...at}; mouse.down = false; hot = Math.max(0, all.indexOf(pack.gun())); size = Math.round(Math.min(440, innerWidth * .92, innerHeight * .88)); box.style.setProperty('--size', size + 'px'); box.hidden = false; draw();
  }
  function close() { since = 0; open = false; tapped = false; box.hidden = true; }
  function light(i) { if (i === hot) return; hot = i; draw(); }
  function point(x, y, least) { // which way you point, from the middle. Shorter than least does not count
    if (!open || Math.hypot(x, y) < least) return false; moved = true; light(((Math.round((Math.atan2(y, x) + Math.PI / 2) / turn) % all.length) + all.length) % all.length); return true;
  }
  const mouseAt = e => point(e.clientX - innerWidth / 2, e.clientY - innerHeight / 2, size * .2);
  function choose() {
    const q = all[hot]; close(); if (!pack.owns(q.id)) return say(q.name, 'You have not bought this one yet. Gun stores sell it.', 3);
    if (pack.gun() !== q) { save.gun = q.id; reload = Math.max(reload, .3); chime([420, 560]); } if (!me.foot || me.boat) say(q.name, 'This is the gun you will draw when you are on foot.', 3); else if (!me.gun) gunKey(); hud();
  }
  function down(button = '') { if (open) return; since = performance.now(); how = button; }
  function up() { // a quick press is the gun itself, and letting go of the wheel takes the gun you point at
    if (!since) return; since = 0; if (!open) return gunKey(); if (how !== 'button' || moved) choose(); // a button on the screen that you let go of without pointing leaves the wheel open, so you can tap a gun
  }
  function tick(now) { if (open ? away() : since && away()) { if (open) close(); } else if (since && !open && now - since > HOLD) show(); }
  function key(e) { // true when the key was for the wheel
    if (!open) return false; const n = /^(?:Digit|Numpad)([0-9])$/.exec(e.code), nth = n && (+n[1] || 10) - 1 /* 0 is the tenth */, step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.code];
    if (e.code === 'Escape') close(); else if (n && all[nth]) { moved = true; light(nth); } else if (step) { moved = true; light((hot + step + all.length) % all.length); } else if (e.code === 'Enter') choose(); else return false; e.preventDefault(); return true;
  }
  // The mouse, and fingers once the wheel stays open. While a finger holds Draw gun on a phone, controls.js follows it
  addEventListener('pointermove', e => { at.x = e.clientX; at.y = e.clientY; if (open && e.pointerType === 'mouse' && Math.hypot(at.x - from.x, at.y - from.y) > DEEP) mouseAt(e); }, true);
  box.addEventListener('pointerdown', () => { tapped = true; }); box.addEventListener('pointerup', e => { if (!tapped) return; tapped = false; mouseAt(e) ? choose() : close(); });
  box.addEventListener('touchstart', e => e.preventDefault(), {passive: false}); box.addEventListener('contextmenu', e => e.preventDefault());
  $('gun').addEventListener('pointerdown', e => { if (e.button || (e.pointerType === 'touch' && controls?.touch())) return; at.x = e.clientX; at.y = e.clientY; down('button'); });
  addEventListener('pointerup', e => { if (how === 'button' && since && !(e.pointerType === 'touch' && controls?.touch())) { up(); $('gun').blur(); } });
  $('gun').onclick = e => { if (!e.detail) gunKey(); }; // Enter, Space and screen readers
  addEventListener('blur', close); addEventListener('resize', close);
  return {down, up, point, key, tick, close, away, step: n => { moved = true; light((hot + n + all.length) % all.length); }, open: () => open};
})();

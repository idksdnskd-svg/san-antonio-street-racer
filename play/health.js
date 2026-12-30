// Your health: the bar at the top of the screen, the one way anything hurts you, and what happens when it runs out.
// It only comes back when you eat, sleep or rest, so nothing in here refills it
vitals = (() => {
  const box = $('life'), [lag, fill] = box.querySelectorAll('i'), num = box.querySelector('b'), flash = $('ouch'), LOW = .25;
  let by = null, shown = -1; // by: the player who landed the last hit, or null when it was anyone else
  function hurt(n, a = 0, {from = null, blood = 0, least = 0} = {}) { // n is a share of full health, a the way the blow travels, least where it stops hurting
    if (!(n > 0) || health <= 0) return; const was = health; health = Math.max(Math.min(was, least), Math.round((was - n) * 1e4) / 1e4); by = from;
    if (blood && me.foot) gore?.spray(me.x, me.y, 22, a, blood, 130, .8); flash.getAnimations().forEach(f => f.cancel()); flash.animate([{opacity: Math.min(1, .45 + n * 3)}, {opacity: 0}], {duration: 450, easing: 'ease-out'});
    if (was > LOW && health <= LOW && health > 0) say('You are badly hurt', 'Eat something or get some sleep to heal.', 5);
  }
  const shot = b => { puff(b.x, b.y, '#ff5a4d', .2); hurt(b.harm || (me.foot ? .1 : .05), b.a, {blood: 9}); }; // a police bullet: a car door stops half of it
  function draw() {
    const now = clamp(Math.ceil(health * 100 - 1e-6), 0, 100); if (now === shown) return; const up = shown >= 0 && now > shown; shown = now;
    fill.style.width = lag.style.width = now + '%'; num.textContent = now; box.className = now <= LOW * 100 ? 'low' : now <= 50 ? 'half' : ''; box.setAttribute('aria-valuenow', now);
    if (up) fill.animate([{filter: 'brightness(1.7)'}, {filter: 'none'}], 700);
  }
  const BILL = [.05, 250]; // what going down costs: a small share of the cash on you, and never more than this many dollars. Money in the bank is safe
  function tick() { // every frame, after everything that can hurt you
    if (health <= 0) { const who = by; by = null; if (who && net?.on()) net.downed(who); else caught('You are down', 'You wake up with a hospital bill.', ...BILL); } draw();
  }
  function fresh(saved) { by = null; health = saved > 0 ? Math.min(1, saved) : 1; draw(); } // games saved before there was a bar start at full health
  draw(); return {hurt, shot, tick, fresh, BILL};
})();

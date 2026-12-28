'use strict';
// Wheelies: on a motorcycle, pull back on the left stick of a controller while you roll. How far you pull is how high the front wheel comes up.
// controls.js writes the stick into keys.wheelie, and nothing on the keyboard or the phone does. bikes3d.js tips the bike and leans the rider back.
wheelie = (() => {
  const TOP = {sport: .84, tall: .7, classic: .7, cruiser: .52}; // the highest each kind of motorcycle goes, in radians. A long, low cruiser would drag its tail
  let up = 0, v = 0, riding = false;
  function able(fwd) { return !me.foot && !me.boat && isBike(me) && !me.flooded && !me.crash && !keys.drift && !(keys.down > .1) && fwd > (riding ? 45 : 70); }
  function tick(dt) {
    for (const m of net?.all() || []) m.wheelie = m.foot ? 0 : (m.wheelie || 0) + ((m.lifted || 0) - (m.wheelie || 0)) * (1 - Math.exp(-14 * dt));
    if (me.foot || !isBike(me)) { up = v = me.wheelie = 0; riding = false; return; } if (!dt) return;
    const pull = keys.wheelie || 0, fwd = me.vx * Math.cos(me.a) + me.vy * Math.sin(me.a); riding = able(fwd) && pull > (riding ? .22 : .45);
    if (riding) { // up quickly, then balancing: the bike never holds perfectly still
      const to = TOP[MODEL_OF[me.kind].shape] * clamp(.3 + (pull - .22) * 1.05, .3, 1) + Math.sin(clock * 3.1) * .022 + Math.sin(clock * 5.3) * .012; v += ((to - up) * 30 - v * 8.5) * dt;
    } else if (up > 0 || v > 0) v -= 6.5 * dt; // let go and the front wheel falls
    up += v * dt; if (up <= 0) { up = 0; if (v < -1) { thud(0); v *= -.16; } else v = 0; } me.wheelie = up;
  }
  net?.channel('wy', {write: () => me.wheelie > .01 ? +me.wheelie.toFixed(2) : undefined, read: (m, up) => { m.lifted = net.num(up, 0, .9); }}); // friends see it too
  return {tick, up: () => up};
})();

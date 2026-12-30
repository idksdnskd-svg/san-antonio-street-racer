'use strict';
// Rain that comes and goes. Whether it rains depends only on the shared clock in almanac.js, so friends in one room get the same storm at the same moment.
// now(): rain is how hard it comes down, gloom how grey the sky is, and wet how much water is on the streets. All go from 0 to 1.
// The streets get wet while it rains and take about three game hours to dry off. rain3d.js draws it, and handling.js gives wet tires a little less grip
const weather = (() => {
  const SLOT = 9, CHANCE = .4, DRY = 3.2, hash = n => { const v = Math.sin(n * 127.1 + 41.7) * 43758.5453; return v - Math.floor(v); }; // in every stretch of nine game hours there may be one storm
  const storm = k => hash(k) > CHANCE ? null : {from: k * SLOT + .6 + hash(k + .31) * 3.2, long: 2.6 + hash(k + .57) * 3, hard: .5 + .5 * hash(k + .83)}, up = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const out = {rain: 0, gloom: 0, wet: 0, flash: 0}; let forced = null, bolt = -99, next = 0;
  function at(h) {
    let rain = 0, gloom = 0, wet = 0; const k = Math.floor(h / SLOT);
    for (const s of [storm(k - 1), storm(k), storm(k + 1)]) { if (!s) continue; const t = h - s.from, end = t - s.long; if (t < -1.2 || end > DRY) continue;
      rain = Math.max(rain, s.hard * up(0, .5, t) * (1 - up(-.6, 0, end))); gloom = Math.max(gloom, up(-1.1, .1, t) * (1 - up(-.2, 1.2, end))); wet = Math.max(wet, up(.05, .8, t) * (1 - up(0, DRY, end))); }
    return {rain, gloom, wet};
  }
  let felt = -1; function now() { // worked out once a frame
    if (clock === felt) return out; const dt = Math.min(.1, clock - felt); felt = clock; Object.assign(out, forced || at(almanac.shown()));
    if (out.rain > .7 && clock > next) { if (next && dt > 0) { bolt = clock; ambience?.thunder?.(1 + Math.random() * 1.6); } next = clock + 14 + Math.random() * 26; } const t = clock - bolt; out.flash = t < .5 ? Math.exp(-t * 9) : 0; return out;
  }
  return {now, at, force: w => { forced = w; felt = -1; }};
})();

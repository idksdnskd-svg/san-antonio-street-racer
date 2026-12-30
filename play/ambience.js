'use strict';
// What you hear around you: traffic, horns, building work and grackles in the city, and wind in the open country. All of it is clear on foot
// and soft inside a vehicle. Your own footsteps are here too: they land when your feet do. index.html makes the sounds, and this file mixes them
ambience = (() => {
  const LOUD = 1, CAR = .26, BIKE = .5, ROOM = .1, CARS = 4, HEAR = 620; // how much of the outside gets through, and how far away you hear a car
  let kit = null, next = {}, city = 0, wild = 0, town = 0;
  const soft = (param, to, secs = .4) => param.setTargetAtTime(to, au.ctx.currentTime, secs), off = () => !!title?.shown() || !$('menu').hidden || !!air?.busy();

  // ---------- The parts that never stop: a low roll of traffic, the wind, people talking, and the cars closest to you ----------
  function noise(secs, depth) { // a long stretch of noise that loops without a click. Deeper noise is softer at the top, like a far-off road
    const c = au.ctx, rate = c.sampleRate, n = Math.floor(rate * secs), lap = Math.floor(rate * .5), all = new Float32Array(n + lap); let low = 0, most = 0; for (let i = 0; i < all.length; i++) { low += (Math.random() * 2 - 1 - low) * depth; all[i] = low; }
    const buffer = c.createBuffer(1, n, rate), out = buffer.getChannelData(0); for (let i = 0; i < n; i++) { const k = i / lap; out[i] = k < 1 ? all[i] * Math.sqrt(k) + all[n + i] * Math.sqrt(1 - k) : all[i]; most = Math.max(most, Math.abs(out[i])); } for (let i = 0; i < n; i++) out[i] /= most; return buffer;
  }
  function build() {
    const c = au.ctx, gain = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; }, filter = (type, hz, to, q = .7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; n.connect(to); return n; }, side = (v, to) => { const n = c.createStereoPanner?.(); if (!n) return to; n.pan.value = v; n.connect(to); return n; };
    const loop = (buffer, to, from = 0, rate = 1) => { const n = c.createBufferSource(); n.buffer = buffer; n.loop = true; n.playbackRate.value = rate; n.connect(to); n.start(0, from); return n; };
    const level = gain(0, au.fx), glass = filter('lowpass', 18000, level), deep = noise(9, .06), pale = noise(7, .5); // glass: closed windows and walls take the top off everything outside
    const far = gain(1, filter('lowpass', 1500, glass)), echo = c.createDelay(1), again = gain(.28, echo); echo.delayTime.value = .23; echo.connect(again); again.connect(far); // far: what comes from a few blocks away, with the buildings answering
    const roll = gain(0, glass), gusts = [-.6, .6].map((p, i) => { const g = gain(0, side(p, glass)), f = filter('bandpass', 320, g, .6); loop(pale, f, i * 3.1, i ? .93 : 1); return {g, f}; }), grass = gain(0, glass), talk = gain(0, glass), wash = gain(0, glass), patter = gain(0, level); // wash: rain on the street. patter: drops on the roof over your head
    loop(deep, filter('lowpass', 420, roll)); loop(deep, filter('bandpass', 95, gain(1.5, roll), .8), 4, .8); loop(pale, filter('highpass', 2600, grass), 2); const voices = [520, 760, 1150].map((hz, i) => { const g = gain(.3, talk); loop(pale, filter('bandpass', hz, g, 3), i * 2, .9 + i * .07); return g; });
    loop(pale, filter('highpass', 900, filter('lowpass', 7600, wash)), 1.3, 1.15); loop(pale, filter('bandpass', 1500, patter, .5), 3.3, .7);
    const cars = Array.from({length: CARS}, (_, i) => { const p = side(0, glass), g = gain(0, p), tyres = filter('bandpass', 700, gain(1, g), .5), hum = gain(.1, g), o = c.createOscillator(); loop(pale, tyres, i * 1.7); o.type = 'sawtooth'; o.frequency.value = 60; const dull = filter('lowpass', 210, hum); o.connect(dull); o.start(); return {car: null, g, p, tyres, o, quiet: 0}; });
    kit = {ctx: c, level, glass, far, echo, roll, gusts, grass, talk, wash, patter, voices, cars, gust: .5, blow: 0};
  }

  // ---------- Where you are ----------
  const country = p => RURAL(p) && !inTown(p) && !campus?.zone(p);
  function survey() { // from 0 to 1, how much city and how much country is around you. It changes over a few hundred steps, not at a line
    let urban = 0, small = 0, open = 0; for (const [x, y] of [[0, 0], [420, 0], [-420, 0], [0, 420], [0, -420]]) { const p = {x: me.x + x, y: me.y + y}; if (country(p)) open += .2; else if (RURAL(p)) small += .2; else urban += .2; } city = urban; town = small; wild = open;
  }
  const pan = p => { const a = (controls?.ahead() ?? me.a) + Math.PI / 2, dx = p.x - me.x, dy = p.y - me.y; return clamp((Math.cos(a) * dx + Math.sin(a) * dy) / (Math.hypot(dx, dy) + 90), -.85, .85); };
  function place(p, vol) { // a spot in the distance for one short sound. Without p it is somewhere around you
    const c = au.ctx, g = c.createGain(); g.gain.value = vol; const q = c.createStereoPanner?.(); if (q) { q.pan.value = p ? pan(p) : rand(1.6) - .8; g.connect(q); } const end = q || g; end.connect(kit.far); end.connect(kit.echo); setTimeout(() => end.disconnect(), 9000); return g;
  }

  // ---------- Now and then: horns, building work, brakes, birds and crickets ----------
  function honk() { // from a car you could see, when there is one
    const near = traffic.filter(c => { const d = dist(c, me); return d > 160 && d < 1300 && !(c.wreck > clock); }), from = near.length ? pick(near) : null, o = place(from, from ? clamp(1.15 - dist(from, me) / 1500, .3, 1) : .4), t = au.ctx.currentTime + .05, hz = pick([330, 349, 392, 415]);
    let at = t; for (const len of pick([[.22], [.14, .2], [.5], [.12, .12, .45]])) { for (const k of [1, 1.26]) { note(o, at, hz * k, .085, len + .12, 'sawtooth', .012); note(o, at, hz * k, .06, len + .1, 'square', .012); } at += len + .13; }
  }
  const WORK = [ // a building site a few blocks away
    (o, t) => { for (let i = 0, n = 26 + rand(30); i < n; i++) { const at = t + i * .062; hiss(o, at, .2, .045, 'bandpass', 900); note(o, at, 92, .13, .05, 'square', .002, 60); } }, // a jackhammer
    (o, t) => { for (let i = 0, n = 4 + rand(5), at = t; i < n; i++, at += .42 + rand(.08)) { note(o, at, 1250, .07, .22, 'triangle', .001, 1180); note(o, at, 2110, .03, .12, 'sine', .001); hiss(o, at, .16, .04, 'bandpass', 1500); } }, // a hammer on steel
    (o, t) => { for (let i = 0, n = 5 + rand(4); i < n; i++) note(o, t + i * .95, 1040, .045, .42, 'square', .01); }, // a truck backing up
    (o, t) => { const n = 1.3 + rand(1.2); for (const k of [1, 1.51]) note(o, t, 310 * k, .05, n, 'sawtooth', .25, 420 * k); hiss(o, t + .1, .12, n, 'bandpass', 2600); }]; // a saw
  const birds = o => { const t = au.ctx.currentTime + .05; for (let i = 0, n = 2 + rand(4), at = t; i < n; i++, at += .13 + rand(.2)) { const hz = 1700 + rand(1500); note(o, at, hz, .03, .09 + rand(.1), 'sine', .01, hz * (Math.random() < .5 ? 1.5 : .7)); if (Math.random() < .4) hiss(o, at, .03, .09, 'bandpass', 3400); } };
  const crickets = o => { const t = au.ctx.currentTime + .05, hz = 3900 + rand(500); for (let i = 0, n = 4 + rand(5); i < n; i++) for (let k = 0; k < 3; k++) note(o, t + i * .55 + k * .045, hz, .012, .035, 'sine', .006); };
  const EVENTS = { // [seconds between two at the least, at the most, when it can happen, what it does]
    honk: [7, 20, () => city > .5, honk], work: [16, 36, () => city > .5 && save.time > 7 && save.time < 19, () => pick(WORK)(place(null, .3 + rand(.25)), au.ctx.currentTime + .05)],
    brakes: [18, 42, () => city > .5, () => hiss(place(null, .5), au.ctx.currentTime + .05, .14, .8, 'highpass', 2400)], birds: [7, 19, () => save.time > 6 && save.time < 20.5, () => birds(kit.close(city > .5 ? .55 : .3))], crickets: [4, 8, () => city < .5 && (save.time > 20.5 || save.time < 5.5), () => crickets(kit.close(.55))]};

  // ---------- Ten times a second: how loud everything is from where you stand ----------
  function mix(dt) {
    if (!au || au.ctx.state !== 'running') return; if (!kit) { build(); kit.close = v => { const g = au.ctx.createGain(), p = au.ctx.createStereoPanner?.(); g.gain.value = v; if (p) { p.pan.value = rand(1.6) - .8; g.connect(p); p.connect(kit.glass); } else g.connect(kit.glass); setTimeout(() => (p || g).disconnect(), 9000); return g; }; }
    const riding = aboard(), boat = !!me.boat, open = riding && isBike(me.ride?.m || me), muffled = inside || (riding && !open), quiet = off();
    soft(kit.level.gain, quiet ? 0 : inside ? inside.room.arena ? 0 : ROOM : riding ? open ? BIKE : CAR : boat ? BIKE : LOUD * (festival?.on() ? .35 : 1), quiet ? .1 : .3); soft(kit.glass.frequency, muffled ? inside ? 600 : 900 : 18000, .2); if (quiet || inside?.room.arena) return;
    survey(); const day = .45 + .55 * (save.time > 6 && save.time < 21 ? 1 : 0), down = me.under ? .6 : 1; soft(kit.roll.gain, (.2 * city + .08 * town + .025 * wild) * day * down, 1.2);
    { const {rain} = weather.now(), roof = inside || (riding && !open); soft(kit.wash.gain, me.under ? 0 : .34 * rain * (muffled ? 2.2 : 1), .5); soft(kit.patter.gain, roof ? rain * (inside ? .5 : .55) : 0, .4); }
    if ((kit.blow -= dt) < 0) { kit.blow = 1.8 + rand(3.5); kit.gust = .3 + rand(.7); } const wind = (wild + .4 * town + .1 * city) * down; // gusts come and go
    kit.gusts.forEach(({g, f}, i) => { const v = kit.gust * (i ? .85 : 1); soft(g.gain, .5 * wind * (.35 + .65 * v), 1.1 + i * .5); soft(f.frequency, 230 + 330 * v, 1.3 + i * .4); }); soft(kit.grass.gain, .035 * wild * kit.gust, 1);
    const crowd = inside ? 0 : people.reduce((n, p) => n + (p.down ? 0 : clamp(1 - dist(p, me) / 330, 0, 1)), 0); soft(kit.talk.gain, Math.min(.16, crowd * .035) * (city + town), .6); for (const v of kit.voices) if (Math.random() < .55) soft(v.gain, Math.random() < .3 ? .05 : .25 + rand(.75), .05);
    passing(dt); for (const [k, [least, most, when, run]] of Object.entries(EVENTS)) { next[k] ??= clock + rand(most); if (clock < next[k]) continue; next[k] = clock + least + rand(most - least); if (when() && !inside) run(); }
  }
  function passing(dt) { // the real cars around you: tyres and an engine, from the side they are on
    const near = [...traffic, ...cops].map(c => ({c, d: dist(c, me)})).filter(o => o.d < HEAR && !(o.c.wreck > clock)).sort((a, b) => a.d - b.d).slice(0, CARS);
    for (const v of kit.cars) { const o = near.find(o => o.c === v.car); if (!o) { soft(v.g.gain, 0, .12); if ((v.quiet += dt) > .4) v.car = null; continue; } }
    for (const o of near) {
      let v = kit.cars.find(v => v.car === o.c); if (!v) { v = kit.cars.find(v => !v.car); if (!v) continue; v.car = o.c; if (v.p.pan) v.p.pan.setValueAtTime(pan(o.c), au.ctx.currentTime); } v.quiet = 0;
      const pace = clamp(Math.abs(o.c.v || 0) / 260, 0, 1.4), close = Math.pow(1 - o.d / HEAR, 2); soft(v.g.gain, close * (.09 + .42 * pace), .12); soft(v.tyres.frequency, 420 + 620 * pace, .15); soft(v.o.frequency, 48 + 46 * pace, .15); if (v.p.pan) soft(v.p.pan, pan(o.c), .1);
    }
  }

  // ---------- Footsteps. people.js swings your legs from the same count, and a heel comes down every half turn of it ----------
  const HARD = new Set(['tile', 'check', 'concrete', 'flag', 'marble', 'porcelain', 'saltillo', 'terrazzo', 'hex', 'paver']), SOFT = new Set(['carpet', 'grass', 'rubber', 'vinyl']), beat = n => Math.floor(n / Math.PI - .5); let count = 0, foot = 0;
  function ground() {
    if (inside) { const f = inside.room.floor?.[0]; return HARD.has(f) ? 'hard' : SOFT.has(f) ? 'soft' : 'wood'; } if (rivers?.onDock(me) || onPier(me)) return 'wood'; if (me.under || roadAt(me) || parks?.onPaving(me) || segs.some(s => within(me, s, s.w / 2 + WALK * 2 + 4))) return country(me) && !roadAt(me) ? 'grass' : 'hard'; return RURAL(me) || parks?.at(me) || campus?.zone(me) || festival?.inArea(me) ? 'grass' : 'hard';
  }
  function step(quick) {
    const t = au.ctx.currentTime, v = (quick ? 3.9 : 3.3) * (.88 + rand(.24)), kind = ground(), k = (foot ^= 1) ? 1 : .93, hit = {hard: [150, 1900, .16, .09], wood: [115, 900, .17, .1], soft: [85, 420, .14, .1], grass: [80, 1150, .17, .15]}[kind]; // the left and the right foot never sound quite the same
    note(au.fx, t, hit[0] * k, (kind === 'wood' ? .2 : .13) * v, .07, 'triangle', .002, hit[0] * .5); hiss(au.fx, t, hit[2] * v, hit[3], kind === 'grass' ? 'bandpass' : 'lowpass', hit[1] * k); if (kind === 'hard') hiss(au.fx, t + (quick ? .02 : .045), .06 * v, .05, 'bandpass', 2700 * k); if (kind === 'grass') hiss(au.fx, t + .03, .05 * v, .09, 'highpass', 3000);
  }
  function feet(dt) {
    const was = count, now = count = me.step || 0, far = Math.abs(now - was); if (!dt || !me.foot || !au || far > 1.5 || far < .002 || me.swim || me.boat || me.hop || me.sit || me.lie || me.hidden || me.fishing || market?.rolling() || runover?.busy() || air?.busy() || beat(was) === beat(now)) return; step(far / dt > 11);
  }

  function thunder(after) { if (!kit || !au || au.ctx.state !== 'running' || off()) return; const t = au.ctx.currentTime + after, o = place(null, .5); for (const [at, v, len, hz] of [[0, .5, .5, 420], [.12, .55, 1.6, 190], [.7, .4, 2.6, 120]]) hiss(o, t + at, v, len, 'lowpass', hz); }

  let wait = 0; function tick(dt) { feet(dt); if ((wait += Math.max(dt, .016)) < .1) return; mix(wait); wait = 0; } // every frame
  return {tick, thunder, ground, around: () => ({city, town, wild})};
})();

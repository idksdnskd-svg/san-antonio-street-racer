'use strict';
// The kinds of steps a mission can be made of. Each one is an entry like {go: 'field', text: 'Drive to the field'}. Runs right after life.js.
// A step has start, tick, goal (where the line leads), action (what E does), task (the words in the corner), marks (gold markers), cars and boxes.
// done() moves on, done('label') jumps to the step with that label, and lose('why') fails the mission. calm: false means no fast travel while it lasts
{
  const {step, near, placeOf, goalAt, card, talk, skipTo, L} = story, slow = () => Math.hypot(me.vx, me.vy) < 80;
  const wanted = () => { if (!stars()) return false; if (clock > msgUntil) say('Too much heat', 'Lose the police first.', 3); return true; };

  // {meet: 'coach', at: 'field', text, talk: [lines]}: walk up to somebody and press E. Registered before talk, because a step is the first kind that it has a key for
  step('meet', {goal: s => goalAt(placeOf(s.at))});
  // {talk: [lines]}: a conversation, wherever you are
  step('talk', {start: (s, done) => talk(s.talk, done), task: () => ''});
  // {do: life => {...}}: run some code and move on
  step('do', {start(s, done) { s.do(L()); done(); }});
  // {era: {small, title, words, rows, paint}, day, hour, free}: a full screen card, and a jump ahead in the calendar
  step('era', {start(s, done) { if (s.day != null || s.hour != null) skipTo(s.day ?? L().day, s.hour, s.free); card(typeof s.era === 'function' ? s.era(L()) : s.era, done); }});
  // {go: 'home', text, time, late, foot}: get there. A place inside a building counts once you are in the room
  step('go', {goal: s => goalAt(placeOf(s.go)), tick(s, dt, done) { const p = placeOf(s.go); if (!near(p) || s.foot && !me.foot || !story.indoors(p) && !slow()) return; if (!wanted()) done(); }, marks: s => { const p = placeOf(s.go); return story.indoors(p) || inside || dist(me, p) > 700 ? [] : [{x: p.x, y: p.y}]; }});
  function clear(x, y) { // the closest spot to here with room to stand. Every lawn has its own statues and benches
    const room = p => [[0, 0], [0, 28], [16, 0], [-16, 0], [0, -16]].every(([u, v]) => !solidAt(p.x + u, p.y + v));
    for (let r = 0; r < 160; r += 12) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, p = {x: x + Math.cos(a) * r, y: y + Math.sin(a) * r}; if (room(p)) return p; } return {x, y}; } story.clear = clear;
  // {get: [{x, y}, ...], text, time, late}: pick things up
  step('get', {
    start(s) { s.left = s.get.map(p => ({...p, ...clear(p.x, p.y)})); }, goal: s => { if (inside) return null; const q = s.left.reduce((a, b) => !a || dist(b, me) < dist(a, me) ? b : a, null); return q && {...q, r: 34}; }, boxes: s => inside ? [] : s.left || [], task: s => `${s.text} (${s.get.length - s.left.length} of ${s.get.length})`,
    tick(s, dt, done) { const q = !inside && s.left.find(p => dist(p, me) < (me.foot ? 36 : 52)); if (!q) return; s.left = s.left.filter(p => p !== q); chime([880, 1320]); if (!s.left.length) done(); }});
  // {lose: 1.7, text}: shake the police. The number is how badly they want you
  step('lose', {calm: false, start(s) { crime(Math.max(0, s.lose - heat)); }, tick(s, dt, done) { if (!stars() && s.t > 2) done(); }});
  // {race: {who, at: ['H4', 'B'], route: 'H4 B DC', top, prize, color, stripe, kind}, text}: beat somebody. Losing lets you try again
  step('race', {
    start(s) { const r = s.race, [a, b] = r.at.map(k => N[k]), d = dist(a, b), t = Math.atan2(b.y - a.y, b.x - a.x), x = a.x + (b.x - a.x) / d * 420 - Math.sin(t) * 44, y = a.y + (b.y - a.y) / d * 420 + Math.cos(t) * 44; s.foe = {name: story.CAST[r.who].name, route: r.route.split(' ').map(k => N[k]), top: r.top, prize: r.prize || 0, color: r.color, stripe: r.stripe, kind: r.kind || 'car', boss: true, story: true, from: a, to: b, v: 0, a: t, x, y, home: {x, y, a: t}}; s.cool = 0; },
    goal: s => inside ? null : {x: s.foe.home.x, y: s.foe.home.y, r: 95}, cars: s => s.foe ? [s.foe] : [], tick(s, dt, done) { if (s.won) return done(); if (race) { s.cool = 4; return; } if ((s.cool -= dt) > 0 || me.foot || me.flooded || dist(me, s.foe) > 170 || !slow() || wanted()) return; raceKey(s.foe); }});
  // {quiz: [[question, right, wrong, wrong], ...], need: 2, who: 'vega', text}: answer in a conversation
  step('quiz', {start(s, done, lose) {
    let right = 0; const lines = s.quiz.flatMap(([q, yes, ...no]) => { const all = [yes, ...no].map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map(o => o[1]); return [[s.who, q], ['pick', ...all.map(t => ({t, say: [[s.who, t === yes ? 'That is right.' : `Not quite. The answer is ${yes}.`]], run: () => { if (t === yes) right++; }}))]]; });
    talk(lines, () => right >= (s.need ?? 1) ? done() : lose(`You got ${right} of ${s.quiz.length} right`));
  }});
  // {cones: [[dx, dy], ...], at: 'field', best: [gold, silver, bronze seconds], text, result: (stars, secs) => {...}}: run around the cones on foot
  step('cones', {
    start(s) { s.on = 0; s.go = false; s.clock = 0; const p = placeOf(s.at); s.spots = s.cones.map(([x, y]) => ({x: p.x + x, y: p.y + y})); }, goal: s => inside ? null : {...s.spots[s.on], r: 30}, marks: s => !inside && dist(me, s.spots[s.on]) < 900 ? s.spots.slice(s.on, s.on + 2).map((p, i) => ({...p, s: i ? .55 : 1, c: i ? '#ffffff' : '#ffc21f'})) : [], boxes: s => !inside && s.spots ? s.spots.slice(s.on) : [],
    task: s => s.go ? `Cone ${s.on + 1} of ${s.spots.length}, ${s.clock.toFixed(1)}s. Hold run` : `${s.text}. The clock starts at the first cone`,
    tick(s, dt, done) { if (inside) return; if (s.go) { s.clock += dt; if (!me.foot || s.clock > s.best[2] * 2.5) { s.go = false; s.on = 0; s.clock = 0; return say('Start over', 'Go back to the first cone, on foot.', 3); } } if (!me.foot || dist(me, s.spots[s.on]) > 26) return; if (!s.on) { s.go = true; say('Go!', '', 1); } s.on++; chime([660 + s.on * 60]); if (s.on < s.spots.length) return; const score = s.best.filter(t => s.clock <= t).length; done(s.result?.(score, s.clock)); }});
}

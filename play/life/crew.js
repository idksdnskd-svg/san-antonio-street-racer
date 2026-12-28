'use strict';
// The underground: what every Gangbanger chapter runs on. Your street name, how much the police notice you, the crew, and jobs you can do again and again.
// The goods are all made up (a banned glow-in-the-dark soda, bootleg tapes, fake boots and buckles), and nothing here says how a real crime is done
{
  const {step, L, gain, earn, spend, cash, funds, near, placeOf, goalAt, talk, line, bar, loveOf, love, finished, side, talkTo} = story;
  const any = a => a[Math.floor(Math.random() * a.length)];
  const named = (label, f) => Object.assign(f, {label}), wanted = () => { if (!stars()) return false; if (clock > msgUntil) say('Too much heat', 'Lose the police first.', 3); return true; }, slow = () => Math.hypot(me.vx, me.vy) < 80;

  // ---------- Your place in the underground. Saved in life.street ----------
  // name: your street name, 0 to 100. risk: how much the police notice you, 0 to 100. fronts: what you own, by id. school: how senior year went
  const NEW = () => ({name: 0, risk: 0, runs: 0, earned: 0, best: 0, crew: [], fronts: {}, school: {days: 0, of: 0, right: 0, asked: 0}, rivals: {}}), U = () => { const l = L(), was = l.street; return was?.rivals ? was : l.street = {...NEW(), ...was}; };
  const RANKS = [[0, 'Nobody'], [8, "Rico's friend"], [20, 'Known on Zarzamora'], [35, 'Known on the west side'], [50, 'Known across San Antonio'], [65, 'Known in three cities'], [80, 'Known across Texas'], [95, 'Legend']], rank = (n = U().name) => RANKS.filter(r => n >= r[0]).at(-1)[1], soft = (r = rank()) => r[0].toLowerCase() + r.slice(1), HEAT = n => n < 20 ? 'Nobody is looking' : n < 45 ? 'A few questions' : n < 70 ? 'They know your truck' : 'They know your name';
  const loyalty = () => { const c = U().crew; return c.length ? c.reduce((n, id) => n + loveOf(id), 0) / c.length : 0; };
  function mark(o) { // {name: 4, risk: 6, loyalty: 3, mom: -2}: your street name, the police, the whole crew, or anything story.gain knows. Gives back the words for it
    const u = U(), out = [], {name: up = 0, risk = 0, loyalty: all = 0, ...rest} = o, was = rank(); if (up) { u.name = clamp(u.name + up, 0, 100); out.push(`${up > 0 ? '+' : ''}${up} street name`); if (rank() !== was) out.push(`people call you: ${soft()}`); } if (risk) { u.risk = clamp(u.risk + risk, 0, 100); out.push(risk > 0 ? 'the police notice you more' : 'the police notice you less'); }
    if (all) { for (const id of u.crew) love(id, all); out.push(`the crew is ${all > 0 ? 'closer' : 'less sure about you'}`); } const words = gain(rest); if (words) out.push(words); return out.join(', ');
  }
  const paid = n => { n = Math.round(n) || 0; const u = U(); u.earned += n; u.best = Math.max(u.best, n); return n; }; // money from this life, for the record. Hand it to pay: or earn()
  const join = id => { const u = U(); if (!u.crew.includes(id)) u.crew.push(id); story.met(id); }, leave = id => { const u = U(); u.crew = u.crew.filter(c => c !== id); for (const f of Object.values(u.fronts)) if (f.who === id) f.who = ''; };
  story.daily(l => { if (l.path === 'street' && l.street) U().risk = Math.max(0, U().risk - 3); });

  // ---------- The people ----------
  story.cast({
    rico: {name: 'Rico', role: 'An old friend who knows everybody', skin: '#b57a4e', hair: '#17120f', cut: 'fade', beard: true, shirt: '#7a2436', hz: 135, love: 40},
    chuy: {name: 'Chuy', role: 'Drives. Never stops talking', skin: '#c58a5c', hair: '#17120f', cut: 'curly', shirt: '#f2b51d', hz: 190, love: 40},
    tash: {name: 'Tasha', role: 'Counts everything twice', skin: '#7a4a2e', hair: '#17120f', cut: 'long', shirt: '#2f8f83', hz: 270, love: 35},
    ollie: {name: 'Big Ollie', role: 'Lifts heavy things. Bakes', skin: '#e2b793', hair: '#8a5a2e', cut: 'short', beard: true, shirt: '#3b4fa8', hz: 100, love: 40},
    ramos: {name: 'Detective Ramos', role: 'San Antonio Police', skin: '#a9714b', hair: '#2a1712', cut: 'long', shirt: '#2b3350', style: 'jacket', hz: 240, love: 25},
    buyer: {name: 'Mr. Pickett', role: 'Collector of things he should not have', skin: '#e2b793', hair: '#b9b3a8', cut: 'bald', shirt: '#8a6a3a', style: 'jacket', hz: 165, love: 30}});
  const shop = (name, n = 0) => SHOPS.filter(p => p.name === name)[n], MART = shop('Zarzamora Mini Mart'), street = l => l.path === 'street' && finished('talk');
  const kerb = (id, name, p, more) => story.place(id, {name, where: 'at ' + name, x: p.road.x, y: p.road.y, ...more}); // a place to stop the car in front of a shop
  story.place('corner', {name: 'Zarzamora Mini Mart', where: 'outside Zarzamora Mini Mart', x: MART.x + 60, y: MART.y + 52, r: 110, people: ['rico'], if: street, stand: {rico: {x: MART.x + 60, y: MART.y + 52}}});
  for (const [id, x, y] of [['chuy', 118, 80], ['tash', -20, 62], ['ollie', -76, 84]]) story.place('corner-' + id, {name: 'Zarzamora Mini Mart', where: 'outside Zarzamora Mini Mart', x: MART.x + x, y: MART.y + y, people: [id], if: l => street(l) && U().crew.includes(id)});

  // ---------- Steps ----------
  // {steady: 3, miss: 2, title, text, bad, at, speed, size}: stop the needle in the green that many times, on foot. at: only there. One miss too many fails the mission
  const swing = t => 1 - Math.abs(1 - t % 2), spot = s => { s.lo = .12 + Math.random() * (.76 - s.w); }, here = s => !s.at || near(s.at, 130);
  step('steady', {
    calm: false, start(s) { s.good = s.bads = s.m = 0; s.w = s.size || .2; spot(s); }, goal: s => s.at && !here(s) ? goalAt(placeOf(s.at)) : null, task: s => here(s) ? s.text : `Go back to ${placeOf(s.at).name}`, tick(s, dt) { s.m += dt * (s.speed || .8); },
    panel: s => !here(s) || !me.foot ? null : {title: `${s.title}, ${s.good} of ${s.steady}`, text: `Press E in the green. ${(s.miss ?? 2) - s.bads} ${(s.miss ?? 2) - s.bads === 1 ? 'slip' : 'slips'} left`, at: swing(s.m), lo: s.lo, hi: s.lo + s.w},
    action: (s, done, lose) => !here(s) ? null : {label: 'Now', run() {
      if (s.t < (s.wait || 0)) return; s.wait = s.t + .25; const v = swing(s.m), hit = v >= s.lo - .012 && v <= s.lo + s.w + .012; if (hit) { s.good++; chime([523 + s.good * 90]); s.w = Math.max(.1, s.w * .88); if (s.good >= s.steady) { L().flags.slips = s.bads; return done(); } } else { chime([233, 196]); if (++s.bads > (s.miss ?? 2)) return lose(s.bad || 'Your hands slipped'); } spot(s); }}});
  // {haul: 'pearl', text, pace, heat}: drive something fragile there. Hard hits break it, and pace adds a clock that depends on how far it is. heat: the chance that the police turn around for you. legal: true means the police never do. What is left is in flags.care, 0 to 100
  const secs = (p, pace) => { p = placeOf(p); const at = p.door || p.shop || p; const d = Math.hypot(at.x - me.x, at.y - me.y); return Math.round(20 + Math.min(d, 4000) / 165 + Math.max(0, d - 4000) / pace); }; // city streets are slow, and the pace is for the open road after that
  step('haul', {
    calm: false, start(s) { s.care = 100; s.v = null; if (s.pace) s.secs = secs(s.haul, s.pace); s.law = !s.legal && Math.random() < (s.heat || 0) + U().risk / 400 ? 6 + rand(8) : 0; }, goal: s => goalAt(placeOf(s.haul)), marks: s => { const p = placeOf(s.haul); return inside || dist(me, p) > 700 ? [] : [{x: p.x, y: p.y}]; },
    task: s => `${s.text}. ${me.foot ? 'You need your car. ' : ''}Cargo ${Math.ceil(s.care)}%${s.secs ? `, ${Math.max(0, Math.ceil(s.secs - s.t))}s` : ''}`,
    tick(s, dt, done, lose) {
      if (s.secs && stars()) s.secs += dt; if (s.secs && s.t > s.secs) return lose('You were too late, and the buyer left'); if (me.foot || inside) { s.v = null; return; } const v = Math.hypot(me.vx, me.vy), drop = s.v == null ? 0 : s.v - v; s.v = v; if (drop / dt > 2600 && drop > 60) { s.care -= clamp(drop / 7, 6, 45); chime([180, 140]); if (s.care <= 0) return lose('You broke everything in the back'); if (clock > msgUntil) say('Careful', `${Math.ceil(s.care)}% of it is still in one piece.`, 2); }
      if (s.law && s.t > s.law) { s.law = 0; crime(1.2); } if (near(s.haul) && slow() && !wanted()) { L().flags.care = Math.ceil(s.care); done(); } }});
  // {dash: 'algebra', text, pace, late: 'label'}: get there before the clock runs out. Being late does not fail anything: flags.dash says if you made it
  step('dash', {
    calm: false, start(s) { s.secs = secs(s.dash, s.pace || 330); }, goal: s => goalAt(placeOf(s.dash)), marks: s => { const p = placeOf(s.dash); return story.indoors(p) || inside || dist(me, p) > 700 ? [] : [{x: p.x, y: p.y}]; }, task: s => `${s.text}, ${Math.max(0, Math.ceil(s.secs - s.t))}s`,
    tick(s, dt, done) { const p = placeOf(s.dash), l = L(); if (near(p) && (story.indoors(p) || slow()) && !stars()) { l.flags.dash = true; return done(); } if (s.t > s.secs) { l.flags.dash = false; say('Too late', 'You did not make it in time.', 3); done(s.late); } }});
  // {tail: {name, path: ['ZM', 'DW'], color, kind}, secs, text}: follow a car. Too close and they see you, too far and they are gone
  step('tail', {
    calm: false, start(s) { const [a, b] = s.tail.path.map(k => N[k]), t = Math.atan2(b.y - a.y, b.x - a.x); s.car = {name: s.tail.name, x: a.x + (b.x - a.x) * .25 - Math.sin(t) * 34, y: a.y + (b.y - a.y) * .25 + Math.cos(t) * 34, a: t, v: 0, from: a, to: b, cruise: 300, color: s.tail.color || '#16141a', stripe: s.tail.stripe || '#54405c', kind: s.tail.kind || 'pickup'}; s.held = s.lost = s.near = 0; s.met = false; },
    goal: s => inside ? null : {x: s.car.x, y: s.car.y, r: 60}, cars: s => s.car ? [s.car] : [], task: s => s.met ? `${s.text}, ${Math.max(0, Math.ceil(s.secs - s.held))}s` : `Find ${s.car.name}`,
    tick(s, dt, done, lose) {
      const d = dist(me, s.car); if (!s.met) { if (d < 520 && !me.foot) { s.met = true; say(`There is ${s.car.name}`, 'Stay behind, but not right on the bumper.', 5); } return; } drive(s.car, dt); s.lost = d > 900 ? s.lost + dt : 0; s.near = d < 105 ? s.near + dt : Math.max(0, s.near - dt); if (d < 900) s.held += dt;
      if (d > 700 && clock > msgUntil) say('They are getting away', 'Catch up.', 2); if (s.near > .1 && clock > msgUntil) say('Too close', 'Back off before they see you.', 2); if (s.lost > 7) return lose(`You lost ${s.car.name}`); if (s.near > 5) return lose(`${s.car.name} spotted you`); if (s.held > s.secs) done(); }});
  // {exam: [[question, right, wrong, wrong], ...], who, ease}: like quiz, but it cannot fail: flags.right says how many you got. ease: one wrong answer less
  step('exam', {start(s, done) {
    let right = 0; const lines = s.exam.flatMap(([q, yes, ...no]) => { const all = [yes, ...(s.ease ? no.slice(0, -1) : no)].map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map(o => o[1]); return [[s.who, q], ['pick', ...all.map(t => ({t, say: t === yes ? [] : [[s.who, `Not quite. The answer is ${yes}.`]], run: () => { if (t === yes) right++; }}))]]; });
    talk([...lines, ['do', l => { l.flags.right = right; return [[s.who, `${right} of ${s.exam.length}.`]]; }]], () => done()); }});
  // {deal: {who, open: [lines], win: [lines], ok: [lines], bad}, rounds: 3, need: 1}: a negotiation. Listen to how they talk and answer that. flags.deal is how many rounds you won
  const MOODS = {
    rushed: {cues: ['Can we move this along? I have somewhere to be.', 'My driver is double-parked. Talk fast.', 'I am looking at my watch. You see me looking at my watch?'], how: 'Take your time'},
    proud: {cues: ['Do you know how long it took me to build this?', 'People drive across the state to shake this hand.', 'Nobody else does it the way I do it. Nobody.'], how: 'Respect the work they put in'},
    wary: {cues: ['How do I know this is even real?', 'Last person who said that to me owes me money.', 'You talk nice. Talk is free.'], how: 'Show them the numbers'},
    warm: {cues: ['I like you. I want us both to walk away happy.', 'Come on. We are friends here, right?', 'Let us not make this ugly over a few dollars.'], how: 'Meet them in the middle'}};
  step('deal', {start(s, done, lose) {
    const d = s.deal, l = L(), rounds = s.rounds || 3, moods = Object.keys(MOODS).sort(() => Math.random() - .5), hint = l.stats.charisma >= 55; let won = 0;
    const lines = [...(d.open || []), ['do', () => l.flags.dealt ? [] : (l.flags.dealt = true, [['note', 'This is a negotiation. Listen to how they say it, then pick the answer that fits their mood. High charisma helps you read them.']])], ...Array.from({length: rounds}, (_, i) => { const m = MOODS[moods[i % 4]]; return [[d.who, m.cues[Math.floor(Math.random() * m.cues.length)]], ['pick', ...Object.values(MOODS).map(q => ({t: q.how, note: hint && q === m && i === 0 ? 'You have a good feeling about this' : '', run: () => { if (q === m) { won++; return [[d.who, ['Hm. Fair.', 'Alright. I hear you.', 'Now you are talking.'][i % 3]]]; } return [[d.who, ['That is not what I asked.', 'You are not listening.', 'No. Try that on somebody else.'][i % 3]]]; }}))]]; }).flat(), ['do', () => { l.flags.deal = won; return won < (s.need ?? 1) ? [] : won === rounds ? d.win : d.ok || d.win; }]];
    talk(lines, () => won < (s.need ?? 1) ? lose(d.bad || 'They walked away from the table') : done()); }});
  // {listen: [[what they say, the answer that shows you heard it, other, other], ...], who, need: 2, bad}: win somebody over by paying attention
  step('listen', {start(s, done, lose) {
    let right = 0; const lines = s.listen.flatMap(([words, yes, ...no]) => [[s.who, words], ['pick', ...[yes, ...no].map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => ({t, run: () => { if (t === yes) right++; return [[s.who, t === yes ? any(['...Yeah. Exactly.', 'Okay. You were listening.', 'Huh.']) : any(['Wow. Okay.', 'That is what you got from that?', 'Mm. No.'])]]; }}))]]);
    talk(lines, () => right >= (s.need ?? 2) ? done() : lose(s.bad || 'They could tell you were not listening')); }});
  // {ledger: {who, open: [lines]}, need: 1, rounds: 2}: one line of the count is wrong. Which one?
  step('ledger', {start(s, done, lose) {
    let right = 0; const rounds = s.rounds || 2, lines = [...(s.ledger.open || [])]; for (let r = 0; r < rounds; r++) { const wrong = Math.floor(Math.random() * 4), rows = Array.from({length: 4}, (_, i) => { const n = 3 + Math.floor(Math.random() * 9), each = [5, 10, 15, 20, 25][Math.floor(Math.random() * 5)]; return {t: `${['Monday', 'Wednesday', 'Friday', 'Saturday'][i]}: ${n} crates at $${each}, $${n * each + (i === wrong ? [-20, 10, 30][Math.floor(Math.random() * 3)] || 10 : 0)}`, bad: i === wrong}; }); lines.push([s.ledger.who, r ? 'Again. Which line does not add up?' : 'Four lines. One of them does not add up. Which one?'], ['pick', ...rows.map(q => ({t: q.t, run: () => { if (q.bad) right++; return [[s.ledger.who, q.bad ? ['Good eyes.', 'Yes. That one.'][r % 2] : `No. That one is fine. It was ${rows[wrong].t.split(':')[0]}.`]]; }}))]); }
    talk([...lines, ['do', l => { l.flags.count = right; }]], () => right >= (s.need ?? 1) ? done() : lose('The numbers beat you')); }});

  // ---------- Jobs from the crew: made from a list of goods, places and twists, and paid by your street name ----------
  const GOODS = [{name: 'Midnight Tapes', what: 'bootleg concert tapes', from: 0}, {name: 'Comet Cola', what: 'soda that glows in the dark', from: 0}, {name: 'Ghost Boots', what: 'boots with somebody else\'s name in them', from: 30}, {name: 'Gold Buckles', what: 'rodeo buckles nobody won', from: 55}];
  const SA = [['DW', 'Puro Motors'], ['Culebra', 'Culebra Drive-In Grocery'], ['Rosa', "Rosa's Taqueria"], ['Military', 'Military Food Mart'], ['Commerce', 'Commerce Quick Stop'], ['Broadway', 'Broadway Corner Store'], ['East', 'East Side Grocery'], ['Beto', "Beto's Towing"], ['Brooks', 'City Base Market']].map(([id, name]) => ['sa-' + id, name, shop(name), 'San Antonio']);
  const AWAY = [['au-lamar', 'Lamar Fuel', 'Austin'], ['au-berg', 'Bergstrom Gas', 'Austin'], ['ho-bayou', 'Bayou City Gas', 'Houston'], ['ho-gulf', 'Gulf Coast Cycles', 'Houston'], ['da-big', 'Big D Fuel', 'Dallas'], ['da-trin', 'Trinity Exotics', 'Dallas']].map(([id, name, city]) => [id, name, shop(name), city]);
  const SPOTS = [...SA, ...AWAY].filter(s => s[2]); for (const [id, name, p] of SPOTS) kerb(id, name, p);
  const CITY = {'San Antonio': {x: 1}, Austin: {x: 2.2, after: 'st-austin'}, Houston: {x: 2.8, after: 'st-houston'}, Dallas: {x: 3.4, after: 'st-dallas'}};
  const TWISTS = {
    haul: r => [{go: r.a, text: `Pick up the ${r.good} at ${placeOf(r.a).name}`}, {haul: r.b, text: `Take it to ${placeOf(r.b).name}`, heat: .12}, null],
    rush: r => [{go: r.a, text: `Pick up the ${r.good} at ${placeOf(r.a).name}`}, {haul: r.b, text: `Get it to ${placeOf(r.b).name} in time`, pace: 300, heat: .05}, null],
    pack: r => [{go: r.a, text: `Go to ${placeOf(r.a).name} and get out of your car`, foot: true}, {steady: 3, miss: 3, title: 'Load it quietly', text: `Load the ${r.good}`, bad: 'You dropped a crate, and lights came on', at: r.a}, {haul: r.b, text: `Take it to ${placeOf(r.b).name}`, heat: .1}],
    meet: r => [{go: r.a, text: `Pick up the ${r.good} at ${placeOf(r.a).name}`}, {meet: 'buyer', at: r.b, people: [['buyer', r.b]], text: `Meet Mr. Pickett at ${placeOf(r.b).name}`, talk: [['buyer', 'Ah. You brought it. Do not tell me what it is. Let me guess. I love guessing.']]}, {deal: {who: 'buyer', win: [['buyer', 'You drive a hard bargain. I respect it. I hate it, but I respect it.']], ok: [['buyer', 'Fine. Fine! We have a deal.']], bad: 'Mr. Pickett kept his wallet closed'}, need: 1}]};
  function plan() { // a new job: where, what, for how much
    const u = U(), cities = Object.keys(CITY).filter(c => !CITY[c].after || finished(CITY[c].after)), city = cities.length > 1 && Math.random() < .55 ? any(cities.slice(1)) : cities[0], ends = SPOTS.filter(s => s[3] === city), a = any(cities.length > 1 && city !== 'San Antonio' ? SPOTS.filter(s => s[3] === 'San Antonio') : ends), b = any(ends.filter(s => s !== a)), good = any(GOODS.filter(g => u.name >= g.from)), twist = any(Object.keys(TWISTS));
    return {a: a[0], b: b[0], city, good: good.name, what: good.what, twist, pay: Math.round((80 + u.name * 5) * CITY[city].x * (.9 + Math.random() * .25) / 5) * 5};
  }
  const run = () => L().flags.run, parts = i => l => TWISTS[run().twist](run())[i];
  side({id: 'st-run', title: () => run() ? `${run().good} to ${run().city === 'San Antonio' ? placeOf(run().b).name : run().city}` : 'A job for the crew', giver: 'rico', at: 'corner', stale: () => !run(), cost: {happiness: -3, rico: -2}, skip: {rico: -3},
    steps: [parts(0), parts(1), parts(2), {do: l => { const r = run(), f = l.flags; r.total = Math.round(r.pay * (r.twist === 'meet' ? .8 + f.deal * .15 : (40 + f.care * .6) / 100) / 5) * 5; }}],
    pay: () => paid(run().total ?? run().pay), after: l => { U().runs++; return mark({name: U().name < 60 ? 2 : 1, risk: 6, loyalty: 1, energy: -6}); }});
  const LINES = {rico: ['Good people, bad ideas. That is this whole corner.', 'I remember when you were scared of the slide at Rosedale Park.', 'You eat today? You look like you did not eat today.', 'Everybody wants to be known. Think about who is doing the knowing.'],
    chuy: ['Do you think fish know they are wet? I have been up since four.', 'I named my car. I am not telling you the name. It is Brenda.', 'If I ever get a boat, it is over for everybody.', 'My abuela thinks I deliver flowers. Now I bring her flowers every week. It is getting expensive.'],
    tash: ['You are eleven dollars short from Tuesday. I have not forgotten.', 'I am taking accounting at night. Do not make it a thing.', 'People get caught because they get loud. Do not get loud.', 'I like numbers. Numbers never say they will call you back.'],
    ollie: ['Lemon bars. Take two. Not three.', 'My sourdough died. We are having a small service on Sunday.', 'I got into a cooking school once. Then I got a phone call from Rico.', 'You ever notice nobody asks the big guy how he is doing? I am good. Thank you for not asking.']};
  const today = (k, l) => l.flags[k] === l.day, offer = l => { l.flags.run = plan(); const r = run(); return [['rico', any(['I got something.', 'Funny you ask.', 'You and your timing.'])], ['rico', `${r.good}. You know, ${r.what}. ${r.city === 'San Antonio' ? `Somebody at ${placeOf(r.b).name} wants it.` : `It goes all the way to ${r.city}.`} ${{haul: 'Drive like there is a baby in the back.', rush: 'They are in a hurry, so you are in a hurry.', pack: 'You load it yourself. Quietly.', meet: 'You talk to the buyer, so be charming.'}[r.twist]}`], ['pick', {t: 'I am in', note: `About ${cash(r.pay)}`, then: () => story.start('st-run')}, {t: 'Not this one', say: [['rico', 'No shame in no. I mean that.']]}]]; };
  const EXTRA = {}; // more things to say to somebody, added by later chapters: EXTRA.rico = [l => option, ...]
  const people = id => ({hey: {rico: 'There you are.', chuy: 'Hey hey hey!', tash: 'You are late. Or early. I am still deciding.', ollie: 'Hey, bud.'}[id], miss: {rico: 'You good? Quiet week. I do not like quiet.', chuy: 'bro where are you I have SO much to tell you', tash: 'You have not checked in. That is a fact, not a feeling.', ollie: 'Made too many cookies. Come by.'}[id], talk: l => [[id, LINES[id][l.day % LINES[id].length]], ['pick',
    {t: 'Got any work?', if: id === 'rico' && finished('st-payday') && !l.cur && !(EXTRA.closed?.(l)), off: l.stats.energy < 12 ? 'You are too tired' : '', run: offer},
    {t: 'How do I keep my head down?', if: id === 'tash' && !today('lowkey', l) && U().risk >= 10, off: l.stats.energy < 14 ? 'You are too tired' : '', note: 'Takes energy, and the police notice you less', run: l => { l.flags.lowkey = l.day; return [['tash', 'Change your route. Wash the truck. Do your laundry. Be boring, all day, on purpose.'], ['do', () => { const w = mark({risk: -14, energy: -12, discipline: 1}); say('A very boring day', w + '.', 4); }]]; }},
    {t: 'What did you bake?', if: id === 'ollie' && !today('baked', l), run: l => { l.flags.baked = l.day; health = 1; return [['ollie', any(['Peach cobbler. Careful, it is hot. Emotionally too.', 'Conchas. The pink ones came out weird. Weird is good.', 'Banana bread. I was going through something.'])], ['do', () => { say('Best thing you ate all week', gain({energy: 18, happiness: 3, ollie: 2}) + '.', 4); }]]; }},
    {t: 'Want to go cruising?', if: id === 'chuy' && !today('cruise', l), off: l.stats.energy < 8 ? 'You are too tired' : '', run: l => { l.flags.cruise = l.day; return [['chuy', 'I thought you would never ask. I ask you every day. Windows down. I pick the music.'], ['me', '(He picks the same song nine times.)'], ['do', () => { say('Good night out', gain({happiness: 7, energy: -5, chuy: 3}) + '.', 4); }]]; }},
    ...(EXTRA[id] || []).map(f => f(l)).filter(Boolean), {t: 'See you around', say: [[id, {rico: 'Drive safe.', chuy: 'BYE. Okay. Bye.', tash: 'Eleven dollars.', ollie: 'Take a napkin.'}[id]]]}]]});
  for (const id of Object.keys(LINES)) talkTo(id, people(id));

  // ---------- Pictures for the cards ----------
  const lot = (a, b, who, o = {}) => t => { // the corner store, or any street, with people in front of it
    const {back, body, box4, word} = lifeCast; back(a, b); if (o.stars) for (let i = 0; i < 40; i++) { g.globalAlpha = .4 + Math.sin(t * 2 + i) * .3; C('#fff', (i * 137) % 960, (i * 61) % 190, 1.4); } g.globalAlpha = 1; for (let i = 0; i < 12; i++) R(o.far || '#1d1530', i * 84 - 10, 210 - (i * 47 % (o.tall || 70)), 70, 220); if (o.tall) for (let i = 0; i < 60; i++) if ((i * 7 + Math.floor(t / 2)) % 5) R('#ffd98a90', (i * 97) % 940, 130 + (i * 41) % 110, 6, 8);
    R('#2a2533', 0, 300, 960, 120); if (o.sign !== '') { box4('#f3dfc1', 270, 150, 420, 160, 6); box4(o.color || '#2b9c9a', 256, 132, 448, 42, 8); word(o.sign || 'MINI MART', 480, 163, 28, '#fff'); box4('#ffeebc', 300, 196, 120, 80, 4); box4('#ffeebc', 540, 196, 120, 80, 4); box4('#4a3a4f', 445, 196, 70, 114, 4); } R('#3b3547', 0, 310, 960, 110); who.forEach((k, i) => body(k, 480 + (i - (who.length - 1) / 2) * (o.gap || 118), 398 - Math.abs(Math.sin(t * 1.6 + i)) * 2, 1.02));
    if (o.blue) { g.globalAlpha = .16 + .16 * Math.sin(t * 7); R('#2f6bff', 0, 0, 480, 420); g.globalAlpha = .16 - .16 * Math.sin(t * 7); R('#ff2d3d', 480, 0, 480, 420); g.globalAlpha = 1; }
  };

  // ---------- The phone: where you stand, and what you have earned ----------
  const card = (title, words) => `<div class="card"><b>${title}</b>${words}</div>`;
  story.careerCards.push(l => { if (l.path !== 'street' || !l.street) return ''; const u = U(), s = u.school; return (u.name || u.crew.length ? card('Your street name', `${line(rank(), Math.round(u.name))}${bar(u.name, '#7a3aa8')}${u.crew.length ? `${line('Crew loyalty', Math.round(loyalty()))}${bar(loyalty(), '#1f9d55')}` : ''}${line('Police attention', HEAT(u.risk))}${bar(u.risk, '#c4182a')}`) : '') + (!story.left(l) && s.of ? card('Senior year', `${line('Days you showed up', `${s.days} of ${s.of}`)}${line('Answers you got right', `${s.right} of ${s.asked}`)}<p>You need two days and 60% of the answers to graduate.</p>`) : ''); });
  story.statCards.push(l => l.path === 'street' && l.street ? card('Underground', `${line('Jobs for the crew', U().runs)}${line('Earned', cash(U().earned))}${line('Biggest payday', cash(U().best))}${line('Known as', rank())}`) : '');

  const way = (name, s) => l => l.flags.way !== name ? null : typeof s === 'function' ? s(l) : s, take = (name, more) => ({run: l => { l.flags.way = name; return more?.(l); }}); // missions with more than one way through: take() on the option, way() on its steps
  const sight = (id, i, name, more = {}) => story.place(id, {name, where: 'at ' + name, x: LANDMARKS[i].x + 70, y: LANDMARKS[i].y + 110, ...more}); // out in front of a landmark
  const open = id => l => l.path === 'street' && l.cur?.id === id;
  story.under = {offer, way, take, sight, U, mark, paid, rank, soft, loyalty, join, leave, named, shop, kerb, lot, any, EXTRA, GOODS, card, wanted};
}

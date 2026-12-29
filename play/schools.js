'use strict';
// The universities and high schools outside of East Central: SMU, TCU, the University of Houston, UTSA, Judson and Harlingen High,
// and the bigger campuses of UT, Texas State and New Braunfels High. campus.js has East Central.
// Everything about a school is in the SCHOOLS list below, so a school is renamed, moved or added there and nowhere else:
//   at: the middle of the main building. flip: 1 puts the parking lot east of the lawn, -1 west, so it is on the side of the road
//   main, hue: the school's colours. look: how schools3d.js builds it. courses: [subject, question, answers with the right one first]
//   sign: the short name on walls. badge: the letters on the round badge, if they are not the sign
//   arena: the football stadium: its name, how it is built (bowl: the stands wrap around one end. end: a stand behind one end zone. deck: a second level. roof: shade over the seats) and who visits
//   only: a stadium that stands on its own, with a front hall and a weight room
//   old: the name of a place that was already in the game. Its main building stays, and halls, yard, field and doors say what is added
// Runs after airport.js and before football.js. schoolrooms.js furnishes the rooms and schools3d.js draws the buildings.
schools = (() => {
  const SCHOOLS = [
    {id: 'smu', arena: {name: 'Mustang Stadium', bowl: true, rival: 'tcu'}, name: 'SMU', sign: 'SMU', team: 'Mustangs', at: [72560, 1230], flip: -1, uni: true, main: '#c8102e', hue: '#1f3f8f', look: 'dome', year: '1915', info: 'Southern Methodist University, home of the Mustangs, on the hill north of downtown Dallas.', fact: 'Dallas Hall opened in 1915 for the first classes at SMU. Its dome and columns were inspired by the Pantheon in Rome.',
      courses: [['Business', 'Revenue minus costs equals what?', ['Profit', 'Debt', 'Rent']], ['Computer science', 'What does CPU stand for?', ['Central processing unit', 'Computer power use', 'Copy, paste, undo']]]},
    {id: 'tcu', arena: {name: 'Horned Frog Stadium', deck: true, rival: 'smu'}, name: 'TCU', sign: 'TCU', team: 'Horned Frogs', at: [66680, 5430], flip: 1, uni: true, main: '#4d1979', hue: '#a3a9ac', look: 'tile', year: '1873', info: 'Texas Christian University, home of the Horned Frogs. The real one is over in Fort Worth.', fact: 'TCU was founded in 1873. Its teams are named after the horned frog, which is really a lizard.',
      courses: [['Ranch management', 'What do you call a group of cattle kept together?', ['A herd', 'A flock', 'A school']], ['Nursing', 'How many chambers does a human heart have?', ['Four', 'Two', 'Six']]]},
    {id: 'uh', arena: {name: 'Cougar Stadium', deck: true, end: true, rival: 'utsa'}, badge: 'UH', name: 'University of Houston', sign: 'HOUSTON', team: 'Cougars', at: [63320, 16410], flip: -1, uni: true, main: '#c8102e', hue: '#f4f1ea', look: 'deco', year: '1927', info: 'Home of the Cougars, just southeast of downtown Houston.', fact: 'The university began as a junior college in 1927. The Ezekiel W. Cullen Building opened in 1950, and a live cougar named Shasta came to campus in 1947.',
      courses: [['Hotel management', 'A sign says "No vacancy". What does it mean?', ['Every room is taken', 'Rooms are free', 'The pool is closed']], ['Engineering', 'Which shape makes a bridge truss strong?', ['Triangle', 'Circle', 'Square']]]},
    {id: 'judson', arena: {name: 'Rutledge Stadium', rival: 'nb'}, badge: 'J', name: 'Judson High School', sign: 'JUDSON', team: 'Rockets', at: [10080, 2110], flip: 1, main: '#b3202c', hue: '#8f969b', look: 'brick', year: '1959', info: 'Home of the Rockets, in red and gray, on the northeast side in Converse.', fact: 'Judson opened in 1959. The Rockets have won six state football championships, the first in 1983 and the last in 2002.',
      courses: [['Government', 'How many senators does each state have?', ['Two', 'One', 'Ten']], ['Chemistry', 'What is H2O?', ['Water', 'Salt', 'Oxygen']]]},
    {id: 'harlingen', arena: {name: 'Cardinal Stadium', end: true, rival: 'judson'}, badge: 'H', name: 'Harlingen High School', sign: 'HARLINGEN', team: 'Cardinals', at: [14900, 35390], flip: 1, palms: true, main: '#b5121b', hue: '#1b1b1f', look: 'mission', year: '1913', info: 'Home of the Cardinals, "Big Red", in red, white and black.', fact: 'Harlingen High goes back to 1913, and it was the only high school in town until 1993.',
      courses: [['Spanish', 'What does "escuela" mean?', ['School', 'Ladder', 'Kitchen']], ['Biology', 'Which gas do people breathe out?', ['Carbon dioxide', 'Helium', 'Hydrogen']]]},
    {id: 'ut', badge: 'UT', old: 'UT Tower', name: 'University of Texas', sign: 'TEXAS', team: 'Longhorns', uni: true, main: '#bf5700', hue: '#f4f1ea', look: 'tower', year: '1883', yard: [-470, -405, 470, 122], halls: [[-290, -10, 120, 52, 'library', 'dining'], [290, -10, 120, 52, 'class', 'lab'], [-290, -290, 120, 52, 'dorm'], [290, -290, 120, 52, 'gym']],
      courses: [['Texas history', 'What year did Texas become a state?', ['1845', '1776', '1912']], ['Astronomy', 'Which planet is the largest?', ['Jupiter', 'Mars', 'Earth']]]},
    {id: 'txst', arena: {name: 'Bobcat Stadium', end: true, deck: true, rival: 'utsa'}, badge: 'TXST', old: 'Texas State University', name: 'Texas State University', sign: 'TEXAS STATE', team: 'Bobcats', uni: true, main: '#501214', hue: '#c9a04a', year: '1903', yard: [-580, -850, 580, 160], field: true, halls: [], doors: [[-270, 52.6, 'class'], [270, 52.6, 'band']], courses: [['River science', 'What fills the San Marcos River?', ['Springs under the ground', 'Melting snow', 'The ocean']]]},
    {id: 'nb', arena: {name: 'Unicorn Stadium', end: true}, badge: 'NB', old: 'New Braunfels High School', name: 'New Braunfels High School', sign: 'UNICORNS', team: 'Unicorns', yard: [-545, -690, 545, -30], main: '#1f4fa3', hue: '#f4f1ea', year: '1845', halls: [], doors: [[-255, 44.6, 'class'], [255, 44.6, 'gym']], courses: [['German', 'What does "danke" mean?', ['Thank you', 'Good night', 'Sausage']]]},
    {id: 'utsa', arena: {name: 'Roadrunner Stadium', bowl: true, roof: true, rival: 'txst'}, name: 'UTSA', sign: 'UTSA', team: 'Roadrunners', at: [4680, 1160], flip: 1, uni: true, main: '#0c2340', hue: '#f15a22', look: 'plaza', year: '1969', info: 'The University of Texas at San Antonio, home of the Roadrunners, on the northwest side.', fact: 'UTSA was founded in 1969. Students picked the roadrunner as their mascot in 1977, and the first football season was in 2011. The real team plays at the Alamodome.',
      courses: [['Cybersecurity', 'Which password is the hardest to guess?', ['A long, random one', 'password123', 'Your birthday']], ['Geology', 'What kind of rock is most of the Texas Hill Country?', ['Limestone', 'Lava', 'Marble']]]},
    {id: 'dkr', only: true, arena: {name: 'Texas Memorial Stadium', bowl: true, deck: true, rival: 'uh'}, name: 'Texas Memorial Stadium', badge: 'UT', sign: 'TEXAS', team: 'Longhorns', at: [49270, 2380], flip: -1, uni: true, main: '#bf5700', hue: '#f4f1ea', look: 'bowl', year: '1924', info: 'Where the Texas Longhorns play football, a short drive east of the UT Tower.', fact: 'The Longhorns have played at Texas Memorial Stadium since 1924. It is one of the biggest stadiums in the country.', courses: []},
    // The two stadiums of the pro league that are not indoors. pro.js has the teams
    {id: 'outlaw', only: true, pro: 'outlaws', arena: {name: 'Hill Country Stadium', bowl: true, deck: true, roof: true, rival: ['Lone Stars', '#1f3a68', '#f4f1ea', '#c9d1d8']}, name: 'Hill Country Stadium', badge: 'ATX', sign: 'OUTLAWS', team: 'Outlaws', at: [49240, 4140], flip: -1, uni: true, main: '#bf5700', hue: '#23252b', look: 'capitol', year: '2026', info: 'Home of the Austin Outlaws, on the east side of the city.', fact: 'The Outlaws play in pink granite walls, the same kind of stone as the Texas Capitol.', courses: []},
    {id: 'javelina', only: true, pro: 'javelinas', arena: {name: 'Valley Stadium', deck: true, end: true, rival: ['Gulls', '#2f8fa8', '#f4f1ea', '#f4f1ea']}, name: 'Valley Stadium', badge: 'RGV', sign: 'JAVELINAS', team: 'Javelinas', at: [22480, 35460], flip: -1, uni: true, palms: true, main: '#1f7a5a', hue: '#e9b23c', look: 'valley', year: '2026', info: 'Home of the Harlingen Javelinas, between the palms on the east side of town.', fact: 'Javelinas look like wild pigs, but they are not pigs. They are peccaries, and they live all over South Texas.', courses: []},
  ];
  const NAMES = {library: 'Library', dining: 'Dining hall', class: 'Lecture hall', lab: 'Science lab', dorm: 'Dorm', gym: 'Gym', weights: 'Weight room', band: 'Band hall'}, YD = 6.6, FIELD = -425, FRONT = 217, DEEP = 14, RISE = 9; // the middle of the field, and how far from there the stands begin
  const box = (x, y, w, h) => ({x, y, w, h}), over = (r, b, q = 0) => Math.abs(b.x - r.x) < r.w + (b.w || 40) + q && Math.abs(b.y - r.y) < r.h + (b.d || 40) + q;
  // A box you cannot walk or drive through, in pieces small enough for the quick lookup
  const solid = (r, tall) => { const n = Math.ceil(r.w / 55), m = Math.ceil(r.h / 55); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const b = {x: r.x - r.w + (i * 2 + 1) * r.w / n, y: r.y - r.h + (j * 2 + 1) * r.h / m, w: r.w / n, d: r.h / m, h: 0, tall, solid: true}, k = cellKey(b.x, b.y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b); } };
  // The stands of a stadium, for the walls here and for schools3d.js. a: which way they climb. x, y: the middle of the front row, from the school. w: how wide, and grow: how much wider per step back
  const banks = (s, v) => {
    const {bowl, end, deck} = s.arena, W = s.uni ? 330 : 270, list = [{side: 'n', a: -Math.PI / 2, x: 0, y: v - FRONT, w: W * 2, rows: 8, base: 0}], add = o => list.push({base: 0, grow: 0, ...o}); if (s.id === 'nb') { list.length = 0; add({side: 's', a: Math.PI / 2, x: 0, y: v + 206, w: 420, rows: 3}); } else add({side: 's', a: Math.PI / 2, x: 0, y: v + FRONT, w: s.uni ? W * 2 : 400, rows: s.uni ? 7 : 5});
    if (deck) add({side: 'n', a: -Math.PI / 2, x: 0, y: v - FRONT - 8 * DEEP - 4, w: W * 2, rows: 6, base: 84}); if (bowl || end) add({side: 'w', a: Math.PI, x: -462, y: v, w: bowl ? 170 : 220, rows: bowl ? 8 : 5});
    if (bowl) for (const e of [-1, 1]) for (const t of [15, 45, 75]) { const a = Math.PI + -e * t * Math.PI / 180; add({side: 'c', a, x: -W + Math.cos(a) * 132, y: v + e * 85 + Math.sin(a) * 132, w: 264 * Math.tan(Math.PI / 12), grow: 2 * Math.tan(Math.PI / 12), rows: e > 0 ? 7 : 8}); }
    return list.map(b => ({grow: 0, ...b, deep: DEEP, rise: b.base ? 12 : RISE})); };
  const doors = [], lamps = [], crews = [];
  seedCity(1873); // the same trees and parked cars for every player
  for (const s of SCHOOLS) {
    const l = s.old ? LANDMARKS.find(l => l.name === s.old) : {name: s.name, x: s.at[0], y: s.at[1] + 30, info: s.info}; if (!s.old) { LANDMARKS.push(l); FACTS.push(s.fact); }
    s.mark = l; s.sight = 'sight' + LANDMARKS.indexOf(l); s.x = l.x; s.y = l.y - 30; s.fresh = !s.old; s.flip ||= 1; const put = (u, v, w, h) => box(s.x + u, s.y + v, w, h);
    if (s.fresh) { s.yard = [-580, s.arena.deck ? -850 : -765, 580, 312]; s.field = true; s.halls = s.only ? [[s.flip * -410, 215, 110, 48, 'weights']] : [[-310, -10, 130, 55, 'library', 'dining'], [310, -10, 130, 55, 'class', 'lab'], [s.flip * -410, 215, 110, 48, 'gym', s.uni ? 'dorm' : 'weights']]; }
    if (s.yard) {
      const [u0, v0, u1, v1] = s.yard, yard = s.ground = put((u0 + u1) / 2, (v0 + v1) / 2, (u1 - u0) / 2, (v1 - v0) / 2);
      const front = put(0, 380, 420, 70); // open space across from the lawn
      const lot = s.fresh && {...put(s.flip * 400, 208, 150, 92), rows: 2, keep: true, place: l}; if (lot) lot.way = driveway(lot);
      for (let i = buildings.length - 1; i >= 0; i--) { const b = buildings[i]; if (!over(yard, b, 12) && !(s.fresh && !b.tree && over(front, b)) && !(lot && segDist(b, lot.way) < 34 + (b.tree ? 20 : Math.max(b.w, b.d)))) continue; buildings.splice(i, 1); const c = cells.get(cellKey(b.x, b.y)); if (c?.includes(b)) c.splice(c.indexOf(b), 1); }
      if (lot) { addLot(lot, .5); s.lot = lot; } YARDS.push({x0: yard.x - yard.w, y0: yard.y - yard.h, x1: yard.x + yard.w, y1: yard.y + yard.h});
    }
    for (const [u, v, w, d, ...rooms] of s.halls) { const tall = s.uni ? 92 : 58; solid(put(u, v, w, d), tall); WINGS.push({x: s.x + u, y: s.y + v, w, d, color: s.look === 'dome' || s.look === 'brick' ? '#a65a41' : '#e3d3b2'}); rooms.forEach((kind, i) => doors.push({s, kind, x: s.x + u + (rooms.length > 1 ? (i * 2 - 1) * w / 2 : 0), y: s.y + v + d + 5, w: 28, h: 37})); }
    for (const [u, z, kind] of s.doors || []) doors.push({s, kind, x: s.x + u, y: s.y + z + 5, w: s.id === 'nb' ? 28 : 24, h: s.id === 'nb' ? 37 : 34});
    if (s.arena) { // the stadium. New Braunfels already has a field and a grandstand, from football.js
      const v = s.field ? FIELD : -315; s.pitch = {x: s.x, y: s.y + v, v}; s.banks = banks(s, v);
      for (const b of s.banks) { if (b.base) continue; const d = b.rows * b.deep, out = q => [s.x + b.x + Math.cos(b.a) * q, s.y + b.y + Math.sin(b.a) * q], [x, y] = out(d / 2); if (b.side === 'c') { for (let q = 24; q < d; q += 32) for (const e of [-1, 0, 1]) { const [x, y] = out(q), u = e * (b.w + b.grow * q) / 3; solid(box(x - Math.sin(b.a) * u, y + Math.cos(b.a) * u, 22, 22), 60); } continue; }
        const r = b.side === 'w' ? box(x, y, d / 2, b.w / 2) : box(x, y, b.w / 2, d / 2); solid(r, 60); WINGS.push({x, y, w: r.w, d: r.h, color: '#c3bdb1'}); if (b.side === 'n') s.stand = {...r, rows: b.rows, deep: b.deep, rise: b.rise}; }
      if (s.field) { const back = v + FRONT + s.banks[1].rows * DEEP; s.link = [back, -50 - back]; solid(put(0, back + s.link[1] / 2, 122, s.link[1] / 2), 40); } // the locker rooms, between the main hall and the stands. Nobody can get squeezed in there
      if (s.field) for (const u of [456, 552]) solid(put(u, -150, 7, 7), 70); solid(put(s.uni ? 512 : 480, v, 8, 62), 110); }
    if (s.fresh) { solid(put(0, 172, 24, 24), 40); solid(put(150, 262, 46, 6), 24);
      for (const [u, v] of [[-105, 110], [105, 110], [-105, 235], [215, 200], [-160, 190], [-225, 285], [-560, 120], [560, 90], [-560, 20], [-480, -40], [-540, -75], [560, -20]]) if (!s.lot || !over(s.lot, {x: s.x + u, y: s.y + v, w: 34, d: 34})) buildings.push({x: s.x + u, y: s.y + v, tree: true, ...(s.palms ? {palm: true} : {}), r: 28 + rand(8), h: .13, seed: Math.abs(u * 7 + v * 3) % 997 | 0, leaf: ['#3f6b38', '#5d9148', '#86b45f']}); }
    if (s.yard) for (const [u, v] of s.fresh ? [[-34, 100], [34, 240], [-34, 300], [-200, 78], [200, 78], [-420, 78], [420, 78], [s.flip * -300, 290]] : s.id === 'ut' ? [[-150, 70], [150, 70], [-200, -205], [200, -205], [0, -180], [-420, 70], [420, 70]] : [[-130, 100], [130, 100], [-400, 80], [400, 80]]) lamps.push({x: s.x + u, y: s.y + v});
    // Students on their way to class
    const path = s.fresh ? [[-235, 62], [235, 62], [235, 294], [-235, 294]] : s.id === 'ut' ? [[-170, 72], [170, 72], [170, -200], [-170, -200]] : s.id === 'txst' ? [[-330, 74], [330, 74], [330, 88], [-330, 88]] : null; if (!path) continue;
    const cuts = Object.keys(CUTS), crew = Array.from({length: 9}, (_, i) => { const leg = i % 4, [x, y] = path[leg], [u, v] = path[(leg + 1) % 4], t = rand(1), off = rand(20) - 10; return {loop: path.map(([a, b]) => [s.x + a, s.y + b]), leg, off, pace: 40 + rand(24), x: s.x + x + (u - x) * t, y: s.y + y + (v - y) * t + off, a: 0, step: rand(6), shirt: [s.main, s.hue, '#5b7fa8', '#e9e4d6', s.main, '#8f8a80'][i % 6], skin: SKIN[i % 4], hair: HAIR[i % HAIR.length], cut: cuts[i * 3 % cuts.length]}; }); crews.push({s, crew});
  }
  Math.random = chance;

  // ---------- Where you are ----------
  const at = p => SCHOOLS.find(({ground: g}) => g && Math.abs(p.x - g.x) < g.w && Math.abs(p.y - g.y) < g.h) || null, near = (s, q) => Math.abs(me.x - s.x) < 600 + q && Math.abs(me.y - s.y) < 600 + q;
  { const east = campus.zone; campus.zone = p => east(p) || !!at(p); } // no guns and no fights at any school
  const label = d => d.kind === 'class' ? d.s.courses[0][0] : d.kind === 'lab' ? d.s.courses[1][0] : NAMES[d.kind], keyOf = d => `sch_${d.s.id}_${d.kind}`;
  for (const d of doors) { d.name = label(d); d.key = keyOf(d); }

  // ---------- Classes: pass every quiz at a school and you graduate ----------
  const passed = () => save.classes ||= [], done = s => s.courses.filter(c => passed().includes(s.id + c[0])).length;
  function quiz() {
    const {s, course: [name, ask, answers]} = inside.room.lesson, key = s.id + name, pay = s.uni ? 50 : 25, prize = s.uni ? 500 : 250; if (passed().includes(key)) return say(name, 'You already passed this class. Nice work.', 3);
    openMenu(name + ' quiz', ask, answers.map((t, i) => [t, i, Math.random()]).sort((a, b) => a[2] - b[2]).map(([t, i]) => ({disc: s.main, name: t, info: '', button: 'Answer', run: () => {
      closeMenu(); if (i) return say('Not quite', 'Study up and try again.', 3); if (passed().includes(key)) return; passed().push(key); save.cash += pay; chime([523, 659, 784]); const n = done(s), all = s.courses.length;
      if (n < all) return say(`Correct! +$${pay}`, `${n} of ${all} classes passed at ${s.name}.`, 4); save.cash += prize; chime([523, 659, 784, 1047]); say(story?.on() ? 'Every class passed!' : s.uni ? 'You earned your degree!' : 'You graduated!', `You passed every class at ${s.name}. +$${pay + prize}`, 7); }})));
  }
  const ACTS = {uquiz: () => ({label: passed().includes(inside.room.lesson.s.id + inside.room.lesson.course[0]) ? 'Class passed' : 'Take the quiz', run: quiz}), uread: () => ({label: 'Read', run: () => { const {s} = inside.room; say(inside.name, s.courses.length ? `${s.name}, home of the ${s.team}. You passed ${done(s)} of ${s.courses.length} ${s.courses.length > 1 ? 'classes' : 'class'} here.` : s.mark.info, 6); }})};
  function action() {
    if (inside) return inside.room.s && !campus.busy() && !cozy?.busy() ? ACTS[roomThing()?.act]?.() || null : null; if (!me.foot || me.boat || me.swim || boss?.busy()) return null;
    const d = doors.find(d => Math.abs(d.x - me.x) < 34 && me.y > d.y - 12 && me.y < d.y + 52); return d ? {label: 'Go inside', run: () => goIn(d, d.key, d.name)} : null;
  }
  const door = o => o?.s && doors.includes(o) ? {x: o.x, y: o.y, a: Math.PI / 2, w: o.w, h: o.h, pair: true, color: o.s.main, trim: '#f4ead2'} : null;

  // ---------- Every frame ----------
  function tick(dt) {
    if (!dt || inside) return; if (me.gun && at(me)) me.gun = false; for (const {s, crew} of crews) if (near(s, 700)) for (const c of crew) {
      if (street?.with(c)) continue; if (c.was !== undefined) { c.act = c.was; delete c.was; } const [x, y] = c.loop[(c.leg + 1) % 4], to = {x, y: y + c.off}, d = dist(c, to); if (d < 24) c.leg = (c.leg + 1) % 4; else { const a = Math.atan2(to.y - c.y, to.x - c.x); c.a += angle(a - c.a) * Math.min(1, 5 * dt); c.x += Math.cos(a) * c.pace * dt; c.y += Math.sin(a) * c.pace * dt; c.step += c.pace * dt / strideOf(c.pace); }
      if (!me.foot) { const d = dist(c, me); if (d < 62 && d > 0) { const a = Math.atan2(c.y - me.y, c.x - me.x); c.x += Math.cos(a) * (62 - d); c.y += Math.sin(a) * (62 - d); c.step += .4; } } } // they jump out of the way of cars
  }
  const folks = () => inside ? [] : crews.filter(({s}) => near(s, 400)).flatMap(q => q.crew);
  const tags = () => inside ? [] : SCHOOLS.filter(s => near(s, 500)).flatMap(s => [...(s.pitch ? [{t: s.arena.name, x: s.x, y: s.pitch.y, h: 60, c: '#ffd23f', far: 700}] : []), ...doors.filter(d => d.s === s).map(d => ({t: d.name, x: d.x, y: d.y, h: 58, c: '#fff', far: 330}))]);
  const cover = t => { for (const {ground: g} of SCHOOLS) if (g) t.fillRect(g.x - g.w, g.y - g.h, g.w * 2, g.h * 2); }; // no wild grass here
  const map = c => { for (const s of SCHOOLS) { const g = s.ground; if (!g) continue; c.fillStyle = '#6f8f4a'; c.fillRect(g.x - g.w, g.y - g.h, g.w * 2, g.h * 2); if (s.pitch) { c.fillStyle = '#3f7a3a'; c.fillRect(s.x - 60 * YD, s.pitch.y - 27 * YD, 120 * YD, 54 * YD); } c.fillStyle = '#d8d2c4'; for (const b of s.banks || []) if (b.side !== 'c') { const d = b.rows * b.deep / 2, x = s.x + b.x + Math.cos(b.a) * d, y = s.y + b.y + Math.sin(b.a) * d, [w, h] = b.side === 'w' ? [d, b.w / 2] : [b.w / 2, d]; c.fillRect(x - w, y - h, w * 2, h * 2); } c.fillStyle = '#b98a63'; for (const [u, v, w, d] of s.halls) c.fillRect(s.x + u - w, s.y + v - d, w * 2, d * 2); } };
  // The football fields, for football.js: throwing, catching and watching a game work on every one of them
  const colors = (s, trim) => [s.team, s.main, '#f4f1ea', trim || s.hue], visitors = s => { if (Array.isArray(s.arena.rival)) return s.arena.rival; const r = SCHOOLS.find(q => q.id === s.arena.rival); return r ? colors(r) : ['Rattlers', '#2f6b3c', '#f4f1ea', '#e08a1e']; };
  const fields = grass => SCHOOLS.filter(s => s.stand).map(s => ({key: s.id, name: s.arena.name, x: s.pitch.x, y: s.pitch.y, yd: YD, k: 1, ...grass, teams: [colors(s), visitors(s)], wide: 456, up: 340, down: 214, stand: s.stand}));
  return {SCHOOLS, doors, lamps, YD, at, action, door, tick, folks, tags, cover, map, fields, passed, done};
})();

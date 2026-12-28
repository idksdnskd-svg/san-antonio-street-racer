'use strict';
// The rooms at the schools in schools.js. They start from East Central's rooms in interiors.js and get each school's own colours, words and classes.
// A round badge in the school's colours stands on the gym floor. rooms3d.js and schools3d.js draw it too
function SCHOOL_BADGE(t, s, x, y, r) {
  const ink = s.hue === '#f4f1ea' ? '#ffffff' : s.hue; for (const [c, k] of [[s.main, 1], ['#ffffff', .92], [s.main, .84]]) { t.fillStyle = c; t.beginPath(); t.arc(x, y, r * k, 0, TAU); t.fill(); }
  t.fillStyle = ['#1f3f8f', '#1b1b1f'].includes(ink) ? '#ffffff' : ink; t.textAlign = 'center'; t.textBaseline = 'middle'; const text = s.badge || s.sign; t.font = `700 ${r * (text.length > 3 ? .5 : text.length > 1 ? .72 : 1.05)}px Barlow,sans-serif`; t.fillText(text, x, y + r * .05);
}
(() => {
  const N = -Math.PI / 2, S = Math.PI / 2, W = Math.PI, sat = (x, y, more) => [x, y, 0, {sit: 1, ...more}];
  const pale = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * .16 + 255 * .84 - 12).toString(16).padStart(2, '0')).join('');
  // A copy of an East Central room for another school
  const like = (key, s, more = {}) => {
    const swap = {'#c4951f': s.main, '#e0a92a': '#ffffff', '#c99a1a': s.main, '#b98a15': s.main, '#17161a': s.main, 'HORNETS': s.team.toUpperCase(), 'Hornets': s.team, 'hornet': 'team', 'hornets': 'texas', 'read': 'uread', 'trophy': 'uread', 'quiz': 'uquiz'};
    const walk = v => Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, walk(q)])) : typeof v === 'string' ? swap[v] ?? v : v; return {...walk(ROOMS[key]), s, ...more};
  };
  const LAB = {'Computer science': 'Computer lab', Nursing: 'Health science', Engineering: 'Robotics', Astronomy: 'Physics', Chemistry: 'Chemistry', Geology: 'Chemistry', Biology: 'Biology'}, bySubject = n => Object.keys(ROOMS).find(k => /^ecc\d+$/.test(k) && ROOMS[k].subject === n);
  const lesson = (s, i) => ({lesson: {s, course: s.courses[i]}, subject: undefined});
  const MAKE = {
    library: s => like('eclibrary', s, {name: `${s.sign} library`}),
    dining: s => like('eccafe', s, {name: `${s.sign} ${s.uni ? 'dining hall' : 'cafeteria'}`, wall: pale(s.main)}),
    gym: s => like('ecgym', s, {name: `${s.team} gym`, wall: pale(s.main), edge: s.main}),
    weights: s => like('ecweights', s, {name: `${s.team} weight room`, zones: [['rubber', s.main, s.main, 60, 108, 520, 120, '#ffffff']]}),
    band: s => like('ecband', s, {name: `${s.team} band hall`}),
    lab: s => like(bySubject(LAB[s.courses[1][0]]), s, {name: s.courses[1][0], trim: s.main, ...lesson(s, 1)}),
    // High schools have a classroom, and universities a lecture hall with rows of theater seats
    class: s => !s.uni ? like(bySubject('US history'), s, {name: s.courses[0][0], trim: s.main, ...lesson(s, 0)}) : {...like('ecstage', s), name: s.courses[0][0], ...lesson(s, 0), skin: 'panel', wall: pale(s.main), trim: s.main, back: 'slat', floor: ['carpet', '#5a5d66', '#53565f'], zones: [['carpet', s.main, s.main, 288, 110, 64, 310]], ceil: 'grid', lid: '#eceae4', light: 'can', pal: {wood: '#a8794c', dark: '#4a3a2a', top: '#e4dccb', accent: s.main, soft: s.main, seat: 'theater'},
      people: [[420, 70, S, {shirt: '#39434b'}], sat(110, 190), sat(190, 190), sat(450, 244), sat(530, 190), sat(140, 300), sat(480, 300), sat(230, 350)], hang: [['w', 130, 'banner', s.sign.split(' ')[0], s.main, '#ffffff'], ['w', 300, 'poster', 'world', 46, 96], ['e', 130, 'banner', s.year, s.main, '#ffffff'], ['e', 300, 'poster', 'math2', 46, 96]],
      items: [['white', 215, 0, 210, 10, 'uquiz'], ['desk', 470, 40, 110, 48], ['globe', 100, 20, 34, 34], ...[0, 1, 2, 3].flatMap(r => [['seats', 60, 164 + r * 54, 216, 30], ['seats', 364, 164 + r * 54, 216, 30]])]},
    dorm: s => ({...ROOMS.apartment, kinds: undefined, s, name: `${s.sign} dorm`, calm: true, arts: 0, props: [], skin: 'block', wall: pale(s.main), trim: s.main, floor: ['carpet', '#7f8088', '#777880'], zones: [], ceil: 'grid', light: 'panel', wins: 'we', win: 'blind', pal: {wood: '#b98a56', dark: '#4a3a2a', top: '#e9e4d8', accent: s.main, soft: s.main, quilt: s.main}, people: [[300, 214, .4], [480, 260, 2.6], [170, 330, -.3]],
      hang: [['n', 320, 'poster', 'gig', 46, 98], ['w', 250, 'poster', 'team', 46, 98], ['e', 250, 'poster', 'moon', 46, 98], ['n', 180, 'banner', s.sign.split(' ')[0], s.main, '#ffffff'], ['n', 460, 'banner', s.team.split(' ').at(-1).toUpperCase(), s.main, '#ffffff']],
      items: [['bed', 24, 30, 92, 130], ['bed', 524, 30, 92, 130], ['gamer', 200, 0, 84, 36], ['gamer', 356, 0, 84, 36], ['sofa', 240, 290, 160, 48], ['tv', 265, 150, 110, 24, 'tv'], ['fridge', 590, 210, 34, 60], ['stacks', 24, 210, 90, 28, 'uread'], ['juke', 24, 300, 46, 34, 'juke'], ['plant', 20, 372, 30, 30], ['plant', 590, 372, 30, 30]]}),
  };
  for (const d of schools.doors) if (!ROOMS[d.key]) ROOMS[d.key] = MAKE[d.kind](d.s);
  // The front hall of each new school: a trophy case, an old globe, reading tables and the badge on the floor
  for (const s of schools.SCHOOLS) if (s.fresh) { const hall = like('sight25', s); ROOMS[s.sight] = {...hall, items: [...hall.items.map(i => i[0] === 'reception' ? [...i.slice(0, 6), s.year] : i), ['crest', 270, 236, 100, 100]].filter(i => i[0] !== 'armchair'), name: `${s.name} front hall`, wall: s.look === 'mission' ? '#efe3c8' : pale(s.main), trim: s.main, zones: [], floor: s.uni ? ['terrazzo', '#cfc8ba', s.main] : ['vinyl', '#c9c4b8', '#bdb8ac'], ceil: s.uni ? 'coffer' : 'grid', light: s.uni ? 'chandelier' : 'panel', skin: s.uni ? 'wood' : 'school', pal: {...hall.pal, accent: s.main, soft: s.main},
    people: [[320, 48, S, {shirt: s.main}], sat(130, 200), sat(520, 200), [430, 330, W], [190, 330, N]], hang: [['n', 320, 'sign', s.name, s.main, '#ffffff', 170, 20, 120], ['w', 210, 'poster', 'team', 46, 96], ['e', 210, 'poster', 'map', 46, 96], ['w', 120, 'banner', s.year, s.main, '#ffffff'], ['e', 120, 'banner', s.uni ? 'STATE' : 'CHAMPS', s.main, '#ffffff'], ['s', 130, 'plaque'], ['s', 510, 'plaque']]}; }
})();

'use strict';
// The universities you can go to, for every path. What a school looks like and where it stands comes from schools.js. This list says how hard it is to get into
// and what it is like there, from the hardest to the easiest. Runs after steps.js and before the chapters
{
  // id: the same as in schools.js. the: how its name reads in a sentence. field: its football field. coach: who recruits you, from the cast below
  // athlete: the quarterback rating and college interest it takes. study: the grades it takes, out of 4, and the grades for a full scholarship
  // lights: how big the football is there, from 0 to 1. Bigger means more sponsors and more people who want your job
  const LIST = [
    {id: 'ut', the: 'the University of Texas', short: 'Texas', city: 'Austin', field: 'dkr', coach: 'whitfield', athlete: {rating: 80, interest: 62}, study: {grades: 3.7, scholarship: 3.95}, lights: 1, hat: 'orange', note: 'The biggest stage and the longest line for the starting job'},
    {id: 'tcu', the: 'TCU', short: 'TCU', city: 'Fort Worth', field: 'tcu', coach: 'boone', athlete: {rating: 78, interest: 53}, study: {grades: 3.5, scholarship: 3.85}, lights: .8, hat: 'purple', note: 'A big program with big sponsors'},
    {id: 'smu', the: 'SMU', short: 'SMU', city: 'Dallas', field: 'smu', coach: 'barrett', athlete: {rating: 76, interest: 45}, study: {grades: 3.4, scholarship: 3.8}, lights: .7, hat: 'red and blue', note: 'Good money in Dallas, and a fair fight for the job'},
    {id: 'uh', the: 'the University of Houston', short: 'Houston', city: 'Houston', field: 'uh', coach: 'delgado', athlete: {rating: 74, interest: 37}, study: {grades: 3, scholarship: 3.6}, lights: .6, hat: 'red', note: 'A big city, some sponsors and a real chance to play early'},
    {id: 'utsa', the: 'UTSA', short: 'UTSA', city: 'San Antonio', field: 'utsa', coach: 'reyes', athlete: {rating: 71, interest: 27}, study: {grades: 2.7, scholarship: 3.4}, lights: .45, hat: 'navy and orange', note: 'You stay home, close to Mom, and play early'},
    {id: 'txst', the: 'Texas State University', short: 'Texas State', city: 'San Marcos', field: 'txst', coach: 'salinas', athlete: {rating: 0, interest: 0}, study: {grades: 2, scholarship: 3.2}, lights: .3, hat: 'maroon', note: 'The easiest place to start right away, with fewer sponsors at first'}];
  story.cast({
    whitfield: {name: 'Coach Whitfield', role: 'Recruiter, University of Texas', skin: '#e2b793', hair: '#b9b3a8', cut: 'short', shirt: '#bf5700', hz: 140, love: 20},
    boone: {name: 'Coach Boone', role: 'Recruiter, TCU', skin: '#7a4a2e', hair: '#2a1712', cut: 'short', shirt: '#4d1979', hz: 120, love: 25},
    barrett: {name: 'Coach Barrett', role: 'Recruiter, SMU', skin: '#e2b793', hair: '#c9a25a', cut: 'long', shirt: '#1f3f8f', hz: 270, love: 25},
    delgado: {name: 'Coach Delgado', role: 'Recruiter, University of Houston', skin: '#c08a5e', hair: '#17120f', cut: 'short', shirt: '#c8102e', hz: 155, love: 30},
    reyes: {name: 'Coach Reyes', role: 'Recruiter, UTSA', skin: '#a9714b', hair: '#17120f', cut: 'curly', shirt: '#0c2340', hz: 240, love: 35},
    salinas: {name: 'Coach Salinas', role: 'Recruiter, Texas State University', skin: '#b57a4e', hair: '#2a1712', cut: 'curly', shirt: '#501214', hz: 250, love: 40}});
  const COLLEGES = LIST.map((c, i) => { // rank: 1 is the hardest. x and y: the lawn by the main building. main and hue: its colours. teams: how football.js dresses its players
    const s = schools.SCHOOLS.find(s => s.id === c.id), f = football.fields.find(f => f.key === c.field); story.place('campus-' + c.id, {name: s.name, where: `on campus at ${c.the}`, x: s.x + 80, y: s.y + 150}); story.place('stadium-' + c.id, {name: f.name, where: `at ${f.name}`, field: c.field, x: f.x, y: f.y + 150});
    return {...c, rank: i + 1, name: s.name, team: s.team, main: s.main, hue: s.hue, x: s.x, y: s.y, stadium: f.name, colors: f.teams[0], school: s};
  });
  const college = (id = story.L().flags.college) => COLLEGES.find(c => c.id === id);

  // What you are still missing, as words, or '' when you are in. kind: 'athlete' or 'study'. have: {rating, interest} or {grades}
  const WORDS = {rating: 'a rating', interest: 'interest', grades: 'grades'}, floor = (k, n) => k === 'grades' ? Math.floor(n * 100 + 1e-6) / 100 : Math.floor(n);
  const missing = (c, kind, have) => Object.entries(c[kind]).filter(([k, n]) => k !== 'scholarship' && (have[k] || 0) < n).map(([k, n]) => `${WORDS[k]} of ${n}, and you are at ${floor(k, have[k] || 0)}`).join(', and ');
  // Every school from the hardest to the easiest, each with ok, short (what is missing) and, for grades, free (a full scholarship)
  const offers = (kind, have) => COLLEGES.map(c => { const need = missing(c, kind, have); return {...c, ok: !need, need, free: kind === 'athlete' ? !need : have.grades >= c.study.scholarship}; });
  const JOINED = []; function enroll(id) { // you are going there. Every path calls this once
    const l = story.L(), c = college(id); l.flags.college = id; l.school = `${c.name}, class of 2031`; if (l.career) l.career.school = id; if (l.path === 'athlete') story.met(c.coach); for (const f of JOINED) f(c, l); return c;
  }
  Object.assign(story, {COLLEGES, college, offers, enroll, enrolled: f => JOINED.push(f)});
}

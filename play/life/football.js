'use strict';
// Football in the story: drills, story games, your quarterback rating and how much colleges want you. Every Athlete chapter can use the steps in here.
// football.js in the folder above runs the field, gridiron.js the players and quarterback.js your buttons
{
  const {step, L, gain, near, placeOf, goalAt, talk, line, bar} = story;
  const ZERO = () => ({tries: 0, caught: 0, yards: 0, scores: 0, picks: 0, sacks: 0, ran: 0, dashes: 0, won: 0, lost: 0});
  const NEW = () => ({rating: 58, interest: 15, best: {}, sessions: 0, games: [], season: ZERO(), name: 'Senior season', past: [], hurt: 0}), career = () => { const l = L(); if (!l.career) l.career = NEW(); else if (!l.career.past) l.career = {...NEW(), ...l.career}; return l.career; }; // past: the seasons before this one. hurt: from 0 to 1, how much an injury bothers your throws
  // How far your throws stray: a better rating is more accurate, and tired arms are not
  const aim = () => clamp(2.05 - career().rating / 62, .5, 1.25) * (L().stats.energy < 25 ? 1.25 : 1) * (1 + career().hurt * .5), rate = n => { const c = career(), was = c.rating; if (n > 0 && L().grad) n *= clamp((100 - c.rating) / 30, .06, 1); /* after high school every point is harder to get than the last */ c.rating = clamp(c.rating + n, 40, 99); return c.rating - was; }, want = n => { const c = career(); c.interest = clamp(c.interest + n, 0, 100); };

  // ---------- Drills. need: what it takes for one, two and three stars ----------
  const DRILLS = {
    accuracy: {name: 'Throwing accuracy', info: 'Six throws, no defense', defense: 'none', plays: ['curls', 'outs', 'cross'], tries: 6, need: [2, 4, 6], words: 'Nobody is covering them. Just put it on their hands. Tap for a lob, hold for a bullet.'},
    moving: {name: 'Moving targets', info: 'Six throws at receivers who are covered', defense: 'cover', plays: ['slants', 'cross', 'dig'], tries: 6, need: [1, 3, 5], words: 'Now they are covered. Wait for green, and throw where your receiver is going, not where they are.'},
    pocket: {name: 'Pocket awareness', info: 'Six plays with everybody rushing you', defense: 'rush', plays: ['hitch', 'slants', 'curls'], tries: 6, need: [1, 3, 5], words: 'They are all coming for you. Step up, move, and get rid of it. A sack counts for nothing.'},
    timed: {name: 'Two-minute drill', info: 'As many catches as you can in 60 seconds', defense: 'cover', plays: ['hitch', 'slants', 'cross'], secs: 60, need: [2, 5, 7], words: 'Sixty seconds. As many catches as you can. Snap it, throw it, do it again.'},
    deep: {name: 'Deep ball', level: 2, info: 'Six long throws against coverage', defense: 'cover', plays: ['deep', 'corner', 'fake'], tries: 6, need: [1, 2, 4], words: 'Everybody is going long. Lob it, and lead them. If it drops in front of them, that is on you.'},
    redzone: {name: 'Red zone', level: 2, info: 'Six throws from the 10, and no room at all', defense: 'cover', spot: 40, plays: ['slants', 'outs', 'hitch'], tries: 6, need: [1, 3, 5], words: 'Ten yards to go and nowhere to hide. Quick feet, quick throw.'},
    shuttle: {name: 'Conditioning', info: 'Run the cones as fast as you can', best: [15, 19, 26], cones: [[0, 60], [90, 20], [180, 60], [270, 20], [360, 60], [270, 100], [180, 60], [90, 100], [0, 60]], words: 'Cones, there and back. Hold run the whole way. Nobody ever won a fourth quarter by being tired.'}};
  const STARS = ['No stars', 'One star', 'Two stars', 'Three stars'], show = n => '★'.repeat(n) + '☆'.repeat(3 - n), ENERGY = 10, GAME = 22;
  function graded(key, stars, words) { // what a drill did for you. The first time you reach a star it counts the most
    const c = career(), had = c.best[key] || 0, l = L(); c.best[key] = Math.max(had, stars); c.sessions++; const up = rate(Math.max(0, stars - had) * 1.1 + stars * (c.rating < 72 ? .3 : c.rating < 84 ? .2 : .1)); gain({energy: -ENERGY, discipline: stars ? .7 : .2, fitness: key === 'shuttle' ? stars * .8 : .3}); l.flags.graded = {key, stars, words: `${words}. ${STARS[stars]} ${show(stars)}`, up: Math.round(up * 10) / 10}; l.flags.practiced = (l.flags.practiced || 0) + 1;
  }
  const here = s => football?.field() === football.fields.find(f => f.key === placeOf(s.at).field), ready = need => { if (L().stats.energy >= need) return true; say('You are too tired', 'Eat something, or sleep first. Coach has water too.', 5); return false; };

  // {drill: 'accuracy', at: 'field', text}: walk onto the field, press E and do it. The result is in flags.graded
  step('drill', {
    start(s) { s.at ||= 'field'; s.d = DRILLS[s.drill]; s.text ||= `Go to the field for practice: ${s.d.name.toLowerCase()}`; }, goal: s => goalAt(placeOf(s.at)),
    action: (s, done) => !here(s) || !football.canPlay() ? null : {label: s.d.name, run: () => ready(ENERGY) && begin(s, done)}});
  function begin(s, done) {
    const d = s.d; let tries = 0, good = 0, began = clock; const left = () => d.secs ? Math.max(0, d.secs - (clock - began)) : d.tries - tries, over = () => left() <= 0;
    const ok = football.stage({title: () => `${d.name}: ${good} ${good === 1 ? 'catch' : 'catches'}`, text: () => over() ? 'Done' : d.secs ? `${Math.ceil(left())} seconds left. ${d.need[2]} catches is three stars` : `Throw ${tries + 1} of ${d.tries}. ${d.need[2]} catches is three stars`,
      opt: {aim: aim(), help: 1.05, edge: .95, drill: {spot: d.spot || 0, defense: d.defense, plays: d.plays, over, log: p => { tries++; if (p.caught) good++; }}},
      done: r => { if (!r.over) return say('Practice cut short', 'Walk back onto the field to start again.', 4); graded(s.drill, d.need.filter(n => good >= n).length, `${good} ${good === 1 ? 'catch' : 'catches'}${d.secs ? ' in 60 seconds' : ` in ${d.tries} throws`}`); done(); }});
    if (ok) say(d.name, d.words, 7);
  }
  // The steps for one drill and what Coach says about it. pick a drill by name, or give a function that names it
  const named = (label, f) => Object.assign(f, {label}); // steps written as functions need their label on the outside, so other steps can jump to them
  // who: the coach who talks about it. at: the field it is on
  const drill = (key, next = 'Next', more = [], who = 'coach', field = 'field') => { const at = `drill-${typeof key === 'string' ? key : 'any'}`, name = l => typeof key === 'string' ? key : key(l); return [
    named(at, l => name(l) === 'shuttle' ? {cones: field === 'field' ? DRILLS.shuttle.cones : DRILLS.shuttle.cones.map(([x, y]) => [x, -y]) /* the other stadiums have seats where the high school has a sideline */, at: field, best: DRILLS.shuttle.best, text: 'Run the cones on the field', result: (stars, secs) => graded('shuttle', stars, `${secs.toFixed(1)} seconds`)} : {drill: name(l), at: field}),
    l => { const r = l.flags.graded, c = career(); return {talk: [[who, `${r.words}. ${['That will not do. Again.', 'It is a start. I have seen better, and I have seen worse.', 'That is what I am talking about. Clean.', 'Do that on a Friday and people will learn your name.'][r.stars]}`], ['note', `Quarterback rating ${Math.floor(c.rating)}${r.up > 0 ? `, up ${r.up}` : ''}.`], ['pick', {t: next, if: r.stars > 0}, ...more, {t: 'Run it again', go: at, note: `Uses energy. You have ${Math.round(l.stats.energy)}`}]]}; }]; };
  const chooser = (words, more = [], who = 'coach', skip = []) => named('choose', l => ({talk: [[who, words], ['pick', ...Object.entries(DRILLS).filter(([k, d]) => (!d.level || l.grad) && !skip.includes(k)).map(([k, d]) => ({t: d.name, note: `${d.info}. Best: ${show(career().best[k] || 0)}`, run: () => { l.flags.drill = k; }})), ...more]]}));

  // {game: {id, foe: [name, shirt, pants, helmet], us: your team, edge, help, quarter, start, last, loud}, at: 'field', text}: a game. The result is in flags.result. gridiron.js explains start, last and loud. With last it can end in a tie
  step('game', {
    goal: s => goalAt(placeOf(s.at)), start(s) { s.text ||= `Get to ${placeOf(s.at).name} for the game`; },
    action: (s, done) => { const p = placeOf(s.at), f = football?.field(); return !f || f.key !== p.field || !football.canPlay() ? null : {label: 'Start the game', run: () => { if (!ready(8)) return; const {game: o} = s, foe = o.foe, us = o.us || football.TEAMS.hornets; football.stage({teams: [us, foe], opt: {quarter: o.quarter || 720, edge: o.edge, help: o.help, burn: .6, aim: aim(), start: o.start, last: o.last, loud: o.loud}, done: r => { if (!r.over) return s.lose('You left the game before it was over'); if (r.score[0] === r.score[1] && !(o.last < 4)) { r.overtime = true; r.won = Math.random() < .5; r.score[r.won ? 0 : 1] += 3; } /* no ties: a field goal in overtime settles it */ L().flags.result = {...r, id: o.id, foe: foe[0]}; done(); }}); }}; }});
  const COUNT = ['tries', 'caught', 'yards', 'scores', 'picks', 'sacks', 'ran', 'dashes'];
  function tally() { // write the game down in this season
    const c = career(), r = L().flags.result, t = r.stats, q = c.season; for (const k of COUNT) q[k] += t[k] || 0; if (r.score[0] !== r.score[1]) q[r.won ? 'won' : 'lost']++; /* half a game can end even */ c.games.push({id: r.id, foe: r.foe, won: r.won, score: r.score, yards: t.yards, scores: t.scores, picks: t.picks}); return r;
  }
  function newSeason(name) { const c = career(); if (c.name === name) return; if (c.season.won + c.season.lost) c.past.push({name: c.name, season: c.season}); c.season = ZERO(); c.games = []; c.name = name; }
  const sum = (from = () => true) => { const c = career(), out = ZERO(); for (const p of [...c.past, {name: c.name, season: c.season}]) if (from(p.name)) for (const k in out) out[k] += p.season[k]; return out; }; // every season together, or the ones you ask for
  function record(weight = 1) { // a high school game counts. Colleges look at the numbers as well as the score
    const r = tally(), t = r.stats;
    const plus = Math.max(1, (r.won ? 8 : 3) + t.yards / 25 + (t.scores + t.dashes) * 3 - t.picks * 2.5) * weight; want(plus); rate((r.won ? 1.2 : .6) + t.scores * .4); gain({energy: -GAME, reputation: (r.won ? 5 : 2) * weight, happiness: r.won ? 6 : -4, discipline: 1, coach: r.won ? 4 : 1}); return Math.round(plus);
  }
  const stat = t => `${t.caught} of ${t.tries} for ${t.yards} yards, ${t.scores} touchdown ${t.scores === 1 ? 'pass' : 'passes'}, ${t.picks} ${t.picks === 1 ? 'interception' : 'interceptions'}`, percent = t => t.tries ? Math.round(t.caught / t.tries * 100) : 0;

  // ---------- What the phone shows ----------
  const UT = {rating: 80, interest: 62};
  story.careerCards.push(l => { if (l.path !== 'athlete' || !l.career) return ''; const c = l.career, q = c.season; return `<div class="card"><b>Quarterback</b>${line('Rating', Math.floor(c.rating))}${bar(c.rating, '#c1502e')}${l.grad ? '' : `${line('College interest', Math.floor(c.interest))}${bar(c.interest, '#1f9d55')}<p>The University of Texas wants a rating of ${UT.rating} and interest of ${UT.interest}. Texas State wants you either way.</p>`}</div>${c.games.length ? `<div class="card"><b>${c.name || 'Senior season'}, ${q.won} and ${q.lost}</b>${line('Passing yards', q.yards)}${line('Touchdown passes', q.scores)}${line('Rushing touchdowns', q.dashes)}${line('Interceptions', q.picks)}${line('Completions', `${percent(q)}%`)}${c.games.map(g => line(`${g.won ? 'Beat' : 'Lost to'} the ${g.foe}`, g.score.join(' to '))).join('')}</div>` : ''}${c.past?.length ? `<div class="card"><b>Seasons before</b>${c.past.map(p => line(p.name, `${p.season.won} and ${p.season.lost}, ${p.season.yards} yards`)).join('')}</div>` : ''}`; });
  story.statCards.push(l => l.career ? `<div class="card"><b>Football</b>${line('Quarterback rating', Math.floor(l.career.rating))}${line('Practice sessions', l.career.sessions)}${Object.entries(DRILLS).filter(([, d]) => !d.level || l.grad).map(([k, d]) => line(d.name, show(l.career.best[k] || 0))).join('')}</div>` : '');
  story.football = {named, career, DRILLS, drill, chooser, record, tally, newSeason, sum, stat, percent, rate, want, show, UT, qualifies: () => career().rating >= UT.rating && career().interest >= UT.interest};
}

'use strict';
// Going pro in free roam and multiplayer: football, basketball or track, or all three. A tryout earns offers, an offer becomes a contract,
// and a contract is a season of real games: at the domes (football.js), the arenas (hoops.js) and the tracks (campus.js, athletics.js).
// With friends online everyone sees each other's team, record and rating, and can challenge each other. Story mode has a road of its own, in life/athlete*.js
// Everything about a career lives in save.pro. The agent in the Performance Center and the Pro Sports app on the phone open the same menu
pro = (() => {
  const on = () => save.mode !== 'life', cash = n => '$' + Math.round(n).toLocaleString('en-US'), lines = (...q) => q.filter(Boolean).join('. ') + '.', one = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`, shuffle = a => a.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]), draw = v => Math.round(v / 50) * 50, by = (list, id) => list.find(t => t.id === id);

  // ---------- The leagues. str: how good a team is, from 0 to 1. A team without a building plays its home games at yours ----------
  const T = football.TEAMS, dome = i => ({key: 'sight' + i, mark: LANDMARKS[i], name: LANDMARKS[i].name});
  const FB = [{id: 'stars', city: 'Dallas', look: T.stars, str: .7, at: dome(29)}, {id: 'drillers', city: 'Houston', look: T.drillers, str: .6, at: dome(32)}, {id: 'stallions', city: 'San Antonio', look: T.stallions, str: .5, at: dome(2)}, {id: 'miners', city: 'El Paso', look: ['Miners', '#4a4a50', '#e9d28a', '#e9d28a'], str: .25}, {id: 'gulls', city: 'Corpus Christi', look: ['Gulls', '#2f8fa8', '#f4f1ea', '#f4f1ea'], str: .35}, {id: 'bandits', city: 'Laredo', look: ['Bandits', '#3a1d4a', '#c9d1d8', '#17161a'], str: .45}, {id: 'wolves', city: 'Tyler', look: ['Timberwolves', '#2f5a3a', '#e9e4d6', '#c9d1d8'], str: .55}, {id: 'outlaws', city: 'Austin', look: ['Outlaws', '#bf5700', '#f4f1ea', '#23252b'], str: .8}];
  const EXTRA = [{id: 'dusters', city: 'Amarillo', look: ['Dusters', '#a8641c', '#f4e3b8'], str: .3}, {id: 'twisters', city: 'Lubbock', look: ['Twisters', '#4a3a8a', '#d5dade'], str: .4}, {id: 'scorpions', city: 'El Paso', look: ['Scorpions', '#1c1b20', '#e2b13c'], str: .5}, {id: 'tides', city: 'Galveston', look: ['Tides', '#1f7a72', '#f4f1ea'], str: .55}, {id: 'pilots', city: 'Midland', look: ['Pilots', '#23405c', '#e08a1e'], str: .35}];
  let bb = null; const court = () => typeof hoops !== 'undefined' && hoops?.stage ? hoops : null, BB = () => bb ||= [...(court()?.courts || []).map((c, i) => ({id: c.team[0].toLowerCase(), city: c.city, look: c.team, str: [.6, .7, .8, .45, .3][i % 5], at: {key: c.key, mark: c.mark, name: c.name}})), ...EXTRA].slice(0, 8);
  const CLUBS = [{id: 'bluebonnet', city: 'Bluebonnet', look: ['Running Club', '#3f55c9', '#ffffff'], str: .5}, {id: 'redriver', city: 'Red River', look: ['Athletics', '#b3202c', '#f4f1ea'], str: .7}, {id: 'mesa', city: 'Mesa', look: ['Track Team', '#d9572b', '#23252b'], str: .4}, {id: 'gulf', city: 'Gulf Coast', look: ['Flyers', '#1f7a72', '#f4f1ea'], str: .6}];
  const RIVALS = [['Marcus Bell', .95, '#c23b3b'], ['Tavo Rios', .85, '#2f6bc9'], ['Andre Pike', .72, '#e2b13c'], ['Lalo Cruz', .6, '#3f8f52'], ['Dee Salinas', .5, '#7a3aa8'], ['Eli Grant', .38, '#f4f1ea'], ['Bo Tran', .25, '#2b9c9a']];
  const EVENTS = {sprint: ['Sprints', '100 m and 400 m', ['run100', 'run400']], distance: ['Distance', '800 m and 400 m', ['run800', 'run400']], hurdles: ['Hurdles', '110 m hurdles and 100 m', ['run110', 'run100']], field: ['Field events', 'Long jump and shot put', ['jump', 'shot']]};
  const TOPS = {run100: [172, 210, 7], run400: [150, 198, 8], run800: [144, 190, 8], run110: [116, 141, 5], jump: [17, 26.5, 1.2], shot: [36, 62, 3]}; // the slowest and the best rival, and how much a day can change them
  const SPORT = {
    football: {name: 'Football', role: 'Quarterback', color: '#8f1f2a', games: 8, word: 'game', league: () => FB, goal: ['Two touchdowns in a game', r => r.stats.scores + r.stats.dashes >= 2]},
    hoops: {name: 'Basketball', role: 'Guard', color: '#e07b2a', games: 8, word: 'game', league: BB, goal: ['Fifteen points in a game', r => r.stats.pts >= 15]},
    track: {name: 'Track and field', role: 'Track star', color: '#24508c', games: 6, word: 'meet', league: () => CLUBS, goal: ['A medal at a meet', r => r.place < 4]}}, KEYS = Object.keys(SPORT);
  const book = () => (save.pro ||= {last: '', feed: 0, news: null, duels: [0, 0]}), card = k => (book()[k] ||= {r: 0, deal: null, s: null, offers: [], trained: 0, tot: {games: 0, wins: 0, titles: 0, mvp: 0, earned: 0, seasons: 0}}), teamOf = k => card(k).deal && (by(SPORT[k].league(), card(k).deal.team) || SPORT[k].league()[0]), full = t => `${t.city} ${t.look[0]}`;
  const grow = (k, n) => { const c = card(k), was = c.r; c.r = clamp(c.r + n * clamp((100 - c.r) / 35, .1, 1), 40, 99); return Math.round((c.r - was) * 10) / 10; }, pay = (k, n, why) => { if (n <= 0) return; save.cash += Math.round(n); card(k).tot.earned += Math.round(n); if (why) say(why, `${cash(n)} is yours.`, 4); };
  const tap = k => 34 + (card(k).r - 55) * .1;

  // ---------- Getting there: straight to the building or the track, wherever you are ----------
  let wait = null, later = null; const soon = (secs, run) => { later = {at: performance.now() + secs * 1000, run}; };
  const why = () => atlas.why() || (campus.busy() || boss?.busy() || towns?.running() || street?.busy() || runover?.busy() || torta?.talking() || compete?.busy() || me.boat || me.swim ? 'Finish what you are doing first.' : '');
  function free() { const no = why(); if (no) say('Not right now', no, 4); return !no; }
  function onFoot() { if (me.foot) return true; me.vx = me.vy = 0; footKey(); street?.reset(); return me.foot; }
  function visit(v, ready, run) { // v: {key, mark, name}, a room. run starts it as soon as ready() says so
    if (!free()) return false; versus?.unwatch(); closeMenu(); phone?.close(); if (inside?.kind !== v.key) { if (inside) leaveRoom(); if (!onFoot()) return false; atlas.go({name: v.name, x: v.mark.x, y: v.mark.y, at: v.mark}); enter(v.mark, v.key, v.name); } if (cozy?.busy()) cozy.clear(); me.gun = false; wait = {key: v.key, ready, run, until: clock + 12}; return true;
  }
  function travel(f, run) { // to any football field or arena, for versus.js. f: an entry of football.fields
    const ready = () => football.field() === f && football.canPlay(!!f.court), mark = f.hall && LANDMARKS[+f.key.slice(5)]; if (mark) return visit({key: f.key, mark, name: f.name}, ready, run); if (!free()) return false; versus?.unwatch(); closeMenu(); phone?.close(); if (inside) leaveRoom(); if (!onFoot()) return false; const at = {x: f.x - 90, y: f.y + 150}; if (football.field() !== f) atlas.go({name: f.name, ...at, foot: at}); if (cozy?.busy()) cozy.clear(); me.gun = false; wait = {key: null, ready, run, until: clock + 12}; return true;
  }
  function field(key, o) { // a track or a throwing ring. key: run100, jump and so on
    if (!free()) return false; closeMenu(); phone?.close(); if (inside) leaveRoom(); if (!onFoot()) return false; const run = key.startsWith('run'), pro1 = o.at === 'pro' || key === 'run110' || key === 'jump', q = [...campus.spots, ...campus.proSpots].find(q => q.name === (key === 'jump' ? 'Long jump' : key === 'shot' ? 'Shot put' : pro1 ? 'Pro track' : 'Track'));
    if (dist(me, q) > 1200) atlas.go({name: q.name, x: q.x, y: q.y, foot: {x: q.x, y: q.y}}); campus.begin(run ? 'run' : key, {key: run ? key : undefined, ...o}); return !!campus.state();
  }
  const COURT = () => ({key: 'procourt', mark: athletics.doors[0], name: 'Practice court'}), shoot = pro => visit(COURT(), () => !campus.busy(), () => { campus.begin('hoops', {pro}); return !!campus.state(); });
  let timed = null; // a drill against the clock: it ends when time is up, also while you are still picking a play
  const aimOf = r => clamp(2.05 - r / 62, .5, 1.25);
  function throws(v, d, title, done, line) { // a throwing drill on an empty field. d: {secs or tries, defense, plays, spot}
    let tries = 0, good = 0, began = clock; const left = () => d.secs ? Math.max(0, d.secs - (clock - began)) : d.tries - tries, over = () => left() <= 0;
    return visit(v, () => football.field()?.key === v.key && football.canPlay(), () => { began = clock; timed = d.secs ? over : null; return football.stage({title: () => `${title}: ${one(good, 'catch', 'catches')}`, text: () => (line?.() || '') + (over() ? 'Done' : d.secs ? `${Math.ceil(left())} seconds left` : `Throw ${Math.min(tries + 1, d.tries)} of ${d.tries}`), opt: {aim: aimOf(card('football').r || 58), help: 1.05, edge: .95, drill: {spot: d.spot || 0, defense: d.defense, plays: d.plays, over, log: p => { tries++; if (p.caught) { good++; d.hit?.(good); } }}}, done: r => { timed = null; done(good, r.over || over()); }}); });
  }

  // ---------- Tryouts ----------
  const OPEN = {defense: 'none', plays: ['curls', 'outs', 'cross'], tries: 6}, TRY = {
    football: ['Six throws at the Alamodome with scouts in the seats', () => throws(FB[2].at, OPEN, 'Football tryout', (n, over) => over ? scouted('football', 47 + n * 4, `${n} of 6 caught`) : say('Tryout cut short', 'Come back whenever you are ready.', 4))],
    hoops: ['45 seconds of shooting at the Performance Center', () => shoot({field: [], done: r => { scouted('hoops', 46 + Math.min(26, r.v * .9), `${r.v} points in 45 seconds`); return ''; }})],
    track: ['A 100 m dash at the Lone Star track', () => field('run100', {at: 'pro', pro: {field: [], done: r => { scouted('track', 47 + clamp((15.5 - r.v) * 7, 0, 26), `100 meters in ${r.v.toFixed(2)} seconds`); return ''; }}})]};
  function scouted(k, r, text) { // what the scouts thought of it
    const c = card(k), had = c.r; c.r = Math.round(Math.max(c.r, r)); if (c.r < 52) return soon(3, () => say('The scouts went home', `${text}. They want a little more. Practice and try again.`, 6)); if (!c.deal) offers(k);
    soon(3.4, () => { chime([523, 659, 784, 1047]); say(`Rated ${c.r}${had ? '' : ', and you have offers!'}`, `${text}. Your agent is ready to talk.`, 6); soon(2.5, () => { if (!busy()) sport(k); }); });
  }

  // ---------- Offers and contracts ----------
  const worth = (k, r = card(k).r) => (k === 'track' ? 750 : 900) * Math.pow(1.045, r - 55);
  function offers(k) {
    const c = card(k), all = k === 'track' ? CLUBS : SPORT[k].league().filter(t => t.at), n = c.r > 78 ? 3 : c.r > 58 ? 3 : 2; c.offers = shuffle(all).slice(0, n).map((t, i) => { const base = worth(k) * (.85 + Math.random() * .4) * (1.12 - t.str * .2); return {team: t.id, pay: draw(base), bonus: draw(base * (1.2 + Math.random() * 2)), years: 1 + (i + c.tot.seasons) % 3, goal: draw(base * .4), asked: 0}; });
  }
  function haggle(k, i) { // asking for more can work, and it can cost you the offer
    const c = card(k), o = c.offers[i], luck = Math.random(); o.asked++; if (luck < .5) { o.pay = draw(o.pay * 1.15 + 25); o.bonus = draw(o.bonus * 1.2 + 25); chime([523, 659]); say('They said yes', `${cash(o.pay)} a ${SPORT[k].word} now.`, 4); } else if (luck < .82) say('They held firm', 'That is their last word, but the offer stands.', 4); else { const t = by(SPORT[k].league(), o.team); c.offers.splice(i, 1); chime([330, 262]); say('They walked away', `${full(t)} signed somebody else.`, 5); if (!c.offers.length) { offers(k); c.offers.length = 1; } }
  }
  function sign(k, i) {
    const c = card(k), o = c.offers[i], t = by(SPORT[k].league(), o.team); c.deal = {team: o.team, pay: o.pay, goal: o.goal, years: o.years, left: o.years, ev: c.ev || 'sprint'}; c.offers = []; save.cash += o.bonus; c.tot.earned += o.bonus; book().last = k; season(k); chime([392, 523, 659, 784, 1047]); tell(k, 2, 0, 0); closeMenu();
    say(`Welcome to ${k === 'track' ? full(t) : `the ${full(t)}`}!`, `Your signing bonus is ${cash(o.bonus)}. ${k === 'track' ? 'Your first meet' : 'Your first game'} is on the schedule.`, 7); soon(2, () => { if (!busy()) sport(k); });
  }
  function season(k) {
    const c = card(k), L = SPORT[k].league(), others = shuffle(L.filter(t => t.id !== c.deal.team)); c.s = {n: c.tot.seasons + 1, g: 0, w: 0, l: 0, sum: {}, golds: 0, table: Object.fromEntries((k === 'track' ? ['me', ...RIVALS.map(r => r[0])] : L.map(t => t.id)).map(id => [id, k === 'track' ? 0 : [0, 0]])), slate: k === 'track' ? [] : [...others.slice(0, 7), others[0]].map(t => t.id), stage: ''}; c.trained = 0;
  }
  const rows = k => { const c = card(k), s = c.s; return k === 'track' ? Object.entries(s.table).sort((a, b) => b[1] - a[1]).map(([id, v]) => ({id, name: id === 'me' ? 'You' : id, text: one(v, 'point'), me: id === 'me'})) : Object.entries(s.table).sort((a, b) => b[1][0] - a[1][0] || a[1][1] - b[1][1] || (a[0] === c.deal.team ? -1 : b[0] === c.deal.team ? 1 : 0)).map(([id, [w, l]]) => ({id, name: full(by(SPORT[k].league(), id)), text: `${w}-${l}`, me: id === c.deal.team})); };
  const place = k => rows(k).findIndex(r => r.me) + 1, NTH = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');

  // ---------- The next game: who, where, and what it looks like ----------
  const TWISTS = [['Full game', {quarter: 420}], ['Second half', {quarter: 540, start: {quarter: 3, clock: 480, score: [10, 13]}}], ['Fourth quarter', {quarter: 600, start: {quarter: 4, clock: 420, score: [17, 17], spot: 30}}], ['Shootout', {quarter: 540, start: {quarter: 3, clock: 420, score: [28, 28], spot: 30}}]], MEETS = ['Hill Country Open', 'River City Relays', 'Alamo Invitational', 'Gulf Coast Classic', 'Lone Star Games', 'Texas Championships'];
  function next(k) {
    const c = card(k), s = c.s; if (!s) return null; const mine = teamOf(k);
    if (k === 'track') { const ev = EVENTS[c.deal.ev][2], key = s.g === 5 ? ev[0] : ev[s.g % 2]; return {key, name: MEETS[s.g], title: `Meet ${s.g + 1} of 6: ${MEETS[s.g]}`, info: `${campus.title(key)} at ${key === 'shot' || !(key === 'run110' || key === 'jump') && s.g % 2 === 1 ? 'East Central High School' : 'the Lone Star track'}${s.g === 5 ? '. Double points' : ''}`, at: key === 'shot' || s.g % 2 === 1 ? '' : 'pro'}; }
    const id = s.stage ? s.foe : s.slate[s.g], foe = by(SPORT[k].league(), id), away = !s.stage ? s.g % 2 === 1 && !!foe.at : s.stage === 'final' && !!foe.at && foe.str > .55, venue = (away ? foe.at : mine.at) || foe.at || dome(2), tw = k === 'football' ? s.stage ? TWISTS[0] : TWISTS[(s.g + s.n) % 4] : null;
    return {foe, venue, away, tw, title: `${s.stage === 'final' ? 'Championship' : s.stage === 'semi' ? 'Semifinal' : `Game ${s.g + 1} of ${SPORT[k].games}`}: ${away ? 'at' : 'against'} the ${full(foe)}`, info: `${venue.name}${tw ? `. ${tw[0]}` : ''}`};
  }
  const strong = (k, foe) => clamp(foe.str + (card(k).s.n - 1) * .07 + (card(k).s.stage ? .12 : 0), 0, 1.3);
  // A friend who is signed to the team you play next can play that game against you, if you both ready up. versus.js does the rest
  const rival = (k, id) => net?.on() ? net.all().find(m => m.pro?.at[k] === id && versus?.free(m)) : null, meets = (k, q) => { const m = k !== 'track' && rival(k, q.foe.id); return m ? `. ${m.name} plays for them, and you two can meet in this one` : ''; };
  const season2 = k => { const c = card(k), t = teamOf(k); return t ? {team: t.id, r: c.r, aim: aimOf(c.r)} : null; };
  function guest(k, id, r) { // the other side of a friend's season game. It counts for you too when they are next on your own schedule
    const c = card(k), q = c.deal && next(k); if (!q) return; if (q.foe.id === id) return played(k, q, r); if (!r.over) return; const n = c.deal.pay * (r.won ? 1 : .6), up = grow(k, r.won ? .8 : .4); pay(k, n); soon(3, () => say(r.won ? 'You won!' : 'They got this one', `Paid ${cash(n)}. ${up ? `Rating ${Math.floor(c.r)}, up ${up}. ` : ''}Your own schedule has not changed.`, 6));
  }
  function play(k, alone) {
    const c = card(k), q = next(k); if (!q) return; const pal = !alone && k !== 'track' && rival(k, q.foe.id);
    if (pal) return void setTimeout(() => openMenu(q.title, `${pal.name} is signed to the ${full(q.foe)}.`, [{disc: '#7dffa8', name: `Play against ${pal.name}`, info: 'The whole game, once you are both ready. It counts for your season', button: 'Invite', run: () => { closeMenu(); versus.season(k, pal, {q, done: r => played(k, q, r)}); }}, {disc: q.foe.look[1], name: 'Play against the computer', info: q.info, button: 'Play', run: () => play(k, true)}, back(k)])); book().last = k; if (k === 'track') return meet(q); const mine = teamOf(k), edge = .93 + strong(k, q.foe) * .11, done = r => played(k, q, r);
    if (k === 'football') return visit(q.venue, () => football.field()?.key === q.venue.key && football.canPlay(), () => football.stage({teams: [mine.look, q.foe.look], opt: {...q.tw[1], edge, help: 1.05 + c.r * .0004, burn: .6, aim: aimOf(c.r), loud: q.away}, done}));
    const H = court(); if (!H) return say('The arenas are closed', 'Basketball season opens soon.', 4); return visit(q.venue, () => football.field()?.key === q.venue.key && H.canPlay(), () => H.stage({teams: [mine.look, q.foe.look], opt: {edge, skill: c.r, pos: 0}, title: () => q.title, done}));
  }
  function played(k, q, r) {
    const c = card(k), s = c.s; if (!s) return; const [a, b] = r.score, st = r.stats || {}; let won = a > b, extra = ''; if (!r.over && !r.forfeit && !a && !b) return say('You left before it started', 'The game is still on your schedule.', 5); if (r.forfeit) { won = r.won; extra = won ? 'They left, so the win is yours' : 'You left early, so it goes down as a loss'; } else if (!r.over) { won = false; extra = 'You left early, so it goes down as a loss'; } else if (a === b) { won = Math.random() < .5; extra = won ? 'Your team won it in overtime' : 'You lost it in overtime'; }
    const me1 = c.deal.team, W = (id, w) => { (s.table[id] ||= [0, 0])[w ? 0 : 1]++; }; for (const [n, v] of Object.entries(st)) if (Number.isFinite(v)) s.sum[n] = (s.sum[n] || 0) + v; c.tot.games++; if (won) c.tot.wins++; c.trained = 0; const best = r.over && SPORT[k].goal[1](r), up = r.over ? grow(k, (won ? 1.1 : .5) + (best ? .6 : 0)) : 0, paid = r.over ? c.deal.pay * (won ? 1.5 : 1) + (best ? c.deal.goal : 0) + ad(c) : 0; pay(k, paid);
    if (!s.stage) { s.g++; won ? s.w++ : s.l++; W(me1, won); W(q.foe.id, !won); const rest = shuffle(SPORT[k].league().filter(t => t.id !== me1 && t.id !== q.foe.id)); for (let i = 0; i + 1 < rest.length; i += 2) { const p = .5 + (rest[i].str - rest[i + 1].str) * .6, w = Math.random() < p; W(rest[i].id, w); W(rest[i + 1].id, !w); } }
    tell(k, won ? 1 : 0, a, b); const line = k === 'football' ? `${st.yards || 0} yards, ${one((st.scores || 0) + (st.dashes || 0), 'touchdown')}` : `${st.pts || 0} points, ${st.reb || 0} rebounds, ${st.ast || 0} assists`; const news = advance(k, won); soon(r.over ? 3 : .5, () => result(k, `${won ? 'You won' : 'You lost'}, ${a} to ${b}`, [extra, line, paid ? `Paid ${cash(paid)}${best ? `, with the ${cash(c.deal.goal)} bonus` : ''}` : '', up ? `Rating ${Math.floor(c.r)}, up ${up}` : ''], news));
  }
  const ad = c => { if (!c.ad) return 0; const n = c.ad.pay; if (--c.ad.left <= 0) c.ad = null; return n; };
  function advance(k, won) { // what comes next: another week, the playoffs, or the end of the season
    const c = card(k), s = c.s; if (!s.stage && s.g < SPORT[k].games) return ''; const L = SPORT[k].league();
    if (!s.stage) { const top = rows(k).slice(0, 4), at = top.findIndex(r => r.me); if (at < 0) return close(k, `The season is over. You finished ${NTH(place(k))} and missed the playoffs`); s.stage = 'semi'; s.foe = top[3 - at].id; const other = top.filter((r, i) => i !== at && i !== 3 - at).map(r => by(L, r.id)); s.last = other[Math.random() < .5 + (other[0].str - other[1].str) * .6 ? 0 : 1].id; return `You made the playoffs! The ${full(by(L, s.foe))} are first`; }
    if (!won) return close(k, s.stage === 'final' ? 'You lost the championship game. Second best in Texas' : 'Your playoff run ends in the semifinal'); if (s.stage === 'semi') { s.stage = 'final'; s.foe = s.last; return `One more win for the title! The ${full(by(L, s.foe))} are waiting`; } return close(k, 'CHAMPIONS!', true);
  }
  function close(k, text, title1) { // the end of a season: trophies, bonuses and maybe a new contract
    const c = card(k), s = c.s, d = c.deal; let bonus = 0; const out = [text]; if (title1) { c.tot.titles++; bonus += d.pay * 6; } const mvp = k === 'football' ? s.w >= 6 && (s.sum.scores || 0) + (s.sum.dashes || 0) >= 14 : k === 'hoops' ? s.w >= 6 && (s.sum.pts || 0) >= 130 : s.golds >= 4; if (mvp) { c.tot.mvp++; bonus += d.pay * 4; out.push(k === 'track' ? 'You are the athlete of the year' : 'You are the most valuable player'); }
    if (bonus) { pay(k, bonus); out.push(`Season bonuses: ${cash(bonus)}`); } c.tot.seasons++; if (title1) tell(k, 3, 0, 0); if (--d.left <= 0) { c.deal = null; c.s = null; offers(k); out.push('Your contract is up, and new offers are in'); } else { season(k); out.push(`${one(d.left, 'season')} left on your contract`); } if (title1 || mvp) chime([523, 659, 784, 1047, 1319]); return out.join('. ');
  }
  // Track: rivals who get better every year, and points for every place
  function meet(q) {
    const c = card('track'), s = c.s, [lo, hi, day] = TOPS[q.key], run = q.key.startsWith('run'), lift = Math.min(.22, (s.n - 1) * .05 + s.g * .012), cast = [...shuffle(RIVALS.slice(0, 4)).slice(0, 2), ...shuffle(RIVALS.slice(3)).slice(0, 2)].filter((r, i, a) => a.findIndex(o => o[0] === r[0]) === i); while (cast.length < 4) cast.push(RIVALS.find(r => !cast.includes(r)));
    const level = str => lo + (hi - lo) * (str * .85 + lift) + (Math.random() - .5) * day, field1 = cast.map(([name, str, shirt]) => run ? {name, shirt, top: level(str)} : {name, shirt, mark: level(str)}); let told = null;
    field(q.key, {at: q.at, tap: tap('track'), pro: {field: field1, done: r => { told = scored(q, r); return ''; }, after: () => { if (told) result('track', ...told); }, left: () => { told = scored(q, {place: 5, v: 0, rank: null}); soon(.5, () => result('track', ...told)); }}});
  }
  function scored(q, r) {
    const c = card('track'), s = c.s, d = c.deal, at = clamp(r.place, 1, 5), PTS = [10, 8, 6, 5, 4], k2 = s.g === 5 ? 2 : 1, left = !r.rank, best = r.place < 4 && !left, prize = left ? 0 : d.pay * [1.5, .8, .4, 0, 0][at - 1]; const seen = new Set(); if (r.rank) r.rank.forEach((p, i) => { if (p.p !== me && s.table[p.name] !== undefined) { s.table[p.name] += PTS[i] * k2; seen.add(p.name); } });
    s.table.me += left ? 0 : PTS[at - 1] * k2; for (const [name, str] of RIVALS) if (!seen.has(name)) s.table[name] += Math.round((2 + str * 6 * Math.random()) * k2); s.g++; if (at === 1 && !left) { s.w++; s.golds++; c.tot.wins++; } else s.l++; c.tot.games++; c.trained = 0; const paid = left ? 0 : d.pay + prize + (best ? d.goal : 0) + ad(c), up = left ? 0 : grow('track', at === 1 ? 1.6 : at < 4 ? 1 : .5); pay('track', paid); tell('track', at === 1 && !left ? 1 : 0, at, 0); let news = '';
    if (s.g >= 6) { const p = place('track'); news = close('track', p === 1 ? 'You won the season! Texas champion' : `The season is over. You finished ${NTH(p)} in Texas`, p === 1); }
    return [left ? 'You left the meet' : `${NTH(at)} place, ${campus.title(q.key)}`, [left ? 'No points and no pay this time' : campus.score(q.key, r.v), left ? '' : `${one(PTS[at - 1] * k2, 'point')} for the season`, paid ? `Paid ${cash(paid)}${prize ? ', with prize money' : ''}` : '', up ? `Rating ${Math.floor(c.r)}, up ${up}` : ''], news];
  }

  // ---------- Practice: two sessions between games. It is the fastest way to a better rating ----------
  const DRILLS = {football: [['Accuracy', 'Six open throws', () => ({...OPEN}), 6], ['Pocket pressure', 'Six throws with everybody rushing you', () => ({defense: 'rush', plays: ['hitch', 'slants', 'curls'], tries: 6}), 5], ['Deep ball', 'Six long throws against coverage', () => ({defense: 'cover', plays: ['deep', 'corner', 'fake'], tries: 6}), 4]]};
  function trained(k, share, text) { const c = card(k); if (c.trained >= 2) return say('Good work', text, 4); c.trained++; const up = grow(k, .25 + clamp(share, 0, 1) * 1.15); soon(1.2, () => say(`Rating ${Math.floor(c.r)}${up > 0 ? `, up ${up}` : ''}`, `${text}. ${c.trained < 2 ? 'One more session counts before your next ' + SPORT[k].word : 'That is all the practice that counts before your next ' + SPORT[k].word}.`, 5)); }
  function drills(k) {
    const c = card(k), info = c.trained >= 2 ? 'You did two sessions already, so this one is just for fun' : `Counts toward your rating, ${2 - c.trained} left before the next ${SPORT[k].word}`, row = (name, words, run) => ({disc: SPORT[k].color, name, info: `${words}. ${info}`, button: 'Train', run});
    const list = k === 'football' ? DRILLS.football.map(([name, words, d, all]) => row(name, words, () => throws((teamOf(k) || FB[2]).at, d(), name, (n, over) => { if (over) trained(k, n / all, `${n} of 6 caught`); }))) : k === 'hoops' ? [row('Shooting', '45 seconds from anywhere on the court', () => shoot({field: [], done: r => { trained(k, r.v / 30, one(r.v, 'point')); return ''; }}))] : [...new Set(EVENTS[c.deal?.ev || c.ev || 'sprint'][2])].map(key => row(campus.title(key), `At ${key === 'shot' ? 'East Central' : 'the Lone Star track'}`, () => field(key, {at: 'pro', tap: tap(k), pro: {field: [], done: r => { trained(k, 1.15 - r.place * .15, campus.score(key, r.v)); return ''; }}})));
    openMenu(`${SPORT[k].name} practice`, 'Practice makes you better at the real thing.', [...list, back(k)]);
  }
  const train = () => { const k = KEYS.find(k => k === book().last && card(k).r) || KEYS.find(k => card(k).r); k ? drills(k) : hub(); };

  // ---------- Menus ----------
  const busy = () => !$('menu').hidden || campus.busy() || !!football.game() || !!court()?.on() || !!wait || title?.shown(), back = k => ({disc: '#54405c', name: 'Back', info: '', button: 'Back', run: () => setTimeout(() => k ? sport(k) : hub())}), open = f => () => setTimeout(f);
  function status(k) { const c = card(k), t = teamOf(k); return !c.r ? `${SPORT[k].role}. Earn a contract with a tryout` : !c.deal ? `Free agent, rated ${Math.floor(c.r)}. ${one(c.offers.length, 'offer')} waiting` : `${full(t)}, rated ${Math.floor(c.r)}. ${k === 'track' ? `${NTH(place(k))} in Texas after ${one(c.s.g, 'meet')}` : `${one(c.s.w, 'win')}, ${one(c.s.l, 'loss', 'losses')}`}`; }
  function hub() {
    if (!on()) return; const f = net?.on() ? net.all().filter(m => m.pro).length : 0; openMenu('Pro Sports', 'Try out, sign a contract and play a season. You can go pro in more than one sport.', [...KEYS.map(k => ({disc: SPORT[k].color, name: SPORT[k].name, info: status(k), button: card(k).r ? 'Open' : 'Start', run: open(() => sport(k))})),
      {disc: '#7dffa8', name: 'Friends league', info: net?.on() ? f ? `${one(f, 'friend')} here ${f === 1 ? 'is a pro' : 'are pros'}. See the board and challenge them` : 'See the board and challenge the people in your room' : 'Join multiplayer to see your friends’ careers and challenge them', button: 'Open', off: !net?.on(), run: open(league)}]);
  }
  function sport(k) {
    if (!on()) return; const c = card(k), S = SPORT[k], q = next(k), list = [];
    if (c.deal) { const d = c.deal, t = teamOf(k);
      list.push({disc: t.look[1], name: q.title, info: q.info + (meets(k, q) || '. You go straight there'), button: 'Play', run: () => play(k)}, {disc: '#3f8f52', name: 'Practice', info: c.trained < 2 ? `${one(2 - c.trained, 'session')} left that count before the next ${S.word}` : `Done until after your next ${S.word}`, button: 'Train', run: open(() => drills(k))}, {disc: '#c3cad0', name: k === 'track' ? 'Season points' : 'Standings', info: `You are ${NTH(place(k))}. ${k === 'track' ? 'The most points after six meets wins the season' : 'The top four make the playoffs'}`, button: 'See', run: open(() => table(k))},
        {disc: '#e2b13c', name: `Contract: ${cash(d.pay)} a ${S.word}`, info: lines(`50% more for a win${k === 'track' ? ', plus prize money' : ''}`, `${S.goal[0]} pays ${cash(d.goal)} more`, `${one(d.left, 'season')} left`, c.ad ? `${c.ad.name} adds ${cash(c.ad.pay)} for ${one(c.ad.left, 'more ' + S.word, 'more ' + S.word + 's')}` : ''), button: 'Career', run: open(() => career(k))});
    } else {
      if (k === 'track' && c.r) list.push(...Object.entries(EVENTS).map(([id, [name, words]]) => ({disc: S.color, name, info: words, button: (c.ev || 'sprint') === id ? 'Picked' : 'Pick', off: (c.ev || 'sprint') === id, run: () => { c.ev = id; setTimeout(() => sport(k)); }})));
      c.offers.forEach((o, i) => { const t = by(S.league(), o.team); if (!t) return; list.unshift({disc: t.look[1], name: full(t), info: lines(`${cash(o.pay)} a ${S.word}, ${cash(o.bonus)} to sign`, `${one(o.years, 'season')}`, `${S.goal[0]} pays ${cash(o.goal)} more`), button: 'Sign', run: () => sign(k, i), more: o.asked < 2 ? [{text: 'Ask for more', run: () => { haggle(k, i); setTimeout(() => sport(k)); }}] : undefined}); });
      list.push({disc: S.color, name: c.r ? 'Another tryout' : 'Tryout', info: TRY[k][0] + (c.r ? '. A better one raises your rating' : ''), button: 'Go', off: k === 'hoops' && !court() && c.r > 0, run: () => { TRY[k][1](); }});
    }
    openMenu(S.name, c.deal ? status(k) : c.r ? `Rated ${Math.floor(c.r)}. ${c.offers.length ? k === 'track' ? 'Pick your events, then sign with a club.' : 'Pick a team.' : 'No offers yet.'}` : 'Show the scouts what you can do, and the offers come in.', [...list, back()]);
  }
  const table = k => openMenu(k === 'track' ? 'Texas points' : 'Standings', `Season ${card(k).s.n}`, [...rows(k).map((r, i) => ({disc: k === 'track' ? r.me ? '#e2b13c' : RIVALS.find(q => q[0] === r.id)[2] : by(SPORT[k].league(), r.id).look[1], name: `${i + 1}. ${r.name}`, info: r.text + (r.me && k !== 'track' ? ', your team' : ''), button: 'OK', run: open(() => sport(k))}))]);
  function career(k) { const c = card(k), t = c.tot, s = c.s, row = (name, info) => ({disc: SPORT[k].color, name, info, button: 'OK', run: open(() => sport(k))}); openMenu(`${SPORT[k].name} career`, status(k), [row(`${one(t.titles, 'title')}, ${t.mvp} ${k === 'track' ? 'athlete of the year' : 'MVP'} ${t.mvp === 1 ? 'award' : 'awards'}`, `${one(t.seasons, 'season')} finished`), row(`${one(t.wins, 'win')} in ${one(t.games, SPORT[k].word)}`, `${cash(t.earned)} earned`), ...(s && k === 'football' ? [row('This season', `${s.sum.yards || 0} yards, ${(s.sum.scores || 0) + (s.sum.dashes || 0)} touchdowns, ${s.sum.picks || 0} interceptions`)] : s && k === 'hoops' ? [row('This season', `${s.sum.pts || 0} points, ${s.sum.reb || 0} rebounds, ${s.sum.ast || 0} assists`)] : []), back(k)]); }
  const BRANDS = ['Big Bend Soda', 'Lone Star Boots', 'Vega Tacos', 'Pecan Street Coffee', 'Armadillo Gym'];
  function result(k, title1, facts, news) {
    if (title?.shown()) return; phone?.close(); const c = card(k), S = SPORT[k], list = []; if (c.deal && !c.ad && c.tot.wins && Math.random() < .3 && title1.match(/won|1st/)) { const o = {name: pick(BRANDS), pay: draw(c.deal.pay * .3), left: 5}; list.push({disc: '#e2b13c', name: `${o.name} wants you`, info: `${cash(o.pay)} on top of every ${S.word}, for the next five`, button: 'Sign', off: false, run: () => { if (!c.ad) { c.ad = o; chime([659, 784, 1047]); } setTimeout(() => sport(k)); }}); }
    list.push({disc: S.color, name: c.deal ? next(k).title : 'Contract talks', info: c.deal ? next(k).info : 'See who wants you', button: c.deal ? 'Play' : 'Open', run: () => c.deal ? play(k) : setTimeout(() => sport(k))}, {disc: '#54405c', name: 'Later', info: 'Your agent and the Pro Sports app on your phone keep your schedule', button: 'Close', run: closeMenu}); openMenu(title1, lines(...facts, news), list);
  }

  // ---------- Friends: what you send, and what arrives. All of it is checked before use ----------
  const {num, tint} = net, word = (v, n) => typeof v === 'string' ? v.replace(/[^\p{L}\p{N} .'’&-]/gu, '').slice(0, n) : ''; let seq = 0, news = null;
  function tell(k, how, a, b) { const t = teamOf(k); if (!t) return; news = [++seq, KEYS.indexOf(k), how, a, b, full(t).slice(0, 34)]; net.hurry(); } // how: 0 lost, 1 won, 2 signed, 3 won the title
  function write() {
    if (!on() || !save.pro) return D ? {d: duelRow()} : undefined; const k = KEYS.find(k => k === book().last && card(k).deal) || KEYS.find(k => save.pro[k]?.deal), o = {}; if (k) { const c = card(k), t = teamOf(k); o.c = [KEYS.indexOf(k), full(t).slice(0, 34), t.look[1], Math.floor(c.r), c.s.w, c.s.l, KEYS.reduce((n, q) => n + (save.pro[q]?.tot.titles || 0), 0), save.pro.football?.deal?.team || '', save.pro.hoops?.deal?.team || '']; } if (news) o.n = news; if (D) o.d = duelRow(); return o.c || o.n || o.d ? o : undefined;
  }
  function read(m, v) {
    v = v && typeof v === 'object' ? v : {}; const c = Array.isArray(v.c) ? v.c : null, n = Array.isArray(v.n) ? v.n : null, d = Array.isArray(v.d) ? v.d : null, k = c && KEYS[c[0]];
    m.pro = k ? {k, team: word(c[1], 34), color: tint(c[2], '#54405c'), r: Math.floor(num(c[3], 40, 99, 50)), w: Math.floor(num(c[4], 0, 99)), l: Math.floor(num(c[5], 0, 99)), titles: Math.floor(num(c[6], 0, 999)), at: {football: word(c[7], 20), hoops: word(c[8], 20)}} : null;
    if (n && KEYS[n[1]]) { const id = num(n[0], 0, 1e9), was = m.proNews; m.proNews = id; if (was !== undefined && id > was && !net.quiet(m)) { const team = word(n[5], 34), a = Math.floor(num(n[3], 0, 200)), b = Math.floor(num(n[4], 0, 200)), track = KEYS[n[1]] === 'track'; net.news?.(n[2] === 3 ? `${m.name} won the ${SPORT[KEYS[n[1]]].name.toLowerCase()} title!` : n[2] === 2 ? `${m.name} signed with ${team}` : track ? `${m.name} finished ${NTH(clamp(a, 1, 5))} at a track meet` : `${m.name}’s ${team} ${n[2] === 1 ? 'won' : 'lost'} ${a} to ${b}`); } } else m.proNews ??= 0;
    m.duel = d && typeof d[0] === 'string' && d[0].length < 41 && DUELS[d[1]] ? {id: d[0], e: d[1], to: typeof d[2] === 'string' ? d[2].slice(0, 64) : '', stage: Math.floor(num(d[3], 0, 2)), v: Math.floor(num(d[4], 0, 999)), at: performance.now()} : null;
  }
  const badge = m => m.pro ? ` ★${m.pro.r}` : '';
  function league() {
    if (!net?.on()) return hub(); const mine = KEYS.find(k => k === save.pro?.last && card(k).deal) || KEYS.find(k => save.pro?.[k]?.deal), all = [...net.all().map(m => ({m, name: m.name, q: m.pro})), {name: `${net.name()} (you)`, q: mine ? {k: mine, team: full(teamOf(mine)), color: teamOf(mine).look[1], r: Math.floor(card(mine).r), w: card(mine).s.w, l: card(mine).s.l, titles: KEYS.reduce((n, q) => n + (save.pro[q]?.tot.titles || 0), 0)} : null}].sort((a, b) => (b.q ? b.q.titles * 100 + b.q.r : 0) - (a.q ? a.q.titles * 100 + a.q.r : 0));
    openMenu('Friends league', 'Titles first, then rating.', [...all.map((a, i) => ({disc: a.q?.color || '#8d8a94', name: `${i + 1}. ${a.name}`, info: a.q ? lines(`${SPORT[a.q.k].name}, ${a.q.team}`, `Rated ${a.q.r}, ${a.q.w}-${a.q.l} this season`, a.q.titles ? one(a.q.titles, 'title') : '') : 'Not a pro yet', button: a.m ? 'Challenge' : 'You', off: !a.m, run: open(() => dare(a.m))})), back()]);
  }

  // ---------- Duels: the same contest at the same moment, one page each, with the score going back and forth ----------
  const DUELS = {pass: ['Passing duel', 'Sixty seconds at the Alamodome. The most catches wins', '#8f1f2a'], shoot: ['Shootout', '45 seconds of shooting, side by side. The most points wins', '#e07b2a']}, STAKE = 200; let D = null, bid = null, count = 0; const heard = new Set(), mate = id => net.all().find(m => m.id === id), duelRow = () => [D.id, D.e, D.to, D.stage, D.v];
  function dare(m) {
    if (!mate(m.id)) return hub(); openMenu(`Challenge ${m.name}`, `The winner gets ${cash(STAKE)}. Track events pay $100.`, [...Object.entries(DUELS).map(([e, [name, info, disc]]) => ({disc, name, info, button: 'Invite', run: () => ask(e, m)})), ...[['run100', '100 m dash', 'Side by side at East Central'], ['run110', '110 m hurdles', 'Side by side at the Lone Star track'], ['jump', 'Long jump', 'Three jumps each, taking turns']].map(([key, name, info]) => ({disc: '#24508c', name, info, button: 'Invite', run: () => { closeMenu(); compete.host(key, [m.id]); }})), back()]);
  }
  function ask(e, m) { closeMenu(); if (!free()) return; D = {id: `${net.id().slice(0, 12)}-${Date.now().toString(36)}-${++count}`, e, to: m.id, name: m.name, stage: 0, v: 0, since: performance.now()}; net.hurry(); say(DUELS[e][0], `Waiting for ${m.name} to answer.`, 6); chime([523, 659]); }
  function accept() { const b = bid, m = b && mate(b.from); bid = null; if (!m || m.duel?.id !== b.id || m.duel.stage) return say('Too late', 'That challenge is over.', 4); if (!free()) return; D = {id: b.id, e: m.duel.e, to: m.id, name: m.name, stage: 1, v: 0, since: performance.now()}; net.hurry(); fight(); }
  const theirs = () => { const m = mate(D.to); return m?.duel?.id === D.id ? m.duel : null; }, score = () => { const o = theirs(); return `${D.name} has ${o ? o.v : D.last || 0}. `; };
  function fight() {
    const id = D.id, end = (v, over) => { if (D?.id !== id) return; D.v = v; D.stage = 2; D.quit = !over; D.since = performance.now(); net.hurry(); }, set = v => { if (D?.id === id) { D.v = v; net.hurry(); } }; const ok = D.e === 'pass' ? throws(FB[2].at, {defense: 'cover', plays: ['hitch', 'slants', 'cross'], secs: 60, hit: set}, DUELS.pass[0], end, () => D ? score() : '') : shoot({field: [], line: () => D ? score() : '', done: r => { end(r.v, true); return ''; }, left: () => end(0, false)}); if (!ok) { D = null; net.hurry(); }
  }
  function judge(note) { const o = D.last || 0, mine = D.quit ? -1 : D.v, tie = mine === o && !note, won = note || mine > o, q = D; D = null; net.hurry(); book().duels[won && !tie ? 0 : 1] += tie ? 0 : 1; const k = q.e === 'pass' ? 'football' : 'hoops'; if (won && !tie) { save.cash += STAKE; if (card(k).r) grow(k, .4); chime([523, 659, 784, 1047]); } else chime([392, 330]); soon(1.4, () => say(tie ? 'A tie' : won ? `You beat ${q.name}! +${cash(STAKE)}` : `${q.name} won`, note || `${q.v} to ${o}.`, 6)); }
  function duelling(now) {
    if (!net.on()) { D = bid = null; return; } for (const m of net.all()) { const d = m.duel; if (!d || d.stage || d.to !== net.id() || heard.has(d.id) || net.muted(m)) continue; heard.add(d.id); if (D || !on()) continue; bid = {from: m.id, id: d.id, until: now + 28000}; say(`${m.name} challenges you`, `${DUELS[d.e][0]}. ${why() ? 'Finish what you are doing, then press E.' : 'Press E to take it. You go straight there.'}`, 9); chime([659, 880, 659]); }
    if (bid && (now > bid.until || mate(bid.from)?.duel?.id !== bid.id)) bid = null; if (!D) return; const o = theirs(); if (o) { D.last = o.v; D.lost = 0; }
    if (D.stage === 0) { if (o?.stage) { D.stage = 1; if (!free()) { D = null; net.hurry(); return; } say(`${D.name} is in!`, DUELS[D.e][1] + '.', 4); fight(); } else if (now - D.since > 32000 || !mate(D.to)) { say('No answer', `${D.name} did not take the challenge.`, 4); D = null; net.hurry(); } return; }
    if (D.e === 'shoot' && D.stage === 1) { const v = campus.state()?.pts; if (v !== undefined && v !== D.v) { D.v = v; net.hurry(); } } if (D.stage !== 2) return; if (o?.stage === 2) { D.both ||= now + 900; if (now > D.both) judge(); return; } if (!o) { D.lost ||= now; if (now - D.lost > 5000) judge(D.quit ? '' : `${D.name} left, so it is yours.`); } else if (now - D.since > 110000) judge(D.quit ? '' : `${D.name} never finished.`);
  }
  const action = () => { const m = bid && !why() && mate(bid.from); return m ? {label: `Take on ${m.name}`, run: accept} : null; };
  function tick() {
    const now = performance.now(); if (later && now > later.at) { const {run} = later; later = null; run(); } duelling(now); if (timed) { const G = football.game(); if (!G) timed = null; else if (G.phase === 'line' && timed()) football.quit(); }
    if (wait) { if ((inside?.kind ?? null) !== wait.key || stars()) wait = null; else if (wait.ready()) { const {run} = wait; wait = null; if (run() === false) say('It did not start', 'Try again from the Pro Sports app.', 4); } else if (clock > wait.until) { wait = null; say('The field is taken', 'Somebody is using it. Try again in a moment.', 4); } }
  }
  net.channel('pr', {write, read});
  return {on, hub, sport, train, league, versus: dare, action, tick, badge, card, next, play, played, scored, travel, free: why, season2, guest, full, teams: k => SPORT[k].league(), aimOf, offers, sign, season, scouted, rows, league2: BB, busy, duel: () => D, SPORT, fresh: () => { wait = later = bid = null; D = null; news = null; }};
})();

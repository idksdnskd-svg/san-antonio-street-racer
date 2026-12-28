'use strict';
// Bars. Every other cantina in each city and town is a bar, where you can buy a beer and hold it.
// Three sips finish it, and then you walk and run a quarter slower for a minute. items.js counts the sips, world3d.js paints the shopfronts
bars = (() => {
  const PRICE = 5, SIPS = 3, SLOW = .75, LASTS = 60; let until = 0; // until: when the last beer wears off

  // ---------- Which cantinas are bars. The map is the same for everyone, so friends get the same ones ----------
  const areas = new Map(), areaOf = b => cityAt(b)?.name || TOWNS.find(t => dist(b, t) < t.r)?.name || (RURAL(b) ? 'the country' : 'San Antonio');
  for (const b of buildings) if (b.kind === 'cantina') { const k = areaOf(b); if (!areas.has(k)) areas.set(k, []); areas.get(k).push(b); }
  for (const list of areas.values()) list.sort((a, b) => a.x - b.x || a.y - b.y).forEach((b, i) => { if (i % 2 === 0) b.kind = 'bar'; });

  // ---------- Two looks inside: a dark neighborhood bar and a bright ice house ----------
  const S = Math.PI / 2, sat = (x, y) => [x, y, 0, {sit: 1}], tend = (x, shirt) => [x, 46, S, {shirt}];
  ROOMS.bar = {...ROOMS.cantina, name: 'Bar', kinds: 2, skin: 'wood', wall: '#33483f', trim: '#a8641c', back: 'brick', papel: false, floor: ['plank', '#5f432c', '#543a26'], beam: '#2b1d13', lid: '#3f2f24', pal: {wood: '#7a4c2a', dark: '#2b1b10', top: '#4a2f1c', accent: '#a8641c', soft: '#7d2a2c', front: 'wood', table: 'barrel', menu: 1},
    people: [tend(250, '#23252b'), tend(420, '#7d2a2c'), sat(200, 142), sat(100, 300), [450, 196, 2]],
    hang: [['n', 90, 'neon', 'Cold Beer', '#ffb52e', 100, 108], ['n', 560, 'poster', 'gig', 44, 96], ['w', 130, 'tv', 'spurs', 84, 108], ['w', 260, 'poster', 'beer', 44, 96], ['w', 350, 'poster', 'rodeo', 44, 96], ['e', 130, 'neon', 'Open Late', '#4fd0ff', 90, 106], ['e', 280, 'tv', 'cars', 84, 108], ['s', 140, 'poster', 'beer', 44, 96], ['s', 500, 'poster', 'gig', 44, 96]],
    items: [['bottles', 180, 0, 280, 24], ['counter', 160, 82, 320, 40, 'beer'], ['juke', 570, 40, 46, 34, 'juke'], ['pool', 330, 220, 150, 84], ['hightop', 70, 190, 44, 44], ['hightop', 200, 216, 44, 44], ['booth', 26, 280, 130, 56], ['booth', 494, 330, 130, 56], ['hightop', 560, 170, 44, 44], ['darts', 20, 0, 60, 14], ['arcade', 24, 362, 36, 36, '', '#a8641c']]};
  ROOMS.bar_2 = {...ROOMS.bar, skin: 'metal', wall: '#a9b2a8', trim: '#23405c', back: 'wood', floor: ['concrete', '#8d8a84', '#827f79'], ceil: 'truss', lid: '#4a4038', steel: '#5b4a3a', pal: {wood: '#a8764a', dark: '#4a3322', top: '#c9a06a', accent: '#23405c', soft: '#c23b2a', front: 'steel', table: 'square', menu: 2},
    people: [tend(220, '#23405c'), tend(360, '#c23b2a'), sat(250, 142), sat(500, 230), [190, 200, 1.2]],
    hang: [['n', 540, 'neon', 'Ice House', '#ff6a4a', 110, 108], ['w', 150, 'mural', 'agave', 120, 96], ['w', 300, 'poster', 'beer', 44, 96], ['e', 150, 'tv', 'spurs', 84, 108], ['e', 300, 'mural', 'cars', 120, 96], ['s', 140, 'poster', 'rodeo', 44, 96], ['s', 500, 'poster', 'beer', 44, 96]],
    items: [['bottles', 120, 0, 280, 24], ['counter', 110, 82, 300, 40, 'beer'], ['gigstage', 484, 56, 130, 70], ['pool', 80, 226, 150, 84], ['table', 290, 200, 64, 50], ['table', 290, 310, 64, 50], ['booth', 484, 200, 130, 56], ['booth', 484, 290, 130, 56], ['juke', 20, 110, 44, 34, 'juke'], ['plant', 20, 372, 30, 30]]};

  // ---------- The beer ----------
  const HAND = ['bottle', '#6b3a17', '#f0e3c8'], pic = () => { g.fillStyle = '#6b3a17'; g.beginPath(); g.roundRect(-7, -6, 14, 27, 3); g.fill(); P('#6b3a17', -7, -4, -3, -12, 3, -12, 7, -4); R('#6b3a17', -3, -21, 6, 10); R('#d8a640', -3.8, -23, 7.6, 4); R('#f0e3c8', -7, 1, 14, 11); R('#a8641c', -7, 5, 14, 3); };
  pack.food('beer', ['Cold beer', PRICE, 0, 0, `${SIPS} sips finish it. After that you walk and run 25% slower for a minute`, pic, ...HAND]);
  Object.assign(pack.ITEMS.beer, {sips: SIPS, max: 6, empty: () => { until = clock + LASTS; chime([440, 392, 330]); say('You finished your beer', 'You walk and run 25% slower for one minute.', 4.5); }}); // another one starts the minute again, but never makes you any slower
  function buy() {
    if (story?.minor()) return say('No ID, no beer', 'The bartender slides you a glass of water instead.', 3); if (save.cash < PRICE) return say('Not enough cash', `A beer costs $${PRICE}.`, 3); if (pack.room('beer') < 1) return say('You have enough beer', 'Finish one, or make room in your bag.', 3);
    save.cash -= PRICE; pack.add('beer'); pack.hold('beer'); chime([660, 880]); say('Cold beer', `Press U to take a sip. ${SIPS} sips finish it.`, 4);
  }
  const act = (id, place) => id !== 'beer' ? null : me.gun ? {label: 'Rob the register', run: () => startRob(place)} : {label: `Buy a beer $${PRICE}`, run: buy};

  // ---------- Walking it off. Swimming and riding a scooter or skateboard stay as fast as they were ----------
  const pace = () => until && !me.swim ? SLOW : 1; // footSpeed() in index.html multiplies by this
  function tick() { if (until && clock > until) { until = 0; say('The beer wore off', 'You are back to full speed.', 3); } }

  // ---------- Friends see the beer in your hand, and see you drink it ----------
  net?.channel('br', {
    write: () => { const h = pack.held(); return h?.id === 'beer' ? h.bite ? 2 : 1 : undefined; },
    read(m, v) { if (v !== 1 && v !== 2) { m.beer = null; return; } m.beer ||= {id: 'beer', hand: HAND, at: -9, now: 1, get bite() { const t = (clock - this.at) / .9; return t < 1 ? Math.max(0, t) : 0; }}; if (v === 2 && m.beer.now !== 2) m.beer.at = clock; m.beer.now = v; }});

  return {act, tick, pace, fresh: () => { until = 0; }};
})();

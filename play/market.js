'use strict';
// Marketplace on the phone: who is selling what, meeting up to buy or sell, and what every item you buy really does.
// Items are kept in save.stuff as [{kind, worth, on}]. on: boots you are wearing, or the car that rims are fitted to. The cars for sale are MARKET_CARS in vehicles.js. market3d.js draws it all
market = (() => {
  const HOLD = 16, NAMES = ['Chuy', 'Desiree', 'Big Ray', 'Yoli', 'Marcus', 'Tina', 'Memo', 'Kayla', 'Mr. Garza', 'Xavi'], NOTES = ['Works great', 'Barely used', 'Moving, must go', 'Some scratches', 'No lowballs, I know what I have'], money = n => '$' + Math.round(n).toLocaleString('en-US');
  const slab = (c, x, y, w, h) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, 3); g.fill(); }, tilt = (a, draw) => () => { g.save(); g.rotate(a); draw(); g.restore(); };

  // ---------- What people sell. does: what happens when you use it. To add one, give it a name, a usual price, a line for the listing, a picture and a does ----------
  const GOODS = {
    guitar: {name: 'Acoustic guitar', price: 130, does: 'play', info: 'Play songs or your own chords. People stop to listen and tip you', pic: tilt(.7, () => { C('#c47a35', 0, 10, 12); C('#c47a35', 0, -3, 9); C('#2a1a10', 0, 3, 4); R('#4a2c18', -2, -30, 4, 30); })},
    accordion: {name: 'Accordion', price: 240, does: 'play', info: 'Real conjunto sound. Play songs or your own chords for tips', pic: () => { slab('#b3121c', -21, -15, 12, 30); slab('#b3121c', 9, -15, 12, 30); for (let i = 0; i < 6; i++) R(i % 2 ? '#17181b' : '#3a3d45', -9 + i * 3, -13, 3, 26); for (let i = 0; i < 5; i++) R('#fff', 17, -12 + i * 5, 5, 3.6); }},
    trumpet: {name: 'Trumpet', price: 160, does: 'play', info: 'Loud and bright. Play songs or your own notes for tips', pic: tilt(-.3, () => { R('#e0b040', -20, -2, 32, 4); P('#e0b040', 10, -2, 22, -10, 22, 10, 10, 2); g.strokeStyle = '#c9952a'; g.lineWidth = 3; g.strokeRect(-10, 0, 16, 9); for (const x of [-6, -1, 4]) R('#f0cf74', x, -9, 3, 14); })},
    skateboard: {name: 'Skateboard', price: 60, does: 'ride', info: 'Ride it. Much faster than running, and you can jump on it', pic: tilt(-.25, () => { slab('#d81e6a', -21, -4, 42, 6); for (const x of [-12, 12]) { C('#f4f1ea', x, 6, 4.5); C('#8a8a94', x, 6, 1.6); } })},
    bike: {name: 'Lowrider bike', price: 210, does: 'ride', info: 'Ride it. The quickest way around without a car', pic: () => { for (const x of [-14, 14]) { C('#222', x, 8, 10); C('#dfe4ea', x, 8, 7); } line(g, [{x: -14, y: 8}, {x: -2, y: -8}, {x: 12, y: -6}, {x: 0, y: 8}, {x: -2, y: -8}], '#d81e6a', 3); line(g, [{x: 14, y: 8}, {x: 9, y: -18}, {x: 2, y: -20}], '#c9a23a', 3); }},
    speaker: {name: 'Party speaker', price: 90, does: 'set', info: 'Set it down anywhere. It plays the radio stations and people dance to it', pic: () => { slab('#26262c', -14, -20, 28, 40); C('#60606a', 0, -9, 7); C('#8a8a94', 0, 8, 10); C('#26262c', 0, 8, 4); }},
    grill: {name: 'Barrel smoker', price: 160, does: 'set', info: 'Set it down and smoke the fish and game you catch into full health plates', pic: () => { slab('#2c2c30', -20, -10, 40, 20); R('#2c2c30', 10, -22, 5, 14); R('#6b6b70', -16, 10, 4, 12); R('#6b6b70', 12, 10, 4, 12); R('#c9c9cf', -8, -2, 16, 3); }},
    tv: {name: '50 inch TV', price: 180, does: 'set', info: 'Set it down anywhere and watch videos on it', pic: () => { slab('#16161a', -24, -16, 48, 30); R('#3f7fd0', -21, -13, 42, 24); R('#16161a', -8, 14, 16, 4); }},
    detector: {name: 'Metal detector', price: 110, does: 'hunt', info: 'Walk around off the road. It beeps faster near buried cash, coins and jewelry', pic: tilt(.5, () => { R('#8a8f96', -1.5, -24, 3, 36); slab('#23252b', -5, -20, 10, 8); g.strokeStyle = '#e8651a'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 15, 11, 6, 0, 0, TAU); g.stroke(); })},
    boots: {name: 'Cowboy boots', price: 70, does: 'wear', info: 'Wear them to walk and run 15% faster', pic: () => { P('#8a4b22', -8, -20, 7, -20, 8, 6, 20, 12, 20, 18, -8, 18); P('#d9a441', -8, -20, 7, -20, 7, -15, -8, -15); R('#3a2413', -8, 18, 28, 3); }},
    cooler: {name: 'Ice chest', price: 45, does: 'drink', info: 'Hands you a free energy drink every two minutes', pic: () => { slab('#d42a2a', -18, -6, 36, 22); slab('#f4f1ea', -20, -14, 40, 9); }},
    rims: {name: 'Chrome rims, set of 4', price: 260, does: 'fit', info: 'Fits any car you own. Bigger chrome wheels, and you can take them off again', pic: () => { for (const [x, y] of [[-10, -8], [10, -8], [-10, 11], [10, 11]]) { C('#9aa2ab', x, y, 9); C('#f1f4f7', x, y, 7); for (let i = 0; i < 5; i++) line(g, [{x, y}, {x: x + Math.cos(i * 1.26) * 7, y: y + Math.sin(i * 1.26) * 7}], '#6b727b', 1.6); } }}};
  pack.food('smoked', ['Smoked plate', 20, 1, .5, 'Full health and half your boost', pack.DRAW.plate('#8a3f22', '#7a3318', '#8a3f22', '#e8c25a', '#7a3318', '#6fae45'), 'tray', '#8a3f22', '#e8c25a']);
  const does = item => GOODS[item.kind].does, close2 = () => { if (!$('menu').hidden) closeMenu(); if (phone?.shown()) phone.close(); };

  // ---------- Listings and meetups ----------
  let ads = [], selling = [], deal = null, gone = null /* the car you just bought, until Beto fetches it */, tab = 'things', restock = 60;
  const stranger = at => ({...at, a: Math.PI / 2, step: 0, shirt: pick(CAR_COLORS), skin: pick(SKIN), hair: pick(HAIR), cut: pick(Object.keys(CUTS))}), near5 = (n, q) => Math.max(q, Math.round(n / q) * q);
  const listing = kind => { const worth = GOODS[kind].price * (.8 + rand(.5)); return {kind, price: near5(worth * (.55 + rand(.45)), 5), worth, seller: pick(NAMES), note: pick(NOTES)}; }, carAd = car => ({car, price: near5(CARS[car].price * (.93 + rand(.14)), 50), seller: pick(NAMES)});
  const carsUp = () => ads.filter(a => a.car !== undefined && !save.cars.includes(a.car)), thingsUp = () => ads.filter(a => a.kind);
  function stock() { ads = [...Object.keys(GOODS).map(listing), ...MARKET_CARS.map((c, i) => carAd(MARKET_AT + i))]; } stock();
  const nameOf = i => i.car !== undefined ? CARS[i.car].name : GOODS[i.kind].name, valueOf = i => i.car !== undefined ? CARS[i.car].price * .65 : i.worth, art = i => i.car !== undefined ? () => sidePic(CARS[i.car]) : GOODS[i.kind].pic, mph = c => Math.round((620 + c.top) / 5);
  function meetUp(kind, who, extra) {
    const at = curb(me, 500, 2300), item = extra.ad || extra.item, spot = item.car !== undefined && atlas.kerb(at.stand, [me]), folk = stranger(spot ? {x: spot.x - Math.sin(spot.a) * 34, y: spot.y + Math.cos(spot.a) * 34} : at.stand), {name, color, stripe, kind: body} = CARS[item.car] || {};
    deal = {kind, who, at: spot ? {x: spot.x - Math.cos(spot.a) * 62, y: spot.y - Math.sin(spot.a) * 62} : at, folk, hold: 0, car: spot && kind === 'buy' ? {...spot, color, stripe, kind: body, empty: true, v: 0} : null, ...extra}; phone.text(who, kind === 'buy' ? 'Yes, still available. Come meet me, it is on your map.' : `I have the cash for the ${item.car !== undefined ? name : nameOf(item).toLowerCase()}. I am at the spot on your map.`);
  }
  function updateDeal(dt) {
    if (race || inside) return; const q = deal, d = Math.min(dist(me, q.at), dist(me, q.folk)), still = Math.hypot(me.vx, me.vy) < 70 && !stars(); q.hold = d < (me.foot ? 70 : 105) && still ? q.hold + dt : 0; if (q.hold < .7) return; deal = null;
    if (q.kind === 'buy') {
      const {ad} = q; if (save.cash < ad.price) return say(q.who + ' walks off', 'You no longer have enough cash.'); save.cash -= ad.price; ads.splice(ads.indexOf(ad), 1, ad.kind ? listing(ad.kind) : carAd(ad.car)); chime([659, 880, 1047]);
      if (ad.kind) { save.stuff.push({kind: ad.kind, worth: Math.round(ad.worth)}); say(`You bought the ${GOODS[ad.kind].name.toLowerCase()}`, `You paid ${money(ad.price)}. It is in your inventory (I).`, 6); }
      else { save.cars.push(ad.car); gone = {car: q.car, folk: q.folk}; say(`The ${CARS[ad.car].name} is yours`, `You paid ${money(ad.price)}. Open Mechanic on your phone and Beto will bring it to you.`, 7); }
    } else {
      if (q.item.car !== undefined) { save.cars = save.cars.filter(i => i !== q.item.car); for (const s of save.stuff) if (s.kind === 'rims' && s.on === q.item.car) delete s.on; } else { shed(q.item); save.stuff.splice(save.stuff.indexOf(q.item), 1); }
      save.cash += q.offer; selling = selling.filter(s => s.item !== q.item); chime([659, 880, 1047]); say(`Sold for ${money(q.offer)}`, `${q.who} counted it out in cash.`, 5);
    }
    phone.refresh();
  }
  function updateListings(dt) {
    if ((restock -= dt) < 0) { restock = 60; const i = Math.floor(rand(ads.length)), a = ads[i]; if (a !== deal?.ad) ads[i] = a.kind ? listing(a.kind) : carAd(a.car); } // prices and sellers change over time
    for (const s of selling) if (!s.offer && (s.t -= dt) < 0) { s.who = pick(NAMES); s.offer = near5(s.ask * (.72 + rand(.33)), 5); phone.text(s.who, `Is the ${s.item.car !== undefined ? nameOf(s.item) : nameOf(s.item).toLowerCase()} available? I can do ${money(s.offer)}.`); phone.refresh(); }
  }
  const list = (item, ask) => { selling.push({item, ask: Math.round(ask), t: 5 + rand(8) + (ask > valueOf(item) * 1.1 ? 14 : 0)}); }, unlist = car => { selling = selling.filter(s => s.item.car !== car); };
  function page({btn, pic, draw}) { // the app itself
    const tabs = [['things', 'Items'], ['cars', 'Cars'], ['sell', 'Sell']].map(([id, name]) => btn(name, () => { tab = id; draw(); phone.top(); }, false, tab === id ? '' : 'quiet')).join(''), ask = (ad, full) => btn(save.cash < ad.price ? 'Not enough cash' : full ? 'Inventory is full' : 'Message seller', () => { meetUp('buy', ad.seller, {ad}); draw(); }, deal || save.cash < ad.price || full); let out = `<h3>Marketplace</h3><div class="tabs">${tabs}</div><div class="body">`;
    if (deal) out += `<div class="card"><b>Meeting ${deal.who}</b>${deal.kind === 'buy' ? `Bring ${money(deal.ad.price)} for the ${nameOf(deal.ad)}.` : `They will pay ${money(deal.offer)}.`} Follow the line and stop beside them.<div class="acts">${btn('Cancel the meetup', () => { deal = null; draw(); }, false, 'quiet')}</div></div>`;
    if (tab === 'things') for (const ad of thingsUp()) { const q = GOODS[ad.kind]; out += `<div class="card item">${pic(q.pic)}<div><b>${money(ad.price)}</b>${q.name}<br>${q.info}.<br><i>${ad.seller}: ${ad.note}</i><div class="acts">${ask(ad, save.stuff.length >= HOLD)}</div></div></div>`; }
    else if (tab === 'cars') { for (const ad of carsUp()) { const c = CARS[ad.car], like = c.like && MODEL_OF[c.like]; out += `<div class="card car">${pic(() => { g.scale(1.25, 1.25); sidePic(c); }, 260, 104)}<b>${money(ad.price)}</b>${c.name}<br>${c.info}.<br><i>${mph(c)} mph top speed${like ? `. The dealership ${like.model} does ${mph(like)}` : ''}</i><div class="acts">${ask(ad)}</div></div>`; } if (!carsUp().length) out += '<div class="card"><b>You bought them all</b>Every one-of-a-kind car in town is yours.</div>'; }
    else {
      const mine = [...save.stuff, ...(save.cars.length > 1 ? save.cars.filter(i => CARS[i]?.price && i !== save.car).map(car => selling.find(s => s.item.car === car)?.item || {car}) : [])].filter(i => i.car !== undefined || GOODS[i.kind]); if (!mine.length) out += '<div class="card"><b>Nothing to sell yet</b>Buy an item or a second car first.</div>';
      for (const item of mine) { const on = selling.find(s => s.item === item), v = valueOf(item);
        out += `<div class="card item">${pic(art(item))}<div><b>${nameOf(item)}</b>${on ? on.offer ? `${on.who} offers ${money(on.offer)}` : `Listed for ${money(on.ask)}. Waiting for a buyer.` : `Worth about ${money(v)}`}<div class="acts">${on ? (on.offer ? btn('Accept', () => { meetUp('sell', on.who, {item, offer: on.offer}); draw(); }, deal) : '') + btn(on.offer ? 'Decline' : 'Take down', () => { if (on.offer) { on.offer = 0; on.t = 8 + rand(12); } else selling = selling.filter(s => s !== on); draw(); }, deal?.item === item, 'quiet')
          : btn('List at ' + money(v), () => { list(item, v); draw(); }, false) + btn('Ask ' + money(v * 1.35), () => { list(item, v * 1.35); draw(); }, false, 'quiet')}</div></div></div>`; }
    } return out + '</div>';
  }

  // ---------- Using what you own. me.tool is what you hold or ride, out is what you have set down ----------
  let using = null, out = [], busy = 0, after = null, buried = null, beep = 0, dry = 0, was = {};
  const RIDE = {bike: [170, 240], skateboard: [150, 215]} /* a little faster than you can ever walk and run */, rolling = () => !!RIDE[me.tool], here = () => inside || me;
  const cannot = kind => !me.foot || me.boat ? 'Get out first.' : me.swim ? 'Not in the water.' : race || me.fishing || street?.busy() || campus?.busy() || boss?.busy() || cozy?.busy() || air?.busy() ? 'Finish what you are doing first.' : inside && GOODS[kind].does !== 'play' ? 'You need to be outside for that.' : inside && stars() ? 'Lose the police first.' : '';
  function putAway() { if (!me.tool) return false; stop(); me.tool = null; using = null; buried = null; busy = 0; after = null; me.act = me.act === 'cook' ? null : me.act; hush(); return true; }
  function shed(item) { if (using === item) putAway(); out = out.filter(o => o.item !== item); if (item.kind === 'boots' && item.on) boots(item); }
  function boots(item) { // on or off
    if (item.on) { delete item.on; clothes?.wear(item.was || 'sneakers'); delete item.was; } else { const was = save.look.wear?.feet; for (const s of save.stuff) if (s.kind === 'boots') delete s.on; item.on = true; if (was !== 'ropers') item.was = was; clothes?.wear('ropers'); }
  }
  function open(p, r) { return !roadAt(p) && !inRiver(p) && !solidAt(p.x, p.y) && !near9(p).some(b => Math.abs(b.x - p.x) < b.w + r && Math.abs(b.y - p.y) < b.d + r); }
  function setDown(item) { const p = [40, 30, 55].flatMap(d => [0, .7, -.7, 1.5, -1.5, 3.1].map(t => ({x: me.x + Math.cos(me.a + t) * d, y: me.y + Math.sin(me.a + t) * d}))).find(p => open(p, 12) && !out.some(o => dist(o, p) < 30)); if (!p) return say('No room here', 'Try a sidewalk or some grass.', 3); putAway(); out.push({item, kind: item.kind, x: p.x, y: p.y, a: Math.atan2(me.y - p.y, me.x - p.x), clip: 0}); clunk(); say(GOODS[item.kind].name, {speaker: 'It plays your radio station. Walk up to it to change the music.', grill: 'Walk up to it to cook what you caught.', tv: 'Walk up to it to change the video.'}[item.kind], 4); }
  const clunk = () => { if (au) { note(au.fx, au.ctx.currentTime, 110, .25, .12, 'triangle', .003, 60); hiss(au.fx, au.ctx.currentTime, .12, .08, 'lowpass', 900); } };
  function use(item) { const kind = item.kind, no = cannot(kind); close2(); if (no) return say(GOODS[kind].name, no, 3); putAway(); me.gun = false; me.fight = null; me.tool = kind; using = item; clunk(); say(GOODS[kind].name, does(item) === 'play' ? 'Keys 1 to 6 play your own. E plays a whole song. F puts it away.' : does(item) === 'ride' ? 'Hold run to go faster. F gets off.' : 'Listen for the beeps. The faster they are, the closer you are. F puts it away.', 5); }
  const fits = () => { const i = save.car; return CARS[i] && !isBike(CARS[i]) && !me.hot ? i : -1; }, rimsOn = c => !isBike(c) && (c === me ? !me.foot && !me.hot : c === street?.own()) && save.stuff.some(s => s.kind === 'rims' && s.on === save.car);
  function things() { // what items.js lists in the inventory, after your guns and food
    return save.stuff.filter(s => GOODS[s.kind]).map((item, i) => {
      const q = GOODS[item.kind], how = q.does, down = out.find(o => o.item === item), acts = [], held = using === item; let info = q.info, n = '';
      if (how === 'play' || how === 'ride' || how === 'hunt') acts.push(held ? ['Put it away', putAway] : [{play: 'Play it', ride: 'Ride it', hunt: 'Use it'}[how], () => use(item)]);
      if (how === 'set') acts.push(down ? ['Pack it up', () => { out = out.filter(o => o !== down); }] : ['Set it down', () => { const no = cannot(item.kind); close2(); no ? say(q.name, no, 3) : setDown(item); }]);
      if (how === 'wear') { acts.push([item.on ? 'Take them off' : 'Put them on', () => boots(item)]); if (item.on) n = 'On'; }
      if (how === 'drink') { const left = Math.ceil((item.next || 0) - (save.played || 0)); if (left > 0) info += `. Cold again in ${left > 60 ? '2 minutes' : left + ' seconds'}`; else acts.push(['Take a cold drink', () => { if (pack.add('energy')) { item.next = (save.played || 0) + 120; chime([880, 1175]); } else say('Your bag is full of drinks', 'Drink one first.', 3); }]); }
      if (how === 'fit') { const c = CARS[item.on]; if (c) { n = 'On'; info = `On your ${c.name}`; acts.push(['Take them off', () => { delete item.on; clunk(); }]); } else { const to = fits(); if (to < 0) info += '. Get in one of your own cars to fit them'; else if (save.stuff.some(s => s.kind === 'rims' && s.on === to)) info += `. Your ${CARS[to].name} already has a set`; else acts.push([`Fit them on your ${CARS[to].name}`, () => { item.on = to; clunk(); chime([523, 784]); }]); } }
      return {key: 'stuff' + i, name: q.name, n: held || down ? 'Out' : n, pic: q.pic, info, acts};
    });
  }

  // ---------- Playing music. Old songs that belong to everyone, as [note, beats], after a pickup of `lead` beats ----------
  const CHORDS = {C: [48, 52, 55, 60, 64], F: [41, 48, 53, 57, 60, 65], G: [43, 47, 50, 55, 59, 67], Am: [45, 52, 57, 60, 64], D: [50, 57, 62, 66], Em: [40, 47, 52, 55, 59, 64]}, FREE = {guitar: ['C', 'G', 'Am', 'F', 'D', 'Em'], accordion: ['C', 'G', 'Am', 'F', 'D', 'Em'], trumpet: [60, 62, 64, 67, 69, 72]}, LETTERS = {60: 'C', 62: 'D', 64: 'E', 67: 'G', 69: 'A', 72: 'High C'};
  const tune = s => s.trim().split(/[\s|]+/).map(q => q.split(':').map(Number));
  const SONGS = [
    {name: 'La Cucaracha', bpm: 176, bar: 4, lead: 1.5, chords: 'F F F C C C C F'.split(' '), notes: tune('60:.5 60:.5 60:.5 | 65:1.5 69:1 60:.5 60:.5 60:.5 | 65:1.5 69:2.5 | 65:1.5 65:.5 64:.5 64:.5 62:.5 62:.5 | 60:2.5 60:.5 60:.5 60:.5 | 64:1.5 67:1 60:.5 60:.5 60:.5 | 64:1.5 67:2.5 | 72:1.5 74:.5 72:.5 70:.5 69:.5 67:.5 | 65:4')},
    {name: 'Red River Valley', bpm: 112, bar: 4, lead: 1, chords: 'G C G D G C D G'.split(' '), notes: tune('62:.5 67:.5 | 71:1 71:.5 69:.5 67:1 69:.5 67:.5 | 64:1 67:2 62:.5 67:.5 | 71:1 67:.5 71:.5 74:1 72:.5 71:.5 | 69:3 74:.5 72:.5 | 71:1 71:.5 69:.5 67:1 69:.5 71:.5 | 74:1 72:2 64:.5 64:.5 | 62:1 66:.5 67:.5 69:1 71:.5 69:.5 | 67:4')},
    {name: 'Home on the Range', bpm: 126, bar: 3, lead: 1, chords: 'G G C C G Em D D G G C C G D G G'.split(' '), notes: tune('62:1 | 62:1 67:1 69:1 | 71:2 67:.5 66:.5 | 64:1 72:1 72:1 | 72:2 71:.5 72:.5 | 74:1 67:1 67:1 | 67:1 66:1 67:1 | 69:3 | 69:2 62:1 | 62:1 67:1 69:1 | 71:2 67:.5 66:.5 | 64:1 72:1 72:1 | 72:2 72:.5 72:.5 | 71:1 69:1 67:1 | 66:1 67:1 69:1 | 67:3 | 67:3')}];
  for (const s of SONGS) { let t = 0; s.at = s.notes.map(([n, l]) => { const at = t; t += l; return [at, n, l]; }); s.long = t; s.chords.forEach((c, i) => s.at.push([s.lead + i * s.bar, c, s.bar])); s.at.sort((a, b) => a[0] - b[0]); }
  const strings = new Map(); let song = 0, mine = null /* the song you are playing: {i, at, next} */, free = 0, last = 0, struck = -9, tips = 0, tipAt = 0;
  function pluck(n) { // a plucked string, made once for each note: a burst of noise that rings around a short loop
    if (!strings.has(n)) { const r = au.ctx.sampleRate, len = Math.floor(r * 1.7), b = au.ctx.createBuffer(1, len, r), d = b.getChannelData(0), loop = r / midi(n), N0 = Math.floor(loop); let v = 0; for (let i = 0; i < len; i++) { if (i <= N0) { v += (Math.random() * 2 - 1 - v) * .5; d[i] = v; } else { const j = i - loop, k = Math.floor(j), f = j - k, a = d[Math.max(0, k)] * (1 - f) + d[k + 1] * f, z = d[Math.max(0, k - 1)] * (1 - f) + d[k] * f; d[i] = .9965 * (a * .72 + z * .28); } } for (let i = 0; i < 900; i++) d[len - 1 - i] *= i / 900; strings.set(n, b); } return strings.get(n);
  }
  function sound(kind, what, len, vol) { // what: a note, or the name of a chord
    if (!au || vol < .01) return; const t = au.ctx.currentTime, chord = typeof what === 'string', notes = chord ? CHORDS[what] : [what];
    if (kind === 'guitar') notes.forEach((n, i) => { const s = au.ctx.createBufferSource(), v = au.ctx.createGain(); s.buffer = pluck(n); v.gain.value = vol * (chord ? .34 : .75); s.connect(v); v.connect(au.fx); s.start(t + i * .016); });
    else if (kind === 'accordion') (chord ? notes.slice(-3) : notes).forEach(n => { for (const k of [1, 1.007, 2]) note(au.fx, t, midi(n) * k, vol * (chord ? .035 : .085) / k, Math.min(1.6, len), 'sawtooth', .03); });
    else { const n = chord ? null : what; if (n) { note(au.fx, t, midi(n) * .985, vol * .13, Math.min(1.2, len), 'sawtooth', .025, midi(n)); note(au.fx, t, midi(n) * 2, vol * .05, Math.min(1, len), 'triangle', .02); } }
  }
  function stop() { mine = null; }
  function strum(i) { const what = FREE[me.tool]?.[i]; if (what === undefined) return; mine = null; free++; last = i; struck = clock; sound(me.tool, what, 1.1, 1); }
  function sing() { if (mine) return stop(); mine = {i: song, at: clock, next: 0}; tipAt = clock + 5; say(SONGS[song].name, tips ? `Tips so far: ${money(tips)}.` : 'People nearby stop and listen.', 3); }
  function perform(p, kind, vol) { // carries a song along: yours, or a friend's
    const s = SONGS[p.i], beat = (clock - p.at) * s.bpm / 60; while (p.next < s.at.length && s.at[p.next][0] <= beat) { const [at, what, len] = s.at[p.next++]; if (beat - at < .5) { sound(kind, what, len * 60 / s.bpm, vol); p.hit = clock; } } return beat < s.long;
  }
  function panel() { // the buttons for playing, just above the bar
    const box = $('band'), on = does2() === 'play'; box.hidden = !on; if (!on) return; const key = me.tool + song + !!mine; if (box.dataset.key === key) return; box.dataset.key = key; const b = (text, run, cls = '') => Object.assign(document.createElement('button'), {textContent: text, className: cls, onclick: e => { run(); if (e.detail) e.currentTarget.blur(); }}), chords = document.createElement('div'), row = document.createElement('div');
    chords.append(...FREE[me.tool].map((c, i) => { const q = b(LETTERS[c] || c, () => {}); q.onclick = e => { if (!e.detail) strum(i); }; q.onpointerdown = e => { e.preventDefault(); strum(i); }; q.setAttribute('aria-label', (LETTERS[c] || c) + (me.tool === 'trumpet' ? ' note' : ' chord')); return q; })); row.append(b((mine ? 'Stop ' : 'Play ') + SONGS[song].name, () => sing(), 'go'), b('Next song', () => { const on = !!mine; stop(); song = (song + 1) % SONGS.length; if (on) sing(); })); box.replaceChildren(chords, row);
  }
  const does2 = () => me.tool ? GOODS[me.tool].does : '';

  // ---------- People who hear it stop for a while, and some of them tip ----------
  const fans = new Set(); let look = 0;
  function gather(dt) {
    const from = inside ? null : does2() === 'play' && mine ? me : out.find(o => o.kind === 'speaker' && loud() && dist(o, me) < 900); if ((look -= dt) > 0) return; look = .4;
    for (const p of fans) if (!from || p.panic > clock || p.down || dist(p, from) > 170 || clock > p.until || street?.partner() === p) { fans.delete(p); p.heard = clock + 40; if (p.act === 'clap' || p.act === 'dance') p.act = null; if (street?.partner() !== p) p.freeze = 0; }
    if (!from) return; for (const p of people) { const d = dist(p, from); if (fans.size < 8 && !fans.has(p) && !p.down && !p.held && !p.act && p.panic < clock && !(p.heard > clock) && d > 34 && d < 130 && p.pace > 46 && !inStreet(p, 0)) { fans.add(p); p.until = clock + 14 + rand(16); } }
    for (const p of fans) { p.freeze = clock + 1; p.act = from === me ? 'clap' : 'dance'; p.a = Math.atan2(from.y - p.y, from.x - p.x); }
    if (from === me && clock > tipAt) { tipAt = clock + 5; const n = [...fans].reduce(n => n + (Math.random() < .45 ? 1 + Math.floor(rand(4)) : 0), 0); if (n) { save.cash += n; tips += n; chime([1319, 1760], .06); say(`+${money(n)} in tips`, `${fans.size} ${fans.size > 1 ? 'people are' : 'person is'} listening.`, 2.5); } }
  }
  const hush = () => { for (const p of fans) { p.freeze = 0; if (p.act === 'clap' || p.act === 'dance') p.act = null; } fans.clear(); };

  // ---------- The speaker, the smoker, the TV and the metal detector ----------
  const loud = () => !inside && me.foot && out.some(o => o.kind === 'speaker' && dist(o, me) < 900); let level = 0;
  function speaker() { if (!au || !loud() || !au.gate) return; const d = Math.min(...out.filter(o => o.kind === 'speaker').map(o => dist(o, me))), v = clamp(1.05 - d / 700, 0, 1) ** 1.6; if (Math.abs(v - level) > .01 || !was.loud) { level = v; au.gate.gain.setTargetAtTime(v, au.ctx.currentTime, .12); } }
  function cook(o) {
    const l = save.fish?.length ? save.fish : save.game; if (!l?.length) return say('Nothing to cook', 'Catch a fish or hunt some game first.', 3); if (pack.room('smoked') < 1) return say('Your bag is full', 'Eat something first.', 3); putAway();
    const f = l.reduce((a, b) => (b.value || 0) < (a.value || 0) ? b : a), n = Math.min(pack.room('smoked'), clamp(Math.round((f.lb || 1) / 15), 1, 4)); l.splice(l.indexOf(f), 1); me.a = Math.atan2(o.y - me.y, o.x - me.x); me.act = 'cook'; busy = clock + 2.4; if (au) hiss(au.fx, au.ctx.currentTime, .12, 2.2, 'highpass', 4200); say('Smoking the ' + f.name.toLowerCase(), 'Low and slow.', 2.4); after = () => { me.act = null; pack.add('smoked', n); chime([660, 880]); say(n > 1 ? `${n} smoked plates` : 'A smoked plate', 'In your bag. Each one is full health.', 4); };
  }
  const FINDS = [[30, 'A pocketful of quarters', 4], [20, 'A silver ring', 35], [18, 'An old pocket knife', 15], [14, 'A 1921 silver dollar', 45], [10, 'Somebody\'s gold chain', 90], [5, 'A Spanish gold coin', 220], [22, 'A bottle cap', 0]];
  function sweep(dt) {
    if (busy) return; if (buried && dist(buried, me) > 700) buried = null; if (!buried) { for (let i = 0; i < 6 && !buried; i++) { const a = rand(TAU), d = 120 + rand(200), p = {x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d}; if (!offMap(p, 80) && open(p, 20)) buried = p; } if (!buried) { if (clock - dry > 12) { dry = clock; say('No signal here', 'Try a park, or the grass outside town.', 3); } return; } }
    const d = dist(buried, me); if ((beep -= dt) < 0) { beep = clamp(d / 210, .09, 1.5); if (au) note(au.fx, au.ctx.currentTime, d < 30 ? 1560 : 1180, .07, .05, 'square', .003); }
  }
  const signal = () => me.tool === 'detector' && !busy && buried && dist(buried, me) < 30;
  function dig() {
    me.act = 'cook'; busy = clock + 1.3; clunk(); after = () => { me.act = null; buried = null; let r = rand(FINDS.reduce((n, f) => n + f[0], 0)); const [, what, cash] = FINDS.find(f => (r -= f[0]) < 0) || FINDS[0], n = Math.round(cash * (.8 + rand(.4))); save.cash += n; chime(n > 60 ? [523, 659, 784, 1047] : [660, 880]); say(what, n ? `Worth ${money(n)}.` : 'Worth nothing. Keep looking.', 3); };
  }
  const by = () => !inside && me.foot && !me.gun && !me.swim && !rolling() ? out.find(o => dist(o, me) < 46) : null;
  function action() { // the E button
    if (busy) return {label: '', run: () => {}}; if (race || !me.foot || me.boat) return null; if (does2() === 'play') return {label: mine ? 'Stop playing' : 'Play a song', run: sing}; if (signal()) return {label: 'Dig here', run: dig}; const o = by();
    return !o ? null : o.kind === 'speaker' ? {label: 'Change the music', run: nextStation} : o.kind === 'grill' ? {label: 'Cook', run: () => cook(o)} : {label: 'Change the video', run: () => { o.clip++; chime([660]); }};
  }
  { const {alt} = cozy; cozy.alt = () => { const o = !busy && !cozy.busy() && by(); return o ? {label: 'Pack it up', run: () => { out = out.filter(q => q !== o); clunk(); }} : alt(); }; cozy.key = () => cozy.alt()?.run(); } // the X button
  { const {held} = pack; pack.held = () => me.tool ? null : held(); }
  function key(e) { const n = does2() === 'play' && /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (n) strum(n[1] - 1); return !!n; }

  // ---------- Hydraulics: tap Drift while you stand still ----------
  let hop = null, tapped = false; const hops = () => !me.foot && !me.boat && !me.hot && !!ride().hydro && !me.flooded;
  function bounce(dt) {
    const tap = !!keys.drift && !tapped; tapped = !!keys.drift; if (!hops()) { if (me.hike) me.hike = null; hop = null; return; } if (tap && Math.hypot(me.vx, me.vy) < 40) { hop ||= {y: 0, v: 0, r: 0, w: 0, way: 1}; if (hop.y < 2.5) { hop.v = 46; hop.w = 1.9 * hop.way; hop.way *= -1; if (au) { hiss(au.fx, au.ctx.currentTime, .16, .16, 'bandpass', 1500); note(au.fx, au.ctx.currentTime, 240, .1, .14, 'sawtooth', .01, 420); } } }
    if (!hop || !dt) return; hop.v -= 190 * dt; hop.y += hop.v * dt; hop.w -= (hop.r * 90 + hop.w * 5) * dt; hop.r += hop.w * dt; if (hop.y <= 0) { hop.y = 0; if (hop.v < -16) { hop.v *= -.32; clunk(); } else hop.v = 0; } if (!hop.y && !hop.v && Math.abs(hop.r) + Math.abs(hop.w) < .01) { hop = null; me.hike = null; return; } me.hike = [Math.min(hop.y, 9), clamp(hop.r, -.16, .16)];
  }

  // ---------- Friends see what you hold, ride and set down, and hear you play ----------
  net?.channel('mk', {
    write: () => me.tool || out.length ? {t: me.tool || 0, s: mine ? mine.i : -1, f: [free, last], o: out.filter(o => dist(o, me) < 4000).slice(0, 3).map(o => [o.kind, Math.round(o.x), Math.round(o.y), +o.a.toFixed(2), o.clip % 100])} : undefined,
    read(m, v) {
      v = v && typeof v === 'object' ? v : {}; const own = k => typeof k === 'string' && Object.hasOwn(GOODS, k); m.tool = own(v.t) && ['play', 'ride', 'hunt'].includes(GOODS[v.t].does) ? v.t : null; const i = SONGS[v.s] && GOODS[m.tool]?.does === 'play' ? v.s : -1; if (i !== (m.song?.i ?? -1)) m.song = i < 0 ? null : {i, at: clock, next: 0};
      const [n, c] = Array.isArray(v.f) ? v.f : []; if (Number.isFinite(n) && n !== m.strums) { if (m.strums !== undefined && n > m.strums && FREE[m.tool]?.[c] !== undefined) { sound(m.tool, FREE[m.tool][c], 1.1, hear(m)); m.struck = clock; } m.strums = n; }
      m.gear = Array.isArray(v.o) ? v.o.slice(0, 3).filter(o => Array.isArray(o) && own(o[0]) && GOODS[o[0]].does === 'set' && o.slice(1, 5).every(Number.isFinite)).map((o, i) => { const old = m.gear?.[i]?.kind === o[0] ? m.gear[i] : {}; return Object.assign(old, {kind: o[0], x: clamp(o[1], 0, WIDE), y: clamp(o[2], 0, DEEP), a: o[3], clip: Math.abs(Math.floor(o[4]))}); }) : [];
    }});
  const mates = () => net?.all() || [], hear = m => { const at = m.in && inside ? dist(m.in, inside) / 1.45 : m.where || inside ? Infinity : dist(m, me); return clamp(1 - at / 520, 0, 1) ** 1.5; };

  function tick(dt) {
    if (deal) updateDeal(dt); updateListings(dt); if (gone && (dist(gone.folk, me) > 1500 || !save.cars.length)) gone = null;
    if (me.tool && (!me.foot || me.boat || me.gun || me.swim || me.fishing || race || me.hidden || runover?.busy() || campus?.busy() || boss?.busy() || cozy?.busy() || air?.busy() || (inside && does2() !== 'play') || !save.stuff.includes(using))) putAway();
    if (busy && clock > busy) { busy = 0; const f = after; after = null; f?.(); } if (busy && me.act !== 'cook') { busy = 0; after = null; }
    if (mine) { if (!perform(mine, me.tool, 1)) { mine = null; } else if (mine.hit) struck = mine.hit; } for (const m of mates()) if (m.song && !perform(m.song, m.tool, hear(m))) m.song = {i: m.song.i, at: clock, next: 1e9}; else if (m.song?.hit) m.struck = m.song.hit;
    me.struck = struck; if (dt) { gather(dt); if (me.tool === 'detector') sweep(dt); } bounce(dt); speaker(); was.loud = loud(); panel();
  }
  const pace = () => RIDE[me.tool] ? RIDE[me.tool][keys.boost ? 1 : 0] : 0;
  function fresh() { putAway(); hush(); deal = gone = hop = null; me.hike = null; out = []; selling = []; busy = 0; tips = 0; tab = 'things'; stock(); save.stuff = (save.stuff || []).filter(s => GOODS[s?.kind]); }
  return {GOODS, page, tick, fresh, things, action, key, putAway, rimsOn, rolling, pace, loud, SONGS, quick: () => save.stuff.some(s => s.kind === 'boots' && s.on) ? 1.15 : 1, busy: () => !!me.tool && !busy, off: () => rolling() ? 'Get off (F)' : 'Put it away (F)', unlist, meeting: car => deal?.item?.car === car, delivered: () => { gone = null; }, goal: () => deal && !race ? {x: deal.at.x, y: deal.at.y, r: 95} : null,
    cars: () => [deal?.car, gone?.car].filter(Boolean), folks: () => [deal?.folk, gone?.folk].filter(Boolean), placed: () => [...out, ...mates().flatMap(m => m.gone ? [] : m.gear || [])]};
})();

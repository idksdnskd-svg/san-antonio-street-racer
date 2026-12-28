'use strict';
// Everything you carry: the item bar at the bottom of the screen, the inventory (I) and the guns you own.
// Items are kept in save.bag as [{id, n}]. Guns are ids in save.guns, and save.gun is the one you draw
pack = (() => {
  const SLOTS = 6, MOST = 24, box = $('hotbar'), slab = (c, x, y, w, h, q) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); };

  // ---------- What there is. Pictures are drawn around 0, 0 and are about 40 wide ----------
  const ITEMS = {}, define = (id, item) => { ITEMS[id] = {kind: 'gear', max: 9, heal: 0, zip: 0, info: '', ...item}; }; // kind: food is eaten or used up, ammo feeds a gun, gear is only carried
  // name, price, health, boost, what it says, picture, then the shape and two colors it has in your hand. An item with sips takes that many goes to finish, and then calls empty()
  const food = (id, [name, price, heal, zip, info, pic, ...hand]) => define(id, {kind: 'food', name, price, heal, zip, info, pic, hand});
  const DRAW = { // [picture] makers for the things that stores sell
    cup: (c, top) => () => { P('#ffffffd0', -10, -14, 10, -14, 7, 17, -7, 17); P(c, -9, -10, 9, -10, 6.4, 15, -6.4, 15); slab(top, -12, -17, 24, 5, 2); R('#fff', 3, -26, 2, 12); },
    can: (c, band) => () => { slab(c, -9, -18, 18, 36, 4); R(band, -9, -5, 18, 9); R('#d5dadd', -7, -20, 14, 3); }, bottle: (c, band) => () => { slab(c, -8, -9, 16, 28, 4); R(c, -3.5, -18, 7, 10); R('#fff', -4, -21, 8, 4); R(band, -8, 0, 16, 9); },
    bag: (c, band) => () => { P(c, -13, -16, 13, -16, 15, 17, -15, 17); R('#ffffff50', -13, -16, 26, 3); slab(band, -10, -6, 20, 14, 3); }, plate: (...dots) => () => { g.fillStyle = '#f7f3ea'; g.beginPath(); g.ellipse(0, 7, 21, 10, 0, 0, TAU); g.fill(); dots.forEach((d, i) => C(d, -11 + i % 5 * 5.5, 4 - i % 3 * 5, 5)); },
    bun: (fill, leaf) => () => { slab('#d99a4e', -17, -14, 34, 12, 8); slab(leaf, -18, -3, 36, 4, 2); slab(fill, -17, 1, 34, 8, 3); slab('#d99a4e', -17, 9, 34, 7, 4); }, aid: () => { slab('#f4f2ec', -17, -12, 34, 26, 4); slab('#d5d0c4', -6, -17, 12, 6, 2); R('#d42a2a', -3, -7, 6, 17); R('#d42a2a', -8.5, -1.5, 17, 6); },
    box: (c, tip) => () => { slab(c, -17, -5, 34, 20, 3); R('#ffffff40', -17, 1, 34, 5); for (let i = 0; i < 5; i++) { slab('#d8a640', -14 + i * 6, -16, 4.4, 13, 1.5); C(tip, -11.8 + i * 6, -16, 2.2); } }};
  food('snack', ['Snack and a drink', 6, .5, 0, 'Half your health', DRAW.bag('#ff7a2f', '#ffe14a'), 'round', '#ff7a2f', '#ffe14a']);
  food('aid', ['First aid kit', 15, 1, 0, 'Full health', DRAW.aid, 'round', '#f4f2ec', '#d42a2a']);
  food('energy', ['Energy drink', 8, 0, 1, 'Fills the boost bar', DRAW.can('#2fd0c5', '#17161a'), 'cup', '#2fd0c5', '#17161a']);
  for (const [id, name, price, box, c, tip] of [['a357', '.357 rounds', 15, 24, '#7a3b1e', '#c9793a'], ['shells', 'Shotgun shells', 12, 12, '#1f6b3a', '#c4182a'], ['a308', '.308 rounds', 16, 10, '#23405c', '#c9793a'], ['a223', '.223 rounds', 25, 60, '#4a4f3a', '#c9793a']]) define(id, {kind: 'ammo', name, price, box, max: 240, info: 'Ammo', pic: DRAW.box(c, tip)});

  // ---------- Guns. power: how hard one bullet hits. range: how far it flies. rate: seconds between shots ----------
  const long = (stock, metal, extra) => () => { g.save(); g.rotate(-.5); P(stock, -21, -2, -7, -3, -5, 3, -20, 8); R(metal, -8, -4, 29, 3.4); slab(metal, -8, -4, 12, 6, 1); extra?.(); g.restore(); }, short = (metal, grip, drum) => () => { g.save(); g.rotate(-.2); slab(metal, -11, -9, 27, 8, 2); P(grip, -11, -2, -3, -2, -6, 14, -15, 13); if (drum) C('#aeb7bc', 0, -4, 5.5); R(metal, -2, 0, 2, 5); g.restore(); };
  const GUNS = {
    pistol: {name: 'Pistol', price: 0, power: 1, range: 715, rate: .2, info: 'Never runs out', pic: short('#8a92a0', '#4d525c')}, revolver: {name: 'Six-shooter', price: 250, power: 2, range: 800, rate: .42, ammo: 'a357', info: 'Slow, and hits twice as hard', pic: short('#8d969b', '#7a4a2e', true)},
    shotgun: {name: 'Pump shotgun', price: 450, power: 1, pellets: 6, spread: .2, range: 420, rate: .85, ammo: 'shells', info: 'Six pellets. Best up close', pic: long('#a5653a', '#8a92a0', () => slab('#a5653a', 6, -1, 10, 4, 1.5))},
    rifle: {name: 'Deer rifle', price: 700, power: 4, range: 1450, rate: 1.1, ammo: 'a308', scope: .42, info: 'One big shot from far away', pic: long('#b5793f', '#8a92a0', () => { slab('#c3cad2', -5, -10, 14, 4, 2); R('#c3cad2', -2, -7, 2, 3); R('#c3cad2', 5, -7, 2, 3); })}, carbine: {name: 'Ranch carbine', price: 1200, power: 1, range: 950, rate: .1, ammo: 'a223', info: 'Fast, and goes through ammo', pic: long('#8a9068', '#a3abb5', () => P('#a3abb5', -1, 1, 5, 1, 7, 11, 1, 11))}};
  const arm = (id, q) => { GUNS[id] = {id, pellets: 1, spread: 0, speed: 1300, ...q}; }; for (const id in GUNS) arm(id, GUNS[id]); // arsenal.js adds more
  const owned = () => { const l = save.guns ||= ['pistol']; if (!l.includes('pistol')) l.unshift('pistol'); return l.filter(id => GUNS[id]); }, owns = id => owned().includes(id), gun = () => GUNS[owns(save.gun) ? save.gun : 'pistol'], rounds = (q = gun()) => q.ammo ? count(q.ammo) : Infinity;
  function give(id) { if (!GUNS[id] || owns(id)) return; owned(); save.guns.push(id); save.gun = id; }
  let dry = -9;
  function fire() { // one pull of the trigger: the gun that went off, or null when it is empty
    const q = gun(); if (!q.ammo || take(q.ammo, 1)) return q; if (au && clock - dry > .4) note(au.fx, au.ctx.currentTime, 900, .08, .04, 'square', .002); if (clock - dry > 4) say('Out of ' + ITEMS[q.ammo].name.toLowerCase(), 'Gun stores and Bass Pro Shops sell more.', 3); dry = clock; return null;
  }
  const bullets = (q, x, y, a) => Array.from({length: q.pellets}, (_, i) => { const turn = q.pellets > 1 ? (i / (q.pellets - 1) - .5) * q.spread + rand(.03) - .015 : q.wild ? rand(q.wild) - q.wild / 2 : 0; return {x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, a: a + turn, life: q.range / q.speed, power: q.power, gun: q.id}; });

  // ---------- Putting things in and taking them out ----------
  const bag = () => save.bag ||= [], find = id => bag().find(q => q.id === id), count = id => find(id)?.n || 0;
  const room = id => { const s = find(id), {max} = ITEMS[id]; return s ? max - s.n : bag().length < MOST ? max : 0; }; // how many more fit
  function add(id, n = 1) { if (!ITEMS[id]) return 0; n = Math.min(n, room(id)); if (n < 1) return 0; const s = find(id); if (s) s.n += n; else bag().push({id, n}); return n; }
  function take(id, n = 1) { const s = find(id); if (!s || s.n < n) return false; if ((s.n -= n) < 1) bag().splice(bag().indexOf(s), 1); delete s.sips; return true; }
  const row = (id, price = ITEMS[id].price) => { const q = ITEMS[id], n = q.box || 1, fits = room(id) >= n; return {pic: q.pic, name: q.box ? `${q.name}, box of ${q.box}` : q.name, info: q.info + (count(id) ? `. You have ${count(id)}` : ''), button: fits ? 'Buy $' + price : 'Bag is full', off: !fits || save.cash < price, run: () => { save.cash -= price; add(id, n); chime([660, 880]); draw(); }}; }; // a line in a store's menu
  const gunRow = id => { const q = GUNS[id], mine = owns(id); return {pic: q.pic, name: q.name, info: q.info + (q.ammo ? `. Takes ${ITEMS[q.ammo].name.toLowerCase()}` : ''), button: mine ? 'Yours' : 'Buy $' + q.price, off: mine || save.cash < q.price, run: () => { save.cash -= q.price; give(id); if (q.ammo) add(q.ammo, ITEMS[q.ammo].box); chime([523, 659, 880]); say(q.name, `${q.ammo ? 'It comes with one box of ammo. ' : ''}Hold C to change guns.`, 4); draw(); }}; };

  // ---------- The bar: the first six things you can eat or drink ----------
  let sel = -1, eating = 0, shownAs = '';
  const bar = () => bag().filter(s => ITEMS[s.id]?.kind === 'food').slice(0, SLOTS), held = () => { const s = !me.gun && !me.swim && !me.fight && bar()[sel]; return s ? {id: s.id, hand: ITEMS[s.id].hand, bite: eating ? clamp((clock - eating) / .9, 0, 1) : 0} : null; };
  const flat = (pic, size) => { const c = document.createElement('canvas'), old = g; c.width = c.height = size; g = c.getContext('2d'); g.translate(size / 2, size / 2 + size * .05); g.scale(size / 58, size / 58); pic?.(); g = old; return c; };
  function draw() {
    const list = bar(), key = JSON.stringify([list, sel, !!eating]); if (key === shownAs) return; shownAs = key; if (sel >= list.length) sel = -1; box.hidden = !list.length; document.body.classList.toggle('bagged', !!list.length); const at = [...box.children].indexOf(document.activeElement);
    const kids = Array.from({length: SLOTS}, (_, i) => { const s = list[i], b = document.createElement('button'); b.className = 'slot' + (i === sel ? ' on' : ''); b.append(Object.assign(document.createElement('i'), {textContent: i + 1})); if (!s) { b.disabled = true; b.setAttribute('aria-label', `Slot ${i + 1}, empty`); return b; } const q = ITEMS[s.id]; b.append(flat(q.pic, 96)); if (s.n > 1) b.append(Object.assign(document.createElement('b'), {textContent: 'x' + s.n})); b.title = q.name; b.setAttribute('aria-label', `${q.name}, ${s.n} left`); b.setAttribute('aria-pressed', i === sel); b.onclick = e => { i === sel ? use() : pickUp(i); if (e.detail) b.blur(); }; return b; });
    if (list[sel]) { const b = document.createElement('button'), sips = ITEMS[list[sel].id].sips, text = sips ? `Take a sip, ${sips - (list[sel].sips || 0)} left (U)` : `Use ${ITEMS[list[sel].id].name} (U)`; b.className = 'use'; b.textContent = eating ? sips ? 'Drinking' : 'Eating' : controls?.words(text) ?? text; b.disabled = !!eating; b.onclick = e => { use(); if (e.detail) b.blur(); }; kids.push(b); } box.replaceChildren(...kids); if (at >= 0) box.children[Math.min(at, kids.length - 1)]?.focus();
  }
  function pickUp(i) { if (eating || !bar()[i]) return; sel = i === sel ? -1 : i; if (sel >= 0) { me.gun = false; chime([420]); } draw(); }
  function hold(id) { if (eating || !find(id)) return; let i = bar().findIndex(s => s.id === id); if (i < 0) { const s = find(id); bag().splice(bag().indexOf(s), 1); bag().unshift(s); i = 0; } sel = i; me.gun = false; draw(); } // puts it in your hand, and on the bar if it was not there
  function use() { if (!bar()[sel] || eating || air?.busy() || street?.busy() || me.swim) return; me.gun = false; eating = clock || .001; draw(); }
  function eat(id) { const q = ITEMS[id]; if (!take(id)) return; story?.ate(6 + q.heal * 14 + q.zip * 10); health = Math.min(1, health + q.heal); me.boost = Math.min(1, me.boost + q.zip); chime([660, 880]); say(q.name, health >= 1 ? 'You are at full health.' : q.heal ? 'That helped. You feel better.' : 'Your boost is full.', 2.5); }
  function finish() { eating = 0; const s = bar()[sel]; if (!s) return; const q = ITEMS[s.id]; if (q.sips) { s.sips = (s.sips || 0) + 1; if (s.sips < q.sips) { chime([520]); return draw(); } take(s.id); q.empty?.(); } else eat(s.id); if (!find(s.id)) sel = -1; draw(); }
  function tick() { if (eating && clock - eating > .9) finish(); if (me.gun && sel >= 0) { sel = -1; eating = 0; } bars?.tick(); draw(); }

  // ---------- The inventory: a grid of everything you have. Pick one to see what it does ----------
  let at = '';
  const water = (a, b) => () => { g.fillStyle = a; g.beginPath(); g.ellipse(-3, 0, 15, 8, 0, 0, TAU); g.fill(); P(a, 9, 0, 20, -8, 20, 8); g.fillStyle = b; g.beginPath(); g.ellipse(-4, 3, 11, 4, 0, 0, TAU); g.fill(); C('#111', -12, -2, 1.5); }, paw = () => { for (const [x, y, q] of [[0, 6, 9], [-12, -3, 4.5], [-4.5, -10, 4.5], [4.5, -10, 4.5], [12, -3, 4.5]]) C('#b98a5a', x, y, q); };
  const pounds = l => `${l.length} ${l.length > 1 ? 'catches' : 'catch'}, worth $${l.reduce((n, f) => n + (f.value || 0), 0)}. ${l.map(f => `${f.name} ${f.lb} lb`).join(', ')}`;
  function things() { // [key, name, how many, picture, what it says, [button, what it does]...]
    const list = owned().map(id => { const q = GUNS[id], now = gun() === q; return {key: 'gun' + id, name: q.name, n: q.ammo ? rounds(q) : '', pic: q.pic, on: now, info: q.info + (q.ammo ? `. ${rounds(q)} ${ITEMS[q.ammo].name.toLowerCase()}` : ''), acts: now ? [] : [['Carry this gun', () => { save.gun = id; reload = Math.max(reload, .3); }]]}; });
    for (const s of bag()) { const q = ITEMS[s.id]; if (!q) continue; list.push({key: s.id, name: q.name, n: s.n, pic: q.pic, info: q.info, acts: [...(q.kind === 'food' ? [q.sips ? ['Hold it', () => hold(s.id), true] : ['Use it', () => eat(s.id)]] : []), [q.box ? 'Drop them all' : 'Drop one', () => take(s.id, q.box ? s.n : 1)]]}); }
    if (save.bait) list.push({key: 'bait', name: 'Shrimp', n: save.bait, pic: () => { for (const [x, y] of [[-8, 3], [7, -5]]) { g.strokeStyle = '#e7906a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, 7, .6, 4.4); g.stroke(); } }, info: 'Bait. One is used each time you fish', acts: []});
    if (save.weed) list.push({key: 'weed', name: 'Weed', n: save.weed, pic: () => { slab('#cfe8b4', -14, -15, 28, 31, 4); R('#4e8c4a', -14, -15, 28, 7); for (const [x, y] of [[-6, 3], [6, 1], [0, 9]]) C('#5fa257', x, y, 6); }, info: 'Sell it to people with a green dot', acts: []});
    if (save.fish?.length) list.push({key: 'fish', name: 'Fish', n: save.fish.length, pic: water('#b5603a', '#e8c8a4'), info: pounds(save.fish) + '. Sell them at the bait shop or Bass Pro Shops', acts: []});
    if (save.game?.length) list.push({key: 'game', name: 'Game', n: save.game.length, pic: paw, info: pounds(save.game) + '. Sell it at a gun store or Bass Pro Shops', acts: []});
    list.push(...(market?.things() || [])); return list; // what you bought on Marketplace
  }
  function show() {
    if (phone?.shown()) phone.close(); const list = things(), now = list.find(q => q.key === at) || list[0]; at = now.key; openMenu('Inventory', `$${save.cash}`, []);
    const grid = document.createElement('div'), note = document.createElement('div'), acts = document.createElement('div'); grid.className = 'tiles'; note.className = 'about'; acts.className = 'acts'; $('rows').className = 'pack';
    grid.append(...list.map(q => { const b = document.createElement('button'); b.className = 'tile' + (q === now ? ' on' : '') + (q.on ? ' mine' : ''); b.dataset.key = q.key; b.append(flat(q.pic, 96)); if (q.n !== '') b.append(Object.assign(document.createElement('b'), {textContent: q.n})); b.setAttribute('aria-label', q.name + (q.n === '' ? '' : ', ' + q.n)); b.setAttribute('aria-pressed', q === now); b.onclick = () => { at = q.key; show(); }; return b; }));
    note.append(Object.assign(document.createElement('b'), {textContent: now.name + (now.on ? ', in your hand when you draw' : '')}), now.info); acts.append(...now.acts.map(([text, run, shut]) => Object.assign(document.createElement('button'), {textContent: text, onclick: () => { run(); draw(); hud(); shut ? closeMenu() : show(); }}))); $('rows').replaceChildren(grid, note, acts);
    grid.querySelector('.on').focus({preventScroll: true}); grid.querySelector('.on').scrollIntoView({block: 'nearest'});
  }
  const open = () => !$('menu').hidden && $('rows').className === 'pack', toggle = () => { if (open()) return closeMenu(); if (!$('menu').hidden || air?.busy() || street?.busy() || campus?.busy() || boss?.busy()) return; at = ''; show(); };
  function menuKey(e) { // true when the key was for the inventory
    if (!open()) return false; if (e.code === 'KeyI') { if (!e.repeat) closeMenu(); return true; } const way = {ArrowDown: 'down', KeyS: 'down', ArrowUp: 'up', KeyW: 'up', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right'}[e.code]; if (!way) return false; e.preventDefault(); controls.walk($('menu'), way); return true;
  }
  function key(e) { if (e.code === 'KeyI') { toggle(); return true; } const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (n && bar()[n[1] - 1]) { pickUp(n[1] - 1); return true; } if (e.code === 'KeyU' && bar()[sel]) { use(); return true; } return false; }
  $('sack').onclick = e => { toggle(); e.currentTarget.blur(); };
  return {ITEMS, GUNS, DRAW, define, arm, food, add, take, count, room, row, gunRow, owned, owns, gun, give, rounds, fire, bullets, bar, held, draw, tick, key, menuKey, toggle, pickUp, hold, use, status: () => me.gun && gun().ammo ? `${gun().name}, ${rounds()} left` : '', fresh: () => { sel = -1; eating = 0; shownAs = ''; draw(); }};
})();

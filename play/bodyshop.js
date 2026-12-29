'use strict';
// Lone Star Customs, the body shop in every big city: paint, bumpers, rims, spoilers, hoods, liveries and more, for a car you own.
// What can be bought is in carlooks.js, and cars.js draws it. What you did to a car is kept in save.tuned, by its place in CARS: {color, mods, own}. own: everything you ever bought for it, which stays yours
bodyshop = (() => {
  const TABS = { // tab: [name, where the camera stands: around the car, how high, how close]
    color: ['Paint', .72, .26, 1], finish: ['Finish', .72, .26, 1], livery: ['Livery', 1.05, .3, 1], ink: ['Livery color', 1.05, .3, 1], rims: ['Rims', 1.3, .12, .8], tone: ['Rim color', 1.3, .12, .8], front: ['Front bumper', .42, .16, .72], rear: ['Rear bumper', Math.PI - .42, .18, .72], skirt: ['Skirts', 1.1, .14, .9], wing: ['Spoiler', Math.PI - .7, .3, .85], hood: ['Hood', .5, .5, .8], tips: ['Exhaust', Math.PI - .35, .16, .7], drop: ['Ride height', 1.4, .1, 1], tint: ['Windows', 1.1, .26, .9], glow: ['Neon', .8, .3, 1]};
  const PAINTS = [['Snow', '#f4f1ea'], ['Silver', '#b9c0c6'], ['Graphite', '#4b5057'], ['Midnight', '#15161a'], ['Fiesta red', '#c8141e'], ['Maroon', '#5c1420'], ['Burnt orange', '#bf5700'], ['Tangerine', '#ff7a1a'], ['Marigold', '#f2b91f'], ['Lemon', '#f7ea3b'], ['Lime', '#8fbf21'], ['Cactus', '#2f6b3a'], ['Forest', '#173d2a'], ['Teal', '#0f8f8a'], ['Bluebonnet', '#3f55c9'], ['Gulf blue', '#6fb7dd'], ['Royal blue', '#1c4fc4'], ['Navy', '#14233f'], ['Purple', '#6a1fb8'], ['Orchid', '#b04fd0'], ['Hot pink', '#ff3d94'], ['Rose', '#e8a0ad'], ['Sand', '#cdb58a'], ['Coffee', '#4a3020']], RESPRAY = 100, RECOLOR = 40;
  const make = (tag, more = {}, ...kids) => { const e = Object.assign(document.createElement(tag), more); e.append(...kids); return e; };
  let ui = null, tab = 'color', pick = null, turn = .7, high = .26, near = 1; // pick: the piece you are looking at, before you buy it

  // ---------- The car on the lift ----------
  const at = () => save.car, base = () => CARS[at()], kept = () => (save.tuned ||= {})[at()] ||= {color: base().color, mods: '', own: []}, now = () => ({color: save.tuned?.[at()]?.color || base().color, set: {...modsOf(save.tuned?.[at()]?.mods)}});
  const stockOf = k => k === 'livery' ? (base().stripe ? 'Factory stripes' : 'No livery') : k === 'glow' ? 'No neon' : k === 'finish' ? 'Factory gloss' : k === 'wing' && (CAR_LOOKS[base().kind]?.wing || 'none') === 'none' ? 'No spoiler' : 'Factory';
  const choices = k => k === 'color' ? PAINTS.map(([name, c]) => ({id: c, name, price: RESPRAY, swatch: c})) : k === 'ink' ? PAINTS.map(([name, c]) => ({id: c, name, price: RECOLOR, swatch: c})) : [{id: '', name: stockOf(k), price: 0}, ...Object.entries(MODS[k]).filter(([id]) => !(id === 'none' && k !== 'wing' && !(k === 'livery' && base().stripe)) && !(k === 'finish' && id === 'gloss') && !(k === 'wing' && id === 'none' && stockOf(k) === 'No spoiler')).map(([id, [name, price, c]]) => ({id, name, price, swatch: k === 'glow' ? c : null}))];
  const worn = (k, id) => { const q = now(); return k === 'color' ? q.color === id : k === 'ink' ? q.set.ink === id : (q.set[k] || '') === id; }, owns = (k, id) => k !== 'color' && k !== 'ink' && (!id || !MODS[k][id]?.[1] || !!save.tuned?.[at()]?.own?.includes(k + ':' + id)), costs = (k, q) => owns(k, q.id) ? 0 : q.price;
  function dressed(k, id) { // the car as it would look with this piece on it
    const {color, set} = now(), c = {kind: base().kind, stripe: base().stripe, color, empty: true}; if (k === 'color') c.color = id; else if (k) { if (id) set[k] = id; else delete set[k]; } c.mods = modText(set); return c;
  }
  function put(k, id) { // for good
    const c = dressed(k, id), t = kept(); t.color = c.color; t.mods = c.mods; const mine = me.foot ? street?.own() : me; if (mine) Object.assign(mine, {color: c.color, mods: c.mods});
  }

  // ---------- Pictures ----------
  let studio = null, held = null, asked = false; const queue = [], album = new Map(); let booked = false;
  const room = () => { if (studio) return studio; const T = GFX.T, floor = new T.Group(), disc = (r, y, c) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 64), new T.MeshPhongMaterial({color: c, roughness: .35, metalness: .3})); m.position.y = y; floor.add(m); }; disc(56, -.6, '#23252b'); disc(58, -1.2, '#ff3d81'); return studio = {floor}; };
  function shoot(c, a, up, close, canvas, stand) { // one picture of a car, on a canvas
    const {snap, set} = GFX.tailor, {camera} = set(), T = GFX.T, g = new T.Group(), key = [c.kind, c.color, c.stripe, c.mods].join(); if (held?.key !== key) { if (held) view3d.kit.discard(held.m); held = {key, m: GFX.car(c)}; if (held.m.driver) held.m.driver.visible = false; } if (held.m.glow) held.m.glow.visible = !!stand;
    if (stand) { const w = isBike(c) ? .56 : 1; room().floor.scale.set(w, 1, w); g.add(room().floor); } g.add(held.m); const ratio = canvas.width / canvas.height, far = 330 * close * Math.max(1, 1.75 / ratio); camera.fov = 14; camera.aspect = ratio; camera.position.set(Math.cos(a) * Math.cos(up) * far, 11 + Math.sin(up) * far, Math.sin(a) * Math.cos(up) * far); camera.lookAt(0, 10.5, 0); camera.updateProjectionMatrix(); try { snap(g, canvas.width, canvas.height, canvas); } finally { g.remove(held.m); }
  }
  const ready = () => typeof view3d !== 'undefined' && !!view3d?.kit && !view3d.dead && !!GFX?.tailor?.snap;
  function develop() { booked = false; let next; while ((next = queue.shift()) && !next.wanted()); if (!next) return; const {c, view, key, cb} = next; let pic = album.get(key); if (!pic) { pic = make('canvas', {width: 224, height: 128}); const keep = held; held = null; try { shoot(c, ...view, pic, !!modsOf(c.mods).glow && view[0] === .8); } catch (e) { console.error('No picture of', key, e); } if (held) view3d.kit.discard(held.m); held = keep; album.set(key, pic); if (album.size > 140) album.delete(album.keys().next().value); } cb(pic); book(); }
  const book = () => { if (!booked && queue.length) { booked = true; requestAnimationFrame(develop); } };
  function photo(c, view, cb, wanted = () => true) { // a small picture of any car. It is taken when there is time, one a frame
    if (!ready()) return false; const key = [c.kind, c.color, c.stripe, c.mods, view].join(), old = album.get(key); if (old) cb(old); else { queue.push({c: {kind: c.kind, color: c.color, stripe: c.stripe, mods: c.mods, empty: true}, view, key, cb, wanted}); book(); } return true;
  }
  function reflect() { if (asked || !ready()) return; asked = true; requestAnimationFrame(() => { asked = false; if (!ui?.big.isConnected) return; shoot(dressed(pick && tab, pick?.id), turn, high, near, ui.big, true); }); }

  // ---------- The page ----------
  function open(shop) {
    if (stars()) return say('Closed to you', 'Lose the police before you come in.'); if (!me.foot && me.hot) return say('That is not your car', 'We only work on cars you own. Come back in your own.', 5);
    const mine = me.foot ? street?.own() : me; if (!mine || mine.flooded || (me.foot && dist(mine, me) > 900)) return say(mine?.flooded ? 'That car is flooded' : 'Bring your car', mine?.flooded ? 'Get it towed first, then bring it in.' : 'Drive a car you own up to the shop.', 5); if (!base()) return;
    me.vx = me.vy = 0; pick = null; if (!me.foot) paint(me); if (phone?.shown()) phone.close(); openMenu(shop?.name || 'Lone Star Customs', '', []); const bike = isBike(base()), tabs = bike ? ['color'] : Object.keys(TABS); tab = 'color'; if (!bike) [, turn, high, near] = TABS[tab]; else { turn = .72; high = .2; near = .62; }
    const big = make('canvas', {className: 'lift', width: 720, height: 412}), name = make('b'), note = make('span'), go = make('button', {className: 'go', onclick: act}), strip = make('div', {className: 'tabs'}), wall = make('div', {className: 'pieces'}); big.setAttribute('role', 'img'); big.setAttribute('aria-label', 'Your car with the piece you picked'); strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'What to change');
    ui = {big, name, note, go, strip, wall, tabs}; $('rows').className = 'bay'; $('rows').replaceChildren(make('div', {className: 'show'}, big, make('div', {className: 'said'}, name, note), go), make('div', {className: 'shelf'}, strip, wall));
    let from = null; big.onpointerdown = e => { from = [e.clientX, turn, e.clientY, high]; big.setPointerCapture(e.pointerId); e.preventDefault(); }; big.onpointermove = e => { if (from) { turn = from[1] + (e.clientX - from[0]) * .012; high = clamp(from[3] + (e.clientY - from[2]) * .006, .04, 1.2); reflect(); } }; big.onpointerup = big.onpointercancel = () => { from = null; };
    strip.append(...tabs.map(k => make('button', {textContent: TABS[k][0], onclick: () => { tab = k; pick = null; if (!bike) [, turn, high, near] = TABS[k]; fill(); strip.querySelector('[aria-pressed=true]').focus({preventScroll: true}); }}))); fill(); strip.querySelector('[aria-pressed=true]')?.focus({preventScroll: true});
  }
  function fill() {
    [...ui.strip.children].forEach((b, i) => b.setAttribute('aria-pressed', ui.tabs[i] === tab)); ui.strip.querySelector('[aria-pressed=true]')?.scrollIntoView({block: 'nearest', inline: 'nearest'}); const flat = tab === 'color' || tab === 'ink'; ui.wall.classList.toggle('dots', flat); const [, a, up, close] = TABS[tab], page = tab;
    ui.wall.replaceChildren(...choices(tab).map(q => { let face; if (flat) { face = make('i'); face.style.background = q.swatch; } else { face = make('canvas', {width: 224, height: 128}); photo(dressed(tab, q.id), [a, up, close], c => face.getContext('2d').drawImage(c, 0, 0), () => face.isConnected && tab === page); } const b = make('button', {className: 'piece', onclick: e => { if (pick?.id === q.id && !e.detail) return act(); /* a controller or the Enter key: press again to buy */ pick = q; mark(); }}, face, make('b', {textContent: q.name}), make('span')); b.q = q; return b; }));
    if (flat) { const box = make('input', {type: 'color', value: tab === 'color' ? now().color : now().set.ink || '#ff3d81'}), any = make('label', {className: 'piece any'}, box, make('b', {textContent: 'Any color'}), make('span', {textContent: '$' + (tab === 'color' ? RESPRAY : RECOLOR)})); box.oninput = () => { pick = {id: box.value.toLowerCase(), name: 'Your own color', price: tab === 'color' ? RESPRAY : RECOLOR}; mark(); }; ui.wall.append(any); } ui.wall.scrollTop = 0; mark();
  }
  function mark() {
    for (const b of ui.wall.children) { const q = b.q; if (!q) continue; const cost = costs(tab, q); b.classList.toggle('on', pick?.id === q.id); b.setAttribute('aria-pressed', pick?.id === q.id); b.classList.toggle('mine', worn(tab, q.id)); b.lastChild.textContent = worn(tab, q.id) ? 'On your car' : cost ? '$' + cost : q.id ? 'Yours' : 'Free'; }
    const bare = tab === 'ink' && !(now().set.livery && now().set.livery !== 'none') && !base().stripe; ui.go.hidden = !pick; if (!pick) { ui.name.textContent = base().name; ui.note.textContent = bare ? 'Pick a livery first, and then its color.' : `You have $${save.cash}. Drag the picture to turn your car.`; }
    else { const cost = costs(tab, pick), on = worn(tab, pick.id), short = cost - save.cash; ui.name.textContent = pick.name; ui.note.textContent = on ? 'This is on your car now.' : short > 0 ? `$${cost}. You need $${short} more.` : cost ? `You have $${save.cash}.` : 'Yours already. No charge.'; ui.go.textContent = on ? 'On your car' : cost ? `Buy for $${cost}` : 'Put it on'; ui.go.disabled = on || short > 0 || bare; }
    reflect();
  }
  function act() {
    if (!pick || worn(tab, pick.id)) return; const cost = costs(tab, pick); if (save.cash < cost) return; save.cash -= cost; const t = kept(); if (cost && tab !== 'color' && tab !== 'ink') t.own.push(tab + ':' + pick.id); put(tab, pick.id); chime([523, 659, 988]); hud(); const was = tab; mark(); if (was !== 'color') for (const k of album.keys()) if (album.size > 90) album.delete(k); if (ui.go.disabled) ui.wall.querySelector('.on')?.focus({preventScroll: true});
  }
  function menuKey(e) {
    if ($('menu').hidden || $('rows').className !== 'bay' || e.target.type === 'color') return false; const way = {ArrowDown: 'down', KeyS: 'down', ArrowUp: 'up', KeyW: 'up', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right'}[e.code]; if (!way) return false; e.preventDefault(); controls.walk($('menu'), way); return true;
  }
  const VIEW = [.95, .16, 1], picture = (c, cb, wanted) => photo(c, isBike(c) ? [1.2, .1, .62] : VIEW, cb, wanted); // for the menus
  return {open, menuKey, picture, shops: SHOPS.filter(p => p.type === 'custom')};
})();

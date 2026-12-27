'use strict';
// Candela's, the beach-style food stop on New Braunfels Ave, and the item bar that holds what you buy there
candelas = (() => {
  const spot = SHOPS.find(p => p.room === 'candelas'), SLOTS = 6, STACK = 9, box = $('hotbar');
  const cup = (c, top, fruit) => () => { P('#ffffffd0', -10, -10, 10, -10, 7, 17, -7, 17); P(c, -9, -6, 9, -6, 6.4, 15, -6.4, 15); C(top, -4, -11, 6); C(top, 5, -11, 6); C(top, 0, -15, 6); R('#fff', 4, -26, 2, 14); if (fruit) C(fruit, -6, -15, 3); }, tray = (c, ...dots) => () => { P('#e9e4da', -20, -2, 20, -2, 15, 13, -15, 13); P('#d42a2a', -19, 2, 19, 2, 17, 7, -17, 7); dots.forEach((d, i) => C(d, -14 + i % 7 * 4.7, -4 - (i % 3) * 3.4, 4)); };
  const taco = () => { for (const x of [-10, 4]) { g.fillStyle = '#f0c869'; g.beginPath(); g.arc(x + 3, 8, 13, Math.PI, TAU); g.fill(); C('#7a4a30', x - 3, -2, 3); C('#6fae4a', x + 3, -4, 3.4); C('#d8452f', x + 8, -1, 3); g.fillStyle = '#d9a63f'; g.beginPath(); g.arc(x + 3, 10, 11.5, Math.PI, TAU); g.fill(); } };
  // name, price, health, boost, what it says, picture, shape and colours in your hand
  const FOOD = {
    tacos: ['Barbacoa tacos', 7, .8, 0, 'Two tacos with cilantro and onion', taco, 'tray', '#f0c869', '#6fae4a'], elote: ['Elote in a cup', 5, .5, .1, 'Corn, mayo, cheese and chile', cup('#f7e08a', '#f4d03f', '#c0392b'), 'cup', '#f7e08a', '#fff3c0'], mangonada: ['Mangonada', 6, .4, .5, 'Mango, chamoy and Tajin', cup('#ffb020', '#ff8c1a', '#c0261e'), 'cup', '#ffb020', '#d8391f'],
    raspa: ['Rainbow raspa', 4, .2, .4, 'Shaved ice in three flavors', cup('#4fb4ff', '#ff4f8b', '#ffe14a'), 'cup', '#4fb4ff', '#ff4f8b'], chips: ['Hot chips and cheese', 5, .3, .6, 'Spicy, crunchy and messy', tray('#d42a2a', '#e0361f', '#ffb52e', '#e0361f', '#c9281a', '#ffc94a', '#e0361f', '#ffb52e'), 'tray', '#e0361f', '#ffc94a'],
    burger: ['Candela burger', 9, 1, 0, 'Bacon, avocado and jalapeno. Full health', () => { slab('#d99a4e', -17, -14, 34, 12, 8); slab('#6fae4a', -18, -3, 36, 4, 2); slab('#ffc94a', -17, 0, 34, 3, 1); slab('#6b3f28', -17, 3, 34, 6, 3); slab('#d99a4e', -17, 9, 34, 7, 4); for (let i = 0; i < 5; i++) R('#f6e3b8', -11 + i * 5, -11 + i % 2 * 2, 2, 1.4); }, 'round', '#d99a4e', '#6fae4a'],
    fresca: ['Watermelon agua fresca', 4, .1, .8, 'Ice cold. Most of your boost back', cup('#ff5f6e', '#ffd0d4', '#3f9a4a'), 'cup', '#ff5f6e', '#d9f2ff'], fruit: ['Fruit cup', 6, .6, .2, 'Mango, pineapple and cucumber with lime', cup('#ffd23f', '#8fd14f', '#ff7a2f'), 'cup', '#ffd23f', '#8fd14f']};
  const slab = (c, x, y, w, h, q) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); };
  let sel = -1, eating = 0, shownAs = '';
  const bag = () => save.bag ||= [], room = id => { const s = bag().find(q => q.id === id); return s ? s.n < STACK : bag().length < SLOTS; }, held = () => !me.gun && !me.swim && !me.fight && bag()[sel] ? {food: FOOD[bag()[sel].id], id: bag()[sel].id, bite: eating ? clamp((clock - eating) / .9, 0, 1) : 0} : null;
  const flat = (id, size) => { const c = document.createElement('canvas'), old = g; c.width = c.height = size; g = c.getContext('2d'); g.translate(size / 2, size / 2 + size * .05); g.scale(size / 58, size / 58); FOOD[id][5](); g = old; return c; };

  // ---------- The bar ----------
  function draw() {
    const list = bag(), key = JSON.stringify([list, sel, !!eating]); if (key === shownAs) return; shownAs = key; if (sel >= list.length) sel = -1; box.hidden = !list.length; document.body.classList.toggle('bagged', !!list.length); const at = [...box.children].indexOf(document.activeElement);
    const kids = Array.from({length: SLOTS}, (_, i) => { const s = list[i], b = document.createElement('button'); b.className = 'slot' + (i === sel ? ' on' : ''); b.append(Object.assign(document.createElement('i'), {textContent: i + 1})); if (!s) { b.disabled = true; b.setAttribute('aria-label', `Slot ${i + 1}, empty`); return b; } b.append(flat(s.id, 96)); if (s.n > 1) b.append(Object.assign(document.createElement('b'), {textContent: 'x' + s.n})); b.title = FOOD[s.id][0]; b.setAttribute('aria-label', `${FOOD[s.id][0]}, ${s.n} left`); b.setAttribute('aria-pressed', i === sel); b.onclick = e => { i === sel ? use() : pickUp(i); if (e.detail) b.blur(); }; return b; });
    if (list[sel]) { const b = document.createElement('button'); b.className = 'use'; b.textContent = eating ? 'Eating' : (controls?.words(`Use ${FOOD[list[sel].id][0]} (U)`) ?? `Use ${FOOD[list[sel].id][0]} (U)`); b.disabled = !!eating; b.onclick = e => { use(); if (e.detail) b.blur(); }; kids.push(b); } box.replaceChildren(...kids); if (at >= 0) box.children[Math.min(at, kids.length - 1)]?.focus();
  }
  function pickUp(i) { if (eating || !bag()[i]) return; sel = i === sel ? -1 : i; if (sel >= 0) { me.gun = false; chime([420]); } draw(); }
  function use() { if (!bag()[sel] || eating || air?.busy() || street?.busy() || me.swim) return; me.gun = false; eating = clock || .001; draw(); }
  function finish() { eating = 0; const s = bag()[sel]; if (!s) return; const [name, , heal, zip] = FOOD[s.id]; health = Math.min(1, health + heal); me.boost = Math.min(1, me.boost + zip); if (--s.n < 1) { bag().splice(sel, 1); sel = -1; } chime([660, 880]); say(name, health >= 1 ? 'Delicious. You are at full health.' : 'That helped. You feel better.', 2.5); draw(); }
  function tick() { if (eating && clock - eating > .9) finish(); if (me.gun && sel >= 0) { sel = -1; eating = 0; } draw(); }
  function key(e) { const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (n && bag()[n[1] - 1]) { pickUp(n[1] - 1); return true; } if (e.code === 'KeyU' && bag()[sel]) { use(); return true; } return false; }

  // ---------- Ordering, inside or from your car ----------
  function order() {
    openMenu("Candela's", `You have $${save.cash}. Your food goes into the bar at the bottom of the screen. Pick a slot with 1 to ${SLOTS}, then press U to use it.`, Object.entries(FOOD).map(([id, [name, cost, , , info, pic]]) => ({pic, name, info, button: room(id) ? 'Buy $' + cost : 'Bar is full', off: save.cash < cost || !room(id), run: () => { save.cash -= cost; const s = bag().find(q => q.id === id); if (s) s.n++; else bag().push({id, n: 1}); chime([660, 880]); draw(); }})), order);
  }
  const action = () => spot && !me.foot && !race && !stars() && Math.abs(me.x - spot.x) < 230 && Math.abs(me.y - spot.y - 70) < 150 && Math.hypot(me.vx, me.vy) < 160 ? {label: 'Order at the window', run: () => { me.vx = me.vy = 0; order(); }} : null;

  // ---------- The crew out front, waving people in ----------
  const crew = spot ? [[-52, 66, '#ff5f8f', SKIN[1], '#2a1a14', 0], [58, 70, '#ffb52e', SKIN[2] || SKIN[0], '#5a3018', 1.3], [92, 58, '#22b8b0', SKIN[0], '#17120f', 2.4]].map(([x, y, shirt, skin, hair, off]) => ({x: spot.x + x, y: spot.y + y, a: Math.PI / 2, step: 0, shirt, skin, hair, cut: 'long', style: 'dress', off})) : [];
  function folks() { if (inside || !spot || dist(me, spot) > 1100) return []; for (const c of crew) { const d = dist(c, me); if (d < 420) c.a += angle(Math.atan2(me.y - c.y, me.x - c.x) - c.a) * .08; c.act = d < 420 && (clock + c.off) % 4 < 2.2 ? 'wave' : null; } return crew; }
  for (const id of ['bar', 'stats']) new ResizeObserver(() => document.body.style.setProperty('--' + id, $(id).offsetHeight + 'px')).observe($(id)); // what sits above the bar, and under the speedometer
  return {order, action, folks, tick, key, draw, held, FOOD, spot, pickUp, use, fresh: () => { sel = -1; eating = 0; shownAs = ''; draw(); }};
})();

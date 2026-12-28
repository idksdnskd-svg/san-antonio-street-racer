'use strict';
// The gun store, Bass Pro Shops, Twin Peaks, Valero and H-E-B: their rooms, and what they sell.
// index.html places them in the city, stores3d.js draws them in 3D, and what you buy goes into the inventory in items.js
stores = (() => {
  const {cup, can, plate, bun, bag, bottle} = pack.DRAW, shirt = (c, more = {}) => ({shirt: c, ...more});

  // ---------- Rooms ----------
  Object.assign(ROOMS, {
    guns: {name: 'Lone Star Guns', wall: '#d5c09a', trim: '#4a4f3a', floor: ['wood', '#9c7048', '#8f6540'], people: [[250, 46, 1.57, shirt('#4a4f3a', {beard: true})], [400, 46, 1.57, shirt('#23252b')], [96, 270, 0]],
      items: [['gunwall', 130, 0, 380, 14, 'guns'], ['guncase', 150, 80, 340, 40, 'guns'], ['ammo', 70, 200, 150, 34, 'guns'], ['ammo', 420, 200, 150, 34, 'guns'], ['guncase', 240, 290, 160, 40, 'guns'], ['safe', 20, 10, 50, 40], ['trophy', 536, 0, 70, 10], ['plant', 20, 370, 30, 30], ['plant', 590, 370, 30, 30]]},
    basspro: {name: 'Bass Pro Shops', wall: '#d9c49b', trim: '#2f5a3a', floor: ['wood', '#a87a50', '#996d46'], people: [[560, 150, 3.14, shirt('#2f5a3a')], [560, 220, 3.14, shirt('#2f5a3a')], [180, 175, .4], [330, 330, 2.6]],
      items: [['gunwall', 30, 0, 170, 14, 'bass'], ['trophy', 250, 0, 160, 10], ['rods', 450, 0, 160, 20, 'bass'], ['counter', 490, 110, 44, 150, 'bass'], ['rack', 40, 80, 100, 40, 'bass'], ['ammo', 40, 170, 100, 34, 'bass'], ['fishtank', 215, 130, 210, 74], ['bassboat', 60, 285, 200, 62], ['bear', 574, 330, 44, 44], ['pine', 20, 370, 30, 30], ['pine', 430, 340, 30, 30]]},
    twinpeaks: {name: 'Twin Peaks', wall: '#a87b52', trim: '#7a3b1e', floor: ['wood', '#8a5d3b', '#7d5233'], people: [[250, 46, 1.57, shirt('#b3202a')], [390, 46, 1.57, shirt('#23252b')], [92, 224, 0], [552, 334, 3.1]],
      items: [['bottles', 180, 0, 280, 24], ['counter', 160, 78, 320, 40, 'peaks'], ['tvs', 20, 0, 130, 26, 'tv'], ['hearth', 500, 0, 110, 34], ['table', 120, 200, 64, 50], ['table', 288, 230, 64, 50], ['table', 456, 200, 64, 50], ['table', 120, 310, 64, 50], ['table', 456, 310, 64, 50], ['juke', 24, 90, 46, 34, 'juke'], ['pine', 20, 370, 30, 30], ['pine', 590, 370, 30, 30]]},
    valero: {name: 'Valero', wall: '#e3eef0', trim: '#00708a', floor: ['tile', '#dfe0da', '#cfd2cc'], people: [[560, 180, 3.14, shirt('#00708a')], [220, 200, .6]],
      items: [['fridge', 20, 0, 90, 34, 'valero'], ['fridge', 116, 0, 90, 34, 'valero'], ['fridge', 212, 0, 90, 34, 'valero'], ['coffee', 340, 0, 130, 34, 'valero'], ['shelf', 110, 130, 140, 34, 'valero'], ['shelf', 110, 230, 140, 34, 'valero'], ['shelf', 310, 230, 110, 34, 'valero'], ['counter', 490, 100, 44, 160, 'valero'], ['plant', 590, 370, 30, 30], ['plant', 20, 370, 30, 30]]},
    heb: {name: 'H-E-B', wall: '#f5efe2', trim: '#dc1f26', floor: ['tile', '#efe9dc', '#e3dccb'], people: [[470, 296, 1.57, shirt('#dc1f26')], [330, 60, 1.57, shirt('#dc1f26')], [184, 160, .4], [390, 175, 3]],
      items: [['fridge', 20, 0, 90, 34, 'heb'], ['fridge', 116, 0, 90, 34, 'heb'], ['bakery', 240, 70, 180, 36, 'heb'], ['stove', 250, 0, 160, 30], ['fridge', 450, 0, 90, 34, 'heb'], ['fridge', 546, 0, 80, 34, 'heb'], ['stall', 40, 90, 100, 40, 'heb', 0], ['stall', 40, 190, 100, 40, 'heb', 2], ['shelf', 220, 190, 150, 34, 'heb'], ['shelf', 440, 110, 150, 34, 'heb'], ['shelf', 440, 200, 150, 34, 'heb'], ['checkout', 420, 310, 110, 34, 'heb'], ['carts', 24, 330, 80, 46], ['plant', 590, 370, 30, 30]]}
  });

  // ---------- Food and drinks, for the inventory: name, price, health, boost, what it says, picture, and how it looks in your hand ----------
  const MENU = {
    peaks: {lodgeburger: ['Lodge burger', 11, 1, 0, 'Full health', bun('#6b3f28', '#6fae4a'), 'round', '#d99a4e', '#6b3f28'], wings: ['Smoked wings', 9, .8, 0, 'Most of your health', plate('#b5521f', '#c9682a', '#a5441a', '#c9682a', '#b5521f', '#6fae4a'), 'tray', '#b5521f', '#c9682a'], nachos: ['Loaded nachos', 8, .7, 0, 'Most of your health', plate('#f2b93a', '#d8452f', '#f2b93a', '#6fae4a', '#fff3c0', '#f2b93a'), 'tray', '#f2b93a', '#d8452f'],
      float: ['Root beer float', 5, .3, .6, 'Some health and boost', cup('#5b2f1a', '#fff6df'), 'cup', '#5b2f1a', '#fff6df'], sweettea: ['Sweet tea', 3, .1, .7, 'Most of your boost', cup('#b5682a', '#ffe14a'), 'cup', '#b5682a', '#ffe14a']},
    valero: {taquito: ['Breakfast taquito', 3, .4, 0, 'Some health', plate('#e6b96a', '#ffd23f', '#e6b96a', '#c9572b'), 'round', '#e6b96a', '#ffd23f'], gascoffee: ['Large coffee', 2, 0, .6, 'More than half your boost', cup('#4a2a18', '#00708a'), 'cup', '#f4f2ec', '#00708a']},
    heb: {tortillas: ['Butter tortillas', 3, .3, 0, 'Warm, by the dozen', plate('#f3dcae', '#ead09a', '#f3dcae', '#ead09a'), 'round', '#f3dcae', '#ead09a'], brisket: ['Smoked brisket plate', 12, 1, 0, 'Full health', plate('#5b2f1a', '#7a3f22', '#5b2f1a', '#ffe08a', '#6fae4a'), 'tray', '#5b2f1a', '#7a3f22'], pandulce: ['Pan dulce', 2, .2, .2, 'Fresh from the bakery', bag('#f4e2c0', '#ff8fb4'), 'round', '#ff8fb4', '#f4e2c0'], queso: ['Chips and queso', 5, .5, 0, 'Half your health', plate('#f2b93a', '#ffd76a', '#f2b93a', '#e89a2a'), 'tray', '#f2b93a', '#ffd76a'],
      fruitbowl: ['Cut fruit bowl', 5, .5, .1, 'Half your health', plate('#ff5f6e', '#ffd23f', '#8fd14f', '#ff9a2f', '#7b3fa6'), 'tray', '#ff5f6e', '#8fd14f'], redsoda: ['Red soda', 2, .1, .5, 'Half your boost', bottle('#d42a2a', '#ffffff'), 'cup', '#d42a2a', '#ffffff']}
  };
  for (const list of Object.values(MENU)) for (const id in list) pack.food(id, list[id]);

  // ---------- What each store sells ----------
  const money = (more = '') => `You have $${save.cash}.${more}`, food = list => Object.keys(list).map(id => pack.row(id)), basics = ['snack', 'aid', 'energy'];
  const ammo = guns => [...new Set(guns.filter(id => pack.owns(id)).map(id => pack.GUNS[id].ammo).filter(Boolean))].map(id => pack.row(id)); // only the kinds that fit a gun you own
  const paid = (price, f) => () => { save.cash -= price; f(); chime([660, 880]); }, wild = () => hunting ? [hunting.sellRow()] : [];
  function guns() { const all = Object.keys(pack.GUNS).filter(id => pack.GUNS[id].price); openMenu('Lone Star Guns', money(' Hold C any time to change guns.'), [...ammo(all), ...all.filter(id => !pack.owns(id)).map(pack.gunRow), ...wild()], guns); }
  const WEAR = [['Camo jacket', '#5b6a3f'], ['Orange hunting vest', '#ff6a1f']];
  function bass() {
    const worth = save.fish.reduce((s, f) => s + f.value, 0), rod = [150, 400, 900][save.rod], long = ['rifle', 'shotgun', 'crossbow'];
    openMenu('Bass Pro Shops', money(), [
      {pic: fishPic('#b5603a', '#e8c8a4'), name: 'Sell your fish', info: save.fish.length ? save.fish.map(f => `${f.name} ${f.lb} lb`).join(', ') : 'You have none', button: 'Sell $' + worth, off: !save.fish.length, run: () => { save.cash += worth; save.fish = []; chime([523, 659, 784]); }}, ...wild(),
      ...ammo(long), ...long.filter(id => !pack.owns(id)).map(pack.gunRow), {disc: '#e7906a', name: 'Live shrimp, 5 casts', info: `Bait for fishing. You have ${save.bait}`, button: 'Buy $15', off: save.cash < 15, run: paid(15, () => { save.bait += 5; })},
      {disc: '#2fa39b', name: save.rod < 3 ? 'Stronger rod' : 'Best rod in the shop', info: `Level ${save.rod + 1} of 4. Harder to snap`, button: save.rod < 3 ? 'Buy $' + rod : 'Yours', off: save.rod > 2 || save.cash < rod, run: paid(rod, () => { save.rod++; })},
      ...WEAR.map(([name, c]) => { const on = save.look.shirt === c; return {pic: () => { P(c, -14, -13, -5, -16, 5, -16, 14, -13, 19, 0, 12, 3, 12, 16, -12, 16, -12, 3, -19, 0); R('#0003', -1, -14, 2, 30); }, name, info: on ? 'You are wearing it' : 'Put it on right away', button: on ? 'Wearing' : 'Buy $30', off: on || save.cash < 30, run: paid(30, () => { save.look.shirt = me.shirt = c; })}; })], bass);
  }
  const peaks = () => openMenu('Twin Peaks', money(' Your food goes into your inventory.'), food(MENU.peaks), peaks);
  const valero = () => openMenu('Valero', money(' Pay for gas at the pump.'), [...food(MENU.valero), ...basics.map(id => pack.row(id))], valero);
  const heb = () => openMenu('H-E-B', money(' Your groceries go into your inventory.'), [...food(MENU.heb), ...basics.map(id => pack.row(id, Math.round(pack.ITEMS[id].price * .8)))], heb);
  const MENUS = {guns: ['Shop guns', guns], bass: ['Shop', bass], peaks: ['Order food', peaks], valero: ['Shop', valero], heb: ['Shop', heb]};
  const act = (id, place) => { const m = MENUS[id]; return m && (me.gun ? {label: 'Rob the register', run: () => startRob(place)} : {label: m[0], run: m[1]}); };

  return {act, MENU, open: id => MENUS[id]?.[1](), acts: Object.keys(MENUS)};
})();

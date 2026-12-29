'use strict';
// How Lone Star Customs looks from the street: two open bays with a lift, a spray booth, and a show car on the roof
GFX.bodyshop = (() => {
  const INK = '#17181d', PINK = '#ff3d81', TEAL = '#19c2c0';
  function front(k, p, H, {door, board, warm}) {
    const W = H * 2, tall = 78, bay = 62; k.box('#2b2e36', 0, 0, -20, W, tall, 34); k.box('#2b2e36', 0, 56, 14, W, tall - 56, 42); k.box(INK, 0, tall, -2, W + 4, 4, 74); k.box('#15161a', 0, tall + 4, -12, 96, 5, 46);
    const posts = [-H + 5, -H + 13 + bay + 2, H - 13 - bay - 2, H - 5]; for (const x of posts) k.box('#23252c', x, 0, 14, 10, 56, 42);
    for (const s of [-1, 1]) { const x = s * (H - 10 - bay / 2 - 1); k.box('#cfd4d8', x, 1, -2.4, bay, 54, 1); k.box('#8b9096', x, 0, 14, bay, .8, 40); k.box(warm, x, 52, 10, bay - 14, 1.4, 5); k.box(PINK, x, 54.6, 35.4, bay + 4, 2, 1); for (let i = 0; i < 4; i++) k.box(i % 2 ? '#3b3f48' : '#4a4e58', x, 48 + i * 2, 33 - i, bay, 1.8, 1.2);
      for (const q of [-1, 1]) k.box('#c1272d', x + q * 17, 0, 8, 4, 40, 4); k.box('#c1272d', x, 14, 8, 34, 2.4, 4); if (s < 0) { for (let i = 0; i < 4; i++) { const m = k.tube('#17171a', x - 20 + i * 13, 6, 0, 6, 6, 4, 22); m.rotation.x = Math.PI / 2; m.position.y = 7; const r = k.tube(['#c9ced3', '#e0b34a', '#4d5258', '#ff3d81'][i], x - 20 + i * 13, 6, .6, 3.8, 3.8, 4, 18); r.rotation.x = Math.PI / 2; r.position.y = 7; } } else { k.box('#c1272d', x - 18, 0, 0, 16, 26, 6); for (let i = 0; i < 4; i++) k.box('#e9e6df', x - 18, 4 + i * 5.4, 3.2, 13, .8, .5); ['#c8141e', '#f2b91f', '#1c4fc4', '#8fbf21'].forEach((c, i) => k.tube(c, x + 4 + i * 6, 0, 1, 2.4, 2.4, 9, 14)); } }
    const w = W - 2 * (bay + 24); k.box('#3a3e48', 0, 0, 14, w, 56, 40); k.box(warm, -w * .3, 10, 34.4, w * .26, 32, 1); k.box(warm, w * .3, 10, 34.4, w * .26, 32, 1); door(k, 0, 34.6, 34, 42, 'glass', {trim: PINK});
    k.box(INK, 0, 58, 36, W - 8, 19, 2.4); board(k, 'LONE STAR CUSTOMS', INK, '#ff7fac', 0, 67.6, 37.6, Math.min(W - 24, 176), 17); k.box(TEAL, 0, 77.4, 36.4, W, 1.4, 1.4); board(k, 'PAINT/RIMS/BODY KITS', '#23252c', '#7ff0ee', 0, 49, 35.4, w - 6, 9);
    k.group.later = () => { const c = GFX.car({kind: 'mkdrift', color: '#6a1fb8', mods: modText({finish: 'candy', livery: 'flames', ink: '#ff7a1a', front: 'aero', skirt: 'wide', wing: 'swan', rims: 'dish', tone: 'gold', drop: 'low'}), empty: true}); if (c.driver) c.driver.visible = false; c.position.set(0, tall + 9, -10); c.rotation.y = -.5; c.traverse(o => { o.castShadow = false; }); k.group.add(c); };
  }
  return {front};
})();

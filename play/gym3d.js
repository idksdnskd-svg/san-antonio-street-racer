'use strict';
// How Armadillo Gym looks: the building, the squat racks, the deadlift platforms and the front desk. The bench, the dumbbells and the treadmill are in rooms3d.js
GFX.gym = (() => {
  const T = THREE, INK = '#1d1f24', IRON = '#f2701d', STEEL = '#8d969b', PLATES = [['#17181c', 9], ['#8f2a2a', 9], ['#23405c', 9], ['#c79a22', 7.6], ['#17181c', 6.2]];

  function front(k, p, H, {door, board, warm}) { // a dark hall with tall windows, and a dumbbell on the roof
    const W = H * 2, wall = '#33363d', tall = 84; k.box(wall, 0, 0, -6, W, tall, 58); k.box(INK, 0, tall, -4, W + 4, 4, 66); k.box('#a7adb1', H * .62, tall + 4, -16, 26, 12, 20); k.box(wall, 0, 56, 14, W, tall - 56, 42); k.box('#4a4e57', 0, 0, 14, W, 5, 42); for (const x of [-H + 4, -34, 34, H - 4]) k.box('#262930', x, 0, 14, 8, tall, 44);
    for (const s of [-1, 1]) { const x = s * (H + 34) / 2, w = H - 46; k.box(warm, x, 5, 24, w, 51, 1); for (const q of [-1 / 6, 1 / 6]) k.box(INK, x + q * w, 5, 34.4, 1.4, 51, 1.4); k.box(INK, x, 30, 34.4, w, 1.4, 1.4);
      for (const q of [-.24, .24]) { const u = x + q * w; for (const r of [-6, 6]) k.box('#23252b', u + r, 5, 29, 1.6, 32, 1.6); const bar = k.tube('#23252b', u, 29, 31, .6, .6, 24, 8); bar.rotation.z = Math.PI / 2; bar.position.y = 29; for (const r of [-9, 9]) k.coin(IRON, u + r, 29, 31, 4.6, 2).rotation.set(0, 0, Math.PI / 2); } } // racks behind the glass
    k.box(IRON, 0, 56, 35.6, W, 2.4, 1.6); k.box(INK, 0, 61, 36, 150, 20, 2.4); board(k, 'ARMADILLO GYM', INK, '#ff9a4d', 0, 71, 37.6, 144, 17);
    for (const x of [-26, 26]) for (const [q, r, d] of [[0, 13, 6], [Math.sign(x) * 6, 10, 5]]) { const m = k.tube(q ? '#33363d' : IRON, x + q, tall + 18, 14, r, r, d, 24); m.rotation.z = Math.PI / 2; m.position.y = tall + 18; } { const m = k.tube(STEEL, 0, tall + 18, 14, 3, 3, 48, 14); m.rotation.z = Math.PI / 2; m.position.y = tall + 18; }
    k.box('#3b4046', 0, 0, 33.4, 58, 50, 1.4); for (const x of [-26, 26]) k.box(warm, x, 2, 34, 8, 46, 1.2); door(k, 0, 34.6, 42, 43, 'glass', {trim: IRON}); for (const s of [-1, 1]) { k.box('#4a4e57', s * (H - 16), 0, 48, 20, 9, 11); for (let i = 0; i < 3; i++) k.ball(i % 2 ? '#4e8c4a' : '#6aa35a', s * (H - 16) - 6 + i * 6, 13, 48, 4.8); }
  }

  function models({part, soft, glow, plate, lifter, after, METAL}) {
    // The bar goes where the lifter's hands are, and back to rest when nobody holds it. rest: [height, how far south of the middle]
    function barbell(k, it, act, rest) {
      const [, x, y, w, d] = it, cx = x + w / 2, cy = y + d / 2, bar = part(k), turned = m => { m.rotation.z = Math.PI / 2; return m; }, L = new T.Vector3(), R = new T.Vector3(), plates = []; const rod = turned(bar.tube('#cfd6da', 0, 0, 0, .8, .8, 88, 12)); rod.position.y = 0;
      for (const s of [-1, 1]) { turned(bar.tube(STEEL, s * 25, 0, 0, 1.8, 1.8, 2.2, 14)).position.y = 0; PLATES.forEach(([c, r], i) => { const m = turned(bar.tube(c, s * (28 + i * 2.7), 0, 0, r, r, 2.4, 28)), hub = turned(bar.tube(STEEL, s * (29.3 + i * 2.7), 0, 0, r * .3, r * .3, .4, 16)); m.position.y = hub.position.y = 0; plates.push([m, i], [hub, i]); }); }
      after(() => { const who = lifter(act, cx, cy); for (const [m, i] of plates) m.visible = i < (who?.load || 2); if (!who) { bar.group.position.set(0, rest[0], rest[1]); bar.group.rotation.z = 0; return; }
        const {mesh} = who; mesh.updateMatrixWorld(true); mesh.elbows[0].localToWorld(L.set(.35, -7.6, 0)); mesh.elbows[1].localToWorld(R.set(.35, -7.6, 0)); if (L.x > R.x) { const t = L.clone(); L.copy(R); R.copy(t); } bar.group.position.set((L.x + R.x) / 2 - cx, Math.max(act === 'dead' ? 9 : 0, (L.y + R.y) / 2), (L.z + R.z) / 2 - cy); bar.group.rotation.z = Math.atan2(R.y - L.y, R.x - L.x); });
    }
    const spares = (k, x, y, z) => PLATES.slice(0, 3).forEach(([c, r], i) => { const m = k.tube(c, x, y, z + i * 2.8, r, r, 2.4, 24); m.rotation.x = Math.PI / 2; m.position.y = y; });
    return {
      squat(k, w, d, it) { // the uprights stand behind you, so the bar comes off the hooks onto your back
        k.box('#23252a', 0, 0, 0, w, 1.6, d); k.box('#b08a5c', 0, 1.6, 4, w * .52, .5, d - 14); const back = -d / 2 + 8, at = GFX.people.BAR.squat, z = at[0] * INDOORS, y = at[1] * INDOORS;
        for (const s of [-1, 1]) { k.box(INK, s * 21, 1.6, z - 6, 5, 104, 5); k.box(INK, s * 21, 1.6, back, 5, 104, 5); k.box(INK, s * 21, 101, (z - 6 + back) / 2, 5, 5, Math.abs(z - 6 - back) + 5); k.box(INK, s * 21, 1.6, 4, 5, 4, d - 16); for (let i = 0; i < 16; i++) k.box('#c9ced2', s * 21, 14 + i * 5.4, z - 3.4, 1.2, 1.2, .4); k.box(IRON, s * 21, y - 4, z - 1.5, 5.4, 2.4, 6); k.box(IRON, s * 21, y - 2, z + 1.6, 5.4, 3.4, 1); k.box(IRON, s * 21, 26, z + 10, 3.4, 3, 30); spares(k, s * 34, 26, back - 2); k.box(INK, s * 28, 24, back, 12, 3, 3); }
        k.box(INK, 0, 101, z - 6, 47, 5, 5); k.box(IRON, 0, 88, back, 40, 10, 2.4); barbell(k, it, 'squat', [y, z]);
      },
      dead(k, w, d, it) { // a wooden platform with rubber where the plates land
        k.box('#23252a', 0, 0, 0, w, 1.6, d); k.box('#b08a5c', 0, 1.2, 0, 44, .8, d - 6); for (let i = -2; i < 3; i++) k.box('#9a764c', i * 8.8, 1.7, 0, .5, .4, d - 6); for (const s of [-1, 1]) { k.box('#141518', s * 40, 1.2, 0, 34, .8, d - 6); k.box(IRON, s * (w / 2 - 1), 1, 0, 2, 1.2, d); } k.box(IRON, 0, 1, d / 2 - 1, w, 1.2, 2); barbell(k, it, 'dead', [9 + 2, GFX.people.BAR.dead[0] * INDOORS]);
      },
      platetree(k) { k.box(INK, 0, 0, 0, 26, 3, 18); k.box(INK, 0, 3, 0, 4, 58, 4); [[0, 16, 9], [0, 38, 7.4], [0, 56, 5]].forEach(([x, y, r], j) => { for (const s of [-1, 1]) for (let i = 0; i < 3 - (j > 1); i++) { const m = k.tube(PLATES[(i + j) % 5][0], x, y, s * (4 + i * 2.8), r, r, 2.4, 24); m.rotation.x = Math.PI / 2; m.position.y = y; } }); },
      gymdesk(k, w, d) { k.box(INK, 0, 0, 0, w, 34, d); for (let x = -w / 2 + 4; x < w / 2; x += 6) k.box('#c7a578', x, 3, d / 2, 4.6, 27, 1); k.box(IRON, 0, 31, .6, w, 1.6, d); soft(k, '#efede8', 0, 34, 0, w + 5, 3, d + 5, 1.2); k.box(INK, w * .26, 37, -2, 3, 6, 3); soft(k, INK, w * .26, 41, -2, 19, 13, 1.6, .7).rotation.y = Math.PI; plate(k, glow('#ffb27a'), w * .26, 48, -3.4, 16, 10, Math.PI); for (let i = 0; i < 4; i++) { const x = -w * .4 + i * 7; k.tube(['#2f7de1', IRON, '#f4f1ea', '#2b9c9a'][i], x, 37, 2, 2.2, 2, 9, 12); k.tube(INK, x, 46, 2, 1.4, 1.8, 2, 10); } for (let i = 0; i < 3; i++) soft(k, ['#f4f1ea', IRON, '#f4f1ea'][i], -4, 37 + i * 2.6, 0, 18, 2.4, 13, 1); }
    };
  }
  return {front, models};
})();

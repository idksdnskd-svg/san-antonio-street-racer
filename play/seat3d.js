// Somebody riding with you, and two people getting under the covers. torta.js says who and when; this file only draws it.
(() => {
  if (typeof GFX === 'undefined' || !GFX?.people) return;
  const {T} = GFX, {makeNear, pose, lookKey, reachTo} = GFX.people, HIP = 14.8;

  // ---------- The passenger. m is the car or motorcycle, p is who rides with you, or null for nobody ----------
  function passenger(m, p) {
    const g = m.guest; if (!p || m.far) { if (g) g.visible = false; return; } const key = lookKey(p);
    if (g?.key !== key) { if (g) { m.body.remove(g); g.traverse(o => { if (o.userData.baked) o.geometry.dispose(); }); } m.guest = Object.assign(makeNear(p), {key}); m.body.add(m.guest); return passenger(m, p); }
    g.visible = true; pose(g, {...p, step: 0, act: null, hop: 0, sit: 1, lift: 0, gun: false}); g.rotation.set(0, 0, 0); const sway = Math.sin(clock * 1.3) * .03; g.inner.position.set(0, -HIP, 0); // now 0, 0, 0 is the seat
    if (!m.bike) { const d = m.driver; g.scale.setScalar(.6 * d.scale.y); g.position.set(d.position.x - .6, d.position.y - 5.8 * d.scale.y, -d.position.z); for (const l of g.legs) l.visible = false; g.chest.rotation.set(0, sway, .06); g.head.rotation.set(0, -.25 + Math.sin(clock * .5) * .4, sway); for (const i of [0, 1]) { g.arms[i].rotation.set(0, 0, .5); g.elbows[i].rotation.z = .9; } return; }
    const [x, y] = m.saddle.hip, low = .74; g.scale.setScalar(low); g.position.set(x - 5.4, y + 2.2, 0); g.chest.rotation.set(0, 0, -.16 + sway * .4); g.head.rotation.set(0, -.3, .1); // astride, holding on to the rider
    for (const i of [0, 1]) { const s = i ? 1 : -1; g.legs[i].rotation.set(s * -.42, 0, 1.02); g.knees[i].rotation.z = -1.72; reachTo(g, i, 8.6, -5.6, s * -1.6, -.2, -.6, s); }
  }

  // ---------- In bed. p.bedding is {back, thigh, knee}. thigh: 0 standing, 1 sitting. back: 0 sitting up, 1 flat. knee: 1 with your feet on the floor, 0 with your legs straight out ----------
  function bedding(m, p) {
    const {back, thigh, knee, look = 0} = p.bedding, th = back * Math.PI / 2, breathe = Math.sin(clock * 1.8) * .012; m.inner.rotation.set(0, 0, th); m.inner.position.set(HIP * Math.sin(th), p.lift + 2.9 - HIP * Math.cos(th), 0); m.chest.rotation.set(0, 0, breathe); m.head.rotation.set(0, look, .12 * back);
    for (const i of [0, 1]) { const s = i ? 1 : -1; m.legs[i].rotation.set(0, 0, Math.PI / 2 * thigh - th - .05); m.knees[i].rotation.z = -.04 - knee * thigh * 1.45; m.arms[i].rotation.set(s * -.1, 0, -.18 * (1 - back) + .05 * back); m.elbows[i].rotation.z = .12 - .06 * back; }
  }

  // The covers: one soft sheet, pulled up from the foot of the bed, that rises over whoever is under it
  const N = 34, L = 40, geo = new T.PlaneGeometry(1, 1, N, L).rotateX(-Math.PI / 2), cloth = new T.MeshPhongMaterial({color: '#c2336d', roughness: .95, shininess: 4, side: T.DoubleSide}), sheet = new T.Mesh(geo, cloth); sheet.castShadow = sheet.receiveShadow = true; sheet.frustumCulled = false; sheet.visible = false; let home = null;
  const soft = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function covers(scene, c) { // c: {x, y, w, h, top, up, color, folk}. up: 0 at the foot of the bed, 1 at their shoulders
    if (home !== scene) { scene.add(sheet); home = scene; } sheet.visible = !!c && c.up > .01; if (!sheet.visible) return; cloth.color.set(c.color);
    const foot = c.y + c.h / 2 + 3, high = foot - 11 - (foot - 11 - c.rest) * c.up, v = geo.attributes.position, wide = c.w / 2 + 5; let n = 0;
    for (let j = 0; j <= L; j++) for (let i = 0; i <= N; i++, n++) {
      const x = (i / N * 2 - 1) * wide, z = high + (foot - high) * j / L, edge = Math.min(1, (wide - Math.abs(x)) / 4, (foot - z) / 4); let y = c.top + 1.4 + Math.sin(x * .21 + z * .13) * .35 + Math.sin(z * .32 - x * .08) * .25;
      for (const p of c.folk) { const along = soft(foot - 2, foot - 16, z), over = soft(p.y + 14, p.y - 6, z); y += (9 + 2.5 * over) * along * Math.exp(-Math.pow((x - (p.x - c.x)) / 17, 4)); }
      if (j < 2) y += 1.6; v.setXYZ(n, c.x + x, edge < 1 ? c.top - 12 + (y - c.top + 12) * Math.sqrt(Math.max(0, edge)) : y, z);
    }
    v.needsUpdate = true; geo.computeVertexNormals();
  }
  Object.assign(GFX, {passenger, bedding, covers});
})();

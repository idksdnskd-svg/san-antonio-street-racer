// Runways, airliners and the Congress Avenue bats in 3D. austin.js owns the rules
(() => {
  if (!view3d || !air) return;
  const {T, scene, mat, glow, kit, layer, many, tar, slab, warm} = view3d.kit, rect = (x, y, w, h) => [x, y, x + w, y, x + w, y + h, x, y + h], white = () => new T.MeshLambertMaterial({color: '#e9e8e2'});
  // Each airport: runway, taxiway and the apron in front of the planes
  const APRON = [{x: 6200, y: 780, w: 1240, h: 150}, {x: 49900, y: 5800, w: 1300, h: 160}];
  layer(4.7, [...RUNWAYS.map(k => rect(k.x0 - 10, k.y - 80, k.x1 - k.x0 + 20, 160)), ...APRON.map(a => rect(a.x, a.y, a.w, a.h))], slab.clone(), 120);
  layer(4.72, [...RUNWAYS.map(k => rect(k.x0, k.y - 70, k.x1 - k.x0, 140)), ...APRON.flatMap((a, i) => { const k = RUNWAYS[i], top = k.y + 60; return [rect(a.x + 60, top, 70, a.y - top + 20), rect(a.x + a.w - 130, top, 70, a.y - top + 20)]; })], tar.clone(), 190);
  layer(4.74, RUNWAYS.flatMap(k => { const out = [rect(k.x0 + 6, k.y - 65, k.x1 - k.x0 - 12, 2.4), rect(k.x0 + 6, k.y + 62.6, k.x1 - k.x0 - 12, 2.4)]; for (let x = k.x0 + 260; x < k.x1 - 260; x += 150) out.push(rect(x, k.y - 2.5, 80, 5)); for (const x of [k.x0 + 40, k.x1 - 130]) for (let i = 0; i < 8; i++) out.push(rect(x, k.y - 58 + i * 15.5, 90, 7)); for (const x of [k.x0 + 420, k.x1 - 500]) for (const s of [-1, 1]) out.push(rect(x, k.y + s * 30 - 7, 80, 14)); return out; }), white());
  layer(4.74, APRON.flatMap(a => [rect(a.x + 10, a.y + 18, a.w - 20, 3)]), new T.MeshLambertMaterial({color: '#d9a936'}));
  const lamps = RUNWAYS.flatMap(k => Array.from({length: 24}, (_, i) => [-74, 74].map(o => ({x: k.x0 + 20 + i * (k.x1 - k.x0 - 40) / 23, y: k.y + o, end: i === 0 || i === 23}))).flat()), bulb = new T.MeshBasicMaterial(), dots = many(new T.SphereGeometry(1.8, 8, 6), bulb, lamps, l => [l.x, 3, l.y], l => l.end ? '#ff5a4a' : '#fff1c4', false); dots.userData.reach = 4200;

  // ---------- The airliner: nose along +x, about 30 metres long ----------
  function jet(c) {
    const k = kit(0, 0), W = '#f6f8f9', body = k.tube(W, 0, 0, 0, 17, 17, 214, 26); body.rotation.z = Math.PI / 2; body.position.set(0, 30, 0); k.ball(W, 107, 30, 0, 17, 2, 1, 1); const tail = k.tube(W, 0, 0, 0, 17, 5, 74, 22); tail.rotation.z = -Math.PI / 2; tail.position.set(-144, 34, 0); tail.rotation.z += -.1;
    for (const s of [-1, 1]) { k.box(c, 0, 25, s * 16.4, 210, 3, 1.4); for (let i = 0; i < 24; i++) k.box('#26405c', -88 + i * 7.4, 32, s * 16.8, 3.4, 5, .8); const w = new T.Shape(); w.moveTo(34, 0); w.lineTo(-30, 0); w.lineTo(-62, 118); w.lineTo(-44, 118); const wing = new T.Mesh(new T.ExtrudeGeometry(w, {depth: 3, bevelEnabled: false}), mat('#cdd4d9')); wing.rotation.x = Math.PI / 2; if (s < 0) wing.scale.y = -1; wing.position.set(6, 24, s * 12); wing.castShadow = true; wing.material = GFX2; k.group.add(wing); k.box(c, -47, 24, s * 129, 16, 15, 1.6);
      const e = k.tube('#e3e7ea', 0, 0, 0, 9, 7.4, 36, 18); e.rotation.z = -Math.PI / 2; e.position.set(14, 12, s * 50); const f = k.tube('#2a2d33', 0, 0, 0, 7.6, 7.6, 1.4, 18); f.rotation.z = -Math.PI / 2; f.position.set(32.4, 12, s * 50); k.box('#b9c1c7', 4, 18, s * 50, 24, 7, 3); const t = new T.Shape(); t.moveTo(14, 0); t.lineTo(-12, 0); t.lineTo(-26, 44); t.lineTo(-14, 44); const h = new T.Mesh(new T.ExtrudeGeometry(t, {depth: 2, bevelEnabled: false}), GFX2); h.rotation.x = Math.PI / 2; if (s < 0) h.scale.y = -1; h.position.set(-154, 42, s * 4); h.castShadow = true; k.group.add(h); }
    const v = new T.Shape(); v.moveTo(24, 0); v.lineTo(-22, 0); v.lineTo(-44, 58); v.lineTo(-22, 58); const fin = new T.Mesh(new T.ExtrudeGeometry(v, {depth: 3, bevelEnabled: false}), new T.MeshLambertMaterial({color: c, side: T.DoubleSide})); fin.position.set(-142, 42, -1.5); fin.castShadow = true; k.group.add(fin); k.box('#1c2c3d', 126, 34, 0, 9, 5, 20);
    return k;
  }
  const GFX2 = new T.MeshLambertMaterial({color: '#cdd4d9', side: T.DoubleSide}); const gearOf = k => { const legs = kit(0, 0, k.group); for (const [x, z] of [[92, 0], [-12, 20], [-12, -20]]) { legs.tube('#9aa3a9', x, 5, z, 1.4, 1.4, 16, 8); for (const s of [-1, 1]) legs.coin('#1b1c20', x, 5.4, z + s * 3.4, 5.4, 3); } return legs.group; };
  const parkedJets = APRON.flatMap((a, i) => [[.24, '#2458c9'], [.76, i ? '#bf5700' : '#d81e6a']].map(([t, c]) => { const k = jet(c); gearOf(k); k.group.position.set(a.x + a.w * t, 0, a.y + a.h * .5); k.group.rotation.y = Math.PI; GFX.settle(k.group); return k.group; }));
  const hero = jet('#d81e6a'), blinker = kit(0, 0); GFX.settle(hero.group); const wheels = gearOf(hero), blink = blinker.ball(glow('#ff4a3a'), 0, 48.4, 0, 1.8); hero.group.add(blinker.group); hero.group.visible = false; hero.group.rotation.order = 'YXZ';
  const puffy = new T.MeshLambertMaterial({color: '#ffffff', emissive: '#8a939c', transparent: true, opacity: .82, depthWrite: false}), clouds = Array.from({length: 16}, (_, i) => { const c = new T.Group(); for (let j = 0; j < 6; j++) { const m = new T.Mesh(new T.IcosahedronGeometry(1, 2), puffy); m.position.set((j - 2.5) * 62 + (i * 37 + j * 19) % 40, (j * 23 + i * 7) % 34, (j * 41 + i * 13) % 80 - 40); m.scale.set(70 + (i * j * 7) % 30, 30 + (j * 11 + i) % 16, 62); c.add(m); } c.visible = false; scene.add(c); return c; });

  // ---------- Bats pour out from under the bridge at sunset ----------
  const wing = new T.BufferGeometry(); wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, -2, 0, 0, 2, 9, 3, 1, 0, 0, -2, 0, 0, 2, -9, 3, 1], 3)); wing.setIndex([0, 1, 2, 3, 4, 5]); wing.computeVertexNormals();
  const home = LANDMARKS.find(l => l.name === 'Congress Avenue Bridge'), BATS = 260, bats = new T.InstancedMesh(wing, new T.MeshBasicMaterial({color: '#15121c', side: T.DoubleSide}), BATS); bats.frustumCulled = false; bats.visible = false; scene.add(bats); const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  function fly() {
    bats.visible = save.time > 18.4 && save.time < 21.5 && Math.hypot(me.x - home.x, me.y - home.y) < 2200 && !inside; if (!bats.visible) return;
    for (let i = 0; i < BATS; i++) { const k = (clock * .06 + i / BATS) % 1, a = k * 5 + Math.sin(i) * .25, q = 60 + k * 1100, x = N.g1.x + 40 + k * 1300 + Math.sin(a * 2 + i) * (20 + k * 130), z = home.y - 290 + Math.cos(a + i * .7) * (16 + k * 150), y = 6 + Math.min(1, k * 5) * 60 + k * 190 + Math.sin(clock * 2 + i * 1.7) * 14; V.set(x, y, z); Q.setFromAxisAngle(UP, Math.PI / 2 + Math.sin(a + i) * .5); S.set(1, Math.sin(clock * 24 + i * 2) * 1.5, 1); bats.setMatrixAt(i, M.compose(V, Q, S)); } bats.instanceMatrix.needsUpdate = true;
  }
  view3d.hook((dt, dark) => {
    for (const j of parkedJets) j.visible = Math.hypot(j.position.x - me.x, j.position.z - me.y) < 3400; bulb.color.set('#ffffff').multiplyScalar(.7 + dark * 1.5); fly();
    const t = air.trip(); hero.group.visible = !!t; if (!t) { if (clouds[0].visible) for (const c of clouds) c.visible = false; return; }
    hero.group.position.set(t.x, t.h, t.y); hero.group.rotation.set(t.bank, t.dir > 0 ? 0 : Math.PI, t.pitch); wheels.visible = t.gear; blink.visible = clock % 1 < .15;
    clouds.forEach((c, i) => { c.visible = t.leg === 1; if (c.visible) c.position.set(t.x + (((i * 547 - t.dir * clock * 420) % 5200) + 5200) % 5200 - 2600, 470 + (i * 83) % 260, t.y - 1500 + (i * 397) % 3000); }); puffy.color.set('#ffffff').lerp(new T.Color('#3a4468'), dark); puffy.emissive.set('#8a939c').multiplyScalar(1 - dark * .85);
  });
})();

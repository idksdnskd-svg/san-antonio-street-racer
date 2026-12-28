// Motorcycles and their riders. x runs from the back wheel to the front one, y is up and z is across. vehicles.js lists the models.
// Each one has the same parts a car from cars.js has, so the rest of the game can treat it like a car.
(() => {
  if (typeof GFX === 'undefined' || !GFX) return;
  const {T, M, coat, pillow, join} = GFX, V3 = (x, y, z) => new T.Vector3(x, y, z), Z = 1.17, UP = V3(0, 1, 0), ball = new T.SphereGeometry(1, 14, 10), box = new T.BoxGeometry(1, 1, 1);
  const std = o => new T.MeshPhongMaterial(o), steel = std({color: '#7d848b', shininess: 60}), leather = std({color: '#1c181a', shininess: 30}), glass = std({color: '#9fc4d3', transparent: true, opacity: .45, shininess: 120}), denim = std({color: '#26303f', shininess: 6}), boot = std({color: '#141416', shininess: 30}), visor = std({color: '#0c0e12', shininess: 160});
  // rear: where the back axle is. bar: the handgrips. hip: where you sit. peg: your feet. lean: how far your shoulders come forward
  const STYLES = {
    sport: {rear: -11, front: 11.6, r: 4.9, fat: 1.7, thin: 1.25, head: [6.6, 16.6], bar: [5.6, 15.4, 4.4], hip: [-5.4, 15.2], peg: [-4.6, 6.4, 3.4], lean: 7.6, tank: [1.4, 14.6, 4.9, 2.7, 2.7], seat: [-5.4, 13.6, 4.2]},
    cruiser: {rear: -11.8, front: 13.4, r: 4.8, fat: 2, thin: 1.5, head: [5.4, 15.6], bar: [1.8, 18.2, 6.4], hip: [-5.4, 12.4], peg: [6, 5.2, 4.4], lean: .6, tank: [2, 13.2, 5.4, 2.5, 2.9], seat: [-5.4, 10.9, 4.6]},
    classic: {rear: -11, front: 12, r: 5, fat: 1.45, thin: 1.2, head: [6.6, 16.4], bar: [4, 18.4, 5.8], hip: [-4.8, 14.6], peg: [-.6, 5.8, 3.8], lean: 2.6, tank: [2.2, 14.4, 4.9, 2.4, 2.4], seat: [-5.2, 13, 5]},
    tall: {rear: -11.4, front: 12.4, r: 5.4, fat: 1.6, thin: 1.25, head: [6.8, 18.6], bar: [4.4, 20.8, 6.8], hip: [-4.6, 16.4], peg: [-.8, 6.8, 4], lean: 1.6, tank: [2.2, 16, 5.2, 3, 3.2], seat: [-5.4, 14.6, 5]}};
  const templates = new Map();
  function parts(c) {
    const style = MODEL_OF[c.kind].shape, s = {...STYLES[style], ...MODEL_OF[c.kind].more}, paint = coat(c.color), trim = c.stripe ? coat(c.stripe) : null, sets = {body: new Map(), rider: new Map(), back: new Map()}; let to = sets.body;
    const add = (m, g) => { if (!to.has(m)) to.set(m, []); to.get(m).push(g); }, put = (geo, m, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0) => add(m, geo.clone().applyMatrix4(new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V3(w, h, d))));
    const rod = (m, a, b, r, r2 = r, n = 8) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), l = d.length(); add(m, new T.CylinderGeometry(r2, r, l, n).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize()))).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)); }, both = f => { f(1); f(-1); };
    const arc = (m, x, y, r, w, from, to2) => add(m, new T.CylinderGeometry(r, r, w, 18, 1, true, from, to2 - from).rotateX(Math.PI / 2).translate(x, y, 0)); // a mudguard. Angles run from the bottom, toward the front
    const guard = double(paint), {rear, front, r} = s, [hx, hy] = s.head, low = style === 'cruiser', race = style === 'sport';
    // Fork, swingarm and frame
    both(f => { rod(M.chrome, [front, r, f * 2.1], [hx + (front - hx) * .42, r + (hy - r) * .58, f * 2.1], .62); rod(race ? M.gold : steel, [hx + (front - hx) * .5, r + (hy - r) * .5, f * 2.1], [hx, hy, f * 2], .85); rod(steel, [rear, r, f * 2], [-2, 6.6, f * 1.8], .75, .9); rod(M.dark, [hx - .6, hy - 1.6, f * .5], [-1, 6, f * 2.2], .6); rod(M.dark, [-3, s.seat[1] - .8, f * 1.7], [rear + 3, s.seat[1] - (low ? 1.6 : -.2), f * 1.5], .5); });
    if (!race) both(f => rod(M.chrome, [rear + 1, r + .5, f * 2.7], [-6.6, s.seat[1] - .6, f * 2.4], .7, .8)); rod(M.dark, [-3, s.seat[1] - .6, 0], [-2, 6, 0], .8);
    // Engine
    put(pillow, steel, -.4, 6.4, 0, 9, 5.2, 5); both(f => put(new T.CylinderGeometry(1, 1, 1, 14).rotateX(Math.PI / 2), M.chrome, 0, 6.2, f * 2.7, 2, 2, .7));
    if (low) for (const t of [-.42, .42]) { for (let i = 0; i < 5; i++) put(new T.CylinderGeometry(1, 1, 1, 12), i % 2 ? steel : M.black, 1.2 - Math.sin(t) * (3 + i * .75) * -1, 7.4 + i * .75, 0, 2 - i * .06, .42, 1.9, 0, 0, -t); put(pillow, M.chrome, 1.2 + Math.sin(t) * 6.6, 11.2, 0, 3, 1.3, 3.4, 0, 0, -t); }
    else if (style === 'tall') both(f => { put(new T.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2), steel, 2, 6.8, f * 4, 1.9, 1.9, 3); put(pillow, M.black, 2, 6.8, f * 5.8, 4, 3.6, 1.4); }); // cylinders that stick out to the sides
    else for (let i = 0; i < 5; i++) put(box, i % 2 ? steel : M.black, 1.6, 8.6 + i * .62, 0, 4.6, .36, 4.8, 0, 0, -.14);
    // Exhaust
    if (low) both(f => { if (f > 0) for (const q of [0, 1.5]) { rod(M.chrome, [3 - q, 7, 2.8], [1 - q, 4.4 + q * .7, 3.8], .62); rod(M.chrome, [1 - q, 4.4 + q * .7, 3.8], [-15 + q, 4.4 + q * .9, 4], .8, .95, 10); } }); else { rod(M.chrome, [4.4, 7.4, 1.4], [3.4, 3.6, 1.8], .6); rod(M.chrome, [3.4, 3.6, 1.8], [-5, 3.8, 2.8], .6); rod(style === 'classic' ? M.chrome : M.black, [-5, 3.9, 2.8], [-14, race ? 9.6 : 6, 3.7], .9, 1.35, 12); rod(M.dark, [-14, race ? 9.6 : 6, 3.7], [-14.3, race ? 9.75 : 6.05, 3.7], .9); }
    // Tank and seat
    { const [x, y, w, h, d] = s.tank; put(pillow, paint, x, y, 0, w * 2, h * 1.7, d * 1.75, 0, 0, race ? .1 : .13); put(pillow, paint, x + 1.6, y + .5, 0, w * 1.2, h * 1.5, d * 1.9, 0, 0, .1); put(new T.CylinderGeometry(1, 1, 1, 14), M.chrome, x + 1.2, y + h * .98, 0, .8, .4, .8); if (trim) put(pillow, trim, x + .4, y + h * .32, 0, w * 1.9, h * 1.2, d * .5, 0, 0, race ? .1 : .13); }
    put(pillow, leather, ...[s.seat[0], s.seat[1], 0], s.seat[2] * 1.9, 1.9, 4.6, 0, 0, race ? -.06 : 0); if (!race) put(pillow, leather, s.seat[0] - 3.8, s.seat[1] + .9, 0, 4.6, 1.8, 3.8, 0, 0, -.1);
    // Mudguards, lights and the shape each kind is known for
    const tailX = race ? -14.6 : low ? -16.4 : -14.8, tailY = race ? 16.4 : low ? 9.4 : s.seat[1] + .2, lampX = low ? 8.6 : race ? 12.2 : 9.6, lampY = low ? 15 : race ? 13.4 : style === 'tall' ? 17.6 : 15.4;
    if (low) { arc(guard, rear, r, r + 1.1, 4.6, Math.PI * .72, Math.PI * 1.55); } else if (!race) arc(guard, rear, r, r + 1, 3.4, Math.PI * .85, Math.PI * 1.4);
    if (race) {
      put(ball, paint, 9.2, 12.9, 0, 5.4, 2.9, 3.1, 0, 0, -.36); put(pillow, paint, 7, 13.4, 0, 5, 5, 5.8, 0, 0, -.42); both(f => { put(pillow, paint, 5, 9.6, f * 2.9, 9.4, 7, 1.5, 0, f * .06, -.3); put(pillow, trim || paint, 1.4, 5.4, f * 2.6, 9.4, 3, 1.5, 0, 0, .06); put(pillow, M.dark, 6.2, 8.6, f * 3.5, 3.2, 1.1, .6, 0, 0, -.7); put(ball, visor, 12.1, 12.5, f * 1.35, 1.5, .75, 1.2, 0, f * -.5, -.5); put(ball, GFX.lights.head, 12.75, 12.3, f * 1.4, 1.1, .42, .8, 0, f * -.5, -.5); });
      put(pillow, glass, 8.4, 16.8, 0, 5, 3.4, 4.8, 0, 0, -.55); put(pillow, paint, -11, 15.4, 0, 7.6, 2.6, 4, 0, 0, -.22); if (trim) put(pillow, trim, -11, 15.9, 0, 7, 2.4, 1.6, 0, 0, -.22); put(pillow, leather, -9.4, 16.6, 0, 3.6, 1, 2.8, 0, 0, -.2);
    } else { put(ball, M.chrome, lampX, lampY, 0, 1.9, 2, 2); put(new T.CylinderGeometry(1, 1, 1, 18).rotateZ(Math.PI / 2), GFX.lights.head, lampX + 1.5, lampY, 0, .8, 1.55, 1.55); put(new T.CylinderGeometry(1, 1, 1, 14), M.black, hx + .8, hy + 1.6, 0, 1.3, .9, 1.3, 0, 0, .5); }
    if (style === 'tall') { put(pillow, glass, 8.6, 21, 0, 1, 6, 5.4, 0, 0, .38); put(pillow, paint, 11.4, 15.4, 0, 7, 1.3, 3, 0, 0, -.14); both(f => { put(pillow, steel, -11.6, 12, f * 5, 8, 6.4, 3); put(box, M.dark, -11.6, 13.6, f * 6.6, 7, .4, .2); if (trim) put(pillow, trim, 4.4, 14.6, f * 3.4, 5, 3, 1, 0, 0, -.3); }); }
    if (low) both(f => put(pillow, leather, -12.4, 8.4, f * 4.1, 6.6, 4.4, 1.8));
    put(pillow, M.smoke, tailX, tailY, 0, 1, 1.2, 3); put(box, GFX.lights.tail, tailX - .4, tailY, 0, .3, .6, 2.2); put(box, M.dark, tailX + .2, tailY - 2.4, 0, .3, 2.2, 3.2, 0, 0, -.2);
    // Handlebars, mirrors and foot pegs
    { const [bx, by, bz] = s.bar; both(f => { rod(M.chrome, [hx, hy + .4, f * .9], [bx + (low ? 1.6 : .6), by, f * bz * .62], .36); rod(M.chrome, [bx + (low ? 1.6 : .6), by, f * bz * .62], [bx, by, f * (bz + .2)], .36); rod(M.dark, [bx + .2, by, f * (bz - 1.2)], [bx - .4, by, f * (bz + 1.6)], .52); rod(M.black, [bx + 1, by, f * bz * .8], [bx + 1.6, by + 2.4, f * (bz + .4)], .16); put(pillow, M.black, bx + 1.6, by + 2.8, f * (bz + .8), .6, 1.4, 2.2); rod(M.dark, [s.peg[0], s.peg[1] - .9, f * 2], [s.peg[0], s.peg[1] - .9, f * (s.peg[2] + 1.4)], .4); }); }
    rod(M.dark, [-2.4, 4.4, -2.4], [-4.6, .3, -4.8], .32); // the stand

    // The rider: helmet, jacket, jeans and boots, bent to reach the bars and pegs
    // Built twice from the same pieces: riding normally, and hanging back off straighter arms with the chin down for a wheelie. lean() moves between the two
    const jacket = {jacket: 1}, skin = {skin: 1}; let top = 0; for (const back of [false, true]) {
    to = back ? sets.back : sets.rider; const shell = paint, px = s.hip[0] - (back ? 1.5 : 0), py = s.hip[1], over = back ? 1.4 + s.lean * .34 : s.lean, chest = [px + over * .62, py + 7.4 - over * .3], neck = [px + over, py + 10.2 - over * .42], joint = (m, p, q) => put(ball, m, ...p, q);
    put(pillow, denim, px, py + .8, 0, 5, 3.8, 6.4); rod(jacket, [px, py + 1.2, 0], [...chest, 0], 2.5, 3, 12); put(ball, jacket, px + over * .36, py + 4.4 - over * .1, 0, 2.7, 3.6, 3.4, 0, 0, -over * .1); put(ball, jacket, ...chest, 0, 2.6, 2.7, 4.4); rod(skin, [...chest, 0], [...neck, 0], 1.2, 1.1);
    const hx2 = neck[0] + .7, hy2 = neck[1] + 1.9, nod = back ? -.42 : 0, at = (x, y) => [hx2 + x * Math.cos(nod) - y * Math.sin(nod), hy2 + x * Math.sin(nod) + y * Math.cos(nod), 0]; if (!back) top = hy2 + 3; put(ball, shell, hx2, hy2, 0, 2.75, 2.8, 2.45); put(ball, visor, ...at(.75, .1), 2.2, 1.35, 2.2, 0, 0, nod); put(pillow, shell, ...at(1.4, -1.7), 2.2, 1.4, 2.8, 0, 0, nod); if (trim) put(ball, trim, hx2 - .06, hy2 + .12, 0, 2.76, 2.78, .7);
    both(f => {
      const sh = [chest[0] + .3, chest[1] + 1, f * 3.8], grip = [s.bar[0], s.bar[1] + .3, f * (s.bar[2] + .3)], elbow = [(sh[0] + grip[0]) / 2 - .9, (sh[1] + grip[1]) / 2 - 1.8, f * (Math.max(3.8, s.bar[2]) + 1.7)]; joint(jacket, sh, 1.5); rod(jacket, sh, elbow, 1.35, 1.1); joint(jacket, elbow, 1.12); rod(jacket, elbow, grip, 1.1, .85); put(pillow, M.dark, ...grip, 1.9, 1.7, 2);
      const hip = [px + .4, py + .6, f * 2.1], foot = [s.peg[0], s.peg[1], f * (s.peg[2] + .5)], knee = low ? [px + 7, py + 1.4, f * 4.6] : [px + 7, Math.max(py - 1.4, foot[1] + 5), f * 4.2]; joint(denim, hip, 1.85); rod(denim, hip, knee, 1.8, 1.35, 10); joint(denim, knee, 1.4); rod(denim, knee, foot, 1.35, .95, 10); rod(boot, [(knee[0] + foot[0] * 2) / 3, (knee[1] + foot[1] * 2) / 3, foot[2]], foot, 1.35, 1.1); put(pillow, boot, foot[0] + 1, foot[1] - .2, foot[2], 4.6, 1.7, 1.9, 0, 0, race ? -.3 : low ? .5 : 0);
    }); }
    const pack = map => [...map].map(([m, list]) => [join(list), m]); return {body: pack(sets.body), rider: pack(sets.rider), back: pack(sets.back), wheel: [wheel(s.r, s.fat, style), wheel(s.r, s.thin, style)], stop: box.clone().scale(.4, .9, 2.4).translate(tailX - .5, tailY, 0), s, paint, top, tag: [s.tank[0] + .6, s.tank[1] + .1, s.tank[4] * .95 + .06], style};
  }
  function wheel(r, w, style) {
    const tyre = new T.LatheGeometry([[r * .72, -w * .8], [r * .86, -w], [r * .96, -w * .7], [r, 0], [r * .96, w * .7], [r * .86, w], [r * .72, w * .8]].map(p => new T.Vector2(...p)), 28).rotateX(Math.PI / 2), wire = style === 'cruiser' || style === 'classic', n = wire ? 18 : 5, rim = join([new T.TorusGeometry(r * .73, .3, 6, 28), new T.CylinderGeometry(.8, .8, w * 1.9, 10).rotateX(Math.PI / 2), ...Array.from({length: n}, (_, i) => (wire ? new T.CylinderGeometry(.08, .08, r * .72, 4) : new T.BoxGeometry(.8, r * .72, .5)).translate(0, r * .36, 0).rotateZ(i * TAU / n))]);
    return {tyre, rim, disc: join([-1, 1].map(f => new T.CylinderGeometry(r * .42, r * .42, .14, 20).rotateX(Math.PI / 2).translate(0, 0, f * w * .8)))};
  }
  function bike(c, far) {
    const key = [c.color, c.stripe, c.kind].join(); if (!templates.has(key)) templates.set(key, parts(c)); const q = templates.get(key), {s} = q, k = new T.Group(), size = new T.Group(), body = new T.Group(), detail = new T.Group(), driver = new T.Group();
    const mesh = (g, m, to, shadow) => { const o = new T.Mesh(g, m); o.castShadow = !!shadow && !far; o.receiveShadow = !far; o.userData.shared = true; to.add(o); return o; }; size.scale.setScalar(Z); k.add(size); size.add(body); body.add(detail, driver);
    for (const [g, m] of q.body) mesh(g, m, body, m !== glass && m !== GFX.lights.head); const look = c === me ? save.look : c, cloth = std({color: look.shirt || '#5a2a2a', shininess: 24}), skin = std({color: c.skin || SKIN[1], shininess: 8}); k.rider = q.rider.map(([g, m], i) => ({mesh: mesh(g, m.jacket ? cloth : m.skin ? skin : m, driver, true), rest: g, back: q.back[i][0]}));
    k.brake = mesh(q.stop, M.brake, body, false); k.brake.visible = false; k.wheels = []; k.all = []; [s.rear, s.front].forEach((x, i) => { const hub = new T.Group(), roll = new T.Group(), w = q.wheel[i]; roll.rotation.order = 'YZX'; mesh(w.tyre, M.tyre, roll, true); mesh(w.rim, q.style === 'sport' ? M.black : M.chrome, roll, false); mesh(w.disc, M.disc, roll, false); hub.add(roll); hub.position.set(x, s.r, 0); body.add(hub); k.all.push(roll);
      if (i) { k.saddle = s; /* rides3d.js seats a passenger with it */ if (q.style !== 'tall') mesh(front(s), double(q.paint), hub, false); k.wheels.push(hub); } });
    if (!far) for (const f of [1, -1]) { const t = mesh(plate1, GFX.badge(MODEL_OF[c.kind].brand), detail, false); t.position.set(q.tag[0], q.tag[1], f * q.tag[2]); t.rotation.y = f > 0 ? 0 : Math.PI; }
    return Object.assign(k, {body, detail, driver, bike: true, hip: s.hip, far: !!far, roofY: q.top * Z, radius: s.r * Z, back: (s.rear - s.r) * Z, axle: [s.rear, s.r]});
  }
  const plate1 = new T.PlaneGeometry(6.4, 1.1), doubles = new Map(), double = m => { if (!doubles.has(m)) doubles.set(m, Object.assign(m.clone(), {side: T.DoubleSide})); return doubles.get(m); }, guards = new Map();
  const front = s => { if (!guards.has(s)) guards.set(s, new T.CylinderGeometry(s.r + .8, s.r + .8, s.thin * 2 + .5, 14, 1, true, Math.PI * .84, Math.PI * .6).rotateX(Math.PI / 2)); return guards.get(s); };
  function lean(m, c, dt) { // tip into the corners, and rest on the stand when nobody is riding
    if (dt <= 0) return; const turn = clamp(angle(c.a - (m.heading ?? c.a)) / dt, -4, 4); m.heading = c.a; const want = !m.driver.visible ? -.17 : clamp(turn * (m.speed || 0) / 800, -.66, .66); m.tip = m.tip === undefined ? want : m.tip + (want - m.tip) * (1 - Math.exp(-7 * dt)); m.body.rotation.x = m.tip; if (dt > .001) rear(m, c.wheelie || 0);
  }
  function rear(m, up) { // a wheelie: the bike tips up around its back axle, so that wheel stays on the ground, and the rider hangs back
    const k = clamp(up / .45, 0, 1), {body} = m, [x, y] = m.axle; if (up) { const a = body.rotation.z += up, cos = Math.cos(a), sin = Math.sin(a), rise = y - x * sin - y * cos; body.position.set(x - x * cos + y * sin, body.position.y + rise * Math.cos(m.tip), rise * Math.sin(m.tip)); } else body.position.x = body.position.z = 0;
    if (k === (m.hung || 0)) return; m.hung = k;
    for (const r of m.rider) { if (!r.own) { r.own = r.rest.clone(); r.mesh.geometry = r.own; r.mesh.userData.baked = true; } for (const n of ['position', 'normal']) { const a = r.rest.attributes[n].array, b = r.back.attributes[n].array, to = r.own.attributes[n]; for (let i = 0; i < a.length; i++) to.array[i] = a[i] + (b[i] - a[i]) * k; to.needsUpdate = true; } }
  }
  const {car, farCar, flap} = GFX; Object.assign(GFX, {car: c => isBike(c) ? bike(c) : car(c), farCar: c => isBike(c) ? bike(c, true) : farCar(c), lean, flap: c => { if (!isBike(c)) return flap(c); const k = new T.Group(); k.hinge = new T.Group(); k.add(k.hinge); return k; }}); // no doors on these
})();

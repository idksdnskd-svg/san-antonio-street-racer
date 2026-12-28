'use strict';
// Friends playing sports in 3D: the balls in the air, what they hold before they throw, and their fishing lines. sports.js decides where everything is
(() => {
  if (!view3d?.kit || !sports) return;
  const {T, scene, body, discard, makeFish} = view3d.kit, spare = {}, used = {}, HAND = new T.Vector3(), TIP = new T.Vector3(), dark = new T.MeshBasicMaterial({color: '#000', transparent: true, opacity: .35, depthWrite: false}), disc = new T.CircleGeometry(6, 18).rotateX(-Math.PI / 2);
  const take = (key, make) => { const all = spare[key] ||= [], i = used[key] = (used[key] || 0) + 1; if (all.length < i) { const m = make(); scene.add(m); all.push(m); } const m = all[i - 1]; m.visible = true; return m; }, ballOf = kind => take(kind, () => view3d.balls[kind].clone());
  function carry(m) {
    const kind = m.play.held, b = ballOf(kind), man = body(m), c = Math.cos(m.a), s = Math.sin(m.a);
    if (kind === 'football') { b.position.set(m.x + c * 7 - s * 5, 26, m.y + s * 7 + c * 5); b.rotation.set(0, -m.a, 0); return; }
    if (man?.elbows) { man.updateMatrixWorld(true); HAND.set(.8, -8.6, 0).applyMatrix4(man.elbows[1].matrixWorld); b.position.copy(HAND); } else b.position.set(m.x + c * 4.5 - s * 6, 27, m.y + s * 4.5 + c * 6); b.rotation.set(0, 0, 0);
  }
  const caught = new Map(); // the fish each friend is holding up
  function angler(m) { // the same line, float and catch that world3d.js draws for you
    const f = m.fishing, man = body(m); if (!man?.rodTip || f.stage === 'wait' && f.t < .5) return; man.updateMatrixWorld(true); man.rodTip.getWorldPosition(TIP); const p = floatAt(f, m), out = f.stage === 'wait' && !f.again && f.t < 1.1 ? clamp((f.t - .5) / .6, 0, 1) : 1, deep = rivers?.sink(p) || 0, dip = deep + (f.stage === 'bite' ? -3 + Math.sin(clock * 22) * 1.6 : f.stage === 'reel' ? -2.4 : Math.sin(clock * 2.2) * .5), shown = f.stage === 'show';
    const x = shown ? TIP.x : TIP.x + (p.x - TIP.x) * out, y = shown ? TIP.y - 16 : TIP.y + (dip - TIP.y) * out + Math.sin(out * Math.PI) * 26, z = shown ? TIP.z : TIP.z + (p.y - TIP.z) * out, slack = f.stage === 'reel' ? .02 : shown ? 0 : .16, far = Math.hypot(x - TIP.x, z - TIP.z);
    const line = take('line', () => { const l = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(48), 3)), new T.LineBasicMaterial({color: '#f4f6f6', transparent: true, opacity: .75})); l.frustumCulled = false; return l; }), a = line.geometry.attributes.position; for (let i = 0; i < 16; i++) { const t = i / 15; a.setXYZ(i, TIP.x + (x - TIP.x) * t, Math.max(deep + .6, TIP.y + (y - TIP.y) * t - Math.sin(t * Math.PI) * far * slack), TIP.z + (z - TIP.z) * t); } a.needsUpdate = true;
    if (!shown) { take('float', () => { const k = view3d.kit.kit(0, 0); k.ball('#f4f4f0', 0, 0, 0, 2.2); k.ball('#d3302a', 0, .5, 0, 2.3, 1, .8, 1); k.tube('#d3302a', 0, 2, 0, .3, .3, 3.4, 6); return k.group; }).position.set(x, y, z); if (out === 1 && clock > (m.ringAt || 0)) { m.ringAt = clock + (f.stage === 'wait' ? 1.6 : .22); view3d.ring(p.x, p.y, f.stage === 'wait' ? .35 : .75); } return; }
    let e = caught.get(m); if (e?.f !== f.fish.name) { if (e) discard(e.mesh); caught.set(m, e = {f: f.fish.name, mesh: makeFish(f.fish)}); } e.seen = true; e.mesh.position.set(x, y, z); e.mesh.rotation.set(0, clock * 1.4, 0);
  }
  view3d.hook(() => {
    for (const k in used) used[k] = 0; for (const e of caught.values()) e.seen = false;
    for (const b of sports.flying()) { const m = ballOf(b.kind); m.position.set(b.x, b.h, b.y); if (b.how === 'still' || b.down) m.rotation.set(0, 0, 0); else m.rotation.set(b.kind === 'disc' ? .2 : 0, clock * 9, b.kind === 'football' ? clock * 11 : 0); if (b.h > 6) { const s = take('shade', () => new T.Mesh(disc, dark)); s.position.set(b.x, 1, b.y); s.scale.setScalar(clamp(1.3 - b.h / 500, .4, 1.3)); } }
    for (const m of sports.hands()) carry(m); for (const m of sports.anglers()) angler(m);
    for (const k in spare) spare[k].forEach((m, i) => { if (i >= (used[k] || 0)) m.visible = false; }); for (const [m, e] of caught) if (!e.seen) { discard(e.mesh); caught.delete(m); }
  });
})();

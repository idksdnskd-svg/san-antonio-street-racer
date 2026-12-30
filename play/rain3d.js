'use strict';
// Rain in the air and on the ground. Every drop is moved by the graphics chip, so a whole storm costs two draw calls and nothing on the processor
(() => {
  if (typeof view3d === 'undefined' || !view3d?.kit) return;
  const {T, scene, camera, film} = view3d.kit, MOST = 2600, RINGS = 520, BOX = [420, 240, 420], u = v => ({value: v});
  const uniforms = {time: u(0), eye: u(new T.Vector3()), drift: u(new T.Vector3()), light: u(new T.Color()), amount: u(0)};
  const cards = (n, corners) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(corners.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const seed = new Float32Array(n * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random(); g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4)); g.instanceCount = 0; return g; };
  const make = (geo, vertexShader, fragmentShader) => { const m = new T.Mesh(geo, new T.ShaderMaterial({uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide})); m.frustumCulled = false; m.renderOrder = 312; m.visible = false; scene.add(m); return m; };
  const BOXES = `vec3(${BOX.map(n => n.toFixed(1)).join(', ')})`;
  // A streak points the way the drop moves past you, so rain comes at the windshield when you drive fast
  const drops = make(cards(MOST, [[-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0]]), `attribute vec4 seed; uniform float time; uniform vec3 eye, drift; varying float vA; varying float vU;
    void main(){ vec3 B = ${BOXES}, fall = vec3(38., -430. - seed.w * 130., 22.); vec3 p = mod(seed.xyz * B + fall * time - eye + B * .5, B) - B * .5 + eye; vec3 way = normalize(fall - drift), to = p - eye; float far = length(to);
      vec3 side = normalize(cross(way, to)); p += side * position.x * (.11 + far * .0011) + way * (position.y - .5) * (9. + seed.w * 7.); vA = smoothstep(16., 46., far) * (1. - smoothstep(130., 215., far)); vU = position.y; gl_Position = p.y < .3 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    `uniform vec3 light; varying float vA, vU; void main(){ gl_FragColor = vec4(light, vA * .34 * sin(vU * 3.1416));
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`);
  // Little rings where drops land. Each one lives a third of a second, then turns up somewhere else
  const rings = make(cards(RINGS, [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]]), `attribute vec4 seed; uniform float time; uniform vec3 eye; varying vec2 vQ; varying float vT, vA;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ float n = time * (2.6 + seed.z) + seed.w * 9., id = floor(n); vT = fract(n); vQ = position.xz; vec2 q = vec2(h(vec2(id, seed.x)), h(vec2(seed.y, id))) * 340., p = mod(q - eye.xz + 170., 340.) - 170. + eye.xz; float far = distance(p, eye.xz); vA = (1. - vT) * (1. - smoothstep(90., 170., far)); vec3 at = vec3(p.x, .55, p.y) + position * (.6 + 3. * vT); gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }`,
    `uniform vec3 light; varying vec2 vQ; varying float vT, vA; void main(){ float r = length(vQ), a = smoothstep(.55, .85, r) * (1. - smoothstep(.85, 1., r)); if (a * vA < .01) discard; gl_FragColor = vec4(light, a * vA * .55);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`);
  const was = new T.Vector3(); let shown = 0;
  view3d.hook((dt, dark) => {
    const w = weather.now(), on = w.rain > .02 && !inside && !me.under && !air?.busy(), share = [1, .75, .5, .36, .24][Math.min(4, level)] * (film.plain ? .6 : 1); drops.visible = rings.visible = on; if (!on) { shown = 0; was.copy(camera.position); return; }
    const k = uniforms; k.time.value = clock % 600; k.eye.value.copy(camera.position); if (dt > 0) { const v = V.copy(camera.position).sub(was).divideScalar(dt); if (v.length() > 1600) v.set(0, 0, 0); k.drift.value.lerp(v, shown++ ? .25 : 1); } was.copy(camera.position);
    k.light.value.setRGB(.62, .67, .72).multiplyScalar(1 - dark * .72 + w.flash * .8); drops.geometry.instanceCount = Math.floor(MOST * share * w.rain); rings.geometry.instanceCount = level > 3 ? 0 : Math.floor(RINGS * share * w.rain);
  }); const V = new T.Vector3();
})();

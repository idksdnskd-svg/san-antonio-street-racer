// Realistic rendering kit shared by the city (world3d.js) and the rooms (rooms3d.js):
// physically based materials, sky with clouds, reflections, contact shadows, glow, film colour, and the natural and car models.
const GFX = (() => {
  if (!window.THREE) return null;
  // ---------- Colours are chosen as screen colours, so every shader converts them to real light before lighting ----------
  const S = THREE.ShaderChunk, add = (k, s) => S[k] += '\n' + s + '\n';
  add('color_fragment', `diffuseColor.rgb = pow(max(diffuseColor.rgb, 0.), vec3(2.2));
#ifdef GRIME
  { vec3 q = vGrime; vec2 u = vec2(q.x + q.y * .37, q.z + q.y * .81); float a = texture2D(grimeMap, u * .0004).r * .6 + texture2D(grimeMap, u * .0016).g * .4, b = texture2D(grimeMap, u * .0131).r * .6 + texture2D(grimeMap, u * .0406).g * .4; diffuseColor.rgb *= (.74 + .46 * a) * (.86 + .28 * b); diffuseColor.rgb *= mix(.72, 1., smoothstep(-2., 26., q.y + a * 14.) + step(q.y, .05)); }
#endif`);
  add('emissivemap_fragment', 'totalEmissiveRadiance = pow(max(totalEmissiveRadiance, 0.), vec3(1.6));');
  // Haze takes the colour of the horizon, and glows towards the sun
  S.fog_fragment = S.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `vec3 haze = pow(fogColor, vec3(2.2)) * 1.12;
#if defined(STANDARD) && NUM_DIR_LIGHTS > 0
  haze += directionalLights[0].color * pow(max(dot(normalize(-vViewPosition), directionalLights[0].direction), 0.), 7.) * .018;
#endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, fogFactor * fogFactor * (3. - 2. * fogFactor));`);
  // Sun shadows come in two pictures: a sharp one around you, and a wide one (the second light, which gives no light itself) for the rest of the street
  add('shadowmap_pars_fragment', `#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
float sunShadow() {
  vec2 e = abs(vDirectionalShadowCoord[0].xy - .5) * 2.; float out1 = smoothstep(.9, 1., max(e.x, e.y)), s = 1.;
  if (out1 < 1.) s = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
#if NUM_DIR_LIGHT_SHADOWS > 1
  if (out1 > 0.) { vec2 q = abs(vDirectionalShadowCoord[1].xy - .5) * 2.; float w = getShadow(directionalShadowMap[1], directionalLightShadows[1].shadowMapSize, directionalLightShadows[1].shadowBias, directionalLightShadows[1].shadowRadius, vDirectionalShadowCoord[1]); s = mix(s, mix(w, 1., smoothstep(.85, 1., max(q.x, q.y))), out1); }
#endif
  return s;
}
#endif`);
  { const from = S.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), to = S.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); S.lights_fragment_begin = S.lights_fragment_begin.slice(0, from) + `#if NUM_DIR_LIGHTS > 0 && defined(RE_Direct)
  DirectionalLight directionalLight = directionalLights[0]; getDirectionalDirectLightIrradiance(directionalLight, geometry, directLight);
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  if (receiveShadow && dot(geometry.normal, directLight.direction) > 0.) directLight.color *= sunShadow();
#endif
  RE_Direct(directLight, geometry, material, reflectedLight);
#endif
` + S.lights_fragment_begin.slice(to); }
  // WINDOWS: every room in every building has its own lamp, curtains and bedtime. late runs from 0 (nobody is home yet) to 1 (every light that will come on is on)
  add('uv_pars_vertex', '#ifdef WINDOWS\nvarying vec2 vTower;\n#endif'); add('project_vertex', '#if defined(WINDOWS) && defined(USE_INSTANCING)\nvTower = instanceMatrix[3].xz + normal.xz * 37.;\n#endif'); add('uv_pars_fragment', '#ifdef WINDOWS\nvarying vec2 vTower; uniform float late;\n#endif');
  add('emissivemap_fragment', `#ifdef WINDOWS
  { vec3 q = fract(vec3(floor(vUv * 4.), floor(vTower.x + vTower.y * 1.7)).xyz * vec3(.1031, .1137, .0973)); q += dot(q, q.yzx + 33.33); vec2 r = fract((q.xx + q.yz) * q.zy); vec2 w = fract(vUv * 4.);
    totalEmissiveRadiance *= step(r.x, late) * mix(vec3(1., .74, .42), vec3(.95, .98, 1.), step(.8, r.y)) * (.25 + r.y * .75) * (.55 + .6 * smoothstep(.1, .9, w.y)); }
#endif`);
  add('uv_pars_vertex', '#ifdef GRIME\nvarying vec3 vGrime;\n#endif'); add('project_vertex', '#ifdef GRIME\n#ifdef USE_INSTANCING\nvGrime = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;\n#else\nvGrime = (modelMatrix * vec4(transformed, 1.)).xyz;\n#endif\n#endif');
  add('uv_pars_fragment', `#ifdef GRIME
varying vec3 vGrime; uniform sampler2D grimeMap;
#endif
#ifdef DETAIL
float gHash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float gNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(gHash(i), gHash(i + e.yxx), f.x), mix(gHash(i + e.xyx), gHash(i + e.yyx), f.x), f.y), mix(mix(gHash(i + e.xxy), gHash(i + e.yxy), f.x), mix(gHash(i + e.xyy), gHash(i + e.yyy), f.x), f.y), f.z); }
#endif`);
  // DETAIL: 1 skin, 2 hair, 3 cloth, 4 car paint, 5 face, 6 eyes. Positions are the model's own, so the detail stays put when things move
  add('uv_pars_vertex', '#ifdef DETAIL\nvarying vec3 vObj;\n#endif'); add('begin_vertex', '#ifdef DETAIL\nvObj = transformed;\n#endif');
  add('uv_pars_fragment', `#ifdef DETAIL
varying vec3 vObj; const float FS = .69, FO = 2.3;
float mound(float x, float w) { return exp(-x * x / (w * w)); }
#ifdef HER
vec2 lipLine(float z) { float a = abs(z); return vec2(-1.58 - .36 * a * a - .09 * mound(z, .12), -2.62 + .62 * a * a); }
#else
vec2 lipLine(float z) { float a = abs(z); return vec2(-1.70 - .27 * a * a - .06 * mound(z, .13), -2.50 + .47 * a * a); }
#endif
float relief(vec3 p) {
#if DETAIL == 1
  return gNoise(p * 14.) * .006 + gNoise(p * 4.) * .012;
#elif DETAIL == 2
  vec2 d = normalize(vec2(p.x + .9, p.z) + 1e-4); float l = length(p.xz); return gNoise(vec3(d * 13., p.y * .5 + l * .35)) * .05 + gNoise(vec3(d * 34., p.y * .7 + l * .5)) * .035;
#elif DETAIL == 3
  float a = gNoise(vec3(p.x * .55 + p.y * .28, p.y * .62 - p.z * .2, p.z * .55)), b = gNoise(vec3(p.x * 1.1 - p.y * .7, p.y * 1.5, p.z * 1.1 + 7.)); float r = 1. - abs(a * 2. - 1.); return r * r * (3. - 2. * r) * .2 + b * .07 + sin(p.y * 24.) * sin((p.x + p.z) * 24.) * .0018;
#elif DETAIL == 5
  vec3 h = vec3(p.x, p.y - FO, p.z) / FS; float a = abs(h.z), f = smoothstep(1.6, 2.4, h.x); vec2 l = lipLine(h.z); float in1 = smoothstep(l.y - .05, l.y + .16, h.y) * (1. - smoothstep(l.x - .14, l.x + .05, h.y)) * (1. - smoothstep(.75, 1.08, a));
  return gNoise(p * 16.) * .0055 + gNoise(p * 5.) * .008 + f * (in1 * .07 - mound(h.y + 2.04 - .03 * a, .06) * (1. - smoothstep(.85, 1.1, a)) * .035 - mound(a - .95 - (-1.1 - h.y) * .32, .1) * smoothstep(-2.1, -1.5, h.y) * (1. - smoothstep(-1.1, -.8, h.y)) * .014);
#else
  return 0.;
#endif
}
#endif`);
  add('color_fragment', `#ifdef DETAIL
  { vec3 p = vObj; vec3 c = diffuseColor.rgb;
#if DETAIL == 1 || DETAIL == 5
    float m = gNoise(p * 2.3), s = gNoise(p * 9.); c *= mix(vec3(.93, .86, .84), vec3(1.05, 1.06, 1.05), m) * (.94 + .12 * s);
#endif
#if DETAIL == 5
    vec3 h = vec3(p.x, p.y - FO, p.z) / FS; float a = abs(h.z), f = smoothstep(1.2, 2.2, h.x); vec2 l = lipLine(h.z); vec3 skin = c;
    float lip = smoothstep(l.y - .05, l.y + .07, h.y) * (1. - smoothstep(l.x - .05, l.x + .05, h.y)) * (1. - smoothstep(.93, 1.1, a)) * f; 
#ifdef HER
    c = mix(c, skin * vec3(.8, .3, .33) + vec3(.05, .0, .01), lip * .92); c = mix(c, skin * vec3(1.06, .82, .8), .4 * f * mound(a - 1.75, .6) * mound(h.y + .55, .6));
#else
    c = mix(c, skin * vec3(.86, .56, .53), lip * .7);
#endif
    c *= 1. - .72 * f * mound(h.y + 2.04 - .03 * a, .045) * (1. - smoothstep(.9, 1.08, a));
    
#ifdef HER
    float b = 1.62 + .15 * smoothstep(.4, 1.4, a) - .42 * smoothstep(1.4, 2.15, a), w = .1 * (1. - .7 * smoothstep(1., 2.1, a)) * smoothstep(.4, .7, a),
#else
    float b = 1.52 + .07 * smoothstep(.4, 1.3, a) - .32 * smoothstep(1.4, 2.1, a), w = .21 * (1. - .7 * smoothstep(1., 2.1, a)) * smoothstep(.3, .6, a),
#endif
     hairy = .45 + .75 * gNoise(vec3((a - h.y * .8) * 17., h.y * 5., 3.)); c = mix(c, vec3(.022, .014, .01), f * .93 * clamp(hairy, 0., 1.) * (1. - smoothstep(w * .55, w + .05, abs(h.y - b))) * step(.3, a) * (1. - smoothstep(1.9, 2.1, a)));
    c *= 1. - .3 * f * mound(a - 1.12, .62) * mound(h.y - .95, .2); c *= 1. - .16 * f * mound(a - 1.15, .55) * mound(h.y + .22, .18); c *= 1. - .75 * smoothstep(2.9, 3.2, h.x) * mound(a - .27, .12) * mound(h.y + 1.33, .1); c *= 1. - .16 * f * mound(h.z, .7) * mound(h.y + 2.72, .16);
#endif
#if DETAIL == 2
    vec2 d = normalize(vec2(p.x + .9, p.z) + 1e-4); float l2 = length(p.xz), s2 = gNoise(vec3(d * 30., p.y * .6 + l2 * .4)) * .6 + gNoise(vec3(d * 70., p.y + l2)) * .4; c *= .45 + 1.1 * s2;
#endif
#if DETAIL == 3
    float weave = sin(p.y * 24.) * sin((p.x + p.z) * 24.); c *= (.93 + .07 * weave * (1. - smoothstep(.04, .16, length(fwidth(p))))) * (.86 + .24 * gNoise(p * .8)) * (.95 + .1 * gNoise(p * 7.));
#endif
#if DETAIL == 4
    float dust = (1. - smoothstep(2.4, 7.5, p.y + gNoise(p * .5) * 2.4)) * (.35 + .4 * gNoise(p * 1.7)); c = mix(c, vec3(.17, .135, .1), dust * .55); c *= .97 + .06 * gHash(floor(p * 22.));
#endif
#if DETAIL == 6
    vec3 q = vec3(p.x, p.y - FO, p.z) / FS; vec2 e = vec2(q.z - sign(q.z) * 1.1, q.y - .5); float r = length(e), t = atan(e.y, e.x); vec3 iris = c * (.55 + 1.1 * gNoise(vec3(cos(t) * 7., sin(t) * 7., r * 9.))) * mix(1.5, .8, smoothstep(.1, .26, r)), white = mix(vec3(.72, .67, .62), vec3(.6, .3, .26), smoothstep(.36, .7, abs(e.x)) * .5);
    c = mix(iris * smoothstep(.29, .24, r), white, smoothstep(.26, .3, r)); c *= smoothstep(.095, .125, r); c *= mix(1., .38, smoothstep(.02, .24, e.y)); c += 1.6 * smoothstep(.055, .03, length(e - vec2(.09, .1)));
#endif
    diffuseColor.rgb = c; }
#endif`);
  add('roughnessmap_fragment', `#ifdef DETAIL
#if DETAIL == 5
  { vec3 h = vec3(vObj.x, vObj.y - FO, vObj.z) / FS; vec2 l = lipLine(h.z); roughnessFactor -= .1 * step(l.y, h.y) * step(h.y, l.x) * step(abs(h.z), 1.) * step(1.8, h.x) + .1 * mound(h.z, .5) * step(-1.4, h.y) * step(2., h.x); }
#elif DETAIL == 4
  roughnessFactor += .35 * (1. - smoothstep(2.4, 7.5, vObj.y + gNoise(vObj * .5) * 2.4));
#endif
#endif`);
  add('normal_fragment_maps', `#ifdef DETAIL
#if DETAIL != 6 && DETAIL != 4
  { float near = 1. - smoothstep(.12, .7, length(fwidth(vObj))); if (near > .01) { float h0 = relief(vObj), hx = relief(vObj + dFdx(vObj)) - h0, hy = relief(vObj + dFdy(vObj)) - h0; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), ga = cross(sy, normal), gb = cross(normal, sx); float det = dot(sx, ga) * (gl_FrontFacing ? 1. : -1.); normal = normalize(abs(det) * normal - sign(det) * (hx * ga + hy * gb) * near); } }
#endif
#endif`);
  add('aomap_fragment', `#ifdef DETAIL
#if (DETAIL == 1 || DETAIL == 5) && NUM_DIR_LIGHTS > 0
  { float n = dot(geometry.normal, directionalLights[0].direction); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * vec3(.5, .13, .07) * .13 * smoothstep(-.35, .08, n) * (1. - smoothstep(.08, .55, n)); } // light glowing through skin at the edge of a shadow
#endif
#endif`);
  const detail = (m, n) => { m.defines.DETAIL = n; m.extensions = {derivatives: true}; return m; };
  class Matte extends THREE.MeshStandardMaterial { constructor(o = {}) { const {grime = true, ...rest} = o; for (const k in rest) if (rest[k] === undefined) delete rest[k]; super({roughness: .88, metalness: 0, ...rest}); this.plain = true; if (grime) this.defines.GRIME = ''; } }
  class Glossy extends THREE.MeshStandardMaterial { constructor(o = {}) { const {shininess = 30, specular, ...rest} = o; super({roughness: Math.max(.06, 1 - shininess / 115), metalness: 0, ...rest}); } }
  { // the noise picture, 32 cells across, shared by every material
    const n = 256, d = new Uint8Array(n * n * 4), cell = () => { const v = Array.from({length: 1024}, Math.random); return (x, y) => { const a = Math.floor(x), b = Math.floor(y); let s = x - a, t = y - b; s = s * s * (3 - 2 * s); t = t * t * (3 - 2 * t); const at = (i, j) => v[(j & 31) * 32 + (i & 31)]; return (at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t; }; }, f = [cell(), cell()];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4; d[o] = f[0](x / 8, y / 8) * 255; d[o + 1] = f[1](x / 8, y / 8) * 255; d[o + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.clone = () => t; for (const k of ['standard', 'physical']) THREE.ShaderLib[k].uniforms.grimeMap = {value: t};
  }
  S.lights_fragment_begin = S.lights_fragment_begin.replace(/(getPointDirectLightIrradiance\([^;]*;[\s\S]*?)RE_Direct\(/, '$1if (directLight.visible) RE_Direct(').replace(/(getSpotDirectLightIrradiance\([^;]*;[\s\S]*?)RE_Direct\(/, '$1if (directLight.visible) RE_Direct(');
  const late = {value: 0}, rooms = m => { m.defines.GRIME = ''; m.defines.WINDOWS = ''; m.onBeforeCompile = s => { s.uniforms.late = late; }; return m; };
  const T = {...THREE, MeshLambertMaterial: Matte, MeshPhongMaterial: Glossy};

  // ---------- Noise and surface textures ----------
  const SZ = 512, wrap = (a, n) => ((a % n) + n) % n;
  function noiseField(seed, base, octaves = 5) { const out = new Float32Array(SZ * SZ); let amp = .5, total = 0, f = base; for (let o = 0; o < octaves; o++, f *= 2, amp *= .55) { const grid = new Float32Array(f * f); let s = seed * 9301 + o * 49297 + 1; for (let i = 0; i < grid.length; i++) { s = (s * 16807) % 2147483647; grid[i] = s / 2147483647; } total += amp; for (let y = 0; y < SZ; y++) { const v = y * f / SZ, y0 = v | 0, y1 = (y0 + 1) % f; let t = v - y0; t = t * t * (3 - 2 * t); for (let x = 0; x < SZ; x++) { const u = x * f / SZ, x0 = u | 0, x1 = (x0 + 1) % f; let r = u - x0; r = r * r * (3 - 2 * r); const a = grid[y0 * f + x0], b = grid[y0 * f + x1], c = grid[y1 * f + x0], d = grid[y1 * f + x1]; out[y * SZ + x] += amp * (a + (b - a) * r + (c + (d - c) * r - a - (b - a) * r) * t); } } } for (let i = 0; i < out.length; i++) out[i] /= total; return out; }
  const big = noiseField(3, 4), fine = noiseField(11, 32, 4), grit = noiseField(29, 128, 2);
  function surface(shade) { // shade(big, fine, grit, x, y) returns red, green, blue and height, all 0 to 1
    const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = b.width = b.height = SZ; const p = a.getContext('2d'), q = b.getContext('2d'), m = p.createImageData(SZ, SZ), n = q.createImageData(SZ, SZ);
    for (let i = 0; i < SZ * SZ; i++) { const [r, g2, bl, h] = shade(big[i], fine[i], grit[i], i % SZ, i / SZ | 0), j = i * 4; m.data[j] = r * 255; m.data[j + 1] = g2 * 255; m.data[j + 2] = bl * 255; n.data[j] = n.data[j + 1] = n.data[j + 2] = h * 255; m.data[j + 3] = n.data[j + 3] = 255; } p.putImageData(m, 0, 0); q.putImageData(n, 0, 0); return [tex(a), tex(b)];
  }
  function tex(c) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }
  const lerp = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ground = () => { const [map, bump] = surface((b, f, k) => { const g2 = step(.4, .58, b * .7 + f * .3), v = .74 + f * .3 + (k - .5) * .5; return [lerp(.68, .46, g2) * v, lerp(.57, .47, g2) * v, lerp(.42, .27, g2) * v, f * .5 + k * .5]; }); return new Matte({map, bumpMap: bump, bumpScale: 1.6, roughness: 1}); };
  const asphalt = () => { const cracks = new Uint8Array(SZ * SZ); let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 7; i++) { let x = r() * SZ, y = r() * SZ, a = r() * 6.3; for (let k = 0; k < 260; k++) { a += (r() - .5) * .7; x += Math.cos(a); y += Math.sin(a); cracks[(wrap(y | 0, SZ)) * SZ + wrap(x | 0, SZ)] = 1; } } const [map, bump] = surface((b, f, k, x, y) => { const v = .285 + (b - .5) * .1 + (k - .5) * .1 + (f - .5) * .05, c = cracks[y * SZ + x]; return c ? [.17, .165, .16, .1] : [v * 1.02, v, v * .985, .3 + k * .7]; }); return new Matte({map, bumpMap: bump, bumpScale: .7, roughness: .86}); };
  const concrete = () => { const [map, bump] = surface((b, f, k, x, y) => { const j = x % 128 < 2 || y % 128 < 2, v = .66 + (b - .5) * .22 + (k - .5) * .12 + (f - .5) * .1; return j ? [.36, .35, .33, 0] : [v, v * .975, v * .93, .7 + k * .3]; }); return new Matte({map, bumpMap: bump, bumpScale: .8, roughness: .93}); };
  const waterNormal = () => surface((b, f) => [0, 0, 0, b * .5 + f * .5])[1];

  // ---------- Sky ----------
  function makeSky(radius = 12000) {
    const m = new T.Mesh(new T.SphereGeometry(radius, 32, 20), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: {hi: {value: new T.Color()}, lo: {value: new T.Color()}, sunDir: {value: new T.Vector3(0, 1, 0)}, sunTint: {value: new T.Color('#fff')}, dark: {value: 0}, warmth: {value: 0}, time: {value: 0}, moonDir: {value: new T.Vector3(-.45, .5, -.72).normalize()}},
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 hi, lo, sunDir, sunTint, moonDir; uniform float dark, time, warmth; varying vec3 vD;
        float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
        float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
        void main(){ vec3 d = normalize(vD); float h = d.y, day = 1. - dark; vec3 H = pow(hi, vec3(2.2)), L = pow(lo, vec3(2.2)); vec3 col = mix(L, H, pow(clamp(h * 1.7, 0., 1.), .55)) * mix(1.25, .8, dark);
          float s = max(dot(d, sunDir), 0.); vec3 tint = pow(sunTint, vec3(2.2)); col += tint * (pow(s, 6.) * (.1 + warmth * .35) + pow(s, 60.) * .35 + pow(s, 600.) * 1.5) * day; col += tint * smoothstep(.9993, .9997, s) * 40. * day;
          if (h > .015) { vec2 u = d.xz / (h + .16) * 1.25 + time * .003; float f = fbm(u), c = smoothstep(.47, .74, f) * smoothstep(.015, .16, h); float lit = clamp(.62 + (f - fbm(u + sunDir.xz * .22)) * 2.6, 0., 1.); vec3 cc = mix(L * .62 + .05 * day, mix(vec3(1.25), tint * 1.35, warmth) , lit) * mix(1., .05, dark); cc += tint * pow(s, 14.) * .5 * day; col = mix(col, cc, c * mix(.86, .6, dark));
            if (dark > .3) { vec3 q = d * 210.; vec3 id = floor(q); float r = h2(id.xy + id.z * 17.3), w = length(fract(q) - .5); col += (1. - c) * step(.9935, r) * smoothstep(.42, .0, w) * (.5 + r) * 1.4 * (dark - .3) * smoothstep(0., .25, h); float mo = dot(d, moonDir); col += (1. - c * .8) * dark * (smoothstep(.9994, .99955, mo) * vec3(3.2, 3.1, 2.8) * (.75 + .35 * n2(d.xy * 130.)) + pow(max(mo, 0.), 300.) * vec3(.12, .14, .2)); } }
          if (h < 0.) col = mix(col, vec3(.2, .175, .13) * mix(1., .05, dark), smoothstep(0., .06, -h)); gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`})); m.renderOrder = 300; m.frustumCulled = false; return m;
  }

  // ---------- Reflections of the sky (city) and of a lit room (interiors) ----------
  function reflections(renderer) {
    let pm = new T.PMREMGenerator(renderer); const box = new T.Scene(), inner = new T.Scene(); let ball = null, last = null, key = '';
    const panel = (c, w, h, d, x, y, z, side = T.FrontSide) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({color: c, side})); m.position.set(x, y, z); inner.add(m); }; panel(new T.Color(.62, .56, .5), 20, 10, 14, 0, 2, 0, T.BackSide); for (const x of [-5, 0, 5]) for (const z of [-3, 3]) panel(new T.Color(3.4, 3.1, 2.7), 2.6, .2, 1, x, 6.7, z); panel(new T.Color(1.9, 2.3, 2.6), .1, 3, 4, -9.8, 3, 0); panel(new T.Color(1.9, 2.3, 2.6), 5, 3, .1, 3, 3, -6.8);
    return {again() { pm = new T.PMREMGenerator(renderer); inner.env = last = null; key = ''; }, room: () => (inner.env ||= pm.fromScene(inner, .03, .1, 50).texture), sky(mesh, k) { if (k === key) return last.texture; key = k; if (!ball) { ball = new T.Mesh(new T.SphereGeometry(50, 24, 16), mesh.material); ball.frustumCulled = false; box.add(ball); } const old = last; last = pm.fromScene(box, 0, .1, 200); old?.dispose(); return last.texture; }};
  }

  // ---------- Final picture: contact shadows, glow, film tone curve, smooth edges ----------
  function film(renderer) {
    const gl2 = renderer.capabilities.isWebGL2, quad = new T.Mesh(new T.PlaneGeometry(2, 2)), scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; scene.add(quad); renderer.extensions?.get?.('EXT_color_buffer_float'); renderer.extensions?.get?.('EXT_color_buffer_half_float');
    const type = gl2 ? T.HalfFloatType : T.UnsignedByteType, make = (t = type, depth = false) => { const r = new T.WebGLRenderTarget(4, 4, {type: t, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: depth, stencilBuffer: depth}); r.texture.generateMipmaps = false; return r; }, main = make(type, true), ao = make(T.UnsignedByteType), b1 = make(), b2 = make(), b3 = make(), b4 = make(), ldr = make(T.UnsignedByteType); if (gl2) { main.depthTexture = new T.DepthTexture(4, 4); main.depthTexture.format = T.DepthStencilFormat; main.depthTexture.type = T.UnsignedInt248Type; }
    const V = 'varying vec2 uvv; void main(){ uvv = uv; gl_Position = vec4(position.xy, 0., 1.); }', pass = (uniforms, fragmentShader) => new T.ShaderMaterial({uniforms, vertexShader: V, fragmentShader: 'varying vec2 uvv;\n' + fragmentShader, depthTest: false, depthWrite: false}), u = v => ({value: v});
    const P = {
      ao: pass({d: u(main.depthTexture), px: u(new T.Vector2()), inv: u(new T.Matrix4()), radius: u(16), scale: u(1)}, `uniform sampler2D d; uniform vec2 px; uniform mat4 inv; uniform float radius, scale;
        vec3 at(vec2 t){ t = (floor(t / px * 2.) + .5) * px * .5; vec4 p = inv * vec4(vec3(t, texture2D(d, t).x) * 2. - 1., 1.); return p.xyz / p.w; }
        void main(){ if (texture2D(d, uvv).x > .99999) { gl_FragColor = vec4(1.); return; } vec3 p = at(uvv), a = at(uvv + vec2(px.x, 0.)) - p, a2 = p - at(uvv - vec2(px.x, 0.)), b = at(uvv + vec2(0., px.y)) - p, b2 = p - at(uvv - vec2(0., px.y)); vec3 n = normalize(cross(abs(a.z) < abs(a2.z) ? a : a2, abs(b.z) < abs(b2.z) ? b : b2));
          vec2 c = mod(floor(gl_FragCoord.xy), 4.); float r0 = (c.x * 4. + c.y + .5) / 16., R = clamp(radius * scale / -p.z, 3., 90.), s = 0.; for (int i = 0; i < 12; i++) { float t = (float(i) + r0) / 12., g = float(i) * 2.4 + r0 * 6.283; vec3 v = at(uvv + vec2(cos(g), sin(g)) * t * R * px) - p; float l = dot(v, v); s += max(0., dot(v, n) - .02 * -p.z * .06 - .25) / (l + 2.) * max(0., 1. - l / (radius * radius * 2.2)); }
          float o = clamp(1. - s * radius * .17, 0., 1.); gl_FragColor = vec4(mix(o, 1., smoothstep(1400., 3200., -p.z))); }`),
      down: pass({t: u(null), px: u(new T.Vector2()), cut: u(0)}, `uniform sampler2D t; uniform vec2 px; uniform float cut; vec3 g(vec2 o){ return min(texture2D(t, uvv + o * px).rgb, vec3(12.)); } void main(){ vec3 c = (g(vec2(-1.)) + g(vec2(1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.)) + g(vec2(0.)) * 2.) / 6.; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(cut > 0. ? c * max(0., l - cut) / max(l, .001) : c, 1.); }`),
      blur: pass({t: u(null), px: u(new T.Vector2())}, `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = texture2D(t, uvv).rgb * .227; c += (texture2D(t, uvv + px * 1.385).rgb + texture2D(t, uvv - px * 1.385).rgb) * .316; c += (texture2D(t, uvv + px * 3.23).rgb + texture2D(t, uvv - px * 3.23).rgb) * .0705; gl_FragColor = vec4(c, 1.); }`),
      mix: pass({t: u(main.texture), ao: u(ao.texture), g1: u(b1.texture), g2: u(b3.texture), apx: u(new T.Vector2()), expo: u(1), rich: u(1), time: u(0), dark: u(0)}, `uniform sampler2D t, ao, g1, g2; uniform vec2 apx; uniform float expo, rich, time, dark;
        vec3 aces(vec3 x){ return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
        void main(){ vec3 c = texture2D(t, uvv).rgb; if (rich > .5) { float o = 0.; vec2 mid = floor(uvv / apx + .5); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) o += texture2D(ao, (mid + vec2(float(x), float(y)) * 2. - 1.) * apx).r; o *= .25; /* each look blends four dots, so this covers 4 by 4 */ float l = dot(c, vec3(.3, .59, .11)); c *= mix(vec3(1.), mix(vec3(o), pow(vec3(o), vec3(1.15, 1.08, 1.)), .6), 1. - smoothstep(1., 3., l)); c += texture2D(g1, uvv).rgb * .1 + texture2D(g2, uvv).rgb * .13; }
          { float l = max(c.r, max(c.g, c.b)) * expo; c *= l > .8 ? (.8 + (l - .8) / (1. + (l - .8) * .22)) / l : 1.; } /* bright lights keep their colour instead of burning out */ c = aces(c * expo); c = pow(c, vec3(1. / 2.2)); float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, 1.06); c = mix(c, c * c * (3. - 2. * c), .3); c = mix(c * vec3(.97, 1., 1.05), c * vec3(1.035, 1.005, .955), smoothstep(.1, .8, g)); vec2 q = uvv - .5; c *= 1. - dot(q, q) * .26; c += (fract(sin(dot(uvv * 913. + time, vec2(12.9898, 78.233))) * 43758.5453) - .5) * mix(.007, .014, dark); gl_FragColor = vec4(c, g); }`),
      edge: pass({t: u(ldr.texture), px: u(new T.Vector2()), crisp: u(.4)}, `uniform sampler2D t; uniform vec2 px; uniform float crisp; float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); } void main(){ vec3 m = texture2D(t, uvv).rgb; vec3 ca = texture2D(t, uvv + vec2(-1., -1.) * px).rgb, cb = texture2D(t, uvv + vec2(1., -1.) * px).rgb, cc = texture2D(t, uvv + vec2(-1., 1.) * px).rgb, cd = texture2D(t, uvv + px).rgb, soft = (ca + cb + cc + cd) * .25; float a = L(ca), b = L(cb), c = L(cc), d = L(cd), e = L(m), lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d))); if (hi - lo < max(.04, hi * .09)) { gl_FragColor = vec4(m + clamp((m - soft) * crisp * 1.6, -.06, .06), 1.); return; }
          vec2 q = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); q = clamp(q / (min(abs(q.x), abs(q.y)) + max((a + b + c + d) * .03125, .0078)), -8., 8.) * px; vec3 A = .5 * (texture2D(t, uvv + q * (1. / 3. - .5)).rgb + texture2D(t, uvv + q * (2. / 3. - .5)).rgb), B = A * .5 + .25 * (texture2D(t, uvv - q * .5).rgb + texture2D(t, uvv + q * .5).rgb); float l = L(B); vec3 r = l < lo || l > hi ? A : B; gl_FragColor = vec4(clamp(r + clamp((r - soft) * crisp, -.09, .09), 0., 1.), 1.); }`),
    };
    let W = 0, H = 0; const size = new T.Vector2(), run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); }, drawn = new Set(), self = {rich: gl2, plain: false, stats: null, draw(world, camera, {exposure = 1, radius = 16, dark = 0} = {}) {
      drawn.add(world);
      if (self.plain) { renderer.toneMappingExposure = exposure * (1 - dark * .4); /* no soft glow here, so night lights need turning down */ renderer.setRenderTarget(null); renderer.render(world, camera); self.stats = {calls: renderer.info.render.calls, tris: renderer.info.render.triangles}; return; } // straight to the screen, with no extra pictures in memory
      renderer.getDrawingBufferSize(size); if (size.x !== W || size.y !== H) { W = size.x; H = size.y; main.setSize(W, H); ldr.setSize(W, H); ao.setSize(W >> 1 || 1, H >> 1 || 1); for (const b of [b1, b2]) b.setSize(W >> 2 || 1, H >> 2 || 1); for (const b of [b3, b4]) b.setSize(W >> 4 || 1, H >> 4 || 1); }
      renderer.setRenderTarget(main); renderer.render(world, camera); self.stats = {calls: renderer.info.render.calls, tris: renderer.info.render.triangles}; const shadows = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      if (self.rich) { P.ao.uniforms.px.value.set(2 / W, 2 / H); P.ao.uniforms.inv.value.copy(camera.projectionMatrixInverse); P.ao.uniforms.radius.value = radius; P.ao.uniforms.scale.value = H / 4 / Math.tan(camera.fov * Math.PI / 360); run(P.ao, ao);
        const D = P.down.uniforms, B = P.blur.uniforms; D.t.value = main.texture; D.px.value.set(1.5 / W, 1.5 / H); D.cut.value = .95; run(P.down, b1); B.t.value = b1.texture; B.px.value.set(4 / W, 0); run(P.blur, b2); B.t.value = b2.texture; B.px.value.set(0, 4 / H); run(P.blur, b1); D.t.value = b1.texture; D.px.value.set(4 / W, 4 / H); D.cut.value = 0; run(P.down, b3); for (const k of [1, 2]) { B.t.value = b3.texture; B.px.value.set(16 * k / W, 0); run(P.blur, b4); B.t.value = b4.texture; B.px.value.set(0, 16 * k / H); run(P.blur, b3); } }
      const M = P.mix.uniforms; M.apx.value.set(2 / W, 2 / H); M.expo.value = exposure; M.rich.value = self.rich ? 1 : 0; M.time.value = clock % 10; M.dark.value = dark; run(P.mix, ldr); P.edge.uniforms.px.value.set(1 / W, 1 / H); P.edge.uniforms.crisp.value = renderer.getPixelRatio() < (window.devicePixelRatio || 1) - .05 ? .6 : .4; /* a stretched picture needs more */ run(P.edge, null); renderer.shadowMap.autoUpdate = shadows;
    }, simple() { self.plain = true; self.rich = false; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.outputEncoding = T.sRGBEncoding; for (const r of [main, ao, b1, b2, b3, b4, ldr]) r.dispose(); for (const w of drawn) w.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; }); }}; return self;
  }

  // ---------- Faces and hair share one sculpted head ----------
  const bell = (x, w) => Math.exp(-(x / w) * (x / w)), sm = step;
  function headPoint(x, y, z, f = 0) { // unit sphere direction (x forward, y up) to head surface. f: 0 a man's face, 1 a woman's
    const mix2 = (a, b) => a + (b - a) * f, q = Math.max(0, x), wide = Math.abs(z), jaw = y < 0 ? 1 - mix2(.17, .31) * Math.pow(-y, 1.5) : 1; let px = x, py = y, pz = z * jaw; if (y < 0) px *= x > 0 ? 1 - .1 * -y : 1 - .36 * -y; if (x < 0 && y > -.2) px *= 1.1;
    const slim = mix2(.1, .078) + .045 * sm(.2, -.14, y), nose = bell(z, slim) * (y > -.19 ? sm(.36, -.13, y) : sm(-.31, -.19, y)); px += q * (mix2(.205, .145) * nose + .045 * bell(z, .2) * bell(y + .15, .1)); // the bridge is narrow and the tip is round
    px -= q * .12 * bell(wide - .37, .17) * bell(y - .12, .12); px += q * mix2(.075, .02) * bell(y - .29, .08) * bell(z, .52); px -= q * .03 * bell(z, .12) * bell(y - .2, .07); px += q * mix2(.05, .075) * bell(z, mix2(.29, .25)) * (bell(y + .4, .05) + 1.1 * bell(y + .515, .055)); px -= q * .035 * bell(z, .26) * bell(y + .46, .024); px -= q * .03 * bell(z, .3) * bell(y + .62, .05);
    px += q * mix2(.105, .06) * bell(y + .8, .15) * bell(z, mix2(.4, .24)); px += q * mix2(.03, .05) * bell(wide - .52, .2) * bell(y + .06, .15); px -= q * mix2(.045, .02) * bell(wide - .55, .16) * bell(y + .4, .14); px += q * .07 * bell(wide - .115, .055) * bell(y + .24, .065);
    pz *= 1 + mix2(.1, .015) * bell(y + .55, .2) * (x > -.2 ? 1 : 0) + .035 * bell(y + .03, .16) * q - .035 * bell(y + .33, .12) * q - .045 * bell(y - .24, .17) * q; return [px * 3.55, py * 4.45, pz * mix2(3.05, 2.95)];
  }
  function mould(shape, u = 40, v = 28, front = 0) { /* front: how many of the corners gather at the face */ const g2 = new T.SphereGeometry(1, u, v), p = g2.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); if (front) { const r = Math.hypot(x, z), a = Math.atan2(z, x), b = i % (u + 1) === 0 || i % (u + 1) === u ? a : a - front * Math.sin(a); x = Math.cos(b) * r; z = Math.sin(b) * r; } p.setXYZ(i, ...shape(x, p.getY(i), z)); } g2.computeVertexNormals(); const n = g2.attributes.normal; for (let j = 0; j <= v; j++) { const a = j * (u + 1), b = a + u, m = [n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)], l = Math.hypot(...m) || 1; for (const i of [a, b]) n.setXYZ(i, m[0] / l, m[1] / l, m[2] / l); } return g2; } // the last lines hide the seam
  const HEAD = mould(headPoint, 48, 36);
  function hairShape(cut, u = 64, v = 46, hat, f = 0) { // hat: how high the hair may stand under what you have on your head
    const T2 = {short: .085, fade: .04, curly: .2, curls: .13, long: .13, bob: .15, pony: .06, bun: .06, afro: .62, mohawk: .035, bald: 0}[cut] ?? .13, down = {long: 4.4, bob: 1.35}[cut] || 0, tied = cut === 'pony' || cut === 'bun', edge = down ? .8 : tied ? .66 : cut === 'afro' || cut === 'curly' ? .62 : .655;
    return mould((x, y, z) => {
      const [a, b, c] = headPoint(x, y, z, f), side = Math.abs(z), front = x > 0 ? sm(0, .72, x) : 0, part = sm(-.12, .12, z - .16); // front: 1 over the forehead. part: which side of the parting
      const az = x / (Math.hypot(x, z) || 1), line = down && (y > -.05 ? x < .46 : az < .34) ? -1.2 + 1.9 * (y > -.05 ? sm(.2, .46, x) : 0) : lerp(x < -.3 ? tied ? -.3 : -.42 : .02, edge - (down ? .16 * bell(z - .5, .22) + .2 * bell(z + .52, .26) : .05 * bell(side - .3, .12)), front) + .012 * Math.sin(z * 17 + 1) * front + .012 * Math.sin(z * 41) * front - (!f && !down && x > -.05 && x < .22 ? .22 * bell(x - .08, .1) : 0) + (cut === 'fade' && x < .5 ? .12 : 0), on = sm(line - .06, line + .06, y); let t = T2;
      if (cut === 'short') t += .07 * sm(.35, .9, y) + .016 * Math.sin(z * 19 + x * 6) * sm(.3, .8, y) + .09 * bell(x - .45, .32) * sm(.5, .8, y) * (1 + .5 * z) - .045 * bell(z - .42, .05) * sm(.5, .75, y) * (x > -.4 ? 1 : 0); if (cut === 'curly') t += .1 * Math.sin(x * 15 + y * 9) * Math.sin(z * 15 + y * 7); if (cut === 'afro') t += .05 * Math.sin(x * 21) * Math.sin(z * 21 + y * 17); if (cut === 'mohawk') t += .62 * bell(z, .16) * sm(-.1, .4, y); if (cut === 'fade') t += .1 * sm(.5, .85, y);
      if (down) t += .025 * Math.sin(z * 26 + x * 14) + .07 * bell(side - .55, .3) * sm(.9, .4, y) - .05 * bell(z - .16, .05) * sm(.4, .8, y) * (x > -.5 ? 1 : 0) + .03 * part; if (tied) t += .012 * Math.sin(Math.atan2(z, y - .1) * 24) + .03 * sm(.6, 1, y);
      if (hat) t = Math.min(t, hat.room(a, b, c)); const k = on > .02 ? 1 + t * on : .93, fall = down && y < .1 && on > .02 ? sm(.1, -.9, y) : 0; // long hair hangs straight down past the jaw, a little fuller than the head
      return [a * k * (1 - .1 * fall) - fall * (cut === 'long' ? 1.1 : .35) * (x < 0 ? 1 : .6), b * k - fall * down, (fall ? lerp(c * k, Math.sign(c) * Math.max(Math.abs(c), 2.7 * Math.sqrt(Math.max(0, 1 - Math.min(1, (x * 1.05) ** 2)))) * 1.16, fall * .9) : c * k)];
    }, u, v);
  }
  const hairs = {}, HAIRCAP = cut => hairs[cut] ||= hairShape(cut);

  // ---------- Trees and grass ----------
  const sheet = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return new T.CanvasTexture(c); }, R = Math.random;
  const leafMap = sheet(256, 256, t => { for (let i = 0; i < 230; i++) { const a = R() * 6.3, q = Math.sqrt(R()) * 104, x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q, v = 120 + R() * 110; t.save(); t.translate(x, y); t.rotate(R() * 6.3); t.fillStyle = `rgb(${v * .86 | 0},${v | 0},${v * .62 | 0})`; t.beginPath(); t.ellipse(0, 0, 13, 5.4, 0, 0, 6.3); t.fill(); t.fillStyle = '#ffffff30'; t.fillRect(-11, -.6, 22, 1.2); t.restore(); } });
  const bladeMap = sheet(128, 64, t => { for (let i = 0; i < 46; i++) { const x = 6 + R() * 116, h = 24 + R() * 38, b = (R() - .5) * 26, v = 130 + R() * 105; t.fillStyle = `rgb(${v | 0},${v * .97 | 0},${v * .62 | 0})`; t.beginPath(); t.moveTo(x - 1.8, 64); t.quadraticCurveTo(x, 64 - h * .6, x + b, 64 - h); t.quadraticCurveTo(x + 2, 64 - h * .5, x + 1.8, 64); t.fill(); } });
  const card = map => { const m = new Matte({map, alphaTest: .42, side: T.DoubleSide, roughness: .95, grime: false}); m.plain = false; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;'); }; return m; }, leafMat = card(leafMap), grassMat = card(bladeMap), leafShadow = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, map: leafMap, alphaTest: .42, side: T.DoubleSide});
  function cards(list) { const pos = [], nor = [], uv = [], idx = []; list.forEach(({c, a, b, n}, i) => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => { pos.push(c[0] + a[0] * p + b[0] * q, c[1] + a[1] * p + b[1] * q, c[2] + a[2] * p + b[2] * q); nor.push(...n); uv.push((p + 1) / 2, (q + 1) / 2); }); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g2.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g2.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g2.setIndex(idx); return g2; }
  const crown = (count, big) => cards(Array.from({length: count}, (_, i) => { const y = 1 - (i + .5) / (count / 2), r = Math.sqrt(1 - Math.min(1, y * y)), a = i * 2.39996, k = i % 4 ? .72 + R() * .2 : .4, d = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), lump = 1 + .16 * Math.sin(a * 3 + y * 4), c = d.clone().multiplyScalar(k * lump), e = new T.Vector3(R() - .5, R() - .5, R() - .5).normalize(), u = new T.Vector3().crossVectors(d.clone().add(e.multiplyScalar(.9)), new T.Vector3(.2, 1, .1)).normalize(), w = new T.Vector3().crossVectors(u, d.clone().add(e)).normalize(), s = (.36 + R() * .1) * big, n = d.clone().add(new T.Vector3(0, .35, 0)).normalize(); c.y *= .82; if (c.y < -.35) c.y = -.35 - (c.y + .35) * .3; return {c: c.toArray(), a: u.multiplyScalar(s).toArray(), b: w.multiplyScalar(s).toArray(), n: n.toArray()}; })), CROWN = crown(64, 1), CROWNLET = crown(20, 1.7);
  const TUFT = cards([0, 1, 2].map(i => { const a = i * Math.PI / 3 + .2; return {c: [0, .5, 0], a: [Math.cos(a), 0, Math.sin(a)], b: [0, .5, 0], n: [0, 1, 0]}; }));
  const weld = list => { const pos = [], nor = []; for (const g2 of list) { const p = g2.index ? g2.toNonIndexed() : g2; for (const v of p.attributes.position.array) pos.push(v); for (const v of p.attributes.normal.array) nor.push(v); } const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g2.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g2; };
  const TRUNK = weld([new T.CylinderGeometry(3.4, 6.4, 34, 9).translate(0, 17, 0), ...Array.from({length: 5}, (_, i) => { const a = i * 1.26 + .3; return new T.CylinderGeometry(1, 2.7, 34, 6).translate(0, 17, 0).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(Math.sin(a) * .75, 0, Math.cos(a) * .75))).translate(0, 30, 0); }), ...Array.from({length: 4}, (_, i) => new T.ConeGeometry(2.6, 13, 5).rotateZ(1.2).rotateY(i * 1.6 + .4).translate(Math.cos(i * 1.6 + .4) * 5, 1.4, -Math.sin(i * 1.6 + .4) * 5))]);

  // Everything in a model that never moves becomes a few big pieces: one for all the plain colours, and one for each other material
  const stone = new Matte({vertexColors: true});
  function pack(list, colour) { let n = 0, q = 0; for (const [geo] of list) { n += geo.attributes.position.count; q += geo.index ? geo.index.count : geo.attributes.position.count; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = colour ? null : new Float32Array(n * 2), col = colour ? new Float32Array(n * 3) : null, idx = n > 65535 ? new Uint32Array(q) : new Uint16Array(q), v = new T.Vector3(), N = new T.Matrix3(); let a = 0, b = 0;
    for (const [geo, matrix, tint] of list) { const P = geo.attributes.position, G = geo.attributes.normal, U = geo.attributes.uv, K = geo.attributes.color, flip = matrix.determinant() < 0; N.getNormalMatrix(matrix); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(matrix).toArray(pos, (a + i) * 3); v.fromBufferAttribute(G, i).applyMatrix3(N).normalize().toArray(nor, (a + i) * 3); if (uv && U) { uv[(a + i) * 2] = U.getX(i); uv[(a + i) * 2 + 1] = U.getY(i); } if (col) { col[(a + i) * 3] = tint.r * (K ? K.getX(i) : 1); col[(a + i) * 3 + 1] = tint.g * (K ? K.getY(i) : 1); col[(a + i) * 3 + 2] = tint.b * (K ? K.getZ(i) : 1); } } const m = geo.index ? geo.index.count : P.count; for (let i = 0; i < m; i += 3) { const at = j => a + (geo.index ? geo.index.getX(i + j) : i + j); idx[b++] = at(0); idx[b++] = at(flip ? 2 : 1); idx[b++] = at(flip ? 1 : 2); } a += P.count; }
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) out.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (col) out.setAttribute('color', new T.BufferAttribute(col, 3)); out.setIndex(new T.BufferAttribute(idx, 1)); return out; }
  function settle(group) { group.updateMatrixWorld(true); const back = group.matrixWorld.clone().invert(), sets = new Map(), gone = []; group.traverse(o => { const m = o.material; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(m) || o.customDepthMaterial || !o.visible || o.children.length || !o.geometry.attributes.normal) return; const plain = m.plain && !m.map && !m.transparent && !m.vertexColors && !m.emissive.getHex() && m.side === T.FrontSide, key = (plain ? 'plain' : m.uuid + o.renderOrder) + o.castShadow; if (!sets.has(key)) sets.set(key, {plain, like: o, list: []}); sets.get(key).list.push([o.geometry, new T.Matrix4().multiplyMatrices(back, o.matrixWorld), m.color]); gone.push(o); });
    if (gone.length <= sets.size) return; for (const o of gone) o.parent.remove(o); for (const {plain, like, list} of sets.values()) { const m = new T.Mesh(pack(list, plain || like.material.vertexColors), plain ? stone : like.material); m.castShadow = like.castShadow; m.receiveShadow = like.receiveShadow; m.renderOrder = like.renderOrder; group.add(m); } }

  return {T, late, rooms, detail, pack, settle, ground, asphalt, concrete, waterNormal, makeSky, reflections, film, HEAD, HAIRCAP, HAIR: hairShape, mould, headPoint, CROWN, CROWNLET, TRUNK, TUFT, leafMat, grassMat, leafShadow, step, lerp, tex};
})();

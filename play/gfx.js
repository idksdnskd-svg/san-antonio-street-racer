// Realistic rendering kit shared by the city (world3d.js) and the rooms (rooms3d.js):
// physically based materials, sky with clouds, reflections, contact shadows, glow, film colour, and the natural and car models.
const GFX = (() => {
  if (!window.THREE) return null;
  // ---------- Colours are chosen as screen colours, so every shader converts them to real light before lighting ----------
  const S = THREE.ShaderChunk, add = (k, s) => S[k] += '\n' + s + '\n';
  add('color_fragment', `diffuseColor.rgb = pow(max(diffuseColor.rgb, 0.), vec3(2.2));
#ifdef GRIME
  { vec3 q = vGrime; vec2 u = vec2(q.x + q.y * .37, q.z + q.y * .81); vec2 g0 = texture2D(grimeMap, u * .0009).rg, g1 = texture2D(grimeMap, u * .021).rg; float a = g0.r * .6 + g0.g * .4, b = g1.r * .6 + g1.g * .4; diffuseColor.rgb *= (.74 + .46 * a) * (.86 + .28 * b); diffuseColor.rgb *= mix(.72, 1., smoothstep(-2., 26., q.y + a * 14.) + step(q.y, .05)); diffuseColor.rgb *= 1. - wetness.x * (q.y < .2 ? .3 : .16); /* rain darkens stone */
#ifdef ROAD
    { vec3 k = texture2D(roadMap, q.xz * .0023).rgb; float where = texture2D(grimeMap, q.zx * .00062).g, n = texture2D(grimeMap, q.xz * .0087).r; /* cracks, repairs and stains, each only in some places, so nothing seems to repeat */
      diffuseColor.rgb *= 1. - .5 * k.r * smoothstep(.44, .6, where); diffuseColor.rgb *= 1. - .3 * k.g * smoothstep(.42, .56, b); diffuseColor.rgb *= mix(.86, 1.12, n);
#ifdef LANES
      float o = abs(vLane.x), w = vLane.y, mid = w > 75. ? (o < 44. ? 24. : (w + 34.) * .5) : (w - 10.) * .5, d = abs(o - mid), t = (d - 10.5) / 4.6, worn = exp(-t * t); /* two paths polished by tires, and a line of drips between them */
      diffuseColor.rgb *= 1. - .34 * worn * (.5 + n) - .36 * exp(-d * d * .035) * smoothstep(.35, .75, n + k.b * .3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .165, .13), smoothstep(w - 17., w - 3., o) * (.25 + .5 * a)); roadShine = worn * .13; float low1 = smoothstep(w - 34., w - 8., o) * .16 - worn * .05;
#else
      float low1 = 0.;
#endif
      { float m = texture2D(grimeMap, q.xz * .0021).g * .72 + n * .13 + where * .15 + low1 * 1.25, film = wetness.x * smoothstep(.2, .65, m + .1), pool = smoothstep(.66 - wetness.y, .78 - wetness.y, m); damp = max(pool, film * .55); pooled = pool; diffuseColor.rgb *= 1. - .5 * damp; } // water darkens the road, and stands in the low spots
    }
#endif
#ifdef BARK
    { float n = texture2D(grimeMap, vec2((q.x + q.z) * .02, q.y * .0022)).r * .55 + texture2D(grimeMap, vec2((q.x - q.z) * .061, q.y * .0065)).g * .45; diffuseColor.rgb *= .35 + 1.25 * smoothstep(.25, .75, n); }
#endif
#ifdef WORN
    { float n = texture2D(grimeMap, q.xz * .031).r * .6 + texture2D(grimeMap, q.zx * .11).g * .4; diffuseColor.rgb = mix(vec3(.075, .073, .07), diffuseColor.rgb * .86, smoothstep(.2, .5, n + b * .12) * .9); } /* paint that has been driven over for years */
#endif
  }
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
  add('emissivemap_fragment', `#ifdef PANES
  totalEmissiveRadiance *= roomGlow;
#endif`);
  // PANES: behind every window is a room with a back wall, a floor, a ceiling and some furniture. They are only worked out from the direction you look in, so they cost no extra shapes
  add('uv_pars_vertex', '#ifdef PANES\nvarying vec3 vFace;\n#endif'); add('project_vertex', '#if defined(PANES) && defined(USE_INSTANCING)\nvFace = normalize(mat3(instanceMatrix) * normal);\n#endif');
  add('uv_pars_fragment', `#ifdef PANES
#ifdef USE_COLOR
#define vJamb vColor
#else
#define vJamb vec3(.7)
#endif
varying vec3 vFace; float pane = 0.; vec3 roomGlow = vec3(0.);
#endif`);
  add('metalnessmap_fragment', `#ifdef PANES
  pane = smoothstep(.36, .2, roughnessFactor); if (pane > .01) {
    vec3 far = vGrime - cameraPosition; vec3 d = normalize(far), n = normalize(vFace); vec3 right = vec3(n.z, 0., -n.x), v = vec3(dot(d, right) / 44., d.y / 40., max(.02, -dot(d, n)) / 34.); vec2 id = floor(vUv * 4.), f = fract(vUv * 4.);
    vec3 q = fract(vec3(id, floor(vTower.x + vTower.y * 1.7)).xyz * vec3(.1031, .1137, .0973)); q += dot(q, q.yzx + 33.33); vec2 r = fract((q.xx + q.yz) * q.zy), r2 = fract(r.yx * vec2(17.3, 41.9) + r.xy);
    vec2 deep = f + v.xy / v.z * .115; vec2 lowEdge = HOLE.xy, highEdge = HOLE.zw; bool jamb = deep.x < lowEdge.x || deep.x > highEdge.x || deep.y < lowEdge.y || deep.y > highEdge.y; /* the glass sits four units back, so you see the side of the wall around it */
    vec3 at = vec3(clamp(deep, .001, .999), 0.), k = (step(0., v) - at) / v; k.z = 1. / v.z; float m = min(k.x, min(k.y, k.z)); vec3 h = at + v * m; vec3 wall = mix(mix(vec3(.5, .42, .32), vec3(.42, .46, .48), step(.4, r2.x)), vec3(.52, .3, .22), step(.82, r2.x));
    vec3 c = m == k.y ? (v.y > 0. ? vec3(.6) : vec3(.16, .1, .06) * (.8 + .4 * step(.5, fract(h.x * 5.)))) : wall * (m == k.z ? 1. : .72);
    if (m == k.z) { float u = h.x + r2.y * .3; c = mix(c, vec3(.09, .06, .045), step(h.y, .3 + .22 * step(.5, r.x)) * step(.3, u) * step(u, .86)); c = mix(c, vec3(.2, .3, .34) * (.5 + r2.y), step(.55, h.y) * step(h.y, .8) * step(.38, u) * step(u, .66) * step(.35, r2.y)); }
    c *= .5 + .5 * h.y; c *= 1. - .35 * h.z; float lamp = exp(-6. * length(vec2(h.x - .5, (h.y - 1.) * .8)));
#ifdef OFFICE
    float hung = 1. - step(.55, r2.x) * r2.y * .6; vec3 cloth = vec3(.5, .5, .47) * (.8 + .2 * step(.5, fract(f.y * 26.)));  bool shade = f.y > hung;
#else
    float hung = .1 + .24 * r2.y; vec3 cloth = mix(vec3(.55, .5, .42), vec3(.34, .15, .12), step(.75, r2.x)) * (.72 + .28 * sin(f.x * 95.)); bool shade = r.y > .35 && (f.x < .26 + hung * .4 || f.x > .74 - hung * .4);
#endif
    if (shade) { c = cloth; lamp = .22; }
    float on = step(r.x, late * .46); vec3 tone = mix(vec3(1., .7, .38), vec3(.86, .95, 1.), step(.72, r.y)); roomGlow = c * tone * on * (.55 + 2.6 * lamp) * (.5 + .7 * r2.x) * pane; float near = 1. - smoothstep(1100., 2600., length(far)); if (jamb && near > .3) { roomGlow = vec3(0.); }
    vec3 day = c * (shade ? .5 : .17); day = mix(vec3(.035, .042, .046), day, near); diffuseColor.rgb = mix(diffuseColor.rgb, day, pane); roughnessFactor = mix(roughnessFactor, .05, pane); if (jamb && near > .3) { pane = 0.; roughnessFactor = .9; diffuseColor.rgb = pow(vJamb, vec3(2.2)) * (deep.y > highEdge.y ? .16 : deep.y < lowEdge.y ? .75 : .38); }
#ifdef OFFICE
    diffuseColor.rgb += vec3(.13, .17, .19) * pane; metalnessFactor = mix(metalnessFactor, .72, pane); // coated glass, half a mirror
#else
    diffuseColor.rgb += vec3(.03) * pane; metalnessFactor = mix(metalnessFactor, .45, pane);
#endif
  }
#endif`);
  // SHOP: a big window with the place behind it, worked out from the direction you look in. 0 sells goods, 1 is a lobby, 2 is a place to eat. CLAD: walls of brick, block, boards or scored stucco. Both are measured in the world, so no wall needs a picture of its own
  add('uv_pars_fragment', `#if defined(SHOP) || defined(CLAD)
vec3 shopGlow = vec3(0.); vec3 tilt = vec3(0.);
float dice(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
#endif
#ifdef SHOP
uniform float late;
vec3 goods(vec2 p, float seed) { float r = dice(p + seed); vec3 c = r < .2 ? vec3(.62, .1, .07) : r < .38 ? vec3(.75, .5, .08) : r < .55 ? vec3(.1, .26, .48) : r < .7 ? vec3(.16, .38, .15) : r < .86 ? vec3(.7, .66, .56) : vec3(.36, .17, .08); return c * (.6 + .5 * dice(p.yx + seed + 9.)); }
#endif`);
  add('metalnessmap_fragment', `#ifdef SHOP
#ifdef PAINTED
  float glassy = smoothstep(.36, .2, roughnessFactor);
#else
  float glassy = 1.;
#endif
  if (glassy > .01) { vec3 far = vGrime - cameraPosition, d = normalize(far), n = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)); n = normalize(vec3(n.x, 0., n.z) + 1e-5); vec3 right = vec3(n.z, 0., -n.x);
    float x0 = dot(vGrime, right), y0 = vGrime.y, H = 41., D = 46., up = d.y, in1 = max(.03, -dot(d, n)), side = dot(d, right); bool high = y0 > 62.; if (high) { y0 = mod(y0, 40.); H = 40.; } y0 = clamp(y0, .5, H - .5);
    float seed = floor(dot(vGrime, n) / 9.) * 7.; float kz = D / in1, ky = (up > 0. ? H - y0 : -y0) / (abs(up) < .001 ? .001 * (up > 0. ? 1. : -1.) : up), k = min(kz, ky), fade = 1. - smoothstep(500., 1300., length(far)); vec2 b = vec2(x0 + side * k, y0 + up * k); float deep = in1 * k; vec3 c;
    vec2 tube = abs(vec2(fract(b.x / 34.) - .5, fract(deep / 18.) - .5)); float lamp = step(kz, ky) > .5 || up < 0. ? 0. : step(tube.x, .34) * step(tube.y, .13);
#if SHOP == 0
    if (k == kz) { c = vec3(.5, .47, .41); if (!high && b.y < 31.) { float row = floor(b.y / 7.5), a = fract(b.y / 7.5), col = floor(b.x / 3.4 + row * .37); c = a < .1 ? vec3(.55) : a < .82 - .3 * dice(vec2(col, row)) ? goods(vec2(col, row), seed) : vec3(.07); if (dice(vec2(floor(b.x / 30.), 3.)) < .4) c = mix(vec3(.55, .7, .78), c, .5) + .12; } }
    else c = up > 0. ? vec3(.62) : mix(vec3(.42, .41, .38), vec3(.5, .49, .46), step(.5, fract(floor(b.x / 9.) * .5 + floor(deep / 9.) * .5)));
    if (!high) { float kg = 19. / in1; vec2 g = vec2(x0 + side * kg, y0 + up * kg); if (kg < k && g.y > 0. && g.y < 19. && fract(g.x / 46. + seed * .13) < .74) { float row = floor(g.y / 6.4), a = fract(g.y / 6.4), col = floor(g.x / 2.9 + row * .4); c = a < .13 ? vec3(.62) : a < .86 - .25 * dice(vec2(col, row + 7.)) ? goods(vec2(col, row), seed + 4.) : vec3(.1); lamp = 0.; } }
#elif SHOP == 1
    if (k == kz) { c = mix(vec3(.46, .4, .32), vec3(.38, .41, .42), step(.5, dice(vec2(seed, 2.)))); float cell = floor(b.x / 38.), u = fract(b.x / 38.); if (b.y < 13. + 4. * dice(vec2(cell, 1.)) && u > .16 && u < .7) c = mix(vec3(.16, .1, .07), vec3(.12, .19, .22), step(.5, dice(vec2(cell, 5.)))); if (b.y > 19. && b.y < 31. && u > .28 && u < .58) c = goods(vec2(cell, 8.), seed) * .8; if (b.y < 3.) c *= .5; }
    else c = up > 0. ? vec3(.62) : vec3(.3, .2, .13) * (.8 + .3 * dice(vec2(floor(b.x / 5.), 1.)));
    { float kg = 14. / in1; vec2 g = vec2(x0 + side * kg, y0 + up * kg); float cell = floor(g.x / 52. + .3), u = fract(g.x / 52. + .3) * 52.; if (kg < k && dice(vec2(cell, seed)) > .35 && g.y < 19. && length(vec2((u - 14.) / 6.5, (g.y - 13.) / 7.)) < .8 + .3 * dice(floor(g * 1.3))) { c = vec3(.09, .2, .06) * (.6 + dice(floor(g * 1.6))); lamp = 0.; } else if (kg < k && dice(vec2(cell, seed)) > .35 && g.y < 6. && abs(u - 14.) < 3.6) { c = vec3(.5, .26, .15); lamp = 0.; } }
#else
    if (k == kz) { c = mix(vec3(.44, .2, .11), vec3(.42, .33, .2), step(.5, dice(vec2(seed, 2.)))); if (b.y < 15.) c = vec3(.2, .1, .05) * (.8 + .3 * dice(vec2(floor(b.x / 3.), 4.))); float a = fract(b.y / 7.); if (b.y > 16. && b.y < 30. && fract(b.x / 58.) < .6) c = a < .12 ? vec3(.24, .13, .06) : a < .7 && fract(b.x / 2.6) < .6 ? goods(vec2(floor(b.x / 2.6), floor(b.y / 7.)), seed) * .8 : c * .6; }
    else c = up > 0. ? vec3(.34, .27, .2) : mix(vec3(.4, .16, .09), vec3(.46, .2, .12), step(.5, fract(floor(b.x / 8.) * .5 + floor(deep / 8.) * .5)));
    lamp = 0.; { float kg = 17. / in1; vec2 g = vec2(x0 + side * kg, y0 + up * kg); float u = (fract(g.x / 34.) - .5) * 34.; if (kg < k && (abs(g.y - 12.) < .8 && abs(u) < 8. || g.y < 12. && abs(u) < .8 || g.y < 17. && abs(abs(u) - 11.) < .7 || abs(g.y - 7.6) < .7 && abs(abs(u) - 9.) < 2.6)) c = vec3(.16, .08, .04); if (kg < k && g.y > 27. && abs(u) < .3) c = vec3(.05); if (kg < k && length(vec2(u, (g.y - 27.) * 1.2)) < 3.2) lamp = 1.; }
#endif
    c *= (1. - .4 * deep / D) * (.75 + .25 * b.y / H); if (high) lamp *= .5; float open = .95 + .15 * late;
    shopGlow = (c * vec3(1., .88, .7) * open + vec3(1., .88, .68) * lamp * (1.3 + .3 * late)) * glassy * mix(.8, 1., fade); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .035, .037), glassy); roughnessFactor = mix(roughnessFactor, .06, glassy); metalnessFactor = mix(metalnessFactor, .5, glassy); }
#endif
#ifdef CLAD
  { vec3 n = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)); if (abs(n.y) < .5) { vec3 right = vec3(n.z, 0., -n.x); vec2 p = vec2(dot(vGrime, right), vGrime.y);
#if CLAD == 0
    vec2 size = vec2(8.4, 2.9);
#elif CLAD == 1
    vec2 size = vec2(17., 8.);
#elif CLAD == 2
    vec2 size = vec2(400., 5.);
#else
    vec2 size = vec2(52., 34.);
#endif
    vec2 q = p / size; float row = floor(q.y);
#if CLAD < 2
    q.x += mod(row, 2.) * .5;
#endif
    vec2 soft = fwidth(p) * 1.2 + .22, f = fract(q), e = (.5 - abs(f - .5)) * size; float clear = 1. - smoothstep(.25, .6, max(fwidth(q.x), fwidth(q.y))), chance = dice(vec2(floor(q.x), row));
    vec2 seam = 1. - smoothstep(vec2(.1), vec2(.1) + soft, e);
#if CLAD == 0
    diffuseColor.rgb *= mix(1., .8 + .4 * chance, clear); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.4, .37, .33), max(seam.x, seam.y) * .7 * clear);
#elif CLAD == 1
    diffuseColor.rgb *= mix(1., .93 + .12 * chance, clear) * (1. - .28 * max(seam.x, seam.y) * clear);
#elif CLAD == 2
    diffuseColor.rgb *= mix(1., mix(.62, 1., smoothstep(0., .16, 1. - f.y)) * (.96 + .08 * dice(vec2(row, 3.))), clear); tilt = vec3(0., -.16, 0.) * clear;
#else
    diffuseColor.rgb *= 1. - .3 * max(seam.x, seam.y) * clear; diffuseColor.rgb *= .96 + .08 * dice(floor(p * 1.4));
#endif
#if CLAD != 2
    tilt = (right * seam.x * sign(f.x - .5) + vec3(0., 1., 0.) * seam.y * sign(f.y - .5)) * .5 * clear;
#endif
  } }
#endif`);
  add('normal_fragment_maps', `#ifdef CLAD
  normal = normalize(normal + mat3(viewMatrix) * tilt);
#endif`);
  add('emissivemap_fragment', `#ifdef SHOP
  totalEmissiveRadiance = totalEmissiveRadiance * (1. - glassy) + shopGlow;
#endif`);
  // INDOOR: the light in a room. Six lamps under the ceiling, the sun through the windows with its bars drawn on the floor, darker corners, floors that mirror lamps and windows, and grain in anything the colour of wood. It is all sums, so it needs no more lights and no more shadows
  const indoors = {lampK: {value: 0}, dayK: {value: 0}, beam: {value: new THREE.Vector3(-.7, .62, .3)}, lampHue: {value: new THREE.Color('#ffe2b8')}, sunHue: {value: new THREE.Color('#ffe3b5')}, winW: {value: new THREE.Vector2(-999, -999)}, winE: {value: new THREE.Vector2(-999, -999)}, winN: {value: new THREE.Vector2(-999, -999)}, polish: {value: 0}};
  add('uv_pars_vertex', '#ifdef INDOOR\nvarying vec3 vRoom;\n#endif'); add('project_vertex', '#ifdef INDOOR\nvRoom = (modelMatrix * vec4(transformed, 1.)).xyz;\n#endif');
  add('uv_pars_fragment', `#ifdef INDOOR
varying vec3 vRoom; uniform float lampK, dayK, polish; uniform vec3 beam, lampHue, sunHue; uniform vec2 winW, winE, winN;
float gridOf(float u, vec2 at, float y, float soft) { float near = min(abs(u - at.x), abs(u - at.y)), w = 31., h = 28., v = abs(y - 101.); return smoothstep(w + soft, w - soft, near) * smoothstep(h + soft, h - soft, v) * (1. - .8 * smoothstep(2.6 + soft * .3, 1.2, near)) * (1. - .8 * smoothstep(2.6 + soft * .3, 1.2, v)); }
float sunIn(vec3 p, vec3 l, float soft) { float s = 0.; float t = l.x < 0. ? p.x / -l.x : (640. - p.x) / max(l.x, .001); vec3 q = p + l * t; if (q.z > 0. && q.z < 420.) s = gridOf(q.z, l.x < 0. ? winW : winE, q.y, soft); if (l.z < 0.) { q = p + l * (p.z / -l.z); s = max(s, gridOf(q.x, winN, q.y, soft)); } return s; }
float hashIn(vec2 p) { return fract(sin(dot(floor(p), vec2(127.1, 311.7))) * 43758.5453); }
float softIn(vec2 p) { vec2 f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hashIn(p), hashIn(p + vec2(1., 0.)), f.x), mix(hashIn(p + vec2(0., 1.)), hashIn(p + 1.), f.x), f.y); }
#endif`);
  add('metalnessmap_fragment', `#if defined(INDOOR) && defined(USE_COLOR)
  { vec3 c = diffuseColor.rgb; float a = c.r / max(c.g, .001), b = c.g / max(c.b, .001), wood = smoothstep(1.35, 1.6, a) * smoothstep(4.2, 3.4, a) * smoothstep(1.2, 1.5, b) * smoothstep(.55, .35, c.r);
    if (wood > .01) { vec3 n = abs(inverseTransformDirection(normalize(vNormal), viewMatrix)); vec2 q = n.y > .6 ? vRoom.zx : n.x > n.z ? vec2(vRoom.y, vRoom.z) : vec2(vRoom.y, vRoom.x); float ring = softIn(vec2(q.x * .55 + softIn(q * .06) * 5., q.y * .035)), line = softIn(vec2(q.x * 2.6, q.y * .09)); diffuseColor.rgb *= mix(1., .66 + .42 * ring + .2 * line, wood); roughnessFactor = mix(roughnessFactor, .5 + .2 * line, wood); } }
#endif`);
  add('lights_fragment_end', `#ifdef INDOOR
  if (lampK + dayK > .001) { vec3 n = inverseTransformDirection(geometry.normal, viewMatrix); vec3 glowIn = vec3(0.);
    for (int i = 0; i < 6; i++) { float k = float(i); vec3 to = vec3(160. + mod(k, 3.) * 160., 128., k < 3. ? 110. : 300.) - vRoom; float d2 = dot(to, to); vec3 l = to / sqrt(d2 + 1.); float down = .35 + .65 * smoothstep(-.1, .75, l.y); glowIn += lampHue * max(0., dot(n, l)) * down / (1. + d2 / 5200.); }
    float sunny = dayK > .01 ? sunIn(vRoom, beam, 1.6) * max(0., dot(n, beam)) : 0.; glowIn = glowIn * lampK + sunHue * sunny * dayK;
    reflectedLight.directDiffuse += glowIn * material.diffuseColor;
    vec3 e = min(vRoom, vec3(640., 156., 420.) - vRoom); vec3 ao = 1. - vec3(.42, .34, .42) * exp(-max(e, 0.) / vec3(22., 26., 22.)) * (1. - abs(n)); float dim = ao.x * ao.y * ao.z; reflectedLight.indirectDiffuse *= dim; reflectedLight.directDiffuse *= .4 + .6 * dim;
#ifdef FLOOR
    { vec3 v = normalize(vRoom - cameraPosition), r = vec3(v.x, -v.y, v.z); float face = pow(1. - clamp(r.y, 0., 1.), 4.), t = (152. - vRoom.y) / max(r.y, .02), blur = 5. + t * .035; vec2 q = vRoom.xz + r.xz * t; vec2 cell = vec2(abs(mod(q.x - 80., 160.) - 80.), min(abs(q.y - 110.), abs(q.y - 300.))); float lamps = q.x > 80. && q.x < 560. ? smoothstep(26. + blur, 26. - blur, cell.x) * smoothstep(9. + blur, 9. - blur, cell.y) : 0.;
      float win = 0.; if (r.x < -.001) { float k = vRoom.x / -r.x; vec3 w = vRoom + r * k; win = gridOf(w.z, winW, w.y, 5.); } else { float k = (640. - vRoom.x) / max(r.x, .001); vec3 w = vRoom + r * k; win = gridOf(w.z, winE, w.y, 5.); } if (r.z < -.001) { vec3 w = vRoom + r * (vRoom.z / -r.z); win = max(win, gridOf(w.x, winN, w.y, 5.)); }
      reflectedLight.directSpecular += polish * (.1 + .9 * face) * (lampHue * lamps * lampK * 1.1 + vec3(.75, .87, 1.) * win * (.15 + dayK) * .8); }
#endif
  }
#endif`);
  add('uv_pars_vertex', '#ifdef GRIME\nvarying vec3 vGrime;\n#endif\n#ifdef LANES\nattribute vec2 lane; varying vec2 vLane;\n#endif'); add('begin_vertex', '#ifdef LANES\nvLane = lane;\n#endif'); add('project_vertex', '#ifdef GRIME\n#ifdef USE_INSTANCING\nvGrime = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;\n#else\nvGrime = (modelMatrix * vec4(transformed, 1.)).xyz;\n#endif\n#endif');
  add('uv_pars_fragment', `#ifdef GRIME
varying vec3 vGrime; uniform sampler2D grimeMap; uniform vec2 wetness;
#endif
#ifdef ROAD
uniform sampler2D roadMap; float roadShine = 0., damp = 0., pooled = 0.;
#endif
#ifdef LANES
varying vec2 vLane;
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
  add('roughnessmap_fragment', `#ifdef ROAD
  roughnessFactor = mix(mix(roughnessFactor - roadShine, .42, min(1., damp * 1.6)), .05, pooled);
#endif
#ifdef DETAIL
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
  const wetness = new THREE.Vector2(.1, 0); // x: how damp the streets are. y: how far the puddles have spread. Every road reads this one
  add('dithering_fragment', `#ifdef ROAD
  gl_FragColor.a = 1. - damp;
#endif`); // the film below reads how much the road mirrors from here
  { // the noise picture, 32 cells across, shared by every material
    const n = 256, d = new Uint8Array(n * n * 4), cell = () => { const v = Array.from({length: 1024}, Math.random); return (x, y) => { const a = Math.floor(x), b = Math.floor(y); let s = x - a, t = y - b; s = s * s * (3 - 2 * s); t = t * t * (3 - 2 * t); const at = (i, j) => v[(j & 31) * 32 + (i & 31)]; return (at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t; }; }, f = [cell(), cell()];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4; d[o] = f[0](x / 8, y / 8) * 255; d[o + 1] = f[1](x / 8, y / 8) * 255; d[o + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.clone = () => t; for (const k of ['standard', 'physical']) THREE.ShaderLib[k].uniforms.grimeMap = {value: t};
    // What years of traffic do to a road: red is cracks, green is patches of newer tar, blue is oil and water stains
    const c = document.createElement('canvas'), N = 512, g2 = c.getContext('2d'); c.width = c.height = N; g2.fillStyle = '#000'; g2.fillRect(0, 0, N, N); g2.globalCompositeOperation = 'lighter'; g2.lineCap = 'round'; let seed = 41; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, all = f => { for (const x of [-N, 0, N]) for (const y of [-N, 0, N]) { g2.save(); g2.translate(x, y); f(); g2.restore(); } };
    for (let i = 0; i < 9; i++) { const x = r() * N, y = r() * N, w = 16 + r() * 50, h = 14 + r() * 26; all(() => { g2.fillStyle = `rgba(0,${120 + i * 14},0,1)`; g2.fillRect(x, y, w, h); }); } for (let i = 0; i < 40; i++) { const x = r() * N, y = r() * N, q = 5 + r() * 26; all(() => { const m = g2.createRadialGradient(x, y, 0, x, y, q); m.addColorStop(0, 'rgba(0,0,190,.8)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = m; g2.fillRect(x - q, y - q, q * 2, q * 2); }); }
    const crack = (x, y, a, long, wide) => { const pts = [[x, y]]; for (let i = 0; i < long; i++) { a += (r() - .5) * 1.1; x += Math.cos(a) * 4; y += Math.sin(a) * 4; pts.push([x, y]); if (wide > .8 && r() < .09) crack(x, y, a + (r() < .5 ? 1 : -1) * (.6 + r()), long * .4 | 0, wide * .6); } all(() => { g2.strokeStyle = 'rgba(255,0,0,.85)'; g2.lineWidth = wide; g2.beginPath(); for (const p of pts) g2.lineTo(...p); g2.stroke(); }); }; for (let i = 0; i < 11; i++) crack(r() * N, r() * N, r() * 6.3, 26 + r() * 40 | 0, 1.1 + r() * .5);
    const road = new THREE.CanvasTexture(c); road.wrapS = road.wrapT = THREE.RepeatWrapping; road.anisotropy = 8; road.clone = () => road; wetness.clone = () => wetness; for (const k of ['standard', 'physical']) Object.assign(THREE.ShaderLib[k].uniforms, {roadMap: {value: road}, wetness: {value: wetness}});
  }
  S.lights_fragment_begin = S.lights_fragment_begin.replace(/(getPointDirectLightIrradiance\([^;]*;[\s\S]*?)RE_Direct\(/, '$1if (directLight.visible) RE_Direct(').replace(/(getSpotDirectLightIrradiance\([^;]*;[\s\S]*?)RE_Direct\(/, '$1if (directLight.visible) RE_Direct(');
  const late = {value: 0}, rooms = (m, office, [a, b, w, h]) => { m.defines.HOLE = `vec4(${[a / 128, 1 - (b + h) / 128, (a + w) / 128, 1 - b / 128].map(n => n.toFixed(4)).join()})`; m.defines.GRIME = ''; m.defines.WINDOWS = ''; m.defines.PANES = ''; if (office) m.defines.OFFICE = ''; m.onBeforeCompile = s => { s.uniforms.late = late; }; return m; };
  const shop = (m, kind, painted) => { m.defines.GRIME = ''; m.defines.SHOP = kind; if (painted) m.defines.PAINTED = ''; m.onBeforeCompile = s => { s.uniforms.late = late; }; m.customProgramCacheKey = () => 'shop' + kind; return m; };
  const indoor = (m, floor) => { m.defines = {...m.defines, INDOOR: '', ...(floor ? {FLOOR: ''} : {})}; m.onBeforeCompile = s => { for (const k in indoors) s.uniforms[k] = indoors[k]; }; return m; };
  const CLADS = {}, clad = kind => CLADS[kind] ||= (() => { const m = new Matte({vertexColors: true}); m.plain = false; m.defines.CLAD = ['brick', 'block', 'boards', 'stucco'].indexOf(kind); return m; })();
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
  const asphalt = () => { const [map] = surface((b, f, k, x, y) => { const stone = step(.6, .86, k), v = .272 + (k - .5) * .09 + (f - .5) * .05 + stone * .045; return [v * 1.015, v, v * .98,   .35 + k * .3 + stone * .15]; }), m = new Matte({map, roughness: .9}); map.repeat.set(3.4, 3.4); m.defines.ROAD = ''; return m; }; // fine gravel in tar. The cracks, repairs and tire paths come from ROAD
  const worn = c => { const m = new Matte({color: c, roughness: .7}); m.defines.WORN = ''; return m; };
  const concrete = () => { const [map] = surface((b, f, k, x, y) => { const j = x % 128 < 2 || y % 128 < 2, v = .64 + (b - .5) * .16 + (k - .5) * .1 + (f - .5) * .08; return j ? [.4, .39, .37, 0] : [v * .93, v * .915, v * .885, .7 + k * .3]; }); return new Matte({map, roughness: .9}); };
  const waterNormal = () => surface((b, f) => [0, 0, 0, b * .5 + f * .5])[1];

  // ---------- Sky ----------
  function makeSky(radius = 12000) {
    const m = new T.Mesh(new T.SphereGeometry(radius, 32, 20), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: {hi: {value: new T.Color()}, lo: {value: new T.Color()}, sunDir: {value: new T.Vector3(0, 1, 0)}, sunTint: {value: new T.Color('#fff')}, dark: {value: 0}, warmth: {value: 0}, storm: {value: 0}, time: {value: 0}, moonDir: {value: new T.Vector3(-.45, .5, -.72).normalize()}},
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 hi, lo, sunDir, sunTint, moonDir; uniform float dark, time, warmth, storm; varying vec3 vD;
        float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
        float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
        void main(){ vec3 d = normalize(vD); float h = d.y, day = 1. - dark; vec3 H = pow(hi, vec3(2.2)), L = pow(lo, vec3(2.2)); vec3 col = mix(L, H, pow(clamp(h * 1.7, 0., 1.), .55)) * mix(1.25, .8, dark);
          float s = max(dot(d, sunDir), 0.); vec3 tint = pow(sunTint, vec3(2.2)); col += tint * (pow(s, 6.) * (.1 + warmth * .35) + pow(s, 60.) * .35 + pow(s, 600.) * 1.5) * day; col += tint * smoothstep(.9993, .9997, s) * 40. * day * (1. - storm);
          if (h > .01) { vec2 u = d.xz / (h + .13) * .92 + vec2(time * .004, time * .0015); vec2 warp = vec2(n2(u * 2.3), n2(u * 2.3 + 7.7)) - .5; float cover = n2(u * .42 + 3.) * .34 + storm * .42, f = fbm(u * 1.25 + warp * .5) + cover, thick = smoothstep(.8, 1.08, f), c = smoothstep(.765, .85, f) * smoothstep(.01, .13, h);
            vec2 w2 = u * 1.25 + warp * .5 + normalize(sunDir.xz + 1e-4) * .11 * (1.3 - sunDir.y); float ahead = (n2(w2) * .5 + n2(mat2(1.6, 1.2, -1.2, 1.6) * w2 + 3.1) * .27 + n2(w2 * 4. + 9.) * .13) + cover, lit = clamp(exp(-max(0., ahead - .68) * 3.2) * (1.12 - thick * .5), 0., 1.); /* white tops, grey undersides, and the sun coming through where they are thin */
            vec3 cc = mix(mix(L, H, .45) * .78 + .035 * day, mix(vec3(1.5, 1.48, 1.44), tint * 1.5, warmth * .85), lit) * mix(1., .05, dark); cc += tint * pow(s, 10.) * (1. - thick) * .9 * day; float veil = smoothstep(.52, .8, fbm(u * vec2(.5, 1.7) + 20.)) * .1 * smoothstep(.05, .3, h); col = mix(col, mix(L, vec3(1.1), .5) * mix(1., .05, dark), veil); col = mix(col, cc, c * mix(.95, .7, dark));
            if (dark > .3) { vec3 q = d * 380.; vec3 id = floor(q); float r = h2(id.xy + id.z * 17.3), w = length(fract(q) - .5); col += (1. - c) * step(.9955, r) * smoothstep(.42, .0, w) * (.5 + r) * 1.4 * (dark - .3) * smoothstep(0., .25, h); float mo = dot(d, moonDir); col += (1. - c * .8) * dark * (smoothstep(.9994, .99955, mo) * vec3(3.2, 3.1, 2.8) * (.75 + .35 * n2(d.xy * 130.)) + pow(max(mo, 0.), 300.) * vec3(.12, .14, .2)); } }
          if (storm > 0.) { float g = dot(col, vec3(.3, .5, .2)), churn = h > .01 ? fbm(d.xz / (h + .16) * 1.5 + time * .012) : .5; vec3 grey = vec3(.36, .39, .43) * mix(1., .045, dark) * (.55 + .85 * churn); col = mix(col, mix(grey, vec3(g) * vec3(.5, .54, .6), .25), storm * .94); } /* the clouds close up */
          if (h < 0.) col = mix(col, vec3(.2, .175, .13) * mix(1., .05, dark), smoothstep(0., .06, -h)); gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`})); m.renderOrder = 300; m.frustumCulled = false; return m;
  }

  // ---------- Reflections of the sky (city) and of a lit room (interiors) ----------
  function reflections(renderer) {
    let pm = new T.PMREMGenerator(renderer); const box = new T.Scene(), inner = new T.Scene(); let ball = null, ring = null /* a rough skyline and a street, so that paint and glass have something to mirror */, last = null, key = ''; const skyline = [0, 1, 2, 3].map(() => new T.MeshBasicMaterial({fog: false}));
    const panel = (c, w, h, d, x, y, z, side = T.FrontSide) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({color: c, side})); m.position.set(x, y, z); inner.add(m); }; panel(new T.Color(.62, .56, .5), 20, 10, 14, 0, 2, 0, T.BackSide); for (const x of [-5, 0, 5]) for (const z of [-3, 3]) panel(new T.Color(3.4, 3.1, 2.7), 2.6, .2, 1, x, 6.7, z); panel(new T.Color(1.9, 2.3, 2.6), .1, 3, 4, -9.8, 3, 0); panel(new T.Color(1.9, 2.3, 2.6), 5, 3, .1, 3, 3, -6.8);
    return {again() { pm = new T.PMREMGenerator(renderer); inner.env = last = null; key = ''; }, room: () => (inner.env ||= pm.fromScene(inner, .03, .1, 50).texture), sky(mesh, k) { if (k === key) return last.texture; key = k; if (!ball) { ball = new T.Mesh(new T.SphereGeometry(50, 24, 16), mesh.material); ball.frustumCulled = false; box.add(ball); } if (!ring) { ring = new T.Group(); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2 + r() * .06, m = new T.Mesh(new T.BoxGeometry(1, 1, 1), skyline[i % 3]), h = 3 + r() * r() * 17; m.position.set(Math.cos(a) * 34, h / 2 - 1, Math.sin(a) * 34); m.scale.set(3, h, 2 + r() * 4); m.lookAt(0, m.position.y, 0); ring.add(m); } const floor = new T.Mesh(new T.CircleGeometry(40, 24).rotateX(-Math.PI / 2), skyline[3]); floor.position.y = -1; ring.add(floor); box.add(ring); } { const {lo, sunTint, dark} = mesh.material.uniforms, k2 = 1 - dark.value * .55; skyline.forEach((m, i) => m.color.copy(lo.value).lerp(sunTint.value, .25).multiplyScalar([.52, .42, .6, .5][i] * k2)); }
      const old = last; last = pm.fromScene(box, 0, .1, 200); old?.dispose(); return last.texture; }};
  }

  // ---------- Final picture: contact shadows, glow, film tone curve, smooth edges ----------
  function film(renderer) {
    const gl2 = renderer.capabilities.isWebGL2, quad = new T.Mesh(new T.PlaneGeometry(2, 2)), scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; scene.add(quad); renderer.extensions?.get?.('EXT_color_buffer_float'); renderer.extensions?.get?.('EXT_color_buffer_half_float');
    const type = gl2 ? T.HalfFloatType : T.UnsignedByteType, make = (t = type, depth = false) => { const r = new T.WebGLRenderTarget(4, 4, {type: t, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: depth, stencilBuffer: depth}); r.texture.generateMipmaps = false; return r; }, main = make(type, true), ao = make(T.UnsignedByteType), b1 = make(), b2 = make(), b3 = make(), b4 = make(), rays = make(T.UnsignedByteType), wet = make(), ldr = make(T.UnsignedByteType); if (gl2) { main.depthTexture = new T.DepthTexture(4, 4); main.depthTexture.format = T.DepthStencilFormat; main.depthTexture.type = T.UnsignedInt248Type; }
    const V = 'varying vec2 uvv; void main(){ uvv = uv; gl_Position = vec4(position.xy, 0., 1.); }', pass = (uniforms, fragmentShader) => new T.ShaderMaterial({uniforms, vertexShader: V, fragmentShader: 'varying vec2 uvv;\n' + fragmentShader, depthTest: false, depthWrite: false}), u = v => ({value: v});
    const P = {
      ao: pass({d: u(main.depthTexture), px: u(new T.Vector2()), inv: u(new T.Matrix4()), radius: u(16), scale: u(1)}, `uniform sampler2D d; uniform vec2 px; uniform mat4 inv; uniform float radius, scale;
        vec3 at(vec2 t){ t = (floor(t / px * 2.) + .5) * px * .5; vec4 p = inv * vec4(vec3(t, texture2D(d, t).x) * 2. - 1., 1.); return p.xyz / p.w; }
        void main(){ if (texture2D(d, uvv).x > .99999) { gl_FragColor = vec4(1.); return; } vec3 p = at(uvv), a = at(uvv + vec2(px.x, 0.)) - p, a2 = p - at(uvv - vec2(px.x, 0.)), b = at(uvv + vec2(0., px.y)) - p, b2 = p - at(uvv - vec2(0., px.y)); vec3 n = normalize(cross(abs(a.z) < abs(a2.z) ? a : a2, abs(b.z) < abs(b2.z) ? b : b2));
          vec2 c = mod(floor(gl_FragCoord.xy), 4.); float r0 = (c.x * 4. + c.y + .5) / 16., R = clamp(radius * scale / -p.z, 3., 90.), s = 0.; for (int i = 0; i < 12; i++) { float t = (float(i) + r0) / 12., g = float(i) * 2.4 + r0 * 6.283; vec3 v = at(uvv + vec2(cos(g), sin(g)) * t * R * px) - p; float l = dot(v, v); s += max(0., dot(v, n) - .02 * -p.z * .06 - .25) / (l + 2.) * max(0., 1. - l / (radius * radius * 2.2)); }
          float o = clamp(1. - s * radius * .17, 0., 1.); gl_FragColor = vec4(mix(o, 1., smoothstep(1400., 3200., -p.z))); }`),
      down: pass({t: u(null), px: u(new T.Vector2()), cut: u(0)}, `uniform sampler2D t; uniform vec2 px; uniform float cut; vec3 g(vec2 o){ return min(texture2D(t, uvv + o * px).rgb, vec3(12.)); } void main(){ vec3 c = (g(vec2(-1.)) + g(vec2(1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.)) + g(vec2(0.)) * 2.) / 6.; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(cut > 0. ? c * max(0., l - cut) / max(l, .001) : c, 1.); }`),
      blur: pass({t: u(null), px: u(new T.Vector2())}, `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = texture2D(t, uvv).rgb * .227; c += (texture2D(t, uvv + px * 1.385).rgb + texture2D(t, uvv - px * 1.385).rgb) * .316; c += (texture2D(t, uvv + px * 3.23).rgb + texture2D(t, uvv - px * 3.23).rgb) * .0705; gl_FragColor = vec4(c, 1.); }`),
      mix: pass({t: u(main.texture), ao: u(ao.texture), g1: u(b1.texture), g2: u(b3.texture), apx: u(new T.Vector2()), expo: u(1), rich: u(1), time: u(0), dark: u(0), d: u(main.depthTexture), rays: u(rays.texture), wet: u(wet.texture), damp: u(0), was: u(new T.Matrix4()), rush: u(0), own: u(new T.Vector4()), shine: u(new T.Color(0, 0, 0))}, `uniform sampler2D t, ao, g1, g2, d, rays, wet; uniform vec2 apx; uniform float expo, rich, time, dark, rush, damp; uniform mat4 was; uniform vec4 own; uniform vec3 shine;
        // Things streak past when you go fast. was: from this picture straight to the last one. own: your own car, which stays sharp
        vec3 streak(vec3 c){ float z = texture2D(d, uvv).x; vec4 q = was * vec4(vec3(uvv, z) * 2. - 1., 1.); vec2 v = (q.xy / q.w * .5 + .5 - uvv) * rush; float l = length(v); vec2 e = abs(uvv - own.xy) / own.zw; if (l < .0012 || max(e.x, e.y) < 1.) return c; v *= min(1., .028 / l); float r = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))), n = 1.; for (int i = 0; i < 5; i++) { vec2 s = uvv + v * ((float(i) + r) / 5. - .4); vec2 f = abs(s - own.xy) / own.zw; float w = step(1., max(f.x, f.y)); c += min(texture2D(t, s).rgb, vec3(8.)) * w; n += w; } return c / n; }
        vec3 aces(vec3 x){ return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
        void main(){ vec3 c = texture2D(t, uvv).rgb; if (rich > .5) { if (damp > 0.) { vec4 m = vec4(0.); for (int i = -2; i < 3; i++) m += texture2D(wet, uvv + vec2(0., float(i) * 1.6) * apx); m *= .2; c = c * (1. - m.a) + m.rgb * m.a; } if (rush > 0.) c = streak(c); float o = 0.; vec2 mid = floor(uvv / apx + .5); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) o += texture2D(ao, (mid + vec2(float(x), float(y)) * 2. - 1.) * apx).r; o *= .25; /* each look blends four dots, so this covers 4 by 4 */ float l = dot(c, vec3(.3, .59, .11)); c *= mix(vec3(1.), mix(vec3(o), pow(vec3(o), vec3(1.15, 1.08, 1.)), .6), 1. - smoothstep(1., 3., l)); c += texture2D(g1, uvv).rgb * .1 + texture2D(g2, uvv).rgb * .13 + texture2D(rays, uvv).r * shine; }
          { float l = max(c.r, max(c.g, c.b)) * expo; c *= l > .8 ? (.8 + (l - .8) / (1. + (l - .8) * .22)) / l : 1.; } /* bright lights keep their colour instead of burning out */ c = aces(c * expo); c = pow(c, vec3(1. / 2.2)); float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, mix(.9, 1., dark)); c = mix(c, c * c * (3. - 2. * c), .16); c = mix(c * vec3(.97, 1., 1.05), c * vec3(1.035, 1.005, .955), smoothstep(.1, .8, g)); vec2 q = uvv - .5; c *= 1. - dot(q, q) * .2; c += (fract(sin(dot(uvv * 913. + time, vec2(12.9898, 78.233))) * 43758.5453) - .5) * mix(.007, .014, dark); gl_FragColor = vec4(c, g); }`),
      wet: pass({t: u(main.texture), d: u(main.depthTexture), inv: u(new T.Matrix4()), proj: u(new T.Matrix4()), up: u(new T.Vector3())}, `uniform sampler2D t, d; uniform mat4 inv, proj; uniform vec3 up;
        // Damp streets mirror what is standing on them: follow the light back from the road until it meets something in the picture
        vec3 at(vec2 q, float z){ vec4 p = inv * vec4(vec3(q, z) * 2. - 1., 1.); return p.xyz / p.w; }
        void main(){ float a = 1. - texture2D(t, uvv).a; gl_FragColor = vec4(0.); if (a < .03) return; vec3 p = at(uvv, texture2D(d, uvv).x), v = normalize(p); if (-p.z > 1600.) return; float r = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
          vec3 n = normalize(up + (fract(r * vec3(7.1, 13.7, 3.3)) - .5) * .028 * (1.1 - a)), w = reflect(v, n); float s = 5. + r * 5., last = 0.; vec2 q = uvv; float hit = 0.;
          for (int i = 0; i < 18; i++) { vec3 e = p + w * s; vec4 c = proj * vec4(e, 1.); q = c.xy / c.w * .5 + .5; if (c.w <= 0. || q.x < 0. || q.x > 1. || q.y > 1. || q.y < 0.) break; float z = at(q, texture2D(d, q).x).z; if (e.z < z - .6 && z - e.z < 10. + s * .3) { hit = 1.; break; } last = s; s *= 1.33; }
          if (hit < .5) return; float hi = s; for (int i = 0; i < 4; i++) { float m = (last + hi) * .5; vec3 e = p + w * m; vec4 c = proj * vec4(e, 1.); q = c.xy / c.w * .5 + .5; if (e.z < at(q, texture2D(d, q).x).z - .3) hi = m; else last = m; }
          vec2 edge = smoothstep(vec2(0.), vec2(.09), q) * smoothstep(vec2(0.), vec2(.09), 1. - q); float f = .1 + .9 * pow(1. - max(0., dot(-v, up)), 3.5); gl_FragColor = vec4(min(texture2D(t, q).rgb, vec3(6.)), a * f * edge.x * edge.y * (1. - smoothstep(900., 1600., -p.z))); }`),
      rays: pass({d: u(main.depthTexture), at: u(new T.Vector2()), wide: u(1)}, `uniform sampler2D d; uniform vec2 at; uniform float wide; void main(){ vec2 v = (at - uvv) / 14.; float r = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))), s = 0., k = 1.; for (int i = 0; i < 12; i++) { vec2 p = uvv + v * (float(i) + r); vec2 e = (p - at) * vec2(wide, 1.); s += step(.99999, texture2D(d, p).x) * k * exp(-dot(e, e) * 9.); k *= .94; } gl_FragColor = vec4(vec3(s / 9.), 1.); }`),
      edge: pass({t: u(ldr.texture), px: u(new T.Vector2()), crisp: u(.4)}, `uniform sampler2D t; uniform vec2 px; uniform float crisp; float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); } void main(){ vec3 m = texture2D(t, uvv).rgb; vec3 ca = texture2D(t, uvv + vec2(-1., -1.) * px).rgb, cb = texture2D(t, uvv + vec2(1., -1.) * px).rgb, cc = texture2D(t, uvv + vec2(-1., 1.) * px).rgb, cd = texture2D(t, uvv + px).rgb, soft = (ca + cb + cc + cd) * .25; float a = L(ca), b = L(cb), c = L(cc), d = L(cd), e = L(m), lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d))); if (hi - lo < max(.04, hi * .09)) { gl_FragColor = vec4(m + clamp((m - soft) * crisp * 1.6, -.06, .06), 1.); return; }
          vec2 q = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); q = clamp(q / (min(abs(q.x), abs(q.y)) + max((a + b + c + d) * .03125, .0078)), -8., 8.) * px; vec3 A = .5 * (texture2D(t, uvv + q * (1. / 3. - .5)).rgb + texture2D(t, uvv + q * (2. / 3. - .5)).rgb), B = A * .5 + .25 * (texture2D(t, uvv - q * .5).rgb + texture2D(t, uvv + q * .5).rgb); float l = L(B); vec3 r = l < lo || l > hi ? A : B; gl_FragColor = vec4(clamp(r + clamp((r - soft) * crisp, -.09, .09), 0., 1.), 1.); }`),
    };
    let W = 0, H = 0; const view = new T.Matrix4(), before = {view: new T.Matrix4(), world: null}, spot = new T.Vector3(), size = new T.Vector2(), run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); }, drawn = new Set(), self = {rich: gl2, plain: false, stats: null, draw(world, camera, {exposure = 1, radius = 16, dark = 0, sun = null, rush = 0, own = null} = {}) {
      drawn.add(world);
      if (self.plain) { renderer.toneMappingExposure = exposure * (1 - dark * .4); /* no soft glow here, so night lights need turning down */ renderer.setRenderTarget(null); renderer.render(world, camera); self.stats = {calls: renderer.info.render.calls, tris: renderer.info.render.triangles}; return; } // straight to the screen, with no extra pictures in memory
      renderer.getDrawingBufferSize(size); if (size.x !== W || size.y !== H) { W = size.x; H = size.y; main.setSize(W, H); ldr.setSize(W, H); ao.setSize(W >> 1 || 1, H >> 1 || 1); wet.setSize(W >> 1 || 1, H >> 1 || 1); for (const b of [b1, b2, rays]) b.setSize(W >> 2 || 1, H >> 2 || 1); for (const b of [b3, b4]) b.setSize(W >> 4 || 1, H >> 4 || 1); }
      renderer.setRenderTarget(main); renderer.render(world, camera); self.stats = {calls: renderer.info.render.calls, tris: renderer.info.render.triangles}; const shadows = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      if (self.rich) { P.ao.uniforms.px.value.set(2 / W, 2 / H); P.ao.uniforms.inv.value.copy(camera.projectionMatrixInverse); P.ao.uniforms.radius.value = radius; P.ao.uniforms.scale.value = H / 4 / Math.tan(camera.fov * Math.PI / 360); run(P.ao, ao);
        const D = P.down.uniforms, B = P.blur.uniforms; D.t.value = main.texture; D.px.value.set(1.5 / W, 1.5 / H); D.cut.value = .95; run(P.down, b1); B.t.value = b1.texture; B.px.value.set(4 / W, 0); run(P.blur, b2); B.t.value = b2.texture; B.px.value.set(0, 4 / H); run(P.blur, b1); D.t.value = b1.texture; D.px.value.set(4 / W, 4 / H); D.cut.value = 0; run(P.down, b3); for (const k of [1, 2]) { B.t.value = b3.texture; B.px.value.set(16 * k / W, 0); run(P.blur, b4); B.t.value = b4.texture; B.px.value.set(0, 16 * k / H); run(P.blur, b3); } }
      const M = P.mix.uniforms; M.shine.value.setScalar(0); M.rush.value = M.damp.value = 0;
      if (self.rich && sun && wetness.x > .02) { const q = P.wet.uniforms; q.inv.value.copy(camera.projectionMatrixInverse); q.proj.value.copy(camera.projectionMatrix); q.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); run(P.wet, wet); M.damp.value = 1; }
      if (self.rich) { view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (sun) { spot.copy(camera.position).addScaledVector(sun.dir, 1000).project(camera); const off = Math.max(Math.abs(spot.x), Math.abs(spot.y)), k = spot.z < 1 ? Math.min(1, Math.max(0, (1.7 - off) / .7)) * sun.k : 0; if (k > .01) { P.rays.uniforms.at.value.set(spot.x * .5 + .5, spot.y * .5 + .5); P.rays.uniforms.wide.value = W / H; run(P.rays, rays); M.shine.value.copy(sun.color).multiplyScalar(k); } }
        if (rush > 0 && own && before.world === world) { M.rush.value = rush; M.was.value.copy(view).invert().premultiply(before.view); M.own.value.set(...own); } before.view.copy(view); before.world = world; }
       M.apx.value.set(2 / W, 2 / H); M.expo.value = exposure; M.rich.value = self.rich ? 1 : 0; M.time.value = clock % 10; M.dark.value = dark; run(P.mix, ldr); P.edge.uniforms.px.value.set(1 / W, 1 / H); P.edge.uniforms.crisp.value = renderer.getPixelRatio() < (window.devicePixelRatio || 1) - .05 ? .6 : .4; /* a stretched picture needs more */ run(P.edge, null); renderer.shadowMap.autoUpdate = shadows;
    }, simple() { self.plain = true; self.rich = false; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.outputEncoding = T.sRGBEncoding; for (const r of [main, ao, rays, wet, b1, b2, b3, b4, ldr]) r.dispose(); for (const w of drawn) w.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; }); }}; return self;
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
  const leafMap = sheet(256, 256, t => { for (let i = 0; i < 760; i++) { const a = R() * 6.3, q = Math.sqrt(R()) * 112 * (.8 + .2 * Math.sin(a * 5)), x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q, v = 74 + R() * 96 + i * .07; t.save(); t.translate(x, y); t.rotate(R() * 6.3); t.fillStyle = `rgb(${v * .86 | 0},${v * .95 | 0},${v * .62 | 0})`; t.beginPath(); t.ellipse(0, 0, 6, 3, 0, 0, 6.3); t.fill(); t.fillStyle = '#ffffff1c'; t.fillRect(-7, -.5, 14, 1); t.restore(); } });
  const bladeMap = sheet(128, 64, t => { for (let i = 0; i < 46; i++) { const x = 6 + R() * 116, h = 24 + R() * 38, b = (R() - .5) * 26, v = 130 + R() * 105; t.fillStyle = `rgb(${v | 0},${v * .97 | 0},${v * .62 | 0})`; t.beginPath(); t.moveTo(x - 1.8, 64); t.quadraticCurveTo(x, 64 - h * .6, x + b, 64 - h); t.quadraticCurveTo(x + 2, 64 - h * .5, x + 1.8, 64); t.fill(); } });
  // Leaves and grass move with the wind, and light up from behind when the sun is on the other side of them
  const wind = {value: 0}, BREEZE = `#include <begin_vertex>
    vShade = mix(.42, 1.08, smoothstep(-.55, .75, position.y + length(position.xz) * .45));
#ifdef USE_INSTANCING
    { vec3 o = instanceMatrix[3].xyz; float ph = wind * 1.3 + o.x * .013 + o.z * .017, k = clamp(uv.y, 0., 1.) * (abs(position.y) > .001 ? 1. : 0.); transformed.xz += (vec2(sin(ph), cos(ph * .8 + 1.)) * .022 + vec2(sin(wind * 3.1 + position.x * 9. + o.x), cos(wind * 2.7 + position.z * 9. + o.z)) * .012) * k; }
#endif`, GLOWING = `#include <aomap_fragment>
    reflectedLight.indirectDiffuse *= vShade; reflectedLight.directDiffuse *= .35 + .65 * vShade;
#if NUM_DIR_LIGHTS > 0
    { float back = pow(max(0., dot(normalize(-vViewPosition), directionalLights[0].direction)), 3.); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.05, .5) * directLight.color * (.03 + .34 * back); } // directLight is still the sun here, with its shadow already in it
#endif`;
  const bark = new Matte({color: '#6f6152', roughness: 1}); bark.defines.BARK = ''; bark.plain = false;
  const card = map => { const m = new Matte({map, alphaTest: .42, side: T.DoubleSide, roughness: .95, grime: false}); m.plain = false; m.onBeforeCompile = s => { s.uniforms.wind = wind; s.fragmentShader = 'varying float vShade;\n' + s.fragmentShader; s.vertexShader = 'uniform float wind; varying float vShade;\n' + s.vertexShader.replace('#include <begin_vertex>', BREEZE); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', GLOWING); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;'); }; return m; }, leafMat = card(leafMap), grassMat = card(bladeMap), leafShadow = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, map: leafMap, alphaTest: .42, side: T.DoubleSide});
  function cards(list) { const pos = [], nor = [], uv = [], idx = []; list.forEach(({c, a, b, n}, i) => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => { pos.push(c[0] + a[0] * p + b[0] * q, c[1] + a[1] * p + b[1] * q, c[2] + a[2] * p + b[2] * q); nor.push(...n); uv.push((p + 1) / 2, (q + 1) / 2); }); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g2.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g2.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g2.setIndex(idx); return g2; }
  // A crown is made of several clumps of leaves of different sizes, with gaps between them, on a wide, uneven outline
  const crown = (count, big, clumps) => { const list = [], per = Math.round(count / clumps); for (let q = 0; q < clumps; q++) { const a = q * 2.39996 + .4, top = q === 0, out = top ? 0 : .52 + (q % 3) * .1, mid = new T.Vector3(Math.cos(a) * out, top ? .42 : (q % 2 ? .16 : -.2) + R() * .12, Math.sin(a) * out), wide = top ? .56 : .4 + R() * .16;
    for (let i = 0; i < per; i++) { const y = 1 - (i + .5) / (per / 2), r = Math.sqrt(1 - Math.min(1, y * y)), b = i * 2.39996 + q, d = new T.Vector3(Math.cos(b) * r, y, Math.sin(b) * r), c = d.clone().multiplyScalar(wide * (.6 + R() * .4)); c.y *= .74; c.add(mid); const e = new T.Vector3(R() - .5, R() - .5, R() - .5), u = new T.Vector3().crossVectors(d.clone().add(e), new T.Vector3(.2, 1, .1)).normalize(), w = new T.Vector3().crossVectors(u, d.clone().add(e)).normalize(), s = (.25 + R() * .1) * big, n = d.clone().multiplyScalar(.8).add(mid).add(new T.Vector3(0, .3, 0)).normalize(); list.push({c: c.toArray(), a: u.multiplyScalar(s).toArray(), b: w.multiplyScalar(s).toArray(), n: n.toArray()}); } } return cards(list); }, CROWN = crown(98, 1.12, 7), CROWNLET = crown(24, 2.1, 4);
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

  // ---------- Smoke, dust and tire marks ----------
  function rubber() { const m = new T.MeshBasicMaterial({transparent: true, depthWrite: false, fog: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor}); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#ifdef USE_COLOR
    diffuseColor.rgb = vColor;
#endif`); }; return m; } // multiplies what is already there, so shade and paint still show through
  function smoke(most) { // every puff is a soft, torn picture that always faces you, and all of them are drawn in one go
    const geo = new T.InstancedBufferGeometry(), at = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4), dye = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4), roll = new T.InstancedBufferAttribute(new Float32Array(most), 1); for (const a of [at, dye, roll]) a.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('at', at); geo.setAttribute('dye', dye); geo.setAttribute('roll', roll);
    const map = tex((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const t = c.getContext('2d'), m = t.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const r = Math.hypot(x - 63.5, y - 63.5) / 64, n = big[(y * 3 % SZ) * SZ + x * 3 % SZ] * .65 + fine[(y * 2) * SZ + x * 2] * .35, a = Math.max(0, 1 - r) ** .8 * step(.16, .72, n + (1 - r) * .42 - .12), o = (y * 128 + x) * 4; m.data[o] = m.data[o + 1] = m.data[o + 2] = 165 + n * 110 - y * .25; m.data[o + 3] = a * 255; } t.putImageData(m, 0, 0); return c; })());
    const mesh = new T.Mesh(geo, new T.ShaderMaterial({transparent: true, depthWrite: false, fog: false, uniforms: {map: {value: map}, light: {value: new T.Color()}, sky: {value: new T.Color()}},
      vertexShader: 'attribute vec4 at, dye; attribute float roll; varying vec2 vU; varying vec4 vD; varying float vH; void main(){ vU = position.xy * .5 + .5; vD = dye; float c = cos(roll), s = sin(roll); vec2 q = vec2(position.x * c - position.y * s, position.x * s + position.y * c); vH = q.y; vec4 p = viewMatrix * vec4(at.xyz, 1.); p.xy += q * at.w; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform sampler2D map; uniform vec3 light, sky; varying vec2 vU; varying vec4 vD; varying float vH; void main(){ vec4 t = texture2D(map, vU); float a = t.a * vD.a; if (a < .004) discard; gl_FragColor = vec4(pow(vD.rgb, vec3(2.2)) * t.r * (sky + light * (.62 + .38 * vH)), a);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`})); mesh.frustumCulled = false; mesh.renderOrder = 310; mesh.visible = false; geo.instanceCount = 0;
    const c = new T.Color(), sorted = [];
    return {mesh, draw(puffs, camera, sun, hemi) { sorted.length = 0; for (const p of puffs) if (!p.wet && !p.h) sorted.push(p); if (sorted.length > most) sorted.splice(0, sorted.length - most); mesh.visible = sorted.length > 0; if (!mesh.visible) { geo.instanceCount = 0; return; }
      const E = camera.position; for (const p of sorted) p.away = (p.x - E.x) ** 2 + (p.y - E.z) ** 2; sorted.sort((a, b) => b.away - a.away); // the furthest first
      sorted.forEach((p, i) => { const t = 1 - p.life / p.full, soft = p.soft ?? .75, size = p.soft ? 7 + 30 * Math.sqrt(t) : 8 + t * 22; p.roll ??= Math.random() * 6.3; at.setXYZW(i, p.x, 5 + t * (p.soft ? 20 : 36), p.y, size); c.set(p.color); dye.setXYZW(i, c.r, c.g, c.b, soft * Math.min(1, t * 9 + .25) * (1 - t) ** 1.4); roll.setX(i, p.roll + t * .9 * (p.roll > 3 ? 1 : -1)); });
      geo.instanceCount = sorted.length; for (const [a, k] of [[at, 4], [dye, 4], [roll, 1]]) { a.updateRange.count = sorted.length * k; a.needsUpdate = true; } mesh.material.uniforms.light.value.copy(sun.color).multiplyScalar(sun.intensity * .55); mesh.material.uniforms.sky.value.copy(hemi.color).multiplyScalar(hemi.intensity * .62); }}; }

  return {T, wetness, bark, wind, worn, smoke, rubber, late, rooms, shop, clad, indoor, indoors, detail, pack, settle, ground, asphalt, concrete, waterNormal, makeSky, reflections, film, HEAD, HAIRCAP, HAIR: hairShape, mould, headPoint, CROWN, CROWNLET, TRUNK, TUFT, leafMat, grassMat, leafShadow, step, lerp, tex};
})();

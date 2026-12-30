// The light for every hour of the day: where the sun and the moon stand, their colours, the sky, the haze and how far the camera opens up.
// The sun comes up in the east, stands high in the south at midday and goes down in the west, so shadows are long in the morning, short at noon and long again at sunset.
const DAYLIGHT = (() => {
  if (!window.THREE) return null;
  const RISE = 6.2, SET = 19.6, HIGH = 64 * Math.PI / 180, C = c => new THREE.Color(c), V = () => new THREE.Vector3();
  // hour, top of the sky, horizon, sunlight or moonlight, its strength, light from the sky, its strength, camera exposure, haze (how near things fade), warmth of the sky around the sun
  const TABLE = [
    [0, '#0a1026', '#232d4c', '#8ea6ee', .62, '#6f82cc', .36, 1.3, 1, 0],
    [4.9, '#0a1026', '#232d4c', '#8ea6ee', .62, '#6f82cc', .36, 1.3, 1, 0],
    [5.7, '#1b2a56', '#6f6288', '#8ea6ee', 0, '#8590cc', .5, 1.14, 1.25, .5],
    [6.3, '#4a6a98', '#dca690', '#ff8a5e', .5, '#afb2ca', .62, .94, 1.4, 1],
    [6.9, '#5681b8', '#f0bfa2', '#ffa262', 2.1, '#bcc4e0', .78, .78, 1.35, .85],
    [8.2, '#4c84c0', '#d9dcd8', '#ffd3a0', 3.2, '#d2e2f6', .82, .65, 1.1, .3],
    [10, '#3f7ab8', '#bed5e4', '#ffecd0', 3.6, '#dcebfc', .84, .6, .95, 0],
    [13, '#386fb0', '#b6d0e2', '#fff5e4', 3.8, '#e2efff', .84, .58, .9, 0],
    [16, '#4079b4', '#c4d6de', '#ffe8c4', 3.6, '#dce9f8', .84, .6, .95, .1],
    [17.4, '#4a78ae', '#e6cfa8', '#ffc382', 3.3, '#ccd6ea', .78, .66, 1.05, .5],
    [18.5, '#4a6c98', '#f0b078', '#ff9a50', 2.6, '#bcc0cc', .66, .76, 1.15, 1],
    [19.2, '#3a5480', '#e58d62', '#ff7a40', 1.3, '#a6abc0', .64, .9, 1.2, 1],
    [19.8, '#22375f', '#8a7280', '#ff6c34', 0, '#858db4', .54, 1.08, 1.2, .8],
    [20.8, '#0c142e', '#2c3558', '#8ea6ee', .5, '#7084cc', .38, 1.28, 1.05, 0],
    [24, '#0a1026', '#232d4c', '#8ea6ee', .62, '#6f82cc', .36, 1.3, 1, 0],
  ].map(([at, hi, lo, sun, ...rest]) => ({at, hi: C(hi), lo: C(lo), sun: C(sun), power: rest[0], fill: C(rest[1]), fillPower: rest[2], expo: rest[3], haze: rest[4], warmth: rest[5]}));
  const now = {hi: C(), lo: C(), sun: C(), fill: C(), dir: V(), disc: V(), moon: V(), key: ''};
  const arc = (v, k) => { const a = k * Math.PI, up = Math.sin(a); return v.set(Math.cos(a), up * Math.sin(HIGH), up * Math.cos(HIGH) + .16).normalize(); }; // k from 0 in the east to 1 in the west
  function at(t) {
    let i = 1; while (i < TABLE.length - 1 && t >= TABLE[i].at) i++; const a = TABLE[i - 1], b = TABLE[i], k = Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at)));
    for (const c of ['hi', 'lo', 'sun', 'fill']) now[c].copy(a[c]).lerp(b[c], k); for (const c of ['power', 'fillPower', 'expo', 'haze', 'warmth']) now[c] = a[c] + (b[c] - a[c]) * k;
    if (!a.power) now.sun.copy(b.sun); if (!b.power) now.sun.copy(a.sun); // the sun and the moon trade places while neither one shines
    arc(now.disc, (t - RISE) / (SET - RISE)); arc(now.moon, .16 + .62 * ((t - 19.8 + 24) % 24) / 9.9); now.up = t >= 5.7 && t < 19.8; now.dir.copy(now.up ? now.disc : now.moon); now.dir.y = Math.max(now.dir.y, .13); now.dir.normalize();
    const calm = t > 9 && t < 16 || t > 21 || t < 4.5; now.key = Math.round(t * (calm ? 1.5 : 6)) + (calm ? 'c' : ''); return now; // key changes when the reflections need a new picture of the sky
  }
  return {at};
})();

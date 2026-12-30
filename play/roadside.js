'use strict';
// Life along the freeways between the cities: exits with a frontage road, shops and shopping centers, billboards, wind pumps and pump jacks.
// The towns come in the order you pass them in real life, and the numbers on the Interstates are the real exit numbers.
// It loads right after the city is built, so everything that loads later (parking lots, lamps, the map, the 3D view) already knows these places
const roadside = (() => {
  const WIDE_FRONT = 84, WIDE_RAMP = 54, WIDE_DRIVE = 50, GAP = 26;
  const like = brand => { const {x, y, road, name, late, turn, ...rest} = SHOPS.find(p => p.brand === brand); return name => ({...rest, name: name || brand}); };
  const heb = like('H-E-B'), target = like('Target'), walmart = like('Walmart'), dollar = like('Dollar General'), panera = like('Panera Bread'), jersey = like("Jersey Mike's"), valero = like('Valero'), pumps = like('Gas');
  const gas = (name, sign) => ({...pumps(name), sign, wall: '#f3efe6'}), cafe = (name, wall, shade, sign) => ({type: 'diner', name, wall, shade, sign}), corner = (name, wall, shade, sign) => ({type: 'store', name, wall, shade, sign});
  // road, from, to, how far along, exit number, town, street, name on the big sign, shops from left to right, extras
  const PLAN = [
    ['NE', 'a1', .55, 173, 'Selma', 'Olympia Pkwy', 'THE FORUM', [target(), panera(), jersey()]],
    ['a2', 'a3', .5, 175, 'Schertz', 'FM 3009', 'SCHERTZ', [gas('Schertz Fuel Stop', '#1c4fa3'), heb()]],
    ['j2', 'a4', .74, 191, 'New Braunfels', 'FM 306', 'CREEKSIDE', [cafe('Gruene Road Grill', '#a5553a', '#7c3d29', '#2b5a3a'), target(), jersey()]],
    ['j4', 'a5', .62, 215, 'Kyle', 'Kyle Pkwy', 'KYLE MARKETPLACE', [heb(), panera(), cafe('Kyle Pie House', '#f0dcb8', '#c9ad7c', '#a33b3b')], {tower: 'KYLE'}],
    ['a5', 'a6', .25, 221, 'Buda', 'Main St', 'BUDA', [valero(), heb()]],
    ['k1', 'k2', .76, 353, 'West', 'FM 2114', 'WEST', [gas('West Fuel Stop', '#c22a3c'), cafe('West Czech Bakery', '#f3e3bd', '#c7a56a', '#b3262e')], {tower: 'WEST'}],
    ['w1', 'w2', .24, 116, 'Huntsville', 'US 190', 'HUNTSVILLE', [walmart(), corner('Piney Woods Trading Post', '#8a5d3b', '#6b4329', '#2f5a3a')], {statue: true}],
    ['w2', 'w3', .22, 164, 'Centerville', 'SH 7', 'CENTERVILLE', [cafe('Centerville Smokehouse', '#8f3f2c', '#6b2d1f', '#2b2320'), dollar()]],
    ['w2', 'w3', .77, 229, 'Corsicana', 'US 287', 'CORSICANA', [cafe('Corsicana Fruitcake Bakery', '#f7ecd4', '#cbb489', '#7a2230'), jersey()], {tower: 'CORSICANA'}],
    ['VE', 'o1', .5, 610, 'Seguin', 'SH 123', 'SEGUIN', [walmart(), cafe('Pecan Capital Cafe', '#d9b98a', '#a98455', '#5b3a22'), gas('Seguin Fuel', '#2b7a5b')]],
    ['o1', 'o2', .7, 632, 'Luling', 'US 183', 'LULING', [cafe('Luling Barbecue', '#a5482f', '#7a3321', '#2b2320'), dollar()], {melon: true}],
    ['o2', 'o3', .22, 674, 'Schulenburg', 'US 77', 'SCHULENBURG', [gas('Schulenburg Fuel', '#1c4fa3'), cafe('Kolache Corner', '#f2cf6b', '#c79a35', '#1f4fa3')], {tower: 'SCHULENBURG'}],
    ['o2', 'o3', .8, 682, 'Weimar', 'FM 155', 'WEIMAR', [cafe('Weimar Sausage House', '#e9dfca', '#b9a67f', '#7a2a22'), corner('Weimar Country Store', '#8fb0a0', '#5f8273', '#7a3b1e')]],
    ['o3', 'o4', .8, 698, 'Columbus', 'Walnut St', 'COLUMBUS', [heb(), dollar()], {tower: 'COLUMBUS'}],
    ['o4', 'o5', .5, 720, 'Sealy', 'SH 36', 'SEALY', [walmart(), valero()]],
    ['ae', 's1', .5, 0, 'Bastrop', 'SH 21', 'BASTROP', [heb(), jersey()]],
    ['s1', 's2', .5, 0, 'La Grange', 'US 77', 'LA GRANGE', [cafe('La Grange Kolaches', '#cfe0e8', '#93adba', '#a33b3b'), dollar()]],
    ['FE', 'h1', .5, 0, 'Kenedy', 'SH 72', 'KENEDY', [gas('Eagle Ford Fuel', '#c65200'), dollar()], {tower: 'KENEDY'}],
    ['h1', 'h2', .8, 0, 'Kingsville', 'SH 141', 'KINGSVILLE', [heb(), corner('Kingsville Saddle Shop', '#c99a66', '#94683d', '#5b2f1a')], {tower: 'KINGSVILLE'}],
    ['h2', 'h3', .28, 0, 'Sarita', 'La Parra Ave', 'SARITA', [corner('Sarita General Store', '#e6d3a8', '#b79f6d', '#1f6a72')]],
    ['h3', 'R01', .5, 0, 'Combes', 'Templeton St', 'COMBES', [cafe('Valley Citrus Stand', '#ffb648', '#d98420', '#2f7a3a'), gas('Combes Fuel', '#1f7a8c')]],
  ];
  const sites = [], RAMPED = [], boards = [], pumpsAt = [], windmills = [];
  const halfOf = p => p.half || 80, add = (a, b, w, kind, name) => boxed({a, b, w, kind, name});

  function layout([from, to, , exit, town, street, title, shops, extra = {}], t, side) { // everything of one exit, or null when something is in the way
    const A = N[from], B = N[to], s = roadBetween(A, B), l = dist(A, B), ux = (B.x - A.x) / l, uy = (B.y - A.y) / l, nx = -uy * side, ny = ux * side, mid = {x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t};
    const at = (along, out) => ({x: mid.x + ux * along + nx * out, y: mid.y + uy * along + ny * out}), front = s.w / 2 + 128, name = exit ? `Exit ${exit}, ${town}` : `${town} exit`;
    // The shops stand in a row and face south, with one parking lot in front of them. A gas station has its pumps there, so it goes on the end
    const wide = shops.reduce((n, p) => n + halfOf(p) * 2 + GAP, -GAP), W = wide / 2 + 20, dry = shops.filter(p => !p.gas), pad = [-105, 262]; let x = -wide / 2; const row = shops.map(p => { x += halfOf(p); const q = x; x += halfOf(p) + GAP; return q; });
    const lotW = dry.reduce((n, p) => n + halfOf(p) * 2 + GAP, -GAP) / 2, lotX = dry.reduce((n, p) => n + row[shops.indexOf(p)] * (halfOf(p) * 2 + GAP), 0) / dry.reduce((n, p) => n + halfOf(p) * 2 + GAP, 0);
    const near = Math.min(...[[-W, pad[0]], [W, pad[0]], [-W, pad[1]], [W, pad[1]]].map(([u, v]) => u * nx + v * ny)), o = at(0, front + WIDE_FRONT / 2 + 46 - near), L = Math.max(420, W * Math.abs(ux) + 180 * Math.abs(uy) + 120), run = 320;
    if (t * l < L + run + 60 || (1 - t) * l < L + run + 60) return null;
    const lot = {x: o.x + lotX, y: o.y + 150, w: Math.max(100, lotW), h: 100, rows: 2, keep: true}, onFront = p => { const d = clamp((p.x - mid.x) * ux + (p.y - mid.y) * uy, 60 - L, L - 60); return at(d, front); };
    const roads = [add(at(-L, front), at(L, front), WIDE_FRONT, 'front', name), add(at(-L - run, s.w / 2 - 34), at(-L, front), WIDE_RAMP, 'ramp', name), add(at(L, front), at(L + run, s.w / 2 - 34), WIDE_RAMP, 'ramp', name)];
    // The way in: straight up from the frontage road, or around the end of the row when the shops have their backs to the freeway
    if (ny < -.35) roads.push(add(onFront({x: lot.x, y: lot.y}), {x: lot.x, y: lot.y}, WIDE_DRIVE, 'drive', name)); else { const e = nx > 0 ? -1 : 1, c = {x: o.x + e * (W + 40), y: lot.y}, top = Math.abs(nx) > .8 ? c : {x: c.x, y: o.y - 60}; roads.push(add(onFront(top), top, WIDE_DRIVE, 'drive', name)); if (top !== c) roads.push(add(top, c, WIDE_DRIVE, 'drive', name)); roads.push(add(c, {x: lot.x, y: lot.y}, WIDE_DRIVE, 'drive', name)); }
    const site = {name, exit, town, street, title, extra, side, seg: s, mid, ux, uy, nx, ny, L, run, front, roads, lot, pad: {x0: o.x - W, x1: o.x + W, y0: o.y + pad[0], y1: o.y + pad[1]}, at, shops: shops.map((p, i) => ({...p, x: o.x + row[i], y: o.y, site: true}))};
    const e = ny < -.35 || nx > 0 ? 1 : -1; if (extra.tower || extra.melon || extra.statue) { const end = extra.statue ? 150 : 120, q = {x: o.x + (ny < -.35 ? (row.length % 2 ? 1 : -1) : e) * (W + end), y: o.y - 20}; site.tall = q; }
    for (const p of site.shops) { const q = onFront(p), a = Math.atan2(uy * side, ux * side); p.road = {x: q.x, y: q.y, a}; }
    return clear(site) ? site : null;
  }
  const roadBetween = (a, b) => segs.find(s => (s.a === a && s.b === b) || (s.a === b && s.b === a));
  const along = (s, step = 60) => { const n = Math.max(1, Math.ceil(dist(s.a, s.b) / step)); return Array.from({length: n + 1}, (_, i) => ({x: s.a.x + (s.b.x - s.a.x) * i / n, y: s.a.y + (s.b.y - s.a.y) * i / n})); };
  const shopIn = (p, q) => SHOPS.some(k => { const v = inward(k, p); return Math.abs(k.x - v.x) < SHOP_HALF(k) + q && v.y > k.y - 95 - q && v.y < k.y + (k.gas ? 175 : 45) + q; });
  const wild = (p, q, own) => !offMap(p, 60 + q) && !onRunway(p, 120) && !inYard(p, 60) && fromShore(p) > 90 + q && !riverSegs.some(s => within(p, s, 100 + q)) && !segs.some(s => s !== own && within(p, s, s.w / 2 + 40 + q)) && !LANDMARKS.some(k => Math.hypot(k.x - p.x, k.y - 30 - p.y) < 190 + q) && !shopIn(p, q) && !onLot(p, q) && !(p.x > CAMPUS.x0 - 90 && p.x < CAMPUS.x1 + 90 && p.y > CAMPUS.y0 - 90 && p.y < CAMPUS.y1 + 90) && !TOWNS.some(k => p.x > k.x0 - 380 && p.x < k.x1 + 380 && p.y > k.rows[0] - 200 && p.y < k.rows[1] + 200);
  const covers = (site, p, q = 0) => (p.x > site.pad.x0 - q && p.x < site.pad.x1 + q && p.y > site.pad.y0 - q && p.y < site.pad.y1 + q) || (site.tall && Math.hypot(p.x - site.tall.x, p.y - site.tall.y) < 95 + q) || site.roads.some(s => within(p, s, s.w / 2 + q));
  function clear(site) {
    const {x0, x1, y0, y1} = site.pad, pts = site.roads.flatMap(s => along(s)); for (let i = 0; i <= 12; i++) for (let j = 0; j <= 5; j++) pts.push({x: x0 + (x1 - x0) * i / 12, y: y0 + (y1 - y0) * j / 5}); if (site.tall) pts.push(site.tall);
    return pts.every(p => !cityAt(p) && wild(p, 34, site.seg) && !sites.some(k => covers(k, p, 160))) && !(site.tall && within(site.tall, site.seg, site.seg.w / 2 + 110));
  }

  seedCity(1845); // the same for every player
  for (const plan of PLAN) {
    let site = null; const north = (N[plan[1]].x > N[plan[0]].x) ? -1 : 1; // the side where the shops face the freeway
    for (const side of [north, -north]) for (const o of [0, .04, -.04, .08, -.08, .12, -.12, .16, -.16, .2, -.2, .25, -.25]) if (!site && plan[2] + o > .05 && plan[2] + o < .95) site = layout(plan, plan[2] + o, side);
    if (!site) { console.error('No room for the exit at', plan[4]); continue; } sites.push(site); RAMPED.push(...site.roads); SHOPS.push(...site.shops); PUMPS.push(...site.shops.filter(p => p.gas).flatMap(p => [-62, 62].map(x => ({x: p.x + x, y: p.y + 88, shop: p})))); addLot(site.lot, .34);
  }
  for (const s of RAMPED) RAMPS.push(s);
  for (let i = lotCars.length - 1; i >= 0; i--) { const c = lotCars[i]; if (sites.some(k => Math.abs(c.x - k.lot.x) < k.lot.w && Math.abs(c.y - k.lot.y) < k.lot.h && (Math.abs(c.x - k.lot.x) < 74 || k.roads.some(s => within(c, s, s.w / 2 + 42))))) lotCars.splice(i, 1); } // nobody parks in the way in
  for (let i = LAMPS.length - 1; i >= 0; i--) if (RAMPED.some(s => within(LAMPS[i], s, s.w / 2 + 10))) LAMPS.splice(i, 1);
  for (const k of sites) { const a = k.at(0, k.front + WIDE_FRONT / 2 + 14); for (const d of [-k.L + 40, 0, k.L - 40]) { const p = {x: a.x + k.ux * d, y: a.y + k.uy * d}; if (!RAMPED.some(s => within(p, s, s.w / 2 + 6))) LAMPS.push({...p, dx: -k.nx * 34, dy: -k.ny * 34}); } }

  // ---------- Billboards: on the right of the road as you come up to them, each with something true about where you are ----------
  const ADS = [ // big line, small line, background, big colour, small colour, picture
    ['FROST BANK CENTER', 'Basketball tonight in San Antonio', '#17181c', '#ffffff', '#c4ced4', 'ball'], ['THE ALAMODOME', 'Football under the big white roof', '#1f3a68', '#ffffff', '#ffd23f', 'football'], ['NATURAL BRIDGE CAVERNS', 'Cool all year. Exit 175', '#2b1d3a', '#ffcf7a', '#ffffff', 'cave'], ['SCHLITTERBAHN', 'Get wet in New Braunfels', '#0f8fc4', '#ffffff', '#ffe14a', 'wave'],
    ["BUC-EE'S", 'Clean restrooms. You can hold it.', '#ffd400', '#c22a3c', '#3a1d1d', 'star'], ['AUSTIN CITY LIMITS', 'Five stages by Zilker Park', '#d81e6a', '#ffffff', '#ffe14a', 'guitar'], ["DON'T MESS WITH TEXAS", 'Keep it in the car', '#1f3f8f', '#ffffff', '#ff6a5a', 'flag'], ['DRIVE FRIENDLY', 'The Texas way', '#f4f1ea', '#b3262e', '#1f3f8f', 'flag'],
    ['KOLACHES', 'Warm from the oven in West. Exit 353', '#fff3d6', '#b3262e', '#5b3a22', 'pastry'], ['SAM HOUSTON', '67 feet tall. See him in Huntsville', '#2f5a3a', '#ffffff', '#ffe9b0', 'star'], ['FRUITCAKE!', 'Corsicana bakes it best. Exit 229', '#7a2230', '#ffe9b0', '#ffffff', 'pastry'], ['SPACE CENTER HOUSTON', 'Touch a moon rock', '#0c1130', '#ffffff', '#8fd0ff', 'moon'],
    ['STATE FAIR OF TEXAS', 'Big Tex says howdy, folks', '#c22a3c', '#ffffff', '#ffd23f', 'star'], ['WATERMELON THUMP', 'Every June in Luling. Exit 632', '#2f8f4a', '#ffffff', '#ffd0d4', 'melon'], ['KING RANCH', 'Bigger than Rhode Island', '#8a4a24', '#ffe9c4', '#ffffff', 'cow'], ['SOUTH PADRE ISLAND', 'Keep going until you feel sand', '#18a8b8', '#ffffff', '#fff3c4', 'wave'],
    ['PAINTED CHURCHES', 'Exit 674, Schulenburg', '#e8dcc0', '#2b4f8f', '#7a5a2a', 'church'], ['PIE CAPITAL OF TEXAS', 'Save room in Kyle. Exit 215', '#ffe1c4', '#a33b3b', '#5b3a22', 'pastry'], ["CANDELA'S", 'Tacos. Elote. Raspas. San Antonio', '#ff4f8b', '#fff6c8', '#ffffff', 'taco'], ["BETO'S TOWING", 'Stuck? He is already in your phone', '#f2c14e', '#2b2320', '#7a2a22', 'truck'],
    ['PURO MOTORS', 'Walk in. Drive out. San Antonio', '#7b2fc0', '#ffffff', '#ffe14a', 'truck'], ['LAND FOR SALE', '40 acres, two cows, one gate', '#f4f1ea', '#2f6a3a', '#2b2320', 'cow'], ['CALAVERAS LAKE', 'The red drum are biting', '#23566b', '#ffffff', '#ffd9a0', 'wave'], ['REUNION TOWER', 'See all of Dallas at once', '#22254a', '#ffffff', '#8fd0ff', 'moon']];
  const PICK = { // which ads fit which road
    'I-35 North': [0, 2, 4, 3, 17, 5, 6, 1, 18, 20], 'I-35 to Dallas': [8, 23, 12, 4, 21, 7, 5, 8], 'I-45': [9, 11, 10, 12, 6, 23, 4, 9], 'I-10 East': [13, 0, 21, 16, 11, 7, 13, 4, 16, 1, 19, 6, 11, 18], 'SH 71': [5, 16, 11, 7, 21], 'US 77': [14, 15, 21, 6, 15, 14, 19], 'US 87': [18, 1, 19, 22, 0], 'US 181': [22, 20, 0, 21, 15, 19, 6]}, used = {};
  const taken = (p, q) => near9(p).some(b => Math.abs(b.x - p.x) < b.w + q && Math.abs(b.y - p.y) < b.d + q), free = (p, q, own) => !cityAt(p) && wild(p, q, own) && !sites.some(k => covers(k, p, q + 20)) && !inTown(p);
  for (const s of segs) { const list = PICK[s.name]; if (!list || HOME_ONLY(s)) continue; const l = dist(s.a, s.b), ux = (s.b.x - s.a.x) / l, uy = (s.b.y - s.a.y) / l;
    for (let d = 420, i = 0; d < l - 300; d += 1150 + rand(650), i++) for (const side of i % 2 ? [1, -1] : [-1, 1]) {
      const o = side * (s.w / 2 + 118), p = {x: s.a.x + ux * d - uy * o, y: s.a.y + uy * d + ux * o}; if (!free(p, 44, s) || taken(p, 60) || boards.some(b => dist(b, p) < 600)) continue;
      const n = used[s.name] = (used[s.name] ?? -1) + 1; boards.push({...p, a: Math.atan2(uy * side, ux * side), side, front: list[n % list.length], back: list[(n + Math.ceil(list.length / 2)) % list.length]}); break;
    }
  }
  function HOME_ONLY(s) { return s.a.x < 9000 && s.b.x < 10000; } // the city keeps its own look

  // ---------- Out in the fields: wind pumps on the ranches, and pump jacks around Luling and Kenedy, where the oil is ----------
  for (const s of segs) { if (!PICK[s.name] || cityAt(s.a) && cityAt(s.b)) continue; const l = dist(s.a, s.b), ux = (s.b.x - s.a.x) / l, uy = (s.b.y - s.a.y) / l, oil = ['o1', 'FE', 'F4'].includes(s.a.id);
    for (let d = 500; d < l - 300; d += (oil ? 560 : 1500) + rand(500)) { const side = Math.random() < .5 ? -1 : 1, o = side * (s.w / 2 + 210 + rand(260)), p = {x: s.a.x + ux * d - uy * o, y: s.a.y + uy * d + ux * o, a: rand(TAU), t: rand(9)}; if (!free(p, 50, s) || taken(p, 70) || boards.some(b => dist(b, p) < 220)) continue; (oil && Math.random() < .75 ? pumpsAt : windmills).push(p); }
  }
  Math.random = chance;

  // Houses and trees make way, and nobody drives through the new posts
  const thin = [...boards.map(p => ({...p, r: 9})), ...windmills.map(p => ({...p, r: 12})), ...pumpsAt.map(p => ({...p, r: 24})), ...sites.filter(k => k.tall).map(k => ({...k.tall, r: k.extra.statue ? 46 : 34}))];
  for (let i = buildings.length - 1; i >= 0; i--) { const b = buildings[i], r = b.tree ? 24 : Math.max(b.w, b.d); if (!sites.some(k => covers(k, b, r + 22)) && !thin.some(p => dist(p, b) < p.r + r + 30) && !(b.tree && boards.some(p => { const u = (p.x - b.x) * Math.cos(p.a) + (p.y - b.y) * Math.sin(p.a), v = Math.abs((b.x - p.x) * Math.sin(p.a) - (b.y - p.y) * Math.cos(p.a)); return Math.abs(u) < 420 && v < 85; }))) continue; buildings.splice(i, 1); const cell = cells.get(cellKey(b.x, b.y)), j = cell ? cell.indexOf(b) : -1; if (j >= 0) cell.splice(j, 1); }
  for (const p of thin) { const k = cellKey(p.x, p.y); if (!cells.has(k)) cells.set(k, []); cells.get(k).push({x: p.x, y: p.y, w: p.r, d: p.r, h: 0, tall: 20, solid: true}); }

  const at = (p, q = 0) => sites.find(k => covers(k, p, q));
  function via(from, goal) { // the way off the freeway for the guide line, when the goal is at one of these places
    const k = at(goal, 30); if (!k || at(from)) return []; const [front, , , ...drive] = k.roads, near = dist(from, front.a) < dist(from, front.b), ramp = k.roads[near ? 1 : 2]; return [near ? ramp.a : ramp.b, near ? front.a : front.b, drive[0].a, ...drive.slice(0, -1).map(s => s.b), drive.at(-1).b];
  }
  const busy = p => sites.some(k => covers(k, p, 55) || Math.abs((p.x - k.mid.x) * k.nx + (p.y - k.mid.y) * k.ny) < 260 && Math.abs(Math.abs((p.x - k.mid.x) * k.ux + (p.y - k.mid.y) * k.uy) - k.L - k.run - 330) < 170) || boards.some(b => dist(b, p) < 190); // too close to an exit, its signs or a billboard for another sign
  return {sites, boards, windmills, pumps: pumpsAt, ADS, at, via, busy, kerbs: RAMPED.filter(s => s.kind === 'front')};
})();

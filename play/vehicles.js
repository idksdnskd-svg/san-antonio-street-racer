'use strict';
// Real car and motorcycle brands, and the dealerships that sell them. Loads before everything else, because the city needs to know where the dealerships go.
// Brands are named in plain lettering. No logos are used, and the dealerships themselves are made up.
// To add one: put a line at the END of a list. Saved games remember vehicles by their place in the list, so never reorder or remove any.
const SHAPES = { // car bodies. cars.js explains the numbers: like is the basic body it is built from. What is on each model's face and tail is in carlooks.js
  sedan: {like: 'sedan', wide: 11.8, r: 4.5, low: 2.3, top: [[-28.3, 9.6], [-27.9, 12.4], [-26.6, 13.5], [-20, 13.8], [-8, 13.2], [4, 12.7], [12, 12.3], [18, 11.7], [24, 10.8], [27.2, 9.6], [28.3, 7.8]], base: [-21.8, 13.2, 10.3], roof: [-11.6, .8, 8.1], y: [12.7, 18.2]},
  smooth: {like: 'sedan', wide: 11.8, r: 4.6, low: 2.1, top: [[-28.2, 9.8], [-27.7, 12.4], [-25.8, 13.6], [-16, 13.8], [-4, 13], [8, 12.3], [16, 11.6], [22, 10.6], [26.4, 9.2], [28.2, 7.2]], base: [-25.4, 14.8, 10.3], roof: [-8.6, 1.2, 8], y: [12.5, 18]},
  hatch: {like: 'sedan', wide: 11.7, r: 4.5, low: 2.5, size: .93, top: [[-27.2, 9.6], [-26.9, 12.8], [-25.6, 14], [-18, 14.1], [-6, 13.6], [6, 13.2], [14, 12.6], [20, 11.8], [24.8, 10.7], [26.8, 9.2], [27.4, 7.8]], base: [-25.8, 13.6, 10.3], roof: [-22, 1.6, 8.3], y: [13.2, 19.6]},
  muscle: {like: 'sedan', doors: 2, wide: 12.5, r: 4.8, low: 2.1, taper: .13, tuck: .08, top: [[-28.3, 10.2], [-28, 13], [-26.6, 13.9], [-18, 14.1], [-8, 13.4], [4, 13], [12, 12.9], [20, 12.5], [26, 11.8], [27.9, 10.6], [28.4, 8.8]], base: [-21.2, 9.4, 10.6], roof: [-12.6, -2.4, 8.2], y: [13, 17.8]},
  coupe: {like: 'sport', doors: 2, wide: 12.4, r: 4.8, low: 1.8, top: [[-28, 9], [-27.5, 11.6], [-25, 12.9], [-18, 13.3], [-10, 12.5], [2, 11.6], [10, 11.4], [17, 11.6], [22, 10.8], [26.4, 9.2], [28, 7]], base: [-24.6, 12, 10.2], roof: [-8.6, -.6, 7.7], y: [11.6, 16.9]},
  roadster: {like: 'sport', doors: 2, size: .88, wide: 12, r: 4.7, low: 2, top: [[-28, 9.6], [-27.4, 11.8], [-24, 12.9], [-16, 13], [-8, 12.2], [2, 11.7], [10, 11.6], [17, 11.6], [22, 10.8], [26.4, 9.2], [28, 7.2]], base: [-16.8, 7.4, 10], roof: [-9.6, -2.6, 7.6], y: [11.8, 17]},
  exotic: {like: 'sport', doors: 2, wide: 13.2, r: 4.9, low: 1.5, taper: .22, top: [[-28.3, 10.2], [-27.9, 12], [-25.6, 12.7], [-18, 12.7], [-10, 11.6], [0, 10.5], [8, 10.4], [14, 11], [18, 11], [22, 9.4], [26, 7.2], [28.4, 5.2]], base: [-24, 16, 10.6], roof: [-7.4, .2, 7.2], y: [10.3, 15.2]},
  round: {like: 'sport', doors: 2, wide: 13.2, r: 5, low: 1.6, top: [[-28, 9], [-27.4, 11.6], [-24.6, 13.1], [-18, 13.5], [-10, 12.2], [0, 10.8], [8, 10.7], [14, 11.4], [18, 11.6], [22, 10.5], [26, 8.4], [28, 6.2]], base: [-22.5, 14.4, 10.6], roof: [-7.8, .2, 7.4], y: [10.7, 16]},
  suv: {like: 'sedan', wide: 12.4, r: 5.4, low: 3.6, rails: true, flare: true, taper: .14, tuck: .08, top: [[-28, 11], [-27.7, 14.6], [-26.6, 15.7], [-10, 15.6], [6, 15.3], [14, 15], [21, 14.5], [26, 13.6], [27.8, 12], [28.3, 9.8]], base: [-26.6, 13, 11], roof: [-24.8, 2.8, 9.4], y: [15, 23.2]},
  boxy: {like: 'sedan', wide: 12.2, r: 5.9, low: 4.7, flare: true, taper: .06, tuck: .03, spare: true, size: .95, top: [[-27.2, 12.4], [-26.9, 15.8], [-20, 16.1], [0, 16.1], [12, 16], [21, 15.8], [25.8, 15.5], [26.9, 14.4], [27.2, 11]], base: [-26.4, 9.8, 11.3], roof: [-25.7, 7, 10.4], y: [15.8, 24.4]},
  pickup: {like: 'pickup', wide: 12.4, r: 5.7, low: 4.3, flare: true, taper: .1, tuck: .04, top: [[-28.5, 13.4], [-28, 15], [-20, 15.2], [-6, 15.1], [10, 15], [17, 14.9], [24, 14.5], [27.6, 13.4], [28.6, 10.6]], base: [-11.2, 13.6, 11], roof: [-10, 4.2, 9.3], y: [14.8, 22.8]}};
const CAR_BRANDS = [ // brand, model, name inside the game, shape, price, paint, stripe, extra top speed, extra pickup, handling, about it
  ['Ford', 'Mustang GT', 'mustang', 'muscle', 4200, '#b3202a', '#f4f1ea', 95, 130, 1.08, 'A V8 with a lot to say'],
  ['Chevrolet', 'Corvette', 'corvette', 'exotic', 7200, '#f2b91f', null, 145, 190, 1.18, 'The engine sits behind you'],
  ['Dodge', 'Challenger', 'challenger', 'muscle', 4400, '#5b2c83', '#16141a', 105, 155, 1.02, 'Wide, heavy and very quick in a straight line'],
  ['Ram', '1500', 'ram1500', 'pickup', 3200, '#7d1a22', null, 45, 100, .96, 'A big truck with a smooth ride'],
  ['Jeep', 'Wrangler', 'wrangler', 'boxy', 2600, '#5a6b3a', null, 10, 85, 1, 'Square, tall and hard to miss'],
  ['GMC', 'Sierra', 'sierra', 'pickup', 3400, '#23303c', null, 50, 105, .96, 'Work all week, chrome on Sunday'],
  ['Cadillac', 'Escalade', 'escalade', 'suv', 5600, '#15161a', null, 65, 110, .94, 'Room for everyone and their boots'],
  ['Lincoln', 'Navigator', 'navigator', 'suv', 5200, '#e9e6df', null, 60, 105, .94, 'Quiet, wide and comfortable'],
  ['Chrysler', '300', 'chrysler300', 'sedan', 2800, '#3d4650', null, 60, 95, 1, 'A long sedan with a big grille'],
  ['Tesla', 'Model S', 'models', 'smooth', 6400, '#dfe5ea', null, 130, 215, 1.08, 'Electric, and gone before you hear it'],
  ['Toyota', 'Tacoma', 'tacoma', 'pickup', 2400, '#c65a1e', null, 30, 80, .99, 'It will outlive all of us'],
  ['Honda', 'Civic', 'civic', 'sedan', 1300, '#2458c9', null, 35, 55, 1.12, 'Light, cheap and fun to throw around'],
  ['Nissan', 'GT-R', 'gtr', 'coupe', 7000, '#8d969b', null, 145, 200, 1.17, 'All four wheels pull at once'],
  ['Subaru', 'WRX', 'wrx', 'sedan', 3000, '#1c4fa3', null, 70, 120, 1.17, 'Grips like it is on rails'],
  ['Mazda', 'MX-5 Miata', 'miata', 'roadster', 2000, '#b3202a', null, 40, 65, 1.24, 'Tiny, and the best at corners for the money'],
  ['Mitsubishi', 'Lancer Evolution', 'evo', 'sedan', 3600, '#f4f1ea', null, 80, 135, 1.18, 'A rally car with a license plate'],
  ['Lexus', 'LS 500', 'lexusls', 'sedan', 5000, '#5b6670', null, 85, 115, 1.02, 'Smooth enough to nap in'],
  ['Acura', 'NSX', 'nsx', 'exotic', 7600, '#d4502a', null, 140, 200, 1.2, 'Low, sharp and easy to drive fast'],
  ['Infiniti', 'Q50', 'q50', 'sedan', 3100, '#4a2230', null, 75, 110, 1.05, 'A quick sedan in a good suit'],
  ['Hyundai', 'Elantra N', 'elantra', 'sedan', 2100, '#6fa8c9', null, 55, 85, 1.13, 'Small sedan, loud exhaust'],
  ['Kia', 'Stinger', 'stinger', 'smooth', 2900, '#c22a3c', null, 75, 110, 1.06, 'A long slope of a roof and plenty of push'],
  ['Volkswagen', 'Golf GTI', 'gti', 'hatch', 2200, '#eceae4', null, 55, 85, 1.16, 'The hot hatch that started it all'],
  ['Volvo', 'XC90', 'xc90', 'suv', 3300, '#2f4a5c', null, 45, 85, .98, 'Tall, calm and very safe'],
  ['BMW', 'M3', 'm3', 'sedan', 5800, '#2b7a5b', null, 115, 160, 1.16, 'A sedan that thinks it is a race car'],
  ['Mercedes-Benz', 'G-Class', 'gclass', 'boxy', 8200, '#1b1d22', null, 75, 150, .97, 'A bank vault with a V8', {size: 1}],
  ['Audi', 'R8', 'r8', 'exotic', 9500, '#c9ced3', null, 155, 205, 1.21, 'Ten cylinders right behind your head'],
  ['Porsche', '911', 'p911', 'coupe', 9000, '#f4f1ea', null, 150, 205, 1.24, 'Corners better than anything near its price'],
  ['Aston Martin', 'Vantage', 'vantage', 'coupe', 11000, '#1f5a45', null, 160, 210, 1.18, 'Dressed up and in a hurry'],
  ['McLaren', '720S', 'm720s', 'exotic', 16000, '#ff7a1a', null, 185, 245, 1.25, 'Light, low and a little scary'],
  ['Ferrari', '488 GTB', 'f488', 'round', 18000, '#c8141e', null, 190, 245, 1.24, 'Red, because of course it is'],
  ['Lamborghini', 'Huracán', 'huracan', 'exotic', 19000, '#8fbf21', null, 195, 250, 1.23, 'All corners and noise'],
  ['Bugatti', 'Chiron', 'chiron', 'round', 40000, '#1f4fa3', '#0f1420', 230, 290, 1.2, 'The fastest thing you can buy in Texas'],
  ['Ford', 'F-150', 'f150', 'pickup', 3000, '#1c4fa3', null, 45, 105, .97, 'You will see one at every stop light']];
const BIKE_BRANDS = [ // the same, with the kind of motorcycle where the shape goes
  ['Harley-Davidson', 'Fat Boy', 'fatboy', 'cruiser', 3800, '#16171b', null, 40, 130, 1.12, 'Low, long and loud'],
  ['Indian', 'Scout', 'scout', 'cruiser', 3000, '#7a1620', null, 45, 125, 1.16, 'An American classic, red as a brick'],
  ['Honda', 'CBR1000RR', 'cbr', 'sport', 4600, '#c8202c', '#f4f1ea', 150, 260, 1.32, 'Fast, and it does what you ask'],
  ['Yamaha', 'YZF-R1', 'r1', 'sport', 4900, '#1c4fc4', '#15161a', 160, 270, 1.33, 'Sounds like nothing else on the Loop'],
  ['Kawasaki', 'Ninja ZX-10R', 'ninja', 'sport', 5000, '#4fae2a', '#15161a', 165, 270, 1.32, 'Bright green and very quick'],
  ['Suzuki', 'Hayabusa', 'hayabusa', 'sport', 6500, '#c9ced3', '#a5782a', 200, 285, 1.24, 'Built for one thing, a long straight road'],
  ['Ducati', 'Panigale V4', 'panigale', 'sport', 8800, '#c8141e', null, 190, 295, 1.36, 'The sharpest thing on two wheels'],
  ['BMW', 'R 1250 GS', 'gs1250', 'tall', 4300, '#e4e7ea', '#2458c9', 85, 170, 1.22, 'Tall, sturdy and happy anywhere'],
  ['Triumph', 'Bonneville', 'bonneville', 'classic', 2600, '#2f5a4a', '#e8dfcd', 50, 120, 1.24, 'Looks like 1965, starts every time'],
  ['KTM', '390 Duke', 'duke', 'classic', 1500, '#ff7a1a', '#15161a', 45, 115, 1.34, 'Small, orange and always up for it']];
// One-of-a-kind cars that only turn up on Marketplace, in market.js. Each one is built differently from what a dealership sells, and says how in its listing
const lift = (s, n) => ({top: s.top.map(([x, y]) => [x, y + n]), y: s.y.map(y => y + n), low: s.low + n}), LOW = {like: 'low', taper: .08, tuck: .05, wide: 12.2, r: 4.7, low: 1.6, base: [-16.4, 8.8, 10.7], roof: [-12.6, 1.2, 8.7], y: [12.9, 18.2], top: [[-29.6, 9.4], [-29.1, 12], [-26, 13], [-14, 13.2], [0, 13.1], [14, 13], [24, 12.8], [28.6, 12.1], [29.6, 9.6]]};
Object.assign(SHAPES, { // rimAt: how much of the wheel is rim. poke: how far the hubs stick out. rims: M in cars.js has the finishes
  donk: {...SHAPES.muscle, ...lift(SHAPES.muscle, 4.6), r: 7.7, gap: .6, rim: 'bling', rimAt: .87, spokes: 12},
  bubble: {...SHAPES.sedan, ...lift(SHAPES.sedan, 3.8), r: 7, gap: .6, rim: 'gold', rimAt: .86, spokes: 9, taper: .08, tuck: .05, top: [[-29, 11.6], [-28.6, 15.6], [-27, 17], [-18, 17.4], [-6, 17.3], [6, 17.1], [16, 16.8], [24, 16.3], [28.4, 15.2], [29, 12]], base: [-21.6, 11.8, 10.8], roof: [-13.6, .4, 9], y: [17, 23]},
  slab: {...LOW, rim: 'bling', poke: 6.2}, hopper: {...LOW, rim: 'gold'}, mud: {...SHAPES.pickup, ...lift(SHAPES.pickup, 6), r: 9, gap: 1, rim: 'black'}, drag: {...SHAPES.muscle, rim: 'silver', low: 1.7}, sleeper: {...SHAPES.sedan, rim: 'gold', low: 2.2}});
const MARKET_CARS = [ // the same as CAR_BRANDS, then what is different about it, then: like, the dealership model to compare it with. rough: how much of its speed it keeps off the road, where others keep .55. slide: how loosely the back end holds on, where others have 7. hydro: it hops
  // To add one, put a line at the END. Saved games remember these by their place too
  ['Dodge', 'Challenger Donk', 'mkdonk', 'donk', 6200, '#7a1fd1', '#f2c230', 80, 165, .92, 'Muscle car turned donk: lifted on 30 inch chrome rims with a candy purple and gold paint job. Slower up top than a stock one, but it jumps off the line', {like: 'challenger'}],
  ['Chevrolet', 'Caprice Donk', 'mkcaprice', 'bubble', 3400, '#0f8f8a', null, 40, 115, .92, 'An 80s box Chevy sitting high on 26 inch gold rims. Teal flake paint. It is about being seen, not about speed', {}],
  ['Honda', 'Civic Turbo', 'mkcivic', 'sleeper', 3900, '#e9ebee', null, 150, 180, 1.14, 'Looks like a grocery getter. Big turbo and a built engine, so the top speed is far higher than a stock Civic', {like: 'civic'}],
  ['Chevrolet', 'Corvette Top Speed Build', 'mkvette', 'exotic', 11800, '#15161a', '#c8141e', 235, 235, 1.12, 'Geared for the Texas Mile. Much higher top speed than the dealership Corvette, and a little less happy in corners', {like: 'corvette'}],
  ['Ford', 'Mustang Drag Car', 'mkdrag', 'drag', 6900, '#e8651a', '#15161a', 70, 360, .84, 'Built for the quarter mile. Nothing in town leaves a light harder, but it runs out of gear early and hates turning', {like: 'mustang'}],
  ['Ford', 'F-150 Mud Truck', 'mkmud', 'mud', 5400, '#2f5a3a', null, 15, 150, .94, 'Ten inch lift and 44 inch mud tires. It barely slows down off the road, where other cars lose almost half their speed', {like: 'f150', rough: .97}],
  ['Nissan', '240SX Drift Car', 'mkdrift', 'coupe', 2900, '#d81e6a', '#f4f1ea', 60, 135, 1.3, 'Welded diff and a steering angle kit. The back end steps out on its own and it turns sharper than anything at a dealership', {slide: 2.6}],
  ['Cadillac', 'DeVille Slab', 'mkslab', 'slab', 4800, '#b00d2c', null, 45, 90, .98, 'A real Houston slab: candy red, long and low, on elbow wire wheels that poke way out past the fenders', {}],
  ['Chevrolet', 'Impala Lowrider', 'mkimpala', 'hopper', 5300, '#1f3fbf', '#f2c230', 35, 85, 1, 'A 1964 with working hydraulics. Come to a stop, then tap Drift to make it hop', {hydro: true}],
  ['Ford', 'Crown Victoria Interceptor', 'mkcrown', 'sedan', 1900, '#23262c', null, 105, 125, 1.03, 'Retired police car, 140,000 miles. The police engine and suspension are still in it, so it is quicker than it looks', {}],
  ['Toyota', 'Tacoma, 300,000 miles', 'mktaco', 'pickup', 750, '#9a7a52', null, -25, 45, .96, 'Faded paint, tired engine, slower than a new one. It costs a third as much and starts every time', {like: 'tacoma'}],
  ['Suzuki', 'Hayabusa Turbo Stretch', 'mkbusa', 'sport', 9900, '#101114', '#7a1fd1', 270, 380, .96, 'Turbo kit and a stretched swingarm. The fastest thing in the game in a straight line, and slow to turn', {like: 'hayabusa', rear: -17.5}, true]
].map(([brand, model, kind, shape, price, color, stripe, top, pull, turn, info, {like, rough, slide, hydro, ...more}, bike]) => ({brand, model, name: `${brand} ${model}`, kind, shape, price, color, stripe, top, pull, turn, info, more, like, rough, slide, hydro, bike: !!bike, market: true})), MARKET_AT = 1000; // their place in CARS starts here, so the lists above can still grow
const VEHICLES = [...CAR_BRANDS.map(v => [...v]), ...BIKE_BRANDS.map(v => [...v])].map(([brand, model, kind, shape, price, color, stripe, top, pull, turn, info, more], i) => ({brand, model, name: `${brand} ${model}`, kind, shape, price, color, stripe, top, pull, turn, info, more, bike: i >= CAR_BRANDS.length}));
const MODEL_OF = Object.fromEntries([...VEHICLES, ...MARKET_CARS].map(v => [v.kind, v])), isBike = c => !!MODEL_OF[c?.kind]?.bike, bodyOf = kind => { const v = MODEL_OF[kind]; return !v ? kind : v.bike ? 'bike' : SHAPES[v.shape].like === 'sedan' ? 'car' : SHAPES[v.shape].like; }; // which of the basic bodies a model is closest to

// name, sign, wall, the two junctions its road runs between, how far along, and what it sells. bikes: motorcycles only
const DEALERS = [
  {name: 'Alamo City Auto Mall', sign: '#1c4fa3', wall: '#eef1f4', at: ['W1', 'M1', .5], sells: ['mustang', 'f150', 'corvette', 'challenger', 'ram1500', 'wrangler', 'sierra', 'chrysler300']},
  {name: 'Mission Imports', sign: '#c1502e', wall: '#f7efe2', at: ['N2', 'H3', .5], sells: ['civic', 'tacoma', 'elantra', 'miata', 'stinger', 'gti', 'wrx', 'gtr']},
  {name: 'River City Cycles', sign: '#2b7a5b', wall: '#d9d4ca', at: ['NB', 'NI', .5], bikes: true, sells: ['duke', 'bonneville', 'scout', 'fatboy', 'cbr', 'ninja']},
  {name: 'Capital City Motors', sign: '#bf5700', wall: '#f4f1ea', at: ['l5', 'l6', .5], sells: ['civic', 'gti', 'wrx', 'xc90', 'tacoma', 'evo', 'models']},
  {name: 'Hill Country Luxury', sign: '#23303c', wall: '#e9e6df', at: ['q3', 'q4', .5], sells: ['q50', 'lexusls', 'm3', 'escalade', 'gclass', 'p911', 'r8']},
  {name: 'Congress Cycles', sign: '#7a1f3d', wall: '#dcd6cb', at: ['g3', 'g4', .5], bikes: true, sells: ['duke', 'bonneville', 'scout', 'gs1250', 'r1', 'panigale']},
  {name: 'Big D Auto Mall', sign: '#1f3a68', wall: '#eef1f4', at: ['D30', 'D31', .5], sells: ['f150', 'mustang', 'sierra', 'ram1500', 'challenger', 'navigator', 'escalade', 'corvette']},
  {name: 'Trinity Exotics', sign: '#16171b', wall: '#f7f5ef', at: ['D13', 'D14', .5], sells: ['p911', 'r8', 'vantage', 'm720s', 'f488', 'huracan', 'chiron']},
  {name: 'Lone Star Cycles', sign: '#a5352c', wall: '#d9d4ca', at: ['D32', 'D42', .5], bikes: true, sells: ['scout', 'fatboy', 'gs1250', 'ninja', 'r1', 'hayabusa']},
  {name: 'Bayou City Motors', sign: '#0f6f7a', wall: '#f4f1ea', at: ['Q20', 'Q21', .5], sells: ['civic', 'elantra', 'tacoma', 'evo', 'q50', 'lexusls', 'gtr', 'nsx']},
  {name: 'Space City Imports', sign: '#3b3f8f', wall: '#eceaf2', at: ['Q13', 'Q14', .5], sells: ['m3', 'gclass', 'models', 'p911', 'vantage', 'f488', 'huracan', 'chiron']},
  {name: 'Gulf Coast Cycles', sign: '#1f6fb8', wall: '#d9d4ca', at: ['Q31', 'Q32', .5], bikes: true, sells: ['duke', 'fatboy', 'cbr', 'ninja', 'hayabusa', 'panigale']}];

// ---------- Pictures: motorcycles from above, and every vehicle from the side for the menus ----------
function drawBike(c) { // from above, about 40 long
  const style = MODEL_OF[c.kind].shape, wide = style === 'cruiser' ? 1.25 : 1, on = !(c === parked || c.empty) && (c === me || c.from || c.id || c.full);
  g.save(); g.translate(c.x, c.y); g.save(); g.translate(4, 5); g.rotate(c.a); g.fillStyle = '#0a0a1e55'; g.beginPath(); g.ellipse(0, 0, 20, 5, 0, 0, TAU); g.fill(); g.restore(); g.rotate(c.a);
  R('#0e0d12', -20, -2 * wide, 12, 4 * wide); R('#0e0d12', 8, -1.7 * wide, 12, 3.4 * wide); R('#8d969b', -12, -3.4, 14, 6.8); g.fillStyle = c.color; g.beginPath(); g.ellipse(3, 0, 7.5, 3.8 * wide, 0, 0, TAU); g.fill(); if (style === 'sport') P(c.color, 7, -4.5, 17, -2, 18.5, 0, 17, 2, 7, 4.5);
  if (c.stripe) R(c.stripe, -3, -.8, 13, 1.6); g.fillStyle = '#1b1719'; g.beginPath(); g.ellipse(-8, 0, 6.5, 3 * wide, 0, 0, TAU); g.fill(); P(c.color, -13, -2.2, -18, -1.5, -18, 1.5, -13, 2.2); R('#c9ced3', 8, -8, 1.8, 16); R('#17181c', 7.2, -9.5, 3, 4); R('#17181c', 7.2, 5.5, 3, 4); R(darkness() > .3 ? '#fffbe0' : '#dfe6ea', 17, -1.8, 2.4, 3.6); R('#c4182a', -20, -1.5, 2, 3);
  if (on) { R('#23262c', -3, -7, 9, 3); R('#23262c', -3, 4, 9, 3); C('#33343c', -5, 0, 5.6); C(c.color, -1, 0, 4); R('#101114', 0, -2.6, 2.4, 5.2); }
  if (c === me && keys.boost && me.boost > 0) P('#ff9a2f', -20, -2.5, -36 - rand(12), 0, -20, 2.5); g.restore();
}
function sideCar(c) { // from the side, wheels on the line y = 13. A real picture takes its place as soon as there is one
  if (typeof bodyshop !== 'undefined' && bodyshop) { const t = g, at = t.getTransform(); let had = false, late = false; if (bodyshop.picture(c, p => { had = true; t.save(); t.setTransform(at); if (late) { t.save(); t.setTransform(1, 0, 0, 1, 0, 0); if (t.canvas.width <= 400) t.clearRect(0, 0, t.canvas.width, t.canvas.height); t.restore(); } t.imageSmoothingQuality = 'high'; t.drawImage(p, -35, -20, 70, 40); t.restore(); }, () => t.canvas.isConnected) && had) return; late = true; }
  const s = typeof GFX !== 'undefined' && GFX?.KINDS?.[c.kind || 'sedan'] || typeof GFX !== 'undefined' && GFX?.KINDS?.sedan; if (!s) return drawCar({...c, x: 0, y: 0, a: 0});
  const top = s.top, z = s.size || 1; g.save(); g.scale(z, z); g.translate(0, 13 / z); g.scale(1, -1); C('#00000000', 0, 0, 1); g.fillStyle = '#0000002e'; g.beginPath(); g.ellipse(0, 0, 28, 1.6, 0, 0, TAU); g.fill();
  P('#1a2730', s.base[0], s.y[0] - 1.5, s.roof[0], s.y[1], s.roof[1], s.y[1], s.base[1], s.y[0] - 1.5); g.strokeStyle = c.color; g.lineWidth = 1.7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(s.base[0], s.y[0] - .5); g.quadraticCurveTo(s.roof[0] - 1.5, s.y[1], s.roof[0] + 1, s.y[1]); g.lineTo(s.roof[1] - 1, s.y[1]); g.quadraticCurveTo(s.roof[1] + 1.5, s.y[1], s.base[1], s.y[0] - .5); g.stroke(); { const m = (s.base[0] + s.base[1]) / 2; R(c.color, m - .8, s.y[0] - 1, 1.6, s.y[1] - s.y[0] + 1); }
  g.fillStyle = c.color; g.beginPath(); g.moveTo(top[0][0], s.low + 2.4); for (const [x, y] of top) g.lineTo(x, y); g.lineTo(top[top.length - 1][0], s.low + 1.4); g.lineTo(25, s.low); g.lineTo(-25, s.low); g.closePath(); g.fill(); g.fillStyle = '#0000001f'; g.fillRect(top[0][0] + .5, s.low, 56, 3.2); R('#ffffff30', -24, 11.4, 46, .9); if (c.stripe) R(c.stripe, -25, 9.4, 50, 1.2);
  if (s.wing !== false && s.like === 'sport' || c.kind === 'sport') { R('#17181c', top[0][0], 16.4, 6, 1); R('#17181c', top[0][0] + 2.4, 13, 1, 4); } R('#fff6d8', top[top.length - 1][0] - 3.4, 9, 3, 1.8); R('#c4182a', top[0][0] + .2, 10.2, 2, 2.2);
  for (const x of [-17, 17.6]) { C('#0d0d10', x, s.r, s.r + .8); C('#1d1d21', x, s.r, s.r); C(s.rim === 'black' ? '#4a4d54' : c.kind === 'low' || s.rim === 'gold' ? '#d9a93a' : s.rim === 'bling' ? '#f1f4f7' : '#c9ced3', x, s.r, s.r * (s.rimAt || .66)); C('#5b6067', x, s.r, s.r * .22); } g.restore();
}
function sideBike(c) {
  const v = MODEL_OF[c.kind].shape, low = v === 'cruiser', bar = (color, w, ...p) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }; g.save(); g.translate(0, 15); g.scale(1.5, -1.5); g.fillStyle = '#0000002e'; g.beginPath(); g.ellipse(0, 0, 19, 1.4, 0, 0, TAU); g.fill();
  for (const x of [-11, 12]) { C('#17171a', x, 5, 5); C('#c9ced3', x, 5, 3.4); C('#3a3d43', x, 5, 2.8); C('#c9ced3', x, 5, .9); } bar('#aab1b7', 1.1, 12, 5, low ? 5.5 : 7.5, low ? 16 : 17); bar('#3b3f46', 1.4, -11, 5, -2, 7, 5, 14); R('#565b62', -4, 4.4, 8, 6.4); bar('#d5dade', 1.3, 2, 5, -6, 3.6, -15, 4.4);
  if (v === 'sport') { P(c.color, 15, 12, 10, 17.6, 4, 16, -4, 13.6, -3, 5, 4, 3.4, 9, 7); P('#9fc4d388', 10, 17.6, 8, 20, 5.6, 16.4); P(c.color, -5, 13, -16, 17, -15, 14.6, -6, 10.4); if (c.stripe) bar(c.stripe, 1.3, 11, 12.4, 0, 9); } else { g.fillStyle = c.color; g.beginPath(); g.ellipse(2, low ? 12.6 : 14, 5.4, 2.7, .12, 0, TAU); g.fill(); if (c.stripe) bar(c.stripe, 1, -1.5, 13.6, 5.4, 14.4); bar(c.color, 1.4, -16.5, 7, -14, 10.4, -9, 10.8); bar(c.color, 1.2, 8, 9.2, 12, 10.6, 16, 8.8); C('#fff6d8', low ? 8 : 10, 14.6, 1.8); }
  bar('#1b1719', 2.4, -3, low ? 10.8 : 13.2, -7, low ? 10.4 : 13.4, -11, low ? 12 : 14.4); bar('#23262b', 1.2, low ? 5.5 : 7.5, low ? 16 : 17, low ? 2 : 5, low ? 18 : 18.2); R('#c4182a', v === 'sport' ? -16.6 : -15, low ? 10.6 : 14.2, 1.6, 1.4); if (v === 'tall') { P('#9fc4d3aa', 8, 16, 9.4, 21, 7, 21.4, 6, 17); R('#aab1b7', -17, 10, 7, 5); } g.restore();
}
const sidePic = c => isBike(c) ? sideBike(c) : sideCar(c);

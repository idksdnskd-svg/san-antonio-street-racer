'use strict';
// Clothes: everything you can wear, what you own, and the catalogue in the clothing stores.
// clothes3d.js makes the clothes themselves, their pictures, and the racks. people.js puts them on somebody.
// What you wear is kept in save.look.wear as {place on the body: id}, and what you own in save.look.own
clothes = (() => {
  // ---------- Places on the body. A suit or tuxedo takes the place of the shirt, the jacket and the pants ----------
  const SLOTS = {top: 'Shirts', coat: 'Jackets', legs: 'Pants', feet: 'Shoes', suit: 'Suits', hat: 'Hats', eyes: 'Glasses'}, OFF = new Set(['coat', 'suit', 'hat', 'eyes']); // OFF: what you can go without
  const ITEMS = {};
  // at: who sells it. t Thread District, c Crockett & Main, w Walmart and Target, b Bass Pro Shops, o the Tanger Outlets, m Marketplace on the phone. Nothing means it is already yours.
  // kind is the cut, c the main color, and the rest is for the painters in clothes3d.js
  const put = (slot, kind, at, price, list) => { for (const [id, name, c, more = {}] of list) ITEMS[id] = {id, slot, kind, name, c, at, price, ...more}; };

  put('top', 'tee', '', 0, [['tee', 'White tee', '#f2f0ea']]);
  put('top', 'tee', 'w', 20, [['tee-red', 'Red tee', '#cc1f2d'], ['tee-lavender', 'Lavender tee', '#a98fd8']]);
  put('top', 'tee', 't', 24, [['tee-longhorn', 'Longhorn tee', '#c98a4b', {print: 'longhorn', ink: '#3b2417'}], ['tee-sunset', 'Hill Country sunset tee', '#1f2c4d', {print: 'sunset'}], ['tee-cactus', 'Prickly pear ringer', '#f3ead6', {print: 'cactus', trim: '#2f7a5b'}], ['tee-race', 'Checkered flag tee', '#1a1a1f', {print: 'checker'}], ['tee-flames', 'Flame tee', '#15151a', {print: 'flames'}],
    ['tee-dye', 'Tie-dye tee', '#3f8fd0', {fabric: 'tiedye'}], ['tee-sailor', 'Striped tee', '#f4f1ea', {fabric: 'stripes', c2: '#22365f'}], ['tee-lone', 'Texas flag tee', '#8d9aa6', {print: 'flag'}]]);
  put('top', 'jersey', 't', 38, [['jersey', 'Number 10 jersey', '#5b2a86', {print: 'number', ink: '#ffd23f', c2: '#f4f1ea'}]]);
  put('top', 'polo', 'w', 20, [['polo-yellow', 'Sunny yellow polo', '#ffd23f']]);
  put('top', 'polo', 'c', 42, [['polo-navy', 'Navy tipped polo', '#1f2f52', {trim: '#f4f1ea'}], ['polo-mint', 'Clubhouse polo', '#a8dcc4', {fabric: 'block', c2: '#f4f1ea', c3: '#1f5b4a'}]]);
  put('top', 'camp', 't', 36, [['hawaii', 'Hibiscus shirt', '#12817f', {fabric: 'floral', c2: '#ff6f91', c3: '#ffe08a'}], ['palms', 'Sunset palms shirt', '#ff8a4a', {fabric: 'palms', c2: '#ffcf6a', c3: '#5a1f4a'}]]);
  put('top', 'camp', 'c', 44, [['guayabera', 'Linen guayabera', '#f1e8d3', {fabric: 'pleats'}]]);
  put('top', 'shirt', 'w', 20, [['flannel-forest', 'Forest flannel', '#2b7a5b', {fabric: 'plaid', c2: '#12352a', c3: '#e8dcb4'}]]);
  put('top', 'shirt', 't', 34, [['flannel-red', 'Buffalo check flannel', '#c22a2f', {fabric: 'buffalo', c2: '#17161a'}], ['chambray', 'Chambray shirt', '#7d9cc0', {fabric: 'denim', stitch: '#e9e2d0'}]]);
  put('top', 'shirt', 'c', 48, [['dress-white', 'White dress shirt', '#f7f6f2'], ['oxford', 'Blue pinstripe shirt', '#c3d6ee', {fabric: 'pin', c2: '#5b7fb5'}], ['pearl', 'Pearl snap western shirt', '#22242c', {yoke: '#7a1f2b', snaps: '#f6f1e4'}], ['roses', 'Rose rodeo shirt', '#f3e7cf', {yoke: '#16181d', snaps: '#ffffff', print: 'roses'}]]);
  put('top', 'henley', 't', 28, [['henley', 'Heather henley', '#8f959b', {fabric: 'heather'}]]);
  put('top', 'sweater', 'c', 62, [['cable', 'Cable knit sweater', '#efe4cb', {fabric: 'cable'}], ['argyle', 'Argyle sweater', '#33543f', {fabric: 'argyle', c2: '#c9a04a', c3: '#efe4cb'}]]);
  put('top', 'hoodie', 'w', 20, [['hoodie-royal', 'Royal blue hoodie', '#1c4fa3']]);
  put('top', 'hoodie', 't', 46, [['hoodie-texas', 'Texas hoodie', '#9a9ea3', {fabric: 'heather', print: 'texas', ink: '#bf5700'}], ['hoodie-bolt', 'Lightning hoodie', '#1b1c22', {print: 'bolt', ink: '#ffe14a'}], ['hoodie-split', 'Two-tone hoodie', '#f0e6d2', {fabric: 'split', c2: '#c65a35'}]]);

  put('coat', 'bomber', '', 0, [['bomber-pink', 'Hot pink bomber', '#d81e6a'], ['bomber-gold', 'Hornet gold bomber', '#f2b51d'], ['bomber-black', 'Black bomber', '#1d1d22'], ['bomber-teal', 'River teal bomber', '#1f8f8a'], ['bomber-blue', 'Denim blue bomber', '#2f5fa8'], ['bomber-cream', 'Cream bomber', '#efe3c8'], ['bomber-green', 'Forest green bomber', '#2f6b3c'], ['bomber-red', 'Chili red bomber', '#b3202e'], ['bomber-purple', 'Purple bomber', '#6b3fa0']]);
  put('coat', 'track', 'o', 35, [['track-maroon', 'Maroon track jacket', '#6b1a24'], ['track-orange', 'Burnt orange track jacket', '#bf5700'], ['track-blue', 'Unicorn blue track jacket', '#1f4fa3'], ['track-white', 'White track jacket', '#eeeae2', {c2: '#24365f'}], ['track-black', 'Black track jacket', '#1e1e23', {c2: '#d9a92e'}]]);
  put('coat', 'coach', 'w', 20, [['coach', 'Black coach jacket', '#1c1c22']]);
  put('coat', 'field', 'b', 30, [['camo', 'Camo jacket', '#5b6a3f', {fabric: 'camo', c2: '#3a4529', c3: '#9a8f62'}]]);
  put('coat', 'vest', 'b', 30, [['blaze', 'Orange hunting vest', '#ff6a1f', {c2: '#e9e6df'}]]);
  put('coat', 'denim', 't', 68, [['denim', 'Denim jacket', '#456a9c', {fabric: 'denim', stitch: '#d99a4e'}], ['denim-black', 'Washed black denim jacket', '#3a3c42', {fabric: 'denim', stitch: '#8d9096', fur: '#efe6d2'}]]);
  put('coat', 'moto', 't', 140, [['moto', 'Leather biker jacket', '#17171a']]);
  put('coat', 'varsity', 't', 85, [['varsity', 'Letterman jacket', '#a3202c', {c2: '#f1e8d4', letter: 'S'}], ['varsity-navy', 'Navy letterman jacket', '#1f2c52', {c2: '#e0a93a', letter: 'T'}]]);
  put('coat', 'puffer', 't', 95, [['puffer', 'Orange puffer', '#f0642a'], ['puffer-black', 'Black puffer', '#1f2126'], ['puffer-ice', 'Ice blue puffer', '#a9d3e6']]);
  put('coat', 'wind', 't', 52, [['wind', 'Color block windbreaker', '#1f8f8a', {c2: '#6b3fa0', c3: '#ffd23f'}]]);
  put('coat', 'fringe', 'c', 160, [['fringe', 'Suede fringe jacket', '#a86f3f']]);
  put('coat', 'aviator', 'c', 175, [['aviator', 'Shearling aviator jacket', '#5b3823', {fur: '#ead9b8'}]]);
  put('coat', 'blazer', 'c', 130, [['blazer', 'Navy blazer', '#22304f', {buttons: '#d9b04a'}], ['tweed', 'Tweed sport coat', '#8a7556', {fabric: 'tweed', c2: '#5e4c36', c3: '#b89a6a', buttons: '#4a2f1c', patch: '#5b3823'}]]);

  put('legs', 'jeans', '', 0, [['jeans', 'Dark denim jeans', '#33435f']]);
  put('legs', 'jeans', 'o', 25, [['jeans-black', 'Black jeans', '#24252b', {stitch: '#4a4c55'}], ['jeans-light', 'Light wash jeans', '#7f9cc0']]);
  put('legs', 'jeans', 't', 48, [['jeans-ripped', 'Ripped jeans', '#5f82b0', {ripped: true}], ['jeans-white', 'White jeans', '#ece9e1', {stitch: '#c9c3b4'}]]);
  put('legs', 'chino', 'o', 25, [['khaki', 'Khaki pants', '#b59a6d']]);
  put('legs', 'cargo', 'o', 25, [['olive', 'Olive cargo pants', '#5a6240']]);
  put('legs', 'cargo', 't', 50, [['cargo-camo', 'Camo cargo pants', '#7a7a55', {fabric: 'camo', c2: '#474f33', c3: '#b5a77a'}]]);
  put('legs', 'chino', 'c', 52, [['chino-navy', 'Navy chinos', '#26324d'], ['chino-wine', 'Wine chinos', '#6a2331']]);
  put('legs', 'slacks', 'c', 60, [['slacks', 'Gray slacks', '#6d737b'], ['slacks-check', 'Checked slacks', '#8b8272', {fabric: 'glen', c2: '#5b5447', c3: '#c5b99f'}]]);
  put('legs', 'jogger', 't', 38, [['joggers', 'Gray joggers', '#9a9da2', {fabric: 'heather'}], ['joggers-track', 'Track pants', '#17181d', {side: '#f4f1ea'}]]);
  put('legs', 'shorts', 't', 30, [['shorts-denim', 'Denim shorts', '#6f90bb', {fabric: 'denim'}], ['shorts-hoops', 'Basketball shorts', '#c22a2f', {side: '#f4f1ea', slick: true}]]);
  put('legs', 'shorts', 'c', 34, [['shorts-khaki', 'Khaki shorts', '#c9b186']]);

  put('feet', 'runner', '', 0, [['sneakers', 'White sneakers', '#ecebe6', {c2: '#c9342f'}]]);
  put('feet', 'runner', 'o', 30, [['sneakers-red', 'Red sneakers', '#c2272d', {c2: '#f4f1ea'}], ['sneakers-black', 'Black sneakers', '#1f2025', {c2: '#f4f1ea'}], ['sneakers-royal', 'Royal blue sneakers', '#2458c9', {c2: '#ffffff'}], ['sneakers-gold', 'Gold sneakers', '#d9a92e', {c2: '#1f2025'}]]);
  put('feet', 'runner', 't', 70, [['neon', 'Neon runners', '#c8f03c', {c2: '#ff4f8b', sole: '#23242a'}]]);
  put('feet', 'high', 't', 64, [['high-red', 'Red high-tops', '#c22a2f', {c2: '#ffffff'}], ['high-black', 'Black high-tops', '#1b1c20', {c2: '#ffffff'}]]);
  put('feet', 'slip', 't', 45, [['checks', 'Checkerboard slip-ons', '#f2efe6', {c2: '#17171b'}]]);
  put('feet', 'work', 't', 90, [['work', 'Wheat work boots', '#c99650']]);
  put('feet', 'western', 'c', 150, [['western', 'Brown cowboy boots', '#7a4526', {c2: '#e0b878'}], ['western-black', 'Black cowboy boots', '#1b1a1c', {c2: '#c9ccd0'}], ['western-snake', 'Snakeskin cowboy boots', '#b9a27a', {c2: '#5b4a30', fabric: 'snake'}]]);
  put('feet', 'western', 'm', 70, [['ropers', 'Marketplace cowboy boots', '#8a4b22', {c2: '#d9a441'}]]);
  put('feet', 'loafer', 'c', 80, [['loafer', 'Penny loafers', '#5e2f1d']]);
  put('feet', 'oxford', 'c', 95, [['oxford-tan', 'Tan wingtips', '#a5682f', {wing: true}], ['oxford-black', 'Black dress shoes', '#17171a']]);
  put('feet', 'oxford', 'c', 120, [['patent', 'Patent tuxedo shoes', '#0d0d10', {patent: true}]]);

  put('suit', 'suit', 'c', 260, [['suit-charcoal', 'Charcoal suit', '#3b3f47', {shirt: '#f6f5f1', tie: '#8f2330'}], ['suit-navy', 'Navy pinstripe suit', '#1e2a47', {fabric: 'chalk', c2: '#8fa0c4', shirt: '#eaf1fa', tie: '#c9a04a', dots: '#22304f'}], ['suit-black', 'Black suit', '#17181c', {shirt: '#f6f5f1', tie: '#17181c'}], ['suit-gray', 'Gray three-piece suit', '#8d939b', {shirt: '#f6f5f1', tie: '#5b3f8a', vest: '#757b84'}], ['suit-linen', 'Tan linen suit', '#cdb68d', {shirt: '#ffffff', tie: '#2f7f92'}],
    ['suit-check', 'Brown check suit', '#7a5a3c', {fabric: 'glen', c2: '#50371f', c3: '#a98a62', shirt: '#f4ead6', tie: '#2f5a3a', vest: '#6a4b30'}]]);
  put('suit', 'suit', 'c', 320, [['suit-western', 'Western suit', '#2b4a63', {shirt: '#f4ead6', bolo: true, yoke: '#1d3446', buttons: '#c9ccd0'}]]);
  put('suit', 'tux', 'c', 420, [['tux', 'Black tuxedo', '#131417', {satin: '#2a2c33', shirt: '#fbfaf7', bow: '#0c0c0f'}], ['tux-white', 'White dinner jacket', '#f1ebdd', {satin: '#fbf8ef', pants: '#141519', shirt: '#ffffff', bow: '#0c0c0f', flower: '#b3202e'}], ['tux-midnight', 'Midnight velvet tuxedo', '#1c2550', {satin: '#0e1020', pants: '#12141f', shirt: '#fbfaf7', bow: '#0e1020', shawl: true}],
    ['tux-powder', 'Powder blue tuxedo', '#8fbcdc', {satin: '#5b8fb5', shirt: '#ffffff', bow: '#2f5f86', ruffle: true}], ['tux-wine', 'Burgundy tuxedo', '#5e1526', {satin: '#16161a', pants: '#141519', shirt: '#fbfaf7', bow: '#0c0c0f', shawl: true}]]);

  put('hat', 'cap', 't', 26, [['cap-black', 'Black ball cap', '#1b1c21', {patch: 'star', ink: '#f4f1ea'}], ['cap-red', 'Red SA cap', '#b8242e', {patch: 'SA', ink: '#ffffff'}], ['cap-trucker', 'Trucker cap', '#f3ecdc', {mesh: '#2f6b4a', patch: 'bull', ink: '#7a3b1e'}]]);
  put('hat', 'cap', 't', 28, [['cap-back', 'Backwards cap', '#24406e', {back: true, ink: '#e0a93a'}]]);
  put('hat', 'snap', 't', 34, [['snap', 'Flat brim snapback', '#5b2a86', {bill: '#17171b', patch: 'TX', ink: '#ffd23f'}]]);
  put('hat', 'beanie', 't', 22, [['beanie', 'Charcoal beanie', '#4a4e56'], ['beanie-pom', 'Striped pom beanie', '#c22a2f', {c2: '#f4f1ea', pom: '#f4f1ea'}]]);
  put('hat', 'bucket', 't', 30, [['bucket', 'Canvas bucket hat', '#c8b083'], ['bucket-floral', 'Floral bucket hat', '#1f3f5b', {fabric: 'floral', c2: '#ff8fa8', c3: '#ffe08a'}]]);
  put('hat', 'cowboy', 'c', 90, [['cowboy-straw', 'Straw cowboy hat', '#e2c88f', {fabric: 'straw', band: '#6b3f22'}], ['cowboy-black', 'Black felt cowboy hat', '#1a1a1d', {band: '#1a1a1d', buckle: '#d5d9dd'}], ['cowboy-brown', 'Brown felt cowboy hat', '#7a5233', {band: '#3b2417', buckle: '#e0b34a'}], ['cowboy-white', 'White felt cowboy hat', '#efe8da', {band: '#b9ab90', buckle: '#d5d9dd'}]]);
  put('hat', 'fedora', 'c', 75, [['fedora', 'Gray fedora', '#7b7f86', {band: '#1c1d21'}], ['panama', 'Panama hat', '#f0e4c6', {fabric: 'straw', band: '#17181c'}]]);
  put('hat', 'flat', 'c', 48, [['flatcap', 'Tweed flat cap', '#7d6a50', {fabric: 'tweed', c2: '#55452f', c3: '#a98f66'}]]);

  put('eyes', 'aviator', 't', 45, [['avi-gold', 'Gold aviators', '#d9b04a', {lens: '#4a3a1e'}], ['avi-blue', 'Blue mirror aviators', '#c3c8cd', {lens: '#2f7fd0', shine: true}]]);
  put('eyes', 'way', 't', 35, [['way-black', 'Black sunglasses', '#131316', {lens: '#101216'}], ['way-pink', 'Pink party shades', '#ff5fa2', {lens: '#7a2f6a'}]]);
  put('eyes', 'sport', 't', 48, [['sport', 'Wraparound sport shades', '#c22a2f', {lens: '#ff8a2a', shine: true}]]);
  put('eyes', 'heart', 't', 25, [['hearts', 'Heart glasses', '#d42a3f', {lens: '#e0506a'}]]);
  put('eyes', 'way', 'c', 60, [['way-tortoise', 'Tortoiseshell sunglasses', '#6b3f1f', {lens: '#3a2a18'}], ['readers', 'Black frame glasses', '#17171a', {lens: '#dfeaf0', clear: true}]]);
  put('eyes', 'round', 'c', 55, [['round-gold', 'Round wire glasses', '#d9b04a', {lens: '#e6eef0', clear: true}], ['round-dark', 'Round sunglasses', '#3a3d44', {lens: '#1b2430'}]]);
  put('eyes', 'half', 'c', 58, [['brow', 'Browline glasses', '#3b2417', {lens: '#e6eef0', clear: true, wire: '#d9b04a'}]]);

  // ---------- What you own and what you have on ----------
  const FIRST = {top: 'tee', coat: 'bomber-pink', legs: 'jeans', feet: 'sneakers'}, list = Object.values(ITEMS), item = id => ITEMS[id], look = () => save.look;
  const named = (c, slots) => list.find(q => slots.includes(q.slot) && q.c === c)?.id; // games from before there were clothes only remember colors
  function ready() { // makes sure there is something to wear, and that every piece is real
    const l = look(); if (!l.wear) { const s = named(l.shirt, ['coat', 'top']) || FIRST.coat, legs = named(l.pants, ['legs']) || FIRST.legs, feet = named(l.shoes, ['feet']) || FIRST.feet; l.wear = {top: FIRST.top, legs, feet, [item(s).slot]: s}; l.own = [s, legs, feet]; }
    l.own = [...new Set((l.own || []).filter(id => item(id)?.at && item(id).at !== 'm'))]; for (const k in l.wear) if (item(l.wear[k])?.slot !== k) delete l.wear[k]; if (l.wear.feet === 'ropers' && !ropers()) delete l.wear.feet; for (const k of ['top', 'legs', 'feet']) l.wear[k] ||= FIRST[k]; return l;
  }
  const ropers = () => (save.stuff || []).find(s => s.kind === 'boots'); // the boots that make you faster stay with your Marketplace things
  const owns = id => !item(id)?.at || (id === 'ropers' ? !!ropers() : ready().own.includes(id)), worn = id => { const w = ready().wear, q = item(id); return w[q.slot] === id && !(w.suit && ['top', 'coat', 'legs'].includes(q.slot)); };
  const seen = w => Object.keys(SLOTS).filter(k => w[k] && !(w.suit && (k === 'top' || k === 'coat' || k === 'legs'))).map(k => w[k]).join('.'); // the pieces that show, as one line of text. People carry it as p.wear, and it is what friends get sent
  const swap = (w, id) => { const q = item(id), o = {...w, [q.slot]: id}; if (['top', 'coat', 'legs'].includes(q.slot)) delete o.suit; return o; };
  const parsed = new Map(); function parse(text) { // p.wear back into {place: item}
    let o = parsed.get(text); if (!o) { o = {}; for (const id of String(text).split('.')) { const q = item(id); if (q) o[q.slot] = q; } if (parsed.size > 300) parsed.clear(); parsed.set(text, o); } return o;
  }
  const read = v => { if (typeof v !== 'string' || v.length > 200) return undefined; const o = parse(v), ids = Object.keys(SLOTS).filter(k => o[k]).map(k => o[k].id); return o.feet && (o.suit || (o.top && o.legs)) ? ids.join('.') : undefined; }; // what a friend says they wear
  function dress() { // everything that shows you in one color still gets one: the map, your phone and the motorcycle rider
    const l = ready(), o = parse(me.wear = seen(l.wear)); me.sex = l.sex === 'f' ? 'f' : 'm'; const main = o.suit || o.coat || o.top; me.shirt = l.shirt = main.c; me.pants = l.pants = o.suit ? o.suit.pants || o.suit.c : o.legs.c; me.shoes = l.shoes = o.feet.c;
    if (o.feet.id !== 'ropers') { for (const s of save.stuff || []) if (s.kind === 'boots') delete s.on; } else if (!save.stuff.some(s => s.kind === 'boots' && s.on)) ropers().on = true;
  }
  function wear(id) { const l = ready(); l.wear = swap(l.wear, id); dress(); }
  function shed(slot) { if (OFF.has(slot)) { delete ready().wear[slot]; dress(); } }
  function buy(id) { const q = item(id); if (!q || save.cash < q.price) return false; if (!owns(id)) { save.cash -= q.price; ready().own.push(id); } wear(id); chime([660, 880]); return true; }

  // ---------- A few clothes on a list, for the stores that sell other things too ----------
  const sold = at => list.filter(q => q.at === at);
  const rows = at => sold(at).map(q => { const on = worn(q.id), mine = owns(q.id); return {pic: () => { const t = g; GFX?.tailor?.photo(q, c => { t.save(); t.imageSmoothingQuality = 'high'; t.drawImage(c, -19, -19, 38, 38); t.restore(); }); }, name: q.name, info: on ? 'You are wearing it' : mine ? 'You own it' : 'You put it on right away', button: on ? 'Wearing' : mine ? 'Wear' : 'Buy $' + q.price, off: on || (!mine && save.cash < q.price), run: () => mine ? wear(q.id) : buy(q.id)}; });

  // ---------- The catalogue: a picture of every piece on the right, and you wearing it on the left ----------
  const STORES = {t: 'Thread District', c: 'Crockett & Main', home: 'Your closet'}, make = (tag, more = {}, ...kids) => { const e = Object.assign(document.createElement(tag), more); e.append(...kids); return e; };
  let shop = 't', tab = 'top', at = '', turn = .5, ui = null;
  const stock = slot => list.filter(q => q.slot === slot && (shop === 'home' ? owns(q.id) : q.at === shop)), tabs = () => Object.keys(SLOTS).filter(k => stock(k).length);
  const trying = () => at && !worn(at) ? swap(ready().wear, at) : ready().wear;
  function show(where, slot) { shop = where; tab = tabs().includes(slot) ? slot : tabs()[0]; at = ''; turn = .5; paint(); }
  function paint() {
    if (phone?.shown()) phone.close(); openMenu(STORES[shop], shop === 'home' ? 'Everything you own. Pick a piece to see it on you.' : 'Pick a piece to see it on you before you buy it.', []);
    const me3 = make('canvas', {className: 'mirror', width: 440, height: 600}), name = make('b'), note = make('span'), go = make('button', {className: 'go'}), spin = make('button', {className: 'spin', textContent: 'Turn around', onclick: () => { turn += Math.PI / 2; reflect(); }}), body = make('button', {className: 'spin', onclick: () => { becoming(save.look.sex === 'f' ? 'm' : 'f'); body.textContent = save.look.sex === 'f' ? 'Be a man' : 'Be a woman'; reflect(); }, textContent: save.look.sex === 'f' ? 'Be a man' : 'Be a woman'}), strip = make('div', {className: 'tabs'}), wall = make('div', {className: 'pieces'});
    strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'Kinds of clothes'); me3.setAttribute('role', 'img'); me3.setAttribute('aria-label', 'You, wearing the piece you picked');
    ui = {me3, name, note, go, strip, wall}; $('rows').className = 'racks'; $('rows').replaceChildren(make('div', {className: 'fit'}, me3, make('div', {className: 'said'}, name, note), make('div', {className: 'acts'}, go, spin, ...(shop === 'home' ? [body] : []))), make('div', {className: 'shelf'}, strip, wall));
    let from = null; me3.onpointerdown = e => { from = [e.clientX, turn]; me3.setPointerCapture(e.pointerId); e.preventDefault(); }; me3.onpointermove = e => { if (from) { turn = from[1] + (e.clientX - from[0]) * .012; reflect(); } }; me3.onpointerup = me3.onpointercancel = () => { from = null; }; go.onclick = act;
    strip.append(...tabs().map(k => make('button', {textContent: SLOTS[k], onclick: () => { tab = k; at = ''; fill(); strip.querySelector('[aria-pressed=true]').focus({preventScroll: true}); }}))); fill(); strip.querySelector('[aria-pressed=true]')?.focus({preventScroll: true});
  }
  function fill() { // the pieces of one kind. Their pictures are taken one at a time, so the page opens at once
    [...ui.strip.children].forEach((b, i) => b.setAttribute('aria-pressed', tabs()[i] === tab)); ui.strip.querySelector('[aria-pressed=true]')?.scrollIntoView({block: 'nearest', inline: 'nearest'});
    ui.wall.replaceChildren(...stock(tab).map(q => { const pic = make('canvas', {width: 256, height: 256}), b = make('button', {className: 'piece', onclick: () => { at = q.id; mark(); }}, pic, make('b', {textContent: q.name}), make('span')); b.dataset.id = q.id; GFX?.tailor?.photo(q, c => pic.getContext('2d').drawImage(c, 0, 0, 256, 256), () => pic.isConnected); return b; })); ui.wall.scrollTop = 0; mark();
  }
  function mark() { // what is picked, what it costs and what the button does
    for (const b of ui.wall.children) { const id = b.dataset.id, q = item(id); b.classList.toggle('on', id === at); b.classList.toggle('mine', owns(id)); b.setAttribute('aria-pressed', id === at); b.lastChild.textContent = worn(id) ? 'Wearing' : owns(id) ? 'Yours' : '$' + q.price; }
    const q = item(at); ui.go.disabled = false; ui.go.hidden = !q; if (!q) { ui.name.textContent = `You have $${save.cash}`; ui.note.textContent = 'This is what you have on now.'; }
    else { const on = worn(at), off = on && OFF.has(q.slot), short = q.price - save.cash; ui.name.textContent = q.name; ui.note.textContent = on ? 'You are wearing it.' : owns(at) ? 'You own it.' : short > 0 ? `$${q.price}. You have $${save.cash}, so you need $${short} more.` : `$${q.price}. You have $${save.cash}.`; ui.go.textContent = off ? 'Take it off' : on ? 'Wearing it' : owns(at) ? 'Wear it' : `Buy for $${q.price}`; ui.go.disabled = (on && !off) || (!owns(at) && short > 0); }
    reflect();
  }
  function act() { const q = item(at); if (!q) return; if (worn(at)) shed(q.slot); else if (owns(at)) wear(at); else if (!buy(at)) return; mark(); hud(); if (ui.go.disabled) ui.wall.querySelector('.on')?.focus({preventScroll: true}); }
  const reflect = () => GFX?.tailor?.portrait(ui.me3, {wear: seen(trying()), hair: save.look.color, cut: save.look.cut, sex: save.look.sex === 'f' ? 'f' : 'm', skin: SKIN[1], hero: true, shirt: me.shirt || '#d81e6a'}, turn, tab);
  function menuKey(e) { // the arrow keys move around the page
    if ($('menu').hidden || $('rows').className !== 'racks') return false; const way = {ArrowDown: 'down', KeyS: 'down', ArrowUp: 'up', KeyW: 'up', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right'}[e.code]; if (!way) return false; e.preventDefault(); controls.walk($('menu'), way); return true;
  }

  // ---------- The two chains. Every rack sells one kind of clothes and opens the catalogue at that page ----------
  const clerk = (x, y, a, wear, more) => [x, y, a, {wear, ...more}], S = Math.PI / 2;
  Object.assign(ROOMS, {
    threads: {name: 'Thread District', skin: 'concrete', wall: '#e4e2dd', trim: '#23252b', floor: ['concrete', '#b9b6af', '#aca9a2'], zones: [['plank', '#c7a578', '#bd9a6c', 214, 118, 212, 178, '#23252b']], ceil: 'truss', lid: '#33363c', steel: '#1d1f24', light: 'track', wins: '', arts: 0, props: [], pal: {wood: '#c7a578', dark: '#23252b', top: '#f4f2ee', accent: '#e4572e', soft: '#e4572e', front: 'wood'},
      people: [clerk(500, 280, S, 'tee-race.cargo-camo.high-red.cap-red'), clerk(180, 158, .5, 'hoodie-split.joggers.neon'), clerk(448, 206, 2.6, 'tee-sailor.denim.jeans-light.checks.way-black', {cut: 'long'})], hang: [['w', 356, 'neon', 'FRESH FITS', '#ff7a4a', 96, 104]],
      items: [['rail', 24, 4, 132, 34, 'wear:top', 'top', 't'], ['rail', 168, 4, 132, 34, 'wear:coat', 'coat', 't'], ['shoewall', 312, 0, 136, 24, 'wear:feet', 'feet', 't'], ['rail', 460, 4, 150, 34, 'wear:legs', 'legs', 't'], ['hatwall', 616, 74, 24, 116, 'wear:hat', 'hat', 't'], ['glasscase', 598, 214, 34, 84, 'wear:eyes', 'eyes', 't'], ['rail2', 44, 112, 110, 44, 'wear:top', 'top', 't'], ['rail2', 44, 208, 110, 44, 'wear:coat', 'coat', 't'], ['rail2', 470, 120, 100, 44, 'wear:legs', 'legs', 't'],
        ['display', 246, 150, 148, 56, '', ['tee-sunset.puffer.jeans-ripped.neon.beanie', 'hoodie-bolt.joggers-track.high-black.snap', 'hawaii.shorts-denim.checks.bucket.avi-gold']], ['fold', 262, 244, 116, 40, 'wear:legs', 'legs', 't'], ['cashwrap', 448, 300, 104, 36, 'wear'], ['fitting', 20, 326, 118, 60, 'wear:try']]},
    crockett: {name: 'Crockett & Main', skin: 'slat', wall: '#6f4a30', trim: '#c9a04a', back: 'panel', floor: ['herring', '#8a6242', '#7a5437'], zones: [['marble', '#ece7dd', '#e2dbcd', 200, 112, 240, 190, '#c9a04a']], ceil: 'coffer', lid: '#efe7d8', light: 'can', wins: '', arts: 0, props: [], pal: {wood: '#7a5233', dark: '#2f2018', top: '#efe9dd', accent: '#1f3a34', soft: '#1f3a34', front: 'wood'},
      people: [clerk(500, 280, S, 'suit-gray.oxford-tan.readers'), clerk(176, 164, .4, 'cable.chino-navy.loafer', {cut: 'long'}), clerk(450, 208, 2.7, 'pearl.blazer.jeans.western.cowboy-brown')], hang: [['w', 356, 'mirror', 50, 74, 84]],
      items: [['rail', 24, 4, 150, 34, 'wear:suit', 'suit', 'c'], ['rail', 186, 4, 120, 34, 'wear:top', 'top', 'c'], ['shoewall', 318, 0, 136, 24, 'wear:feet', 'feet', 'c'], ['rail', 466, 4, 146, 34, 'wear:coat', 'coat', 'c'], ['hatwall', 616, 74, 24, 116, 'wear:hat', 'hat', 'c'], ['glasscase', 598, 214, 34, 84, 'wear:eyes', 'eyes', 'c'], ['rail2', 44, 112, 110, 44, 'wear:suit', 'suit', 'c'], ['rail2', 44, 208, 110, 44, 'wear:legs', 'legs', 'c'], ['rail2', 470, 120, 100, 44, 'wear:top', 'top', 'c'],
        ['display', 246, 150, 148, 56, '', ['tux.patent', 'suit-western.western.cowboy-straw', 'tux-powder.patent.round-gold']], ['fold', 262, 244, 116, 40, 'wear:legs', 'legs', 'c'], ['cashwrap', 448, 300, 104, 36, 'wear'], ['fitting', 20, 326, 118, 60, 'wear:try']]}
  });
  const LABEL = {top: 'Shop shirts', coat: 'Shop jackets', legs: 'Shop pants', feet: 'Shop shoes', suit: 'Shop suits', hat: 'Shop hats', eyes: 'Shop glasses', try: 'Try on what you own'};
  function action(act, place) { // what E does at a rack, the register or the fitting room
    if (typeof act !== 'string' || !act.startsWith('wear')) return null; const slot = act.slice(5), where = place?.room === 'crockett' ? 'c' : 't';
    if (!slot) return me.gun ? {label: 'Rob the register', run: () => startRob(place)} : {label: 'See the catalogue', run: () => show(where)}; return {label: LABEL[slot], run: () => slot === 'try' ? show('home', 'coat') : show(where, slot)};
  }
  return {ITEMS, SLOTS, list, item, parse, read, wear, shed, buy, owns, worn, rows, show, action, menuKey, fresh: dress, open: () => show('home', 'coat')};
})();

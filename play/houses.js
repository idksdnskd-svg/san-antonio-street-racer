'use strict';
// Every house you can buy: where it stands, what it costs and how it looks. index.html puts them on the map, houses3d.js builds them
// id: what a saved game remembers, so never change or reuse one. tier: which of the four rooms in interiors.js is inside. half: half the width of the plot the walls stand on. top: where the name floats
// To add one, put a line at the end with the next id. at: the two junctions its road runs between, and how far along to look for room
const HOUSES = [
  // The first four keep their old places, so index.html says where they are
  {id: 0, style: 'casita', top: 128, look: {wall: '#4fa39b', trim: '#f6ecd8', roof: '#b9603f', door: '#c1502e', accent: '#2f5fa8'}},
  {id: 1, style: 'craftsman', top: 134, look: {wall: '#d9b25c', trim: '#f7f0e0', roof: '#5f5668', door: '#2f6470', accent: '#7a4a35', stone: '#a08d78'}},
  {id: 2, style: 'loft', top: 205, look: {wall: '#a65a42', trim: '#2b2d31', roof: '#4a5058', door: '#23303c', accent: '#c98a3c'}},
  {id: 3, style: 'estate', top: 178, look: {wall: '#d9c39a', trim: '#f2ead8', roof: '#a5573c', door: '#5a2430', accent: '#4a5d50'}},
  // San Antonio
  {id: 4, name: 'King William Victorian', at: ['M3', 'S2', .5], price: 9500, tier: 3, half: 98, style: 'victorian', top: 190, info: 'A turret, a wraparound porch and gingerbread trim, a short drive from downtown.', look: {wall: '#7f9db0', trim: '#fbf5e8', roof: '#59565f', door: '#8c2f39', accent: '#c98a78'}, inside: {wall: '#c9d6d8', trim: '#c9a04a'}},
  {id: 5, name: 'Alamo Heights Tudor', at: ['H4', 'H5', .7], price: 12000, tier: 3, half: 98, style: 'tudor', top: 176, info: 'Steep brick gables, dark timber and a chimney you can see from Broadway.', look: {wall: '#a86a54', trim: '#4a3528', roof: '#5a4d46', door: '#5b3520', accent: '#efe4cc'}, inside: {wall: '#d8cdb8', trim: '#6b4329'}},
  // Austin
  {id: 6, name: 'South Lamar Modern', at: ['l1', 'g1', .6], price: 13500, tier: 3, half: 104, style: 'modern', top: 150, info: 'Glass, cedar and a pool out front. The upstairs floats over the patio.', look: {wall: '#efece4', trim: '#25272b', roof: '#34373c', door: '#b5702f', accent: '#a8744a'}, inside: {wall: '#e9e9e4', trim: '#25272b'}},
  {id: 7, name: 'Hyde Park Bungalow', at: ['l6', 'd6', .3], price: 7200, tier: 1, half: 90, style: 'craftsman', top: 134, info: 'A deep front porch with a swing, close to campus.', look: {wall: '#6f8f78', trim: '#f5eedd', roof: '#5a4a42', door: '#b5532f', accent: '#5b3a2a', stone: '#8d8579'}, inside: {wall: '#c9d6bf', trim: '#8a5a34'}},
  // Dallas
  {id: 8, name: 'Lakewood Tudor', at: ['D03', 'D04', .5], price: 11500, tier: 3, half: 98, style: 'tudor', top: 176, info: 'A storybook brick house with leaded windows and climbing roses.', look: {wall: '#8f5648', trim: '#33261f', roof: '#4d5056', door: '#2f4a3a', accent: '#f2e9d6'}, inside: {wall: '#cfd5c6', trim: '#4a3528'}},
  {id: 9, name: 'Deep Ellum Loft', at: ['D23', 'D24', .5], price: 8500, tier: 2, half: 86, style: 'loft', top: 205, info: 'Three floors of old brick with a roof deck, right by the music.', look: {wall: '#8a4a3c', trim: '#1f2225', roof: '#3f4449', door: '#7a2f2a', accent: '#3f8f8a'}},
  // Houston
  {id: 10, name: 'Heights Victorian', at: ['Q00', 'Q01', .5], price: 9800, tier: 3, half: 98, style: 'victorian', top: 190, info: 'A painted lady with a round tower and a porch on two sides.', look: {wall: '#d9a08c', trim: '#fffaf0', roof: '#5b6068', door: '#2f5a5f', accent: '#6f9a94'}, inside: {wall: '#e6d3c4', trim: '#8a5a4a'}},
  {id: 11, name: 'Montrose Modern', at: ['Q21', 'Q31', .5], price: 12800, tier: 3, half: 104, style: 'modern', top: 150, info: 'Clean lines, big windows and a pool for Houston summers.', look: {wall: '#d8d4cb', trim: '#1f2124', roof: '#2b2d31', door: '#2f6470', accent: '#7d5a42'}, inside: {wall: '#dfe3e4', trim: '#33373c'}},
  // Harlingen
  {id: 12, name: 'Valley Hacienda', at: ['R20', 'R21', .5], price: 8200, tier: 2, half: 108, style: 'hacienda', top: 170, info: 'Arches, a bell tower and bougainvillea all the way up the wall.', look: {wall: '#f1e6d0', trim: '#c9875a', roof: '#b5593a', door: '#5b3520', accent: '#2f6f8f'}, inside: {skin: 'panel', back: null, wall: '#ecdcbc', trim: '#a5673c'}},
  {id: 13, name: 'Palm Court Casita', at: ['R03', 'R13', .5], price: 4500, tier: 1, half: 84, style: 'casita', top: 128, info: 'Bright, breezy and shaded by palms.', look: {wall: '#e0967a', trim: '#fdf3e0', roof: '#a8563a', door: '#1f7a78', accent: '#1f7a8c'}, inside: {wall: '#f0c9a8', trim: '#1f7a78'}},
  // New Braunfels and San Marcos
  {id: 14, name: 'Gruene Farmhouse', at: ['b1', 'b3', .5], price: 6800, tier: 2, half: 96, style: 'farmhouse', top: 146, info: 'White board and batten, a tin roof and a porch made for sitting.', look: {wall: '#f4f1e8', trim: '#26282b', roof: '#6d767c', door: '#9a5a30', accent: '#8a5f3c'}, inside: {skin: 'shiplap', back: null, wall: '#f0ece0', trim: '#33373c'}},
  {id: 15, name: 'Comal Stone Cottage', at: ['b2', 'b4', .5], price: 5500, tier: 1, half: 92, style: 'stone', top: 142, info: 'Hill Country limestone with a big chimney, near the river.', look: {wall: '#d8c39c', trim: '#6b4a30', roof: '#8d979b', door: '#3f6a78', accent: '#8a5f3c'}, inside: {wall: '#e6d6b4', trim: '#6b4a30'}},
  {id: 16, name: 'Hilltop Stone House', at: ['j4', 'x2', .5], price: 7500, tier: 2, half: 92, style: 'stone', top: 142, info: 'Thick stone walls and cedar posts, with the university up the street.', look: {wall: '#cbb48e', trim: '#4a3426', roof: '#7a4a3a', door: '#6b2f2a', accent: '#75502f'}, inside: {skin: 'panel', back: null, wall: '#d9c6a0', trim: '#5b3f28'}},
  {id: 17, name: 'River Road Bungalow', at: ['x2', 'x4', .3], price: 5200, tier: 1, half: 90, style: 'craftsman', top: 134, info: 'Blue, shady and an easy walk to the San Marcos River.', look: {wall: '#6d8ea6', trim: '#fbf6ea', roof: '#4f555c', door: '#d19a35', accent: '#4a3a30', stone: '#b5a58c'}, inside: {wall: '#c3d3da', trim: '#4f6f8a'}},
  // La Vernia and Floresville
  {id: 18, name: 'Bluebonnet Farmhouse', at: ['V1', 'V3', .5], price: 5800, tier: 2, half: 96, style: 'farmhouse', top: 146, info: 'A country house in bluebonnet blue, minutes from Main Street.', look: {wall: '#8ea3bd', trim: '#fbf7ee', roof: '#5f666c', door: '#c9a13a', accent: '#6b4a30'}, inside: {skin: 'shiplap', back: null, wall: '#d6deea', trim: '#4f6a94'}},
  {id: 19, name: 'Cibolo Ranch House', at: ['V2', 'VE', .3], price: 7000, tier: 2, half: 92, style: 'stone', top: 142, info: 'Stone, cedar and a long view over the pastures.', look: {wall: '#dccaa6', trim: '#5b3f28', roof: '#5f7a68', door: '#8a4a2c', accent: '#7a5230'}, inside: {skin: 'panel', back: null, wall: '#cdb68c', trim: '#5b3520'}},
  {id: 20, name: 'Courthouse Victorian', at: ['F1', 'F3', .5], price: 6200, tier: 2, half: 98, style: 'victorian', top: 190, info: 'Built when the railroad came through, and painted like it.', look: {wall: '#b9c39a', trim: '#fdf8ea', roof: '#6b4a42', door: '#7a2f4a', accent: '#a8605a'}, inside: {skin: 'panel', back: null, wall: '#d6dcc0', trim: '#7a5a3a'}},
  {id: 21, name: 'Peanut Farm Cottage', at: ['F2', 'F4', .5], price: 4200, tier: 1, half: 96, style: 'farmhouse', top: 146, info: 'A cheerful farmhouse on the quiet side of Floresville.', look: {wall: '#e8d9a8', trim: '#fbf7ee', roof: '#8a4a3a', door: '#3f6a4a', accent: '#8a5f3c'}, inside: {wall: '#f0e2b8', trim: '#8a4a3a'}}
];
const ownsHouse = p => save.houses.includes(p.id) || !!story?.owns(p); // in story mode you live somewhere without owning it
const housePrice = p => story?.price?.(p) ?? p.price; // story mode has prices of its own
// Where you start again after being caught: the last house you bought if it is in this part of Texas, or else the closest one you own
function houseNear(at) {
  const far = p => p.x > 32000 || p.y > SIZE, mine = SHOPS.filter(p => p.type === 'home' && ownsHouse(p) && far(p) === far(at) && (!far(at) || dist(p, at) < 9000)).sort((a, b) => dist(a, at) - dist(b, at));
  return mine.find(p => p.id === save.home) || mine[0] || null;
}
function housePic(p) { // the little picture in the menu, about 60 by 34
  const {wall, trim, roof, door} = p.look, flat = ['loft', 'modern'].includes(p.style), tall = ['loft', 'victorian', 'estate'].includes(p.style), y = tall ? -10 : -4;
  R('#bfe0ee', -32, -18, 64, 36); R('#6f9a4c', -32, 12, 64, 6); R(wall, -21, y, 42, 13 - y); if (flat) R(roof, -23, y - 3, 46, 3); else P(roof, -25, y, -13, y - 9, 13, y - 9, 25, y); if (p.style === 'victorian') { R(wall, -23, -8, 9, 21); P(roof, -25, -8, -18.5, -18, -12, -8); } if (['tudor', 'stone'].includes(p.style)) R('#8d7a68', 12, -17, 5, 12);
  R(trim, -4, 1, 8, 12); R(door, -3, 2, 6, 11); for (const v of tall ? [-7, 3] : [2]) for (const x of [-15, 9]) { R(trim, x - 1, v - 1, 8, 7); R('#ffe0a0', x, v, 6, 5); } for (const x of [-20, -12, 10, 18]) C('#4e8c4a', x, 12, 3);
}

'use strict';
// The people in the story: how they look, what they sound like and how to draw them. A chapter adds its own people with story.cast()
const lifeCast = (() => {
  // skin, hair, cut and shirt are what you see. hz is the pitch of the voice in conversations. love is how the two of you start out, from 0 to 100
  const CAST = {
    me: {name: 'You', hz: 220}, note: {name: 'Your story', hz: 260, skin: '#c58a5c', hair: '#3a1d14', cut: 'short', shirt: '#54405c'},
    mom: {name: 'Mom', role: 'Your mother', skin: '#b57a4e', hair: '#2a1712', cut: 'long', shirt: '#2f8f83', hz: 300, love: 65},
    natalie: {name: 'Natalie', role: 'Your oldest friend', skin: '#c58a5c', hair: '#3a1d14', cut: 'curly', shirt: '#2f7de1', hz: 390, love: 50},
    mike: {name: 'Michael Pinones', role: 'Shot put champion', skin: '#c08a5e', hair: '#2a1a12', cut: 'curls', beard: true, shirt: '#17161a', hz: 128}};
  const box4 = (c, x, y, w, h, q) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); }, back = (a, b) => { const f = g.createLinearGradient(0, 0, 0, 420); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, 960, 420); }, word = (s, x, y, size, c) => { g.fillStyle = c; g.font = `400 ${size}px "Lilita One",sans-serif`; g.textAlign = 'center'; g.fillText(s, x, y); };
  const hero = () => ({skin: SKIN[1], hair: save.look.color, cut: save.look.cut, shirt: save.look.shirt || '#d81e6a'});
  const look = id => id === 'me' || id === 'hero' ? hero() : CAST[id];
  function head(p, x, y, s) { // a simple portrait bust, used in calls, dialogue and endings
    g.save(); g.translate(x, y); g.scale(s, s); const {hair, cut, skin} = p; if (cut === 'curls') for (let i = 0; i < 9; i++) for (const q of [-1, 1]) C(hair, q * (20 + Math.sin(i * 2.3) * 2.5), -20 + i * 4.2, 5.5); if (cut === 'long' || cut === 'curly') { box4(hair, -23, -24, 46, cut === 'long' ? 56 : 38, 18); } if (cut === 'afro') C(hair, 0, -10, 31); box4(p.shirt, -34, 30, 68, 50, 20); box4(skin, -8, 16, 16, 20, 6); P('#ffffff30', -10, 30, 10, 30, 0, 42);
    g.fillStyle = skin; g.beginPath(); g.ellipse(0, 0, 19, 24, 0, 0, TAU); g.fill(); C(skin, -19, 2, 4); C(skin, 19, 2, 4); if (cut !== 'bald' && cut !== 'mohawk') { g.fillStyle = hair; g.beginPath(); g.ellipse(0, -13, 20, cut === 'fade' ? 12 : 15, 0, Math.PI, TAU); g.fill(); box4(hair, -20, -17, 40, 7, 3); } if (cut === 'mohawk') box4(hair, -5, -35, 10, 22, 4); if (cut === 'curls') { for (let i = 0; i < 11; i++) C(hair, -21 + i * 4.2, -18 - Math.sin(i / 10 * Math.PI) * 11, 6.2); g.strokeStyle = '#ffffff24'; g.lineWidth = 1.6; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-18 + i * 4.5, -17 - Math.sin(i / 8 * Math.PI) * 10, 3.4, 2.8, 5.8); g.stroke(); } } if (p.beard) { g.fillStyle = hair; g.beginPath(); g.moveTo(-19.5, -3); g.quadraticCurveTo(-15, 8, -7, 9); g.quadraticCurveTo(0, 6.5, 7, 9); g.quadraticCurveTo(15, 8, 19.5, -3); g.quadraticCurveTo(20, 21, 8, 27.5); g.quadraticCurveTo(0, 31, -8, 27.5); g.quadraticCurveTo(-20, 21, -19.5, -3); g.fill(); g.fillStyle = '#a4604e'; g.beginPath(); g.ellipse(0, 15, 6.5, 2.6, 0, 0, TAU); g.fill(); }
    for (const q of [-8, 8]) { C('#fff', q, 0, 3.6); C('#1b1310', q, .4, 2); R(hair, q - 4.5, -7.5, 9, 2.2); } g.strokeStyle = '#00000040'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 3); g.lineTo(-2.5, 9); g.lineTo(1.5, 9); g.stroke(); g.strokeStyle = '#7c2f2a'; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 10, 6, .35, Math.PI - .35); if (!p.beard) g.stroke(); g.restore();
  }
  function body(k, x, y, s, shirt) { const p = look(k); g.save(); g.translate(x, y); g.scale(s, s); R('#23324f', -15, -44, 13, 44); R('#23324f', 2, -44, 13, 44); box4(shirt || p.shirt, -21, -96, 42, 58, 10); g.restore(); head({...p, shirt: shirt || p.shirt}, x, y - 116 * s, s * .82); }
  const onCanvas = (c, w, h, fn) => { const old = g; g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); fn(); g = old; };
  const face = (c, id) => c && (CAST[id]?.photo && torta ? torta.portrait(c, CAST[id].photo, 168, 168, true) : onCanvas(c, 168, 168, () => { g.fillStyle = '#54405c'; g.fillRect(0, 0, 168, 168); head(look(id), 84, 78, 1.75); }));
  // The same person in the 3D world
  const person = (id, at = {}) => { const {shirt, skin, hair, cut, beard, pants, style} = CAST[id]; return {x: at.x || 0, y: at.y || 0, a: at.a ?? Math.PI / 2, step: 0, shirt, skin, hair, cut, beard, pants: pants || '#23324f', style: style || 'tee', life: id}; };
  return {CAST, head, body, face, person, onCanvas, hero, box4, back, word};
})();

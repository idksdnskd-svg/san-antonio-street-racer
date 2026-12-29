// The settings menu (G) and the small readout in the corner. What you pick here stays in this browser, for every saved game
settings = (() => {
  const KEY = 'sa-racer-hud', ANGLES = ['Close', 'Middle', 'Far'], DIALS = ['small', 'full', 'off'], NAMES = {small: 'Small', full: 'Detailed', off: 'Hidden'}, pick = {clock: true, dial: 'small', kmh: false, map: true, angle: 1};
  try { const old = JSON.parse(localStorage.getItem(KEY)) || {}; if (DIALS.includes(old.dial)) pick.dial = old.dial; pick.kmh = old.kmh === true; pick.clock = old.clock !== false; pick.map = old.map !== false; if (ANGLES[old.angle]) pick.angle = old.angle; } catch {}
  let back = false; // the radio list goes back to the settings when it was opened from here
  function apply() {
    $('stats').dataset.dial = pick.dial; document.body.classList.toggle('nomap', !pick.map); document.body.classList.toggle('noclock', !pick.clock); $('clockpick').textContent = pick.clock ? 'On' : 'Off'; $('unit').textContent = pick.kmh ? 'km/h' : 'mph';
    $('dialpick').textContent = NAMES[pick.dial]; $('unitpick').textContent = pick.kmh ? 'km/h' : 'mph'; $('mappick').textContent = pick.map ? 'On' : 'Off'; $('lens').textContent = ANGLES[pick.angle]; $('sexpick').textContent = save.look?.sex === 'f' ? 'Woman' : 'Man';
  }
  function change(k, v) { pick[k] = v; try { localStorage.setItem(KEY, JSON.stringify(pick)); } catch {} apply(); hud(); }
  function show() { back = false; if (phone?.shown()) phone.close(); openMenu('Settings', 'The game is paused. Press G to open or close this.', []); $('prefs').hidden = false; apply(); hud(); $('blood').focus({preventScroll: true}); }
  function key(e) { // true when the key was for this menu
    if ($('prefs').hidden) return false; if (e.code === 'KeyG') { if (!e.repeat) closeMenu(); return true; }
    const step = {ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1}[e.code]; if (!step) return false; e.preventDefault();
    const all = [...$('menu').querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent), i = all.indexOf(document.activeElement); all[(i + step + all.length) % all.length].focus(); return true;
  }
  const turn = () => change('angle', (pick.angle + 1) % 3), camera = () => { if (hoops?.on()) return hoops.turn(); turn(); say('Camera', ANGLES[pick.angle], 1.5); };
  $('gear').onclick = show; $('lens').onclick = turn; $('angle').onclick = camera; $('dialpick').onclick = () => change('dial', DIALS[(DIALS.indexOf(pick.dial) + 1) % 3]); $('unitpick').onclick = () => change('kmh', !pick.kmh); $('clockpick').onclick = () => change('clock', !pick.clock); $('mappick').onclick = () => change('map', !pick.map);
  $('sexpick').onclick = () => { becoming(save.look.sex === 'f' ? 'm' : 'f'); apply(); };
  $('mus').onclick = () => { openRadio(); back = true; }; apply();
  return {show, key, camera, angle: () => pick.angle, back: () => back && (show(), true), full: () => pick.dial === 'full', off: () => pick.dial === 'off', speed: v => Math.round(v / 5 * (pick.kmh ? 1.609 : 1))};
})();

'use strict';
// What you are playing on: keyboard, an Xbox controller or a phone. The controller presses the same keys the keyboard does,
// so every part of the game works with it. The phone gets a thumbstick and round buttons, a full screen button and bigger targets
controls = (() => {
  const KEY = 'sa-racer-device', NAMES = {keyboard: 'Keyboard', pad: 'Controller', touch: 'Mobile'}, body = document.body, root = document.documentElement;
  let mode = null, last = null; try { last = localStorage.getItem(KEY); } catch {} if (!NAMES[last]) last = null;

  // ---------- Words: messages are written for the keyboard, and name the right button for everyone else ----------
  const ON_PAD = {E: 'A', F: 'Y', Z: 'the right stick', X: 'B', P: 'D-pad up', G: 'Menu', R: 'RB', M: 'View', U: 'D-pad right', O: 'the left stick', C: 'LB', Esc: 'B'};
  const ON_TOUCH = {E: 'the pink button', F: 'the purple button', X: 'the teal button', C: 'the gun button', Z: 'the camera button', P: 'Phone', G: 'the gear', M: 'the map', U: 'it again'};
  const LETTER = /(?<![\w'&.-])(E|F|Z|X|P|G|R|M|U|O|C)(?![\w'&-])/g, HINT = / \((?:[A-Z]|Esc)\)/g;
  const FIXED = [ // sentences that need more than a different letter: [keyboard, controller, phone]
    ['E, Space or Left and Right', 'A', 'the big button'], [' On a phone, tap the big button.', '', ''], ['Hold Space or Reel', 'Hold A', 'Hold Reel'],
    [/Pick a slot with 1 to \d, then press U to use it/, 'Pick one with D-pad left, then press D-pad right to use it', 'Tap one to hold it, then tap it again to use it'],
    ['T opens the chat and O lists the players.', 'Press the left stick to list the players.', 'Chat and Players are at the top of the screen.'], ['Tap R while you drive to skip to the next station.', 'Tap RB while you drive to skip to the next station.', 'Tap Radio while you drive to skip to the next station.'],
    ['Click a dot or its name to go there. Scroll, or press + and -, to zoom. Drag to move the map.', 'Point with the left stick and press A to go there. RT zooms in, LT zooms out, and the right stick moves the map.', 'Tap a dot or its name to go there. Pinch, or use + and -, to zoom. Drag to move the map.'],
    ['Press I to open your inventory', 'Hold D-pad left to open your inventory', 'Tap the bag to open your inventory'], ['Press G to open or close this.', 'Press Menu to open or close this.', ''], ['Press P or tap the green button to answer.', 'Press D-pad up to answer.', 'Tap the green button to answer.'], [' (P)', ' (D-pad up)', ''],
    ['M still opens the big map', 'View opens the big map', 'Tap it to make it bigger'], ['Z switches while you play', 'Press the right stick to switch', 'The camera button switches it too'], ['or press Q to play a whole game.', 'or press B to play a whole game.', 'or tap the teal button to play a whole game.'], ['Press J any time to clock off', 'Hold View any time to clock off', 'Use Work in the settings to clock off'], ['V switches while you play', '', ''], ['Tap R for the next station, hold it for the list', 'Tap RB for the next station, hold it for the list', 'Tap Radio for the next station, hold it for the list']];
  function words(text) {
    if (text?.[0] === '\u200b') return text.slice(1); /* already written for this device */ if (typeof text !== 'string' || !mode || mode === 'keyboard') return text; const i = mode === 'pad' ? 1 : 2; for (const f of FIXED) text = text.replace(f[0], f[i]);
    if (i === 1) return text.replace(/\(Esc\)/g, '(B)').replace(/\(T\)/g, '').replace(LETTER, k => ON_PAD[k] || k);
    return text.replace(HINT, '').replace(/([Pp])ress (?=[A-Z]\b)/g, (_, p) => p === 'P' ? 'Tap ' : 'tap ').replace(LETTER, k => ON_TOUCH[k] || k).replace(/(^|[.!?] )the /g, '$1The ');
  }
  const fixed = [...document.querySelectorAll('#prefs .opt span, #close, #talkto, #crowd')].map(e => [e, e.textContent]); // labels that are part of the page

  // ---------- The list of controls ----------
  const LIST = {
    pad: [['LS', 'Steer, walk. Pull back on a motorcycle for a wheelie'], ['RT', 'Gas. On foot, punch or shoot'], ['RS', 'Look around'], ['LT', 'Brake and reverse. Hold to aim when your gun is drawn'], ['A', 'Race, talk, go in, select'], ['B', 'Drift. On foot, jump, or sit down by a seat. In menus, back'], ['X', 'Hold to boost or run'], ['Y', 'Get in or out'], ['LB', 'Draw gun. Hold for the weapon wheel'], ['RB', 'Radio, while you drive. Hold for the stations'], ['↑', 'Phone'], ['↓', 'This list'], ['←', 'Pick an item. Hold for inventory'], ['→', 'Use the item'], ['View', 'Map and travel. Hold to clock on or off work'], ['RT, LT', 'On the map, zoom in and out. The right stick moves it'], ['Menu', 'Pause and settings'], ['LS press', 'Players online'], ['RS press', 'Camera close, middle or far']],
    keyboard: [['W A S D', 'Drive. On foot, walk forward, back or sideways'], ['Shift', 'Boost or run'], ['Space', 'Drift. On foot, punch or shoot'], ['B', 'Jump'], ['E', 'Race, talk, go in'], ['F', 'Get in or out'], ['C', 'Draw gun. Hold for the weapon wheel'], ['Right mouse', 'Hold to look around. When your gun is drawn it aims, and the left button shoots'], ['Z', 'Camera close, middle or far'], ['X', 'Sit down'], ['Q', 'Play a football game, on a football field'], ['1 to 6', 'Pick an item'], ['U', 'Use the item'], ['I', 'Inventory and guns'], ['M', 'Map and travel'], ['+ and −', 'Zoom the map. Scrolling works too, and dragging moves it'], ['P', 'Phone'], ['G', 'Pause and settings'], ['R', 'Radio, while you drive. Hold for the stations'], ['V', 'Sound on or off'], ['J', 'Clock on or off work'], ['O', 'Players online'], ['T', 'Chat online'], ['Esc', 'Main menu']],
    touch: [['Thumbstick', 'Steer, walk'], ['Drag', 'Look around'], ['Gas', 'Drive'], ['Brake', 'Slow down, then reverse'], ['Boost', 'Go faster. Slide your thumb here from Gas to use both. On foot, run'], ['Drift', 'Slide. On foot, punch or shoot'], ['Radio', 'Next station, while you drive. Hold for the list'], ['Jump', 'Jump, on foot'], ['Pink button', 'Race, talk, go in'], ['Purple button', 'Get in or out'], ['Draw gun', 'Tap to draw. Hold for the weapon wheel'], ['Aim', 'Zoom in when your gun is drawn. Tap again to stop'], ['Camera', 'Close, middle or far'], ['Teal button', 'Sit down'], ['Map', 'Tap to travel. Pinch to zoom, drag to move it'], ['Phone', 'Career, messages, shops'], ['Bag', 'Inventory and guns'], ['Gear', 'Pause and settings']]};
  const guiding = () => !$('menu').hidden && !$('guide').hidden;
  function guide(note = '') {
    if (phone?.shown()) phone.close(); openMenu(mode === 'pad' ? 'Xbox controls' : mode === 'touch' ? 'Mobile controls' : 'Keyboard controls', note || (mode === 'pad' ? 'The game is paused. Press D-pad down again to close this.' : 'The game is paused.'), []);
    $('guide').replaceChildren(...(hoops?.on() ? hoops.controls(mode) : quarterback?.on() ? quarterback.controls(mode) : LIST[mode] || LIST.keyboard).flatMap(([k, does]) => { const dt = document.createElement('dt'), key = document.createElement('kbd'); key.textContent = k; key.dataset.b = k; dt.append(key); return [dt, Object.assign(document.createElement('dd'), {textContent: does})]; })); $('guide').hidden = false; $('close').focus();
  }

  // ---------- Choosing ----------
  function set(to, keep = true) {
    if (!NAMES[to]) return; release(); letGo(); mode = to; if (keep) { last = to; try { localStorage.setItem(KEY, to); } catch {} }
    body.classList.toggle('padmode', to === 'pad'); body.classList.toggle('touchmode', to === 'touch'); if (to !== 'pad') body.classList.remove('padnav');
    for (const [e, text] of fixed) e.textContent = words(text).trim(); $('gear').title = words('Settings (G)'); $('gear').setAttribute('aria-label', $('gear').title); $('gear').lastElementChild.textContent = {pad: '☰', touch: '', keyboard: 'G'}[to];
    $('device').textContent = NAMES[to]; screenLabel(); hud();
  }

  // ---------- Holding: the thumbstick and the controller write here, and let go of only what they held themselves ----------
  let held = {};
  function hold(now) { for (const k in held) if (!now[k]) keys[k] = false; for (const k in now) if (now[k]) keys[k] = now[k]; held = {}; for (const k in now) if (now[k]) held[k] = 1; }
  const release = () => hold({});
  function lean(x, y) { // a stick as keys, from 0 to 1. In a car the pedals do up and down
    const out = {left: Math.max(0, -x), right: Math.max(0, x)}; return afoot() ? {...out, up: Math.max(0, -y), down: Math.max(0, y)} : out;
  }
  const tug = (x, y) => !afoot() && y > Math.abs(x) * .8 ? y : 0; // pulling back on the stick while you ride. wheelie.js
  const dead = (x, y, edge) => { const d = Math.hypot(x, y); if (d < edge) return [0, 0]; const m = Math.min(1, (d - edge) / (1 - edge)) / d; return [x * m, y * m]; };

  // ---------- Controller ----------
  const B = {A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15};
  let was = [], pointer = null, turbo = 0, going = '', seen = false, reeling = false, hopped = false, bagAt = 0, viewAt = 0, armed = false;
  const pads = () => { try { return [...(navigator.getGamepads?.() || [])].filter(p => p?.connected); } catch { return []; } }, find = () => { const all = pads(); return all.find(p => p.mapping === 'standard') || all[0] || null; };
  const press = code => dispatchEvent(new KeyboardEvent('keydown', {code, cancelable: true})), lift = code => dispatchEvent(new KeyboardEvent('keyup', {code}));
  const chatting = () => !$('chat').hidden, layer = () => !$('no3d').hidden ? $('no3d') : !$('finale').hidden ? $('finale') : $('era') && !$('era').hidden ? $('era') : title?.shown() ? $('title') : !$('talk').hidden ? $('talk') : !$('menu').hidden ? $('menu') : null;
  function walk(box, dir) { // move the highlight to the nearest button that way
    const all = [...box.querySelectorAll('button,input')].filter(b => !b.disabled && b.offsetParent), at = document.activeElement; if (!all.length) return; if (!all.includes(at)) return all[0].focus();
    if (at.type === 'range' && box === $('phone') && (dir === 'left' || dir === 'right')) { at.value = +at.value + (dir === 'left' ? -1 : 1) * Math.max(1, Math.round(at.max / 20)); return at.dispatchEvent(new Event('input', {bubbles: true})); }
    const a = at.getBoundingClientRect(), flat = dir === 'left' || dir === 'right', sign = dir === 'left' || dir === 'up' ? -1 : 1; let best = null, far = 1e9;
    for (const b of all) { if (b === at) continue; const r = b.getBoundingClientRect(), ahead = sign * (flat ? r.x + r.width / 2 - a.x - a.width / 2 : r.y + r.height / 2 - a.y - a.height / 2); if (ahead < 4) continue; const apart = flat ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right); if (flat && apart > 0) continue; if (ahead + apart * 3 < far) { far = ahead + apart * 3; best = b; } }
    (best || (flat ? null : all[(all.indexOf(at) + sign + all.length) % all.length]))?.focus();
  }
  let clicked = -9e3, picked = -9e3; addEventListener('click', e => { if (!e.isTrusted) return; if (performance.now() - picked < 500) { e.preventDefault(); e.stopImmediatePropagation(); } else { clicked = performance.now(); clearTimeout(waiting); } }, true); let waiting = 0; // the Xbox browser turns A into a click of its own cursor as well
  function pick(box) { if (performance.now() - clicked < 500) return; picked = performance.now(); const all = [...box.querySelectorAll('button,input')].filter(b => !b.disabled && b.offsetParent), at = document.activeElement; if (!all.includes(at)) return all.length === 1 ? all[0].click() : all[0]?.focus(); if (at.tagName === 'INPUT') return walk(box, 'down'); at.click(); }
  function items() { const n = pack.bar().length, on = [...$('hotbar').querySelectorAll('.slot')].findIndex(s => s.classList.contains('on')); if (n) press('Digit' + (on + 1 < n ? on + 2 : on + 1)); else press('KeyI'); }
  let eager = true; // a trigger you were already holding when the map opened does nothing until you let go of it
  function aim(x, y, dt, tap, rx, ry, pull) { // on the big map the left stick moves a pointer, the right stick moves the map and the triggers zoom
    const r = $('map').getBoundingClientRect(), dot = $('cross'); pointer ||= {x: r.x + r.width / 2, y: r.y + r.height / 2}; const px = pointer.x + x * dt * r.width * .7, py = pointer.y + y * dt * r.width * .7; pointer.x = clamp(px, r.x + 8, r.right - 8); pointer.y = clamp(py, r.y + 8, r.bottom - 8);
    const slideX = rx * dt * .9 + (px - pointer.x) / r.width, slideY = ry * dt * .9 + (py - pointer.y) / r.height; if (slideX || slideY) atlas.pan(slideX, slideY); /* pushing the pointer against the edge moves the map too */ if (pull) atlas.zoom(Math.exp(pull * dt * 1.8), atlas.spotAt({clientX: pointer.x, clientY: pointer.y}));
    dot.hidden = false; dot.style.transform = `translate(${pointer.x}px,${pointer.y}px)`; const at = {clientX: pointer.x, clientY: pointer.y, detail: 1, pointerType: 'mouse'}; if (tap) atlas.click(at); else if (x || y || slideX || slideY || pull) $('map').dispatchEvent(new PointerEvent('pointermove', at));
  }
  function readPad(p, now, dt) {
    const v = i => p.buttons[i]?.value || (p.buttons[i]?.pressed ? 1 : 0), down = i => v(i) > .35, hit = i => down(i) && was[i] === false, [x, y] = dead(p.axes[0] || 0, p.axes[1] || 0, .18), [rx, ry] = p.mapping === 'standard' ? dead(p.axes[2] || 0, p.axes[3] || 0, .18) : [0, 0], fresh = p.buttons.some((b, i) => hit(i)); if (!down(B.LT)) sights?.hold('pad', false); if (armed && !down(B.LB)) { armed = false; lift('KeyC'); } if (fresh || x || y || rx || ry) { seen = true; body.classList.add('padnav'); } if (fresh) startAudio();
    const box = layer(), big = atlas?.isBig(), menuing = box || phone?.shown(), playing = mode === 'pad' && !box && !chatting(); let way = down(B.UP) ? 'up' : down(B.DOWN) ? 'down' : down(B.LEFT) ? 'left' : down(B.RIGHT) ? 'right' : '';
    if (!way && box && Math.hypot(x, y) > .5) way = Math.abs(x) > Math.abs(y) ? x < 0 ? 'left' : 'right' : y < 0 ? 'up' : 'down'; let step = ''; if (way !== going) { going = way; step = way; turbo = now + 380; } else if (way && now > turbo) { step = way; turbo = now + 130; }
    if (!big || box) { pointer = null; $('cross').hidden = true; eager = true; } else if (v(B.RT) < .1 && v(B.LT) < .1) eager = false;
    if (menuing || big) viewAt = 0;
    if (studio?.active()) { studio.pad(down, v); return release(); } // the buttons are the pads you play a solo on
    if (menuing) {
      const at = box || $('phone'); if (step) { if (guiding() && going === 'down') { if (hit(B.DOWN)) closeMenu(); } else walk(at, step); }
      if (!XBOX && hit(B.A)) pick(at); if (XBOX && was[B.A] && !down(B.A)) { clearTimeout(waiting); waiting = setTimeout(() => { if (at === (layer() || $('phone'))) pick(at); }, 140); } if (hit(B.B)) { if (document.activeElement?.tagName === 'INPUT') document.activeElement.blur(); press('Escape'); } if (box === $('menu') && hit(B.MENU)) { closeMenu(); if (!$('menu').hidden) closeMenu(); }
      if (box) return release();
    } else if (chatting()) { if (hit(B.B)) $('chatbox').blur(); return release(); }
    if (!playing) return release();
    if (big && !menuing) { const squeeze = i => v(i) > .1 ? v(i) : 0; aim(x, y, dt, hit(B.A), rx, ry, eager ? 0 : squeeze(B.RT) - squeeze(B.LT)); if (hit(B.B) || hit(B.VIEW)) bigMap(); return release(); }
    if (wheel?.open()) { // the right stick points at a gun, and letting go of LB takes it. You can keep walking
      wheel.point(rx, ry, .5); if (step === 'left' || step === 'right') wheel.step(step === 'right' ? 1 : -1); if (hit(B.B)) wheel.close();
      const go = lean(x, y); if (!afoot()) { go.up = v(B.RT); go.down = v(B.LT); go.wheelie = tug(x, y); } return hold(go);
    }
    if (gigs?.on() && !menuing) { gigs.pad(hit, down); return hold(lean(x, y)); } // you are on stage: shows.js
    if (quarterback?.on() && !menuing) { if (hit(B.MENU)) { release(); return settings.show(); } if (hit(B.DOWN)) return guide(); quarterback.pad(hit, down, rx); return hold(layer() ? {} : {...lean(x, y), boost: down(B.RT)}); } // you have the ball: quarterback.js
    if (hoops?.on() && !menuing) { if (hit(B.MENU)) { release(); return settings.show(); } if (hit(B.DOWN)) return guide(); hoops.pad(hit, down, rx, ry); return hold(layer() ? {} : {...lean(x, y), boost: down(B.RT)}); } // you are in a basketball game: hoops.js
    if ((rx || ry) && !campus?.busy() && !boss?.busy() && !cozy?.busy()) { // the right stick looks around, slowly at first and faster the further you push it
      const quick = Math.hypot(rx, ry); if (sights?.on()) sights.turn(rx * quick * 2.8 * dt, -ry * quick * 1.7 * dt); else { gaze.yaw = angle(gaze.yaw + rx * quick * 3.2 * dt); gaze.pitch = clamp(gaze.pitch + ry * quick * 1.8 * dt, -.55, .8); gaze.idle = 0; }
    }
    if (!menuing) {
      if (hit(B.A) && now - clicked > 500) { press('KeyE'); reeling = true; } if (hit(B.B) && afoot()) { if (cozy?.alt()) press('KeyX'); else hopped = true; } if (hit(B.UP)) press('KeyP'); if (hit(B.DOWN)) return guide(); if (hit(B.LEFT)) bagAt = now; if (bagAt && !down(B.LEFT)) { bagAt = 0; items(); } else if (bagAt && now - bagAt > 350) { bagAt = 0; press('KeyI'); return release(); } if (hit(B.RIGHT)) press('KeyU');
    }
    if (reeling && !down(B.A)) { reeling = false; lift('KeyE'); }
    if (hit(B.Y)) press('KeyF'); if (hit(B.LB)) { armed = true; press('KeyC'); } if (hit(B.RB)) press('KeyR'); if (was[B.RB] && !down(B.RB)) lift('KeyR'); if (hit(B.VIEW)) viewAt = now; if (viewAt && !down(B.VIEW)) { viewAt = 0; press('KeyM'); } else if (viewAt && now - viewAt > 500) { viewAt = 0; press('KeyJ'); } if (hit(B.L3)) press('KeyO'); if (hit(B.R3)) press('KeyZ'); if (hit(B.MENU)) return settings.show(); if (layer()) return release();
    const now2 = lean(x, y), gas = v(B.RT), stop = v(B.LT); if (afoot()) now2.drift = gas > .35; else { now2.up = gas > .06 ? gas : 0; now2.down = stop > .06 ? stop : 0; now2.drift = down(B.B) && !menuing; now2.wheelie = tug(x, y); } now2.boost = down(B.X); if (!down(B.B)) hopped = false; now2.jump = hopped && afoot(); sights?.hold('pad', afoot() && stop > .3); hold(now2);
  }
  addEventListener('gamepadconnected', () => { if (title?.shown()) title.refresh(); else if (mode === 'pad') say('Controller connected', 'Press D-pad down for the controls list.', 4); });
  addEventListener('gamepaddisconnected', () => { release(); sights?.hold('pad', false); was = []; armed = false; bagAt = viewAt = 0; wheel?.close(); if (mode !== 'pad' || find()) return; if (title?.shown()) title.refresh(); else if ($('menu').hidden && !story?.talking()) guide('Your controller disconnected, so the game is paused. Turn it back on and press any button.'); });
  for (const type of ['pointermove', 'pointerdown']) addEventListener(type, e => { if (e.isTrusted) body.classList.remove('padnav'); }, true);

  // ---------- Phone: the thumbstick shows up wherever your thumb lands on the left side ----------
  const zone = $('stick'), base = zone.firstElementChild, knob = base.firstElementChild; let thumb = null, tilt = [0, 0];
  // The center is exactly where your thumb lands. Close to the edge of the screen the thumb has less room, so a shorter push counts as a full one
  const REACH = 52, moveStick = e => { let x = e.clientX - thumb.x, y = e.clientY - thumb.y; x /= x < 0 ? clamp(thumb.x - 6, 22, REACH) : REACH; y /= y > 0 ? clamp(thumb.floor - thumb.y - 6, 22, REACH) : REACH; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } knob.style.transform = `translate(${x * REACH}px,${y * REACH}px)`; tilt = dead(x, y, .14); };
  function dropStick() { thumb = null; tilt = [0, 0]; base.style.left = base.style.top = ''; base.classList.remove('live'); knob.style.transform = ''; }
  zone.onpointerdown = e => { if (thumb) return; const r = zone.getBoundingClientRect(); thumb = {id: e.pointerId, x: e.clientX, y: e.clientY, floor: r.bottom}; try { zone.setPointerCapture(e.pointerId); } catch {} base.classList.add('live'); base.style.left = thumb.x - r.x + 'px'; base.style.top = thumb.y - r.y + 'px'; moveStick(e); };
  zone.onpointermove = e => { if (thumb?.id === e.pointerId) moveStick(e); }; zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = e => { if (thumb?.id === e.pointerId) dropStick(); }; addEventListener('blur', dropStick);
  // Every finger belongs to the one button it landed on until it lifts, even when the buttons change under it. A touch that just misses goes to the nearest round button
  const ROUND = [...document.querySelectorAll('#bar [data-k],#race,#foot,#gun,#sit,#aim,#radio')], SLOP = 9, fingers = new Map(), showing = b => b.offsetWidth > 0 && !b.disabled;
  function nearest(t) { let best = null, gap = SLOP; for (const b of ROUND) { if (!showing(b)) continue; const r = b.getBoundingClientRect(), d = Math.hypot(t.clientX - r.x - r.width / 2, t.clientY - r.y - r.height / 2) - r.width / 2; if (d < gap) { gap = d; best = b; } } return best; }
  let reach = null; // where the finger on Draw gun landed
  const both = new Map(), PAIR = {up: 'run', run: 'up'}, pressed = b => [...fingers.values(), ...both.values()].includes(b);
  function free(b) { if (pressed(b)) return; b.classList.remove('down'); if (b.dataset.k) keys[b.dataset.k] = false; }
  function raise(id, lifted) { const b = fingers.get(id), also = both.get(id); if (!b) return; fingers.delete(id); if (b === $('gun')) lifted ? wheel?.up() : wheel?.close(); if (b === $('radio')) lifted ? radioKey.up() : radioKey.drop(); both.delete(id); free(b); if (also) free(also); }
  // One thumb for Gas and Boost: slide from one onto the other and both stay on. Slide back to the first for that one alone, or lift to let go of both
  function slide(t) {
    if (reach?.id === t.identifier) wheel?.point(t.clientX - reach.x, t.clientY - reach.y, 26); // sliding off Draw gun points at a gun on the wheel
    const b = fingers.get(t.identifier), other = b && !me.foot && PAIR[b.id] && $(PAIR[b.id]); if (!other || !showing(other)) return; const over = nearest(t);
    if (over === other && !both.has(t.identifier)) { both.set(t.identifier, other); other.classList.add('down'); keys[other.dataset.k] = true; } else if (over === b && both.has(t.identifier)) { both.delete(t.identifier); free(other); }
  }
  const letGo = () => { for (const id of [...fingers.keys()]) raise(id); };
  // Drag anywhere that is not a button to look around, use the right stick of a controller, or hold the right mouse button. With a keyboard it swings back behind the car once you drive on
  const gaze = {yaw: 0, pitch: 0, id: null, x: 0, y: 0, far: 0, at: 0, idle: 9}, occupied = () => campus?.busy() || boss?.busy() || cozy?.busy() || me.fishing;
  const center = () => { gaze.yaw = gaze.pitch = 0; };
  function look(e) { // true when this finger is for the camera, and not for shooting or a sport
    if (mode !== 'touch' || e.pointerType !== 'touch') return false; if (nearest(e)) return true; if (!in3d() || layer() || occupied()) return false; if (gaze.id !== null) return true;
    Object.assign(gaze, {id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now()}); try { cv.setPointerCapture(e.pointerId); } catch {} return true;
  }
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== gaze.id) return; const dx = e.clientX - gaze.x, dy = e.clientY - gaze.y; gaze.far += Math.hypot(dx, dy); gaze.x = e.clientX; gaze.y = e.clientY; if (gaze.far < 8) return;
    if (sights?.on()) return sights.turn(dx * .006, -dy * .004); gaze.yaw = angle(gaze.yaw + dx * .0075); gaze.pitch = clamp(gaze.pitch + dy * .005, -.55, .8);
  });
  let trigger = 0; const lookAway = e => { if (e.pointerId !== gaze.id) return; const tap = e.type === 'pointerup' && gaze.far < 8 && performance.now() - gaze.at < 300; gaze.id = null; gaze.idle = 0; if (tap && me.foot && me.gun) { mouse.x = e.clientX; mouse.y = e.clientY; trigger = 3; } }; // a quick tap still shoots there
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(type, lookAway);
  function swing(dt) { // every frame of the 3D camera: how far you turn toward where you look
    if (gaze.id === null) gaze.idle += dt; if (!gaze.yaw && !gaze.pitch) return 0; if (sights?.on()) { const d = gaze.yaw; gaze.yaw = 0; gaze.pitch *= Math.exp(-13 * dt); me.a += d; return d; } // you aim where you were already looking
    if (afoot()) return 0; if (gaze.idle > 1 && gaze.id === null && Math.hypot(me.vx, me.vy) > 40) { const k = Math.exp(-3 * dt); gaze.yaw *= k; gaze.pitch *= k; if (Math.abs(gaze.yaw) + Math.abs(gaze.pitch) < .002) center(); } return 0;
  }
  addEventListener('mousedown', e => { if (e.button === 2 && e.target === cv && mode === 'keyboard' && in3d() && !layer() && !occupied() && !sights?.able()) peek = true; }); // with your gun drawn the right button aims instead. sights.js
  addEventListener('mouseup', e => { if (e.button === 2) peek = false; }); addEventListener('blur', () => { peek = false; });
  addEventListener('mousemove', e => { if (!peek) return; if (!(e.buttons & 2) || layer() || sights?.on()) { peek = false; return; } gaze.yaw = angle(gaze.yaw + e.movementX * .005); gaze.pitch = clamp(gaze.pitch + e.movementY * .0035, -.55, .8); gaze.idle = 0; });
  // On a phone only a finger drag turns the camera, and on a controller only the right stick. The other stick drives, and on foot it walks you up, down, left or right as you see it on the screen.
  // The keyboard walks the same way, but has no stick to look around with, so there the camera comes around slowly while you walk sideways
  let facing = 0, spot = null, peek = false; const still = () => (mode === 'touch' || mode === 'pad' || afoot()) && !sights?.on() && !occupied(); let wasStill = false;
  const DRIFT = 1.3, trail = dt => { if (mode === 'touch' || mode === 'pad' || !afoot() || peek) return 0; const x = (+keys.right || 0) - (+keys.left || 0), y = (+keys.down || 0) - (+keys.up || 0); return x ? x / Math.hypot(x, y) * DRIFT * dt : 0; };
  function follow(look, rate, dt) { // every frame of the 3D camera: the way it points now
    const moved = spot && dist(spot, me) > 150; spot = {x: me.x, y: me.y}; // put somewhere new, such as the start of a race: begin behind you
    if (still()) { if (moved) { look = me.a; center(); } facing = angle(look + gaze.yaw + trail(dt)); gaze.yaw = 0; wasStill = true; return facing; }
    if (wasStill) { wasStill = false; if (sights?.on()) me.a = look; } return facing = look + angle(me.a - look) * (1 - Math.exp(-rate * dt)) + swing(dt); // you aim where you were looking
  }
  const ahead = () => still() ? facing : me.a; // the way that pushing the stick up, or pressing W, walks you
  let scale = 1; // the camera angle: how much closer or further away than usual. It glides from one to the next
  function zoom(dt) { const to = [.66, 1, 1.55][settings?.angle() ?? 1]; scale += (to - scale) * (1 - Math.exp(-6 * (dt || .016))); if (Math.abs(to - scale) < .002) scale = to; return scale; }
  function orbit(back, up) { // [turn, distance behind, height, how much higher to look] for a camera that is normally this far back and up
    if (!gaze.pitch) return [gaze.yaw, back, up, 0]; const r = Math.hypot(back, up), rest = Math.atan2(up, back), a = clamp(rest + gaze.pitch, .06, 1.25); return [gaze.yaw, r * Math.cos(a), r * Math.sin(a), Math.max(0, -gaze.pitch) * 130];
  }
  document.addEventListener('touchstart', e => {
    if (mode !== 'touch') return; const on = e.target, small = on.closest?.('.slot,.use,#ring,#sack,#gear,#angle,#online button,#map:not(.big)'); if (small) { e.preventDefault(); startAudio(); if (!small.disabled) small.click(); return; }
    if (layer() || (on !== cv && !on.closest?.('#bar'))) return; e.preventDefault();
    for (const t of e.changedTouches) { if (t.target !== on) continue; const b = nearest(t); if (!b) continue; mouse.down = false; startAudio(); fingers.set(t.identifier, b); b.classList.add('down'); if (b.dataset.k) keys[b.dataset.k] = true; else if (b === $('gun')) { reach = {id: t.identifier, x: t.clientX, y: t.clientY}; wheel?.down('button'); } else if (b === $('radio')) radioKey.down(); else b.click(); }
  }, {passive: false});
  for (const type of ['touchend', 'touchcancel']) document.addEventListener(type, e => { for (const t of e.changedTouches) raise(t.identifier, type === 'touchend'); if (!e.touches.length) { letGo(); gaze.id = null; if (thumb) dropStick(); } }, true);
  // Nothing may zoom or slide the page while you play, because then the buttons are drawn in one place and pressed in another
  document.addEventListener('touchmove', e => { if (mode === 'touch') for (const t of e.changedTouches) slide(t); if (mode === 'touch' && e.cancelable && !e.target.closest?.('#menu,#phone,#talk,#title,#finale,#era')) e.preventDefault(); }, {passive: false});
  for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, e => { if (mode === 'touch') e.preventDefault(); }, {passive: false});
  const settle = () => { if (mode === 'touch' && document.activeElement?.tagName !== 'INPUT' && (scrollX || scrollY || root.scrollTop || body.scrollTop)) { scrollTo(0, 0); root.scrollTop = body.scrollTop = 0; } };
  for (const type of ['scroll', 'resize', 'pageshow', 'focusout', 'orientationchange']) addEventListener(type, () => { settle(); setTimeout(settle, 350); }); for (const type of ['scroll', 'resize']) window.visualViewport?.addEventListener(type, settle);
  addEventListener('orientationchange', () => { letGo(); dropStick(); }); addEventListener('blur', letGo);

  // The words inside the round buttons: short enough to fit, with the full name kept for screen readers
  const TURN = ['race', 'foot', 'gun', 'sit'].map($);
  function round() {
    const on = mode === 'touch'; if (on) $('shoot').hidden = me.foot && !me.gun && !me.fishing && !campus?.busy() && !boss?.busy() && !football?.holding() && !quarterback?.label() && !hoops?.on() && !canPunch(); else $('shoot').hidden = false; // Punch and Shoot share the spot where Gas was. It goes away where you can do neither
    $('jump').hidden = !on || !(canJump() || me.leap); $('aim').hidden = !on || !sights?.able(); $('aim').classList.toggle('lit', !!sights?.on()); $('aim').setAttribute('aria-pressed', !!sights?.on());
    for (const b of TURN) { if (!on) { b.style.fontSize = ''; b.removeAttribute('aria-label'); continue; } const full = b.textContent.trim(), text = b.id === 'race' && /^Race /.test(full) ? 'Race' : full, long = Math.max(...text.split(' ').map(w => w.length)); b.setAttribute('aria-label', full); b.textContent = text; b.style.fontSize = (long < 6 && text.length < 11 ? 17 : long < 8 && text.length < 17 ? 14 : 11.5) + 'px'; }
  }
  document.addEventListener('contextmenu', e => { if (mode === 'touch' && e.target.tagName !== 'INPUT') e.preventDefault(); });

  // ---------- Full screen, turned sideways where the phone allows it ----------
  const filled = () => !!(document.fullscreenElement || document.webkitFullscreenElement), ask = root.requestFullscreen || root.webkitRequestFullscreen, installed = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone === true;
  async function fill() {
    if (filled()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    try { if (!ask) throw 0; await ask.call(root, {navigationUI: 'hide'}); } catch { const tip = 'This browser cannot do it from a button. On an iPhone, tap Share, then Add to Home Screen, and open the game from there. Turn your phone sideways to play wide.'; if (title?.shown()) $('hint').textContent = tip; else { closeMenu(); say('Full screen', tip, 10); } return; }
    if (mode === 'touch') try { await screen.orientation.lock('landscape'); } catch {} // iPhones turn when you turn them
  }
  function screenLabel() { const on = filled(); $('fillpick').textContent = on ? 'On' : 'Off'; $('full').setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen'); $('full').hidden = installed; body.classList.toggle('filled', on); if (title?.shown()) title.refresh(); }
  for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, () => { dropStick(); screenLabel(); });
  $('full').onclick = $('fillpick').onclick = fill; $('listpick').onclick = () => guide(); $('device').onclick = () => { const all = Object.keys(NAMES); set(all[(all.indexOf(mode) + 1) % 3]); };
  $('shift').onclick = () => { closeMenu(); jobKey(); };

  if (XBOX) { const stay = () => history.pushState({play: 1}, ''); addEventListener('click', () => { if (mode === 'pad' && !history.state?.play) stay(); }); addEventListener('popstate', () => { if (mode === 'pad') stay(); }); } // B is also the browser's back button there, and must not leave the game
  let then = 0;
  function tick(now) { // every frame, before anything moves
    const dt = Math.min(.05, (now - then) / 1000); then = now; const p = find(); if (p) { readPad(p, now, dt); was = p.buttons.map(b => b.pressed || b.value > .35); } else was = [];
    if (trigger) mouse.down = --trigger > 0; if (mode === 'touch') { for (const [id, b] of fingers) if (!showing(b)) raise(id); for (const [id, b] of both) if (!showing(b) || me.foot) { both.delete(id); free(b); } if (layer() || chatting()) { letGo(); release(); } else if (thumb || Object.keys(held).length) hold(lean(...tilt)); }
  }
  return {tick, set, walk, round, look, follow, still, ahead, orbit, zoom, center, words, guide, fill, filled, mode: () => mode, last: () => XBOX ? 'pad' : last || (find() ? 'pad' : matchMedia('(pointer:coarse)').matches ? 'touch' : 'keyboard'), name: () => NAMES[mode], touch: () => mode === 'touch', pad: () => mode === 'pad', ready: () => !!find(), seen: () => seen, canFill: () => !installed,
    aims: () => !(XBOX && mode === 'pad') && !hoops?.on() && (mode !== 'touch' || !me.foot || me.gun || me.fishing || campus?.busy() || boss?.busy())}; // on a phone, a stray tap on the street does not draw your gun, and on an Xbox neither does the browser's cursor
})();

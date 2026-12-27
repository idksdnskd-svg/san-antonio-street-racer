// The main menu and the automatic saves. Every game you start keeps its own save, written every couple of seconds
title = (() => {
  const box = $('title'), ALL = 'sa-racer-saves', OLD = 'sa-racer', MOST = 8, PREFS = ['sound', 'music', 'radio', 'view3d'];
  let view = 'start', playing = false, up = true, memory = [], works = true, sure = '', html = null;
  const read = () => { if (!works) return memory; try { const l = JSON.parse(localStorage.getItem(ALL) || '[]'); return (Array.isArray(l) ? l : []).filter(s => s?.id).sort((a, b) => b.at - a.at); } catch { return memory; } };
  const write = list => { memory = list; try { localStorage.setItem(ALL, JSON.stringify(list)); works = true; } catch { works = false; } };
  const fresh = list => { for (let n = 1; ; n++) if (!list.some(s => s.label === 'Game ' + n)) return {id: Date.now().toString(36) + Math.floor(rand(1e6)).toString(36), label: 'Game ' + n}; };
  { // the single save from before this menu existed becomes the first game in the list
    let old = null; try { old = JSON.parse(localStorage.getItem(OLD)); } catch {} const list = read();
    if (old && typeof old === 'object') { write([{...old, ...fresh(list), at: Date.now()}, ...list]); if (works) try { localStorage.removeItem(OLD); } catch {} }
  }
  function keep() { if (!playing || up) return; const at = parked || me; write([{...save, x: at.x, y: at.y, a: at.a, at: Date.now()}, ...read().filter(s => s.id !== save.id)].slice(0, MOST)); }
  function load(data) { // put the whole game back to how this save left it
    if (race) endRace(); street?.fresh(); gore?.clear(); air?.reset(); campus?.reset(); boss?.stop(); cozy?.clear(); job = null; rob = null; inside = null; parked = null; bullets = []; trail = []; health = 1; raid = 0; clearHeat(); for (const p of SHOPS) delete p.empty; for (const k in keys) keys[k] = false; mouse.down = false; $('menu').hidden = true;
    save = {...FRESH(), chevy: false, ...structuredClone(data)}; if (!save.chevy) { save.chevy = true; if (!save.cars.includes(6)) save.cars.push(6); if (save.car === 0) save.car = 6; } /* games from before the C1500 get one too */ Object.assign(me, {x: save.x, y: save.y, a: save.a, vx: 0, vy: 0, boost: 1, foot: false, gun: false, swim: false, back: false, fishing: null, flooded: false, towed: false, soak: 0}); paint(me); pack?.fresh();
    if (!STATIONS[save.radio] || (STATIONS[save.radio].own && !songs.length)) save.radio = 0; if (au) { au.fx.gain.value = save.sound ? 1 : 0; au.music.gain.value = save.music ? .5 : 0; tuneRadio(save.radio); } phone?.fresh(); story?.fresh();
  }
  function play() { up = false; playing = true; box.hidden = true; document.body.classList.remove('titled'); document.activeElement?.blur?.(); then = performance.now(); hud(); }
  function open(id) { const s = read().find(s => s.id === id); if (!s) return draw(); load(s); play(); keep(); say('Welcome back', `${s.label} is loaded. It saves by itself while you play.`, 5); }
  function begin(mode = 'explore') {
    const list = read(); if (list.length >= MOST) { view = 'load'; return draw('You have 8 games saved, which is the most that fit. Delete one to start another.'); }
    const prefs = Object.fromEntries(PREFS.map(k => [k, save[k]])); load({...FRESH(), ...prefs, ...fresh(list), cash: 300, starter: true, played: 0, mode}); play(); keep(); welcome();
  }
  function show() { if (up) return; keep(); up = true; view = 'main'; for (const k in keys) keys[k] = false; mouse.down = false; phone?.close(); $('menu').hidden = true; box.hidden = false; document.body.classList.add('titled'); draw(); }
  const ago = t => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} hr ago` : new Date(t).toLocaleDateString(); };
  const time = s => { const m = Math.floor((s || 0) / 60); return m < 60 ? `${m} min played` : `${Math.floor(m / 60)} hr ${m % 60} min played`; };
  const place = s => LANDMARKS.map(l => [l.name, dist(l, s)]).sort((a, b) => a[1] - b[1])[0][0], tale = s => s.mode === 'story' ? s.story >= 10 ? s.boss ? 'Story, champion of Texas' : 'Story, one boss left' : `Story, mission ${(s.story || 0) + 1} of 10` : `Exploration, ${(s.found || []).length} of ${LANDMARKS.length} sights`;
  const DEVICES = [['keyboard', 'Keyboard', '<rect x="2" y="5" width="44" height="22" rx="4"/><path d="M8 12h2M15 12h2M22 12h2M29 12h2M36 12h4M8 17h4M17 17h2M24 17h2M31 17h2M38 17h2M14 22h20"/>'], ['pad', 'Controller', '<path d="M15 5h18c7 0 11 9 11 17 0 6-6 7-9 2l-2-3H15l-2 3c-3 5-9 4-9-2C4 14 8 5 15 5z"/><path d="M15 10v6M12 13h6M31 10h.1M31 16h.1M28 13h.1M34 13h.1"/>'], ['touch', 'Mobile', '<rect x="3" y="4" width="42" height="24" rx="5"/><circle cx="13" cy="17" r="4.5"/><path d="M33 13h.1M37 18h.1M30 20h.1"/>']];
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  function card(s) {
    const pic = el('canvas', {width: 160, height: 90}), old = g; g = pic.getContext('2d'); g.translate(80, 45); g.scale(2.2, 2.2); drawCar({...(CARS[s.car] || CARS[0]), x: 0, y: 0, a: 0}); g = old;
    const drop = el('button', {className: 'quiet', textContent: sure === s.id ? 'Delete for good' : 'Delete', onclick: () => { if (sure !== s.id) { sure = s.id; return draw(); } sure = ''; write(read().filter(q => q.id !== s.id)); if (save.id === s.id) playing = false; draw(); }}); drop.setAttribute('aria-label', `${drop.textContent}: ${s.label}`);
    const go = el('button', {textContent: 'Load', onclick: () => open(s.id)}); go.setAttribute('aria-label', 'Load ' + s.label);
    return el('div', {className: 'save'}, pic, el('div', {}, el('b', {textContent: s.label}), `$${s.cash}, ${tale(s)}, near ${place(s)}`, el('br'), `${time(s.played)}, saved ${ago(s.at)}`), el('div', {className: 'acts'}, go, drop));
  }
  function draw(note = '') {
    const list = read(), top = list[0], screen = (...kids) => { box.dataset.view = view; $('choices').replaceChildren(...kids); $('hint').textContent = note; ($('choices').querySelector(`[data-device=${controls?.last()}]`) || $('choices').querySelector('button')).focus({preventScroll: true}); }, b = (textContent, onclick, sub) => { const q = el('button', {onclick}, textContent); if (sub) q.append(el('small', {textContent: sub})); return q; }, body = $('choices'); if (view === 'load' && !list.length) view = 'main';
    if (view === 'start') return screen(b('Play Now', () => { view = 'device'; draw(); })); // first the title, then what you are playing on, then which game
    if (view === 'device') return screen(el('h2', {textContent: 'What are you playing on?'}), el('div', {id: 'devices'}, ...DEVICES.map(([id, name, art]) => { const q = el('button', {type: 'button', innerHTML: `<svg viewBox="0 0 48 32" aria-hidden="true">${art}</svg>`, onclick: () => { controls.set(id); view = 'main'; draw(); }}, name); q.dataset.device = id; return q; })));
    box.dataset.view = view;
    if (view === 'main') body.replaceChildren(...(playing ? [b('Resume', play, `${save.label}, $${save.cash}`)] : top ? [b('Continue', () => open(top.id), `${top.label}, $${top.cash}, ${tale(top)}`)] : []), b('Story', () => begin('story'), 'New game: 10 missions, 3 endings'), b('Exploration', () => begin('explore'), 'New game: no missions, just the city'), b('Multiplayer', () => { view = 'multi'; draw(); }, net.on() ? net.code() ? `You are in room ${net.code()}` : 'You are in the open city' : 'Drive, race and chat with other players'), ...(list.length ? [b('Load game', () => { view = 'load'; sure = ''; draw(); }, `${list.length} saved ${list.length > 1 ? 'games' : 'game'}`)] : []), ...(controls.touch() && controls.canFill() ? [b(controls.filled() ? 'Leave full screen' : 'Full screen', controls.fill, 'Plays sideways and fills your phone')] : []), b(`Playing on: ${controls.name()}`, () => { view = 'device'; draw(); }, 'Change your controls'));
    else if (view === 'multi') return party(body, note);
    else body.replaceChildren(el('h2', {textContent: 'Load game'}), ...list.map(card), b('Back', () => { view = 'main'; draw(); }));
    $('hint').textContent = note || (controls.pad() ? controls.ready() ? 'Your controller is ready. Press A to pick, and D-pad down in the game for the controls list. ' : 'No controller found yet. Connect it, then press any button on it. ' : '') + (works ? 'Your game saves by itself while you play. Saves stay in this browser.' : 'This browser is blocking saves, so games will be lost when you close the page.');
    (sure ? [...body.querySelectorAll('button')].find(q => q.textContent === 'Delete for good') : body.querySelector('button'))?.focus({preventScroll: true});
  }
  function party(body, note) { // the multiplayer page: your name, the open city, or a room only friends know the code to
    const field = (id, text, value, max) => { const i = el('input', {id, value, maxLength: max, autocomplete: 'off', spellcheck: false}); return [i, el('label', {}, text, i)]; }, [who, whoBox] = field('mpname', 'Your name', net.name(), 14), [code, codeBox] = field('mpcode', 'Friend\'s room code', '', 8); code.placeholder = 'For example TACO7'; code.style.textTransform = 'uppercase';
    const go = async want => { net.rename(who.value); $('hint').textContent = 'Connecting...'; for (const q of body.querySelectorAll('button')) q.disabled = true; const bad = await net.join(want); if (!up || view !== 'multi') return; if (bad) return draw(bad); enter(want); };
    const make = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; go(Array.from({length: 5}, () => A[Math.floor(rand(A.length))]).join('')); }, b = (t, onclick, sub) => { const q = el('button', {type: 'button', onclick}, t); if (sub) q.append(el('small', {textContent: sub})); return q; };
    const form = el('form', {onsubmit: e => { e.preventDefault(); const c = code.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); c.length < 3 ? $('hint').textContent = 'Type the room code your friend gave you.' : go(c); }}, whoBox, el('div', {className: 'pair'}, codeBox, el('button', {textContent: 'Join'}))); form.querySelector('.pair').style.alignItems = 'end'; codeBox.style.flex = '1'; whoBox.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); body.querySelector('#openroom').focus(); } };
    const all = b('Open city', () => go(''), window.p2p ? 'Anyone on the internet can join' : 'Everyone who can open this game'); all.id = 'openroom';
    body.replaceChildren(el('h2', {textContent: 'Multiplayer'}), form, all, b('Make a private room', make, 'You get a code to give your friends'), ...(net.on() ? [b('Leave multiplayer', () => { net.leave(); draw('You left. You are playing on your own again.'); })] : []), b('Back', () => { view = 'main'; draw(); }));
    $('hint').textContent = note || (window.p2p ? 'Players connect directly to each other, so people in your room could work out your internet address. To play only with friends, make a private room.' : 'To play together, friends need to be signed in to claude.ai and invited to this game with its Share button.'); all.focus({preventScroll: true});
  }
  function enter(want) { const top = read()[0]; if (playing) { play(); keep(); } else if (top) open(top.id); else { begin('explore'); if (!playing || up) return; } view = 'main'; say(want ? `Room ${net.code()}` : 'Open city', want ? 'Give your friends this code. They type it in Multiplayer on the main menu.' : 'Other players have a green dot on the map. Pull up beside one to race. T opens the chat and O lists the players.', 9); }
  function key(e) {
    if (e.code === 'Escape') { e.preventDefault(); if (view === 'device' && !controls.mode()) view = 'start'; else if (view !== 'main' && view !== 'start') view = 'main'; else { if (view === 'main') playing ? play() : (view = 'device', draw()); return; } draw(); return; }
    const step = {ArrowDown: 1, ArrowRight: 1, KeyS: 1, ArrowUp: -1, ArrowLeft: -1, KeyW: -1}[e.code]; if (!step) return; e.preventDefault(); const all = [...$('choices').querySelectorAll('button')], i = all.indexOf(document.activeElement); all[(i + step + all.length) % all.length]?.focus();
  }
  { const last = read()[0]; if (last) load(last); } document.body.classList.add('titled'); draw(); $('tomenu').onclick = show; addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
  return {shown: () => up, key, show, keep, begin, open, list: read, refresh: () => { if (view === 'main') draw(); }, resume: () => { const top = read()[0]; if (!up) return; top ? open(top.id) : begin(); }};
})();

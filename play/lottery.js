'use strict';
// The lottery: Lone Star Millions scratch tickets, sold at every gas station, Valero, H-E-B, Walmart, Target and Dollar General.
// Change the price, the odds or the prize on the next line. A ticket you have not scratched yet is kept in save.lotto
lottery = (() => {
  const PRICE = 100, ODDS = .005, PRIZE = 10e6;
  const SPOTS = [92, 240, 388], EACH = .55, PICTURES = ['star', 'boot', 'cactus', 'chili', 'horseshoe'], money = n => '$' + n.toLocaleString('en-US');
  let store = null /* opens the store you came from */, card = null /* the ticket on the screen: {shown: its pictures, won, done, t} */, timer = 0;
  const owned = () => save.lotto || 0, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const settle = (n, what) => { save.cash += n; if (story?.on()) { story.record(n, what, n > 0 ? 'income' : 'other'); story.settleUp(); } };

  // ---------- The ticket ----------
  const ICON = {
    star: c => { c.fillStyle = '#e0a100'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 14 : 34; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); },
    boot: c => { c.fillStyle = '#8a4b22'; c.beginPath(); c.moveTo(-16, -30); c.lineTo(8, -30); c.lineTo(8, 4); c.quadraticCurveTo(30, 8, 30, 22); c.lineTo(-16, 22); c.fill(); c.fillStyle = '#3b2010'; c.fillRect(-16, 22, 14, 8); c.fillRect(4, 22, 26, 4); c.fillStyle = '#f0c987'; c.fillRect(-16, -24, 24, 5); },
    cactus: c => { c.strokeStyle = '#2f8a4a'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 14; c.beginPath(); c.moveTo(0, 30); c.lineTo(0, -26); c.stroke(); c.lineWidth = 9; c.beginPath(); c.moveTo(0, 12); c.lineTo(-22, 12); c.lineTo(-22, -8); c.moveTo(0, 2); c.lineTo(22, 2); c.lineTo(22, -18); c.stroke(); },
    chili: c => { c.fillStyle = '#d3222a'; c.beginPath(); c.moveTo(-20, -18); c.quadraticCurveTo(4, -32, 12, -8); c.quadraticCurveTo(18, 14, 32, 26); c.quadraticCurveTo(-8, 30, -20, -18); c.fill(); c.strokeStyle = '#2f8a4a'; c.lineCap = 'round'; c.lineWidth = 6; c.beginPath(); c.moveTo(-12, -20); c.lineTo(-20, -32); c.stroke(); },
    horseshoe: c => { c.strokeStyle = '#5d6b7a'; c.lineCap = 'butt'; c.lineWidth = 13; c.beginPath(); c.arc(0, -2, 22, Math.PI * .75, Math.PI * 2.25); c.stroke(); c.fillStyle = '#5d6b7a'; c.fillRect(-25, 12, 17, 9); c.fillRect(8, 12, 17, 9); }
  };
  function paintTicket(c, q) {
    c.clearRect(0, 0, 480, 270); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#14407c'; c.beginPath(); c.roundRect(2, 2, 476, 266, 16); c.fill(); c.fillStyle = '#b3202a'; c.fillRect(2, 72, 476, 8); c.fillStyle = '#fff'; c.fillRect(2, 80, 476, 4);
    c.fillStyle = '#ffd23f'; c.font = '400 38px "Lilita One",sans-serif'; c.fillText('LONE STAR MILLIONS', 240, 39);
    SPOTS.forEach((x, i) => {
      const k = clamp(q.t / EACH - i, 0, 1); c.save(); c.translate(x, 150); c.beginPath(); c.arc(0, 0, 54, 0, TAU); c.fillStyle = '#fff8e6'; c.fill(); c.clip();
      if (q.shown) ICON[q.shown[i]](c);
      if (k < 1) { c.beginPath(); c.rect(-60, -60 + k * 120, 120, 120); c.fillStyle = '#aeb4bd'; c.fill(); c.strokeStyle = '#c9ced6'; c.lineWidth = 5; for (let y = -60; y < 60; y += 14) if (y > -60 + k * 120) { c.beginPath(); c.moveTo(-60, y + 8); c.lineTo(60, y - 4); c.stroke(); } }
      c.restore(); c.strokeStyle = q.done && q.won ? '#ffd23f' : '#0d2c57'; c.lineWidth = 5; c.beginPath(); c.arc(x, 150, 54, 0, TAU); c.stroke();
    });
    c.fillStyle = '#fff'; c.font = '700 21px sans-serif'; c.fillText(q.done ? q.won ? `WINNER! ${money(PRIZE)}` : 'Not a winner' : `Match 3 to win ${money(PRIZE)}`, 240, 238);
  }

  // ---------- Buying one and scratching it ----------
  function pictures(won) { if (won) return ['star', 'star', 'star']; const all = SPOTS.map(() => pick(PICTURES)); if (all.every(p => p === all[0])) all[2] = PICTURES[(PICTURES.indexOf(all[0]) + 1) % PICTURES.length]; return all; }
  const el = (tag, more, ...kids) => { const e = Object.assign(document.createElement(tag), more); e.append(...kids); return e; }, showing = () => !$('menu').hidden && !!$('ticket');
  function buy() { if (save.cash < PRICE) return; settle(-PRICE, 'Lottery ticket'); save.lotto = owned() + 1; card = {t: 0}; chime([660, 880]); show(); }
  function scratch() {
    if (timer || owned() < 1) return; const mine = save, won = Math.random() < ODDS, q = card = {t: 0, won, shown: pictures(won)}, from = performance.now(), quick = still(); let spot = 0; show();
    timer = setInterval(() => { // the ticket is only used up once it is all scratched, so closing the page halfway never loses it
      if (save !== mine) { clearInterval(timer); timer = 0; card = null; return; }
      q.t = quick ? 9 : (performance.now() - from) / 1000; const now = Math.min(3, Math.floor(q.t / EACH)); if (now > spot) { spot = now; if (now < 3) chime([520 + now * 90], .05); }
      if (now < 3) { if (showing()) paintTicket($('ticket').getContext('2d'), q); return; }
      clearInterval(timer); timer = 0; q.done = true; save.lotto = owned() - 1; if (won) { settle(PRIZE, 'Lottery jackpot'); chime([523, 659, 784, 1047, 1319, 1568]); } else chime([330, 262]);
      if (showing()) show(); if (won || !showing()) say(won ? `You won ${money(PRIZE)}!` : 'Not a winner', won ? 'You hit the Lone Star Millions jackpot.' : 'Better luck on the next ticket.', won ? 10 : 3);
    }, 33);
  }
  function show() {
    const q = card ||= {t: 0}, busy = !!timer || !!q.shown && !q.done, go = q.done ? owned() ? ['Scratch the next one', scratch] : [`Buy another ${money(PRICE)}`, buy, save.cash < PRICE] : [busy ? 'Scratching...' : 'Scratch it', scratch, busy];
    openMenu(q.done && q.won ? 'JACKPOT!' : 'Lone Star Millions', q.done ? q.won ? `You won ${money(PRIZE)}! You now have ${money(save.cash)}.` : `No match this time. You have ${money(save.cash)}.` : `Match all three pictures to win ${money(PRIZE)}. 1 ticket in ${Math.round(1 / ODDS)} wins.`, []);
    const c = el('canvas', {id: 'ticket', width: 480, height: 270}); c.setAttribute('role', 'img'); c.setAttribute('aria-label', q.done ? q.won ? 'Three stars. A winning ticket' : `${q.shown.join(', ')}. Not a winner` : 'A scratch ticket'); if (!busy && !q.done) c.onclick = scratch; paintTicket(c.getContext('2d'), q);
    const b = el('button', {textContent: go[0], disabled: !!go[2], onclick: go[1]}), back = el('button', {className: 'quiet', textContent: 'Back to the store', disabled: busy, onclick: () => { card = null; store?.(); }});
    $('rows').className = 'lotto'; $('rows').replaceChildren(c, el('div', {}, b, back)); (b.disabled ? back.disabled ? $('close') : back : b).focus({preventScroll: true});
  }

  // ---------- The line in a store's menu. again opens that store's menu ----------
  function row(again) {
    const kid = !!story?.minor(), n = owned();
    return {pic: () => { R('#14407c', -21, -14, 42, 28); R('#b3202a', -21, -6, 42, 2); R('#ffd23f', -16, -11, 32, 3); for (const x of [-12, 0, 12]) C('#c9ced6', x, 4, 5); }, name: 'Lottery ticket', info: `Lone Star Millions. 1 in ${Math.round(1 / ODDS)} wins ${money(PRIZE)}${n ? `. You have ${n} to scratch` : ''}`,
      button: kid ? '18 and over' : n ? 'Scratch it' : `Buy ${money(PRICE)}`, off: kid || !n && save.cash < PRICE, run: () => { store = again; queueMicrotask(() => { if (timer) return show(); card = null; if (owned()) show(); else buy(); }); }}; // a store draws its menu again after every row, so the ticket waits for that
  }
  return {row, PRICE, ODDS, PRIZE};
})();

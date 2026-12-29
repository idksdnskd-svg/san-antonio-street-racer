'use strict';
// The game's one clock and calendar. The hour is save.time (0 to 24) and a game hour takes 25 real seconds, so a day is ten minutes.
// Free roam and multiplayer count their days in save.day. Story mode keeps its own in save.life.day. Both start on Monday, August 3, 2026.
// Anything that happens at a certain time should ask here: almanac.now() is every hour since the first midnight, so a show at almanac.now() + 5 is five hours away however you get there
almanac = (() => {
  const HOUR = 25, EPOCH = Date.UTC(2026, 7, 3), WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const living = () => save.mode === 'life' && !!save.life, company = () => !living() && !!net?.on() && net.all().length > 0;

  // ---------- Now. shift: with friends you see the room's date. It is only how many days theirs is from yours, so your own calendar is waiting when you leave ----------
  let shift = 0; const own = () => living() ? save.life.day : (save.day ??= Math.floor((save.played || 0) / HOUR / 24)); // games from before there was a date start as far in as they have been played
  const extra = () => living() || !net?.on() ? 0 : shift, now = () => own() * 24 + save.time, today = () => own() + extra(), shown = () => now() + extra() * 24;
  function set(at) { const d = Math.floor(at / 24); save.time = at - d * 24; if (!living()) save.day = d; } // the story notices a new day by itself, in life.js

  // ---------- Words. A day is a day number the way you see it, and at is hours the way now() counts them ----------
  const dayOf = (year, month, date) => Math.round((Date.UTC(year, month - 1, date) - EPOCH) / 864e5), date = (day = today()) => { const d = new Date(EPOCH + day * 864e5); return {y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay()}; };
  const short = (day = today()) => { const d = date(day); return `${WEEK[d.w]}, ${MONTHS[d.m].slice(0, 3)} ${d.d}`; }, long = (day = today()) => { const d = date(day); return `${DAYS[d.w]}, ${MONTHS[d.m]} ${d.d}`; };
  const parts = h => { const m = Math.floor((h % 24 + 24) % 24 * 60 / 5 + 1e-6) * 5 % 1440; return [Math.floor(m / 60), m % 60]; }, digits = (h = save.time) => { const [a, b] = parts(h); return `${a % 12 || 12}:${String(b).padStart(2, '0')}`; }, clockAt = (h = save.time) => `${digits(h)} ${parts(h)[0] < 12 ? 'AM' : 'PM'}`; // it moves in steps of five minutes, about every two seconds
  function when(at) { // 'tonight at 8 PM', 'tomorrow at 3 PM', 'Sat, Aug 8 at 10 AM'
    at = Math.round(at * 12) / 12; const day = Math.floor(at / 24 + 1e-6), h = at - day * 24, n = day - own(), time = clockAt(h).replace(':00', ''); return `${n === 0 ? h >= 17 ? 'tonight' : 'today' : n === 1 ? 'tomorrow' : short(day + extra())} at ${time}`;
  }
  const next = (h, from = now(), days) => { let at = Math.floor(from / 24) * 24 + h; for (let i = 0; i < 8 && (at <= from || days && !days.includes(date(Math.floor(at / 24) + extra()).w)); i++) at += 24; return at; }; // the next time it is h o'clock, on one of these days of the week if you give any

  // ---------- What is coming up. Other files push functions here that give a list of {at, words, mine: you have to be there, c: a color} ----------
  const plans = [], upcoming = () => plans.flatMap(f => f() || []).filter(p => p.at > now() - .01).sort((a, b) => a.at - b.at), due = () => upcoming().find(p => p.mine);

  // ---------- Time goes by ----------
  function pass(hours) { // a nap, a night of sleep or a flight. Gives back how many hours really went by: friends share your clock, so with them here nobody can move it
    if (company() || !(hours > 0)) return 0; set(now() + hours); save.slept = (save.slept || 0) + hours; return hours;
  }
  function rest(hours) { const p = due(), room = p ? p.at - 1 - now() : Infinity; const from = now(), h = pass(Math.max(0, Math.min(hours, room))); return {hours: h, day: Math.floor((from + h) / 24 + 1e-6) + extra(), up: room < hours ? p : null, shared: company()}; } // sleeping never makes you miss a plan: you get up an hour before
  function jump(at) { if (company() || living() || at <= now() || due()?.at < at) return false; set(at); return true; } // straight to a game on another day, unless you have plans before that. The people you date do not count these days
  const lived = () => (save.played || 0) + (save.slept || 0) * HOUR; // seconds of your life so far, with the nights. Nothing in here happens while the game is closed
  function tick(dt, real) { // real: seconds since the last frame, however long ago that was. In multiplayer the clock never stops, not even in a menu
    set(now() + (company() ? real : !living() && net?.on() ? Math.min(real, .5) : dt) / HOUR);
  }

  // ---------- One clock for everybody in the room: whoever has been there the longest has the right time ----------
  function follow(at) { // at: the hours that they see, counted like shown()
    const off = at - shown(); if (Math.abs(off) < .1) return; const days = Math.round(off / 24); shift += days; set(now() + off - days * 24);
  }

  // ---------- The Clock app on the phone ----------
  const hands = () => { const t = save.time, hand = (turn, len, w, c) => `<line x1="50" y1="50" x2="50" y2="${50 - len}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" transform="rotate(${turn.toFixed(1)} 50 50)"/>`, m = parts(t); return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="#fff" stroke="#15161a" stroke-width="4"/>${Array.from({length: 12}, (_, i) => `<line x1="50" y1="8" x2="50" y2="${i % 3 ? 12 : 16}" stroke="#15161a" stroke-width="${i % 3 ? 2 : 3.5}" transform="rotate(${i * 30} 50 50)"/>`).join('')}${hand((m[0] % 12 + m[1] / 60) * 30, 23, 6, '#15161a')}${hand(m[1] * 6, 35, 4, '#1c63d6')}<circle cx="50" cy="50" r="4" fill="#15161a"/></svg>`; };
  const big = w => w[0].toUpperCase() + w.slice(1), face = () => `<div class="card now">${hands()}<div><div class="big">${clockAt()}</div>${long()}, ${date().y}</div></div>`, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  function month(marks) { // marks: day numbers with something on them
    const day = today(), d = date(), first = day - d.d + 1, days = new Date(Date.UTC(d.y, d.m + 1, 0)).getUTCDate(); return `<div class="card"><b>${MONTHS[d.m]} ${d.y}</b><div class="month">${'SMTWTFS'.split('').map(w => `<b>${w}</b>`).join('')}${'<i></i>'.repeat(date(first).w)}${Array.from({length: days}, (_, i) => { const hit = marks.get(first + i); return `<i class="${first + i === day ? 'today' : first + i < day ? 'past' : ''}"${hit ? ` style="--dot:${hit}"` : ''}>${i + 1}</i>`; }).join('')}</div></div>`;
  }
  const stuck = () => company() ? 'Friends share this clock, so it only moves by itself while they are here.' : race || job || torta?.current() || campus?.busy() || boss?.busy() || football?.game() || gigs?.on() || air?.busy() || rob ? 'Finish what you are doing first.' : stars() ? 'Lose the police first.' : '';
  function wait(at) { if (stuck() || at <= now()) return; const p = due(); if (p && p.at < at) at = Math.max(now(), p.at - .5); pass(at - now()); phone?.close(); say(clockAt(), `${long()}${p && p.at - now() < .6 ? `. ${p.words} is ${when(p.at)}` : ''}`, 5); title?.keep(); }
  function page({btn}) {
    const list = upcoming(), marks = new Map(); for (const p of list) { const d = Math.floor(p.at / 24) + extra(); if (!marks.has(d)) marks.set(d, p.c || '#1c63d6'); } const no = stuck(), skip = (words, h) => btn(words, () => wait(next(h)), !!no, 'quiet'), mine = list.find(p => p.mine && p.at - now() > .75);
    return `<h3>Clock</h3><div class="body">${face()}<div class="card"><b>Coming up</b>${list.slice(0, 8).map(p => `<div class="soon"><b>${esc(p.words)}</b><span>${big(when(p.at))}</span></div>`).join('') || 'Nothing planned. Shows, dates and pro games you have coming up are listed here.'}</div><div class="card"><b>Skip ahead</b>${no || 'Find something to do until then.'}<div class="acts">${mine ? btn('Half an hour before my plans', () => wait(mine.at - .5), !!no) : ''}${skip('8 AM', 8)}${skip('Noon', 12)}${skip('8 PM', 20)}</div></div>${month(marks)}</div>`;
  }
  return {HOUR, WEEK, MONTHS, EPOCH, now, today, shown, date, dayOf, short, long, digits, clock: clockAt, when, next, plans, upcoming, pass, rest, jump, wait, lived, tick, follow, company, page, face, fresh: () => { shift = 0; }};
})();

'use strict';
// The Bank app on the phone: a slider for how much to put in or take out. Money in the bank is safe when you go down or get arrested.
// In free roam and multiplayer the balance is save.bank. Story mode keeps its own in save.life.bank, and life/phone.js puts the same slider on its Bank page
bank = (() => {
  const box = $('phone'), money = n => '$' + Math.round(n).toLocaleString('en-US'), book = () => story?.on() ? save.life : save, pocket = () => Math.max(0, Math.floor(save.cash)), balance = () => Math.max(0, Math.floor(book().bank || 0));
  let way = 'in', want = null /* the amount you picked, or null before you touch the slider */, held = false;
  const most = () => way === 'in' ? pocket() : balance(), amount = () => Math.min(want ?? Math.ceil(most() / 2), most()), steps = () => clamp(most(), 1, 100);
  function at(k) { // the amount at a point on the slider, in round numbers. The far end is always every last dollar
    const all = most(), n = steps(); if (k >= n) return all; const unit = 10 ** Math.max(0, Math.floor(Math.log10(all / n))); return Math.round(all * k / n / unit) * unit;
  }
  function move() {
    const n = amount(), into = way === 'in'; if (n < 1) return; save.cash += into ? -n : n; book().bank = (book().bank || 0) + (into ? n : -n); if (story?.on()) story.settleUp(); want = null;
    chime(into ? [659, 880, 1047] : [880, 659]); say(into ? `${money(n)} is in the bank` : `You took out ${money(n)}`, `You have ${money(balance())} in the bank and ${money(pocket())} on you.`, 4);
  }
  function slider({btn, draw}) { // the part that story mode shares
    const all = most(), n = amount(), pick = (to, name) => btn(name, () => { way = to; want = null; draw(); }, false, way === to ? '' : 'quiet'), set = (name, v) => btn(name, () => { want = v; draw(); }, all < 1, 'quiet');
    return `<div class="acts even">${pick('in', 'Deposit')}${pick('out', 'Withdraw')}</div><div class="big sum" id="banksum">${money(n)}</div><input id="bankslide" type="range" min="0" max="${steps()}" value="${all ? Math.round(n / all * steps()) : 0}" aria-label="${way === 'in' ? 'How much to deposit' : 'How much to withdraw'}" aria-valuetext="${money(n)}"${all ? '' : ' disabled'}><div class="ends"><span>$0</span><span>${way === 'in' ? 'All you carry' : 'All of it'}: ${money(all)}</span></div>
      <div class="acts even">${set('Half', Math.ceil(all / 2))}${set('All', all)}</div><div class="acts even">${btn(all ? `${way === 'in' ? 'Deposit' : 'Withdraw'} <span id="bankgo">${money(n)}</span>` : way === 'in' ? 'No cash on you' : 'Nothing in the bank', () => { move(); draw(); }, n < 1, 'green')}</div>`;
  }
  const page = k => `<h3>Bank</h3><div class="body"><div class="card"><div class="big">${money(balance())}</div>In the bank<div class="ends"><span>On you</span><b>${money(pocket())}</b></div></div><div class="card">${slider(k)}</div><div class="card"><b>Safe in here</b>If you go down or get arrested, you only pay from the cash on you. Stores take cash, so take some out before you shop.</div></div>`;
  box.addEventListener('input', e => { // only the numbers change while you drag, so the slider stays under your finger
    if (e.target.id !== 'bankslide') return; want = at(+e.target.value); const words = money(want), go = $('bankgo'); $('banksum').textContent = words; e.target.setAttribute('aria-valuetext', words); if (go) { go.textContent = words; go.closest('button').disabled = want < 1; }
  });
  box.addEventListener('pointerdown', e => { held = e.target.id === 'bankslide'; });
  for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, () => { if (!held) return; held = false; $('bankslide')?.blur(); }); // so the keys drive the car again
  box.addEventListener('keydown', e => { if (e.target.id === 'bankslide' && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); phone.close(); } });
  return {page, slider, sliding: () => held && !!$('bankslide'), fresh: () => { way = 'in'; want = null; held = false; }};
})();

'use strict';
// Armadillo Gym: one in every city. Squats, deadlifts and the treadmill make you faster, and the bench and the dumbbells make you punch harder.
// Both stop at a limit, and what you gain stays in your saved game. The school weight room counts too.
// index.html places the buildings, cozy.js runs each lift, people.js moves the body, and gym3d.js draws the building and the equipment
gym = (() => {
  const FULL = 100 /* reps until there is nothing more to gain: ten sets */, FASTER = 25 /* 5 mph on top of a sprint */, HARDER = .5 /* half as much again */;
  const LEGS = new Set(['squat', 'dead', 'run']), part = mode => LEGS.has(mode) ? 'legs' : 'arms', reps = k => clamp(+save.fit?.[k] || 0, 0, FULL);
  const speed = () => FASTER * reps('legs') / FULL, power = () => 1 + HARDER * reps('arms') / FULL;
  const pace = quick => { const kmh = $('unit').textContent === 'km/h'; return (footSpeed(quick) / 5 * (kmh ? 1.609 : 1)).toFixed(1).replace('.0', '') + (kmh ? ' km/h' : ' mph'); }, extra = () => Math.round((power() - 1) * 100);
  function work(mode, n = 1) { const k = part(mode); (save.fit ||= {legs: 0, arms: 0})[k] = Math.min(FULL, reps(k) + n); }
  const gained = mode => { const k = part(mode), top = reps(k) >= FULL; return k === 'legs' ? `You sprint at ${pace(true)}${top ? ', as fast as you will ever be' : ''}.` : `You punch ${extra()}% harder${top ? ', as hard as you ever will' : ''}.`; };

  // ---------- The room. Lifters face you, with the weights along the back wall ----------
  const S = Math.PI / 2, IRON = '#f2701d', INK = '#1d1f24';
  ROOMS.gym = {name: 'Armadillo Gym', skin: 'concrete', wall: '#c9c7c1', trim: INK, floor: ['rubber', '#3a3c42', '#34363b'], zones: [['rubber', '#7a3d18', '#713815', 24, 112, 592, 30, IRON]], ceil: 'truss', lid: '#2a2c31', steel: '#15161a', light: 'bay', wins: '', arts: 0, props: [], pal: {wood: '#c7a578', dark: INK, top: '#efede8', accent: IRON, soft: IRON, front: 'wood'},
    people: [[225, 47, S, {act: 'squat', auto: 1.3, style: 'tee', shirt: '#2b9c9a'}], [180, 203, S, {act: 'press', lie: 1, lift: 19 / INDOORS, auto: 2.7, style: 'tee', shirt: '#8f2a2a'}], [553, 218, S, {act: 'curl', auto: .6, style: 'tee', shirt: '#ffd23f', cut: 'long'}], [500, 288, S, {style: 'tee', shirt: IRON}], [292, 250, 2.6, {style: 'tee', shirt: '#f4f1ea'}]],
    hang: [['n', 160, 'sign', 'Squat', IRON, '#fff', 90, 16, 124], ['n', 456, 'sign', 'Deadlift', IRON, '#fff', 110, 16, 124], ['w', 150, 'mirror', 150, 74, 84], ['w', 316, 'mirror', 120, 74, 84], ['e', 110, 'poster', 'lift', 52, 94], ['e', 214, 'mirror', 110, 74, 84], ['e', 330, 'neon', 'ONE MORE', '#ff7a2f', 104, 104]],
    items: [['squat', 40, 8, 110, 78, 'lift'], ['squat', 170, 8, 110, 78, 'lift'], ['dead', 324, 12, 126, 70, 'lift'], ['dead', 474, 12, 126, 70, 'lift'], ['bench', 50, 166, 60, 84, 'lift'], ['bench', 150, 166, 60, 84, 'lift'], ['dumb', 370, 164, 220, 30, 'lift'], ['tread', 36, 300, 40, 84, 'lift'], ['tread', 96, 300, 40, 84, 'lift'], ['tread', 156, 300, 40, 84, 'lift'], ['gymdesk', 440, 306, 120, 36, 'gym'], ['platetree', 288, 14, 28, 28], ['cooler', 600, 230, 28, 26], ['plant', 590, 372, 30, 30]]};

  // ---------- The front desk ----------
  function show() {
    const bar = k => `${reps(k)} of ${FULL} reps`, row = (disc, name, info) => ({disc, name, info, button: 'OK', run: closeMenu});
    openMenu('Armadillo Gym', 'Lifting is free. What you gain, you keep, in every city.', [
      row('#ff7a2f', `Sprint: ${pace(true)}`, `${bar('legs')} from squats, deadlifts and the treadmill. Walking is ${pace(false)}.`), row('#d42a2a', `Punches: ${extra() ? extra() + '% harder' : 'normal'}`, `${bar('arms')} from the bench and the dumbbells.`)]);
  }
  const action = act => act === 'gym' ? {label: 'See your progress', run: show} : null;
  return {speed, power, work, gained, action, show, FULL};
})();

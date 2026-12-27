'use strict';
// Dallas, Houston and Harlingen: a welcome the first time you roll in. index.html holds the roads, world3d.js the landmarks
cities = (() => {
  const HELLO = {Dallas: 'Reunion Tower lights up at night, and Fair Park is on the east side.', Houston: 'The Astrodome, Space Center Houston and the San Jacinto Monument are all on your map.', Harlingen: 'Jackson Street is downtown, the Iwo Jima Monument is by the airport, and boats wait on the Arroyo Colorado.'}; let last = null;
  function tick(dt) {
    if (!dt || inside) return; const c = cityAt(me)?.name || null; if (c === last) return; last = c; if (!HELLO[c]) return; const seen = save.cities ||= []; if (seen.includes(c)) return;
    seen.push(c); save.cash += 200; chime([523, 659, 784, 1047]); say(`Welcome to ${c}`, `${HELLO[c]} +$200`, 7);
  }
  return {tick};
})();

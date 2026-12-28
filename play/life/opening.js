'use strict';
// The start of every story: the summer before senior year, Mom at home, and one question that picks your path
{
  const {L, gain, earn, cash, card, finished, built, PATHS} = story, HOUSE = SHOPS.find(p => p.type === 'home' && p.id === 0), WAS = HOUSE.name;
  story.path('athlete', {name: 'Athlete', line: 'High school quarterback, then college, then maybe the league.', color: '#c1502e'});
  story.path('street', {name: 'Gangbanger', line: 'Fast money, loyalty and what they cost.', color: '#54405c'});
  story.path('business', {name: 'Businessman', line: 'School first, then a company of your own.', color: '#0f6b4f'});

  story.place('home', {name: "Mom's house", where: "at Mom's house", shop: HOUSE, x: 432, y: 222, people: ['mom']});
  story.place('porch', {name: "Natalie's porch", where: "outside, next to Mom's house", x: HOUSE.x + 118, y: HOUSE.y + 74, people: ['natalie'], if: l => finished('talk') && !story.left(l) && save.time > 9 && save.time < 20.5});
  story.loaded(yes => { const spot = atlas.places.find(p => p.at === HOUSE); HOUSE.name = yes ? "Mom's house" : WAS; if (spot) spot.name = HOUSE.name; }); // it is still the Westside Casita in every other game
  story.bill({id: 'phone', name: 'Phone plan', cat: 'phone', from: 'Phone company', dom: 15, amount: 25, if: l => l.home === 'home', rescue: n => { gain({mom: -8, discipline: -4}); story.text('mom', `I paid your phone bill, ${cash(n)} with the late fees. I am not doing that every month. Get some hours in.`); }});
  story.bill({id: 'insurance', name: 'Truck insurance', cat: 'vehicle', from: 'Alamo Auto Insurance', dom: 1, amount: 45, if: l => l.home === 'home', rescue: n => { gain({mom: -8, discipline: -4}); story.text('mom', `They called me about your truck insurance. I covered it, ${cash(n)}. We need to talk about money.`); }});

  // ---------- The first evening ----------
  const summer = t => { const {back, box4} = lifeCast; back('#f59a57', '#7d3f78'); C('#ffe3a1', 700, 170, 46); R('#4b2a4f', 0, 232, 960, 68); for (let i = 0; i < 9; i++) R('#3b2142', i * 116 - 20, 196 - i % 3 * 14, 78, 60); box4('#4fa39b', 180, 120, 300, 130, 6); P('#b9603f', 160, 124, 330, 58, 500, 124); box4('#c1502e', 300, 176, 44, 74, 3); box4('#ffe9b0', 212, 160, 54, 40, 3); box4('#ffe9b0', 388, 160, 54, 40, 3); R('#33222f', 0, 250, 960, 50); for (let i = 0; i < 6; i++) { g.globalAlpha = .5 + Math.sin(t * 2 + i * 2) * .4; C('#fff3b0', 90 + i * 150, 110 + Math.sin(t + i) * 16, 2.4); } g.globalAlpha = 1; };
  story.starts(() => {
    save.time = 18.5; const road = HOUSE.road; Object.assign(me, {x: road.x, y: road.y, a: road.a, vx: 0, vy: 0}); footKey(); street?.reset(); me.hidden = false; const door = {x: HOUSE.x, y: HOUSE.y + 40}; Object.assign(me, door); enter(HOUSE, 'home', HOUSE.name); // your truck waits on the street
    card({small: 'San Antonio, August 2026', title: 'The summer before senior year', words: 'You live with your mom on the west side. School starts in two weeks, and she has been waiting for you to get home.', button: 'Go inside', paint: summer}, () => say('Talk to Mom', 'Walk up to her and press E.', 8));
  });

  const REPLY = {athlete: ["I'm going to make it to the league.", 'Well, talent only gets you so far. You better be ready to work.'], street: ["I'm gonna run these streets.", "Money isn't everything. Don't make decisions you're gonna regret."], business: ["I'm gonna build something big and make serious money.", "Then you'd better start taking school seriously. Nobody's handing you a corner office."]};
  const choice = () => ['pick', ...Object.entries(REPLY).map(([id, [t, back]]) => ({t, note: built(id) ? `${PATHS.get(id).name}. Chapter 1 is ready to play` : `${PATHS.get(id).name}. Its missions are still being made`, run: () => [['me', t], ['mom', back], ...(built(id) ? [['do', () => { L().path = id; }]] : unbuilt(id))]}))];
  const unbuilt = id => [['note', `The ${PATHS.get(id).name} path has no missions yet. You can start this life now: live with Mom, work, drive, race and save money. The missions will show up in this same save when they are added.`], ['pick', {t: `Live the ${PATHS.get(id).name} life for now`, note: 'Talk to Mom any time to change your mind', run: () => { L().path = id; }}, {t: 'Pick another path', run: () => [['mom', 'Take your time. It is a big question.'], choice()]}]];

  story.chapter({n: 0, title: 'The talk', missions: [{
    id: 'talk', title: 'The talk', giver: 'mom', at: 'home', gain: {mom: 3}, next: 'Your phone has everything you need: career, bank, calendar and more',
    steps: [
      {talk: [['mom', "You're about to start your senior year. You're not gonna live under my roof forever. Have you thought about what you're gonna do with your life?"], ['do', () => [choice()]]]},
      {era: () => ({small: 'Your life starts here', title: 'Senior year', rows: [['Balance', cash(story.funds())], ['Home', "Mother's house"], ['Vehicle', CARS[save.car].name], ['Education', 'High school senior'], ['Relationship', 'Single'], ['Reputation', 'Unknown'], ['Job', 'Unemployed']], button: 'Start'})}]}]});

  // ---------- Mom, whenever you come home ----------
  const once = (key, l) => l.flags[key] === l.day ? false : (l.flags[key] = l.day, true), left = (key, l) => l.flags[key] !== l.day;
  story.talkTo('mom', {
    miss: "Haven't heard from you in a while. Come visit when you get a chance.",
    talk: l => [['mom', !built(l.path) ? 'Still figuring it out? That is fine. Just keep moving.' : l.grad ? 'My graduate! I still have your cap on the table.' : l.stats.energy < 25 ? 'You look exhausted. Sit down and eat something.' : story.funds() < 40 ? 'I can see your face. Money trouble? Help me around here and I will help you.' : ['There you are. How was your day?', 'You are home early. Who are you, and what did you do with my kid?', 'I saved you a plate. Well, half a plate.'][l.day % 3]],
      ['pick', {t: 'Eat dinner with her', if: left('dinner', l), run: () => { once('dinner', l); health = 1; return [['mom', 'Sit. Phone away. Tell me one good thing that happened today.'], ['me', '(You tell her two.)'], ['do', () => { say('Home cooking', gain({energy: 30, happiness: 5, mom: 3}), 4); }]]; }},
        {t: 'Help around the house for $25', if: left('chores', l), off: l.stats.energy < 12 ? 'You are too tired' : '', run: () => { once('chores', l); return [['mom', 'Dishes, trash, and the thing in the garage we do not talk about.'], ['do', () => { earn(25, 'Chores for Mom'); say('You earned $25', gain({energy: -10, discipline: 1, mom: 2}), 4); }]]; }},
        {t: 'I changed my mind about my future', if: !built(l.path) || !l.done.some(id => id !== 'talk') && !l.cur, run: () => [['mom', 'Good. That means you are thinking about it. So, what is it going to be?'], choice()]},
        {t: 'Just saying hi', say: [['mom', 'Hi. Drive safe. I mean it.']]}]]});

  // ---------- Natalie, the friend from next door ----------
  story.talkTo('natalie', {
    miss: 'Are you alive? Blink twice if practice got you.',
    talk: l => [['natalie', ['Remember when we tried to sell lemonade in July and drank all of it?', 'If I have to write one more essay I am moving to Marfa.', 'You drove past my house going sideways. I saw that. Everyone saw that.', 'My mom says hi. She also says slow down.'][l.day % 4]],
      ['pick', {t: 'Study together', if: left('study', l) && !story.left(l), off: l.stats.energy < 12 ? 'You are too tired' : '', run: () => { once('study', l); return [['natalie', 'Okay. Flash cards. Loser buys raspas.'], ['do', () => { say('You studied for a while', gain({energy: -8, intelligence: 2, natalie: 2}), 4); }]]; }}, {t: 'Hang out for a bit', if: left('hang', l), run: () => { once('hang', l); return [['natalie', 'Finally. Tell me everything. Start with the embarrassing parts.'], ['do', () => { say('Good talk', gain({happiness: 5, charisma: 1, natalie: 2}), 4); }]]; }}, {t: 'See you later', say: [['natalie', 'Later, superstar.']]}]]});
}

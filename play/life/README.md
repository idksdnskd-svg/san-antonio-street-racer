# Story mode

The player starts at Mom's house as a high school senior and picks a path: Athlete, Gangbanger or Businessman. A story is single player only. Its save has `mode: 'life'` and keeps everything about the story in `save.life`. Exploration and multiplayer never touch it, and saves from the first story open as free roam.

## Files

| File | What it holds |
| --- | --- |
| `cast.js` | The people: names, looks, voices, and how to draw their faces |
| `life.js` | The engine: calendar, money, bills, stats, texts, conversations, missions, saving |
| `steps.js` | The kinds of steps a mission is made of |
| `phone.js` | Career, Messages, Contacts, Bank, Calendar and Statistics |
| `colleges.js` | The six universities: what it takes to get in, campus, stadium, colours and recruiter |
| `opening.js` | The three paths, Mom's house, the first bills, the first scene, Mom and Natalie |
| `football.js` | Drills, story games, quarterback rating and college interest |
| `homes.js` | Homes: renting, loans, eviction, decorating and the Real Estate app |
| `people.js` | The five people you can date: who they are, where they go, and everything they say |
| `romance.js` | Relationships: meeting, dates, plans, trust, weddings, breakups and Contacts |
| `work.js` | Side jobs, legal races, weekly pay, the equivalency test and the Jobs app |
| `athlete1.js` | Athlete, chapter 1: Friday Night Lights |
| `crew.js` | The underground on the Gangbanger path: street name, police attention, the crew, Rico's jobs, buyers and the steps they use |
| `street1.js` to `street5.js` | Gangbanger, chapters 1 to 5. `street4.js` also has the fronts and the Crew app, and `street5.js` the endings, the Business app and what you do afterwards |
| `athlete.js` | What Athlete chapters 2 to 6 share: the campus, classes and GPA, sponsors, injuries, scouts, the draft projection, game weeks and four small games |
| `athlete2.js` to `athlete4.js` | Athlete, chapters 2 to 4: freshman, sophomore and junior year |
| `athlete5.js` | Athlete, chapter 5: agent, combine, interview, draft night and the contract |
| `athlete6.js` | Athlete, chapter 6: the Dallas Lone Stars, and a new season for as long as you want |
| `desk.js`, `desk.css` | Games played at a desk or a table: exams, ledgers, budgets, negotiations, presentations |
| `business.js` | Everything the Businessman chapters share: grades, reputation, the company, Lone Star Enterprises |
| `biz1.js` to `biz8.js` | Businessman, chapters 1 to 8 and what comes after |
| `events.js` | Things that happen on every path |
| `moments.js` | More of them for grown-up life, tuition, repair payments and the monthly money summary |
| `life.css` | The full screen cards and the phone pages |

## Adding a chapter

Make one new file, such as `street1.js`, and load it in `play/index.html` in the block of its path. Nothing else has to change: the choice at Mom's table, the Career app and the main menu all read what is registered.

```js
{
  const {L, gain, earn, text} = story;
  story.cast({vega: {name: 'Mr. Vega', role: 'Owner', skin: '#a9714b', hair: '#222', cut: 'short', shirt: '#0f6b4f', hz: 130, love: 30}});
  story.place('office', {name: 'the office', where: 'at the office', x: 8000, y: 6000, people: ['vega'], if: l => l.path === 'business'});
  story.chapter({path: 'business', n: 1, title: 'Senior year', end: l => story.finale({...}), missions: [
    {id: 'biz-meet', title: 'First impressions', giver: 'vega', at: 'office', invite: 'Come by today.', pay: 50, gain: {charisma: 2, vega: 5}, cost: {happiness: -3}, next: 'Mr. Vega has more for you', steps: [
      {talk: [['vega', 'You are early. Good.'], ['pick', {t: 'I need a job', say: [['vega', 'Everybody does.']]}, {t: 'Just looking', go: 'end'}]]},
      {go: 'home', text: 'Take the folder home', time: 120, late: 'You took too long'},
      {label: 'end', talk: [['vega', 'See you tomorrow.']]}]}]});
}
```

**Missions.** `giver` waits at the place `at`, and the player talks to them to start. `invite` is texted once. `need(l)` can hold a mission back, with `wait` as the lines until then. `auto: true` starts it without a talk. `gain` and `cost` change stats (`energy`, `happiness`, `intelligence`, `fitness`, `charisma`, `discipline`, `reputation`) and people by their cast id. `after(l)` runs at the end. `pay` can be a function of `l`. What `after` returns, if it is a string, is added to the message at the end. Mission ids must be unique across every path, because finished ones are saved by id.

**Steps.** `talk`, `do`, `era`, `meet`, `go`, `get`, `lose`, `race`, `quiz`, `cones`, and from `football.js` `drill` and `game`. The comment above each one shows its shape. A step can have a `label` to jump to, a `then` label to go to afterwards, and a `time` limit. It can also be a function `l => step`, which is run when it is reached, or returns null to skip. `story.football.named('label', f)` puts a label on such a function. `steps` may be a function of `l` too, but it must always give the same number of steps, because the save remembers your place by number. Add a new kind with `story.step(kind, {...})`. A kind can have `panel: s => ({title, text, at, lo, hi})` to show a meter on the screen.

**Conversations.** `[who, words]`, `['do', fn]`, or `['pick', option, ...]` with `{t, note, say, run, then, go, off, if}`. `fn` and `run` can return more lines.

**More.** `story.side(mission)` for things you can do any time, `story.talkTo(id, {talk, miss})` for small talk, `story.event({...})` for texts with choices, `story.bill({...})`, `story.dates.push(l => [...])` for the calendar, `story.careerCards` and `story.statCards` for the phone, and `story.skipTo(day, hour, free)` to move the calendar.

**Colleges.** `story.COLLEGES` lists all six from the hardest to the easiest: `ut`, `tcu`, `smu`, `uh`, `utsa`, `txst`. `story.offers('athlete', {rating, interest})` or `story.offers('study', {grades})`, with grades out of 4, gives each one with `ok`, `need` (what is missing, in words) and `free` (a full scholarship). `story.enroll(id)` signs you up and sets `l.flags.college` and `l.school`. `story.college()` is where you go. `story.enrolled((college, l) => {...})` runs when somebody signs up. Each school also has the places `campus-ut` and `stadium-ut`, with its own id. Never write a school's name, colours or city in a chapter: read them from the list.

## The underground

`crew.js` adds these kinds of steps, and any path can use them: `steady` (stop the needle in the green), `haul` (drive something fragile there, with a clock and police if you like), `dash` (get there in time, or carry on late), `tail` (follow a car), `exam`, `deal` (read somebody's mood and agree on a price), `listen` and `ledger` (find the line that does not add up). The comment above each one shows its shape.

Everything about the path is in `l.street`, which is null on the other two: `name` (0 to 100), `risk`, `crew`, `rivals`, `earned`, `fronts`, `legit` and `end` (`'stay'`, `'leave'` or `'family'`). `story.under` has the helpers: `mark({name, risk, loyalty, ...})` changes them and says so in words, and `paid(n)` keeps the record. Goods are made up, amounts are fixed by the story, and nothing explains how a crime is done.

`l.out` means high school is over without a diploma. `story.left()` is true with or without one. Dating, bars and dealers wait for `story.adult()`: 18, out of high school either way, and the school year is over (May 28, 2027).

## Homes

`l.home` is the id of the place where you live, and it works in every step: `{go: l.home}` or `{meet: 'dre', at: l.home}`. The kinds, from the smallest: `mom`, `dorm`, `budget`, `standard`, `luxury`, `starter`, `suburban`, `mansion`. Homes to rent are in `RENTALS` in `homes.js` (`sa-budget`, `sa-standard`, `sa-luxury`, `utsa-budget`, `atx-…`, `sm-…`, `dal-…`, `smu-budget`, `fw-…`, `hou-…`, `uh-budget`, `rgv-budget`), every college has a dorm (`dorm-ut`, `dorm-tcu` and so on), and houses are `house-1` to `house-21`.

- `{home: ['dorm', 'budget'], city: ['Austin', 'San Marcos'], text}` is a step that waits until you live somewhere that fits. The player picks it in the Real Estate app and pays the first month. `home` can be a kind, an id, `'any'`, a list, or a function of the home. `city` can be left out.
- `story.homes.set('sa-budget')` moves you without asking and without charging. Rent starts at least 20 days later, on the first of the month.
- `story.homes.now()`, `.kind()`, `.city()` and `.atLeast('luxury')` say where you live. `.late()` is null, or `{days, owed}` when the rent is late. After ten late days you move to a house you own, or back to Mom, and `l.homes.lost` is `{id, day}`. `story.homes.moved.push(home => ...)` runs after every move.
- A dorm is only for students. `story.enroll(id)` makes you one. Set `l.flags.housingPaid = true` if a scholarship covers the dorm, and `l.flags.alum = true` when college is over.

## Relationships

Emma, Sofia, Madison, Isabella and Natalie are in `people.js`. The stages are Stranger, Acquaintance, Friend, Dating, Serious relationship, Engaged and Married. Everything stays closed until `story.adult()`: the player is 18, and high school is over, with a diploma (`l.grad`) or without one (`l.out`). Natalie also waits for her own graduation, on May 28, 2027, and Isabella comes a year later. The evening itself (picking her up, dinner, the view) is the one from Torta Finder, through `torta.outing`.

- `story.couple.partner()` is `{id, name, stage, n}` or null. `n` is 3 for Dating up to 6 for Married. `.words()` is a short line such as "Dating Emma".
- `story.couple.react('win')` lets your partner text you about it. It knows `win`, `loss`, `injury`, `draft`, `promotion` and `graduated`. It gives back the id, or null when you are single.
- `story.couple.hurt(10, 'you missed our dinner')` costs you that much of her happiness, and half of it in trust. The words are a sentence she sends you. An arrest does this by itself.
- `story.couple.shares()` is the part of the rent that is left for you when you live together.

## Work and pay

- `story.work.start('restaurant')` starts a side job, or says why not. The jobs are `food`, `package`, `wash`, `restaurant`, `grocery`, `landscape`, `rideshare`, `build`, and `race1` to `race4`. `story.work.done(id)` counts them. A path mission that is on hold waits in `l.shelf` meanwhile, and comes back after.
- `story.payroll.start({id, from, name, yearly})` pays every Friday into the bank. Call it again with the same id for a raise. `story.payroll.stop(id)` ends it. A jump in the calendar pays at most one check.
- `l.flags.tuition = 400` charges that much on the 10th of each month while `l.flags.college` is set and `l.flags.alum` is not.
- The steps `{bar: rounds, title, words, verb, act, at}`, `{to: point, text, secs, foot, crate}` and `{track: tier}` come from `work.js`.
- A player with `l.out` can take the equivalency test in the Jobs app. It sets `l.grad`.

## College and pro football

`story.athlete` holds what the later Athlete chapters share. `story.enroll(id)` points the places `stadium`, `class`, `lounge`, `quad` and `rivals` at the college you picked, so each mission is written once and works at all six. Rivals and schedules are in `GAMES` in `athlete.js`.

- `game({...})` is a whole game week as one mission: what you do before it, the GPA check, the kickoff card, the game, and what it did for you.
- `lecture(questions)` is a class with a grade. Under a 2.0 there is a makeup exam before the game, as often as it takes.
- Losing never stops the story. It changes your numbers, the draft projection (`stock()` and `TIERS`) and your contract. Only the signing bonus and the checks for games you play reach the bank.
- After high school each rating point is harder to get than the one before.

## Added for these chapters, for every path

- `story.card` also takes `picks` (choices), `secs` (time runs out and gives -1), `quick` (no fade) and `input: {label, value, max}`.
- The steps `{film: {...}, result}`, `{signals: rounds, result}` and `{needle: {title, words, button, rounds, wide}, result}` are small games on a full screen card. `result` gets how many you got right.
- `story.awards({id: {name, words}})` adds achievements and `story.award(id)` gives one. They show in Statistics.
- `story.deposit(n, what, category)` pays into the bank instead of cash.
- `story.travel` gets you out of the car first when the place is indoors.
- A `game` step takes `us` (your team), `start` (`{quarter, clock, score, spot}`, to begin mid-game), `last` (the quarter it ends after) and `loud` (no changing the play). They are passed to `gridiron.js`, and without them a game there plays out exactly as before, so watched and multiplayer games do not change.

## Desk games

`{desk: 'audit', title, words, mark: 'accounting', need: 60, tone: ['priya', low, middle, high], ...}` is a step, and any path can use it. Every game gives 0 to 100. Below `need` the player can try again, for a little energy, or come back later. The score of this try is in `l.flags.mark` for the next step, and with `mark` the best one is kept in `l.biz.marks`. `grade: false` shows points instead of a letter.

The games are `sums`, `audit`, `split`, `haggle`, `pitch`, `plan`, `crew`, `match`, `sort`, `recall`, `wash`, `stand`, `basket`, `duel` and `pace`. The comment above each one in `desk.js` says what it needs. All of them work with keys, a mouse, a controller and touch.

- `{until: l => l.bank > 100, text}` waits until something is true.
- `story.act(l => ({label, run}))` adds something E can do in the story, such as a door or an elevator. Give back null when it does not apply.
- `story.board(node, onKey)` puts a full screen of your own in front of the game, and gives back the function that closes it.

## Rules every chapter keeps

- The player begins as a high school student. Torta Finder, dating, the bed scene, bars, dealers and buying a house stay locked until `story.adult()`: 18 and out of high school. Set `l.grad = true` when a path graduates.
- Everybody in a romance is an adult. High school friendships are only friendships. Natalie stays a friend at least until both have graduated.
- The Gangbanger path keeps crime abstract. It is about loyalty, money and consequences, never about how anything is done.
- Failing costs something but never ends the story. Unpaid bills get a late fee, and Mom steps in after two.
- Never charge months of bills in one jump. `skipTo` charges each bill once at most, or not at all with `free`.
- Only the state in `save.life` survives a reload. Put flags in `l.flags`, and add new fields to `NEW()` in `life.js` so older saves get them.
- No placeholder buttons. If something is not built, say so or leave it out.

## What is built

| Part | State |
| --- | --- |
| The opening and the choice | Done |
| Athlete 1: Friday Night Lights | Done |
| Athlete 2 onward: college, the draft, the pros | To do. `story.college()` is one of six schools |
| Gangbanger 1 to 5, three endings and what comes after | Done |
| Businessman 1 to 8, from the counselor's office to chief executive, and running the company after | Done |

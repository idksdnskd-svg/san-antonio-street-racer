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
| `athlete1.js` | Athlete, chapter 1: Friday Night Lights |
| `crew.js` | The underground on the Gangbanger path: street name, police attention, the crew, Rico's jobs, buyers and the steps they use |
| `street1.js` to `street5.js` | Gangbanger, chapters 1 to 5. `street4.js` also has the fronts and the Crew app, and `street5.js` the endings, the Business app and what you do afterwards |
| `events.js` | Things that happen on every path |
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

`l.out` means high school is over without a diploma. `story.left()` is true with or without one. Dating, bars and dealers still wait for `story.adult()`.

## Homes

`l.home` is the id of the place where you live, and it works in every step: `{go: l.home}` or `{meet: 'dre', at: l.home}`. The kinds, from the smallest: `mom`, `dorm`, `budget`, `standard`, `luxury`, `starter`, `suburban`, `mansion`. Homes to rent are in `RENTALS` in `homes.js` (`sa-budget`, `sa-standard`, `sa-luxury`, `dorm-ut`, `atx-…`, `dorm-txst`, `sm-…`, `dal-…`, `hou-…`, `rgv-budget`), and houses are `house-1` to `house-21`.

- `{home: ['dorm', 'budget'], city: ['Austin', 'San Marcos'], text}` is a step that waits until you live somewhere that fits. The player picks it in the Real Estate app and pays the first month. `home` can be a kind, an id, `'any'`, a list, or a function of the home. `city` can be left out.
- `story.homes.set('sa-budget')` moves you without asking and without charging. Rent starts at least 20 days later, on the first of the month.
- `story.homes.now()`, `.kind()`, `.city()` and `.atLeast('luxury')` say where you live. `.late()` is null, or `{days, owed}` when the rent is late. After ten late days you move to a house you own, or back to Mom, and `l.homes.lost` is `{id, day}`. `story.homes.moved.push(home => ...)` runs after every move.
- A dorm is only for students. Call `story.enroll(id)`, `l.flags.housingPaid = true` if a scholarship covers the dorm, and `l.flags.alum = true` when college is over.

## Rules every chapter keeps

- The player begins as a high school student. Torta Finder, dating, the bed scene, bars, dealers and buying a house stay locked until `story.adult()`: graduated, and 18. Set `l.grad = true` when a path graduates.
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
| Businessman | To do. Picking it gives free roam with the calendar, bills and phone |

# Texas Car Racing Sim

A 3D open-world driving game that runs in the browser. Plain HTML and JavaScript, with no build step.

- `index.html` and `img/`: the home page
- `play/`: the game. Start with `play/index.html`, which loads the other files in order
- `play/controls.js` and `play/controls.css`: the keyboard, Xbox controller and phone controls, and the title screens' look
- `play/rivers.js` and `play/rivers3d.js`: the sunken rivers, their banks and bridges, and everything beside the water
- `play/boats.js` and `play/boats3d.js`: the boats you can drive, their docks, and the barges and kayaks
- `play/parks.js` and `play/parks3d.js`: the paved city blocks, the real parks and their parking, and the street trees
- `play/streets3d.js`: what stands along the streets: kerbs, power poles and wires, parking meters, bins, manholes and leaves
- `play/frontage.js`: which way buildings and shops face, where driveways meet the road, and which light posts are in the way
- `play/weather.js`: when it rains. It is worked out from the shared clock, so every player gets the same storm
- `play/rain3d.js`: the falling rain and the rings it makes on the ground
- `play/airport.js` and `play/airport3d.js`: the five airports: the terminal, gates, planes, control tower, hangar, drop-off road and parking
- `play/schools.js`, `play/schoolrooms.js` and `play/schools3d.js`: SMU, TCU, the University of Houston, UTSA, Judson and Harlingen High, and the bigger campuses of UT, Texas State and New Braunfels High. Every school has its own football stadium (`arena` in its entry), and UT plays at Texas Memorial Stadium east of the Tower. The pro league's Hill Country Stadium in Austin and Valley Stadium in Harlingen are entries here too. Every school is one entry in the `SCHOOLS` list at the top of `schools.js`, so that is where to add, move or rename one
- `play/football.js` and `play/football3d.js`: the bigger Alamodome and the other football fields, playing catch with friends, and watching a game together from the stands
- `play/turf3d.js`: what every football field shares: the painted grass with its logos and numbers, the benches and everything else along the sidelines, and the people in the seats
- `play/athletics.js` and `play/athletics3d.js`: the Lone Star Sports Complex north of the Frost Bank Center: the pro track, the Performance Center with the agent's desk, and the practice court. The races and the long jump themselves are in `campus.js`
- `play/pro.js`: going pro in free roam and multiplayer: tryouts, contracts, seasons, playoffs, practice, the friends league and duels. The 14 football teams (`FB`) and the basketball teams without an arena of their own (`EXTRA`) are listed at the top. Your football rating is your player's overall, and you start as a backup who earns the starting job. Everything is kept in `save.pro`
- `play/squad3d.js`: the football players and referees, with their helmets, pads and uniforms, drawn a whole team at a time. Other sports can use it too
- `play/footballer3d.js`: the shapes of a football player: the body, helmet, face masks, visor, pads, hair and gloves. `squad3d.js` dresses and moves them
- `play/superstar.js` and `play/superstar.css`: your own football player: the locker room, the look, the position, XP, levels and skills, and your own team. It lives in `save.fb`, and is off in the story
- `play/superleague.js`: Total Football: the weekly league board, awards and records, the daily challenge, playing a friend's team, and fame. There is no server, so the board mixes computer stars with friends you have shared a room with
- `play/festival.js` and `play/festival3d.js`: the Austin City Limits festival by Zilker Park, with its five stages, the bands and their original songs, the crowd, and watching a show
- `play/tunes.js` and `play/music/`: the music engine and its recorded instruments. A song is a small list of choices and notes, so it can be saved and sent to a friend, and every page plays it the same. It knows the five genres, keeps every note in key, and writes a melody or a solo when you ask. `play/music/LICENSE.txt` says where the recordings come from
- `play/studio.js` and `play/studio.css`: the studio: genre and speed, beat, melody, song order, recording a solo on keys, a controller or a phone, and the cover. The styles cover the shows as well
- `play/almanac.js`: the clock and calendar that everything shares, and the Clock app on the phone. A game hour is 25 real seconds, and day 0 is Monday, August 3, 2026. The hour is in `save.time` and the day in `save.day` (`save.life.day` in the story). Anything with a date adds itself to `almanac.plans`. Alone, sleep and Skip ahead move the clock and wake you an hour before your own plans. With friends, everyone follows the clock of whoever has been there the longest, and nobody can move it
- `play/star.js`: the music career, in multiplayer only: fans, managers, booking, record deals, the Texas chart, the KTX Homegrown station, tours, features and solo battles. It lives in `save.star`
- `play/shows.js`: playing songs live on the street, in bars, arenas and stadiums and at Austin City Limits. The artist's page runs the show and everyone else plays the same song a third of a second behind. It also has the bands, trading solos, the crowd's buttons and the cameras, and it keeps games out of a building while a concert is on. A show you have booked is kept in `save.star.next` until you go on, so it comes back after a lost connection
- `play/star3d.js`: concerts in 3D: the instruments people carry, the stages, the big screens, the lights, fire, confetti and the crowd. It borrows its people and smoke from `festival3d.js`
- `play/gridiron.js`: the football game that plays itself: 11 on 11, with the same plays for everyone who watches
- `play/quarterback.js`: playing football yourself on any field, as the quarterback or as one running back, receiver, linebacker or corner for the whole game: the play cards, throwing, running and dodging on a controller, a keyboard and a phone, and the camera behind you. `gridiron.js` holds the rules. Against a friend you also play defense: pick a call, move a defender, switch players and tackle
- `play/versus.js`: full football and basketball games against a friend, with both players readying up first, in the open or as a season game when they are signed to the team you are due to play. It also lets you watch a friend's game live. Both screens run the same game from the same start and only share what each player presses. If they ever stop matching, the game ends without a result
- `play/basketball.js`: the rules of basketball, 5 on 5. A game that nobody plays runs by itself, with the same plays for everyone who watches. It also holds what you can do when you play: timed shots, dribble moves, passes, steals and blocks. `football.js` starts it
- `play/hoops.js`: playing basketball yourself in any arena: the 2K-style buttons on a controller, a keyboard and a phone, the shot meter, the score and the cameras. `hoops.stage()` starts a game for something else, such as a career
- `play/arenas.js` and `play/arenas3d.js`: Toyota Center, American Airlines Center, Moody Center, Bert Ogden Arena, Comal Arena in New Braunfels and Spring Lake Center in San Marcos. Every arena is one entry in the `ARENAS` list, with its size, colors, team and rivals, and `arenas3d.js` builds the outside
- `play/basketball3d.js`: the Frost Bank Center outside, the inside of every arena, the players and the scoreboard
- `play/daylight.js`: the light for every hour of the day: where the sun and moon stand, and the colours of the sky, the light and the haze
- `play/interiors.js` and `play/interiors3d.js`: how every building looks inside: where the furniture stands, and the furniture, floors, walls, posters and ceilings themselves
- `play/items.js`: the inventory, the item bar, the guns and their ammo
- `play/arsenal.js`: the five guns with a trick of their own: the stun gun, the crossbow, the fifty-cal rifle, the minigun and the grenade launcher
- `play/wheel.js`: drawing your gun, and the weapon wheel you get by holding the same button
- `play/ambience.js`: what you hear around you: traffic, horns and building work in the city, wind in the country, and your footsteps
- `play/sights.js`: aiming your gun: the zoom, the white reticle and where the shots go
- `play/police.js`: police officers who get out of their cars and chase you on foot. You can outrun them, and they wait outside when you are in a building
- `play/youngins.js` and `play/youngins3d.js`: Ptt Youngin$, the gang on the northeast edge of Houston: ten of them hang out in the garage of a run-down house. They shoot at players who pull out a gun near it or attack them, and never leave the property
- `play/handling.js`: how cars drive: tire grip, slides, weight shifting in turns, skid marks, tire smoke and dust
- `play/crash.js`: car crashes: how the cars you hit are shoved, rolled over or thrown, and what their drivers do next
- `play/runover.js`: getting hit by a car while you are on foot: how far it throws you, how much it hurts and getting back up
- `play/health.js`: your health: the bar at the top, what hurts you, and what happens when it runs out
- `play/houses.js` and `play/houses3d.js`: the houses you can buy in every city. `houses.js` lists where each one stands, its price and its colours, and `houses3d.js` builds the ten house styles
- `play/stores.js` and `play/stores3d.js`: the gun store, Bass Pro Shops, Twin Peaks, Valero and H-E-B: what they sell, their rooms and their buildings
- `play/bars.js`: the bars that took over about half of the cantinas, and their beer: holding it, three sips to finish it, and walking slower for a minute afterward
- `play/npcs.js`: how the city moves: the sidewalk paths people walk, and the lanes, turns and junctions of everyday traffic
- `play/vehicles.js`: the real car and motorcycle brands, their prices and speeds, and the dealerships that sell them
- `play/cars.js` and `play/bikes3d.js`: the 3D cars, and the motorcycles with their riders
- `play/carlooks.js`: what each car looks like from the front, back and sides, and every bumper, rim, spoiler, finish and livery with its price
- `play/bodyshop.js`, `play/bodyshop3d.js` and `play/bodyshop.css`: Lone Star Customs, the body shop in every big city: its page, its building, and the photos of cars in the menus
- `play/wheelie.js`: wheelies on a motorcycle, by pulling back on a controller's left stick
- `play/life/`: story mode. You start as a high school senior and pick a path. `play/life/README.md` explains its parts and how to add a chapter
- `play/torta.js` and `play/singles.js`: Torta Finder, the dating app on the phone: matching, texting, dates, ghosting and relationships. `singles.js` holds the people and everything they say. A girlfriend also texts first, comes over, rides with you and joins you at home; `play/seat3d.js` draws her in the car or on the bike, and the two of you under the covers
- `play/clothes.js` and `play/clothes3d.js`: the clothes you can buy and wear, the catalogue, and the two clothing chains, Thread District and Crockett & Main. `clothes.js` lists every piece and remembers what you own. `clothes3d.js` draws the pieces, on people, on the racks and in the catalogue
- `play/gym.js` and `play/gym3d.js`: Armadillo Gym in every city, and how much faster you run and harder you punch from lifting there. `cozy.js` runs the lifts
- `play/market.js` and `play/market3d.js`: Marketplace on the phone, with its one-of-a-kind cars and the instruments, rides and gear you can really use. The cars are listed in `MARKET_CARS` in `vehicles.js`
- `play/bank.js`: the Bank app on the phone, with a slider for how much to put in or take out. The balance is `save.bank` (`save.life.bank` in the story), and going down or getting arrested never touches it. What going down costs is `BILL` in `health.js`
- `play/lottery.js`: the scratch tickets sold at gas stations, Valero, H-E-B, Walmart, Target and Dollar General. The price ($100), the odds (1 in 200) and the $10,000,000 prize are at the top
- `play/hunting.js` and `play/hunting3d.js`: the wild animals in the open country, shooting them, picking them up and selling them
- `play/roadside.js` and `play/roadside3d.js`: the countryside along the freeways: real exits with frontage roads, shops and shopping centers, billboards, wind pumps and pump jacks
- `play/sports.js` and `play/sports3d.js`: seeing your friends play sports: their moves, the balls they throw, hit and kick, who they play against, and their fishing lines
- `play/compete.js`: competing with friends in shot put, discus and the track races: inviting, taking turns, and who wins the prize money
- `play/together.js`: the traffic and the car crashes that friends near each other share
- `play/rides.js` and `play/rides3d.js`: getting into a friend's car or onto the back of their motorcycle, and how a passenger sits, holds on and leans
- `play/net.js`: multiplayer. `play/p2p.js` connects players directly to each other through [PeerJS](https://peerjs.com) and its free public matchmaking server

Signs, walls and other painted pictures come from `canvasTex` in `play/world3d.js`. It paints each one only when it is needed and drops the canvas afterwards, because phones close the page when too many canvases are in memory. The paint function can run late and more than once, so it must not read anything that changes later.

To run it on your own computer, start any web server in this folder, for example `python3 -m http.server`, and open the address it prints.

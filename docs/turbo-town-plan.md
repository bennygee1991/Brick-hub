# Turbo Town transformation: Stage 1 audit and plan

Brief: "Turbo Town — complete game transformation" (10 Dec). This page is Stage 1: what
exists today, what can be kept, and how the eight stages fit the house rules. Nothing in
the game has been changed for this brief yet.

## What exists today (audit)

| Area | Today | Keep? |
| --- | --- | --- |
| Engine and drawing | Three.js through the shared `createStage` (`core/engine.ts`): toy-plastic look, shadows, Battery saver frame caps, the new shared pause | Keep |
| The world (`island.ts`, 752 lines) | One island about 350 x 350 m: a town grid (4 x 4 roads), three circuits (Sunny, Forest, Snow) with tarmac, dirt, mud and snow surfaces, ramps and kickers, event rings | Keep and grow: the town becomes the hub |
| Physics (`drive.ts`) | Arcade car: throttle, brake, reverse, smoothed steering, drift, nitro, jumps, soft bumps, Rewind (last 3 s); grip per surface | Keep as the base; add per-vehicle handling |
| Vehicles (`car.ts`, `carModel.ts`) | Six body shapes (racer, buggy, muscle, bubble, truck, formula), paints, patterns, spoilers, engines, wheels per surface, stickers, numbers, horns; stats from parts (speed, accel, grip, weight) | Keep; becomes the customisation system |
| Garage (`garage.ts`, `studio.ts`) | A build-your-car studio (one car per child) | Keep; becomes the garage for several owned vehicles |
| Racing (`index.ts`) | Three rival characters with a racing-line AI, lap races (lap counted by passing the halfway mark, then the line), Turbo Cup (3 races, points 10/6/4/3), Cop Chase, best laps | Keep; laps need real checkpoints in order |
| Controls | Shared stick plus Brake and Go pedals, Nitro, Rewind, Horn; keyboard and gamepad | Keep keys and gamepad; add the steering wheel |
| HUD (`hud.ts`) | Pause (new), race box (place, lap, time), map you can tap to choose where to go, cast messages (now a small top card), nitro meter on the Nitro button | Keep; map becomes collapsible |
| Saving (`progress.ts`) | `profile.games.turbo`: the car, track records, cup and chase wins. Saved on the tablet and copied to the home server with the rest of the player | Keep; grows a garage and ownership |
| Coins | Brick Town coins, added on the tablet (`core/rewards.ts`) after each game | Needs work: the brief wants the server to check money |
| Home server | One Node program, no outside packages, SQLite, plain HTTP (no live connection yet), strict CSP (`connect-src 'self'`) | Reuse; add a live connection for multiplayer |

## How the brief fits the house rules

- **Original look only.** Bright toy-kart style of our own: no characters, logos, karts,
  tracks or music from other games. The cast stays Brick Town's own (Hattie, Zoom Zebra and friends).
- **Multiplayer is the family only.** "Other players" means the children in this house, on
  the home server. No outside players, no invites outside the house, no typed chat. Players
  can wave and honk; names are shown as the family has set them.
- **Money is Brick Town coins.** No real money anywhere. Vehicles are earned by playing.
- **The server checks money and results.** New server routes keep a coin ledger and check
  race results (checkpoint times in order, possible speeds) before paying out.
- **Ticket time still applies**, and the pause card stops the game as everywhere else.
- **Nothing leaves the house.** The live connection is to the home server only.
- **Younger child (Year R):** simpler controls by default (auto-go, wider wheel), no timers.

## Stages (each stops and is shown before the next)

1. **Audit** (this page).
2. **Driving foundation:** per-vehicle handling (karts, cars, buggies with real differences:
   top speed, acceleration, braking, handling, grip, drift, weight, off-road); a compact
   steering wheel (drag or turn), with stick or tilt as options and a sensitivity setting;
   accelerator and brake held together with steering; keys and gamepad kept.
3. **Places in town you drive to:** showroom, garage, pit lane and the circuit area, each working.
4. **Economy:** vehicle collection and prices, buying at the showroom, owned vehicles kept,
   upgrades and paint; server-checked coin ledger (no double buys, no negative balance).
5. **Racing:** ordered checkpoints that cannot be skipped, starting grid and lights,
   positions, timing, results, championships with points and prizes, time trials.
6. **Weather and polish:** sunny, cloudy, rain, heavy rain, fog, wind, evening; grip and
   braking change in the wet; spray and puddles, kept light for tablets.
7. **Multiplayer:** a live connection to the home server (hand-written WebSocket, no new
   packages): see each other in town, lobbies with ready buttons, synced start, the server
   counting laps and positions, leaving and rejoining handled. Real players are clearly
   marked; rivals stay marked as computer drivers.
8. **Final testing:** phone, tablet and desktop, touch and keys, saving, races, weather,
   two browsers connected for multiplayer. Only tested devices are claimed.

Avatars (racing suit, helmet, hair, colours) are built in Stages 3 and 4, from the
existing animal avatars.

## Blueprints agreed so far

- **Look**: bright toy plastic, chunky rounded shapes, animal drivers in helmets (art kit: `src/games/turbo/art/kit.ts`).
- **Ten vehicles** (`art/vehicles.ts`): Zoomer, Pocket GP, Pebble, Dust Devil, Stomper, Rally Roo, Rumble Rod, Comet Jet, Vroom, Brick Digger. Each has stats for speed, acceleration, handling, grip, off-road and weight, plus a price.
- **Ten circuits** (`world/tracks.ts`, drawn by `art/blueprint.ts` and built in 3D by `art/trackModel.ts`):
  - Every circuit is fenced; you race inside.
  - Every circuit has grandstands with crowds, a pit lane with garages, and a start/finish line across the track with the grid behind it.
  - Checkpoints count in order, so none can be skipped.
  - Each circuit has three layouts: short (a cut-through), standard, and long (an extra loop).
  - Each circuit has one or two secret shortcuts. A shortcut is found once, then open for good, and has a boost pad.
  - Each circuit has its own weather.
  - Number 10 is the Starlight Ribbon: a rainbow road in space, reached from the Launch Pad in town.
- **The world** (`world/town.ts`): the town sits in the middle, with roads out to nine circuits.
- **The town's places**:
  - Showroom (buy cars);
  - Garage (upgrades, choose a car);
  - Paint & Style (looks, suits, helmets);
  - Cups Hall (championships);
  - Race Club (family races);
  - Launch Pad (space);
  - Practice Lot (lessons, time trials);
  - Town Square.

## The game loop (from Ben, to be worked out in detail)

1. **Pick a starter car.** Choose any one of the ten, but in a lower-power starter version.
2. **Race to earn coins.** Wins and places pay coins. The home server checks every result before paying.
3. **Drive into town.** At the Garage, spend coins on upgrades (engine, tyres, brakes, boost, weight). Your own car gets stronger step by step.
4. **Save up for new cars.** Buy them from the Showroom. Each new car comes in its full version, and you keep every car you own.
5. **Rivals keep up.** The computer racers' cars are upgraded to match yours, so every race stays a fair challenge. Racers' levels are set from the player's car power, not fixed per track.
6. **More to unlock.** Longer layouts, cups and secret shortcuts open as you go, so there is always a next thing to race for.

## Questions for you

1. Commits: the brief says "do not deploy or commit without authorisation". Should Turbo
   Town work stay uncommitted until you say so, or be committed and pushed to the working
   branch at the end of each stage as usual?
2. Multiplayer only between the children in this house (my recommendation), as above?

## Next after Turbo Town

**Comet Couriers: Galaxy Adventures** (brief of 10 Dec) comes next, in the same way: a
Stage 1 audit first (including the old mission bubble and phone HUD), then stages for
flight, the galaxy, Comet Central and the hangar, deliveries and cargo, the showroom,
more planets, the courier company, racing, customisation and family multiplayer. The same
house rules apply (family-only multiplayer, coins not real money, server-checked rewards,
nothing committed without your say-so).

## Stage 2: driving foundation (committed)

Test page (development only, not in the build): `/turbo-drive.html?car=zoomer&track=sunny&layout=standard&weather=sun&tune=starter`

- `race/handling.ts`: each car's 1-5 stats plus garage levels (engine, tyres, steering, 0-6) become top speed, pull-away, braking, turning, grip, drift grip, off-road speed and grip, and weight. Starter cars run at level 0 (88% power); showroom cars arrive at level 2; level 6 is 112%. `powerRating` and `matchTune` let rivals be tuned to match the player's car. Weather takes grip away (rain, heavy rain, snow).
- `race/trackSense.ts`: where a car is on the circuit (searched near its last spot, so the figure of eight works), surface (road, kerb, run-off, pit lane), fence limits, boost pads, and lap counting that can't be cheated by reversing over the line.
- `race/kart.ts`: arcade physics. Go and brake (then reverse), steering that eases in, drifting with a mini-boost when it ends (blue, orange, purple), a Boost button with a three-bar meter, boost pads, grass and sand that slow you (less in off-road cars), soft fences that bounce you back, car-to-car bumps by weight, a wrong-way warning and a "back on track" rescue.
- `race/kartView.ts`: wheels spin and steer, body roll and pitch, tail swing in drifts, sparks, dust, boost flames, chase camera.
- `race/driveControls.ts`: small steering wheel bottom left (or big arrow buttons, or tilt); Go, Brake, Drift, Boost bottom right; feel setting (gentle, normal, quick) and Auto go. Keyboard (arrows/WASD, Space drift, Shift boost, Esc pause) and gamepad (stick, triggers, A drift, B boost) use the same input layer.
- `race/raceHud.ts`: lap, race clock, best lap and pause along the top (position shows once there are rivals), start lights, big words, turn-round sign.
- Performance: crowds and trees are lower-poly and still scenery is merged by material (Sunny Speedway: about 340k triangles, about 200 meshes, including the car).
- Tests: `tests/turboDriving.test.ts` (16 tests, including a robot driver doing three clean laps of all ten circuits).

Not yet: rivals, money, saving to the home server, the town, shortcuts in 3D, jumps. Those are Stages 3-5.

## Stage 3: the town you drive around (committed)

Open `/turbo-town.html` (development page, not yet linked from the Hub).

- **One world, worked out from the data.** `world/worldMap.ts` builds the drivable
  world from the town places and the ten circuits: the paved town with its ring
  road and avenues, a building at the back of each lot with a drive-in door pad,
  a road out to every circuit ending at a gate in its fenced compound, lamp posts,
  the fountain, the practice lot, trees and a hedge round the edge (680 m out).
  No Three.js in it, so it is tested directly.
- **Same driving as the races.** The kart physics now runs on any `DriveGround`:
  `TrackSense` for circuits, `WorldSense` for the town (paved or grass, bump into
  buildings, fences, lamps, trees, cones and the hedge; no wrong-way warning).
- **Places open when you drive onto their pad:**
  - Showroom: all ten cars with price and stat bars (buying comes in Stage 4).
  - Garage: pick the car you drive (upgrades come in Stage 4).
  - Paint & Style: main and stripe colour, live preview; saved for races too.
  - Cups Hall: your best laps on each circuit.
  - Race Club: "Family racing is being built next" (Stage 7).
  - Launch Pad: the gate card for Starlight Raceway.
- **Circuit gates:** a card with the track picture, laps, difficulty, weather and
  Short / Normal / Long, then Race. After the race, "Back to town" returns you
  outside that gate, facing town.
- **Town HUD:** coins (always 0 until Stage 4), where you are ("Road to Sunny
  Speedway", "The countryside"...), pause, and a minimap: small, whole world, or
  hidden (remembered).
- **Tests:** `tests/turboTown.test.ts` checks every place and circuit has its pad,
  compounds never overlap each other or the town and stay inside the hedge,
  roads only cross their own compound, pads are clear, a car driven at a
  building stops at its wall, and a robot car drives from the square to every
  door and along every road to its gate.
- **Checked in a browser (software graphics, not a real device):** ready in about
  3.4 s; touch driving into the garage pad, showroom, paint, gate card and Race
  all worked with no errors. About 450 draw calls. Real-device speed is unknown.

## Multiplayer decision (from Ben)

- Ezra and Ebony-Rose race each other through the home server only; computer
  drivers fill the other grid slots. No typed chat and no one outside the house.
- When both children are in Turbo Town at the same time, each gets a pop-up:
  "Ebony-Rose is here. Do you want to race?" (or "Ezra is here..."). Saying yes
  takes both to the Race Club to choose a circuit together.
- Built in Stage 7; the economy (Stage 4) is server-checked so this can share it.

## Stage 4: coins, starter car, shop and upgrades (committed)

- **The home server keeps the wallet.** Each Brick Town player has a Turbo
  wallet in `data/bt.db` (coins, cars owned with their upgrade levels and paint,
  the car being driven, best laps, races, coins won today). Only the server
  changes it, through `POST api/turbo`. Rules shared by both sides are in
  `src/games/turbo/economy/rules.ts`.
- **No free money.** A tablet never says how many coins it has or what something
  costs. Races work like this:
  1. When the lights go green the race page asks the server for a race token,
     and the server notes the time.
  2. At the finish the page sends the lap times.
  3. The server checks that the number of laps is right, that the times add
     up, and that no lap beats 48 m/s (faster than any car, fully upgraded and
     boosting). It also checks that the race didn't finish sooner than the time
     since the token was given out.
  4. Only then does the server work out the prize itself, once per token.
  - At most 2,500 coins a day per player.
  - Tests try made-up coins, wrong prices, cashing another player's race,
    finishing too soon and paying twice. All are refused.
- **The loop.**
  - First visit: choose any of the 10 cars, free, with level-0 engine, tyres and
    steering (about 12% down on a stock car).
  - Race for coins: you win by medal on your own for now (gold, silver, bronze
    by average speed), and by finishing place from Stage 5. Longer and harder
    circuits pay more: 50 to 165 coins for a win, plus 10 for a new best lap.
  - Garage: each part goes up to level 6 (60, 90, 140, 200, 280, 380 coins).
    It shows the top speed.
  - Showroom: cars cost 300 to 2,000 and come at stock level (2).
  - Switch between the cars you own in the Garage. Paint is free and saved per
    car.
- **Away from home** the town still shows your car and coins from the tablet's
  copy; the shop and winnings wait until the home server can be reached.
- **Rivals matching your upgrades** comes with the race grid in Stage 5
  (`matchTune` in handling.ts is ready for it).
- Turbo coins are separate from Brick Town coins.
- **Checked in a browser** (software graphics, home server running alongside
  through the development proxy):
  - choosing a starter;
  - being told you need more coins;
  - a full race on Windmill Meadows paid +60 coins (silver medal) and showed in
    town;
  - an upgrade, buying a Vroom, and switching cars;
  - the server switched off.
  - No errors except the expected "server unreachable" ones.
  - Fresh page loads took about 3.4 s; a reload straight after making a player
    took about 5.2 s.

## Turbo Town in Brick Town, and Stage 5 so far (in progress)

- The Turbo spot in Brick Town now opens the new Turbo Town (`src/games/turbo/townGame.ts`) instead of the old Turbo game. The town and the races run inside the Brick Town page, and the pause card keeps "Back to Brick Town". The old Turbo files stay in the repo but nothing loads them, so the old Turbo leaderboards and unlocks no longer update.
- Turbo coins are separate from Brick Town coins. They live in the home server's Turbo wallet.
- Races: five computer drivers with original names (shown with a robot icon). Their skill follows the player's difficulty, their cars are tuned to match the player's upgrades, and a gentle rubber band keeps races close.
- Each race gate offers "Race" (six cars, grid start) and "Time trial" (on your own, medals by speed).
- Cups Hall: four cups of three races each, points 10/8/6/5/4/3, and a trophy and bonus coins at the end. The server keeps each cup's progress and checks the next track. It can't prove what place a child finished in, so pay for each race is capped at the winner's prize and the daily limit still applies.
- Shortcuts don't count: the lap counter ignores jumps of more than 12 m.
- A full Sunshine Cup was played in the browser: three races, Next race buttons, points table, gold trophy and +200 bonus coins.

### Playing without the home computer (from Ben)

"You open the game, you choose your starter car, and then everything else works", on a phone, tablet or the home computer.
- If the home server answers, it keeps the wallet as before. If there is no home server (a phone away from home, or a copy of the app without one), the wallet is kept on that device instead (`economy/deviceBank.ts`) and uses the very same rules from `rules.ts`: prices, upgrades, race checks, pay, cups and the 2,500 a day limit.
- Honest limit: a wallet kept on a device can be changed by someone who knows how, so only the home server's wallet is protected. Coins won on a device stay on that device; they don't move to the home computer. The first time a device has to keep the wallet, it starts from the last copy the home computer sent.
- After choosing the starter car, a short picture guide, "How Turbo Town works", explains driving, drift and boost, race gates, the Garage, the Showroom, Paint & Style and the Cups Hall. It shows once and can be opened again from the pause card. Brick Town's own how-to-play cards no longer pop up over it for Turbo; they are still on the pause card.
- Phones on their side: cards scroll with the buttons pinned at the bottom, the starter card shows the cars as a row, and the race results fit with their buttons in view.

## Stage 6: weather and music (committed)

### Music (from Ben: "fun, upbeat and imaginative")
Turbo Town now has its own soundtrack, written note by note for the game (`src/games/turbo/audio/songs.ts`) and played by a small synthesiser built on Web Audio (`audio/player.ts`): no sound files and no outside music.
- Instruments: a bright lead, a whistle, glassy bells, a marimba, brass, a plucked bass, chord stabs, soft pads and a drum kit (kick, snare, clap, hats, shaker).
- Songs: **Turbo Town Cruise** (driving round town, funky), **Green Light Go!** (sunny circuits), **Dune Buggy Boogie** (sand, forest and jungle), **Snowflake Sprint** (snow), **Neon Night Drive** (city, volcano and night races) and **Starlight Ribbon** (space). Each is about a minute and loops past its intro.
- Jingles: Victory Lap (first), On the Podium (2nd and 3rd), Well Driven (any finish and time trials), Trophy Time (a cup won) and Last Lap.
- On the last lap the race song comes back a key higher and a little faster. In shops and while paused the music sounds muffled, as if heard from inside. Brick Town's own tune stops while Turbo Town is open and comes back when you leave.
- Follows the sound switch and the grown-ups' music switch. Checked by rendering every song to a file: no clipping, and the tune sits 3-5 dB above the band.
- Tests: every bar adds up, every circuit has a song, tunes stay in a comfortable range, no sour clashes against a chord's root on the beat.

### Weather
- The gate card has weather buttons (pictures and words) for that circuit's weathers; cups pick one of the circuit's weathers by surprise.
- New **Evening** weather (warm sunset light) on Sunny Speedway, Harbour Loop, Sandy Dunes and Windmill Meadows.
- Cloudy: grey sky and clouds. Rain and storm: a darker shiny road, puddles that splash and slow you a little, spray behind every car, rain sound; less grip (already there) and now longer braking (rain 82%, storm and snow 70%). Windy: gusts push the car gently sideways, leaves blow across, wind sound. Fog as before.
- Kept light for tablets: a small particle pool, puddles are flat discs, sound is one looping noise.

## Stage 7 (multiplayer): on hold until the home server is running (from Ben)

Ben asked to leave multiplayer for now and build it on the home server once that is up and running. When it is, pick this up:
- Ebony-Rose and Ezra race together, with computer drivers filling the other places.
- When both are in Turbo Town, one gets a pop-up: "Ebony's here, do you want to race?" (or "Ezra's here...").
- No typed chat. Everything goes through the home server only (a hand-written WebSocket, no new packages), with the server counting laps and places. Real players are clearly marked; computer drivers keep their robot badge.
- The Race Club building in town is where this will live (its card already says family racing is coming).
Stage 8 (final testing) follows, including two devices connected.

## Phone performance (same approach as Comet Couriers)

Phones were running hot, so Turbo Town now draws much less each frame:

- Battery saver caps the town and races at 30 frames a second (was 60). Shadows stay on: the cars need them.
- Scenery that looks the same is joined into fewer pieces (`mergeStatic`). Busy colours are split into 80-unit patches, so pieces off screen are skipped, and small far patches (beyond 220 units) are hidden (`cullFar`). The road keeps its name so the wet-road look still finds it.
- Thin rounded boxes (leaves, trims) become plain boxes; round shapes use fewer facets.
- Each car is joined into a few pieces as it is built; wheels stay separate so they still turn (`userData.anchor`, see `art/joinCar.ts`).

Measured in a phone-size browser window (not on a real phone), time trial with only the player car:

| Place | Draw calls before | after | Triangles before | after |
|---|---|---|---|---|
| Town | 465 | 331 | 835,060 | 537,558 |
| Sunny | 358 | 231 | 538,900 | 354,820 |
| Harbour | 365 | 227 | 474,594 | 321,242 |
| Pinewood | 359 | 228 | 409,276 | 298,782 |
| Dunes | 357 | 233 | 587,626 | 310,252 |
| Frosty | 338 | 199 | 298,898 | 236,332 |
| Volcano | 359 | 210 | 379,452 | 278,354 |
| Brick City | 384 | 234 | 465,384 | 327,340 |
| Jungle | 368 | 230 | 1,799,214 | 289,168 |
| Meadows | 362 | 234 | 503,932 | 311,520 |
| Starlight | 348 | 187 | 346,108 | 273,120 |

Rainy harbour race with 5 rivals: 1,893 to 941 draw calls. Race car 137 to 64 pieces, rival car 231 to 69. Rain and clouds are still the heaviest part.

### The budget, and the check that holds it

`npm run turbo-perf` opens the town and a race on every circuit (five computer drivers, the heaviest weather, 667 x 375, Battery saver on), counts what is drawn, and fails if anywhere is over. This repo has no CI, so run it after adding anything to Turbo Town. If `npm run dev` is already running, add `-- --url http://localhost:5173/`. `-- harbour --why` measures one place and lists its heaviest parts.

- Town: at most 330 draw calls and 550,000 triangles (the worst of seven spots).
- Each race: at most 260 draw calls and 400,000 triangles.
- Pictures: at most 48 MB in all, as an estimate.

Before this change a rainy harbour race with all five rivals close by took 669 draw calls and 1,529,546 triangles, and the jungle 674 and 1,427,876. Nearly all of it was the cars, at about 150 pieces each. Now each car is joined into five to eight pieces as it is built (`art/joinCar.ts`): the shine, metal and glow of each part are painted onto its corners, so one material wears them all. Cars you look at from further away are built with fewer facets (`FINE` in `art/vehicles.ts`).

| Place | Weather | Draw calls | Triangles | Pictures |
|---|---|---|---|---|
| town |  | 239 | 348,042 | 12.3 MB |
| sunny | cloudy | 210 | 309,380 | 6.3 MB |
| harbour | rain | 203 | 312,994 | 7.1 MB |
| pinewood | rain | 196 | 280,664 | 7.1 MB |
| dunes | wind | 196 | 290,132 | 6.6 MB |
| frosty | snow | 166 | 223,236 | 6.5 MB |
| volcano | fog | 185 | 246,538 | 6.2 MB |
| brickcity | rain | 211 | 306,560 | 6.5 MB |
| jungle | heavyrain | 205 | 284,880 | 7.2 MB |
| meadows | wind | 208 | 301,344 | 6.9 MB |
| starlight | space | 155 | 274,994 | 6.6 MB |

The rivals are picked at random, so a race can vary by about 20 draw calls. These are counts from a browser on a computer, not speeds from a real phone.

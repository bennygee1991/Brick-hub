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

## Stage 3: the town you drive around (built, waiting for the go-ahead to commit)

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

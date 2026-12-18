# Comet Couriers: Galaxy Adventures — Stage 1 audit and plan

Brief: "Comet Couriers: Galaxy Adventures" (10 Dec). This page is Stage 1: what exists today, what can be kept, and how the twelve stages fit the house rules. Nothing in the game has been changed for this brief yet.

The Game Worlds brief (section 3) also covers Comet Couriers. Its ideas of a flight-assist mode, a living galaxy and gentle hazards are used here. Its real-Solar-System map is left out, because the Galaxy Adventures brief asks for an invented galaxy.

## What exists today (audit)

Checked by reading all of `src/games/comet/` (about 2,400 lines) and `tests/comet.test.ts`, and by playing the start of the first job in the browser at phone size (844 × 390, emulated touch; not a real phone). There were no errors.

| Area | Today | Keep? |
| --- | --- | --- |
| Engine and drawing | Three.js through the shared `createStage`: toy look, shadows, Battery saver frame caps, shared pause card | Keep |
| The world (`system.ts`) | The **Sparkle System**: Jellybean (Courier HQ), Hootle Moon (owls), Fizz (sea world with whales), an asteroid belt, a far Sun, the Magpie comet nest, and three "Soon" worlds (Snowglobe, Gizmo, Toastie). Everything flies on one flat plane. | Keep. It becomes the home region, and the "Soon" worlds become doors to the new ones. |
| Flight (`flight.ts`) | Always cruises forward. The stick turns; Go and Brake (or up and down) change speed; Boost. Rocks bounce you away and nothing can crash. Chase camera, glowing trail, tow rope. No momentum, pitch or roll; the ship banks for show only. | Keep as **Flight Assist**. Add momentum and per-ship handling. |
| Ship (`ship.ts`, `hangar.ts`) | One ship, the **Little Dipper**: a tin rocket with the child's animal in a bubble helmet. Paint, trim, sticker. Upgrades to engine, cargo bay and bubble beam, bought with stars. The hangar is a card over the flying scene. | Keep. The Little Dipper becomes the first starter ship, and the hangar card becomes a real place. |
| Jobs (`jobs.ts`) | 18 jobs from Gran Galaxy: deliveries, ring races against Zip and Zap, towing the space bus, Magpie chases with the bubble beam, the Magpie nest, post rounds. 1 to 3 stars by time; jobs open one at a time. | Keep all 18 as the **Sparkle Story**, and add a job board of repeatable deliveries. |
| Extra mode (`patrol.ts`) | Asteroid Patrol: the old Star Patrol shooter. | Keep. |
| HUD (`hud.ts`) | Stars, job chip with clock, "Beat Leo" times, a radar, Pause, a stick, Bubble and Boost, Brake and Go. | Keep the layout. Tidy it for the brief (see below). |
| The mission bubble | The M8 phone screenshot shows a huge speech bubble over the stick and ship. The HUD polish pass has since made it a small card at the top with a close button. It still covers the space just ahead of the ship for a few seconds. | Move it into the job chip area; see Stage 2. |
| Saving (`progress.ts`) | `profile.games.comet`: ship, upgrades, stars, best stars per job, worlds visited, deliveries, Patrol best. Saved per child and copied to the home server with the rest of the player. | Keep. Grows a fleet, credits and a company. |
| Rewards | Brick Town coins after each job, added on the tablet. Stars stay inside Comet. | Credits move to a server-checked wallet, as in Turbo Town. |
| Multiplayer and server | None in Comet. The home server already has Turbo Town's checked wallet (`/turbo`: race tokens, no double buys, no negative balance), with an on-device wallet when the server can't be reached. | Reuse the same pattern for Comet credits. |
| Tests | Jobs, stars, unlock order, upgrades, mending a broken save, the old Star Patrol high score, village unlocks. | Keep, and add more. |

## How the brief fits the house rules

- **Original look only.** No ships, characters, logos or music from other games. The cast stays our own: Nova, Gran Galaxy, Zip and Zap, Captain Glint and the Magpies, the owls, whales and penguins.
- **Credits are game money only.** They are earned by playing, never bought, and kept separate from Brick Town coins, as in Turbo Town.
- **The server checks money.** Deliveries get a token when they start. The server checks the time and route is possible before paying, and refuses double buys and negative balances. When there is no home server, the wallet lives on the device under the same rules (this is how Turbo Town already works).
- **Multiplayer is the family only, and waits for the home server**, as agreed for Turbo Town. Stage 11 is planned but not built until the server is running.
- **No crashing, no running out of fuel, no losing cargo for good.** A knocked parcel gets a dent and a lower grade, never a failed job. Hazards always show a warning first.
- **Younger child (Year R):** Flight Assist on, auto-go, no clocks shown, picture-first cards.
- Ticket time and the pause card work as in every other game.

## Look (agreed 11 Dec)

Grown-up spaceflight feel, kept bright and friendly. The feel comes from big space-trading games in general; no ship, station, logo or screen design is copied from any one game.

- **Scale:** huge planets and stations, so the ship feels small. Space dust streams past at speed. A short streak effect plays when you boost.
- **Colour:** bold nebulae in pink, teal and violet; coloured sunlight; bright, glowing engine trails.
- **Ships:** sleek, angular, made from panels, with glowing engine vents and running lights. The Little Dipper stays round and toy-like, as the friendly starter.
- **Stations:** big rotating rings and spoked wheels with a lit docking mouth and guide lights.
- **HUD:** glowing glass panels with a target bracket round the destination and a distance readout. Big, round, child-sized buttons stay.

## Job board

A board at Courier HQ (later also at Comet Central) with a fresh set of jobs every day, alongside Gran Galaxy's story jobs. Each job card shows a picture of the cargo, where it goes, its size and its pay. Jobs can be flown again and again. The board grows as new regions open.

## The galaxy (built bit by bit)

The flat flying plane stays: children never get lost upside down. Height is added for show (swoops, banking, flying low over planets), not as a third control axis. Each region is its own flying area, so only a few worlds are drawn at once. Regions are joined by **Star Lanes**: glowing tunnels you fly into to cross to the next region.

| Region | What it is | From the brief |
| --- | --- | --- |
| **Sparkle System** | Home. Jellybean, Hootle Moon, Fizz, the Magpie nest. | Kept as it is. |
| **Comet Central** | A big spaceport you fly into and dock at. Inside you drive a little hover-cart between the docking bay, Courier Office, Hangar, Showroom, Cargo Terminal, Mission Control, Workshop and Race Desk. | Main spaceport and HQ. |
| **Planet Bloom** | A lush farming world with alien towns and forests. | |
| **Crystal Cove** | An ice world with ice caves, snowstorms and a research station. | Replaces the "Snowglobe" soon-world. |
| **Redrock** | A desert world with dust storms, canyons, mining towns and outposts. | Replaces "Toastie". |
| **Neon Nova** | A city planet with neon towers, a big spaceport, high-value deliveries, racing and tech shops. | Replaces "Gizmo". |
| **Astro Mining Zone** | Asteroid fields, mining stations and heavy freight. | |
| **Galaxy Edge** | Unknown planets, rare finds, harder jobs and special ships. | |

## Stages (each one stops and is shown before the next)

1. **Audit** (this page).
2. **Flight and controls.**
   - A ship model with stats: top speed, acceleration, turning, handling, cargo space, shield, fuel efficiency, boost.
   - Momentum and drifting.
   - Flight Assist (today's feel) and Pilot mode (more drift, manual braking), saved per child.
   - Stick sensitivity.
   - HUD: objective and destination arrow at the top; stick at the bottom left; Go, Brake and Boost at the bottom right. Tutorial tips become small chips that never cover the ship.
   - The new look in the Sparkle System: nebula sky, space dust, engine trails, target bracket.
   - The first **job board** at Courier HQ.
3. **Explorable space.** Star Lanes and the region map. Comet Central and Planet Bloom as the first two new regions. Nebulae, meteor showers and space debris, kept light for tablets.
4. **Comet Central inside.** Dock at the spaceport and drive the hover-cart between rooms. The Hangar shows the ships you own, life size, with a turntable.
5. **Deliveries and cargo.**
   - A job board.
   - Cargo types: parcels, fragile, heavy, medical, food, rare finds, science kit, rush jobs.
   - Loading at the Cargo Terminal; heavy cargo makes the ship slower.
   - Landing pads and docking ports.
   - Grades from time, cargo condition and route.
   - Pay in credits, plus reputation.
6. **Showroom, buying and upgrades.**
   - About ten original ships across six kinds: starter, fast courier, heavy cargo, racer, explorer, special.
   - Inspect, spin and compare.
   - Buy with credits through the server-checked wallet.
   - Owned ships are kept; pick the active ship; upgrades in the Workshop.
7. **More worlds.** Crystal Cove, Redrock, Astro Mining Zone, Neon Nova and Galaxy Edge, each with its own weather: dust storms that cut how far you can see, solar storms that make the radar fuzzy, ice storms, pulls from planets' gravity, and bumpy flying in atmospheres.
8. **Company progression.**
   - Ranks: Rookie Courier, Junior Pilot, Professional Courier, Senior Pilot, Fleet Commander, Galaxy Courier Legend.
   - HQ upgrades, more fleet bays, computer pilots you hire who fly jobs while you play, bigger contracts and regional contracts.
9. **Space racing.**
   - Circuits round planets and through asteroids, time trials, checkpoints in order, timers, places, boost zones.
   - Computer rivals (Zip, Zap and new racers), ship classes so races are fair, and championships.
10. **Customisation.** Pilot suit, helmet, colours, badges. Ship paint, decals, lights, engine trails and wings. Rare items from achievements.
11. **Multiplayer (on hold until the home server is running).**
    - See the other child in the same region; fly together; deliveries done as a team; family races with a synced start; visit each other's hangar.
    - Real players are clearly marked; computer pilots are labelled.
    - Hand-written WebSocket to the home server only, no new packages; the server checks results. Shared with Turbo Town's Stage 7.
12. **Final testing**:
    - phone, tablet and desktop sizes;
    - touch and keyboard;
    - saves and purchases kept after reload;
    - load time under 5 s;
    - an original Comet soundtrack using the Turbo Town music engine.

Only devices actually tested are claimed.

## The game loop

1. **Start with a little ship.** The Little Dipper, or one of two other starter ships, each in the child's colours.
2. **Take jobs.** From Gran Galaxy's Sparkle Story, or from the job board at Comet Central.
3. **Fly, land and deliver.** Earn credits, reputation and stars.
4. **Upgrade and buy.** Spend credits in the Workshop and Showroom. Every ship you buy is kept, and the fleet grows.
5. **Grow the company.** Rank up, upgrade HQ, hire pilots, and open new regions and bigger contracts.
6. **Race and explore.** For prizes, rare finds and special ships.

## Risks and how they are handled

- **Old saves:** new fields sit inside `games.comet`, and `cometSave()` keeps mending old saves. A test loads a v1 save. Stars already earned convert into starting credits, so nobody loses anything.
- **Speed on phones:** one region drawn at a time, instanced rocks, light weather effects, and Battery saver respected.
- **Too big for one go:** each stage leaves the game playable, and the plan is updated at each stop.

## Decisions

Agreed on 11 Dec: each stage is shown, and committed only with a yes. The plan was committed on the same day. The Little Dipper stays as the first starter, and the Sparkle System stays as the home region. Both were my recommendations, and neither has been objected to so far.

## Stage 2: flight, the new look and the job board (built 11 Dec, committed)

### What changed

- **Flight** (`flight.ts`):
  - Ships now have momentum. Each ship has a handling sheet (acceleration, turning, grip), and a better engine picks up speed faster.
  - **Flight Assist** (the default) flies just as before.
  - **Pilot** mode starts still. Hold Go to speed up. Let go and the ship keeps coasting; it slides sideways in turns until you brake.
  - Stick sensitivity: Gentle, Normal or Quick.
  - Both settings are saved for each child, and old saves get Flight Assist and Normal.
- **Flying card:** a Flying button at Courier HQ opens it, with picture tiles for the mode and for the sensitivity.
- **The new look** (`look.ts`):
  - a painted nebula sky in pink, teal and violet;
  - a giant ringed planet far away for scale;
  - space dust that streams past and stretches into streaks when you boost;
  - a glowing engine trail that turns teal on boost.
- **HUD:**
  - Glowing corner brackets round where you're going, with the distance (for example "820 m" or "2.3 km"). When the target is off screen, the bracket waits at the edge of the screen on that side.
  - Tips from Nova and the cast now sit low in the middle, under the ship, so they never cover the space ahead.
- **Job board** (`board.ts`): opens from Courier HQ once the first job (the cake) is done.
  - Four deliveries a day; the same board all day.
  - Each card shows the cargo picture, from-planet → to-planet, the name, and how many boxes it needs.
  - Rush jobs (a clock badge, one bonus star) and fragile jobs (a glass badge; each rock bump knocks a star off, never below 1).
  - At most one rush job and one 2-box job a day. A 2-box job needs the bigger cargo bay, and Nova says so.
  - Times for stars match Gran Galaxy's jobs.
  - Each board job pays its stars once a day, and can be flown again for fun.
- Gran Galaxy's 18 story jobs, the hangar and Asteroid Patrol are unchanged.

### Checked

- `tsc` clean. All 43 test files pass (683 tests), including 10 new ones in `tests/cometGalaxy.test.ts`: Assist and Pilot flight, sliding, engine handling, the board, star pay, and saves for each child. `vite build` passes.
- In the browser at phone size (844 × 390, emulated touch; not a real phone):
  - the ship flew into the HQ ring and the HQ card opened with Job board and Flying;
  - the board opened, and the 2-box job was greyed out with a 1-box cargo bay;
  - Pilot mode: still at 0, 26.9 after holding Go, still 26.9 while coasting, 0 after Brake;
  - a board job was flown to the end on autopilot: "Delivered!", +3 stars, paid once, recorded as done for the day;
  - no page errors. The only console messages were the game failing to reach the home server, which was not running.
- Loading to the Comet menu took about 2.3 s on the development server.

![Flying with the new look](screenshots/cc2-flying.png)
![Boosting on a board job](screenshots/cc2-boost-job.png)
![Courier HQ](screenshots/cc2-hq.png)
![Job board](screenshots/cc2-board.png)
![Flying settings](screenshots/cc2-flying-settings.png)

### Not done yet

- Ship stats in the hangar (Stage 6).
- Credits instead of stars (Stage 6).
- Heavy cargo changing handling (Stage 5).
- New ships, Comet Central and the new regions (Stages 3 to 7).

## Stage 3: Star Lanes, Comet Central and Planet Bloom (built 11 Dec, committed)

### What changed

- **Regions** (`regions.ts`): the galaxy now has three places to fly. Each is its own flying area, and only one is drawn at a time.
  - **Sparkle System**: as before, plus a Star Lane gate and two finds.
  - **Comet Central**: a huge spaceport.
    - A great wheel of habitat pods turns slowly below you, and a central spire rises through the flying plane with a lit docking mouth.
    - Lines of chasing approach lights lead in. Seven traffic ships circle high above.
    - Floating cargo crates (space debris that bounces you away) and marker buoys.
  - **Planet Bloom**: a big farming planet, about three times the size of Jellybean.
    - Forests, ponds, striped fields, little towns of dome houses, and Bloom Market at the top with stalls and bouncing Bloomlings (new friendly characters).
    - A leafy ring, a little moon called Petal, drifting seed pods that bounce you gently, and its own sun.
- **Star Lanes:** glowing gates with a swirling portal.
  - Fly in and you rush through a tunnel of coloured rings, then arrive in the next region, flying away from its gate.
  - The lanes join Sparkle System ↔ Comet Central ↔ Planet Bloom. They open after the first delivery (the cake job); before that, Nova explains why.
- **Galaxy map:** a new map button at the top (shown once the lanes are open).
  - Each region shows how many of its finds you have discovered, and the five regions to come show as "soon".
  - Tap a region and the bracket and trail lead you there, Star Lane by Star Lane.
- **Docking at Comet Central:**
  - The approach lights glow orange while you line up, and green when you are lined up and slow enough.
  - With Flight Assist (or Easy), the ship lines itself up and slows down for you.
  - In Pilot mode you line up yourself. Arriving too fast or crooked bounces you off with a word from Skye, the dockmaster (a new character). A bounce never turns into a dock.
- **Place cards:**
  - Comet Central has the Hangar and Flying, Planet Bloom has a hello from the Bloomlings, and both show the finds for that region.
- **Finds:** eight hidden things to discover: two in the Sparkle System, three at Comet Central, three at Planet Bloom.
  - Examples: a floating teapot, an old satellite, a giant space flower, a tiny comet.
  - Nova says when you are close. Each find gives +1 star and a short fact, and is saved.
- **Meteor showers** at Comet Central and Planet Bloom every minute or two (and soon after you first reach Bloom). They are always far from the ship, and Nova says so.
- **Look:** each region has its own sky colours. The far ringed giant is hidden at Planet Bloom, which has its own big planet.
- **Saves:** regions visited and finds, saved separately for each child. Old saves start with none.

### Checked

- `tsc` clean. All 43 test files pass (685 tests), including new ones for the route through the lanes and for region and find saves. `vite build` passes.
- In the browser at phone size (844 × 390, emulated touch; not a real phone):
  - opened the galaxy map and chose Comet Central;
  - flew (on autopilot) through the Star Lane and arrived;
  - Flight Assist docked by itself from the approach, and the Comet Central card opened;
  - Pilot mode: boosting in was bounced off with "too fast to dock", and a gentle, lined-up approach docked;
  - map to Planet Bloom: a meteor shower started, the ship landed through the ring, and the Bloom card opened;
  - flew over the giant space flower: +1 star, saved as found;
  - map back to the Sparkle System through two Star Lanes;
  - no page errors.
- Comet Central and Planet Bloom are built the first time you fly there (about 30 ms each in the test browser), so the game still starts as fast as before.

![Galaxy map](screenshots/cc3-map.png)
![Star Lane](screenshots/cc3-star-lane.png)
![Arriving at Comet Central](screenshots/cc3-central.png)
![Docking assist](screenshots/cc3-docking.png)
![Docked](screenshots/cc3-docked.png)
![Planet Bloom](screenshots/cc3-bloom.png)
![A find](screenshots/cc3-find.png)

### Not done yet

- Inside Comet Central: offices, showroom, cargo terminal, mission control (Stage 4).
- Jobs at Comet Central and Planet Bloom (Stage 5).
- Planetary weather such as dust and ice storms (Stage 7).

## Stage 4: inside Comet Central (built 11 Dec, committed)

### What changed

- **Going inside:** docking at Comet Central now takes you inside the station instead of showing a card. You ride a hover-cart round a big round hall under a glass dome, and you can see the nebula through the dome.
- **The hover-cart:** your animal sits in it, in your own colours.
  - The stick steers. Go (or stick up) drives, and Boost goes faster.
  - Brake backs up. Let go and the cart stops by itself.
  - The wall, the info desk and the planters stop the cart gently.
  - The Go and Brake pedals show inside. The Bubble button is hidden there because it does nothing.
- **Eight bays round the wall.** Each has a picture sign and a glowing pad on the floor. Roll onto a pad to use it; roll off and back on to use it again.
  - **Docking Bay:** back to your ship, flying out of the dock. There is also a ship button at the top of the screen that does the same from anywhere in the hall.
  - **Hangar:** your ship on a turntable behind a big window, with two empty turntables ("room for more ships"). The paint and upgrades panel opens here, and the turntable ship changes as you paint it.
  - **Mission Control** has three choices:
    - **Job board:** pick a job and you fly out. The job starts when you come through the Star Lane home to the Sparkle System, where the jobs are, so the clock is fair.
    - **Galaxy map:** plan a trip.
    - **Gran's jobs:** go home for the story jobs. Shown only while some are left.
  - **Courier Office:** your courier card, with your rank and how many more deliveries to the next one, plus deliveries, stars, story jobs, finds, places and your Asteroid Patrol best.
  - **Showroom, Cargo Terminal, Race Desk and Pilot Shop:** closed shutters marked "Opening soon". Skye says what is coming. They open in Stages 5, 6, 9 and 10.
- **People:**
  - Skye, the dockmaster, stands at the info desk in the middle, under a slowly turning hologram of the galaxy.
  - Two Bloomlings, a penguin, a purple owl and Zip in a saucer wander about. They turn to look at you and say hello when you drive up.
- **Ranks:** Rookie Courier, Courier (10 deliveries), Senior Courier (25) and Star Courier (50). Replaced in Stage 8 by six ranks from reputation.
- The old Comet Central card is gone. Planet Bloom still uses its landing card.

### Checked

- `tsc` is clean, and `vite build` passes.
- All 44 test files pass (691 tests). The new tests cover:
  - the ranks;
  - the eight bays;
  - a pad opening only once until you roll off it;
  - the wall and desk stopping the cart;
  - the cart stopping by itself and Brake backing up.
- In the browser at phone size (844 × 390, emulated touch; not a real phone):
  - Flight Assist docked by itself and took the ship inside, in about 5 s from the approach.
  - I drove the cart with the keyboard to the Hangar, Mission Control, the Courier Office and the Showroom shutter. Each opened or spoke as it should.
  - The Go pedal drives the cart, it stops by itself, Brake backs up, and the Bubble button is hidden.
  - The ship button at the top took me back to the ship. Docking again went back inside, and backing onto the Docking Bay pad left again.
  - Taking a job at Mission Control flew me out. Going through the Star Lane home started that job in the Sparkle System.
  - Quitting and starting the game again while inside worked.
  - There were no page errors.
- The hall is built the first time you dock, which took about 55 ms in the test browser. The game still opens to its menu as fast as before.

![Inside Comet Central](screenshots/cc4-inside.png)
![The Hangar](screenshots/cc4-hangar.png)
![Mission Control](screenshots/cc4-mission.png)
![The job board from Mission Control](screenshots/cc4-board.png)
![Courier Office](screenshots/cc4-office.png)
![A closed shutter](screenshots/cc4-showroom.png)

### Not done yet

- **Jobs that start at Comet Central and Planet Bloom.** Board jobs still run between the Sparkle System planets (Stage 5, with the Cargo Terminal).
- **More ships to fill the empty turntables.** Buying ships with credits comes in Stage 6, with the Showroom and server-checked credits.
- **Walking about on foot.** Inside is by hover-cart only for now.

## Stage 5: cargo contracts and credits (built 11 Dec, committed)

### What changed

- **The Cargo Terminal is open** inside Comet Central. Its pad shows the day's six contracts.
  - Each contract shows: the cargo, where it goes, how many crates, any tags (rush, heavy, fragile), and the pay in credits.
  - The contracts are the same on every tablet and on the home server, and change each day. Each one pays once a day.
  - Every place gets at least one contract, and no two contracts carry the same cargo to the same place.
  - Contracts with more crates than your cargo bay holds are greyed out, and Skye says to upgrade the bay in the Hangar.
- **Seven kinds of cargo**, each with its own crate picture and 3D crate:
  - parcels;
  - glass lanterns (fragile);
  - moon rocks (heavy);
  - medicine (often a rush job);
  - star-fruit;
  - rare crystals (fragile);
  - a science kit (heavy and fragile).
- **Loading:** you tap each crate to load it into your ship's hold, which shows the slots your cargo bay has. Launch lights up when everything is in. The crates then hang under your ship.
- **Flying the contract:**
  - The bracket leads you through the Star Lanes to the place, then to its landing ring or landing spot.
  - The top of the screen shows the cargo, where it's going, the clock, and a cargo condition bar.
  - **Heavy cargo makes the ship slower.** With two crates of moon rocks it cruised at 20 instead of 26 in the browser check.
  - **Fragile cargo** loses condition each time you bump something, and Nova warns you. Other cargo loses a little.
- **Unloading and grade:** the crates come out one by one. Then you see your time (on time or not), the cargo condition, and whether you took the best route.
  - The grade is "Super", "Great" or "Delivered!". A finished delivery always pays something.
  - You get credits and reputation, then the usual results screen with stars and town coins.
  - The orange button on the results screen sends you back to Comet Central for more cargo.
- **Credits and reputation (the wallet):**
  - The home server keeps the wallet and works out the pay itself. When cargo is loaded, it gives out a one-time ticket for that delivery.
  - At the end it checks the delivery could really have happened:
    - the time is at least the fastest possible flight;
    - the real time that passed since loading is at least that long too;
    - the route used every Star Lane it needs;
    - the condition is between 0 and 1;
    - the ticket belongs to this player and hasn't been used.
  - Most a player can earn in a day: 1,500 credits.
  - With no home server (a phone away from home), the wallet lives on that device with the same rules, as in Turbo Town. Anything kept on a device can be changed by someone who knows how, so only the home server's wallet is protected.
- **Where credits show:**
  - a credits pill appears at the top once you've earned some;
  - the Cargo Terminal shows your credits and reputation;
  - the Courier Office card now has Credits and Reputation tiles.
- **What credits are for:** credits buy ships in Stage 6. Stars still pay for the Hangar upgrades (until Stage 6, when the Workshop takes credits).
- Every cargo delivery counts towards your courier rank.

### Checked

- `tsc` is clean for the game and the home server, and `vite build` passes.
- All 46 test files pass (699 tests). The new tests cover:
  - the places and Star Lanes match the game;
  - routes through the lanes;
  - a day's contracts are the same everywhere and fair, checked over 28 days;
  - grades;
  - made-up deliveries are refused;
  - pay, the daily limit and a new day;
  - the device wallet;
  - the home server over HTTP. It works out the pay itself and ignores a "credits" number sent by the game. It also refuses:
    - a delivery ended too soon after loading;
    - another player using your ticket;
    - being paid twice;
    - a second delivery of the same contract on the same day.
- In the browser at phone size (844 × 390, emulated touch; not a real phone), using the device wallet because the dev server has no home server:
  - drove the cart onto the Cargo Terminal pad, picked a contract, tapped the crate in, and launched;
  - autopilot flew it through the Star Lane to Jellybean;
  - it was graded "Super delivery!" and paid 130 credits and 1 reputation;
  - the credits pill showed 130 afterwards;
  - heavy cargo cruised slower (20.3 against 25.9);
  - bumping the spire with fragile cargo dropped its condition and Nova warned about it;
  - no page errors.
- Not checked in the browser: the game talking to a running home server. The server's side is covered by the HTTP tests above.

![Cargo Terminal](screenshots/cc5-terminal.png)
![Loading](screenshots/cc5-loading.png)
![Loaded](screenshots/cc5-loaded.png)
![Flying the cargo](screenshots/cc5-flying.png)
![Fragile cargo bumped](screenshots/cc5-fragile.png)
![Delivery report](screenshots/cc5-report.png)
![Results](screenshots/cc5-results.png)

### Not done yet

- **Contracts that start somewhere else.** Every contract picks up at Comet Central for now; pick-ups at Planet Bloom and the Sparkle System could come later.
- **Docking ports at the destination.** Deliveries land through rings and landing spots, plus the dock at Comet Central. New stations with their own docks arrive with the new worlds in Stage 7.
- **Spending credits.** That comes in Stage 6, with the Showroom.

## Stage 6: Showroom, buying and upgrades (built 11 Dec, committed)

### What changed

- **The Showroom is open** inside Comet Central, behind a big window like the Hangar's. Inside is a big turntable under a spotlight.
- **Ten original ships in six kinds.** Each one is built from the same toy-rocket parts in a new shape: needle noses, swept or delta wings, twin engines, cargo pods, halo rings and stripes.

  | Ship | Kind | Credits | Reputation needed | Good at |
  |---|---|---|---|---|
  | Little Dipper | Starter | free | 0 | everyone's first ship |
  | Swift Sparrow | Fast courier | 600 | 0 | quick, 1 crate |
  | Moon Mule | Heavy cargo | 800 | 0 | slow, 3 crates |
  | Pathfinder | Explorer | 1,000 | 3 | sharp turns, better bubble beam |
  | Comet Dart | Fast courier | 1,100 | 5 | fast, 2 crates |
  | Zoomtail | Racer | 1,300 | 6 | quick to speed up |
  | Bumble Barge | Heavy cargo | 1,500 | 8 | 4 crates |
  | Nebula Nomad | Explorer | 1,700 | 10 | best turning |
  | Star Streak | Racer | 2,200 | 14 | the fastest |
  | Rainbow Glider | Special | 3,000 | 25 | good at everything |

- **In the Showroom you can:**
  - flick through the ships with big arrow buttons;
  - watch each one turn on the turntable, or drag across the screen to spin it yourself;
  - see each ship's kind and four picture bars: speed, turning, cargo and bubble beam. A dark marker on each bar shows the ship you fly now, so you can compare, and a bar turns green where the new ship is better;
  - see the price in credits, and a padlock with the reputation needed if it's locked;
  - buy it. The ship you buy goes straight on and is ready to fly. Ships you don't own show in their own showroom colours; ships you own show in your paint.
  - If you can't buy a ship yet, Skye says why ("You need 100 more credits", or "needs 14 reputation, deliver more cargo"). Nothing is bought.
- **The Hangar** has two new tabs:
  - **Your ships:** a picture of every ship you own. Tap one to fly it.
  - **Workshop:** engine, cargo bay and bubble beam upgrades for the ship you're flying, paid in credits now. Each ship keeps its own upgrades. They cost more on dearer ships and for the top level (from 120 credits on the Little Dipper).
  - Your other ships sit on the two side turntables (they were empty before).
- **Your old stars become credits, once.** The first time the wallet loads, each unspent star becomes 10 credits (up to 300 stars). The Little Dipper keeps the upgrades bought with stars. Nova says how many credits you got. Stars stay on the courier card as a score.
- **The ship you fly is the one you picked** everywhere: flying, cargo space for contracts and the job board, the bubble beam in the magpie jobs, and the ship parked by your house in Brick Town.
- **The wallet checks every sale.** The home server (or the device wallet when there's no home server) checks you own the ship, have the credits and the reputation. The price comes from its own list, not from the game. Turning old stars into credits only works once.
- On short phone screens, the Hangar and Showroom panels squeeze to fit: the tabs and the Fly button share a row, and the stats sit in two columns. The thumb stick hides while a Hangar, Showroom or desk card is open.

### Checked

- `tsc` is clean for the game and the home server, and `vite build` passes.
- All 47 test files pass (716 tests). The new tests cover:
  - ten ships, six kinds, a shape for each, and none faster than the server's speed check, even fully upgraded;
  - the Little Dipper flies exactly as before (26 cruise, 46 boost, and so on);
  - Workshop prices;
  - buying, picking and upgrading, and refusing things you can't have;
  - old stars brought over once, with silly numbers capped;
  - mending a Stage 5 wallet that has no ships;
  - the device wallet;
  - building every ship;
  - the Showroom and Hangar rooms;
  - the Showroom and Hangar panels (buying, a refusal, picking a ship, a Workshop upgrade);
  - the home server over HTTP. The price it charges comes from its own list, even when the game sends a different one.
- In the browser at phone size (844 × 390, emulated touch; not a real phone), using the device wallet because the dev server has no home server. The test player had 150 old stars, star upgrades, and a Stage 5 wallet with 130 credits and 6 reputation:
  - the stars became 1,500 credits (1,630 in all), and the Little Dipper kept its upgrades;
  - drove the cart onto the Showroom pad and flicked through all ten ships;
  - dragged to spin the turntable;
  - Star Streak was locked, and Skye said it needs 14 reputation;
  - bought the Comet Dart (1,630 to 530 credits), and it became the active ship;
  - the Hangar's "Your ships" tab showed both ships;
  - a Workshop engine upgrade cost 230 credits and went on the Dart only;
  - left Comet Central and flew the Dart;
  - no page errors. The only console messages were the expected failed calls to the home server, which isn't running in dev.
- The same run at tablet size (1024 × 768) also had no errors. The room camera steps back on squarer screens so the ship fits.
- Not checked in the browser: buying from a running home server. The server's side is covered by the HTTP tests above.

![Showroom](screenshots/cc6-showroom.png)
![Comparing with your ship](screenshots/cc6-compare.png)
![A locked ship](screenshots/cc6-locked.png)
![Just bought](screenshots/cc6-bought.png)
![Your ships](screenshots/cc6-fleet.png)
![Workshop](screenshots/cc6-workshop.png)
![Flying the new ship](screenshots/cc6-flying.png)
![Showroom on a tablet](screenshots/cc6-tablet.png)

### Not done yet

- **Painting each ship differently.** All your ships wear the same paint for now; paint per ship could come with the Pilot Shop (Stage 10).
- **Selling ships.** You keep every ship you buy.
- **Very short screens:** on a phone held sideways, the third Workshop row needs a small scroll.

## Stage 7: five new worlds and space weather (built 11 Dec, committed)

### The worlds

Each world is its own flying area, reached by a Star Lane gate. Each has a station to land at, a host, three things to find and its own weather.

| World | Lane from | Opens at | Station and host | What's there | Weather |
|---|---|---|---|---|---|
| Crystal Cove | Comet Central | straight away | Crystal Cove Station, the penguins | ice planet, research station, icebergs, ice arches to fly through, northern lights | **ice storms**: snow and gusts that push you sideways |
| Redrock | Comet Central | 2 reputation | Redrock Outpost, Dusty (a meerkat in goggles) | desert planet, canyons, mesas, huts, dust devils, a sun | **dust storms**: thick dust that cuts how far you can see |
| Astro Mining Zone | Comet Central | 5 reputation | Digger Depot, Digger (a mining robot) | Old Lumpy (a huge asteroid), a field of 70 rocks, mining rigs, ore barges, meteor showers | **gravity**: Old Lumpy pulls ships towards it |
| Neon Nova | Comet Central | 8 reputation | Neon Spaceport, Zip and Zap | a city planet with 160 neon towers, glowing roads, picture billboards (no words), busy traffic | **bumpy air** low over the city, and gales with rain |
| Galaxy Edge | Planet Bloom | 12 reputation | Edge Outpost, the space whale | the Gravity Bubble, three odd planets, a sparkle curtain, space jellyfish | **solar storms** that make the radar fuzzy, and the Bubble's pull |

### Weather

- Storms come and go: a calm spell (35–55 s), a storm (20–28 s) that builds up and eases off over a few seconds, then calm again. Each visit starts calm.
- Nova says when a storm starts and ends, with a tip (steer into the wind, follow the bracket). A small weather badge appears next to the credits while it lasts.
- Weather only nudges. All the pushes together (wind and gravity) are capped at 9. The slowest ship, the Moon Mule, cruises at 22, so you can always fly out. Nothing in a storm hurts the ship or the cargo.
- Weather switches off inside Comet Central, in Star Lanes and in the Hangar.
- Bumpy air gives the steering a small wobble and moves the camera gently (a fraction of a unit), not a hard screen shake.

### Reputation locks

- Locked gates show a padlock. Flying into one bounces you back, and Nova says how much reputation it needs ("Neon Nova opens when you have 8 reputation...").
- The Galaxy map shows all eight places and every Star Lane. Locked worlds show a padlock and the reputation needed; open worlds show how many things you've found there.
- The Cargo Terminal now has **8 contracts a day**: 4 to the near places, as before, and 4 to far worlds, easiest first. Far contracts allow 10 seconds more for the weather. A locked one shows the reputation it needs instead of the pay, and Skye explains.
- The home server refuses to load cargo for a world you haven't earned yet ("Needs more reputation"), whatever the game sends.

### Checked

- `tsc` clean (app and server); 48 test files, 723 tests pass; build OK.
- New tests (`cometWorlds.test.ts`):
  - all five worlds build with a station, their finds, the right gates and weather, and survive a minute of updates;
  - every world is reachable through the Star Lanes;
  - reputation locks in the rules;
  - storms come and go, start calm, and `calm()` clears them at once;
  - pushes never go over the cap, even with very strong settings;
  - gravity pulls towards the well, more when closer, not at all outside its range.
- Updated: cargo tests (gates match the worlds, 8 contracts), and a home server test that a far contract is refused without the reputation.
- In the browser at phone size (844 × 390, emulated touch; not a real phone) and tablet size (1024 × 768), with a test player on 6 reputation:
  - Comet Central's gates: Crystal Cove, Redrock and the Mining Zone open; Neon Nova locked. Flying into the Neon Nova gate bounced the ship back and Nova gave the reputation line;
  - the Galaxy map showed the locks and find counts;
  - visited all five worlds (each built in under 0.3 s), started a storm in each and flew through it: snow and wind at Crystal Cove, dust and fog at Redrock, bumpy air at Neon Nova, radar static at Galaxy Edge, the weather badge each time;
  - near Old Lumpy the pull was about 4 and the badge showed gravity;
  - landed at Redrock Outpost and Digger Depot: the right card, host and greeting;
  - going inside Comet Central cleared the fog, tint and badge;
  - no page errors at either size.
- Fixed during the checks: the weather was never switched on in the far worlds; the badge kept an old label when hidden; the tint stayed on after going inside; the landing greeting said "Bloom Market" everywhere.
- Not checked in the browser: flying a whole far-world contract from loading to delivery (the route and grading code is the same as Stage 5's), and a running home server.

![Galaxy map](screenshots/cc7-p-map.png)
![A locked Star Lane](screenshots/cc7-p-locked-gate.png)
![Ice storm at Crystal Cove](screenshots/cc7-p-crystal-storm.png)
![Dust storm at Redrock](screenshots/cc7-p-redrock-storm.png)
![Astro Mining Zone](screenshots/cc7-p-mining.png)
![Bumpy air at Neon Nova](screenshots/cc7-p-neon-storm.png)
![Solar storm at Galaxy Edge](screenshots/cc7-p-edge-storm.png)
![Landing at Redrock Outpost](screenshots/cc7-p-redrock-card.png)
![Galaxy map on a tablet](screenshots/cc7-t-map.png)
![Neon Nova on a tablet](screenshots/cc7-t-neon-storm.png)

### Not done yet

- **Storms are fairly gentle.** The fog and pushes are kept soft for Ezra; they can be turned up if they feel too easy.
- **Far-world jobs on Gran Galaxy's board.** The far worlds have cargo contracts only; story jobs there could come with company progression (Stage 8).

## After Stage 7: Go to fly, and a first ship to pick (11 Dec, committed)

Asked for after trying Stage 7.

- **The ship only moves while you press Go** (or the up arrow, or the stick pushed up). Let go and it glides to a stop in about two seconds; Brake stops it quicker; Boost still zooms. Before, the ship always flew forward by itself. Pilot mode is unchanged (it keeps drifting until you brake). Racing rivals, Zip and Zap still fly themselves.
  - If the ship sits still for 4 seconds, Nova reminds you to hold the green Go button.
  - Docking assist now creeps the ship in at docking speed, since the ship no longer moves on its own.
- **Opening the game:**
  - a new courier goes straight to **Pick your first ship**. There are three, all free: Little Dipper, Swift Sparrow and Moon Mule. Each shows its speed, turning and cargo boxes. Then Gran Galaxy gives the tutorial job (the cake for Planet Fizz) straight away;
  - everyone else goes straight to flying from Courier HQ.
  - The old opening menu (Couriers or Asteroid Patrol) has gone. **Asteroid Patrol** is now a big button on Gran's Job board.
  - The free ship is a once-only wallet action (`starter`), checked by the same rules on the home server: only before your first delivery, only one of the three starters, and the Little Dipper is always kept as well.
- Painting the ship is no longer part of the opening; it's in the Hangar as before.

### Checked

- 48 test files, 725 tests pass; build OK. New tests: the starter ship rule, and the ship staying still without Go, gliding to a stop, and braking.
- In the browser at phone size (844 × 390, emulated touch) and tablet size (1024 × 768) with a brand-new player:
  - the ship picker came up in under 3 s;
  - picked the Swift Sparrow; the tutorial job started with the ship still;
  - no movement in 2 s without Go; holding the Go button flew it; letting go stopped it (on the phone run, fully stopped within 3.5 s);
  - the up arrow flies too;
  - finished the tutorial job; restarted, and a returning player went straight to flying in the Sparrow with no picker;
  - the Job board's Asteroid Patrol button started Patrol;
  - no page errors.
- Not checked on a real phone.

![Pick your first ship](screenshots/cc7b-picker.png)
![Asteroid Patrol on the Job board](screenshots/cc7b-board.png)

## Making Comet Couriers lighter for phones (11 Dec, committed)

Asked for because a phone ran very hot. The game looks and plays the same; the phone just does much less work.

1. **No real-time shadows in Comet.** Space has nothing for them to fall on, and they cost about as much as the picture itself. (Other games keep theirs.)
2. **Still scenery is merged** (`bake.ts`). For about a second after you arrive somewhere, the game watches which things move. Everything that sits still is then merged into a few big shapes, one per colour and patch of space, so the phone draws a few hundred fewer things each frame. Things that move (spinning gates, bobbing finds, traffic, Zip and Zap) stay as they are; still things sitting on something that turns (trees on a planet) are merged onto it, so they still turn with it. A safety net puts a patch back as it was if anything in it moves, hides or shows later. Padlocks, the bird's nest and the empty Hangar bays are marked to be left alone.
3. **Lighter shapes.** Spheres, rounded boxes, cylinders, cones and rings get only as many facets as their size needs (a pebble doesn't need as many as a planet). Glowing colours are now shared, so more of them can merge, and each jellyfish's six tentacles are one shape.
4. **30 frames a second in Battery saver.** Battery saver is on by default on phones and tablets. Comet now draws 30 frames a second there instead of 60; with Battery saver off (in the grown-ups' settings) it is still 60.
5. **Small things far away aren't drawn:** small merged details and small glows more than 240 away from the camera.

### Measured

In a test browser at phone size, after each area had settled. These are draw calls and triangles per frame, not readings from a real phone.

| Area | Draw calls before | after | Triangles before | after |
|---|---|---|---|---|
| Sparkle System | 768 | 236 | 193,000 | 86,000 |
| Comet Central | 438 | 190 | 189,000 | 70,000 |
| Planet Bloom | 950 | 222 | 194,000 | 62,000 |
| Crystal Cove | 335 | 155 | 99,000 | 48,000 |
| Redrock | 335 | 170 | 109,000 | 52,000 |
| Astro Mining Zone | 262 | 155 | 112,000 | 56,000 |
| Neon Nova | 1,036 | 181 | 532,000 | 155,000 |
| Galaxy Edge | 276 | 175 | 91,000 | 50,000 |
| Inside Comet Central | 298 | 148 | 208,000 | 80,000 |

On top of that: no shadow drawing, and half as many frames in Battery saver. Together that should be several times less graphics work per second in every area, though only a real phone can say how much cooler it runs.

### Checked

- 49 test files, 728 tests pass; build OK. New tests (`cometBake.test.ts`): still things merge and moving things don't; things on a turning planet merge onto it; a patch is undone when something in it moves or hides; small shapes get fewer facets, big ones are left alone.
- Before-and-after pictures of Comet Central, Planet Bloom, Neon Nova, Redrock and inside Comet Central look the same.
- Re-ran the Stage 7 and new-player checks in the browser: storms in all five worlds, the locked Neon Nova gate, landing at Redrock and Digger Depot, picking a first ship, hold Go to fly, the tutorial delivery, Asteroid Patrol; no page errors.
- Not checked on a real phone, so how much cooler it runs there still needs trying.

## Stage 8: the courier company (built 18 Dec, not yet committed)

### What changed
- **Courier Office** now has three tabs:
  - **My card:** your rank, a bar to the next one, and the ladder of six ranks.
  - **Courier HQ:** three parts to upgrade with credits.
  - **Pilots:** hire computer pilots and send them on trips.
- **Ranks come from reputation** (Rookie Courier 0, Junior Pilot 4, Professional Courier 12, Senior Pilot 25, Fleet Commander 45, Galaxy Courier Legend 75). They replace the old delivery-count ranks.
- **Courier HQ** (each part has levels 1 to 3, and the higher ranks open the bigger upgrades):

  | Part | What it does | Cost to level 2 / 3 | Rank needed for level 2 / 3 |
  |---|---|---|---|
  | Fleet bays | room for 1, 2 or 3 pilots | 800 / 1600 | Professional Courier / Fleet Commander |
  | Dispatch Office | level 2: big contracts; level 3: contracts from every world | 600 / 1200 | Junior Pilot / Senior Pilot |
  | Pilot lounge | pilots earn a quarter more, then half more | 700 / 1400 | Professional Courier / Fleet Commander |

- **Computer pilots:** Bramble the badger, Juniper the owl, Taffy the penguin and Moss the tortoise. Each card and badge says "Computer pilot".
  - You need Junior Pilot to hire one.
  - A pilot flies one of your other ships (never the one you're flying) to an open world. A trip takes 2 to 10 minutes.
  - When the pilot is back, you tap Collect. The pay depends on the distance, the ship's hold, the pilot and the lounge.
  - A ship that's out can't be picked until it's back.
  - Pilot pay counts towards the daily credit limit.
- **Big contracts:** two a day at the Cargo Terminal, 4 or 5 crates, to the far worlds. They need Dispatch Office level 2.
- **Regional cargo:** "Cargo here" on every far world's card opens two contracts from that world to another. These need Dispatch Office level 3.
- **The server checks it all:** rank, credits, room, whether a ship is free, and trip times by its own clock. The tablet's clock is never trusted. Replies carry the server's time, so the countdowns match. The device wallet uses the same rules.
- Old wallets are mended: HQ at level 1, no crew.

### Checked
- New tests in `tests/cometCompany.test.ts` cover:
  - ranks;
  - HQ costs and rank locks;
  - hiring rules;
  - send and collect timing;
  - pay and the daily limit;
  - big and regional contracts, including that each one can be flown at its par time;
  - old-wallet mending;
  - the server using its own clock, even when the tablet says it's later.
- Full suite: 52 files, 746 tests pass. Build OK.
- Browser, at phone (844×390) and tablet (1024×768) sizes, with a seeded device wallet:
  - My card, HQ upgrade, hiring Bramble, picking a ship and a place, and the trip countdown;
  - Cargo Terminal with Big contracts;
  - landing at Redrock and opening its locked regional cargo.
  - No buttons under 56 px. No page errors.
- Fixed along the way:
  - the rank ladder badges were far too big;
  - the cargo boards overflowed their card on the tablet (the card is now wider);
  - locked HQ parts say "Locked" and show the rank needed.

### Not done yet
- Story jobs don't add reputation, so a child who only does story jobs stays a Rookie Courier.
- Gran Galaxy's board still has no far-world story jobs.
- A trip can't be cut short or cancelled.

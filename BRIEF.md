# Brick Town 2.0 – Claude Code Build Brief

7 December 2026

## How to use this brief

This brief tells Claude Code how to rebuild Brick Town as a proper 3D games collection that runs in a web browser, starting with one polished game and adding the rest one at a time. Unzip this pack into an empty repository and say: "Read README.md, BRIEF.md and HUB_BRIEF.md, then start Milestone 0. Stop and show me at the end of each milestone."

Pack contents:

- `BRIEF.md`: this file, the overall build brief
- `HUB_BRIEF.md`: the town home page, buildings, coming soon, town growth and leaderboards
- `games/`: one concept file per game (story, characters, places, how it plays, art direction)
- `art/sketches/`: SVG character sketches showing the intended shapes and colours (reference only, not final art)
- `decks/`: the same concept material as slide pages (HTML), for people

Read a game's concept file before building that game. Lines marked **(guess)** are first-version assumptions the family can change.

## What exists today

Two single-file prototypes already work and prove the game ideas, but every model is built from untextured boxes, cones and spheres and every icon is an emoji, which is why the art looks rough. If the owner gives you the HTML files, read them for game logic, not code to reuse.

**Brick Town** is one 1,159-line HTML file with a hand-written WebGL engine and six games:

| Game | What it does now | Plan |
| --- | --- | --- |
| Turbo Tracks | Car garage (colour, style, spoiler, engine, wheels, sticker), 4 tracks, 3 AI rivals, nitro, 4-race cup | Becomes part of Turbo Town (driving) |
| Brick Cops | Police chase on a grid city, catch robbers against a 90-second timer | Becomes a mode inside Turbo Town |
| Bolt's Big Rescue | Side-scrolling robot platformer, 5 levels, rescue 3 robots per level for stars | Becomes the 3D platformer |
| Star Patrol | On-rails space shooter, 3 ships, power-ups, mothership boss | Becomes the space game |
| Block Builder | 2D-slice dig-and-build sandbox with TNT and day/night | Kept, re-skinned later (low priority) |
| Dream House | Drag-and-drop room decorator | Kept, re-skinned later (low priority) |

Shared features worth keeping exactly: up to 6 player profiles with emoji avatars, coins earned in every game, a town shop that spends coins on decorations, per-game scoreboards, mute, and the grown-ups report that logs what each child played and copies it as text. Saves are in `localStorage` under the key `bricktown_v1`.

**Stonehold** is a 4,600-line colony sim in the style of a fortress-management game: dig, stockpiles, farms, workshops, rooms, seasons, rivers, research, trade, and room templates. It also has goblin raids, wounds, lost limbs, death, epitaphs and modern weapons, which is too grown-up for the kids. The kid version keeps the building and the busy little workers and drops the violence (see Pebble Hollow below).

Move the logic ideas over, not the code: the new project replaces the hand-made engine and box models entirely.

## Goals and rules

The goal is five games that look like a small studio made them, run smoothly on a family tablet in a browser, and are safe for young children to play alone.

The five games, one concept file each in `games/`:

1. **Bolt's Big Rescue** – 3D collect-and-explore platformer
2. **Tumbledown Tower** – gentle roguelike dungeon crawler
3. **Comet Couriers** – free-flight space adventure
4. **Turbo Town** – open-world driving: races, rally, cop chases, deliveries
5. **Pebble Hollow** – kid-friendly colony builder

Rules that apply to every game:

- **Kid-safe.** No blood, death, weapons that hurt people, scary horror or sad deaths. Baddies get "popped", "bonked", "tickled" or "sent home". Losing means a quick, cheerful restart with no lost progress beyond the current try.
- **No outside contact.** No chat, ads, accounts, in-app purchases, analytics or links out of the app. Nothing a child types leaves the device.
- **Readable for non-readers.** Every menu works from big pictures and icons, with short spoken-style text. Minimum touch target 56 px.
- **Original.** Use genres and mechanics freely, but never another game's names, characters, logos, music or level layouts. No brick-toy brand names or logos.
- **Gentle difficulty.** Every game has an easy assist mode on by default for the youngest players (guess: kids aged about 4 to 10), such as auto-steer, extra hearts or a helper that points the way.
- **Short sessions.** A level, race or run should take 3 to 8 minutes, with a good stopping point after each.
- **Grown-ups area.** Keep the existing parents report and add a simple daily time limit, locked behind a hold-for-3-seconds button.

## Tech stack and project structure

Build it as one website (a single Vite + TypeScript project using Three.js) where the town is the home screen and each game loads only when a child opens it.

| Part | Choice | Why |
| --- | --- | --- |
| Build tool | Vite + TypeScript | Fast reloads, simple static output |
| 3D | Three.js (latest stable) | Mature, huge docs, loads glTF models |
| Physics | Rapier (`@dimforge/rapier3d-compat`) for platformer and driving | Proper collisions and vehicles without hand-rolled maths |
| Menus and HUD | Plain HTML/CSS over the canvas, or Preact if menus grow | Crisp text and big buttons |
| Audio | Howler.js, CC0 sound effects and music loops | Works on iPad Safari after first tap |
| Saves | `localStorage` with a versioned schema, migrated from the old `bricktown_v1` key | Keeps the kids' coins and profiles |
| Offline | Installable PWA with a service worker | Works in the car, "Add to Home Screen" |
| Hosting | Static files: GitHub Pages, or the family's home server (guess) | No backend needed |

Folder layout:

```
/src
  /core      engine shell, input (touch, keyboard, gamepad), audio, save, profiles, coins, town events
  /hub       the 3D town (see HUB_BRIEF.md)
  /games
    /platformer  /roguelike  /space  /driving  /colony
  /ui        shared buttons, dialogs, results screen, icons
/public/assets
  /models  /textures  /audio  /fonts
```

Each game exports `start(container, profile)` and `stop()`, and reports coins, scores and town events through shared `core/rewards.ts` and `core/town.ts`. Code-split each game so the town opens in under 3 seconds on a mid-range tablet.

Performance targets: 60 fps on an iPad from the last five years, 30 fps floor on a cheap Android tablet, under 25 MB download per game, device pixel ratio capped at 2. Offer a "Fancy / Fast" graphics switch in the grown-ups area.

## Art direction and assets

The whole collection shares one look, "toy-box diorama": chunky, rounded, glossy shapes in soft sunny light, as if each game were a tabletop model lit by a window. This is the single biggest change from the prototype.

Look rules:

- **Shapes:** rounded, bevelled, slightly oversized heads and hands on characters. No sharp untextured boxes.
- **Materials:** soft plastic, painted wood, felt and clay. Use `MeshStandardMaterial` or a toon ramp with low roughness highlights.
- **Light:** one warm sun with soft shadows, a cool sky fill, and ambient occlusion baked into the models or added with SSAO on "Fancy" settings.
- **Colour:** bright but not neon, with one hero colour per game (see each concept file) and dark outlines only on characters.
- **Effects:** sparkles, puffs of dust, squash-and-stretch on jumps and landings, confetti on wins, screen-shake capped very low.
- **UI:** rounded chunky buttons with a pressed-down state, a friendly rounded font (for example Baloo 2 or Fredoka, self-hosted), and drawn icons instead of emoji.
- **Camera:** a gentle follow camera with slight lag and depth of field in menus to sell the tiny-model feel.

Asset pipeline:

1. Start from free CC0 low-poly packs so the art is consistent from day one: Kenney (https://kenney.nl/assets), Quaternius (https://quaternius.com) and KayKit (https://kaylousberg.itch.io). Check each pack's licence file and list it in `CREDITS.md`.
2. Re-colour pack models to each game's palette in code or in Blender so they look like one family.
3. Hero characters (Bolt, Wick, Captain and crew, Pebblings) get custom models. The sketches in `art/sketches/` show their shapes and colours. Until real models exist, build them from rounded primitives with `RoundedBoxGeometry`, capsules and lathe shapes, never plain cubes.
4. Ship models as `.glb` with Draco or Meshopt compression and KTX2 textures.
5. Make every game's menu show its hero character turning on a little plinth, like the current garage, so the first thing a child sees is the best-looking thing.

A visual quality bar for Claude Code: before calling any milestone done, take a screenshot of the main play view and the menu, compare against the concept file's art direction, and fix anything that looks like a placeholder.

## The hub: Brick Town

The home screen becomes a small 3D village that the child's avatar walks around, with one building per game, coming soon buildings, a town that grows as they play, and Town Hall leaderboards. The full spec is in `HUB_BRIEF.md`.

- **Profiles first.** Keep "Who's playing?" with up to 6 players. Replace emoji avatars with 12 chunky animal characters (fox, panda, lion, frog, tiger, rabbit, koala, unicorn, octopus, dragon, robot, penguin) that children can colour.
- **Walk or tap.** Tap a building to walk there automatically, or steer with a thumb stick. Walking into a door enters the game.
- **The town grows as they play:** every game reports events through `core/town.ts`, which unlock things in the village.
- **Town Hall leaderboards:** a board per game, an overall Town Champion table, "who's best at what" badges and head-to-head cards.
- **Grown-ups** keep the play report, mute, reset and the new time limit, behind a hold-to-open button.

## Game specs

Each game below lists the first playable version (v1) to build. Characters, story and art direction live in that game's concept file.

### 1. Bolt's Big Rescue (3D platformer)

Bolt, a little blue robot, explores Gearwood Isle to rescue the Tinkerbots that Baron Gloop the slime king has stuck all over the island.

- **Camera and controls:** third-person 3D with an auto-follow camera. Thumb stick to move, A to jump (tap again to double jump), B to spin, jump then B to ground-pound. Keyboard and gamepad too.
- **Level loop:** collect bolts (coins), rescue 3 Tinkerbots (stars), find 1 hidden Golden Gear, reach the finish flag. 2 to 4 checkpoints per level.
- **v1 content:** a hub island (Bolt's workshop) plus World 1 Sunny Meadows with 3 levels and a Gloop boss. Later worlds: Bouncy Bridges, Slime Mountain, Buzzy Woods, Clockwork Factory, Cloud Castle.
- **Baddies:** Gloopies (slime blobs, bounce on them), Buzzbees (fly in loops), Grumble Gears (roll back and forth).
- **Assist mode:** Pip the hover-drone draws a dotted path to the next Tinkerbot, falls put Bolt back on the last ledge, and hearts never run out.
- **Physics:** Rapier character controller with coyote time, jump buffering and variable jump height.

### 2. Tumbledown Tower (roguelike)

Wick, a small candle with a brave little flame, climbs a tower that rearranges itself every night, to relight the Great Lantern at the top.

- **View and controls:** angled top-down 3D. Stick to move, tap to puff a flame (attack), swipe or button to dash, one special charm button.
- **Run loop:** floors of 6 to 9 rooms built from hand-made room chunks shuffled by a seed. Clear a room, pick 1 of 3 reward charms, choose the next door. Boss every 3rd floor.
- **v1 content:** 3 floors (The Cellar, The Library, The Clock Loft), 8 baddie types, 2 bosses (Big Mop and Tick-Tock the Grandfather Clock), 20 charms.
- **Losing:** when hearts run out Wick puffs out and floats back to the Cellar Camp, keeping the Embers collected. Embers buy permanent upgrades from Mrs Teacup's shop. No fail screen, just "Again!".
- **Kid touches:** the map is always visible, a Daily Tower uses the same seed for the whole family so siblings can compare, and an assist mode gives 2 extra hearts and slower baddies.

### 3. Comet Couriers (space adventure)

The player is the newest captain at Comet Couriers, delivering parcels around the six planets of the Sparkle System with Nova, the ship's chatty co-pilot.

- **Flight:** arcade free flight in a small open star system, not realistic physics. Stick to steer, hold to boost, auto-level so nobody gets lost upside down. Landing is automatic when you fly into a planet's landing ring.
- **Jobs:** deliveries, ring races, rescues (tow a broken-down space bus), and Magpie chases: the cheeky Space Magpies grab shiny parcels and you wrap them in a bubble beam to get them back.
- **v1 content:** 3 planets (Jellybean, Hootle Moon, Fizz), 12 jobs, ship painting and 3 upgrade slots (engine, cargo, bubble beam).
- **Arcade mode:** keep the existing Star Patrol shooter as "Asteroid Patrol" at the launch pad, re-skinned with the new ships.
- **Never lost:** a big arrow and a glowing trail always point to the current job.

### 4. Turbo Town (driving)

An island town built around cars, where the existing tracks become places you drive to, and the cop chase becomes a job at the police station.

- **Open world:** a small island with town, forest, snowy hills and a race circuit, linked by roads. Drive anywhere between events.
- **Modes:** Circuit Race, Rally, Cop Chase (catch the Sticky Paws raccoon gang who pinch the town's doughnuts), Deliveries, Stunt Park.
- **Garage:** keep every existing part (colour, body style, spoiler, engine, wheels, sticker) and their stat effects, with real 3D car models.
- **Handling:** arcade with drift, nitro, auto-accelerate on by default, and a Rewind button that undoes the last 3 seconds.
- **Rivals:** Zoom Zebra, Turbo Toad and Rally Rhino stay as the racing rivals, now as characters in their cars.
- **v1 content:** the island, Sunny Circuit and Forest Rally races, Cop Chase in town, the garage, and the 4-race Turbo Cup.

### 5. Pebble Hollow (colony builder)

A kid-friendly take on Stonehold: the child looks after a burrow of Pebblings, small round stone folk who dig, build and farm by themselves once the child marks the jobs.

- **View:** a 3D cut-away of a hillside, like a doll's-house ant farm, one floor at a time, pinch to zoom, tap to inspect.
- **Jobs by painting:** Dig, Build, Farm, Store and Tidy tools. Pebblings choose jobs, fetch materials, eat snacks, nap and play on their own.
- **Feelings, not stats:** each Pebbling shows a face (happy, hungry, sleepy, bored). Happy Pebblings work faster and sing.
- **Keep from Stonehold:** stockpiles, farms, workshops, rooms that improve with furniture, room templates, seasons and weather, river and bridges, a research tree ("Idea Tree"), travelling traders, deeper floors with better finds.
- **Remove from Stonehold:** combat, injuries, death, epitaphs, guns and war ages. Threats are friendly problems: Gobblegrubs sneak in to munch snacks and are shooed away with brooms and doors, rain floods low tunnels, winter needs warm rooms.
- **New friends:** new Pebblings arrive by raft on the river when the Hollow has spare beds. Nobody ever leaves or dies.
- **v1 content:** 3 floors (Topsoil, Crystal Caves, Glowworm Lake), 10 buildings, 6 room templates, 10 goals that teach the game step by step.

## Build order and milestones

Build one game to a finished, beautiful standard before starting the next, so the kids have something great to play within the first milestone or two. Stop after each milestone, publish a playable build, and wait for feedback.

1. **Milestone 0, foundations.** Vite + TypeScript + Three.js project, core input (touch, keyboard, gamepad), audio, saves with migration from `bricktown_v1`, profiles, coins, `core/town.ts` events, results screen, PWA install. Check: an old save's players and coins appear.
2. **Milestone 1, Bolt's Big Rescue v1.** Hub island, 3 levels, boss. Check: a 5-year-old can finish level 1 with assist mode on; 60 fps on an iPad.
3. **Milestone 2, Brick Town village.** Everything in `HUB_BRIEF.md` sections 1 to 4: walkable village, buildings and coming soon buildings, shop decorations placed in the world, Town Hall leaderboards, Bolt's town unlocks, grown-ups area with time limit. Check: every building opens its game or a "Coming soon" card.
4. **Milestone 3, Turbo Town v1.** Island, 2 races, Cop Chase, garage, its town unlocks. Check: existing car settings carry over.
5. **Milestone 4, Comet Couriers v1.** 3 planets, 12 jobs, Asteroid Patrol arcade mode, its town unlocks.
6. **Milestone 5, Tumbledown Tower v1.** 3 floors, 2 bosses, 20 charms, Daily Tower, its town unlocks.
7. **Milestone 6, Pebble Hollow v1.** 3 floors, goals tutorial, templates, its town unlocks.
8. **Milestone 7, polish.** Block Builder and Dream House re-skinned in the new style, Weekly Challenge and Town Book, music pass, accessibility pass, performance pass on the slowest family device.

Done means, for every milestone:

- [ ] Plays start to finish on a tablet with touch only, and on a laptop with keyboard
- [ ] Screenshots of menu and gameplay match the concept file's art direction, with no placeholder boxes or emoji in play
- [ ] Nothing in it breaks the kid-safe rules
- [ ] Coins, scores, town unlocks and the grown-ups report update correctly
- [ ] Loads in under 5 seconds on home Wi-Fi

## Open questions and guesses

These are first-version guesses; the family can change any of them.

- [ ] Kids' ages: guessed 4 to 10, which sets reading level and difficulty.
- [ ] Main device: guessed an iPad or Android tablet, plus a laptop.
- [ ] First game: guessed Bolt's Big Rescue, because it already has the most loved content.
- [ ] Hosting: GitHub Pages, or the home server once it is running.
- [ ] Names: Tumbledown Tower, Comet Couriers, Turbo Town and Pebble Hollow are new names and can be renamed.

# Build tracker

The links below point into the design pack (PACK in `CLAUDE.md`), which is kept beside the repo, so they do not open from here.

Tick a line in the same commit as the change it records. Copy this file into the repo as `docs/BUILD-TRACKER.md` (shared change S-01 does that).

Each heading is **one Claude Code session**. Open the pack's `changes.md`, find the change by its number, and follow its prompt. If something on [shared/changes.md](shared/changes.md) replaces part of it, use the shared one.

| Pass | What | Changes |
| --- | --- | --- |
| 0 | Shared systems and art | 16 |
| 1 | Every Must change, game by game | 290 |
| 2 | Every Should change | 275 |
| 3 | The Nice changes | 48 |
| | **Total** | **629** |

A few Should changes that put Blender art into a game are done in pass 1, so the art is seen early.

## Pass 0. Shared systems and art

Prompts: [shared/changes.md](shared/changes.md)

- [x] **S-01** House rules, tracker and baseline
- [x] **S-02** No birthday lines anywhere
- [x] **S-03** One palette for the whole repo
- [x] **S-04** Model builder: helper files and several models per script
- [x] **S-05** Animated models from Blender to game
- [x] **S-06** One sprite pipeline: Blender to WebP
- [x] **S-08, first part** Coin, star, icon buttons and loading toy box (made; Bennygee still to approve the look before any more shared models)
- [x] **STOP: Bennygee approves the look** (approved 22 December 2026)
- [x] **S-07** Art downloads that suit phones
- [x] **S-09** One speech queue with "say it again"
- [x] **S-10** One calm mode
- [x] **S-11** Timers that stop with the game
- [x] **S-12** Safe saves and one coin purse
- [x] **S-13** Shared stars, celebrations and results
- [x] **S-15** Smoke test, screenshots and speed readout
- [x] **S-08, the rest** Every other shared asset (heart, gem in any colour, key, chest, present, checkpoint flag, goal arch, picture signpost, padlock, effects, pointing hand and the end-of-round card; X-12 is S-09's "say it again" button beside each game's own speech bubble, X-18 was built in Maths Quest. In every game now: the card, ribbon, plinths, stars, coin, confetti and first-time hands. The chest, flag, arch, present, key, signpost and padlock are ready in `src/core/shared3d.ts` for the games that ask for them)
- [ ] **S-14** Town unlocks that never take anything back
- [ ] **S-16** The 12 player animals from Blender (after pass 1) (the fox is made and in the app, checked in every outfit; Bennygee to approve the look before the other eleven)

## Pass 1. Every Must change

### 1.1 Bolt's Big Rescue

[changes](games/bolts-big-rescue/changes.md) · [design](games/bolts-big-rescue/design.md) · [art](games/bolts-big-rescue/art/asset-list.md)

**Session Bolt M1**

- [x] **1** Cancel stray timers when scenes change or pause
- [x] **2** No hearts and no falling penalty in the hub
- [x] **3** One clean "out of hearts" path

**Session Bolt M2**

- [x] **4** Bolt Bonk works anywhere in the air
- [x] **5** Particle pool and no per-frame allocations
- [x] **7** Progress save v2 with a migration

**Session Bolt M3**

- [x] **8** Worlds registry and one file per world
- [x] **11** Bigger, friendlier touch controls with a contextual Bonk button
- [x] **12** Landing ring and ledge nudge

**Session Bolt M4**

- [x] **13** Teach the Bolt Bonk (help card, Bonk Practice spot)
- [x] **14** Workshop Island hub v2: walkable island with world paths
- [x] **18** New level mechanics kit

**Session Bolt M5**

- [x] **19** Reach test extended for the new mechanics
- [x] **20** World 2 Cloudberry Hills: new look and re-laid levels
- [x] **21** World 2 boss: Gloop's Bubble Blower

**Session Bolt M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time *(55 models in `art/blender/bolt/`: robots, baddies and bosses, things in the levels, Workshop Island, platform trims. The icons were already drawn in code, and the tiny effects stay in code. Raising bridges and gates change size with the level, so they are made in code too)*
- [x] **32** Blender models in, code shapes as fallback (Should, moved up so the new art shows) *(also done from the Should list: Granny Sprocket, Big Buzz, stalls, Gear Door, sheep, duck, kite, fan, daisy, honey, flowers and fences. Still made in code: job hats and tools, Bolt's hats, gadgets, beehives and honey pots)*
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 1.2 Homework Hub classroom

[changes](games/homework-hub/hub/changes.md) · [design](games/homework-hub/hub/design.md) · [art](games/homework-hub/hub/art/asset-list.md)

**Session Hub M1**

- [x] **H-01** Cancel the first question when a round closes early
- [x] **H-02** "Again" reopens through the caller
- [x] **H-26** Save migration for new progress fields

**Session Hub M2**

- [x] **H-07** Palette pass and friendly locked states
- [x] **H-04** Three-star mission results
- [x] **H-22** Shared celebration kit

**Session Hub M3**

- [x] **H-05** Tables only open when you stop next to them
- [x] **H-06** Wider classroom with four corners
- [x] **H-09** Ezra keeps every table; grown-up checklist to hide one

**Session Hub M4**

- [x] **H-25** Performance guard for skins and games
- [x] **H-10** Round skins
- [x] **H-12** Sticker Book

**Session Hub M5**

- [x] **H-13** Trophy shelf
- [x] **H-15** Today's Plan
- [x] **H-11** Play games frame

**Session Hub M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time (the classroom was done before; now the open Sticker Book, the four classroom stickers, the whiteboard's cards and stars, and the streak glints: `art/blender/classroom/sprites/hub_pictures.py`. The book is one felt spread; there are no covers or page-turn pictures, because the app opens it straight at a page and slides from one to the next)
- [x] **H-27** Tests for the shared systems (add tests with every change; tick once pass 1 is covered)
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 1.3 Number Rocket

[changes](games/homework-hub/number-rocket/changes.md) · [design](games/homework-hub/number-rocket/design.md) · [art](games/homework-hub/number-rocket/art/asset-list.md)

**Session Rocket M1**

- [x] **NR-01** Extra lists that really stretch
- [x] **NR-02** Rocket with any number of parts
- [x] **NR-04** New palette, friendly locks, visible missing parts

**Session Rocket M2**

- [x] **NR-03** One home for each topic: Rocket vs Quest
- [x] **NR-06** Planet 6 becomes Moon Base

**Session Rocket M3**

- [x] **NR-05** Two new planets: Bond Belt and Story Comet
- [x] **NR-10** Launch skin
- [x] **NR-08** The rocket in the classroom

**Session Rocket M4**

- [x] **NR-15** Number Rocket stickers
- [x] **NR-11** Play game: Star Catcher
- [x] **NR-14** The Big Launch finale

**Session Rocket M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
  - Made: planets, friends (R-13, brought forward: the stickers and the Big Launch need them), the rocket with its paper templates, launch strip, stars, rings, Moon landing, map mobile, and the classroom table with its hopping rocket.
  - Different from the list: parts are flat layers, not a `.glb`. The night sky and the crayon-grass hill are still drawn in code, because they stretch with the screen. Stickers are put together from the same pictures; the eight long-journey stops keep their drawings until R-18. Star pop, fuel stars and puffs are drawn in code.
  - Planet surfaces, Asteroid Sort and Flash Comets come with their own sessions (S1).
- [x] **NR-18** Animated Nova and Beep (Should, moved up so the new art shows)
  - Beep does the reacting in a round (points, cheers, shrugs). Nova is on the map and the planet pages, so she thinks there, not when a clue shows.
- [x] **NR-22** Tests (add tests with every change; tick once pass 1 is covered)
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 1.4 Turbo Town

[changes](games/turbo-town/changes.md) · [design](games/turbo-town/design.md) · [art](games/turbo-town/art/asset-list.md)

**Session Turbo M1**

- [x] **T07** Palette pass: Turbo colours onto the master palette
- [x] **T01** Report Turbo Town to Brick Town

**Session Turbo M2**

- [x] **T02** Your own animal drives your car
- [x] **T03** Driving settings per child, Little Driver defaults
  - Changed after the children tried it (Bennygee): Little Driver starts with the steering wheel too, 170 px (150 on phones). The arrows are still in the Steering card. This wins over the prompt.
- [x] **T05** Every place does what its sign says

**Session Turbo M3**

- [x] **T04** Fair medals from your own car's speed
- [x] **T10** Little Driver: speak everything, picture-first cards
- [x] **T11** Little Driver: helper steering, bumper lanes, kind rivals

**Session Turbo M4**

- [x] **T27** Touch controls polish
- [x] **T12** Three stars on every race and the Turbo Licence book

**Session Turbo M5**

- [x] **T15** Cup Week story
- [x] **T16** Sticky Paws Chase
- [x] **T29** Phone performance budget and checks

**Session Turbo M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
  - Made: V11 doughnut van, V12 police car, R05 doughnut and box, B08 Dot's Doughnuts, B09 Police Station, K05 boost pad, K01 start arch (one for each track width), K02 kerbs and fence, K03 grandstand and 16 crowd cards, K08 tyres, cones, flags, bunting and banner, R04 Turbo Cup. The gold, silver and bronze cups are shared (X-17). C02 Chief Hattie and C03 Dot, with all their movements (`_folk.py` is the skeleton they all share). C04 the three raccoons (one file; `WHO` in `char_raccoon.py` says how each wears it), C01 racing helmet (fits all 12 animals), C10 ten portraits (Hattie, Dot and the raccoons, talking and happy; the champions' come with their models). In the files, not in the game until T28.
  - U06 car pictures: nothing to make. The game already photographs each real car in the child's own paint.
  - For T28: the frog's eyes sit where the raised visor goes, so hide `visor` for the frog.
- [x] **T28** Load Blender models with code fallbacks (Should, moved up so the new art shows)
  - `art/toys.ts` hands out pieces and says what each place loads; `art/crowd.ts` is the crowd, `story/portraits.ts` the portraits. `?nomodels` shows the code-made art.
  - Still code-made: the player and champion cars (V01 to V10, Should), bunting, the other town shops. The pit crew, Hattie and Dot arrive in the background, so a chase started in the first seconds may use the code-made ones.
  - Most drawing in one place: the party, 295 draws and 526,000 triangles (budget 330 and 550,000). Add nothing to it without taking something away.
- [x] **T33** Tests for everything (add tests with every change; tick once pass 1 is covered)
  - `tests/turboArt.test.ts`, and `npm run turbo-smoke`: every pad in town, and a race from gate to finish and back.
- [x] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [x] **STOP: the children try it** (tried 22 December 2026)

### 1.5 Times Tables Workshop

[changes](games/homework-hub/times-tables/changes.md) · [design](games/homework-hub/times-tables/design.md) · [art](games/homework-hub/times-tables/art/asset-list.md)

**Session Tables M1**

- [x] **TT-01** No Speed run for Ezra
- [x] **TT-04** Kind progress board
  - The percentages are off the children's board. `tableTrend()` still works them out, for the grown-ups' panel (H-24).
- [x] **TT-02** Learn pictures for every fact
  - Every Learn picture was being drawn 0 pixels wide, small facts too. Fixed in `styles.css`; a unit test cannot see that, so look at the screen after changing it.

**Session Tables M2**

- [x] **TT-05** Robot with any number of parts; palette and friendly locks
  - The parts, their order and "N of M" all come from `MACHINES`; add a drawing to `PART_ART` for a new one. The jet-pack and heart lamp are on the classroom shelf robot too.
- [x] **TT-06** Table stars instead of medals
  - Each table has its own sticker at three stars (`workshop/stickers.ts`), so the Sticker Book has a new page. TT-18 adds the rest there. Nothing saved has changed shape.
- [x] **TT-07** Two new machines
  - Not as the prompt says: Ezra's Extra at the fountain has no `r-half`. It is Year 1, goes to 20 and has to be typed with no picture, and a test keeps his machines to Reception skills. He gets `twr-twice` instead. A robot that was finished with six parts now says 6 of 8.

**Session Tables M3**

- [x] **TT-09** Conveyor skin
  - Drawn as SVG like the other scenes (`skins/conveyor.ts`), as the sprites (T-10) are not made yet. A round says where it is with `art`; fact practice uses a green stamping press. Until the robot has a body, Cog carries the crate.
- [x] **TT-08** Name your robot; it comes alive
  - `workshop/robot.ts` and `names.ts` (the word list a grown-up can add to). New save field `progress.robot`, optional, so no migration; `merge.ts` keeps a name given on either tablet. The sprite (T-03) is not made, so the robot is the SVG one.
- [x] **TT-17** The robot in the classroom
  - Still the code-made robot until the Blender one (T-03). The outing is remembered as `trophies.workshop8`, not `workshop`, so a robot celebrated with six parts gets its day out with eight. No hats, paint or dance choices yet: they come with TT-15, so a tap is one dance.

**Session Tables M4**

- [x] **TT-13** The Light-up Wall
  - `workshop/wall.ts`, with what is known worked out in `workshop/facts.ts`. Each row is a button with its own small SVG of bulbs, so rows are 56 px (72 for Ezra) and the wall scrolls on a phone. Mixes are for Year 3.
  - 11 and 12: `upTo12` now starts on for Year 3. A family saved before gets it once (`to12Known`), and a grown-up can switch it off after that. It also reaches the rounds and the Learning Arcade, as the setting always did.
  - Ezra practises by counting equal groups with a picture and three answers (`groupsQ`), the first three unlit bulbs and missed ones first.
  - A full row, and the whole wall, are remembered as `trophies["wall:2"]` and `trophies["wall:all"]`, so each is celebrated once. The robot upgrade for a full row waits for TT-15.
  - The old picker and the "My workshop" board are gone. `tableTrend` and `tableMood` stay for H-24. Beat the Bell is still the one-minute round; its ghost robot is TT-14.
- [x] **TT-18** Stickers
  - SVG for now; the atlas (T-12) comes with the art. A table's sticker comes with three stars or a fully lit row. One Play game so far; the other two get theirs when they are built.
- [x] **TT-10** Play game: Crate Sort
  - `play/crateSort.ts`, with the crates in `play/crates.ts`. Three loads, each with three new bins. Ebony-Rose's loads keep to one table with answers close together, so the biggest number isn't a giveaway. Division joins once the Splitter is built.
  - Ezra's crates now note the fact too, so sorting them lights bulbs on his wall.

**Session Tables M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
  - Batch 1, T-05 to T-08: the eight machines, awake, asleep and at work (4 frames), in `art/blender/homework/sprites/`. Pictures only: no 3D screen uses them, so there is no `.glb`. The gold star for "done" stays the map's own badge. On the map and the machine pages (`workshop/machineArt.ts`), where a machine runs for a second when its page opens or it is tapped. The conveyor and the stickers keep the drawings until T-10 and T-12.
  - Batch 2, T-01 and T-02: Tilly (7 movements) and Cog (9), each in two sheets so the rare ones load only when needed. Tilly uses `turbo/_folk.py`. On the screens (TT-19).
  - Batch 3, T-03 pictures: the robot's 8 parts with cream templates, 6 paints, 8 hats, 6 expressions, the 8 named faces, and 13 movements. Every frame says where the face and the hat go (`sr.points`), so any face or hat works in any movement. On the screens through `workshop/robotArt.ts`: the dock (finished, it does a different move each tap), the naming card, a part just won, the parade, the wall's light show and the conveyor. The sticker book keeps the drawing until T-12. `workshop_robot.glb` (5,842 triangles, no hats until the upgrades use them) stands on the classroom shelf through `workshop/robot3d.ts`: paper templates for parts to come, its own face, and code turns its wheels, arms and antenna, so the file carries no movements.
  - Batch 4, T-04: the pegboard wall and bench (`workshop_map`), and the shelf and four gears (`workshop_map_bits`), through `workshop/mapArt.ts`. The shelves are a picture of their own, not painted into the wall as the prompt has it, because the machines' places move with the screen's shape. The wall goes pale behind the machine pages and results.
  - Batch 5, T-09 and T-10. `workshop_table_set.glb` (the workbench) takes the plain table's place in the classroom, through `workshop/table3d.ts`, and its toy robot waves when a child is near. `workshop_skin` dresses the conveyor (`skins/conveyorArt.ts`): in a mission the machine is the one the child is at, in fact practice the new stamper. The code slides the ridges, tips the wonky parts and drops the lid, so those have no extra frames, and the confetti stays as it was.
  - Batch 6, T-12, T-13 and T-14. The bulbs (`workshop_wall`), and Crate Sort's crates and tubs (`workshop_crates`). The stickers are put together from the pictures already made, by `core/spriteImage.ts`: a drawing says which picture may take its place, and keeps itself if it does not load. The table pictures inside the bulbs stay drawings (T-17). The wall's frame and rows stay CSS, because they stretch with the number of tables.
  - The Must art is done. T-11, T-15 and T-16 (Should) come with the screens and games that use them.
- [x] **TT-19** Animated Tilly and Cog; Cog's silly moments (Should, moved up so the new art shows)
  - `workshop/actors.ts` (they wait, talk while the reading voice talks, and act when asked; still in calm mode; drawings if the pictures are missing) and `workshop/silly.ts`. On the map, machine pages, Watch, the wall, the conveyor scene and Crate Sort. Stickers keep the drawing until T-12.
- [x] **TT-22** Tests
  - Written with each change, so nothing was missing: TT-01 in `homeworkRound.test.ts`, TT-10 in `crateSort.test.ts`, the rest in `workshop.test.ts`. TT-11 and TT-12 bring theirs when those games are built.
- [x] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
  - The first machine from Watch to the robot's body, by touch, as Ezra on a tablet and Ebony-Rose on a phone (emulated).
- [ ] **STOP: the children try it**

### 1.6 Dragon's Secret

[changes](games/dragons-secret/changes.md) · [design](games/dragons-secret/design.md) · [art](games/dragons-secret/art/asset-list.md)

**Session Dragon M1**

- [x] **8** Save data v2 with migration
  - A step in `core/saveSteps.ts` (S-07), and the version is in `saveV`, not in the save. The old `lives` stay in the save, unread, so a tablet on yesterday's app still works. `gems` still merges as the most of two tablets; change 23, which spends them, needs a rule for that.
- [x] **1** No lost progress: soft "Puffs" instead of per-world lives
- [x] **2** Keeper fights keep their hearts after a poof
  - On Expert too: the gate counts as a flag, though there are no others.

**Session Dragon M2**

- [x] **3** Popped bugs stay popped after a respawn
- [x] **4** Map: next world after a castle; bonus levels on side paths
- [x] **5** Copy fixes

**Session Dragon M3**

- [x] **16** Ember time boards; Ember's gems count
- [x] **15** Calm camera
  - Uses the shared calm switch (S-10), so there is no new setting. Calm: no bump, and the camera follows at half speed (3); Easy without calm is 4.
- [x] **6** Palette and brand colour normalisation
  - The game's own colours went from 237 off the palette to 1, which is level art that only looks like a colour.

**Session Dragon M4**

- [x] **7** HUD declutter; Race mode for stopwatch and ghosts
  - All speech is drawn in the world, over whoever says it, and a tap still puts it away. Race sits with Flicker's switch by Play.
- [x] **14** Touch controls for small hands
  - Tapping the right half to jump is the shared option (on for Easy, or a grown-up's choice).
- [x] **13** A Clue Stone in every level
  - Five of the old stones floated in the air. All now stand on the ground, and a test keeps them there.

**Session Dragon M5**

- [x] **12** Flicker the firefly: hint helper
- [x] **9** Sprite pipeline: Blender → WebP atlases, with a loader
  - Already built for every game as S-06.

**Session Dragon M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
  - All the Must pieces, and the bugs and creatures from the Should list too: hero, Ember, Flicker, finds, 8 tile sheets, 8 backgrounds, castles, six Keepers. Each sheet was looked at. Looking found black patches on the inside corners of every tile sheet; they are now one shape each, and all eight were made again.
  - Castle rooms are paled a little behind the play (`VEIL` in `look.ts`), or the Keepers got lost against the walls.
- [x] **10** Wren, Ember, Flicker and collectables as sprites (Must, moved up so the new art shows)
  - With pictures blocked the old drawings still show.
- [x] **11** Painted-wood tilesets and parallax backgrounds (Must, moved up so the new art shows)
- [x] **36** Tests and docs (add tests with every change; tick once pass 1 is covered)
  - `docs/milestone-13.md`, and `tests/dragonLook.test.ts`. On Easy, Spore's puffs were too quick to dodge; they are slower now.
- [x] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
  - In a browser here, at phone and tablet size, not on the family's tablet.
- [ ] **STOP: the children try it**

### 1.7 Word Workshop

[changes](games/homework-hub/word-workshop/changes.md) · [design](games/homework-hub/word-workshop/design.md) · [art](games/homework-hub/word-workshop/art/asset-list.md)

**Session Workshop M1**

- [x] **1** Bug fixes: jar count, round re-entry, slip rule, speech hush
  - Every screen has a number, and anything still waiting from an old one stops. The save's shape and the jar's count are in `spell/save.ts`.
- [x] **2** Better wrong labels and family choices
- [x] **3** Brand colour and save version 2
  - `merge.ts` joins the new fields from two tablets. The phonics blocks have their colours (vowels, consonants, two and three letters).

**Session Workshop M2**

- [x] **4** Station engine refactor: games per station
  - One file per game in `spell/games/`, given a `Kit`; which are at each station is in `stations.ts`. A round is dealt by weight, so the games no longer come in a fixed order.
- [x] **5** The Workshop cabinet front page
  - `cabinet.ts`; the drawing is `cabinetArt.ts` until the Blender one. Moving along with the keys says each name. The machine's wake-up squash plays in its round, so tapping never waits.
- [x] **6** Machines that work: power bar, chute, output tray

**Session Workshop M3**

- [x] **7** Word Toys and ghost toys
  - `toys.ts`. The children hear "solid" and "make it again on another day", never "ghost".
- [x] **8** Pipkin's marble jar and Jar Parties
  - `jar.ts`, `cosmetics.ts`. A jar already past 25 gives one party each visit until they are caught up.
- [x] **9** Ezra: Sound Cupboard and Shelf Parties
  - `cupboard.ts`. The very first visit counts the shelves so far as seen.

**Session Workshop M4**

- [x] **10** Ezra: Trace it (letter formation)
  - `letterPaths.ts`, `games/trace.ts`. At most three in a round. A grown-up can record how school writes each letter.
- [x] **15** Ebony-Rose: The Friday Spelling Show
  - `show.ts`, with the Spelling Lists' own rounds. A list over 12 words gives the ten that need it most. Ezra's sign still opens the old panel.
- [x] **16** Ebony-Rose: Quill's Rulebook and Rule Cards
  - `rules.ts` has 48 rules, and says which questions practise each, so the question banks are untouched.

**Session Workshop M5**

- [x] **22** Celebrations and juice pass
  - `cheer.ts`. The guide jumps for joy or tilts its head.

**Session Workshop M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
  - Quill, Pipkin, the four machines, the toy cabinet and 104 toys, drawn in Blender. Left plain on purpose: letter tiles (easier to read) and the Sound Cupboard and Rulebook frames. No background hum, as it would talk over the sounds.
- [x] **25** Sprites and sound in the game (Must, moved up so the new art shows)
  - Pictures fall back to the code-made drawings if a sheet is missing. Questions keep the plain drawings.
- [x] **27** Tests and autoplay for both children (add tests with every change; tick once pass 1 is covered)
  - `tests/wordWorkshopAutoplay.test.ts` plays every machine to the end: Ezra at 4 sets and 3 levels, Ebony-Rose at 3 levels. The Show is played through in `tests/wordWorkshop.test.ts`. The layout is checked by a browser script at phone, tablet and laptop size.
- [x] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
  - Played to the end in the browser as both children, on tablet and phone sizes, and once with every picture blocked. Not tried on a real tablet; the voice was not heard.
- [ ] **STOP: the children try it**

### 1.8 Pebble Hollow

[changes](games/pebble-hollow/changes.md) · [design](games/pebble-hollow/design.md) · [art](games/pebble-hollow/art/asset-list.md)

**Session Hollow M1**

- [x] **1** Old Granite speaks every line
  - Read by the shared voice (`core/speak.ts`). `ui/dismiss.ts` now lets a repeat button inside a bubble work. The voices were not heard here.
- [x] **3** Pinch never paints
  - `touch.ts`. Tried with two real touch points in the browser: no marks, early or late.
- [x] **2** Preview and confirm for Build and Rooms on touch
  - Tried by touch on tablet and phone sizes.

**Session Hollow M2**

- [x] **4** Broom only marks real mess
  - Old saves are cleaned when they load.
- [x] **5** Wood never runs out
  - Tested on a hill with no soil at all. The save keeps version 1: a new kind of farm loads in the same shape. Also fixed: the arriving raft was never shown.
- [x] **8** Phone-friendly HUD
  - Pictures at 844x390, 1180x820 and 1366x1024. No button under 56 px at any of them.

**Session Hollow M3**

- [x] **9** Little Keeper and Hollow Keeper
  - Set from the difficulty every time, no switch. Tested: the same Hollow opens in either style.
- [x] **10** Old Granite's pointer and chalk marks
  - `suggest.ts`. The tests follow the chalk through all 15 goals on three hills in both styles, which also turned up four faults, all mended (see docs/hollow-v2.md).
- [x] **14** Results card only at chapter ends
  - Played goals 1 to 13 by touch in the browser as Ezra: cards only after goals 7 and 10.

**Session Hollow M4**

- [x] **15** Chapters and the Hollow Storybook
  - `storybook.ts`. Placeholder pictures until the art session. Test: an older save at goal 12 opens with a star for each finished chapter.
- [x] **33** Feedback and juice pass
  - Seen in the browser. The sounds were not heard, and speed on a real phone is still to check.
- [x] **20** Real celebrations in the Hollow
  - All three parties played in the browser (docs/screenshots/hollow-v2-party-*.png), and a tap skips.

**Session Hollow M5**

- [x] **16** A deeper hill and save version 2
  - Old rows are checked against sums made by the old code; an old save keeps every cell. Also mended: Pebblings planned walks through thin air in tall rooms.
- [x] **17** Chapter 4: the Mushroom Forest
  - Autoplay finishes it on three hills in both styles. Played by touch as Ezra to goal 19 on a phone size.
- [x] **18** Chapter 5: the Warm Rocks
  - Tested: pipes joined to the pool stop the winter chill, loose ones do not. Cosy rooms are a simple count until change 21.

**Session Hollow M6**

- [x] **19** Chapter 6: the Deep Glow finale
  - Chalk finishes all 30 goals on four hills in both styles. The ending was watched in the browser.
- [x] **24** Pebbling Wishes
  - `wishes.ts`, 26 kinds. The card at the door replaces nothing: it only shows when somebody has a wish.

**Session Hollow M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
  - Made now: Pebbling and six hats, Old Granite, Hazel, Gobblegrub, Toasty, Lumen (`characters.py`); seven blocks, six back walls, ladder, shards, front door, dock, Glow Stone, dais, lanterns, pipes (`terrain.py`); five speech-bubble faces (`sprites/hollow_faces.py`).
  - Different from the prompts: the people are a few named parts moved by the game, not rigs. Crystal blocks are rock with shards. Kept in code: the lake water, small effects (crumbs, hearts, notes), and a Pebbling's face in bubbles, because it wears the child's hat colour. Not made: the glow path tile and glowworm lanterns.
- [x] **39** Blender models in the game, with fallbacks (Must, moved up so the new art shows)
  - 72 files, all with fallbacks. Things that share a shape are drawn together (`herd.ts`), and only the rows in view are drawn. Measured in a browser on the busiest saved hill: 60,000 to 122,000 triangles in play and 148,600 zoomed right out, in 24 to 73 draws (it was 253 before).
  - The front door is scenery: it swings open when a new Pebbling comes home.
- [x] **41** Tests and the autoplay robot for every chapter (add tests with every change; tick once pass 1 is covered)
  - `hollowRobot.test.ts`, with a real version 1 save. Not split by chapter, because the robot only follows the chalk. The pictures come from a script kept outside the project.
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 1.9 Maths Quest

[changes](games/homework-hub/maths-quest/changes.md) · [design](games/homework-hub/maths-quest/design.md) · [art](games/homework-hub/maths-quest/art/asset-list.md)

**Session Quest M1**

- [x] **MQ-01** Quest lists that don't repeat the mission
  - Each Quest mixes story problems with one thing from the region before. Tested across all three maths worlds.
- [x] **MQ-02** Clear region names
  - Little Mountain (Year R) and Measure Mountain (Year 3). The grown-ups' report says whose map it is.
- [x] **MQ-03** One home for each topic: Maths Quest's own line-up
  - Each topic has one home: the only skill shared with Number Rocket is Year 3 word problems. Old discoveries are kept and Market Square and Compass Cove open at once.

**Session Quest M2**

- [x] **MQ-04** Year R regions
  - Six regions, ten new kinds of question, each checked 200 times. One list of toy coins and notes for every money question. Paying is by choosing the coins, not dragging. The new friends are in the stories but not drawn yet.
- [x] **MQ-05** Year 3 regions
  - Eight regions, eight new kinds of question, each checked 200 times. The Year 4 and Year 6 questions the pack put in Puzzle Woods are in its optional Quest instead, because an existing test keeps practice at Year 2 and 3. Clock questions still go in five-minute steps. The new friends are in the stories but not drawn yet.

**Session Quest M3**

- [x] **MQ-08** Palette, friendly locks, box-lid map
  - The box lid is drawn in code: sea, wooden frame, compass and a path that lights up. The painted lid (Q-03) goes behind it in the art session, and this drawing stays as the fallback. Clock hands stay red and blue, because the clues name those colours.
- [x] **MQ-09** Board skin: Fidget's pawn
  - The pawn is drawn in code until the art session. The chest opens however the round went. The strip slides along when a path is too long to fit.
- [x] **MQ-06** Real Quests with step cards
  - Done: 112 story Quests, 8 in every region (48 Year R, 64 Year 3), told by the region's friend with a card for each step. Each is tested 100 times over: the steps' answers must lead to the final answer. Right answers write themselves on the card with a tick; a miss gives the clue, a second shows the answer without a tick. Leaving keeps the place (template, seed, step), and Rowan offers "Shall we carry on?" with a button on the map. The place is saved in its own optional field, `questInProgress`, not inside `quest`, because syncing two tablets merges `quest` region by region. The friends are simple code drawings until the art session. All 244 steps were opened at tablet and phone size in a browser; not on a real tablet, and the voice was not heard.

**Session Quest M4**

- [x] **MQ-16** Maths Quest stickers
  - wooden-token stickers: three stars and the Quest at every place, first game of Market Stall. Pages named Explorer and Map-maker. Saved ids kept; stars already won are given quietly; an old watching sticker keeps its place. The Hunt stickers come with MQ-14, the gifts with MQ-10, and the coins for a full page with H-14.
- [x] **MQ-15** Treasure chest trophy
  - code-made chest on the trophy shelf: shut with a dot for each discovery, open with them all once the map is finished. The first treasure sits on top after the Great Treasure Hunt (ready for MQ-14). Tapping it always goes to Maths Quest.
- [x] **MQ-11** Play game: Market Stall
  - drag, tap or keys. Ezra pays 1p to 10p for six customers; readers give change from £1, £2 or £5 for eight. No clock. Too much slides back, and after two tries the next coin glows. Stall and customer sprites wait for M-art.

**Session Quest M5**

- [x] **MQ-14** The Great Treasure Hunt
  - opens from a chest on the finished map. Five clues for Ezra, eight for Ebony-Rose, each a place to find and one short Quest; a wrong place only repeats the clue. The Together Hunt (hub has no two-player choice, so a grown-up holds the button) has eight turns, two of them team stops, and each turn is one whole short Quest rather than a single step, so every story gets its ending. Hunts are saved by seed and stop, for both children when together, and merged so a finished one is never lost. Three stickers: first Hunt, golden Hunt, Together Hunt.

**Session Quest M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
  - Batch 1 done: the box lid (Q-03), both pawns (Q-02 part 2, Q-18), the bridge (Q-18) and the treasure chest in pictures and in 3D for the shelf (Q-10). The map stretches with the screen, so the 14 islands are pictures of their own over one painted sea, not one painting. The pawns have a standing picture and a spin; the hop, squash and wobble are still the game's own movement. Every drawing stays as the fallback. Contact sheet: `docs/screenshots/maths-quest-art-1.png`.
  - Batch 2 done: Rowan (Q-01), Fidget the fox (Q-02 part 1), Mrs Bustle and Tock (Q-04). They are moving pictures, played by the same code as Tilly and Cog (now `src/homework/worlds/actors.ts`), on the map, in Quests, at the Market Stall and in the Hunts. This also does the map's half of MQ-18; Fidget's silly moments in a round are still to do. No `.glb` was made, because nothing in Maths Quest shows them in 3D. The butterfly chase runs into the distance, so nothing is cut off at the picture's edge. Contact sheet: `docs/screenshots/maths-quest-art-2.png`.
  - Batch 3 done: all fourteen fold-out boards (Q-05; the five Should ones came almost free, as the islands' scenery is shared), the board-game table (Q-07) and the board pieces (Q-08). Each place has one picture of about 70 KB, fetched when it is opened: the whole board, shown on its own page, and the strip above a round. The board's twelve space centres are in its list as `s0` to `s11`, ready for MQ-10. A round's spaces are pictures of their own over the strip, not painted in, because rounds are different lengths and the path slides. The die only rolls by at the start, and neither it nor the dust shows in calm mode. The table takes the plain one's place in the classroom. Contact sheet: `docs/screenshots/maths-quest-art-3.png`.
  - Batch 4, Quest cards, discoveries and stickers (Q-09, Q-11, Q-12). Three scripts: `quest_cards` (story card, three step cards, crayon tick), `quest_finds` (14 discoveries, each with eight turning frames) and `quest_tokens` (wooden sticker tokens). A discovery just won is now shown large beside the treasure map; it turns round twice, then stands still (no turning with calm mode or reduced motion). The stickers are put together from a token and pictures already made, not drawn as separate files; their ids are the same. Friends who have no Blender picture yet keep their drawings on their stickers and Quest cards. The old drawing is under every picture. Also put right: turning frames no longer show on top of one another at the start, and the adventures page of the sticker book no longer runs off the edge with five stickers. Pictures: `docs/screenshots/maths-quest-art-4.png`.
  - Batch 5, picture items and the Market Stall (Q-15, Q-16). Four scripts: `quest_things` (sorting things in five colours, the six things that are counted and priced, pictogram symbols, the tree stump, the stall's ten goods), `quest_scenes` (15 story cards, 3 skies, teddy in 6 places), `quest_customers` (8 animals, 3 poses each) and `quest_market` (awning, counter, till, dish, coin cup, basket in 4 fills). The question pictures are fetched while the map is up. Coins and notes are still exact drawings, as the prompt asks, with its colours, thick rims and curved 20p and 50p; a test holds their sizes to the real ones, in place of a rendered reference sheet. The prompt's socks, shells to sort, egg, notebook, crayons, spade and flower pot are not made: no question uses them. Half-hidden and dashed ("gone") things stay drawings. Also put right: Quest cards were cut wrongly on screens that load the smaller pictures, and the till's numbers were not in our font. Pictures: `docs/screenshots/maths-quest-art-5.png`, `maths-quest-stall.png`.
  - All the Must art is made.
- [x] **MQ-18** Animated Rowan and Fidget; silly moments (Should, moved up so the new art shows)
  - In about one round in five the wooden pawn turns into the real fox for two seconds after a right answer: his tail trips him up, he sneezes leaves, or he follows a butterfly off the board and brings it back on his nose. Once a round at most, not on the first or last answer, not in story Quests, and never in calm mode, with reduced motion or over the voice. The next question waits for him; a tap moves on, and that tap can't land on an answer. Squirrels, beavers, Pippa, Ripple, Barometer and Chartie have no moving pictures yet: they are drawings with a hop (Should art).
- [x] **MQ-21** Tests (add tests with every change; tick once pass 1 is covered)
  - All the pack's points are covered, spread over `quest`, `questStories`, `questBoard`, `questSilly`, `questArt`, `marketStall` and `treasureHunt` tests instead of one file. Saved ids are now on a fixed list.
- [x] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
  - Every place played through by a script, by touch or by keyboard, at tablet and phone size: Watch, Together, On my own, the win and its Quest, with a wrong answer in each. Compared with the mock-ups. Put right: on a phone Next and Got it! could be off the bottom of the Watch page, a place's board slid under the title, and long questions touched the top of their card; piles of coins to choose from were tiny and are now one wide card each; a new sticker no longer sits on top of Rowan's Treasure Hunt invitation. Different from the mock-ups on purpose: the shortcut and special spaces are MQ-10 (Should), and there is no pawn on a place's big board yet. Not played on a real tablet, and the voice was not heard. Not merged: this branch is the live one.
- [ ] **STOP: the children try it**

### 1.10 Dream House

[changes](games/dream-house/changes.md) · [design](games/dream-house/design.md) · [art](games/dream-house/art/asset-list.md)

**Session Dream M1**

- [x] **1** Fix tray scrolling and stray drops on touch
- [x] **2** Safe bin (the toy box) and Undo
- [x] **3** Speak every message; a kind visiting line

M1 done 24 December. The tray scrolls with a sideways swipe; pull a piece up, or hold it still, to pick it up; a quick tap drops it in. A touch that is taken away places nothing. The toy box replaces the bin, Undo goes back 20 changes, and every message is spoken. Checked by touch in the browser at 844×390 and 1180×820. The voice was not listened to.

**Session Dream M2**

- [x] **4** Small render fixes: hover, texture disposal, cached thumbnails
- [x] **5** Save version 2 with migration
- [x] **6** Align colours with the master palette

M2 done 24 December. Fifty repaints leave the texture count at 7. Furniture pictures are made once a page, six a frame. The save step is in `core/saveSteps.ts` with the others, so old saves are backed up first; walls go to the nearest paint of the same family. The colour buttons moved from over the room to the grass beside it: two columns on a tablet, a block of four across on a phone.

**Session Dream M3**

- [x] **7** Fair rewards: no coin tap, stars from requests
- [x] **8** Load Blender furniture (glb) with a recolourable accent and a fallback

M3 done 24 December. Showing the town earns one coin for every two new pieces (six at most) and one a day for tidying, and pressing it again earns nothing. All 38 pieces have Blender models that take any of the ten colours, with the built-in ones used until they load. The tray pictures are drawn from the models themselves, so there is no separate picture file to keep in step. The cake has strawberries, not candles.

**Session Dream M4**

- [x] **9** Walk and play: your animal lives at home, and furniture does things

M4 done 24 December. The child's animal walks by stick, tap or keys and goes round the furniture; all 38 pieces do something when tapped or walked into. The big paintbrush opens decorating and the tick closes it, so "Show the town" is now the green house button. Visiting, your own animal walks and plays and nothing can be moved. Every piece was played with in the browser.

**Session Dream M5**

- [x] **10** Pom-Pom and visitor requests
- [x] **11** Cosy Hearts and house levels

M5 done 24 December. Eight visitors, 32 picture wishes (the first few callers ask for one thing), Pom-Pom, a checklist that ticks itself, a dance, and a results card of one star a wish. Cosy Hearts fill the bar. The first present, a pet that follows you about, is made; the Attic, Treehouse, furniture sets, outside paint and pond come with their own changes. Until each is made the bar doesn't promise it, and the hearts are kept, so it is given the day it is ready (`READY` in `progress.ts`). Pom-Pom sits front right, because the thumb stick covers the front left on a phone. All the new characters are made in code or borrowed from their own games.

**Session Dream M6**

- [x] **12** Phone performance budget for a full room and the whole house

Done 24 December, with change 15. Numbers in `docs/dream-house.md`: every view is inside its limits with 180 pieces in the house. With a visitor and a pet there too, the whole-house view alone goes over, at 164 draw calls against 150. Measured in a browser on the build machine, not on a tablet. `?perf` already does what the prompt's `?stats` asks for.

**Session Dream M7**

- [x] **15** The walk-through house: one connected house, stop in any room to decorate

M7 done 24 December. The game opens on the whole dolls' house, then goes to your animal at the front door. Walk by the stick, by tapping a floor, a room in the house, or its picture at the top. Archways and stairs draw you in, so the stick needn't be exact. Different from the prompt:

- The garden is out through the living room, on the right, as in the design's plan and mock-up 1. Behind the kitchen it could not be seen from the front.
- The attic stays behind a curtain and the treehouse is not there until change 29 makes them. Neither is promised as a present yet.
- The floors above lift away while walking, so that the pictures on the back wall can be seen.
- Decorating stops with the tick or B. The stick is put away while decorating.
- The hall, stairs, frame and roof are made in code for now (`house_*` in the art list).

**Session Dream M-art** (may take several sittings)

People done 24 December: Pom-Pom, Lulu Lamb, Barnaby Bun, Mr Bumble, and the kitten, puppy and bunny (`art/blender/dream/people.py`). They are moved by turning their parts in `toys.ts`, not by a rig, and the code-made ones step in if a file is missing. The furniture was done with M3 and M4. 

House done 24 December: the stairs, front door, coat hooks and roof (`art/blender/dream/house.py`). The rooms' walls, floors, archways and floor edges stay code-made, because the children paint them and each room is merged for speed. They already have the shapes the art list asks for (`room_*`, `house_frame`, `house_hall`, `house_landing`), so no models are needed. Pictures done 25 December (`art/blender/dream/sprites/dream_bits.py`): the present (its lid flies off), the hearts, stars, puffs, bubbles, drops, notes and Zs, and the room and paint icons redrawn with an ink line. `glitter_star` as something to collect comes with change 16, which is not built: the shared star is ready for it. The Attic's and Treehouse's icons come with those rooms.

Played through from the first card to the results on 24 December, by a script with one finger, as a new Little Helper and a new older child, on a phone and a tablet size (`node scripts/dream-smoke.mjs`, change 28). It is not the children, and not their tablets. That found and fixed: a visitor rang before a new child had touched anything (now after the first piece goes in), a visitor's card could cover the results, a slanting pull from the tray only scrolled it, and "1 things". Daily stars and the shop have no tests because they are not built (changes 16 and 21).

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [x] **28** Tests for the new rules (add tests with every change; tick once pass 1 is covered)
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 1.11 French Town

[changes](games/homework-hub/french-town/changes.md) · [design](games/homework-hub/french-town/design.md) · [art](games/homework-hub/french-town/art/asset-list.md)

**Session French M1**

- [x] **1** Bug sweep
- [x] **2** Satnav station map (Ezra's junctions are a T, not a crossroads, as he is never asked to go straight on; his hand points once only the right arrow is left)

**Session French M2**

- [x] **5** Recorded French audio pack (one .mp3 a line, which every tablet can play, rather than two kinds; a child's name is never in one)
- [x] **3** French joins the learning levels
- [x] **4** Word memory and gentle review

**Session French M3**

- [x] **7** Passport v2 and save version 2
- [x] **8** Mon carnet sticker album
- [x] **6** Little Explorer mode for Ezra

**Session French M4**

- [x] **9** La liste de Lucie: three daily errands
- [x] **10** Diorama interiors and shopkeepers (drawn in code; the Blender pictures come with the art)
- [x] **32** Phone performance pass (97,000 triangles, 34 draw calls; measured here, not on a tablet)

**Session French M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time (what belongs to the Should places waits for them)
- [x] **33** Tests, autoplay and docs (`npm run french-autoplay`)
- [x] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 1.12 Tumbledown Tower

[changes](games/tumbledown-tower/changes.md) · [design](games/tumbledown-tower/design.md) · [art](games/tumbledown-tower/art/asset-list.md)

**Session Tower M1**

- [x] **C1** Fix floor numbers for 4+ floors
- [x] **C2** Stop GPU memory growing every room
- [x] **C3** Split `index.ts` into modules before adding content

**Session Tower M2**

- [x] **C14** Save version 2
- [x] **C4** Speak every line, with a "say it again" button (the ear is 64 px and stays 8 seconds after the bubble)
- [x] **C12** Palette pass to Toy Box Town colours

**Session Tower M3**

- [x] **C15** Little Flame rules
- [x] **C16** Little Climb mode
- [x] **C17** Charm cards: tap to hear, tick to choose; bigger buttons

**Session Tower M4**

- [x] **C19** Feel pass
- [x] **C25** Boss rework
- [x] **C28** Floor stars and the Lantern Book (no Friends tab until there are friends to find, in C21)

**Session Tower M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time (43 models; the screen icons were already drawings in `hud.ts`)
- [x] **C35** Load Blender models with fallbacks (Must, moved up so the new art shows). Rooms are 45 to 90 draws with shadows, not the 40 asked for; triangles are well inside
- [x] **C37** Autopilot and tests cover the whole new climb (add tests with every change; tick once pass 1 is covered): `npm run test:tower`
- [x] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge (both played through by the computer, by taps on Easy and with the stick; nobody has tried it on a tablet)
- [ ] **STOP: the children try it**

### 1.13 Word Detectives

[changes](games/homework-hub/word-detectives/changes.md) · [design](games/homework-hub/word-detectives/design.md) · [art](games/homework-hub/word-detectives/art/asset-list.md)

**Session Detectives M1**

- [x] **1** Bug fixes: duplicate words, Next case, trail records, speech
- [x] **2** Palette, own culprit art and save version 2
- [x] **3** Word bank: parts or syllables for every word, affix decoys, capitals

**Session Detectives M2**

- [x] **4** Case engine refactor (stories, scenes, clue types)
- [x] **5** 42 stories and 36 mystery friends (content)
- [x] **6** Puzzle Lane map and neighbourhoods

**Session Detectives M3**

- [x] **7** The agency front page
- [x] **8** Investigation scenes and the Magnifier Hunt
- [x] **9** The case board and silhouette reveal

**Session Detectives M4**

- [x] **10** Ezra: Read it alone
- [x] **12** Ebony-Rose: Secret Notes (spell the word)
- [x] **17** Detective ranks and gadgets

**Session Detectives M5**

- [x] **18** Casebook sticker album and Who's Who album
- [x] **22** Celebrations and juice pass

**Session Detectives M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
  - Done: Dot, all 36 friends, the kiosk, the six neighbourhoods and the wrapped one, the Bakery Row and Pond Park pictures with every thing in them, the badges, the small things, and 31 pictures for Read it alone. Four pictures (Garden Patch, Toy Shop Square, Harbour Steps, Hilltop Fair) and the gadgets are Should items, and are still drawn in code.
- [x] **23** Sprites, sound and the classroom prop (Must, moved up so the new art shows)
  - The sounds are made in code (`sounds.ts`), so there are no sound files, and there is no background tune: the words are the thing to hear. Clover and Mrs Mop come with their own changes.
- [x] **25** Tests and autoplay for both children (add tests with every change; tick once pass 1 is covered)
  - `finds.ts`. Done with change 19, which needs it.
- [x] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
  - Played in a browser at 844x390 and 1280x800, not on the family's tablet.
- [ ] **STOP: the children try it**

### 1.14 Clickety Junction

[changes](games/clickety-junction/changes.md) · [design](games/clickety-junction/design.md) · [art](games/clickety-junction/art/asset-list.md)

**Session Clickety M1**

- [x] **1** Pay town coins however the child leaves
- [x] **2** The green stopping zone shows the real zone size
- [x] **3** Points button shows left, straight or right

**Session Clickety M2**

- [x] **4** Clear timers when leaving, and pause counting with the pause card
- [x] **5** Never stuck: Back always offered, plus "Call the signaller"
- [x] **9** Speech queue with priorities

**Session Clickety M3**

- [x] **6** Keep the train in view: camera framing and fading scenery
- [x] **7** Camera button for children
- [x] **8** Toy Box Town restyle of the HUD and off-palette colours

**Session Clickety M4**

- [x] **13** Build the remaining train and car models (14 trains and cars, 8 loads, all with code-made stand-ins)
- [x] **11** Train Yard v1: build your train, couple wagons, buy with Coppers (C5a)

**Session Clickety M5**

- [x] **12** Engine Shed v1 ("Paint and Fix"): wash, paint, parts, turntable (C5b)
- [x] **14** Hub redesign: the Engine Shed hub screen
- [x] **15** How-to-play cards, and results with stars and a board

**Session Clickety M6**

- [x] **10** Grown-ups' "move up a stage" button and the Driver's Cap ceremony

**Session Clickety M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time (the rabbit passenger waits for change 16, which puts passengers on the platforms; curved track, points and hills are shaped by the game to fit the line)
- [x] **35** Swap code-built scenery for the Blender kit, with phone budgets (Should, moved up so the new art shows)
- [x] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 1.15 Learning Arcade

[changes](games/homework-hub/learning-arcade/changes.md) · [design](games/homework-hub/learning-arcade/design.md) · [art](games/homework-hub/learning-arcade/art/asset-list.md)

**Session Arcade M1**

- [x] **LA-01** Arcade answers count like every other round
- [x] **LA-02** Fair round credit for tiny Try Again rounds
- [x] **LA-03** Bests per way of playing on the floor

**Session Arcade M2**

- [x] **LA-04** Pause the clock when the app is hidden
- [x] **LA-07** Palette pass and Penny's voice for borrowed questions
- [x] **LA-08** Ezra: shorter rounds and a one-tap start

**Session Arcade M3**

- [x] **LA-36** Big-buttons fallback, calm mode, phone performance
- [x] **LA-09** Cabinet game frame: "the answer is the joystick"

**Session Arcade M4**

- [x] **LA-24** Penny Tokens
- [x] **LA-26** Three stars per cabinet and effort plaques
- [x] **LA-31** The new arcade floor

**Session Arcade M5**

- [x] **LA-10** Duck Dip (Count & Match)
- [x] **LA-11** Bubble Pop (Sound Pop)
- [x] **LA-12** Word Fishing (Word Pop)

**Session Arcade M6**

- [x] **LA-13** Shape Parade floats
- [x] **LA-15** Table Pinball (was Table Blaster)
- [x] **LA-14** Roll-a-Ball (Mental Maths)

**Session Arcade M7**

- [x] **LA-16** Spelling Racers (Spelling Sprint)
- [x] **LA-17** Riddle Box (Word Meanings)
- [x] **LA-18** Token Pusher (Mixed Bag)

**Session Arcade M8**

- [x] **LA-19** The Second-Go Claw (Try Again)
- [x] **LA-25** The Prize Counter

**Session Arcade M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
  - 14 picture sheets (Penny and her hats, every game, the cabinets and trims, the prizes) and the classroom's arcade table. The sheets add up to about 0.8 MB, and every one has its drawing underneath. The Should art comes with the Should changes.
- [x] **LA-34** Blender art into the game (Should, moved up so the new art shows)
- [x] **LA-37** Tests (add tests with every change; tick once pass 1 is covered)
- [x] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge (played by the computer in a browser at phone and tablet sizes; nobody has tried it on a tablet)
- [ ] **STOP: the children try it**

### 1.16 Block Builder

[changes](games/block-builder/changes.md) · [design](games/block-builder/design.md) · [art](games/block-builder/art/asset-list.md)

**Session Blocks M1**

- [x] **1** Stop the Snap coin farm, make stars mean something, and set up fair town coins
- [x] **2** Fix New World leaking sky objects

**Session Blocks M2**

- [x] **3** Scoop water and stop endless floods
- [x] **5** Match block colours to the master palette
- [x] **6** Kinder night and an "Always day" switch

**Session Blocks M3**

- [x] **7** Save v2 with migration and three world slots
- [x] **8** Undo button
- [x] **10** Tests for every rule (packs, bugs, treasure, orders and ranks get theirs with their own changes)

**Session Blocks M4**

- [x] **11** New screen layout: tool belt at the bottom
- [x] **12** Tap far away to walk there and build (reach ring). The see-through block shows on the block under the finger, not 40 px above it: raised, it pointed at a different block from the one that changes
- [x] **14** Ladders, stairs and a "help me climb"

**Session Blocks M5**

- [x] **16** New help cards with Digby's spoken tips
- [x] **17** Safer New World: the My Worlds shelf
- [x] **19** Blueprint jobs with ghost blocks and 3 stars

**Session Blocks M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time. The block kit, tray, Digby, the Sunny Meadow and the shared gem. The back wall stays code-made (tiles there would be 1,200 more things to draw, nearly all hidden)
- [x] **36** Blender block kit in the game (Should, moved up so the new art shows). Only blocks near the camera are drawn, and one plain box a block makes the shadows, so it is lighter than before
- [ ] **37** Blender characters, props and backdrops in the game (Should, moved up so the new art shows)
  - Digby and the meadow are in. Brickbugs, treasures, the hut, the postbox and the other places come with the sessions that need them (22 to 25)
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 1.17 Discovery Museum

[changes](games/homework-hub/discovery-museum/changes.md) · [design](games/homework-hub/discovery-museum/design.md) · [art](games/homework-hub/discovery-museum/art/asset-list.md)

**Session Museum M1**

- [x] **1** Cancel stray timers when the child leaves
- [x] **2** Small fixes: sort hints, predictions aren't wrong, Again button, ticket toast
- [x] **3** Palette pass, brighter labs, one name

**Session Museum M2**

- [x] **4** Split `discovery.ts` into screens and a router
- [x] **14** Learning levels drive every stage
- [x] **15** Mini game framework tied to packs

**Session Museum M3**

- [x] **16** Experiment Notebook: tables and bar charts
- [x] **9** Explorer Passport, Discovery Stars and ranks
- [x] **10** Mystery Crates (spaced review as unboxing)

**Session Museum M4**

- [x] **30** Sound, juice and celebrations pass
- [x] **5** The walkable 3D Toy Museum
- [x] **6** Exhibit cases that wake up (toys are the packs' own pictures until the M-art session)

**Session Museum M5**

- [x] **7** Curio comes alive
- [x] **8** 2D museum map fallback
- [x] **18** Mini game: Fossil Dig

**Session Museum M6**

- [x] **26** Content batch 3: six new exhibits (a grown-up should read the facts through once: see docs/discovery-museum.md)

**Session Museum M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time (Curio, all 21 toys, the hall, globe, cases, gallery rooms, a big toy for each gallery, crates and their dock. The hall and rooms come in pieces, because how many doors and cases there are depends on the child; the painted back walls stay as drawings)
- [x] **31** Tests, autoplay and screenshots for everything (add tests with every change; tick once pass 1 is covered)
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 1.18 Comet Couriers

[changes](games/comet-couriers/changes.md) · [design](games/comet-couriers/design.md) · [art](games/comet-couriers/art/asset-list.md)

**Session Comet M1**

- [x] **1** Fix the first job's wrong planet and remove birthday content
- [x] **2** Stop late results after leaving the game
- [x] **3** Post rounds: drop every letter for a planet at once

**Session Comet M2**

- [x] **4** Story jobs earn Thank-you Stamps (reputation)
- [x] **5** Never lose an offline delivery
- [x] **6** Nova speaks every line

**Session Comet M3**

- [x] **7** Little Courier setting for the 4-year-old
- [x] **8** Three-thing HUD
- [x] **9** One results screen for cargo

**Session Comet M4**

- [x] **10** Palette pass and kinder condition colours
- [x] **11** Money made simple: Comet Tokens and Thank-you Stamps
- [x] **12** Gran's Chapter Map

**Session Comet M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time _(folk, ten ships, planets, station, lanes, parcels and crates; still drawn in code: skies, glows, Nova's faces, chapter tiles, badges and buttons)_
- [x] **26** Load Blender models with code fallbacks (Should, moved up so the new art shows)
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 1.19 Bobbin and the Moonscale Door

[changes](games/bobbin-moonscale-door/changes.md) · [design](games/bobbin-moonscale-door/design.md) · [art](games/bobbin-moonscale-door/art/asset-list.md)

**Session Bobbin M1**

- [x] **1** Always at least one star for a finished level; new star rules
- [x] **2** Dragon Coin index fix and map check
- [x] **3** HUD chip opacity fix

**Session Bobbin M2**

- [x] **4** Story pictures use real coin counts
- [x] **5** Save v2 and a data-driven world table
- [x] **6** Palette and Fredoka clean-up

**Session Bobbin M3**

- [x] **9** Fewer draw calls and allocations when a level loads _(1-3 from 152 to 64 draw calls; 1-4 60; 2-3 74)_
- [x] **11** Down is never Action
- [x] **13** Buttons can't be farmed _(a replay's own pay is capped at 4 town coins; a new coin or secret found on it is always paid in full)_

**Session Bobbin M4**

- [x] **14** One level list shared with the Town Hall
- [x] **16** Two-spread storybook map with page turns _(Worlds 3 and 4 are question marks until their levels are made in M6 and M7)_
- [x] **17** Scamper in the validator from World 3

**Session Bobbin M5**

- [x] **18** Rooftop tiles and the `rooftops` theme _(night blue is the palette's; 22, the lanterns, came along with it)_
- [x] **19** Washing lines and sock bounces
- [x] **20** Chimney puffs, weathervanes and clock hands

**Session Bobbin M6**

- [x] **21** World 3 baddies and Dozy the Dormouse
- [x] **23** World 3 maps: 3-1 to 3-4, 3-g and 3-f _(the Clock Door question is change 30, in Pass 2)_
- [x] **25** World 4 mechanics: bouncy clouds, cloud stairs, rainbow slides _(pink-white is mixed from the palette)_

**Session Bobbin M7**

- [x] **26** World 4 maps: 4-1 to 4-3
- [x] **27** The Moonscale Door ending _(the ten counted coins go in a little slower than the prompt says, so each number can be heard; "watch it again" is the door on the map until change 31)_
- [x] **34** Ezra buttons mode, glide reminder and calm camera

**Session Bobbin M-art** (may take several sittings)

- [x] Make the Must art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
  - 41 models from `art/blender/bobbin/` (`folk`, `baddies`, `dragons`, `props`): Bobbin, Wisp, Mrs Thimbleby, Dozy, the owl, the Countess, all nine cheeky ones, Marmalade, the egg, Crumpet, and the coins, page, lantern, bell, gong, snail, cart, boats, socks and balloon. The game moves named parts, as in the other games, so there are no Blender animations. Weathervanes, clock, cogs, rainbow, clouds, tiles and backgrounds stay code-made: they already match the pack's look, stretch to each level, and draw in one call.
- [x] **37** Blender models plugged in with code fallbacks (Should, moved up so the new art shows)
  - `src/games/bobbin/toys.ts`. World 1 loads first, the rest while the map is up. `tests/bobbinArt.test.ts` checks both ways: sizes, decks, movement, fading and outfits.
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

## Pass 2. Every Should change

### 2.1 Bolt's Big Rescue

[changes](games/bolts-big-rescue/changes.md) · [design](games/bolts-big-rescue/design.md) · [art](games/bolts-big-rescue/art/asset-list.md)

**Session Bolt S1**

- [x] **6** Clear bolt counter (this run vs your coins)
  - The small number says how many of the level's own bolts are left ("12 left", then a tick), not "of M", because grumpy things drop extra ones.
- [x] **9** Palette clean-up to the master palette
- [x] **10** Leaderboards, trophies and town events per world
  - Boards and trophies come from `levels/names.ts`. World 2 brings kites to the town. The beehive (w3) and clock tower (w4) come with those worlds; the bouncy castle stays on the first boss until there is a World 5, or nobody could earn it.

**Session Bolt S2**

- [x] **15** Level card v2 (picture-first)
  - The pictures are taken from the real game by `npm run bolt-pictures` and kept (about 7 KB each), so the island doesn't have to build eight levels every time it opens. Run it again when a level changes.
- [x] **16** Tinkerbots live and work on the island
  - Jobs are in `jobs.ts`, not on each level's Tinkerbots. What they have made comes from who is rescued, so there is nothing new to save.
- [x] **17** Rescued-before Tinkerbots show as "visiting friends"

**Session Bolt S3**

- [x] **22** Golden Gears build gadgets at Granny Sprocket's Gadget Bench
  - On Easy the first two make themselves as soon as there are gears for them.
- [x] **23** Paint and Hat Shop (bolts buy looks)
  - The shop opens when Dotty the Painter is home. Bought things are kept as `paint:<id>` and `hat:<id>`.
- [x] **24** Bot Book sticker album
  - Stickers are drawn from the game's own models by `npm run bolt-pictures -- stickers`, until the Blender ones.

**Session Bolt S4**

- [x] **25** Level badges and Pip's times
  - Pip's times are 50 to 75 seconds, worked out from how far there is to go. If the children find Speedy too easy or too hard, change `pipTime` in the level.
- [x] **26** Bonus Gear Door level per world
  - Mushroom Mania and Bubble Express. Each friend brings a secret hat (never sold). Bonus levels have no board in the Town Hall.
- [x] **27** Bigger celebrations (rescue dances, finish party)

**Session Bolt S5**

- [x] **28** Pip's Bubble Lift after repeated falls
- [x] **30** Silly moments: idle antics, toy sheep, Silly Switches, Pip jokes
- [x] **31** Bolt's own music, sounds and voice lines
  - Everything is made in code, so there are no sound files to credit. Nobody has listened to the new tunes or sounds yet: worth a listen in each world. Worlds 4 and 5 get their tunes with their levels.

**Session Bolt S6**

- [x] **29** World 3 Buzzy Woods + Big Buzz
- [x] **33** Calm camera and camera zones
  - The flower crown hat was already in the shop, so the Queen's Gardener brings a new one of their own, the Queen Bee's flower crown. Nobody loses a hat.
  - The bosses were fought by a pretend player in the tests on every difficulty, and stepped through in a browser. Nobody has played World 3 start to finish by hand yet.

**Session Bolt S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.2 Homework Hub classroom

[changes](games/homework-hub/hub/changes.md) · [design](games/homework-hub/hub/design.md) · [art](games/homework-hub/hub/art/asset-list.md)

**Session Hub S1**

- [x] **H-03** Seeded, fair shuffles in worlds
- [x] **H-08** Listener clean-up in the classroom
- [x] **H-17** The ticket printer

**Session Hub S2**

- [x] **H-16** Biscuit the classroom guinea pig
- [x] **H-18** Streak flowers
- [x] **H-14** Learning rewards reach Brick Town
  - Biscuit, the hutch, the printer and the flowers are made in code for now; the Blender ones come with the Hub art. Coins for a sticker page are 50, once a page, and a grown-up can turn them off.

**Session Hub S3**

- [x] **H-24** Learning goals panel for grown-ups
- [x] **H-23** Homework Hub sound pack
  - Made in code like every other sound in the app, so there are no files to load or licence; muting and the quieter tune under speech come with it.
- [x] **H-20** Classroom rebuilt in Blender
  - The room, furniture, printer, hutch, flowers and Biscuit, in their own art area (`classroom`, 1.5 MB). About 99 draws with shadows (212 before; 61 without) and 119,000 triangles. The pack asks for 60 draws: the child, Biscuit and the nine signs move, so they stay apart. With no models the simple room is used.

**Session Hub S4**

- [x] **H-21** 3D guides in the worlds
  - Tilly, Cog, Rowan and Fidget were done with their own games; Captain Nova and Beep are new. In the classroom Nova, Tilly and Rowan stand by their tables as moving pictures, not 3D models, because the room is at its triangle limit.

**Session Hub S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.3 Number Rocket

[changes](games/homework-hub/number-rocket/changes.md) · [design](games/homework-hub/number-rocket/design.md) · [art](games/homework-hub/number-rocket/art/asset-list.md)

**Session Rocket S1**

- [ ] **NR-09** Planet surface scenes
- [ ] **NR-12** Play game: Asteroid Sort
- [ ] **NR-13** Play game: Flash Comets

**Session Rocket S2**

- [ ] **NR-07** The Deep Space Voyage (Year R long journey)
- [ ] **NR-17** Beep's silly moments
- [ ] **NR-16** Rocket paint shop

**Session Rocket S3**

- [ ] **NR-19** Number Rocket sound set
- [ ] **NR-21** Learning goals data

**Session Rocket S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.4 Turbo Town

[changes](games/turbo-town/changes.md) · [design](games/turbo-town/design.md) · [art](games/turbo-town/art/asset-list.md)

**Session Turbo S1**

- [ ] **T06** Honest best laps kept in the wallet
- [ ] **T09** Tidy away the old Turbo files, carry old cars over
- [ ] **T30** Results card in the Brick Town style

**Session Turbo S2**

- [ ] **T08** Computer drivers become a cast
- [ ] **T17** Golden Spanners to collect
- [ ] **T18** Secret shortcuts in 3D

**Session Turbo S3**

- [ ] **T19** Jumps and ramps
- [ ] **T14** Driving School at the Practice Lot
- [ ] **T20** Dot's Doughnut Deliveries

**Session Turbo S4**

- [ ] **T21** Paint & Style 2
- [ ] **T22** Economy pacing and the Boost upgrade
- [ ] **T25** Podium ceremony and the trophy shelf

**Session Turbo S5**

- [ ] **T26** Town life and silly moments
- [ ] **T13** Star rewards that add, never lock
- [ ] **T23** Family ghosts in time trials

**Session Turbo S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.5 Times Tables Workshop

[changes](games/homework-hub/times-tables/changes.md) · [design](games/homework-hub/times-tables/design.md) · [art](games/homework-hub/times-tables/art/asset-list.md)

**Session Tables S1**

- [ ] **TT-03** Pictures for 11 and 12
- [ ] **TT-15** Robot upgrades
- [ ] **TT-12** Play game: Array Builder

**Session Tables S2**

- [ ] **TT-11** Play game: Robot Disco
- [ ] **TT-14** Beat the Bell
- [ ] **TT-16** Learn becomes "Watch the machine"

**Session Tables S3**

- [ ] **TT-20** Workshop sound set
- [ ] **TT-21** Learning goals data

**Session Tables S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.6 Dragon's Secret

[changes](games/dragons-secret/changes.md) · [design](games/dragons-secret/design.md) · [art](games/dragons-secret/art/asset-list.md)

**Session Dragon S1**

- [ ] **18** One signature gadget per world
- [ ] **19** A third main level per world
- [ ] **17** Per-world creatures

**Session Dragon S2**

- [ ] **20** Castles themed to their Keeper
- [ ] **22** Meet Ember early
- [ ] **23** Ember's Lair

**Session Dragon S3**

- [ ] **24** Ember's Sky Lanterns: flying challenges
- [ ] **21** Keepers become friends
- [ ] **25** Celebrations and juice

**Session Dragon S4**

- [ ] **26** Painted board-game map
- [ ] **27** World music and sounds
- [ ] **28** Silly surprises

**Session Dragon S5**

- [ ] **29** Explorer stamps and stamp book
- [ ] **35** Performance pass

**Session Dragon S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.7 Word Workshop

[changes](games/homework-hub/word-workshop/changes.md) · [design](games/homework-hub/word-workshop/design.md) · [art](games/homework-hub/word-workshop/art/asset-list.md)

**Session Workshop S1**

- [ ] **11** Ezra: Sound Hunt
- [ ] **12** Ezra: Magnet Board free play
- [ ] **13** Ezra: Silly Soup and silly words

**Session Workshop S2**

- [ ] **14** Ezra: Caption Camera and Pipkin's Shopping List
- [ ] **17** Ebony-Rose: Sound Sorter and Rule Detective
- [ ] **18** Ebony-Rose: Suffix Conveyor and Prefix Paint

**Session Workshop S3**

- [ ] **19** Ebony-Rose: Homophone Hat Stand and Quill's Radio
- [ ] **20** Ebony-Rose: The Toy Box Times
- [ ] **21** Station medals

**Session Workshop S4**

- [ ] **23** Daily and weekly reasons to return

**Session Workshop S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.8 Pebble Hollow

[changes](games/pebble-hollow/changes.md) · [design](games/pebble-hollow/design.md) · [art](games/pebble-hollow/art/asset-list.md)

**Session Hollow S1**

- [ ] **7** Cheap change detection
- [ ] **6** Shared ladder and crystal meshes
- [ ] **13** Small save, goal and colour fixes

**Session Hollow S2**

- [ ] **12** Plan things before you can afford them
- [ ] **11** Move hand and Undo
- [ ] **21** Cosy rooms

**Session Hollow S3**

- [ ] **22** Twelve new furniture and decorations
- [ ] **31** While you were away
- [ ] **27** Pebbling personalities

**Session Hollow S4**

- [ ] **34** Tap for something silly
- [ ] **26** Pebbling Album, picture names and hats
- [ ] **25** Buried Treasures and the Finds Shelf

**Session Hollow S5**

- [ ] **28** Gobblegrubs become friends
- [ ] **23** Hazel's Cart
- [ ] **30** Bedtime stories

**Session Hollow S6**

- [ ] **32** Seasonal surprises
- [ ] **35** Town links for the new content
- [ ] **38** Hollow sound pack

**Session Hollow S7**

- [ ] **40** Palette pass
- [ ] **36** Visit the other Hollow and send a gift crate

**Session Hollow S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.9 Maths Quest

[changes](games/homework-hub/maths-quest/changes.md) · [design](games/homework-hub/maths-quest/design.md) · [art](games/homework-hub/maths-quest/art/asset-list.md)

**Session Quest S1**

- [ ] **MQ-07** Safer retelling
- [ ] **MQ-10** Region boards with special spaces
- [ ] **MQ-13** Play game: Clock Match

**Session Quest S2**

- [ ] **MQ-12** Play game: Shape Spotter
- [ ] **MQ-17** Explorer's backpack
- [ ] **MQ-19** Maths Quest sound set

**Session Quest S3**

- [ ] **MQ-20** Learning goals data

**Session Quest S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.10 Dream House

[changes](games/dream-house/changes.md) · [design](games/dream-house/design.md) · [art](games/dream-house/art/asset-list.md)

**Session Dream S1**

- [ ] **32** Decorate together (home server)
- [ ] **13** Surfaces: things on tables, shelves and beds
- [ ] **14** Both walls, no overlaps, snapping guides

**Session Dream S2**

- [ ] **16** Furniture Van shop
- [ ] **17** Furniture sets and the sticker sheet
- [ ] **18** House pet

**Session Dream S3**

- [ ] **19** Day and night, lamps that switch
- [ ] **20** Camera and private album
- [ ] **21** Daily glitter-star hunt

**Session Dream S4**

- [ ] **22** Your house in town shows more
- [ ] **23** Wallpaper patterns and more floors
- [ ] **24** Pinch zoom, pan and double-tap zoom

**Session Dream S5**

- [ ] **25** Juice pass: bounces, splats, music-box sounds
- [ ] **26** Little Helper and Designer modes
- [ ] **27** Fairer boards, trophies and weekly challenge

**Session Dream S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.11 French Town

[changes](games/homework-hub/french-town/changes.md) · [design](games/homework-hub/french-town/design.md) · [art](games/homework-hub/french-town/art/asset-list.md)

**Session French S1**

- [ ] **13** Celebrations and feedback
- [ ] **14** Coco the parrot
- [ ] **11** Lucie walks with you

**Session French S2**

- [ ] **12** A living square
- [ ] **15** Streets that open
- [ ] **21** La tour de l'horloge: morning routine

**Session French S3**

- [ ] **16** Le café
- [ ] **18** Le magasin de jouets
- [ ] **17** La ferme

**Session French S4**

- [ ] **20** Le théâtre: Jacques a dit
- [ ] **19** La plage
- [ ] **24** Les chansons

**Session French S5**

- [ ] **26** Make a sentence v2
- [ ] **27** Écris !
- [ ] **22** Le facteur: post round

**Session French S6**

- [ ] **23** Peins la ville
- [ ] **25** Les paires
- [ ] **31** Grown-ups' French view

**Session French S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.12 Tumbledown Tower

[changes](games/tumbledown-tower/changes.md) · [design](games/tumbledown-tower/design.md) · [art](games/tumbledown-tower/art/asset-list.md)

**Session Tower S1**

- [ ] **C5** Mrs Teacup's tea only when it helps
- [ ] **C6** Soft glow instead of a strobe flicker when bumped
- [ ] **C7** Camp panels stop Wick moving and close on leaving

**Session Tower S2**

- [ ] **C8** Pause card: Float home to camp, and Map
- [ ] **C9** Show Tick-Tock's fastest time board
- [ ] **C11** Make the Daily Tower truly the same for everyone

**Session Tower S3**

- [ ] **C13** Major-key music box tune for the tower
- [ ] **C18** HUD tidy
- [ ] **C20** Puzzle rooms

**Session Tower S4**

- [ ] **C21** Lost Friend rooms and the 12 Candle Kin
- [ ] **C22** Secret rooms
- [ ] **C24** Greenhouse baddies and the Snoozy Sunflower

**Session Tower S5**

- [ ] **C26** The Toy Attic floor and Sir Rockalot
- [ ] **C27** The Windy Roof, Shuffle's Game and a big Lantern finale
- [ ] **C29** Lift shortcuts after each boss

**Session Tower S6**

- [ ] **C30** Wick grows: flame sizes, flame colours, 10 more hats, wax stripes
- [ ] **C32** 12 new charms and charm "best friends" combos
- [ ] **C33** Daily Tower side by side, and the Daily Puzzle Tower

**Session Tower S7**

- [ ] **C34** Town unlocks, trophies and boards for the new content

**Session Tower S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.13 Word Detectives

[changes](games/homework-hub/word-detectives/changes.md) · [design](games/homework-hub/word-detectives/design.md) · [art](games/homework-hub/word-detectives/art/asset-list.md)

**Session Detectives S1**

- [ ] **11** Ezra: Snap! and the improved footprint trail
- [ ] **13** Ebony-Rose: Fingerprint Lab
- [ ] **14** Ebony-Rose: Witness Statements

**Session Detectives S2**

- [ ] **15** Ebony-Rose: Dictionary Dash
- [ ] **16** Ebony-Rose: Crack the Code by need, with the code wheel
- [ ] **19** Cold Case Cabinet with Mrs Mop

**Session Detectives S3**

- [ ] **20** Daily Mini Mystery
- [ ] **21** Big cases and street parties

**Session Detectives S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.14 Clickety Junction

[changes](games/clickety-junction/changes.md) · [design](games/clickety-junction/design.md) · [art](games/clickety-junction/art/asset-list.md)

**Session Clickety S1**

- [ ] **17** More kinds of job, from data
- [ ] **16** Passengers you can see
- [ ] **18** The Valley grows: 12 goals in three tiers, and the Valley Book

**Session Clickety S2**

- [ ] **22** Driver Passport: stamps and badges
- [ ] **23** Daily Golden Ticket job
- [ ] **19** Spotting Book: things to spot from the train

**Session Clickety S3**

- [ ] **20** Little surprises on the line
- [ ] **21** Free Ride mode
- [ ] **31** Train sounds and music

**Session Clickety S4**

- [ ] **25** Ebony-Rose starts at stage 2, with her own ladder to the full cab
- [ ] **24** Signal chip and a fair red-signal rule for older drivers
- [ ] **26** Timetable mode: station clocks and Beat the Clock (C7)

**Session Clickety S5**

- [ ] **27** Tidy the Yard: shunting puzzles (C7)
- [ ] **28** Brick Town links (C6)
- [ ] **29** New Lines map and Sandcombe Coast (C9)

**Session Clickety S6**

- [ ] **30** Frostfell Mountains, snowplough and rack railway (C10)

**Session Clickety S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.15 Learning Arcade

[changes](games/homework-hub/learning-arcade/changes.md) · [design](games/homework-hub/learning-arcade/design.md) · [art](games/homework-hub/learning-arcade/art/asset-list.md)

**Session Arcade S1**

- [x] **LA-05** Save the original question for Try Again; validate saved misses
- [x] **LA-06** Small fixes: Again after Try Again, duplicate hear button
- [ ] **LA-30** Streak lights, the golden question and Penny's silly moments

**Session Arcade S2**

- [ ] **LA-27** The arcade lights up
- [ ] **LA-28** Penny's Pick of the day
- [ ] **LA-29** Ghost run: race your own best

**Session Arcade S3**

- [ ] **LA-20** Blend-a-Bot (new cabinet, Ezra)
- [ ] **LA-21** Ring Toss (new cabinet, Ezra)
- [ ] **LA-22** Tick-Tock Shop (new cabinet, Ebony-Rose)

**Session Arcade S4**

- [ ] **LA-23** Toy Shop Till (new cabinet, Ebony-Rose)
- [ ] **LA-33** Arcade sound pack
- [ ] **LA-35** Grown-ups: arcade in the learning goals panel

**Session Arcade S5**

- [ ] **LA-32** Team Tokens: play together
- [ ] **LA-38** Update `docs/learning-arcade.md`

**Session Arcade S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.16 Block Builder

[changes](games/block-builder/changes.md) · [design](games/block-builder/design.md) · [art](games/block-builder/art/asset-list.md)

**Session Blocks S1**

- [ ] **4** Pop floating flowers and lamps
- [ ] **9** Faster redraws
- [ ] **13** Pinch zoom, two-finger pan, Find-me button

**Session Blocks S2**

- [ ] **15** Calm camera option
- [ ] **18** Digby the Mole, quarry foreman
- [ ] **20** Stamps: one-tap ready-made builds

**Session Blocks S3**

- [ ] **21** Brick Packs unlocked with gems and stars
- [ ] **22** Five biomes
- [ ] **23** Brickbugs and the Bug Book

**Session Blocks S4**

- [ ] **24** Buried treasure and the treasure map
- [ ] **25** Build Orders from townsfolk
- [ ] **26** Builder ranks and hard hats

**Session Blocks S5**

- [ ] **30** More challenges (27 in three rows)
- [ ] **31** Juicier feedback
- [ ] **33** Big Snap celebration with a photo of the build

**Session Blocks S6**

- [ ] **34** Quarry Gallery in town (3 snaps, real block looks)
- [ ] **35** Sound pack: woodblocks and toy piano

**Session Blocks S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.17 Discovery Museum

[changes](games/homework-hub/discovery-museum/changes.md) · [design](games/homework-hub/discovery-museum/design.md) · [art](games/homework-hub/discovery-museum/art/asset-list.md)

**Session Museum S1**

- [ ] **17** "I think… because…" predictions and fair-test switches
- [ ] **11** Gallery completion rewards that reach Brick Town
- [ ] **12** Curio's Lost Things (daily hunt)

**Session Museum S2**

- [ ] **19** Mini game: Magnet Fishing
- [ ] **20** Mini game: Shadow Theatre
- [ ] **21** Mini game: Habitat Homes

**Session Museum S3**

- [ ] **22** Mini game: Life Cycle Spinner
- [ ] **23** Mini game: Rocket to the Planets
- [ ] **24** Mini game: Bones Jigsaw with Mr Bones

**Session Museum S4**

- [ ] **25** Mini game: Weather Dress-Up Teddy
- [ ] **27** Photos for every pack, and the New Arrivals truck
- [ ] **28** Curate My Museum (3D room)

**Session Museum S5**

- [ ] **13** Museum Sleepover (night mode)

**Session Museum S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.18 Comet Couriers

[changes](games/comet-couriers/changes.md) · [design](games/comet-couriers/design.md) · [art](games/comet-couriers/art/asset-list.md)

**Session Comet S1**

- [ ] **13** Chapter 2: Comet Central "First Day at the Spaceport"
- [ ] **14** Chapter 3: Planet Bloom "The Great Harvest"
- [ ] **15** Chapter 4: Crystal Cove "The Snow Science Fair"

**Session Comet S2**

- [ ] **16** Chapter 5: Redrock and the Mining Zone "Old Lumpy's Lost Song"
- [ ] **17** Chapter 6: Neon Nova "Lights Out in Neon Nova"
- [ ] **18** Chapter 7 finale: Galaxy Edge "The Star Post Parade"

**Session Comet S3**

- [ ] **19** Doorstep moments
- [ ] **20** Postcards and the Sticker Book
- [ ] **21** Race Desk: the Zip and Zap Cup

**Session Comet S4**

- [ ] **22** Pilot Shop
- [ ] **23** Mystery parcels and the daily Special Delivery
- [ ] **24** Silly moments pack

**Session Comet S5**

- [ ] **25** Comet soundtrack and sounds
- [ ] **27** Brick Town links
- [ ] **28** Kinder storms and reduced motion

**Session Comet S6**

- [ ] **29** Split index.ts into job modules
- [ ] **30** Phone performance pass

**Session Comet S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

### 2.19 Bobbin and the Moonscale Door

[changes](games/bobbin-moonscale-door/changes.md) · [design](games/bobbin-moonscale-door/design.md) · [art](games/bobbin-moonscale-door/art/asset-list.md)

**Session Bobbin S1**

- [ ] **7** Shop Back without rebuilding the map
- [ ] **8** Spoken, picture-first map messages
- [ ] **10** Stuck hint that understands climbing

**Session Bobbin S2**

- [ ] **12** Pop the Bubble Berry early
- [ ] **15** Explicit "page appears at the end of the ride"
- [x] **22** Lanterns to light

**Session Bobbin S3**

- [ ] **24** World 2 glade and finale
- [ ] **28** Crumpet's First Flight epilogue
- [ ] **29** First-meeting hints

**Session Bobbin S4**

- [ ] **30** Clock Door learning moment
- [ ] **31** Story Pages 10–20 and the pop-up storybook
- [ ] **32** New outfits

**Session Bobbin S5**

- [ ] **33** Bell finale show and paper bird
- [ ] **35** Music moods for the new worlds
- [ ] **36** Brick Town unlocks, badges and boards

**Session Bobbin S6**

- [ ] **38** Map card checklist of what's left

**Session Bobbin S-art** (may take several sittings)

- [ ] Make the Should art in `art/asset-list.md` that is not made yet, 4 to 8 pieces at a time, with a contact sheet each time
- [ ] Show the new art in the game
- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] **STOP: the children try it**

## Pass 3. The Nice changes (the children choose)

### 3.1 Bolt's Big Rescue

[changes](games/bolts-big-rescue/changes.md) · [design](games/bolts-big-rescue/design.md) · [art](games/bolts-big-rescue/art/asset-list.md)

**Session Bolt N1**

- [ ] **34** World 4 Clockwork Factory + Goo-Gobbler
- [ ] **35** World 5 Cloud Castle + Gloop finale + ending
- [ ] **36** Daily Goo Splat challenge

**Session Bolt N2**

- [ ] **37** Rescue Relay (pass-the-tablet for two children)

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.3 Number Rocket

[changes](games/homework-hub/number-rocket/changes.md) · [design](games/homework-hub/number-rocket/design.md) · [art](games/homework-hub/number-rocket/art/asset-list.md)

**Session Rocket N1**

- [ ] **NR-20** Mission Control daily message

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.4 Turbo Town

[changes](games/turbo-town/changes.md) · [design](games/turbo-town/design.md) · [art](games/turbo-town/art/asset-list.md)

**Session Turbo N1**

- [ ] **T24** Turbo Task of the day
- [ ] **T31** Mirror and night versions
- [ ] **T32** Photo spot and postcards

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.6 Dragon's Secret

[changes](games/dragons-secret/changes.md) · [design](games/dragons-secret/design.md) · [art](games/dragons-secret/art/asset-list.md)

**Session Dragon N1**

- [ ] **30** Brick Town tie-ins
- [ ] **31** Buddy mode: two children, one tablet
- [ ] **32** Daily Scale Hunt

**Session Dragon N2**

- [ ] **33** Wren's wardrobe
- [ ] **34** Creature sticker book

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.7 Word Workshop

[changes](games/homework-hub/word-workshop/changes.md) · [design](games/homework-hub/word-workshop/design.md) · [art](games/homework-hub/word-workshop/art/asset-list.md)

**Session Workshop N1**

- [ ] **24** Brick Town rewards link
- [ ] **26** Classroom table prop from Blender

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.8 Pebble Hollow

[changes](games/pebble-hollow/changes.md) · [design](games/pebble-hollow/design.md) · [art](games/pebble-hollow/art/asset-list.md)

**Session Hollow N1**

- [ ] **29** Glowworm Lake boat and twinkle toy
- [ ] **37** Snap a picture for the Town Book

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.10 Dream House

[changes](games/dream-house/changes.md) · [design](games/dream-house/design.md) · [art](games/dream-house/art/asset-list.md)

**Session Dream N1**

- [ ] **29** Attic and Treehouse rooms
- [ ] **30** Outdoor garden
- [ ] **31** Heart sticker and gift when visiting

**Session Dream N2**

- [ ] **33** Tidy-up surprise
- [ ] **34** Room music box

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.11 French Town

[changes](games/homework-hub/french-town/changes.md) · [design](games/homework-hub/french-town/design.md) · [art](games/homework-hub/french-town/art/asset-list.md)

**Session French N1**

- [ ] **28** Souvenir shelf
- [ ] **29** Cache-cache
- [ ] **30** Bakery rush

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.12 Tumbledown Tower

[changes](games/tumbledown-tower/changes.md) · [design](games/tumbledown-tower/design.md) · [art](games/tumbledown-tower/art/asset-list.md)

**Session Tower N1**

- [ ] **C10** Save embers safely as they're collected
- [ ] **C23** Shuffle's Party and Bramble's Cart rooms
- [ ] **C31** Cellar Camp grows

**Session Tower N2**

- [ ] **C36** Weekly Shuffle Rule

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.13 Word Detectives

[changes](games/homework-hub/word-detectives/changes.md) · [design](games/homework-hub/word-detectives/design.md) · [art](games/homework-hub/word-detectives/art/asset-list.md)

**Session Detectives N1**

- [ ] **24** Brick Town rewards link

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.14 Clickety Junction

[changes](games/clickety-junction/changes.md) · [design](games/clickety-junction/design.md) · [art](games/clickety-junction/art/asset-list.md)

**Session Clickety N1**

- [ ] **32** Together: signal box and driver (C8)
- [ ] **34** Night Mail and weather moods
- [ ] **33** My Railway: lay your own track on the table

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.16 Block Builder

[changes](games/block-builder/changes.md) · [design](games/block-builder/design.md) · [art](games/block-builder/art/asset-list.md)

**Session Blocks N1**

- [ ] **27** Paint brush tool
- [ ] **28** Machines pack: door, bouncy pad, slide, lift, switch
- [ ] **29** Daily Dig

**Session Blocks N2**

- [ ] **32** The silly TNT family

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.17 Discovery Museum

[changes](games/homework-hub/discovery-museum/changes.md) · [design](games/homework-hub/discovery-museum/design.md) · [art](games/homework-hub/discovery-museum/art/asset-list.md)

**Session Museum N1**

- [ ] **29** Museum Guide mode

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.18 Comet Couriers

[changes](games/comet-couriers/changes.md) · [design](games/comet-couriers/design.md) · [art](games/comet-couriers/art/asset-list.md)

**Session Comet N1**

- [ ] **31** Big Team Parcel: two ships carry one
- [ ] **32** Helper Crew postcards
- [ ] **33** Stardust Sweep: Asteroid Patrol made kinder

**Session Comet N2**

- [ ] **35** Small code tidy-ups
- [ ] **36** Captain's Log for grown-ups

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it

### 3.19 Bobbin and the Moonscale Door

[changes](games/bobbin-moonscale-door/changes.md) · [design](games/bobbin-moonscale-door/design.md) · [art](games/bobbin-moonscale-door/art/asset-list.md)

**Session Bobbin N1**

- [ ] **39** Button Hunt daily
- [ ] **40** Ghost Bobbin of your best run
- [ ] **41** Story card tap-to-turn and replay ending

**Session Bobbin N2**

- [ ] **42** Brick Town: Crumpet follows the avatar
- [ ] **43** Grown-up level skip

- [ ] Play it as Ezra and as Ebony-Rose, compare with the mock-ups, then merge
- [ ] The children try it


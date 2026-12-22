# Brick Hub master plan

One plan that joins everything together: the earlier milestone plan (Clickety C1–C10, Paintpot
Studio, Wildwhistle, Homework Hub Phase 2), the three new blueprints in `docs/briefs/`, the
Mobile Controls brief and the HUD Redesign brief. Where they overlap, they are merged into one
step so nothing is built twice.

**The order you set (10 December 2026):**

0. Fix Clickety Junction so it can be played now.
1. Audit everything and write the full plan (this file).
2. The Homework Hub.
3. Brick Town: artwork, HUD and controls.
4. Then the games, one at a time.

**The rule for every step:** make one area lovely, test it (touch, keyboard, phone, tablet), stop
and show you, let Ezra and Ebony-Rose try it, then move on. A step isn't done until it has been
tested, and the report says what was really tested and what wasn't.

---

## Step 0: Clickety Junction playable (done, 10 Dec)

- **Bug:** after pressing Drive, a white panel covered the whole screen and nothing could be tapped.
  **Cause:** the new "being built" pop-up used the class name `cj-card`, which the train game
  already uses for its job card. The new styles stretched the job card over the screen. **Fix:**
  renamed it `cj-soon`. Checked in a browser that the job card is its normal size again.
- Also fixed:
  - the red back arrow covered the start of the job card, so it now sits under Toot on the right;
  - on short phones the job card is smaller and the ticket clock moves aside, so nothing overlaps.
- Tested in a browser on a tablet size (1180×820, as Ezra) and a phone size (844×390, as
  Ebony-Rose). A whole job played through with touch taps: Go, drive, Stop at the star, job done.
  The game runs slowly in the test browser (software graphics, about 3 frames a second, the same on
  the old railway test page), so the test used the game's fast-forward between taps. Not yet tried
  on a real phone or tablet.
- Added a test-only hook (`?test` in the address, then `__runGame('clickety')`) so any game can be
  opened directly for testing without walking through the town.

## Step 0b: Tumbledown Tower could not be left (fixed, 10 Dec)

- **Bug:** in Cellar Camp, Wick walked into the top door and stopped as if it were a wall, so a climb
  could never start. The doors only opened in "room" mode, never in "camp" mode. This was there
  since the tower was first built. Fixed and checked in a browser: Wick walks through, the climb
  starts, and the first fight room clears and offers a charm.
- **Explaining what to do:**
  - glowing dots and a bouncing arrow lead to the top door in camp;
  - Shuffle reminds the child where to go if they haven't left after 12 seconds;
  - in rooms Shuffle explains "the doors are shut, puff the baddies";
  - after clearing a room Shuffle says where to go next;
  - the glowing path to the next door now shows for everyone until they reach floor 2 (it used to
    show on Easy only).
- **Phone layout:**
  - the ticket clock no longer covers the tower's top door;
  - the hidden Charm button no longer leaves its word behind;
  - button words stay clear of the bottom edge;
  - the shared how-to-play card now fits on short phones, which fixes it in every game, Bolt included.

## Step 0c: Phones and tablets running hot (first pass, 10 Dec)

Heat is the graphics chip working flat out: pixels times frames times shadows. Changes in the
shared engine, so every 3D game and the town get them:

- **Battery saver** (Grown-ups → Settings). It is on by default on phones and tablets and off on
  computers:
  - calm scenes (town, classroom, Pebble Hollow, Block Builder, Dream House, Clickety) draw
    30 frames a second; action games (Bolt, Turbo, Comet, Tower, Bobbin) keep 60;
  - at most 1.5× screen pixels instead of 2× or 3×, and no antialiasing at that size;
  - smaller shadow maps, and shadows redrawn 15–30 times a second instead of every frame.
- **For everyone:**
  - no more than 60 frames a second, even on 120 Hz iPads (this was doubling the work);
  - only 12 frames a second while a menu, card or homework activity covers the screen;
  - the cooler graphics chip is used on laptops that have two.
- Dragon's Secret (its own 2D drawing) is also capped at 60 frames and fewer pixels in Battery saver.
- **Checked in a test browser:** a phone gets the lower settings, a desktop is unchanged, and the
  picture still looks right. **Not yet checked on a real phone** for heat: please tell me if it is
  still hot.
- **Standing rule from now on:** every world and game step checks its draw calls and triangles.
  The town draws about 600 objects and 700,000 triangles a frame; merging static scenery is the
  next saving, done as part of Step 3 (Brick Town).

## Step 1: Audit (what exists now)

### Games found: 11 entry points

| Game | Code | Controls now | Pause | Notes from the audit |
| --- | --- | --- | --- | --- |
| Bolt's Big Rescue (`platformer`) | 2,850 lines | Shared stick + Jump, Spin | Yes | On a short phone (844×390) the how-to-play card's buttons are cut off, and the level timer keeps running behind the card |
| Tumbledown Tower (`tower`) | 2,900 | Shared stick + buttons | Yes | HUD brief: smaller lives/gems, a map you can hide, Wick's messages smaller |
| Comet Couriers (`comet`) | 2,390 | Shared stick + Bubble, Boost | Yes | HUD brief: the mission bubble becomes a small card |
| Turbo Town (`turbo`) | 3,230 | Shared stick + pedals, nitro | Yes | HUD brief: smaller minimap, nitro meter inside the nitro button, smaller rewind |
| Pebble Hollow (`hollow`) | 2,970 | Tap and drag on the canvas | Yes | Needs pinch to zoom and camera drag checked |
| Block Builder (`blocks`) | 1,430 | Shared stick + dig/build | Yes | Needs rotate, undo, two-finger camera |
| Dream House (`dream`) | 1,110 | Tap and drag furniture tray | Yes | Needs rotate and undo checked on phone |
| Dragon's Secret (`dragon`) | 3,900 | Shared stick + jump, tap the right half to jump | Yes | Blender look and kinder rules: `milestone-13.md` |
| Bobbin and the Moonscale Door (`bobbin`) | 3,990 | Shared stick + jump, glide, action | Yes | |
| Clickety Junction (`clickety-junction`) | 4,800 | Its own cab pad (Go/Stop, lever, brake, horn, doors, points) | Yes | HUD brief: smaller job card and speed dial, points only near junctions, Toot smaller |
| Demo (test only) | 150 | Shared stick | Yes | Not shown to the children |

### Shared systems found (worth keeping)

- `src/core/input.ts`: keyboard, gamepad and touch feed one input, so desktop controls keep
  working when touch is added.
- `src/ui/touchControls.ts`: the shared stick or arrow pad plus picture buttons, with first-time
  hints. It hides itself when a keyboard or gamepad is used.
- `src/ui/rotate.ts`: a "turn it sideways" screen. Every game is designed for landscape.
- Browser interference is already blocked during play (no scroll, zoom, text selection or
  pull-to-refresh), but text boxes still work.
- Per-player difficulty (Easy, Normal, Hard, Expert), per-skill homework adaptation, family saves
  synced through the home server.
- 243 baseline screenshots in `docs/screenshots` for before/after comparison.

### Gaps (from all the briefs together)

1. The Homework Hub areas all look the same: one classroom with tables.
2. Year R and Year 3 differ only in the numbers, not in how they are taught.
3. There are no per-subject levels a grown-up can see and set (Explore, Practise, Develop,
   Challenge, Extend), and no "automatic on/off".
4. Game difficulty is per player, not per game.
5. Accessibility is tied to difficulty (it should be separate: reduced motion, bigger text,
   read aloud).
6. No curriculum tags, learning journal or real-world missions.
7. HUDs vary in size and clutter. Some speech bubbles and cards are too big on phones.
8. Touch controls are mostly the same stick and buttons everywhere, and should fit each game better.

## Shared foundations started (10 Dec, part of the controls brief)

Done and unit-tested; to be checked on each game as it comes up:

- Grown-up settings (Grown-ups → Settings), each kept after reload:
  - **Button size:** Small, Medium, Large.
  - **Thumb stick feel:** Gentle, Normal, Quick.
  - **Hands:** stick on the left or the right.
  - **On-screen buttons:** On touch, Always, Hide.
- **Pressed buttons now light up with a ring** as well as sinking, so a press is easy to see.
- **Short landscape phones** (under 430 px tall) get slightly smaller controls, still at least 64 px.
- **First browser check (Bolt on an 844×390 phone):** the controls show, sit in the corners, and the
  stick and Jump respond to real touch.

## Step 2: Homework Hub (next)

Brief: `briefs/02_Homework_Hub_Year_R_and_Year_3_Blueprint.md`, plus the earlier Phase 2 brief
(`homework-hub/homework-hub-brief-v2.md`).

1. **Foundations** (built 10 Dec; at the default level nothing the children see changes):
   - Done: `src/homework/learning.ts` (levels, automatic, teaching rules), `src/homework/curriculum.ts`
     (a tag for every skill), `src/family/learningPanel.ts` (grown-ups: levels, Automatic or Stay here,
     plain-words signal, skills and curriculum links, level over time, Access), report lines, and
     `tests/learning.test.ts`. Levels drive Number Rocket, Maths Quest, Times Tables and Speed Run
     rounds now (Spellings: number of goes only); Tricky Words, French and Discovery get level rules as each is
     rebuilt. Old saves need nothing: a subject with no level is Develop, which is the old behaviour.
   Original list:
   - a level for each subject per child (Explore → Extend), worked out from the existing skill data;
   - an automatic on/off switch and a start level for each subject;
   - curriculum tags (EYFS area or National Curriculum statement, year group, what must come first);
   - accessibility settings kept separate from ability;
   - a clearer grown-up progress page in plain words (can do, practising, might like support), with
     no grades;
   - existing progress must carry over, so migration is tested with real old saves.
2. **Number Rocket, the first complete world.** Built 10 Dec (`src/homework/rocket/`): a space map of six
   planets (Number, Addition, Subtraction, Pattern, Fraction, Measure) with Captain Nova and Beep; each
   planet has Watch Beep (a worked example, step by step, counting out loud), Together (clues straight
   away), On my own (two thirds right mends a rocket part and opens the next planet) and Extra. Year R
   and Year 3 each have their own maths, stories and examples; 19 new Reception skills (ten frames,
   dice, fingers, picture answers, patterns, sizes, balance, shapes) and 14 new Year 3 skills (column
   add and subtract with carrying and exchanging, estimating, checking with the inverse, number lines
   to 1,000, tenths, rulers). Ebony-Rose now has a Number Rocket table too. Grown-ups can open every
   planet at once. Still to come: drag-and-drop grouping, and testing with the children.
   Original brief text: Its own space port and planets, with original
   characters. Year R: count, subitise, ten frames, one more and one less, bonds to 10, patterns,
   all spoken. Year 3: place value to 1,000, column add and subtract, counting in 4s, 8s, 50s and
   100s, fractions and tenths, estimate then check. Picture first, then the question. Wrong answers
   get a clue and a second go.
3. **Times Tables** (inventor's workshop) and **Maths Quest** (adventure map).
   *Times Tables built 10 Dec 2026:* The Invention Workshop. Tilly the inventor
   and Cog, her helper, build a robot one part per machine: the Group Packer, the Array Press, the
   Doubler, the Splitter, the Mystery Dial and Factory Orders. Each machine has the same Watch Cog,
   Together, On my own and Extra journey as Number Rocket (the two now share one world engine, so
   Maths Quest, the Museum and French Town can use it too). Year R builds foundations without
   memorising: pairs, equal groups, doubling, sharing, "twice as many", counting in 2s, 5s and 10s
   (7 new skills, crates of cogs, bolts and wheels to count). Year 3 links groups, adding,
   multiplying and dividing for the 2, 3, 4, 5, 8 and 10 tables: arrays turned round, doubling
   2s to 4s to 8s, division facts, missing numbers, word problems and scaling (6 new skills).
   The old tables picker stays as Fact practice (Learn, Practise, Speed run, Mix). Ebony-Rose also
   gets My workshop: a board of every fact (known, practising, not tried), right first time over
   the last 10 answers per table, the change since the 10 before, and the table to practise next.
   Grown-ups can open every machine at once; the report has a workshop line. Still to come: testing
   with the children.
   *Maths Quest built 10 Dec 2026:* an adventure map with Rowan the map-maker and Fidget the fox,
   on the same world engine. Ezra explores five places (Counting Meadow, Shape Village, Pattern
   Woods, Sharing Falls, Measuring Mountain); Ebony-Rose explores seven (Number Valley, Addition
   Harbour, Multiplication Woods, Fraction Falls, Measure Mountain, Shape City, Data Island). Each
   region has a story, a worked example, Together, On my own and a Quest problem, and adds a
   discovery to the treasure map. 18 new skills cover what the other worlds did not: more and
   fewer, position words, odd one out, 3-D shapes and full/empty for Year R; money and change,
   two-digit times one-digit, adding fractions, reading scales, journey times, 3-D shapes, angles,
   turns, lines, pictograms, bar charts and tables for Year 3. Questions borrowed from Number Rocket
   are retold with acorns and Fidget instead of moon rocks. Explore mixes every open region.
   Grown-ups can open every region at once; the report has a Maths Quest line. Ezra now has Maths
   Quest in his homework list too. Still to come: testing with the children.
4. **Discovery Museum**: M1 done 10 Dec ([discovery-museum.md](discovery-museum.md)). The table
   became a museum with galleries, Curio the owl guide, six stages per exhibit (Meet, Explore,
   Investigate, Experiment, Create, Discover), My Museum, and public-domain real photos.
   M2 batch 1 done 10 Dec: Light and shadows, Magnets, Rocks and fossils, Weather.
   Batch 2 done 10 Dec: How plants grow, Skeletons and muscles, My five senses, Materials, and
   **My Garden**, a walk-around 3D garden where each child grows flowers and trees in real time.
   **Bible Quest** (added 10 Dec at your request, before the Plants garden): a third door on the
   home screen. Colouring Corner (ten original pictures for the family's scriptures), My pictures,
   saving, printing, and the Scripture Garden (ten plants grown through five learning steps, key
   scriptures as trees, spaced "watering" reviews, a grown-up confirms "Said it!"); completely
   silent ([bible-quest.md](bible-quest.md)).
5. **French Town** (done 10 Dec, both children): a 3D town square with Lucie as guide, six places
   (school, bakery, market, park, station, house), Learn / Listen / Read / Make a sentence, a job in
   each place and a passport stamp for each ([french-town.md](french-town.md)).
6. **Spellings and Tricky Words** (moved here on 10 Dec at your request, so the school word lists
   can be found first).
   *6a, the Word Detective Agency (Tricky Words), built 10 Dec for both children:* Detective Dot,
   cases with a story and a culprit, find the word, read it in a sentence (Ezra), meaning clues,
   gaps and word parts or syllables (Ebony-Rose), footprint trails and homophone codes, cold cases,
   a casebook and a clue board. The school lists are built in: Ezra's booklet (49 words) and the
   Year 3 and 4 words with meanings ([word-detectives.md](word-detectives.md)).
   *6b, done (10 Dec):* the Word Workshop (Professor Quill and Pipkin, five stations; phonics in
   school's order for Ezra, Year 3 spelling for Ebony-Rose). See `docs/word-workshop.md`.
7. **Speed Run**, *done (10 Dec)* as the **Learning Arcade**: Penny's cabinets for both children,
   warm-up, practice and challenge, personal bests, accuracy and a review of mistakes. Untimed
   for Ezra; Ebony-Rose can switch on a 60-second clock. See `docs/learning-arcade.md`.
8. **Then**, in three parts: *8a* the learning journal and real-world missions; *8b* Code Lab
   (from the Phase 2 brief); *8c* the full Homework Hub polish (every activity, both children,
   accessibility, saving, the grown-ups' progress report).
   *First part of 8c, done (10 Dec):* the HUD standard across all ten games and the Hub
   areas: one shared pause card in every game (pausing stops timers), smaller chips and
   ticket, 64 px game buttons, per-game fixes. See `docs/hud-polish.md`.

Every Homework Hub area also gets the HUD and controls standard below.

## Step 3: Brick Town (after the Homework Hub)

- Brick Hub identity and branding, and a recurring cast of characters across the town.
- The town's art pass, HUD (a compact top bar, one menu button) and controls (stick, tap to walk,
  phone and tablet layouts).
- Per-game difficulty per child (from the foundations), shown in Grown-ups.
- One shared pause menu pattern: resume, restart, sound, music, how to play, accessibility,
  back to town. Pausing must stop timers.

## Step 4: The games, one at a time

Each game is one step. For each game, in this order:

1. Audit its HUD, controls and current screenshots.
2. **Controls:** design them for that game (the ideas in the Mobile Controls brief), test them on
   phone, tablet and desktop, with touch and keyboard.
3. **HUD:** apply the HUD standard below, keeping the game's own look.
4. **World:** add the vertical slice from the Game Worlds Expansion brief.
5. Test, take before and after screenshots, report, stop and show.

**Order** (the briefs differ, so this is a recommendation you can change):

1. **Clickety Junction:**
   - C5 Train Yard and Engine Shed workshop;
   - C6 Brick Town links;
   - its HUD and controls (smaller job card, points arrows only near junctions, a smaller Toot);
   - later: C7 Ebony-Rose's mode, C8 together, C9 Sandcombe, C10 Frostfell.
2. Pebble Hollow.
3. Bolt's Big Rescue. Already known: the tutorial card clips on phones, and the timer runs behind it.
4. Bobbin and the Moonscale Door.
5. Comet Couriers.
6. Turbo Town.
7. Tumbledown Tower.
8. Block Builder.
9. Dream House.
10. Dragon's Secret.
11. **New games from the earlier plan:** Paintpot Studio (A1–A12), then Wildwhistle.

## Later: once the home server is set up

- **Reading voice: Kokoro "Emma" (chosen 10 Dec, built 18 Dec).** The home server image now holds the Kokoro
  model (Apache-2.0) and the British voice `bf_emma`, downloaded once at build time and checked against
  fixed fingerprints. The server runs a small helper (`server/voice/kokoro_worker.py`) and serves lines at
  `api/voice`. Each line is made once and kept in `data/voice/`, so a repeat is instant. Tablets use Emma
  for English when the server has her, and their own voice for French, when she's away, or when a new line
  takes longer than 4 s. Grown-ups can try her and turn her off per tablet in "Home voice". Measured in a
  test container (not on the Fujitsu): a short question in 0.7 s the first time, about 500 MB of memory,
  and the image grows to about 1.3 GB.

## The HUD and controls standard (applies at every step)

**HUD**
- **Keep the game visible:** small status chips in the corners, no duplicate counters, nothing
  permanent that isn't needed.
- **One pause button** that opens the settings. Timers only show in timed modes.
- **Messages:** short, small cards that disappear when no longer needed, never over the player.
  A how-to-play card is shown until it has been seen, then only on request.
- **Safe areas:** respect phone notches. Nothing clipped on phones under 430 px tall. Text is readable.

**Controls**
- Designed for each game, not one layout everywhere.
- Touch targets at least 64 px, with gaps between them.
- A clear press effect.
- Grown-up size, feel, hands and show/hide settings apply.
- Keyboard and gamepad keep working.

**Accessibility**
- Labels on every button, and pictures rather than colour alone.
- Reduced motion respected.
- Kept separate from difficulty.

**Testing**
- Phone (844×390, 667×375), tablet (1180×820) and desktop sizes.
- Touch and keyboard.
- Console errors checked.
- Before and after screenshots.
- Real-device checks only claimed when actually done.

## Ground rules (unchanged)

- **Art:** original art only. Mood pictures are for feel, never copied.
- **Privacy:** nothing children type, say or draw leaves the home server, and their names never go
  to outside services.
- **Kid-friendly design:**
  - picture first, everything spoken;
  - no holiday themes;
  - trains have no faces;
  - each game loads in under 5 seconds.

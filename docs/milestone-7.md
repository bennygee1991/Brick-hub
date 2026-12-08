# Milestone 7 – polish

Built on 8 December 2026. This milestone re-skins the last two games from the
old prototype, adds the Weekly Challenge and the Town Book, gives every game
its own background tune, and does an accessibility pass and a performance
pass.

## Block Builder (the Quarry)

Code: `src/games/blocks/`. The rules in `world.ts` and `save.ts` have no 3D
and are unit tested. `view.ts` draws the world, `hud.ts` has the buttons and
`index.ts` runs the game.

- **A side-on slice of hillside, one block deep.** It has grass, soil and stone,
  trees, flowers, a pond and two hidden tunnels. Bouncy base blocks along the
  bottom can't be dug. Every new world is different.
- **Toy-box look.** Every block is a rounded, glossy cube, and the four toy
  bricks (red, yellow, blue, green) have studs. A soil-and-stone back wall shows
  through wherever you dig. The world sits in a little diorama tray with hills
  and drifting clouds behind it.
- **Tools.** The top bar has three picture buttons:
  - **Dig** (a pickaxe);
  - **Build**, which shows the block you're holding;
  - **a picker** with 13 blocks: four toy bricks, bricks, planks, glass, a
    glowing lamp, a flower, soil, stone, sand and TNT.
- **Building is unlimited**, because it is a sandbox. Tap a block to dig it or
  to build there. Drag to dig or build a whole line.
- **Gems** are hidden in the stone. Digging one up goes "ding" and adds to the
  gem counter.
- **TNT** flashes for two seconds, then goes "boom" in a puff of confetti.
  - It pops everything nearby, and sets off other TNT next to it.
  - If you're close, it gives you a big friendly bounce.
  - Nothing is ever hurt.
- **Sand falls and water flows** into holes you dig next to the pond.
- **Day and night.** A day lasts four minutes, and days are longer than nights.
  - At sunset the sky turns orange.
  - At night it fills with stars, a moon and fireflies.
  - Lamp blocks glow in the dark.
- **Moving.**
  - Your own animal character walks and hops up single steps by itself.
  - In assist mode (on by default), holding jump against a wall climbs it.
  - Water slows you down, and you can swim up out of it.
  - Building needs you to be close (9 blocks with assist, 5½ without).
- **Snap** (the camera button) saves your build and shows the results card.
  - You get stars for how many blocks you used.
  - Coins come for new blocks and for gems found since the last snap, so
    snapping again and again earns nothing extra.
- **New world** (the button next to Snap) starts a fresh hillside. Your last
  snap stays in the quarry.
- **Keyboard.**
  - Arrows or WASD walk, and Space jumps.
  - X digs and C builds in front of you. Hold Up or Down to aim up or down.
  - 1–9 pick a block, Q and E step through the blocks, and 0 picks Dig.
  - With a mouse, click to dig or build.
- **Touch.** The thumb stick walks and the big green button jumps. Tap the world
  to dig or build, even on the stick's side of the screen.

**In the village:**
- **Your latest snap sits in the quarry.** A tiny copy, block for block, stands
  on a plinth in the yard.
- **10 gems:** a sparkly heap of gems appears in the quarry.

## Dream House (the Dream Cottage)

Code: `src/games/dream/`. `catalog.ts` has the furniture and rooms. The rules
in `house.ts` have no 3D and are unit tested. `index.ts` runs the game.

- **Three rooms:** the bedroom, the kitchen and the living room. Each one is a
  cut-away toy room with two walls, a window and a dolls'-house base. Switch
  rooms with the three picture tabs.
- **23 pieces of furniture**, all built from rounded toy shapes:
  - bed, wardrobe, toy box, teddy, lamp, plant, rug and bookshelf;
  - sofa, armchair, beanbag, table, chair and birthday cake;
  - fridge, cooker, sink, telly, fish tank and rocking horse;
  - on the back wall: a picture, a clock and a lantern string.

  The tray along the bottom shows a little 3D picture of each one.
- **Drag and drop.**
  - Drag a piece from the tray into the room, or tap it to drop it in a free
    spot.
  - Drag pieces around the floor. Wall pieces slide along the wall.
- **Change a piece.** Tap it to pick it (it glows and bobs), then:
  - turn it;
  - give it one of 8 colours;
  - or drag it to the red bin.
- **Paint and floors.** The paint roller has 8 wall colours. The floor button
  has 6 floors: wood, checked tiles, soft carpet, grassy carpet, pink tiles and
  stone.
- **Keyboard.**
  - Tab to a tray picture and press Enter to add it.
  - Arrows move the picked piece, R turns it and C recolours it.
  - Delete bins it, N picks the next piece, and Escape lets go of it (or
    leaves the game).
- **Show the town** (the green tick) saves the house and shows the results card.
  - You get stars for how much is in the house.
  - Coins only come for new things since last time.

**In the village:**
- **The Dream Cottage's windows show your rooms' colours.**
  - The two front windows show the kitchen and the living room.
  - A new round window up in the gable shows the bedroom.
  - The windows glow in those colours at night.
- **Every room decorated** (at least 4 things in each): window boxes full of
  flowers.

## Town Hall additions

The Town Hall has six tabs now, laid out in an even grid: Boards, Champion,
This week, Head to head, Trophies and Town Book.

### Weekly Challenge (the "This week" tab)

Code: `src/core/weekly.ts`, unit tested.

- **One challenge a week**, from Monday morning to Sunday 6 pm on the
  family's own clock. The challenges take turns:
  - Fastest lap on Forest Rally;
  - Asteroid Patrol high score;
  - Climb highest in Tumbledown Tower;
  - Biggest Block Builder build;
  - Quickest Windmill Walk;
  - Most things in your Dream House;
  - Fastest lap on Sunny Circuit;
  - Biggest Pebble Hollow;
  - Jellybean ring race.
- **Only scores from that week count.** The tab shows the challenge's picture,
  how long is left ("5 days left", "Ends this evening!"), the top three, and
  past winners.
- **On Sunday evening the winner gets a trophy.** The next time anyone opens the
  town, a "Mia won the Weekly Challenge!" card pops up with confetti. Each week
  is handed out once, even if the app was closed over the weekend.
- **It counts towards other things too:**
  - a "Won a Weekly Challenge" trophy on the shelf;
  - 5 Town Champion points per win.

### Town Book

Code: `src/app/townbook.ts`.

- **Every village unlock is a sticker, grouped by game.** There are 32 now. A
  counter says "12 of 32 stickers found".
- **Stickers are pictures of the real village models**, drawn by a small
  off-screen renderer, a few per frame, so the book opens at once.
  - A found sticker is in full colour, in a gold ring. Tap it to hear what it is.
  - A missing one is a grey **silhouette of the real thing** with a "?". Tap it
    to hear which game to play to find it.

### New boards, trophies and badges

| Game | Boards | Trophies | Weekly title |
| --- | --- | --- | --- |
| Block Builder | Biggest build, Gems found | Snapped a build, Found 10 gems, Ten TNT booms, Lit a lamp at night | Brick Builder |
| Dream House | Most things at home, Rooms decorated | Showed off your home, Decorated every room, Twenty things at home | Home Maker |

The "Coming soon" labels on the weekly titles are gone, because every game is
built now.

## Music pass

Code: `src/core/music.ts`.

- **There are original tunes for each of 9 moods:**
  - village by day and village at night;
  - Bolt, Turbo, Tower, Comet, Hollow, Block Builder and Dream House.

  No sound files are used, so there is nothing to license and nothing to
  download.
- **Each tune is an 8-bar loop in its own key and speed:** bass, a soft
  arpeggio, a melody (an A phrase and a B phrase that comes home at the end) and,
  for the busy games, a soft shaker and drum.
  - The melodies are worked out from a fixed seed, so each mood plays the same
    tune every time.
  - The tests check that every note is in a sensible range.
- **When each one plays:**
  - A game's tune starts when the game opens.
  - The village plays the day tune, and switches to the night tune after dark.
  - Tunes cross-fade when they change.
- **It is quiet on purpose,** and follows the sound button.
  - **Grown-ups area: a new Music On/Off switch**, so the tunes can be turned
    off while keeping sound effects on.
  - It needs the first tap on iPad Safari, like all sound, and stops when the
    app is hidden.

## Accessibility pass

- **Touch targets.** A Playwright script, run at desktop and phone sizes, checks
  every visible button, tab and control on these screens:
  - players, the village, the Shop, all six Town Hall tabs;
  - Block Builder (and its picker), Dream House (with a piece picked, and its
    paint and floor pop-ups);
  - the in-game screens of Bolt, Turbo, Tower, Comet and Hollow.

  It reports anything under 56 px or without a name. The only failure was
  Dream House's colour dots at phone size (44 px). They are now 56 px and wrap
  when they need to.
- **Keyboard focus is always visible.**
  - Every button, tab and input gets a thick dark-blue outline with a white
    halo, which shows on both light cards and dark game screens.
  - Before, only the round buttons had one, and it was white, so it vanished on
    cream panels.
- **Every button has a spoken name.** Picture-only buttons carry `aria-label`s,
  for example "Snap your build and show the town" and "Put it in the bin". The
  game canvases have `role="img"` with a name. Tool buttons say whether they are
  on (`aria-pressed`).
- **Contrast.** The grey used for small hint text is a little darker
  (`#56657C`), so it passes 4.5:1 on the cream cards as well as on white.
- **Less movement.** Reduced motion (already in place) also calms the new
  pop-ups.
- **Enter and Space press buttons again.** The shared game controls had been swallowing Enter and Space everywhere (they double as the jump key), so a button reached with Tab couldn't be pressed. Now a button with keyboard focus gets the key. Clicking a button with the mouse and then pressing Space still just jumps.
- **Short phones.** The results card shrinks to fit landscape phones, so its buttons are never pushed off the screen.
- **Keyboard play.**
  - Both new games play fully with a keyboard (see above).
  - Pop-ups close with Escape.
  - The block picker and paint pop-ups move focus to the current choice.

## Performance pass

**Fast mode is now really fast.**
- Real-time shadows are off. Characters keep their soft blob shadows.
- Anti-aliasing is off.
- The pixel ratio is 1.

Fancy keeps shadows, anti-aliasing and a pixel ratio of up to 2 (the cap from
the brief).

**The picture quality lowers itself when frames run slow.** The shared engine
keeps an eye on the frame rate. After 3 seconds under 45 fps it steps the pixel
ratio down by a quarter, not below 1. A tablet that can't keep up gets a slightly
softer picture rather than a juddery one.

**The village draws far fewer things.**
- Everything fixed in place (paving, river banks, the bridge, trees, bushes,
  lamp posts, hills) is baked into one mesh per material when the village is
  built.
- So is the body of each building. Doors, cranes, carts, flags and anything see-
  through are left alone, so they keep moving.
- With a fresh save this took the village from about **960 draw calls to about
  500**.

**Download size per game.** Every game is far under the 25 MB limit. The
whole site, including fonts and the physics engine, is 5.6 MB.

| Game | Its own code (gzip) |
| --- | --- |
| Dream House | 5 KB |
| Block Builder | 10 KB |
| Bolt's Big Rescue | 17 KB (plus the shared physics engine) |
| Comet Couriers | 23 KB |
| Tumbledown Tower | 25 KB |
| Turbo Town | 26 KB |
| Pebble Hollow | 26 KB |
| Town, shared engine and Three.js | 249 KB |

**Measured numbers.** These come from Chromium with a software GPU (swiftshader) and the CPU slowed down 4 times, standing in for a slow tablet. Each one is a fresh save, after 10 seconds on the screen. "Opens in" is from tapping the building to the game's picture showing.

| Screen | Opens in | Fancy: CPU per frame / draw calls | Fast: CPU per frame / draw calls |
| --- | --- | --- | --- |
| Village | – | 16.7 ms / 496 | 13.0 ms / 231 |
| Bolt's Big Rescue | 1.8 s / 3.5 s | 15.1 ms / 341 | 12.9 ms / 218 |
| Turbo Town | 2.1 s / 1.3 s | 27.6 ms / 592 | 18.8 ms / 380 |
| Tumbledown Tower | 0.9 s / 0.6 s | 13.6 ms / 231 | 7.7 ms / 149 |
| Comet Couriers | 0.8 s / 0.6 s | 15.2 ms / 376 | 17.1 ms / 267 |
| Pebble Hollow | 1.2 s / 0.8 s | 9.3 ms / 229 | 11.2 ms / 165 |
| Block Builder | 1.3 s / 0.8 s | 9.1 ms / 153 | 10.1 ms / 120 |
| Dream House | 1.0 s / 0.6 s | 2.6 ms / 11 | 2.3 ms / 11 |

- **Every game opens in well under the 5-second target**, even with the slowed CPU.
- **Fast mode cuts draw calls by a third to a half,** because there are no shadow passes.
- **Turbo Town is the heaviest screen**, and the one to try first on the slowest tablet.
- **Some Fast numbers are a little higher than Fancy.** These are single 10-second samples on a busy machine, so CPU times vary by a few milliseconds from run to run.

## Checked

- **Unit tests:** 88 pass (`npx vitest run`). 16 new tests cover:
  - Block Builder: world generation, the dig and build rules, TNT chains,
    sand and water, snaps, saves, walking and jumping, and the day length;
  - Dream House: keeping furniture inside the room, free spots, the room limit,
    coins only for new things, and cleaning up bad saves;
  - the new unlocks, boards, trophies and badges;
  - Weekly Challenge weeks and deadlines, which scores count, the trophy being
    handed out once, and the champion points;
  - the music loops.
- **Browser:**
  - Block Builder was played with the mouse, the keyboard and touch only
    (phone size).
  - Dream House was played with mouse dragging, the keyboard only and touch
    only.
  - Coming back to town, the quarry copy and the cottage windows appear with
    their reveals.
  - The Town Book shows found stickers and silhouettes, and This Week shows its
    leader.
  - There were no console errors.
- **Screenshots** are in `docs/screenshots/m7-*.png`, for desktop and phone.
  Every one was checked for placeholder art and text.

## Not done / notes

- **Frame rates on real tablets weren't measured.** This build machine has no
  GPU, so the frame rates above come from a software renderer. They are only
  useful for comparing Fancy and Fast. The fps watch and the pixel-ratio
  fallback are built in, and `window.__perf` shows fps, CPU ms per frame, pixel
  ratio and draw calls on any device. Please try the slowest family tablet in
  Fast mode.
- **The music is made in code**, not from CC0 sound files. That keeps it small,
  original and licence-free. If you'd rather have recorded loops, `playMusic()`
  in `core/audio.ts` still plays files through Howler.

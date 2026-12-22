# Milestone 10 – Dragon's Secret

Built in December 2026, and redrawn since: see [milestone 13](milestone-13.md). This is the family's own dragon game, made into a
2D side-scroller. In Brick Town it is **Dragon Mountain**, over the river,
where the "Fairy Castle" coming-soon sign used to be.

![Dragon Mountain in Brick Town](screenshots/m10-01-village.png)

## The story

Ember, a friendly dragon, has fallen asleep inside Ember Mountain. Six
Keepers each hold one Dragon Coin, and the round door in the mountain only
opens with all six. Wren, a young explorer, sets off to find them. Nobody is
ever hurt: bugs pop into flowers when you jump on them, and each Keeper is
"tested" rather than beaten, then hands over their coin.

- The story is shown on picture cards the first time you play, and every card is read aloud.
- Each card has a "say it again" button.

![Intro card](screenshots/m10-02-intro.png)

## Worlds and levels

There are six worlds. Each has two levels, a castle with its Keeper as the third, and a bonus level that opens once the castle is done. The bonus levels are never needed to go on.

| World | Theme | Keeper | Something new |
| --- | --- | --- | --- |
| 1 Greenwhistle Meadows | meadow | Sir Bristle (rolls up) | bugs, crates, springs |
| 2 Sunsplash Sands | sands | Queen Pinchy (claws and bubbles) | brambles, crumbly stones, sliding ledges |
| 3 Frostberry Peaks | ice, slippy | Big Brrr (leaps, drops icicles) | ice, flappy birds |
| 4 Tangleroot Jungle | jungle | Captain Croak (tongue) | lily pads over water, vines |
| 5 Glowcap Caverns | caves | Professor Spore (jumps between ledges) | low ceilings, lifts |
| 6 Cloudtop Kingdom | sky | Baron Bluster (wind) | clouds, wind |

The last level is **Ember Mountain** itself.

- Every level but the castles has **3 Dragon Scales**, 57 in all: 12 levels, 6 bonus levels and Ember Mountain.
  - Some are in plain sight, some behind pretend walls, some up high.
  - **Clue Stones** say where to look, and the clue is read aloud.
- One level in each world hides a **Star Shard**, 6 in all.
- Gems are everywhere, and they add up on the map.
- A crate can hold the **Feather Cap**: hold Jump in the air to glide, and it saves you from one bump. A hidden crate in some levels holds a **Golden Acorn**, which is 10 gems, or an extra puff on Hard and Expert.
- Every level, including the jumps, springs, moving ledges and all 3 scales, is checked by a program that uses the real jump physics (`src/games/dragon/reach.ts`). A test fails if anything is out of reach.

![Meadow](screenshots/m10-10-meadow.png)
![Sands](screenshots/m10-11-sands.png)
![Frost](screenshots/m10-12-frost.png)
![Jungle](screenshots/m10-13-jungle.png)
![Caves](screenshots/m10-14-caves.png)
![Sky](screenshots/m10-15-sky.png)

## Keepers

- When you walk into a Keeper's room, the gate shuts behind you.
- A Clue Stone says "Jump on them when they are dizzy".
- Each Keeper has a pattern. After each attack they get tired or dizzy for a moment, and that is the time to jump on them. Their hearts show at the top right.
- The Keeper takes 3 bounces, or 2 on Easy. Then they give up and drop the Dragon Coin. Touching the coin shows a story card.
- A test has a simple bot beat every Keeper.

![Sir Bristle](screenshots/m10-20-bristle.png)
![Big Brrr](screenshots/m10-21-brrr.png)
![Professor Spore](screenshots/m10-22-spore.png)
![The coin card, on a phone](screenshots/m10-23-coin-phone.png)

## The map

A walking map runs through all seven places.

- Move with the arrows or the stick, or tap a level. Press Play, Enter, Space or tap Wren to go in.
- **Level dots:**
  - grey: locked;
  - yellow: open;
  - green: done.
- The three dots under each level show its scales. A star shows a Star Shard.
- A Dragon Coin sits above a castle once you have won it.
- **The top bar:**
  - gems;
  - scales out of 57;
  - Star Shards out of 6.
- The six coin slots are at the bottom left.

![Map](screenshots/m10-03-map.png)

## Puffs

Nothing a child has finished is ever undone.

| Difficulty | Puffs in each go at a level |
| --- | --- |
| Easy | no limit |
| Normal | no limit |
| Hard | 5 |
| Expert | 3 |

- A bump without the Feather Cap, a pit, water or thorns is a puff of cloud, then back to the last flag. On Expert there are no flags, so it is back to the start of the level.
- **Out of puffs** (Hard and Expert) offers the same level again, or the map. Levels, scales, shards and the place on the map all stay.
- A Keeper keeps the hearts they have left, and Wren comes back just inside the gate.
- Popped bugs stay flowers.
- **Easy also:**
  - starts every level with the Feather Cap;
  - has a bubble carry you back if you fall in a pit or water;
  - leaves the Keepers tired for longer.

## Finding things

- **Clue Stones:** every level but the castles has at least one. Each is about something hidden just past it. The first level also has a signpost that says how to play.
- **Flicker the firefly** follows along. After 15 seconds with nothing found, Flicker flies to a Dragon Scale close by; taps on pretend walls that hide something; and says when a Keeper can be jumped on. A button on the map turns Flicker off.
- **Race** is a button on the map: the stopwatch and the family ghost. It is off for Easy and Normal until it is chosen, and on for Hard and Expert. Best times are kept either way.

## Three endings

All six coins open the mountain. Wren puts them into the round door and Ember wakes up. Which ending you get depends on what you have found:

1. **Ember wakes.** Ember gives Wren a ride home over all six worlds. You need all 6 coins for this one.
2. **The secret.** Ember explains that the Star Shards were scales from the night sky and puts them back. You need all 6 Star Shards.
3. **The golden ending.** Ember turns golden, and Wren is a Dragon Friend forever. You need all 6 Star Shards and all 57 Dragon Scales.

- After any ending, a **Wren / Ember** switch appears on the map. As Ember you can fly every level again:
  - Flap up to three times in the air;
  - glide;
  - Puff (X, Shift or K on a keyboard, or the orange button) blows bugs away.
- Ember's times go on their own board.
- A story book button replays the endings you have seen.

![The door opens](screenshots/m10-40-ending-door.png)
![Ember's ride](screenshots/m10-41-ending-ride.png)
![Flying as Ember](screenshots/m10-42-ember.png)

## Timers and ghosts

- Every level is timed, with the stopwatch from Milestone 8. The family's best times show as targets.
- Each level has a Town Hall board, for example "Hello, Meadow time".
- Wren's best run in each level is saved as a ghost. The family's fastest ghost runs alongside you with its owner's name, so Ezra can race Ebony-Rose's ghost. There is no ghost on Easy or as Ember.

## Controls

| | Keyboard | Touch |
| --- | --- | --- |
| Move | arrows or A/D | stick, bottom left |
| Jump, and glide when held | Space, J or Enter | green Jump button |
| Puff (Ember) | X, Shift or K | orange Puff button |
| Pause | Escape or P | pause button, top left |

The pause card has **Keep going**, **Start again** and **Map**.

![Touch controls on a phone](screenshots/m10-31-touch-phone.png)

## Brick Town

- **Dragon Mountain** is a snowy peak with a round gold door. Ember sleeps on a ledge and puffs out little clouds.
- **Brick Town coins:**
  - 5 for each level;
  - 3 for each new scale;
  - 1 for every 10 gems;
  - 15 more for a first Dragon Coin;
  - 40 more for the first time through the door.
- **Trophies:** Won a Dragon Coin, Found 20 Dragon Scales, Woke up Ember, All 6 Star Shards.
- **Weekly:**
  - a weekly title, "Dragon Explorer";
  - a Weekly Challenge, "Quickest Hello, Meadow".
- **The grown-ups report** shows `dragon_scale`, `dragon_coin`, `star_shard`, `level_finished` and `ending` events.

## Fixes for every game

- On phones, the ticket clock (from Milestone 9) used to cover the top of cards and the results screen. It now hides while a card is open.
- On bigger screens, cards move down to make room for the ticket clock.

## Checks

- `npm run typecheck`: clean.
- `npm test`: 155 tests pass.
  - New tests in `tests/dragon.test.ts`: every level can be finished and every scale reached; every Keeper can be beaten.
  - New tests in `tests/dragonProgress.test.ts`: puffs, the save, gems, endings and registration.
- **Played in a browser:**
  - on a desktop with the keyboard;
  - on a phone-sized screen (844×390) with touch only, using the stick and the Jump button;
  - the intro, map, a level, pause, out of puffs, a Keeper fight, a Dragon Coin, the mountain door and endings, and Ember mode;
  - no errors and no requests outside the home server.
- **Load time:** the game opens 7 ms after the screen appears. A level is playing about 0.3 s after Play, even with the CPU slowed down 4×. It runs at 60 fps.

## Code

All in `src/games/dragon/`:

| File | What's in it |
| --- | --- |
| `physics.ts` | Tiles, movement, the jump feel |
| `chunks.ts` | Level pieces drawn as text |
| `levels.ts` | Worlds and levels |
| `reach.ts` | The "can every scale be reached" checker |
| `sim.ts` | The game itself, with no screen, so it can be tested |
| `draw.ts` | All the pictures, drawn in code |
| `story.ts` | Story cards |
| `progress.ts` | Saves, puffs, coins and endings |
| `index.ts` | Map, HUD and game flow |

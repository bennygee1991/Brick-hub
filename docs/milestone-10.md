# Milestone 10 – Dragon's Secret

Built in December 2026. This is the family's own dragon game, made into a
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

There are six worlds of three levels each. Level 3 of every world is a castle with its Keeper.

| World | Theme | Keeper | Something new |
| --- | --- | --- | --- |
| 1 Greenwhistle Meadows | meadow | Sir Bristle (rolls up) | bugs, crates, springs |
| 2 Sunsplash Sands | sands | Queen Pinchy (claws and bubbles) | brambles, crumbly stones, sliding ledges |
| 3 Frostberry Peaks | ice, slippy | Big Brrr (leaps, drops icicles) | ice, flappy birds |
| 4 Tangleroot Jungle | jungle | Captain Croak (tongue) | lily pads over water, vines |
| 5 Glowcap Caverns | caves | Professor Spore (jumps between ledges) | low ceilings, lifts |
| 6 Cloudtop Kingdom | sky | Baron Bluster (wind) | clouds, wind |

The last level is **Ember Mountain** itself.

- Every level has **3 Dragon Scales**, 39 in all.
  - Some are in plain sight, some behind pretend walls, some up high.
  - **Clue Stones** say where to look, and the clue is read aloud.
- One level in each world hides a **Star Shard**, 6 in all.
- Gems are everywhere. Every 100 gems gives an extra life.
- A crate can hold the **Feather Cap**: hold Jump in the air to glide, and it saves you from one bump. A hidden crate in some levels holds a **Golden Acorn**, which is an extra life.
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
  - lives in this world;
  - gems;
  - scales out of 39;
  - Star Shards out of 6.
- The six coin slots are at the bottom left.

![Map](screenshots/m10-03-map.png)

## Lives

Lives are kept for each world.

| Difficulty | Lives per world |
| --- | --- |
| Easy | 8 |
| Normal | 5 |
| Hard | 4 |
| Expert | 3 |

- Losing a life (a pit, water, thorns, or a bump without the Feather Cap) is a puff of cloud, then back to the last flag. On Expert there are no flags, so it is back to the start of the level.
- **Out of lives** sends you back to the start of that world's three levels, and the lives fill up again. Dragon Scales and Star Shards are kept.
- Once a world's Dragon Coin is won, running out of lives there never resets it.
- **Easy also:**
  - starts every level with the Feather Cap;
  - has a bubble carry you back if you fall in a pit or water, at no cost to your lives;
  - leaves the Keepers tired for longer.

![Out of lives](screenshots/m10-30-out-of-lives-phone.png)

## Three endings

All six coins open the mountain. Wren puts them into the round door and Ember wakes up. Which ending you get depends on what you have found:

1. **Ember wakes.** Ember gives Wren a ride home over all six worlds. You need all 6 coins for this one.
2. **The secret.** Ember explains that the Star Shards were scales from the night sky and puts them back. You need all 6 Star Shards.
3. **The golden ending.** Ember turns golden, and Wren is a Dragon Friend forever. You need all 6 Star Shards and all 39 Dragon Scales.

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
  - New tests in `tests/dragonProgress.test.ts`: lives, world resets, gems, endings and registration.
- **Played in a browser:**
  - on a desktop with the keyboard;
  - on a phone-sized screen (844×390) with touch only, using the stick and the Jump button;
  - the intro, map, a level, pause, out of lives, a Keeper fight, a Dragon Coin, the mountain door and endings, and Ember mode;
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
| `progress.ts` | Lives, coins and endings |
| `index.ts` | Map, HUD and game flow |

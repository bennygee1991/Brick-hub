# Milestone 2 – Brick Town village

Built on 7 December 2026. Main code: `src/hub/village.ts`, plus `src/town/`, `src/app/panels.ts`,
`src/core/leaderboards.ts` and `src/core/timelimit.ts`.

## What's in it

**The village is the home screen.** After "Who's playing?" the child's animal stands in the town
square by the fountain. They walk with the thumb stick or arrow keys, or **tap a building** to walk
there along the roads (they find their own way round the fountain, along the high street and over
the bridge). Tapping the ground walks there too. Pinch, the mouse wheel or the **−** button zooms
out to see the whole town.

**Buildings** (each with a big picture sign above it):

| Where | Building | Opens |
| --- | --- | --- |
| North row | Robot Workshop | **Bolt's Big Rescue** |
| | Crooked Tower, Turbo Garage, Dream Cottage, Burrow Door | Coming-soon card (games from later milestones) |
| | Town Shop | The shop |
| | Town Hall (clock shows the real time, one flag per player) | Boards, champion, head to head, trophies |
| South row | Launch Pad, Quarry | Coming-soon card |
| | Pirate Cove, Music Hall, Ice Rink, Dino Dig | Coming soon: scaffolding and a builder bot with a hammer |
| Over the river | Castle, Farm, Train Station, Football Pitch | Coming soon |

Going into a game: the door swings open (the garage roller lifts up), the building plays its little
tune, the camera flies in, and a loading card in the building's colour shows. On the way back the
animal steps out of the same door.

**Things the games unlock** appear in the village with a camera pan, a sparkle and a
"Look what's new!" bubble the next time the village opens. For Bolt: the painter bot by the fences
(1 rescue), the gardener bot at the flower beds (3), the baker bot's bun stall (6), a windmill on
the hill (World 1 finished), a big clock on the workshop (3 Golden Gears) and Baron Gloop's bouncy
castle in the park (boss beaten). Tap any of them to hear what it is.

**Town Shop.** Ten things to buy: tree, flower bed, bench, balloon arch, little fountain, snowman,
rainbow, carousel, big wheel and castle (15 to 200 coins). A bought thing appears on the next
free spot with a sparkle. Things you can't afford yet are faded and shake when tapped. The paint
button (bottom left) turns on **decorate mode**: spots light up and you drag things to a new spot.
Each player has their own village. Shop things from the old Brick Town are brought over and
placed automatically, and old names are matched (for example "ferris wheel" becomes the big wheel).

**Town Hall.**
- **Boards**: family top 3 and your own best for every Bolt level (stars and time) and the Baron
  Gloop time. A small green plus shows a score set with the helper on.
- **Champion**: a podium. Points for 1st, 2nd and 3rd on every board (5, 3, 2, then 1 for joining
  in) and 3 for each trophy. Points are never given for playing time.
- **Head to head**: pick any two players to compare board by board.
- **Trophies**: this week's badges ("Super Rescuer" for Bolt; the other games' badges say coming
  soon) and a drawn trophy shelf for each player.

**Day and night** follow the real time in the UK, with sunrise and sunset tables for each month.
At night the windows glow, the street lamps come on, stars and a moon come out, and the sounds
change from birds to an owl. A train goes past now and then. The fountain gets louder as you get
near it.

**Daily time limit (grown-ups area).** Each player can have a daily limit: no limit, or 20, 30,
45, 60, 90 or 120 minutes. The grown-ups area shows how much is left and has **+15 min today**.
When the time is used up:
- going into a game shows a **"Time for a rest!"** card;
- during a game a "Nearly time for a rest!" note appears, and the results card offers only **Home**;
- 3 minutes after the limit the game stops and the rest card shows.

The rest card has a **hold-for-3-seconds** grown-up button for 15 more minutes.

## Checks

| Check | Result |
| --- | --- |
| Every building opens its game or a coming-soon card | Unit test over all 17 buildings; checked in the browser for the Robot Workshop (opens Bolt), Dream Cottage (coming soon), Town Shop and Town Hall |
| Walk to a building | Path-finding across the square and street, checked in the browser |
| Back from Bolt | Outside the workshop door (screenshot) |
| Unlock reveals | Seeded Bolt progress: windmill and bouncy castle revealed with a sparkle, the other 4 already standing |
| Shop | Bought a carousel: 400 → 280 coins, placed on the next spot, saved. Old "ferris wheel" migrated to the big wheel |
| Time limit | Unit tests; in the browser a 20-minute limit with 25 minutes played shows the rest card at the workshop |
| Night | `?hour=21.5`: lamps and windows lit (screenshot) |
| Unit tests | 22 passing (`npm test`) |

Screenshots are in `docs/screenshots/m2-*.png`.

## Not checked yet / notes

- Frame rate on a real iPad. The village uses one shadow light, frozen static meshes and shared
  materials. "Fast" graphics in the grown-ups area also drops the pixel ratio.
- The mid-game warning and the 3-minute hard stop were not run in the browser, because they need
  minutes of real play time. They are covered by the code path and the unit tests.
- Coin Garden (the Milestone 0 test game) and the old test square can only be reached with
  `?test&square` in the address.
- Testing aids in the address bar: `?test` turns on test hooks; `?hour=21` sets the time of day.

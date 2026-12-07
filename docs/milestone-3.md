# Milestone 3 – Turbo Town v1

Built on 7 December 2026. Main code is in `src/games/turbo/`:
- `index.ts`: modes, races, Cop Chase and the garage
- `island.ts`: the island, tracks, roads and jumps
- `drive.ts`: car handling, the AI and the camera
- `models.ts`: cars and characters
- `car.ts`: parts, stats and carrying the old car over
- `hud.ts` and `garage.ts`

## What's in it

**The Turbo Garage in the village opens Turbo Town.** It is an island you can drive all round.

**The island** has:
- **Turbo Town**: a grid of streets with lane lines, houses, lamp posts, a park with a fountain, your garage (chequered arch and petrol pump), the police station and Dot's Doughnuts (a giant spinning doughnut on the roof).
- **Sunny Circuit**: a tarmac track with red and white kerbs, grandstands with a cheering crowd, flags and tyre stacks.
- **The forest**: a dirt rally track through pine trees, with mud puddles and Rally Rhino's hut.
- **Snowy Peaks**: snow, an icy loop, mountains, snowmen and igloos.
- **The Stunt Park**: 4 big ramps and giant bowling pins you can knock over.
- **The harbour**: boats and a lighthouse.

Roads join every area to the town.

**Jumps.** There are 13 in all:
- 4 stunt ramps in the Stunt Park.
- 2 kicker jumps on Sunny Circuit and 3 wooden ones on the Forest Rally. Every racer, rivals included, takes off over them.
- 4 on the town streets.

A kicker curves up and is steepest at the lip, so a fast car flies. Kickers work in both directions, so reversed Cup races use them too.

**Rings** on the road open each thing. Each ring has a big picture sign above it, and a glow that fades as you drive up. A yellow arrow painted on the road ahead of the car points to the next suggested thing. The minimap (top left) can be tapped to choose a different one. Rings for things still to come (stunts, the snow race, deliveries) say "Soon!" and show a teaser card.

**The garage** has picture tabs for paint (10 colours), body (racer, buggy or muscle car), spoiler (none, small, big or wing), engine (zippy, turbo or rocket), wheels (road, mud or snow), sticker (7), number and horn (4).

Every part changes the speed, zoom (acceleration) and grip bars, and the car's handling. Wheels also depend on the surface: mud tyres hold on in the mud and are a little slower on tarmac.

The camera swings round the front of the car while you choose.

The cars are shiny toy cars with:
- a proper side shape with wheel arches,
- a sloped windscreen and glass windows, with your animal visible driving inside,
- bumpers, mirrors, lights and exhausts,
- round tyres with spoked rims.

The buggy's big wheels stand outside its body, with mudguards.

**Your old car comes too.** The car saved by the old Brick Town garage is read from the v1 save, whichever way it was stored, and turned into the same car part by part. Chief Hattie Hound says "Your car from the old garage is here, every part!"

**Driving**:
- It accelerates on its own (on by default with the helper, and always on touch screens).
- Hold to drift round corners.
- **Nitro** has 3 bars that refill as you drift.
- **Rewind** jumps back up to 3 seconds (R key or the button).
- There is a horn.
- Bumping into things bounces you off with a "boing". There are no crashes.

**Races.** Sunny Circuit has 3 laps and Forest Rally has 2. You race against Zoom Zebra, Turbo Toad and Rally Rhino, each with their own car and lines. Races have a 3-2-1-Go countdown and a place, lap and time box with the racers' faces in order. With the helper on, the steering gently keeps you on the track. Results show your place, coins and best lap.

**The Turbo Cup** is 4 races: Sunny, Forest, then both of them backwards. Points are 10, 6, 4 and 3, and there is a Cup podium at the end.

**Cop Chase.** Chief Hattie Hound sends you after the Sticky Paws raccoons, who took the doughnuts. Three purple getaway cars flee through the town streets. Bump each one 3 times. Each caught raccoon hops out and says sorry. You have 90 seconds, or 120 with the helper.

**In the village:**

| When | What appears |
| --- | --- |
| A car is built (or carried over) | Your car parked outside the garage |
| First race finished | A race track loop round the village edge |
| Each race win (up to 3) | A rival car driving round the loop |
| A Turbo Cup win | A spinning gold Cup statue in the square |
| 3 Cop Chase wins | The raccoons' doughnut stall |

The Town Hall gets 4 boards: Sunny and Forest best laps, Cups won, and the Cop Chase time. It also gets 4 trophies and the "Fastest Racer" weekly badge.

## Checks

| Check | Result |
| --- | --- |
| Old car settings carry over | A v1 save with a blue monster truck (spoiler, V8, offroad wheels, fire sticker) loads as a blue buggy with a small spoiler, rocket engine, mud wheels and flame sticker, marked carried over. Unit tests cover hex, number and named colours, numbered levels, nested parts, per-player maps by name or index, a shared car, and junk. |
| Garage | Changing the body to racer and adding a wing is saved and changes the stat bars (screenshots) |
| Race | Sunny Circuit finished in the browser with the test autopilot. Placing, coins, best lap, the `sunny-lap` board and `race_finished` all saved |
| Jumps | The car drove over the town and track kickers and left the ground (screenshot) |
| Cop Chase | Starts with 3 vans, the timer and the raccoon faces (screenshot) |
| Village unlocks | Seeded Turbo progress: all 7 pieces spawn (car, loop, 3 rivals, statue, stall) |
| Unit tests | 33 passing (`npm test`) |

Screenshots are in `docs/screenshots/m3-*.png`.

## Not checked yet / notes

- **Not played through in the browser:**
  - catching all 3 raccoons in Cop Chase (the catching code ran in the chase, but not to a full win),
  - the whole 4-race Cup,
  - a Forest Rally race,
  - the Rewind button.

  These use the same race and bump code that was checked.
- Frame rate on a real iPad. The island uses instanced trees and crowds, frozen static meshes and one shadow light that follows the car.
- Car physics is simple arcade code, not a physics engine. That keeps it light and predictable for small hands.
- Testing aids: `?test` exposes `window.__turbo` (teleport, start an event, autopilot and a faster clock).

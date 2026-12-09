# Clickety Junction – Milestone C1: track and train core

C1 is the engine under the game. There's nothing for the children to play yet. Trains run on a real track graph built from toy-set pieces, signals keep them apart, and bot drivers run jobs round Meadowmere Valley.

## What's built

All of it is in `src/games/clickety-junction/`. Everything in `core/` is pure TypeScript with no Three.js and no DOM, so the same code can run on the home server for together play later.

| Part | File | What it does |
| --- | --- | --- |
| Track pieces | `core/track.ts` | Straights, curves (radius 1 and 2), left and right points, buffer stops and slopes, placed on a grid. These join into a graph of edges measured by distance. The checker reports any joins that are left open, meet at an angle, or have three tracks meeting outside a points piece. |
| Trains | `core/train.ts` | An engine and its cars kept as a "trail" from back to front. Every car follows the track round bends and through points. Trains can reverse (the engine then pushes). Trailing points spring over so the train can pass. |
| Signals and blocks | `core/signals.ts` | Signals cut the line into blocks, and a train may only be in blocks it holds. Points are locked while anyone holds their block. |
| Routes | `core/route.ts` | The shortest way to a platform, with the points it needs. A route may start by reversing at a platform. |
| Sim | `core/sim.ts` | A fixed 20-tick-a-second world. Trains stop themselves gently at red signals and buffers. It reports overspeed, red-signal, stopped and points markers. Every input is logged, so a run can be replayed exactly. |
| Bot driver | `bot/driver.ts` | Picks a platform, asks for a route, drives with the lever and brake, slows for speed signs and stops near the star (aiming a little off, like a real child). |
| Validator | `validate/layout.ts` | Checks a region pack: every piece joins up, every stop can be reached from the Junction, platforms at one station can be used by two trains at once, signals are on plain track, and stars are on straight track. |
| Layout pen | `validate/turtle.ts` | Writes layouts piece by piece, like laying a toy track. |
| Data | `data/` | `trains.json` (all 10 trains from the brief), `cars.json`, `physics.json`, the `profiles/` (Junior Driver, Driver and Chief Driver), and `regions/meadowmere/layout.json` and `stops.json`. Each file has a version number and is checked with zod when it loads. |
| Test view | `debug/view.ts`, page `/railway/` | A plain top-down map for grown-ups. No child screen links to it. |

## Meadowmere Valley (first draft layout)

- **The main loop.** One big loop through **Clickety Junction** (3 platforms: main, loop road and the bay), **Appleby Farm**, **Hollyhock Village** (a passing loop with 2 platforms) and **Millpond Mill**.
- **Branch lines.** Three branches with buffer stops: **Pebbleford Quarry**, **Bluebell Halt** (through a tunnel in the wood) and **Brick Town**.
- **Line features.** A viaduct (speed sign 2), a second tunnel, a level crossing, and speed sign 2 on every set of points and 3 on the curves.
- **Signals.** 22 signals split the line into 21 blocks.
- **Picture signs.** Every stop has its own shape and colour (circle, square, triangle, droplet, hexagon, star, house). On the test map each platform has its number and a star.

## The checks from the brief

- **Two bot trains run round the valley for 10 simulated hours, never in one block.** The test checks the safety rules on all 720,000 ticks:
  - no block is held by two trains;
  - no train is in a block it doesn't hold.

  In the run shown, the Little Tank Engine made 1,208 trips and the Yard Shunter made 1,064. Every stop was inside the stopping zone, and about 60% were star stops. The bots never ran a red signal and never went over a speed sign.
- **A seeded run replays exactly.** The same seed gives the same fingerprint, and a different seed gives a different one. Replaying the input log from scratch also gives the same fingerprint.

Other tests: pieces join into a loop, broken layouts are caught, points route both ways, the validator catches bad packs, a driven train stops at red and goes on green, a hand-driven express waits behind the train ahead, points are locked under a held block, speeding gives a warning only, reversing swaps front and back, and a bot reaches every platform from the Junction. 18 new tests; 353 in total, all passing.

## Screenshots

- `screenshots/cj1-01-valley.png`: the valley at the start.
- `screenshots/cj1-02-busy.png`: both trains running. Held blocks glow in each train's colour. A dashed line is the way the points are not set. A blue ring is points that can be switched; grey means locked.
- `screenshots/cj1-03-ten-hours.png`: after 10 hours of railway time.

## Guesses to check (TODO(guess))

- **Distances and speeds.** One grid cell is one unit, and train number 1 is half a cell a second.
- **Acceleration.** It depends on Pull compared with the weight of the cars. This gets tuned in C4 and C5.
- **The layout itself.** It's a first draft for the 3D diorama in C2, and I can move stations about.

## Next: C2, the toy railway diorama

Meadowmere Valley in 3D, the Little Tank Engine with coaches, chase and cab views, steam, and day and night.

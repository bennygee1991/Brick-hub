# Clickety Junction C4: jobs and Coppers

Try it: `/railway/?play&child=ezra`. Progress is kept in the tablet's storage for now;
it moves into the family profile in C6.

## What's in it

- **Jobs** (`core/economy.ts`, `data/economy.json`)
  - **Passenger runs:** pick up animal passengers (rabbits, hedgehogs, mice, ducks) and take them to a stop.
  - **Freight:** load, carry and unload bricks, flour or stone.
  - Every other job works toward the first village goal not yet built.
  - The job maker only offers trips the signaller can route in one go.
- **Job cards:** pictures read left to right: pick-up sign → the load in frames → drop-off sign = Coppers.
  - Passengers sit in **ten frames** (a coach is 2 rows of 5 seats).
  - Loads sit in **five frames** (an open wagon holds 5), so 8 loads shows as a full frame and 3: 2 wagons.
  - Barnaby reads the job out ("Ding-ding! 7 loads of bricks from Brick Town to Hollyhock Village, please! That's 2 wagons.").
  - Tap the card to hear it again.
- **Counting on and off:** at each stop a panel fills or empties one at a time, and each number is spoken
  ("1, 2, 3 … 7 on!"). Crates appear in the 3D wagons as they load.
- **Stars:** 1 for finishing (always), 2 for careful driving (no speeding; red lights don't count against Ezra),
  3 for a star stop at the last platform.
- **Coppers**
  - **Pay:** fare plus 1 for each star after the first, shown as a sum ("11 + 2 = 13") and spoken.
  - **The tin:** coins drop into the Copper tin one at a time with a clink, so Ezra can count along.
  - **Range:** every job pays 6 to 15.
- **Village goals**
  | Goal | What it builds |
  | --- | --- |
  | 20 loads of bricks to Hollyhock | A new row of cottages |
  | 30 sacks of flour from Millpond | A bakery stall at the Junction |
  | 15 loads of stone from Pebbleford | A stone bridge |
  | 50 passengers to Bluebell Halt | A waiting room |
  - Each finished delivery shows the goal's picture and a progress bar.
  - When a goal is built it appears on the table, and Toot cheers.
- **The train:** Ezra's train is now the tank engine with one coach and two open wagons (a mixed train),
  so it can do both kinds of job. Choosing other cars comes with the Train Yard in C5.

## Signalling fixes found while testing

The 10-job test turned up long waits and two jams, fixed in the sim:

1. **Routes go round:** if the shortest route crosses another train, the signaller looks for a way round it.
2. **The child's train goes first:** a bot can't take a route that crosses the child's waiting route,
   unless it is standing in the way and can clear off without taking any more of it.
3. **The yard crane:** a bot stuck in the child's way for 6 seconds, with no way out (for example at the
   end of a branch while the child stands at the only exit), is lifted to a free platform. Only bots are lifted.
4. **The safety check still passes:** the C1 soak (never two trains in one block) is unchanged.

In the 10-job test the longest wait at a red light is now about 33 seconds (it was over 3 minutes).

## Checks

- **The brief's check:** "10 jobs in a row each pay the right Coppers and the first village goal builds
  its cottages." `tests/clickety-jobs.test.ts` plays 10 jobs with the goods bot running.
  - Each job pays exactly fare + star bonus, between 6 and 15.
  - The tin adds up.
  - The cottages are built by job 10.
  - The safety check holds every tick.
- **Job maker:** 200 jobs. Every job fits the train, every trip in it can be routed, and pay stays in range.
- **Frames:** 8 loads → 2 wagons; 12 riders → a full ten frame and 2.
- **Goals:** a goal fills up and builds once. Goal buildings have room on the table.
- **Headless Chromium**
  - Touch only: 3 jobs in a row (13 + 12 + 12 = 37 Coppers).
  - Keyboard only: 2 jobs.
  - No console errors either way.
- **The whole suite:** 374 tests pass.

## Screenshots

- `docs/screenshots/cj4-01-job-card.png`: a freight job card.
- `docs/screenshots/cj4-02-counting-on.png`: flour counting on.
- `docs/screenshots/cj4-03-copper-tin.png`: 11 + 2 = 13 into the tin.
- `docs/screenshots/cj4-04-cottages-built.png`: the new cottages at Hollyhock.

## Guesses and not done yet

- **Pay numbers** in `data/economy.json` are guesses to tune with the simulator.
- **Brick Town Buttons** for finished goals, as the brief suggests, wait for C6.
- **Passengers in the 3D coach:** not shown yet; the counting panel shows them.
- **Bluebell's duck pond:** waits for the terrain to support adding ponds later.

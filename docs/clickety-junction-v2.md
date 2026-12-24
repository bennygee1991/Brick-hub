# Clickety Junction, version 2

The changes from the design pack (`docs/BUILD-TRACKER.md`, 1.14). Earlier work is in `clickety-junction-plan.md` and `clickety-junction-c1.md` to `c4.md`.

## Sessions M1 to M3 (changes 1 to 9)

- **Coins.** Every Copper a job pays is a town coin too, however the child leaves: through "The junction" (the results card) or straight back to town. Doubled in a gold carriage. Nothing when only looking round.
- **The strip.** The green zone is as wide as the child's own stopping zone, with the star's part in yellow.
- **Points.** The button shows which way the points really go: left, straight or right. While Toot is pointing, a small arrow shows the way to the star.
- **Never stuck** (full cab). When there is no way ahead to the star, Toot says so and Back turns the train round. After 8 seconds a signal box button calls Nettie, who sets the way for that part of the job. It never costs a star. A test drives to every stop from both directions using only what the screen offers.
- **Timers** wait for the pause card and stop when the child leaves.
- **One voice** (`ui/voice.ts`). Help first, then counting and pay, then news, then extras. Numbers may be skipped to catch up; the total is always said; news more than 4 seconds old is dropped.
- **The camera** keeps the engine and two cars in the part of the screen with no buttons. It moves back a little with speed. Trees and roofs in the way thin into dots (`scenes/seeThrough.ts`).
- **Camera button** for behind, cab, window and sky views (or a two-finger swipe). The last one is remembered: `camera` in the save, version 2.
- **Colours** are all from the palette, checked by `tests/clickety-palette.test.ts`.

The Train Yard and Engine Shed built before the pack arrived went in with this session. Their own changes (11 and 12) come next.

Checked in a browser at 1180x820 and 844x390, not on the family's tablet.

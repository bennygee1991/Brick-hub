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

## Sessions M4 to M6 (changes 10 to 15)

- **Models** (`art/blender/clickety/`): 14 engines and cars, 8 loads, the inside of the Engine Shed, Mabel's hut, and Barnaby, Mabel, Gus and Toot with their movements. Each has a code-made stand-in.
- **The Copper tin** (`economy/`) works like the Turbo and Comet wallets. The tablet changes it at once; the home server keeps the real one and checks every change with the same rules file. Each change has a ticket number, so nothing counts twice. Offline changes wait on the tablet.
- **Train Yard** (`ui/yard.ts`, `scenes/yard3d.ts`): drag, tap or use the keyboard to couple cars. Five steam puffs show how hard the engine works; too heavy and the last car glows. A train that can't go yet is kept as it is, and "Off we go" waits. Cars sell back for all they cost, except the starters. The old "hooks" and engine upgrades never reached the children, so they are gone.
- **Paint and Fix** (`ui/shed.ts`, `scenes/shed3d.ts`): wash (dust after every three jobs, always free), twelve paints for body and trim (first coat free, then 5), whistles, lamps and chimney tops (15 to 40), and a brass name plate. Ezra picks a picture. Ebony-Rose may type up to 12 letters, checked on the tablet (`core/names.ts`).
- **The hub** (`ui/hub.ts`): four doors in the Engine Shed, with the child's own engine on the turntable. New Lines shows the 30 stars it needs. Buttons for places that aren't there yet are left out.
- **How to play** cards, stars on the results card, and a "Star stops" board.
- **Driving stages.** The grown-ups' page has a row for each child: Move up (only when ready), Move down (always). Next time they play they get a Driver's Cap, which also goes in their wardrobe. It goes on their head only if they have no hat on. Toot points again for three jobs.
- **Save version 2** adds `parts`, `painted`, `capSeen` and `tootJobs`.

Checked in a browser at 1180x820 and 844x390 by touch, not on the family's tablet. Sounds were not listened to.

The valley's own models are in `clickety-junction-art.md`.

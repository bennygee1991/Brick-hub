# Clickety Junction C3: the cab and Junior Driver

Try it: `/railway/?play&child=ezra` (Go and Stop) or `/railway/?play&child=ebony` (full cab).
Add `&stage=1|2|3` to try another stage. This is still the grown-ups' test page; the
real way in from Brick Town arrives with the grown-ups' screens (C6).

## What's in it

- **`core/cab.ts`**: the cab logic, with no drawing, so the tests drive it the same way a child does.
  - **Stage 1, Go and Stop.** Go asks the signaller for the whole route, then the train
    finds its own speed and slows for speed signs.
    - Stop within 4 cells of the star glides in. About 2.6 cells away lands right on the
      star; pressing earlier or later lands a little off, but still in the zone.
    - Stop pressed too early: the train creeps, and Toot says to press again.
    - No Stop at all: the train runs about 1.4 cells past the star. Toot says
      "Oops! Back up a little", a yellow Back button appears, and backing up stops on the star.
  - **Stage 2:** lever notches 0–3 and a Brake you hold. Speed signs matter now.
  - **Stage 3:** 4 notches plus Horn, Doors and Points.
    - The Points button shows which way the points ahead lie.
    - Toot points at it when they are set the wrong way for the job.
    - The Horn pulses at level crossings and tunnels, but is never needed to finish.
  - **Judging a stop:** by the front of the train against the platform's star, using each
    profile's stop zone and star zone.
  - **The careful-driver star:**
    - lost on any speeding;
    - lost at a red light only for older drivers;
    - Ezra's profile never loses it at red (the train stops itself and Toot says "Wait for green!").
- **`core/jobs.ts`**: a job is a list of stops.
  - At each stop the doors open: by themselves for stages 1–2, by the driver at stage 3.
  - Stars: 1 for finishing (always), 2 for careful driving, 3 for a star stop at the last platform.
- **`core/progress.ts`**: what the game remembers for each child.
  - Toot steps back after 5 careful stars in a row ("You're a real driver now! Call me if you need me.")
    and comes back after 3 jobs in a row without one.
  - A stage moves on only after 5 good jobs AND a grown-up's OK (`nextStage`).
  - Saved in the tablet's storage for now; it moves into the family profile in C6.
- **`core/words.ts`**: everything spoken.
  - Toot's lines;
  - Barnaby Brock on the radio ("Ding-ding!…");
  - the announcer ("The train at platform 1 is going to Appleby Farm.");
  - every stop name, spoken whenever it is shown.
- **`ui/hud.ts` and `ui/toot.ts`**: the screen.
  - **Job card:** pictures read left to right. Tap it to hear the job again.
  - **Toot:** our own robot, with a speech bubble and an ear button to hear it again.
  - **Speed dial:** one big number. The dial turns orange over the limit, and the current
    speed sign shows on its edge.
  - **Strip:** a line showing how far it is to the star, with the green stopping zone.
  - **Buttons:** big, picture-only buttons, at least 64 px.
  - **Toot's pointing:** a pulsing yellow ring on the button to press next. It stops pulsing
    when the tablet is set to reduce motion.
- **Keyboard**
  - Stage 1: ↑/G Go, ↓/S Stop, Space Go-or-Stop.
  - Stages 2–3: ↑/↓ or 0–4 for the lever; hold Space to brake; H horn, D doors, P points.
  - All stages: B back up, T ask Toot. Enter on any focused button.

## Checks

- **The brief's check:** "Ezra drives from the Junction to Appleby Farm and stops in the zone
  with no help." `tests/clickety-cab.test.ts` presses Stop at 3.9, 3.3, 2.6, 2, 1.2 and 0.6
  cells out. Every one stops in the zone.
  - Never pressing Stop: the train overshoots, backs up and still finishes.
  - Pressing too early: the train creeps, and a second Stop brings it in.
- **Stage 2:** lever 2 finishes with the careful star. Lever 3 on the way to Bluebell Halt
  passes a "2" sign: Toot says "Slow down!" and the star is lost.
- **Stage 3:** reaches the farm using the points and horn, and waits for the driver to open the doors.
- **Red light:** Ezra keeps the careful star at a red light; Ebony-Rose's profile loses it.
- **Toot:** fades after 5 careful stars and comes back after 3 misses. Stage readiness and saving are tested too.
- **Headless Chromium:** touch only and keyboard only, Junction → Appleby Farm, 3 stars,
  no console errors. The page loaded in under 4 s there (software rendering).

## Screenshots

`docs/screenshots/cj3-01-start.png`, `cj3-02-press-stop.png`, `cj3-03-stars.png`, `cj3-04-full-cab.png`.

## Not done yet

- **Toot's pointing:** stays on the screen. Toot does not walk over to the buttons.
- **Barnaby on the radio:** only the voice for now; there is no radio picture yet.
- **Device testing:** not tried on the iPad.

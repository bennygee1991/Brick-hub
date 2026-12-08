# Milestone 8 – controls, difficulty and timers

Built on 8 December 2026, after the family's feedback:

- the controls weren't clear on a tablet;
- Bolt's Big Rescue was too easy for children who finish Astro Bot levels;
- they want to race each other's times.

## The same on-screen controls in every game

Code: `src/ui/touchControls.ts` (used by every game and the village).

- **The stick is always on screen**, bottom left, with four arrows round its ring.
  - Before, it was invisible until a thumb touched the screen, so children didn't know where to put their thumb.
  - Touch anywhere on the left half and it jumps under the thumb. Let go and it slides back home.
  - The arrow you're pushing towards lights up yellow.
- **Buttons have a picture and a word.** Each round button on the right shows what it does, with the word underneath, for example "Jump", "Spin", "Nitro", "Rewind", "Horn", "Boost", "Bubble", "Puff", "Whoosh" and "Charm".
  - Bolt's game used to show "A" and "B". It now shows Jump (an up arrow) and Spin (a spinning arrow).
- **First-time hints.** The first 3 times anyone plays, a pulsing hand points at the stick ("Thumb here to move") and at the main button ("Tap to jump"). Each one disappears as soon as it's used.
- **Arrow pad option** (grown-ups area → Touch controls).
  - Swaps the stick for a fixed cross of four arrows: 8 directions, always full speed.
  - Some children find it easier than a stick.
- The controls hide when a keyboard or gamepad is used, and come back on the next touch, as before.

## Turn me sideways

Code: `src/ui/rotate.ts`.

- Every game is laid out for landscape: stick on the left, buttons on the right.
- **When a touch screen is held upright,** a friendly picture of a tablet turning sideways covers the screen until it's turned. The grown-ups area still works upright.
- **Installed as an app on Android,** it's locked to landscape (the app manifest already asks for landscape, and full screen asks the browser to lock it).
- **iPad Safari doesn't let web pages lock rotation,** so there the picture does the job.

## Difficulty for each player

Code: `src/core/difficulty.ts`. Set it in the grown-ups area, per player.

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Helper (Pip shows the way, auto-aim, guide glows) | On | Off | Off | Off |
| Baddies, bosses and hazards | Slower (×0.72) | As designed | Quicker (×1.18) | Quickest (×1.32) |
| Hearts | Never run out | 3 | 2 | 1 |
| Out of hearts | – | Back to the last checkpoint | **Start the level again** | Start the level again |
| Checkpoints | Yes | Yes | Yes | **None** |
| Time allowed (jobs, chases, star times) | +35% | As designed | −15% | −25% |
| Rival racers and pilots | Slower | As designed | Quicker | Quickest |
| Rivals waiting for you when you're behind | A lot | A little | Not at all | Not at all |

**What it changes in each game:**
- **Bolt's Big Rescue:**
  - hearts, the speed of Gloopies, Buzzbees and Grumbles;
  - Baron Gloop's hops, waits, shockwaves and dizzy time;
  - checkpoints (they vanish on Expert);
  - running out of hearts on Hard or Expert starts the level again.
- **Turbo Town:**
  - rival skill, and how much they ease off when you're behind;
  - the Cop Chase timer, and how fast the Sticky Paws drive.
- **Comet Couriers:**
  - the star times for every job, and the size of the ring-race rings;
  - the speed of Zip and Zap, and of the Magpies;
  - Asteroid Patrol rock speed and how often rocks come.
- **Tumbledown Tower:**
  - Wick's starting hearts (3 on Normal, 2 on Hard, 1 on Expert, plus upgrades);
  - baddie and boss speed and boss toughness;
  - how often hearts drop.
- **Pebble Hollow, Block Builder and Dream House** are calm building games and don't change.

**Existing players:**
- Players made before this milestone start on **Normal**, because the old default helper mode was too gentle.
- Anyone who had the helper turned off starts on **Hard**.
- New players start on Normal.

**Scores remember the difficulty they were set on.** The Town Hall boards show a green helper badge for Easy, and a little coloured dial for Hard and Expert, so a tough time stands out.

## Timers and times to beat

Code: `src/core/timing.ts`.

- **A stopwatch** sits at the top of the screen in:
  - every Bolt level, including the Baron Gloop fight;
  - every Tumbledown Tower climb (not the Daily Tower, which is scored on rooms and embers).

  It turns orange once you're slower than the time to beat, and flashes gold at the finish if it's a new best.
- **"Best 0:41.2" and "Beat Leo 0:38.4"** show under the clock.
  - "Beat" shows the fastest time by anyone else in the family, if it's faster than yours. It says "(Hard)" or "(Expert)" if it was set on a harder difficulty.
  - Turbo Town races and Comet Couriers jobs already had clocks, so they get the same line underneath.
- **New timed boards in the Town Hall:**
  - Sunny Circuit fastest race;
  - Forest Rally fastest race;
  - Fastest to the Great Lantern;
  - Fastest to calm Big Mop.
- Every Comet job and Tick-Tock time is saved too, so the game can show the time to beat.

### Ghosts in Bolt's Big Rescue

- **Every Bolt level records your run.** Your position is saved 10 times a second, packed small: about 2 KB for a one-minute level.
- **Your fastest run is kept as your ghost.**
- **Next time you play,** a see-through, glowing Bolt runs the fastest run in the family alongside you. If it's your brother's or sister's, Pip says so at the start: "Race Leo's ghost!"

## Checked

- **Unit tests:** 95 pass. The 7 new ones (`tests/controls.test.ts`) cover:
  - difficulty getting steadily harder;
  - old saves mapping across;
  - scores tagged with difficulty;
  - clock formatting;
  - my best time and the family time to beat;
  - ghost recording and smooth replay;
  - picking the fastest family ghost.
- **Browser** (phone size, touch only):
  - the village with the hints, the stick held and the arrow pad;
  - the upright "turn me sideways" screen;
  - a Bolt level on Hard (2 hearts, stopwatch, "Beat Leo"), finished and replayed against its ghost (the ghost's position was checked frame by frame);
  - a Turbo race, a Comet job and a Tower climb, each with its time to beat (Tower on Hard starts with 2 flames);
  - the grown-ups area with the difficulty buttons.
  - No console errors.
- **Screenshots:** `docs/screenshots/m8-*.png`.

## Not done / notes

- In Comet and Tower, a character's speech bubble can sit over the stick for a few seconds. Touches pass through it, so the stick still works underneath.
- Only Bolt has ghosts so far. Turbo ghost cars would be a nice next step.
- More levels that get progressively harder are a later milestone. This one makes the existing levels harder at Hard and Expert.

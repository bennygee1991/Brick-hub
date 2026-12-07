# Milestone 4 – Comet Couriers v1

Built on 7 December 2026. Main code is in `src/games/comet/`:
- `index.ts`: modes, the 12 jobs, the hangar camera and the mode chooser
- `system.ts`: the Sparkle System (planets, landing rings, asteroid belt, stars)
- `flight.ts`: arcade flying, the chase camera, the guide trail and the tow rope
- `ship.ts`: the Little Dipper, its paint and its upgrades
- `jobs.ts` and `progress.ts`: job list, stars and the save
- `patrol.ts`: Asteroid Patrol, the arcade mode
- `models.ts`, `hud.ts` and `hangar.ts`

## What's in it

**The Launch Pad in the village opens Comet Couriers.** A picture card offers two modes: **Couriers** (the jobs) and **Asteroid Patrol** (the arcade shooter).

**Flying.** You fly on one flat plane, so you can't get lost up or down:
- The stick or arrow keys steer.
- Hold Boost (Space, or the orange button) to go fast.
- The ship levels itself out.
- You land by flying through a planet's golden ring.
- Rocks just bonk you away. You can never crash.
- With assist on, the ship gently turns towards the job when you let go of the stick.

**Never lost.** A big golden arrow floats ahead of the ship, and a glowing trail of dots runs to the job. The round radar (top left) shows the planets, the job and you.

**The Sparkle System** has:
- **Jellybean**: Courier HQ, Gran Galaxy's tower and lollipops.
- **Hootle Moon**: the owl post office.
- **Fizz**: the penguin lighthouse, with a whale swimming round it.
- An asteroid belt with lanes through it.
- Three "Soon!" planets for later.

**12 jobs**, which open one at a time:
1. A birthday cake
2. Ring race: Jellybean (against Zip and Zap)
3. A telescope
4. Catch that Magpie! (bubble beam)
5. Tow the space bus
6. A lost penguin
7. Ring race: Hootle Moon
8. The post round (two drops; how much you carry depends on your cargo level)
9. Two Magpies!
10. Ring race: Fizz
11. Stuck in the rocks (tow the bus out of the belt)
12. The Magpie nest (three Magpies, then Captain Glint's gang join the couriers)

Each job gives 1 to 3 stars, for time or for your place in a race. Coins are 8 + 4 for each star, plus 10 the first time.

**The hangar** (from the HQ card) paints the ship (10 colours), its trim and a sticker. Stars buy the 3 upgrade slots, 2 levels each:
- **Engine**: faster.
- **Cargo**: carry more on the post round.
- **Bubble beam**: bigger bubbles that reload faster.

Your animal sits in a bubble helmet in the cockpit.

**Asteroid Patrol** is the old Star Patrol game, rebuilt. It lasts 3 minutes:
- Split rocks: big, then middle, then small. The smallest leave stardust.
- Pick up triple zap and the bubble shield.
- Bubble the Magpies for bonus points.
- Hits only bonk you. There are no lives to lose.
- With assist, or on touch, it fires by itself.
- If an old Star Patrol score was carried over, the chooser shows it and the results say when you beat it.

## Village unlocks

| Unlock | When |
| --- | --- |
| Jellybean, Hootle Moon and Fizz hang in the sky (brighter at night) | Visiting 1, 2 and 3 planets |
| Post rockets loop over the town | 5 deliveries |
| Your painted ship stands on the launch pad (it replaces the white rocket) | First visit to the hangar |
| The Magpies nest on the Town Hall roof | Finishing the Magpie nest job |

## Town Hall

- **Boards**: parcels delivered, the three ring-race times and the Asteroid Patrol high score.
- **Badge**: the weekly "Star Pilot" badge goes to the best patrol score.
- **Trophies**: First parcel delivered; Visited all 3 planets; Found the Magpie nest; All 12 courier jobs.

## Also changed, after play-testing

- **Village camera** follows your character all the time, even when zoomed out, and starts further out. Walking eases in and out instead of starting and stopping dead.
- **Turbo Town driving**:
  - Steering now eases in, so a tap on a key gives a gentle turn rather than full lock.
  - It also turns less sharply at top speed.
  - Cars only drift while the drift button is held. Before, any hard turn at speed slid the car.
  - The chase camera sits a little higher and further back, follows the car smoothly, and no longer flips round when you reverse.

## Second pass: controls and finding the games

**Finding the first game.** In the village, the next game you haven't tried glows:
- A gold star bounces over its door.
- A trail of gold dots runs from your character to it.
- A message says "Follow the gold dots to Robot Workshop!".
- The first time you arrive, the camera glides over to show you where it is, then comes back.

A big green **Play** button (bottom right) shows that building's picture; tap it and you walk there. Once every game has been tried, Play opens a picture list of all of them. The guide moves on by itself, from Bolt's workshop to the Turbo Garage and then the Launch Pad.

**Inside Bolt's workshop**, the next level door has a bouncing gold arrow, and Pip's gold dots always point to it.

**Controls:**
- **Touch stick**:
  - A resting thumb no longer creeps you along; the stick ramps up smoothly past a small dead zone.
  - The stick slides along under your thumb if you push past its edge.
  - In the village, a quick tap on the lower left now walks there. That area used to swallow taps.
- **Gamepads** start gently instead of jumping past the dead zone.
- **Bolt's camera** sits a bit further back and only rises or falls when Bolt lands, so jumping no longer bounces the view.
- **Asteroid Patrol** stars now need 4,500 and 9,000 points.

## How it was checked

- 43 unit tests pass (`npm test`), 10 of them new for Comet Couriers:
  - the jobs, stars and job order;
  - upgrades, broken saves and the old Star Patrol score;
  - unlocks, boards, trophies and the badge.
- Typecheck and build pass.
- A browser script (headless Chromium) checked:
  - the chooser, the intro, the hangar and the upgrades;
  - the cake job, played with keys and then the test autopilot;
  - a ring race, both tows, a Magpie chase, the Magpie nest and a full Asteroid Patrol, all with the autopilot.
- Results, coins, stars, scores, town stats and unlocks were checked in the save after each run. There were no page errors.
- The village was checked at night with every Comet unlock.
- A touch-screen browser run checked the village: the stick area walks on a tap, the Play button names and walks to the Robot Workshop, and the gold trail and star show. In Bolt's workshop, Pip's dots point at door 1.
- Turbo Town: a Sunny Circuit race was re-run with the new handling. It still finishes, and the rivals still race.

**Not checked by hand:** how it feels on a real touchscreen and at full frame rate. The test browser draws only a few frames a second.

## Screenshots

In `docs/screenshots/m4-*.png`.

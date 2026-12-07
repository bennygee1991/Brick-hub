# Milestone 5 – Tumbledown Tower v1

Built on 7 December 2026. Main code is in `src/games/tower/`:
- `index.ts`: Cellar Camp, the run, Wick, baddies, bosses, charms and the Great Lantern
- `rules.ts`: the seeded tower, the 20 charms, Mrs Teacup's shop and the save (no 3D; unit tested)
- `room.ts`: doll's-house rooms, the hand-made furniture layouts and room collision
- `models.ts`: Wick, the 8 baddies, both bosses, the friends, furniture and the Great Lantern
- `hud.ts`: hearts, embers, the floor map, charm cards and the touch buttons

## What's in it

**The Crooked Tower in the village opens Tumbledown Tower.** Wick is a small candle with a brave flame. The Great Lantern at the top of the tower has gone out, and the tower rearranges itself every night.

**Cellar Camp** is home:
- **Mrs Teacup** (walk up to her) sells upgrades and hats for embers:
  - extra hearts (2 levels), a stronger puff (2 levels) and a longer whoosh;
  - mending Bramble's anvil;
  - 5 hats: party hat, big bow, flower, wizard hat and crown.
- **Bramble**, the mouse blacksmith, makes you a starter charm from any charm you've found, once his anvil is mended.
- **The Charm Book** shows all 20 charms; ones not found yet are "?".
- **Shuffle**, the paper-lantern spirit, explains things the first time.
- Two ways out: the **top door** starts a climb, and the **sunny door** starts the **Daily Tower**.

**Controls:**
- Stick or arrow keys to move.
- **Puff** (Space or the orange button) to throw a little flame. Hold it to keep puffing.
- **Whoosh** (Shift or the blue button) to dash. You can't be bumped while dashing.
- **Charm** (L or the purple button) appears when you hold a charm with a power.
- With assist on (the default), puffs curve towards the nearest baddie in front of you. Standing still, they go to the nearest baddie anywhere.

**A climb:**
- There are 3 floors: **The Cellar**, **The Library** and **The Clock Loft**.
- Each floor has 6 to 9 rooms, built from hand-made layouts shuffled by a seed. Furniture never blocks a door in use.
- A fight room's doors stay shut (Shuffle's glowing paper screens) until every baddie is tuckered out.
- Clear a room, then pick 1 of 3 charm cards.
- Every floor has a **treasure room** (a chest of embers and a free charm). Most have **Mrs Teacup's tea room**, which fills your hearts.
- The **map** (top right) is always on screen. It shows every room, with pictures for the stairs, the boss, treasure and tea.
- With assist on, a gold arrow on the floor points to the door that leads on.

**The baddies** (8 kinds) are mischief-makers, not monsters. When beaten they sparkle, spin away and drop embers:
- **Cellar**: Dust Bunny (wobbles at you), Grumble Pot (blows soap bubbles), Sock Snatcher (creeps, then darts).
- **Library**: Flying Book (circles, then swoops), Ink Blot (splits into two little blots).
- **Clock Loft**: Gear Bug (rolls and bounces off walls), Cuckoo (feathers in a fan), Wind-up Mouse (winds up, then zooms).

With assist, baddies move at 72% speed and you get 2 extra hearts.

**Bosses:**
- **Big Mop** ends the Library. It walks after you, does a spinning sweep, blows rings of bubbles and calls dust bunnies at half health. When calmed it says sorry: "I only wanted it all tidy."
- **Tick-Tock**, the grandfather clock, ends the Clock Loft. He waddles along the back wall, opens his face to throw feathers, bongs out rings of bubbles and calls gear bugs at half health.
- A bar under your hearts shows how close each boss is to calming down.

**The top:** after Tick-Tock, the stairs lead to the roof under the stars. Walk up to the Great Lantern and Wick relights it. That wins the run (3 stars).

**Losing is gentle.** When Wick runs out of hearts, the flame puffs out and Wick floats home to Cellar Camp. You keep every ember you picked up.

**The 20 charms:**
- Bouncy Socks, Jam Shield, Firefly Friend, Big Puff, Quick Puff, Triple Puff, Blue Flame (puffs go through)
- Warm Tea, Toasty Toes, Ember Magnet, Lucky Penny, Cosy Scarf, Spark Boots, Bouncy Puff
- Sleepy Song (power: everyone naps), Lantern Burst (power: a ring of flame)
- Long Puff, Wobble Jelly, Second Wind, Moth Friends

The same seed always offers the same three cards in the same room.

**The Daily Tower** uses a seed made from today's date. Everyone in the family gets the same tower all day. Its score counts floors first, then rooms, then embers, plus 2,000 for relighting the Lantern.

**Results:** 1 star for any climb, 2 for reaching the Library, 3 for relighting the Lantern. Coins are 5, plus 2 per room, 8 per floor and 10 per boss, plus 25 for the Lantern (up to 90).

## Village unlocks

| Unlock | When |
| --- | --- |
| Paper lanterns along the high street, by the square | Reaching the Library for the first time |
| More lanterns, further along the high street | Reaching the Clock Loft for the first time |
| Mrs Teacup's tea stall on the square | Beating the first boss |
| Bramble's little forge beside the Crooked Tower | Beating both bosses |
| The Crooked Tower glows at night, with a turning lighthouse beam | Relighting the Great Lantern |

## Town Hall

- **Boards**: highest floor climbed, and **Today's Daily Tower**, which only counts today's scores, so the whole family races on the same tower.
- **Badge**: the weekly "Tower Climber" badge goes to the highest floor climbed.
- **Trophies**: Reached the Library; Calmed Big Mop; Relit the Great Lantern; Found 10 charms.

## Also fixed: the touch stick in Comet Couriers

The touch stick sometimes stopped answering, mostly in the rocket game:
- The round radar sat over the left thumb area on phones and swallowed touches. It now lets touches pass through to the stick, and is smaller on short screens.
- The stick could also get stuck ignoring touches if the lift of a finger was missed (for example when a card popped up mid-push). Now:
  - a new thumb always takes over;
  - the stick lets go when the browser takes the touch away, the window loses focus or the page is hidden.

## How it was checked

- 56 unit tests pass (`npm test`), 13 of them new for the tower:
  - the same seed gives the same floor;
  - 900 generated floors all have 6 to 9 rooms, matching doors and one treasure room, and following the gold arrows always reaches the stairs or the boss;
  - floors get harder higher up, and the Daily Tower seed stays the same all day;
  - 20 unique charms and the 1-of-3 offers;
  - the shop, hats, hearts, broken saves and the daily score;
  - the unlocks, boards (including the today-only board), trophies and the badge.
- Typecheck and build pass.
- A browser script (headless Chromium) checked:
  - Cellar Camp, Mrs Teacup's shop (buying), the Charm Book and Bramble;
  - a whole climb on the test autopilot: all 3 floors, charm picks, the stairs, Big Mop and into the Tick-Tock fight;
  - puffing out and floating home, with the results card;
  - both bosses, the roof and relighting the Great Lantern, with the win card;
  - the save, the scores and the town unlocks after each run. There were no page errors.
- The village was checked by day and at night with every tower unlock.
- A touch-screen browser (phone size) checked:
  - the stick walks Wick, and the Puff button clears a room;
  - the charm cards fit the screen;
  - in Comet Couriers, touches over the radar reach the stick, and a second thumb takes over when a lift is missed.

**Not checked by hand:** how it feels on a real touchscreen and at full frame rate. The test browser draws only a few frames a second.

## Screenshots

In `docs/screenshots/m5-*.png`.

# Milestone 11 – Bobbin and the Moonscale Door (World 1)

Built in December 2026. Bobbin is a side-scroller that looks like a pop-up
storybook: the level is painted card, and hills, trees and clouds sit on
layers further back that slide past as you run. In Brick Town it is the
**Dragon Gate**, over the river, where the "Farm" coming-soon sign used to be.

![The Dragon Gate in Brick Town](screenshots/m11-01-dragon-gate.png)

## The story

Countess Honkington, a grand and rather vain goose, has run off with the
Dragon Coins that open the Moonscale Door. Bobbin, a mouse with a thimble
helmet and a teal scarf, sets off after her with Wisp the firefly. Nobody is
hurt. Baddies are bonked dizzy or wander off, and the Countess simply flaps
away over Goose Gate at the end.

- The story is told on picture cards the first time you play, and each card is read aloud.
- Six **Story Pages** are hidden in the levels. Once found, they can be read again in the storybook on the map.

![Intro card](screenshots/m11-02-intro.png)

## The map and Mrs Thimbleby's shop

The map is an open book.

- The level spots fold up out of the page as they open.
- Bobbin walks along the dotted path.
  - With a finger: tap a spot.
  - With a keyboard: use the arrows, then Space to play.
- The right-hand page has the **Moonscale Door**, with a slot for each of the 15 Dragon Coins.
- The bridge to World 2 pops up once 6 coins are found. It says "World 2 soon!" for now.

![Storybook map](screenshots/m11-03-map.png)

**Buttons** collected in the levels are spent at **Mrs Thimbleby's shop** on
six outfits. Each outfit is a picture card, with Buttons as the price.

| Outfit | Buttons |
| --- | --- |
| Teal Scarf | free |
| Strawberry | 30 |
| Bumblebee | 50 |
| Acorn Cap | 70 |
| Night Sky | 90 |
| Rainbow | 120 |

![Mrs Thimbleby's shop](screenshots/m11-04-shop.png)

## Levels

| # | Level | Something new |
| --- | --- | --- |
| 1 | Hello, Meadow | run, jump, glide, the first Clue Stones |
| 2 | Windmill Hop | windmill sails to ride, Bumblebeetles, a secret rabbit burrow |
| 3 | Under the Hill | burrows and tunnels, the Bounce Bloom seed |
| 4 | Puddle Fields | Puffballs, Sleepy Snails to ride, the Counting Bridge |
| ★ | Buttercup Glade | hidden: found through the secret burrow in Windmill Hop |
| 5 | Goose Gate | the runaway hay cart finale |

- Each ordinary level has 3 **Dragon Coins** (15 in all) and at least 2 secrets.
- Every secret has at least one clue: a Clue Stone with a picture, something in the scenery, or Wisp glowing brighter nearby.

| | |
| --- | --- |
| ![Hello, Meadow](screenshots/m11-10-meadow.png) | ![Windmill Hop](screenshots/m11-11-windmill.png) |
| ![Under the Hill](screenshots/m11-12-under-the-hill.png) | ![Puddle Fields](screenshots/m11-13-puddle-fields.png) |
| ![Buttercup Glade](screenshots/m11-14-glade.png) | ![Goose Gate](screenshots/m11-15-goose-gate.png) |

### How Bobbin moves

- Run and jump. Hold Jump to jump higher.
- Hold Jump while falling to **glide** on the scarf.
- Push into a wall in the air to **scamper** up it.
- Land on a baddie to **Thimble Bonk** it. Bumblebeetles and goslings go dizzy, and Puffballs and Acorn Crows wander off. Thistlehogs are too prickly to bonk.
- **Power-ups**:
  - The Bounce Bloom seed is planted with Action and makes a big spring.
  - The Bubble Berry floats Bobbin up in a bubble.
  - The Dandelion Puff makes Bobbin fall very gently.
- **Hearts.** A bump costs one. With no hearts left, or after a fall or a splash in the pond, Bobbin tumbles back to the last cotton-reel checkpoint with full hearts. There are no lives to run out.
- **Doors.** Press Action next to a burrow or log door to go through it. The Action button changes its picture to a door or a seed when it can do something.

| Keyboard | Touch |
| --- | --- |
| Arrows or WASD to run | stick (or arrow pad) |
| Space to jump | big green Jump |
| E to act (doors, planting), Down for doors | small orange Action |
| Escape or P to pause | pause button |

![Gliding](screenshots/m11-16-glide.png)
![A secret found](screenshots/m11-17-secret.png)

### Difficulty profiles

Each difficulty has its own file in `src/games/bobbin/profiles/`.

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Hearts | 5 | 3 | 3 | 2 |
| Baddie speed | 0.75 | 1 | 1.15 | 1.3 |
| Helper ledges | yes | no | no | no |
| Clues | strong | gentle | gentle | gentle |
| Wisp's trail to the next Dragon Coin | yes | no | no | no |

`children.json` can soften a level for one child without changing it for anyone else.

## The Counting Bridge

Puddle Fields stops at a broken bridge, and Wisp asks for help.

- **Ezra** (Number Rocket stage 1 or 2), and anyone not linked to a homework child: tap each plank to count it aloud, then pick how many planks there are.
- **Ebony-Rose**, and Ezra once he is past stage 2: answers one question from their own homework track, chosen the same way the Homework Hub chooses.
  - The answer is recorded in their homework progress.
  - After two wrong tries, the hint shows and the right answer glows, so nobody gets stuck.

| | |
| --- | --- |
| ![Question bridge](screenshots/m11-20-bridge-question.png) | ![Count the planks, on a phone](screenshots/m11-21-bridge-count-phone.png) |

## Levels as data

- Levels are **Tiled maps** (`src/games/bobbin/levels/*.tmj`) with one tileset, `puddlewick.tsj`. They can be opened and edited in Tiled. Each map has these layers:
  - `tiles`
  - `helpers` (ledges shown on Easy only)
  - `objects` (start, bell, Buttons, coins, page, spools, secrets and their clues, baddies, platforms, items, doors, bridges, plant spots, scenery)
- `scripts/bobbin-levels.mjs` made the first versions. The `.tmj` files are now the source of truth.
- `src/games/bobbin/reach.ts` checks every level, and the tests run it on all six. It checks that:
  - every coin, Button, page, item and secret can be reached with the moves Bobbin really has;
  - every secret has a clue;
  - there are no traps you cannot get out of;
  - the bell can be reached;
  - checkpoints are no more than about 60 seconds of play apart.

## Rewards and Brick Town

- **Results.** Best time per level, Buttons, Dragon Coins (as stars) and Brick Town coins.
- **Leaderboards.**
  - Fastest time on each level.
  - Most Dragon Coins found.
  - Most secrets found.
- **Weekly badge.** "Secret Finder".
- **Weekly challenge.** Fastest Hello, Meadow.
- **Trophies.**
  - First Dragon Coin.
  - 5 secrets.
  - Found Buttercup Glade.
  - Rode the hay cart to Goose Gate.
- **Town unlocks.**
  - A **paper tree** grows by the Dragon Gate after the first level.
  - Countess Honkington's **goslings** paddle round the duck pond after the finale.

| | |
| --- | --- |
| ![Results](screenshots/m11-23-results.png) | ![Glade found](screenshots/m11-24-glade-found.png) |
| ![Map with the glade](screenshots/m11-25-map-glade.png) | ![Finale](screenshots/m11-26-finale.png) |
| ![Storybook](screenshots/m11-27-storybook.png) | ![Goslings on the pond](screenshots/m11-28-goslings.png) |

![On a phone](screenshots/m11-22-phone.png)

## Checked

- `npm run typecheck` and all unit tests pass. The new tests cover:
  - the level checks;
  - the cart finale;
  - tumbles and checkpoints;
  - bonks and hurts;
  - secrets and clues;
  - doors;
  - the bridge;
  - the Bounce Bloom;
  - difficulty profiles;
  - the Dragon Gate, its unlocks, boards and badge;
  - which levels open in which order.
- **Keyboard only** (laptop size):
  - intro, map, play 1-1, coin, bell, results, then back to the map;
  - the bridge question answered with Tab and Enter;
  - E at the secret burrow opens Buttercup Glade.
- **Touch only** (phone size):
  - intro, map, shop, then 1-1 with the stick and Jump;
  - the Counting Bridge by tapping;
  - the bell, results, then back to the map.
- Loading:
  - The game opens straight away from the Dragon Gate.
  - A level starts in about 2 s in the software-rendered test browser.
- No requests leave the home server, and there were no console errors.
- **Not done yet:**
  - The Storybook in the Town Hall. The pages are read from the map's storybook for now.
  - The pseudonymous play statistics on the home server.

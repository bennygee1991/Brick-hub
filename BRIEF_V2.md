# Brick Town, Phase 2 – Claude Code Build Brief

8 December 2026

## How to use this brief

This is the second brief for **Brick Town**. The first one (`BRIEF.md` and `HUB_BRIEF.md`, included in this pack) describes the 3D village and the five games: Bolt's Big Rescue, Tumbledown Tower, Comet Couriers, Turbo Town and Pebble Hollow. This brief adds:

1. **A home server back end**, so stats, wishes and weekly updates can live on the family server.
2. **Brick Town Station and the train** to Homework Hub (homework earns a ticket to play).
3. **Learning moments** woven into every game, at each child's level.
4. **Learning markers**: stats in every game, so levels can be tuned every week.
5. **The Wish Box**, where the children ask for new outfits, styles and levels, delivered as weekly drops.
6. **Code Lab** as a building in the village.
7. **A sixth game: Bobbin and the Moonscale Door**, a whimsical 2D side-scrolling platformer about a quest to find a dragon. Its full concept is in `games/06-bobbin-and-the-moonscale-door.md`.

`FAMILY_LINK.md` (in this pack, and identical in the Homework Hub pack) is the shared contract between the two apps: one address, child IDs, tickets, the questions API, the stats format and the weekly **Night Shift** job. Read it first.

Where this brief and the first brief disagree, this brief wins. Lines marked **(guess)** are assumptions the family can change.

**Start here:** Unzip this pack into the Brick Town repository (or an empty one) and say: "Read README.md, BRIEF.md, HUB_BRIEF.md, BRIEF_V2.md and FAMILY_LINK.md. Check what is already built, then tell me which milestone to do next and wait for my OK."

## 1. What changes from the first brief

| First brief said | Now |
| --- | --- |
| Static site, GitHub Pages or home server | **Home server only.** Static front end plus a small `bt-api` server (Node, Fastify, SQLite) in Docker, behind Caddy and `tailscale serve`, at `/bricktown/` and `/api/bt/` (`FAMILY_LINK.md` section 2) |
| Saves only in `localStorage` on the device | Saves stay local first (so it works offline), and sync to `bt-api` per profile. Two tablets now share one village per child. Old `bricktown_v1` saves still migrate. |
| Scores stay on the device | Scores sync, so the Town Hall boards cover the whole family across devices |
| Five games | Six games: add Bobbin and the Moonscale Door |
| Levels built in code | **Levels and tunable numbers are data files** wherever possible (section 5), so the weekly job can tweak them |
| "Train Station" was a coming soon teaser | Brick Town Station is real (section 2) |

The kid-safe rules, art direction, tech stack and performance targets in `BRIEF.md` all still apply. The `bt-api` server must not make any outside network calls; only Night Shift talks to the Anthropic API, once a week, and only with pseudonymous data.

## 2. Brick Town Station

The full rules for tickets are in `FAMILY_LINK.md` section 4. In the village:

- **The building:** a red-brick station by the river with a clock, a canopy, a ticket office and a little steam train. A railway line runs out of the village through a tunnel in the hills (the tunnel goes to Homework Hub).
- **Arriving by train** (`/bricktown/?arrive=train`): the train puffs out of the tunnel and stops, the doors open, and the child's avatar steps onto the platform. If the ticket rule is On, the ticket clock starts now.
- **Ticket clock:** a small station clock badge in the corner of the screen during games, that empties like a pie as time runs out. At 5 minutes left the conductor (Mr Barnaby Brock, a badger in a cap **(guess)**) waves from the station; at the end the current level, race or run finishes first, then the conductor calls "All aboard for Homework Hub!" and the avatar walks back.
- **No ticket:** game doors show a padlock with a ticket picture. Tapping one plays a short scene: the conductor holds up a ticket and points at the train. The village, Town Hall, Town Shop, Code Lab, Wish Box and station are always open.
- **Going to Homework Hub:** tap the train any time, confirm with a picture, ride through the tunnel, and arrive at `/homework/?arrive=train`.
- **Delivery Day:** the same train brings the weekly Wish Box drops (section 6).
- **Unlinked profiles** (parents, visitors) don't need tickets.
- **Grown-ups area:** ticket status per child, and *Grant a ticket* (calls hh-api).

## 3. Learning moments in every game

Brick Town fetches small question packs from Homework Hub for each linked child (`FAMILY_LINK.md` section 5) and weaves them into games as part of the world, not as a quiz screen. Answers are sent back to Homework Hub so they count toward mastery.

Rules for every game: at most one moment every 2 to 3 minutes of play, at most 3 per level or race; questions read aloud for Ezra; a wrong answer gets a hint and a second go; a second miss opens a slightly longer route or gives a smaller reward, and never blocks play. A grown-ups setting turns them Off, Light (default) or More.

| Game | Learning moments |
| --- | --- |
| Bolt's Big Rescue | **Gear Gates:** a gate with a gear puzzle (number bonds, or times tables for Ebony-Rose) that opens a shortcut. **Tinkerbot asks:** a rescued Tinkerbot asks "how many bolts are in my basket?" (counting, then grouping). |
| Tumbledown Tower | **Word Doors:** a door with a word missing letters (Ezra: a phonics word; Ebony-Rose: this week's school spellings from Homework Hub). **Mrs Teacup's shop:** pay with the right Embers (money and adding). |
| Comet Couriers | **House numbers:** deliver to "the house with 3 tens and 4 ones" (place value). **Fuel stop:** add or multiply to fill the tank. **Clock jobs:** "deliver before half past 3". |
| Turbo Town | **Pit stop speed run:** a 20-second number facts burst for a nitro boost. **Road signs:** sound out a sign to pick the right turn (phonics). **Deliveries:** to numbered addresses. |
| Pebble Hollow | **Snack sharing:** share 12 snacks between 3 Pebblings (division). **Idea Tree:** some research unlocks need a question answered. **Measuring:** how many blocks long is this tunnel? |
| Bobbin and the Moonscale Door | **Counting Bridges, Riddle Doors and Letter Lanterns** (see its concept file). |

Each learning moment records a `learning_answer` event and posts an attempt to Homework Hub.

## 4. Learning markers (stats)

Every game records the shared events in `FAMILY_LINK.md` section 7 (level start and end, pops, retries, stuck areas, checkpoints, hints and assist, secrets and clues, learning answers, quits, boss phases). Build this once in `core/telemetry.ts`:

```ts
telemetry.mark('pop', { x, y, z, cause: 'gloopy', checkpoint: 2 });
telemetry.mark('secret_found', { id: 'w1l2-burrow', clueSeenFirst: true });
```

- Levels and races carry an `id` and a `levelVersion` from their data file.
- `core/telemetry.ts` adds `pid`, app, game, session and time, queues events in IndexedDB, and sends them to `POST /api/bt/events` in batches when online.
- Position samples: record the player's position every 2 seconds into a small ring buffer, and attach the last 10 samples to `pop`, `stuck` and `quit_mid` events, so the heatmaps show how the child got there.
- `stuck` is detected by the game: no new furthest-point, checkpoint or collectible for 45 seconds.

**What each game must mark, as well as the shared events:**

| Game | Extra markers |
| --- | --- |
| Bolt's Big Rescue | Tinkerbots rescued, Golden Gear found, falls by ledge, boss hits per phase |
| Tumbledown Tower | Floor reached, room type where each run ended, charms picked and skipped, Daily Tower result |
| Comet Couriers | Job started and finished, time off the guide trail, landing attempts, Magpie chases won |
| Turbo Town | Lap times, off-track moments by corner, rewinds used, Cop Chase catches, position at each lap |
| Pebble Hollow | Goals reached and time taken, Pebbling moods over time, Gobblegrub visits, tools used |
| Bobbin | Dragon Coins and Story Pages, clues seen before secrets, glide use, hearts lost by spot |
| Code Lab building | Puzzle runs before success, blocks used against target |

**Grown-ups stats page** (in the grown-ups area): a card per game and level with a traffic light, a heatmap of pop spots drawn over a top-down or side view of the level, the "stuck" list, secrets found, and a "This week's update" card from Night Shift for approving changes. Also shows each child's ticket use.

## 5. Levels and numbers as data

Night Shift (and the parent, and Claude Code) should be able to tune a level by changing data, not code. For each game, these must live in data files with a schema (zod) and a `version` number:

| Game | Data files |
| --- | --- |
| Bolt's Big Rescue | Level layout (platform, baddie and collectible placement as glTF node names plus a JSON overrides file), checkpoint positions, baddie speeds, Pip hint timings |
| Tumbledown Tower | Room chunks, floor recipes (which chunks, how many rooms), baddie stats, charm list, boss patterns |
| Comet Couriers | Job list (from, to, time limit, cargo), ring-race courses, Magpie speeds |
| Turbo Town | Race tracks (checkpoint gates, rival skill), time trials, Cop Chase settings |
| Pebble Hollow | Goals, buildings, room templates, event chances (Gobblegrubs, rain) |
| Bobbin | Tiled `.tmj` levels and difficulty profiles (see its concept file) |
| Code Lab building | Puzzles (shared format from Homework Hub's Code Lab) |

- **Difficulty profiles:** each game has a per-child profile file (for example `profiles/ezra.json`: hearts, baddie speed multiplier, helper platforms on, rival skill), so a level can be made kinder for one child without changing it for the other.
- **Validators:** each game with data levels gets a validator that Night Shift runs before staging a change (reachability for platformers, every checkpoint gate in order for races, no impossible goals for Pebble Hollow).
- **Hot reload:** approved data changes load the next time a level starts, without a new deploy.

## 6. The Wish Box

A place where the children ask for new things, and new things arrive every week.

### The Wish Post building

A tiny round post office with a giant red post box outside and a weather vane shaped like an envelope. Inside: a counter, a sorting wall of pigeonholes, and Penny the post-pigeon **(guess)**.

### Making a wish

1. **Pick what kind of wish**, by picture: an outfit for my avatar, a hat, a car paint job, a ship paint job, a new look for Bolt, Wick or Bobbin, a pet that follows me, a decoration for the village, a new level for a game (pick the game's building), a new game idea, or "something else".
2. **Make it yours:** choose colours from a big palette, a pattern (stripes, spots, stars, checks, rainbow, sparkle), and stickers. For a level wish, pick pictures: "more secrets", "harder", "easier", "longer", "more baddies", "a snow level", "underwater", and so on.
3. **Say it in words (optional):**
   - **Type it:** a big friendly keyboard with picture-word suggestions (Ebony-Rose).
   - **Draw it:** a simple doodle pad with chunky brushes (Ezra).
   - **A grown-up types it:** behind the hold-for-3-seconds button, a parent can type the wish for them, or add notes to their wish.
4. **Post it:** the wish folds into an envelope with the child's avatar stamp, and Penny flies off with it. The child's "My wishes" wall shows every wish and its status: posted, being made, arrived, or "can't make this one".

Drawings and typed words never leave the home server. Wishes are shown to a parent first.

### The parent's wish queue

In the grown-ups area: every wish, with the drawing, words and picks. For each one, the parent can:

- **Send to the workshop:** the wish goes to the next Night Shift run. The parent can edit or rewrite the words first (and must, if it contains names or personal details; Night Shift also strips names from a block list).
- **Save for the code lane:** wishes too big for data (a new game, a new mechanic) go into `data/reports/wishes-for-claude-code.md` for the parent to hand to Claude Code.
- **Kindly say no:** pick a friendly reply card ("The Tinkerbots can't build a real pony, but how about a pony hat?"). Any other reply cards also have the Tinkerbots as the makers.

### Delivery Day

- **Saturday morning, 09:00 (guess)**, the delivery train arrives at Brick Town Station whistling, pulling a flatbed wagon with a **wooden crate** for each child, stamped with their avatar.
- A **Tinkerbot helper** (the little helper robots from Bolt's Big Rescue) wheels each crate onto the platform. When the child taps it, the lid pops off with a spring and a puff of sawdust, and each new item rises out on a little lift platform with sparkles. Wishes that came true get an "It came true!" stamp on the wish wall.
- Every child gets something each week where possible (1 to 3 items). A wish that isn't ready yet says "The Tinkerbots are still building it," with a picture of a Tinkerbot hammering away.
- A parent can also press *Deliver now*, which does the same crate reveal.

### How the drops are made (the parts library)

So that weekly drops are data, not code, cosmetics are built from a **parts library**:

- **Avatar outfits:** slots (hat, top, bottom, shoes, back, held item, pet) each with a few base models, plus colours, a pattern and an optional decal.
- **Vehicles and heroes:** paint (up to 3 colours), pattern, decals and accessories from a fixed list, for cars, ships, Bolt, Wick and Bobbin.
- **Village decorations:** base models with colours and patterns, placed with the existing shop system.
- **Decals** are small SVGs, generated or drawn. The server sanitises them: only `path`, `circle`, `ellipse`, `rect`, `polygon` and `g` with fill and stroke attributes; no text, links, scripts, images or external references; under 4 KB; then rasterised to a texture on the server.

Night Shift's `wish_drop` proposal is a list of items in this format:

```json
{
  "id": "hat-starry-wizard",
  "forChild": "child-7f3a",
  "wishId": "w_0192",
  "slot": "hat",
  "base": "hat_wizard",
  "colours": ["#4C5FD5", "#FFD23F"],
  "pattern": "stars",
  "decal": "<svg ...>",
  "name": "Starry Wizard Hat",
  "unlock": "wish"
}
```

Every item that comes from the Wish Box uses `"unlock": "wish"`.

New base models (a new kind of hat, a new pet animal) come from CC0 packs or are made in the code lane, then added to the library so later drops can use them. Aim to add 2 or 3 new base models a month so drops stay fresh.

**Level wishes** become `new_level` or `level_tweak` proposals for games with data levels (Bobbin, Code Lab puzzles, Turbo Town time trials, Tumbledown room chunks), or go to the code lane.

## 7. The Code Lab building

The shared Code Lab package from Homework Hub (`packages/codelab`, designed in the Homework Hub brief) shows up in the village as a building where coding makes things happen in the town.

- **The building:** a round lab with a glass dome, a satellite dish and Bleep (the Code Lab robot) waving in the window.
- **Train Track Builder:** program the town's little goods train to deliver parcels around the village, using arrow cards (Ezra) or blocks with loops and choices (Ebony-Rose). When it works, the real train in the village follows that route for the rest of the day.
- **Tinkerbot Jobs:** program a rescued Tinkerbot (from Bolt's Big Rescue) to do its job in town: paint a fence pattern with a repeat, plant a row of flowers, carry bricks. The finished job stays in the village.
- **Arcade cabinet:** Ebony-Rose's saved Code Lab games from Homework Hub can be played on an arcade cabinet in the lab, by anyone in the family, with a high-score board in the Town Hall.
- Puzzles use the same data format and solver as Homework Hub; progress is stored in Homework Hub so it counts in both apps.
- Code Lab is always open, ticket or not.

## 8. Game 6: Bobbin and the Moonscale Door

A whimsical 2D side-scrolling platformer. Bobbin, a tiny mouse in a thimble helmet with a teal scarf that works as a glider, collects Dragon Coins across the Kingdom of Puddlewick to open the Moonscale Door, the cave where Marmalade the dragon has disappeared. Every level has secrets, and every secret has clues. Read `games/06-bobbin-and-the-moonscale-door.md` for the full story, cast, worlds, secrets, levels and art direction.

v1 spec:

- **View:** side-on 2D gameplay in Three.js with a slightly perspective camera and layered "pop-up storybook" scenery (papercraft and felt), so it matches the collection while looking different from Bolt's 3D world. It loads in its own chunk like the other games.
- **Physics:** hand-written 2D platformer physics (not Rapier): coyote time, jump buffering, variable jump height, glide, wall scamper.
- **Levels:** Tiled `.tmj` files with a validator and per-child difficulty profiles.
- **v1 content:** storybook world map, Mrs Thimbleby's shop, World 1 Buttercup Meadows (4 levels, a Hidden Glade, the Goose Gate finale).
- **Assist mode (default on for the youngest):** 5 hearts, Wisp draws a trail to the next Dragon Coin, falls put Bobbin back on the last ledge, glide lasts longer.
- **Learning moments:** Counting Bridges, Riddle Doors and Letter Lanterns.
- **Markers:** everything in section 4, plus Dragon Coins, Story Pages, and clue-before-secret.

### Hub additions for game 6

- New building: **Dragon Gate**, a round stone door in the hillside with a sleeping stone dragon on top. It goes in place of one of the coming soon slots.
- Town unlocks: listed in the concept file (paper trees, the Storybook in the Town Hall, goslings at the duck pond, Crumpet the baby dragon at the end).
- Town Hall boards: Dragon Coins found, fastest time per level, secrets found, and the "Secret Finder" badge.

## 9. Village changes, all together

| New building | Where | Always open? |
| --- | --- | --- |
| Brick Town Station | By the river, at the end of the railway | Yes |
| Wish Post | On the high street, next to the Town Shop | Yes |
| Code Lab | Next to the Robot Workshop | Yes |
| Dragon Gate | In the hillside, behind the duck pond | Needs a ticket (if the rule is On) |

Also: a railway line round the edge of the village (the Code Lab goods train runs on it), and update the coming soon slots (the Train Station teaser is no longer needed).

## 10. Milestones

These slot into the milestone list in `BRIEF.md`. If Milestones 0 to 2 there aren't done yet, do them first, building the data-file approach (section 5) and `core/telemetry.ts` in from the start.

- **Milestone 2A, server and sync.** `bt-api` (Fastify and SQLite) in Docker, Caddy routes, save sync, linked profiles, `core/telemetry.ts`, events endpoint, nightly roll-up, grown-ups stats page with heatmaps for Bolt. Check: play a level offline, reconnect, and the heatmap shows the pops.
- **Milestone 2B, the station and the train.** Brick Town Station, ticket checks and clock, padlocks, the ride to and from Homework Hub (a placeholder page is fine if Homework Hub isn't ready). Check: inside the installed app on the family iPad.
- **Milestone 2C, learning moments.** Question packs from Homework Hub, the moment types for Bolt, and attempts sent back. Check: an answer in Bolt shows on the Homework Hub dashboard.
- **Milestone 2D, Bobbin and the Moonscale Door v1.** Everything in section 8 and its concept file. Check: a 5-year-old finishes 1-1 alone with assist on; every World 1 level passes the validator; each secret's clue is visible before the secret.
- **Milestone 2E, the Wish Box.** Wish Post building, wishing flow, parent queue, parts library, Delivery Day, the wish wall. Check: a wish made by tapping pictures arrives in a crate after a parent approves a (fake) Night Shift drop.
- **Milestone 2F, Code Lab building.** Train Track Builder, Tinkerbot Jobs, arcade cabinet. Check: a route programmed in the lab is the one the village train follows.
- **Milestone 2G, Night Shift for Brick Town.** Brick Town's part of the Night Shift job: report, level tweaks, new Bobbin levels, wish drops, validators, approval card. Check: `FAMILY_LINK.md` section 10.
- Then carry on with the remaining games from `BRIEF.md`, building each one with learning moments, markers and data levels from the start.

**Done means, for every new milestone:**

- [ ] Everything in the `BRIEF.md` "Done means" list still holds.
- [ ] Every level, race or run records the shared markers, and they show on the grown-ups stats page.
- [ ] Nothing a child typed, drew or said leaves the home server.
- [ ] Everything still works offline and syncs later.
- [ ] Bobbin looks like a pop-up storybook in screenshots, and nothing in it copies another game (check the "Keep it original" list in its concept file).

## Prompt to paste into Claude Code

```text
You are continuing "Brick Town", my kids' 3D games village.
Read README.md, BRIEF.md, HUB_BRIEF.md, BRIEF_V2.md, FAMILY_LINK.md and
games/06-bobbin-and-the-moonscale-door.md in full before writing code.
Where they disagree, BRIEF_V2.md wins.

Phase 2 adds: a small home server back end (stats, sync, wishes); Brick Town Station and
a train to my kids' Homework Hub app (homework earns a ticket to play); learning moments
in games using questions from Homework Hub; stats markers in every game for a weekly
Python "Night Shift" job that proposes level tweaks; a Wish Box where the kids ask for
outfits, styles and levels that arrive as weekly drops; a Code Lab building; and a new
2D platformer, "Bobbin and the Moonscale Door".

Hard rules: kid-safe, original (no other game's names, characters, items, music or
layouts), no outside network calls from the tablets or bt-api, nothing the kids type or
draw leaves the server, works offline, a parent approves every weekly change.

Check what is already built, then propose which milestone to do next with a short plan,
and wait for my OK. Mark guesses with TODO(guess). Stop at the end of each milestone
and show me screenshots.
```

## Questions for the family

- Do the kids like Bobbin (a mouse) as the hero, or would they rather pick their own? The concept file can change before Milestone 2D.
- Delivery Day on Saturday morning, or another day?
- Can grown-ups and visiting cousins play Brick Town without tickets? (Assumed yes.)
- Should learning moments be Light (default) or More?

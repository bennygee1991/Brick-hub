# Brick Town 2.0

A 3D games collection for the family, built as one website with Vite, TypeScript and Three.js.

## Running it

```sh
npm install
npm run dev        # local dev server
npm test           # unit tests (saves, coins, scores, town events, homework, tickets, server)
npm run build      # type-checks the app and server, then builds dist/
npm run server     # the family server: serves dist/ and syncs the tablets (Node.js 22.18+)
docker compose up -d --build   # the same, in Docker
```

The app opens on a front door (`/`) with two choices: Homework Hub (`/homework/`)
and Brick Town (`/bricktown/`). Homework earns a train ticket to Brick Town.

The build uses relative paths, so `dist/` can be copied into any folder on a web server.
It is an installable app (PWA) and works offline after the first visit.
Hosting on the home server, with Docker and Tailscale: see `docs/hosting.md`.

## Progress

- [x] **Milestone 0, foundations** – see `docs/milestone-0.md`
- [x] **Milestone 1, Bolt's Big Rescue v1** – see `docs/milestone-1.md`
- [x] **Milestone 2, Brick Town village** – see `docs/milestone-2.md`
- [x] **Milestone 3, Turbo Town v1** – see `docs/milestone-3.md`
- [x] **Milestone 4, Comet Couriers v1** – see `docs/milestone-4.md`
- [x] **Milestone 5, Tumbledown Tower v1** – see `docs/milestone-5.md`
- [x] **Milestone 6, Pebble Hollow v1** – see `docs/milestone-6.md`
- [x] **Milestone 7, polish** (Block Builder and Dream House re-skinned, Weekly Challenge, Town Book, music, accessibility and performance) – see `docs/milestone-7.md`
- [x] **Milestone 8, controls, difficulty and timers** (the same on-screen controls in every game, turn-sideways prompt, Easy/Normal/Hard/Expert per player, stopwatches, family times to beat, Bolt ghosts) – see `docs/milestone-8.md`
- [x] **Milestone 9, Homework Hub and the train** (front door, a 3D classroom for each child, adaptive maths, times tables, Year 3 maths, spellings, train tickets, the station, the family server and syncing) – see `docs/milestone-9.md`
- [x] **Milestone 10, Dragon's Secret** (a 2D platformer: 6 worlds of 3 levels, six Keepers and Dragon Coins, Dragon Scales, Star Shards and Clue Stones, lives per world, three endings, then every level again as Ember the dragon) – see `docs/milestone-10.md`
- [x] **Art pass** (brighter tone and sky, toy-like materials, livelier characters, more colourful settings in every game) – see `docs/art-pass.md`
- [x] **Milestone 11, Bobbin and the Moonscale Door** (a pop-up storybook side-scroller: World 1 with 4 levels, a hidden glade and the hay-cart finale, 15 Dragon Coins, 6 Story Pages, secrets with clues, Mrs Thimbleby's outfit shop, the Counting Bridge, Tiled levels checked by a validator, the Dragon Gate in Brick Town) – see `docs/milestone-11.md`
- [x] **Milestone 12, More to play in every game** (tap-away text boxes, Go and Brake pedals, how-to-play cards, a new Turbo garage and Snowy Peaks, Bolt World 2, Bobbin World 2 Whistlewood, Dragon bonus levels, the Tower Greenhouse, 6 more Comet jobs, 5 more Pebble Hollow goals, Block Builder challenges, 3 new Dream House rooms, and the no-Christmas change note) – see `docs/milestone-12.md`

## Code map

| Folder | What's in it |
| --- | --- |
| `src/launcher` | The front door: "Who's here?" and the two doors |
| `src/homework` | Homework Hub: classroom, question generators, adaptive rules, rounds, speech |
| `src/family` | Shared by all pages: children, settings, tickets, PIN, train ride, syncing and merge rules |
| `server` | The family server (Node.js, SQLite) and its Dockerfile |
| `src/town/unlocks.ts` | Everything that can appear in the village, and when |
| `src/hub` | The 3D village: buildings, signs, decorations, day and night (`village.ts`) |
| `src/town` | Village data: buildings, unlocks, the shop |
| `src/app` | Screens and cards: players, grown-ups, shop, Town Hall, coming soon, rest |
| `src/games` | One folder per game, each code-split. `platformer/` is Bolt's Big Rescue; `turbo/` is Turbo Town; `comet/` is Comet Couriers; `tower/` is Tumbledown Tower; `hollow/` is Pebble Hollow; `blocks/` is Block Builder; `dream/` is Dream House; `dragon/` is Dragon's Secret; `demo/` is the Milestone 0 test game |
| `src/core` | Saves, players, coins and scores, town events, Town Hall maths, music, `difficulty.ts` (Easy to Expert) and `timing.ts` (stopwatches, times to beat, ghosts) |
| `src/ui` | Buttons, drawn icons, animal faces, results card, on-screen controls, styles |
| `tests` | Vitest unit tests |

---

# The design pack

Everything Claude Code needs to start building the new Brick Town games for the kids.

1. Make an empty folder or GitHub repository and unzip this pack into it.
2. Open Claude Code in that folder.
3. Say: "Read README.md, BRIEF.md and HUB_BRIEF.md, then start Milestone 0. Stop and show me at the end of each milestone."

| File | What it is |
| --- | --- |
| `BRIEF.md` | The overall build brief: rules, tech stack, art style, game specs, milestones |
| `HUB_BRIEF.md` | The town home page: buildings, coming soon, the town growing as they play, Town Hall leaderboards |
| `games/*.md` | One concept file per game: story, characters, places, how it plays, art direction. Game 6 is `06-bobbin-and-the-moonscale-door.md` |
| `art/sketches/*.svg` | Simple character sketches showing shapes and colours (reference only, not final art) |
| `decks/*.html` | The concept slides as web pages, for grown-ups to look through |
| `BRIEF_V2.md` | Phase 2 brief (home server, the station and train to Homework Hub, learning moments, stats, Wish Box, Code Lab, game 6). Wins where it disagrees with the older files |
| `FAMILY_LINK.md` | The shared contract with Homework Hub: one address, tickets, questions, stats, the weekly Night Shift job |
| `docs/homework-hub/` | The Homework Hub briefs (Phase 1 and 2) |

Optional: if you have the old Brick Town and Stonehold HTML files, put them in a `reference/` folder so Claude Code can read the old game logic.

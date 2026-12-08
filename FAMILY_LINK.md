# Family Link – how Homework Hub and Brick Town work together

8 December 2026 · shared spec, included in both the Homework Hub and Brick Town packs

This file is the contract between the two apps. Both briefs point here, so build it the same way in both repositories. If the two apps end up in one repository (a monorepo is fine and probably simpler), put the shared code in `packages/`.

Lines marked **(guess)** are first-version assumptions the family can change.

## 1. The big picture

Two apps, one home server, one family.

- **Homework Hub** is where learning happens: daily quests, curriculum, Code Lab lessons. It is the master record of what each child knows.
- **Brick Town** is where play happens: the 3D village and its games. It also has a Code Lab building, a Wish Box and small learning moments inside games.
- **The train** joins them. Finishing homework earns a train ticket. The ticket takes the child to Brick Town. The Brick Town station takes them back to Homework Hub.
- **Stats** from both apps live on the home server. Every Sunday night a Python job ("Night Shift") reads them, asks Claude for suggestions, and stages level tweaks, new levels, new questions and Wish Box drops. A parent approves before anything goes live.

```
 tablet (installed app)                       home server (Docker, Tailscale HTTPS)
 ┌──────────────────────────┐                 ┌─────────────────────────────────────┐
 │ /homework/  Homework Hub │ ── sync ──────▶ │ hh-api   (Fastify + SQLite)          │
 │ /bricktown/ Brick Town   │ ── sync ──────▶ │ bt-api   (Fastify + SQLite)          │
 │     ▲ train ride ▼       │                 │ night-shift (Python, cron Sun 02:00) │
 └──────────────────────────┘                 │ caddy  (one origin, routes by path)  │
                                              └───────────────┬─────────────────────┘
                                                              │ only outside call:
                                                              ▼ Anthropic API (weekly)
```

## 2. One address, one installed app

Serve both apps from one origin so the train ride feels like one app, not a jump into a browser.

- One Caddy container behind `tailscale serve` HTTPS, at `https://<server>.<tailnet>.ts.net`.
- Routes: `/` family launcher, `/homework/` Homework Hub, `/bricktown/` Brick Town, `/api/hh/` Homework Hub server, `/api/bt/` Brick Town server.
- **One web app manifest with scope `/`** (the launcher's), so the tablet installs one icon ("Zielinski Learn & Play" **(guess)**) and moving between `/homework/` and `/bricktown/` stays inside the installed app. On iPad, leaving a PWA's scope opens a browser bar, which is why one scope matters. Each app keeps its own service worker cache under its own path.
- The launcher is a tiny page: "Who's here?" avatars, then two big doors (Homework Hub, Brick Town). Brick Town's door shows a padlock with a train ticket icon when the child has no ticket.
- Test this on the real family iPad early (Milestone 0). If the single-scope approach misbehaves on iPad Safari, fall back to two installed icons and a normal link, and say so.

## 3. Children and IDs

Homework Hub owns the list of children. Brick Town reads it.

- `GET /api/hh/family/children` returns `[{ key, displayName, avatar, yearGroup, pid }]`.
- `key` is a short internal key (`ebony`, `ezra`). `pid` is a random pseudonymous ID (`child-7f3a`) generated once and used for everything that leaves the server.
- Brick Town keeps its own player profiles (up to 6, so parents and visiting cousins can play). A profile can be **linked** to a child key in the Brick Town grown-ups area. Linked profiles use tickets, learning moments and Code Lab progress; unlinked profiles just play.
- Names, avatars, photos, voice recordings, drawings and anything a child typed **never** leave the home server.

## 4. The train and tickets

### Earning a ticket (Homework Hub)

Parent settings in Homework Hub, per child:

| Setting | Default (guess) |
| --- | --- |
| What earns a ticket | Finish today's daily quest (3 activities) |
| Ticket length | 30 minutes of Brick Town games |
| Bonus ticket | One extra ticket for a bonus round (2 more activities), max 1 a day |
| Weekend rule | Same as weekdays (can switch to "free play at weekends") |
| Ticket rule | **On**: games need a ticket. **Gentle**: games are always open, a ticket adds a gold carriage and double coins. **Off**: no tickets |

When a ticket is earned, Homework Hub shows the station: a little steam train ("The Brainwave Express" **(guess)**) pulls in, the child taps their ticket into the ticket machine, climbs aboard, and a 4 to 6 second ride plays (window view of fields, a tunnel, then Brick Town). Then the app navigates to `/bricktown/?arrive=train`.

### Using a ticket (Brick Town)

- The child arrives at **Brick Town Station**, a new building by the river. The avatar steps off the train.
- Brick Town asks `GET /api/bt/tickets/active?child=<key>` (which asks hh-api on the Docker network). An active ticket starts its timer on arrival, not when earned.
- A small station clock badge in the corner shows the time left, as a clock face that empties, not numbers, for Ezra.
- At 5 minutes left the conductor (a friendly badger in a cap **(guess)**) waves from the station. At 0 the current level, race or run is allowed to finish (never cut off mid-level), then the child is gently walked back to the station: "All aboard for Homework Hub!"
- **Always open without a ticket:** walking the village, the Town Hall, the Code Lab building, the Wish Box, the Town Shop, and the station itself. Games need a ticket when the rule is On.
- **Going back:** tapping the station any time asks "Go to Homework Hub?" with a picture, then plays the train ride the other way and navigates to `/homework/?arrive=train`.
- Grown-ups can grant a ticket from either app's grown-ups area (holiday, illness, treat).

### Ticket API (hh-api is the source of truth)

```
POST /api/hh/tickets/earn        { child, reason }            -> ticket
GET  /api/hh/tickets/active?child=ezra                        -> { id, minutes, startedAt|null, expiresAt|null } | null
POST /api/hh/tickets/:id/start                                -> starts the clock
POST /api/hh/tickets/:id/end     { reason: 'time'|'left' }
POST /api/hh/tickets/grant       { child, minutes }  (parent PIN)
```

Offline: if the server cannot be reached, the tablet uses the last ticket state it cached and reconciles later. A ticket never expires because the Wi-Fi dropped.

## 5. Learning moments inside Brick Town

Brick Town games ask the occasional question, pitched at each child's level, using Homework Hub's adaptive engine.

- `GET /api/hh/questions?child=ezra&count=20&tags=maths,phonics` returns a small pack of ready-made questions (same JSON content items and game types as Homework Hub: tap the answer, number pad, drag to build). Brick Town caches a pack per child and refills it on each visit.
- Each answer is posted back as an Attempt with `source: "bricktown"` and `context: { game, level }`, so it counts toward mastery and shows on the Homework Hub dashboard.
- Rules for games: at most one learning moment every 2 to 3 minutes of play; never more than 3 per level; a wrong answer gives a hint and a second go, and a second miss opens a slightly longer route instead of blocking the way. Ezra's questions are always spoken aloud.
- Each Brick Town brief lists where these moments go in each game.

## 6. Code Lab, shared

Code Lab is one shared package, `packages/codelab`, used by both apps.

- **Homework Hub** has the structured Code Lab track (lessons in order, with mastery like any other skill).
- **Brick Town** has the Code Lab building, where the same skills are used to play: program a Tinkerbot, lay track for the train, send Pebblings on jobs.
- Progress lives in hh-api as skills (`computing.*`), so a skill mastered in one app counts in the other.
- The full Code Lab design is in the Homework Hub brief, section "Code Lab".

## 7. Stats ("learning markers")

Every game and every learning activity records small events. They are stored on the home server, rolled up nightly, and read weekly.

### Event format (both apps)

```json
{
  "ts": "2026-12-08T17:42:10Z",
  "pid": "child-7f3a",
  "app": "bricktown",
  "game": "dragon",
  "level": "1-2",
  "levelVersion": 3,
  "session": "s_91c2",
  "event": "pop",
  "data": { "x": 412, "y": 96, "cause": "gap", "checkpoint": 1, "assist": true }
}
```

- `pid` not names. `levelVersion` lets the job compare a level before and after a tweak.
- Events queue in IndexedDB on the tablet and post in batches to `/api/bt/events` or `/api/hh/events` (`POST`, up to 200 events). Cap at 5,000 queued events per device; drop the oldest movement samples first, never learning answers.

### Event types

| Event | When | Key data |
| --- | --- | --- |
| `level_start` / `level_end` | Every level, race, run, puzzle | result (`done`, `quit`, `time_up`), duration, collectibles, stars |
| `pop` | Character is bonked, falls, runs out of hearts | position, cause, checkpoint |
| `retry` | Restart from a checkpoint or the level start | from where, how many times this session |
| `stuck` | No forward progress for 45 s in the same area | position, area id |
| `checkpoint` | Checkpoint reached | id, time since level start |
| `hint` / `assist_on` / `assist_off` | Help used or changed | which help |
| `secret_found` | Secret area, hidden collectible, story page | secret id, how found (clue seen first or not) |
| `clue_seen` | A clue came on screen or was tapped | clue id |
| `learning_answer` | Any learning moment or homework item | skill, item id, correct, ms, hints |
| `codelab_attempt` | Code Lab puzzle run | puzzle id, blocks used, runs before success, correct |
| `quit_mid` | Child leaves a level part way | position, time in level |
| `boss_phase` | Boss phase start or end | phase, pops in phase |
| `wish` | Wish Box entry made | wish id only (content stays in bt-api) |

### Nightly roll-up (server, 01:00)

Each server builds a `rollups` table per child, per game, per level and level version:

- plays, completions, completion rate, median and 90th-percentile time
- pops per attempt, top 5 pop spots (clustered into 32-unit cells) with causes
- retries before first completion, quits mid-level and where
- stuck areas, secrets found as a percentage, clues seen versus secrets found
- learning accuracy and speed by skill, Code Lab runs per puzzle

### Grown-ups stats page

Both apps get a stats page in the grown-ups area: one card per game and level with a traffic light (green: flowing, amber: getting hard, red: stuck or quitting), a heatmap of pop spots drawn over the level map, and a "Weekly report" button that writes the Markdown report described below.

## 8. Night Shift: the weekly tuning job

A small Python container that reads the stats, asks Claude for suggestions, checks them, and stages them for a parent to approve.

### Schedule

- Nightly at 01:00: roll-ups only, no outside calls.
- **Weekly, Sunday 02:00 (guess, set in `.env`):** the full review. Results are waiting in both grown-ups areas on Sunday morning. A parent approves, and approved items go live straight away (or at the next "Delivery Day", see the Brick Town brief).
- Run with cron inside the container, or a systemd timer on the host. Either way, a "Run now" button in the grown-ups area triggers it by hand.

### What it does

1. **Collect.** Read last week's roll-ups from both SQLite databases (read-only), the current level data files, the content packs, last week's approved changes and how they performed, and the Wish Box entries a parent has approved for sending.
2. **Write the weekly report.** `data/reports/2026-W50.md`: per child, what they played, where they flowed, where they got stuck, learning accuracy, Code Lab progress, wishes. This file is for people too: the parent can paste it into a Claude chat or hand it to Claude Code (see "Two lanes" below).
3. **Ask Claude.** One request per child per app, using the official `anthropic` Python SDK, model `claude-opus-5-5`, effort `high`, structured outputs (`output_config.format` with a JSON schema, or `client.messages.parse()` with a Pydantic model), and the server-side refusal fallback switched on (`fallbacks: "default"` with the `server-side-fallback-2026-07-01` beta). Not urgent, so use the Message Batches API for half price. Check `stop_reason` before reading the result.
4. **Get back proposals**, each one a data change, never code:
   - `level_tweak`: a JSON patch to a level data file (move a checkpoint, widen a gap's landing, add a helper platform, slow a moving platform, add or move a clue), with the reason and the stat that triggered it.
   - `new_level`: a complete level data file for a game that supports data levels (the 2D platformer, Code Lab puzzles, Turbo Town time trials, Tumbledown room chunks).
   - `content_pack`: new learning questions (as the Homework Hub brief describes).
   - `wish_drop`: new cosmetic items built from the parts library (see the Brick Town brief).
   - `note_for_parent`: two or three plain sentences.
5. **Check everything in code.** Validate against the schemas; run the level validator (every collectible and the exit reachable with the hero's real jump arc, no softlocks, checkpoints within 60 seconds of each other); recompute maths answers; reject links, names, off-topic text or anything outside the parts library.
6. **Stage.** Write passing proposals to `data/proposals/2026-W50/` and show them in the grown-ups "This week's update" card with a preview (before and after level thumbnails, the stats that triggered each change). Approve all, approve some, or reject.
7. **Measure.** Next week's report compares each tweaked level's stats before and after (that is what `levelVersion` is for), and Claude sees that in the next request.

### Tuning rules written into the prompt

- Aim for about 80% success on learning items and about 70 to 85% first-time completion on levels, with assist mode counted separately.
- Make one or two changes per level at most, and only where the stats show a clear problem (for example, more than 40% of pops in one spot, or 3 or more quits in the same area).
- Never make a level harder for a child who is struggling. For a child who is flying through (completion above 95%, no pops), suggest a harder bonus version or a new level rather than changing the one they like.
- Secrets that nobody finds after 5 plays get a stronger clue; secrets found 100% of the time on first play get a subtler one.
- Ezra and Ebony-Rose may need different settings for the same level: proposals can target one child's "difficulty profile" (extra helper platforms, slower baddies) instead of the shared level.

### Two lanes for changes

- **Data lane (automatic, weekly):** everything above. Data files only. A parent approves in the app.
- **Code lane (on request):** for bigger things (a new mechanic, a new building, a new game mode), the parent opens Claude Code in the repository and says: "Read `data/reports/<latest>.md` and the approved wishes, and propose this week's changes." Claude Code works in a branch and the parent tries it before merging. The report is written to make this easy.

### Privacy and cost

- Only `pid`, year group, game and level stats, learning item ids and results, and parent-approved wish text (with family names stripped by a block list) are sent. The exact request is saved to `data/night-shift/sent/` and viewable in the grown-ups area.
- The API key lives only in the server's `.env`. One setting turns Night Shift off; both apps work fine without it.
- Needs an Anthropic Console account (console.anthropic.com), which is separate from a Claude.ai subscription. To sign in on the server, run `ant auth login` once, or set `ANTHROPIC_API_KEY` in `.env`.
- Rough cost **(estimate)**: about 30,000 tokens in and 10,000 out per child per app per week. At Claude Opus 5.5 prices ($4 in, $20 out per million tokens) and the 50% batch discount, that is about 15 to 20 cents per child per app per week, so roughly £2 to £3 a month for both children and both apps.

## 9. Containers

```yaml
# docker-compose.yml (sketch)
services:
  caddy:        # one origin, routes by path, serves the launcher
  hh-api:       # Homework Hub server + static files, SQLite in ./data/hh
  bt-api:       # Brick Town server + static files, SQLite in ./data/bt
  night-shift:  # Python 3.12, anthropic SDK, cron; read-only mounts of both DBs, writes ./data/proposals and ./data/reports
```

All four fit easily on the Fujitsu Q520 (8 GB, 16 GB after the upgrade). Nightly backups copy `./data` to the 2 TB USB drive.

## 10. Done means

- [ ] Finishing a daily quest in Homework Hub shows the train, and the ride lands in Brick Town at the station with the ticket clock running, inside the same installed app on the family iPad.
- [ ] With no ticket and the rule On, game doors show the ticket padlock, and the station takes the child to Homework Hub.
- [ ] A learning moment answered in a Brick Town game appears on the Homework Hub dashboard as an attempt.
- [ ] Events recorded with the Wi-Fi off reach the server later, and the nightly roll-up shows them.
- [ ] Night Shift, run by hand with a fake API response, produces a report, stages proposals that pass validation, rejects one deliberately broken level, and applies only what a parent approved.
- [ ] A test fails if any request leaves the server other than the weekly Anthropic API call, or if a name from the family block list appears in a saved request.

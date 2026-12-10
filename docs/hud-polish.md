# HUD polish: every game and the Hub areas

Part of step 8c, done first (10 Dec). Applies the HUD and controls standard in
[MASTER-PLAN.md](MASTER-PLAN.md) to all ten games and the Homework Hub areas.

## Shared changes (every game)

- **One pause button.** The round home button and the separate "?" button in every
  game are replaced by one pause button, in the same place the home button was.
  Escape and P open the same card. The card (`src/ui/pauseMenu.ts`) has:
  - Play on (big, green, focused first);
  - the game's own extras where they make sense: Start again and Map in a Dragon's
    Secret or Bobbin level, Start again and Workshop in a Bolt level, The junction
    while driving in Clickety Junction;
  - How to play (only for games that have the cards);
  - Sound on or off, Music on or off;
  - Back to Brick Town.
  Tapping outside the card, Escape or P plays on.
- **Pausing really stops the game.** `gamePause` in `core/engine.ts` stops every
  stage's frame updates (the picture still draws slowly). Dragon's Secret runs its own
  loop and checks the same flag. Level timers stop too.
- **How-to-play cards** still show by themselves the first time, then only from the
  pause card. While they are up the game is paused, so Bolt's level timer no longer
  runs behind them.
- Escape and P used to leave some games straight away (Turbo, Comet, Tower, Blocks,
  Hollow, Dragon and Bobbin maps, Dream). They now open the pause card instead.
- **Buttons** in games are at least 64 px, with a press effect (none with reduced motion).
- **Status chips** in games are smaller (46 px, 40 px on phones), so more of the game shows.
- **The ticket** is a small chip inside games. It moves to the bottom in Block Builder
  (the block tray is at the top) and to the right on the Clickety Junction hub (over the
  title before). It goes back to full size when time is nearly up.

## Per game

| Game | Changes |
| --- | --- |
| Turbo Town | Nitro meter is on the Nitro button (a small chip only when playing with keys); smaller map (140 px, 92 px on phones); cast messages are a small card at the top |
| Tumbledown Tower | Wick's friends' messages are a small card at the top, not over the stick; smaller map (128 px, 88 px on phones) |
| Comet Couriers | The mission bubble is the same small top card; the mode card fits a phone; smaller radar on phones |
| Pebble Hollow | Tools 64 px with 14 px words on phones; smaller goal card; only the next locked room shows |
| Block Builder | Ticket moved off the block tray |
| Clickety Junction | Smaller job card, speed dial, Toot, strip and cab buttons on phones; pause button replaces Back |
| Bolt, Bobbin, Dragon, Dream | Shared pause card, smaller chips |

Not done here (left for each game's own step): Clickety points arrows only near
junctions, and a map you can hide in Tumbledown Tower.

## Hub areas

- Classroom on phones: the table shortcuts sit in three columns, so the train button is
  no longer cut off the bottom.
- Word Workshop: the station notes were 12 px on phones; now 13.5 px.
- Word Detectives and the Learning Arcade on the smallest phone (667 x 375): the casebook
  button and the second row of cabinets were cut off; the case and casebook now sit side by
  side and all cabinets fit in one row.
- Other Hub buttons are 56 px or more (the standard for non-game targets).

## Tested

Headless Chromium (Playwright) on this computer, with touch at 844 x 390 and 667 x 375, and
tablet size 1180 x 820 for the Hub. Not tested on real phones or tablets.

**Games, played into each game by script** (Ebony-Rose, ticket granted), at both phone sizes:

| Check | Before | After |
| --- | --- | --- |
| A pause button in the game | Dragon and Bobbin levels only | All 10 games |
| Pause card opens with Escape and closes again | n/a | 10 of 10 |
| Pause card opens by tapping the button and Play on closes it | n/a | 10 of 10 (Turbo and Block Builder checked separately: the audit script's first tap missed on the larger run) |
| Buttons under 64 px during play, 844 x 390 | 2 to 14 per game (Hollow 14) | 0 in 8 games; Dream room tabs 64 x 64 now; Comet's paint tabs in its hangar card are 60 px |
| Pause card buttons under 64 px, or cut off | n/a | none at either size |
| HUD share of the screen in play, 844 x 390 (Turbo / Tower / Hollow / Blocks) | 24% / 27% / 34% / 19% | 25% / 17% / 36% / 18% (Turbo lost the nitro pill but its message card was showing) |
| Text under 13 px (Hollow tool words) | 8 | 0 |
| Console errors | 0 | 0 |

Checked by eye in the screenshots: the ticket no longer covers the Block Builder tray,
the Clickety title, Clickety's job card or Dream House's room tabs; Tower and Turbo
messages are a small card at the top, clear of the player and the stick.

**Hub areas** (launcher, both classrooms, every table for both children, Brick Town, Bible
Quest) at all three sizes: no button under 56 px that a finger can reach (the audit now
leaves out buttons hidden under an open card); nothing cut off except items inside lists
that scroll (Discovery cases, the Word Workshop sound strip).

Unit tests: 36 files, 616 tests pass, including `tests/hudPause.test.ts` (the pause card:
stops and restarts the game, extras, how to play, sound and music, Escape and P).

Screenshots: `docs/screenshots/hud-01` to `hud-10` (before and after pairs on the phone).
The pause-card pictures were taken before the Music button was added.

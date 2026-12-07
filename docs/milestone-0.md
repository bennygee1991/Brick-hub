# Milestone 0 – foundations

Built on 7 December 2026.

## What's in it

| Brief item | Where | Status |
| --- | --- | --- |
| Vite + TypeScript + Three.js project | `package.json`, `vite.config.ts` | Done |
| Input: touch, keyboard, gamepad | `src/core/input.ts`, `src/ui/touchControls.ts` | Done. Thumb stick appears where the thumb lands; A/B buttons are 76–96 px. Keys: arrows/WASD, Space/J = A, K/Shift/X = B, Esc/P = pause. Standard gamepad mapping. On-screen controls hide when a keyboard or pad is used. |
| Audio | `src/core/audio.ts` | Done. Howler for music and recorded sounds; a small built-in synth gives taps, coins, pops and cheers until CC0 sound packs are added. Unlocks on first tap (iPad). Mute is saved. |
| Saves with migration from `bricktown_v1` | `src/core/save.ts` | Done. New key `bricktown_v2`. The old save is read once, players/coins/shop items/scores/car setup carried over, and the old key is never changed or deleted. A broken save is set aside rather than locking the kids out. |
| Profiles | `src/core/profiles.ts`, `src/app/profiles.ts` | Done. Up to 6 players, 12 animals (fox, panda, lion, frog, tiger, rabbit, koala, unicorn, octopus, dragon, robot, penguin) with 12 paints. Old emoji avatars map to the nearest animal. |
| Coins and scores | `src/core/rewards.ts` | Done. `addScore` records game, board, value, lower-is-better, assist and date, and reports personal bests. |
| `core/town.ts` events | `src/core/town.ts`, `src/town/unlocks.ts` | Done. `town.report(...)`, per-player counters, unlock rules for every game from HUB_BRIEF.md, pending → sparkle reveal → revealed. |
| Results screen | `src/ui/results.ts` | Done. Stars, coins counting up, "New best!", "New in town", Again / Home. |
| PWA install | `public/manifest.webmanifest`, generated `sw.js` | Done. Offline cache of the whole build, home-screen icons. |
| Grown-ups | `src/app/grownups.ts` | Hold-for-3-seconds lock, play report with Copy, sound, Fancy/Fast graphics, edit/remove players. Daily time limit comes with Milestone 2. |

To prove the whole path works, there is a small test town square (walk your animal around) and a
40-second test game, **Coin Garden**, which uses input, sound, coins, a score board, a town event
and the results card. Both get replaced by the real village and games.

## Check: an old save's players and coins appear

Covered by `tests/save.test.ts` and checked in a browser: an old save with Mia (unicorn emoji,
340 coins), Leo (dinosaur emoji, 125) and Ava (panda emoji, 80) loaded as a unicorn, a dragon and a
panda with the same coins, and the mute setting carried over.

**Needs the real file:** the old prototype's exact save format wasn't in the pack, so the migration
reads the common shapes defensively. Put the old Brick Town HTML in `reference/` (or export
`localStorage.bricktown_v1` from the tablet) and the migration can be checked against the real thing.

## Not done yet / notes

- Art is built in code from rounded shapes; no CC0 model packs have been added yet (`CREDITS.md`).
- Performance has only been checked in a headless browser, not on the family iPad.

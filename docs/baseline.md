# Baseline before the big build

Taken on 21 December 2026 from a clean checkout of commit `00d8f37`, in the cloud workspace (Linux, 4 cores, Node 22.23.5).

| Check | Result |
| --- | --- |
| `npm ci` | 107 packages, 5 s. npm reports 1 high severity warning (see below) |
| `npm run typecheck` | passes, 5 s |
| `npm test` | 57 files, 776 tests, all pass, 36 s. None failed before we started |
| `npm run build` | passes, 2.9 s in all |
| `dist/` | 13 MB in 107 files: 9.1 MB in `assets`, 3.6 MB in `models` |
| `npm run models -- hub bench --render` | Blender 5.3.1 (the `bpy` module), 39 s, 476 triangles, 21 KB. The `.glb` came out the same as the one in the repo |

## Before pictures

`docs/screenshots/before/` has 42 pictures at 1180 x 820: the ten games, the town, the classroom and its eight areas as both children, plus the launcher and Bible Quest.

- They were taken by a script with two made-up new players, Ezra on Easy and Ebony-Rose on Normal. No real saves were used.
- The script opened each place, went past the how-to-play cards, and pressed a move key for about 3 seconds in the games. This is a short look, not the full minute of play the plan suggests.
- No page errors were seen in any of the 42.
- The pictures come from a software-drawn browser, so they say nothing about speed on a real tablet.

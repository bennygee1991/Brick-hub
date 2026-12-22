# Phone performance: Brick Town and Homework Hub

Phones were running hot. Comet Couriers and Turbo Town were slimmed down first
(see their plans). This is the same work for everything else in the app.

## What changed

- **Merging for every 3D scene, by itself.** The engine (`src/core/engine.ts`)
  now runs the scenery merger from `src/core/bake.ts` on every scene. It waits
  until things settle, then joins everything that sits still into a few big
  pieces. It merges again when a new level or area is built (a dozen or more new
  pieces), but small effects coming and going (sparkles, coins) don't restart
  it. Comet and Turbo still do their own merging (`bake: false`).
- **Different colours can be merged.** Plain painted pieces with the same
  finish are joined even when their colours differ: each piece's colour is
  painted onto its corners. Pieces with pictures, or that you can see through,
  are left alone.
- **Safety net.** If a game later moves, hides, shows or recolours a merged
  piece (a highlight, opening a door, a growing plant), its merged patch is
  undone at once, so it looks and behaves as before.
- **Taps still work.** Merged copies ignore taps. The originals underneath
  still answer them, labels and all (`pickRay()`). This was checked with real
  taps on the classroom tables, village buildings and garden beds, with and
  without merging (`?test&nobake` turns merging off to compare).
- **Homework activities.** While an activity covers the classroom (every
  activity covers the whole screen), the classroom behind is not drawn at all
  (`StageOptions.hidden`). Before, it was still redrawn 12 times a second.
- **Battery saver caps Bolt, Tower and Bobbin at 30 fps**, like Comet and Turbo.
- **Blocks:** the cubes use one step of corner rounding instead of two. It looks
  the same at the size they're seen, with about a third of the triangles.

## Measured

Measured in a phone-size browser window (844 × 390, touch, Battery saver), not on
a real phone. Draw calls are how many separate drawing jobs the graphics chip
gets each frame; fewer means cooler.

| Scene | Draw calls before | after | Triangles before | after |
|---|---|---|---|---|
| Brick Town village | 622 | 356 | 680,902 | 666,320 |
| Bolt (Robot Works) | 498 | 191 | 200,616 | 41,886 |
| Tower | 248 | 113 | 58,000 | 16,816 |
| Hollow | 205 | 102 | 168,152 | 145,392 |
| Blocks | 176 | 82 | 773,156 | 281,120 |
| Dream room | 16 | 14 | 5,208 | 1,272 |
| Bobbin | 201 | 80 | 125,226 | 125,034 |
| Clickety Junction (driving) | 251 | 116 | 230,210 | 226,058 |
| Classroom (Year R) | 134 | 56 | 31,100 | 7,836 |
| Classroom (Year 3) | 262 | 55 | 97,120 | 16,708 |
| French Town | 265 | 122 | 154,328 | 100,764 |
| My Garden | 327 | 107 | 147,920 | 96,260 |

Frame cap in Battery saver: Bolt, Tower and Bobbin go from 60 to 30 fps; the
rest were already 30.

Main thread busy, measured over 5 seconds with a homework activity open
(software graphics in the test browser): 65–71% before, 1–7% after, for all
seven activities for both children.

Comet also gains from the colour merging: Sparkle System 236 → 222 draw calls,
Neon Nova 181 → 170.

Triangle counts move a little between runs because shadows are redrawn on
alternate frames in Battery saver.

## Smoke test numbers

`npm run smoke` opens everything at both sizes and prints these beside the new ones, with a
warning if a game is more than 10% heavier. They are for the first screen after pressing its
main button, so they differ from the table above. After a change that is meant to be heavier:
`npm run smoke -- --record`. Add `?perf` to any address to see the numbers live.

<!-- smoke -->
| Smoke test | Draw calls | Triangles |
|---|---|---|
| town tablet | 868 | 712,986 |
| town phone | 994 | 746,122 |
| bolt tablet | 104 | 121,555 |
| bolt phone | 103 | 121,475 |
| turbo tablet | 716 | 698,676 |
| turbo phone | 730 | 712,854 |
| tower tablet | 119 | 17,148 |
| tower phone | 115 | 17,004 |
| hollow tablet | 108 | 147,744 |
| hollow phone | 108 | 147,744 |
| comet tablet | 234 | 111,772 |
| comet phone | 270 | 117,588 |
| clickety tablet | 109 | 211,608 |
| clickety phone | 119 | 226,178 |
| blocks tablet | 50 | 281,848 |
| blocks phone | 50 | 281,896 |
| dream tablet | 31 | 12,744 |
| dream phone | 31 | 2,088 |
| bobbin tablet | 66 | 124,054 |
| bobbin phone | 72 | 125,526 |
| french tablet | 104 | 95,800 |
| french phone | 265 | 154,328 |
<!-- /smoke -->

## Not changed

- Dragon Mountain is drawn in 2D and was not part of this.
- The village still has about 60 see-through pieces and 40 glowing signs, which
  can't be merged, and many animated decorations (cars, ships, people).

# Clickety Junction: the valley in Blender

Change 35 of the design pack. The trains are described in `clickety-junction-v2.md`.

## What was made

Scripts in `art/blender/clickety-valley/`, a set of its own so the Engine Shed opens without waiting for it (it loads while the child is choosing). Everything is four times its size in the game.

- `buildings.py`: main station, signal box, engine shed, footbridge, barn, windmill, cottage, mill, branch station, market, quarry crane, turntable.
- `line.py`: a length of track, buffer stop, signal, platform, picture sign, level crossing, tunnel mouth.
- `goals.py`: the four things the village builds. Their pieces spring up one by one.
- `nature.py`: trees, sheep, cows, flowers, rocks, the table's edge, the playroom floor and four giant playroom things.

## How it is put on the table

- `scenes/sceneryArt.ts` pours everything that stands still into one mesh for each kind of paint in each patch of the valley (11 cells). Patches further off use simpler shapes.
- Trees, sleepers, sheep, flowers and hedges are repeated shapes, in patches of 18 cells.
- The game still shapes the ballast, rails, ground, water and tunnel hills, because they follow the line and the map. There are no separate curve or points models.
- If the files haven't arrived the valley is built in code, then made again with the toys when they come. `?nomodels` shows the code-made one.
- The station and engine shed now face the line. Signals have an arm as well as lights: across for stop, up for go.
- Trees throw no shadow. The felt is darker under each one instead.
- Shadows are drawn only round the child's train, 24 cells across (the whole table in the sky view).

## Numbers

At the Junction on the first job, phone size (844x390), all trains and shadows included. Measured in a browser on a computer, not on a phone.

| | Draw calls | Triangles |
|---|---|---|
| Before | 105 | 241,598 |
| After | 149 | 238,472 |
| After, code-made valley | 90 | 193,916 |

The limits in the pack are 150 and 250,000. Draw calls are at the limit, so anything new at the Junction must be repeated shapes or poured in.

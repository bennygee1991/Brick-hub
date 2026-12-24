# Dream House: how hard it works

Measured in a browser on the build machine at 844 × 390, set up as a phone with battery saver on. This is not a real tablet. Add `?perf` to the address to see the numbers live.

| View | Limit | Before (24 Dec) | One merged room |
| --- | --- | --- | --- |
| Empty room, draw calls / triangles | | 59 / 10.7k | 40 / 6.8k |
| 30 pieces, walking | 120 / 200k | 160 / 81.9k | 50 / 42.5k |
| 30 pieces, something being played with | 120 / 200k | 160 / 81.9k | 56 / 43.9k |
| 30 pieces, decorating | 80 / 120k | 304 / 81.9k | 57 / 45.3k |
| Merging a 30-piece room | 10 ms | | 8 ms (19 ms slowed down 4 times) |
| Frames a second with nothing happening | 2 | 15 | 12, then 2 after 12 seconds |

## How

- `src/games/dream/bake.ts` merges everything that is standing still, one mesh for each kind of surface. A piece that is about to move is lifted out of it, and the room is merged again 0.6 seconds after things settle.
- In battery saver the sun throws no shadows. Each thing on the floor gets a soft round one instead, all in one draw.
- `stage.idle(fps)` in `src/core/engine.ts` slows the drawing when nothing is happening. Any touch or key wakes it.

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

With the walk-through house, every one of its six rooms filled with 30 pieces (180 in all, far more than either child has):

| View | Limit | Now |
| --- | --- | --- |
| Whole house, draw calls | 150 | 152 |
| Walking in the hall, draw calls / triangles | 120 / 200k | 88 / 139k |
| Walking in the living room | 120 / 200k | 106 / 133k |
| Walking in the garden | 120 / 200k | 73 / 101k |
| Walking on the top floor | 120 / 200k | 107 / 91k |

With a visitor, Pom-Pom and a pet there as well: hall 107, living room 118, garden 86, top floor 121 (one over), whole house 179.

The whole-house view is two over with every room full. The pieces have no far-away versions yet (`lod1`), which would bring its 280k triangles down.

## How

- The space your animal is in is always at the centre, and the house moves round it (`house3d.ts`, `centre`). So a room's furniture, walking and playing work in the same numbers as they always have, and saves did not change.
- Only that space has its separate pieces out. The other rooms are merged. Floors above lift away, and furniture on the floors below isn't drawn while walking.
- `src/games/dream/bake.ts` merges everything that is standing still, one mesh for each kind of surface. A piece that is about to move is lifted out of it, and the room is merged again 0.6 seconds after things settle.
- In battery saver the sun throws no shadows. Each thing on the floor gets a soft round one instead, all in one draw.
- `stage.idle(fps)` in `src/core/engine.ts` slows the drawing when nothing is happening. Any touch or key wakes it.

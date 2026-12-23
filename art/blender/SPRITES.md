# Sprites from the Blender toys

2D games and the Homework Hub use pictures of the same toys the 3D games use. A script poses
a `toybrick` model, takes its pictures, and `npm run sprites` packs them.

```
npm run sprites -- dragon                    # every sprite script of an area
npm run sprites -- dragon --only test_cube   # one script
npm run sprites -- shared --sheet            # also art/blender/.renders/shared/_sprites.png
```

Each group in `art/blender/<area>/sprites/<script>.py` becomes three files in
`public/assets/sprites/<area>/`: `<group>@2x.webp`, `<group>@1x.webp` (half size) and
`<group>.json`. Areas are the game ids, `homework`, one per learning area, and `shared`.
Shared groups are fetched when the app installs; the rest the first time they are needed.

## A sprite script

Copy `art/blender/dragon/sprites/test_cube.py`. The parts:

- `sr.group('heroes', light='daytime')` starts a group. Lights: daytime, golden, cosy,
  underground, night, torch, space. Never make up another.
- `m = sr.model('wren', build)` builds the model. To use a model that is also a 3D toy, so it is
  made once: `sr.load('../coin.py').build` (its own script ends with
  `if __name__ == '__main__': tb.run(...)`).
- `sr.setup_sprite_scene(frame_px, tiles_w, tiles_h, angle=, outline=, origin=)`
  - A unit is a game tile: 128 px at @2x, or give the width of the frame in `frame_px`.
  - `angle`: `side`, `front`, `front_high`, `table`, `three_quarter` or `top`. For a side-on game, model the
    character facing right (+x). The game flips it to face left.
  - `outline=False` leaves out the soft ink line (3 px, 60%). It is drawn round the finished
    picture, not as a shell round the model, so it is the same width everywhere.
    `outline='cream'` gives a solid 2 px edge instead, like a cut-out card.
  - `origin` is where the model's (0, 0, 0) is in the frame. It becomes the pivot: the feet
    of a character `(0.5, 0.1)`, the middle of a coin `(0.5, 0.5)`.
- `sr.render_still(m, 'still')` makes the frame `wren_still`.
- `sr.render_actions(m, {...})` makes `wren_run_00`, `wren_run_01`... Either pose it with a
  function, `sr.pose(8, lambda m, i, n: sr.turn(m, 'arm', (0, 0, i / n)), fps=12, loop=True)`
  with `sr.turn`, `sr.move`, `sr.scale` and `sr.show`; or play one of the model's own actions,
  `(first, last, step)`.
- `sr.finish()`.

No shadows on the ground: the game draws one soft oval under each character.
A warning that a sprite touches the edge of its frame means it is being cut off: make the
frame bigger.

## In the game

`src/core/sprites.ts` is the only loader. The list is
`{ frames: { name: { x, y, w, h, ox, oy } }, anims: { name: { frames, fps, loop } } }`, in @2x
pixels, with the pivot measured from the frame's own corner.

```ts
const atlas = await loadAtlas('dragon', 'heroes');            // null: draw the old way
if (atlas) drawSprite(c, atlas, 'wren_run', t, x, y, tilePx, facingLeft);
card.append(spriteEl('shared', 'coin', 'coin_spin', { size: 64, fallback: icon('coin') }));
```

`spriteEl` rests when it is off the screen, holds still in calm mode and shows its fallback
SVG if the picture is missing.

**Something laid on top.** `sr.points(m, {'face': ('head', (x, y, z))})` writes down where that place is in every
picture after it, as `at` in the frame's list, so the game can lay a face or a hat there while the model moves.

**Portraits.** `sr.group(name, light='portrait', cropped=True)` with `angle='portrait'` makes head-and-shoulders
pictures that may run off their frame, and `sr.render_moment(m, 'talk', 10, 'talk')` takes one frame of a model's own
movement. See `turbo/sprites/portraits.py`.

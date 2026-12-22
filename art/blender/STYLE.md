# Brick Town model style guide

Every model in the game is built by a Python script in `art/blender/<area>/<name>.py`
using the shared library `art/blender/lib/toybrick.py`. The library holds the palette,
the sizes and the materials below, so every area matches. Change them there, not in a
model script.

## The look: "realistic toy"

- Friendly painted-plastic toys on a table top, not a photoreal city.
- Every edge is bevelled. Nothing is a sharp-cornered box.
- Real toy-brick studs on ledges, flat roofs, chimney tops and platforms (not on every
  surface: they are for the places a child would expect to clip a brick on).
- Windows have frames, sills and glass. Doors have panels, a knob and a step.
- Roofs have tile rows, ridge caps and eaves. Walls have a brick course texture.
- Small props make places feel lived in: bins, lamps, planters, benches, signs, crates.
- Soft ambient occlusion is baked into the vertex colours, so corners and contact points
  are gently darker. There are no painted-on shadows.
- Warm, saturated, colourful. No grey concrete.
- Original designs only. No real toy-brand logos, names or copied sets. Studs are plain
  (no lettering on them). Trains never have faces.

## Units and axes

- 1 unit = 1 metre-ish in game. A building is about 4 to 9 units wide.
- Scripts are written in **game axes**: x across, **y up**, **z towards the camera**.
  The front (door side) of a building faces **+z**. The library turns this into Blender's
  z-up axes and the glTF exporter turns it back, so numbers can be copied from game code.
- The model's origin is the centre of its footprint at ground level.

## Sizes

| Thing | Size |
| --- | --- |
| Stud pitch | 0.40 |
| Stud diameter / height | 0.24 / 0.08 |
| Big bevel (parts over 1 unit) | 0.06, 2 segments |
| Small bevel (parts under 1 unit) | 0.025, 1 to 2 segments |
| Toy brick course (texture) | 0.80 x 0.32 |
| Roof tile row | 0.30 |
| Window frame / sill | 0.09 / 0.12 deep |
| Door step | 0.12 high |

## Palette (sRGB hex)

The names are the ones scripts use (`P['red']`). They are the app's one palette: the same
36 names and values as `src/core/palette.ts` and `src/ui/styles.css`, and a test keeps them
the same. Never type a hex in a model script.

| Name | Hex | Used for |
| --- | --- | --- |
| cream | #FFF8EC | walls, trims |
| ivory | #FFF4DC | grand walls (town hall) |
| white | #FFFFFF | frames, columns |
| brick | #D9774B | brick walls |
| brick_dark | #B5523B | engine shed, chimneys |
| terracotta | #C2410C | town hall roof |
| red | #E5484D | Turbo, canopies |
| pink | #F2729B | shop |
| orange | #F5A524 | cranes, gears |
| yellow | #FFD84D | knobs, rims, coins |
| green | #7BC74D | doors, leaves |
| leaf | #5DB143 | bushes |
| grass | #86CC63 | hills on buildings |
| teal | #2EC4B6 | Dragon Gate |
| sky | #7DD3FC | ice, glass tints |
| blue | #3BA7E8 | Robot Workshop, doors |
| lilac | #C9A7FF | Launch Pad depot |
| purple | #8B5CF6 | rockets, tower |
| plum | #5B3FA8 | tower roof, frames |
| navy | #2F3B52 | slate roofs, lamp posts |
| ink | #23324A | dark doorways, hands |
| slate | #66768D | metal, rails |
| steel | #94A3B8 | roller doors |
| silver | #CBD5E1 | pads, light metal |
| stone | #B9AE9A | stone, kerbs |
| sand | #D9C9A8 | bases, platforms |
| wood | #A86B3C | planks, frames |
| oak | #D9A066 | light wood |
| glass | #BFE6FF | window glass |
| mint | #9EE6C9 | soft greens, Dream House |
| peach | #FFC2A1 | skin and muzzles, sunset |
| butter | #FFF1A8 | soft light, glow |
| french_blue | #3B5BDB | French Town |
| paper | #FFF9EE | pages and cards |
| night | #2B2F6B | night sky, never black |
| space | #1C1A4A | deep space, always with stars |

## Materials

All opaque parts are white materials coloured by their vertex colours (palette colour x
baked occlusion), so a whole building draws in a handful of calls, and models share
materials across the whole town.

| Material | Roughness | Notes |
| --- | --- | --- |
| `toy` | 0.38 | glossy plastic, the default |
| `shiny` | 0.25 | toy with more gloss: coins and treasure |
| `matte` | 0.80 | stone, rock, earth, fabric |
| `brick` | 0.70 | toy-brick course texture (256 px, tiled) |
| `tile` | 0.55 | roof tile texture (256 px, tiled) |
| `plank` | 0.70 | wood plank texture (256 px, tiled) |
| `glass` | 0.10 | window glass; the game lights it at night |
| `accent` | 0.40 | painted in the owner's colour at run time (houses, plots) |
| `glow` | 0.30 | lamps and candles; the game makes it glow |
| `card` | 0.85 | paper fibre and faint printed dots: pop-up books, signs |
| `fabric` | 0.90 | knit texture: hats, rugs, scarves |
| `metal` | 0.30, metalness 0.6 | faint brushed streaks: tin parts, wheels, rails |
| `tin` | 0.35, metalness 0.25 | softer than metal: wind-up tin toys |
| `jelly` | 0.15, glows very slightly | goo, sweets, bubbles; never see-through |

Textures are small greyscale-ish detail maps (256 px, WebP), multiplied by the vertex
colour, so one brick texture serves every brick colour.

## Named nodes (the game finds these by name)

- `door`: origin on the hinge (left edge, ground level). The game swings it open.
- `roller`: a roller door that slides up instead.
- Anything that moves gets its own node with its origin at its pivot, for example
  `gear`, `arm`, `cart`, `rocket`, `train`, `hand_hour`, `hand_minute`, `ember`, `dragon`, `bot`, `bot_arm`.
- Empty markers say where the game adds its own effects: `smoke` (chimney top), `flags`, `zzz`, `puff`.

## Budgets (phones and tablets)

| Kind | Triangles | Notes |
| --- | --- | --- |
| Building or vehicle | 8k to 15k | plus `lod1` at about a third |
| Prop | up to 2k | |
| Texture | 1024 px or smaller | prefer the shared 256 px detail maps |

A model's file holds two versions: `lod0` (close up) and `lod1` (far away: no studs,
single-segment bevels, fewer round segments, no tiny props). Both are built by the same
script with `detail` switched down, and both get their own occlusion bake.

### In the game

- Every part must be a closed shape: the game draws one side only (`FrontSide`), so an
  open sheet would vanish from behind. Never bury half a shape inside another: hidden
  corners bake black and smear across the faces they share.
- `cloneModel(area, name)` gives a `THREE.LOD` when the file has `lod1`. Scenes full of
  models (the Brick Town hub) ask for `{ lod: false }` instead: plain copies that the
  scene merger (core/bake) joins with their neighbours, which saves far more draw calls
  than the far version saves triangles.
- The merger unpacks compressed (quantized) positions and colours before merging, and
  multiplies each piece's baked shading by its material colour, so recoloured accents
  still merge into one draw.

## Rebuilding

```
npm run models                   # every area
npm run models -- hub            # one area
npm run models -- hub cottage    # one script, or one model of a script that makes several
npm run models -- hub --render   # also three pictures of each in art/blender/.renders/<area>/:
                                 #   cottage.png (three-quarter), cottage_front.png, cottage_side.png
npm run models -- hub --sheet    # every preview of the area on one page: _sheet.png
npm run palette                  # colours in src/ that are not in the palette
```

The runner finds Blender (`BLENDER=/path/to/blender`, or `blender` on the PATH) or, failing
that, a Python with the `bpy` module (`BPY_PYTHON=/path/to/python`). Blender is only
needed on a developer machine. It is never installed on the home server: the finished
`.glb` files in `public/models/` are committed.

A script ends with one of these. The name is the model's file name and the budget is the
most triangles its close-up version should have: over it warns, and more than a quarter
over fails the build.

```python
tb.run(build, 'bench', budget=600)
tb.run_many({'bld_bakery': bakery, 'bld_toy_shop': toy_shop}, budget={'bld_bakery': 5000, 'bld_toy_shop': 6000})
```

Files that start with `_` (such as `_rig.py`) are helpers for other scripts to import.
Building the same script twice gives the same shape and colours, but Blender may list the
triangles in a different order, so the file can differ. Do not commit a rebuilt `.glb` whose
script (and library) has not changed.

## Things that move

Use the simplest of these that works.

**A. Parts the game turns (the default).** Give the part its own node at its pivot, and the
game finds it by name. The builder checks that no pivot moves and no marker is lost.

```python
with m.node('door', (-0.55, 0, 1.7)):   # the hinge
    m.box(...)
m.marker('smoke', (1.2, 5.1, -0.5))     # a place, with nothing drawn there
```

**B. Named movements,** made here and played by `animate()` in `src/core/animate.ts`.

```python
m.bones('body', {'hip': ((0, 0.2, 0), (0, 0.6, 0), None), 'chest': ((0, 0.6, 0), (0, 1, 0), 'hip')})
m.shape('mouth', 'smile', lambda x, y, z: (x, y + x * x * 0.4, z))
m.action('wave', 24, True, {                      # name, frames a second, does it repeat
    'arm_r': {'rot': {0: (0, 0, 0), 12: (0, 0, 1.2), 24: (0, 0, 0)}},
    'chest': {'rot': {0: (0, 0, 0), 12: (0.1, 0, 0), 24: (0, 0, 0)}},
    'mouth': {'shape:smile': {0: 0, 12: 1, 24: 0}},
})
```

Parts made inside `with m.bone('head'):` follow that bone only, like a jointed toy's hard parts. A
node or a marker made inside is carried by it (a hat, a whisk). A bone that points straight up can
be squashed: `'scale': {0: (1, 1, 1), 3: (1, 0.1, 1)}` is a blink. `m.spare('overalls')` keeps an outfit in the
file but out of the pictures. `turbo/_folk.py` has a whole
skeleton for people the size of the children's animals.

Turns are in radians and `pos` is how far from where it was built, both in game axes. Bones
are only for shapes that must bend, 24 at most. A model that repeats ends on its first key.

```ts
const moves = animate(cat, clipsOf('hub', 'cat'));
moves.play('wave', { loop: false });
moves.update(dt); // from the game's own frame, so it stops when the game is paused
```

`tests/fixtures/animated.py` is a tiny model with one of everything.

## Download sizes

`npm run build` prints what each area makes a phone download, and stops if it is too much:
3 MB of models for a game's first screen, 12 MB for a whole game, 2 MB for the shared toys.
The town has 4 MB, because its one screen has every building in it. Each file has a
fingerprint in its list, so an update only sends the files that changed. A game says what to
load when it opens in `src/core/gameArt.ts`.

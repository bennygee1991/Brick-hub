"""Block Builder's block kit: one node for each kind of block, each a one-unit cube with its middle at the node's origin
and its front facing +z. The game draws hundreds of each at once, so every block is small and plain."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402

S = 0.98
F = S / 2          # where the front face is
UP = 3.0           # built well off the ground and apart, so that no block shades another
GAP = 3.0


def cube(m, col, mat='toy', bevel=0.1, h=S, y=0.0, at=(0, 0, 0)):
    m.box(S, h, S, (at[0], at[1] + y, at[2]), col, mat=mat, bevel=bevel)


def bump(m, at, x, y, r, col, mat='matte', sx=1.0, sy=1.0, flat=0.35, seg=8):
    """A low, soft pebble sitting on the front face. Only its front is made: nobody ever sees the back."""
    m.lathe([(r, -0.01), (r * 0.76, r * flat * 0.72), (0, r * flat)], (at[0] + x, at[1] + y, at[2] + F), col, mat, seg=seg, sharp=80, rot=(math.pi / 2, 0, 0), scale=(sx, 1, sy), ends=(False, True))


def grass(m, at):
    cube(m, 'wood', 'matte', h=0.7, y=-0.14, at=at)
    m.box(S + 0.03, 0.3, S + 0.03, (at[0], at[1] + 0.345, at[2]), 'grass', bevel=0.11)
    for x, r in ((-0.33, 0.15), (0.0, 0.19), (0.33, 0.14)):   # icing that has run down a little
        bump(m, at, x, 0.2, r, 'grass', 'toy', sx=1.12, sy=0.95, flat=0.24, seg=10)
    bump(m, at, -0.24, -0.28, 0.07, mix('oak', 'wood', 0.4), sx=1.3)
    bump(m, at, 0.26, -0.2, 0.05, mix('oak', 'wood', 0.4))


def mix(a, b, k):
    return tuple(x * k + y * (1 - k) for x, y in zip(tb.colour(a), tb.colour(b)))


def soil(m, at):
    cube(m, 'wood', 'matte', at=at)
    for x, y, r, sx in ((-0.24, 0.2, 0.09, 1.3), (0.22, 0.27, 0.06, 1), (0.1, -0.06, 0.07, 1.2), (-0.28, -0.24, 0.06, 1), (0.28, -0.27, 0.08, 1.25)):
        bump(m, at, x, y, r, mix('oak' if r < 0.075 else 'brick_dark', 'wood', 0.4), sx=sx)


def pebbles(m, at):
    for x, y, r, sx, sy in ((-0.2, 0.17, 0.17, 1.15, 0.85), (0.23, 0.24, 0.11, 1.1, 0.9), (0.18, -0.16, 0.19, 1.1, 0.85), (-0.25, -0.23, 0.12, 1.1, 0.9)):
        bump(m, at, x, y, r, mix('sand', 'stone', 0.7), sx=sx, sy=sy, flat=0.26)


def stone(m, at):
    cube(m, 'stone', 'matte', at=at)
    pebbles(m, at)


def gemstone(m, at):
    cube(m, 'stone', 'matte', at=at)
    for x, y, r in ((-0.28, 0.27, 0.11), (0.29, -0.27, 0.12), (0.3, 0.28, 0.07)):
        bump(m, at, x, y, r, 'sand', sx=1.1, flat=0.26)


def base(m, at):
    cube(m, 'slate', bevel=0.16, at=at)
    for x in (-0.24, 0.24):
        m.cyl(0.13, 0.13, 0.08, (at[0] + x, at[1] + F + 0.03, at[2]), 'slate', seg=10, bevel=0)
        bump(m, at, x, 0.02, 0.13, 'steel', 'toy', flat=0.3)


def wood(m, at):
    cube(m, 'wood', 'matte', bevel=0.12, at=at)
    for x, w in ((-0.27, 0.13), (0.0, 0.17), (0.27, 0.13)):
        m.box(w, 0.86, 0.06, (at[0] + x, at[1], at[2] + F), 'wood', 'matte', bevel=0.028, jit=0.12)
    m.cyl(0.3, 0.3, 0.03, (at[0], at[1] + F, at[2]), 'oak', 'matte', seg=14, bevel=0)


def leaves(m, at):
    cube(m, 'leaf', bevel=0.18, at=at)
    for x, y, r, c in ((-0.2, 0.2, 0.2, 'grass'), (0.22, 0.05, 0.22, 'leaf'), (-0.14, -0.24, 0.19, 'grass'), (0.26, -0.3, 0.1, 'grass'), (0.24, 0.34, 0.11, 'grass')):
        bump(m, at, x, y, r, c, 'toy', flat=0.4)


def sand(m, at):
    cube(m, 'sand', 'matte', at=at)
    for y in (0.2, -0.02, -0.24):      # the ripples a tide leaves
        for x in (-0.2, 0.2):
            bump(m, at, x + (0.06 if y < -0.1 or y > 0.1 else -0.06), y + (0.02 if x > 0 else -0.02), 0.15, 'ivory', sx=1.1, sy=0.2, flat=0.12, seg=6)


def water(m, at):
    m.box(1, 1, 0.9, at, 'sky', 'glass', bevel=0)
    for x, y in ((-0.16, 0.16), (0.18, -0.2)):
        bump(m, at, x, y, 0.2, 'white', 'toy', sx=0.9, sy=0.13, flat=0.06, seg=6)


def bricks(m, at):
    cube(m, 'cream', 'matte', bevel=0, at=at)
    h = 0.29
    for row in range(3):
        y = -0.325 + row * 0.325
        for x, w in (((-0.245, 0.46), (0.245, 0.46)) if row % 2 == 0 else ((-0.37, 0.22), (0.0, 0.46), (0.37, 0.22))):
            m.box(w, h, S + 0.04, (at[0] + x, at[1] + y, at[2]), 'brick', bevel=0.03, jit=0.06)


def glass(m, at):
    m.box(0.86, 0.86, 0.5, at, 'glass', 'glass', bevel=0)
    for s in (-1, 1):
        m.box(0.1, S, 0.66, (at[0] + s * 0.44, at[1], at[2]), 'oak', bevel=0.03)
        m.box(S - 0.2, 0.1, 0.66, (at[0], at[1] + s * 0.44, at[2]), 'oak', bevel=0.03)
    for x, w in ((-0.14, 0.07), (0.0, 0.035)):
        m.box(w, 0.5, 0.02, (at[0] + x, at[1] + 0.04, at[2] + 0.27), 'white', rot=(0, 0, -0.6), bevel=0)


def planks(m, at):
    for i in range(3):
        y = -0.327 + i * 0.327
        m.box(S, 0.299, S, (at[0], at[1] + y, at[2]), 'oak', bevel=0.05, jit=0.08)
        x = -0.36 if i % 2 else 0.36
        m.cyl(0.035, 0.035, 0.03, (at[0] + x, at[1] + y, at[2] + F), 'ink', seg=6, rot=(math.pi / 2, 0, 0), bevel=0)


def tnt(m, at):
    cube(m, 'red', at=at)
    m.box(S + 0.03, 0.29, S + 0.03, at, 'cream', bevel=0.04)
    m.star(0.21, 0.06, (at[0], at[1], at[2] + F + 0.03), 'yellow', 'orange', detail=2)
    m.cyl(0.028, 0.028, 0.16, (at[0] + 0.02, at[1] + F + 0.07, at[2]), 'ink', seg=6, rot=(0, 0, -0.25), bevel=0)
    m.sphere(0.065, (at[0] + 0.045, at[1] + F + 0.17, at[2]), 'yellow', seg=8)


def lamp(m, at):
    m.box(0.76, 0.76, 0.76, at, 'butter', 'glow', bevel=0.14)
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.box(0.12, S, 0.12, (at[0] + sx * 0.43, at[1], at[2] + sz * 0.43), 'oak', bevel=0.03)
    for sy in (-1, 1):
        m.box(S - 0.1, 0.12, S - 0.1, (at[0], at[1] + sy * 0.43, at[2]), 'oak', bevel=0.03)


def brick(col):
    def f(m, at):
        cube(m, col, bevel=0.12, at=at)
        m.box(0.62, 0.075, 0.02, (at[0] - 0.05, at[1] + 0.31, at[2] + F), 'white', bevel=0)   # a line of light along the top
    return f


def ladder(m, at):
    for s in (-1, 1):
        m.box(0.1, 1.0, 0.14, (at[0] + s * 0.35, at[1], at[2] + 0.3), 'oak', bevel=0)
    for i in range(4):
        m.cyl(0.045, 0.045, 0.66, (at[0], at[1] - 0.375 + i * 0.25, at[2] + 0.32), 'wood', seg=8, rot=(0, 0, math.pi / 2), bevel=0, caps=False)


def stairs(m, at):
    m.box(S, 0.49, S, (at[0], at[1] - 0.245, at[2]), 'oak', bevel=0.05)
    m.box(0.49, 0.5, S, (at[0] + 0.245, at[1] + 0.24, at[2]), 'oak', bevel=0.05)
    for x, y in ((0.0, 0.015), (0.245, 0.49)):                # a tread on each step
        m.box(0.98 if y < 0.2 else 0.53, 0.05, S + 0.03, (at[0] + x, at[1] + y - 0.02, at[2]), 'wood', bevel=0.015)


def stud(m, at):
    m.cyl(0.16, 0.16, 0.12, (at[0], at[1] + 0.06, at[2]), 'white', seg=12, bevel=0)


def flower(m, at):
    m.cyl(0.03, 0.045, 0.55, (at[0], at[1] + 0.27, at[2]), 'leaf', seg=6, bevel=0, caps=False)
    m.sphere(0.1, (at[0] + 0.1, at[1] + 0.22, at[2]), 'leaf', seg=6, scale=(1.2, 0.4, 0.7), rot=(0, 0, 0.5))


def bloom(m, at):
    """Petals are white: the game paints each flower its own colour."""
    for i in range(5):
        a = i * math.tau / 5 + math.pi / 2
        m.sphere(0.11, (at[0] + math.cos(a) * 0.13, at[1] + math.sin(a) * 0.13, at[2]), 'white', seg=6, scale=(1, 1, 0.55))


def eye(m, at):
    m.sphere(0.09, (at[0], at[1], at[2] + 0.06), 'yellow', seg=8, scale=(1, 1, 0.6))


KIT = [('grass', grass), ('soil', soil), ('stone', stone), ('gemstone', gemstone), ('base', base), ('wood', wood), ('leaves', leaves), ('sand', sand),
       ('water', water), ('bricks', bricks), ('glass', glass), ('planks', planks), ('tnt', tnt), ('lamp', lamp),
       ('brick_red', brick('red')), ('brick_yellow', brick('yellow')), ('brick_blue', brick('blue')), ('brick_green', brick('green')),
       ('ladder', ladder), ('stairs', stairs)]
BITS = [('stud', stud), ('flower_stem', flower), ('flower_bloom', bloom), ('flower_eye', eye)]


def build(m):
    for i, (name, f) in enumerate([(f'block_{n}', f) for n, f in KIT] + BITS):
        at = ((i % 6 - 2.5) * GAP, UP + (3 - i // 6) * GAP, 0)
        with m.node(name, at):
            f(m, at)


tb.run(build, 'blocks_core', budget=5000)

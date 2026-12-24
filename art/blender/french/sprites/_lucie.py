"""C1 Lucie, French Town's guide: a red beret, a brown bob, a striped sailor's top and a yellow satchel.
She has the skeleton and the movements of Turbo Town's people (turbo/_folk.py), like Tilly."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'homework', 'sprites'), os.path.join(HERE, '..', '..', 'lib'), os.path.join(HERE, '..', '..', 'turbo')]
import _folk as folk  # noqa: E402
import _tilly as tilly  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402

EYES, MOUTH = (0.18, 1.45, 0.455), (0, 1.2, 0.444)
SQ, BODY, girth = tilly.SQ, tilly.BODY, tilly.girth


def build(m):
    skin, hair = 'peach', 'wood'
    with m.bone('hips'):
        # A navy skirt, flaring a little
        m.lathe([(0.0, 0.5), (0.33, 0.5), (0.4, 0.36), (0.47, 0.22), (0.45, 0.19), (0.3, 0.2), (0, 0.24)], (0, 0, 0), 'navy', 'fabric', seg=36, sharp=60, scale=(1, 1, SQ))
    with m.bone('chest'):
        top = [(girth(y), y) for y in [0.44 + 0.53 * k / 12 for k in range(13)]]
        for k in range(12):      # her stripes: bands of cloth, navy and white
            m.lathe([top[k], top[k + 1]], (0, 0, 0), 'white' if k % 2 else 'navy', 'fabric', seg=36, sharp=80, ends=(False, k == 11), scale=(1, 1, SQ))
        m.torus(0.17, 0.045, (0, 0.965, 0.005), 'white', 'fabric', seg=28, rseg=10, rot=(math.pi / 2 + 0.08, 0, 0))
        # The satchel's strap across her front, and the satchel at her side
        strap = [(girth(y) + 0.03, y, a) for y, a in ((0.95, -0.95), (0.86, -0.5), (0.76, -0.1), (0.66, 0.32), (0.56, 0.8), (0.46, 1.25))]
        tube(m, [(q * math.sin(a), y, q * math.cos(a) * SQ) for q, y, a in strap], 0.032, 'orange', 'fabric', seg=10)
        m.box(0.34, 0.27, 0.13, (0.36, 0.35, 0.3), 'yellow', 'toy', bevel=0.05, rot=(0, 0.75, 0))
        m.box(0.35, 0.14, 0.14, (0.365, 0.42, 0.305), 'orange', 'toy', bevel=0.045, rot=(0, 0.75, 0))
        m.sphere(0.03, (0.43, 0.37, 0.37), 'white', 'shiny', seg=12)
    folk.legs(m, skin, 'red')
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'foot_{n}'):
            m.cyl(0.125, 0.13, 0.05, (0.19 * s, 0.026, 0.07), 'white', seg=24, bevel=0.012)
    folk.arms(m, 'white', skin, cuff='navy')
    with m.bone('head'):
        y = folk.HEAD
        m.sphere(0.5, (0, y, 0), skin, seg=36, scale=(1.0, 0.95, 0.94))
        for s in (-1, 1):
            m.sphere(0.09, (0.345 * s, y - 0.17, 0.31), folk.mix('pink', skin, 0.35), 'matte', seg=14, scale=(1.15, 0.8, 0.4), rot=(0.25, 0.75 * s, 0))
        m.sphere(0.048, (0, y - 0.075, 0.478), folk.mix('pink', skin, 0.22), seg=12, scale=(1.1, 0.85, 0.8))
        # Her bob: one smooth cap, longer at the sides, and a soft fringe
        m.sphere(0.54, (0, y + 0.03, -0.1), hair, seg=40, scale=(1.05, 1.0, 0.95))
        for s in (-1, 1):
            m.sphere(0.27, (0.4 * s, y - 0.2, -0.04), hair, seg=26, scale=(0.72, 1.35, 1.1))
        m.sphere(0.4, (0, y - 0.24, -0.2), hair, seg=30, scale=(1.15, 0.85, 0.75))
        for k in range(7):
            a = -0.84 + 1.68 * k / 6
            m.sphere(0.135, tuple(tilly.on_head(a, 0.62 - 0.05 * abs(k - 3), 0.455)), hair, seg=16, scale=(0.95, 1.2, 0.55), rot=(-0.55, a, 0))
        # The beret, tilted to her right, with a little stalk
        with m.node('beret', (0, y + 0.42, 0)):
            m.torus(0.4, 0.06, (0, y + 0.36, -0.03), folk.mix('red', 'brick_dark', 0.7), 'fabric', seg=40, rseg=12, rot=(math.pi / 2 - 0.08, 0.1, 0))
            m.sphere(0.56, (-0.07, y + 0.5, -0.04), 'red', 'fabric', seg=40, scale=(1.05, 0.36, 1.0), rot=(0.04, 0, 0.16))
            tube(m, curve((-0.1, y + 0.67, -0.04), (-0.1, y + 0.76, -0.04), (-0.06, y + 0.8, -0.03)), 0.028, 'red', 'fabric', seg=10)
    folk.eyes_on(m, EYES, r=0.125, fine=3, lift=0.27)
    x, y, z = MOUTH
    with m.bone('smile'):
        tube(m, [(0.17 * math.sin(a), y + 0.17 - 0.17 * math.cos(a), z + 0.004 - 0.3 * (0.17 * math.sin(a)) ** 2 / 0.17) for a in [-0.85 + 1.7 * k / 14 for k in range(15)]], 0.0145, 'ink', 'matte', seg=8)
    with m.bone('mouth'):
        grin = [(0.115 * math.cos(a), 0.022 * math.cos(a) ** 2 - (0.125 * math.sin(a) if a > 0 else 0)) for a in [math.pi * k / 16 for k in range(17)]]
        m.prism(grin[::-1], 0.03, (x, y + 0.02, z - 0.006), 'brick_dark', 'matte', bevel=0.008)
        m.sphere(0.058, (x, y - 0.066, z + 0.008), 'pink', 'matte', seg=16, scale=(1.05, 0.55, 0.22))
    folk.bones(m, EYES, MOUTH, extra={'smile': (MOUTH, (0, MOUTH[1] + 0.1, MOUTH[2]), 'head')})
    # Tilly's movements, all but the one with her goggles
    act = tilly.act
    tilly.act = lambda m, name, *a: None if name == 'think' else act(m, name, *a)
    try:
        tilly.movements(m)
    finally:
        tilly.act = act

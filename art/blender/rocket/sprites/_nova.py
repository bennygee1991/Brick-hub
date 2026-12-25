"""R-01 Captain Nova: a cardboard space helmet with a yellow star, two hair puffs that poke out of its sides,
an orange jumpsuit and a backpack made of kitchen rolls. She has the skeleton of Turbo Town's people
(turbo/_folk.py) and shares most of her movements with Tilly."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'homework', 'sprites'), os.path.join(HERE, '..', '..', 'lib'), os.path.join(HERE, '..', '..', 'turbo')]
import toybrick as tb  # noqa: E402,F401
import _folk as folk  # noqa: E402
import _tilly as tilly  # noqa: E402
from _bits import FLAT, tube  # noqa: E402

EYES, MOUTH, SQ, BODY, girth, on_head = tilly.EYES, tilly.MOUTH, tilly.SQ, tilly.BODY, tilly.girth, tilly.on_head
PUFFS = ((0.63, 1.66, -0.06), (0.8, 1.76, -0.06))       # root and tip of the left one
R = 0.635        # the helmet


def build(m):
    skin, hair = 'wood', 'ink'
    with m.bone('hips'):
        m.lathe(BODY[:4] + [(0.36, 0.56)], (0, 0, 0), 'orange', 'fabric', seg=28, sharp=80, ends=(True, False), scale=(1, 1, SQ))
        m.lathe([(0.375, 0.42), (0.395, 0.43), (0.395, 0.49), (0.37, 0.5)], (0, 0, 0), 'cream', 'fabric', seg=28, sharp=50, ends=(False, False), scale=(1, 1, SQ))
        m.box(0.13, 0.1, 0.04, (0, 0.46, 0.345), 'yellow', bevel=0.02)
    with m.bone('chest'):
        m.lathe(BODY[3:], (0, 0, 0), 'orange', 'fabric', seg=28, sharp=80, ends=(False, True), scale=(1, 1, SQ))
        tilly.patch(m, (0.44, 0.46, 0.5, 0.54), (0.55, 0.63, 0.72, 0.8), 'cream')
        m.star(0.085, 0.03, (0, 0.67, 0.335), detail=2, rot=(-0.3, 0, 0))
        # The ring her helmet sits on
        m.torus(0.27, 0.075, (0, 0.945, 0), 'cream', 'toy', seg=32, rseg=12, rot=FLAT)
        # The backpack: two kitchen rolls and some tape
        for s in (-1, 1):
            m.cyl(0.125, 0.125, 0.5, (0.14 * s, 0.68, -0.4), 'silver', 'card', seg=24, bevel=0.02)
            m.cone(0.125, 0.12, (0.14 * s, 0.99, -0.4), 'red', 'card', seg=24)
            tube(m, [(s * r * math.sin(t), y, r * math.cos(t) * SQ) for r, y, t in [(girth(y) + 0.02, y, t) for y, t in ((0.62, 0.95), (0.74, 0.75), (0.86, 0.85), (0.94, 1.5), (0.88, 2.4))]], 0.03, 'blue', 'fabric', seg=8)
        m.box(0.52, 0.07, 0.27, (0, 0.68, -0.39), 'butter', 'card', bevel=0.02)
    folk.legs(m, 'orange', 'cream')
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'thigh_{n}'):
            m.torus(0.13, 0.036, (0.19 * s, 0.2, 0), 'cream', 'fabric', seg=20, rseg=8, rot=FLAT)
        with m.bone(f'foot_{n}'):
            m.cyl(0.125, 0.13, 0.05, (0.19 * s, 0.026, 0.07), 'blue', seg=24, bevel=0.012)
    folk.arms(m, 'orange', 'cream', cuff='blue')
    y = folk.HEAD
    with m.bone('head'):
        m.sphere(0.5, (0, y, 0), skin, seg=32, scale=(1.0, 0.95, 0.94))
        for s in (-1, 1):
            m.sphere(0.085, (0.345 * s, y - 0.17, 0.31), folk.mix('pink', skin, 0.45), 'matte', seg=12, scale=(1.15, 0.8, 0.4), rot=(0.25, 0.75 * s, 0))
        m.sphere(0.048, (0, y - 0.075, 0.478), folk.mix('pink', skin, 0.16), seg=12, scale=(1.1, 0.85, 0.8))
        # Her hair, in soft curls along the top of her face
        for a, up, r in ((0, 0.74, 0.15), (0.36, 0.7, 0.145), (-0.36, 0.7, 0.145), (0.7, 0.56, 0.135), (-0.7, 0.56, 0.135), (0.95, 0.32, 0.11), (-0.95, 0.32, 0.11)):
            m.sphere(r, tuple(on_head(a, up, 0.44)), hair, 'fabric', seg=16, scale=(1, 0.8, 0.62), rot=(-up, a, 0))
        # The helmet: a cardboard bubble, open at the front, with a cream edge
        out = [(R * math.sin(t), -R * math.cos(t)) for t in [math.radians(108) * k / 14 for k in range(15)]]
        inn = [((R - 0.05) * math.sin(t), -(R - 0.05) * math.cos(t)) for t in [math.radians(108) * k / 14 for k in range(14, -1, -1)]]
        m.lathe(out + inn, (0, y + 0.02, 0.0), 'blue', 'card', seg=40, rot=FLAT, sharp=70)
        rr, rz = R * math.sin(math.radians(108)), R * -math.cos(math.radians(108))
        m.torus(rr - 0.02, 0.052, (0, y + 0.02, rz), 'cream', 'toy', seg=44, rseg=12)
        # Its yellow star, and a shine where the bubble is
        m.star(0.17, 0.07, (0, y + 0.62, 0.2), detail=2, rot=(-0.42, 0, 0))
        for a0, a1, th in ((2.02, 2.5, 0.017), (2.62, 2.76, 0.017)):
            pts = [(0.545 * math.cos(t), y + 0.02 + 0.545 * math.sin(t), 0.3) for t in [a0 + (a1 - a0) * k / 10 for k in range(11)]]
            tube(m, pts, th, 'white', 'shiny', seg=8)
        # Ear pieces, for the radio
        for s in (-1, 1):
            m.cyl(0.13, 0.15, 0.08, (0.625 * s, y - 0.06, 0), 'cream', seg=24, rot=(0, 0, -s * math.pi / 2), bevel=0.02)
            m.cyl(0.07, 0.07, 0.05, (0.67 * s, y - 0.06, 0), 'orange', seg=18, rot=(0, 0, -s * math.pi / 2), bevel=0.015)
        for s in (-1, 1):      # friendly eyebrows
            tube(m, [(s * (0.11 + 0.05 * k), 1.655 + 0.018 * math.sin(math.pi * k / 3) - 0.007 * k, 0.436 - 0.028 * k) for k in range(4)], 0.017, 'ink', 'matte', seg=8)
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'puff_{n}'):
            x, yy, z = folk.side(s, PUFFS[1])
            m.sphere(0.2, (x, yy, z), hair, 'fabric', seg=20)
            for k in range(7):
                a = math.tau * k / 7
                m.sphere(0.1, (x + 0.03 * s + 0.13 * math.cos(a), yy + 0.13 * math.sin(a), z + 0.09), hair, 'fabric', seg=12)
            m.torus(0.085, 0.035, folk.side(s, (0.67, 1.685, -0.06)), 'pink', 'fabric', seg=18, rseg=8, rot=(0, math.pi / 2, s * 0.53))
    folk.eyes_on(m, EYES, r=0.125, fine=3, lift=0.27)
    x, y, z = MOUTH
    with m.bone('smile'):
        tube(m, [(0.17 * math.sin(a), y + 0.17 - 0.17 * math.cos(a), z + 0.004 - 0.3 * (0.17 * math.sin(a)) ** 2 / 0.17) for a in [-0.85 + 1.7 * k / 14 for k in range(15)]], 0.0155, 'ink', 'matte', seg=8)
    with m.bone('mouth'):
        grin = [(0.115 * math.cos(a), 0.022 * math.cos(a) ** 2 - (0.125 * math.sin(a) if a > 0 else 0)) for a in [math.pi * k / 16 for k in range(17)]]
        m.prism(grin[::-1], 0.03, (x, y + 0.02, z - 0.006), 'ink', 'matte', bevel=0.008)
        m.sphere(0.058, (x, y - 0.066, z + 0.008), 'pink', 'matte', seg=16, scale=(1.05, 0.55, 0.22))
    folk.bones(m, EYES, MOUTH, extra={'smile': (MOUTH, (0, MOUTH[1] + 0.1, MOUTH[2]), 'head'), **{f'puff_{n}': (folk.side(s, PUFFS[0]), folk.side(s, PUFFS[1]), 'head') for n, s in (('l', 1), ('r', -1))}})
    movements(m)


REST, SHUT = tilly.REST, folk.SHUT


def bounce(frames):
    """Her puffs, a moment behind the rest of her."""
    return {f'puff_{n}': {'rot': {f: (0, 0, v * s) for f, v in frames.items()}} for n, s in (('l', 1), ('r', -1))}


def movements(m):
    j = folk.join
    tilly.movements(m, skip=('cheer', 'think'))
    big = folk.cheer(REST)
    tilly.keep(m, 'cheer', False, j(big, bounce({0: 0, 8: 0.1, 15: -0.32, 22: 0.24, 28: -0.16, 34: 0.12, 40: -0.06, 48: 0})))
    # A finger taps her helmet three times, a look up, and an idea. 1.6 s
    near, tap = ((0.56, 1.27, 0.42), (1, -0.5, 0)), ((0.5, 1.3, 0.4), (1, -0.5, 0))
    tilly.keep(m, 'think', False, j(
        folk.arm_keys('r', {0: REST, 10: near, 14: tap, 18: near, 22: tap, 26: near, 30: tap, 36: near, 48: REST}), folk.arm_keys('l', {0: REST, 48: REST}),
        {'head': {'rot': {0: (0, 0, 0), 10: (-0.04, 0.08, 0.1), 14: (-0.04, 0.08, 0.13), 18: (-0.05, 0.1, 0.1), 22: (-0.05, 0.1, 0.13), 34: (-0.08, 0.12, 0.1), 48: (0, 0, 0)}},
         'eye_l': {'scale': {0: (1, 1, 1), 9: (1, 0.72, 1), 34: (1, 0.72, 1), 38: (1.04, 1.08, 1.04), 48: (1, 1, 1)}}, 'eye_r': {'scale': {0: (1, 1, 1), 9: (1, 0.72, 1), 34: (1, 0.72, 1), 38: (1.04, 1.08, 1.04), 48: (1, 1, 1)}},
         'mouth': {'scale': {0: SHUT, 34: SHUT, 39: 0.9, 48: SHUT}}}))
    # Hand to her helmet, and away smartly. 0.8 s
    brow = ((0.52, 1.6, 0.36), (1, -0.2, -0.1))
    tilly.keep(m, 'salute', False, j(
        folk.arm_keys('r', {0: REST, 7: brow, 16: brow, 19: ((0.72, 1.55, 0.42), (1, -0.4, -0.1)), 24: REST}), folk.arm_keys('l', {0: REST, 24: REST}),
        {'chest': {'rot': {0: (0, 0, 0), 7: (-0.05, 0, 0), 16: (-0.05, 0, 0), 24: (0, 0, 0)}}, 'mouth': {'scale': {0: SHUT, 7: 0.8, 18: 0.8, 24: SHUT}}},
        bounce({0: 0, 7: 0.14, 11: -0.08, 24: 0})))

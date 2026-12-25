"""T-01 Tilly the young inventor: a big bun with a pencil through it, goggles, a bandana and green dungarees.
She has the skeleton and the movements of Turbo Town's people (turbo/_folk.py)."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib'), os.path.join(HERE, '..', '..', 'turbo')]
import toybrick as tb  # noqa: E402,F401
import _folk as folk  # noqa: E402
from _bits import FLAT, spanner, tube  # noqa: E402
from mathutils import Vector  # noqa: E402

EYES, MOUTH = (0.18, 1.45, 0.455), (0, 1.2, 0.444)
SQ = 0.86
BODY = [(0.2, 0.22), (0.32, 0.25), (0.37, 0.34), (0.375, 0.46), (0.35, 0.62), (0.31, 0.78), (0.24, 0.9), (0.17, 0.97)]
UP = 0.98        # how far up her forehead the goggles sit, in radians
DOWN = 0.88      # how far they turn to come down over her eyes


def girth(y):
    for (r0, y0), (r1, y1) in zip(BODY, BODY[1:]):
        if y0 <= y <= y1:
            return r0 + (r1 - r0) * (y - y0) / (y1 - y0)
    return BODY[-1][0]


def patch(m, half, ys, col, off=0.022):
    """A piece of cloth that follows her front. `half`: how far round it goes each way at each height."""
    v, f, n = [], [], 8
    for y, w in zip(ys, half):
        r = girth(y) + off
        v += [(r * math.sin(w * (2 * k / n - 1)), y, r * math.cos(w * (2 * k / n - 1)) * SQ) for k in range(n + 1)]
    for j in range(len(ys) - 1):
        for k in range(n):
            a = j * (n + 1) + k
            f.append([a, a + 1, a + n + 2, a + n + 1])
    m.strip(v, f, col, 'fabric')


def on_head(a, up, r=0.5, at=(0, folk.HEAD, 0)):
    """A place on her head: `a` round from the front, `up` from the middle."""
    return Vector((at[0] + r * math.sin(a) * math.cos(up), at[1] + r * math.sin(up), at[2] + r * math.cos(a) * math.cos(up)))


def build(m):
    skin, hair = 'peach', 'brick'
    with m.bone('hips'):
        m.lathe(BODY[:4] + [(0.36, 0.56)], (0, 0, 0), 'green', 'fabric', seg=24, sharp=80, ends=(True, False), scale=(1, 1, SQ))
    with m.bone('chest'):
        m.lathe(BODY[3:], (0, 0, 0), 'cream', 'fabric', seg=24, sharp=80, ends=(False, True), scale=(1, 1, SQ))
        # The bib of her dungarees, its straps and yellow buttons
        m.lathe([(girth(0.47), 0.45), (girth(0.47) + 0.022, 0.46), (girth(0.55) + 0.022, 0.55), (girth(0.55), 0.56)], (0, 0, 0), 'green', 'fabric', seg=24, sharp=60, ends=(False, False), scale=(1, 1, SQ))
        patch(m, (0.85, 0.8, 0.72, 0.68), (0.5, 0.6, 0.7, 0.8), 'green')
        for s in (-1, 1):
            pts = [(girth(y) + 0.02, y, t) for y, t in ((0.78, 0.6), (0.86, 0.72), (0.93, 1.1), (0.95, 1.6), (0.9, 2.3), (0.75, 2.7), (0.55, 2.8))]
            tube(m, [(s * r * math.sin(t), y, r * math.cos(t) * SQ) for r, y, t in pts], 0.028, 'green', 'fabric', seg=8)
            r = girth(0.77) + 0.03
            m.cyl(0.036, 0.036, 0.03, (s * r * math.sin(0.58), 0.77, r * math.cos(0.58) * SQ), 'yellow', 'shiny', seg=14, rot=(math.pi / 2, 0, -0.5 * s), bevel=0.008)
        # A front pocket with a toy spanner in it
        m.box(0.24, 0.15, 0.05, (0.02, 0.56, 0.325), 'leaf', 'fabric', bevel=0.022, rot=(0.12, 0, 0))
        spanner(m, 0.05, 0.6, 0.325, 0.62, 'silver', rot=(0, 0, -0.18))
        # Her bandana, knotted at the front
        m.torus(0.2, 0.06, (0, 0.945, 0.01), 'orange', 'fabric', seg=28, rseg=10, rot=(math.pi / 2 + 0.12, 0, 0))
        m.prism([(-0.15, 0.03), (0.15, 0.03), (0.02, -0.15), (-0.02, -0.15)], 0.04, (0, 0.91, 0.245), 'orange', 'fabric', bevel=0.016, rot=(-0.25, 0, 0))
        m.sphere(0.05, (0, 0.925, 0.26), 'orange', 'fabric', seg=12)
    folk.legs(m, 'green', 'oak')
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'thigh_{n}'):
            m.torus(0.13, 0.034, (0.19 * s, 0.19, 0), 'leaf', 'fabric', seg=16, rseg=8, rot=FLAT)       # turned-up ends
        with m.bone(f'foot_{n}'):
            m.cyl(0.125, 0.13, 0.05, (0.19 * s, 0.026, 0.07), 'wood', seg=24, bevel=0.012)
    folk.arms(m, 'cream', skin, cuff='white')
    with m.bone('head'):
        y = folk.HEAD
        m.sphere(0.5, (0, y, 0), skin, seg=32, scale=(1.0, 0.95, 0.94))
        for s in (-1, 1):
            m.sphere(0.1, (0.49 * s, y - 0.03, -0.01), skin, seg=14, scale=(0.6, 1, 0.8))
            m.sphere(0.085, (0.345 * s, y - 0.17, 0.31), folk.mix('pink', skin, 0.5), 'matte', seg=12, scale=(1.15, 0.8, 0.4), rot=(0.25, 0.75 * s, 0))
        m.sphere(0.048, (0, y - 0.075, 0.478), folk.mix('pink', skin, 0.22), seg=12, scale=(1.1, 0.85, 0.8))
        for a, up in ((-0.42, -0.22), (-0.53, -0.27), (-0.62, -0.19), (0.45, -0.22), (0.56, -0.26)):     # freckles, on her cheeks
            x, dy, z = on_head(a, up, 0.478, (0, 0, 0))
            m.sphere(0.013, (x, y + dy, z), 'oak', 'matte', seg=10)
        # Hair: a cap behind her face, a side-swept fringe, and a tuft by each ear
        m.sphere(0.5, (0, y + 0.045, -0.085), hair, seg=30, scale=(1.06, 1.0, 0.97))
        for a, up, r, sc, t in ((0.62, 0.66, 0.19, (1.25, 0.62, 0.42), -0.75), (0.2, 0.78, 0.2, (1.3, 0.6, 0.42), -0.32), (-0.24, 0.8, 0.2, (1.25, 0.58, 0.42), 0.08), (-0.62, 0.7, 0.19, (1.2, 0.6, 0.42), 0.6), (1.12, 0.12, 0.13, (0.6, 1.8, 0.7), 0.12), (-1.12, 0.12, 0.13, (0.6, 1.8, 0.7), -0.12)):
            m.sphere(r, tuple(on_head(a, up, 0.45)), hair, seg=16, scale=sc, rot=(-up * 0.8, a, t))
        # The bun, with her pencil through it
        bun = Vector((0.05, 2.0, -0.16))
        m.sphere(0.235, tuple(bun), hair, seg=24, scale=(1.05, 0.92, 1))
        m.torus(0.15, 0.05, tuple(bun + Vector((0, -0.15, 0.02))), folk.mix('brick_dark', hair, 0.5), seg=24, rseg=8, rot=(math.pi / 2 - 0.25, 0, 0))
        way = Vector((0.82, 0.5, 0.18)).normalized()
        lean = folk._turn(Vector((0, 1, 0)).rotation_difference(way))
        for k, ln, r0, r1, col in ((0.0, 0.56, 0.034, 0.034, 'yellow'), (-0.32, 0.08, 0.034, 0.034, 'pink'), (0.325, 0.09, 0.012, 0.034, 'butter'), (0.38, 0.03, 0.003, 0.012, 'ink')):
            m.cyl(r0, r1, ln, tuple(bun + way * k + Vector((0, 0.03, 0.12))), col, seg=12, bevel=0, rot=lean)
    folk.eyes_on(m, EYES, r=0.125, fine=3, lift=0.27)
    # A wide smile. When she talks it gives way to an open grin
    x, y, z = MOUTH
    with m.bone('smile'):
        tube(m, [(0.17 * math.sin(a), y + 0.17 - 0.17 * math.cos(a), z + 0.004 - 0.3 * (0.17 * math.sin(a)) ** 2 / 0.17) for a in [-0.85 + 1.7 * k / 14 for k in range(15)]], 0.0145, 'ink', 'matte', seg=8)
    with m.bone('mouth'):
        grin = [(0.115 * math.cos(a), 0.022 * math.cos(a) ** 2 - (0.125 * math.sin(a) if a > 0 else 0)) for a in [math.pi * k / 16 for k in range(17)]]
        m.prism(grin[::-1], 0.03, (x, y + 0.02, z - 0.006), 'brick_dark', 'matte', bevel=0.008)
        m.sphere(0.058, (x, y - 0.066, z + 0.008), 'pink', 'matte', seg=16, scale=(1.05, 0.55, 0.22))
    with m.bone('head'):
        for s in (-1, 1):      # friendly eyebrows
            tube(m, [(s * (0.11 + 0.05 * k), 1.655 + 0.018 * math.sin(math.pi * k / 3) - 0.007 * k, 0.436 - 0.028 * k) for k in range(4)], 0.017, 'brick_dark', 'matte', seg=8)
        # The goggles turn about the middle of her head, down over her eyes
        with m.node('goggles', (0, folk.HEAD, 0)):
            goggles(m)
    m.spare('goggles')      # they move, so they must not leave their shade on her hair. Show them in every picture
    folk.bones(m, EYES, MOUTH, extra={'smile': (MOUTH, (0, MOUTH[1] + 0.1, MOUTH[2]), 'head')})
    movements(m)


def goggles(m):
    c, n = math.cos(UP), math.sin(UP)

    def at(x, up, out):
        """A place on the goggles: `up` them, and `out` from her head, before they are pushed up."""
        return (x, folk.HEAD + up * c + out * n, out * c - up * n)
    band = [(0.545 * math.sin(a), folk.HEAD + 0.52 * math.cos(a) * n, 0.52 * math.cos(a) * c) for a in [0.42 + (math.tau - 0.84) * k / 40 for k in range(41)]]
    # the strap goes round behind her bun, flat against her hair
    tube(m, [(x, max(y, folk.HEAD + 0.02), z) for x, y, z in band], 0.032, 'slate', 'fabric', seg=8)
    for s in (-1, 1):
        a = 0.36 * s
        rot = (-UP, 0, 0)
        x = 0.185 * s
        m.torus(0.135, 0.04, at(x, 0, 0.525), 'silver', 'tin', seg=32, rseg=12, rot=rot)
        m.cyl(0.135, 0.135, 0.05, at(x, 0, 0.51), 'sky', 'shiny', seg=30, rot=(math.pi / 2 - UP, 0, 0), bevel=0.012)
        m.sphere(0.03, at(x - 0.045, 0.05, 0.54), 'white', 'shiny', seg=10, scale=(1.3, 0.8, 0.4), rot=rot)
        del a
    m.box(0.09, 0.045, 0.05, at(0, 0, 0.525), 'silver', 'tin', bevel=0.015, rot=(-UP, 0, 0))


REST = ((0.46, 0.42, 0.14), (1, 0, -0.3))
SHUT, PART, OPEN = folk.SHUT, folk.PART, folk.OPEN


def keep(m, name, loops, keys):
    """An action at 30 frames a second. Her smile is there whenever her mouth is not open."""
    keys['smile'] = {'scale': {f: 1 if v < 0.2 else 0.05 for f, v in keys['mouth']['scale'].items()}}
    keys['mouth'] = {'scale': {f: 0.05 if v < 0.2 else v for f, v in keys['mouth']['scale'].items()}}
    m.action(name, 30, loops, keys)


def movements(m, skip=()):
    """`skip`: actions that whoever borrows these has a way of their own for."""
    j = folk.join

    def act(m, name, *a):
        if name not in skip:
            keep(m, name, *a)
    # Shifts her weight from foot to foot. 3 s
    hold = {0: REST, 90: REST}
    act(m, 'idle', True, j(
        folk.arm_keys('l', hold), folk.arm_keys('r', hold),
        {'hips': {'rot': {0: (0, 0, 0), 22: (0, 0, 0.04), 45: (0, 0, 0), 68: (0, 0, -0.04), 90: (0, 0, 0)},
                  'scale': {0: (1, 1, 1), 22: (1.012, 0.982, 1.012), 45: (1, 1, 1), 68: (1.012, 0.982, 1.012), 90: (1, 1, 1)}},
         'head': {'rot': {0: (0, 0, 0), 26: (0, 0.05, 0.05), 45: (0.02, 0, 0), 72: (0, -0.05, -0.05), 90: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 90: SHUT}}},
        folk.blinks(34, last=90)))
    # One second of talking, with a hand that explains. Repeats
    say = {0: (0.48, 0.74, 0.34), 10: (0.42, 0.88, 0.38), 20: (0.54, 0.8, 0.34), 30: (0.48, 0.74, 0.34)}
    act(m, 'talk', True, j(
        folk.arm_keys('l', say), folk.arm_keys('r', {0: REST, 30: REST}), folk.chatter(30),
        {'head': {'rot': {0: (0, 0, 0.02), 8: (0.05, 0, 0.05), 16: (-0.03, 0, 0), 24: (0.05, 0, -0.03), 30: (0, 0, 0.02)}},
         'chest': {'rot': {0: (0, 0, 0), 15: (0.03, 0, 0.02), 30: (0, 0, 0)}}}))
    act(m, 'wave', False, folk.wave(REST))
    act(m, 'cheer', False, folk.cheer(REST))
    # Points to her left, where the question is, and holds it
    pt = ((0.88, 1.0, 0.22), (0.2, -1, -0.2))
    act(m, 'point', False, j(
        folk.arm_keys('l', {0: REST, 5: (0.5, 0.55, 0.2), 14: pt, 24: pt}), folk.arm_keys('r', {0: REST, 24: REST}),
        {'chest': {'rot': {0: (0, 0, 0), 5: (0, -0.08, 0.03), 14: (0, 0.16, -0.05), 24: (0, 0.14, -0.04)}},
         'head': {'rot': {0: (0, 0, 0), 14: (0, 0.14, -0.05), 24: (0, 0.12, -0.04)}},
         'mouth': {'scale': {0: SHUT, 12: OPEN, 24: 0.8}}}))
    # Goggles down, a finger to her chin, a look up, and an idea. 1.6 s
    chin = ((0.13, 1.03, 0.47), (1, -0.6, 0))
    act(m, 'think', False, j(
        folk.arm_keys('r', {0: REST, 12: chin, 38: chin, 48: REST}), folk.arm_keys('l', {0: REST, 48: REST}),
        {'goggles': {'rot': {0: (0, 0, 0), 8: (-0.08, 0, 0), 14: (DOWN + 0.06, 0, 0), 17: (DOWN, 0, 0), 38: (DOWN, 0, 0), 46: (0, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 12: (0.08, 0, 0), 20: (-0.06, 0.1, 0.12), 36: (-0.06, 0.12, 0.12), 48: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 38: SHUT, 43: 0.9, 48: SHUT}}}))
    # A shrug with a smile. 0.8 s
    up = ((0.62, 0.82, 0.3), (0.6, -1, -0.3))
    act(m, 'oops', False, j(
        *(folk.arm_keys(n, {0: REST, 8: up, 16: up, 24: REST}) for n in 'lr'),
        {'head': {'rot': {0: (0, 0, 0), 8: (0.05, 0, 0.16), 16: (0.05, 0, 0.16), 24: (0, 0, 0)}},
         'chest': {'pos': {0: (0, 0, 0), 8: (0, 0.03, 0), 16: (0, 0.03, 0), 24: (0, 0, 0)}, 'rot': {0: (0, 0, 0), 24: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 8: 0.7, 16: 0.7, 24: SHUT}}}))

"""What the Learning Arcade's pictures share, and the toys that turn up in more than one place."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _dt import FLAT, TAU, ball, curve, lying, mix, rim, rod, slab, sr, tube, turned  # noqa: E402,F401
from _ww import eyes, shut_eyes, smile  # noqa: E402,F401


def star_pts(R, inner=0.56):
    import toybrick as tb
    return tb.star_points(R, inner)


def cheeks(m, x, y, z, r):
    for s in (-1, 1):
        ball(m, r, s * x, y, z, mix('pink', 'yellow', 0.25), 1.1, 0.8, 0.3, 'matte', rot=(0, s * 0.3, 0), seg=16)


def disc(m, r, d, at, col, mat='toy', bevel=0.02, seg=48):
    """A round plate facing the front."""
    m.cyl(r, r, d, at, col, mat, seg=seg, rot=FLAT, bevel=bevel)


def token(m, x=0.0, y=0.0, z=0.0, r=0.45):
    disc(m, r, r * 0.26, (x, y, z), 'orange', 'shiny', r * 0.08)
    disc(m, r * 0.86, r * 0.3, (x, y, z), 'yellow', 'shiny', r * 0.05)
    slab(m, star_pts(r * 0.58), r * 0.1, 'orange', (x, y, z + r * 0.17), 'shiny', bevel=r * 0.03)


HATS = {0: 'red', 1: 'blue', 2: 'green', 3: 'pink', 4: 'purple', 5: 'teal'}


def duck(i=0, flat=False):
    """A Dabble Duck, looking to the right. A different hat for each."""
    def build(m):
        ball(m, 0.42, -0.08, 0.3, 0, 'yellow', 1.12, 0.72, 0.86, 'shiny', seg=40)
        ball(m, 0.17, -0.5, 0.47, 0, 'yellow', 1.0, 0.8, 0.7, 'shiny', rot=(0, 0, 0.7))
        ball(m, 0.27, 0.2, 0.72, 0, 'yellow', 1, 1, 0.95, 'shiny', seg=36)
        ball(m, 0.2, -0.14, 0.33, 0.345, mix('yellow', 'orange', 0.35), 1.15, 0.66, 0.4, 'shiny', rot=(0, 0, 0.12))
        ball(m, 0.13, 0.48, 0.67, 0, 'orange', 1.15, 0.42, 0.95, 'shiny')
        ball(m, 0.1, 0.46, 0.61, 0, mix('orange', 'red', 0.2), 1.0, 0.36, 0.85, 'shiny')
        for s in (-1, 1):
            ball(m, 0.062, 0.3, 0.78, s * 0.205, 'white', 0.9, 1.15, 0.6, 'shiny', rot=(0, s * 0.5, 0), seg=18)
            ball(m, 0.04, 0.32, 0.775, s * 0.238, 'ink', 0.9, 1.15, 0.5, 'shiny', rot=(0, s * 0.5, 0), seg=14)
            ball(m, 0.014, 0.327, 0.8, s * 0.262, 'white', mat='shiny', seg=8)
            ball(m, 0.05, 0.27, 0.66, s * 0.235, 'pink', 1, 0.7, 0.3, 'matte', rot=(0, s * 0.4, 0), seg=14)
        c, k = HATS[i % 6], i % 6
        x, y = 0.17, 0.93
        if k == 0:        # a woolly hat
            ball(m, 0.21, x, y, 0, c, 1, 0.85, 1, 'fabric')
            lying(m, 0.2, 0.05, (x, y - 0.03, 0), 'cream', 'fabric')
            ball(m, 0.07, x, y + 0.2, 0, 'cream', mat='fabric')
        elif k == 1:      # a cap
            ball(m, 0.2, x, y - 0.02, 0, c, 1, 0.8, 1)
            ball(m, 0.18, x + 0.17, y - 0.03, 0, c, 1.15, 0.16, 0.9)
            ball(m, 0.035, x, y + 0.14, 0, 'butter')
        elif k == 2:      # a bow
            for s in (-1, 1):
                ball(m, 0.12, x + s * 0.13, y + 0.03, 0.06, c, 1.1, 0.85, 0.6, 'fabric', rot=(0, 0, s * 0.4))
            ball(m, 0.06, x, y + 0.02, 0.1, 'leaf', mat='fabric')
        elif k == 3:      # a flower
            for q in range(6):
                a = TAU * q / 6
                ball(m, 0.08, x + 0.1 * math.cos(a), y + 0.08 + 0.1 * math.sin(a), 0.1, c, 1, 1, 0.5)
            ball(m, 0.065, x, y + 0.08, 0.14, 'yellow')
        elif k == 4:      # a bowler hat
            ball(m, 0.19, x, y + 0.01, 0, c, 1, 1, 1)
            m.cyl(0.27, 0.27, 0.045, (x, y - 0.03, 0), c, seg=36, bevel=0.018)
            lying(m, 0.192, 0.022, (x, y + 0.02, 0), 'butter')
        else:             # a sailor's hat
            m.cyl(0.2, 0.17, 0.1, (x, y + 0.0, 0), 'white', seg=34, bevel=0.03)
            m.cyl(0.13, 0.19, 0.09, (x, y + 0.08, 0), 'white', seg=34, bevel=0.03)
            lying(m, 0.192, 0.024, (x, y + 0.0, 0), c)
    return build


def frog(puffed=False, wand=True):
    def build(m):
        ball(m, 0.5, 0, 0.42, 0, 'green', 1.05, 0.82, 0.85, 'shiny', seg=44)
        ball(m, 0.38, 0, 0.34, 0.16, 'mint', 1, 0.8, 0.75, 'shiny', seg=36)
        for s in (-1, 1):
            ball(m, 0.18, s * 0.26, 0.86, 0.08, 'green', mat='shiny', seg=30)
            ball(m, 0.125, s * 0.265, 0.88, 0.17, 'white', 1, 1.05, 0.8, 'shiny', seg=26)
            ball(m, 0.077, s * 0.25, 0.875, 0.256, 'ink', 1, 1.1, 0.5, 'shiny', seg=20)
            ball(m, 0.025, s * 0.25 - 0.02, 0.91, 0.29, 'white', mat='shiny', seg=10)
            ball(m, 0.21, s * 0.5, 0.12, 0.05, 'green', 0.85, 0.75, 1.1, 'shiny')
            ball(m, 0.13, s * 0.36, 0.05, 0.36, 'green', 1.3, 0.5, 1, 'shiny')
            ball(m, 0.17 if puffed else 0.07, s * (0.36 if puffed else 0.35), 0.6, 0.3 if puffed else 0.36, mix('pink', 'green', 0.35) if puffed else 'pink', 1, 0.85 if puffed else 0.7, 0.8 if puffed else 0.35, 'shiny' if puffed else 'matte')
        if puffed:
            m.torus(0.06, 0.03, (0, 0.55, 0.44), mix('green', 'ink', 0.35), 'shiny', seg=24, rseg=10)
        else:
            smile(m, 0, 0.55, 0.45, 0.17, 0.07, 0.018, curve=0.06)
        if wand:
            rod(m, (0.44, 0.16, 0.42), (0.6, 0.5, 0.42), 0.035, 'lilac')
            m.torus(0.15, 0.036, (0.67, 0.66, 0.42), 'lilac', 'shiny', seg=36, rseg=12)
            ball(m, 0.1, 0.43, 0.2, 0.42, 'green', mat='shiny')
    return build


def fish(colour):
    """A magnet fish looking to the left, with a plain side for its word."""
    dark = mix(colour, 'ink', 0.18)

    def build(m):
        ball(m, 0.5, 0, 0, 0, colour, 1.18, 0.72, 0.42, 'shiny', seg=48)
        ball(m, 0.4, 0.06, 0.0, 0.1, 'cream', 1.0, 0.56, 0.32, 'toy', seg=44)
        for s in (-1, 1):
            ball(m, 0.24, 0.72, s * 0.17, 0, dark, 1.15, 0.55, 0.3, 'shiny', rot=(0, 0, s * 0.75))
        ball(m, 0.2, 0.02, 0.37, 0, dark, 1.35, 0.6, 0.35, 'shiny', rot=(0, 0, -0.18))
        ball(m, 0.13, 0.06, -0.37, 0, dark, 1.2, 0.6, 0.35, 'shiny', rot=(0, 0, 0.2))
        ball(m, 0.085, -0.4, 0.13, 0.15, 'white', 1, 1.1, 0.6, 'shiny')
        ball(m, 0.052, -0.415, 0.13, 0.196, 'ink', 1, 1.1, 0.5, 'shiny', seg=16)
        ball(m, 0.018, -0.425, 0.155, 0.222, 'white', mat='shiny', seg=8)
        ball(m, 0.05, -0.37, -0.01, 0.185, 'pink', 1.1, 0.75, 0.3, 'matte', seg=14)
        ball(m, 0.09, -0.61, 0.0, 0, 'silver', mat='metal', seg=24)
        tube(m, curve((-0.47, -0.1, 0.13), (-0.4, -0.16, 0.16), (-0.32, -0.12, 0.17)), 0.014, 'ink', 'matte', seg=8)
    return build


def racer(kind):
    """A toy slot car, driving to the right. Never a face."""
    col = {'zippy': 'red', 'pip': 'blue', 'dash': 'green', 'scoot': 'orange'}[kind]

    def build(m):
        low = {'zippy': 0.3, 'pip': 0.34, 'dash': 0.27, 'scoot': 0.32}[kind]
        L = {'zippy': 0.82, 'pip': 0.68, 'dash': 0.94, 'scoot': 0.74}[kind]
        ball(m, 0.5, 0, low, 0, col, L * 2, 0.42, 0.72, 'shiny', seg=48)
        m.box(L * 1.75, 0.17, 0.62, (0, low - 0.07, 0), col, 'shiny', bevel=0.075)
        if kind == 'pip':
            ball(m, 0.32, 0.0, low + 0.2, 0, 'sky', 1, 0.95, 0.85, 'shiny', seg=36)
            lying(m, 0.3, 0.045, (0, low + 0.17, 0), col)
        elif kind == 'scoot':
            m.box(0.6, 0.3, 0.5, (-0.08, low + 0.24, 0), col, 'shiny', bevel=0.09)
            m.box(0.46, 0.17, 0.53, (-0.06, low + 0.25, 0), 'sky', 'shiny', bevel=0.05)
            for x in (-0.2, 0.05):
                m.box(0.05, 0.05, 0.62, (x, low + 0.42, 0), 'butter', bevel=0.02)
        else:
            ball(m, 0.27, -0.08, low + 0.16, 0, 'sky', 1.35, 0.72, 0.75, 'shiny', seg=34)
            ball(m, 0.2, -0.36, low + 0.14, 0, col, 1.6, 0.7, 0.85, 'shiny')
        if kind == 'zippy':
            for s in (-1, 1):
                m.box(0.06, 0.2, 0.05, (-0.72, low + 0.2, s * 0.2), 'navy', bevel=0.02)
            m.box(0.26, 0.06, 0.72, (-0.74, low + 0.31, 0), 'yellow', bevel=0.025)
        if kind == 'dash':
            for s in (-1, 1):
                m.box(0.75, 0.03, 0.08, (0.42, low + 0.16, s * 0.1), 'yellow', bevel=0.012, rot=(0, 0, -0.17))
            m.box(0.2, 0.15, 0.05, (-0.78, low + 0.24, 0), 'yellow', bevel=0.02)
        for x in (-L * 0.56, L * 0.56):
            for s in (-1, 1):
                disc(m, 0.19, 0.16, (x, 0.19, s * 0.31), 'ink', 'matte', 0.05)
                disc(m, 0.1, 0.18, (x, 0.19, s * 0.31), 'silver', 'metal', 0.02)
        # A plain disc for its number
        disc(m, 0.155, 0.05, (-0.02, low - 0.01, 0.345), 'cream', 'toy', 0.015)
    return build


def professor(m, up=0.0):
    """Professor Puzzlebox's head, hat, coat and glove; the middle of his head is at (0, 0)."""
    z = 0
    ball(m, 0.5, 0, 0, z, 'peach', 1, 0.97, 0.9, 'toy', seg=44)
    for s in (-1, 1):
        ball(m, 0.09, s * 0.49, 0.0, 0, 'peach')
        ball(m, 0.15, s * 0.2, 0.06, 0.38, 'white', 0.95, 1.1, 0.45, 'shiny')
        ball(m, 0.085, s * 0.185, 0.05, 0.436, 'ink', 0.95, 1.1, 0.4, 'shiny', seg=18)
        ball(m, 0.028, s * 0.185 - 0.02, 0.09, 0.47, 'white', mat='shiny', seg=10)
        m.torus(0.185, 0.026, (s * 0.2, 0.06, 0.45), 'ink', 'shiny', seg=36, rseg=10)
        ball(m, 0.085, s * 0.35, -0.13, 0.335, 'pink', 1.1, 0.7, 0.3, 'matte', rot=(0, s * 0.7, 0))
        tube(m, curve((s * 0.02, -0.14, 0.47), (s * 0.2, -0.26, 0.5), (s * 0.35, -0.14, 0.42)), 0.07, 'lilac', 'fabric')
        ball(m, 0.055, s * 0.37, -0.1, 0.4, 'lilac', mat='fabric')
    rod(m, (-0.02, 0.07, 0.48), (0.02, 0.07, 0.48), 0.024, 'ink')
    ball(m, 0.07, 0, -0.06, 0.48, mix('peach', 'pink', 0.3))
    smile(m, 0, -0.3, 0.4, 0.09, 0.04, 0.016)
    # The mortarboard
    m.cyl(0.36, 0.4, 0.2, (0, 0.42, -0.02), 'plum', seg=40, bevel=0.04)
    m.box(0.86, 0.06, 0.86, (0, 0.55, -0.02), 'plum', bevel=0.025, rot=(0.12, 0.78, 0))
    ball(m, 0.05, 0, 0.6, -0.02, 'yellow')
    tube(m, [(0, 0.6, 0), (0.28, 0.56, 0.3), (0.46, 0.53, 0.42), (0.47, 0.35, 0.43)], 0.018, 'yellow', seg=8)
    m.lathe([(0, 0.05), (0.035, 0.03), (0.06, -0.1), (0, -0.11)], (0.47, 0.3, 0.43), 'yellow', 'fabric', seg=16)

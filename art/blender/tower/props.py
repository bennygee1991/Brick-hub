"""The furniture and finds of the first four floors (and Cellar Camp).

Nodes the game moves: treasure_chest lid; wall_clock hand; big_wall_gear spin; cog_floor spin; paper_door_screen
panel_0..panel_3 (each hinged at its left edge); lantern_star star and lit (one shows at a time); jam_jar jar_red
jar_green jar_lilac (one shows); anvil anvil and anvil_broken (one shows); wall_sconce flame. Rugs are painted by
the game (their 'accent')."""
import math
import os
import random
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _tower import FLAT, flame, soften, tube  # noqa: E402

BOOKS = ('red', 'blue', 'yellow', 'green', 'purple', 'teal')
SOIL = soften('wood', 'ink', 0.35)
O = (0, 0, 0)


def barrel(m):
    r = lambda y: 0.55 + 0.1 * math.sin(math.pi * y / 1.24)  # noqa: E731
    m.lathe([(0, 0.0), (0.53, 0.0)] + [(r(1.24 * k / 6), 1.24 * k / 6) for k in range(7)] + [(0.47, 1.26), (0.46, 1.18)], O, 'wood', 'plank', seg=18, sharp=50, ends=(True, False), jit=0.05)
    m.cyl(0.48, 0.48, 0.03, (0, 1.17, 0), 'oak', 'plank', seg=18, bevel=0)
    for y in (0.2, 0.62, 1.04):
        m.lathe([(r(y) - 0.02, y - 0.055), (r(y) + 0.025, y - 0.05), (r(y) + 0.025, y + 0.05), (r(y) - 0.02, y + 0.055)], O, 'slate', 'toy', seg=18, sharp=50, ends=(False, False))
    m.cyl(0.075, 0.075, 0.1, (0, 0.62, 0.66), 'yellow', seg=10, rot=FLAT, bevel=0)


def jar(m):
    for name, c in (('jar_red', 'red'), ('jar_green', 'green'), ('jar_lilac', 'lilac')):
        with m.node(name):
            m.lathe([(0, 0.0), (0.27, 0.0), (0.32, 0.05), (0.33, 0.4), (0.27, 0.52), (0, 0.52)], O, c, 'shiny', seg=14, sharp=50)
            m.lathe([(0.27, 0.5), (0.275, 0.56), (0, 0.56)], O, 'glass', 'shiny', seg=14, ends=(False, False))
            m.lathe([(0.345, 0.5), (0.33, 0.58), (0.27, 0.62), (0.2, 0.67), (0, 0.69)], O, 'cream', 'matte', seg=14, sharp=60, ends=(False, False))
            m.torus(0.29, 0.024, (0, 0.585, 0), 'oak', seg=14, rseg=4, rot=FLAT)
            for a, k in ((0.3, 0.15), (1.8, 0.14), (3.2, 0.17), (4.8, 0.14)):
                m.sphere(0.04, (math.sin(a) * k, 0.672, math.cos(a) * k), 'pink', 'matte', seg=5, scale=(1, 0.3, 1))
            m.box(0.05, 0.24, 0.02, (-0.17, 0.26, 0.285), 'white', 'shiny', bevel=0, grid=2, rot=(0, -0.55, 0))
            m.box(0.27, 0.17, 0.02, (0.03, 0.2, 0.327), 'cream', 'matte', bevel=0, grid=2)
    m.spare('jar_green', 'jar_lilac')


def crate(m):
    m.box(1.06, 0.92, 1.06, (0, 0.5, 0), 'oak', 'plank', bevel=0.03, grid=3, jit=0.04)
    for x in (1, -1):
        for z in (1, -1):
            m.box(0.15, 1.0, 0.15, (0.53 * x, 0.5, 0.53 * z), 'wood', bevel=0.035, grid=3)
    for y in (0.08, 0.92):
        for s in (1, -1):
            m.box(1.0, 0.13, 0.1, (0, y, 0.545 * s), 'wood', bevel=0, grid=3)
            m.box(0.1, 0.13, 1.0, (0.545 * s, y, 0), 'wood', bevel=0, grid=3)
    for s in (1, -1):
        m.box(1.16, 0.12, 0.05, (0, 0.5, 0.545 * s), 'wood', bevel=0, rot=(0, 0, 0.67 * s), grid=3)
        m.box(0.05, 0.12, 1.16, (0.545 * s, 0.5, 0), 'wood', bevel=0, rot=(0.67 * s, 0, 0), grid=3)


def sack(m):
    m.lathe([(0, 0.0), (0.4, 0.0), (0.53, 0.12), (0.56, 0.3), (0.5, 0.52), (0.34, 0.7), (0.17, 0.78), (0.13, 0.82), (0.2, 0.92), (0.24, 0.99), (0.13, 0.97), (0, 0.93)], O, 'sand', 'fabric', seg=16, sharp=80, scale=(1.02, 1, 0.94))
    m.torus(0.145, 0.035, (0, 0.81, 0), 'wood', seg=12, rseg=6, rot=FLAT)
    tube(m, [(0.06, 0.8, 0.14), (0.12, 0.7, 0.26), (0.1, 0.6, 0.34)], 0.022, 'wood', seg=5, smooth=2)
    m.sphere(0.2, (0.33, 0.13, 0.32), 'sand', 'fabric', seg=9, scale=(1, 0.66, 1))
    m.sphere(0.2, (-0.38, 0.12, 0.2), 'sand', 'fabric', seg=9, scale=(1, 0.6, 1))
    m.box(0.24, 0.24, 0.02, (0.02, 0.36, 0.51), 'peach', 'fabric', bevel=0.008, rot=(-0.1, 0, 0.2))


def rug(m, long=False):
    if long:
        def ring(k, y):
            w, d, r = 1.6 - k, 0.8 - k, max(0.05, 0.3 - k * 0.6)
            return [(sx * (w - r) + r * math.cos(a), y, sz * (d - r) + r * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [math.pi / 2 * (a0 + j / 3) for j in range(4)]]
    else:
        def ring(k, y):
            return [((2.15 - k) * math.cos(math.tau * j / 24), y, (1.45 - k) * math.sin(math.tau * j / 24)) for j in range(24)]

    def band(k0, y0, k1, y1, col, mat):
        a, b = ring(k0, y0), ring(k1, y1)
        n = len(a)
        m.strip(a + b, [[(j + 1) % n, j, n + j, n + (j + 1) % n] for j in range(n)], col, mat, smooth_angle=30)
    band(0, 0.0, 0.03, 0.05, 'white', 'accent')
    band(0.03, 0.05, 0.2, 0.055, 'white', 'accent')
    band(0.2, 0.055, 0.34, 0.056, 'yellow', 'matte')
    band(0.34, 0.056, 0.56, 0.05, 'white', 'accent')
    band(0.56, 0.05, 0.62, 0.052, 'yellow', 'matte') if not long else None
    k = 0.34 if long else 0.62
    band(k, 0.05, k + 0.02, 0.05, 'white', 'accent')
    r = ring(k + 0.02, 0.05)
    n = len(r)
    m.strip(r + [(0, 0.05, 0)], [[(j + 1) % n, j, n] for j in range(n)], 'white', 'accent')


def sconce(m):
    m.box(0.34, 0.42, 0.07, (0, -0.02, 0.04), 'navy', bevel=0, grid=2)
    tube(m, [(0, -0.12, 0.06), (0, -0.16, 0.2), (0, -0.06, 0.26)], 0.035, 'navy', seg=6, smooth=2)
    m.lathe([(0, -0.06), (0.12, -0.05), (0.18, 0.0), (0.17, 0.03), (0, 0.03)], (0, 0, 0.26), 'navy', seg=14, sharp=50)
    m.lathe([(0.09, 0.02), (0.092, 0.3), (0.06, 0.34), (0, 0.34)], (0, 0, 0.26), 'cream', seg=12, sharp=60, ends=(False, False))
    m.sphere(0.03, (0.075, 0.24, 0.31), 'ivory', seg=6, scale=(1, 1.8, 1))
    with m.node('flame', (0, 0.34, 0.26)):
        flame(m, (0, 0.34, 0.26), 0.3, 0.1, seg=8)
    m.marker('light', (0, 0.5, 0.3))


def kettle(m):
    m.box(1.4, 0.7, 0.96, (0, 0.5, 0), 'navy', bevel=0.1)
    m.box(1.52, 0.12, 1.08, (0, 0.88, 0), 'slate', bevel=0.04)
    for x in (1, -1):
        for z in (1, -1):
            m.sphere(0.12, (0.55 * x, 0.1, 0.34 * z), 'slate', seg=8, scale=(1, 0.9, 1))
    m.cyl(0.25, 0.25, 0.06, (-0.3, 0.52, 0.49), 'silver', seg=16, rot=FLAT, bevel=0.02)
    m.cyl(0.17, 0.17, 0.04, (-0.3, 0.52, 0.52), 'orange', 'glow', seg=16, rot=FLAT, bevel=0)
    m.box(0.42, 0.36, 0.05, (0.36, 0.52, 0.49), 'silver', bevel=0.02)
    m.sphere(0.04, (0.22, 0.52, 0.53), 'yellow', seg=6)
    with m.node('kettle', (-0.25, 0.94, 0)):
        m.lathe([(0, 0.94), (0.28, 0.94), (0.36, 1.04), (0.37, 1.16), (0.28, 1.34), (0.16, 1.4), (0, 1.41)], (-0.25, 0, 0), 'red', seg=18, sharp=70)
        m.sphere(0.06, (-0.25, 1.46, 0), 'yellow', seg=8)
        tube(m, [(0.05, 1.06, 0), (0.2, 1.16, 0), (0.27, 1.32, 0)], 0.075, 'red', seg=8, r1=0.05, smooth=2)
        m.torus(0.27, 0.032, (-0.25, 1.4, 0), 'navy', seg=14, rseg=5, arc=math.pi)
    for i in range(2):
        m.lathe([(0, 0.94), (0.07, 0.94), (0.11, 1.08), (0.09, 1.08), (0.06, 1.0)], (0.42 + i * 0.24, 0, 0.18 - i * 0.2), ('sky', 'pink')[i], seg=10, ends=(True, False))
    m.marker('spout_tip', (0.04, 1.42, 0))


def anvil(m):
    m.lathe([(0, 0), (0.44, 0), (0.42, 0.08), (0.37, 0.16), (0.36, 0.42), (0, 0.42)], O, 'oak', 'matte', seg=14, sharp=50)
    m.cyl(0.31, 0.31, 0.015, (0, 0.425, 0), 'sand', 'matte', seg=14, bevel=0)
    for name, c in (('anvil', 'steel'), ('anvil_broken', 'slate')):
        with m.node(name, (0, 0.43, 0)):
            m.box(0.62, 0.12, 0.44, (0, 0.49, 0), c, bevel=0.035)
            m.box(0.36, 0.2, 0.3, (0, 0.6, 0), c, bevel=0.04)
            m.box(0.86, 0.2, 0.42, (-0.04, 0.76, 0), c, bevel=0.045)
            m.cone(0.13, 0.4, (0.55, 0.78, 0), c, seg=12, rot=(0, 0, -math.pi / 2))
            if name == 'anvil':
                m.box(0.7, 0.02, 0.28, (-0.06, 0.865, 0), 'silver', 'shiny', bevel=0.008)
            else:
                tube(m, [(-0.12, 0.88, 0.05), (-0.05, 0.86, 0.19), (-0.1, 0.78, 0.225), (-0.02, 0.7, 0.225)], 0.016, 'ink', seg=4, smooth=1)
                for s in (1, -1):
                    m.box(0.34, 0.1, 0.02, (-0.28, 0.77, 0.225), 'peach', 'matte', bevel=0.008, rot=(0, 0, 0.7 * s))
    m.spare('anvil_broken')


def pedestal(m):
    m.lathe([(0, 0), (0.7, 0), (0.71, 0.1), (0.62, 0.16), (0.4, 0.22), (0.33, 0.4), (0.34, 0.66), (0.44, 0.78), (0, 0.8)], O, 'cream', seg=20, sharp=45)
    m.torus(0.64, 0.05, (0, 0.13, 0), 'oak', seg=20, rseg=6, rot=FLAT)
    m.torus(0.35, 0.045, (0, 0.44, 0), 'oak', seg=16, rseg=5, rot=FLAT)
    m.box(1.2, 0.1, 0.86, (0, 0.86, 0), 'oak', bevel=0.04, rot=(0.24, 0, 0))
    with m.node('book', (0, 0.93, 0)):
        for n, s in (('l', 1), ('r', -1)):
            m.box(0.55, 0.05, 0.76, (0.29 * s, 0.95, 0), 'purple', bevel=0.02, rot=(0.24, 0, 0.09 * s))
            for k in range(2):
                m.box(0.48 - 0.03 * k, 0.045, 0.66, (0.265 * s, 1.0 + 0.045 * k, 0.0), 'cream' if k else 'ivory', bevel=0.016, rot=(0.24, 0, (0.09 + 0.05 * k) * s))
        # A glowing lantern on one page, a star on the other
        m.lathe([(0, -0.13), (0.1, -0.11), (0.13, 0), (0.1, 0.11), (0, 0.13)], (-0.27, 1.085, 0.02), 'yellow', 'glow', seg=10, sharp=80, scale=(1, 1, 0.3), rot=(-math.pi / 2 + 0.24, 0, 0))
        m.box(0.1, 0.02, 0.04, (-0.27, 1.12, -0.13), 'plum', bevel=0.008, rot=(0.24, 0, 0))
        m.star(0.14, 0.05, (0.27, 1.085, 0.02), 'yellow', 'orange', rot=(-math.pi / 2 + 0.24, 0, 0), detail=2)
        tube(m, [(0.0, 1.0, 0.36), (0.02, 0.88, 0.5), (0.0, 0.7, 0.5)], 0.03, 'red', seg=4, smooth=1)


def shelf(m):
    W, H, D = 2.5, 2.9, 0.7
    m.box(W - 0.1, H - 0.1, 0.08, (0, H / 2, -D / 2 + 0.04), 'wood', 'plank', bevel=0)
    for s in (1, -1):
        m.box(0.14, H, D, ((W / 2 - 0.07) * s, H / 2, 0), 'wood', bevel=0.04, grid=2)
    m.box(W + 0.14, 0.16, D + 0.12, (0, H + 0.02, 0), 'oak', bevel=0.05, grid=2)
    ys = [0.12, 0.82, 1.5, 2.18]
    rng = random.Random(4)
    for row, y in enumerate(ys):
        m.box(W - 0.2, 0.09, D - 0.04, (0, y, 0.0), 'oak', bevel=0.02, grid=3)
        x = -W / 2 + 0.2
        k = row
        while x < W / 2 - 0.36:
            w, h = rng.choice((0.17, 0.21, 0.26)), rng.uniform(0.42, 0.55)
            out = 0.13 if rng.random() < 0.14 else 0
            lean = -0.2 if rng.random() < 0.12 else 0
            if rng.random() < 0.08:
                x += 0.24
                continue
            c = BOOKS[(k * 5 + row) % 6]
            z = 0.04 + out
            m.box(w, h, 0.46, (x + w / 2, y + 0.045 + h / 2, z), c, bevel=0.03 if m.hi else 0, rot=(0, 0, lean), grid=3)
            if m.hi and k % 2 == 0:
                m.box(w * 1.02, 0.05, 0.02, (x + w / 2 - lean * 0.12, y + 0.045 + h * 0.72, z + 0.23), 'cream', bevel=0, rot=(0, 0, lean), grid=3)
            x += w + 0.015 + (0.09 if lean else 0)
            k += 1
    m.lathe([(0, 0), (0.15, 0), (0.2, 0.22), (0, 0.22)], (0.75, H + 0.1, 0), 'terracotta', seg=10)
    for a in range(m.d(6, 4)):
        b = math.tau * a / m.d(6, 4)
        m.sphere(0.11, (0.75 + math.sin(b) * 0.13, H + 0.42 + 0.06 * (a % 2), math.cos(b) * 0.13), 'leaf' if a % 2 else 'grass', 'matte', seg=6, scale=(0.8, 1.4, 0.8))


def stack(m):
    y = 0
    for i, (w, h, d, t, c) in enumerate(((0.92, 0.17, 0.68, 0.1, 'red'), (0.8, 0.15, 0.6, -0.25, 'blue'), (0.84, 0.17, 0.6, 0.32, 'green'), (0.7, 0.14, 0.52, -0.08, 'purple'))):
        dx = (0.0, 0.04, -0.03, 0.02)[i]
        m.box(w, h, d, (dx, y + h / 2, 0), c, bevel=0.03, rot=(0, t, 0), grid=3)
        m.box(w - 0.07, h - 0.07, d, (dx + 0.03 * math.cos(t), y + h / 2, 0.025), 'cream', bevel=0, rot=(0, t, 0), grid=3)
        y += h
    for s in (1, -1):    # the top one lies open
        m.box(0.36, 0.035, 0.5, (0.185 * s, y + 0.05, 0), 'yellow', bevel=0.012, rot=(0, 0, 0.18 * s), grid=3)
        m.box(0.33, 0.05, 0.45, (0.17 * s, y + 0.085, 0), 'cream', bevel=0.015, rot=(0, 0, 0.12 * s), grid=3)


def lamp(m):
    m.lathe([(0, 0), (0.31, 0), (0.32, 0.05), (0.24, 0.11), (0.08, 0.16), (0, 0.16)], O, 'oak', seg=18, sharp=50)
    m.cyl(0.042, 0.042, 1.3, (0, 0.78, 0), 'navy', seg=10, bevel=0)
    m.sphere(0.075, (0, 0.62, 0), 'yellow', seg=8)
    m.lathe([(0.41, 1.3), (0.42, 1.34), (0.26, 1.78), (0.24, 1.8), (0, 1.8)], O, 'butter', 'glow', seg=16, sharp=50, ends=(True, False))
    m.torus(0.41, 0.026, (0, 1.32, 0), 'orange', seg=16, rseg=4, rot=FLAT)
    m.torus(0.25, 0.022, (0, 1.79, 0), 'orange', seg=12, rseg=4, rot=FLAT)
    m.marker('light', (0, 1.5, 0))


def leaf(m, at, a, up, ln, w, col):
    """A broad rounded leaf bending over: at its stalk, turned to `a`, rising `up`."""
    s, c = math.sin(a), math.cos(a)
    V, F = [], []
    n = m.d(5, 3)
    for k in range(n + 1):
        t = k / n
        out, y = ln * t * (0.95 - 0.1 * t), up * math.sin(t * 2.0) * 1.05 - 0.25 * ln * t * t
        hw = w * math.sin(math.pi * min(1, 0.1 + 0.9 * t)) ** 0.7
        for u, dy in ((-1, 0.0), (0, -0.06 * w / 0.2), (1, 0.0)):
            V.append((at[0] + s * out + c * hw * u, at[1] + y + dy, at[2] + c * out - s * hw * u))
        if k:
            b = (k - 1) * 3
            F += [[b + j, b + 1 + j, b + 4 + j, b + 3 + j] for j in range(2)]
    m.strip(V, F, col, 'matte')
    m.strip([(x, y - 0.012, z) for x, y, z in V], [f[::-1] for f in F], soften(col, 'ink', 0.15), 'matte')


def potted(m, r, h):
    m.lathe([(0, 0), (r * 0.7, 0), (r * 0.94, h - 0.16), (r * 1.06, h - 0.15), (r * 1.08, h), (r * 0.95, h), (r * 0.92, h - 0.07)], O, 'terracotta', 'toy', seg=14, sharp=40, ends=(True, False))
    m.lathe([(r * 0.79, h * 0.33), (r * 0.8, h * 0.33), (r * 0.875, h * 0.62), (r * 0.86, h * 0.62)], O, 'cream', 'toy', seg=14, sharp=40, ends=(False, False), scale=(1.03, 1, 1.03))
    m.cyl(r * 0.94, r * 0.94, 0.03, (0, h - 0.07, 0), SOIL, 'matte', seg=14, bevel=0)


def flowerpot(m):
    potted(m, 0.36, 0.44)
    for i, (a, c, h) in enumerate(((0.5, 'pink', 0.74), (2.6, 'yellow', 0.82), (4.6, 'pink', 0.68))):
        x, z = math.sin(a) * 0.17, math.cos(a) * 0.17
        tube(m, [(x * 0.5, 0.38, z * 0.5), (x, 0.55, z), (x * 1.1, h, z * 1.1)], 0.02, 'leaf', 'matte', seg=4, smooth=1)
        for k in range(m.d(5, 4)):
            b = math.tau * k / m.d(5, 4)
            m.sphere(0.085, (x * 1.1 + math.cos(b) * 0.1, h, z * 1.1 + math.sin(b) * 0.1), c, 'matte', seg=5, scale=(1, 0.6, 1))
        m.sphere(0.07, (x * 1.1, h + 0.03, z * 1.1), 'orange' if c == 'yellow' else 'butter', 'matte', seg=5, scale=(1, 0.8, 1))
        leaf(m, (x * 0.4, 0.42, z * 0.4), a + 0.9, 0.12, 0.34, 0.09, 'leaf')


def plant(m):
    potted(m, 0.52, 0.72)
    n = 7
    for i in range(n):
        leaf(m, (0, 0.62, 0), math.tau * i / n, 0.55, 0.95, 0.24, 'leaf' if i % 2 else 'grass')
    for i in range(5):
        leaf(m, (0, 0.72, 0), math.tau * i / 5 + 0.4, 0.95, 0.62, 0.2, 'grass' if i % 2 else 'green')


def gear(m):
    m.bevel_steps = 1
    m.box(0.9, 0.2, 0.66, (0, 0.1, 0), 'wood', bevel=0.05)
    m.box(0.26, 1.5, 0.2, (0, 0.78, -0.2), 'wood', bevel=0.05)
    with m.node('spin', (0, 1.55, 0)):
        n = 12
        m.lathe([(0.3, -0.13), (1.14, -0.13), (1.22, -0.06), (1.22, 0.06), (1.14, 0.13), (0.98, 0.13), (0.94, 0.07), (0.3, 0.07)], (0, 1.55, 0.02), 'orange', seg=22, sharp=40, rot=FLAT, ends=(False, False))
        for k in range(n):
            a = math.tau * (k + 0.5) / n
            m.box(0.34, 0.32, 0.3, (math.cos(a) * 1.33, 1.55 + math.sin(a) * 1.33, 0.02), 'wood', bevel=0.06, rot=(0, 0, a), grid=2)
        for k in range(5):
            a = math.tau * k / 5 + 0.3
            m.cyl(0.17, 0.17, 0.03, (math.cos(a) * 0.65, 1.55 + math.sin(a) * 0.65, 0.09), 'navy', seg=12, bevel=0, rot=FLAT)
        m.cyl(0.34, 0.34, 0.36, (0, 1.55, 0.03), 'silver', 'toy', seg=16, bevel=0.05, rot=FLAT)
        m.sphere(0.13, (0, 1.55, 0.21), 'yellow', seg=9, scale=(1, 1, 0.6))


def cog(m):
    m.bevel_steps = 1
    m.cyl(0.34, 0.4, 0.14, (0, 0.07, 0), 'wood', seg=16, bevel=0.03)
    with m.node('spin', (0, 0.3, 0)):
        n = 9
        m.cyl(0.62, 0.62, 0.24, (0, 0.3, 0), 'silver', seg=18, bevel=0.05)
        for k in range(n):
            a = math.tau * k / n
            m.box(0.25, 0.22, 0.24, (math.cos(a) * 0.7, 0.3, math.sin(a) * 0.7), 'silver', bevel=0.045 if m.hi else 0, rot=(0, -a, 0), grid=2)
        for k in range(5):
            a = math.tau * k / 5
            m.cyl(0.085, 0.085, 0.012, (math.cos(a) * 0.4, 0.425, math.sin(a) * 0.4), 'slate', seg=10, bevel=0)
        m.lathe([(0.2, 0.4), (0.2, 0.47), (0.14, 0.52), (0, 0.53)], O, 'yellow', seg=14, sharp=50, ends=(False, False))


def wallclock(m):
    m.bevel_steps = 1
    m.box(1.14, 0.18, 0.76, (0, 0.09, 0), 'oak', bevel=0.05)
    m.box(0.94, 0.72, 0.6, (0, 0.5, 0), 'wood', bevel=0.05)
    m.cyl(0.62, 0.62, 0.62, (0, 1.28, 0), 'wood', seg=20, bevel=0.05, rot=FLAT)
    m.torus(0.5, 0.05, (0, 1.28, 0.31), 'oak', seg=20, rseg=5)
    m.cyl(0.48, 0.48, 0.05, (0, 1.28, 0.31), 'cream', seg=20, bevel=0, rot=FLAT)
    for k in range(12):
        a = math.tau * k / 12
        m.cyl(0.036 if k % 3 == 0 else 0.022, 0.036 if k % 3 == 0 else 0.022, 0.02, (math.sin(a) * 0.38, 1.28 + math.cos(a) * 0.38, 0.34), 'ink', seg=6, bevel=0, caps=True, rot=FLAT)
    m.box(0.045, 0.24, 0.02, (0.09, 1.2, 0.35), 'ink', bevel=0, rot=(0, 0, 0.85))
    m.star(0.17, 0.06, (0, 0.5, 0.31), 'yellow', 'orange', detail=2)
    m.sphere(0.1, (0, 1.96, 0), 'yellow', seg=8)
    with m.node('hand', (0, 1.28, 0.37)):
        m.box(0.05, 0.36, 0.02, (0, 1.42, 0.37), 'ink', bevel=0)
        m.sphere(0.045, (0, 1.28, 0.37), 'orange', seg=8, scale=(1, 1, 0.5))


def stairs(m):
    n = 8
    for i in range(n):
        a = -0.3 + i * 0.36
        y = 0.16 + i * 0.29
        V = []
        for yy in (y - 0.2, y):
            for r, da in ((0.22, -0.2), (1.2, -0.2), (1.24, 0.0), (1.2, 0.2), (0.22, 0.2)):
                V.append((math.sin(a + da) * r, yy, math.cos(a + da) * r))
        f = [[4, 3, 2, 1, 0], [5, 6, 7, 8, 9]] + [[j, (j + 1) % 5, 5 + (j + 1) % 5, 5 + j] for j in range(5)]
        m.solid(V, f, O, 'oak', 'plank', smooth_angle=30)
        R = []
        for r, da in ((0.42, -0.19), (1.0, -0.19), (1.0, 0.19), (0.42, 0.19)):
            R.append((math.sin(a + da) * r, y + 0.014, math.cos(a + da) * r))
        m.strip(R, [[0, 1, 2, 3]], 'purple', 'matte')
        if i % 2 == 0:
            x, z = math.sin(a) * 1.16, math.cos(a) * 1.16
            m.cyl(0.05, 0.05, 0.62, (x, y + 0.31, z), 'wood', seg=8, bevel=0)
    m.cyl(0.21, 0.24, 2.9, (0, 1.45, 0), 'wood', seg=14, bevel=0.03)
    m.sphere(0.27, (0, 3.0, 0), 'yellow', seg=12)
    tube(m, [(math.sin(-0.3 + i * 0.36) * 1.16, 0.8 + i * 0.29, math.cos(-0.3 + i * 0.36) * 1.16) for i in range(n - 1)], 0.075, 'wood', seg=7, smooth=2)


def screen(m):
    H, w = 2.4, 0.75
    for i in range(4):
        x = -1.5 + i * w
        with m.node(f'panel_{i}', (x, 0, 0)):
            m.box(w - 0.08, H - 0.1, 0.03, (x + w / 2, H / 2, 0), 'butter', 'glow', bevel=0, grid=3)
            for dx in (0.03, w - 0.03):
                m.box(0.06, H, 0.075, (x + dx, H / 2, 0), 'oak', 'glow', bevel=0, grid=3)
            for y in (0.04, H * 0.5, H - 0.04):
                m.box(w - 0.06, 0.07, 0.07, (x + w / 2, y, 0), 'oak', 'glow', bevel=0, grid=3)


def chest(m):
    m.box(1.34, 0.62, 0.86, (0, 0.33, 0), 'oak', 'plank', bevel=0.05)
    m.box(1.2, 0.04, 0.72, (0, 0.645, 0), 'purple', 'fabric', bevel=0)
    m.sphere(0.2, (0.2, 0.62, 0.05), 'yellow', 'glow', seg=10, scale=(1.9, 0.5, 1.2))
    for x in (-0.46, 0.46):
        m.box(0.13, 0.66, 0.92, (x, 0.33, 0), 'wood', bevel=0.035, grid=2)
    for x in (1, -1):
        for z in (1, -1):
            m.box(0.12, 0.12, 0.12, (0.64 * x, 0.08, 0.41 * z), 'yellow', bevel=0.035, grid=2)
    with m.node('lid', (0, 0.66, -0.43)):
        def arc(r):
            return [(r * math.cos(math.pi * k / 10), r * 0.8 * math.sin(math.pi * k / 10)) for k in range(11)]
        side = (0, math.pi / 2, 0)
        m.prism(arc(0.43), 1.34, (0, 0.66, 0), 'oak', 'plank', bevel=0.03, rot=side)
        for x in (-0.46, 0.46):
            m.prism(arc(0.465), 0.13, (x, 0.655, 0), 'wood', bevel=0.02, rot=side)
        m.box(0.3, 0.3, 0.09, (0, 0.66, 0.45), 'yellow', bevel=0.045, grid=2)
        m.sphere(0.05, (0, 0.68, 0.5), 'ink', seg=8, scale=(1, 1, 0.4))
        m.box(0.035, 0.09, 0.02, (0, 0.62, 0.5), 'ink', bevel=0)


def star(m):
    m.lathe([(0, 0), (0.2, 0), (0.21, 0.05), (0.09, 0.11), (0.045, 0.16), (0.045, 0.3), (0, 0.3)], O, 'plum', seg=12, sharp=50)
    for name, a, b, mat in (('star', 'silver', 'steel', 'toy'), ('lit', 'yellow', 'orange', 'glow')):
        with m.node(name, (0, 0.52, 0)):
            m.star(0.31, 0.2, (0, 0.52, 0), a, b, mat, detail=2)
    m.torus(0.05, 0.016, (0, 0.86, 0), 'plum', seg=10, rseg=4)
    m.spare('star')


def lantern(m):
    def six(r, y):
        return [(r * math.sin(math.tau * (k + 0.5) / 6), y, r * math.cos(math.tau * (k + 0.5) / 6)) for k in range(6)]
    m.lathe([(0, 0), (1.5, 0), (1.5, 0.16), (1.42, 0.24), (1.3, 0.26), (1.28, 0.4), (1.2, 0.46), (0, 0.46)], O, 'navy', seg=30, sharp=45)
    m.torus(1.4, 0.05, (0, 0.27, 0), 'yellow', seg=36, rseg=6, rot=FLAT)
    for x, y, z in six(1.06, 0):
        m.cyl(0.085, 0.085, 2.5, (x, 1.7, z), 'navy', seg=10, bevel=0)
        for yy in (0.52, 2.9):
            m.sphere(0.135, (x, yy, z), 'yellow', seg=10)
    for y in (0.52, 2.9):
        for k in range(6):
            a, b = six(1.06, y)[k], six(1.06, y)[(k + 1) % 6]
            ang = math.tau * (k + 1) / 6
            m.box(1.0, 0.14, 0.12, tuple((p + q) / 2 for p, q in zip(a, b)), 'navy', bevel=0.03, rot=(0, ang, 0), grid=2)
    with m.node('glass', (0, 0.6, 0)):
        for k in range(6):
            a = math.tau * (k + 1) / 6
            r = 1.06 * math.cos(math.pi / 6)
            m.box(0.92, 2.3, 0.04, (math.sin(a) * r, 1.71, math.cos(a) * r), 'white', 'accent', bevel=0, rot=(0, a, 0), grid=3)
    with m.node('core', (0, 0.5, 0)):
        m.lathe([(0, 0.46), (0.42, 0.46), (0.4, 0.72), (0.3, 0.78), (0, 0.8)], O, 'cream', seg=18, sharp=60)
        flame(m, (0, 0.8, 0), 1.75, 0.52, seg=18)
    with m.node('roof', (0, 2.95, 0)):
        prof = ((1.45, 2.98), (1.38, 3.1), (1.12, 3.5), (0.78, 3.86), (0.4, 4.1), (0.24, 4.16))
        rings = [six(r, y) for r, y in prof]
        V = [p for q in rings for p in q]
        F = [[a * 6 + k, a * 6 + (k + 1) % 6, a * 6 + 6 + (k + 1) % 6, a * 6 + 6 + k] for a in range(len(prof) - 1) for k in range(6)] + [[5, 4, 3, 2, 1, 0], [30 + k for k in range(6)]]
        m.solid(V, F, O, 'purple', 'toy', smooth_angle=30)
        for k in range(6):   # a yellow rib down each corner
            tube(m, [(rings[i][k][0] * 1.0, rings[i][k][1] + 0.02, rings[i][k][2] * 1.0) for i in range(len(prof))], 0.05, 'yellow', seg=6, smooth=2)
            m.sphere(0.09, rings[0][k], 'yellow', seg=8)
        m.lathe([(0.27, 4.12), (0.27, 4.24), (0.12, 4.32), (0, 4.34)], O, 'yellow', seg=14, sharp=50, ends=(False, False))
        m.torus(0.24, 0.06, (0, 4.56, 0), 'navy', seg=20, rseg=7)
    m.marker('halo', (0, 1.8, 0))


tb.run_many({'barrel': barrel, 'jam_jar': jar, 'crate': crate, 'sack': sack, 'rug_round': rug, 'rug_long': lambda m: rug(m, True), 'wall_sconce': sconce, 'kettle_stove': kettle,
             'anvil': anvil, 'pedestal_book': pedestal, 'bookshelf': shelf, 'book_stack': stack, 'reading_lamp': lamp, 'flowerpot': flowerpot, 'potted_plant': plant,
             'big_wall_gear': gear, 'cog_floor': cog, 'wall_clock': wallclock, 'stairs_spiral': stairs, 'paper_door_screen': screen, 'treasure_chest': chest, 'lantern_star': star, 'great_lantern': lantern},
            budget={'barrel': 900, 'jam_jar': 1500, 'crate': 400, 'sack': 600, 'rug_round': 300, 'rug_long': 300, 'wall_sconce': 400, 'kettle_stove': 1200, 'anvil': 1000, 'pedestal_book': 1200,
                    'bookshelf': 2000, 'book_stack': 500, 'reading_lamp': 500, 'flowerpot': 900, 'potted_plant': 1200, 'big_wall_gear': 1800, 'cog_floor': 800, 'wall_clock': 1000,
                    'stairs_spiral': 2000, 'paper_door_screen': 300, 'treasure_chest': 1200, 'lantern_star': 600, 'great_lantern': 6000})

"""Things to collect, ride and ring, at the sizes the game already uses (models.ts and rooftops.ts), so what Bobbin
stands on never moves: platforms have their top at y = 0 and start at x = 0."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _book import CREAM, EAR, FLAT, LYING, beads, crescent, eyes, foot, mix, rod, smile  # noqa: E402
import toybrick as tb  # noqa: E402

DARK = mix('wood', 'ink', 0.25)
STRAW = mix('yellow', 'oak', 0.35)


# ------------------------------------------------------------------ to collect
def coin(m, faded):
    """Moon on one side, a smiling dragon on the other. The faded one marks a coin found before."""
    gold, edge = ('cream', 'sand') if faded else ('yellow', 'orange')
    m.lathe([(0, -0.05), (0.33, -0.05), (0.345, -0.075), (0.415, -0.075), (0.44, -0.05), (0.44, 0.05), (0.415, 0.075), (0.345, 0.075), (0.33, 0.05), (0, 0.05)], (0, 0, 0), edge, 'shiny', seg=32, rot=FLAT, sharp=35)
    for s in (-1, 1):
        m.cyl(0.33, 0.33, 0.012, (0, 0, 0.052 * s), gold, 'shiny', seg=26, rot=FLAT, bevel=0)
    for i in range(m.d(16, 0)):
        a = math.tau * i / 16
        m.sphere(0.028, (0.437 * math.cos(a), 0.437 * math.sin(a), 0), gold, 'shiny', seg=5, scale=(1, 1, 1.7))
    # A dragon's face: horns swept in, a crest, a frill of points behind each cheek, and a wide smile
    ink = 'stone' if faded else 'ink'
    m.sphere(0.175, (0, 0.03, 0.055), edge, 'shiny', seg=18, scale=(1.02, 0.95, 0.22))
    m.sphere(0.135, (0, -0.1, 0.07), edge, 'shiny', seg=14, scale=(1.2, 0.72, 0.3))
    for s in (-1, 1):
        beads(m, [(0.085 * s, 0.15, 0.06), (0.09 * s, 0.22, 0.06), (0.055 * s, 0.285, 0.06)], 0.034, edge, 'shiny', 6, r2=0.014)
        for a, l in ((0.5, 1.5), (0.0, 1.8), (-0.5, 1.5)):
            m.sphere(0.05, (0.215 * math.cos(a) * s, 0.02 + 0.215 * math.sin(a), 0.055), edge, 'shiny', seg=7, scale=(l, 0.62, 0.4), rot=(0, 0, a * s))
        m.sphere(0.036, (0.075 * s, 0.06, 0.092), ink, 'shiny', seg=9, scale=(0.9, 1.25, 0.4))
        m.sphere(0.012, (0.03 * s, -0.055, 0.112), ink, 'shiny', seg=5, scale=(1, 1, 0.5))
    smile(m, 0, -0.095, 0.108, 0.06, ink, 0.15)
    # And on the back, the moon with three stars
    crescent(m, 0.22, 0.05, (-0.02, 0, -0.068), edge, 'shiny')
    for x, y in ((0.12, 0.12), (0.2, -0.04), (0.08, -0.06)):
        m.sphere(0.03, (x, y, -0.06), edge, 'shiny', seg=8, scale=(1, 1, 0.6))


def page(m):
    """A story page with a picture of an egg, curling at one corner, with a teal ribbon."""
    with m.node('sheet', (0, 0, 0)):
        n, w, h, t = m.d(8, 4), 0.64, 0.84, 0.028
        V, F = [], []
        bend = lambda u: 0.055 * math.sin(u * 4)  # noqa: E731
        for face in (1, -1):
            for i in range(n + 1):
                u = -w / 2 + w * i / n
                for y in (-h / 2, h / 2):
                    V.append((u, y, bend(u) + t / 2 * face))
        k = 2 * (n + 1)
        for i in range(n):
            a = 2 * i
            F += [(a, a + 2, a + 3, a + 1), (k + a, k + a + 1, k + a + 3, k + a + 2), (a, k + a, k + a + 2, a + 2), (a + 1, a + 3, k + a + 3, k + a + 1)]
        F += [(0, 1, k + 1, k), (2 * n, k + 2 * n, k + 2 * n + 1, 2 * n + 1)]
        m.solid(V, F, (0, 0, 0), 'paper', 'card', smooth_angle=40)
        on = lambda x, y, lift=0.02: (x, y, bend(x) + t / 2 + lift)  # noqa: E731
        m.sphere(0.2, on(-0.01, 0.1, 0.0), 'sky', 'card', seg=22, scale=(1, 1, 0.34))
        m.sphere(0.115, on(-0.01, 0.1, 0.055), 'orange', 'toy', seg=16, scale=(0.82, 1.08, 0.24))
        for x, y in ((-0.05, 0.14), (0.03, 0.1), (-0.02, 0.05)):
            m.sphere(0.018, on(x, y, 0.08), 'butter', 'toy', seg=7, scale=(1, 1, 0.4))
        for y, l in ((-0.18, 0.4), (-0.25, 0.4), (-0.32, 0.26)):
            pts = [on(-0.2 + l * i / 6, y + 0.008 * (-1) ** i, 0.003) for i in range(7)]
            beads(m, pts, 0.013, 'teal', 'card', 6)
        m.prism([(-0.035, 0), (0.035, 0), (0.035, -0.32), (0, -0.27), (-0.035, -0.32)], 0.02, (0.22, 0.47, bend(0.22) + 0.03), 'red', 'fabric', bevel=0.006)


def acorn(m):
    m.lathe([(0, -0.16), (0.022, -0.145), (0.075, -0.1), (0.112, -0.02), (0.115, 0.05), (0, 0.06)], (0, 0, 0), 'oak', 'shiny', seg=16, sharp=80)
    m.lathe([(0.105, 0.03), (0.138, 0.045), (0.13, 0.09), (0.08, 0.135), (0, 0.145)], (0, 0, 0), 'wood', 'matte', seg=16, sharp=70)
    rod(m, (0, 0.13, 0), (0.015, 0.2, 0), 0.016, DARK, 'matte', seg=6)


def seed(m):
    m.sphere(0.2, (0, 0, 0), 'wood', 'toy', seg=18, scale=(0.78, 1.15, 0.62))
    for x in (-0.07, 0, 0.07):
        m.sphere(0.018, (x, -0.01, 0.112 - abs(x) * 0.25), 'butter', 'toy', seg=8, scale=(1, 8.5 - abs(x) * 25, 0.8))
    rod(m, (0, 0.2, 0), (0, 0.3, 0), 0.016, 'leaf', 'toy', seg=6)
    for s in (-1, 1):
        m.sphere(0.075, (0.07 * s, 0.33, 0), 'green', 'toy', seg=10, scale=(1.2, 0.55, 0.35), rot=(0, 0, 0.5 * s))


def berry(m):
    m.sphere(0.22, (0, 0, 0), 'blue', 'jelly', seg=22)
    m.sphere(0.05, (0.085, 0.1, 0.16), 'white', 'shiny', seg=9, scale=(1.2, 0.8, 0.5))
    m.sphere(0.025, (0.13, 0.03, 0.17), 'white', 'shiny', seg=7, scale=(1, 1, 0.5))
    m.star(0.14, 0.05, (0, 0.215, 0), 'leaf', 'leaf', 'toy', rot=(math.pi / 2, 0, 0), detail=2)
    rod(m, (0, 0.22, 0), (0.02, 0.32, 0), 0.016, 'leaf', 'toy', seg=6)


def dandelion(m):
    beads(m, [(0, -0.45, 0), (0.015, -0.25, 0), (0, -0.02, 0)], 0.018, 'leaf', 'toy', 7)
    m.sphere(0.09, (0, 0.1, 0), 'butter', 'fabric', seg=10)
    k = m.d(34, 16)
    for i in range(k):
        y = 1 - 2 * (i + 0.5) / k
        r, a = math.sqrt(1 - y * y), i * 2.39996
        d = (r * math.cos(a), y, r * math.sin(a))
        rod(m, tuple(c * 0.06 + (0.1 if j == 1 else 0) for j, c in enumerate(d)), tuple(c * 0.22 + (0.1 if j == 1 else 0) for j, c in enumerate(d)), 0.006, 'cream', 'fabric', seg=4)
        m.sphere(0.036, tuple(c * 0.235 + (0.1 if j == 1 else 0) for j, c in enumerate(d)), 'white', 'fabric', seg=6)


# ------------------------------------------------------------------ to ring, light and reach
def spool(m):
    """A cotton reel on a peg. `thread` is accent: grey, then red once Bobbin has been by."""
    rod(m, (0, 0, 0), (0, 1.0, 0), 0.055, 'wood', 'toy', seg=10)
    m.cyl(0.2, 0.24, 0.09, (0, 0.045, 0), 'wood', 'toy', seg=18, bevel=0.025)
    with m.node('reel', (0, 1.15, 0)):
        for y in (-0.2, 0.2):
            m.lathe([(0, -0.04), (0.24, -0.04), (0.275, -0.02), (0.275, 0.02), (0.24, 0.04), (0, 0.04)], (0, 1.15 + y, 0), 'oak', 'toy', seg=24, sharp=50)
        m.cyl(0.07, 0.07, 0.02, (0, 1.4, 0), DARK, 'matte', seg=14, bevel=0)
        with m.node('thread', (0, 1.15, 0)):
            for i in range(m.d(6, 4)):
                k = m.d(6, 4)
                m.torus(0.178, 0.17 / k + 0.004, (0, 1.15 + (i - (k - 1) / 2) * 0.32 / k, 0), 'white', 'accent', seg=20, rseg=5, rot=LYING)
            m.cyl(0.18, 0.18, 0.3, (0, 1.15, 0), 'silver', 'accent', seg=20, bevel=0)


def bell_shape(m, y, s, col='yellow'):
    m.lathe([(0, 0), (0.06 * s, -0.01 * s), (0.15 * s, -0.06 * s), (0.2 * s, -0.17 * s), (0.225 * s, -0.36 * s), (0.27 * s, -0.47 * s), (0.335 * s, -0.54 * s), (0.335 * s, -0.575 * s), (0.28 * s, -0.575 * s), (0.2 * s, -0.4 * s), (0, -0.34 * s)], (0, y, 0), col, 'shiny', seg=26, sharp=45)
    m.torus(0.225 * s, 0.018 * s, (0, y - 0.33 * s, 0), 'orange', 'shiny', seg=24, rseg=6, rot=LYING)
    rod(m, (0, y - 0.32 * s, 0), (0, y - 0.6 * s, 0), 0.022 * s, 'teal', 'toy', seg=7)
    m.sphere(0.075 * s, (0, y - 0.63 * s, 0), 'teal', 'toy', seg=12)


def bell(m):
    for x in (-0.48, 0.48):
        m.box(0.16, 2.35, 0.17, (x, 1.18, 0), 'oak', 'plank', bevel=0.035, grid=99)
        m.box(0.3, 0.16, 0.32, (x, 0.08, 0), 'stone', 'matte', bevel=0.04, grid=99)
        rod(m, (x, 1.75, 0), (x * 0.45, 2.24, 0), 0.05, 'wood', 'toy', seg=8)
    m.box(1.3, 0.14, 0.3, (0, 2.36, 0), 'wood', 'plank', bevel=0.035, grid=99)
    # A little tiled roof with a rounded ridge
    m.gable_roof(1.2, 0.72, 2.43, 0.52, 'terracotta', overhang=0.16, thick=0.1, ridge='brick')
    m.gable_end(1.14, 2.43, 0.46, 0.3, 'cream', depth=0.06)
    m.sphere(0.09, (0, 3.06, 0), 'yellow', 'shiny', seg=12)
    with m.node('swing', (0, 2.27, 0)):
        bell_shape(m, 2.24, 1.05)
    beads(m, [(0.31, 2.25, 0.12), (0.32, 1.7, 0.14), (0.31, 1.15, 0.12), (0.32, 0.88, 0.13)], 0.022, 'cream', 'fabric', 7)
    m.sphere(0.055, (0.32, 0.84, 0.13), 'red', 'fabric', seg=9, scale=(1, 1.2, 1))


def gong(m):
    for x in (-0.85, 0.85):
        # Posts of stacked little pillows
        for i, c in enumerate(('purple', 'lilac', 'purple', 'lilac', 'purple')):
            m.box(0.42, 0.46, 0.42, (x, 0.25 + i * 0.48, 0), c, 'fabric', bevel=0.15, grid=99)
        m.sphere(0.17, (x, 2.63, 0), 'yellow', 'shiny', seg=14)
    m.cyl(0.11, 0.11, 1.86, (0, 2.37, 0), 'oak', 'toy', seg=14, rot=(0, 0, math.pi / 2), bevel=0.03)
    with m.node('swing', (0, 2.35, 0)):
        for x in (-0.3, 0.3):
            rod(m, (x, 2.35, 0), (x, 1.85, 0), 0.028, 'cream', 'fabric', seg=7)
        m.lathe([(0, -0.03), (0.62, -0.03), (0.7, -0.09), (0.74, -0.05), (0.74, 0.02), (0.69, 0.06), (0.62, 0.045), (0.46, 0.05), (0.44, 0.075), (0.27, 0.085), (0.24, 0.13), (0, 0.15)], (0, 1.3, 0), 'yellow', 'shiny', seg=36, sharp=45, rot=FLAT)
        m.torus(0.7, 0.05, (0, 1.3, 0.0), 'orange', 'shiny', seg=36, rseg=8)
        crescent(m, 0.13, 0.05, (0, 1.3, 0.155), 'orange', 'shiny')


def lantern(m):
    """A paper lantern on a bracket. `paper` is accent: cream, warming to butter as the game lights it."""
    m.cyl(0.1, 0.13, 0.08, (-0.35, 0.04, -0.35), 'slate', 'metal', seg=14, bevel=0.02)
    rod(m, (-0.35, 0, -0.35), (-0.35, 1.5, -0.35), 0.042, 'slate', 'metal', seg=9)
    m.sphere(0.062, (-0.35, 1.53, -0.35), 'orange', 'metal', seg=10)
    beads(m, [(-0.35, 1.18, -0.35), (-0.3, 1.38, -0.34), (-0.14, 1.5, -0.32), (0.04, 1.5, -0.3), (0.08, 1.42, -0.3)], 0.024, 'slate', 'metal', 7)
    with m.node('swing', (0.08, 1.42, -0.3)):
        c = (0.08, 1.42, -0.3)
        rod(m, c, (c[0], c[1] - 0.13, c[2]), 0.012, DARK, 'matte', seg=5)
        for dy in (-0.15, -0.76):
            m.lathe([(0, -0.035), (0.13, -0.035), (0.145, -0.012), (0.145, 0.012), (0.13, 0.035), (0, 0.035)], (c[0], c[1] + dy, c[2]), 'orange', 'card', seg=18, sharp=50)
        beads(m, [(c[0], c[1] - 0.79, c[2]), (c[0], c[1] - 0.92, c[2])], 0.022, 'red', 'fabric', 7, r2=0.04)
        with m.node('paper', (c[0], c[1] - 0.455, c[2])):
            ribs = 7
            prof = [(0.12, 0)]
            for i in range(ribs):
                for k in range(1, 4):
                    t = (i + k / 3) / ribs
                    prof.append((0.12 + 0.165 * math.sin(math.pi * t) ** 0.75 - (0.014 if k == 3 else 0), 0.57 * t))
            m.lathe(prof, (c[0], c[1] - 0.74, c[2]), 'white', 'accent', seg=22, sharp=80)


def clue_stone(m):
    """The game draws the clue on its own round plaque, at (0, 0.45, 0.18)."""
    m.sphere(0.45, (0, 0.42, -0.08), 'stone', 'matte', seg=22, scale=(0.98, 1.05, 0.5))
    m.torus(0.315, 0.045, (0, 0.45, 0.145), mix('stone', 'white', 0.35), 'matte', seg=28, rseg=8)
    m.cyl(0.3, 0.3, 0.03, (0, 0.45, 0.135), 'cream', 'matte', seg=26, rot=FLAT, bevel=0)
    for x, y, z, r in ((-0.3, 0.76, 0.02, 0.17), (-0.16, 0.86, 0.0, 0.12), (0.33, 0.08, 0.12, 0.13)):
        m.sphere(r, (x, y, z), 'leaf', 'matte', seg=10, scale=(1.1, 0.5, 0.8))
    for x, c in ((-0.36, 'pink'), (0.4, 'yellow')):
        rod(m, (x, 0, 0.16), (x * 1.04, 0.17, 0.18), 0.012, 'leaf', 'matte', seg=5)
        for k in range(5):
            a = math.tau * k / 5
            m.sphere(0.034, (x * 1.04 + 0.042 * math.cos(a), 0.19 + 0.042 * math.sin(a), 0.19), c, 'toy', seg=6, scale=(1, 1, 0.5))
        m.sphere(0.024, (x * 1.04, 0.19, 0.205), 'butter', 'toy', seg=6)
    m.sphere(0.12, (0.24, 0.05, 0.2), mix('stone', 'white', 0.2), 'matte', seg=9, scale=(1.2, 0.6, 0.9))


# ------------------------------------------------------------------ to ride
def snail(m):
    """Two tiles long: the shell's flat board is what Bobbin stands on (top at y = 0)."""
    with m.node('snail', (1, 0, 0)):
        m.box(1.9, 0.09, 0.95, (1, -0.045, 0), 'peach', 'plank', bevel=0.035, grid=99)
        for x in (0.2, 1.8):
            m.box(0.08, 0.05, 0.96, (x, -0.1, 0), 'wood', 'toy', bevel=0.015, grid=99)
        m.sphere(0.78, (1, -0.66, 0), 'oak', 'toy', seg=28, scale=(1, 0.8, 0.66))
        for s in (1, -1):
            # The shell's swirl, on both sides
            sp, turns = [], 2.4
            for i in range(m.d(44, 20)):
                t = i / (m.d(44, 20) - 1)
                R, a = 0.62 * (1 - t) + 0.05, t * turns * math.tau + 0.6
                x, y = R * math.cos(a), R * math.sin(a) * 0.8
                sp.append((1 + x, -0.66 + y, s * 0.515 * math.sqrt(max(0.05, 1 - (x / 0.78) ** 2 - (y / 0.624) ** 2)) + s * 0.012))
            beads(m, sp, 0.05, 'brick', 'toy', 7, r2=0.03)
        # A long soft foot
        beads(m, [(-0.3, -1.3, 0), (0.2, -1.22, 0), (1.0, -1.17, 0), (1.8, -1.17, 0), (2.1, -1.08, 0)], lambda t: 0.07 + 0.17 * min(1, t * 2.4), 'mint', 'toy', 14)
    with m.node('head', (2.05, -1.05, 0)):
        beads(m, [(2.02, -1.12, 0), (2.2, -0.98, 0), (2.26, -0.78, 0)], 0.21, 'mint', 'toy', 14, r2=0.2)
        m.sphere(0.265, (2.27, -0.68, 0.02), 'mint', 'toy', seg=20)
        for z in (-0.09, 0.11):
            beads(m, [(2.27, -0.48, z), (2.3, -0.32, z * 1.4), (2.38, -0.22, z * 1.7)], 0.032, mix('mint', 'leaf', 0.4), 'toy', 7)
            m.sphere(0.055, (2.39, -0.2, z * 1.75), mix('mint', 'leaf', 0.4), 'toy', seg=9)
        # Sleepy eyes on the side we see, with a smile
        for x in (2.2, 2.42):
            m.torus(0.05, 0.013, (x, -0.63, 0.262 - abs(x - 2.27) * 0.32), 'ink', 'matte', seg=10, rseg=5, arc=2.4, rot=(0, (x - 2.27) * 1.6, math.pi + 0.37))
        smile(m, 2.32, -0.74, 0.272, 0.045)
        for x in (2.12, 2.47):
            m.sphere(0.042, (x, -0.73, 0.24 - abs(x - 2.27) * 0.32), 'pink', 'matte', seg=7, scale=(1, 0.7, 0.4))


def cart(m):
    """The hay cart, three tiles long, deck at y = 0. `wheel_a` and `wheel_b` turn."""
    m.box(3.1, 0.12, 1.3, (1.5, -0.06, 0), 'oak', 'plank', bevel=0.035, grid=99)
    for z in (-0.6, 0.6):
        for y in (-0.22, -0.42):
            m.box(2.95, 0.16, 0.1, (1.5, y, z), 'red', 'plank', bevel=0.03, grid=99)
        for x in (0.12, 1.0, 2.0, 2.88):
            m.box(0.12, 0.46, 0.13, (x, -0.31, z * 1.02), 'wood', 'toy', bevel=0.03, grid=99)
    for x in (0.06, 2.94):
        m.box(0.1, 0.4, 1.2, (x, -0.3, 0), 'red', 'plank', bevel=0.03, grid=99)
    for i, (x, y, r) in enumerate(((0.55, 0.1, 0.34), (0.95, 0.18, 0.4), (1.4, 0.12, 0.36), (1.8, 0.05, 0.28))):
        m.sphere(r, (x, y, -0.52), (STRAW, mix('yellow', 'oak', 0.2))[i % 2], 'fabric', seg=12, scale=(1.15, 0.8, 0.55))
    rod(m, (2.9, -0.35, 0), (3.6, -0.5, 0), 0.05, 'wood', 'toy', seg=8)
    m.torus(0.1, 0.028, (3.68, -0.52, 0), 'silver', 'metal', seg=14, rseg=6)
    for nm, x in (('wheel_a', 0.55), ('wheel_b', 2.45)):
        rod(m, (x, -0.6, -0.7), (x, -0.6, 0.7), 0.05, DARK, 'toy', seg=8)
        with m.node(nm, (x, -0.6, 0)):
            for z in (-0.74, 0.74):
                m.torus(0.33, 0.062, (x, -0.6, z), 'wood', 'toy', seg=24, rseg=8)
                for i in range(6):
                    a = math.tau * i / 6
                    rod(m, (x, -0.6, z), (x + 0.32 * math.cos(a), -0.6 + 0.32 * math.sin(a), z), 0.03, 'oak', 'toy', seg=6)
                m.cyl(0.085, 0.085, 0.14, (x, -0.6, z), 'yellow', 'toy', seg=14, rot=FLAT, bevel=0.025)


def paper_boat(m, little):
    """A folded paper boat, three tiles of deck at y = 0."""
    with m.node('boat', (1.5, 0, 0)):
        # Two folded sides that lean out, joined at the bow and stern
        for s in (1, -1):
            V = [(0.4, -0.78, 0.18 * s), (2.6, -0.78, 0.18 * s), (3.62, 0.36, 0.05 * s), (2.95, 0.02, 0.62 * s), (0.05, 0.02, 0.62 * s), (-0.62, 0.36, 0.05 * s)]
            V += [(x, y, z - 0.07 * s) for x, y, z in V]
            F = [(0, 1, 3, 4), (1, 2, 3), (0, 4, 5)]
            F += [tuple(i + 6 for i in reversed(f)) for f in F]
            ring = (0, 1, 2, 3, 4, 5)
            F += [(ring[i], ring[(i + 1) % 6], ring[(i + 1) % 6] + 6, ring[i] + 6) for i in range(6)]
            m.solid(V, F, (0, 0, 0), 'paper', 'card', smooth_angle=20)
            m.box(2.55, 0.12, 0.03, (1.5, -0.33, 0.49 * s), 'teal', 'card', bevel=0.012, grid=99, rot=(-0.5 * s, 0, 0))
        m.box(2.25, 0.1, 0.34, (1.5, -0.76, 0), 'cream', 'card', bevel=0.03, grid=99)
        m.box(2.75, 0.09, 1.06, (1.5, -0.045, 0), 'butter', 'card', bevel=0.03, grid=99)
        if not little:
            m.prism([(-0.72, 0), (0.72, 0), (0, 1.3)], 0.07, (1.5, 0.0, -0.44), 'paper', 'card', bevel=0.03)
            m.prism([(-0.26, 0.34), (0.26, 0.34), (0, 0.82)], 0.09, (1.5, 0.0, -0.44), 'teal', 'card', bevel=0.02)
            # A lantern at the bow
            beads(m, [(3.3, 0.2, 0), (3.38, 0.62, 0), (3.52, 0.86, 0), (3.66, 0.82, 0)], 0.025, 'wood', 'toy', 7)
            m.sphere(0.15, (3.67, 0.6, 0), 'butter', 'glow', seg=14, scale=(1, 1.15, 1))
            for y in (0.45, 0.76):
                m.cyl(0.075, 0.075, 0.04, (3.67, y, 0), 'orange', 'card', seg=12, bevel=0.01)


def balloon(m):
    """The laundry-basket balloon. The Countess stands in it at (0, 0.35, 0)."""
    with m.node('fly', (0, 0, 0)):
        m.lathe([(0, 0.05), (0.74, 0.05), (0.8, 0.12), (0.95, 0.82), (0.88, 0.84), (0.72, 0.22), (0, 0.2)], (0, 0, 0), 'oak', 'plank', seg=28, sharp=45)
        for i in range(4):
            y = 0.2 + i * 0.17
            R = 0.815 + (y - 0.12) * 0.215
            n = m.d(28, 14)
            path = [((R + 0.02 * (-1) ** (k + i)) * math.cos(math.tau * k / n), y, (R + 0.02 * (-1) ** (k + i)) * math.sin(math.tau * k / n)) for k in range(n + 1)]
            beads(m, path, 0.052, ('wood', 'oak')[i % 2], 'fabric', 6)
        m.torus(0.93, 0.075, (0, 0.85, 0), 'wood', 'fabric', seg=30, rseg=8, rot=LYING)
        # Socks pegged round the rim
        for i, c in enumerate(('red', 'sky', 'yellow', 'pink', 'teal', 'purple', 'green')):
            a = math.tau * (i + 0.5) / 7
            x, z = 1.0 * math.cos(a), 1.0 * math.sin(a)
            beads(m, [(x, 0.8, z), (x * 1.02, 0.6, z * 1.02), (x * 1.02 + 0.1 * -math.sin(a), 0.5, z * 1.02 + 0.1 * math.cos(a))], 0.065, c, 'fabric', 8)
        # The sheet: eight patched panels with a scalloped hem
        n, rows = 8 * m.d(4, 2), m.d(12, 7)
        cols = ('lilac', 'cream', 'pink', 'mint')
        prof = []
        for j in range(rows + 1):
            t = j / rows * 2.62
            prof.append((max(0.02, 1.95 * math.sin(t)) if j else 0.0, 5.35 + 1.95 * math.cos(t) * (1.08 if t < 1.5 else 1.24)))
        for p in range(8):
            per = n // 8
            V, F = [], []
            for shell in (0, 1):
                for j, (r, y) in enumerate(prof):
                    for i in range(per + 1):
                        u = i / per
                        a = math.tau * (p + u) / 8
                        puff = 1 + 0.045 * math.sin(math.pi * u)
                        rr = r * puff - shell * 0.06
                        V.append((max(0, rr) * math.cos(a), y - shell * 0.03, max(0, rr) * math.sin(a)))
            w, h = per + 1, len(prof)
            K = w * h
            for j in range(h - 1):
                for i in range(per):
                    a = j * w + i
                    F += [(a, a + 1, a + w + 1, a + w), (K + a, K + a + w, K + a + w + 1, K + a + 1)]
                F += [(j * w, (j + 1) * w, K + (j + 1) * w, K + j * w), (j * w + per, K + j * w + per, K + (j + 1) * w + per, (j + 1) * w + per)]
            for i in range(per):
                a = (h - 1) * w + i
                F.append((a, a + 1, K + a + 1, K + a))
            m.solid(V, F, (0, 0, 0), cols[p % 4], 'fabric', smooth_angle=70)
        for x, y, z, c in ((0.9, 5.7, 1.62, 'yellow'), (-1.0, 4.9, 1.55, 'teal'), (0.2, 4.5, 1.82, 'red')):
            nrm = math.atan2(x, z)
            m.box(0.46, 0.46, 0.06, (x, y, z), c, 'fabric', bevel=0.025, grid=99, rot=(0, nrm, 0))
        m.sphere(0.14, (0, 7.48, 0), 'yellow', 'fabric', seg=12)
        hem_y = prof[-1][1]
        for a in (0.8, 2.35, 3.93, 5.5):
            rod(m, (0.92 * math.cos(a), 0.86, 0.92 * math.sin(a)), (prof[-1][0] * 0.96 * math.cos(a), hem_y + 0.02, prof[-1][0] * 0.96 * math.sin(a)), 0.026, 'wood', 'matte', seg=6)


def sock(m, a, b):
    """Hangs from its peg at y = 0. Bouncy: the game squashes it."""
    y = 0.0
    m.torus(0.19, 0.055, (0.0, -0.1, 0), b, 'fabric', seg=20, rseg=7, rot=LYING)
    for i in range(4):
        m.lathe([(0.17, 0), (0.2, -0.02), (0.208, -0.085), (0.2, -0.15), (0.17, -0.17)], (0, y - 0.13 - i * 0.165, 0), (a, b)[i % 2], 'fabric', seg=18, sharp=80, ends=(True, True))
    m.sphere(0.215, (0.03, -0.86, 0), b, 'fabric', seg=16)
    beads(m, [(0.02, -0.86, 0), (0.18, -0.9, 0), (0.36, -0.91, 0), (0.44, -0.91, 0)], 0.195, a, 'fabric', 14, r2=0.17)
    m.sphere(0.175, (0.44, -0.91, 0), b, 'fabric', seg=14)
    for s in (-1, 1):
        m.box(0.045, 0.24, 0.05, (0.1 * s, -0.03, 0.17), 'oak', 'toy', bevel=0.014, grid=99)


def post(m):
    """The head of a washing-line post: the pole below it is the game's, as long as it needs."""
    m.box(0.95, 0.14, 0.15, (0, 0.02, 0), 'oak', 'plank', bevel=0.04, grid=99)
    m.sphere(0.12, (0, 0.14, 0), 'red', 'toy', seg=12)
    for s in (-1, 1):
        rod(m, (0.34 * s, -0.02, 0), (0.05 * s, -0.36, 0), 0.04, 'wood', 'toy', seg=7)
        m.torus(0.05, 0.016, (0.4 * s, -0.07, 0.06), 'silver', 'metal', seg=10, rseg=5)


if __name__ == '__main__':
    b = {
        'dragon_coin': lambda m: coin(m, False), 'dragon_coin_had': lambda m: coin(m, True), 'story_page': page, 'acorn': acorn, 'seed': seed, 'berry': berry, 'dandelion': dandelion,
        'spool': spool, 'bell_tower': bell, 'gong': gong, 'lantern': lantern, 'clue_stone': clue_stone,
        'snail': snail, 'cart': cart, 'paper_boat': lambda m: paper_boat(m, False), 'paper_boat_little': lambda m: paper_boat(m, True), 'honk_balloon': balloon,
        'sock_teal': lambda m: sock(m, 'teal', 'cream'), 'sock_pink': lambda m: sock(m, 'pink', 'yellow'), 'sock_lilac': lambda m: sock(m, 'lilac', 'mint'), 'line_post': post,
    }
    small = {'dragon_coin': 2600, 'dragon_coin_had': 2600, 'story_page': 1200, 'dandelion': 2600, 'spool': 2200, 'bell_tower': 3000, 'gong': 3600, 'lantern': 1800, 'clue_stone': 2600, 'snail': 4200, 'cart': 4000,
             'paper_boat': 1400, 'paper_boat_little': 700, 'honk_balloon': 6500}
    tb.run_many(b, budget={k: small.get(k, 1500) for k in b})

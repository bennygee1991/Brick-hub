"""B7 the fountain, B8 the square itself, and the street props P1 to P5 and P7 (a train with no face).

    npm run models -- french street --render"""
import math
import os
import random
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402
from _town import FLAT, lollipop, soften  # noqa: E402


def fontaine(m):
    n = m.d(48, 22)
    m.lathe([(0, 0.0), (2.28, 0.0), (2.28, 0.12), (2.05, 0.2), (2.02, 0.42), (2.16, 0.5), (2.16, 0.6), (2.08, 0.66), (1.84, 0.66), (1.76, 0.58), (1.74, 0.3), (0, 0.3)], (0, 0, 0), 'ivory', 'matte', seg=n, sharp=38)
    m.lathe([(0, 0.53), (1.77, 0.53), (1.77, 0.45)], (0, 0, 0), 'sky', 'shiny', seg=n, sharp=60)
    m.torus(1.1, 0.03, (0, 0.53, 0), 'white', 'shiny', seg=n, rseg=6, rot=FLAT) if m.hi else None
    m.lathe([(0.5, 0.4), (0.52, 0.62), (0.3, 0.72), (0.2, 0.95), (0.24, 1.12), (0.75, 1.3), (0.98, 1.44), (0.98, 1.52), (0.88, 1.54), (0.3, 1.42), (0, 1.42)], (0, 0, 0), 'ivory', 'matte', seg=m.d(36, 16), sharp=38, ends=(False, True))
    m.lathe([(0, 1.47), (0.87, 1.47), (0.87, 1.42)], (0, 0, 0), 'sky', 'shiny', seg=m.d(36, 16), sharp=60)
    m.lathe([(0.24, 1.4), (0.13, 1.6), (0.15, 1.8), (0.42, 1.93), (0.56, 2.04), (0.55, 2.1), (0.2, 2.05), (0, 2.05)], (0, 0, 0), 'ivory', 'matte', seg=m.d(28, 14), sharp=38, ends=(False, True))
    m.cyl(0.07, 0.09, 0.2, (0, 2.12, 0), 'silver', 'metal', seg=12)
    m.sphere(0.2, (0, 2.32, 0), 'yellow', 'shiny', seg=m.d(20, 10))
    for k in range(m.d(12, 0)):        # little scallops round the rim
        a = math.tau * k / 12
        m.sphere(0.12, (2.06 * math.cos(a), 0.34, 2.06 * math.sin(a)), soften('french_blue', 'white', 0.35), 'toy', seg=10, scale=(1, 1, 1))
    for k in range(8):
        a = math.tau * k / 8
        m.marker(f'spray_{k}', (0.5 * math.cos(a), 2.1, 0.5 * math.sin(a)))
    m.marker('pepin_perch', (1.4, 0.66, 1.4))


def place_base(m):
    """The cobbled square, grass, a row of rooftops behind, and the edge of the tablecloth the town stands on."""
    rnd = random.Random(7)
    m.bevel_steps = 1
    m.box(44, 0.3, 26, (0, -0.17, -4), 'grass', 'matte', bevel=0.12, grid=4.0)
    m.box(28, 0.1, 15, (0, 0.0, 0.2), 'sand', 'matte', bevel=0.03, grid=2.5)
    tones = [soften('sand', 'cream', k) for k in (0.25, 0.4, 0.55)] + [soften('sand', 'stone', 0.35)]
    if m.hi:
        for i in range(20):
            for j in range(11):
                if (i + j) % 2 and rnd.random() < 0.9:
                    x, z = -13.3 + 1.4 * i, -6.65 + 1.36 * j
                    if x * x + z * z > 5.6:
                        m.strip([(x - 0.62, 0.058, z + 0.6), (x + 0.62, 0.058, z + 0.6), (x + 0.62, 0.058, z - 0.6), (x - 0.62, 0.058, z - 0.6)], [(0, 1, 2, 3)], rnd.choice(tones), 'matte')
    # The kerb
    for z in (-7.3, 7.7):
        m.box(28.4, 0.18, 0.28, (0, 0.05, z), 'stone', 'matte', bevel=0.04)
    for x in (-14.1, 14.1):
        m.box(0.28, 0.18, 15, (x, 0.05, 0.2), 'stone', 'matte', bevel=0.04)
    # Rooftops beyond
    cols = ('peach', 'butter', 'mint', 'lilac', 'pink', 'sky')
    for k in range(14):
        x = -23 + 3.5 * k
        h = (4.4, 5.6, 4.9, 6.2, 5.2)[k % 5]
        z = -14.5 - 0.7 * (k % 2)
        m.box(3.4, h, 3, (x, h / 2, z), soften(cols[k % 6], 'cream', 0.4), 'matte', bevel=0.06, grid=3.0)
        m.prism([(-1.8, 0), (1.8, 0), (1.25, 1.35), (-1.25, 1.35)], 3.1, (x, h, z), soften('slate', 'white', 0.15), 'matte', bevel=0)
        for s in (-1, 1):
            m.box(0.55, 0.8, 0.06, (x + 0.75 * s, h - 0.95, z + 1.51), soften('glass', 'white', 0.3), 'matte', bevel=0)
        if m.hi and k % 2:
            m.box(0.45, 1.0, 0.45, (x + 0.8, h + 1.7, z), 'brick', 'matte', bevel=0.03)
    for x, z in ((-17.4, -2), (-18.2, 4), (17.6, -3.4), (18.6, 3.5), (-15.2, -9.4), (15.6, -9.6)):
        lollipop(m, x, z, 3.2, 1.45, 'leaf' if x < 0 else 'green')
    # The tablecloth, red and white checks, dropping away behind; a giant teapot far off
    for i in range(12):
        for j in range(2):
            if (i + j) % 2:
                m.box(6, 0.12, 6, (-33 + 6 * i, -0.5, -21 - 6 * j), 'red', 'fabric', bevel=0, grid=6.0)
    m.box(72, 0.1, 12.2, (0, -0.55, -24), 'white', 'fabric', bevel=0, grid=12.0)
    tx, tz = 20, -27
    pot = soften('blue', 'white', 0.35)
    m.sphere(5.2, (tx, 4.4, tz), pot, 'toy', seg=m.d(26, 14), scale=(1.1, 0.9, 0.9))
    m.cyl(2.2, 2.6, 0.7, (tx, 8.8, tz), pot, seg=m.d(24, 12), bevel=0.1)
    m.sphere(0.75, (tx, 9.7, tz), 'yellow', seg=m.d(14, 8))
    m.torus(2.4, 0.6, (tx + 6.2, 4.8, tz), pot, seg=m.d(20, 10), rseg=8)
    m.cyl(0.55, 1.1, 5.0, (tx - 6.4, 5.2, tz), pot, seg=m.d(14, 8), rot=(0, 0, 0.75))
    for k, (x, z) in enumerate(((-3, 4.9), (3, 4.9), (-11.5, 4.9), (11.5, 4.9))):
        m.marker(f'tub_{k}', (x, 0.05, z))


def lampadaire(m):
    m.cyl(0.19, 0.25, 0.18, (0, 0.09, 0), 'navy', seg=12)
    m.lathe([(0.13, 0.18), (0.07, 0.55), (0.055, 2.55), (0, 2.55)], (0, 0, 0), 'navy', seg=10)
    m.torus(0.24, 0.035, (0.2, 2.42, 0), 'navy', seg=12, rseg=5, arc=math.pi * 1.35, rot=(0, 0, math.pi * 0.7))
    m.cyl(0.13, 0.1, 0.1, (0, 2.62, 0), 'navy', seg=10)
    m.sphere(0.25, (0, 2.87, 0), 'butter', 'glow', seg=14)
    m.cone(0.3, 0.24, (0, 3.17, 0), 'navy', seg=12)
    m.sphere(0.05, (0, 3.31, 0), 'yellow', seg=6)


def banc(m):
    with m.node('slats', (0, 0.45, 0)):
        for i in range(2):
            m.box(1.6, 0.09, 0.2, (0, 0.46, -0.1 + 0.24 * i), 'oak', 'accent', bevel=0.03)
        m.box(1.6, 0.2, 0.08, (0, 0.82, -0.25), 'oak', 'accent', bevel=0.03, rot=(0.15, 0, 0))
    for s in (-1, 1):
        m.box(0.1, 0.44, 0.5, (0.6 * s, 0.22, 0), 'navy', bevel=0.03)
        m.box(0.1, 0.62, 0.08, (0.6 * s, 0.68, -0.3), 'navy', bevel=0.025)


def bac_fleurs(m):
    m.lathe([(0, 0), (0.33, 0), (0.42, 0.42), (0.47, 0.42), (0.47, 0.54), (0, 0.5)], (0, 0, 0), 'terracotta', 'matte', seg=14, sharp=40)
    for k in range(5):
        a = math.tau * k / 5
        m.sphere(0.19, (0.21 * math.cos(a), 0.6, 0.21 * math.sin(a)), 'leaf', 'matte', seg=7, scale=(1, 0.85, 1))
    for k in range(6):
        a = math.tau * k / 6 + 0.4
        r = 0.27 if k < 5 else 0
        m.sphere(0.115, (r * math.cos(a), 0.78 + 0.05 * (k % 2), r * math.sin(a)), ('red', 'yellow', 'pink')[k % 3], 'matte', seg=7)


def table_parasol(m):
    m.cyl(0.5, 0.5, 0.07, (0, 0.76, 0), 'white', seg=20, bevel=0.02)
    m.cyl(0.05, 0.05, 0.74, (0, 0.38, 0), 'navy', seg=8)
    m.cyl(0.28, 0.32, 0.06, (0, 0.03, 0), 'navy', seg=14)
    m.cyl(0.035, 0.035, 1.5, (0, 1.5, 0), 'white', seg=8)
    n = 8
    for k in range(n):       # the parasol, in eight painted panels: its colour is the game's to choose
        a, b = math.tau * k / n, math.tau * (k + 1) / n
        p = lambda t, r, y: (r * math.cos(t), y, r * math.sin(t))
        v = [(0, 2.5, 0), p(a, 0.62, 2.32), p(b, 0.62, 2.32), p(a, 1.1, 2.02), p(b, 1.1, 2.02), p(a, 1.1, 1.94), p(b, 1.1, 1.94), (0, 2.36, 0)]
        m.solid(v, [(0, 2, 1), (1, 2, 4, 3), (3, 4, 6, 5), (5, 6, 7), (0, 1, 3, 5, 7), (0, 7, 6, 4, 2)], (0, 0, 0), 'white', 'accent' if k % 2 else 'toy', smooth_angle=30)
    m.sphere(0.07, (0, 2.55, 0), 'yellow', seg=8)
    for s in (-1, 1):
        m.box(0.38, 0.07, 0.38, (0.78 * s, 0.46, 0), 'oak', bevel=0.03)
        m.box(0.07, 0.42, 0.36, (0.97 * s, 0.7, 0), 'oak', bevel=0.03)
        m.box(0.28, 0.44, 0.28, (0.78 * s, 0.22, 0), 'navy', bevel=0.05)
    m.cyl(0.07, 0.055, 0.12, (0.18, 0.85, 0.1), 'pink', seg=10)
    m.cyl(0.07, 0.055, 0.12, (-0.2, 0.85, -0.08), 'sky', seg=10)


def guirlande(m):
    """A length of bunting 1.8 long, for hanging in a row."""
    n = 6
    f = lambda t: (-0.9 + 1.8 * t, -0.1 * 4 * t * (1 - t), 0)
    for k in range(3):
        a, b = f(k / 3), f((k + 1) / 3)
        m.box(0.62, 0.025, 0.025, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0), 'white', 'fabric', rot=(0, 0, math.atan2(b[1] - a[1], b[0] - a[0])), bevel=0)
    for k in range(n):
        x, y, _ = f((k + 0.5) / n)
        m.solid([(x - 0.13, y, 0.012), (x + 0.13, y, 0.012), (x, y - 0.32, 0.012), (x - 0.13, y, -0.012), (x + 0.13, y, -0.012), (x, y - 0.32, -0.012)],
                [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], (0, 0, 0), ('french_blue', 'white', 'red')[k % 3], 'fabric', smooth_angle=20)


def train(m):
    """One chunky carriage along z. No face anywhere: the end is a plain round panel with one lamp."""
    pts = [(-0.75, 0.55), (0.75, 0.55), (0.75, 1.75)] + [(0.75 * math.cos(a), 1.75 + 0.5 * math.sin(a)) for a in [math.pi * k / 12 for k in range(1, 12)]] + [(-0.75, 1.75)]
    m.prism(pts, 4.0, (0, 0, 0), 'french_blue', bevel=0.09)
    m.box(1.56, 0.2, 4.06, (0, 0.92, 0), 'red', bevel=0.03)
    m.box(1.3, 0.28, 3.7, (0, 0.46, 0), 'navy', bevel=0.05)
    for s in (-1, 1):
        for dz in (-1.2, 0, 1.2):
            m.box(0.06, 0.66, 0.86, (0.755 * s, 1.5, dz), 'white', bevel=0.02)
            m.box(0.06, 0.52, 0.72, (0.78 * s, 1.5, dz), 'glass', 'glass', bevel=0.012)
    for s in (-1, 1):
        m.box(1.0, 0.6, 0.06, (0, 1.55, 2.02 * s), 'glass', 'glass', bevel=0.02)
    m.cyl(0.13, 0.13, 0.12, (0, 0.92, 2.06), 'butter', 'glow', seg=16, rot=FLAT, bevel=0.02)
    k = 0
    for dz in (-1.35, 1.35):
        for s in (-1, 1):
            at = (0.68 * s, 0.34, dz)
            with m.node(f'wheel_{k}', at):
                m.cyl(0.34, 0.34, 0.2, at, 'navy', seg=18, rot=(0, 0, math.pi / 2), bevel=0.03)
                m.cyl(0.13, 0.13, 0.25, at, 'silver', 'metal', seg=12, rot=(0, 0, math.pi / 2), bevel=0.01)
            k += 1


BUDGET = {'fontaine': 5000, 'place_base': 9500, 'lampadaire': 700, 'banc': 700, 'bac_fleurs': 700, 'table_parasol': 1500, 'guirlande': 160, 'train': 3000}
tb.run_many({'fontaine': fontaine, 'place_base': place_base, 'lampadaire': lampadaire, 'banc': banc, 'bac_fleurs': bac_fleurs, 'table_parasol': table_parasol, 'guirlande': guirlande, 'train': train}, BUDGET)

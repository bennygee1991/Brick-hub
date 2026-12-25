"""What the ships carry: nine story parcels and seven cargo crates. Parcels sit on y = 0 and are about 1.1 across;
crates are 1.1 x 0.9 x 1.1 round the origin. Each must be told apart at 40 px, so each is one big plain shape."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _bits import FLAT, beads, eye, heart_pts, rod  # noqa: E402
import toybrick as tb  # noqa: E402


def cake(m):
    m.cyl(0.6, 0.6, 0.06, (0, 0.03, 0), 'white', 'toy', seg=18, bevel=0)
    m.lathe([(0.52, 0.05), (0.54, 0.1), (0.54, 0.38), (0.48, 0.45), (0, 0.45)], (0, 0, 0), 'pink', 'toy', seg=18, sharp=50)
    m.lathe([(0.36, 0.44), (0.37, 0.72), (0.31, 0.8), (0, 0.8)], (0, 0, 0), 'pink', 'toy', seg=16, sharp=50)
    # Drips of icing round both tiers
    for R, y, n in ((0.53, 0.36, 9), (0.36, 0.72, 7)):
        m.torus(R - 0.02, 0.05, (0, y + 0.05, 0), 'white', 'toy', seg=16, rseg=5, rot=FLAT)
        for i in range(n):
            a = math.tau * (i + 0.3) / n
            m.sphere(0.055, (R * math.cos(a), y - 0.02 - 0.03 * (i % 2), R * math.sin(a)), 'white', 'toy', seg=5, scale=(0.8, 1.5, 0.8))
    m.star(0.2, 0.09, (0, 0.96, 0), 'yellow', 'orange', 'toy', detail=1)
    m.sphere(0.075, (0.17, 0.85, 0.12), 'red', 'shiny', seg=7)


def telescope(m):
    a = 0.62
    d = (math.cos(a), math.sin(a), 0)
    p = lambda t: (d[0] * t, 0.72 + d[1] * t, 0)  # noqa: E731
    rod(m, p(-0.6), p(-0.1), 0.13, 'orange', 'tin', seg=12)
    rod(m, p(-0.12), p(0.38), 0.18, 'orange', 'tin', seg=12)
    rod(m, p(0.34), p(0.66), 0.24, 'orange', 'tin', seg=14)
    for t, r in ((-0.62, 0.15), (-0.1, 0.2), (0.36, 0.26), (0.66, 0.265)):
        rod(m, p(t - 0.035), p(t + 0.035), r, 'yellow', 'tin', seg=14)
    m.sphere(0.2, p(0.68), 'sky', 'shiny', seg=10, scale=(0.35, 1, 1), rot=(0, 0, a))
    for k in range(3):
        b = math.tau * k / 3 + 0.5
        rod(m, (0, 0.66, 0), (0.42 * math.cos(b), 0.04, 0.42 * math.sin(b)), 0.045, 'wood', 'toy', seg=6)
    m.sphere(0.12, (0, 0.62, 0), 'navy', 'toy', seg=8)


def letter(m):
    m.box(1.1, 0.72, 0.2, (0, 0.42, 0), 'white', 'card', bevel=0.09, grid=9)
    # The flap: a soft raised V
    for s in (-1, 1):
        rod(m, (0.5 * s, 0.72, 0.1), (0, 0.38, 0.115), 0.025, 'silver', 'matte', seg=5)
    m.prism(heart_pts(0.34, m.d(16, 10)), 0.1, (0, 0.42, 0.12), 'red', 'shiny', bevel=0.03, segs=1)


def spoon(m):
    m.sphere(0.3, (0.32, 0.88, 0), 'silver', 'metal', seg=16, scale=(0.85, 1.15, 0.4), rot=(0, 0, -0.7))
    m.sphere(0.22, (0.32, 0.88, 0.09), 'steel', 'metal', seg=12, scale=(0.8, 1.15, 0.3), rot=(0, 0, -0.7))
    beads(m, [(0.12, 0.65, 0), (-0.15, 0.4, 0.03), (-0.42, 0.14, 0)], 0.055, 'silver', 'metal', 8, r2=0.1)


def acorns(m):
    for x, z, t, k in ((-0.26, 0.05, 0.3, 1.0), (0.3, -0.05, -0.25, 0.88)):
        c, s = math.cos(t), math.sin(t)
        at = lambda y: (x - s * y * k, 0.36 + c * y * k, z)  # noqa: E731,B023
        m.sphere(0.27 * k, at(0), 'yellow', 'shiny', seg=12, scale=(1, 1.3, 1), rot=(0, 0, t))
        m.sphere(0.055 * k, at(-0.35), 'yellow', 'shiny', seg=6)
        m.lathe([(0.3, 0), (0.32, 0.05), (0.27, 0.17), (0.13, 0.25), (0, 0.27)], at(0.1), 'oak', 'matte', seg=12, sharp=40, rot=(0, 0, t), scale=(k, k, k))
        m.cyl(0.03, 0.045, 0.16, at(0.42), 'wood', 'matte', seg=6, rot=(0, 0, t), bevel=0)


def bell(m):
    m.lathe([(0, 0.64), (0.2, 0.62), (0.29, 0.5), (0.34, 0.3), (0.46, 0.12), (0.5, 0.06), (0.46, 0.03), (0, 0.1)], (0, 0, 0), 'yellow', 'metal', seg=20, sharp=45)
    m.torus(0.4, 0.03, (0, 0.2, 0), 'orange', 'metal', seg=18, rseg=5, rot=FLAT)
    m.sphere(0.1, (0, 0.03, 0), 'orange', 'metal', seg=8)
    m.lathe([(0.07, 0.6), (0.06, 0.72), (0.1, 0.86), (0.1, 0.96), (0, 1.04)], (0, 0, 0), 'oak', 'toy', seg=12, sharp=60)


def honey(m):
    m.lathe([(0, 0.02), (0.32, 0.02), (0.44, 0.14), (0.49, 0.38), (0.44, 0.62), (0.33, 0.74), (0.33, 0.8), (0, 0.8)], (0, 0, 0), 'orange', 'shiny', seg=20, sharp=55)
    m.lathe([(0.35, 0.78), (0.39, 0.81), (0.39, 0.92), (0.33, 0.97), (0, 0.98)], (0, 0, 0), 'red', 'fabric', seg=18, sharp=45)
    m.sphere(0.2, (0, 0.4, 0.4), 'white', 'matte', seg=14, scale=(1.15, 0.85, 0.5))
    # One honey-drop shape on the blank label, no words
    m.sphere(0.075, (0, 0.38, 0.5), 'yellow', 'shiny', seg=8, scale=(0.9, 1.15, 0.4))


def seedling(m):
    m.lathe([(0, 0), (0.26, 0), (0.36, 0.36), (0.43, 0.38), (0.43, 0.5), (0.36, 0.5), (0.34, 0.44), (0, 0.44)], (0, 0, 0), 'brick', 'matte', seg=16, sharp=40)
    beads(m, [(0, 0.42, 0), (0.03, 0.6, 0), (0, 0.82, 0.02)], 0.04, 'leaf', 'toy', 6)
    for s in (-1, 1):
        m.sphere(0.13, (0.17 * s, 0.6, 0), 'green', 'toy', seg=7, scale=(1.3, 0.35, 0.7), rot=(0, 0, 0.5 * s))
    for i in range(5):
        a = math.tau * i / 5 + math.pi / 2
        m.sphere(0.14, (0.2 * math.cos(a), 0.95 + 0.2 * math.sin(a), 0.05), 'sky', 'toy', seg=8, scale=(1, 1, 0.55))
    m.sphere(0.12, (0, 0.95, 0.1), 'butter', 'toy', seg=9, scale=(1, 1, 0.7))


def penguin_basket(m):
    m.lathe([(0, 0), (0.42, 0), (0.52, 0.1), (0.56, 0.42), (0.5, 0.42), (0, 0.36)], (0, 0, 0), 'oak', 'fabric', seg=18, sharp=45)
    for y in (0.1, 0.42):
        m.torus(0.53 + 0.04 * (y > 0.2), 0.045, (0, y, 0), 'wood', 'matte', seg=18, rseg=5, rot=FLAT)
    m.torus(0.5, 0.035, (0, 0.42, -0.08), 'wood', 'matte', seg=14, rseg=5, arc=math.pi)
    # The little one peeking out
    m.sphere(0.33, (0, 0.62, 0.08), 'navy', 'toy', seg=14, scale=(1, 1.05, 0.95))
    for s in (-1, 1):
        m.sphere(0.13, (0.1 * s, 0.67, 0.29), 'white', 'matte', seg=9, scale=(0.95, 1.1, 0.65))
        eye(m, 0.1 * s, 0.68, 0.365, 0.075, 0.15, seg=8)
        m.sphere(0.07, (0.25 * s, 0.46, 0.4), 'navy', 'toy', seg=6)
    m.sphere(0.06, (0, 0.585, 0.41), 'orange', 'toy', seg=7, scale=(1.15, 0.65, 1.2))


PARCELS = {'cake': cake, 'telescope': telescope, 'letter': letter, 'spoon': spoon, 'acorns': acorns, 'bell': bell, 'honey': honey, 'seedling': seedling, 'penguin': penguin_basket}


def parcel(m, k):
    PARCELS[k](m)
    m.marker('glow', (0, 0.5, 0))


# ------------------------------------------------------------------ crates
CRATES = {'parcel': ('oak', 'wood'), 'fragile': ('glass', 'blue'), 'heavy': ('steel', 'navy'), 'medical': ('white', 'red'),
          'food': ('peach', 'orange'), 'rare': ('lilac', 'purple'), 'science': ('mint', 'teal')}


def crate(m, k):
    fill, band = CRATES[k]
    m.box(1.06, 0.86, 1.06, (0, 0, 0), fill, 'tin' if k in ('heavy',) else 'toy', bevel=0.12, grid=9)
    for s in (-1, 1):
        # Two straps round it, and round corner feet
        m.box(0.12, 0.92, 1.12, (0.34 * s, 0, 0), band, 'toy', bevel=0.05, grid=9)
    f = 0.55
    if k == 'parcel':
        m.box(1.12, 0.92, 0.1, (0, 0, 0), 'cream', 'fabric', bevel=0.04, grid=9)
        for s in (-1, 1):
            m.torus(0.11, 0.035, (0.12 * s, 0.53, 0), 'cream', 'fabric', seg=9, rseg=5, rot=(0, 0.4 * s, 0))
    elif k == 'fragile':
        # A wine-glass shape: bowl, stem and foot
        m.sphere(0.15, (0, 0.1, f), 'blue', 'shiny', seg=10, scale=(1, 1.1, 0.35))
        m.box(0.3, 0.09, 0.09, (0, 0.21, f), 'white', 'toy', bevel=0.03, grid=9)
        m.box(0.045, 0.2, 0.06, (0, -0.12, f), 'blue', 'shiny', bevel=0.015, grid=9)
        m.box(0.22, 0.05, 0.07, (0, -0.22, f), 'blue', 'shiny', bevel=0.02, grid=9)
    elif k == 'heavy':
        for x, z, r in ((0, 0, 0.26), (0.18, 0.15, 0.16), (-0.18, 0.12, 0.15)):
            m.sphere(r, (x, 0.46, z), 'stone', 'matte', seg=8, scale=(1.1, 0.8, 1))
    elif k == 'medical':
        # A white plus on a red button (the other way round belongs to the real Red Cross)
        m.cyl(0.25, 0.25, 0.08, (0, 0, f), 'red', 'toy', seg=20, rot=FLAT, bevel=0.02)
        a, b = 0.055, 0.17
        m.prism([(-a, -b), (a, -b), (a, -a), (b, -a), (b, a), (a, a), (a, b), (-a, b), (-a, a), (-b, a), (-b, -a), (-a, -a)], 0.05, (0, 0, f + 0.05), 'white', 'toy', bevel=0.012)
    elif k == 'food':
        m.star(0.27, 0.16, (0, 0.6, 0), 'yellow', 'orange', 'toy', detail=1, rot=(-0.9, 0, 0))
        m.star(0.16, 0.08, (0, 0, f), 'yellow', 'orange', 'toy', detail=1)
    elif k == 'rare':
        for x, z, hh, r, t in ((0, 0, 0.5, 0.15, 0), (0.17, 0.06, 0.32, 0.1, -0.4), (-0.17, 0.04, 0.34, 0.1, 0.4)):
            m.lathe([(r * 0.8, 0), (r, hh * 0.55), (r * 0.45, hh * 0.9), (0, hh)], (x, 0.4, z), 'purple' if x else 'lilac', 'jelly', seg=6, sharp=20, rot=(0, 0, t))
    elif k == 'science':
        m.lathe([(0, 0), (0.17, 0.02), (0.22, 0.14), (0.17, 0.27), (0.07, 0.33), (0.07, 0.43), (0.1, 0.46), (0, 0.46)], (0, 0.42, 0), 'teal', 'jelly', seg=12, sharp=50)
        m.cyl(0.06, 0.06, 0.09, (0, 0.92, 0), 'oak', 'matte', seg=8, bevel=0)
        for x, y, r in ((-0.05, 0.08, 0.05), (0.08, -0.04, 0.07), (-0.08, -0.1, 0.085)):
            m.sphere(r, (x, y, f), 'teal', 'jelly', seg=7, scale=(1, 1, 0.5))
    for n, s in (('strap_l', -1), ('strap_r', 1)):
        m.marker(n, (0.34 * s, 0.46, 0))


if __name__ == '__main__':
    tb.run_many({**{f'parcel_{k}': (lambda m, k=k: parcel(m, k)) for k in PARCELS}, **{f'crate_{k}': (lambda m, k=k: crate(m, k)) for k in CRATES}}, budget={**{f'parcel_{k}': 1300 for k in PARCELS}, **{f'crate_{k}': 900 for k in CRATES}})

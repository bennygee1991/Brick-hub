"""T07, T08, T13, T14 and part of F19 The Hollow's set pieces: raft, bridge, bouncy mushroom, warm pool, bunting and
the feast. Each is made at the place the game puts it, so it can stand in for the code-made one."""
import math
from _hollow import FLAT, H, SIDE, mushroom, tb


def bunting(m):
    """A string of felt flags, 4.4 squares wide, dipping twice."""
    n, wide, z = 13, 4.4, 0.42
    cols = ('red', 'yellow', 'green', 'blue', 'pink', 'orange')

    def dip(k):
        return 0.88 - 0.14 * (1 - abs(((k * 2) % 1) * 2 - 1))
    pts = [((i / 24 - 0.5) * wide, dip(i / 24)) for i in range(25)]
    for (ax, ay), (bx, by) in zip(pts[:m.d(24, 24)], pts[1:]):
        m.box(math.hypot(bx - ax, by - ay) + 0.01, 0.028, 0.028, ((ax + bx) / 2, (ay + by) / 2, z), 'cream', 'fabric', rot=(0, 0, math.atan2(by - ay, bx - ax)), bevel=0.0)
    for i in range(n):
        x, y = (i / (n - 1) - 0.5) * wide, dip(i / (n - 1))
        # Rounded at the tip, like cut felt
        m.prism([(-0.135, 0.0), (0.135, 0.0), (0.045, -0.2), (0, -0.23), (-0.045, -0.2)], 0.03, (x, y, z), cols[i % 6], 'fabric', bevel=0.0)
        m.box(0.28, 0.04, 0.045, (x, y, z), 'cream', 'fabric', bevel=0.0)
        if m.hi:
            m.cyl(0.035, 0.035, 0.012, (x, y - 0.09, z + 0.018), 'cream' if i % 2 else 'butter', 'fabric', seg=7, rot=FLAT, bevel=0.0)


def feast(m):
    m.box(1.72, 0.07, 0.62, (0, 0.425, 0), 'oak', 'plank', bevel=0.02)
    for x in (-0.68, 0.68):
        for q in (-1, 1):
            m.box(0.08, 0.44, 0.08, (x, 0.21, q * 0.18), 'wood', bevel=0.0, rot=(q * -0.2, 0, 0))
        m.box(0.07, 0.06, 0.44, (x, 0.16, 0), 'wood', bevel=0.0)
    # A green cloth with a scalloped edge
    m.box(1.46, 0.03, 0.66, (0, 0.468, 0), 'green', 'fabric', bevel=0.0)
    for i in range(9):
        m.cyl(0.082, 0.082, 0.02, (-0.656 + i * 0.164, 0.455, 0.33), 'green' if i % 2 else 'cream', 'fabric', seg=m.d(8, 6), rot=FLAT, bevel=0.0)
    y = 0.485
    m.lathe([(0.09, y), (0.2, y + 0.07), (0.17, y + 0.07), (0, y + 0.04)], (-0.5, 0, 0.02), 'sky', seg=m.d(12, 8))
    for x, dy, z, c in ((-0.58, 0.09, 0.08, 'red'), (-0.44, 0.09, 0.09, 'purple'), (-0.5, 0.09, -0.06, 'red'), (-0.6, 0.09, -0.03, 'purple'), (-0.4, 0.09, -0.02, 'red'), (-0.5, 0.17, 0.03, 'red')):
        m.sphere(0.068, (x, y + dy, z), c, 'shiny', seg=6)
    mushroom(m, 0.26, 0.12, (-0.1, y, 0.02), 'orange', seg=9)
    mushroom(m, 0.2, 0.09, (0.1, y, 0.1), 'pink', seg=9)
    # A round loaf, and a cake with pink icing and a felt flag
    m.sphere(0.1, (0.13, y + 0.055, -0.14), 'oak', seg=m.d(9, 6), scale=(1.4, 0.75, 0.8))
    m.lathe([(0.2, y), (0.2, y + 0.13), (0, y + 0.14)], (0.5, 0, 0), 'cream', seg=m.d(14, 8), ends=(False, True))
    m.lathe([(0.205, y + 0.09), (0.21, y + 0.14), (0, y + 0.155)], (0.5, 0, 0), 'pink', seg=m.d(14, 8), ends=(False, True))
    m.lathe([(0.12, y + 0.14), (0.12, y + 0.24), (0, y + 0.25)], (0.5, 0, 0), 'butter', seg=m.d(12, 7), ends=(False, True))
    for k in range(m.d(6, 0)):
        a = math.pi * k / 5
        m.sphere(0.028, (0.5 + 0.12 * math.cos(a), y + 0.25, 0.12 * math.sin(a)), 'red', 'shiny', seg=5)
    m.cyl(0.01, 0.01, 0.2, (0.5, y + 0.34, 0), 'wood', seg=5, bevel=0.0)
    m.prism([(0.0, 0.0), (0.13, -0.045), (0.0, -0.09)], 0.02, (0.505, y + 0.44, 0), 'teal', 'fabric', bevel=0.0)


def cap_stem(m):
    m.lathe([(0.24, 0), (0.2, 0.08), (0.145, 0.24), (0.15, 0.4)], (0, 0, 0), 'cream', 'matte', seg=m.d(14, 8), ends=(False, True))
    m.lathe([(0.16, 0.3), (0.26, 0.21), (0.24, 0.205), (0.15, 0.27)], (0, 0, 0), 'mint', 'fabric', seg=m.d(14, 8), ends=(False, False))


def cap_top(m):
    """The bouncy cap on its own, with its pivot at the top of the stem (y = 0 here)."""
    prof = [(0.1, -0.05), (0.4, -0.065), (0.47, -0.02), (0.475, 0.05), (0.43, 0.17), (0.34, 0.28), (0.2, 0.36), (0, 0.39)]
    m.lathe(prof[:2], (0, 0, 0), 'peach', seg=m.d(20, 10), ends=(True, False))
    m.lathe(prof[1:], (0, 0, 0), 'pink', seg=m.d(20, 10), ends=(False, True))
    for a, y, R, r in ((0.05, 0.13, 0.455, 0.095), (-0.85, 0.09, 0.465, 0.07), (0.9, 0.08, 0.465, 0.075), (0.45, 0.27, 0.35, 0.075), (-0.4, 0.27, 0.35, 0.065), (1.4, 0.24, 0.38, 0.06)):
        m.sphere(r, (math.sin(a) * R * 0.97, y, math.cos(a) * R * 0.97), 'cream', seg=m.d(9, 6), scale=(1, 0.95, 0.4), rot=(-math.asin(min(1, y / 0.42)) * 0.8, a, 0))


def giant_0(m):
    m.lathe([(0.42, 0), (0.33, 0.07), (0, 0.11)], (0, 0, 0), 'wood', 'fabric', seg=m.d(12, 8), scale=(1, 1, 0.75), ends=(False, True))
    for x, z, h, r in ((-0.12, 0.06, 0.13, 0.065), (0.12, 0.03, 0.16, 0.08), (0.02, 0.15, 0.1, 0.05)):
        mushroom(m, h, r, (x, 0.07, z), 'pink', spots=False, seg=8)


def pool(m):
    cx, cz = 0.5, 0.05

    def oval(prof, col, mat='toy', **k):
        m.lathe(prof, (cx, 0, cz), col, mat, seg=m.d(24, 12), scale=(1.85, 1, 1), **k)
    oval([(0.5, 0), (0.5, 0.17)], 'stone', ends=(False, False))
    oval([(0.49, 0.185), (0.36, 0.187)], 'peach', 'shiny', ends=(False, False))
    oval([(0.36, 0.187), (0, 0.19)], 'sky', 'shiny', ends=(False, True))
    n = 14
    for i in range(n):
        a = math.tau * i / n
        c = ('brick', 'stone', 'peach')[i % 3]
        m.sphere(0.13, (cx + math.cos(a) * 0.9, 0.18, cz + math.sin(a) * 0.49), c, seg=m.d(8, 6), scale=(1.3 if abs(math.sin(a)) > 0.5 else 0.9, 0.75, 1), rot=(0, 0.3 * i, 0))
    # Two towels over the rim, a round bath toy and a step
    for x, c, s in ((0.12, 'mint', 'cream'), (0.95, 'pink', 'cream')):
        m.box(0.24, 0.035, 0.2, (x, 0.275, cz + 0.45), c, 'fabric', bevel=0.012, rot=(0.12, 0, 0))
        m.box(0.24, 0.2, 0.035, (x, 0.18, cz + 0.58), c, 'fabric', bevel=0.012, rot=(-0.1, 0, 0))
        m.box(0.245, 0.03, 0.04, (x, 0.12, cz + 0.585), s, 'fabric', bevel=0.0, rot=(-0.1, 0, 0))
    m.sphere(0.075, (0.75, 0.235, 0.15), 'orange', 'shiny', seg=m.d(9, 6), scale=(1.15, 0.8, 1))
    m.sphere(0.05, (0.79, 0.31, 0.16), 'orange', 'shiny', seg=m.d(8, 6))
    m.sphere(0.02, (0.843, 0.305, 0.165), 'red', seg=5)
    m.box(0.3, 0.09, 0.16, (0.55, 0.045, cz + 0.63), 'oak', 'plank', bevel=0.02)
    for i in range(4):
        m.marker(f'steam_{i + 1}', (0.05 + i * 0.3, 0.45, 0))


def raft(m):
    for i in range(5):
        x = -0.36 + i * 0.18
        c = 'wood' if i % 2 else 'oak'
        L = (1.12, 1.2, 1.14, 1.22, 1.1)[i]
        m.cyl(0.092, 0.092, L, (x, 0, 0), c, seg=m.d(8, 6), rot=FLAT, bevel=0.0)
        m.cyl(0.06, 0.06, L + 0.02, (x, 0, 0), H['oak_light'], seg=m.d(7, 5), rot=FLAT, bevel=0.0)
    for z in (-0.35, 0.35):
        m.box(0.94, 0.05, 0.09, (0, 0.085, z), 'red', 'fabric', bevel=0.012)
    m.cyl(0.024, 0.03, 1.0, (0, 0.55, -0.12), 'wood', seg=7, bevel=0.0)
    m.cyl(0.018, 0.018, 0.6, (0, 0.92, -0.12), 'wood', seg=6, rot=SIDE, bevel=0.0)
    # A puffed-out sail, thick enough to see from any side
    cols, rows = 4, 3
    v, f = [], []
    for side in (0.0, -0.025):
        for j in range(rows + 1):
            for i in range(cols + 1):
                u, w = i / cols, j / rows
                v.append((-0.27 + 0.54 * u, 0.42 + 0.49 * w, -0.08 + side + 0.13 * math.sin(math.pi * u) * math.sin(math.pi * (0.15 + 0.7 * w))))
    k = (cols + 1) * (rows + 1)
    for j in range(rows):
        for i in range(cols):
            a, b, c2, d = j * (cols + 1) + i, j * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i
            f += [[a, b, c2, d], [k + d, k + c2, k + b, k + a]]
    ring = [i for i in range(cols + 1)] + [j * (cols + 1) + cols for j in range(1, rows + 1)] + [rows * (cols + 1) + i for i in range(cols - 1, -1, -1)] + [j * (cols + 1) for j in range(rows - 1, 0, -1)]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        f.append([a, k + a, k + b, b])
    m.solid(v, f, col='cream', mat='fabric')
    m.cyl(0.1, 0.1, 0.03, (0, 0.67, 0.058), 'orange', 'fabric', seg=m.d(12, 8), rot=FLAT, bevel=0.0)
    m.prism([(0, 0), (0.17, -0.05), (0, -0.1)], 0.02, (0.01, 1.05, -0.12), 'green', 'fabric', bevel=0.0)
    m.box(0.2, 0.17, 0.2, (0.26, 0.18, 0.02), 'oak', bevel=0.015)
    m.sphere(0.1, (-0.27, 0.17, -0.05), 'pink', 'fabric', seg=m.d(8, 6), scale=(1.1, 0.85, 1))
    m.marker('passenger', (0, 0.1, 0.3))


def bridge(m):
    for i in range(4):
        m.box(0.235, 0.075, 1.08, (-0.375 + i * 0.25, -0.04, 0), 'wood' if i % 2 else 'oak', bevel=0.022)
    for z in (-0.5, 0.5):
        m.cyl(0.035, 0.04, 0.3, (-0.5, 0.1, z), 'wood', seg=7, bevel=0.0)
        m.sphere(0.045, (-0.5, 0.26, z), 'orange', seg=6)
        pts = [(-0.5 + k / 6, 0.2 - 0.07 * math.sin(math.pi * k / 6)) for k in range(7)]
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            m.cyl(0.02, 0.02, math.hypot(bx - ax, by - ay) + 0.01, ((ax + bx) / 2, (ay + by) / 2, z), 'butter', 'fabric', seg=5, rot=(0, 0, math.atan2(by - ay, bx - ax) + math.pi / 2), bevel=0.0)


if __name__ == '__main__':
    B = {'bunting': bunting, 'feast': feast, 'cap_stem': cap_stem, 'cap_top': cap_top, 'giant_0': giant_0, 'pool': pool, 'raft': raft, 'bridge': bridge}
    tb.run_many(B, budget={'bunting': 1200, 'feast': 1500, 'cap_stem': 200, 'cap_top': 800, 'giant_0': 400, 'pool': 1500, 'raft': 800, 'bridge': 500})

"""The cheeky ones: bumble-beetle, puffball, three goslings, thistle-hog, crow, pillow pigeon and pincushion Roly.
All rounded: no prickle, pin or beak has a point. They face +z; the game turns them along the page."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _book import CREAM, EAR, FLAT, LYING, beads, cheeks, eyes, foot, mix, rod, smile  # noqa: E402
import toybrick as tb  # noqa: E402


def over_ball(n, start=0.0):
    """n directions spread evenly over a ball."""
    for i in range(n):
        y = 1 - 2 * (i + 0.5) / n
        r, a = math.sqrt(1 - y * y), start + i * 2.39996
        yield i, (r * math.cos(a), y, r * math.sin(a))


def beetle(m):
    stripe = 'navy'
    with m.node('thing', (0, 0, 0)):
        m.sphere(0.36, (0, 0.33, -0.04), 'yellow', 'toy', seg=26, scale=(0.95, 0.82, 1.16))
        for z, r in ((-0.26, 0.262), (-0.06, 0.348), (0.14, 0.305)):
            m.lathe([(r * 0.8, -0.045), (r + 0.004, -0.045), (r + 0.024, 0), (r + 0.004, 0.045), (r * 0.8, 0.045)], (0, 0.33, z), stripe, 'toy', seg=26, sharp=60, rot=FLAT, scale=(0.95, 1, 0.86), ends=(False, False))
        m.sphere(0.215, (0, 0.31, 0.38), stripe, 'toy', seg=18, scale=(1.1, 0.95, 0.9))
        smile(m, 0, 0.255, 0.572, 0.045, 'butter', 0.18)
        cheeks(m, 0.15, 0.25, 0.51, 0.036, 0.6)
        eyes(m, 0.088, 0.36, 0.535, 0.066, 0.3)
        for s in (-1, 1):
            beads(m, [(0.07 * s, 0.48, 0.42), (0.1 * s, 0.62, 0.46), (0.14 * s, 0.68, 0.55)], 0.016, stripe, 'toy', 6)
            m.sphere(0.042, (0.14 * s, 0.685, 0.56), 'pink', 'shiny', seg=9)
            for z in (-0.24, -0.02, 0.2):
                m.sphere(0.055, (0.21 * s, 0.055, z), stripe, 'toy', seg=8, scale=(1, 0.9, 1.25))
        for name, s in (('wing_l', -1), ('wing_r', 1)):
            with m.node(name, (0.08 * s, 0.6, 0.02)):
                m.sphere(0.2, (0.24 * s, 0.68, -0.08), 'glass', 'jelly', seg=14, scale=(1, 0.14, 0.62), rot=(0, 0.35 * s, 0.35 * s))


def puffball(m):
    with m.node('fluff', (0, 0, 0)):
        m.sphere(0.33, (0, 0.39, 0), 'white', 'fabric', seg=20)
        for i, (x, y, z) in over_ball(m.d(26, 14)):
            if z < 0.72:
                m.sphere(0.115 + 0.02 * (i % 3), (x * 0.3, 0.39 + y * 0.3, z * 0.3), ('white', 'white', mix('white', 'lilac', 0.2))[i % 3], 'fabric', seg=9)
        cheeks(m, 0.2, 0.33, 0.33, 0.055, 0.5)
        smile(m, 0, 0.33, 0.375, 0.045)
        for s in (-1, 1):
            m.sphere(0.075, (0.13 * s, 0.045, 0.08), 'butter', 'toy', seg=9, scale=(1, 0.6, 1.4))
        eyes(m, 0.115, 0.43, 0.345, 0.072, 0.25)


def gosling(m, look):
    down = {'day': 'yellow', 'night': 'butter', 'kite': 'yellow'}[look]
    soft = mix(down, 'white', 0.45)
    lift = 0.16 if look == 'kite' else 0.0
    y0 = lift
    with m.node('thing', (0, 0, 0)):
        m.sphere(0.31, (0, y0 + 0.33, 0), down, 'fabric', seg=22, scale=(0.95, 0.96, 1.08))
        m.sphere(0.21, (0, y0 + 0.31, 0.145), soft, 'fabric', seg=16, scale=(1, 1, 0.85))
        for x, r in ((-0.07, 0.4), (0.07, -0.4), (0, 0)):
            m.sphere(0.09, (x, y0 + 0.44, -0.33), down, 'fabric', seg=9, scale=(0.7, 0.6, 1.3), rot=(0.7, -r, 0))
        for name, s in (('wing_l', -1), ('wing_r', 1)):
            with m.node(name, (0.24 * s, y0 + 0.42, 0.04)):
                m.sphere(0.17, (0.29 * s, y0 + 0.33, -0.02), mix(down, 'orange', 0.3), 'fabric', seg=12, scale=(0.36, 0.78, 1.1), rot=(-0.2, 0, 0.25 * s))
        if look != 'kite':
            for name, s in (('foot_l', -1), ('foot_r', 1)):
                with m.node(name, (0.11 * s, 0.08, 0)):
                    for d in (-0.05, 0, 0.05):
                        m.sphere(0.048, (0.11 * s + d, 0.032, 0.1 - abs(d) * 0.4), 'orange', 'toy', seg=7, scale=(0.85, 0.62, 1.7))
        with m.node('head', (0, y0 + 0.55, 0.04)):
            hy = y0 + 0.72
            m.sphere(0.235, (0, hy, 0.07), down, 'fabric', seg=22)
            m.sphere(0.075, (0, hy - 0.04, 0.315), 'orange', 'toy', seg=12, scale=(1.05, 0.5, 1.3))
            with m.node('beak', (0, hy - 0.07, 0.27)):
                m.sphere(0.062, (0, hy - 0.08, 0.3), mix('orange', 'brick', 0.35), 'toy', seg=10, scale=(1, 0.38, 1.2))
            cheeks(m, 0.165, hy - 0.07, 0.215, 0.042, 0.8)
            eyes(m, 0.1, hy + 0.035, 0.26, 0.062, 0.35, lids=down if look == 'night' else None)
            if look == 'day':
                # An acorn cup for a helmet, worn with pride
                m.lathe([(0.215, 0.0), (0.235, 0.03), (0.215, 0.1), (0.13, 0.17), (0, 0.19)], (0, hy + 0.1, 0.05), 'wood', 'matte', seg=20, sharp=60)
                for row, (yy, r, n) in enumerate(((0.045, 0.222, 14), (0.09, 0.2, 12), (0.135, 0.16, 9))):
                    for i in range(n if m.hi else 0):
                        a = math.tau * (i + row % 2 / 2) / n
                        m.sphere(0.03, (r * math.cos(a), hy + 0.1 + yy, 0.05 + r * math.sin(a)), mix('wood', 'oak', 0.4), 'matte', seg=6, scale=(1, 0.8, 1))
                rod(m, (0, hy + 0.27, 0.05), (0.03, hy + 0.36, 0.05), 0.02, 'wood', 'matte', seg=7)
                for s in (-1, 1):
                    m.sphere(0.03, (0.1 * s, hy + 0.115, 0.285), mix('wood', 'ink', 0.2), 'matte', seg=7, scale=(1.5, 0.5, 0.6), rot=(0, 0, -0.3 * s))
            elif look == 'night':
                with m.node('hat', (0, hy + 0.18, 0.05)):
                    m.lathe([(0.12, 0), (0.12, 0.035), (0, 0.035)], (0, hy + 0.19, 0.05), 'teal', 'card', seg=16)
                    n = m.d(6, 4)
                    prof = [(0.11, 0.0)]
                    for i in range(n):
                        for k in range(1, 4):
                            t = (i + k / 3) / n
                            prof.append((0.105 + 0.085 * math.sin(math.pi * t) + (0.012 if k < 3 else -0.004), 0.25 * t))
                    m.lathe(prof, (0, hy + 0.225, 0.05), 'butter', 'glow', seg=18, sharp=80)
                    m.lathe([(0.12, 0), (0.12, 0.035), (0.03, 0.05), (0, 0.05)], (0, hy + 0.475, 0.05), 'teal', 'card', seg=16)
                    m.torus(0.035, 0.011, (0, hy + 0.55, 0.05), 'teal', 'card', seg=10, rseg=5)
            else:
                # Flying goggles pushed up on the forehead, and a streaming scarf
                m.torus(0.236, 0.022, (0, hy + 0.09, 0.07), 'wood', 'matte', seg=20, rseg=5, rot=(math.pi / 2 + 0.25, 0, 0))
                for s in (-1, 1):
                    m.torus(0.062, 0.018, (0.075 * s, hy + 0.17, 0.25), 'silver', 'metal', seg=14, rseg=6, rot=(-0.45, 0.2 * s, 0))
                    m.sphere(0.056, (0.075 * s, hy + 0.17, 0.245), 'sky', 'shiny', seg=10, scale=(1, 1, 0.35), rot=(-0.45, 0.2 * s, 0))
        if look == 'kite':
            m.torus(0.17, 0.045, (0, y0 + 0.57, 0.03), 'teal', 'fabric', seg=16, rseg=7, rot=LYING)
            beads(m, [(0, y0 + 0.57, -0.13), (0.03, y0 + 0.6, -0.32), (0, y0 + 0.56, -0.5)], 0.045, 'teal', 'fabric', 7)
            for s in (-1, 1):
                m.sphere(0.06, (0.12 * s, 0.17, 0.28), 'orange', 'toy', seg=8, scale=(1, 0.7, 1.6))
            with m.node('kite', (0, 0.1, 0)):
                # A paper kite lying flat, its nose to the front: four quarters, a bar each way, and a cord to hold
                P = [(0, 0.78), (0.52, 0), (0, -0.98), (-0.52, 0)]
                for i, c in enumerate(('pink', 'yellow', 'pink', 'yellow')):
                    (ax, ay), (bx, by) = P[i], P[(i + 1) % 4]
                    pts = [(0, 0), (ax, ay), (bx, by)]
                    if (ax * by - ay * bx) < 0:
                        pts.reverse()
                    m.prism(pts, 0.035, (0, 0.1, 0), c, 'card', bevel=0.012, rot=(-math.pi / 2, 0, 0))
                m.box(0.05, 0.04, 1.72, (0, 0.13, -0.1), 'cream', 'toy', bevel=0.015, grid=99)
                m.box(1.0, 0.04, 0.05, (0, 0.13, 0), 'cream', 'toy', bevel=0.015, grid=99)
            for i in range(4):
                z = -1.12 - i * 0.24
                with m.node(f'bow_{i}', (0, 0.1, z + 0.12)):
                    rod(m, (0, 0.1, z + 0.13), (0, 0.1, z - 0.11), 0.011, 'cream', 'matte', seg=5)
                    for s in (-1, 1):
                        m.lathe([(0.07, 0), (0.055, 0.045), (0.018, 0.1), (0, 0.105)], (0.105 * s, 0.1, z), ('teal', 'lilac')[i % 2], 'fabric', seg=10, sharp=80, rot=(0, 0, math.pi / 2 * s))
                    m.sphere(0.03, (0, 0.1, z), ('teal', 'lilac')[i % 2], 'fabric', seg=8)


def thistlehog(m):
    with m.node('ball', (0, 0.35, 0)):
        m.sphere(0.27, (0, 0.35, 0), 'plum', 'matte', seg=20)
        # Short, fat, round-ended prickles, thick as a hedge
        for i, (x, y, z) in over_ball(m.d(48, 26)):
            if z < 0.6:
                m.sphere(0.075, (x * 0.27, 0.35 + y * 0.27, z * 0.27), ('purple', 'lilac', 'purple', mix('purple', 'pink', 0.6))[i % 4], 'matte', seg=6)
                rod(m, (x * 0.27, 0.35 + y * 0.27, z * 0.27), (x * 0.345, 0.35 + y * 0.345, z * 0.345), 0.055, ('purple', 'lilac', 'purple', mix('purple', 'pink', 0.6))[i % 4], 'matte', seg=6, r2=0.03)
        m.sphere(0.19, (0, 0.33, 0.16), 'peach', 'matte', seg=18, scale=(1, 0.95, 0.8))
        m.sphere(0.036, (0, 0.325, 0.325), 'ink', 'shiny', seg=9, scale=(1.15, 0.85, 0.8))
        smile(m, 0, 0.275, 0.305, 0.034)
        cheeks(m, 0.115, 0.29, 0.27, 0.036, 0.6)
        eyes(m, 0.08, 0.385, 0.28, 0.054, 0.3)


def crow(m):
    coat = mix('navy', 'french_blue', 0.12)
    with m.node('thing', (0, 0, 0)):
        m.sphere(0.29, (0, 0.33, -0.02), coat, 'toy', seg=22, scale=(0.95, 0.95, 1.25))
        m.sphere(0.2, (0, 0.28, 0.17), 'slate', 'toy', seg=14, scale=(0.95, 1, 0.8))
        for x, r in ((-0.09, 0.3), (0.09, -0.3), (0, 0)):
            m.sphere(0.12, (x, 0.35, -0.42), coat, 'toy', seg=9, scale=(0.55, 0.3, 1.5), rot=(0.25, -r, 0))
        for s in (-1, 1):
            foot(m, 0.1 * s, 0.035, 0.1, 0.05, 'orange', 'toy')
        for name, s in (('wing_l', -1), ('wing_r', 1)):
            with m.node(name, (0.22 * s, 0.46, 0)):
                m.sphere(0.27, (0.45 * s, 0.46, -0.05), 'ink', 'toy', seg=14, scale=(1, 0.18, 0.62))
                for i, z in enumerate((0.05, -0.07, -0.18)):
                    m.sphere(0.1, ((0.7 - i * 0.05) * s, 0.46, z), 'ink', 'toy', seg=8, scale=(1.4, 0.3, 0.6), rot=(0, 0.3 * s * i, 0))
        with m.node('head', (0, 0.52, 0.18)):
            m.sphere(0.215, (0, 0.6, 0.24), coat, 'toy', seg=20)
            m.lathe([(0.075, 0), (0.068, 0.08), (0.035, 0.2), (0, 0.225)], (0, 0.565, 0.41), 'yellow', 'toy', seg=12, sharp=80, rot=(math.pi / 2, 0, 0), scale=(1, 1, 0.75))
            for i, (x, t) in enumerate(((-0.04, 0.35), (0.0, 0.0), (0.05, -0.35))):
                m.sphere(0.045, (x, 0.83, 0.2), coat, 'toy', seg=7, scale=(0.6, 1.6, 0.6), rot=(-0.3, 0, t))
            cheeks(m, 0.15, 0.545, 0.38, 0.036, 0.8)
            eyes(m, 0.095, 0.655, 0.405, 0.062, 0.35)


def pigeon(m):
    """A pigeon as plump as a pillow, with piped edges and tufted corners."""
    with m.node('thing', (0, 0, 0)):
        m.box(0.8, 0.74, 0.72, (0, 0.42, -0.02), 'lilac', 'fabric', bevel=0.27, grid=99)
        m.sphere(0.3, (0, 0.4, 0.17), mix('pink', 'white', 0.35), 'fabric', seg=18, scale=(1.02, 1.02, 0.78))
        for sx in (-1, 1):
            for sy in (0.13, 0.7):
                m.sphere(0.085, (0.34 * sx, sy, -0.02), 'purple', 'fabric', seg=9, scale=(1.15, 1, 1.15))
        # A button tuft holding the stuffing in
        m.cyl(0.055, 0.055, 0.035, (0, 0.36, 0.4), 'purple', 'shiny', seg=14, rot=FLAT, bevel=0.012)
        for x, r in ((-0.15, 0.3), (0.15, -0.3), (0, 0)):
            m.sphere(0.17, (x, 0.4, -0.45), 'purple', 'fabric', seg=10, scale=(0.6, 0.34, 1.25), rot=(0.4, -r, 0))
        for s in (-1, 1):
            foot(m, 0.15 * s, 0.035, 0.24, 0.07, 'pink', 'toy')
        for name, s in (('wing_l', -1), ('wing_r', 1)):
            with m.node(name, (0.37 * s, 0.6, 0)):
                m.sphere(0.27, (0.43 * s, 0.45, -0.04), 'purple', 'fabric', seg=14, scale=(0.32, 0.78, 1.12), rot=(-0.15, 0, 0.12 * s))
                for i in range(2):
                    m.sphere(0.12, ((0.46 - i * 0.01) * s, 0.4 - i * 0.09, -0.27), 'plum', 'fabric', seg=9, scale=(0.35, 0.5, 1.2), rot=(-0.3, 0, 0))
        with m.node('head', (0, 0.76, 0.14)):
            m.torus(0.18, 0.055, (0, 0.79, 0.14), 'teal', 'fabric', seg=20, rseg=8, rot=(math.pi / 2 + 0.2, 0, 0))
            m.sphere(0.235, (0, 0.95, 0.17), 'lilac', 'fabric', seg=22)
            m.sphere(0.062, (0, 0.905, 0.405), 'orange', 'toy', seg=11, scale=(1, 0.7, 1.15))
            m.sphere(0.04, (0, 0.945, 0.39), 'white', 'matte', seg=8, scale=(1.3, 0.7, 0.8))
            cheeks(m, 0.17, 0.88, 0.32, 0.042, 0.7)
            eyes(m, 0.108, 1.0, 0.345, 0.076, 0.35)


def roly(m):
    """A cheerful pincushion tomato. Every pin is just a round pearl."""
    with m.node('ball', (0, 0.4, 0)):
        n = m.d(48, 24)
        # Six soft segments, like a real pincushion
        V, F, rows = [(0, 0.27, 0)], [], m.d(12, 7)
        for j in range(1, rows):
            t = math.pi * j / rows
            for i in range(n):
                a = math.tau * i / n
                dip = 1 - 0.09 * (abs(math.cos(3 * a)) < 0.26) * (1 - abs(math.cos(3 * a)) / 0.26) * math.sin(t)
                r = 0.365 * math.sin(t) * dip
                V.append((r * math.cos(a), 0.34 * math.cos(t) - (0.05 * (1 - math.sin(t)) if t < 1 else 0), r * math.sin(a)))
        V.append((0, -0.33, 0))
        for i in range(n):
            F.append((0, 1 + (i + 1) % n, 1 + i))
            for j in range(rows - 2):
                a, b = 1 + j * n + i, 1 + j * n + (i + 1) % n
                F.append((a, b, b + n, a + n))
            b0 = 1 + (rows - 2) * n
            F.append((len(V) - 1, b0 + i, b0 + (i + 1) % n))
        m.solid(V, F, (0, 0.4, 0), 'red', 'fabric', smooth_angle=80)
        # A leafy top
        m.star(0.2, 0.05, (0, 0.72, 0), 'leaf', 'leaf', 'fabric', rot=(math.pi / 2, 0, 0), detail=3)
        m.cyl(0.03, 0.035, 0.08, (0, 0.76, 0), 'leaf', 'fabric', seg=8, bevel=0.01)
        for i, (x, y, z) in over_ball(m.d(22, 14), 0.5):
            if z < 0.55 and y < 0.85:
                rod(m, (x * 0.3, 0.4 + y * 0.28, z * 0.3), (x * 0.43, 0.4 + y * 0.4, z * 0.43), 0.012, 'silver', 'metal', seg=5)
                m.sphere(0.047, (x * 0.44, 0.4 + y * 0.41, z * 0.44), ('ivory', 'yellow', 'lilac', 'mint')[i % 4], 'shiny', seg=10)
        smile(m, 0, 0.33, 0.352, 0.066)
        cheeks(m, 0.19, 0.34, 0.31, 0.048, 0.55)
        eyes(m, 0.11, 0.455, 0.32, 0.072, 0.3)


if __name__ == '__main__':
    tb.run_many({'beetle': beetle, 'puffball': puffball, 'gosling': lambda m: gosling(m, 'day'), 'gosling_night': lambda m: gosling(m, 'night'),
                 'gosling_kite': lambda m: gosling(m, 'kite'), 'thistlehog': thistlehog, 'crow': crow, 'pigeon': pigeon, 'roly': roly},
                budget={'beetle': 4500, 'puffball': 4500, 'gosling': 4800, 'gosling_night': 4200, 'gosling_kite': 5200, 'thistlehog': 5500, 'crow': 4000, 'pigeon': 4500, 'roly': 4500})

"""Behind the Moonscale Door: Marmalade, curled up and smiling, her egg in its knitted cosy, and Crumpet."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _book import CREAM, beads, cheeks, eyes, foot, mix, smile  # noqa: E402
import toybrick as tb  # noqa: E402

WING = mix('brick', 'orange', 0.25)


def horn(m, x, y, z, r, h, tilt, back=-0.5):
    s = 1 if x > 0 else -1
    beads(m, [(x, y, z), (x + tilt * 0.4 * s, y + h * 0.5, z + back * h * 0.35), (x + tilt * s, y + h * 0.92, z + back * h)], r, 'butter', 'toy', 10, r2=r * 0.42)


def marmalade(m):
    """About 4.6 wide: her tail comes round the front to meet her chin. `curl` breathes; `head` lifts."""
    with m.node('curl', (0, 0, 0)):
        n = m.d(44, 22)
        path, rad = [], []
        for i in range(n + 1):
            k = i / n
            a = 0.15 + k * math.pi * 1.62
            r = 0.82 * (0.8 + 0.2 * math.sin(min(1, k * 3) * math.pi / 2)) if k < 0.45 else 0.73 * (1 - (k - 0.45) / 0.55) ** 0.85 + 0.09
            path.append((math.cos(a) * 1.72, max(0.1, r * 0.88), -math.sin(a) * 1.12))
            rad.append(r)
        beads(m, path, lambda t: rad[min(n, round(t * n))], 'orange', 'matte', 22)
        # A paler tummy line shows inside the curl, and soft butter domes march along her back to a leaf-shaped tail tip
        for i in range(1, n - 1, m.d(3, 3)):
            (x, y, z), r = path[i], rad[i]
            d = 0.12 + 0.13 * r
            m.sphere(d, (x * 1.0, y + r * 0.93, z), 'butter', 'toy', seg=10, scale=(1, 0.85, 1))
        tx, ty, tz = path[-1]
        for turn in (-0.7, 0, 0.7):
            m.sphere(0.2, (tx + 0.16 * math.cos(turn), 0.16, tz + 0.2 * math.sin(turn) + 0.02), WING, 'matte', seg=10, scale=(1.5, 0.5, 0.7), rot=(0, -turn, 0))
        # Speckled scales on the big round of her side
        for i, (a, h) in enumerate(((1.1, 0.95), (1.35, 1.15), (1.6, 0.9), (1.85, 1.12), (2.1, 0.85), (2.35, 1.0), (2.6, 0.75))):
            m.sphere(0.13, (math.cos(a) * 1.72, 0.72 + h * 0.62, -math.sin(a) * 1.12 + 0.42), mix('orange', 'yellow', 0.45), 'matte', seg=9, scale=(1, 0.8, 0.45))
        # One folded wing, like a big soft leaf
        for i, (rx, ln) in enumerate(((0.1, 1.25), (0.42, 1.1), (0.74, 0.9))):
            c, s = math.cos(rx), math.sin(rx)
            m.sphere(0.5, (1.2 - ln * 0.52 * c, 1.42 + ln * 0.42 * s, -0.5 + i * 0.05), WING if i % 2 == 0 else mix('brick', 'orange', 0.5), 'matte', seg=14, scale=(ln, 0.4, 0.16), rot=(-0.25, 0, -rx))
        m.sphere(0.2, (1.42, 1.36, -0.46), 'orange', 'matte', seg=12)
        # Her front paws under her chin
        for s in (-1, 1):
            m.sphere(0.32, (2.0 + 0.46 * s, 0.25, 1.35), 'orange', 'matte', seg=16, scale=(1, 0.76, 1.35))
            for d in (-0.13, 0, 0.13):
                m.sphere(0.075, (2.0 + 0.46 * s + d, 0.17, 1.72 - abs(d) * 0.5), 'butter', 'toy', seg=8)
    with m.node('head', (2.0, 0.78, 0.75)):
        x0, y0, z0 = 2.0, 0.95, 0.78
        m.sphere(0.74, (x0, y0, z0), 'orange', 'matte', seg=30, scale=(1.08, 0.92, 0.98))
        m.sphere(0.5, (x0, y0 - 0.24, z0 + 0.5), 'peach', 'matte', seg=22, scale=(1.1, 0.66, 0.95))
        for s in (-1, 1):
            m.sphere(0.1, (x0 + 0.17 * s, y0 - 0.02, z0 + 0.88), 'peach', 'matte', seg=10, scale=(1, 0.8, 0.8))
            m.sphere(0.042, (x0 + 0.17 * s, y0, z0 + 0.96), 'brick_dark', 'matte', seg=8, scale=(1, 0.75, 0.6))
            m.sphere(0.14, (x0 + 0.56 * s, y0 - 0.2, z0 + 0.46), mix('pink', 'peach', 0.3), 'matte', seg=11, scale=(1.1, 0.72, 0.4), rot=(0, 0.75 * s, 0))
            horn(m, x0 + 0.28 * s, y0 + 0.56, z0 - 0.12, 0.125, 0.55, 0.14, -0.75)
            # A frill of three soft leaves behind each cheek
            for a, l in ((0.62, 0.34), (0.1, 0.4), (-0.42, 0.32)):
                m.sphere(0.2, (x0 + (0.66 + l * 0.42) * math.cos(a) * s, y0 + (0.6 + l * 0.42) * math.sin(a), z0 - 0.2), WING, 'matte', seg=11, scale=(l * 4.4, 0.72, 0.3), rot=(0, 0, a * s))
            # Eyebrows, sleepy and kind
            m.sphere(0.07, (x0 + 0.28 * s, y0 + 0.5, z0 + 0.56), WING, 'matte', seg=8, scale=(1.7, 0.6, 0.6), rot=(0.4, 0.3 * s, -0.15 * s))
        for i in range(3):
            m.sphere(0.11 - i * 0.012, (x0, y0 + 0.66 - i * 0.05, z0 + 0.18 - i * 0.28), 'butter', 'toy', seg=10, scale=(1, 1, 1.1))
        with m.node('smile', (x0, y0 - 0.2, z0 + 0.93)):
            m.torus(0.23, 0.028, (x0, y0 - 0.12, z0 + 0.945), 'brick_dark', 'matte', seg=20, rseg=6, arc=2.4, rot=(0.12, 0, -math.pi / 2 - 1.2))
        # The eyes last, so nothing shades them
        for side, s in (('l', -1), ('r', 1)):
            x, y, z, r, turn = x0 + 0.29 * s, y0 + 0.2, z0 + 0.6, 0.165, 0.28
            with m.node(f'eye_{side}', (x, y, z)):
                m.sphere(r, (x, y, z), 'white', 'shiny', seg=18, scale=(1, 1.12, 0.6), rot=(0, turn * s, 0))
                ix, iz = x - 0.1 * r * s + math.sin(turn * s) * r * 0.3, z + r * 0.24
                m.sphere(r * 0.84, (ix, y, iz), 'leaf', 'shiny', seg=16, scale=(1, 1.14, 0.55), rot=(0, turn * s, 0))
                m.sphere(r * 0.6, (ix, y, iz + r * 0.2), 'ink', 'shiny', seg=13, scale=(0.95, 1.2, 0.5), rot=(0, turn * s, 0))
                m.sphere(r * 0.24, (ix + r * 0.2, y + r * 0.38, iz + r * 0.46), 'white', 'shiny', seg=8, scale=(1, 1, 0.5))
            with m.node(f'shut_{side}', (x, y, z)):
                m.torus(r * 0.9, r * 0.17, (x + 0.02 * s, y + r * 0.15, z + r * 0.55), 'brick_dark', 'matte', seg=16, rseg=6, arc=2.5, rot=(0, turn * s, -math.pi / 2 - 1.25))
            m.spare(f'shut_{side}')


def egg_r(p):
    return max(0.0, math.sin(p) * 0.62 * (1 - 0.12 * math.cos(p))), 0.85 - math.cos(p) * 0.85


def egg(m):
    """The egg opens at p = 1.95, just above its cosy: `lid` is the piece of shell that pops off."""
    open_ = 1.95
    k = m.d(12, 7)
    with m.node('nest', (0, 0, 0)):
        low = [egg_r(0.02 + (open_ - 0.02) * i / k) for i in range(k + 1)]
        # The shell has a thickness, so looking in shows a warm inside
        inner = [(r * 0.93, y if i else y + 0.05) for i, (r, y) in enumerate(low)]
        m.lathe([(0, 0)] + low + inner[::-1] + [(0, 0.05)], (0, 0, 0), 'ivory', 'matte', seg=30, sharp=50)
        for i in range(8):
            p = 0.62 + i * 0.185
            r, y = egg_r(p)
            c = ('teal', 'cream')[i % 2]
            m.torus(r + 0.015, 0.09, (0, y, 0), c, 'fabric', seg=26, rseg=7, rot=(math.pi / 2, 0, 0))
        # A row of bobbles round the rolled edge, a button, and a tiny pocket for a biscuit
        r, y = egg_r(0.62 + 7 * 0.185)
        for i in range(m.d(16, 9)):
            a = math.tau * i / m.d(16, 9)
            m.sphere(0.055, ((r + 0.09) * math.cos(a), y + 0.075, (r + 0.09) * math.sin(a)), 'pink', 'fabric', seg=8)
        m.cyl(0.1, 0.1, 0.05, (0, 0.72, 0.715), 'pink', 'shiny', seg=18, rot=(math.pi / 2, 0, 0), bevel=0.016)
        for dx in (-0.03, 0.03):
            for dy in (-0.03, 0.03):
                m.sphere(0.014, (dx, 0.72 + dy, 0.74), 'white', 'matte', seg=6, scale=(1, 1, 0.4))
    with m.node('lid', (0, 0, 0)):
        top = [egg_r(open_ + (math.pi - 0.02 - open_) * i / k) for i in range(k + 1)]
        inner = [(r * 0.93, y - 0.012 - 0.035 * i / k) for i, (r, y) in enumerate(top)]
        m.lathe([(0, 1.65)] + inner[::-1] + top + [(0, 1.7)], (0, 0, 0), 'ivory', 'matte', seg=30, sharp=50)
        for i in range(11):
            p, a = 2.08 + (i % 4) * 0.24, i * 2.4
            r, y = egg_r(p)
            m.sphere(0.052 + 0.016 * (i % 3), (math.sin(a) * r * 0.985, y, math.cos(a) * r * 0.985), ('brick', 'orange')[i % 2], 'matte', seg=9, scale=(1, 1, 1))


def crumpet(m, hat):
    with m.node('hop', (0, 0, 0)):
        m.lathe([(0, 0.02), (0.17, 0.03), (0.265, 0.14), (0.275, 0.26), (0.21, 0.42), (0.13, 0.52), (0, 0.55)], (0, 0, 0), 'orange', 'matte', seg=22, sharp=80, scale=(1, 1, 0.95))
        m.sphere(0.2, (0, 0.25, 0.115), 'peach', 'matte', seg=18, scale=(0.98, 1.1, 0.82))
        for s in (-1, 1):
            foot(m, 0.145 * s, 0.06, 0.13, 0.095, 'orange')
            for d in (-0.045, 0, 0.045):
                m.sphere(0.024, (0.145 * s + d, 0.045, 0.262 - abs(d) * 0.5), 'butter', 'toy', seg=6)
            beads(m, [(0.2 * s, 0.38, 0.05), (0.27 * s, 0.31, 0.13), (0.22 * s, 0.27, 0.23)], 0.058, 'orange', 'matte', 9, r2=0.05)
        beads(m, [(0, 0.16, -0.18), (0.02, 0.1, -0.34), (0.1, 0.13, -0.48), (0.2, 0.22, -0.52)], 0.12, 'orange', 'matte', 11, r2=0.045)
        m.sphere(0.075, (0.24, 0.27, -0.53), WING, 'matte', seg=8, scale=(1.3, 0.8, 0.4), rot=(0, 0, 0.7))
        for y, z, r in ((0.47, -0.17, 0.06), (0.34, -0.235, 0.055), (0.21, -0.27, 0.048)):
            m.sphere(r, (0, y, z), 'butter', 'toy', seg=9)
        for name, s in (('wing_l', -1), ('wing_r', 1)):
            with m.node(name, (0.16 * s, 0.4, -0.13)):
                for dx, dy, r in ((0.15, 0.11, 0.55), (0.17, 0.0, 0.0)):
                    m.sphere(0.13, ((0.16 + dx) * s, 0.4 + dy, -0.16), 'butter', 'matte', seg=11, scale=(1.35, 0.62, 0.2), rot=(0, 0, r * s))
        with m.node('head', (0, 0.58, 0)):
            m.sphere(0.3, (0, 0.72, 0.01), 'orange', 'matte', seg=26, scale=(1.08, 0.94, 0.98))
            m.sphere(0.175, (0, 0.63, 0.195), 'peach', 'matte', seg=18, scale=(1.18, 0.74, 0.86))
            for s in (-1, 1):
                m.sphere(0.02, (0.05 * s, 0.685, 0.34), 'brick_dark', 'matte', seg=6)
                horn(m, 0.17 * s, 0.94, -0.04, 0.05, 0.17, 0.08, -0.35)
                m.sphere(0.085, (0.315 * s, 0.77, -0.06), WING, 'matte', seg=9, scale=(1.35, 0.7, 0.35), rot=(0, 0, 0.35 * s))
            smile(m, 0, 0.625, 0.342, 0.05, 'brick_dark')
            cheeks(m, 0.215, 0.65, 0.205, 0.05, 0.75)
            eyes(m, 0.125, 0.79, 0.255, 0.082, 0.3)
            if hat:
                # A bit of shell for a hat, zigzag round the edge
                n, V, F = 20, [], []
                for ring, (R, y) in enumerate(((0.19, 0.945), (0.15, 1.05), (0.07, 1.115))):
                    for i in range(n):
                        a = math.tau * i / n
                        V.append((R * math.cos(a), y + (0.028 * (-1) ** i if ring == 0 else 0), R * math.sin(a)))
                V.append((0, 1.13, 0))
                V.append((0, 0.96, 0))
                for i in range(n):
                    j = (i + 1) % n
                    F += [(i, i + n, j + n, j), (i + n, i + 2 * n, j + 2 * n, j + n), (i + 2 * n, 3 * n, j + 2 * n), (3 * n + 1, i, j)]
                m.solid(V, F, (0.01, 0, 0.0), 'ivory', 'matte', rot=(0, 0, 0), smooth_angle=60)
                for a in (0.6, 1.9, 3.4, 5.0):
                    m.sphere(0.024, (0.155 * math.cos(a), 1.05, 0.155 * math.sin(a)), 'brick', 'matte', seg=7, scale=(1, 1, 1))


if __name__ == '__main__':
    tb.run_many({'marmalade': marmalade, 'egg_cosy': egg, 'crumpet': lambda m: crumpet(m, True), 'crumpet_bare': lambda m: crumpet(m, False)},
                budget={'marmalade': 11000, 'egg_cosy': 9000, 'crumpet': 6000, 'crumpet_bare': 6000})

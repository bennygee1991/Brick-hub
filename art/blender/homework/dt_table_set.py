"""D9 The Word Detectives table in the classroom: a round oak table with Dot's kiosk on it, Dot herself with her
magnifier, a pile of case files, and footprints crossing the table to a little bush. Made at the size it stands in.

    npm run models -- homework dt_table_set --render"""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, 'sprites'), os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402

TOP, TAU = 0.92, math.tau      # as high as the other tables


def table(m):
    m.cyl(1.16, 1.16, 0.13, (0, TOP - 0.065, 0), 'oak', 'plank', seg=24, bevel=0.035)
    m.cyl(1.02, 1.02, 0.1, (0, TOP - 0.17, 0), 'orange', seg=20, bevel=0.0)
    m.cyl(0.12, 0.17, TOP - 0.2, (0, (TOP - 0.2) / 2, 0), 'wood', seg=12, bevel=0.0)
    m.cyl(0.46, 0.54, 0.08, (0, 0.04, 0), 'wood', seg=20, bevel=0.0)


def lens(m, x, y, z, r, tip, seg=12):
    m.torus(r, r * 0.17, (x, y, z), 'silver', 'metal', seg=seg, rseg=5)
    m.cyl(r * 0.95, r * 0.95, r * 0.1, (x, y, z), 'glass', 'shiny', seg=seg, rot=(math.pi / 2, 0, 0), bevel=0.0)
    dx, dy = tip[0] - x, tip[1] - y
    d = math.hypot(dx, dy)
    a = (x + dx / d * r, y + dy / d * r)
    m.cyl(r * 0.18, r * 0.18, d - r, ((a[0] + tip[0]) / 2, (a[1] + tip[1]) / 2, z), 'wood', seg=8, rot=(0, 0, math.atan2(-dx, dy)), bevel=0.0)


def kiosk(m, x, z, k):
    y = TOP
    m.cyl(0.52 * k, 0.55 * k, 0.06 * k, (x, y + 0.03 * k, z), 'stone', 'matte', seg=18, bevel=0.0)
    m.cyl(0.44 * k, 0.44 * k, 0.76 * k, (x, y + 0.42 * k, z), 'oak', 'plank', seg=14, bevel=0.0)
    m.box(0.66 * k, 0.4 * k, 0.08 * k, (x, y + 0.33 * k, z + 0.43 * k), 'wood', bevel=0.0, grid=2)
    m.box(0.58 * k, 0.32 * k, 0.02 * k, (x, y + 0.33 * k, z + 0.475 * k), 'butter', 'fabric', bevel=0.0, grid=2)
    for i, c in enumerate(('red', 'sky', 'mint')):
        m.box(0.13 * k, 0.16 * k, 0.02 * k, (x + (i - 1) * 0.18 * k, y + 0.33 * k, z + 0.49 * k), c, 'matte', bevel=0.0, grid=2, rot=(0, 0, (i - 1) * 0.12))
    n = 12
    for i in range(n):
        a0, a1 = TAU * i / n, TAU * (i + 1) / n
        m.strip([(x + r * k * math.cos(a), y + h * k, z + r * k * math.sin(a)) for r, h, a in ((0.46, 0.84, a0), (0.66, 0.64, a0), (0.66, 0.64, a1), (0.46, 0.84, a1))], [(3, 2, 1, 0)], 'red' if i % 2 else 'cream', 'fabric')
    m.lathe([(r * k, h * k) for r, h in ((0.6, 0.82), (0.57, 0.88), (0.44, 1.02), (0.22, 1.11), (0, 1.13))], (x, y, z), 'teal', 'shiny', seg=16)
    m.torus(0.585 * k, 0.028 * k, (x, y + 0.835 * k, z), 'yellow', 'toy', seg=18, rseg=5, rot=(math.pi / 2, 0, 0))
    lens(m, x - 0.02, y + 1.31 * k, z, 0.15 * k, (x + 0.15 * k, y + 1.08 * k))


def dot(m, x, z, k):
    y = TOP
    b = lambda r, dx, dy, dz, c, s=(1, 1, 1), mat='toy', seg=10: m.sphere(r * k, (x + dx * k, y + dy * k, z + dz * k), c, mat, seg=max(5, seg - 2), scale=s)  # noqa: E731
    for s in (-1, 1):
        b(0.09, s * 0.13, 0.05, 0.1, 'navy', (1, 0.6, 1.3), seg=6)
        b(0.055, s * 0.31, 0.42, 0.13, 'navy', seg=6)
        for dx, dy, dz in ((0.26, 0.46, 0.1), (0.28, 0.27, 0.1)):
            b(0.06, s * dx, dy, dz, 'ink', (1, 1, 0.5), seg=6)
    b(0.31, 0, 0.35, 0, 'red', (1, 1, 0.85), 'shiny', 14)
    b(0.2, 0, 0.34, 0.165, 'cream', (1, 1.15, 0.6), 'matte', 12)
    b(0.27, 0, 0.78, 0.02, 'navy', (1.1, 0.95, 0.95), seg=14)
    for s in (-1, 1):
        b(0.075, s * 0.11, 0.78, 0.24, 'white', (1, 1.15, 0.5), 'shiny', 8)
        b(0.04, s * 0.1, 0.77, 0.28, 'ink', (1, 1.2, 0.5), 'shiny', 6)
        b(0.045, s * 0.26, 1.16, 0.03, 'red', seg=6)
        m.cyl(0.014 * k, 0.014 * k, 0.2 * k, (x + s * 0.2 * k, y + 1.08 * k, z + 0.02 * k), 'navy', seg=5, rot=(0, 0, -s * 0.6), bevel=0.0)
    m.lathe([(r * k, h * k) for r, h in ((0.29, 0.88), (0.28, 0.96), (0.2, 1.06), (0, 1.1))], (x, y, z), 'oak', 'fabric', seg=14)
    m.torus(0.285 * k, 0.022 * k, (x, y + 0.92 * k, z), 'cream', 'fabric', seg=14, rseg=5, rot=(math.pi / 2, 0, 0))
    b(0.19, 0, 0.9, 0.26, 'wood', (1.1, 0.16, 0.75), 'fabric')
    lens(m, x + 0.42 * k, y + 0.66 * k, z + 0.17 * k, 0.13 * k, (x + 0.31 * k, y + 0.36 * k), 10)


def bits(m):
    # Case files in a pile, footprints across the table, and a bush at the end of them
    for i, (c, a) in enumerate((('teal', 0.2), ('pink', -0.1), ('orange', 0.32))):
        m.box(0.44, 0.045, 0.32, (0.62, TOP + 0.024 + i * 0.047, -0.42), c, 'card', bevel=0.0, rot=(0, a, 0), grid=2)
    m.box(0.36, 0.012, 0.25, (0.62, TOP + 0.145, -0.42), 'white', 'matte', bevel=0.0, rot=(0, 0.32, 0), grid=2)
    for i in range(5):
        a = 2.35 - i * 0.29
        x, z, r = 0.9 * math.cos(a), 0.9 * math.sin(a), 0.06 * (1 if i % 2 else -1)
        x, z = x * (1 + r), z * (1 + r)
        m.cyl(0.055, 0.055, 0.012, (x, TOP + 0.006, z), 'wood', 'matte', seg=10, bevel=0.0)
        for s in (-1, 1):
            m.cyl(0.024, 0.02, 0.012, (x + 0.075, TOP + 0.006, z + s * 0.045), 'wood', 'matte', seg=5, bevel=0.0)
    for x, y, z, r, c in ((0.78, 0.12, 0.36, 0.15, 'leaf'), (0.92, 0.09, 0.27, 0.11, 'grass'), (0.68, 0.08, 0.45, 0.1, 'grass')):
        m.sphere(r, (x, TOP + y, z), c, 'matte', seg=8)


def build(m):
    table(m), kiosk(m, -0.32, -0.28, 0.9), dot(m, 0.24, 0.16, 0.62), bits(m)


if __name__ == '__main__':
    tb.run_many({'dt_table_set': build}, budget=3000)

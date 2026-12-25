"""G1 The Sunny Meadow behind the quarry: rolling hills, the yard fence, a great toy crane and stacks of giant bricks.
Built at the game's own coordinates (the world is x 0 to 64), in three layers that get paler with distance."""
import math
import os
import random
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def far(c, k):
    """A colour with the air in front of it."""
    return tuple(a * (1 - k) + b * k for a, b in zip(tb.colour(c), tb.colour('sky')))


def hill(m, x, z, r, tall, col, y=0.0, seg=18):
    """A round-topped hill: the top of a flattened ball, cut off at the ground."""
    m.lathe([(r, 0), (r * 0.93, tall * 0.36), (r * 0.75, tall * 0.7), (r * 0.45, tall * 0.92), (0, tall)], (x, y, z), col, 'matte', seg=m.d(seg, 14), sharp=80, scale=(1, 1, 0.34), ends=(False, True))


def big_brick(m, x, y, z, w, h, d, col, studs=True):
    m.box(w, h, d, (x, y + h / 2, z), col, bevel=0.16, grid=99)
    if studs and m.hi:
        n = max(1, round(w / 1.3))
        for i in range(n):
            m.cyl(0.34, 0.34, 0.28, (x + (i - (n - 1) / 2) * w / n, y + h + 0.12, z), col, seg=10, bevel=0)


def tree(m, x, y, z, s=1.0):
    m.cyl(0.22 * s, 0.3 * s, 2 * s, (x, y + 1 * s, z), 'wood', 'matte', seg=8, bevel=0, caps=False)
    m.sphere(1.25 * s, (x, y + 2.7 * s, z), 'leaf', seg=10)
    m.sphere(0.85 * s, (x + 0.9 * s, y + 2.2 * s, z + 0.3), 'green', seg=8)


def build(m):
    rnd = random.Random(7)
    base = 7.0      # the valley floor: the land in front hides everything below it
    # Far hills
    for i in range(m.d(8, 6)):
        hill(m, -16 + i * 14 + rnd.uniform(-2, 2), -37 + (i % 2) * 2, rnd.uniform(12, 17), rnd.uniform(9, 14), far('grass' if i % 2 else 'leaf', 0.42), base - 1)
    # The yard: crane, bricks and a little tower
    for i in range(m.d(7, 5)):
        hill(m, -14 + i * 15, -29, rnd.uniform(11, 14), rnd.uniform(5, 7.5), far('grass', 0.2), base - 1)
    yz = -22.0
    m.box(110, 1.6, 5, (32, base + 1.6, yz), far('grass', 0.12), 'matte', bevel=0.5, grid=14)
    top = base + 2.4
    for x, y, w, c in ((7, 0, 3.8, 'blue'), (11.2, 0, 3.8, 'red'), (9, 2, 3.8, 'yellow'), (55, 0, 3.8, 'green'), (59.2, 0, 3.8, 'orange'), (56.4, 2, 3.8, 'blue'), (58, 4, 2.5, 'red')):
        big_brick(m, x, top + y, yz, w, 2.0, 2.4, c, studs=(x, y) in ((9, 2), (58, 4), (11.2, 0), (59.2, 0)))
    for k, c in enumerate(('cream', 'yellow', 'cream', 'yellow')):
        big_brick(m, -6, top + k * 1.7, yz, 3.2 - k * 0.2, 1.7, 2.6, c, studs=False)
    m.cone(2.1, 2.2, (-6, top + 4 * 1.7 + 1.1, yz), 'red', seg=14)
    # The crane
    cx = 37.0
    m.box(4.4, 1.0, 3.2, (cx, top + 0.5, yz), 'slate', bevel=0.2, grid=99)
    for s in (-1, 1):
        for t in (-1, 1):
            m.box(0.36, 11, 0.36, (cx + s * 0.75, top + 6.3, yz + t * 0.75), 'orange', bevel=0, grid=99)
    for k in range(m.d(6, 4)):
        y = top + 1.9 + k * (1.75 if m.hi else 2.7)
        for t in (-1, 1):
            m.box(1.9, 0.24, 0.24, (cx, y, yz + t * 0.75), 'orange', bevel=0, grid=99, rot=(0, 0, 0.7 if k % 2 else -0.7))
    with m.node('crane_arm', (cx, top + 12, yz)):
        h = top + 12
        m.box(2.6, 2.0, 2.4, (cx + 0.2, h + 0.8, yz), 'yellow', bevel=0.2, grid=99)
        m.box(1.4, 0.9, 0.1, (cx + 0.3, h + 0.95, yz + 1.22), 'glass', 'shiny', bevel=0.03, grid=99)
        m.box(13, 0.6, 0.6, (cx - 7.6, h + 1.4, yz), 'orange', bevel=0.12, grid=99)
        m.box(4, 0.6, 0.6, (cx + 3.1, h + 1.4, yz), 'orange', bevel=0.12, grid=99)
        m.box(1.9, 1.7, 1.6, (cx + 4.6, h + 0.6, yz), 'slate', bevel=0.2, grid=99)
        m.box(0.36, 2.6, 0.36, (cx, h + 2.8, yz), 'orange', bevel=0.08, grid=99)
        for x0, x1 in ((-13, 0), (0, 4.8)):
            d = math.hypot(x1 - x0, 2.5)
            m.box(d, 0.12, 0.12, (cx + (x0 + x1) / 2, h + 2.85, yz), 'ink', bevel=0, grid=99, rot=(0, 0, math.atan2(2.5 if x0 < 0 else -2.5, x1 - x0)))
        hx = cx - 12.2
        m.cyl(0.08, 0.08, 3.6, (hx, h - 0.6, yz), 'ink', seg=6, bevel=0)
        m.torus(0.42, 0.13, (hx, h - 2.8, yz), 'slate', seg=14, rseg=6)
        big_brick(m, hx, h - 5.6, yz, 3.4, 2.0, 2.2, 'red')
    m.action('crane_swing', 30, True, {'crane_arm': {'rot': {0: (0, 0.12, 0), 300: (0, -0.62, 0), 600: (0, 0.12, 0)}}})
    # Near: rolling hills, bushes, round trees and the fence
    nz = -14.0
    m.box(124, 12, 2, (32, base - 7, nz - 1.6), 'green', 'matte', bevel=0.4, grid=30)     # the land goes on down, wherever the view is
    for i in range(m.d(8, 7)):
        hill(m, -16 + i * 13.5 + rnd.uniform(-2, 2), nz - 1.5, rnd.uniform(9, 12), rnd.uniform(3.4, 5.4), 'grass' if i % 2 else 'green', base - 1.6, seg=18)
    for x, y, s in ((-9, 2.6, 1.1), (2.5, 2.4, 1.3), (20, 2.8, 1.0), (45, 3, 1.25), (66, 2.4, 1.2), (74, 2.6, 1.0)):
        tree(m, x, base + y - 1.4, nz + 0.6, s)
    for x in (12, 15, 28, 51, 62):
        m.sphere(1.2, (x, base + 1.2, nz + 1.2), 'leaf', seg=8, scale=(1.4, 0.9, 0.8))
        m.sphere(0.8, (x + 1.5, base + 1, nz + 1.3), 'green', seg=8, scale=(1.2, 0.9, 0.8))
    for x0, n in ((29.5, 8), (70, 8)):
        for i in range(n):
            m.box(0.32, 1.7, 0.16, (x0 + i * 0.95, base + 2.3, nz + 1.4), 'white', bevel=0, grid=99)
        for y in (1.9, 2.6):
            m.box(n * 0.95, 0.2, 0.1, (x0 + (n - 1) * 0.475, base + y, nz + 1.28), 'white', bevel=0, grid=99)


tb.run(build, 'backdrop_meadow', budget=12000)

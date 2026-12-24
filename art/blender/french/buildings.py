"""B1 to B6: La place's buildings. Each stands where town.ts drew its own, on the same footprint, facing +z.

    npm run models -- french buildings --render"""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402
from _town import D, F, FLAT, bracket, flowers, house, lollipop, shop_window, soften  # noqa: E402


def clock(m, x, y, z, r=0.5, rim='navy'):
    m.cyl(r, r, 0.12, (x, y, z), 'white', 'matte', seg=m.d(32, 14), rot=FLAT, bevel=0.02)
    m.torus(r, 0.06, (x, y, z + 0.05), rim, seg=m.d(32, 14), rseg=8 if m.hi else 5)
    for k in range(m.d(12, 0)):
        a = math.tau * k / 12
        m.box(0.035, 0.09, 0.03, (x + 0.8 * r * math.sin(a), y + 0.8 * r * math.cos(a), z + 0.07), 'ink', bevel=0, rot=(0, 0, -a))
    m.box(0.05, r * 0.66, 0.03, (x, y + r * 0.28, z + 0.09), 'ink', 'metal', bevel=0.01)
    m.box(0.055, r * 0.46, 0.03, (x + r * 0.17, y - r * 0.08, z + 0.09), 'ink', 'metal', bevel=0.01, rot=(0, 0, 2.0 + math.pi / 2 - 0.4))


def ecole(m):
    w, h = 6.2, 5.0
    house(m, w, h, 'peach', 'french_blue', 'red', cols=3)
    # The clock stands in a stone gable over the front
    m.prism([(-0.95, 0), (0.95, 0), (0.95, 0.75), (0, 1.5), (-0.95, 0.75)], 0.35, (0, h + 0.2, F + 0.02), 'ivory', bevel=0.05)
    clock(m, 0, h + 0.85, F + 0.24, 0.48)
    for s in (-1, 1):
        shop = 1.9 * s
        m.window(shop, 1.45, F, 1.1, 1.2, 'white')
    # A flag, blue, white and red, on the roof
    m.cyl(0.045, 0.045, 2.3, (2.55, h + 2.7, 0.9), 'white', seg=8)
    m.sphere(0.09, (2.55, h + 3.9, 0.9), 'yellow', 'shiny', seg=10)
    with m.node('flag', (2.6, h + 3.4, 0.9)):
        for k, c in enumerate(('french_blue', 'white', 'red')):
            m.box(0.42, 0.78, 0.05, (2.82 + 0.41 * k, h + 3.4 + 0.02 * k, 0.9 + 0.04 * math.sin(k * 1.7)), c, 'fabric', bevel=0.012, rot=(0, 0.16 * (1 if k % 2 else -1), 0))
    # The bell by the door
    bx, by = 0.98, 2.15
    for s in (-1, 1):
        m.box(0.07, 0.62, 0.07, (bx + 0.23 * s, by, F + 0.42), 'oak', bevel=0.02)
    m.box(0.6, 0.09, 0.12, (bx, by + 0.32, F + 0.42), 'oak', bevel=0.03)
    m.box(0.5, 0.08, 0.45, (bx, by - 0.32, F + 0.2), 'oak', bevel=0.02)
    with m.node('bell', (bx, by + 0.27, F + 0.42)):
        m.lathe([(0, 0.24), (0.07, 0.23), (0.11, 0.1), (0.13, -0.04), (0.18, -0.12), (0, -0.1)], (bx, by, F + 0.42), 'yellow', 'shiny', seg=m.d(18, 10))
        m.sphere(0.04, (bx, by - 0.14, F + 0.42), 'orange', seg=8)


def baguette(m, a, b, r=0.09):
    ax, ay, az = a
    bx, by, bz = b
    ln = math.dist(a, b)
    m.cyl(r, r, ln, ((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), 'oak', seg=m.d(12, 7), rot=(math.atan2(bz - az, by - ay), 0, -math.atan2(bx - ax, by - ay)), bevel=0.05)


def croissant(m, at, s=1.0, col='oak'):
    """A fat crescent, in rolls that get smaller to its tips."""
    x, y, z = at
    n = m.d(9, 5)
    for k in range(n):
        t = 2 * k / (n - 1) - 1
        a = t * 1.35
        r = (0.24 - 0.13 * abs(t) ** 1.5) * s
        m.sphere(r, (x + 0.62 * s * math.sin(a), y - 0.62 * s * math.cos(a) + 0.5 * s, z), col if k % 2 else soften(col, 'orange', 0.3), 'shiny', seg=m.d(10, 7), scale=(0.75, 1.12, 1), rot=(0, 0, a))


def boulangerie(m):
    w, h = 5.2, 4.2
    house(m, w, h, 'butter', 'leaf', 'orange', door_x=1.25, awn_w=4.8)
    shop_window(m, -0.95, F, 2.5, 'leaf')
    # In the window: baguettes standing in a basket, a cake with three floors and round loaves
    z = F + 0.24
    m.lathe([(0, 0.76), (0.27, 0.76), (0.34, 1.15), (0, 1.12)], (-1.7, 0, z), 'wood', 'plank', seg=m.d(18, 9))
    for k in range(3):
        baguette(m, (-1.82 + 0.12 * k, 1.05, z), (-1.98 + 0.28 * k, 1.92, z + 0.02))
    for k, (r, c) in enumerate(((0.34, 'pink'), (0.25, 'white'), (0.16, 'pink'))):
        m.cyl(r, r, 0.24, (-0.75, 0.87 + 0.24 * k, z), c, seg=m.d(24, 10), bevel=0.03)
    m.sphere(0.075, (-0.75, 1.52, z), 'red', 'shiny', seg=10)
    for x, y in ((-0.15, 0.86), (0.08, 0.86), (-0.03, 1.02)):
        m.sphere(0.14, (x, y, z), 'oak', seg=m.d(12, 7), scale=(1.1, 0.75, 1))
    # A giant croissant for a sign, held out at the corner
    with m.node('sign', (-2.05, 3.3, F + 0.55)):
        croissant(m, (-2.05, 3.42, F + 0.75), 0.72)
    bracket(m, -2.05, 3.95)


def maison(m):
    w, h = 4.6, 4.0
    house(m, w, h, soften('lilac', 'white', 0.45), 'purple', 'pink', awn_w=2.6)
    for s in (-1, 1):
        m.window(1.45 * s, 1.5, F, 0.85, 1.0, 'white', sill=False)
        flowers(m, 1.45 * s, 0.78, F + 0.22, 1.2, ('yellow', 'pink', 'white'))
    # A cat for a weather vane, with its tail in the air
    x, y = -1.1, h + 2.0
    m.cyl(0.035, 0.035, 0.9, (x, y + 0.15, 0), 'navy', seg=8)
    with m.node('vane', (x, y + 0.6, 0)):
        m.sphere(0.2, (x, y + 0.74, 0), 'navy', seg=m.d(16, 8), scale=(1.5, 0.95, 0.5))
        m.sphere(0.15, (x + 0.3, y + 0.98, 0), 'navy', seg=m.d(16, 8), scale=(1, 0.95, 0.6))
        for s in (-1, 1):
            m.cone(0.055, 0.13, (x + 0.3 + 0.08 * s, y + 1.14, 0), 'navy', seg=8)
        m.torus(0.17, 0.04, (x - 0.36, y + 0.95, 0), 'navy', seg=m.d(14, 8), rseg=6, arc=math.pi * 1.2, rot=(0, 0, -0.6))


def gare(m):
    w, h = 5.4, 4.4
    house(m, w, h, soften('sky', 'white', 0.55), 'navy', 'french_blue', chimney=False)
    for s in (-1, 1):
        m.window(1.75 * s, 1.45, F, 1.0, 1.2, 'white')
    # The big round clock, held out on a bracket
    m.prism([(-0.95, 0), (0.95, 0), (0.95, 0.75), (0, 1.5), (-0.95, 0.75)], 0.35, (0, h + 0.2, F + 0.02), 'white', bevel=0.05)
    clock(m, 0, h + 0.85, F + 0.24, 0.5, 'red')
    # The platform, a yellow line, a bench and a small roof on two posts
    x, z = 4.3, -0.6
    m.box(3.2, 0.3, 5.0, (x, 0.15, z), 'stone', 'matte', bevel=0.05, grid=1.2)
    m.box(0.16, 0.04, 4.8, (x + 1.25, 0.31, z), 'yellow', bevel=0.01)
    for dz in (-1.6, 1.6):
        m.cyl(0.08, 0.1, 2.7, (x - 0.35, 1.6, z + dz), 'navy', seg=m.d(12, 7))
        if m.hi:
            m.torus(0.3, 0.035, (x - 0.35, 2.62, z + dz), 'navy', seg=16, rseg=6, arc=math.pi / 2)
    for k in range(8):
        m.box(2.2, 0.08, 0.56, (x - 0.1, 3.02, z - 1.96 + 0.56 * k), ('french_blue', 'white')[k % 2], 'fabric', rot=(0, 0, -0.12), bevel=0.02)
    for i in range(3):
        m.box(0.14, 0.07, 1.6, (x - 0.95 + 0.17 * i, 0.72, z), 'oak', 'plank', bevel=0.02)
    for dz in (-0.55, 0.55):
        m.box(0.5, 0.42, 0.1, (x - 0.78, 0.5, z + dz), 'navy', bevel=0.02)
    m.marker('train_spot', (6.4, 0, -0.6))


FRUIT = (('red', 'green', 'orange'), ('yellow', 'red', 'orange'))


def marche_stalls(m):
    """Two stalls side by side. In the game they stand along the left of the square and face right."""
    m.bevel_steps = 1
    for k in range(2):
        x = -1.3 + 2.6 * k
        m.box(2.2, 0.84, 1.3, (x, 0.42, 0), 'wood', 'plank', bevel=0.05)
        m.box(2.34, 0.1, 1.44, (x, 0.88, 0), 'oak', 'plank', bevel=0.03)
        for sx in (-1, 1):
            for sz in (-1, 1):
                m.box(0.11, 2.4 if sz < 0 else 2.1, 0.11, (x + 1.02 * sx, 1.2 if sz < 0 else 1.05, 0.6 * sz), 'white', bevel=0.025)
        for s in range(6):
            c = ('white', ('red', 'green')[k])[s % 2]
            m.box(0.41, 0.07, 1.75, (x - 1.0 + 0.4 * s, 2.32, 0.05), c, 'fabric', rot=(0.24, 0, 0), bevel=0.018)
            m.cyl(0.19, 0.19, 0.06, (x - 1.0 + 0.4 * s, 2.07, 0.92), c, 'fabric', seg=m.d(14, 8), rot=FLAT, bevel=0.015 if m.hi else 0)
        for f in range(3):
            cx = x - 0.7 + 0.7 * f
            m.box(0.62, 0.2, 0.86, (cx, 1.05, 0.1), 'oak', 'plank', rot=(0.3, 0, 0), bevel=0)
            for n in range(m.d(8, 4)):
                i, j = (n % 2, n // 2) if m.hi else (n % 2, n // 2 * 2)
                m.sphere(0.135, (cx - 0.14 + 0.28 * i, 1.32 - 0.075 * j, -0.2 + 0.2 * j), FRUIT[k][f], 'shiny', seg=m.d(8, 6))
        for s in (-1, 1):
            m.box(0.06, 0.4, 0.62, (x + 1.13 * s, 0.4, 0), 'butter', bevel=0.02) if m.hi else None
    # A pole between them with a card: an apple and a carrot
    m.cyl(0.05, 0.06, 2.9, (0, 1.45, -0.3), 'white', seg=8)
    m.box(1.3, 0.72, 0.09, (0, 2.95, -0.25), 'cream', 'card', bevel=0.04)
    m.sphere(0.2, (-0.28, 2.93, -0.17), 'red', 'shiny', seg=m.d(16, 8), scale=(1, 0.95, 0.4))
    m.sphere(0.07, (-0.2, 3.15, -0.17), 'leaf', 'matte', seg=8, scale=(1.5, 0.7, 0.5))
    m.cone(0.12, 0.42, (0.3, 2.88, -0.17), 'orange', seg=m.d(12, 7), rot=(0, 0, math.pi + 0.35))
    for t in (-0.4, 0, 0.4):
        m.sphere(0.05, (0.38 + 0.08 * t, 3.15, -0.17), 'leaf', 'matte', seg=8, scale=(0.7, 1.7, 0.6), rot=(0, 0, -t))
    # A barrel of apples at the end, a crate on the ground
    m.barrel(2.75, 0.1, 'oak', 0.75, 0.32)
    for a in range(m.d(5, 3)):
        m.sphere(0.13, (2.75 + 0.16 * math.cos(a * 1.26), 0.84, 0.1 + 0.16 * math.sin(a * 1.26)), 'green', 'shiny', seg=m.d(12, 7))
    m.marker('door_spot', (0, 0, 1.6))


def duck(m, x, z, s=1.0, ry=0.0):
    c, n = math.cos(ry), math.sin(ry)
    m.sphere(0.2 * s, (x, 0.17 * s, z), 'yellow', seg=m.d(14, 8), scale=(1.25, 0.8, 0.95), rot=(0, ry, 0))
    m.sphere(0.13 * s, (x + 0.17 * s * c, 0.37 * s, z - 0.17 * s * n), 'yellow', seg=m.d(14, 8))
    m.sphere(0.06 * s, (x + 0.3 * s * c, 0.35 * s, z - 0.3 * s * n), 'orange', seg=8, scale=(1.2, 0.5, 1))


def parc(m):
    """The gate and railings, and a corner of the park behind them (-z). In the game it turns to face the square."""
    green = soften('leaf', 'navy', 0.25)
    for s in (-1, 1):
        m.box(0.42, 0.3, 0.42, (1.25 * s, 0.15, 0), 'stone', 'matte', bevel=0.05)
        m.box(0.24, 2.6, 0.24, (1.25 * s, 1.4, 0), green, bevel=0.05)
        m.sphere(0.2, (1.25 * s, 2.84, 0), 'yellow', 'shiny', seg=m.d(16, 9))
        # Curly ends that stand out from the gate posts
        m.torus(0.24, 0.05, (1.25 * s + 0.3 * s, 2.3, 0), green, seg=m.d(20, 10), rseg=6)
        for k in range(6):
            x = s * (1.7 + 0.4 * k)
            m.cyl(0.035, 0.035, 0.95, (x, 0.48, 0), green, seg=6)
            m.sphere(0.065, (x, 1.0, 0), green, seg=m.d(8, 6))
        for y in (0.2, 0.82):
            m.box(2.45, 0.07, 0.07, (s * 2.6, y, 0), green, bevel=0.02)
    m.torus(1.25, 0.085, (0, 2.6, 0), green, seg=m.d(32, 14), rseg=8, arc=math.pi)
    m.torus(0.98, 0.05, (0, 2.6, 0), green, seg=m.d(28, 12), rseg=6, arc=math.pi)
    for k in range(m.d(5, 0)):
        a = math.pi * (k + 1) / 6
        m.sphere(0.07, (1.115 * math.cos(a), 2.6 + 1.115 * math.sin(a), 0), 'yellow', 'shiny', seg=8)
    m.box(8.0, 0.1, 5.2, (0, 0.03, -2.7), 'grass', 'matte', bevel=0.03, grid=1.0)
    m.box(1.3, 0.03, 2.2, (0, 0.09, -1.1), 'sand', 'matte', bevel=0.012)
    # The pond, with a stone edge and two toy ducks
    m.lathe([(0, 0.1), (1.12, 0.1), (1.12, 0.17), (1.32, 0.16), (1.34, 0.05)], (1.7, 0, -2.9), 'ivory', 'matte', seg=m.d(36, 18), sharp=40, ends=(False, False))
    m.lathe([(0, 0.13), (1.14, 0.13), (1.14, 0.08)], (1.7, 0, -2.9), 'sky', 'shiny', seg=m.d(36, 18))
    duck(m, 1.35, -2.7, 1.0, 0.4); duck(m, 2.15, -3.2, 0.8, 2.6)
    for x, z, h, r, c in ((-2.7, -2.5, 2.7, 1.05, 'leaf'), (-0.7, -4.4, 3.0, 1.1, 'green'), (3.1, -4.3, 2.6, 0.95, 'leaf')):
        lollipop(m, x, z, h, r, c)
    m.bench(-1.6, -1.0, 0.35, 'oak', 'navy', 1.3)
    for k in range(m.d(10, 5)):
        a = math.tau * k / m.d(10, 5)
        x, z = 3.2 + 0.42 * math.cos(a), -1.1 + 0.42 * math.sin(a)
        m.sphere(0.15, (x, 0.13, z), 'leaf', 'matte', seg=8, scale=(1, 0.8, 1))
        m.sphere(0.1, (x, 0.3, z), ('red', 'yellow', 'pink', 'white')[k % 4], 'matte', seg=8)
    m.marker('door_spot', (0, 0, 0.8))


BUDGET = {'ecole': 10000, 'boulangerie': 9000, 'maison': 8000, 'gare': 12000, 'marche_stalls': 8000, 'parc': 9000}
tb.run_many({'ecole': ecole, 'boulangerie': boulangerie, 'maison': maison, 'gare': gare, 'marche_stalls': marche_stalls, 'parc': parc}, BUDGET)

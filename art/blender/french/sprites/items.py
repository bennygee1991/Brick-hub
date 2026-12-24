"""P12, P13, P14: the bakery's things, the market's fruit and the basket, as one sheet of equal squares (6 across).

    npm run sprites -- french --only items

The page shows one square of it over the drawn picture (`.ft-made svg[data-item]` in styles.css), so the order here
is the order in src/homework/french/art.ts (ITEMS)."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib'), os.path.join(HERE, '..', '..', 'homework', 'sprites')]
import sprite_render as sr  # noqa: E402
import toybrick as tb  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402

COLS, ROWS = 6, 3
CRUST, GOLD = '#C98545', 'oak'


def ball(m, r, at, col, k=(1, 1, 1), mat='shiny', rot=None, seg=28):
    m.sphere(r, at, col, mat, seg=seg, scale=k, rot=rot)


def leaf(m, x, y, z, a=0.5, s=1.0):
    ball(m, 0.09 * s, (x + 0.08 * s * math.cos(a), y + 0.08 * s * math.sin(a), z), 'leaf', (1.35, 0.6, 0.4), 'toy', (0, 0, a), 18)


def croissant(m):
    n = 9
    for k in range(n):
        t = 2 * k / (n - 1) - 1
        a = t * 1.45
        r = 0.175 - 0.095 * abs(t) ** 1.4
        ball(m, r, (0.31 * math.sin(a), 0.28 * math.cos(a) - 0.12, 0), CRUST if k % 2 else GOLD, (0.62, 1.15, 1), 'shiny', (0, 0, -a))


def smooth(prof, n=5):
    """More points along a profile, on a soft curve through the ones given."""
    out = []
    for i in range(len(prof) - 1):
        p0, p1, p2, p3 = prof[max(0, i - 1)], prof[i], prof[i + 1], prof[min(len(prof) - 1, i + 2)]
        for k in range(n):
            t = k / n
            out.append(tuple(max(0, 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)) if j == 0 else 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
                             for j, (a, b, c, d) in enumerate(zip(p0, p1, p2, p3))))
    return [*out, prof[-1]]


def pain_choc(m):
    # One plump square roll in folded layers, with the ends of two chocolate sticks showing at the side
    ball(m, 0.4, (0, -0.06, 0), CRUST, (1.0, 0.5, 0.62), 'shiny', seg=44)
    for k in range(5):
        x = -0.27 + 0.135 * k
        h = 0.2 - 0.045 * abs(k - 2)
        tube(m, curve((x, -0.14, 0.2), (x + 0.02, h + 0.14, 0.12), (x + 0.02, h - 0.02, -0.22), 14), 0.088, GOLD if k % 2 == 0 else mix, 'shiny', seg=20)
    for z in (0.02, 0.19):
        tube(m, [(0.28, -0.06, z), (0.44, -0.06, z)], 0.062, '#7A3F24', 'shiny', seg=18)


mix = '#D29354'


def baguette(m):
    n = 26
    for k in range(n):
        t = 2 * k / (n - 1) - 1
        ball(m, 0.125 * (1 - abs(t) ** 5 * 0.55), (0.37 * t, 0.28 * t, 0), GOLD, seg=24)
    for k in range(4):
        t = -0.27 + 0.18 * k
        x, y = t, t * 0.757
        tube(m, curve((x - 0.085, y - 0.005, 0.105), (x - 0.0, y + 0.012, 0.158), (x + 0.085, y + 0.005, 0.105)), 0.026, 'butter', 'matte', seg=10)


def gateau(m):
    m.cyl(0.42, 0.42, 0.05, (0, -0.32, 0), 'white', 'shiny', seg=48, bevel=0.02)
    m.cyl(0.34, 0.34, 0.26, (0, -0.17, 0), 'pink', 'toy', seg=48, bevel=0.05)
    m.cyl(0.23, 0.23, 0.22, (0, 0.06, 0), 'cream', 'toy', seg=44, bevel=0.05)
    for k in range(12):
        a = math.tau * k / 12
        ball(m, 0.05, (0.3 * math.cos(a), -0.035, 0.3 * math.sin(a)), 'white', (1, 0.9, 1), 'toy', seg=14)
        if k % 2:
            ball(m, 0.035, (0.345 * math.cos(a), -0.2, 0.345 * math.sin(a)), 'yellow', seg=12)
    ball(m, 0.1, (0, 0.24, 0), 'red', (1, 1.1, 1))
    leaf(m, 0, 0.34, 0.03, 0.4, 0.7); leaf(m, 0, 0.34, 0.03, 2.7, 0.7)


def tarte(m):
    m.lathe([(0, -0.1), (0.32, -0.1), (0.42, 0.03), (0.38, 0.06), (0.34, 0.0), (0, 0.0)], (0, 0, 0), GOLD, 'toy', seg=48, sharp=50)
    for k in range(20):
        a = math.tau * k / 20
        ball(m, 0.05, (0.4 * math.cos(a), 0.04, 0.4 * math.sin(a)), CRUST, (1, 0.8, 1), seg=14)
    m.cyl(0.34, 0.34, 0.05, (0, 0.02, 0), 'butter', 'toy', seg=40, bevel=0.01)
    for r, n, h in ((0.25, 8, 0.1), (0.1, 3, 0.16)):
        for k in range(n):
            a = math.tau * k / n + r
            ball(m, 0.092, (r * math.cos(a), h, r * math.sin(a)), 'red', (1, 1.1, 1))


def macaron(m):
    for s in (-1, 1):
        m.lathe([(0, 0.2), (0.2, 0.19), (0.33, 0.13), (0.38, 0.05), (0.37, 0.02), (0, 0.02)], (0, 0.055 * s, 0), 'pink', 'toy', seg=48, sharp=60, rot=(0, 0, 0 if s > 0 else math.pi))
        for k in range(26):
            a = math.tau * k / 26
            ball(m, 0.036, (0.36 * math.cos(a), 0.075 * s, 0.36 * math.sin(a)), 'pink', (1, 0.8, 1), 'matte', seg=10)
    m.cyl(0.33, 0.33, 0.11, (0, 0, 0), 'cream', 'toy', seg=44, bevel=0.03)


def stalk(m, x, y, h=0.13, lean=0.04, z=0.0):
    tube(m, curve((x, y, z), (x, y + h * 0.6, z), (x + lean, y + h, z)), 0.024, 'wood', 'matte', seg=10)


def pomme(m):
    for s in (-1, 1):
        ball(m, 0.3, (0.085 * s, -0.04, 0), 'red', (0.97, 1.08, 0.95), seg=44)
    stalk(m, 0, 0.21); leaf(m, 0.03, 0.31, 0, 0.35, 1.25)


def banane(m):
    c = curve((-0.34, 0.3, 0), (-0.2, -0.34, 0), (0.4, -0.16, 0), 40)
    n = len(c)
    for k in range(n):
        t = k / (n - 1)
        r = 0.05 + 0.095 * math.sin(math.pi * min(1, max(0, 0.08 + t * 0.86))) ** 0.6
        ball(m, r, tuple(c[k]), 'yellow', (1, 1, 1), 'shiny', seg=22)
    tube(m, [(-0.34, 0.3, 0), (-0.33, 0.4, 0)], 0.045, 'leaf', 'toy'); ball(m, 0.048, (0.42, -0.155, 0), 'wood', mat='matte')


def fraise(m):
    m.lathe(smooth([(0, -0.38), (0.1, -0.33), (0.24, -0.12), (0.31, 0.08), (0.27, 0.2), (0.12, 0.25), (0, 0.25)]), (0, 0, 0), 'red', 'shiny', seg=44, sharp=80)
    for y, n, r in ((-0.2, 6, 0.185), (-0.05, 8, 0.27), (0.1, 9, 0.305)):
        for k in range(n):
            a = math.tau * (k + 0.5 * (n % 2)) / n
            ball(m, 0.021, (r * math.sin(a), y, r * math.cos(a)), 'butter', (0.8, 1.3, 0.8), 'matte', seg=10)
    for k in range(6):
        a = math.tau * k / 6
        ball(m, 0.11, (0.13 * math.sin(a), 0.245, 0.13 * math.cos(a)), 'leaf', (0.5 + 0.9 * abs(math.sin(a)), 0.35, 0.5 + 0.9 * abs(math.cos(a))), 'toy', seg=16)
    stalk(m, 0, 0.26, 0.12, 0.05)


def poire(m):
    m.lathe(smooth([(0, -0.37), (0.17, -0.35), (0.29, -0.24), (0.31, -0.1), (0.24, 0.05), (0.15, 0.16), (0.13, 0.24), (0.08, 0.3), (0, 0.31)]), (0, 0, 0), 'green', 'shiny', seg=44, sharp=80)
    stalk(m, 0, 0.29); leaf(m, 0.03, 0.37, 0, 0.3, 1.1)


def orange(m):
    ball(m, 0.36, (0, -0.02, 0), 'orange', (1, 0.96, 1), seg=48)
    for k in range(5):
        a = math.tau * k / 5
        ball(m, 0.035, (0.05 * math.sin(a), 0.32, 0.05 * math.cos(a)), 'leaf', (1, 0.5, 1), 'matte', seg=12)
    leaf(m, 0.03, 0.34, 0.03, 0.35, 1.3)


def cerises(m):
    tube(m, curve((-0.19, -0.06, 0), (-0.12, 0.26, 0), (0.08, 0.38, 0)), 0.022, 'leaf', 'toy', seg=10)
    tube(m, curve((0.2, -0.12, 0), (0.24, 0.2, 0), (0.08, 0.38, 0)), 0.022, 'leaf', 'toy', seg=10)
    ball(m, 0.19, (-0.2, -0.17, 0.03), 'red', seg=36); ball(m, 0.19, (0.21, -0.23, 0), 'red', seg=36)
    leaf(m, 0.08, 0.37, 0, 0.1, 1.5)


def crepe(m):
    m.prism([(-0.4, 0.2), (0.4, 0.2), (0.33, 0.27), (-0.33, 0.27)], 0.05, (0, 0, -0.03), CRUST, 'toy', bevel=0.02)
    for k, z in enumerate((-0.04, 0.02, 0.08)):
        d = 0.03 * k
        arc = [(0.4 * math.cos(a) * (1 - d), 0.22 + 0.07 * math.sin(a)) for a in [math.pi * j / 14 for j in range(15)]]
        m.prism([(0.02 * k, -0.4 + d), *arc], 0.055, (0, 0, z), 'butter' if k % 2 == 0 else GOLD, 'toy', bevel=0.022)
    for x, y, r in ((-0.12, 0.12, 0.05), (0.1, 0.02, 0.06), (0.15, 0.18, 0.035), (0.0, -0.17, 0.035)):
        ball(m, r, (x, y, 0.105), CRUST, (1, 1, 0.15), 'matte', seg=16)
    ball(m, 0.075, (0.0, 0.1, 0.15), 'red', (1, 1, 0.8))


def carotte(m):
    m.lathe([(0, -0.42), (0.05, -0.38), (0.13, -0.1), (0.18, 0.1), (0.15, 0.18), (0, 0.19)], (0, 0, 0), 'orange', 'toy', seg=36, sharp=80)
    for y, r in ((-0.18, 0.118), (0.0, 0.158)):
        m.torus(r, 0.011, (0, y, 0), CRUST, 'matte', seg=32, rseg=8, rot=FLAT)
    for a in (-0.5, 0, 0.5):
        ball(m, 0.075, (0.14 * math.sin(a), 0.19 + 0.13 * math.cos(a), 0), 'leaf', (0.6, 2.0, 0.6), 'matte', (0, 0, -a), 18)


def tomate(m):
    ball(m, 0.35, (0, -0.04, 0), 'red', (1.05, 0.9, 1), seg=48)
    for k in range(6):
        a = math.tau * k / 6
        ball(m, 0.1, (0.11 * math.sin(a), 0.265, 0.11 * math.cos(a)), 'leaf', (0.4 + 0.9 * abs(math.sin(a)), 0.3, 0.4 + 0.9 * abs(math.cos(a))), 'matte', seg=14)
    stalk(m, 0, 0.28, 0.1, 0.03)


def raisins(m):
    for y, xs in ((0.12, (-0.24, -0.08, 0.08, 0.24)), (-0.02, (-0.16, 0, 0.16)), (-0.15, (-0.09, 0.09)), (-0.28, (0,))):
        for x in xs:
            ball(m, 0.105, (x, y, 0.0), 'purple', seg=26); ball(m, 0.1, (x * 0.75, y + 0.04, 0.1), 'purple', seg=26)
    stalk(m, 0, 0.17, 0.18, 0.06); leaf(m, 0.05, 0.28, 0.08, 0.15, 1.6)


def citron(m):
    m.lathe(smooth([(0, -0.4), (0.06, -0.37), (0.09, -0.32), (0.22, -0.22), (0.28, 0), (0.22, 0.22), (0.09, 0.32), (0.05, 0.37), (0, 0.38)]), (0, 0, 0), 'yellow', 'shiny', seg=44, sharp=80, rot=(0, 0, -0.95))
    leaf(m, 0.26, 0.27, 0.03, 0.6, 1.3)


def panier(m):
    m.lathe([(0, -0.34), (0.25, -0.34), (0.38, 0.02), (0.34, 0.03), (0.22, -0.28), (0, -0.28)], (0, 0, 0), GOLD, 'plank', seg=44, sharp=40, scale=(1, 1, 0.7))
    for y, r in ((-0.24, 0.29), (-0.12, 0.333), (0.02, 0.385)):
        m.lathe([(r - 0.02, y - 0.035), (r + 0.015, y - 0.03), (r + 0.02, y + 0.03), (r - 0.02, y + 0.035)], (0, 0, 0), 'wood', 'toy', seg=44, sharp=60, scale=(1, 1, 0.7), ends=(False, False))
    tube(m, curve((-0.36, 0.02, 0), (0, 0.8, 0), (0.36, 0.02, 0), 20), 0.03, 'wood', 'toy', seg=12)


# (how to make it, how far it leans back or round, so its best side shows)
ITEMS = [(croissant, (0, 0, 0)), (pain_choc, (0.35, -0.45, 0.08)), (baguette, (0, 0, 0)), (gateau, (0.38, 0, 0)), (tarte, (0.8, 0, 0)), (macaron, (0.4, 0, 0.12)),
         (pomme, (0.25, 0, 0)), (banane, (0, 0, 0)), (fraise, (0.2, 0, 0.12)), (poire, (0.15, 0, 0)), (orange, (0.35, 0, 0)), (cerises, (0, 0, 0)),
         (crepe, (0, 0, 0)), (carotte, (0.1, 0, -0.55)), (tomate, (0.4, 0, 0)), (raisins, (0, 0, 0)), (citron, (0, 0, 0)), (panier, (0.42, 0, 0))]


def build(m):
    for k, (make, _) in enumerate(ITEMS):
        with m.node(make.__name__, (0, 0, 0)):
            make(m)


sr.plain_shade()
sr.photo('items', 'sheet', light='daytime', clear=True)
m = sr.model('items', build)
sr.setup_sprite_scene(192 * COLS, COLS, ROWS, angle='front', outline=True, origin=(0, 1), samples=48)
for k, (make, lean) in enumerate(ITEMS):
    # each in its own square, and far in front of its neighbours, so no shadow falls from one to the next
    sr.move(m, make.__name__, (k % COLS + 0.5, -(k // COLS) - 0.5, 1.5 * (k % 5)))
    sr.turn(m, make.__name__, lean)
sr.take(m)
sr.finish()

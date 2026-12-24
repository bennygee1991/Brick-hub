"""The things in Puzzle Lane's pictures, by the names in src/homework/detective/stories.ts. Each is about 1 unit across
and stands on y 0. A word card hangs on the front of each, so nothing here is thin or busy in its middle."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _dt import FLAT, TAU, a_ball, ball, curve, lying, mix, rim, rod, slab, tube, turned  # noqa: E402,F401


def oven(m):
    m.box(0.86, 0.86, 0.5, (0, 0.47, 0), 'silver', bevel=0.05)
    m.box(0.92, 0.07, 0.56, (0, 0.92, 0), 'steel', bevel=0.025)
    m.cyl(0.27, 0.27, 0.05, (0, 0.36, 0.26), 'steel', 'metal', seg=40, rot=FLAT, bevel=0.015)
    m.cyl(0.21, 0.21, 0.06, (0, 0.36, 0.265), 'butter', 'glow', seg=36, rot=FLAT, bevel=0.01)
    for x in (-0.08, 0.08):
        ball(m, 0.075, x, 0.31, 0.27, 'oak', 1, 0.7, 0.5, 'matte')
    rod(m, (-0.24, 0.66, 0.31), (0.24, 0.66, 0.31), 0.028, 'red')
    for x, c in ((-0.28, 'red'), (0, 'yellow'), (0.28, 'red')):
        m.cyl(0.055, 0.055, 0.06, (x, 0.79, 0.27), c, seg=24, rot=FLAT, bevel=0.012)
    for s in (-1, 1):
        m.cyl(0.05, 0.05, 0.06, (s * 0.34, 0.03, 0.15), 'navy', seg=18, bevel=0.01)


def jar(m, x, h, col, z=0):
    m.cyl(0.15, 0.15, h, (x, h / 2, z), col, 'shiny', seg=32, bevel=0.04)
    m.cyl(0.165, 0.17, 0.1, (x, h + 0.04, z), 'cream', 'fabric', seg=32, bevel=0.03)
    m.box(0.16, 0.11, 0.02, (x, h * 0.48, z + 0.15), 'cream', 'matte', bevel=0.01)


def jars(m):
    jar(m, -0.35, 0.44, 'red')
    jar(m, 0.0, 0.56, 'orange', -0.04)
    jar(m, 0.35, 0.44, 'purple')


def cake(m):
    m.cyl(0.46, 0.44, 0.05, (0, 0.3, 0), 'cream', 'shiny', seg=48, bevel=0.015)
    turned(m, [(0.2, 0), (0.18, 0.04), (0.06, 0.09), (0.06, 0.22), (0.16, 0.28)], (0, 0, 0), 'cream', 'shiny')
    m.cyl(0.36, 0.36, 0.24, (0, 0.44, 0), 'peach', 'matte', seg=44, bevel=0.04)
    for k in range(18):
        a = TAU * k / 18
        ball(m, 0.06, 0.33 * math.cos(a), 0.55, 0.33 * math.sin(a), 'pink', mat='matte', seg=16)
    m.cyl(0.24, 0.24, 0.22, (0, 0.67, 0), 'cream', 'matte', seg=40, bevel=0.04)
    for k in range(7):
        a = TAU * k / 7 + 0.3
        ball(m, 0.05, 0.16 * math.cos(a), 0.8, 0.16 * math.sin(a), 'white', mat='matte', seg=14)
    ball(m, 0.075, 0, 0.86, 0, 'red', mat='shiny')
    tube(m, curve((0, 0.92, 0), (0.02, 1.0, 0), (0.07, 1.02, 0)), 0.01, 'leaf')


def bread(m):
    ball(m, 0.36, 0, 0.27, 0, 'oak', 1.35, 0.72, 0.8, 'matte', seg=40)
    m.box(0.98, 0.05, 0.5, (0, 0.025, 0), 'wood', 'plank', bevel=0.018)
    for x in (-0.22, 0, 0.22):
        # Along the loaf's own curve, from the front over the top
        side = math.sqrt(1 - (x / 0.486) ** 2)
        tube(m, [(x + 0.14 * (t - 0.5), 0.27 + 0.262 * side * math.sin(a), 0.29 * side * math.cos(a)) for t, a in [(k / 8, 0.55 + 0.75 * k / 8) for k in range(9)]], 0.024, 'butter', 'matte')


def teapot(m):
    ball(m, 0.31, 0, 0.33, 0, 'teal', 1.08, 0.95, 1, 'shiny', seg=40)
    m.cyl(0.19, 0.2, 0.05, (0, 0.045, 0), 'teal', 'shiny', seg=30, bevel=0.015)
    m.sphere(0.17, (0, 0.6, 0), 'yellow', 'shiny', seg=30, scale=(1, 0.42, 1))
    ball(m, 0.055, 0, 0.7, 0, 'red', mat='shiny', seg=18)
    tube(m, curve((-0.27, 0.27, 0), (-0.45, 0.3, 0), (-0.49, 0.53, 0)), 0.05, 'teal', 'shiny')
    tube(m, curve((0.28, 0.46, 0), (0.62, 0.48, 0), (0.27, 0.17, 0), 18), 0.04, 'yellow', 'shiny')


def tray(m, w=1.0):
    m.box(w, 0.045, 0.52, (0, 0.03, 0), 'silver', 'metal', bevel=0.02)


def buns(m):
    tray(m)
    for x, y, z in ((-0.33, 0.12, 0.1), (0, 0.12, 0.1), (0.33, 0.12, 0.1), (-0.17, 0.12, -0.12), (0.17, 0.12, -0.12), (-0.17, 0.3, 0), (0.17, 0.3, 0)):
        ball(m, 0.16, x, y, z, mix('oak', 'orange', 0.25), 1.05, 0.72, 0.95, 'shiny', seg=26)
        ball(m, 0.05, x, y + 0.105, z, 'cream', 1.3, 0.35, 1.2, 'matte', seg=14)
        ball(m, 0.028, x, y + 0.128, z, 'red', mat='shiny', seg=12)


def tarts(m):
    tray(m)
    for x in (-0.33, 0, 0.33):
        turned(m, [(0, 0.05), (0.11, 0.05), (0.17, 0.17), (0.15, 0.18), (0, 0.15)], (x, 0, 0.03), 'oak', 'matte')
        ball(m, 0.14, x, 0.17, 0.03, 'red', 1, 0.45, 1, 'shiny')
        m.star(0.055, 0.03, (x, 0.235, 0.05), 'butter', 'butter', rot=(-1.1, 0, 0))


def flour_sack(m):
    ball(m, 0.36, 0, 0.32, 0, 'cream', 1, 0.95, 0.75, 'fabric', seg=36)
    ball(m, 0.3, 0, 0.5, 0, 'cream', 1, 0.75, 0.72, 'fabric', seg=34)
    turned(m, [(0.13, 0.7), (0.21, 0.86), (0.18, 0.86), (0.1, 0.72)], (0, 0, 0), 'cream', 'fabric')
    lying(m, 0.145, 0.03, (0, 0.71, 0), 'red', 'fabric')
    m.box(0.3, 0.2, 0.02, (0, 0.37, 0.275), 'butter', 'fabric', bevel=0.01, rot=(-0.05, 0, 0))
    rod(m, (0, 0.3, 0.3), (0, 0.44, 0.29), 0.012, 'oak', 'matte')
    for s in (-1, 1):
        for y in (0.35, 0.39, 0.43):
            ball(m, 0.02, s * 0.026, y, 0.298, 'oak', 0.8, 1.3, 0.5, rot=(0, 0, -s * 0.6), seg=12)


def bicycle(m):
    for x in (-0.31, 0.31):
        rim(m, 0.215, 0.032, (x, 0.25, 0), 'navy', 'matte')
        for k in range(4):
            a = math.pi * k / 4
            rod(m, (x - 0.2 * math.cos(a), 0.25 - 0.2 * math.sin(a), 0), (x + 0.2 * math.cos(a), 0.25 + 0.2 * math.sin(a), 0), 0.007, 'silver', 'tin')
        ball(m, 0.035, x, 0.25, 0, 'yellow', seg=16)
    A, B, C, D = (-0.31, 0.25, 0), (-0.15, 0.58, 0), (0.2, 0.6, 0), (-0.02, 0.24, 0)
    for a, b in ((A, B), (B, C), (C, (0.31, 0.25, 0)), (B, D), (D, C), (A, D)):
        rod(m, a, b, 0.028, 'red', 'shiny')
    rod(m, B, (-0.17, 0.66, 0), 0.02, 'silver', 'tin')
    ball(m, 0.09, -0.18, 0.68, 0, 'wood', 1.2, 0.4, 0.75, 'matte')
    tube(m, [(0.2, 0.6, 0), (0.17, 0.74, 0), (0.1, 0.76, 0.1)], 0.02, 'silver', 'tin')
    m.box(0.24, 0.16, 0.2, (0.36, 0.66, 0.03), 'oak', 'fabric', bevel=0.03)
    for x, c in ((0.31, 'orange'), (0.41, 'butter')):
        ball(m, 0.055, x, 0.76, 0.03, c, mat='matte', seg=18)


def basket(m):
    turned(m, [(0, 0.02), (0.29, 0.02), (0.37, 0.36), (0.34, 0.36), (0.27, 0.12), (0, 0.12)], (0, 0, 0), 'oak', 'fabric')
    lying(m, 0.365, 0.035, (0, 0.36, 0), 'wood', 'fabric')
    lying(m, 0.33, 0.018, (0, 0.2, 0), 'wood', 'fabric')
    tube(m, [(0.35 * math.cos(a), 0.36 + 0.46 * math.sin(a), 0) for a in [math.pi * k / 20 for k in range(21)]], 0.03, 'wood', 'fabric')
    for x, y, z, c in ((-0.17, 0.42, 0.06, 'red'), (0.02, 0.45, 0.12, 'green'), (0.19, 0.42, 0.05, 'red'), (-0.05, 0.44, -0.12, 'yellow'), (0.14, 0.45, -0.12, 'orange')):
        ball(m, 0.115, x, y, z, c, mat='shiny', seg=24)
        rod(m, (x, y + 0.1, z), (x + 0.01, y + 0.15, z), 0.01, 'wood')


def tree(m):
    turned(m, [(0.13, 0), (0.09, 0.1), (0.075, 0.4)], (0, 0, 0), 'wood', 'matte')
    for x, y, z, r, c in ((0, 0.75, 0, 0.32, 'leaf'), (-0.25, 0.58, 0.05, 0.22, 'grass'), (0.26, 0.6, 0.05, 0.23, 'grass'), (0.05, 0.56, 0.18, 0.2, 'leaf')):
        ball(m, r, x, y, z, c, mat='matte', seg=30)
    for x, y, z in ((-0.12, 0.8, 0.29), (0.17, 0.7, 0.3), (0.3, 0.65, 0.26)):
        ball(m, 0.04, x, y, z, 'red', mat='shiny', seg=16)


def kite(m):
    slab(m, [(0, 0.2), (0.3, 0.68), (0, 0.98), (-0.3, 0.68)], 0.05, 'red', bevel=0.02)
    slab(m, [(0, 0.24), (0, 0.66), (-0.26, 0.67)], 0.012, 'yellow', (0, 0, 0.03), 'matte', 0.003)
    slab(m, [(0, 0.7), (0.26, 0.69), (0, 0.94)], 0.012, 'yellow', (0, 0, 0.03), 'matte', 0.003)
    tube(m, curve((0, 0.2, 0), (0.18, 0.1, 0), (-0.1, 0.03, 0)), 0.012, 'cream')
    for x, y, c in ((0.07, 0.125, 'teal'), (-0.04, 0.05, 'blue')):
        for s in (-1, 1):
            ball(m, 0.045, x + s * 0.04, y, 0.01, c, 1.1, 0.75, 0.5, 'fabric', seg=14)


def duck_house(m):
    m.box(0.95, 0.07, 0.6, (0, 0.05, 0), 'wood', 'plank', bevel=0.02)
    m.box(0.62, 0.42, 0.42, (0, 0.29, 0), 'cream', 'plank', bevel=0.02)
    slab(m, [(-0.31, 0.5), (0.31, 0.5), (0, 0.8)], 0.42, 'cream', bevel=0.01)
    for s in (-1, 1):
        m.box(0.52, 0.06, 0.56, (s * 0.2, 0.66, 0), 'red', 'tile', bevel=0.02, rot=(0, 0, -s * 0.77))
    slab(m, [(-0.12, 0)] + [(0.12 * math.cos(a), 0.17 + 0.12 * math.sin(a)) for a in [math.pi - math.pi * k / 14 for k in range(15)]] + [(0.12, 0)], 0.02, 'slate', (0, 0.09, 0.21), 'matte', 0.004)
    ball(m, 0.035, 0, 0.63, 0.22, 'yellow', seg=14)


def bench(m):
    for z, y in ((0.12, 0.38), (-0.02, 0.38)):
        m.box(1.0, 0.05, 0.12, (0, y, z), 'oak', 'plank', bevel=0.02)
    for y in (0.56, 0.71):
        m.box(1.0, 0.11, 0.05, (0, y, -0.13), 'oak', 'plank', bevel=0.02)
    for s in (-1, 1):
        rod(m, (s * 0.38, 0.03, 0.14), (s * 0.38, 0.35, 0.14), 0.032, 'teal')
        rod(m, (s * 0.38, 0.03, -0.18), (s * 0.38, 0.72, -0.17), 0.032, 'teal')
        rod(m, (s * 0.38, 0.35, 0.14), (s * 0.38, 0.35, -0.17), 0.028, 'teal')


def bridge(m):
    arc = [math.pi * (0.12 + 0.76 * k / 12) for k in range(13)]
    for a in arc:
        m.box(0.13, 0.05, 0.5, (0.54 * math.cos(a), 0.08 + 0.36 * math.sin(a), 0), 'oak', 'plank', bevel=0.015, rot=(0, 0, a - math.pi / 2))
    for z in (-0.24, 0.24):
        tube(m, [(0.54 * math.cos(a), 0.36 + 0.38 * math.sin(a), z) for a in arc], 0.03, 'red')
        for a in arc[::3]:
            rod(m, (0.54 * math.cos(a), 0.1 + 0.36 * math.sin(a), z), (0.54 * math.cos(a), 0.36 + 0.38 * math.sin(a), z), 0.024, 'red')


def lily_pad(m):
    for x, z, r, t in ((-0.08, 0.05, 0.36, 0.5), (0.36, -0.12, 0.17, 1.6)):
        pts = [(0, 0)] + [(r * math.cos(a), r * math.sin(a)) for a in [t + math.radians(330) * k / 36 for k in range(37)]]
        slab(m, pts, 0.05, 'leaf', (x, 0.04, z), 'toy', 0.015, rot=(-math.pi / 2, 0, 0))
    for ring, r, up, c in ((8, 0.17, 0.12, 'pink'), (6, 0.1, 0.19, mix('pink', 'white', 0.5))):
        for k in range(ring):
            a = TAU * k / ring
            ball(m, 0.09, -0.12 + r * math.cos(a), up, 0.03 + r * math.sin(a), c, 0.85, 1.0, 0.85, 'matte', seg=16)
    ball(m, 0.06, -0.12, 0.25, 0.05, 'yellow', seg=16)


def toy_boat(m):
    slab(m, [(-0.44, 0.27), (0.46, 0.27), (0.36, 0.1), (0.26, 0.04), (-0.28, 0.04), (-0.38, 0.12)], 0.34, 'red', bevel=0.05)
    m.box(0.8, 0.045, 0.3, (0.01, 0.28, 0), 'cream', bevel=0.015)
    rod(m, (0, 0.28, 0), (0, 0.98, 0), 0.025, 'wood')
    slab(m, [(0.04, 0.36), (0.38, 0.36), (0.26, 0.62), (0.04, 0.93)], 0.03, 'cream', bevel=0.012)
    slab(m, [(-0.04, 0.38), (-0.04, 0.82), (-0.28, 0.38)], 0.03, 'yellow', bevel=0.012)
    ball(m, 0.035, 0, 0.99, 0, 'blue', seg=14)


def log(m):
    rod(m, (-0.36, 0.2, 0), (0.36, 0.2, 0), 0.19, 'wood', 'matte')
    for x in (-0.47, 0.47):
        m.cyl(0.2, 0.2, 0.2, (x * 0.86, 0.2, 0), 'wood', 'matte', seg=30, rot=(0, 0, math.pi / 2), bevel=0.02)
        m.cyl(0.165, 0.165, 0.02, (x * 1.08, 0.2, 0), 'oak', 'matte', seg=30, rot=(0, 0, math.pi / 2))
    ball(m, 0.2, -0.1, 0.33, 0.0, 'grass', 1.5, 0.4, 0.75, 'fabric')
    rod(m, (0.2, 0.34, 0.04), (0.2, 0.47, 0.04), 0.03, 'cream')
    m.sphere(0.1, (0.2, 0.48, 0.04), 'red', 'toy', seg=24, scale=(1, 0.65, 1))
    for x, z in ((0.16, 0.12), (0.24, 0.11), (0.2, 0.05)):
        ball(m, 0.017, x, 0.525 if z < 0.1 else 0.505, z, 'white', seg=10)


def flowers(m):
    ball(m, 0.42, 0, 0.02, 0, 'leaf', 1.12, 0.32, 0.65, 'fabric')
    for x, y, z, c in ((-0.33, 0.42, 0.05, 'red'), (-0.12, 0.58, 0, 'yellow'), (0.12, 0.45, 0.1, 'pink'), (0.32, 0.57, 0, 'purple'), (0.0, 0.3, 0.18, 'cream')):
        rod(m, (x * 0.8, 0.08, z), (x, y, z), 0.016, 'leaf')
        for k in range(5):
            a = TAU * k / 5 + math.pi / 2
            ball(m, 0.062, x + 0.08 * math.cos(a), y + 0.08 * math.sin(a), z + 0.01, c, sz=0.5, seg=16)
        ball(m, 0.05, x, y, z + 0.04, 'orange' if c == 'yellow' else 'yellow', sz=0.6, seg=14)


def picnic_rug(m):
    n = 7
    for i in range(n):
        for j in range(5):
            m.box(1.12 / n, 0.03, 0.8 / 5, ((i - (n - 1) / 2) * 1.12 / n, 0.02, (j - 2) * 0.16), 'red' if (i + j) % 2 else 'cream', 'fabric', bevel=0.004)
    m.box(0.34, 0.2, 0.24, (-0.2, 0.14, -0.05), 'oak', 'fabric', bevel=0.03)
    m.box(0.36, 0.045, 0.26, (-0.2, 0.26, -0.05), 'wood', 'fabric', bevel=0.02)
    tube(m, [(-0.2 + 0.14 * math.cos(a), 0.28 + 0.14 * math.sin(a), -0.05) for a in [math.pi * k / 12 for k in range(13)]], 0.02, 'wood')
    m.cyl(0.07, 0.07, 0.22, (0.14, 0.14, -0.12), 'teal', 'shiny', seg=24, bevel=0.03)
    m.cyl(0.05, 0.05, 0.05, (0.14, 0.27, -0.12), 'cream', seg=20, bevel=0.012)
    ball(m, 0.085, 0.3, 0.11, 0.06, 'green', mat='shiny')
    ball(m, 0.08, 0.13, 0.11, 0.14, 'yellow', mat='shiny')


THINGS = {'oven': oven, 'jars': jars, 'cake': cake, 'bread': bread, 'teapot': teapot, 'buns': buns, 'tarts': tarts, 'flour sack': flour_sack, 'bicycle': bicycle, 'basket': basket,
          'tree': tree, 'kite': kite, 'duck house': duck_house, 'bench': bench, 'bridge': bridge, 'lily pad': lily_pad, 'toy boat': toy_boat, 'log': log, 'flowers': flowers, 'picnic rug': picnic_rug}

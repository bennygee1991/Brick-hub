"""R-14, R-15, R-17 and R-19 What is in the sky and on the ground: card stars, the crayon moon, clouds, the bar the
planets hang from, the launch pad and its fuel, star rings to fly through and the Moon to land on.

    npm run sprites -- rocket --only rocket_sky

A star, a ring and a cloud have their middles at (0, 0, 0). Everything else stands on it."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'homework', 'sprites'), os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402
from _papier import TAU, dent, eye, smile  # noqa: E402


def points(r, inner=0.52, n=5):
    return [((r if k % 2 == 0 else r * inner) * math.sin(math.pi * k / n), (r if k % 2 == 0 else r * inner) * math.cos(math.pi * k / n)) for k in range(2 * n)]


def star(m):        # a big one, to catch: a number is written on it
    m.prism(points(1.0, 0.56), 0.16, (0, 0, 0), 'orange', 'card', bevel=0.06)
    m.prism(points(0.86, 0.57), 0.08, (0, 0, 0.09), 'yellow', 'card', bevel=0.035)


def small(m):
    m.prism(points(1.0, 0.54), 0.2, (0, 0, 0), 'butter', 'card', bevel=0.09)


def moon(m):        # round, with a smile and crayon strokes
    m.sphere(1, (0, 0, 0), 'butter', 'card', seg=60, scale=(1, 1, 0.45))
    for x, y, w in ((-0.5, 0.42, 0.3), (-0.42, 0.24, 0.44), (0.42, -0.5, 0.34), (0.55, -0.32, 0.26), (-0.05, -0.66, 0.26)):
        tube(m, [(x - w / 2, y - w / 2, 0.02 + 0.45 * math.sqrt(1 - (x - w / 2) ** 2 - (y - w / 2) ** 2)), (x, y, 0.02 + 0.45 * math.sqrt(1 - x * x - y * y)), (x + w / 2, y + w / 2, 0.02 + 0.45 * math.sqrt(max(0.02, 1 - (x + w / 2) ** 2 - (y + w / 2) ** 2)))], 0.028, 'yellow', 'card', seg=8)
    for s in (-1, 1):
        eye(m, s * 0.24, 0.1, 0.45, 0.08)
        m.sphere(0.1, (s * 0.46, -0.1, 0.38), 'peach', 'card', seg=16, scale=(1.1, 0.75, 0.3))
    smile(m, 0, -0.1, 0.46, 0.16, t=0.03)


def cloud(shape):
    def build(m):
        for k, (x, y, r) in enumerate(shape):       # each on its own layer
            m.cyl(r, r, 0.12, (x, y, 0.05 * k), 'white', 'card', seg=40, rot=FLAT, bevel=0.045)
    return build


def bar(m):         # an oak dowel with a round knob at each end
    m.cyl(0.11, 0.11, 11.6, (0, 0, 0), 'oak', 'toy', seg=24, rot=(0, 0, math.pi / 2), bevel=0.02)
    for s in (-1, 1):
        m.sphere(0.18, (s * 5.8, 0, 0), 'wood', 'toy', seg=24)


def pad(m):         # a paper launch pad on a strip of crayon grass
    m.lathe([(0, 0), (1.42, 0), (1.46, 0.04), (1.2, 0.26), (0, 0.27)], (0, 0, 0), 'silver', 'card', seg=60, scale=(1, 1, 0.5))
    m.lathe([(1.0, 0.262), (1.14, 0.262), (1.14, 0.285), (1.0, 0.285), (1.0, 0.262)], (0, 0, 0), 'orange', 'card', seg=60, scale=(1, 1, 0.5), ends=(False, False))
    m.lathe([(0, 0.262), (0.55, 0.262), (0.55, 0.285), (0, 0.285)], (0, 0, 0), 'orange', 'card', seg=44, scale=(1, 1, 0.5))
    for k in range(7):
        a = math.pi * (k + 0.5) / 7
        m.sphere(0.065, (1.36 * math.cos(a), 0.13, 0.68 * math.sin(a)), ('red', 'yellow', 'grass')[k % 3], 'shiny', seg=14)


def can(m):         # like a toy watering can
    m.cyl(0.42, 0.48, 0.72, (0, 0, 0), 'blue', 'toy', seg=40, bevel=0.06)
    m.cyl(0.485, 0.485, 0.1, (0, -0.24, 0), 'yellow', 'toy', seg=40, bevel=0.02)
    tube(m, [(-0.4, -0.14, 0), (-0.66, 0.02, 0), (-0.86, 0.36, 0)], 0.085, 'yellow', 'toy')
    m.lathe([(0, 0), (0.09, 0), (0.19, 0.12), (0.19, 0.16), (0, 0.17)], (-0.86, 0.34, 0), 'yellow', 'toy', seg=28, rot=(0, 0, 0.55))
    tube(m, curve((0.38, 0.24, 0), (0.92, 0.3, 0), (0.44, -0.24, 0), 12), 0.055, 'yellow', 'toy')
    m.prism(points(0.18), 0.05, (0, 0.06, 0.47), 'butter', 'card', bevel=0.015)


def gauge(m):       # 3.2 x 0.52 inside, open in the middle
    w, h, r = 1.62, 0.28, 0.19
    pts = []
    for cx, cy, a0 in ((w - r, h - r, 0), (-w + r, h - r, 1), (-w + r, -h + r, 2), (w - r, -h + r, 3)):
        pts += [(cx + r * math.cos((a0 + k / 6) * math.pi / 2), cy + r * math.sin((a0 + k / 6) * math.pi / 2), 0) for k in range(7)]
    tube(m, pts + [pts[0], pts[1]], 0.055, 'cream', 'toy', seg=12)
    for x in (-w, w):
        m.sphere(0.11, (x, 0, 0.02), 'yellow', 'toy', seg=20)


def ring(c, edge, stars):
    def build(m):
        for a, b, z, col in ((0.86, 1.13, 0, c), (0.94, 1.05, 0.035, edge)):
            m.lathe([(a, z - 0.03), (b, z - 0.03), (b, z + 0.03), (a, z + 0.03), (a, z - 0.03)], (0, 0, 0), col, 'card', seg=80, rot=FLAT, ends=(False, False))
        for k in range(6):
            a = TAU * (k + 0.5) / 6
            m.prism(points(0.2), 0.07, (math.cos(a), math.sin(a), 0.1), stars, 'card', bevel=0.025, rot=(0, 0, a))
    return build


def streamer(col):
    def build(m):
        tube(m, [(0.16 * math.sin(k * 0.62), 0.5 - k * 0.06, 0.1 * math.cos(k * 0.62)) for k in range(18)], 0.055, col, 'card', seg=10)
    return build


def land(m):        # the top of the crayon Moon
    m.lathe([(0, -0.5), (5, -0.5), (5, -0.12), (4.4, 0.0), (3.4, 0.14), (1.8, 0.24), (0, 0.27)], (0, -0.4, 0), 'butter', 'card', seg=110, scale=(1, 1, 0.3))
    for x, y, r in ((-3.0, -0.42, 0.26), (-1.7, -0.62, 0.18), (1.5, -0.5, 0.34), (3.2, -0.62, 0.22), (0.1, -0.72, 0.15)):
        m.torus(r, r * 0.17, (x, y + 0.12, 1.5), 'sand', 'card', seg=40, rseg=10, rot=(math.pi / 2 - 0.42, 0, 0))
        m.cyl(r * 0.95, r * 0.95, 0.03, (x, y + 0.11, 1.5), 'oak', 'card', seg=36, rot=(-0.42, 0, 0), bevel=0.0)
    for x in (-3.9, -2.3, -0.7, 0.75, 2.4, 4.1):
        tube(m, [(x - 0.18, -0.62 + 0.1, 1.55), (x + 0.18, -0.34 + 0.1, 1.45)], 0.028, 'yellow', 'card', seg=8)


CLOUDS = [[(-0.9, -0.1, 0.42), (-0.35, 0.15, 0.56), (0.35, 0.05, 0.5), (0.95, -0.15, 0.38), (0, -0.15, 0.5)], [(-0.55, -0.1, 0.4), (0.05, 0.12, 0.52), (0.62, -0.12, 0.38)]]
# name: (what it is, wide, high, where (0, 0, 0) is from the bottom left, dots across)
ALL = {'star': (star, 2.2, 2.2, (0.5, 0.5), 320), 'small': (small, 2.4, 2.4, (0.5, 0.5), 72), 'moon': (moon, 2.2, 2.2, (0.5, 0.5), 260),
       'cloud_1': (cloud(CLOUDS[0]), 3.0, 1.6, (0.5, 0.5), 460), 'cloud_2': (cloud(CLOUDS[1]), 2.4, 1.4, (0.5, 0.5), 320),
       'bar': (bar, 12.2, 0.6, (0.5, 0.5), 1400), 'pad': (pad, 3.2, 1.2, (0.5, 0.3), 480), 'can': (can, 2.4, 1.6, (0.5, 0.5), 260),
       'gauge': (gauge, 3.6, 0.8, (0.5, 0.5), 720),
       'ring': (ring('orange', 'butter', 'yellow'), 2.7, 2.7, (0.5, 0.5), 400), 'shine': (ring('yellow', 'white', 'white'), 2.7, 2.7, (0.5, 0.5), 400), 'went': (ring('silver', 'butter', 'yellow'), 2.7, 2.7, (0.5, 0.5), 400),
       'land': (land, 9.2, 1.3, (0.5, 0.75), 1800)} | {f'streamer_{i + 1}': (streamer(c), 0.8, 1.5, (0.5, 0.5), 50) for i, c in enumerate(('pink', 'yellow', 'sky', 'mint'))}
sr.group('sky')
for n, (build, w, h, at, px) in ALL.items():
    m = sr.model('s', build)
    sr.setup_sprite_scene(px, w, h, angle='front_high' if n in ('pad', 'land') else 'front', origin=at)
    sr.render_still(m, n)
sr.finish()

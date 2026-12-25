"""R-03 The crew's cardboard rocket: the body and its eight parts, each a picture of its own from the same camera, in
colour and as a plain paper template. rocket/art.ts lays them over each other.

    npm run sprites -- rocket --only rocket_ship

The drawing it takes the place of is 160 x 262 with its middle at (80, 103); 50 of the drawing is 1 here."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'homework', 'sprites'), os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402

PAPER = False


def c(col):
    return 'cream' if PAPER else col


def mt(mat):
    return 'card' if PAPER else mat


def at(x, y):
    """A place in the drawing."""
    return (x - 80) / 50, (103 - y) / 50


def base(m):
    # A box with rounded corners; corrugated oak shows where it is cut
    m.box(1.2, 2.34, 0.8, (0, -0.2, 0), 'blue', 'card', bevel=0.14)
    m.prism([(-0.6, 0), (0.6, 0), (0.47, 0.42), (-0.47, 0.42)], 0.74, (0, 0.92, 0), 'blue', 'card', bevel=0.06)
    m.box(1.22, 0.23, 0.82, (0, -0.21, 0), 'cream', 'card', bevel=0.05)
    m.box(1.14, 0.09, 0.76, (0, -1.38, 0), 'oak', 'card', bevel=0.02)
    for k in range(9):
        m.cyl(0.03, 0.03, 0.78, (-0.48 + k * 0.12, -1.42, 0.0), 'wood', 'card', seg=10, rot=FLAT, bevel=0.0)
    # Sticky tape on a corner, and pen-drawn rivets
    m.box(0.3, 0.1, 0.02, (-0.44, 0.76, 0.41), 'butter', 'card', bevel=0.005, rot=(0, 0, 0.5))
    for x in (-0.48, 0.48):
        for y in (-1.2, 0.05):
            m.cyl(0.035, 0.035, 0.03, (x, y, 0.405), 'white', 'card', seg=14, rot=FLAT, bevel=0.0)


def nose(m):        # a red paper cup, upside down
    m.lathe([(0, 1.14), (0.66, 1.14), (0.66, 1.2), (0.6, 1.24), (0.46, 1.56), (0.24, 1.84), (0.08, 1.94), (0, 1.95)], (0, 0, 0), c('red'), 'card', seg=52, scale=(1, 1, 0.8))
    m.lathe([(0, 1.11), (0.68, 1.11), (0.7, 1.16), (0.68, 1.21), (0, 1.21)], (0, 0, 0), c('white'), 'card', seg=52, scale=(1, 1, 0.8))
    if not PAPER:
        m.lathe([(0.53, 1.41), (0.545, 1.41), (0.47, 1.56), (0.455, 1.56)], (0, 0, 0), 'pink', 'card', seg=52, ends=(False, False), scale=(1, 1, 0.81))


def window(m):      # a bottle top with a crinkled edge
    x, y = at(80, 84)
    m.cyl(0.38, 0.38, 0.12, (x, y, 0.45), c('white'), mt('toy'), seg=44, rot=FLAT, bevel=0.03)
    for k in range(20):
        a = math.tau * k / 20
        m.sphere(0.05, (x + 0.38 * math.cos(a), y + 0.38 * math.sin(a), 0.45), c('white'), mt('toy'), seg=12)
    m.cyl(0.25, 0.25, 0.05, (x, y, 0.52), c('glass'), mt('shiny'), seg=40, rot=FLAT, bevel=0.015)
    m.torus(0.26, 0.032, (x, y, 0.53), c('steel'), mt('toy'), seg=40, rseg=10)
    if not PAPER:
        tube(m, [(x - 0.13, y + 0.02, 0.56), (x - 0.1, y + 0.1, 0.56), (x - 0.02, y + 0.145, 0.56)], 0.022, 'white', 'shiny', seg=8)


def fins(m):
    for s in (-1, 1):
        m.prism([(s * 0.5, -0.82), (s * 0.5, -1.74), (s * 0.72, -1.8), (s * 1.14, -1.8), (s * 1.12, -1.62)], 0.12, (0, 0, 0), c('orange'), 'card', bevel=0.035)
        if not PAPER:
            m.prism([(s * 0.62, -1.18), (s * 0.62, -1.62), (s * 0.94, -1.62)], 0.03, (0, 0, 0.07), 'butter', 'card', bevel=0.01)


def boosters(m):    # foil tubes held on with card bands
    for s in (-1, 1):
        x = s * 1.08
        m.lathe([(0, 0.05), (0.13, 0.0), (0.2, -0.16), (0.21, -0.3), (0.2, -1.02), (0.17, -1.06), (0, -1.06)], (x, 0, 0), c('silver'), mt('tin'), seg=30)
        for y in (-0.44, -0.8):
            m.cyl(0.218, 0.218, 0.1, (x, y, 0), c('slate'), 'card', seg=30, bevel=0.015)
        if not PAPER:       # creases in the foil
            for k in range(5):
                m.box(0.012, 0.2, 0.012, (x - 0.1 + k * 0.05, -0.62 + 0.02 * (-1) ** k, 0.2 - 0.02 * abs(k - 2)), 'white', 'tin', bevel=0.0, rot=(0, 0, 0.2 * (-1) ** k))
        m.box(0.36, 0.09, 0.09, (s * 0.76, -0.62, 0), c('slate'), 'card', bevel=0.02)


def engine(m):      # a yoghurt pot
    m.lathe([(0, -1.54), (0.4, -1.54), (0.42, -1.58), (0.53, -1.96), (0.58, -1.98), (0.58, -2.04), (0.5, -2.05), (0, -2.0)], (0, 0, 0), c('slate'), mt('toy'), seg=44, scale=(1, 1, 0.8))
    if not PAPER:
        m.lathe([(0.445, -1.68), (0.46, -1.68), (0.5, -1.8), (0.485, -1.8)], (0, 0, 0), 'steel', 'toy', seg=44, ends=(False, False), scale=(1, 1, 0.81))


def tongue(m, w, h, y, z, col):
    pts = [(w * math.sin(math.pi * min(1, t * 1.0)) ** 0.8 * (1 - t * 0.35) if 0 < t < 1 else 0, y - h * t) for t in (k / 14 for k in range(15))]
    m.prism([(a, b) for a, b in pts] + [(-a, b) for a, b in reversed(pts[1:-1])], 0.08, (0, 0, z), col, 'fabric', bevel=0.03)


def flame(m):
    tongue(m, 0.42, 0.72, -1.86, -0.05, 'orange')
    tongue(m, 0.24, 0.48, -1.88, 0.05, 'butter')


def flag(m):        # on a wooden lolly stick
    m.box(0.09, 0.66, 0.05, (0, 2.15, 0), c('oak'), 'card', bevel=0.02)
    m.prism([(0.04, 2.48), (0.7, 2.44), (0.53, 2.25), (0.7, 2.06), (0.04, 2.04)], 0.05, (0, 0, 0.02), c('grass'), 'card' if PAPER else 'fabric', bevel=0.018)
    if not PAPER:
        m.sphere(0.1, (0.26, 2.26, 0.05), 'white', 'fabric', seg=18, scale=(1, 1, 0.25))


def radio(m):       # a paper plate on a straw
    x, y = at(132, 72)
    tube(m, [(0.5, 0.2, -0.05), (x - 0.1, y - 0.12, 0)], 0.045, c('pink'), 'card')
    m.cyl(0.32, 0.27, 0.06, (x, y, 0.06), c('white'), 'card', seg=44, rot=FLAT, bevel=0.02)
    m.torus(0.3, 0.035, (x, y, 0.1), c('white'), 'card', seg=44, rseg=10)
    for k in range(18):     # the crimped edge
        a = math.tau * k / 18
        m.box(0.07, 0.022, 0.02, (x + 0.255 * math.cos(a), y + 0.255 * math.sin(a), 0.115), c('silver'), 'card', bevel=0.0, rot=(0, 0, a))
    m.cyl(0.15, 0.15, 0.05, (x, y, 0.12), c('sky'), 'card', seg=30, rot=FLAT, bevel=0.01)
    m.cyl(0.028, 0.028, 0.16, (x, y, 0.2), c('red'), 'card', seg=12, rot=FLAT, bevel=0.0)
    m.sphere(0.055, (x, y, 0.29), c('red'), mt('shiny'), seg=16)


def seats(m):
    # A little hatch, and two felt seats
    m.box(1.0, 0.94, 0.04, (0, -0.7, 0.41), c('oak'), 'card', bevel=0.03)
    if not PAPER:
        m.box(0.9, 0.84, 0.04, (0, -0.7, 0.425), 'ink', 'card', bevel=0.02)
    for s in (-1, 1):
        x = s * 0.22
        m.box(0.36, 0.62, 0.12, (x, -0.64, 0.48), c('pink'), 'card' if PAPER else 'fabric', bevel=0.055)
        m.box(0.38, 0.2, 0.2, (x, -0.98, 0.54), c('pink'), 'card' if PAPER else 'fabric', bevel=0.06)
        if not PAPER:
            m.box(0.05, 0.5, 0.02, (x + s * 0.08, -0.64, 0.55), 'butter', 'fabric', bevel=0.005, rot=(0, 0, s * 0.35))


PARTS = {'nose': nose, 'window': window, 'fins': fins, 'boosters': boosters, 'engine': engine, 'flag': flag, 'radio': radio, 'seats': seats}
sr.group('ship')
for paper in (False, True):
    PAPER = paper
    for n, build in (PARTS if paper else {'base': base, 'flame': flame} | PARTS).items():
        m = sr.model('paper' if paper else 'part', build)
        sr.setup_sprite_scene(480, 3.4, 5.4, angle='front', origin=(0.5, 0.5))
        sr.render_still(m, n)
sr.finish()

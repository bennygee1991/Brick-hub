"""R-13 The planets' friends: felt-and-card toys.

    npm run sprites -- rocket --only rocket_friends

Each stands in a square 2.4 wide with its middle at (0, 0, 0), like its drawing in rocket/friends.ts (120 wide)."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'homework', 'sprites'), os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402
from _papier import ball, cheeks, eye, shut, smile  # noqa: E402

def f_number(m):        # the Rock Buddies: a big sleepy one and a little one
    ball(m, 0.62, 'stone', (-0.3, -0.38, 0), bump=0.05, squash=(1, 1.0, 0.8))
    ball(m, 0.4, 'sand', (0.5, -0.6, 0.25), bump=0.05, squash=(1, 1.0, 0.8))
    for s in (-1, 1):
        m.torus(0.075, 0.022, (-0.32 + s * 0.17, -0.22, 0.5), 'ink', 'shiny', seg=18, rseg=8, arc=math.pi, rot=(0, 0, math.pi))
        eye(m, 0.5 + s * 0.12, -0.5, 0.56, 0.055)
    smile(m, -0.32, -0.36, 0.5, 0.08)
    smile(m, 0.5, -0.62, 0.57, 0.06)
    for x in (-0.6, -0.05):
        m.sphere(0.09, (x, 0.18, 0.1), 'leaf', 'fabric', seg=14, scale=(1.6, 0.7, 1))
    for x, y, z, r in ((-0.72, -0.62, 0.28, 0.08), (0.12, -0.75, 0.3, 0.06)):
        m.sphere(r, (x, y, z), 'silver', 'card', seg=14, scale=(1, 0.8, 0.5))


def f_add(m):           # Sticky: a friendly lump of jelly moss
    m.lathe([(0, -1), (0.86, -1), (0.92, -0.92), (0.8, -0.72), (0.7, -0.4), (0.62, 0.0), (0.44, 0.28), (0.2, 0.4), (0, 0.42)], (0, 0, 0), 'mint', 'jelly', seg=48, scale=(1, 1, 0.8))
    for a in (0.3, 1.4, 2.6, 4.2, 5.4):
        m.sphere(0.2, (math.cos(a) * 0.8, -0.93, math.sin(a) * 0.62), 'mint', 'jelly', seg=20, scale=(1.2, 0.55, 1))
    for s in (-1, 1):
        tube(m, curve((s * 0.14, 0.36, 0), (s * 0.18, 0.62, 0), (s * 0.4, 0.74, 0), 10), 0.045, 'leaf', 'fabric')
        m.sphere(0.12, (s * 0.44, 0.76, 0), 'leaf', 'fabric', seg=18, scale=(1.3, 0.8, 0.6), rot=(0, 0, s * 0.4))
        eye(m, s * 0.24, -0.08, 0.5, 0.09)
    smile(m, 0, -0.24, 0.55, 0.12)
    cheeks(m, 0.42, -0.26, 0.48)
    for x, y in ((-0.45, -0.62), (0.5, -0.7), (0.12, -0.6)):
        m.sphere(0.07, (x, y, 0.58), 'white', 'jelly', seg=14, scale=(1, 1, 0.4))


def f_sub(m):           # Gusty: a cloud who blows
    for x, y, r in ((0, 0.12, 0.52), (-0.5, -0.12, 0.38), (0.52, -0.1, 0.4), (-0.24, 0.34, 0.32), (0.32, 0.36, 0.34), (0, -0.2, 0.44)):
        m.sphere(r, (x, y, -0.1), 'white', 'fabric', seg=36, scale=(1, 0.92, 0.8))
    for s in (-1, 1):
        eye(m, s * 0.2, 0.14, 0.37, 0.085)
    cheeks(m, 0.38, -0.02, 0.36, 0.1)
    m.torus(0.085, 0.035, (0, -0.1, 0.4), 'sky', 'shiny', seg=24, rseg=10)
    for y, w, c in ((-0.66, 0.55, 'sky'), (-0.86, 0.38, 'blue')):
        tube(m, [(w * (k / 12 - 1) - (0.1 if c == 'blue' else 0), y + 0.05 * math.sin(k * 0.7), 0.1) for k in range(25)], 0.045, c, 'fabric')


def f_pattern(m):       # the Blink-a-lights: three bulbs who take turns
    for x, y, c, happy in ((-0.72, 0.0, 'red', 1), (0, 0.2, 'blue', 0), (0.72, 0.0, 'yellow', 1)):
        m.sphere(0.35, (x, y, 0), c, 'shiny', seg=40)
        m.cyl(0.16, 0.18, 0.2, (x, y - 0.38, 0), 'silver', 'tin', seg=30, bevel=0.03)
        for k in (-0.05, 0.05):
            m.torus(0.175, 0.02, (x, y - 0.38 + k, 0), 'steel', 'tin', seg=30, rseg=8, rot=FLAT)
        tube(m, [(x, y - 0.46, 0), (x, -0.95, 0)], 0.05, 'slate', 'toy')
        m.sphere(0.13, (x, -0.95, 0.05), 'slate', seg=20, scale=(1.4, 0.6, 1.4))
        for s in (-1, 1):
            if happy:
                eye(m, x + s * 0.11, y + 0.04, 0.32, 0.052)
            else:
                shut(m, x + s * 0.11, y + 0.02, 0.34, 0.05)
        smile(m, x, y - 0.06, 0.34, 0.07)


def f_fraction(m):      # Pip the pizza chef: green and round, with a chef's hat and a pizza
    ball(m, 0.62, 'green', (0, -0.32, 0), bump=0.02, mat='fabric')
    for s in (-1, 1):
        m.sphere(0.15, (s * 0.24, -0.92, 0.1), 'leaf', 'fabric', seg=20, scale=(1.2, 0.6, 1.5))
        eye(m, s * 0.19, -0.2, 0.58, 0.085)
    m.sphere(0.1, (0, 0.08, 0.02), 'green', 'fabric', seg=16)
    cheeks(m, 0.36, -0.34, 0.5)
    smile(m, 0, -0.32, 0.6, 0.11)
    m.cyl(0.36, 0.34, 0.24, (0, 0.34, 0), 'cream', 'fabric', seg=40, bevel=0.03)
    for x, y, r in ((-0.28, 0.6, 0.23), (0.28, 0.6, 0.23), (0, 0.7, 0.28), (0, 0.56, 0.3)):
        m.sphere(r, (x, y, 0), 'white', 'fabric', seg=28)
    tube(m, curve((0.5, -0.4, 0.2), (0.78, -0.4, 0.4), (0.74, -0.24, 0.45), 8), 0.08, 'green', 'fabric')
    m.prism([(0.0, -0.3), (0.26, 0.24), (-0.26, 0.24)], 0.07, (0.8, -0.06, 0.5), 'yellow', 'card', bevel=0.02)
    tube(m, [(0.53, 0.2, 0.5), (0.8, 0.25, 0.5), (1.07, 0.2, 0.5)], 0.06, 'oak', 'card')
    for x, y in ((0.72, 0.06), (0.9, 0.04), (0.8, -0.13)):
        m.cyl(0.05, 0.05, 0.04, (x, y, 0.55), 'red', 'card', seg=18, rot=FLAT, bevel=0.0)


def f_measure(m):       # Dome the hamster, in a bubble helmet
    m.sphere(0.72, (0, -0.32, 0), 'peach', 'fabric', seg=48, scale=(1, 0.92, 0.85))
    m.sphere(0.46, (0, -0.52, 0.27), 'cream', 'fabric', seg=36, scale=(1, 0.86, 0.8))
    for s in (-1, 1):
        m.sphere(0.2, (s * 0.44, 0.32, 0), 'peach', 'fabric', seg=26, scale=(1, 1, 0.55))
        m.sphere(0.12, (s * 0.44, 0.32, 0.08), 'pink', 'fabric', seg=20, scale=(1, 1, 0.4))
        eye(m, s * 0.24, 0.0, 0.52, 0.085)
        m.sphere(0.19, (s * 0.16, -0.2, 0.55), 'cream', 'fabric', seg=24, scale=(1, 0.8, 0.6))
        m.sphere(0.12, (s * 0.34, -0.5, 0.58), 'peach', 'fabric', seg=20)
        m.sphere(0.15, (s * 0.3, -0.95, 0.24), 'pink', 'fabric', seg=20, scale=(1, 0.55, 1.5))
    cheeks(m, 0.42, -0.16, 0.53, 0.09)
    m.sphere(0.06, (0, -0.1, 0.67), 'pink', 'shiny', seg=16, scale=(1.3, 0.9, 0.7))
    m.box(0.12, 0.11, 0.03, (0, -0.33, 0.64), 'white', 'shiny', bevel=0.015)
    # A tape measure for a belt
    m.box(0.5, 0.17, 0.06, (0, -0.6, 0.66), 'yellow', 'card', bevel=0.02)
    for k in range(5):
        m.box(0.022, 0.08 if k % 2 else 0.12, 0.02, (-0.18 + k * 0.09, -0.57, 0.695), 'ink', 'card', bevel=0.0)


def f_bonds(m):         # the Asteroid Twins, in their scarves
    for x, y, c, s in ((-0.44, 0.08, 'blue', 1), (0.44, -0.2, 'pink', -1)):
        ball(m, 0.44, 'oak', (x, y, 0), bump=0.045)
        m.torus(0.31, 0.1, (x, y - 0.3, 0.02), c, 'fabric', seg=36, rseg=14, rot=(math.pi / 2 - 0.1, 0, 0))
        tube(m, curve((x + s * 0.2, y - 0.28, 0.34), (x + s * 0.24, y - 0.5, 0.42), (x + s * 0.18, y - 0.68, 0.36), 8), 0.085, c, 'fabric')
        for q in (-1, 1):
            eye(m, x + q * 0.14, y + 0.08, 0.41, 0.07)
        smile(m, x, y - 0.03, 0.43, 0.08)
        for dx, dy in ((-0.24, 0.27), (0.22, 0.3)):
            m.sphere(0.06, (x + dx, y + dy, 0.24), 'sand', 'card', seg=14, scale=(1, 0.8, 0.5))


def f_stories(m):       # the Storyteller Comet, with a book
    tube(m, curve((-0.1, -0.1, -0.1), (-0.65, -0.3, -0.1), (-0.95, -0.95, 0), 16), 0.12, 'mint', 'card')
    tube(m, curve((0.1, -0.2, -0.1), (-0.25, -0.5, -0.1), (-0.45, -1.0, 0), 16), 0.09, 'butter', 'card')
    ball(m, 0.62, 'teal', (0.14, 0.22, 0))
    for s in (-1, 1):
        eye(m, 0.16 + s * 0.2, 0.34, 0.58, 0.085)
        m.torus(0.15, 0.022, (0.16 + s * 0.2, 0.34, 0.63), 'orange', 'shiny', seg=30, rseg=8)
    tube(m, [(0.11, 0.36, 0.64), (0.16, 0.38, 0.65), (0.21, 0.36, 0.64)], 0.02, 'orange', 'shiny', seg=8)
    smile(m, 0.16, 0.12, 0.61, 0.11)
    for s in (-1, 1):       # an open book
        m.box(0.36, 0.44, 0.05, (0.36 + s * 0.17, -0.4, 0.55), 'red', 'card', bevel=0.02, rot=(-0.4, s * -0.35, 0))
        m.box(0.31, 0.38, 0.05, (0.36 + s * 0.165, -0.37, 0.585), 'cream', 'card', bevel=0.015, rot=(-0.4, s * -0.35, 0))
        for k in range(3):
            m.box(0.2, 0.03, 0.01, (0.36 + s * 0.17, -0.28 - k * 0.09, 0.64 + k * 0.035), 'steel', 'card', bevel=0.0, rot=(-0.4, s * -0.35, 0))


ALL = {'number': f_number, 'add': f_add, 'sub': f_sub, 'pattern': f_pattern, 'fraction': f_fraction, 'measure': f_measure, 'bonds': f_bonds, 'stories': f_stories}
sr.group('friends')
for n, build in ALL.items():
    m = sr.model('f', build)
    sr.setup_sprite_scene(286, 2.6, 2.6, angle='front', origin=(0.5, 0.5))
    sr.render_still(m, n)
sr.finish()

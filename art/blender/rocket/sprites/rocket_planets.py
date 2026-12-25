"""R-05 to R-12 The eight planets: papier-mache balls on strings.

    npm run sprites -- rocket --only rocket_planets

A planet is a ball 1 round with its middle at (0, 0, 0), in the place of its drawing in rocket/art.ts (44 round).
Asleep, it keeps this picture, made pale, with shut eyes, a cloud and a padlock drawn on top."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'homework', 'sprites'), os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402
from _papier import TAU, ball, band, dent, on, patch, string  # noqa: E402

def number(m):
    ball(m, 1, 'sky')
    for x, y, s in ((-0.36, 0.28, 0.2), (0.3, -0.24, 0.28), (0.16, 0.56, 0.12), (-0.5, -0.38, 0.13), (0.62, 0.22, 0.12)):
        dent(m, x, y, s, 'sky', 'blue')
    string(m)


def add(m):
    ball(m, 1, 'grass')
    for x, y, s in ((-0.42, 0.34, 0.3), (0.42, -0.2, 0.34), (-0.3, -0.5, 0.24), (0.36, 0.56, 0.18)):
        patch(m, x, y, s, 'leaf', stretch=(1.15, 0.9))
    for x, y, s in ((-0.42, 0.34, 1.0), (0.42, -0.2, 1.15), (-0.3, -0.5, 0.8)):      # plus-shaped sprouts
        px, py, pz = on(x, y, 1.05)
        m.box(0.3 * s, 0.1 * s, 0.09, (px, py, pz), 'mint', 'card', bevel=0.03, rot=(0, x * 0.8, 0))
        m.box(0.1 * s, 0.3 * s, 0.09, (px, py, pz), 'mint', 'card', bevel=0.03, rot=(0, x * 0.8, 0))
    string(m)


def sub(m):
    ball(m, 1, 'peach')
    for y, a in ((0.52, 0.6), (0.18, 0.84), (-0.18, 0.84), (-0.52, 0.62)):
        band(m, [(-a + 2 * a * k / 22, y + 0.075 * math.sin(k * 0.86 + y * 9)) for k in range(23)], 0.06, 'orange', 0.99)
    string(m)


def pattern(m):
    ball(m, 0.92, 'lilac')
    for k, (x, y) in enumerate(((-0.56, 0.1), (-0.2, 0.16), (0.18, 0.16), (0.54, 0.1), (-0.4, -0.42), (0.0, -0.46), (0.4, -0.42), (-0.2, 0.6), (0.2, 0.6))):
        if k % 2:
            px, py, pz = on(x, y, 0.94)
            m.box(0.19, 0.19, 0.07, (px, py, pz), 'purple', 'card', bevel=0.03, rot=(-py, px, 0))
        else:
            patch(m, x, y, 0.12, 'purple', 0.92)
    # A ring of card round it
    for a, b, c in ((1.2, 1.4, 'butter'), (1.08, 1.18, 'pink')):
        m.lathe([(a, -0.025), (b, -0.025), (b, 0.025), (a, 0.025), (a, -0.025)], (0, 0, 0), c, 'card', seg=72, rot=(0.24, 0.0, 0.24), ends=(False, False))
    string(m, 0.92)


def fraction(m):
    ball(m, 1, 'pink')
    for a in (0, math.pi / 4, math.pi / 2, math.pi * 3 / 4):
        band(m, [(math.cos(a) * 0.985 * (k / 14 - 1), math.sin(a) * 0.985 * (k / 14 - 1)) for k in range(29)], 0.035, 'red', 0.995)
    for x, y in ((0.36, 0.72), (0.74, 0.3), (-0.36, -0.72), (-0.74, 0.3), (0.3, -0.7), (-0.32, 0.7), (0.72, -0.32), (-0.72, -0.32)):
        patch(m, x * 0.78, y * 0.78, 0.12, 'red', thick=0.05)
    string(m)


def measure(m):
    ball(m, 1, 'silver')
    for x, y, s in ((-0.45, -0.1, 0.16), (0.38, -0.42, 0.22), (-0.08, -0.62, 0.12), (0.55, 0.24, 0.12), (-0.62, 0.36, 0.1)):
        dent(m, x, y, s, 'steel', 'slate')
    # A cardboard dome with a lit window
    m.sphere(0.46, (0, 0.78, 0.12), 'cream', 'card', seg=40, scale=(1, 0.86, 1))
    m.torus(0.44, 0.05, (0, 0.8, 0.12), 'oak', 'card', seg=40, rseg=10, rot=FLAT)
    m.cyl(0.13, 0.13, 0.05, (0, 0.98, 0.53), 'butter', 'glow', seg=28, rot=(math.pi / 2 - 0.35, 0, 0), bevel=0.0)
    m.torus(0.14, 0.032, (0, 0.98, 0.54), 'orange', 'card', seg=28, rseg=10, rot=(-0.35, 0, 0))
    m.cyl(0.02, 0.02, 0.22, (0.2, 1.24, 0.1), 'slate', seg=10)
    m.sphere(0.055, (0.2, 1.36, 0.1), 'red', 'shiny', seg=16)


def bonds(m):
    ball(m, 0.68, 'sand')
    for x, y, s in ((-0.25, 0.2, 0.12), (0.22, -0.18, 0.16), (0.2, 0.36, 0.08)):
        dent(m, x, y, s, 'sand', 'stone', 0.68)
    for k in range(10):     # ten asteroids: five pairs
        a = TAU * (k + 0.25) / 10
        r = 0.2 if k % 2 else 0.16
        x, y, z = 1.12 * math.cos(a), 0.98 * math.sin(a), 0.25 * math.cos(a + 0.8)
        ball(m, r, 'oak' if k % 4 < 2 else 'stone', (x, y, z), bump=0.06, seg=40)
        if k in (6, 8):     # the Twins and their scarves
            m.torus(r * 0.92, 0.05, (x, y - 0.03, z), 'blue' if k == 6 else 'pink', 'fabric', seg=26, rseg=10, rot=(math.pi / 2 - 0.25, 0, 0))
            for s in (-1, 1):
                m.sphere(0.027, (x + s * 0.06, y + 0.07, z + r * 0.93), 'ink', 'shiny', seg=10)


def stories(m):
    # The head, and a curved tail of picture cards
    tube(m, curve((-0.1, -0.1, -0.2), (-0.75, -0.35, -0.2), (-1.22, -1.2, -0.1), 18), 0.13, 'mint', 'card')
    tube(m, curve((0.1, -0.3, -0.2), (-0.35, -0.6, -0.2), (-0.6, -1.3, -0.1), 18), 0.09, 'butter', 'card')
    ball(m, 0.76, 'teal', (0, 0.14, 0))
    for y, w in ((0.44, 0.44), (0.12, 0.6)):
        tube(m, [(w * (k / 9 - 1), y + 0.14 * math.cos((k / 9 - 1) * 1.6), 0.02 + math.sqrt(max(0, 0.76 ** 2 - (w * (k / 9 - 1)) ** 2 - (y - 0.14 + 0.14 * math.cos((k / 9 - 1) * 1.6)) ** 2))) for k in range(19)], 0.055, 'mint', 'card', seg=10)
    for (x, y, a), what in zip(((-1.03, -0.88, -0.24), (-0.78, -0.4, 0.17), (-0.46, -0.84, -0.1)), ('apple', 'duck', 'car')):
        ca, sa = math.cos(a), math.sin(a)

        def at(dx, dy, dz):
            return (x + dx * ca - dy * sa, y + dx * sa + dy * ca, 0.3 + dz)
        m.box(0.42, 0.52, 0.045, at(0, 0, 0), 'cream', 'card', bevel=0.02, rot=(0, 0, a))
        m.box(0.34, 0.44, 0.02, at(0, 0, 0.025), 'butter', 'card', bevel=0.008, rot=(0, 0, a))
        if what == 'apple':
            m.sphere(0.1, at(0, -0.02, 0.05), 'red', 'card', seg=20, scale=(1, 1, 0.4))
            m.sphere(0.035, at(0.05, 0.1, 0.05), 'leaf', 'card', seg=12, scale=(1.4, 0.7, 0.4))
        elif what == 'duck':
            m.sphere(0.1, at(-0.01, -0.06, 0.05), 'yellow', 'card', seg=20, scale=(1.2, 0.75, 0.4))
            m.sphere(0.06, at(0.05, 0.05, 0.05), 'yellow', 'card', seg=16, scale=(1, 1, 0.4))
            m.sphere(0.03, at(0.12, 0.04, 0.05), 'orange', 'card', seg=10, scale=(1.3, 0.6, 0.4))
        else:
            m.box(0.24, 0.09, 0.05, at(0, -0.03, 0.05), 'blue', 'card', bevel=0.02, rot=(0, 0, a))
            m.box(0.13, 0.08, 0.05, at(0, 0.04, 0.05), 'blue', 'card', bevel=0.02, rot=(0, 0, a))
            for s in (-1, 1):
                m.cyl(0.035, 0.035, 0.05, at(s * 0.07, -0.08, 0.06), 'slate', 'card', seg=16, rot=FLAT, bevel=0.0)
    m.torus(0.075, 0.018, (0, 0.97, 0), 'white', 'fabric', seg=20, rseg=8)


ALL = {'number': number, 'add': add, 'sub': sub, 'pattern': pattern, 'fraction': fraction, 'measure': measure, 'bonds': bonds, 'stories': stories}
sr.group('planets')
for n, build in ALL.items():
    m = sr.model('p', build)
    sr.setup_sprite_scene(330, 3.0, 3.0, angle='front', origin=(0.5, 0.5))
    sr.render_still(m, n)
sr.finish()

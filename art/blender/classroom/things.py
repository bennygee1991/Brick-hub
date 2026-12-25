"""The homework classroom's small things: Biscuit the guinea pig (B-01), the ticket printer (B-04), the hutch (B-07),
the window box and its flowers (B-08), picture frames (B-11), clutter (B-13) and the carrot (B-14).
Biscuit and the printer are nodes that src/homework moves about, the same as the ones made in code."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', 'homework', 'sprites'), os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402
from _bits import FLAT  # noqa: E402


# ---------------------------------------------------------------- Biscuit
def carrot_shape(m, o=(0, 0, 0)):
    """Lying along z with its tip at the back (towards the mouth) and its leaves in front."""
    m.lathe([(0, -0.16), (0.018, -0.145), (0.034, -0.06), (0.032, -0.05), (0.047, 0.03), (0.045, 0.04), (0.058, 0.1), (0.04, 0.13), (0, 0.135)], o, 'orange', 'toy', seg=10, rot=FLAT)
    for a, l in ((-0.5, 0.13), (0.5, 0.13), (0, 0.17)):
        m.sphere(0.05, (o[0] + math.sin(a) * 0.05, o[1] + 0.015, o[2] + 0.13 + l * 0.4), 'leaf', 'toy', seg=6, scale=(0.42, 0.35, l / 0.075), rot=(0, a, 0))


def biscuit(m):
    fur = 'fabric'
    with m.node('tummy', (0, 0, 0)):          # 'body' is the name the library gives to what isn't in a node
        m.sphere(0.3, (0, 0.27, -0.08), 'peach', fur, seg=20, scale=(1, 0.88, 1.28))
        m.sphere(0.292, (0.035, 0.293, -0.16), 'orange', fur, seg=16, scale=(1, 0.9, 0.98))
        m.sphere(0.2, (-0.1, 0.34, -0.29), 'wood', fur, seg=12, scale=(1, 0.85, 0.8))
        m.sphere(0.24, (0, 0.19, 0), 'cream', fur, seg=14, scale=(0.98, 0.72, 1.3))
        for name, spots in (('feet_a', ((-0.15, 0.2), (0.16, -0.26))), ('feet_b', ((0.15, 0.2), (-0.16, -0.26)))):
            with m.node(name, (0, 0.045, 0)):
                for x, z in spots:
                    m.sphere(0.06, (x, 0.045, z), 'pink', fur, seg=8, scale=(1, 0.8, 1.25))
        with m.node('head', (0, 0.31, 0.27)):
            def at(x, y, z):
                return (x, 0.31 + y, 0.27 + z)
            m.sphere(0.235, at(0, 0, 0), 'peach', fur, seg=20, scale=(1, 0.93, 1))
            m.sphere(0.14, at(0, 0.02, 0.115), 'cream', fur, seg=14, scale=(0.62, 1.35, 0.98))
            m.sphere(0.12, at(0, -0.075, 0.15), 'cream', fur, seg=12, scale=(1.15, 0.72, 0.8))
            m.sphere(0.15, at(0.1, 0.06, 0.02), 'orange', fur, seg=14, scale=(0.98, 1.05, 1.02))
            for s in (-1, 1):
                m.sphere(0.04, at(s * 0.16, -0.055, 0.155), 'pink', fur, seg=8, scale=(1, 1, 0.4))
                m.sphere(0.09, at(s * 0.175, 0.165, 0.0), 'orange' if s > 0 else 'wood', fur, seg=10, scale=(1, 0.75, 0.42), rot=(0.25, 0, -s * 0.5))
                m.sphere(0.058, at(s * 0.18, 0.16, 0.028), 'pink', fur, seg=8, scale=(1, 0.72, 0.35), rot=(0.25, 0, -s * 0.5))
            m.sphere(0.032, at(0, 0.0, 0.258), 'pink', 'toy', seg=8, scale=(1.3, 0.8, 0.7))
            with m.node('jaw', at(0, -0.12, 0.2)):
                m.sphere(0.046, at(0, -0.12, 0.2), 'cream', fur, seg=8)
            with m.node('eyes', at(0, 0.035, 0.168)):
                for s in (-1, 1):
                    m.sphere(0.046, at(s * 0.148, 0.035, 0.168), 'ink', 'shiny', seg=12)
                    m.sphere(0.016, at(s * 0.148 + 0.012, 0.055, 0.204), 'white', 'shiny', seg=6)
            for name, up in (('happy', 1), ('asleep', -1)):
                with m.node(name, at(0, 0.03, 0.168)):
                    for s in (-1, 1):
                        m.torus(0.038, 0.012, at(s * 0.152, 0.03 - 0.014 * up, 0.186), 'ink', 'shiny', seg=8, rseg=5, arc=math.pi, rot=(0, s * 0.6, 0 if up > 0 else math.pi))
                m.spare(name)


# ---------------------------------------------------------------- the ticket printer
def printer(m):
    with m.node('works', (0, 0, 0)):
        for s in (-1, 1):
            m.cyl(0.16, 0.18, 0.12, (s * 0.4, 0.06, 0.05), 'oak', 'card', seg=12, bevel=0.02)
        m.box(1.25, 0.84, 0.82, (0, 0.52, 0), 'blue', 'card', bevel=0.07, grid=99)
        m.box(1.0, 0.44, 0.7, (0, 1.12, 0), 'blue', 'card', bevel=0.07, grid=99)
        m.box(1.0, 0.56, 0.06, (0.02, 0.5, 0.41), 'cream', 'card', bevel=0.025, grid=99)
        m.box(0.12, 0.86, 0.845, (-0.5, 0.52, 0), 'butter', 'matte', bevel=0.0, grid=99)     # parcel tape
        m.box(0.62, 0.17, 0.07, (0.1, 1.06, 0.36), 'ink', 'matte', bevel=0.03)
        m.box(0.76, 0.06, 0.12, (0.1, 0.95, 0.39), 'orange', bevel=0.02)
        # A window cut in the front with a cog in it, and a dial with a needle
        m.cyl(0.19, 0.19, 0.03, (-0.22, 0.54, 0.44), 'navy', 'matte', seg=16, rot=FLAT, bevel=0.0)
        m.torus(0.2, 0.03, (-0.22, 0.54, 0.45), 'oak', 'card', seg=16, rseg=5)
        m.cyl(0.12, 0.12, 0.03, (0.36, 0.64, 0.45), 'white', seg=14, rot=FLAT, bevel=0.0)
        m.torus(0.12, 0.022, (0.36, 0.64, 0.455), 'red', seg=14, rseg=5)
        m.box(0.02, 0.09, 0.02, (0.375, 0.67, 0.475), 'ink', bevel=0.0, rot=(0, 0, -0.5))
        # A cardboard chimney and the roll of paper
        m.cyl(0.11, 0.13, 0.3, (-0.36, 1.47, -0.1), 'orange', 'card', seg=14, bevel=0.0)
        m.torus(0.115, 0.03, (-0.36, 1.62, -0.1), 'cream', 'card', seg=14, rseg=5, rot=FLAT)
        for x in (-0.12, 0.46):
            m.prism([(-0.11, 0), (0.11, 0), (0.06, 0.34), (-0.06, 0.34)], 0.06, (x, 1.32, -0.05), 'oak', 'card', rot=(0, math.pi / 2, 0), bevel=0.012)
        with m.node('cog', (-0.22, 0.54, 0.47)):
            pts = []
            for k in range(8):
                for f, r in ((0, 0.1), (0.25, 0.145), (0.5, 0.145), (0.75, 0.1)):
                    a = math.tau * (k + f) / 8
                    pts.append((r * math.cos(a), r * math.sin(a)))
            m.prism(pts, 0.035, (-0.22, 0.54, 0.47), 'yellow', bevel=0.0)
            m.cyl(0.04, 0.04, 0.05, (-0.22, 0.54, 0.475), 'orange', seg=8, rot=FLAT, bevel=0.0)
        with m.node('roll', (0.17, 1.52, -0.05)):
            m.cyl(0.2, 0.2, 0.46, (0.17, 1.52, -0.05), 'white', 'matte', seg=16, rot=(0, 0, math.pi / 2), bevel=0.015)
            m.cyl(0.075, 0.075, 0.5, (0.17, 1.52, -0.05), 'oak', 'card', seg=10, rot=(0, 0, math.pi / 2), bevel=0.0)
            m.box(0.03, 0.05, 0.24, (0.17, 1.72, -0.05), 'red', bevel=0.0, rot=(0, math.pi / 2, 0))
        with m.node('knob', (0.36, 0.34, 0.45)):
            m.cyl(0.15, 0.17, 0.1, (0.36, 0.34, 0.48), 'yellow', 'shiny', seg=16, rot=FLAT, bevel=0.03)
        m.cyl(0.19, 0.2, 0.04, (0.36, 0.34, 0.435), 'orange', seg=16, rot=FLAT, bevel=0.0)


# ---------------------------------------------------------------- the hutch
def hutch(m):
    m.box(1.9, 0.1, 1.1, (0, 0.05, 0), 'wood', 'plank', bevel=0.03, grid=99)
    m.box(1.86, 0.95, 0.08, (0, 0.55, -0.5), 'oak', 'plank', bevel=0.0, grid=0.8)
    for s in (-1, 1):
        m.box(0.08, 0.95, 1.05, (s * 0.91, 0.55, 0), 'oak', 'plank', bevel=0.025, grid=0.8)
        m.box(1.14, 0.09, 1.32, (s * 0.5, 1.22, 0.02), 'terracotta', 'tile', bevel=0.03, rot=(0, 0, -s * 0.36), grid=99)
        m.box(0.1, 0.95, 0.1, (s * 0.9, 0.55, 0.5), 'wood', bevel=0.02, grid=99)
    m.prism([(-0.9, 0), (0.9, 0), (0, 0.34)], 0.08, (0, 1.02, -0.5), 'oak', 'plank', bevel=0.0)
    m.cyl(0.075, 0.075, 1.36, (0, 1.42, 0.02), 'wood', rot=FLAT, seg=8, bevel=0.0)
    # The front beam has an arch at each end, and a round plate with a carrot on it
    m.box(1.8, 0.16, 0.08, (0, 0.97, 0.5), 'oak', 'plank', bevel=0.02, grid=99)
    m.cyl(0.2, 0.2, 0.05, (0, 1.08, 0.58), 'cream', seg=18, rot=FLAT, bevel=0.012)
    m.torus(0.2, 0.026, (0, 1.08, 0.59), 'wood', seg=18, rseg=5)
    m.prism([(-0.045, 0.05), (0.045, 0.05), (0.02, -0.07), (0, -0.11), (-0.02, -0.07)], 0.03, (0, 1.08, 0.615), 'orange', bevel=0.0)
    for x, a in ((-0.03, 0.4), (0.0, 0.0), (0.03, -0.4)):
        m.box(0.026, 0.07, 0.026, (x, 1.16, 0.615), 'leaf', bevel=0.0, rot=(0, 0, a))
    # A felt bed, hay, a bowl, and the water bottle
    m.lathe([(0, 0.02), (0.5, 0.02), (0.58, 0.1), (0.52, 0.17), (0.42, 0.13), (0, 0.11)], (0.12, 0.08, -0.02), 'pink', 'fabric', seg=20, scale=(1, 1, 0.72))
    m.sphere(0.24, (-0.62, 0.12, -0.2), 'butter', 'matte', seg=10, scale=(1, 0.75, 1.1), jit=0.1)
    m.sphere(0.17, (-0.66, 0.12, 0.08), 'butter', 'matte', seg=8, scale=(1, 0.7, 1), jit=0.1)
    for i in range(7):
        a = i * 0.9
        m.cyl(0.014, 0.014, 0.36, (-0.62 + math.cos(a) * 0.12, 0.27, -0.12 + math.sin(a) * 0.16), ('butter', 'yellow', 'sand')[i % 3], 'matte', seg=4, rot=(1.2, a, 0.3), bevel=0.0)
    m.lathe([(0, 0), (0.12, 0), (0.15, 0.1), (0.12, 0.1), (0.1, 0.05), (0, 0.05)], (-0.5, 0.1, 0.36), 'blue', seg=12)
    for x, z in ((-0.53, 0.34), (-0.47, 0.38), (-0.49, 0.31)):
        m.sphere(0.035, (x, 0.18, z), 'green', seg=6)
    m.cyl(0.075, 0.075, 0.3, (0.99, 0.74, 0.3), 'sky', 'shiny', seg=12, bevel=0.03)
    m.cyl(0.05, 0.05, 0.06, (0.99, 0.92, 0.3), 'blue', seg=10, bevel=0.0)
    m.cyl(0.016, 0.016, 0.16, (0.96, 0.54, 0.34), 'silver', 'tin', seg=6, bevel=0.0, rot=(0.4, 0, 0.35))


# ---------------------------------------------------------------- the window box and its flowers
def window_box(m):
    w = 6.4
    m.box(w, 0.34, 0.42, (0, 0, 0), 'green', 'card', bevel=0.05, grid=1.6)
    m.box(w + 0.08, 0.08, 0.48, (0, 0.17, 0), 'cream', bevel=0.03, grid=99)
    m.box(w - 0.14, 0.06, 0.32, (0, 0.2, 0), 'wood', 'matte', bevel=0.0, grid=99)
    for k in range(13):
        m.cyl(0.05, 0.05, 0.02, (-w / 2 + 0.32 + k * 0.48, -0.03 + 0.06 * (k % 2), 0.212), 'cream', 'card', seg=8, rot=FLAT, bevel=0.0)


def stalk(m, h):
    m.cyl(0.016, 0.022, h, (0, h / 2, 0), 'leaf', seg=5, bevel=0.0)
    for s in (-1, 1):
        m.sphere(0.055, (s * 0.055, h * 0.32, 0), 'leaf', seg=6, scale=(1.2, 0.32, 0.55), rot=(0, 0, s * 0.6))


def petals(m, h, n, r, size, col, heart='yellow', deep=0.5):
    for k in range(n):
        a = math.tau * k / n
        m.sphere(size, (math.cos(a) * r, h + math.sin(a) * r, 0.02), col, seg=6, scale=(1, 1, deep))
    m.sphere(0.036, (0, h, 0.045), heart, seg=6)


def f_daisy(m):
    stalk(m, 0.33), petals(m, 0.33, 6, 0.072, 0.04, 'white')


def f_round(m):
    stalk(m, 0.3), petals(m, 0.3, 5, 0.06, 0.05, 'pink', 'butter')


def f_star(m):
    stalk(m, 0.38)
    m.star(0.13, 0.06, (0, 0.38, 0.02), 'orange', 'orange', detail=1)
    m.sphere(0.036, (0, 0.38, 0.055), 'butter', seg=6)


def f_tulip(m):
    stalk(m, 0.3)
    m.lathe([(0, 0.28), (0.06, 0.3), (0.082, 0.37), (0.07, 0.44), (0, 0.41)], (0, 0, 0), 'red', seg=8)
    for k in range(3):
        a = math.tau * k / 3
        m.cone(0.045, 0.09, (math.cos(a) * 0.045, 0.45, math.sin(a) * 0.045), 'red', seg=5)


def f_bell(m):
    stalk(m, 0.36)
    for x, y in ((-0.06, 0.31), (0.06, 0.26), (0.0, 0.38)):
        m.lathe([(0, 0.05), (0.03, 0.045), (0.042, 0), (0.06, -0.045), (0, -0.03)], (x, y, 0.03), 'blue', seg=7)


def f_pom(m):
    stalk(m, 0.34)
    m.sphere(0.095, (0, 0.37, 0.01), 'purple', seg=8)
    for k in range(6):
        a = math.tau * k / 6
        m.sphere(0.034, (math.cos(a) * 0.07, 0.37 + math.sin(a) * 0.07, 0.055), 'lilac', seg=5)


def butterfly(m):
    m.cyl(0.018, 0.014, 0.17, (0, 0, 0), 'ink', seg=6, rot=FLAT, bevel=0.0)
    m.sphere(0.026, (0, 0.005, 0.09), 'ink', seg=6)
    for s, name in ((-1, 'wing_l'), (1, 'wing_r')):
        with m.node(name, (0, 0, 0)):
            m.sphere(0.09, (s * 0.085, 0, 0.045), 'pink', seg=8, scale=(1, 0.14, 0.85))
            m.sphere(0.065, (s * 0.07, 0, -0.055), 'pink', seg=8, scale=(1, 0.14, 0.9))
            m.sphere(0.035, (s * 0.1, 0.008, 0.05), 'butter', seg=6, scale=(1, 0.2, 1))


# ---------------------------------------------------------------- pictures, and things to leave about
def frame(w, h, kind):
    def build(m):
        for s in (-1, 1):
            m.box(0.09, h, 0.08, (s * (w / 2 - 0.045), 0, 0.04), 'oak', 'plank', bevel=0.02, grid=99)
            m.box(w - 0.16, 0.09, 0.08, (0, s * (h / 2 - 0.045), 0.04), 'oak', 'plank', bevel=0.02, grid=99)
        m.box(w - 0.12, h - 0.12, 0.03, (0, 0, 0.02), 'sand', 'matte', bevel=0.0, grid=99)
        pw, ph = w - 0.3, h - 0.3
        m.box(pw, ph, 0.015, (0, 0, 0.042), 'paper', 'card', bevel=0.0, grid=99, rot=(0, 0, 0.03))
        z = 0.056
        if kind == 'house':
            m.box(pw * 0.9, ph * 0.22, 0.012, (0, -ph * 0.34, z), 'green', 'card', bevel=0.0, grid=99)
            m.box(0.26, 0.2, 0.012, (-0.05, -ph * 0.14, z + 0.004), 'red', 'card', bevel=0.0, grid=99)
            m.prism([(-0.19, 0), (0.19, 0), (0, 0.17)], 0.014, (-0.05, -ph * 0.14 + 0.1, z + 0.004), 'blue', 'card', bevel=0.0)
            m.cyl(0.07, 0.07, 0.012, (pw * 0.34, ph * 0.3, z), 'yellow', 'card', seg=10, rot=FLAT, bevel=0.0)
        elif kind == 'rainbow':
            for i, c in enumerate(('red', 'orange', 'yellow', 'green', 'blue')):
                m.torus(0.3 - i * 0.042, 0.022, (0, -ph * 0.28, z - 0.012), c, 'card', seg=9, rseg=4, arc=math.pi)
        elif kind == 'biscuit':
            m.sphere(0.17, (0, -0.02, z), 'peach', 'card', seg=12, scale=(1.35, 1, 0.08))
            m.sphere(0.08, (0.14, 0.02, z + 0.006), 'orange', 'card', seg=8, scale=(1, 1, 0.1))
            m.sphere(0.022, (0.14, 0.04, z + 0.016), 'ink', seg=6, scale=(1, 1, 0.3))
        for s, c in ((-1, 'red'), (1, 'blue')):
            m.sphere(0.03, (s * pw * 0.4, ph * 0.42, 0.06), c, 'shiny', seg=6)
    return build


def crayon_pot(m):
    m.lathe([(0, 0), (0.17, 0), (0.18, 0.36), (0.15, 0.36), (0.145, 0.1), (0, 0.1)], (0, 0, 0), 'teal', 'card', seg=14)
    m.torus(0.178, 0.018, (0, 0.24, 0), 'cream', 'card', seg=14, rseg=4, rot=FLAT)
    for i, c in enumerate(('red', 'yellow', 'blue', 'green', 'purple')):
        a = math.tau * i / 5
        x, z, r = math.cos(a) * 0.09, math.sin(a) * 0.09, (0.16 * math.sin(a), 0, -0.16 * math.cos(a))
        m.cyl(0.036, 0.036, 0.42, (x, 0.32, z), c, 'matte', seg=7, rot=r, bevel=0.0)
        m.cone(0.036, 0.08, (x * 1.45, 0.565, z * 1.45), c, 'matte', seg=7, rot=r)


def book_stack(m):
    for i, (c, r) in enumerate((('teal', 0.1), ('pink', -0.14), ('butter', 0.22))):
        y = 0.06 + i * 0.12
        m.box(0.56, 0.025, 0.4, (0, y - 0.045, 0), c, 'fabric', bevel=0.0, rot=(0, r, 0), grid=99)
        m.box(0.52, 0.07, 0.37, (0.012, y, 0), 'cream', 'matte', bevel=0.0, rot=(0, r, 0), grid=99)
        m.box(0.56, 0.025, 0.4, (0, y + 0.045, 0), c, 'fabric', bevel=0.0, rot=(0, r, 0), grid=99)


def paint_pots(m):
    for x, z, c in ((-0.2, 0.0, 'orange'), (0.18, 0.08, 'green'), (0.02, -0.2, 'blue')):
        m.lathe([(0, 0), (0.12, 0), (0.13, 0.17), (0.105, 0.17), (0.1, 0.13), (0, 0.13)], (x, 0, z), 'white', seg=12)
        m.cyl(0.1, 0.1, 0.02, (x, 0.145, z), c, 'shiny', seg=12, bevel=0.0)


def pencil_table(m):
    """What stands on the Word Workshop's table: a jar of pencils, an open book and a rubber."""
    crayon_pot(m)
    for s in (-1, 1):
        m.box(0.34, 0.05, 0.44, (0.55 + s * 0.17, 0.045, 0.2), 'cream', 'matte', bevel=0.01, rot=(0, 0, s * 0.1), grid=99)
        for k in range(3):
            m.box(0.22, 0.012, 0.022, (0.55 + s * 0.17, 0.074, 0.08 + k * 0.1), 'steel', 'matte', bevel=0.0, rot=(0, 0, s * 0.1), grid=99)
    m.box(0.74, 0.03, 0.5, (0.55, 0.015, 0.2), 'pink', 'fabric', bevel=0.0, grid=99)
    m.box(0.2, 0.08, 0.12, (-0.45, 0.04, 0.3), 'white', bevel=0.02, rot=(0, 0.4, 0))
    m.box(0.1, 0.085, 0.125, (-0.5, 0.042, 0.32), 'blue', bevel=0.02, rot=(0, 0.4, 0))


def globe_table(m):
    """What stands on the Discovery table: a globe on its stand and a magnifying glass."""
    x = -0.3
    m.lathe([(0, 0), (0.24, 0), (0.22, 0.05), (0.06, 0.09), (0.05, 0.24), (0, 0.24)], (x, 0, 0), 'wood', seg=14)
    m.torus(0.39, 0.03, (x, 0.62, 0), 'oak', seg=18, rseg=5, arc=math.pi * 1.1, rot=(0, 0, math.radians(150)))
    m.sphere(0.33, (x, 0.62, 0), 'blue', 'shiny', seg=18)
    for a, b, r, sx in ((0.5, 0.35, 0.15, 1.2), (1.3, 0.1, 0.13, 0.8), (0.2, -0.4, 0.12, 1), (-0.7, 0.2, 0.16, 1.1), (2.4, 0.3, 0.17, 1), (3.6, -0.2, 0.16, 1)):
        d = (math.sin(a) * math.cos(b), math.sin(b), math.cos(a) * math.cos(b))
        m.sphere(r, (x + d[0] * 0.265, 0.62 + d[1] * 0.265, d[2] * 0.265), 'green', 'matte', seg=8, scale=(sx, 0.9, 1))
    m.sphere(0.1, (x, 0.875, 0), 'white', 'matte', seg=8, scale=(1.4, 0.8, 1.4))
    m.torus(0.2, 0.045, (0.42, 0.07, 0.15), 'navy', seg=16, rseg=6, rot=FLAT)
    m.cyl(0.19, 0.19, 0.03, (0.42, 0.06, 0.15), 'glass', 'shiny', seg=14, bevel=0.0)
    m.cyl(0.045, 0.04, 0.36, (0.62, 0.07, 0.42), 'wood', seg=8, rot=(FLAT[0], 0.63, 0), bevel=0.0)


def rocket_table(m):
    """What stands on Number Rocket's table: the crew's cardboard rocket on its paper launch pad, two paper planets
    on wires, and an easel that counts down in coloured dots. The rocket (`rocket_mini`) hops."""
    m.cyl(0.4, 0.42, 0.04, (-0.14, 0.02, 0.02), 'silver', 'card', seg=24, bevel=0.0)
    m.cyl(0.3, 0.3, 0.008, (-0.14, 0.044, 0.02), 'orange', 'card', seg=24, bevel=0.0)
    m.cyl(0.22, 0.22, 0.008, (-0.14, 0.05, 0.02), 'silver', 'card', seg=20, bevel=0.0)
    m.cyl(0.13, 0.13, 0.008, (-0.14, 0.056, 0.02), 'orange', 'card', seg=16, bevel=0.0)
    with m.node('rocket_mini', (-0.14, 0.06, 0.02)):
        o = (-0.14, 0.06, 0.02)
        m.lathe([(0.15, 0), (0.1, 0.1), (0, 0.1)], o, 'slate', seg=16, ends=(False, True))
        m.box(0.27, 0.46, 0.22, (o[0], o[1] + 0.32, o[2]), 'blue', 'card', bevel=0.04)
        m.box(0.28, 0.055, 0.23, (o[0], o[1] + 0.3, o[2]), 'cream', 'card', bevel=0.0)
        m.lathe([(0.155, 0.53), (0.15, 0.56), (0.1, 0.68), (0.04, 0.76), (0, 0.77)], o, 'red', 'card', seg=18, ends=(True, True))
        m.torus(0.062, 0.018, (o[0], o[1] + 0.43, o[2] + 0.115), 'white', seg=14, rseg=5)
        m.cyl(0.055, 0.055, 0.02, (o[0], o[1] + 0.43, o[2] + 0.11), 'glass', 'shiny', seg=14, rot=FLAT, bevel=0.0)
        for s in (-1, 1):
            m.prism([(s * 0.12, 0.24), (s * 0.27, 0.02), (s * 0.12, 0.1)], 0.035, o, 'orange', 'card', bevel=0.0)
            m.lathe([(0, 0.14), (0.045, 0.14), (0.045, 0.36), (0.02, 0.42), (0, 0.42)], (o[0] + s * 0.2, o[1] + 0.03, o[2]), 'silver', 'tin', seg=10)
        m.cyl(0.008, 0.008, 0.16, (o[0], o[1] + 0.83, o[2]), 'oak', seg=6, bevel=0.0)
        m.box(0.12, 0.075, 0.012, (o[0] + 0.065, o[1] + 0.87, o[2]), 'grass', 'fabric', bevel=0.0)
    for x, z, h, r, c in ((0.45, -0.18, 0.56, 0.12, 'sky'), (-0.66, -0.1, 0.42, 0.1, 'pink')):
        m.cyl(0.09, 0.1, 0.03, (x, 0.015, z), 'oak', seg=14, bevel=0.0)
        m.cyl(0.01, 0.01, h, (x, h / 2, z), 'steel', 'tin', seg=6, bevel=0.0)
        m.sphere(r, (x, h, z), c, 'card', seg=16)
    m.torus(0.17, 0.016, (0.45, 0.56, -0.18), 'butter', 'card', seg=20, rseg=4, rot=(math.pi / 2 - 0.3, 0, 0.2))
    for s in (-1, 1):       # the easel
        m.box(0.025, 0.42, 0.025, (0.56 + s * 0.1, 0.2, 0.34), 'oak', bevel=0.0, rot=(-0.18, 0, s * 0.12))
    m.box(0.025, 0.4, 0.025, (0.56, 0.19, 0.24), 'oak', bevel=0.0, rot=(0.3, 0, 0))
    m.box(0.24, 0.32, 0.025, (0.56, 0.26, 0.355), 'cream', 'card', bevel=0.0, rot=(-0.18, 0, 0))
    for k, c in enumerate(('red', 'yellow', 'grass')):
        m.cyl(0.038, 0.038, 0.012, (0.56, 0.35 - k * 0.095, 0.354 + k * 0.018), c, 'shiny', seg=14, rot=(math.pi / 2 - 0.18, 0, 0), bevel=0.0)


def french_table(m):
    """What stands on French Town's table: a little tower, a croissant on a plate and three flags' worth of bunting."""
    o = (-0.25, 0, -0.05)
    for s in (-1, 1):
        for t in (-1, 1):
            m.box(0.07, 0.5, 0.07, (o[0] + s * 0.15, 0.22, o[2] + t * 0.15), 'oak', 'plank', bevel=0.0, rot=(t * -0.22, 0, s * 0.22), grid=99)
    m.box(0.36, 0.05, 0.36, (o[0], 0.3, o[2]), 'wood', bevel=0.012, grid=99)
    m.box(0.22, 0.05, 0.22, (o[0], 0.5, o[2]), 'wood', bevel=0.012, grid=99)
    m.cyl(0.035, 0.1, 0.42, (o[0], 0.72, o[2]), 'oak', 'plank', seg=4, bevel=0.0, rot=(0, math.pi / 4, 0))
    m.sphere(0.05, (o[0], 0.96, o[2]), 'red', 'shiny', seg=8)
    m.lathe([(0, 0), (0.2, 0), (0.27, 0.05), (0.25, 0.06), (0.17, 0.025), (0, 0.025)], (0.42, 0, 0.2), 'white', seg=18)
    for k in range(7):
        a = math.radians(-20 + 220 * k / 6)
        r = 0.045 + 0.045 * math.sin(math.pi * (k + 0.6) / 7.2)
        m.sphere(r, (0.42 + 0.14 * math.cos(a), 0.05 + r * 0.7, 0.24 - 0.12 * math.sin(a)), 'oak' if k % 2 else 'orange', 'matte', seg=8, scale=(1, 0.9, 1))
    for x, c in ((-0.12, 'french_blue'), (0, 'white'), (0.12, 'red')):
        m.box(0.12, 0.26, 0.02, (0.3 + x, 0.62, -0.35), c, 'fabric', bevel=0.0, grid=99)
    m.cyl(0.018, 0.018, 0.78, (0.11, 0.39, -0.35), 'wood', seg=6, bevel=0.0)
    m.sphere(0.035, (0.11, 0.8, -0.35), 'yellow', 'shiny', seg=6)


THINGS = {'biscuit': biscuit, 'carrot': carrot_shape, 'ticket_printer': printer, 'hutch': hutch, 'window_box': window_box,
          'flower_0': f_round, 'flower_1': f_daisy, 'flower_2': f_pom, 'flower_3': f_tulip, 'flower_4': f_bell, 'flower_5': f_star, 'butterfly': butterfly,
          'frame_house': frame(1.0, 0.8, 'house'), 'frame_rainbow': frame(1.05, 0.75, 'rainbow'), 'frame_biscuit': frame(0.8, 0.7, 'biscuit'),
          'crayon_pot': crayon_pot, 'book_stack': book_stack, 'paint_pots': paint_pots,
          'top_spell': pencil_table, 'top_discover': globe_table, 'top_rocket': rocket_table, 'top_french': french_table}
BUDGET = {'biscuit': 3000, 'ticket_printer': 3000, 'hutch': 2500, 'window_box': 1000, 'butterfly': 350, 'carrot': 350, 'top_spell': 1000, 'top_discover': 1800, 'top_rocket': 3000, 'top_french': 1500,
          **{f'flower_{i}': 340 for i in range(6)}, **{f'frame_{k}': 600 for k in ('house', 'rainbow', 'biscuit')}, 'crayon_pot': 500, 'book_stack': 400, 'paint_pots': 500}
if __name__ == '__main__':
    tb.run_many(THINGS, budget=BUDGET)

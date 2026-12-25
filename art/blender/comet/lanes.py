"""Things you fly through and to: landing ring, Star Lane gate, race ring, guide arrow, the space bus, the Magpies'
nest, and the two rewards (Comet Token and Thank-you Stamp). Sizes match the code-made versions."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _bits import FLAT, beads, heart_pts, rivets, rod  # noqa: E402
import toybrick as tb  # noqa: E402


def landing_ring(m):
    with m.node('body', (0, 0, 0)):
        m.torus(4.6, 0.46, (0, 0, 0), 'orange', 'tin', seg=44, rseg=12)
        m.torus(4.6, 0.3, (0, 0, 0.26), 'yellow', 'tin', seg=44, rseg=6)
        rivets(m, 12, 4.95, (0, 0, -0.25), 0.11, start=0.13)
        # A short stalk and a little platform, so it stands on its planet
        m.lathe([(0.3, 0.6), (0.36, 0.2), (0.8, 0), (1.5, -0.14), (1.56, -0.3), (0, -0.3)], (0, -5.6, 0), 'silver', 'tin', seg=20, sharp=40)
    with m.node('lamps', (0, 0, 0)):
        for i in range(8):
            a = math.tau * (i + 0.5) / 8
            for z in (-0.4, 0.5):
                m.sphere(0.23, (4.6 * math.cos(a), 4.6 * math.sin(a), z), 'butter', 'glow', seg=8)


def gate(m):
    with m.node('rim', (0, 0, 0)):
        m.torus(9, 0.85, (0, 0, 0), 'purple', 'tin', seg=52, rseg=12)
        m.torus(9, 0.5, (0, 0, 0.55), 'lilac', 'tin', seg=52, rseg=6)
        # Chunky cogs round the outside, like a toy gear
        for i in range(12):
            a = math.tau * i / 12
            m.box(1.5, 1.35, 1.5, (10.0 * math.cos(a), 10.0 * math.sin(a), 0), 'silver', 'tin', bevel=0.28, grid=99, rot=(0, 0, a))
            m.sphere(0.2, (10.0 * math.cos(a), 10.0 * math.sin(a), 0.78), 'steel', 'metal', seg=8, scale=(1, 1, 0.6))
        for i in range(16):
            a = math.tau * (i + 0.5) / 16
            m.sphere(0.36, (9 * math.cos(a), 9 * math.sin(a), 1.0), 'lilac', 'glow', seg=10)
    with m.node('body', (0, 0, 0)):
        # The plate on top for the picture of where it goes
        m.lathe([(0, -0.25), (2.0, -0.25), (2.25, -0.1), (2.25, 0.1), (2.0, 0.22), (1.8, 0.16), (0, 0.16)], (0, 12.4, 0.3), 'purple', 'tin', seg=24, rot=FLAT, sharp=45)
        m.torus(2.12, 0.16, (0, 12.4, 0.45), 'yellow', 'tin', seg=26, rseg=6)
        m.cyl(0.4, 0.55, 1.4, (0, 10.2, 0.0), 'silver', 'tin', seg=12)
    with m.node('lock', (0, 0, 0)):
        m.box(5, 4, 1.2, (0, -0.8, 0), 'yellow', 'tin', bevel=0.42, grid=99)
        m.torus(1.6, 0.42, (0, 1.3, 0), 'silver', 'metal', seg=20, rseg=9, arc=math.pi)
        for x in (-1.6, 1.6):
            m.cyl(0.42, 0.42, 0.6, (x, 1.1, 0), 'silver', 'metal', seg=10, bevel=0)
        m.sphere(0.6, (0, -0.45, 0.58), 'navy', 'toy', seg=12, scale=(1, 1, 0.3))
        m.box(0.5, 1.2, 0.24, (0, -1.25, 0.58), 'navy', 'toy', bevel=0.1, grid=99)
        for x in (-2, 2):
            for y in (-2.3, 0.7):
                m.sphere(0.18, (x, y, 0.6), 'orange', 'metal', seg=7)
    m.marker('sign', (0, 12.4, 0.65))


def race_ring(m):
    """The game tints it, so it is all one paint, with white chevrons that point through it."""
    with m.node('body', (0, 0, 0)):
        m.torus(5, 0.42, (0, 0, 0), 'white', 'accent', seg=28, rseg=8)
    with m.node('marks', (0, 0, 0)):
        for i in range(6):
            a = math.tau * i / 6
            c, s = math.cos(a), math.sin(a)
            for u in (-1, 1):
                p = [(5.0 * c - w * s + q * c, 5.0 * s + w * c + q * s, z) for w, z, q in ((0.5 * u, -0.26, 0.3), (0, 0.24, 0.34))]
                rod3(m, p[0], p[1], 0.17, 'white')
            a += math.pi / 6
            m.sphere(0.24, (5.0 * math.cos(a), 5.0 * math.sin(a), 0.36), 'butter', 'glow', seg=7)


def rod3(m, a, b, r, col):
    beads(m, [a, tuple((a[i] + b[i]) / 2 for i in range(3)), b], r, col, 'toy', 5)


def arrow(m):
    pts = [(0, 2.2), (-0.22, 2.1), (-1.95, 0.26), (-1.98, 0.02), (-1.78, -0.12), (-1.0, -0.12), (-1.0, -1.7), (-0.82, -1.9), (0.82, -1.9), (1.0, -1.7), (1.0, -0.12), (1.78, -0.12), (1.98, 0.02), (1.95, 0.26), (0.22, 2.1)]
    with m.node('body', (0, 0, 0)):
        m.prism(pts, 0.4, (0, 0, 0), 'orange', 'tin', bevel=0.12, segs=1)
        m.prism([(x * 0.72, y * 0.76 - 0.02) for x, y in pts], 0.12, (0, 0, 0.2), 'yellow', 'glow', bevel=0.04, segs=1)


def space_bus(m):
    """Round, friendly and faceless: passengers wave from the portholes."""
    n = m.d(26, 14)
    with m.node('body', (0, 0, 0)):
        prof = [(0, -2.95), (0.62, -2.86), (1.1, -2.5), (1.34, -1.9), (1.4, -1.0), (1.4, 1.2), (1.3, 1.95), (1.02, 2.5), (0.6, 2.85), (0, 2.95)]
        m.lathe(prof, (0, 0, 0), 'yellow', 'tin', seg=n, rot=FLAT, sharp=70, scale=(1.06, 1, 1))
        # The red stripe all the way round its middle
        k = m.d(40, 20)
        path = []
        for i in range(k + 1):
            a = math.tau * i / k
            c, s = math.cos(a), math.sin(a)
            path.append((1.5 * math.copysign(abs(c) ** 0.62, c), -0.42, 2.88 * math.copysign(abs(s) ** 0.62, s)))
        beads(m, path, 0.15, 'red', 'tin', 7)
        for s in (-1, 1):
            for i in range(4):
                z = -1.55 + i * 1.02
                x = 1.4 * s
                m.torus(0.36, 0.075, (x, 0.42, z), 'silver', 'metal', seg=16, rseg=6, rot=(0, math.pi / 2, 0))
                m.cyl(0.35, 0.35, 0.1, (x, 0.42, z), 'sky', 'shiny', seg=16, rot=(0, 0, math.pi / 2), bevel=0)
            m.prism([(0, 0), (0.75, 0.25), (0.95, 0.1), (0.9, -0.35), (0, -0.55)] if s > 0 else [(0, -0.55), (-0.9, -0.35), (-0.95, 0.1), (-0.75, 0.25), (0, 0)], 0.16, (1.15 * s, -0.55, -2.0), 'red', 'tin', bevel=0.06)
            m.lathe([(0.3, 0.1), (0.3, 0), (0.42, -0.3), (0.34, -0.32), (0, -0.12)], (0.62 * s, -0.3, -2.75), 'steel', 'metal', seg=14, rot=FLAT, sharp=45)
            m.cyl(0.28, 0.28, 0.04, (0.62 * s, -0.3, -2.95), 'butter', 'glow', seg=12, rot=FLAT, bevel=0)
        # A star sign on the roof and a tow eye in front
        m.cyl(0.07, 0.1, 0.4, (0, 1.5, 0.4), 'silver', 'metal', seg=8, bevel=0)
        m.star(0.55, 0.24, (0, 2.05, 0.4), 'yellow', 'orange', 'toy')
        m.torus(0.2, 0.06, (0, -0.3, 3.05), 'silver', 'metal', seg=14, rseg=6, rot=(0, math.pi / 2, 0))
    ears = (('oak', 1), ('silver', 0), ('peach', 1), ('mint', 0), ('lilac', 1), ('white', 0))
    with m.node('passengers', (0, 0.42, 0)):
        for i, (c, long) in enumerate(ears):
            s = -1 if i < 3 else 1
            z = -1.55 + (i % 3) * 1.02 + (1.02 if s > 0 else 0)
            x = 1.44 * s
            m.sphere(0.2, (x, 0.36, z), c, 'toy', seg=10, scale=(0.45, 1, 1))
            for d in (-1, 1):
                m.sphere(0.075, (x, 0.53 + 0.05 * long, z + 0.12 * d), c, 'toy', seg=6, scale=(0.5, 1.5 if long else 1, 0.9))
                m.sphere(0.03, (x + 0.09 * s, 0.39, z + 0.07 * d), 'ink', 'shiny', seg=6)
            m.sphere(0.03, (x + 0.09 * s, 0.32, z), 'pink', 'matte', seg=6)
    with m.node('bell', (0, 1.75, 1.35)):
        m.lathe([(0, 0.32), (0.1, 0.31), (0.16, 0.2), (0.25, 0.02), (0.22, 0), (0, 0.06)], (0, 1.42, 1.35), 'yellow', 'metal', seg=14, sharp=45)
        m.sphere(0.06, (0, 1.42, 1.35), 'orange', 'metal', seg=6)
    m.marker('tow_eye', (0, -0.3, 3.2))


def nest(m):
    """Built round the comet's middle; the birds' treasure is on top."""
    with m.node('body', (0, 0, 0)):
        m.sphere(8.6, (0, 0, 0), 'sky', 'toy', seg=26, scale=(1.04, 0.94, 1))
        rnd = 7
        for i in range(m.d(16, 9)):
            rnd = (rnd * 73 + 41) % 997
            a, b = rnd / 997 * math.tau, (i / 16 - 0.6) * 2.0
            r = 2.0 + (rnd % 7) * 0.22
            d = 7.6
            m.sphere(r, (d * math.cos(b) * math.cos(a), d * 0.94 * math.sin(b), d * math.cos(b) * math.sin(a)), ('white', 'glass', 'sky')[i % 3], 'toy', seg=10)
        # The nest: rings of soft twigs, woven
        k = m.d(22, 12)
        m.lathe([(0, 7.6), (3.2, 7.4), (4.6, 7.9), (5.1, 8.9), (4.7, 9.6), (3.7, 9.3), (3.0, 8.8), (0, 8.6)], (0, 0, 0), 'wood', 'fabric', seg=22, sharp=60)
        for i in range(k):
            a = math.tau * i / k
            t = 0.85 * (1 if i % 2 else -1)
            y = 8.2 + (i % 3) * 0.55
            R = 4.75 + (0.35 if i % 3 == 1 else 0)
            c, s = math.cos(a), math.sin(a)
            p = [(R * c + u * -s, y + u * 0.25 * t, R * s + u * c) for u in (-1.9, 0, 1.9)]
            p[1] = (p[1][0] * 1.07, p[1][1], p[1][2] * 1.07)
            beads(m, p, 0.2, ('oak', 'wood', 'brick_dark')[i % 3], 'matte', 6, r2=0.14)
        # Shiny things
        for i, (x, y, z, r, c) in enumerate(((0, 9.6, 0, 1.0, 'yellow'), (1.5, 9.4, 0.9, 0.75, 'silver'), (-1.6, 9.4, 0.7, 0.8, 'silver'), (0.7, 9.5, -1.6, 0.7, 'yellow'), (-1.0, 9.5, -1.5, 0.65, 'pink'), (0.3, 9.5, 2.0, 0.7, 'yellow'), (2.4, 9.3, -0.8, 0.55, 'teal'))):
            m.sphere(r, (x, y, z), c, 'metal' if c in ('yellow', 'silver') else 'shiny', seg=9)
        # A bell, a spoon and a teapot lid poking out
        m.lathe([(0, 1.5), (0.45, 1.45), (0.75, 1.0), (0.95, 0.35), (1.25, 0.1), (1.15, 0), (0, 0.2)], (-2.2, 9.7, 1.6), 'yellow', 'metal', seg=16, sharp=45, rot=(0, 0, 0.5))
        m.sphere(0.75, (2.7, 11.6, 0.5), 'silver', 'metal', seg=12, scale=(0.8, 1.2, 0.35))
        rod(m, (2.0, 9.2, 0.5), (2.6, 11.2, 0.5), 0.17, 'silver', 'metal', seg=7)
        m.lathe([(1.15, 0), (1.2, 0.15), (0.8, 0.5), (0.2, 0.66), (0.2, 0.8), (0.32, 1.0), (0, 1.15)], (0.2, 10.4, -0.2), 'pink', 'shiny', seg=16, sharp=45)
        # A tin flag on a stick
        m.cyl(0.11, 0.14, 5.2, (-3.2, 11.4, -2.0), 'oak', 'toy', seg=8, bevel=0)
        m.prism([(0, 0), (2.2, -0.55), (0, -1.5)], 0.14, (-3.15, 13.8, -2.0), 'teal', 'tin', bevel=0.05)
        m.star(0.34, 0.2, (-2.45, 13.1, -1.94), 'yellow', 'orange', 'toy', detail=2)
    with m.node('sorting', (0, 9, 4.6)):
        # The Couriers' sorting rack, once the Magpies have joined
        m.box(4.6, 2.7, 0.9, (0, 10.0, 4.9), 'oak', 'plank', bevel=0.1, grid=99)
        for x in (-1.45, 0, 1.45):
            for y in (9.4, 10.6):
                m.box(1.15, 0.9, 0.3, (x, y, 5.28), 'wood', 'matte', bevel=0.05, grid=99)
                if (x, y) != (0, 10.6):
                    m.box(0.72, 0.52, 0.4, (x, y - 0.12, 5.4), ('pink', 'yellow', 'sky', 'white', 'mint')[int(x * 2 + y) % 5], 'card', bevel=0.06, grid=99)
        for i in range(6):
            m.box(0.86, 0.16, 1.7, (-2.15 + 0.86 * i, 11.72, 5.5), 'teal' if i % 2 == 0 else 'white', 'fabric', bevel=0.05, grid=99, rot=(0.35, 0, 0))
    m.spare('sorting')


def token(m):
    with m.node('body', (0, 0, 0)):
        m.lathe([(0, -0.055), (0.33, -0.055), (0.34, -0.085), (0.38, -0.085), (0.4, -0.06), (0.4, 0.06), (0.38, 0.085), (0.34, 0.085), (0.33, 0.055), (0, 0.055)], (0, 0, 0), 'teal', 'tin', seg=44, rot=FLAT, sharp=40)
        for z in (-1, 1):
            for dy, l in ((0.055, 0.17), (0, 0.24), (-0.055, 0.17)):
                m.sphere(0.05, (-0.05 - l * 0.35, dy * 1.5 - 0.02, 0.06 * z), 'orange', 'shiny', seg=12, scale=(l / 0.09, 0.8, 0.5))
            m.sphere(0.12, (0.09, -0.02, 0.06 * z), 'yellow', 'shiny', seg=18, scale=(1, 1, 0.45))


def stamp(m):
    with m.node('body', (0, 0, 0)):
        m.box(0.76, 0.96, 0.07, (0, 0, 0), 'white', 'card', bevel=0.02, grid=99)
        for i in range(6):
            for s in (-1, 1):
                m.cyl(0.062, 0.062, 0.058, ((i - 2.5) * 0.138, 0.475 * s, 0), 'white', 'card', seg=7, rot=FLAT, bevel=0)
        for i in range(7):
            for s in (-1, 1):
                m.cyl(0.062, 0.062, 0.058, (0.375 * s, (i - 3) * 0.146, 0), 'white', 'card', seg=7, rot=FLAT, bevel=0)
        for z in (-1, 1):
            m.box(0.62, 0.8, 0.03, (0, 0, 0.035 * z), 'purple', 'toy', bevel=0.01, grid=99)
            m.box(0.53, 0.71, 0.03, (0, 0, 0.043 * z), 'cream', 'card', bevel=0.01, grid=99)
            m.prism(heart_pts(0.4, m.d(16, 10)), 0.06, (0, 0.01, 0.06 * z), 'pink', 'shiny', bevel=0.02, segs=1)


if __name__ == '__main__':
    tb.run_many({'landing_ring': landing_ring, 'star_lane_gate': gate, 'race_ring': race_ring, 'guide_arrow': arrow, 'space_bus': space_bus,
                 'magpie_nest': nest, 'token': token, 'stamp': stamp},
                budget={'landing_ring': 3000, 'star_lane_gate': 6500, 'race_ring': 1200, 'guide_arrow': 500, 'space_bus': 5200, 'magpie_nest': 6500, 'token': 2600, 'stamp': 1200})

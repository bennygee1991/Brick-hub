"""Dream House kitchen furniture.
Nodes the game moves: fridge door_top, door_bottom; oven door, pot, pot_lid; counter tap, water. Markers: chair sit; oven steam; counter splash."""
import math
from _dream import ACC, FLAT, SIDE, arch, cushion, feet, flower, heart, pole, tb


def tap(m, x, y, z, s=1.0):
    """A curved tap leaning over to the front."""
    m.cyl(0.045 * s, 0.05 * s, 0.08 * s, (x, y + 0.04 * s, z), 'silver', seg=8, bevel=0)
    m.cyl(0.028 * s, 0.028 * s, 0.24 * s, (x, y + 0.18 * s, z), 'silver', seg=8, bevel=0)
    m.torus(0.1 * s, 0.028 * s, (x, y + 0.29 * s, z + 0.1 * s), 'silver', seg=m.d(12, 8), rseg=6, arc=math.pi, rot=(0, -math.pi / 2, 0))
    for sx, c in ((-1, 'blue'), (1, 'red')):
        m.sphere(0.04 * s, (x + sx * 0.13 * s, y + 0.05 * s, z), c, seg=6)


def table(m):
    with m.node('top', (0, 0.83, 0)):
        m.box(1.6, 0.14, 1.2, (0, 0.9, 0), **ACC, bevel=0.06)
    m.box(1.3, 0.12, 0.9, (0, 0.78, 0), **ACC, bevel=0.02)
    for x in (-0.62, 0.62):
        for z in (-0.42, 0.42):
            m.lathe([(0.05, 0), (0.075, 0.05), (0.045, 0.14), (0.05, 0.3), (0.085, 0.42), (0.055, 0.52), (0.08, 0.74)], (x, 0, z), **ACC, seg=m.d(9, 6))
    with m.node('vase', (0.35, 0.97, -0.12)):
        m.lathe([(0, 0.97), (0.07, 0.97), (0.1, 1.05), (0.05, 1.15), (0.065, 1.19), (0, 1.19)], (0.35, 0, -0.12), 'white', seg=m.d(12, 7))
        m.cyl(0.012, 0.012, 0.14, (0.35, 1.24, -0.12), 'leaf', seg=5, bevel=0)
        flower(m, (0.35, 1.34, -0.1), 'pink', 0.075)


def chair(m):
    with m.node('chair', (0, 0, 0)):
        for x in (-0.27, 0.27):
            m.cyl(0.045, 0.035, 0.5, (x, 0.25, 0.27), **ACC, seg=m.d(8, 6), bevel=0)
            m.cyl(0.045, 0.035, 0.5, (x, 0.25, -0.27), **ACC, seg=m.d(8, 6), bevel=0)
        m.box(0.72, 0.1, 0.72, (0, 0.5, 0), **ACC, bevel=0.04)
        m.prism(arch(0.68, 0.72, 0.26, m.d(5, 3)), 0.1, (0, 0.54, -0.3), **ACC, bevel=0.035)
        m.prism(heart(0.28, 4), 0.04, (0, 0.96, -0.245), 'white', 'toy', bevel=0.012)
        cushion(m, 0.6, 0.12, 0.56, (0, 0.6, 0.04), 'white', 'fabric')
    m.marker('sit', (0, 0.66, 0.06))


def cake(m):
    with m.node('cake', (0, 0, 0)):
        n = m.d(18, 10)
        m.lathe([(0, 0.02), (0.2, 0), (0.4, 0.03), (0.41, 0.055), (0, 0.05)], (0, 0, 0), 'white', seg=n)
        m.lathe([(0.32, 0.05), (0.33, 0.24), (0, 0.24)], (0, 0, 0), 'peach', 'fabric', seg=n, ends=(False, True))
        m.lathe([(0.21, 0.27), (0.22, 0.42), (0, 0.42)], (0, 0, 0), 'peach', 'fabric', seg=n, ends=(False, True))
        # Icing, with a drip at every other step
        m.lathe([(0.345, 0.2), (0.35, 0.25), (0.31, 0.285), (0.2, 0.29)], (0, 0, 0), **ACC, seg=n, ends=(False, True))
        m.lathe([(0.235, 0.385), (0.24, 0.42), (0.2, 0.46), (0, 0.47)], (0, 0, 0), **ACC, seg=n, ends=(False, True))
        for i in range(m.d(8, 0)):
            a = math.tau * i / 8
            m.sphere(0.045, (math.cos(a) * 0.335, 0.19, math.sin(a) * 0.335), **ACC, seg=5, scale=(1, 1.5 if i % 2 else 1, 1))
        # Strawberries
        for x, z in ((0, 0.02), (0.13, -0.06), (-0.12, -0.05)):
            m.sphere(0.065, (x, 0.52, z), 'red', 'shiny', seg=7, scale=(1, 1.15, 1)); m.cone(0.045, 0.035, (x, 0.595, z), 'leaf', seg=5)
        for i in range(m.d(6, 0)):
            a = 0.4 + math.tau * i / 6
            m.box(0.045, 0.016, 0.016, (math.cos(a) * 0.27, 0.297, math.sin(a) * 0.27), ('yellow', 'blue', 'green')[i % 3], bevel=0, rot=(0, a * 2, 0))


def fridge(m):
    feet(m, (-0.36, 0.36), (-0.3, 0.3), 0.06, 'navy')
    m.box(0.94, 2.2, 0.06, (0, 1.2, -0.39), **ACC, bevel=0.02)
    for x in (-0.46, 0.46):
        m.box(0.08, 2.24, 0.76, (x, 1.2, -0.04), **ACC, bevel=0.03)
    m.box(1.0, 0.12, 0.84, (0, 0.13, 0), **ACC, bevel=0.03); m.box(1.0, 0.16, 0.86, (0, 2.32, 0), **ACC, bevel=0.07); m.box(0.84, 0.07, 0.7, (0, 1.62, -0.03), **ACC)
    with m.node('inside', (0, 0.9, 0)):
        m.box(0.84, 1.38, 0.03, (0, 0.9, -0.345), 'butter', 'glow', bevel=0)
        for y in (0.62, 1.1):
            m.box(0.84, 0.035, 0.6, (0, y, -0.03), 'white', bevel=0)
        m.box(0.17, 0.26, 0.17, (-0.2, 1.25, 0.05), 'sky', bevel=0.02); m.box(0.17, 0.07, 0.1, (-0.2, 1.41, 0.05), 'white', bevel=0.02)
        m.sphere(0.09, (0.17, 0.725, 0.08), 'red', seg=8); m.sphere(0.085, (0.0, 0.72, 0.05), 'green', seg=8)
        m.lathe([(0, 1.12), (0.12, 1.12), (0.15, 1.24), (0, 1.24)], (0.18, 0, 0.05), 'yellow', seg=8)
    for n, y, h in (('door_top', 1.95, 0.6), ('door_bottom', 0.91, 1.42)):
        with m.node(n, (0.48, y, 0.36)):
            m.box(0.98, h, 0.1, (0, y, 0.4), **ACC, bevel=0.045)
            hy = y - h * 0.22 if y > 1.5 else y + h * 0.26
            m.box(0.06, 0.26, 0.05, (-0.36, hy, 0.49), 'silver', bevel=0.02)
            if y > 1.5:
                m.star(0.09, 0.03, (0.18, y + 0.02, 0.465), 'yellow', 'orange', detail=1)
            else:
                m.prism(heart(0.17, 3), 0.03, (0.2, y + 0.3, 0.465), 'red', bevel=0.008)


def oven(m):
    feet(m, (-0.38, 0.38), (-0.3, 0.3), 0.06, 'navy')
    for x in (-0.45, 0.45):
        m.box(0.1, 0.9, 0.82, (x, 0.55, 0), **ACC, bevel=0.03)
    m.box(0.82, 0.9, 0.08, (0, 0.55, -0.36), **ACC, bevel=0.02); m.box(0.82, 0.1, 0.78, (0, 0.14, 0), **ACC, bevel=0.02); m.box(0.82, 0.2, 0.8, (0, 0.88, 0), **ACC, bevel=0.03)
    m.box(1.0, 0.09, 0.9, (0, 1.045, 0), 'white', bevel=0.03)
    m.box(1.0, 0.22, 0.09, (0, 1.19, -0.4), **ACC, bevel=0.035)
    m.box(0.78, 0.56, 0.03, (0, 0.47, -0.3), 'butter', 'glow', bevel=0); m.box(0.8, 0.03, 0.62, (0, 0.42, 0), 'silver', bevel=0)
    for x, z in ((-0.25, -0.18), (0.25, -0.18), (-0.25, 0.22), (0.25, 0.22)):
        m.cyl(0.16, 0.17, 0.035, (x, 1.1, z), 'navy', seg=m.d(12, 8), bevel=0)
    for x in (-0.28, 0.28):
        m.cyl(0.06, 0.07, 0.06, (x, 0.88, 0.42), 'yellow', seg=m.d(10, 6), rot=FLAT, bevel=0.01)
    m.sphere(0.035, (0, 0.88, 0.41), 'orange', seg=6)
    with m.node('door', (0, 0.18, 0.36)):
        m.box(0.8, 0.58, 0.08, (0, 0.48, 0.39), **ACC, bevel=0.03)
        m.cyl(0.19, 0.19, 0.04, (0, 0.46, 0.425), 'white', seg=m.d(16, 8), rot=FLAT, bevel=0)
        m.cyl(0.15, 0.15, 0.03, (0, 0.46, 0.44), 'butter', 'glow', seg=m.d(14, 8), rot=FLAT, bevel=0)
        m.cyl(0.03, 0.03, 0.56, (0, 0.7, 0.47), 'silver', seg=6, rot=SIDE, bevel=0)
    with m.node('pot', (-0.25, 1.12, 0.22)):
        m.lathe([(0, 1.12), (0.14, 1.12), (0.155, 1.15), (0.155, 1.3), (0.135, 1.3), (0.135, 1.28), (0, 1.28)], (-0.25, 0, 0.22), 'silver', 'toy', seg=m.d(14, 8))
        for s in (-1, 1):
            m.sphere(0.035, (-0.25 + s * 0.175, 1.25, 0.22), 'navy', seg=5)
    with m.node('pot_lid', (-0.25, 1.3, 0.22)):
        m.lathe([(0.16, 1.3), (0.15, 1.325), (0.05, 1.35), (0, 1.355)], (-0.25, 0, 0.22), 'silver', 'toy', seg=m.d(14, 8)); m.sphere(0.035, (-0.25, 1.375, 0.22), 'red', seg=6)
    m.marker('steam', (-0.25, 1.4, 0.22))


def counter(m):
    feet(m, (-0.65, 0.65), (-0.3, 0.3), 0.06, 'navy')
    m.box(1.56, 0.84, 0.8, (0, 0.5, -0.02), **ACC, bevel=0.03)
    for x in (-0.38, 0.38):
        m.box(0.68, 0.66, 0.05, (x, 0.5, 0.395), **ACC, bevel=0.02); m.box(0.46, 0.44, 0.03, (x, 0.5, 0.425), **ACC, bevel=0.01)
        m.sphere(0.045, (x * 0.22, 0.62, 0.44), 'yellow', seg=8)
    # A worktop with a hole for the sink
    for a in ((0.5, 0.1, 0.9, -0.55, 0), (0.22, 0.1, 0.9, 0.69, 0)):
        m.box(a[0], a[1], a[2], (a[3], 0.97, a[4]), 'white', bevel=0.02)
    for z, d in ((-0.36, 0.18), (0.36, 0.18)):
        m.box(0.9, 0.1, d, (0.14, 0.97, z), 'white', bevel=0.02)
    m.box(0.92, 0.14, 0.02, (0.14, 1.09, -0.43), 'white', bevel=0)
    for z in (-0.27, 0.27):
        m.box(0.88, 0.09, 0.04, (0.14, 1.0, z), 'silver', bevel=0.015)
    for x in (-0.29, 0.57):
        m.box(0.04, 0.09, 0.5, (x, 1.0, 0), 'silver', bevel=0.015)
    with m.node('water', (0.14, 0.95, 0)):
        m.box(0.82, 0.05, 0.5, (0.14, 0.955, 0), 'sky', 'shiny', bevel=0)
    with m.node('tap', (0.14, 1.02, -0.33)):
        tap(m, 0.14, 1.02, -0.33)
    m.lathe([(0, 1.02), (0.05, 1.02), (0.055, 1.14), (0.02, 1.18), (0.02, 1.21), (0, 1.21)], (-0.5, 0, -0.25), 'pink', seg=8)
    for y, r in ((1.03, 0.15), (1.055, 0.15), (1.08, 0.15)):
        m.cyl(r, r * 0.8, 0.02, (-0.55, y, 0.12), ('white', 'mint', 'white')[round((y - 1.03) / 0.025)], seg=m.d(12, 8), bevel=0)
    m.marker('splash', (0.14, 1.0, 0))


if __name__ == '__main__':
    tb.run_many({'table': table, 'chair': chair, 'cake': cake, 'fridge': fridge, 'oven': oven, 'counter': counter},
                budget={'table': 1400, 'chair': 900, 'cake': 1100, 'fridge': 1400, 'oven': 1500, 'counter': 1500})

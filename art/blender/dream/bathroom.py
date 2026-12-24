"""Dream House bathroom furniture.
Nodes the game moves: bath bubbles; duck duck; basin tap, water; towels towel_l, towel_r. Markers: bath sit, bubble_spawn."""
import math
from _dream import ACC, FLAT, SIDE, tb
from kitchen import tap


def bath(m):
    n = m.d(22, 12)
    for x in (-0.56, 0.56):
        for z in (-0.25, 0.25):
            m.sphere(0.14, (x, 0.12, z), 'yellow', 'shiny', seg=m.d(8, 6), scale=(1, 0.9, 1))
    # A long bowl with a fat rolled rim
    m.lathe([(0, 0.14), (0.62, 0.16), (0.86, 0.36), (0.93, 0.72), (1.0, 0.76), (1.0, 0.83), (0.93, 0.86), (0.85, 0.82), (0.84, 0.68)], (0, 0, 0), **ACC, seg=n, scale=(1.18, 1, 0.6), ends=(True, False))
    m.lathe([(0.86, 0.66), (0, 0.7)], (0, 0, 0), 'sky', 'shiny', seg=n, scale=(1.18, 1, 0.6), ends=(False, True))
    with m.node('bubbles', (0, 0.7, 0)):
        for i, (x, z, r) in enumerate(((-0.62, 0.05, 0.2), (-0.42, 0.24, 0.15), (-0.4, -0.2, 0.17), (-0.2, 0.05, 0.13), (0.55, 0.22, 0.13), (0.68, 0.02, 0.16), (0.5, -0.24, 0.12), (-0.75, -0.12, 0.13), (0.25, 0.3, 0.09))[:m.d(9, 6)]):
            m.sphere(r, (x, 0.72 + r * 0.35, z), 'white', 'shiny', seg=m.d(8, 6))
    tap(m, 0.88, 0.84, -0.3, 1.1)
    m.marker('sit', (-0.05, 0.62, 0)); m.marker('bubble_spawn', (0, 0.9, 0.1))


def duck(m):
    with m.node('duck', (0, 0, 0)):
        s = m.d(12, 7)
        m.sphere(0.27, (0, 0.24, -0.03), **ACC, seg=s, scale=(0.95, 0.85, 1.15))
        m.cone(0.13, 0.22, (0, 0.38, -0.33), **ACC, seg=m.d(8, 6), rot=(-0.8, 0, 0))
        for x in (-0.24, 0.24):
            m.sphere(0.15, (x, 0.28, -0.04), **ACC, seg=8, scale=(0.4, 0.75, 1.1))
        m.sphere(0.2, (0, 0.57, 0.13), **ACC, seg=s)
        m.sphere(0.09, (0, 0.54, 0.32), 'orange', seg=8, scale=(1.25, 0.45, 1.1))
        for x in (-0.09, 0.09):
            m.sphere(0.033, (x, 0.63, 0.295), 'ink', 'shiny', seg=6)
        m.sphere(0.05, (0, 0.77, 0.09), **ACC, seg=6, scale=(0.6, 1.2, 1))


def basin(m):
    m.lathe([(0, 0), (0.25, 0), (0.27, 0.06), (0.15, 0.16), (0.12, 0.4), (0.17, 0.62), (0, 0.62)], (0, 0, -0.02), **ACC, seg=m.d(14, 8))
    m.lathe([(0.14, 0.56), (0.36, 0.7), (0.44, 0.84), (0.47, 0.88), (0.44, 0.92), (0.4, 0.88), (0.38, 0.8)], (0, 0, 0.02), **ACC, seg=m.d(20, 10), scale=(1.04, 1, 0.72), ends=(True, False))
    with m.node('water', (0, 0.82, 0.02)):
        m.lathe([(0.39, 0.8), (0, 0.83)], (0, 0, 0.02), 'sky', 'shiny', seg=m.d(20, 10), scale=(1.04, 1, 0.72), ends=(False, True))
    m.box(0.6, 0.12, 0.12, (0, 0.92, -0.3), **ACC, bevel=0.04)
    with m.node('tap', (0, 0.97, -0.28)):
        tap(m, 0, 0.97, -0.29, 1.0)
    m.box(0.13, 0.07, 0.09, (0.36, 0.95, 0.12), 'pink', 'shiny', bevel=0.03, rot=(0, 0.5, 0))


def mirror(m):
    with m.node('mirror', (0, 0, 0)):
        n = m.d(12, 8)
        for i in range(n):
            a = math.tau * i / n
            m.cyl(0.13, 0.13, 0.06, (math.cos(a) * 0.38, math.sin(a) * 0.38, 0.03), **ACC, seg=m.d(8, 6), rot=FLAT, bevel=0)
        m.cyl(0.42, 0.42, 0.05, (0, 0, 0.045), **ACC, seg=m.d(20, 10), rot=FLAT, bevel=0)
        m.cyl(0.35, 0.35, 0.03, (0, 0, 0.065), 'glass', 'shiny', seg=m.d(18, 10), rot=FLAT, bevel=0)
        for x, w in ((-0.09, 0.09), (0.05, 0.035)):
            m.box(w, 0.42, 0.006, (x, 0.02, 0.083), 'white', 'shiny', bevel=0, rot=(0, 0, -0.6))


def towels(m):
    m.cyl(0.03, 0.03, 1.16, (0, 0.32, 0.1), 'silver', seg=8, rot=SIDE, bevel=0)
    for x in (-0.55, 0.55):
        m.cyl(0.07, 0.07, 0.03, (x, 0.32, 0.015), 'silver', seg=8, rot=FLAT, bevel=0); m.cyl(0.03, 0.03, 0.1, (x, 0.32, 0.06), 'silver', seg=6, rot=FLAT, bevel=0)
    for x, n, c in ((-0.27, 'towel_l', ACC), (0.27, 'towel_r', dict(col='white', mat='fabric'))):
        with m.node(n, (x, 0.32, 0.1)):
            m.box(0.44, 0.74, 0.045, (x, -0.03, 0.145), **c, bevel=0.018)
            m.box(0.44, 0.5, 0.045, (x, 0.09, 0.05), **c, bevel=0.018)
            m.cyl(0.07, 0.07, 0.44, (x, 0.325, 0.1), **c, seg=m.d(10, 6), rot=SIDE, bevel=0)
            for y in (-0.22, -0.32):
                m.box(0.445, 0.05, 0.05, (x, y, 0.147), **(dict(col='white', mat='fabric') if x < 0 else ACC), bevel=0)


if __name__ == '__main__':
    tb.run_many({'bath': bath, 'duck': duck, 'basin': basin, 'mirror': mirror, 'towels': towels},
                budget={'bath': 2000, 'duck': 700, 'basin': 900, 'mirror': 500, 'towels': 500})

"""Dream House garden room furniture.
Nodes the game moves: flowerbed flowers; birdbath bird; tree crown; birdhouse bird_out. Markers: bench sit_l, sit_r; birdhouse bird."""
import math
from _dream import ACC, FLAT, TURN, tb


def bench(m):
    for x in (-0.88, 0.88):
        m.torus(0.17, 0.045, (x, 0.62, 0.17), 'navy', seg=m.d(12, 8), rseg=5, rot=TURN)
        for z in (-0.27, 0.27):
            m.box(0.09, 0.5, 0.09, (x, 0.25, z), 'navy', bevel=0.025); m.sphere(0.07, (x, 0.05, z), 'navy', seg=6)
        m.box(0.08, 0.07, 0.66, (x, 0.44, 0), 'navy', bevel=0.02); m.box(0.08, 0.62, 0.08, (x, 0.76, -0.32), 'navy', bevel=0.025, rot=(-0.15, 0, 0))
    for z in (-0.2, 0, 0.2):
        m.box(1.98, 0.07, 0.17, (0, 0.51, z + 0.03), **ACC, bevel=0.025)
    for i, y in enumerate((0.72, 0.9, 1.07)):
        m.box(1.98, 0.14, 0.06, (0, y, -0.27 - i * 0.026), **ACC, bevel=0.022, rot=(-0.15, 0, 0))
    m.marker('sit_l', (-0.45, 0.55, 0.05)); m.marker('sit_r', (0.45, 0.55, 0.05))


def bloom(m, x, y, z, col, r=0.13):
    n = 5
    for i in range(n):
        a = math.tau * i / n
        m.sphere(r * 0.6, (x + math.cos(a) * r * 0.72, y + math.sin(a) * r * 0.72, z), **col, seg=m.d(5, 4), scale=(1, 1, 0.55))
    m.sphere(r * 0.45, (x, y, z + 0.035), 'orange', seg=6, scale=(1, 1, 0.8))


def flowerbed(m):
    m.box(1.8, 0.32, 0.8, (0, 0.17, 0), 'wood', 'plank', bevel=0.05)
    m.box(1.84, 0.08, 0.84, (0, 0.33, 0), 'oak', 'plank', bevel=0.03); m.box(1.6, 0.05, 0.62, (0, 0.37, 0), 'wood', 'matte', bevel=0.02)
    with m.node('flowers', (0, 0.38, 0)):
        for i, (x, z, h) in enumerate(((-0.62, 0.1, 0.72), (-0.36, -0.14, 0.86), (-0.12, 0.12, 0.7), (0.14, -0.12, 0.88), (0.38, 0.12, 0.72), (0.64, -0.08, 0.82))):
            m.cyl(0.02, 0.024, h - 0.38, (x, (h + 0.38) / 2, z), 'leaf', seg=5, bevel=0)
            m.sphere(0.07, (x + 0.06, 0.5, z), 'leaf', 'fabric', seg=6, scale=(1.3, 0.4, 0.8), rot=(0, 0, 0.5))
            bloom(m, x, h, z, ACC if i % 2 == 0 else dict(col='yellow', mat='toy'), 0.12)


def birdbath(m):
    n = m.d(16, 9)
    m.lathe([(0, 0), (0.32, 0), (0.33, 0.07), (0.2, 0.13), (0.11, 0.24), (0.1, 0.6), (0.17, 0.78), (0, 0.78)], (0, 0, 0), 'stone', 'matte', seg=n)
    m.lathe([(0.15, 0.74), (0.38, 0.86), (0.45, 0.97), (0.43, 1.02), (0.37, 0.98), (0.36, 0.93)], (0, 0, 0), 'stone', 'matte', seg=n, ends=(True, False))
    m.lathe([(0.37, 0.93), (0, 0.945)], (0, 0, 0), **ACC, seg=n, ends=(False, True))
    with m.node('bird', (0.26, 1.0, 0.24)):
        m.sphere(0.11, (0.26, 1.11, 0.24), 'red', seg=m.d(10, 6), scale=(0.95, 0.95, 1.1)); m.sphere(0.08, (0.26, 1.23, 0.29), 'red', seg=8)
        m.cone(0.028, 0.07, (0.26, 1.225, 0.385), 'yellow', seg=5, rot=FLAT); m.box(0.09, 0.03, 0.14, (0.26, 1.13, 0.1), 'red', bevel=0.01, rot=(0.5, 0, 0))
        m.sphere(0.07, (0.26, 1.09, 0.31), 'cream', 'fabric', seg=6, scale=(0.9, 0.9, 0.6))
        for x in (0.225, 0.295):
            m.sphere(0.014, (x, 1.255, 0.355), 'ink', seg=5)


def tree(m):
    m.lathe([(0, 0), (0.28, 0), (0.36, 0.34), (0.42, 0.35), (0.42, 0.46), (0.35, 0.47), (0.33, 0.41), (0, 0.41)], (0, 0, 0), 'brick', 'matte', seg=m.d(16, 9))
    m.cyl(0.075, 0.11, 0.95, (0, 0.86, 0), 'wood', 'plank', seg=8, bevel=0)
    with m.node('crown', (0, 1.25, 0)):
        for x, y, z, r in ((-0.2, 1.6, 0.02, 0.32), (0.2, 1.66, 0.04, 0.31), (0, 2.02, -0.02, 0.36), (0, 1.62, -0.18, 0.28)):
            m.sphere(r, (x, y, z), **ACC, seg=m.d(12, 7), scale=(1, 0.95, 1))
        for x, y, z in ((-0.28, 1.52, 0.3), (0.12, 1.78, 0.33), (0.36, 1.56, 0.26), (-0.14, 2.05, 0.31), (0.2, 2.16, 0.24)):
            m.sphere(0.07, (x, y, z), 'red', 'shiny', seg=7); m.cyl(0.01, 0.01, 0.06, (x, y + 0.08, z), 'wood', seg=4, bevel=0)


def birdhouse(m):
    m.prism([(-0.27, -0.32), (0.27, -0.32), (0.27, 0.16), (0, 0.42), (-0.27, 0.16)], 0.36, (0, 0, 0.19), **ACC, bevel=0.025)
    m.prism([(-0.42, 0.06), (-0.36, 0.01), (0, 0.38), (0.36, 0.01), (0.42, 0.06), (0, 0.5)], 0.5, (0, 0, 0.25), 'red', bevel=0.02)
    m.box(0.62, 0.05, 0.46, (0, -0.34, 0.23), 'oak', 'plank', bevel=0.015)
    m.cyl(0.13, 0.13, 0.03, (0, 0.03, 0.375), 'cream', seg=m.d(14, 8), rot=FLAT, bevel=0); m.cyl(0.1, 0.1, 0.03, (0, 0.03, 0.385), 'navy', 'matte', seg=m.d(14, 8), rot=FLAT, bevel=0)
    m.cyl(0.025, 0.025, 0.14, (0, -0.16, 0.43), 'wood', seg=6, rot=FLAT, bevel=0)
    with m.node('bird_out', (0, 0.02, 0.22)):
        m.sphere(0.08, (0, 0.02, 0.2), 'yellow', seg=8); m.cone(0.025, 0.05, (0, 0.02, 0.29), 'orange', seg=5, rot=FLAT)
        for x in (-0.035, 0.035):
            m.sphere(0.014, (x, 0.05, 0.268), 'ink', seg=5)
    m.marker('bird', (0, 0.03, 0.42))


if __name__ == '__main__':
    tb.run_many({'bench': bench, 'flowerbed': flowerbed, 'birdbath': birdbath, 'tree': tree, 'birdhouse': birdhouse},
                budget={'bench': 1200, 'flowerbed': 1400, 'birdbath': 900, 'tree': 1500, 'birdhouse': 600})

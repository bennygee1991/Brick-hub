"""Dream House bedroom furniture.
Nodes the game moves: bed duvet; wardrobe door_l, door_r; toybox lid; teddy head, arm_l, arm_r; lamp cord; plant leaves;
bookshelf book_glow. Markers: bed sit, lie; toybox pop; lamp light."""
import math
from _dream import SIDE, ACC, FLAT, TURN, cushion, feet, flower, heart, scallop, tb


def bed(m):
    feet(m, (-0.95, 0.95), (-1.32, 1.32), 0.12)
    m.box(2.1, 0.36, 2.78, (0, 0.36, 0), 'oak', 'plank', bevel=0.09)
    m.prism(scallop(2.2, 1.45, 5, 0.17, 3), 0.2, (0, 0.12, -1.38), **ACC, bevel=0.05)
    m.prism(heart(0.46, m.d(5, 3)), 0.06, (0, 1.08, -1.275), 'pink', 'toy', bevel=0.02)
    m.prism(scallop(2.2, 0.62, 5, 0.1, 3), 0.16, (0, 0.12, 1.4), **ACC, bevel=0.04)
    cushion(m, 2.0, 0.3, 2.62, (0, 0.64, 0), 'white', 'fabric')
    for x in (-0.5, 0.5):
        cushion(m, 0.82, 0.24, 0.52, (x, 0.87, -0.92), 'white', 'fabric', rot=(0.12, 0, 0))
    with m.node('duvet', (0, 0.72, 0.4)):
        # Quilted: rows of soft squares
        nx, nz = m.d((3, 3), (2, 2))
        for i in range(nx):
            for j in range(nz):
                w, d = 2.12 / nx, 1.8 / nz
                cushion(m, w + 0.03, 0.26, d + 0.03, (-1.06 + w * (i + 0.5), 0.78, -0.5 + d * (j + 0.5)), **ACC)
        cushion(m, 2.14, 0.3, 0.3, (0, 0.8, -0.58), 'cream', 'fabric')
    m.marker('sit', (0, 0.9, 0.5)); m.marker('lie', (0, 0.95, -0.5))


def wardrobe(m):
    feet(m, (-0.65, 0.65), (-0.27, 0.27), 0.1)
    # A box open at the front
    m.box(1.42, 2.2, 0.1, (0, 1.25, -0.3), **ACC)
    for x in (-0.75, 0.75):
        m.box(0.1, 2.24, 0.7, (x, 1.25, -0.03), **ACC, bevel=0.03)
    m.box(1.6, 0.12, 0.76, (0, 0.17, 0), **ACC); m.box(1.72, 0.14, 0.84, (0, 2.4, 0), **ACC, bevel=0.05)
    m.prism(scallop(1.2, 0.26, 3, 0.12), 0.14, (0, 2.44, 0.2), **ACC, bevel=0.03)
    m.sphere(0.07, (0, 2.55, 0.29), 'yellow', seg=8)
    with m.node('inside', (0, 1.2, -0.1)):
        m.box(1.38, 2.05, 0.03, (0, 1.27, -0.235), 'navy', 'matte', bevel=0.0)
        m.cyl(0.025, 0.025, 1.4, (0, 2.05, -0.05), 'silver', seg=6, rot=(0, 0, math.pi / 2), bevel=0)
        for x, c, w in ((-0.32, 'pink', 0.42), (0.3, 'mint', 0.44)):
            m.prism([(-w / 2, -0.95), (w / 2, -0.95), (0.12, -0.3), (0.2, -0.1), (0, 0), (-0.2, -0.1), (-0.12, -0.3)], 0.1, (x, 1.98, -0.05), c, 'fabric', bevel=0.03)
    for s, n in ((-1, 'door_l'), (1, 'door_r')):
        with m.node(n, (s * 0.72, 1.25, 0.33)):
            m.box(0.69, 2.02, 0.09, (s * 0.355, 1.28, 0.35), **ACC, bevel=0.03)
            for y, h in ((1.72, 0.9), (0.72, 0.72)):
                m.box(0.46, h, 0.04, (s * 0.355, y, 0.405), **ACC, bevel=0.015)
            m.sphere(0.065, (s * 0.09, 1.2, 0.43), 'yellow', seg=8)


def toybox(m):
    feet(m, (-0.48, 0.48), (-0.28, 0.28), 0.07)
    m.box(1.2, 0.1, 0.8, (0, 0.13, 0), **ACC)
    for z in (-0.36, 0.36):
        m.box(1.2, 0.56, 0.08, (0, 0.4, z), **ACC)
    for x in (-0.56, 0.56):
        m.box(0.08, 0.56, 0.66, (x, 0.4, 0), **ACC)
        m.torus(0.1, 0.025, (x * 1.09, 0.45, 0), 'yellow', seg=8, rseg=4, rot=TURN)
    m.prism(heart(0.32, 4), 0.05, (0, 0.44, 0.41), 'yellow', bevel=0.015)
    m.sphere(0.2, (-0.28, 0.66, 0), 'blue', seg=m.d(10, 7))
    m.box(0.3, 0.26, 0.26, (0.22, 0.62, 0.02), 'green', rot=(0, 0.4, 0.1))
    for x in (0.15, 0.29):
        m.cyl(0.05, 0.05, 0.06, (x, 0.77, 0.04 if x < 0.2 else -0.02), 'green', seg=8, bevel=0)
    with m.node('lid', (0, 0.7, -0.38)):
        m.box(1.26, 0.13, 0.84, (0, 1.05, -0.47), 'yellow', bevel=0.05, rot=(-1.35, 0, 0))
        for i in range(m.d(3, 0)):
            m.cyl(0.09, 0.09, 0.06, (-0.38 + 0.38 * i, 1.07, -0.57), **ACC, seg=8, rot=(-1.35, 0, 0), bevel=0)
    for x in (-0.36, 0.36):
        m.cyl(0.05, 0.05, 0.16, (x, 0.68, -0.4), 'orange', seg=m.d(8, 6), rot=SIDE, bevel=0)
    m.marker('pop', (0, 0.6, 0))


def teddy(m):
    s = m.d(12, 7)
    m.sphere(0.3, (0, 0.32, 0), **ACC, seg=s, scale=(1, 1.06, 0.9))
    m.sphere(0.19, (0, 0.33, 0.13), 'peach', 'fabric', seg=s, scale=(1, 1.1, 0.75))
    for x in (-0.2, 0.2):
        m.sphere(0.13, (x, 0.13, 0.2), **ACC, seg=8, scale=(0.95, 0.95, 1.25))
        m.sphere(0.085, (x, 0.14, 0.34), 'peach', 'fabric', seg=8, scale=(1, 1, 0.45))
    with m.node('head', (0, 0.58, 0)):
        m.sphere(0.26, (0, 0.78, 0), **ACC, seg=s, scale=(1.06, 0.98, 0.95))
        for x in (-0.2, 0.2):
            m.sphere(0.1, (x, 0.97, -0.01), **ACC, seg=8, scale=(1, 1, 0.7))
            m.sphere(0.06, (x, 0.97, 0.05), 'peach', 'fabric', seg=6, scale=(1, 1, 0.5))
            m.sphere(0.034, (x * 0.48, 0.83, 0.235), 'ink', 'shiny', seg=6)
        m.sphere(0.115, (0, 0.735, 0.2), 'peach', 'fabric', seg=8, scale=(1.1, 0.85, 0.8))
        m.sphere(0.038, (0, 0.775, 0.29), 'ink', 'shiny', seg=6, scale=(1.3, 0.9, 0.8))
    for x in (-0.09, 0.09):
        m.sphere(0.085, (x, 0.555, 0.25), 'red', 'fabric', seg=6, scale=(1.1, 0.75, 0.55), rot=(0, 0, 0.35 if x > 0 else -0.35))
    m.sphere(0.045, (0, 0.555, 0.27), 'red', 'fabric', seg=6)
    for sx, n in ((-1, 'arm_l'), (1, 'arm_r')):
        with m.node(n, (sx * 0.24, 0.5, 0.03)):
            m.sphere(0.1, (sx * 0.31, 0.38, 0.09), **ACC, seg=8, scale=(0.85, 1.6, 0.9), rot=(-0.3, 0, sx * 0.5))


def lamp(m):
    m.lathe([(0, 0), (0.27, 0), (0.29, 0.05), (0.24, 0.12), (0.07, 0.15), (0, 0.15)], (0, 0, 0), 'navy', seg=m.d(16, 9))
    m.cyl(0.035, 0.035, 1.5, (0, 0.88, 0), 'silver', 'toy', seg=8, bevel=0)
    m.sphere(0.055, (0, 0.95, 0), 'yellow', seg=8)
    m.sphere(0.13, (0, 1.66, 0), 'butter', 'glow', seg=8)
    m.lathe([(0.2, 2.08), (0.24, 2.09), (0.41, 1.62), (0.37, 1.61), (0.2, 2.06)], (0, 0, 0), **ACC, seg=m.d(20, 10), ends=(False, False))
    m.cyl(0.21, 0.21, 0.03, (0, 2.07, 0), **ACC, seg=m.d(16, 8), bevel=0)
    for i in range(m.d(10, 0)):
        a = math.tau * i / 10
        m.sphere(0.075, (math.cos(a) * 0.385, 1.62, math.sin(a) * 0.385), 'cream', 'fabric', seg=6, scale=(1, 0.7, 1))
    with m.node('cord', (0.2, 1.62, 0.12)):
        m.cyl(0.01, 0.01, 0.3, (0.2, 1.47, 0.12), 'cream', seg=5, bevel=0)
        m.sphere(0.04, (0.2, 1.31, 0.12), 'pink', seg=6)
    m.marker('light', (0, 1.66, 0))


def plant(m):
    m.lathe([(0, 0), (0.22, 0), (0.28, 0.34), (0.33, 0.35), (0.33, 0.46), (0.28, 0.47), (0.26, 0.42), (0, 0.42)], (0, 0, 0), 'brick', 'matte', seg=m.d(16, 9))
    with m.node('leaves', (0, 0.42, 0)):
        for i in range(6):
            a = math.tau * i / 6
            m.sphere(0.21, (math.cos(a) * 0.19, 0.68 + (i % 2) * 0.17, math.sin(a) * 0.19), **ACC, seg=m.d(9, 6), scale=(1, 0.95, 1))
        m.sphere(0.24, (0, 1.05, 0), **ACC, seg=m.d(10, 7))
        flower(m, (0.13, 0.97, 0.27), 'pink'); flower(m, (-0.18, 0.76, 0.35), 'pink')


def rug(m):
    for r, c, y in ((1.0, ACC, 0.03), (0.74, dict(col='white', mat='fabric'), 0.038), (0.45, ACC, 0.046)):
        m.lathe([(r, 0), (r - 0.02, y), (0, y)], (0, 0, 0), **c, seg=m.d(30, 16), scale=(1.22, 1, 0.88), ends=(False, True))
    for s in (-1, 1):
        for i in range(m.d(7, 0)):
            z = -0.42 + 0.14 * i
            m.sphere(0.055, (s * (1.22 * math.sqrt(max(0, 1 - (z / 0.88) ** 2)) + 0.03), 0.02, z), 'cream', 'fabric', seg=5, scale=(1.5, 0.4, 0.7))


def bookshelf(m):
    feet(m, (-0.68, 0.68), (-0.18, 0.18), 0.07)
    m.box(1.45, 2.04, 0.07, (0, 1.14, -0.225), **ACC)
    for x in (-0.76, 0.76):
        m.box(0.09, 2.08, 0.55, (x, 1.14, 0.0), **ACC)
    for y in (0.14, 0.8, 1.46, 2.17):
        m.box(1.62 if y > 2 else 1.46, 0.09, 0.6 if y > 2 else 0.52, (0, y, 0.0), **ACC)
    cols = ('red', 'blue', 'yellow', 'green', 'purple', 'pink')
    k = 0
    for row, y in enumerate((0.185, 0.845, 1.505)):
        x = -0.68
        for i in range(6):
            w, h = (0.15, 0.2, 0.17, 0.22, 0.16, 0.18)[(i + row) % 6], (0.46, 0.38, 0.5, 0.42, 0.52, 0.36)[(i * 2 + row) % 6]
            c, lean = cols[(k * 5 + row) % 6], -0.22 if i == 5 else 0
            k += 1
            if row == 1 and i == 2:
                with m.node('book_glow', (x + w / 2, y + 0.25, 0.05)):
                    m.box(w, 0.5, 0.38, (x + w / 2, y + 0.25, 0.05), 'yellow', bevel=0.03)
                    m.box(w + 0.01, 0.06, 0.385, (x + w / 2, y + 0.36, 0.05), 'orange', bevel=0.0)
            else:
                m.box(w, h, 0.36, (x + w / 2 + (0.07 if lean else 0), y + h / 2, 0.04), c, bevel=0.03, rot=(0, 0, lean))
            x += w + 0.018
    m.lathe([(0, 2.22), (0.1, 2.22), (0.13, 2.36), (0, 2.36)], (0.45, 0, 0.05), 'pink', seg=8)
    for x, y in ((0.38, 2.42), (0.52, 2.42), (0.45, 2.5)):
        m.sphere(0.085, (x, y, 0.05), 'green', 'fabric', seg=6)


if __name__ == '__main__':
    tb.run_many({'bed': bed, 'wardrobe': wardrobe, 'toybox': toybox, 'teddy': teddy, 'lamp': lamp, 'plant': plant, 'rug': rug, 'bookshelf': bookshelf},
                budget={'bed': 2800, 'wardrobe': 1600, 'toybox': 1200, 'teddy': 1400, 'lamp': 800, 'plant': 1200, 'rug': 600, 'bookshelf': 2000})

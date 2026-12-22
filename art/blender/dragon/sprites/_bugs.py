"""K1 to K15: the creatures of each world. The game has five ways to be a bug (it walks, hops, flies, blows
bubbles, or is too prickly to land on) and each world has its own toy for each. Built looking at us, then
turned to the right. All round, all smiling, nothing sharp."""
import math
import os
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, eyes, mix, smile, tube  # noqa: E402

SIDE = 0.75


def face(m, y, z, r=0.105, gap=0.13, cheeks=True, col='ink'):
    eyes(m, gap, y, z, r=r, splay=0.3, name='eyes')
    smile(m, 0, y - 0.135, z + 0.045, 0.065, 0.035, 0.012, col, 0.01)
    if cheeks:
        for s in (-1, 1):
            m.sphere(0.042, (s * (gap + 0.09), y - 0.1, z - 0.015), 'pink', 'matte', seg=10, scale=(1.1, 0.75, 0.5), rot=(0, 0.5 * s, 0))


def feet(m, col, x=0.17, r=0.1, z=0.06):
    for n, s in (('l', 1), ('r', -1)):
        with m.node(f'foot_{n}', (x * s, 0.12, z)):
            m.sphere(r, (x * s, r * 0.55, z + 0.03), col, 'toy', seg=14, scale=(1, 0.62, 1.3))


# ---- walkers

def ladybob(shell, spot, glow=False):
    def build(m):
        feet(m, 'ink', 0.2, 0.09)
        for s in (-1, 1):
            m.sphere(0.075, (0.24 * s, 0.06, -0.16), 'ink', 'toy', seg=12, scale=(1, 0.65, 1.2))
        with m.node('body', (0, 0.1, 0)):
            m.sphere(0.4, (0, 0.4, -0.06), shell, 'shiny', seg=30, scale=(1.05, 0.9, 1.0))
            tube(m, [(0, 0.4 + 0.365 * math.sin(a), -0.06 - 0.405 * math.cos(a)) for a in [0.2 + 1.9 * k / 12 for k in range(13)]], 0.014, 'ink', 'matte', seg=6)
            for a, b, r in ((0.75, 0.75, 0.09), (-0.75, 0.75, 0.09), (1.75, 0.35, 0.1), (-1.75, 0.35, 0.1), (2.4, 0.85, 0.075), (-2.4, 0.85, 0.075), (1.35, 1.05, 0.06), (-1.35, 1.05, 0.06)):
                d = (math.cos(b) * math.sin(a), math.sin(b), math.cos(b) * math.cos(a))
                m.sphere(r, (0.42 * d[0] * 0.98, 0.4 + 0.36 * d[1] * 0.98, -0.06 + 0.4 * d[2] * 0.98), spot, 'glow' if glow else 'toy', seg=14, scale=(1, 1, 0.35), rot=(-b, a, 0))
            m.sphere(0.26, (0, 0.36, 0.24), 'ink', 'shiny', seg=24, scale=(1.05, 0.95, 0.85))
            face(m, 0.4, 0.4, 0.1, 0.11, col='white')
            for s in (-1, 1):
                tube(m, [(0.09 * s, 0.57, 0.3), (0.14 * s, 0.7, 0.36), (0.22 * s, 0.76, 0.4)], 0.018, 'ink', 'toy', seg=8)
                m.sphere(0.045, (0.22 * s, 0.77, 0.4), spot, 'glow' if glow else 'shiny', seg=12)
    return build


def scuttler(m):
    for s in (-1, 1):
        for k in range(3):
            with m.node(f'foot_{"l" if (s > 0) == (k % 2 == 0) else "r"}{k}{s}', (0.3 * s, 0.25, 0.12 - 0.14 * k)):
                tube(m, [(0.3 * s, 0.25, 0.12 - 0.14 * k), (0.44 * s, 0.2, 0.14 - 0.14 * k), (0.47 * s, 0.04, 0.16 - 0.14 * k)], 0.038, 'orange', 'toy', seg=8)
    with m.node('body', (0, 0.2, 0)):
        m.sphere(0.38, (0, 0.36, 0), 'orange', 'toy', seg=28, scale=(1.1, 0.78, 0.85))
        m.sphere(0.33, (0, 0.29, 0.09), 'peach', 'toy', seg=24, scale=(1.05, 0.68, 0.82))
        for s in (-1, 1):
            tube(m, [(0.36 * s, 0.38, 0.16), (0.5 * s, 0.44, 0.24)], 0.045, 'orange', 'toy', seg=8)
            m.sphere(0.13, (0.53 * s, 0.54, 0.26), 'peach', 'toy', seg=16, scale=(1, 1.05, 0.75))
            for t in (-1, 1):
                m.sphere(0.065, (0.53 * s + 0.065 * t, 0.66, 0.26), 'peach', 'toy', seg=12, scale=(0.75, 1.3, 0.75))
            tube(m, [(0.12 * s, 0.6, 0.16), (0.13 * s, 0.72, 0.18)], 0.028, 'orange', 'toy', seg=8)
        eyes(m, 0.13, 0.78, 0.16, r=0.095, splay=0.15, name='eyes')
        smile(m, 0, 0.36, 0.345, 0.08, 0.04, 0.013, 'brick_dark', 0.012)
        m.lathe([(0.17, 0.86), (0.12, 1.04), (0.02, 1.045)], (0, 0, 0.02), 'teal', 'toy', seg=22, sharp=60)
        m.torus(0.17, 0.028, (0, 0.87, 0.02), 'mint', 'toy', seg=22, rseg=8, rot=(math.pi / 2, 0, 0))


def penguin(m):
    feet(m, 'orange', 0.15, 0.11, 0.1)
    with m.node('body', (0, 0.1, 0)):
        m.sphere(0.36, (0, 0.44, 0), 'navy', 'toy', seg=28, scale=(1, 1.15, 0.9))
        m.sphere(0.3, (0, 0.4, 0.1), 'white', 'toy', seg=24, scale=(0.92, 1.05, 0.82))
        for n, s in (('l', 1), ('r', -1)):
            with m.node(f'wing_{n}', (0.32 * s, 0.6, 0)):
                m.sphere(0.13, (0.38 * s, 0.44, 0.02), 'navy', 'toy', seg=16, scale=(0.45, 1.5, 0.9), rot=(0, 0, 0.3 * s))
        eyes(m, 0.11, 0.62, 0.27, r=0.085, splay=0.3, name='eyes')
        m.cone(0.065, 0.14, (0, 0.51, 0.37), 'orange', 'toy', seg=16, rot=(math.pi / 2, 0, 0))
        for s in (-1, 1):
            m.sphere(0.042, (0.19 * s, 0.51, 0.27), 'pink', 'matte', seg=10, scale=(1.1, 0.75, 0.5))
        m.sphere(0.29, (0, 0.8, -0.01), 'red', 'fabric', seg=22, scale=(1.02, 0.62, 0.95))
        m.torus(0.28, 0.05, (0, 0.77, 0.0), 'white', 'fabric', seg=24, rseg=8, rot=(math.pi / 2 - 0.1, 0, 0))
        m.sphere(0.085, (0, 1.0, 0), 'white', 'matte', seg=14)


def cloudlet(m):
    feet(m, 'lilac', 0.16, 0.1)
    with m.node('body', (0, 0.15, 0)):
        for x, y, r in ((0, 0.45, 0.31), (-0.28, 0.36, 0.22), (0.28, 0.36, 0.22), (-0.15, 0.6, 0.2), (0.17, 0.59, 0.19)):
            m.sphere(r, (x, y, 0), 'white', 'matte', seg=22, scale=(1, 1, 0.9))
        face(m, 0.5, 0.265, 0.095, 0.12)
        m.cyl(0.18, 0.18, 0.03, (0.05, 0.78, 0), 'plum', 'fabric', seg=22, bevel=0.01, rot=(0, 0, -0.15))
        m.cyl(0.12, 0.115, 0.17, (0.065, 0.87, 0), 'plum', 'fabric', seg=22, bevel=0.015, rot=(0, 0, -0.15))
        m.cyl(0.121, 0.121, 0.04, (0.055, 0.815, 0), 'lilac', 'fabric', seg=22, rot=(0, 0, -0.15))


# ---- hoppers

def toad(body, belly, spot, scarf=False):
    def build(m):
        for n, s in (('l', 1), ('r', -1)):
            with m.node(f'foot_{n}', (0.27 * s, 0.2, 0)):
                m.sphere(0.17, (0.29 * s, 0.17, -0.04), body, 'toy', seg=18, scale=(0.75, 1, 1.15))
                m.torus(0.1, 0.022, (0.37 * s, 0.18, -0.02), spot, 'toy', seg=18, rseg=8, rot=(0, math.pi / 2, 0))
                m.sphere(0.1, (0.31 * s, 0.045, 0.15), body, 'toy', seg=14, scale=(1.1, 0.45, 1.5))
        with m.node('body', (0, 0.1, 0)):
            m.sphere(0.37, (0, 0.37, 0), body, 'toy', seg=28, scale=(1.08, 0.88, 0.95))
            m.sphere(0.3, (0, 0.29, 0.11), belly, 'toy', seg=24, scale=(1.02, 0.82, 0.86))
            for x, y, z, r in ((-0.24, 0.58, -0.1, 0.06), (0.05, 0.68, -0.12, 0.07), (0.26, 0.55, -0.12, 0.06), (0.33, 0.42, 0.05, 0.045), (-0.34, 0.4, 0.05, 0.045)):
                m.sphere(r, (x, y, z), spot, 'toy', seg=12, scale=(1, 0.8, 1))
            for s in (-1, 1):
                m.sphere(0.13, (0.16 * s, 0.67, 0.12), body, 'toy', seg=16)
                m.sphere(0.045, (0.25 * s, 0.43, 0.29), 'pink', 'matte', seg=10, scale=(1.1, 0.75, 0.5), rot=(0, 0.6 * s, 0))
            eyes(m, 0.16, 0.7, 0.2, r=0.105, splay=0.2, name='eyes')
            smile(m, 0, 0.42, 0.335, 0.15, 0.05, 0.014, 'ink', 0.04)
            if scarf:
                m.torus(0.3, 0.055, (0, 0.3, 0.04), 'red', 'fabric', seg=26, rseg=8, rot=(math.pi / 2, 0, 0))
                m.box(0.09, 0.2, 0.05, (0.13, 0.2, 0.35), 'red', 'fabric', bevel=0.02)
    return build


def froggler(m):
    toad('teal', 'yellow', 'mint')(m)
    with m.node('collar', (0, 0.3, 0)):
        for s in (-1, 1):
            m.prism([(0.02 * s, 0.24), (0.27 * s, 0.33), (0.22 * s, 0.13)][::s], 0.05, (0, 0, 0.35), 'white', 'fabric', bevel=0.012, rot=(0, 0.25 * s, 0))
            tube(m, [(0.05 * s, 0.205, 0.385), (0.2 * s, 0.17, 0.345)], 0.011, 'blue', 'matte', seg=6)
        m.sphere(0.035, (0, 0.22, 0.39), 'blue', 'fabric', seg=10)


def mushbop(m):
    feet(m, 'cream', 0.13, 0.09)
    with m.node('body', (0, 0.1, 0)):
        m.lathe([(0.02, 0.06), (0.22, 0.08), (0.25, 0.25), (0.22, 0.5)], (0, 0, 0), 'cream', 'matte', seg=26, sharp=80)
        face(m, 0.35, 0.185, 0.09, 0.1)
        m.lathe([(0.2, 0.48), (0.42, 0.46), (0.46, 0.54), (0.38, 0.73), (0.2, 0.86), (0.02, 0.89)], (0, 0, 0), 'lilac', 'toy', seg=32, sharp=80)
        for a, y, r in ((0.2, 0.66, 0.085), (1.2, 0.62, 0.075), (-0.9, 0.63, 0.08), (2.4, 0.65, 0.08), (-2.2, 0.66, 0.08), (0.5, 0.82, 0.055), (-0.6, 0.81, 0.05)):
            rr = 0.455 * math.sqrt(max(0.05, 1 - ((y - 0.52) / 0.38) ** 2))
            m.sphere(r, (rr * math.sin(a), y, rr * math.cos(a)), 'butter', 'glow', seg=14, scale=(1, 0.9, 0.45), rot=(-(y - 0.52) * 2.2, a, 0))


# ---- fliers (their middle is 0.45 up)

def wings(m, col, size, y=0.62, z=-0.08, mat='shiny', spot=None):
    for n, s in (('l', 1), ('r', -1)):
        with m.node(f'wing_{n}', (0.17 * s, y, z)):
            m.sphere(size, (0.17 * s + 0.75 * size * s, y + 0.55 * size, z), col, mat, seg=18, scale=(1, 0.72, 0.14), rot=(0, 0, 0.6 * s))
            if spot:
                m.sphere(size * 0.36, (0.17 * s + 0.95 * size * s, y + 0.68 * size, z + 0.1 * size), spot, 'glow', seg=12, scale=(1, 1, 0.3))


def bumblebun(stripe, goggles=False):
    def build(m):
        wings(m, 'white', 0.19)
        with m.node('body', (0, 0.45, 0)):
            m.sphere(0.32, (0, 0.43, 0), 'yellow', 'fabric', seg=28, scale=(1, 0.95, 1.08))
            for z, r in ((-0.05, 0.322), (-0.2, 0.27)):
                m.torus(r - 0.03, 0.045, (0, 0.43, z), stripe, 'fabric', seg=28, rseg=8)
            m.sphere(0.09, (0, 0.44, -0.37), 'white', 'matte', seg=14)
            for n, s in (('l', 1), ('r', -1)):
                with m.node(f'ear_{n}', (0.1 * s, 0.7, 0.04)):
                    m.sphere(0.085, (0.13 * s, 0.84, 0.0), 'yellow', 'fabric', seg=16, scale=(0.75, 2.0, 0.6), rot=(0, 0, -0.28 * s))
                    m.sphere(0.055, (0.133 * s, 0.84, 0.035), 'pink', 'matte', seg=12, scale=(0.75, 2.1, 0.5), rot=(0, 0, -0.28 * s))
            face(m, 0.47, 0.285, 0.09, 0.115)
            if goggles:
                for s in (-1, 1):
                    m.torus(0.105, 0.022, (0.115 * s, 0.47, 0.345), 'teal', 'shiny', seg=22, rseg=8, rot=(0, 0.3 * s, 0))
                tube(m, [(-0.02, 0.49, 0.37), (0.02, 0.49, 0.37)], 0.016, 'teal', 'shiny', seg=6)
    return build


def snowpuff(m):
    wings(m, 'glass', 0.15, 0.5)
    with m.node('body', (0, 0.45, 0)):
        for x, y, r in ((0, 0.43, 0.29), (-0.25, 0.37, 0.19), (0.25, 0.37, 0.19), (-0.13, 0.59, 0.18), (0.15, 0.58, 0.17), (0, 0.24, 0.17)):
            m.sphere(r, (x, y, 0), 'white', 'matte', seg=22)
        face(m, 0.46, 0.25, 0.092, 0.115, False)
        for s in (-1, 1):
            m.sphere(0.055, (0.21 * s, 0.36, 0.22), 'sky', 'matte', seg=12, scale=(1.1, 0.75, 0.5))


def parrotop(m):
    wings(m, 'yellow', 0.2, 0.52)
    for n, s in (('l2', 1), ('r2', -1)):
        with m.node(f'wing_{n[0]}2', (0.17 * s, 0.46, -0.1)):
            m.sphere(0.15, (0.32 * s, 0.5, -0.11), 'blue', 'shiny', seg=16, scale=(1.1, 0.65, 0.16), rot=(0, 0, 0.25 * s))
    with m.node('body', (0, 0.45, 0)):
        m.lathe([(0.02, 0.1), (0.13, 0.2), (0.3, 0.4), (0.31, 0.52), (0.22, 0.71), (0.02, 0.79)], (0, 0, 0), 'red', 'toy', seg=30, sharp=90)
        m.sphere(0.07, (0, 0.08, 0), 'yellow', 'shiny', seg=14)
        m.torus(0.285, 0.025, (0, 0.42, 0), 'yellow', 'toy', seg=28, rseg=8, rot=(math.pi / 2, 0, 0))
        eyes(m, 0.11, 0.58, 0.24, r=0.085, splay=0.3, name='eyes')
        m.sphere(0.085, (0, 0.49, 0.33), 'orange', 'toy', seg=16, scale=(0.85, 0.95, 1.1), rot=(0.4, 0, 0))
        for k in (-1, 0, 1):
            m.sphere(0.05, (0.05 * k, 0.84 - 0.02 * abs(k), -0.02), ('green', 'yellow', 'blue')[k + 1], 'toy', seg=12, scale=(0.7, 1.7, 0.7), rot=(0, 0, -0.4 * k))
        for k in (-1, 0, 1):
            m.sphere(0.07, (0.06 * k, 0.36, -0.36), ('blue', 'green', 'yellow')[k + 1], 'toy', seg=12, scale=(0.6, 0.5, 1.8), rot=(0.4, 0.2 * k, 0))


def glowmoth(m):
    wings(m, 'lilac', 0.24, 0.5, spot='butter')
    with m.node('body', (0, 0.45, 0)):
        m.sphere(0.27, (0, 0.42, 0), 'mint', 'fabric', seg=26, scale=(1, 1.05, 1))
        m.torus(0.2, 0.075, (0, 0.33, 0.02), 'cream', 'matte', seg=24, rseg=10, rot=(math.pi / 2, 0, 0))
        face(m, 0.5, 0.225, 0.092, 0.11)
        for s in (-1, 1):
            tube(m, [(0.07 * s, 0.66, 0.08), (0.13 * s, 0.8, 0.12), (0.24 * s, 0.88, 0.14)], 0.016, 'lilac', 'toy', seg=6)
            for k in range(3):
                m.sphere(0.035, ((0.12 + 0.055 * k) * s, 0.78 + 0.045 * k, 0.12), 'butter', 'glow', seg=8, scale=(1, 1.4, 0.6))


def kitefish(m):
    with m.node('body', (0, 0.45, 0)):
        pts = [(0.4 * math.cos(a) * (0.75 + 0.25 * abs(math.cos(2 * a)) ** 0.8), 0.45 + 0.37 * math.sin(a) * (0.75 + 0.25 * abs(math.cos(2 * a)) ** 0.8)) for a in [TAU * k / 40 for k in range(40)]]
        m.prism([(-(z), y) for z, y in pts], 0.17, (0, 0, 0), 'yellow', 'fabric', bevel=0.07, rot=(0, math.pi / 2, 0))
        for s in (-1, 1):
            tube(m, [(0.095 * s, 0.45, -0.33), (0.1 * s, 0.45, 0.02)], 0.013, 'orange', 'toy', seg=6)
            tube(m, [(0.1 * s, 0.17, -0.02), (0.105 * s, 0.45, 0.02), (0.1 * s, 0.73, -0.02)], 0.013, 'orange', 'toy', seg=6)
            m.sphere(0.09, (0.1 * s, 0.53, 0.17), 'white', 'shiny', seg=16, scale=(0.5, 1.15, 1))
            m.sphere(0.055, (0.135 * s, 0.525, 0.19), 'ink', 'shiny', seg=14, scale=(0.5, 1.15, 1))
            m.sphere(0.02, (0.16 * s, 0.555, 0.175), 'white', 'shiny', seg=8)
            m.sphere(0.045, (0.1 * s, 0.4, 0.2), 'pink', 'matte', seg=10, scale=(0.4, 0.8, 1.1))
            tube(m, [(0.09 * s, 0.4, 0.29), (0.07 * s, 0.37, 0.33), (0.02 * s, 0.38, 0.375)], 0.012, 'brick_dark', 'matte', seg=6)
    prev = []
    for k in range(3):
        z = -0.38 - 0.17 * k
        ctx = m.node(f'tail{k}', (0, 0.45, z)); ctx.__enter__(); prev.append(ctx)
        tube(m, [(0, 0.45, z), (0, 0.45, z - 0.17)], 0.028, 'sky', 'fabric', seg=8)
        for s in (-1, 1):
            m.sphere(0.07, (0, 0.45 + 0.07 * s, z - 0.12), ('pink', 'red', 'teal')[k], 'fabric', seg=12, scale=(0.5, 1.2, 0.85), rot=(0.5 * s, 0, 0))
    for ctx in reversed(prev):
        ctx.__exit__()


# ---- bubble blowers

def bud(petal, stem='leaf', tip=None, glow=False):
    def build(m):
        m.sphere(0.3, (0, 0.04, 0), 'wood', 'matte', seg=22, scale=(1.15, 0.45, 0.9))
        for s in (-1, 1):
            m.sphere(0.15, (0.22 * s, 0.22, 0.05), stem, 'toy', seg=16, scale=(1.35, 0.4, 0.6), rot=(0, 0, 0.5 * s))
        with m.node('body', (0, 0.1, 0)):
            tube(m, [(0, 0.1, 0), (0.03, 0.3, 0), (0, 0.5, 0)], 0.065, stem, 'toy', seg=12)
            m.sphere(0.27, (0, 0.72, 0.02), mix(petal, 'white', 0.5), 'toy', seg=24, scale=(1, 0.98, 0.9))
            for k in range(6):
                a = TAU * (k + 0.5) / 6
                back = math.cos(a) < 0
                with m.node(f'pet{k}', (0.16 * math.sin(a), 0.52, 0.16 * math.cos(a))):
                    h = 0.72 if back else 0.47
                    m.sphere(0.2, (0.27 * math.sin(a), h + 0.02, 0.27 * math.cos(a)), petal, 'glow' if glow and back and k % 2 else 'toy', seg=18, scale=(0.95, 1.35 if back else 0.55, 0.34), rot=(-0.25, a, 0))
                    if tip:
                        m.sphere(0.075, (0.3 * math.sin(a), h + (0.24 if back else 0.07), 0.3 * math.cos(a)), tip, 'toy', seg=10, scale=(1.1, 0.9, 0.5), rot=(-0.25, a, 0))
            face(m, 0.76, 0.225, 0.092, 0.105)
            with m.node('ooh', (0, 0.62, 0.3)):
                m.sphere(0.055, (0, 0.625, 0.28), 'brick_dark', 'matte', seg=14, scale=(1, 1, 0.4))
        m.spare('ooh')
    return build


def cactoot(pot, tip):
    def build(m):
        m.lathe([(0.02, 0), (0.22, 0.0), (0.3, 0.26), (0.02, 0.26)], (0, 0, 0), pot, 'toy', seg=26, sharp=50)
        m.torus(0.3, 0.045, (0, 0.27, 0), pot, 'toy', seg=26, rseg=8, rot=(math.pi / 2, 0, 0))
        with m.node('body', (0, 0.27, 0)):
            m.sphere(0.31, (0, 0.57, 0), 'green', 'toy', seg=28, scale=(1, 1.08, 0.95))
            for a in range(8):
                for y, r in ((0.42, 0.3), (0.6, 0.315), (0.77, 0.235)):
                    b = TAU * (a + 0.5 * (y == 0.6)) / 8
                    if abs(math.sin(b)) < 0.55 and math.cos(b) > 0 and y < 0.75:
                        continue
                    m.sphere(0.034, (r * math.sin(b), y, r * 0.95 * math.cos(b)), tip, 'toy', seg=8)
            for s in (-1, 1):
                m.sphere(0.1, (0.36 * s, 0.6, 0), 'green', 'toy', seg=16, scale=(0.85, 1.35, 0.85), rot=(0, 0, -0.25 * s))
            face(m, 0.6, 0.265, 0.092, 0.11)
            with m.node('ooh', (0, 0.46, 0.3)):
                m.sphere(0.05, (0, 0.465, 0.3), 'brick_dark', 'matte', seg=14, scale=(1, 1, 0.4))
            with m.node('horn', (0, 0.88, 0)):
                m.lathe([(0.05, 0), (0.06, 0.08), (0.19, 0.22), (0.2, 0.24)], (0, 0.87, 0.02), 'pink', 'toy', seg=24, sharp=80, rot=(0.5, 0, 0), ends=(True, False))
                m.sphere(0.07, (0, 1.0, 0.1), 'yellow', 'toy', seg=12)
        m.spare('ooh')
    return build


# ---- the boingy one

def koosh(body, nub, glow=False):
    def build(m):
        feet(m, mix(body, 'ink', 0.35), 0.15, 0.085, 0.08)
        with m.node('body', (0, 0.42, 0)):
            m.sphere(0.3, (0, 0.43, 0), body, 'toy', seg=28)
            for n in range(4):
                with m.node(f'nubs{n}', (0, 0.43, 0)):
                    for j in range(n, 44, 4):
                        y = 1 - 2 * (j + 0.5) / 44
                        a, r = j * 2.39996, math.sqrt(1 - y * y)
                        d = (r * math.cos(a), y, r * math.sin(a))
                        if d[2] > 0.72 and -0.55 < d[1] < 0.55:
                            continue
                        tube(m, [(0.27 * d[0], 0.43 + 0.27 * d[1], 0.27 * d[2]), (0.4 * d[0], 0.43 + 0.4 * d[1], 0.4 * d[2])], 0.032, nub, 'glow' if glow else 'toy', seg=8)
                        m.sphere(0.05, (0.41 * d[0], 0.43 + 0.41 * d[1], 0.41 * d[2]), nub, 'glow' if glow else 'toy', seg=10)
            face(m, 0.48, 0.26, 0.105, 0.115)
    return build


CAST = {
    'meadow': (ladybob('red', 'yellow'), toad('green', 'cream', 'leaf'), bumblebun('oak'), bud('pink'), koosh('lilac', 'cream')),
    'sands': (scuttler, toad('sand', 'cream', 'orange'), bumblebun('orange', True), cactoot('terracotta', 'cream'), koosh('lilac', 'cream')),
    'frost': (penguin, toad('white', 'glass', 'sky', True), snowpuff, cactoot('sky', 'white'), koosh('sky', 'white')),
    'jungle': (ladybob('green', 'yellow'), froggler, parrotop, bud('yellow', tip='orange'), koosh('lilac', 'cream')),
    'caves': (ladybob('lilac', 'mint', True), mushbop, glowmoth, bud('lilac', tip='mint', glow=True), koosh('mint', 'butter', True)),
    'sky': (cloudlet, toad('pink', 'cream', 'lilac'), kitefish, bud('cream', tip='pink'), koosh('pink', 'white')),
    'castle': (ladybob('orange', 'yellow'), toad('green', 'cream', 'leaf'), bumblebun('oak'), bud('pink'), koosh('lilac', 'cream')),
}


# ---------------------------------------------------------------- how they move

def from_side(fn):
    def go(m, i, n):
        sr.turn(m, 'all', (0, SIDE, 0)); fn(m, i, n)
    return go


def squash(m, k):
    sr.scale(m, 'all', (1 + k * 0.5, 1 - k, 1 + k * 0.5))


def walk(m, i, n):
    a = TAU * i / n
    for p in m.part:
        if p.startswith('foot_'):
            s = 1 if p[5] == 'l' else -1
            sr.turn(m, p, (-0.55 * s * math.sin(a), 0, 0)); sr.move(m, p, (0, 0.06 * max(0, s * math.cos(a)), 0.05 * s * math.sin(a)))
    sr.turn(m, 'body', (0, 0, 0.07 * math.sin(a))); sr.move(m, 'body', (0, 0.025 * abs(math.cos(a)), 0))
    for k in range(4):
        if f'nubs{k}' in m.part:
            sr.scale(m, f'nubs{k}', 1 + 0.07 * math.sin(a * 2 + k * TAU / 4))
    for p, s in (('wing_l', 1), ('wing_r', -1)):
        if p in m.part:
            sr.turn(m, p, (0, 0, 0.3 * s + 0.15 * math.sin(a)))


def rest(m, i, n):
    squash(m, (0.0, 0.05, 0.16)[i])


def hop(m, i, n):
    squash(m, (-0.14, -0.1, -0.03, -0.08)[i])
    for p in ('foot_l', 'foot_r'):
        sr.turn(m, p, ((0.9, 0.5, -0.1, -0.4)[i], 0, 0)); sr.move(m, p, (0, -0.04, -0.05))


def fly(m, i, n):
    a = TAU * i / n
    for p in m.part:
        if p.startswith('wing_'):
            sr.turn(m, p, (0, 0, (0.5, -0.1, -0.6, -0.1)[i % 4] * (1 if p[5] == 'l' else -1)))
        if p.startswith('ear_'):
            sr.turn(m, p, (-0.25 - 0.15 * math.sin(a), 0, 0))
        if p.startswith('tail'):
            sr.turn(m, p, (0.45 * math.sin(a - int(p[4]) * 1.2), 0, 0))
    sr.turn(m, 'body', (0.08 * math.sin(a), 0, 0.05 * math.sin(a)))


def sway(m, i, n):
    a = TAU * i / n
    sr.turn(m, 'body', (0, 0, 0.07 * math.sin(a))); sr.show(m, 'ooh', False)


def blow(m, i, n):
    k = (0.4, 1, 0.8, 0.2)[i]
    sr.show(m, 'ooh', i < 3); sr.scale(m, 'all', (1 + 0.07 * k, 1 - 0.05 * k, 1 + 0.07 * k)); sr.turn(m, 'body', (0.12 * k, 0, 0))
    for j in range(6):
        if f'pet{j}' in m.part:
            a = TAU * (j + 0.5) / 6
            sr.turn(m, f'pet{j}', (0.4 * k * math.cos(a), 0, -0.4 * k * math.sin(a)))
    if 'horn' in m.part:
        sr.scale(m, 'horn', 1 + 0.3 * k)


P = sr.pose
FILMS = (('walker', {'go': P(8, from_side(walk), 10)}), ('hopper', {'rest': P(3, from_side(rest), 6), 'hop': P(4, from_side(hop), 8, False)}), ('flyer', {'go': P(4, from_side(fly), 12)}),
         ('bubbler', {'rest': P(4, from_side(sway), 4), 'blow': P(4, from_side(blow), 8, False)}), ('prickly', {'go': P(8, from_side(walk), 9)}))


def pictures(world):
    sr.group(f'bugs-{world}', light={'caves': 'underground', 'castle': 'cosy'}.get(world, 'daytime'))
    for (kind, films), build in zip(FILMS, CAST[world]):
        m = sr.model(f'bug_{kind}', build)
        sr.setup_sprite_scene(214, 1.67, 1.7, angle='side', origin=(0.55, 0.11))
        sr.render_actions(m, films)
    sr.finish()

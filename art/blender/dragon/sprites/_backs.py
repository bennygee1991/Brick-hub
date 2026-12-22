"""BG1 to BG8: the view behind each world, as three strips that slide by at their own speed.

A strip is 15 units wide and joins up with itself: whatever crosses the right edge is built again on the
left. No ink lines, and the colours are mixed towards the sky, so Wren is always the clearest thing."""
import math
import os
import random
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, mix, tube  # noqa: E402

WIDE, PX, HIGH = 15.0, 2032, 672
TALL = WIDE * HIGH / PX           # 4.96 units
HAZE = {'far': 0.55, 'mid': 0.33, 'near': 0.14}
LIGHT = {'caves': 'underground', 'castle': 'cosy', 'peak': 'golden'}
SKY = {'meadow': 'cream', 'sands': 'butter', 'frost': 'white', 'jungle': 'cream', 'caves': 'plum', 'sky': 'paper', 'castle': 'lilac', 'peak': 'lilac'}


class Strip:
    """Places things along a strip, twice when they cross its edge."""
    def __init__(self, m, world, layer):
        self.m, self.sky, self.h = m, SKY[world], HAZE[layer]
        self.rnd = random.Random(world + layer)

    def c(self, col):
        return mix(col, self.sky, self.h)

    def put(self, x, reach, build):
        """build(x): the thing with its middle at x. reach: how far it goes to each side."""
        x = (x + WIDE / 2) % WIDE - WIDE / 2
        for dx in (-WIDE, 0, WIDE):
            if x + dx + reach > -WIDE / 2 and x + dx - reach < WIDE / 2:
                build(x + dx)

    def row(self, n, reach, build, jitter=0.25, start=0.0):
        gap = WIDE / n
        for k in range(n):
            x = start + k * gap + self.rnd.uniform(-jitter, jitter) * gap
            self.put(x, reach, lambda at, k=k: build(at, k))

    def hills(self, n, h, bump, col, z=0, flat=0.35):
        """Rolling ground, solid to the bottom."""
        c = self.c(col)
        self.m.box(WIDE + 2, h * 2, 0.3, (0, 0, z - 0.4), c, 'matte', bevel=0)
        hs = [self.rnd.uniform(0.7, 1.1) for _ in range(n)]
        self.row(n, WIDE / n, lambda x, k: self.m.sphere(WIDE / n * 0.86, (x, h, z), c, 'matte', seg=36, scale=(1, bump * hs[k] / (WIDE / n * 0.86), flat)), 0.12)


def ball_tree(s, x, y, k, crown='leaf', trunk='wood', size=1.0):
    m = s.m
    m.cyl(0.09 * size, 0.11 * size, 0.9 * size, (x, y + 0.45 * size, 0.6), s.c(trunk), 'toy', seg=14)
    for dx, dy, r in ((0, 1.25, 0.52), (-0.35, 1.0, 0.36), (0.36, 1.02, 0.34)):
        m.sphere(r * size, (x + dx * size, y + dy * size, 0.6), s.c(crown if (k + (dx > 0)) % 3 else 'green'), 'matte', seg=22)


def pine(s, x, y, size, col, snow=True):
    m = s.m
    m.cyl(0.08 * size, 0.09 * size, 0.3 * size, (x, y + 0.12 * size, 0.5), s.c('wood'), 'toy', seg=12)
    for k in range(3):
        r, yy = (0.52 - 0.13 * k) * size, y + (0.5 + 0.42 * k) * size
        m.lathe([(r, 0), (r * 0.92, 0.09 * size), (0.03, 0.62 * size)], (x, yy - 0.25 * size, 0.5), s.c(col), 'matte', seg=20, sharp=60)
        if snow:
            m.lathe([(r * 0.62, 0), (r * 0.55, 0.05 * size), (0.03, 0.4 * size)], (x, yy - 0.0 * size, 0.53), s.c('white'), 'matte', seg=18, sharp=60)


def cloud(s, x, y, r, col='white', z=0.0, flat=0.5):
    for dx, dy, k in ((0, 0, 1), (-0.95, -0.2, 0.7), (0.95, -0.18, 0.74), (-0.42, 0.32, 0.66), (0.5, 0.3, 0.6)):
        s.m.sphere(r * k, (x + dx * r, y + dy * r, z), s.c(col), 'matte', seg=24, scale=(1, 0.86, flat))


def arch(m, x, y, w, h, col, z, d=0.1, mat='matte'):
    """A door or window with a round top."""
    pts = [(x - w / 2, y), (x + w / 2, y)] + [(x + w / 2 * math.cos(a), y + h - w / 2 + w / 2 * math.sin(a)) for a in [math.pi * k / 12 for k in range(13)]]
    m.prism(pts[::-1], d, (0, 0, z), col, mat, bevel=0.015)


# ---------------------------------------------------------------- the worlds

def meadow(s, layer):
    m = s.m
    if layer == 'far':
        s.hills(4, 1.9, 1.5, 'mint')
        s.hills(5, 1.0, 1.0, mix('mint', 'leaf', 0.35), 1.0)
    elif layer == 'mid':
        s.hills(4, 0.75, 0.75, 'green')

        def mill(x):
            m.lathe([(0.52, 0), (0.36, 1.7), (0.3, 1.78)], (x, 1.0, 0.4), s.c('cream'), 'toy', seg=26, sharp=50)
            m.cone(0.46, 0.5, (x, 3.02, 0.4), s.c('red'), 'toy', seg=26)
            arch(m, x, 1.15, 0.3, 0.5, s.c('wood'), 0.92)
            m.sphere(0.12, (x, 2.55, 0.86), s.c('orange'), 'toy', seg=14)
            for k in range(4):
                a = TAU * k / 4 + 0.5
                m.box(0.3, 1.05, 0.05, (x - 0.62 * math.sin(a), 2.55 + 0.62 * math.cos(a), 0.84), s.c('white' if k % 2 else 'butter'), 'toy', bevel=0.02, rot=(0, 0, a))
        s.put(-4.4, 1.3, mill)
        for x in (1.2, 5.6):
            def hay(x):
                m.sphere(0.46, (x, 1.32, 0.6), s.c('yellow'), 'matte', seg=20, scale=(1.05, 0.95, 0.7))
                m.torus(0.4, 0.03, (x, 1.36, 0.6), s.c('orange'), 'matte', seg=24, rseg=6, rot=(math.pi / 2, 0, 0))
            s.put(x, 0.6, hay)

        def fence(x):
            for k in range(6):
                xx = x - 1.25 + 0.5 * k
                m.box(0.13, 0.5, 0.05, (xx, 1.33 + 0.05 * math.sin(k), 0.8), s.c('white'), 'toy', bevel=0.03)
            for y in (1.24, 1.42):
                m.box(2.8, 0.07, 0.04, (x, y, 0.77), s.c('white'), 'toy', bevel=0.02)
        s.put(3.4, 1.5, fence); s.put(-1.6, 1.5, fence)
    else:
        s.hills(5, 0.45, 0.42, 'leaf')
        s.row(5, 1.0, lambda x, k: ball_tree(s, x, 0.6, k, size=1.0 + 0.25 * (k % 2)), 0.2)

        def dandelion(x, k):
            h = 0.95 + 0.25 * (k % 2)
            tube(m, [(x, 0.5, 0.9), (x + 0.05, 0.5 + h * 0.6, 0.9), (x, 0.5 + h, 0.9)], 0.028, s.c('leaf'), 'toy', seg=8)
            m.sphere(0.2, (x, 0.6 + h, 0.9), s.c('white' if k % 2 else 'yellow'), 'matte', seg=18)
        s.row(6, 0.3, dandelion, 0.3, 1.3)


def sands(s, layer):
    m = s.m
    if layer == 'far':
        m.box(WIDE + 2, 0.9, 0.2, (0, 1.75, -1.6), s.c('teal'), 'matte', bevel=0)
        m.box(WIDE + 2, 0.06, 0.2, (0, 2.2, -1.55), s.c('white'), 'matte', bevel=0)
        s.hills(4, 1.0, 0.95, 'sand')
    elif layer == 'mid':
        s.hills(5, 0.7, 0.5, 'oak')

        def hut(x, k):
            for j in range(5):
                m.box(0.21, 1.15, 0.5, (x - 0.42 + 0.21 * j, 1.55, 0.5), s.c(('red', 'white') if k % 2 else ('blue', 'white'))[0] if False else s.c((('red' if k % 2 else 'blue') if j % 2 == 0 else 'white')), 'toy', bevel=0.02)
            m.prism([(x - 0.72, 2.1), (x, 2.7), (x + 0.72, 2.1)][::-1], 0.62, (0, 0, 0.5), s.c('orange' if k % 2 else 'yellow'), 'toy', bevel=0.05)
            m.box(0.3, 0.62, 0.05, (x, 1.33, 0.78), s.c('cream'), 'toy', bevel=0.04)
        s.row(4, 0.8, hut, 0.12, -5.2)

        def castle(x, k):
            for dx, h in ((-0.42, 0.62), (0, 0.9), (0.42, 0.62)):
                m.cyl(0.2, 0.24, h, (x + dx, 0.95 + h / 2, 0.8), s.c('sand'), 'matte', seg=20, bevel=0.02)
                m.cone(0.22, 0.26, (x + dx, 0.95 + h + 0.12, 0.8), s.c('oak'), 'matte', seg=20)
            tube(m, [(x, 2.05, 0.8), (x, 2.4, 0.8)], 0.02, s.c('wood'), 'toy', seg=6)
            m.prism([(x, 2.4), (x + 0.3, 2.3), (x, 2.2)], 0.03, (0, 0, 0.8), s.c('teal'), 'toy', bevel=0.005)
        s.put(-2.2, 0.8, lambda x: castle(x, 0)); s.put(4.3, 0.8, lambda x: castle(x, 1))
    else:
        s.hills(5, 0.4, 0.4, mix('sand', 'oak', 0.4))

        def palm(x, k):
            lean = 0.3 if k % 2 else -0.25
            tube(m, [(x, 0.5, 0.6), (x + lean * 0.35, 1.3, 0.6), (x + lean, 2.35, 0.6)], 0.095, s.c('wood'), 'toy', seg=12)
            for j in range(7):
                a = -0.35 + (math.pi + 0.7) * j / 6
                m.sphere(0.5, (x + lean + 0.46 * math.cos(a), 2.42 + 0.34 * math.sin(a), 0.62 + 0.04 * (j % 2)), s.c('leaf' if j % 2 else 'green'), 'toy', seg=18, scale=(1, 0.27, 0.3), rot=(0, 0, a * 0.85))
            for dx in (-0.1, 0.1):
                m.sphere(0.1, (x + lean + dx, 2.28, 0.75), s.c('brick_dark'), 'toy', seg=12)
        s.row(3, 1.2, palm, 0.15, -5)

        def cactus(x, k):
            m.sphere(0.36, (x, 0.95, 0.8), s.c('green'), 'toy', seg=22, scale=(0.85, 1.25, 0.8))
            m.sphere(0.16, (x - 0.36, 1.05, 0.8), s.c('green'), 'toy', seg=16, scale=(0.9, 1.4, 0.9))
            m.sphere(0.13, (x + 0.34, 1.2, 0.8), s.c('green'), 'toy', seg=16, scale=(0.9, 1.4, 0.9))
            m.sphere(0.1, (x, 1.44, 0.8), s.c('pink'), 'toy', seg=12)
        s.row(4, 0.6, cactus, 0.2, -2.8)


def frost(s, layer):
    m = s.m
    if layer == 'far':
        def peak(x, k):
            h = (2.7, 3.5, 2.4, 3.1)[k]
            m.lathe([(1.9, 0), (0.9, h * 0.55), (0.25, h * 0.93), (0.05, h)], (x, 0.4, -1), s.c('sky'), 'matte', seg=26, sharp=70, scale=(1, 1, 0.4))
            m.lathe([(1.02, h * 0.5), (0.78, h * 0.62), (0.27, h * 0.95), (0.05, h * 1.02)], (x, 0.4, -0.95), s.c('white'), 'matte', seg=26, sharp=70, scale=(1, 1, 0.42))
        s.row(4, 2.0, peak, 0.1, -5)
        s.hills(5, 0.8, 0.6, 'glass', 0.6)
    elif layer == 'mid':
        s.hills(4, 0.7, 0.6, 'white')

        def snowman(x):
            for y, r in ((1.3, 0.5), (1.95, 0.36), (2.45, 0.27)):
                m.sphere(r, (x, y, 0.7), s.c('white'), 'matte', seg=24)
            m.torus(0.25, 0.08, (x, 2.2, 0.72), s.c('red'), 'fabric', seg=22, rseg=8, rot=(math.pi / 2, 0, 0))
            m.box(0.14, 0.45, 0.06, (x + 0.16, 2.0, 1.02), s.c('red'), 'fabric', bevel=0.02, rot=(0, 0, 0.15))
            m.cone(0.05, 0.22, (x, 2.45, 1.05), s.c('orange'), 'toy', seg=12, rot=(math.pi / 2, 0, 0))
            for dx in (-0.1, 0.1):
                m.sphere(0.035, (x + dx, 2.53, 0.94), s.c('ink'), 'shiny', seg=10)
            m.cyl(0.2, 0.22, 0.2, (x, 2.75, 0.7), s.c('teal'), 'fabric', seg=20, bevel=0.03)
        s.put(2.1, 0.7, snowman)
        s.row(6, 0.7, lambda x, k: pine(s, x, 0.95, 0.9 + 0.35 * (k % 2), 'teal') if k != 3 else None, 0.2, -6.4)
    else:
        s.hills(5, 0.45, 0.42, 'white')
        s.row(4, 0.9, lambda x, k: pine(s, x, 0.6, 1.25, 'leaf'), 0.2, -5.6)

        def berries(x, k):
            for dx, dy, r in ((0, 0.95, 0.4), (-0.36, 0.8, 0.28), (0.36, 0.8, 0.3)):
                m.sphere(r, (x + dx, dy, 0.8), s.c('leaf'), 'matte', seg=20)
            for j in range(7):
                a = j * 2.4
                m.sphere(0.06, (x + 0.4 * math.cos(a) * (j / 7 + 0.3), 0.98 + 0.25 * math.sin(a), 1.12), s.c('red'), 'shiny', seg=10)
            m.sphere(0.34, (x, 1.22, 0.8), s.c('white'), 'matte', seg=18, scale=(1, 0.4, 0.9))
        s.row(4, 0.8, berries, 0.2, -3.8)


def leaf(m, x, y, z, size, a, col, vein):
    m.sphere(size, (x + size * 0.8 * math.cos(a), y + size * 0.8 * math.sin(a), z), col, 'toy', seg=22, scale=(1, 0.46, 0.16), rot=(0, 0, a))
    tube(m, [(x, y, z + 0.14 * size), (x + size * 1.55 * math.cos(a), y + size * 1.55 * math.sin(a), z + 0.12 * size)], 0.02 * (1 + size), vein, 'toy', seg=6)


def jungle(s, layer):
    m = s.m
    if layer == 'far':
        s.hills(6, 1.6, 0.9, 'leaf')
        s.row(9, 1.1, lambda x, k: m.sphere(0.95 + 0.2 * (k % 3), (x, 2.6 + 0.4 * (k % 2), 0.4), s.c('leaf' if k % 2 else 'green'), 'matte', seg=26, scale=(1, 0.85, 0.5)), 0.2)
        s.row(7, 1.0, lambda x, k: m.sphere(0.8, (x, 1.7, 0.9), s.c('green'), 'matte', seg=26, scale=(1.1, 0.85, 0.5)), 0.2, 0.6)
    elif layer == 'mid':
        s.hills(5, 0.7, 0.5, 'green')

        def ruin(x):
            for dx in (-0.8, 0.8):
                for j in range(3):
                    m.box(0.55, 0.52, 0.5, (x + dx + 0.03 * (j % 2), 1.2 + 0.54 * j, 0.5), s.c('stone'), 'matte', bevel=0.06)
            for j in range(5):
                a = math.pi * (j + 0.5) / 5
                m.box(0.5, 0.45, 0.5, (x + 0.8 * math.cos(a), 2.65 + 0.55 * math.sin(a), 0.5), s.c('stone' if j % 2 else 'sand'), 'matte', bevel=0.06, rot=(0, 0, a - math.pi / 2))
            m.sphere(0.5, (x + 0.4, 3.35, 0.62), s.c('leaf'), 'matte', seg=20, scale=(1.3, 0.35, 0.6))
        s.put(-3.6, 1.3, ruin)

        def falls(x):
            for dy, w in ((0, 2.0), (0.9, 1.7), (1.8, 1.35)):
                m.box(w, 0.95, 0.4, (x, 1.3 + dy, 0.3), s.c('stone'), 'matte', bevel=0.12)
            m.box(0.62, 2.7, 0.12, (x, 1.75, 0.6), s.c('sky'), 'shiny', bevel=0.05)
            for dx in (-0.17, 0.05, 0.2):
                m.box(0.05, 2.3, 0.03, (x + dx, 1.85, 0.68), s.c('white'), 'matte', bevel=0.012)
            for dx in (-0.4, 0, 0.4):
                m.sphere(0.25, (x + dx, 0.75 + 0.1 * abs(dx), 0.85), s.c('white'), 'matte', seg=16)
        s.put(3.6, 1.2, falls)
        s.row(5, 0.9, lambda x, k: [leaf(m, x, 0.95, 0.9, 0.55, a, s.c('leaf'), s.c('green')) for a in (0.5, 1.1, 2.0, 2.7)], 0.2, 0.3)
    else:
        s.hills(6, 0.4, 0.35, 'leaf')
        s.row(5, 1.7, lambda x, k: [leaf(m, x, 0.5, 0.7 + 0.1 * j, 0.95 - 0.1 * (k % 2), a, s.c('leaf' if j % 2 else 'green'), s.c('green' if j % 2 else 'leaf')) for j, a in enumerate((0.35, 0.95, 1.6, 2.2, 2.8))], 0.2)

        def flower(x, k):
            for j in range(6):
                a = TAU * j / 6
                m.sphere(0.17, (x + 0.2 * math.cos(a), 0.95 + 0.2 * math.sin(a), 1.1), s.c('pink' if k % 2 else 'orange'), 'toy', seg=14, scale=(1.1, 0.75, 0.4), rot=(0, 0, a))
            m.sphere(0.12, (x, 0.95, 1.2), s.c('yellow'), 'toy', seg=14)
        s.row(4, 0.5, flower, 0.25, 1.5)


def crystal(s, x, y, h, w, col, tilt=0.0, z=0.4, glow=False):
    s.m.lathe([(w * 0.8, 0), (w, h * 0.55), (0.02, h)], (x, y, z), s.c(col), 'glow' if glow else 'shiny', seg=6, sharp=5, rot=(0, 0, tilt), scale=(1, 1, 0.8))


def caves(s, layer):
    m = s.m
    if layer == 'far':
        s.hills(5, 1.9, 1.3, 'purple', flat=0.3)
        for k, (x, h, col, tl) in enumerate(((-6, 1.5, 'teal', 0.2), (-5.5, 1.0, 'mint', -0.3), (-2.2, 1.2, 'lilac', -0.15), (-1.8, 1.7, 'teal', 0.1), (1.5, 1.1, 'pink', 0.25), (2.0, 1.6, 'lilac', -0.1), (5.2, 1.3, 'teal', 0.15), (5.7, 0.9, 'mint', -0.35))):
            s.put(x, 0.7, lambda x, h=h, col=col, tl=tl: crystal(s, x, 2.1, h, 0.26, col, tl, 0.8, True))
    elif layer == 'mid':
        s.hills(5, 0.7, 0.6, mix('purple', 'lilac', 0.3))

        def lamp(x, k):
            h = 1.0 + 0.45 * (k % 3)
            m.lathe([(0.2, 0), (0.13, h * 0.5), (0.16, h)], (x, 0.9, 0.6), s.c('cream'), 'matte', seg=18, sharp=80)
            m.lathe([(0.16, 0), (0.6, 0.06), (0.62, 0.16), (0.42, 0.42), (0.03, 0.55)], (x, 0.88 + h, 0.6), s.c(('teal', 'pink', 'orange')[k % 3]), 'toy', seg=26, sharp=80)
            m.sphere(0.42, (x, 0.9 + h, 0.6), s.c('butter'), 'glow', seg=20, scale=(1, 0.14, 0.9))
            for dx, dy in ((-0.3, 0.22), (0.1, 0.36), (0.36, 0.18)):
                m.sphere(0.075, (x + dx, 0.9 + h + dy, 1.02 - 0.3 * abs(dx)), s.c('butter'), 'glow', seg=12, scale=(1, 0.9, 0.5))
        s.row(5, 0.7, lamp, 0.15)

        def worm(x):
            for k in range(5):
                m.sphere(0.24 - 0.012 * k, (x - 0.32 * k, 1.1 + (0.08 if k % 2 else 0), 1.0), s.c('butter' if k % 2 else 'green'), 'glow' if k % 2 else 'toy', seg=18)
            for dx in (0.03, 0.17):
                tube(m, [(x + dx + 0.045 * math.cos(a), 1.16 + 0.03 * math.sin(a), 1.24) for a in [math.pi + math.pi * j / 6 for j in range(7)]], 0.012, s.c('ink'), 'matte', seg=6)
        s.put(1.4, 1.6, worm)
    else:
        s.hills(6, 0.4, 0.35, mix('plum', 'purple', 0.5))

        def bunch(x, k):
            cols = (('teal', 'mint', 'teal'), ('lilac', 'pink', 'lilac'))[k % 2]
            for (dx, h, tl), col in zip(((-0.3, 0.9, 0.35), (0.0, 1.5, 0.0), (0.32, 1.05, -0.3)), cols):
                crystal(s, x + dx, 0.5, h, 0.24, col, tl, 0.8, k % 2 == 0)
        s.row(6, 0.9, bunch, 0.2)


def sky(s, layer):
    m = s.m
    if layer == 'far':
        s.row(4, 2.6, lambda x, k: cloud(s, x, 1.6 + 0.4 * (k % 2), 1.35, 'white' if k % 2 else mix('white', 'pink', 0.3)), 0.1)
        m.box(WIDE + 2, 2.6, 0.2, (0, 0, -0.5), s.c('white'), 'matte', bevel=0)
    elif layer == 'mid':
        def tower(x, k):
            h = 1.6 + 0.5 * (k % 2)
            for j in range(4):
                m.cyl(0.42, 0.42, h / 4 + 0.01, (x, 0.9 + h * (j + 0.5) / 4, 0.3), s.c('pink' if j % 2 else 'cream'), 'toy', seg=24)
            m.torus(0.42, 0.07, (x, 0.9 + h, 0.3), s.c('white'), 'toy', seg=24, rseg=8, rot=(math.pi / 2, 0, 0))
            m.cone(0.5, 0.75, (x, 1.3 + h, 0.3), s.c('lilac'), 'toy', seg=24)
            m.sphere(0.08, (x, 1.72 + h, 0.3), s.c('yellow'), 'shiny', seg=12)
            arch(m, x, 0.95 + h * 0.5, 0.22, 0.42, s.c('butter'), 0.72, 0.06, 'glow')
        s.put(-5.2, 0.6, lambda x: tower(x, 0)); s.put(-4.2, 0.6, lambda x: tower(x, 1)); s.put(2.6, 0.6, lambda x: tower(x, 1))

        def balloon(x, y, a, b):
            for k in range(8):
                t0, t1 = TAU * k / 8, TAU * (k + 1) / 8
                n = 9
                v = [(x + 0.62 * math.sin(math.pi * j / n) * math.sin(t), y - 0.74 * math.cos(math.pi * j / n), 0.4 + 0.62 * math.sin(math.pi * j / n) * math.cos(t)) for t in (t0, (t0 + t1) / 2, t1) for j in range(n + 1)]
                f = [(p * (n + 1) + j, (p + 1) * (n + 1) + j, (p + 1) * (n + 1) + j + 1, p * (n + 1) + j + 1) for p in (0, 1) for j in range(n)]
                m.strip(v, f, col=s.c(a if k % 2 else b), mat='toy')
            for dx in (-0.14, 0.14):
                tube(m, [(x + dx * 1.7, y - 0.62, 0.45), (x + dx, y - 1.0, 0.45)], 0.014, s.c('wood'), 'matte', seg=6)
            m.box(0.36, 0.26, 0.3, (x, y - 1.12, 0.45), s.c('oak'), 'toy', bevel=0.05)
        s.put(-1.2, 0.8, lambda x: balloon(x, 3.7, 'red', 'cream')); s.put(5.3, 0.8, lambda x: balloon(x, 3.1, 'teal', 'yellow'))
        s.row(5, 1.6, lambda x, k: cloud(s, x, 0.7, 0.85, 'white', 0.7), 0.15)
        m.box(WIDE + 2, 1.2, 0.2, (0, 0, 0.4), s.c('white'), 'matte', bevel=0)
    else:
        def kite(x, y, col):
            m.prism([(x, y + 0.5), (x + 0.36, y + 0.05), (x, y - 0.5), (x - 0.36, y + 0.05)][::-1], 0.06, (0, 0, 0.5), s.c(col), 'fabric', bevel=0.015)
            m.box(0.03, 0.95, 0.03, (x, y, 0.55), s.c('oak'), 'toy', bevel=0.005); m.box(0.68, 0.03, 0.03, (x, y + 0.05, 0.55), s.c('oak'), 'toy', bevel=0.005)
            pts = [(x + 0.12 * math.sin(j * 1.3), y - 0.5 - 0.13 * j, 0.5) for j in range(9)]
            tube(m, pts, 0.014, s.c('wood'), 'matte', seg=6)
            for p in pts[2::3]:
                m.sphere(0.07, p, s.c('yellow'), 'fabric', seg=10, scale=(1.4, 0.7, 0.5))
        s.put(-3.3, 0.6, lambda x: kite(x, 3.6, 'orange')); s.put(4.2, 0.6, lambda x: kite(x, 3.2, 'pink'))
        s.put(0.6, 1.3, lambda x: cloud(s, x, 2.7, 0.42)); s.put(-6.3, 1.3, lambda x: cloud(s, x, 2.3, 0.45))
        s.row(6, 1.4, lambda x, k: cloud(s, x, 0.35 + 0.12 * (k % 2), 0.72), 0.15)


def castle(s, layer):
    m = s.m
    if layer == 'far':
        wall, line = s.c('purple'), mix(s.c('purple'), 'plum', 0.45)
        m.box(WIDE + 2, TALL * 2 + 1, 0.3, (0, 0, -0.6), wall, 'matte', bevel=0)
        for r in range(8):
            y = 0.31 + 0.62 * r
            m.box(WIDE + 2, 0.035, 0.03, (0, y, -0.44), line, 'matte', bevel=0)
            for k in range(-9, 10):
                x = k * WIDE / 12 + (WIDE / 24 if r % 2 else 0)
                m.box(0.035, 0.6, 0.03, (x, y + 0.31, -0.44), line, 'matte', bevel=0)

        def window(x, k):
            arch(m, x, 2.0, 1.0, 1.95, s.c('cream'), -0.42, 0.12)
            arch(m, x, 2.1, 0.76, 1.72, s.c('butter'), -0.36, 0.06, 'glow')
            m.box(0.05, 1.7, 0.05, (x, 2.95, -0.3), s.c('cream'), 'matte', bevel=0.01); m.box(0.76, 0.05, 0.05, (x, 2.95, -0.3), s.c('cream'), 'matte', bevel=0.01)
        s.row(5, 0.7, window, 0)
    elif layer == 'mid':
        def banner(x, k):
            y = 4.6
            m.prism([(x - 0.42, y), (x + 0.42, y), (x + 0.42, y - 1.7), (x, y - 1.35), (x - 0.42, y - 1.7)][::-1], 0.06, (0, 0, 0.2), s.c('orange'), 'fabric', bevel=0.015)
            m.cyl(0.05, 0.05, 1.1, (x, y, 0.22), s.c('wood'), 'toy', seg=12, rot=(0, 0, math.pi / 2))
            m.star(0.24, 0.08, (x, y - 0.65, 0.25), s.c('yellow'), s.c('butter'), 'toy')
        s.row(3, 0.7, banner, 0.05, -6.2)

        def lamp(x, k):
            m.box(0.12, 0.34, 0.1, (x, 2.55, 0.2), s.c('wood'), 'toy', bevel=0.03)
            m.sphere(0.26, (x, 2.95, 0.3), s.c('butter'), 'glow', seg=20)
            m.torus(0.2, 0.04, (x, 2.74, 0.3), s.c('yellow'), 'shiny', seg=20, rseg=8, rot=(math.pi / 2, 0, 0))
        s.row(3, 0.4, lamp, 0.02, -3.7)
        m.box(WIDE + 2, 2.2, 0.3, (0, 0, 0), s.c('plum'), 'matte', bevel=0)
        m.box(WIDE + 2, 0.16, 0.4, (0, 1.1, 0.05), s.c('lilac'), 'toy', bevel=0)
        s.row(12, 0.7, lambda x, k: m.box(1.05, 0.7, 0.06, (x, 0.55, 0.17), s.c(mix('plum', 'purple', 0.5)), 'matte', bevel=0.04), 0)
    else:
        def pillar(x, k):
            m.cyl(0.36, 0.38, 4.4, (x, 2.7, 0.3), s.c('lilac'), 'toy', seg=28)
            for y, r in ((0.55, 0.52), (0.85, 0.44), (4.6, 0.52), (4.35, 0.44)):
                m.torus(r - 0.08, 0.1, (x, y, 0.3), s.c('cream'), 'toy', seg=28, rseg=10, rot=(math.pi / 2, 0, 0))
        s.row(3, 0.6, pillar, 0.03)
        m.box(WIDE + 2, 0.9, 0.3, (0, 0, 0.3), s.c('purple'), 'matte', bevel=0)


def peak(s, layer):
    m = s.m
    if layer == 'far':
        s.hills(4, 1.15, 0.8, 'purple')
        for k, col in enumerate(('green', 'sand', 'white', 'leaf', 'lilac', 'pink')):
            def island(x, col=col, k=k):
                y = 2.35 + 0.35 * (k % 2)
                m.sphere(0.72, (x, y, 0), s.c(col), 'matte', seg=24, scale=(1, 0.3, 0.5))
                m.lathe([(0.02, -0.55), (0.3, -0.3), (0.62, 0)], (x, y - 0.03, 0), s.c('oak'), 'matte', seg=20, sharp=60, scale=(1, 1, 0.5))
                for dx in (-0.25, 0.05, 0.3):
                    (m.cone if k in (2, 4) else m.sphere)(*((0.13, 0.32, (x + dx, y + 0.3, 0.1)) if k in (2, 4) else (0.15, (x + dx, y + 0.28, 0.1))), s.c(('leaf', 'green', 'sky', 'green', 'teal', 'white')[k]), 'matte', seg=14)
            s.put(-6.2 + 2.5 * k, 0.9, island)
    elif layer == 'mid':
        def slope(x, k):
            h = (2.6, 3.3, 2.3)[k]
            m.lathe([(2.5, 0), (1.2, h * 0.55), (0.35, h * 0.93), (0.05, h)], (x, 0.3, -0.5), s.c('lilac'), 'matte', seg=28, sharp=70, scale=(1, 1, 0.4))
            m.lathe([(1.02, h * 0.62), (0.8, h * 0.7), (0.38, h * 0.95), (0.05, h * 1.02)], (x, 0.3, -0.45), s.c('cream'), 'matte', seg=28, sharp=70, scale=(1, 1, 0.42))
        s.row(3, 2.6, slope, 0.08, -5)
        m.box(WIDE + 2, 0.1, 0.1, (0, 0.98, 0.35), s.c('butter'), 'glow', bevel=0)
        s.hills(5, 0.5, 0.45, mix('lilac', 'pink', 0.3), 0.6)
    else:
        s.hills(6, 0.4, 0.3, 'purple')

        def rock(x, k):
            for dx, h, w in ((0, 1.15, 0.55), (-0.55, 0.75, 0.42), (0.5, 0.6, 0.4)):
                m.sphere(w, (x + dx, 0.55, 0.6), s.c('purple'), 'matte', seg=20, scale=(1, h / w, 0.7))
                m.sphere(w * 0.78, (x + dx, 0.55 + h * 0.72, 0.66), s.c('cream'), 'matte', seg=20, scale=(1, 0.42, 0.75))
        s.row(5, 1.1, rock, 0.2)


WORLDS = dict(meadow=meadow, sands=sands, frost=frost, jungle=jungle, caves=caves, sky=sky, castle=castle, peak=peak)


def pictures(world):
    sr.group(f'bg-{world}', light=LIGHT.get(world, 'daytime'), cropped=True)
    for layer in ('far', 'mid', 'near'):
        m = sr.model('bg', lambda m, layer=layer: WORLDS[world](Strip(m, world, layer), layer))
        sr.setup_sprite_scene(PX, WIDE, TALL, angle='front', outline=False, origin=(0.5, 0.0))
        sr.render_still(m, layer)
    sr.finish()

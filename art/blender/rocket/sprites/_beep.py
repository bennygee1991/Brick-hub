"""R-02 Beep, a robot made from the craft box: a yoghurt pot for a head with bottle-top eyes, a pipe cleaner with
a pom-pom, a little cardboard box, drinking-straw arms and cotton-reel wheels. Posed part by part."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'homework', 'sprites'), os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402

SIDE = (0, 0, math.pi / 2)
FACE = 0.87              # how high the middle of his face is
HANDS = ((-0.44, 0.36, 0.2), (0.44, 0.36, 0.2))
EYE = 0.155


def reel(m, x, y, z, r, w):
    """A cotton reel lying on its side."""
    m.cyl(r * 0.8, r * 0.8, w, (x, y, z), 'slate', 'fabric', seg=32, rot=SIDE)
    for s in (-1, 1):
        m.cyl(r, r, w * 0.24, (x + s * w * 0.42, y, z), 'slate', seg=36, rot=SIDE, bevel=0.012)
        m.cyl(r * 0.42, r * 0.42, 0.02, (x + s * w * 0.55, y, z), 'oak', seg=20, rot=SIDE, bevel=0.006)


def straw(m, pts):
    """A pink bendy straw with white stripes."""
    tube(m, pts, 0.036, 'pink', 'toy')
    for k in range(1, len(pts) - 1, 2):
        way = (pts[k + 1] - pts[k - 1]).normalized()
        tube(m, [pts[k] - way * 0.012, pts[k] + way * 0.012], 0.0385, 'white', 'toy')


def build(m):
    for s, n in ((-1, 'wheel_r'), (1, 'wheel_l')):
        with m.node(n, (0.2 * s, 0.16, 0.02)):
            reel(m, 0.2 * s, 0.16, 0.02, 0.16, 0.13)
            m.sphere(0.022, (0.2 * s + 0.09 * s, 0.16 + 0.1, 0.02), 'yellow', seg=12)
    m.sphere(0.07, (0, 0.07, -0.2), 'slate', seg=16)
    # A box with a cream panel, three buttons and a strip of tape
    m.box(0.48, 0.32, 0.36, (0, 0.37, 0), 'blue', 'card', bevel=0.04)
    m.box(0.4, 0.2, 0.03, (0, 0.38, 0.18), 'cream', 'card', bevel=0.02)
    for x, c in ((-0.12, 'red'), (0, 'green'), (0.12, 'yellow')):
        m.cyl(0.043, 0.047, 0.035, (x, 0.38, 0.205), c, 'shiny', seg=24, rot=FLAT, bevel=0.012)
    m.box(0.07, 0.33, 0.37, (-0.19, 0.372, -0.005), 'butter', 'card', bevel=0.01)
    m.cyl(0.1, 0.12, 0.08, (0, 0.555, 0), 'oak', 'card', seg=24, bevel=0.012)
    for s, name, hand in ((-1, 'arm_r', HANDS[0]), (1, 'arm_l', HANDS[1])):
        with m.node(name, (0.24 * s, 0.45, 0)):
            m.sphere(0.05, (0.25 * s, 0.45, 0), 'cream', seg=16)
            straw(m, curve((0.25 * s, 0.45, 0), (0.46 * s, 0.56, 0.02), hand, n=10))
            m.cyl(0.07, 0.07, 0.07, hand, 'oak', seg=24, rot=(0.5, 0, 0), bevel=0.012)
            for d in (-1, 1):
                m.cyl(0.092, 0.092, 0.025, (hand[0], hand[1] + d * 0.045 * math.cos(0.5), hand[2] + d * 0.045 * math.sin(0.5)), 'cream', seg=28, rot=(0.5, 0, 0), bevel=0.009)
    with m.node('head', (0, 0.6, 0)):
        # The pot is upside down: its rolled rim is at the bottom
        m.lathe([(0, 0.62), (0.36, 0.62), (0.36, 0.64), (0.345, 0.7), (0.3, 1.1), (0.275, 1.135), (0, 1.135)], (0, 0, 0), 'cream', seg=44)
        m.torus(0.365, 0.034, (0, 0.635, 0), 'cream', seg=44, rseg=12, rot=FLAT)
        m.lathe([(0.351, 0.67), (0.359, 0.67), (0.354, 0.72), (0.346, 0.72)], (0, 0, 0), 'pink', 'card', seg=44, ends=(False, False))
        m.lathe([(0.3165, 1.0), (0.324, 1.0), (0.318, 1.05), (0.31, 1.05)], (0, 0, 0), 'sky', 'card', seg=44, ends=(False, False))
        z = 0.335
        for s in (-1, 1):      # bottle tops, with crinkled edges
            x = EYE * s
            a = s * 0.42
            m.torus(0.108, 0.022, (x, FACE, z - 0.03), 'white', seg=30, rseg=10, rot=(0, a, 0))
            for k in range(14):
                t = math.tau * k / 14
                m.sphere(0.019, (x + 0.119 * math.cos(t) * math.cos(a), FACE + 0.119 * math.sin(t), z - 0.035 - 0.119 * math.cos(t) * math.sin(a)), 'white', seg=10)
            m.cyl(0.1, 0.1, 0.03, (x, FACE, z - 0.035), 'sky', 'shiny', seg=30, rot=(math.pi / 2, 0, -a), bevel=0.008)
            m.sphere(0.046, (0.235 * s, FACE - 0.13, z - 0.085), 'pink', 'matte', seg=14, scale=(1.1, 0.75, 0.3), rot=(0, a * 1.6, 0))
        with m.node('eyes', (0, FACE, z)):
            for s in (-1, 1):
                x = EYE * s - 0.008 * s
                m.sphere(0.062, (x, FACE, z - 0.008), 'ink', 'shiny', seg=22, scale=(1, 1.15, 0.4), rot=(0, s * 0.35, 0))
                m.sphere(0.023, (x + 0.018, FACE + 0.03, z + 0.018), 'white', 'shiny', seg=12, scale=(1, 1, 0.5))
                m.sphere(0.012, (x - 0.022, FACE - 0.026, z + 0.018), 'white', 'shiny', seg=10, scale=(1, 1, 0.5))
        for name, up in (('eyes_happy', 1), ('eyes_shut', -1)):
            with m.node(name, (0, FACE, z)):
                for s in (-1, 1):
                    tube(m, [(EYE * s + 0.058 * math.sin(t), FACE + up * (0.045 * math.cos(t) - 0.02), z + 0.002) for t in [-1.25 + 2.5 * k / 12 for k in range(13)]], 0.014, 'ink', 'matte', seg=8)
        my = FACE - 0.13
        with m.node('smile', (0, my, z)):
            tube(m, [(0.078 * math.sin(a), my + 0.03 - 0.07 * math.cos(a), z + 0.012) for a in [-1.15 + 2.3 * k / 12 for k in range(13)]], 0.013, 'ink', 'matte', seg=8)
        with m.node('mouth_o', (0, my - 0.01, z)):
            m.sphere(0.052, (0, my - 0.012, z + 0.002), 'brick_dark', 'matte', seg=18, scale=(1.05, 1, 0.3))
            m.sphere(0.03, (0, my - 0.036, z + 0.016), 'pink', 'matte', seg=12, scale=(1.1, 0.6, 0.3))
        with m.node('wobble', (0, my, z)):
            tube(m, [(-0.07 + 0.0117 * k, my - 0.015 + 0.013 * math.sin(k * 1.05), z + 0.01) for k in range(13)], 0.012, 'ink', 'matte', seg=8)
        with m.node('pipe', (0, 1.13, 0)):
            m.cyl(0.05, 0.06, 0.04, (0, 1.145, 0), 'oak', 'card', seg=20, bevel=0.01)
            pts = curve((0, 1.14, 0), (0.09, 1.28, 0), (-0.01, 1.4, 0), n=14)
            tube(m, pts, 0.017, 'silver', 'fabric', seg=8)
            for i, p in enumerate(pts[1:-1]):      # the fluff on the pipe cleaner
                for k in range(3):
                    a = i * 0.9 + k * math.tau / 3
                    m.cyl(0.006, 0.006, 0.062, (p.x, p.y, p.z), 'silver', 'fabric', seg=5, rot=(math.sin(a) * 1.2, 0, math.cos(a) * 1.5), bevel=0)
            with m.node('pom', (-0.01, 1.47, 0)):
                m.sphere(0.092, (-0.01, 1.47, 0), 'yellow', 'fabric', seg=20)
                for k in range(26):
                    y = 1 - 2 * (k + 0.5) / 26
                    t = k * 2.39996
                    q = math.sqrt(1 - y * y)
                    m.sphere(0.036, (-0.01 + 0.077 * q * math.cos(t), 1.47 + 0.077 * y, 0.077 * q * math.sin(t)), 'yellow' if k % 3 else 'butter', 'fabric', seg=8)
        with m.node('blades', (-0.01, 1.47, 0)):       # the pom-pom, spinning so fast it's a ring
            m.lathe([(0, 1.445), (0.2, 1.45), (0.215, 1.47), (0.2, 1.49), (0, 1.495)], (-0.01, 0, 0), 'yellow', 'fabric', seg=34)
    with m.node('star', (0, my, 0.42)):                # what comes out when he sneezes
        m.star(0.085, 0.045, (0, my, 0.42), detail=2)


TURN = 0.3          # he looks a little to our right, where the words are


def ease(t):
    return t * t * (3 - 2 * t)


def face(m, eyes='eyes', mouth='smile'):
    for n in ('eyes', 'eyes_happy', 'eyes_shut'):
        sr.show(m, n, n == eyes)
    for n in ('smile', 'mouth_o', 'wobble'):
        sr.show(m, n, n == mouth)
    for n in ('blades', 'star'):
        sr.show(m, n, False)
    sr.show(m, 'pom', True)
    sr.turn(m, 'all', (0, TURN, 0))


def spring(m, a):
    """The pom-pom is always a moment behind."""
    sr.turn(m, 'pipe', (0, 0, a))


def idle(m, i, n):
    a = math.tau * i / n
    face(m)
    if i == n // 2:
        sr.scale(m, 'eyes', (1, 0.12, 1))
    sr.move(m, 'all', (0.025 * math.sin(a), 0, 0))
    for w in ('wheel_l', 'wheel_r'):
        sr.turn(m, w, (0.16 * math.sin(a), 0, 0))
    sr.turn(m, 'head', (0, 0, -0.05 * math.sin(a)))
    spring(m, 0.22 * math.sin(a - 0.9))
    sr.turn(m, 'arm_l', (0, 0, 0.06 * math.sin(a)))


def talk(m, i, n):
    face(m, mouth='mouth_o' if i % 2 == 0 else 'smile')
    sr.scale(m, 'mouth_o', (1, (0.6, 1.1, 0.8, 1.2)[i // 2 % 4], 1))
    a = math.tau * i / n
    sr.turn(m, 'head', (0, 0, 0.06 * math.sin(a)))
    spring(m, 0.3 * math.sin(2 * a - 0.8))
    sr.turn(m, 'arm_l', (0, 0, 0.5 + 0.25 * math.sin(a)))


def count_point(m, i, n):
    d = (0, 0.6, 1, 0.85)[min(i, 3)]
    face(m, mouth='mouth_o')
    sr.turn(m, 'all', (0, TURN + 0.1 * d, -0.05 * d))
    sr.turn(m, 'arm_l', (0, 0, 0.85 * d))
    spring(m, -0.3 * d)


def hop(m, i, n):
    t = i / (n - 1)
    y = math.sin(math.pi * t)
    face(m, 'eyes_happy')
    sr.move(m, 'all', (0, 0.16 * y, 0))
    q = 1 + 0.05 * y - (0.06 if i in (0, n - 1) else 0)
    sr.scale(m, 'all', (2 - q, q, 2 - q))
    spring(m, 0.35 * math.sin(math.tau * t))


def cheer(m, i, n):
    """Once round on the spot, with both arms up."""
    t = i / (n - 1)
    up = min(1, 6 * t, 6 * (1 - t))
    face(m, 'eyes_happy', 'mouth_o')
    sr.turn(m, 'all', (0, TURN + math.tau * ease(t), 0))
    sr.move(m, 'all', (0, 0.05 * abs(math.sin(math.tau * 1.5 * t)), 0))
    for s, a in ((1, 'arm_l'), (-1, 'arm_r')):
        sr.turn(m, a, (0, 0, s * 1.15 * up))
        sr.scale(m, a, (1 + 0.5 * up,) * 3)
    spring(m, 0.4 * math.sin(math.tau * 2 * t) * up)


def oops(m, i, n):
    """A tiny shrug, with a wobbly mouth, then a smile."""
    k = min(1, 3 * i / (n - 1), 3 * (1 - i / (n - 1)))
    face(m, mouth='wobble' if i < n - 2 else 'smile')
    sr.turn(m, 'head', (0, 0, 0.17 * k))
    for s, a in ((1, 'arm_l'), (-1, 'arm_r')):
        sr.turn(m, a, (0, 0, s * 0.75 * k))
    spring(m, 0.45 * k)


def scratch_head(m, i, n):
    t = i / (n - 1)
    k = min(1, 5 * t, 5 * (1 - t))
    face(m, mouth='wobble' if k > 0.5 else 'smile')
    sr.turn(m, 'arm_l', (0, 0, (1.45 + 0.12 * math.sin(i * 1.9)) * k))
    sr.scale(m, 'arm_l', (1 + 0.55 * k,) * 3)
    sr.turn(m, 'head', (0, 0, 0.12 * k))
    sr.move(m, 'eyes', (0.015 * k, 0.02 * k, 0))
    spring(m, 0.2 * math.sin(i * 1.9) * k)


def hiccup(m, i, n):
    k = (0, 1, 0.55, 0.2, 0, 0)[min(i, 5)]
    face(m, mouth='mouth_o' if k > 0.3 else 'smile')
    sr.move(m, 'all', (0, 0.06 * k, 0))
    sr.move(m, 'head', (0, 0.07 * k, 0))
    sr.scale(m, 'eyes', (1 + 0.15 * k, 1 + 0.15 * k, 1))
    spring(m, (0, -0.2, 0.4, -0.3, 0.15, 0)[min(i, 5)])


def sneeze_star(m, i, n):
    t = i / (n - 1)
    gather = min(1, t / 0.4) if t < 0.45 else 0
    out = max(0, (t - 0.45) / 0.55)
    face(m, 'eyes_shut' if 0.15 < t < 0.7 else 'eyes_happy' if t >= 0.7 else 'eyes', 'mouth_o' if 0.1 < t < 0.7 else 'smile')
    sr.turn(m, 'head', (-0.22 * gather + (0.24 * (1 - out) if out else 0), 0, 0))
    spring(m, 0.3 * gather - 0.6 * (1 - out) * (out > 0))
    if out:
        sr.show(m, 'star', True)
        sr.move(m, 'star', (0.46 * out, 0.42 * math.sin(math.pi * 0.62 * out), 0.12 * out))
        sr.turn(m, 'star', (0, 0, -3.5 * out))
        sr.scale(m, 'star', (0.6 + 0.9 * out,) * 3)


def pom_propeller(m, i, n):
    t = i / (n - 1)
    fast = 0.15 < t < 0.88
    y = math.sin(math.pi * min(1, max(0, (t - 0.18) / 0.68)))
    face(m, 'eyes_happy' if fast else 'eyes', 'mouth_o' if fast else 'smile')
    sr.show(m, 'pom', not fast)
    sr.show(m, 'blades', fast)
    sr.turn(m, 'blades', (0.12 * math.sin(i * 1.7), 0, 0.12 * math.cos(i * 1.7)))
    sr.move(m, 'all', (0, 0.17 * y, 0))
    for s, a in ((1, 'arm_l'), (-1, 'arm_r')):
        sr.turn(m, a, (0, 0, -s * 0.35 * y))


def sleep(m, i, n):
    t = i / (n - 1)
    k = min(1, 5 * t) if t < 0.85 else max(0, (1 - t) / 0.15)
    face(m, 'eyes_shut' if 0.1 < t < 0.9 else 'eyes')
    b = 0.5 + 0.5 * math.sin(math.tau * 2 * t)
    sr.turn(m, 'head', (0.16 * k, 0, 0.14 * k))
    sr.move(m, 'head', (0, -0.02 * k + 0.012 * b * k, 0))
    for s, a in ((1, 'arm_l'), (-1, 'arm_r')):
        sr.turn(m, a, (0, 0, -s * 0.18 * k))
    spring(m, -0.55 * k + 0.05 * b)

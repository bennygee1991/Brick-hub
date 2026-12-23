"""Q-02 Fidget, a small fox who cannot keep still: a big head, a bushy tail in four parts, and a tiny green
backpack. He is posed part by part."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import curve, tube  # noqa: E402

HEAD = 0.92
WAY = [(0.14, 0.13, -0.13), (0.62, -0.02, -0.2), (0.62, 0.5, -0.17), (0.4, 0.74, -0.12)]        # the tail's soft bend
NOSE = (0, HEAD - 0.06, 0.475)
TURN = 0.28         # a little to our right, where the words are
MOUTHS, EYES = ('smile', 'mouth_o'), ('eyes', 'eyes_shut')
EXTRAS = ('leaf_0', 'leaf_1', 'leaf_2', 'butterfly')


def along(t):
    a, b, c, d = WAY
    u = 1 - t
    return tuple(u ** 3 * p + 3 * u * u * t * q + 3 * u * t * t * r + t ** 3 * s for p, q, r, s in zip(a, b, c, d))


def fat(t):
    return 0.06 + 0.105 * math.sin(math.pi * min(1, t * 1.02) ** 1.15) ** 0.8


def tail(m, k=0):
    """Four parts, each carried by the one before."""
    with m.node(f'tail_{k}', along(k / 4)):
        for i in range(8 + (k == 3)):
            t = (k + i / 8) / 4
            m.sphere(fat(t), along(t), 'cream' if t > 0.66 else 'orange', 'matte', seg=24)
        if k < 3:
            tail(m, k + 1)


def head(m):
    m.sphere(0.4, (0, HEAD, 0), 'orange', 'matte', seg=44, scale=(1.14, 0.94, 0.96))
    # Pale cheeks that come to a soft point, and the muzzle
    for s in (-1, 1):
        m.sphere(0.225, (0.19 * s, HEAD - 0.12, 0.2), 'cream', 'matte', seg=30, scale=(1.05, 0.78, 0.84), rot=(0, 0, 0.35 * s))
        m.sphere(0.05, (0.31 * s, HEAD - 0.11, 0.335), 'peach', 'matte', seg=16, scale=(1.15, 0.8, 0.4), rot=(0, 0.75 * s, 0))
        with m.node(f'ear_{"r" if s < 0 else "l"}', (0.25 * s, HEAD + 0.27, 0)):
            lean = (0, 0.1 * s, -0.24 * s)
            m.lathe([(0, -0.06), (0.15, -0.06), (0.145, 0.05), (0.105, 0.18), (0.055, 0.29), (0.025, 0.335), (0, 0.345)], (0.25 * s, HEAD + 0.27, 0), 'orange', 'matte', seg=28, sharp=80, scale=(1, 1, 0.55), rot=lean)
            m.lathe([(0, 0), (0.1, 0), (0.075, 0.13), (0.035, 0.22), (0, 0.245)], (0.253 * s, HEAD + 0.265, 0.052), 'peach', 'matte', seg=24, sharp=80, scale=(1, 1, 0.45), rot=lean)
    m.sphere(0.13, (0, HEAD - 0.11, 0.34), 'cream', 'matte', seg=28, scale=(1.1, 0.78, 0.9))
    m.sphere(0.055, NOSE, 'ink', 'shiny', seg=22, scale=(1.2, 0.85, 0.8))
    m.sphere(0.015, (0.018, NOSE[1] + 0.022, NOSE[2] + 0.034), 'white', 'shiny', seg=10)
    y, z = HEAD + 0.055, 0.355
    with m.node('eyes', (0, y, z)):
        for s in (-1, 1):
            m.sphere(0.062, (0.165 * s, y, z), 'ink', 'shiny', seg=24, scale=(1, 1.2, 0.5), rot=(0, 0.35 * s, 0))
            m.sphere(0.022, (0.165 * s + 0.018, y + 0.03, z + 0.032), 'white', 'shiny', seg=12, scale=(1, 1, 0.5))
    with m.node('eyes_shut', (0, y, z)):
        for s in (-1, 1):
            tube(m, [(0.165 * s + 0.062 * math.cos(a), y - 0.012 + 0.036 * math.sin(a), z + 0.022 - 0.35 * abs(0.062 * math.cos(a))) for a in [math.pi * k / 10 for k in range(11)]], 0.0135, 'ink', 'matte', seg=8)
    y, z = HEAD - 0.165, 0.45
    with m.node('smile', (0, y, z)):
        for s in (-1, 1):
            tube(m, [(s * 0.045 + 0.045 * math.cos(a), y + 0.002 + 0.035 * math.sin(a), z - 0.012 - 0.5 * abs(s * 0.045 + 0.045 * math.cos(a)) ** 1.5) for a in [math.pi + math.pi * k / 10 for k in range(11)]], 0.0115, 'ink', 'matte', seg=8)
    with m.node('mouth_o', (0, y, z)):
        m.sphere(0.055, (0, y - 0.012, z - 0.03), 'brick_dark', 'matte', seg=20, scale=(1.05, 1, 0.55))
        m.sphere(0.033, (0, y - 0.038, z - 0.007), 'pink', 'matte', seg=14, scale=(1.1, 0.6, 0.4))


def butterfly(m, x, y, z):
    tube(m, [(x, y - 0.045, z), (x, y + 0.05, z)], 0.014, 'ink', 'matte', seg=8)
    for s in (-1, 1):
        with m.node(f'wing_{"r" if s < 0 else "l"}', (x, y, z)):
            m.sphere(0.075, (x + 0.075 * s, y + 0.045, z), 'lilac', 'matte', seg=20, scale=(1, 0.95, 0.16))
            m.sphere(0.055, (x + 0.06 * s, y - 0.045, z), 'purple', 'matte', seg=18, scale=(1, 0.95, 0.16))
            m.sphere(0.024, (x + 0.085 * s, y + 0.05, z + 0.012), 'white', 'matte', seg=10, scale=(1, 1, 0.3))


def build(m):
    m.lathe([(0, 0.02), (0.2, 0.02), (0.27, 0.08), (0.285, 0.18), (0.255, 0.34), (0.2, 0.5), (0.15, 0.62), (0, 0.66)], (0, 0, 0), 'orange', 'matte', seg=36, sharp=80)
    m.sphere(0.2, (0, 0.35, 0.125), 'cream', 'matte', seg=28, scale=(0.95, 1.25, 0.72))
    # His backpack, with a strap over each shoulder and an oak buckle
    m.sphere(0.2, (0, 0.44, -0.24), 'green', 'fabric', seg=26, scale=(1.15, 1.05, 0.75))
    for s in (-1, 1):
        tube(m, curve((0.1 * s, 0.62, -0.1), (0.2 * s, 0.6, 0.2), (0.205 * s, 0.33, 0.165), 14), 0.03, 'green', 'fabric')
        m.box(0.05, 0.05, 0.03, (0.197 * s, 0.44, 0.205), 'oak', bevel=0.012, rot=(0, 0.6 * s, 0))
    for s, n in ((-1, 'r'), (1, 'l')):
        with m.node(f'back_{n}', (0.2 * s, 0.14, 0)):
            m.sphere(0.145, (0.215 * s, 0.14, 0.02), 'orange', 'matte', seg=24, scale=(0.8, 1, 1.15))
            m.sphere(0.075, (0.225 * s, 0.055, 0.17), 'wood', 'matte', seg=20, scale=(1, 0.7, 1.35))
        with m.node(f'arm_{n}', (0.12 * s, 0.42, 0.12)):
            tube(m, curve((0.125 * s, 0.42, 0.13), (0.125 * s, 0.26, 0.24), (0.09 * s, 0.1, 0.25)), 0.056, 'orange', 'matte')
            m.sphere(0.068, (0.09 * s, 0.065, 0.265), 'wood', 'matte', seg=20, scale=(1, 0.8, 1.2))
    tail(m)
    with m.node('head', (0, 0.6, 0)):
        head(m)
        with m.node('butterfly', NOSE):
            butterfly(m, NOSE[0], NOSE[1] + 0.09, NOSE[2] + 0.05)
        for k in range(3):
            with m.node(f'leaf_{k}', (0, NOSE[1] - 0.03, NOSE[2])):
                m.prism([(0, -0.12), (0.07, -0.04), (0.07, 0.04), (0, 0.14), (-0.07, 0.04), (-0.07, -0.04)], 0.02, (0, NOSE[1] - 0.03, NOSE[2]), ('green', 'leaf', 'grass')[k], 'matte', bevel=0.008)
    m.spare(*EXTRAS, 'wing_l', 'wing_r', *EYES)


def curled(m):
    """Asleep: curled round, his chin on his paws and his tail over his nose."""
    m.sphere(0.4, (-0.08, 0.27, -0.12), 'orange', 'matte', seg=40, scale=(1.25, 0.72, 0.92))
    m.sphere(0.17, (-0.12, 0.55, -0.2), 'green', 'fabric', seg=24, scale=(1.3, 0.75, 0.9))
    m.sphere(0.21, (0.3, 0.17, -0.02), 'orange', 'matte', seg=26, scale=(1.1, 0.8, 1))
    with m.node('head', (0, 0.3, 0.1)):
        with m.node('face', (0, HEAD, 0)):
            head(m)
    m.spare(*EYES)
    with m.node('wrap', (0.4, 0.15, 0)):
        way = curve((0.5, 0.14, -0.02), (0.62, 0.1, 0.52), (-0.12, 0.13, 0.62), 30)
        for k, p in enumerate(way):
            t = k / 30
            m.sphere(0.07 + 0.085 * math.sin(math.pi * min(1, t * 1.05)) ** 0.7, tuple(p), 'cream' if t > 0.72 else 'orange', 'matte', seg=22)


# ---------------------------------------------------------------- movements

def face(m, eyes='eyes', mouth='smile'):
    for n in EYES:
        sr.show(m, n, n == eyes)
    for n in MOUTHS:
        sr.show(m, n, n == mouth)


def start(m, **o):
    face(m, **o)
    for n in (*EXTRAS, 'wing_l', 'wing_r'):
        sr.show(m, n, False)
    sr.turn(m, 'all', (0, TURN, 0))


def swish(m, a, k=0.13):
    """The tail follows itself, each part a little later."""
    for i in range(4):
        sr.turn(m, f'tail_{i}', (0, 0.5 * k * math.sin(a - i * 0.7), k * math.sin(a - i * 0.7)))


def bump(t, a, b):
    """Up and down once between times a and b."""
    return math.sin(math.pi * (t - a) / (b - a)) if a < t < b else 0


def ramp(t, a, b):
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


def idle(m, i, n):
    a = math.tau * i / n
    start(m, eyes='eyes_shut' if i == 9 else 'eyes')
    swish(m, a, 0.15)
    sr.turn(m, 'head', (0.02 * math.sin(a), 0, -0.05 * math.sin(a)))
    if i in (4, 5):
        sr.turn(m, 'ear_l', (0, 0, -0.3 if i == 4 else 0.12))


def talk(m, i, n):
    start(m, mouth='mouth_o' if i % 2 == 0 else 'smile')
    sr.scale(m, 'mouth_o', (1, (0.6, 1.15, 0.8, 1.25)[i // 2 % 4], 1))
    a = math.tau * i / n
    swish(m, a, 0.12)
    sr.turn(m, 'head', (0.05 * math.sin(2 * a), 0, 0.07 * math.sin(a)))


def hop(m, i, n):
    t = i / (n - 1)
    start(m)
    y = math.sin(math.pi * t)
    sr.move(m, 'all', (0, 0.18 * y, 0))
    q = 1 + 0.05 * y - (0.06 if i in (0, n - 1) else 0)
    sr.scale(m, 'all', (2 - q, q, 2 - q))
    swish(m, 3 * t, 0.2 * y)


def cheer(m, i, n):
    """A spin in the air, then a little hop."""
    t = i / (n - 1)
    up, again = bump(t, 0.08, 0.62), bump(t, 0.66, 0.96)
    start(m, mouth='mouth_o' if t < 0.95 else 'smile')
    sr.turn(m, 'all', (0, TURN + math.tau * ramp(t, 0.08, 0.62), 0))
    sr.move(m, 'all', (0, 0.3 * up + 0.12 * again, 0))
    for s, a in ((1, 'arm_l'), (-1, 'arm_r')):
        sr.turn(m, a, (-1.5 * max(up, again), 0, 0.5 * s * max(up, again)))
    swish(m, 9 * t, 0.2)


def scratch(m, i, n):
    """His back leg goes to his ear, as fast as it can."""
    t = i / (n - 1)
    k = ramp(t, 0, 0.2) * (1 - ramp(t, 0.82, 1))
    j = k * (0.16 if i % 2 else -0.16)
    start(m, eyes='eyes_shut' if k > 0.5 else 'eyes')
    sr.turn(m, 'head', (0, 0, -0.3 * k + 0.25 * j))
    sr.move(m, 'back_l', (0.2 * k, 0.42 * k + 0.35 * j, 0.24 * k))
    sr.turn(m, 'back_l', (-1.9 * k, 0, 0.45 * k))
    sr.turn(m, 'ear_l', (0, 0, -0.9 * j))
    swish(m, 6 * t, 0.12)


def sniff(m, i, n):
    """Leans to something interesting. His nose goes."""
    t = i / (n - 1)
    k = ramp(t, 0, 0.3) * (1 - ramp(t, 0.8, 1))
    start(m)
    sr.turn(m, 'all', (0.2 * k, TURN + 0.1 * k, 0))
    sr.turn(m, 'head', (0.12 * k + (0.05 * k if i % 2 else 0), 0, 0.1 * k))
    swish(m, 8 * t, 0.16)


def tail_chase(m, i, n):
    """Once round after his own tail, then he sits down, surprised."""
    t = i / (n - 1)
    r = ramp(t, 0.05, 0.72)
    going = 0.05 < t < 0.72
    start(m, mouth='mouth_o' if t > 0.5 else 'smile')
    sr.turn(m, 'all', (0, TURN - math.tau * 2 * r, 0))
    sr.move(m, 'all', (0, 0.07 * abs(math.sin(9 * t)) if going else 0, 0))
    k = ramp(t, 0, 0.12) * (1 - ramp(t, 0.75, 0.95))
    sr.turn(m, 'head', (0, 0.7 * k, 0))
    for q in range(4):
        sr.turn(m, f'tail_{q}', (0, -0.3 * k, 0))
    if t > 0.75:
        sr.turn(m, 'head', (0, 0, 0.16 * math.sin(16 * t) * (1 - t) * 4))


def sneeze_leaf(m, i, n):
    """Ah, ah... choo! Three leaves fly out."""
    t = i / (n - 1)
    back, out = ramp(t, 0, 0.3) * (1 - ramp(t, 0.34, 0.42)), ramp(t, 0.34, 0.42) * (1 - ramp(t, 0.55, 0.8))
    start(m, eyes='eyes_shut' if 0.12 < t < 0.62 else 'eyes', mouth='mouth_o' if 0.12 < t < 0.55 else 'smile')
    sr.turn(m, 'head', (-0.3 * back + 0.3 * out, 0, 0))
    sr.scale(m, 'all', (1 + 0.05 * out, 1 - 0.07 * out, 1 + 0.05 * out))
    swish(m, 0, 0)
    for k in range(4):
        sr.turn(m, f'tail_{k}', (0, 0, -0.16 * out))
    fly = (t - 0.36) / 0.6
    for k, (x, up) in enumerate(((0.35, 0.2), (0.05, 0.34), (-0.3, 0.12))):
        if 0 < fly < 1:
            sr.show(m, f'leaf_{k}')
            sr.move(m, f'leaf_{k}', (x * fly ** 0.6 * 1.5, up * math.sin(math.pi * fly) - 0.62 * fly * fly, 0.25 * fly ** 0.5))
            sr.turn(m, f'leaf_{k}', (0.6 * fly, 3 * fly * (k - 1.3), 4 * fly * (1.4 - k)))
            sr.scale(m, f'leaf_{k}', min(1, 6 * fly) * min(1, 5 * (1 - fly)))


def butterfly_chase(m, i, n):
    """After a butterfly, far away and back again, and it is on his nose."""
    t = i / (n - 1)
    away = ramp(t, 0.12, 0.42) * (1 - ramp(t, 0.5, 0.78))
    out = t < 0.46
    start(m, mouth='mouth_o' if out else 'smile')
    on = [sr.show(m, x) for x in ('butterfly', 'wing_l', 'wing_r')]
    del on
    sr.turn(m, 'all', (0, TURN + (-1.75 if out else 1.4) * (ramp(t, 0, 0.14) if out else 1 - ramp(t, 0.72, 0.86)), 0))
    k = 1 - 0.985 * away
    sr.scale(m, 'all', k)
    sr.move(m, 'all', (-0.62 * away, 0.5 * away + 0.12 * k * abs(math.sin(26 * t)) * (0.08 < t < 0.8), 0))
    flap = 0.9 * abs(math.sin(i * 1.9)) if t < 0.86 else 0.35 * abs(math.sin(i * 0.8))
    sr.turn(m, 'wing_l', (0, -flap, 0))
    sr.turn(m, 'wing_r', (0, flap, 0))
    if out:
        sr.move(m, 'butterfly', (0, 0.16 + 0.05 * math.sin(i * 1.3), 0.04))
    if t > 0.86:
        sr.turn(m, 'head', (0.05, 0, 0.07 * math.sin(i)))
    swish(m, 14 * t, 0.2)


def sleep(m, i, n):
    a = math.tau * i / n
    face(m, eyes='eyes_shut')
    sr.turn(m, 'all', (0, TURN, 0))
    b = 0.5 - 0.5 * math.cos(a)
    sr.move(m, 'all', (-0.02, 0.05, 0))
    sr.scale(m, 'all', (1 + 0.012 * b, 1 + 0.03 * b, 1))
    sr.move(m, 'face', (-0.08, 0.36 - HEAD + 0.012 * b, 0.2))
    sr.turn(m, 'face', (0.12, 0, 0.12))

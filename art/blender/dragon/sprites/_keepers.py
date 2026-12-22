"""B1 to B6: the Keepers. Big round toys with one costume each. They look round at us from the side they
walk to (right). Each has the same little films, named after what they do, and a portrait."""
import math
import os
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, ease, eyes, mix, shut_eyes, smile, tube  # noqa: E402

SIDE = 0.62


def swirls(m, x, y, z, r, name='swirl'):
    """Dizzy eyes."""
    with m.node(name, (0, y, z)):
        for s in (-1, 1):
            m.sphere(r, (s * x, y, z), 'white', 'shiny', seg=18, scale=(0.9, 1.05, 0.5))
            tube(m, [(s * x + (0.1 + 0.11 * k) * r * math.cos(k), y + (0.1 + 0.11 * k) * r * math.sin(k), z + r * 0.52) for k in [j * 0.5 for j in range(13)]], r * 0.09, 'ink', 'matte', seg=6)


def face(m, x, y, z, r, mouth, col='ink', splay=0.2):
    """Open, shut and dizzy eyes in one place; a smile and an O. mouth: (y, z, width)."""
    eyes(m, x, y, z, r=r, splay=splay, name='eyes')
    shut_eyes(m, x, y, z + r * 0.3, w=r * 0.75)
    swirls(m, x, y, z, r)
    my, mz, w = mouth
    with m.node('smile', (0, my, mz)):
        smile(m, 0, my, mz, w, w * 0.45, w * 0.11, col, w * 0.3)
    with m.node('ooh', (0, my, mz)):
        m.sphere(w * 0.55, (0, my, mz - w * 0.1), 'brick_dark', 'matte', seg=14, scale=(1, 1.05, 0.4))
    m.spare('eyes', 'shut', 'swirl', 'smile', 'ooh')


def look(m, eye='eyes', mouth='smile'):
    for e in ('eyes', 'shut', 'swirl'):
        sr.show(m, e, e == eye)
    for e in ('smile', 'ooh'):
        sr.show(m, e, e == mouth)


def ring_of_stars(m, y, r):
    with m.node('stars', (0, y, 0)):
        for k in range(4):
            a = TAU * k / 4
            at = (r * math.sin(a), y, r * math.cos(a))
            m.star(0.13, 0.06, at, 'yellow', 'orange', 'shiny', rot=(0, a, 0))
    m.spare('stars')


def puffs(m, x, y, z, name='breath'):
    with m.node(name, (x, y, z)):
        for dx, dy, r in ((0.05, 0, 0.09), (0.22, 0.05, 0.13), (0.45, 0.02, 0.17)):
            m.sphere(r, (x + dx * 0.4, y + dy, z + dx), 'white', 'matte', seg=14)
    m.spare(name)


# ---------------------------------------------------------------- the six

def bristle(m):
    for n, s in (('l', 1), ('r', -1)):
        with m.node(f'leg_{n}', (0.32 * s, 0.25, 0.05)):
            m.sphere(0.2, (0.32 * s, 0.12, 0.1), 'peach', 'toy', seg=18, scale=(1, 0.6, 1.25))
    with m.node('body', (0, 0.1, 0)):
        m.sphere(0.72, (0, 0.78, 0), 'oak', 'toy', seg=34, scale=(1.05, 0.95, 0.95))
        m.sphere(0.56, (0, 0.66, 0.24), 'peach', 'toy', seg=28, scale=(0.98, 0.95, 0.86))
        for ring, (t, n) in enumerate(((0.35, 5), (0.75, 9), (1.15, 12), (1.55, 12))):
            for k in range(n):
                a = -math.pi * 0.5 + math.pi * 2 * (k + 0.5 * (ring % 2)) / n
                d = (math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), -math.cos(t))
                if ring == 3 and d[1] < -0.55:
                    continue
                p = (0.73 * d[0], 0.78 + 0.68 * d[1], 0.68 * d[2])
                q = (0.98 * d[0], 0.8 + 0.92 * d[1], 0.9 * d[2] - 0.05)
                tube(m, [p, q], 0.075, 'wood', 'toy', seg=10)
                m.sphere(0.078, q, mix('wood', 'oak', 0.4), 'toy', seg=12)
        for n, s in (('l', 1), ('r', -1)):
            with m.node(f'arm_{n}', (0.55 * s, 0.75, 0.25)):
                m.sphere(0.15, (0.66 * s, 0.6, 0.34), 'peach', 'toy', seg=16, scale=(0.85, 1.3, 0.85), rot=(0, 0, 0.4 * s))
        m.sphere(0.115, (0, 0.86, 0.79), 'ink', 'shiny', seg=18)
        m.sphere(0.03, (-0.035, 0.905, 0.88), 'white', 'shiny', seg=8)
        for s in (-1, 1):
            tube(m, [(0.03 * s, 0.74, 0.79), (0.16 * s, 0.7, 0.77), (0.28 * s, 0.75, 0.7), (0.33 * s, 0.84, 0.64)], 0.045, 'wood', 'toy', seg=10)
            m.sphere(0.09, (0.36 * s, 0.74, 0.62), 'pink', 'matte', seg=14, scale=(1, 0.75, 0.4), rot=(0, 0.5 * s, 0))
        face(m, 0.2, 1.05, 0.66, 0.15, (0.58, 0.75, 0.12), 'brick_dark')
        with m.node('hat', (0, 1.3, 0.1)):
            m.lathe([(0.5, 0), (0.49, 0.14), (0.38, 0.32), (0.18, 0.43), (0.02, 0.45)], (0, 1.27, 0.12), 'silver', 'metal', seg=30, sharp=80)
            m.torus(0.5, 0.05, (0, 1.29, 0.12), 'steel', 'metal', seg=30, rseg=8, rot=(math.pi / 2, 0, 0))
            for k in range(5):
                m.sphere(0.11 - 0.008 * k, (0, 1.74 + 0.1 * math.sin(k * 0.8), 0.18 - 0.14 * k), 'red', 'fabric', seg=14)
    with m.node('ball', (0, 0.78, 0)):
        m.sphere(0.72, (0, 0.78, 0), 'oak', 'toy', seg=30)
        for j in range(26):
            y = 1 - 2 * (j + 0.5) / 26
            a, r = j * 2.39996, math.sqrt(1 - y * y)
            d = (r * math.cos(a), y, r * math.sin(a))
            tube(m, [(0.68 * d[0], 0.78 + 0.68 * d[1], 0.68 * d[2]), (0.86 * d[0], 0.78 + 0.86 * d[1], 0.86 * d[2])], 0.08, 'wood', 'toy', seg=10)
            m.sphere(0.083, (0.86 * d[0], 0.78 + 0.86 * d[1], 0.86 * d[2]), mix('wood', 'oak', 0.4), 'toy', seg=12)
    ring_of_stars(m, 1.95, 0.62)
    m.spare('ball')


def pinchy(m):
    for s in (-1, 1):
        for k in range(3):
            with m.node(f'leg{k}{"l" if s > 0 else "r"}', (0.6 * s, 0.42, 0.2 - 0.25 * k)):
                x, z = 0.6 * s, 0.25 - 0.25 * k
                tube(m, [(x, 0.42, z), (x + 0.3 * s, 0.4, z + 0.04), (x + 0.42 * s, 0.08, z + 0.06)], 0.07, 'red', 'toy', seg=10)
    with m.node('body', (0, 0.3, 0)):
        m.sphere(0.8, (0, 0.62, 0), 'red', 'toy', seg=34, scale=(1.12, 0.6, 0.78))
        m.sphere(0.72, (0, 0.5, 0.12), 'peach', 'toy', seg=30, scale=(1.08, 0.5, 0.78))
        for x, y, r in ((-0.5, 0.95, 0.07), (0.45, 0.98, 0.08), (0.62, 0.8, 0.05), (-0.68, 0.78, 0.05)):
            m.sphere(r, (x, y, 0.36), mix('red', 'pink', 0.6), 'toy', seg=12, scale=(1, 0.8, 0.5))
        tube(m, [(-0.75, 0.76, 0.32), (-0.35, 0.6, 0.62), (0.2, 0.38, 0.68), (0.55, 0.26, 0.5)], 0.06, 'pink', 'fabric', seg=10)
        for n, s in (('l', 1), ('r', -1)):
            with m.node(f'claw_{n}', (0.72 * s, 0.62, 0.25)):
                tube(m, [(0.72 * s, 0.62, 0.25), (1.0 * s, 0.66, 0.38), (1.08 * s, 0.86, 0.42)], 0.085, 'red', 'toy', seg=10)
                m.sphere(0.27, (1.1 * s, 1.08, 0.44), 'red', 'shiny', seg=22, scale=(1, 1.08, 0.72))
                for t in (-1, 1):
                    m.sphere(0.15, (1.1 * s + 0.15 * t, 1.36 + (0.03 if t == s else -0.03), 0.44), 'red', 'shiny', seg=18, scale=(0.72, 1.25, 0.72), rot=(0, 0, -0.25 * t))
        for s in (-1, 1):
            tube(m, [(0.2 * s, 0.98, 0.3), (0.24 * s, 1.24, 0.32)], 0.05, 'red', 'toy', seg=10)
            for k in range(3):
                tube(m, [((0.25 + 0.1 * (k - 0.4)) * s, 1.53, 0.42), ((0.25 + 0.17 * (k - 0.2)) * s, 1.65, 0.45)], 0.014, 'ink', 'matte', seg=6)
            m.sphere(0.09, (0.42 * s, 0.68, 0.62), 'pink', 'matte', seg=14, scale=(1.1, 0.7, 0.4), rot=(0, 0.45 * s, 0))
        face(m, 0.24, 1.38, 0.34, 0.17, (0.6, 0.71, 0.15), 'brick_dark', 0.1)
        with m.node('hat', (0, 1.05, 0.05)):
            m.cyl(0.27, 0.24, 0.13, (0, 1.12, 0.02), 'yellow', 'shiny', seg=24, bevel=0.02)
            for k in range(6):
                a = TAU * (k + 0.5) / 6
                m.cone(0.09, 0.2, (0.23 * math.sin(a), 1.26, 0.02 + 0.23 * math.cos(a)), 'yellow', 'shiny', seg=12)
                m.sphere(0.04, (0.23 * math.sin(a), 1.37, 0.02 + 0.23 * math.cos(a)), 'teal', 'shiny', seg=10)
    puffs(m, 0, 0.62, 0.8)


def brrr(m):
    for n, s in (('l', 1), ('r', -1)):
        with m.node(f'leg_{n}', (0.4 * s, 0.35, 0.05)):
            m.sphere(0.32, (0.42 * s, 0.25, 0.12), 'white', 'matte', seg=22, scale=(1, 0.8, 1.25))
            m.sphere(0.15, (0.42 * s, 0.24, 0.5), 'sky', 'matte', seg=14, scale=(1, 1, 0.3))
    with m.node('body', (0, 0.2, 0)):
        m.sphere(0.88, (0, 0.98, 0), 'white', 'matte', seg=36, scale=(1.02, 1.0, 0.85))
        m.sphere(0.62, (0, 0.85, 0.32), 'glass', 'matte', seg=28, scale=(0.95, 0.95, 0.78))
        for n, s in (('l', 1), ('r', -1)):
            with m.node(f'arm_{n}', (0.72 * s, 1.35, 0.1)):
                m.sphere(0.27, (0.88 * s, 1.02, 0.2), 'white', 'matte', seg=22, scale=(0.85, 1.65, 0.9), rot=(0, 0, 0.32 * s))
        with m.node('head', (0, 1.6, 0.05)):
            m.sphere(0.6, (0, 1.95, 0.1), 'white', 'matte', seg=32, scale=(1.08, 0.94, 0.95))
            for s in (-1, 1):
                m.sphere(0.2, (0.48 * s, 2.4, 0.0), 'white', 'matte', seg=20, scale=(1, 1, 0.65))
                m.sphere(0.11, (0.48 * s, 2.39, 0.1), 'pink', 'matte', seg=14, scale=(1, 1, 0.5))
                m.sphere(0.12, (0.4 * s, 1.82, 0.53), 'sky', 'matte', seg=14, scale=(1.05, 0.75, 0.4), rot=(0, 0.6 * s, 0))
            m.sphere(0.27, (0, 1.8, 0.56), 'white', 'matte', seg=22, scale=(1.1, 0.75, 0.8))
            m.sphere(0.1, (0, 1.9, 0.76), 'ink', 'shiny', seg=16, scale=(1.25, 0.85, 0.8))
            face(m, 0.22, 2.03, 0.59, 0.115, (1.74, 0.77, 0.12), 'ink')
            m.torus(0.5, 0.13, (0, 1.5, 0.08), 'red', 'fabric', seg=34, rseg=12, rot=(math.pi / 2 - 0.12, 0, 0), )
            with m.node('scarf', (-0.3, 1.48, 0.5)):
                m.box(0.24, 0.72, 0.1, (-0.3, 1.14, 0.68), 'red', 'fabric', bevel=0.04, rot=(-0.12, 0, 0.12))
                for k in range(3):
                    m.box(0.055, 0.12, 0.07, (-0.355 + 0.08 * k, 0.75, 0.72), 'butter', 'fabric', bevel=0.02, rot=(-0.12, 0, 0.12))
                m.box(0.245, 0.09, 0.11, (-0.28, 0.93, 0.7), 'butter', 'fabric', bevel=0.03, rot=(-0.12, 0, 0.12))
    puffs(m, 0, 1.74, 0.8)


def croak(m):
    for n, s in (('l', 1), ('r', -1)):
        with m.node(f'leg_{n}', (0.6 * s, 0.4, -0.05)):
            m.sphere(0.36, (0.62 * s, 0.36, -0.05), 'green', 'toy', seg=22, scale=(0.75, 0.95, 1.1))
            m.sphere(0.2, (0.72 * s, 0.09, 0.28), 'green', 'toy', seg=18, scale=(1.15, 0.42, 1.5))
    with m.node('body', (0, 0.1, 0)):
        m.sphere(0.78, (0, 0.7, 0), 'green', 'toy', seg=34, scale=(1.08, 0.86, 0.86))
        m.sphere(0.6, (0, 0.5, 0.26), 'cream', 'toy', seg=28, scale=(1.05, 0.8, 0.78))
        for n, s in (('l', 1), ('r', -1)):
            with m.node(f'arm_{n}', (0.55 * s, 0.6, 0.4)):
                m.sphere(0.13, (0.62 * s, 0.36, 0.52), 'green', 'toy', seg=16, scale=(0.85, 1.75, 0.85), rot=(-0.2, 0, 0.2 * s))
                m.sphere(0.13, (0.67 * s, 0.13, 0.6), 'green', 'toy', seg=16, scale=(1.2, 0.5, 1.2))
        for s in (-1, 1):
            m.prism([(0.05 * s, 0.36), (0.42 * s, 0.5), (0.36 * s, 0.24)][::s], 0.05, (0, 0, 0.72), 'white', 'fabric', bevel=0.015)
            m.sphere(0.26, (0.34 * s, 1.27, 0.24), 'green', 'toy', seg=20)
            with m.node(f'cheek_{"l" if s > 0 else "r"}', (0.5 * s, 0.75, 0.45)):
                m.sphere(0.14, (0.54 * s, 0.78, 0.5), 'pink', 'matte', seg=16, scale=(1.05, 0.8, 0.5), rot=(0, 0.6 * s, 0))
        m.sphere(0.05, (0, 0.37, 0.76), 'yellow', 'shiny', seg=12)
        face(m, 0.34, 1.3, 0.42, 0.2, (0.72, 0.72, 0.34), 'leaf', 0.12)
        with m.node('bigmouth', (0, 0.72, 0.6)):
            m.sphere(0.3, (0, 0.72, 0.58), 'brick_dark', 'matte', seg=22, scale=(1.25, 0.72, 0.4))
            m.sphere(0.17, (0, 0.66, 0.68), 'pink', 'toy', seg=18, scale=(1.2, 0.55, 0.6))
        with m.node('tongue', (0, 0.62, 0.7)):
            m.sphere(0.13, (0.05, 0.48, 0.83), 'pink', 'toy', seg=18, scale=(1, 1.75, 0.5), rot=(-0.12, 0, 0.1))
        with m.node('hat', (0, 1.38, 0.05)):
            m.cyl(0.38, 0.34, 0.2, (0, 1.52, 0.05), 'navy', 'fabric', seg=28, bevel=0.03)
            m.cyl(0.5, 0.44, 0.15, (0, 1.68, 0.03), 'white', 'fabric', seg=30, bevel=0.05)
            m.sphere(0.36, (0, 1.44, 0.24), 'ink', 'shiny', seg=24, scale=(0.95, 0.16, 0.95))
            m.star(0.12, 0.05, (0, 1.55, 0.42), 'yellow', 'orange', 'shiny')
    m.spare('bigmouth', 'tongue')
    ring_of_stars(m, 1.98, 0.6)


def spore(m):
    with m.node('body', (0, 0, 0)):
        m.lathe([(0.02, 0.0), (0.42, 0.02), (0.5, 0.18), (0.47, 0.6), (0.42, 1.1), (0.45, 1.45)], (0, 0, 0), 'cream', 'matte', seg=32, sharp=80)
        for n, s in (('l', 1), ('r', -1)):
            with m.node(f'arm_{n}', (0.42 * s, 0.85, 0.05)):
                m.sphere(0.13, (0.54 * s, 0.66, 0.12), 'cream', 'matte', seg=16, scale=(0.85, 1.6, 0.85), rot=(0, 0, 0.35 * s))
            m.sphere(0.13, (0.2 * s, 0.05, 0.3), 'wood', 'toy', seg=16, scale=(1, 0.55, 1.4))
        # A cotton-wool beard, and a moustache over it
        for x, y, r in ((0, 0.62, 0.2), (-0.17, 0.72, 0.17), (0.17, 0.72, 0.17), (-0.09, 0.48, 0.15), (0.09, 0.48, 0.15), (0, 0.36, 0.12), (-0.3, 0.86, 0.12), (0.3, 0.86, 0.12)):
            m.sphere(r, (x, y, 0.38 - 0.25 * abs(x)), 'white', 'matte', seg=18, scale=(1, 1, 0.65))
        for s in (-1, 1):
            m.sphere(0.1, (0.1 * s, 0.9, 0.5), 'white', 'matte', seg=16, scale=(1.35, 0.7, 0.6), rot=(0, 0, -0.3 * s))
            m.prism([(0.02 * s, 0.24), (0.2 * s, 0.33), (0.2 * s, 0.13)][::s], 0.07, (0, 0, 0.5), 'teal', 'fabric', bevel=0.02)
        m.sphere(0.05, (0, 0.23, 0.54), 'teal', 'fabric', seg=12)
        m.sphere(0.075, (0, 1.02, 0.5), 'pink', 'matte', seg=16)
        face(m, 0.17, 1.2, 0.37, 0.12, (0.77, 0.54, 0.09), 'brick_dark')
        with m.node('glasses', (0, 1.2, 0.5)):
            for s in (-1, 1):
                m.torus(0.155, 0.02, (0.175 * s, 1.2, 0.5), 'silver', 'metal', seg=28, rseg=8, rot=(0, 0.2 * s, 0))
            tube(m, [(-0.03, 1.22, 0.53), (0, 1.24, 0.54), (0.03, 1.22, 0.53)], 0.016, 'silver', 'metal', seg=6)
        with m.node('cap', (0, 1.35, 0)):
            m.lathe([(0.44, 1.4), (0.84, 1.38), (0.92, 1.5), (0.8, 1.88), (0.5, 2.18), (0.2, 2.31), (0.02, 2.33)], (0, 0, 0), 'purple', 'toy', seg=40, sharp=80)
            m.lathe([(0.43, 1.42), (0.84, 1.36)], (0, 0, 0), 'lilac', 'matte', seg=36, sharp=80, ends=(False, False))
            for a, t, r in ((0.0, 1.95, 0.17), (0.75, 1.72, 0.13), (-0.8, 1.7, 0.15), (1.7, 1.75, 0.15), (-1.7, 1.85, 0.13), (0.4, 2.2, 0.1), (-0.45, 2.17, 0.09), (3.0, 1.8, 0.16)):
                rr = 0.92 * math.sqrt(max(0.05, 1 - ((t - 1.45) / 0.9) ** 2))
                m.sphere(r, (rr * math.sin(a), t, rr * math.cos(a)), 'butter', 'toy', seg=16, scale=(1, 0.95, 0.4), rot=(-(t - 1.45) * 1.1, a, 0))
    with m.node('zzz', (0.7, 2.2, 0.5)):
        for k, r in enumerate((0.07, 0.1, 0.13)):
            m.sphere(r, (0.55 + 0.17 * k, 1.35 + 0.24 * k, 0.75), 'glass', 'shiny', seg=14)
    m.spare('zzz')


def bluster(m):
    with m.node('body', (0, 0.8, 0)):
        for n, x, y, r in (('b0', 0, 0.85, 0.72), ('b1', -0.78, 0.72, 0.5), ('b2', 0.78, 0.72, 0.5), ('b3', -0.42, 1.16, 0.48), ('b4', 0.44, 1.16, 0.48), ('b5', -0.4, 0.45, 0.42), ('b6', 0.4, 0.45, 0.42)):
            m.sphere(r, (x, y, -0.05 * abs(x)), 'white', 'matte', seg=30, scale=(1, 1, 0.8))
        for s in (-1, 1):
            with m.node(f'cheek_{"l" if s > 0 else "r"}', (0.36 * s, 0.75, 0.45)):
                m.sphere(0.19, (0.4 * s, 0.76, 0.47), 'white', 'matte', seg=18, scale=(1, 0.95, 0.6))
                m.sphere(0.12, (0.42 * s, 0.76, 0.57), 'pink', 'matte', seg=16, scale=(1.05, 0.8, 0.4), rot=(0, 0.35 * s, 0))
            tube(m, [(0.02 * s, 0.73, 0.62), (0.17 * s, 0.68, 0.63), (0.31 * s, 0.7, 0.62), (0.38 * s, 0.82, 0.6), (0.31 * s, 0.88, 0.6)], 0.045, 'plum', 'toy', seg=10)
            with m.node(f'brow_{"l" if s > 0 else "r"}', (0.2 * s, 1.3, 0.55)):
                tube(m, [(0.1 * s, 1.28, 0.55), (0.22 * s, 1.33, 0.53), (0.32 * s, 1.29, 0.48)], 0.032, 'plum', 'toy', seg=8)
        face(m, 0.21, 1.04, 0.52, 0.15, (0.58, 0.6, 0.13), 'ink')
        with m.node('hat', (0, 1.5, 0.05)):
            m.lathe([(0.02, 1.5), (0.46, 1.5), (0.48, 1.54), (0.3, 1.58), (0.3, 1.95), (0.33, 2.02), (0.02, 2.03)], (0, 0, 0.05), 'plum', 'fabric', seg=32, sharp=50)
            m.cyl(0.313, 0.313, 0.1, (0, 1.64, 0.05), 'lilac', 'fabric', seg=32)
    with m.node('gust', (0, 0.58, 0.7)):
        for k, (y, l) in enumerate(((0.72, 0.8), (0.58, 1.1), (0.44, 0.75))):
            tube(m, [(0, y, 0.75), (0.02, y + 0.03, 0.75 + l * 0.5), (0, y, 0.75 + l)], 0.04, 'glass', 'shiny', seg=8)
    m.spare('gust')


# ---------------------------------------------------------------- what they do

def base(m):
    # Put back every part the film before showed or hid
    for name, hidden in m.as_built.items():
        m.part[name].hide_render = hidden
    sr.turn(m, 'all', (0, SIDE, 0)); look(m)


def squash(m, k):
    sr.scale(m, 'all', (1 + k * 0.5, 1 - k, 1 + k * 0.5))


def has(m, *names):
    return [n for n in names if n in m.part]


def idle(m, i, n):
    a = math.sin(TAU * i / n)
    squash(m, 0.025 * a)
    for w, s in (('arm_l', 1), ('arm_r', -1), ('claw_l', 1), ('claw_r', -1)):
        for p in has(m, w):
            sr.turn(m, p, (0, 0, 0.1 * s * a))
    if i == n - 2:
        look(m, 'shut')


def walk(m, i, n):
    a = TAU * i / n
    s = math.sin(a)
    sr.move(m, 'all', (0, 0.05 * abs(math.cos(a)), 0)); sr.turn(m, 'all', (0, SIDE, 0.05 * s))
    for p, k in (('leg_l', 1), ('leg_r', -1)):
        for q in has(m, p):
            sr.turn(m, q, (-0.6 * s * k, 0, 0)); sr.move(m, q, (0, 0.06 * max(0, s * k), 0))
    for k in range(3):
        for side, d in (('l', 1), ('r', -1)):
            for q in has(m, f'leg{k}{side}'):
                sr.turn(m, q, (0, 0, 0.35 * math.sin(a + k * 2.1 + d))); sr.move(m, q, (0, 0.05 * max(0, math.sin(a + k * 2.1 + d)), 0))
    for p, k in (('arm_l', -1), ('arm_r', 1)):
        for q in has(m, p):
            sr.turn(m, q, (-0.5 * s * k, 0, 0))


def tired(m, i, n, eye='swirl', stars=True):
    a = TAU * i / n
    squash(m, 0.09 + 0.04 * math.sin(a)); look(m, eye, 'ooh' if 'stars' not in m.part else 'smile')
    sr.turn(m, 'body', (0.05 * math.cos(a), 0, 0.09 * math.sin(a)))
    for q in has(m, 'stars'):
        sr.show(m, q); sr.turn(m, q, (0, TAU / 4 * i / n, 0))
    for q in has(m, 'breath'):
        sr.show(m, q, i % 4 < 2); sr.scale(m, q, 0.7 + 0.35 * (i % 4))
    for q, s in (('arm_l', 1), ('arm_r', -1)):
        for w in has(m, q):
            sr.turn(m, w, (-0.2, 0, -0.1 * s))
    for q, s in (('claw_l', 1), ('claw_r', -1)):
        for w in has(m, q):
            sr.turn(m, w, (0.75, 0, -0.7 * s))
    for q in has(m, 'tongue'):
        sr.show(m, q)


def hit(m, i, n):
    k = (1, 0.6, 0.3, 0.1)[i]
    squash(m, (0.3, -0.1, 0.06, 0)[i]); look(m, 'shut', 'ooh')
    for q in has(m, 'hat', 'cap'):
        sr.move(m, q, (0, 0.32 * k, 0)); sr.turn(m, q, (0, 0, 0.3 * k))


def talk(m, i, n):
    look(m, 'eyes', 'ooh' if i % 2 else 'smile'); squash(m, (0, -0.02, 0.02, -0.01)[i]); sr.turn(m, 'body', (0, 0, (0, 0.03, 0, -0.03)[i]))


def bow(m, i, n):
    """Takes off the hat and bows; it goes back on at the end."""
    t = math.sin(math.pi * min(1, (i + 1) / n))
    look(m, 'shut' if t > 0.5 else 'eyes'); sr.turn(m, 'body', (0.5 * ease(t), 0, 0))
    for q in has(m, 'hat'):
        sr.move(m, q, (0.55 * ease(t), 0.12 * t, 0.35 * t)); sr.turn(m, q, (0.3 * t, 0, -0.5 * t))
    for q in has(m, 'arm_l'):
        sr.turn(m, q, (-1.5 * t, 0, 0.9 * t))


def clap(m, i, n):
    a = TAU * i / n * 2
    look(m, 'shut' if i % 5 in (1, 2) else 'eyes'); sr.move(m, 'all', (0, 0.1 * abs(math.sin(a)), 0))
    sr.turn(m, 'claw_l', (0, 0, 0.35 * math.sin(a))); sr.turn(m, 'claw_r', (0, 0, -0.35 * math.sin(a)))
    sr.move(m, 'hat', (0, 0.12 * abs(math.cos(a)), 0))


def hug(m, i, n):
    t = ease(min(1, (i + 1) / 4))
    a = TAU * i / n * 2
    look(m, 'shut'); sr.turn(m, 'arm_l', (-0.5 * t, 0, 1.5 * t + 0.12 * math.sin(a))); sr.turn(m, 'arm_r', (-0.5 * t, 0, -1.5 * t - 0.12 * math.sin(a)))
    sr.turn(m, 'head', (0, 0, 0.1 * math.sin(a))); squash(m, 0.03 * math.sin(a))


def salute(m, i, n):
    t = ease(min(1, (i + 1) / 4))
    sr.turn(m, 'arm_l', (-2.6 * t, 0, 0.35 * t)); squash(m, -0.05 * t); look(m, 'shut' if i in (6, 7) else 'eyes')


def stretch(m, i, n):
    t = math.sin(math.pi * (i + 1) / (n + 1))
    look(m, 'shut' if 1 < i < 8 else 'eyes', 'ooh' if 1 < i < 7 else 'smile'); squash(m, -0.1 * t)
    sr.turn(m, 'arm_l', (0, 0, 2.3 * t)); sr.turn(m, 'arm_r', (0, 0, -2.3 * t)); sr.turn(m, 'body', (-0.12 * t, 0, 0))


def hat_trick(m, i, n):
    t = math.sin(math.pi * (i + 1) / n)
    look(m, 'shut'); squash(m, 0.04 * math.sin(TAU * i / n * 3))
    sr.move(m, 'hat', (0, 0.75 * t, 0)); sr.turn(m, 'hat', (0, 0, TAU * ease((i + 1) / n)))


def both(fn, **k):
    return lambda m, i, n: fn(m, i, n, **k)


def curl(m, i, n):
    t = (i + 1) / n
    sr.show(m, 'ball', i > 1); sr.show(m, 'body', i <= 1)
    for q in ('leg_l', 'leg_r', 'arm_l', 'arm_r', 'hat', 'eyes', 'smile'):
        sr.show(m, q, i <= 1)
    sr.scale(m, 'all', 1 - 0.12 * t if i <= 1 else (1.05, 1.0)[i - 2]); look(m, 'shut') if i <= 1 else [sr.show(m, e, False) for e in ('eyes', 'shut', 'smile', 'swirl', 'ooh')]


def roll(m, i, n):
    curl(m, 3, 4); sr.scale(m, 'all', 1); sr.turn(m, 'all', (0, 0, -TAU / 4 * i / n * 1.0)); sr.turn(m, 'ball', (0, 0, -TAU * i / n))
    sr.turn(m, 'all', (0, 0, 0))


def claws_up(m, i, n):
    t = (0.5, 1, 0.92, 1)[i]
    sr.turn(m, 'claw_l', (0, 0, 0.55 * t)); sr.turn(m, 'claw_r', (0, 0, -0.55 * t)); sr.move(m, 'claw_l', (0, 0.2 * t, 0)); sr.move(m, 'claw_r', (0, 0.2 * t, 0)); squash(m, -0.06 * t); look(m, 'eyes', 'ooh')


def blow(m, i, n):
    look(m, 'eyes', 'ooh'); sr.scale(m, 'body', (1, 1, 1 + (0, 0.05, 0.1, 0.04)[i])); sr.show(m, 'breath', i > 1); sr.scale(m, 'breath', 0.5 + 0.2 * i); sr.turn(m, 'body', (-0.08 + 0.05 * i, 0, 0))


def crouch(m, i, n):
    squash(m, (0.08, 0.16, 0.2)[i]); sr.turn(m, 'arm_l', (0.6, 0, 0)); sr.turn(m, 'arm_r', (0.6, 0, 0))


def leap(m, i, n):
    squash(m, -0.07); a = 0.12 * math.sin(TAU * i / n)
    sr.turn(m, 'arm_l', (-0.3, 0, 2.0 + a)); sr.turn(m, 'arm_r', (-0.3, 0, -2.0 - a)); sr.turn(m, 'leg_l', (0.5 + a, 0, 0)); sr.turn(m, 'leg_r', (0.3 - a, 0, 0)); look(m, 'eyes', 'ooh')


def land(m, i, n):
    squash(m, (0.32, 0.2, 0.07)[i]); look(m, 'shut'); sr.turn(m, 'arm_l', (0, 0, 0.9)); sr.turn(m, 'arm_r', (0, 0, -0.9))


def hop(m, i, n):
    squash(m, (0.18, -0.12, -0.06, 0.14)[i])
    if i in (1, 2):
        sr.turn(m, 'leg_l', (0.9, 0, 0)); sr.turn(m, 'leg_r', (0.9, 0, 0)); sr.turn(m, 'arm_l', (0.6, 0, 0)); sr.turn(m, 'arm_r', (0.6, 0, 0))


def aim(m, i, n):
    k = (0.5, 1, 0.85, 1)[i]
    for q in ('cheek_l', 'cheek_r'):
        sr.scale(m, q, 1 + 0.9 * k)
    squash(m, 0.06 * k); sr.scale(m, 'eyes', (1, 0.55, 1)); look(m, 'eyes', 'smile'); sr.turn(m, 'body', (-0.12 * k, 0, 0))


def lick(m, i, n):
    look(m, 'eyes', 'none'); sr.show(m, 'bigmouth'); sr.turn(m, 'body', (0.16, 0, 0)); sr.scale(m, 'bigmouth', (0.7, 1.05, 1, 1)[i])


def vanish(m, i, n):
    sr.scale(m, 'all', ((1.08, 1.12, 0.9, 0.5)[i], (0.85, 0.5, 0.22, 0.06)[i], (1.08, 1.12, 0.9, 0.5)[i])); look(m, 'shut')


def appear(m, i, n):
    sr.scale(m, 'all', ((0.7, 0.92, 1.0, 1.0)[i], (0.3, 0.8, 1.12, 1.0)[i], (0.7, 0.92, 1.0, 1.0)[i])); look(m, 'eyes', 'ooh' if i < 3 else 'smile')


def toss(m, i, n):
    sr.scale(m, 'cap', ((1.1, 0.92, 1.05, 1)[i], (0.78, 1.2, 0.95, 1)[i], (1.1, 0.92, 1.05, 1)[i])); sr.turn(m, 'arm_l', (0, 0, 1.7)); sr.turn(m, 'arm_r', (0, 0, -1.7)); look(m, 'eyes', 'ooh')


def sleepy(m, i, n):
    a = TAU * i / n
    look(m, 'shut', 'ooh' if i % 8 < 3 else 'smile'); sr.turn(m, 'body', (0.12 + 0.08 * math.sin(a), 0, 0.06)); sr.move(m, 'glasses', (0, -0.09, 0.05)); sr.turn(m, 'glasses', (0, 0, 0.14))
    sr.show(m, 'zzz'); sr.move(m, 'zzz', (0, 0.1 * i / n, 0)); sr.scale(m, 'zzz', 0.75 + 0.35 * (i + 1) / n)


def float_(m, i, n):
    a = TAU * i / n
    sr.scale(m, 'body', (1 + 0.03 * math.sin(a), 1 - 0.03 * math.sin(a), 1)); sr.turn(m, 'hat', (0, 0, 0.05 * math.cos(a))); look(m, 'shut' if i == 6 else 'eyes')


def gust(m, i, n):
    k = 0.85 + 0.15 * math.sin(TAU * i / n)
    for q in ('cheek_l', 'cheek_r'):
        sr.scale(m, q, 1 + 0.85 * k)
    look(m, 'eyes', 'ooh'); sr.scale(m, 'eyes', (1, 0.7, 1)); sr.show(m, 'gust'); sr.scale(m, 'gust', (1, 1, 0.8 + 0.3 * (i % 3) / 2)); sr.turn(m, 'hat', (-0.2 * k, 0, 0))
    for q, s in (('brow_l', 1), ('brow_r', -1)):
        sr.turn(m, q, (0, 0, 0.35 * s)); sr.move(m, q, (0, -0.05, 0))


def puffed(m, i, n):
    a = TAU * i / n
    look(m, 'shut', 'ooh' if i % 4 < 2 else 'smile'); squash(m, 0.16 + 0.05 * math.sin(a)); sr.turn(m, 'hat', (0, 0, 0.35)); sr.move(m, 'hat', (-0.1, -0.05, 0))


def sink(m, i, n):
    squash(m, (-0.05, 0.02, 0.18, 0.12)[i]); look(m, 'shut', 'ooh'); sr.turn(m, 'hat', (0, 0, 0.1 * i))


P = sr.pose
COMMON = {'idle': P(8, idle, 6), 'hit': P(4, hit, 10, False), 'talk': P(4, talk, 6)}
FILMS = {
    'bristle': {**COMMON, 'walk': P(8, walk, 10), 'curl': P(4, curl, 10, False), 'roll': P(4, roll, 14), 'dizzy': P(8, tired, 7), 'give_up': P(10, bow, 6, False)},
    'pinchy': {**COMMON, 'scuttle': P(8, walk, 12), 'claws_up': P(4, claws_up, 8, False), 'blow': P(4, blow, 7), 'rest': P(8, both(tired, eye='shut'), 6), 'give_up': P(10, clap, 8)},
    'brrr': {**COMMON, 'crouch': P(3, crouch, 8, False), 'leap': P(4, leap, 8), 'land': P(3, land, 10, False), 'pant': P(8, both(tired, eye='shut'), 6), 'give_up': P(10, hug, 7)},
    'croak': {**COMMON, 'hop': P(4, hop, 9, False), 'aim': P(4, aim, 7, False), 'lick': P(4, lick, 12, False), 'tired': P(8, tired, 6), 'give_up': P(10, salute, 6, False)},
    'spore': {**COMMON, 'vanish': P(4, vanish, 13, False), 'appear': P(4, appear, 12, False), 'toss': P(4, toss, 8, False), 'sleepy': P(8, sleepy, 5), 'give_up': P(10, stretch, 6, False)},
    'bluster': {**COMMON, 'float': P(8, float_, 6), 'gust': P(6, gust, 9), 'land': P(4, sink, 8, False), 'puffed': P(8, puffed, 6), 'give_up': P(10, hat_trick, 7)},
}
#          width, height, and how big to draw them so they fill the box the game gives them
SIZE = {'bristle': (2.75, 2.75, 1.0), 'pinchy': (3.75, 2.5, 1.0), 'brrr': (3.35, 3.1, 1.0), 'croak': (2.7, 2.6, 1.0), 'spore': (2.6, 2.95, 1.0), 'bluster': (3.7, 2.95, 0.96)}
HEAD = {'bristle': (0.98, 2.1), 'pinchy': (0.92, 2.3), 'brrr': (1.85, 1.9), 'croak': (1.05, 2.1), 'spore': (1.45, 2.2), 'bluster': (1.2, 2.4)}


def pictures(who):
    sr.group(f'keeper-{who}', light='daytime' if who == 'bluster' else 'cosy')
    m = sr.model(f'keeper_{who}', globals()[who])
    m.as_built = {n: ob.hide_render for n, ob in m.part.items()}
    w, h, k = SIZE[who]
    sr.setup_sprite_scene(round(w * 104 * k), w, h, angle='side', outline=True, origin=(0.5, 0.08))

    def from_side(fn):
        return lambda m, i, n: (base(m), fn(m, i, n))
    sr.render_actions(m, {a: {**p, 'fn': from_side(p['fn'])} for a, p in FILMS[who].items()})
    y, size = HEAD[who]
    sr.setup_sprite_scene(256, size, size, angle='front', outline=True, origin=(0.5, 0.5))
    base(m); sr.turn(m, 'all', (0, 0.25, 0)); sr.move(m, 'all', (0, -y, 0))
    sr.render_still(m, 'portrait')
    sr.finish()

"""Finds and puffs. All yellow things here are for collecting; an orange rim means "careful".

Nodes: flame_heart full and empty (one shows); puff_cloud white and blue (one shows)."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _tower import FLAT  # noqa: E402


def ember(m):
    """A soft-edged gem standing on its point, brightest in the middle."""
    m.lathe([(0, -0.2), (0.055, -0.165), (0.14, -0.02), (0.145, 0.02), (0.06, 0.16), (0, 0.2)], (0, 0, 0), 'orange', 'glow', seg=8, sharp=25)
    m.lathe([(0, -0.13), (0.1, 0.0), (0, 0.13)], (0, 0.015, 0.062), 'yellow', 'glow', seg=8, sharp=80)
    m.sphere(0.024, (-0.045, 0.075, 0.13), 'white', 'glow', seg=5)


def heart(m):
    def outline(k):
        pts = []
        n = m.d(20, 14)
        for i in range(n):
            t = math.tau * i / n
            x = 0.0148 * 16 * math.sin(t) ** 3
            y = 0.0148 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
            # The tops of the heart lick upwards like two little flames
            if y > 0.12:
                y += 0.55 * (y - 0.12)
                x += 0.02 * math.copysign(1, x)
            pts.append((x * k, y * k))
        return pts
    with m.node('full'):
        m.prism(outline(1), 0.13, (0, 0, 0), 'orange', 'glow', bevel=0.035, segs=1)
        m.prism(outline(0.55), 0.17, (0, -0.03, 0), 'yellow', 'glow', bevel=0.025, segs=1)
    with m.node('empty'):
        m.prism(outline(1), 0.1, (0, 0, 0), 'silver', bevel=0.03, segs=1)
    m.spare('empty')


def puff(m):
    for name, a, b in (('white', 'white', 'butter'), ('blue', 'sky', 'white')):
        with m.node(name):
            m.sphere(0.21, (0, 0, 0.03), a, 'glow', seg=9)
            for x, y, z, r in ((0.17, -0.03, -0.05, 0.15), (-0.16, -0.05, -0.04, 0.16), (0.02, 0.13, -0.06, 0.15), (0.0, -0.02, -0.26, 0.09)):
                m.sphere(r, (x, y, z), a, 'glow', seg=7)
            m.sphere(0.12, (0, 0.0, 0.17), b, 'glow', seg=7, scale=(1, 1, 0.55))
    m.spare('blue')


def bubble(m):
    m.sphere(0.23, (0, 0, 0), 'white', 'accent', seg=10)
    m.torus(0.245, 0.024, (0, 0, 0), 'orange', 'glow', seg=16, rseg=4, rot=FLAT)
    m.sphere(0.06, (-0.09, 0.15, 0.13), 'white', 'glow', seg=6, scale=(1.3, 0.8, 0.6), rot=(-0.5, -0.5, 0.4))


def feather(m):
    n = 6
    V, F = [], []
    for k in range(n + 1):
        t = k / n
        w = 0.13 * math.sin(math.pi * min(1, 0.12 + 0.86 * t)) ** 0.7
        y = 0.1 * math.sin(math.pi * t) + 0.02
        V += [(-w, y + 0.03, 0.3 - 0.6 * t), (0, y, 0.3 - 0.6 * t), (w, y + 0.03, 0.3 - 0.6 * t)]
        if k:
            b = (k - 1) * 3
            F += [[b + j, b + 1 + j, b + 4 + j, b + 3 + j] for j in range(2)]
    m.strip(V, F, 'lilac', 'glow')
    m.strip([(x, y - 0.015, z) for x, y, z in V], [f[::-1] for f in F], 'lilac', 'glow')
    out = [V[3 * k] for k in range(n + 1)] + [V[3 * k + 2] for k in range(n, -1, -1)]
    k = len(out)
    big = [(x * 1.22, y - 0.008, z * 1.1) for x, y, z in out]
    m.strip(big, [[i for i in range(k)]], 'orange', 'glow')
    m.box(0.022, 0.022, 0.5, (0, 0.105, 0.02), 'white', 'glow', bevel=0, grid=1)


def ring(m):
    n = m.d(24, 16)
    at = lambda r: [(r * math.sin(math.tau * i / n), 0.0, r * math.cos(math.tau * i / n)) for i in range(n)]  # noqa: E731
    m.strip(at(0.8) + at(0.62), [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], 'butter', 'glow')


tb.run_many({'ember_pickup': ember, 'flame_heart': heart, 'puff_cloud': puff, 'bubble_shot': bubble, 'feather_shot': feather, 'glow_ring': ring},
            budget={'ember_pickup': 200, 'flame_heart': 450, 'puff_cloud': 800, 'bubble_shot': 400, 'feather_shot': 150, 'glow_ring': 100})

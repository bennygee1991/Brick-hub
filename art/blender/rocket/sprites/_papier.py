"""Papier-mache balls and the faces on them, for the planets and their friends."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'homework', 'sprites'), os.path.join(HERE, '..', '..', 'lib')]
from _bits import tube  # noqa: E402

TAU = math.tau


def ball(m, r, col, at=(0, 0, 0), bump=0.022, seg=56, mat='card', squash=(1, 1, 1)):
    """A ball with soft lumps, like papier-mache."""
    v, f, n, k = [], [], seg, seg // 2
    for i in range(k + 1):
        t = math.pi * i / k
        for j in range(n):
            p = TAU * j / n
            x, y, z = math.sin(t) * math.cos(p), math.cos(t), math.sin(t) * math.sin(p)
            d = r * (1 + bump * (math.sin(5.1 * x + 2 * y) * math.cos(4.3 * z + 1.3 * x) + 0.6 * math.sin(9 * y + 6 * x) * math.sin(8 * z)))
            v.append((at[0] + x * d * squash[0], at[1] + y * d * squash[1], at[2] + z * d * squash[2]))
    for i in range(k):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            f.append([a, b, b + n, a + n])
    m.solid(v, f, col=col, mat=mat, smooth_angle=180.0)


def on(x, y, r=1.0):
    """A place on the front of the ball."""
    return (x, y, math.sqrt(max(0.0, r * r - x * x - y * y)))


def patch(m, x, y, s, col, r=1.0, thick=0.05, stretch=(1, 1), seg=26, mat='card'):
    """A round piece of paper stuck on the ball, bent to it."""
    px, py, pz = on(x, y, r)
    m.sphere(s, (px, py, pz), col, mat, seg=seg, scale=(stretch[0], stretch[1], thick / s), rot=(-math.asin(max(-1, min(1, py / r))), math.atan2(px, pz), 0))


def dent(m, x, y, s, edge, inside, r=1.0):
    px, py, pz = on(x, y, r)
    rot = (-math.asin(py / r), math.atan2(px, pz), 0)
    m.torus(s, s * 0.2, (px, py, pz), edge, 'card', seg=30, rseg=10, rot=rot)
    m.sphere(s, (px * 0.985, py * 0.985, pz * 0.985), inside, 'card', seg=24, scale=(1, 1, 0.12), rot=rot)


def band(m, pts, w, col, r=1.0):
    """A painted line over the front of the ball, through some places on it."""
    tube(m, [tuple(c * 1.0 for c in on(x, y, r)) for x, y in pts], w, col, 'card', seg=10)


def string(m, y=1.0):
    m.torus(0.075, 0.018, (0, y + 0.07, 0), 'white', 'fabric', seg=20, rseg=8)
    m.sphere(0.045, (0, y + 0.0, 0), 'white', 'fabric', seg=12)


def shut(m, x, y, z, r=0.05, col='ink'):
    """A happy shut eye."""
    m.torus(r, r * 0.32, (x, y, z), col, 'shiny', seg=16, rseg=8, arc=math.pi)


def smile(m, x, y, z, r=0.09, col='ink', t=0.02):
    m.torus(r, t, (x, y, z), col, 'shiny', seg=18, rseg=8, arc=math.pi, rot=(0, 0, math.pi))


def eye(m, x, y, z, r=0.07):
    m.sphere(r, (x, y, z), 'ink', 'shiny', seg=20, scale=(1, 1.1, 0.5))
    m.sphere(r * 0.34, (x + r * 0.3, y + r * 0.4, z + r * 0.42), 'white', 'shiny', seg=10)


def cheeks(m, gap, y, z, r=0.07):
    for s in (-1, 1):
        m.sphere(r, (s * gap, y, z), 'pink', 'card', seg=14, scale=(1.1, 0.75, 0.3))

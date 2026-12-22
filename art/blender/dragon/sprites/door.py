"""P9 the Dragon Door. A group of its own: it is big, and only the last level shows it."""
import math
import os
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, ease, shut_eyes, smile  # noqa: E402

sr.group('door', light='golden')
# ---- P9 the Dragon Door
SOCKET = [(1.45 * math.sin(TAU * k / 6), 1.45 * math.cos(TAU * k / 6)) for k in range(6)]


def door(m):
    m.sphere(2.45, (0, 2.2, -0.7), 'lilac', 'matte', seg=40, scale=(1.0, 0.98, 0.22))
    for x, y, r in ((-2.05, 0.5, 0.62), (2.0, 0.45, 0.68), (-1.6, 3.95, 0.5), (1.7, 3.9, 0.55), (0.1, 4.45, 0.45), (-2.3, 2.3, 0.42), (2.3, 2.6, 0.4)):
        m.sphere(r, (x, y, -0.45), 'lilac', 'matte', seg=20, scale=(1, 0.9, 0.5))
    m.cyl(2.06, 2.06, 0.1, (0, 2.12, -0.12), 'butter', 'glow', seg=52, rot=(math.pi / 2, 0, 0))
    with m.node('warm', (0, 2.12, 0)):
        for k in range(12):
            a = TAU * k / 12
            m.box(0.07, 1.4, 0.03, (1.1 * math.sin(a), 2.12 + 1.1 * math.cos(a), -0.04), 'white', 'glow', bevel=0.01, rot=(0, 0, -a))
    with m.node('door', (0, 2.12, 0.05)):
        m.cyl(2.0, 2.0, 0.24, (0, 2.12, 0.08), 'oak', 'toy', seg=52, rot=(math.pi / 2, 0, 0), bevel=0.05)
        for x in (-1.2, -0.6, 0, 0.6, 1.2):
            h = 2 * math.sqrt(1.86 ** 2 - x * x)
            m.box(0.035, h, 0.02, (x, 2.12, 0.205), 'wood', 'matte', bevel=0.008)
        m.torus(1.98, 0.13, (0, 2.12, 0.1), 'orange', 'toy', seg=60, rseg=12)
        for k in range(12):
            a = TAU * (k + 0.5) / 12
            m.sphere(0.065, (1.98 * math.sin(a), 2.12 + 1.98 * math.cos(a), 0.225), 'yellow', 'shiny', seg=12, scale=(1, 1, 0.6))
        m.sphere(0.62, (0, 2.12, 0.18), 'orange', 'toy', seg=30, scale=(1.12, 0.94, 0.42))
        m.sphere(0.36, (0, 1.9, 0.36), 'orange', 'toy', seg=26, scale=(1.35, 0.72, 0.5))
        m.sphere(0.3, (0, 1.82, 0.42), 'butter', 'toy', seg=24, scale=(1.3, 0.6, 0.4))
        for s in (-1, 1):
            m.lathe([(0.15, 0), (0.13, 0.12), (0.09, 0.23), (0.05, 0.28), (0.01, 0.3)], (0.32 * s, 2.58, 0.2), 'cream', 'toy', seg=18, sharp=90, rot=(0, 0, -0.35 * s), scale=(1, 1, 0.6))
            m.sphere(0.03, (0.1 * s, 2.03, 0.545), 'brick', 'matte', seg=10)
            m.sphere(0.1, (0.47 * s, 1.95, 0.38), 'pink', 'matte', seg=14, scale=(1, 0.7, 0.4))
        shut_eyes(m, 0.26, 2.22, 0.41, w=0.12)
        smile(m, 0, 1.76, 0.545, 0.2, 0.07, 0.022, 'brick_dark', 0.05)
        for k, (x, y) in enumerate(SOCKET):
            m.torus(0.36, 0.05, (x, 2.12 + y, 0.21), 'silver', 'toy', seg=32, rseg=10)
            m.cyl(0.34, 0.34, 0.03, (x, 2.12 + y, 0.2), 'wood', 'matte', seg=30, rot=(math.pi / 2, 0, 0))
            with m.node(f'coin{k}', (x, 2.12 + y, 0.25)):
                m.cyl(0.33, 0.33, 0.1, (x, 2.12 + y, 0.26), 'yellow', 'shiny', seg=34, rot=(math.pi / 2, 0, 0), bevel=0.035)
                m.sphere(0.17, (x, 2.1 + y, 0.31), 'oak', 'shiny', seg=20, scale=(1.12, 0.92, 0.3))
                for s in (-1, 1):
                    m.cone(0.045, 0.11, (x + 0.095 * s, 2.27 + y, 0.315), 'oak', 'shiny', seg=12, rot=(0, 0, -0.35 * s))
                    m.sphere(0.028, (x + 0.065 * s, 2.13 + y, 0.36), 'ink', 'shiny', seg=10)
                smile(m, x, 2.03 + y, 0.355, 0.07, 0.025, 0.01)
        m.spare(*(f'coin{k}' for k in range(6)))
    m.spare('warm', 'door')


m = sr.model('dragon_door', door)
sr.setup_sprite_scene(480, 5.3, 5.1, angle='front', origin=(0.5, 0.05))


def filled(n):
    sr.show(m, 'door')
    for k in range(6):
        sr.show(m, f'coin{k}', k < n)


for n in range(7):
    filled(n); sr.render_still(m, f'sockets_{n}')


def slide(m, i, n):
    """The door shrinks back into the rock as it rolls, so nothing pokes out of the side."""
    filled(6); sr.show(m, 'door', i < n - 1); sr.show(m, 'warm', i > 1)
    t = ease((i + 1) / n)
    sr.turn(m, 'door', (0, 0, 2.2 * t)); sr.scale(m, 'door', max(0.02, 1 - t))


sr.render_actions(m, {'open': sr.pose(7, slide, fps=9, loop=False)})
sr.finish()

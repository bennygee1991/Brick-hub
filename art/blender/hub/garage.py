"""Turbo Garage: a white garage with a red roof band, a striped roller door, a chequered arch and a fuel pump."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    W, D = 5.6, 4.0
    fz = D / 2
    m.box(W + 0.3, 0.3, D + 0.3, (0, 0.15, 0), 'stone', mat='matte')
    m.box(W, 2.7, D, (0, 1.65, 0), 'white', mat='brick')
    for x in (-W / 2, W / 2):
        for z in (-fz, fz):
            m.box(0.32, 2.7, 0.32, (x, 1.65, z), 'red')
    m.box(W + 0.4, 0.5, D + 0.4, (0, 3.2, 0), 'red')
    m.box(W + 0.5, 0.1, D + 0.5, (0, 2.98, 0), 'white', bevel=0.03)
    m.studs(-W / 2, fz + 0.05, 15, 1, 3.45, 'red')
    m.studs(-W / 2, -fz - 0.05, 15, 1, 3.45, 'red')
    # Roller door opening, frame, and the roller (slides up)
    m.box(3.0, 2.5, 0.06, (0, 1.25, fz - 0.03), 'ink', mat='matte', bevel=0.005)
    m.box(3.3, 0.22, 0.2, (0, 2.6, fz + 0.04), 'navy')
    for x in (-1.55, 1.55):
        m.box(0.16, 2.5, 0.18, (x, 1.25, fz + 0.03), 'navy')
    with m.node('roller', (0, 0, fz + 0.02)):
        for i in range(6):
            m.box(2.9, 0.38, 0.1, (0, 0.22 + i * 0.4, fz + 0.04), 'steel' if i % 2 else 'silver', bevel=0.03)
        m.box(0.5, 0.08, 0.06, (0, 0.35, fz + 0.12), 'navy', bevel=0.02)
    m.window(2.1, 1.9, fz, 0.6, 0.6, 'white', panes=False)
    m.window(-2.15, 1.9, fz, 0.55, 0.6, 'white', panes=False)
    for z in (-0.9, 0.9):
        m.window(W / 2, 1.8, z, 0.8, 0.8, 'white', facing='right')
        m.window(-W / 2, 1.8, z, 0.8, 0.8, 'white', facing='left')
    # Chequered arch out front (black and white blocks)
    n = m.d(15, 9)
    for i in range(n):
        a = math.pi * (i + 0.5) / n
        x, y = math.cos(a) * 2.3, math.sin(a) * 2.3
        m.box(0.46, 0.46, 0.4, (x, y, 3.2), 'ink' if i % 2 else 'white', rot=(0, 0, a), bevel=0.05)
    for x in (-2.3, 2.3):
        m.box(0.6, 0.16, 0.6, (x, 0.08, 3.2), 'stone', mat='matte')
    # Fuel pump with hose
    m.box(0.8, 0.2, 0.6, (-3.4, 0.1, 2.6), 'stone', mat='matte')
    m.box(0.7, 1.4, 0.5, (-3.4, 0.9, 2.6), 'red')
    m.box(0.45, 0.35, 0.05, (-3.4, 1.25, 2.87), 'glass', mat='glass', bevel=0.01)
    m.box(0.76, 0.16, 0.56, (-3.4, 1.68, 2.6), 'white', bevel=0.04)
    m.sphere(0.17, (-3.4, 1.9, 2.6), 'yellow', mat='glow', seg=12)
    m.cyl(0.04, 0.04, 0.5, (-3.0, 0.9, 2.65), 'navy', rot=(0, 0, 0.5), seg=8)
    m.box(0.12, 0.25, 0.1, (-2.85, 0.6, 2.7), 'navy', bevel=0.02)
    # Tyre stack and a traffic cone
    for i in range(m.d(3, 2)):
        m.torus(0.3, 0.12, (2.7, 0.12 + i * 0.24, 2.7), 'ink', rot=(math.pi / 2, 0, 0), seg=18, rseg=8)
    m.cone(0.22, 0.6, (3.4, 0.3, 2.1), 'orange', seg=12)
    m.box(0.5, 0.06, 0.5, (3.4, 0.03, 2.1), 'orange', bevel=0.02)
    m.cyl(0.165, 0.18, 0.1, (3.4, 0.28, 2.1), 'white', seg=12, bevel=0.01) if m.hi else None


tb.run(build, 'garage')

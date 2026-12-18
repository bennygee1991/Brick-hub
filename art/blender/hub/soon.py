"""A coming-soon plot: a half-built brick building (accent, painted in the building's colour), scaffolding, planks and a builder bot."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.box(4.6, 0.25, 3.6, (0, 0.125, 0), 'sand', mat='matte')
    # Half-built walls: rows of toy bricks with studs showing on top
    rows = [(4.0, 0), (4.0, 1), (4.0, 2), (2.8, 3), (2.0, 4)]
    for (w, r) in rows:
        y = 0.25 + r * 0.4
        x0 = -0.6 if r >= 3 else 0
        m.box(w, 0.4, 0.4, (x0, y + 0.2, 1.1), 'white', mat='accent', grid=0.8)
        m.box(0.4, 0.4, 2.6, (x0 - w / 2 + 0.2, y + 0.2, -0.2), 'white', mat='accent', grid=0.8)
        if r < 3:
            m.box(0.4, 0.4, 2.6, (x0 + w / 2 - 0.2, y + 0.2, -0.2), 'white', mat='accent', grid=0.8)
    m.box(4.0, 1.2, 0.4, (0, 0.85, -1.5), 'white', mat='accent')
    m.studs(-0.6 - 0.8, 1.1, 5, 1, 2.25, 'white', mat='accent')
    m.studs(1.6, 1.1, 2, 1, 1.45, 'white', mat='accent')
    m.studs(-1.6, -1.5, 9, 1, 1.45, 'white', mat='accent')
    # Scaffolding with planks
    for x in (-2.2, 0, 2.2):
        for z in (1.6, 2.3):
            m.cyl(0.06, 0.06, 3.6, (x, 1.8, z), 'orange', seg=8)
    for y in (1.2, 2.4, 3.4):
        m.box(4.6, 0.08, 0.08, (0, y, 2.3), 'orange', bevel=0.02)
        m.box(4.5, 0.08, 0.7, (0, y + 0.06, 1.95), 'oak', mat='plank', bevel=0.02)
    m.box(0.08, 3.2, 0.08, (-1.1, 1.8, 2.3), 'orange', rot=(0, 0, 0.6), bevel=0.02)
    # Stacked bricks and a bucket
    for i in range(m.d(5, 2)):
        m.box(0.5, 0.25, 0.3, (1.75 + (i % 2) * 0.1, 0.38 + i * 0.26, 2.9), 'brick', mat='brick', bevel=0.03)
    m.lathe([(0, 0.25), (0.2, 0.25), (0.26, 0.6), (0, 0.6)], (2.6, 0, 2.7), 'yellow', seg=14)
    # Builder bot (a friendly robot) with a hammer arm
    bx, by, bz, k = -1.6, 0.25, 2.6, 1.3
    with m.node('bot', (bx, by, bz)):
        m.box(0.5 * k, 0.4 * k, 0.38 * k, (bx, by + 0.45 * k, bz), 'yellow', bevel=0.1)
        m.box(0.6 * k, 0.48 * k, 0.48 * k, (bx, by + 0.95 * k, bz), 'yellow', bevel=0.12)
        m.box(0.46 * k, 0.3 * k, 0.06 * k, (bx, by + 0.97 * k, bz + 0.24 * k), 'ink', bevel=0.05)
        for s in (-1, 1):
            m.sphere(0.05 * k, (bx + 0.1 * s * k, by + 1.0 * k, bz + 0.28 * k), 'sky', mat='glow', seg=8)
            m.box(0.12 * k, 0.3 * k, 0.14 * k, (bx + 0.13 * s * k, by + 0.13 * k, bz), 'navy', bevel=0.04)
        m.box(0.62 * k, 0.12 * k, 0.5 * k, (bx, by + 1.24 * k, bz), 'orange', bevel=0.04)
        m.sphere(0.08 * k, (bx, by + 1.38 * k, bz), 'yellow', seg=8)
        with m.node('bot_arm', (bx + 0.34 * k, by + 0.6 * k, bz)):
            m.box(0.12 * k, 0.3 * k, 0.12 * k, (bx + 0.34 * k, by + 0.5 * k, bz), 'yellow', bevel=0.04)
            m.cyl(0.025 * k, 0.025 * k, 0.4 * k, (bx + 0.34 * k, by + 0.35 * k, bz + 0.15 * k), 'wood', rot=(math.pi / 2, 0, 0), seg=6)
            m.box(0.18 * k, 0.1 * k, 0.1 * k, (bx + 0.34 * k, by + 0.35 * k, bz + 0.36 * k), 'slate', bevel=0.02)
    # Sign post for the "Coming soon" board
    for x in (-0.1, 2.1):
        m.box(0.1, 1.6, 0.1, (x, 0.8, 3.0), 'wood', bevel=0.02)
    m.box(2.6, 0.9, 0.12, (1.0, 1.6, 3.0), 'white')
    m.box(2.4, 0.14, 0.04, (1.0, 1.95, 3.07), 'orange', bevel=0.01)


tb.run(build, 'soon')

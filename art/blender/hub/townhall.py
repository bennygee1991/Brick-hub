"""Town Hall: an ivory hall with columns, steps, a clock tower and flags (the game adds the flags in each player's colour)."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    fz = 2.3
    # Wide stone steps and plinth
    m.box(9.0, 0.4, 6.0, (0, 0.2, 0), 'sand', mat='matte')
    for i in range(3):
        m.box(4.2 - i * 0.4, 0.14, 0.5, (0, 0.07 + i * 0.13, 3.25 - i * 0.25), 'stone', mat='matte', bevel=0.03)
    m.box(8.0, 3.4, 5.0, (0, 2.1, -0.2), 'ivory', mat='brick')
    # Cornice with studs, then a terracotta roof slab
    m.box(8.6, 0.3, 5.6, (0, 3.95, -0.2), 'white')
    m.box(8.4, 0.45, 5.4, (0, 4.32, -0.2), 'terracotta', mat='tile')
    m.studs(-3.8, 2.4, 20, 1, 4.55, 'terracotta')
    # Portico: columns with bases and capitals, and a pediment
    for i in range(4):
        x = -3 + i * 2
        m.cyl(0.25, 0.28, 3.2, (x, 2.05, 2.6), 'white', seg=12)
        m.box(0.7, 0.2, 0.7, (x, 0.5, 2.6), 'white')
        m.box(0.7, 0.2, 0.7, (x, 3.72, 2.6), 'white')
    m.box(8.4, 0.4, 1.3, (0, 4.0, 2.6), 'white')
    m.prism([(-4.3, 0), (4.3, 0), (0, 1.1)], 1.3, (0, 4.2, 2.6), 'white')
    m.prism([(-3.6, 0), (3.6, 0), (0, 0.8)], 0.1, (0, 4.32, 3.27), 'terracotta')
    m.door(0, fz, 1.8, 2.4, 'wood', frame='white', mat='plank')
    for x in (-2.8, 2.8):
        m.window(x, 2.2, fz, 1.0, 1.3, 'white')
    for x in (-1.6, 1.6):
        m.window(x, 2.35, fz, 0.5, 0.9, 'white', panes=False)
    for z in (-1.3, 0.8):
        m.window(4.0, 2.2, z, 0.9, 1.2, 'white', facing='right')
        m.window(-4.0, 2.2, z, 0.9, 1.2, 'white', facing='left')
    # Clock tower
    m.box(2.6, 4.2, 2.6, (0, 6.5, -0.6), 'ivory', mat='brick')
    m.box(2.9, 0.25, 2.9, (0, 4.6, -0.6), 'white')
    m.box(2.9, 0.25, 2.9, (0, 8.55, -0.6), 'white')
    for x in (-0.6, 0.6):
        m.window(x, 5.4, 0.72, 0.4, 0.7, 'white', panes=False, sill=False)
    m.cyl(1.0, 1.0, 0.16, (0, 7.4, 0.72), 'yellow', rot=(math.pi / 2, 0, 0), seg=32)
    m.cyl(0.88, 0.88, 0.1, (0, 7.4, 0.8), 'white', rot=(math.pi / 2, 0, 0), seg=32)
    if m.hi:
        for k in range(12):
            a = math.tau * k / 12
            m.box(0.06, 0.16 if k % 3 else 0.24, 0.04, (math.sin(a) * 0.72, 7.4 + math.cos(a) * 0.72, 0.86), 'ink', rot=(0, 0, -a), bevel=0.01)
    m.sphere(0.07, (0, 7.4, 0.9), 'ink', seg=10)
    with m.node('hand_hour', (0, 7.4, 0.9)):
        m.box(0.1, 0.48, 0.04, (0, 7.4 + 0.2, 0.9), 'ink', bevel=0.015)
    with m.node('hand_minute', (0, 7.4, 0.93)):
        m.box(0.07, 0.72, 0.04, (0, 7.4 + 0.32, 0.93), 'ink', bevel=0.015)
    # Pointed roof with a gold ball
    m.cone(2.15, 2.3, (0, 9.83, -0.6), 'terracotta', mat='tile', seg=4, rot=(0, math.pi / 4, 0), smooth=False)
    m.sphere(0.2, (0, 11.1, -0.6), 'yellow', seg=12)
    m.cyl(0.03, 0.03, 0.5, (0, 11.4, -0.6), 'yellow', seg=6)
    m.marker('flags', (0, 4.4, 1.2))
    # Flowerbeds by the steps and two lamps
    for s in (-1, 1):
        m.planter(s * 3.3, 3.25, 1.6, 'stone')


tb.run(build, 'townhall')

"""Robot Workshop (Bolt's game): a brick workshop with big factory windows, a turning gear on the roof and a smoking chimney."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    W, H, D = 5.4, 3.2, 4.0
    fz = D / 2
    m.box(W + 0.3, 0.3, D + 0.3, (0, 0.15, 0), 'stone', mat='matte')
    m.box(W, H - 0.3, D, (0, 0.3 + (H - 0.3) / 2, 0), 'brick', mat='brick')
    for x in (-W / 2, W / 2):
        for z in (-fz, fz):
            m.box(0.34, H - 0.3, 0.34, (x, 0.3 + (H - 0.3) / 2, z), 'brick_dark', mat='brick')
    # Flat roof: a navy plate with a studded front edge and a skylight
    m.box(W + 0.6, 0.4, D + 0.6, (0, H + 0.2, 0), 'navy')
    m.studs(-W / 2 - 0.1, fz + 0.1, 15, 1, H + 0.4, 'navy')
    m.studs(-W / 2 - 0.1, -fz - 0.1, 15, 1, H + 0.4, 'navy')
    m.box(1.6, 0.3, 1.2, (0.6, H + 0.55, -0.6), 'white')
    m.box(1.4, 0.06, 1.0, (0.6, H + 0.72, -0.6), 'glass', mat='glass', bevel=0.01)
    # Sign over the door with a painted cog
    m.box(2.2, 0.5, 0.14, (0, 2.68, fz + 0.1), 'blue')
    m.gear(0.2, 8, 0.08, (-0.7, 2.68, fz + 0.2), 'yellow')
    m.box(1.0, 0.1, 0.05, (0.25, 2.76, fz + 0.19), 'white', bevel=0.02)
    m.box(0.7, 0.1, 0.05, (0.1, 2.58, fz + 0.19), 'white', bevel=0.02)
    # Big double-width door and factory windows
    m.door(0, fz, 1.6, 2.1, 'blue', frame='white')
    for x in (-1.75, 1.75):
        m.window(x, 1.75, fz, 1.0, 1.1, 'white')
    for z in (-0.9, 0.9):
        m.window(W / 2, 1.75, z, 0.9, 1.0, 'white', facing='right')
        m.window(-W / 2, 1.75, z, 0.9, 1.0, 'white', facing='left')
    # Wall lamps
    for x in (-1.4, 1.4):
        m.box(0.08, 0.25, 0.14, (x, 2.35, fz + 0.07), 'navy')
        m.sphere(0.12, (x, 2.2, fz + 0.24), 'yellow', mat='glow', seg=10)
    # Chimney (blue, with bands and studs) and the smoke marker
    m.box(0.8, 1.8, 0.8, (1.8, H + 1.1, -0.9), 'blue')
    for y in (H + 0.8, H + 1.6):
        m.box(0.9, 0.14, 0.9, (1.8, y, -0.9), 'white', bevel=0.03)
    m.studs(1.6, -1.1, 2, 2, H + 2.0, 'blue')
    m.marker('smoke', (1.8, H + 2.2, -0.9))
    # The big gear turns on a post
    m.box(0.3, 1.0, 0.3, (-1.2, H + 0.9, 0.25), 'slate')
    with m.node('gear', (-1.2, H + 1.4, 0.45)):
        m.gear(1.0, 12, 0.25, (-1.2, H + 1.4, 0.45), 'orange')
    # Yard: oil drums, crates and a toolbox
    m.barrel(-2.35, fz + 0.65, 'blue')
    m.barrel(-1.75, fz + 0.9, 'red', h=0.8, r=0.3) if m.hi else None
    m.crate(2.2, 0, fz + 0.7, 0.62)
    m.crate(2.2, 0.62, fz + 0.7, 0.5, rot=(0, 0.3, 0)) if m.hi else None
    m.box(0.7, 0.32, 0.36, (2.0, 0.16, fz + 1.4), 'red', bevel=0.04)
    m.box(0.36, 0.06, 0.06, (2.0, 0.38, fz + 1.4), 'navy', bevel=0.02)


tb.run(build, 'workshop')

"""B09 Police Station: white bricks, a navy roof with a sky stripe, a big star badge and a soft blue lamp."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    W, D, H = 12.0, 6.8, 4.1
    cz = -1.1
    fz = cz + D / 2
    m.box(W + 0.4, 0.24, D + 0.4, (0, 0.12, cz), 'stone', mat='matte', grid=1.6)
    m.box(W, H, D, (0, 0.24 + H / 2, cz), 'white', mat='brick', grid=m.d(0.95, 1.4))
    # A sky band low down, all the way round
    m.box(W + 0.1, 0.5, D + 0.1, (0, 0.75, cz), 'sky', grid=1.6)
    top = 0.24 + H
    for x in (-W / 2, W / 2):
        for z in (fz, cz - D / 2):
            m.box(0.42, H, 0.42, (x, 0.24 + H / 2, z), 'sky', grid=1.4)
    # The roof: navy, with a sky stripe, and studs behind the sign
    m.box(W + 0.6, 0.26, D + 0.6, (0, top + 0.13, cz), 'navy', grid=1.6)
    m.box(W + 0.45, 0.2, D + 0.45, (0, top + 0.36, cz), 'sky', grid=1.6)
    m.box(W + 0.6, 0.26, D + 0.6, (0, top + 0.58, cz), 'navy', grid=1.6)
    for x in (-5.2, 4.0):
        m.studs(x, cz + 0.4, 4, 2, top + 0.71, 'navy')
    # The drive-in: a wide, warm opening with a blue lamp over it
    dx, dw, dh = -2.6, 4.4, 2.8
    m.box(dw + 0.6, dh + 0.35, 0.2, (dx, 0.24 + (dh + 0.35) / 2, fz + 0.06), 'navy')
    m.box(dw, dh, 0.12, (dx, 0.24 + dh / 2, fz + 0.14), 'butter', mat='glow', bevel=0.03, grid=1.4)
    for i in range(3):
        m.box(dw, 0.2, 0.16, (dx, dh + 0.1 - i * 0.2, fz + 0.22), ('sky', 'white', 'sky')[i], bevel=0.05, grid=3)
    m.box(0.5, 0.12, 0.7, (dx, 3.52, fz + 0.3), 'navy', bevel=0.04)
    m.cyl(0.24, 0.3, 0.14, (dx, 3.62, fz + 0.45), 'silver', mat='tin', seg=18)
    with m.node('lamp', (dx, 3.7, fz + 0.45)):
        m.sphere(0.27, (dx, 3.88, fz + 0.45), 'blue', mat='shiny', seg=18)
    # An ordinary front door for people on foot, and big windows
    m.door(1.35, fz + 0.06, 1.1, 2.1, 'blue', frame='white')
    for x in (3.3, 4.9):
        m.window(x, 2.2, fz + 0.02, 1.0, 1.25, 'white')
        if m.hi:
            m.planter(x, fz + 0.28, 1.0, 'blue', y=1.12)
    m.awning(1.35, 2.95, fz + 0.1, 1.9, 0.75, ('sky', 'white'), stripes=4, drop=0.25)
    # The sign board: the game draws its picture on the panel
    m.box(6.6, 1.65, 0.3, (0, top + 1.5, fz - 0.1), 'white')
    for x in (-2.6, 2.6):
        m.box(0.25, 0.5, 0.25, (x, top + 0.9, fz - 0.35), 'navy')
    with m.node('sign', (0, top + 1.5, fz + 0.06)):
        m.box(6.24, 1.3, 0.06, (0, top + 1.5, fz + 0.07), 'blue', bevel=0.02, grid=3)
    # The big star badge, on its own stand behind the sign
    by, bz = top + 3.75, cz + 0.6
    m.box(1.1, 0.5, 0.8, (0, top + 0.95, bz), 'navy')
    m.cyl(0.22, 0.26, 1.7, (0, top + 1.6, bz), 'silver', mat='tin', seg=14)
    m.cyl(1.7, 1.7, 0.34, (0, by, bz), 'navy', seg=40, rot=(math.pi / 2, 0, 0))
    for s in (-1, 1):
        m.torus(1.52, 0.09, (0, by, bz + s * 0.17), 'sky', seg=32, rseg=6)
        m.star(1.28, 0.34, (0, by - 0.05, bz + s * 0.2), 'white', 'silver', rot=(0, 0 if s > 0 else math.pi, 0))
    # Side and back windows
    for z in (cz - 1.6, cz + 1.2):
        m.window(W / 2, 2.3, z, 1.3, 1.3, 'white', facing='right')
        m.window(-W / 2, 2.3, z, 1.3, 1.3, 'white', facing='left')
    for x in (-2.5, 2.5):
        m.window(x, 2.3, cz - D / 2, 1.3, 1.3, 'white', facing='back', panes=False)
    # Hattie's parking bay: white lines and a chock at the end
    m.box(3.0, 0.05, 3.3, (4.0, 0.025, fz + 1.95), 'slate', mat='matte', bevel=0.02, grid=3)
    for x in (2.62, 5.38):
        m.box(0.12, 0.03, 3.1, (x, 0.06, fz + 1.95), 'white', bevel=0.01, grid=4)
    m.box(1.9, 0.16, 0.24, (4.0, 0.12, fz + 0.55), 'yellow', bevel=0.06, grid=3)
    m.marker('car_spot', (4.0, 0.05, fz + 2.1))
    m.bench(1.35, fz + 1.55, 0.0, 'wood', 'navy', w=1.5) if m.hi else None
    # The drive-in pad
    with m.node('pad', (dx, 0.02, fz + 1.6)):
        m.box(dw, 0.05, 2.5, (dx, 0.03, fz + 1.55), 'sky', bevel=0.02, grid=3)


tb.run(build, 'bld_police', budget=15000)

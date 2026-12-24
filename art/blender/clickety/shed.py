"""The inside of the Engine Shed, for the hub and for Paint and Fix: a brick back wall for the doors, a turntable,
a tool wall, a paint booth with a curtain, brushes and a shelf of jars. 12 wide, made at game size."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402

W, BACK = 13.0, -2.6


def shed_interior(m):
    m.box(W, 0.12, 6.6, (0, -0.06, 0.4), 'oak', mat='plank', bevel=0, grid=1.0)
    m.box(W, 4.2, 0.3, (0, 2.1, BACK - 0.15), 'brick_dark', mat='brick', bevel=0, grid=1.0)
    m.box(W, 0.32, 0.12, (0, 0.16, BACK + 0.04), 'wood', mat='plank', bevel=0.02, grid=1.5)
    # Beams, with a round lamp between each pair
    m.box(W, 0.3, 0.34, (0, 3.75, BACK + 0.12), 'wood', mat='plank', bevel=0.04, grid=2)
    for x in (-5.4, -1.8, 1.8, 5.4):
        m.box(0.28, 4.0, 0.22, (x, 2.0, BACK + 0.08), 'wood', mat='plank', bevel=0.03, grid=1.5)
        for s in (-1, 1):
            m.box(0.9, 0.16, 0.16, (x + s * 0.4, 3.35, BACK + 0.12), 'wood', mat='plank', bevel=0.03, grid=2, rot=(0, 0, s * 0.78))
    for x in (-3.6, 0, 3.6):
        m.cyl(0.02, 0.02, 0.4, (x, 3.45, BACK + 0.5), 'slate', seg=6, bevel=0)
        m.lathe([(0.05, 0.12), (0.1, 0.1), (0.26, 0)], (x, 3.15, BACK + 0.5), 'red', seg=16, ends=(True, False))
        m.lathe([(0.24, 0.012), (0.08, 0.09), (0, 0.095)], (x, 3.145, BACK + 0.5), 'butter', seg=16, ends=(False, True))
        m.sphere(0.09, (x, 3.14, BACK + 0.5), 'butter', mat='glow', seg=12)
        m.marker(f'sun_shaft_{int(x)}', (x, 3.1, BACK + 0.6))
    # The turntable: a stone ring, and a deck that turns with rails across it
    m.lathe([(2.0, 0), (2.02, 0.07), (1.86, 0.09), (1.8, 0.02)], (0, 0, 0.6), 'stone', seg=40, ends=(False, False), sharp=40)
    m.cyl(1.82, 1.82, 0.03, (0, 0.005, 0.6), 'slate', seg=36, bevel=0)
    with m.node('turntable_deck', (0, 0, 0.6)):
        m.box(3.5, 0.09, 1.5, (0, 0.06, 0.6), 'wood', mat='plank', bevel=0.02, grid=0.8)
        for s in (-1, 1):
            m.box(3.5, 0.07, 0.07, (0, 0.14, 0.6 + s * 0.33), 'steel', mat='metal', bevel=0.015, grid=1)
            m.box(3.4, 0.1, 0.07, (0, 0.14, 0.6 + s * 0.72), 'yellow', bevel=0.02, grid=1)
    # The tool wall, on the left
    x0 = -4.7
    m.box(1.9, 1.35, 0.08, (x0, 1.65, BACK + 0.1), 'teal_dark' if 'teal_dark' in tb.P else 'teal', bevel=0.03, grid=0.7)
    for i, dx in enumerate((-0.65, -0.22, 0.22, 0.65)):
        z = BACK + 0.2
        if i == 0:       # spanner
            m.box(0.1, 0.62, 0.05, (x0 + dx, 1.6, z), 'steel', mat='metal', bevel=0.02, grid=3)
            m.torus(0.12, 0.045, (x0 + dx, 2.0, z), 'steel', mat='metal', seg=14, rseg=6, arc=math.tau * 0.75, rot=(0, 0, math.pi * 0.75))
        elif i == 1:     # hammer
            m.box(0.08, 0.7, 0.06, (x0 + dx, 1.6, z), 'oak', bevel=0.02, grid=3)
            m.box(0.32, 0.16, 0.12, (x0 + dx, 2.0, z), 'slate', mat='metal', bevel=0.03, grid=3)
        elif i == 2:     # screwdriver
            m.cyl(0.075, 0.06, 0.32, (x0 + dx, 1.95, z), 'red', seg=12, bevel=0.02)
            m.cyl(0.025, 0.025, 0.45, (x0 + dx, 1.58, z), 'steel', mat='metal', seg=8, bevel=0)
        else:            # brush
            m.box(0.09, 0.55, 0.05, (x0 + dx, 1.95, z), 'yellow', bevel=0.02, grid=3)
            m.box(0.24, 0.28, 0.1, (x0 + dx, 1.5, z), 'ivory', mat='fabric', bevel=0.02, grid=3)
    m.box(2.1, 0.12, 0.6, (x0, 0.85, BACK + 0.4), 'oak', mat='plank', bevel=0.03, grid=0.8)
    for s in (-1, 1):
        m.box(0.13, 0.8, 0.5, (x0 + s * 0.92, 0.4, BACK + 0.4), 'wood', mat='plank', bevel=0.02, grid=1)
    m.lathe([(0.17, 0), (0.17, 0.2), (0.05, 0.3), (0.05, 0.38), (0, 0.38)], (x0 - 0.6, 0.91, BACK + 0.4), 'leaf', seg=14)
    m.lathe([(0, 0), (0.24, 0), (0.27, 0.34), (0.24, 0.34), (0.2, 0.05)], (x0 + 0.45, 0.91, BACK + 0.4), 'blue', seg=16)
    for a in (-0.18, 0.05, 0.25):
        m.box(0.05, 0.5, 0.05, (x0 + 0.45 + a * 0.4, 1.25, BACK + 0.4), 'oak', bevel=0.01, grid=3, rot=(0, 0, -a))
    # The paint booth, on the right: a frame, a striped curtain and tins
    x1 = 4.75
    for s in (-1, 1):
        m.box(0.14, 2.7, 0.14, (x1 + s * 1.05, 1.35, BACK + 0.85), 'yellow', bevel=0.03, grid=1)
    m.box(2.4, 0.16, 0.16, (x1, 2.72, BACK + 0.85), 'yellow', bevel=0.03, grid=1)
    with m.node('booth_curtain', (x1, 2.66, BACK + 0.85)):
        n = 15
        for i in range(n):
            x = x1 - 0.94 + i * 1.88 / (n - 1)
            m.cyl(0.085, 0.1, 2.25, (x, 1.53, BACK + 0.85 + (0.035 if i % 2 else -0.035)), ('teal', 'cream')[(i // 2) % 2], mat='fabric', seg=8, bevel=0, caps=False)
    for i, c in enumerate(('red', 'yellow', 'blue', 'green', 'pink', 'purple')):
        x, y = x1 - 1.75 + 0.36 * (i % 3) - (0.0 if i < 3 else -0.18), 0.17 if i < 3 else 0.5
        if i == 5:
            continue
        m.cyl(0.155, 0.155, 0.32, (x, y, BACK + 1.0), 'silver', mat='metal', seg=16, bevel=0.015)
        m.cyl(0.158, 0.158, 0.16, (x, y, BACK + 1.0), c, seg=16, bevel=0, caps=False)
        m.cyl(0.13, 0.13, 0.02, (x, y + 0.165, BACK + 1.0), c, mat='shiny', seg=16, bevel=0)
    # The parts shelf, above the paint booth's tins
    m.box(1.5, 0.1, 0.42, (2.75, 2.35, BACK + 0.24), 'oak', mat='plank', bevel=0.02, grid=1)
    for s in (-1, 1):
        m.box(0.08, 0.3, 0.34, (2.75 + s * 0.6, 2.18, BACK + 0.2), 'wood', bevel=0.02, grid=1)


def yard_hut(m):
    """Mabel's little hut, with a noticeboard and a flag."""
    m.box(0.72, 0.56, 0.56, (0, 0.28, 0), 'oak', mat='plank', bevel=0.02, grid=0.3)
    m.prism([(-0.46, 0), (0.46, 0), (0, 0.3)], 0.72, (0, 0.55, 0), 'red', bevel=0.03)
    m.box(0.2, 0.36, 0.03, (-0.16, 0.19, 0.285), 'red', bevel=0.012, grid=3)
    m.box(0.22, 0.2, 0.03, (0.17, 0.34, 0.285), 'white', bevel=0.012, grid=3)
    m.box(0.17, 0.15, 0.03, (0.17, 0.34, 0.292), 'glass', mat='glass', bevel=0.008, grid=3)
    m.box(0.03, 0.3, 0.26, (0.375, 0.34, 0.02), 'oak', bevel=0.012, grid=3)
    m.box(0.02, 0.22, 0.18, (0.392, 0.33, 0.02), 'white', mat='card', bevel=0, grid=3)
    m.cyl(0.014, 0.014, 0.42, (-0.3, 0.94, 0), 'white', seg=6, bevel=0)
    with m.node('flag', (-0.3, 1.08, 0)):
        m.prism([(0, -0.07), (0.26, 0), (0, 0.07)], 0.02, (-0.29, 1.07, 0), 'yellow', bevel=0.004)


tb.run_many({'shed_interior': shed_interior, 'yard_hut': yard_hut}, budget={'shed_interior': 12000, 'yard_hut': 1500})

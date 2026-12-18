"""Town Shop: a sweet-shop front with a striped awning, a bay window full of toys and a bench outside."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    W, D = 5.0, 3.6
    fz = D / 2
    m.box(W + 0.3, 0.3, D + 0.3, (0, 0.15, 0), 'stone', mat='matte')
    m.box(W, 2.7, D, (0, 1.65, 0), 'cream', mat='brick')
    for x in (-W / 2, W / 2):
        m.box(0.32, 2.7, 0.32, (x, 1.65, fz), 'pink')
        m.box(0.32, 2.7, 0.32, (x, 1.65, -fz), 'pink')
    m.box(W + 0.2, 0.18, D + 0.2, (0, 3.05, 0), 'white')
    m.gable_roof(W, D, 3.1, 1.4, 'pink', mat='tile', ridge='white')
    m.gable_end(W, 3.1, 1.4, fz - 0.1, 'cream', mat='brick')
    m.gable_end(W, 3.1, 1.4, -fz + 0.1, 'cream', mat='brick')
    m.window(0, 3.6, fz + 0.02, 0.55, 0.45, 'white', panes=False, sill=False)
    # Shop sign board (picture sign floats above in game; this is the painted fascia)
    m.box(4.4, 0.5, 0.14, (0, 2.68, fz + 0.1), 'pink')
    for i in range(m.d(9, 0)):
        m.sphere(0.07, (-1.9 + i * 0.475, 2.68, fz + 0.2), ['yellow', 'white', 'sky'][i % 3], seg=8)
    m.awning(0, 2.42, fz + 0.1, 4.6, 1.1, ('pink', 'white'), stripes=10)
    # Door (green, glazed) and a big bay window full of goodies
    m.door(-1.3, fz, 1.1, 2.0, 'green', frame='white')
    m.box(2.6, 0.5, 0.5, (1.0, 0.55, fz + 0.2), 'pink')
    m.box(2.7, 0.08, 0.6, (1.0, 0.83, fz + 0.22), 'white', bevel=0.03)
    m.box(2.5, 1.35, 0.06, (1.0, 1.55, fz + 0.38), 'glass', mat='glass', bevel=0.01)
    for x in (-0.25, 2.25):
        m.box(0.1, 1.45, 0.1, (x, 1.55, fz + 0.4), 'white', bevel=0.02)
    m.box(2.6, 0.1, 0.12, (1.0, 2.28, fz + 0.4), 'white', bevel=0.02)
    m.box(0.07, 1.35, 0.07, (1.0, 1.55, fz + 0.41), 'white', bevel=0.015)
    goodies = ['yellow', 'blue', 'pink', 'green', 'lilac', 'orange', 'red', 'sky']
    for i, c in enumerate(goodies[:m.d(8, 4)]):
        x = 0.1 + (i % 4) * 0.55
        y = 1.05 + (i // 4) * 0.45
        if i % 3 == 0:
            m.sphere(0.17, (x, y, fz + 0.18), c, seg=12)
        elif i % 3 == 1:
            m.box(0.3, 0.3, 0.3, (x, y, fz + 0.18), c, bevel=0.05)
            m.studs(x - 0.0, fz + 0.18, 1, 1, y + 0.15, c)
        else:
            m.cyl(0.14, 0.14, 0.34, (x, y, fz + 0.18), c, seg=12)
    # Outside: a bench, a bin and two planters
    m.bench(1.3, fz + 1.5, 0.0, 'wood', 'navy', w=1.5)
    m.bin(-2.25, fz + 0.75, 'green')
    m.planter(-0.25, fz + 0.45, 0.5, 'pink') if m.hi else None
    for z in (-0.8, 0.8):
        m.window(W / 2, 1.6, z, 0.7, 0.9, 'white', facing='right')
        m.window(-W / 2, 1.6, z, 0.7, 0.9, 'white', facing='left')


tb.run(build, 'shop')

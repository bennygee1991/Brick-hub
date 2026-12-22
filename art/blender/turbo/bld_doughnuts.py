"""B08 Dot's Doughnuts: cream bricks, a pink awning, a window full of doughnuts and a giant one on the roof."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _bits import doughnut, turn_up  # noqa: E402


def build(m):
    W, D, H = 10.0, 6.4, 3.9
    cz = -0.8
    fz = cz + D / 2
    m.box(W + 0.4, 0.24, D + 0.4, (0, 0.12, cz), 'stone', mat='matte', grid=1.6)
    m.box(W, H, D, (0, 0.24 + H / 2, cz), 'cream', mat='brick', grid=m.d(0.95, 1.4))
    top = 0.24 + H
    for x in (-W / 2, W / 2):
        for z in (fz, cz - D / 2):
            m.box(0.4, H, 0.4, (x, 0.24 + H / 2, z), 'pink', grid=1.4)
    # A flat roof with a pink rim and studs
    m.box(W + 0.5, 0.3, D + 0.5, (0, top + 0.15, cz), 'pink', grid=1.6)
    m.box(W - 0.3, 0.12, D - 0.3, (0, top + 0.32, cz), 'cream', grid=1.6)
    for x in (-4.2, 3.0):
        m.studs(x, cz + 0.6, 4, 2, top + 0.38, 'cream')
    # The drive-in: a wide, warm, welcoming opening
    dx, dw, dh = -1.9, 4.2, 2.75
    m.box(dw + 0.5, dh + 0.3, 0.2, (dx, 0.24 + (dh + 0.3) / 2, fz + 0.04), 'white')
    m.box(dw, dh, 0.12, (dx, 0.24 + dh / 2, fz + 0.12), 'butter', mat='glow', bevel=0.03, grid=1.4)
    for i in range(3):
        m.box(dw, 0.2, 0.16, (dx, dh + 0.1 - i * 0.2, fz + 0.2), ('pink', 'white', 'pink')[i], bevel=0.05, grid=3)
    # The shop window: trays of doughnuts
    wx, ww = 2.9, 3.0
    m.box(ww + 0.3, 0.7, 0.6, (wx, 0.59, fz + 0.2), 'pink')
    m.box(ww + 0.4, 0.1, 0.72, (wx, 0.98, fz + 0.24), 'white', bevel=0.03)
    m.box(ww, 1.7, 0.08, (wx, 1.86, fz + 0.02), 'peach', bevel=0.02)
    for s in (-1, 1):
        m.box(0.13, 1.8, 0.13, (wx + s * (ww / 2 + 0.02), 1.88, fz + 0.45), 'white', bevel=0.03)
        m.box(0.06, 1.7, 0.4, (wx + s * ww / 2, 1.88, fz + 0.24), 'glass', mat='glass', bevel=0.01)
    m.box(ww + 0.2, 0.12, 0.6, (wx, 2.78, fz + 0.24), 'white', bevel=0.03)
    m.box(ww - 0.1, 0.05, 0.34, (wx, 1.86, fz + 0.24), 'white', bevel=0.015, grid=3)
    ices = ('pink', 'butter', 'lilac', 'mint', 'pink', 'sky')
    for row, y in enumerate((1.03, 1.89)):
        for i in range(m.d(4, 2)):
            x = wx - 1.05 + i * m.d(0.7, 2.1)
            for k in range(m.d(2 - (i + row) % 2, 1)):
                doughnut(m, 0.17, (x, y + 0.09 + k * 0.17, fz + 0.26), seg=m.d(10, 8), tube=4, sprinkles=0, drips=3, icing=ices[(i + row * 3 + k) % 6])
    # Awnings over the window and the opening
    m.awning(wx, 3.2, fz + 0.1, ww + 0.6, 1.15, ('pink', 'white'), stripes=7)
    m.awning(dx, 3.5, fz + 0.1, dw + 0.7, 1.05, ('pink', 'white'), stripes=7, scallop=False)
    # The sign board: the game draws its picture on the panel
    m.box(6.6, 1.65, 0.3, (0, top + 1.05, fz - 0.1), 'white')
    for x in (-2.6, 2.6):
        m.box(0.25, 0.5, 0.25, (x, top + 0.45, fz - 0.35), 'pink')
    with m.node('sign', (0, top + 1.05, fz + 0.06)):
        m.box(6.24, 1.3, 0.06, (0, top + 1.05, fz + 0.07), 'pink', bevel=0.02, grid=3)
    # The giant doughnut turns on its post
    m.cyl(0.55, 0.75, 0.5, (0, top + 0.6, cz - 0.7), 'white', seg=24)
    m.cyl(0.2, 0.2, 1.5, (0, top + 1.5, cz - 0.7), 'white', seg=14)
    cy = top + 2.2 + 1.95
    with m.node('doughnut', (0, top + 2.2, cz - 0.7)):
        doughnut(m, 1.32, (0, cy, cz - 0.7), place=turn_up, seg=m.d(36, 18), tube=m.d(10, 6), sprinkles=m.d(30, 10), drips=8)
    # Windows on the sides and back, a bench, and tubs of flowers
    for z in (cz - 1.5, cz + 1.1):
        m.window(W / 2, 2.2, z, 1.3, 1.3, 'white', facing='right')
        m.window(-W / 2, 2.2, z, 1.3, 1.3, 'white', facing='left')
    for x in (0,):
        m.window(x, 2.2, cz - D / 2, 1.3, 1.3, 'white', facing='back', panes=False)
    m.bench(3.0, fz + 1.75, 0.0, 'wood', 'navy', w=1.8)
    m.bin(4.55, fz + 1.5, 'pink')
    if m.hi:
        m.planter(-4.65, fz + 0.45, 0.7, 'pink')
        m.planter(1.05, fz + 0.6, 0.7, 'pink')
    # The drive-in pad
    with m.node('pad', (dx, 0.02, fz + 1.6)):
        m.box(dw, 0.05, 2.5, (dx, 0.03, fz + 1.55), 'peach', mat='toy', bevel=0.02, grid=3)


tb.run(build, 'bld_doughnuts', budget=15000)

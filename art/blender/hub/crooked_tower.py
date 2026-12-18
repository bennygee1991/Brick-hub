"""Crooked Tower: five wobbly stone tiers, each a little smaller and twisted, a pointy purple roof and a candle in the top window."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402

STONE = ['#B9A8E8', '#A895DE', '#C4B5FD', '#9F8BD6']


def build(m):
    m.box(4.0, 0.3, 4.0, (0, 0.15, 0), 'stone', mat='matte')
    y, x = 0.3, 0.0
    for i in range(5):
        h = 1.6
        s = 3.4 - i * 0.28
        yaw = (1 if i % 2 else -1) * 0.12
        tilt = (i - 2) * 0.03
        m.box(s, h, s, (x, y + h / 2, 0), STONE[i % 4], mat='brick', rot=(0, yaw, tilt))
        # A studded ledge on top of each tier
        m.box(s + 0.2, 0.16, s + 0.2, (x, y + h + 0.02, 0), '#6D5BB0', rot=(0, yaw, tilt))
        if i < 4:
            m.studs(x - (s / 2 - 0.05), s / 2 + 0.02, int(s / 0.4) + 1, 1, y + h + 0.1, '#6D5BB0')
        if i > 0:
            m.window(x, y + 0.85, s / 2 + 0.06, 0.55, 0.7, 'plum', panes=False, sill=True)
            if i in (2, 4):
                m.window(x + s / 2 + 0.06, y + 0.85, 0, 0.45, 0.6, 'plum', facing='right', panes=False)
            if i in (1, 3):
                m.window(x - s / 2 - 0.06, y + 0.85, 0, 0.45, 0.6, 'plum', facing='left', panes=False)
        y += h
        x += (-1 if i % 2 else 1) * 0.18
    # Roof, gold ball and a flag
    m.cone(1.9, 2.5, (x, y + 1.25, 0), 'plum', mat='tile', seg=6, rot=(0, 0, 0.14), smooth=False)
    m.sphere(0.2, (x + 0.2, y + 2.55, 0), 'yellow', seg=12)
    m.cyl(0.035, 0.035, 0.8, (x + 0.22, y + 2.95, 0), 'yellow', seg=6)
    m.prism([(0, 0), (0.55, -0.15), (0, -0.32)], 0.04, (x + 0.24, y + 3.33, 0), 'pink')
    # The candle in the top window
    m.cyl(0.08, 0.08, 0.3, (x, y - 0.55, 1.25), 'cream', seg=10)
    m.sphere(0.09, (x, y - 0.32, 1.25), 'yellow', mat='glow', seg=8, scale=(1, 1.5, 1))
    m.box(0.55, 0.72, 0.06, (x, y - 0.75, 1.24), 'yellow', mat='glow', bevel=0.01)
    # Door, steps, a lantern and some mushrooms
    m.door(0, 1.72, 1.2, 1.6, 'plum', frame='#6D5BB0', round_top=True)
    m.box(0.08, 0.3, 0.12, (0.95, 1.9, 1.78), 'navy')
    m.box(0.22, 0.3, 0.22, (0.95, 1.7, 1.92), 'yellow', mat='glow')
    for (mx, mz, ms, mc) in [(-1.7, 2.3, 1.0, 'red'), (-1.35, 2.55, 0.7, 'orange'), (1.8, 2.4, 0.8, 'red')][:m.d(3, 2)]:
        m.cyl(0.07 * ms, 0.09 * ms, 0.3 * ms, (mx, 0.15 * ms, mz), 'cream', seg=10)
        m.sphere(0.22 * ms, (mx, 0.3 * ms, mz), mc, seg=12, scale=(1, 0.6, 1))
        if m.hi:
            for k in range(3):
                a = k * 2.1
                m.sphere(0.04 * ms, (mx + math.cos(a) * 0.12 * ms, 0.4 * ms, mz + math.sin(a) * 0.12 * ms), 'white', seg=6)


tb.run(build, 'crooked_tower')

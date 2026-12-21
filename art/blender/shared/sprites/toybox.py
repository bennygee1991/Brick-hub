"""X-15 The loading screen: a toy box opens a little, three toys peep out, and it shuts."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402


W, H, D, T = 1.7, 0.86, 1.0, 0.09


def build(m):
    # The box: four oak sides and a floor, with darker feet
    for s in (1, -1):
        m.box(W, H, T, (0, H / 2 + 0.08, s * (D / 2 - T / 2)), 'oak', mat='plank')
        m.box(T, H, D - 2 * T, (s * (W / 2 - T / 2), H / 2 + 0.08, 0), 'oak', mat='plank')
        for z in (1, -1):
            m.box(0.22, 0.14, 0.22, (s * (W / 2 - 0.16), 0.07, z * (D / 2 - 0.14)), 'wood')
        m.box(0.1, H * 0.98, 0.05, (s * (W / 2 - 0.12), H / 2 + 0.08, D / 2 + 0.015), 'wood', bevel=0.02)
    m.box(W - 2 * T, 0.06, D - 2 * T, (0, 0.13, 0), 'wood')
    m.star(0.27, 0.13, (0, H / 2 + 0.08, D / 2 + 0.05), detail=10)
    with m.node('lid', (0, H + 0.08, -D / 2)):
        m.box(W + 0.12, 0.17, D + 0.12, (0, H + 0.165, 0), 'red', bevel=0.06)
        for x in (-0.5, 0, 0.5):
            for z in (-0.22, 0.22):
                m.cyl(0.13, 0.13, 0.08, (x, H + 0.285, z), 'red', seg=20)
    y = H - 0.27
    with m.node('brick', (-0.48, y, 0.06)):
        m.box(0.42, 0.3, 0.34, (-0.48, y + 0.02, 0.06), 'blue', bevel=0.035)
        for x in (-0.1, 0.1):
            m.cyl(0.07, 0.07, 0.07, (-0.48 + x, y + 0.2, 0.06), 'blue', seg=16)
    with m.node('toy_star', (0, y, 0.06)):
        m.star(0.25, 0.13, (0, y, 0.06), detail=10)
    with m.node('ball', (0.48, y, 0.06)):
        m.sphere(0.2, (0.48, y, 0.06), 'green', seg=24)
        m.torus(0.197, 0.022, (0.48, y, 0.06), 'cream', seg=32, rseg=8, rot=(math.pi / 2, 0, 0.4))


#         0  1     2     3     4     5     6     7     8     9     10    11
LID = (0.0, 0.0, 0.34, 0.6, 0.66, 0.66, 0.66, 0.66, 0.6, 0.34, 0.0, 0.0)
TALL = (1.0, 0.95, 1.04, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.02, 0.93, 1.0)
PEEP = {'brick': (0, 0, 0, 0.3, 0.42, 0.36, 0.3, 0.3, 0.22, 0, 0, 0),
        'toy_star': (0, 0, 0, 0, 0.3, 0.5, 0.42, 0.34, 0.22, 0, 0, 0),
        'ball': (0, 0, 0, 0, 0, 0.28, 0.46, 0.38, 0.22, 0, 0, 0)}


def open_shut(m, i, n):
    sr.turn(m, 'lid', (-LID[i], 0, 0))
    for toy, up in PEEP.items():
        sr.move(m, toy, (0, up[i], 0.05 if up[i] else 0))
    k = TALL[i]
    sr.scale(m, 'all', (1 + (1 - k) * 0.6, k, 1))


sr.group('toybox')
box = sr.model('toybox', build)
sr.setup_sprite_scene(512, 2.3, 2.3, angle='front_high', origin=(0.5, 0.13))
sr.render_actions(box, {'loop': sr.pose(12, open_shut)})
sr.render_still(box, 'still')
sr.finish()

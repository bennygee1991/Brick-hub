"""T-04 The shelf each machine stands on, and the four slow gears on the wall.

    npm run sprites -- homework --only workshop_map_bits"""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_render as sr  # noqa: E402
from _bits import FLAT  # noqa: E402
from _machines import bolt, soft  # noqa: E402


def shelf(m):
    """What a machine stands on, on the wall or on the bench."""
    soft(m, 1.5, 0.15, 0.62, (0, -0.075, 0), 'oak', r=0.06)
    m.box(1.42, 0.05, 0.56, (0, -0.165, 0), 'wood', bevel=0.02)
    for s in (-1, 1):
        x = 0.52 * s
        m.prism([(-0.05, -0.18), (0.05, -0.18), (0.05, -0.5), (-0.05, -0.5)], 0.12, (x, 0, 0.1), 'wood', bevel=0.02)
        bolt(m, x, -0.4, 0.17)


def big_gear(r, teeth, col, inner, hub):
    def build(m):
        n = teeth * 10
        pts = []
        for k in range(n):
            a = math.tau * k / n
            f = r * (0.89 + 0.11 * math.tanh(2.6 * math.sin(teeth * a)))
            pts.append((f * math.cos(a), f * math.sin(a)))
        m.prism(pts, 0.24, (0, 0, 0), col, bevel=0.045, segs=3)
        m.torus(r * 0.66, 0.05, (0, 0, 0.12), col, seg=64, rseg=12)
        m.cyl(r * 0.62, r * 0.62, 0.05, (0, 0, 0.115), inner, seg=56, rot=FLAT, bevel=0.01)
        for k in range(5):
            a = math.tau * k / 5
            m.cyl(r * 0.13, r * 0.13, 0.03, (r * 0.42 * math.cos(a), r * 0.42 * math.sin(a), 0.14), col, seg=28, rot=FLAT, bevel=0.012)
        m.cyl(r * 0.2, r * 0.2, 0.12, (0, 0, 0.18), hub, seg=36, rot=FLAT, bevel=0.03)
        m.sphere(r * 0.09, (0, 0, 0.24), 'silver', 'tin', seg=20, scale=(1, 1, 0.6))
    return build


if __name__ == '__main__':
    sr.group('workshop_map_bits', light='daytime')
    m = sr.model('map', shelf)
    sr.setup_sprite_scene(340, 1.7, 0.9, angle='front_high', origin=(0.5, 0.72))
    sr.render_still(m, 'shelf')
    for i, g in enumerate(((1.0, 10, 'steel', 'slate', 'yellow'), (1.2, 12, 'butter', 'yellow', 'steel'), (1.1, 8, 'butter', 'yellow', 'steel'), (0.95, 9, 'steel', 'slate', 'yellow'))):
        m = sr.model('map', big_gear(*g))
        sr.setup_sprite_scene(320, 2.5, 2.5, angle='front', origin=(0.5, 0.5))
        sr.render_still(m, f'gear_{i}')
    sr.finish()

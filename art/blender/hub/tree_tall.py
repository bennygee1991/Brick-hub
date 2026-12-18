"""A tall poplar-style tree: a stack of leaf balls (accent) on a slim trunk. Prop."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.lathe([(0.0, 0.0), (0.16, 0.0), (0.1, 0.4), (0.08, 1.2), (0.0, 1.2)], (0, 0, 0), 'wood', mat='plank', seg=8)
    for (y, r, dx) in [(1.0, 0.5, 0.0), (1.55, 0.46, 0.06), (2.05, 0.38, -0.04), (2.45, 0.27, 0.02)]:
        m.sphere(r, (dx, y, 0), 'white', mat='accent', seg=m.d(12, 8), scale=(1, 1.15, 1))
    for i in range(m.d(6, 0)):
        a = i * 2.1
        m.sphere(0.07, (math.cos(a) * 0.45, 1.1 + i * 0.22, math.sin(a) * 0.45), 'white', mat='accent2', seg=6)


tb.run(build, 'tree_tall')

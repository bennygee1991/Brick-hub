"""A toy pine tree: three stacked cones (accent: the needle colour, so snow-dusted in winter). Prop."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.cyl(0.13, 0.17, 0.7, (0, 0.35, 0), 'wood', mat='plank', seg=10)
    for i, (r, h, y) in enumerate([(0.85, 1.0, 1.1), (0.68, 0.9, 1.65), (0.48, 0.8, 2.15)]):
        m.cone(r, h, (0, y, 0), 'white', mat='accent', seg=m.d(12, 8), rot=(0, i * 0.4, 0), smooth=False)
        m.cyl(r * 0.98, r * 0.98, 0.06, (0, y - h / 2 + 0.03, 0), 'white', mat='accent', seg=m.d(12, 8), rot=(0, i * 0.4, 0))
    m.sphere(0.08, (0, 2.58, 0), 'white', mat='accent2', seg=8)


tb.run(build, 'tree_pine')

"""A wooden signpost with three arrow boards (the boards are plain; the game's picture signs do the pointing). Prop."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.box(0.4, 0.12, 0.4, (0, 0.06, 0), 'stone', mat='matte', bevel=0.03)
    m.box(0.14, 2.2, 0.14, (0, 1.2, 0), 'wood', mat='plank', bevel=0.03)
    m.sphere(0.1, (0, 2.36, 0), 'yellow', seg=10)
    for i, (y, ry, c) in enumerate([(2.0, 0.0, 'red'), (1.65, 2.2, 'blue'), (1.3, 1.0, 'green')]):
        pts = [(0.1, -0.13), (0.85, -0.13), (1.02, 0.0), (0.85, 0.13), (0.1, 0.13)]
        m.prism(pts, 0.05, (0, y, 0), c, rot=(0, ry, 0))


tb.run(build, 'signpost')

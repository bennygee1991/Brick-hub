"""A street lamp: a stepped base, a fluted post, a lantern with glass and a little roof. Its bulb ('glow') lights at night. Prop."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.cyl(0.2, 0.24, 0.16, (0, 0.08, 0), 'navy', seg=12)
    m.cyl(0.14, 0.18, 0.2, (0, 0.26, 0), 'navy', seg=12)
    m.lathe([(0.1, 0.36), (0.065, 0.7), (0.06, 2.3), (0.09, 2.38), (0.0, 2.38)], (0, 0, 0), 'navy', seg=10)
    m.box(0.36, 0.06, 0.36, (0, 2.4, 0), 'navy', bevel=0.02)
    for s in (-1, 1):
        for t in (-1, 1):
            m.box(0.04, 0.42, 0.04, (s * 0.15, 2.64, t * 0.15), 'navy', bevel=0.01)
    m.sphere(0.17, (0, 2.64, 0), 'white', mat='glow', seg=12)
    m.cone(0.3, 0.22, (0, 2.96, 0), 'navy', seg=4, rot=(0, math.pi / 4, 0), smooth=False)
    m.sphere(0.05, (0, 3.1, 0), 'yellow', seg=8)


tb.run(build, 'lamp')

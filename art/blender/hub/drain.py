"""A round drain cover set in the road. Prop."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.cyl(0.36, 0.36, 0.04, (0, 0.02, 0), 'slate', seg=20, bevel=0.01)
    for k in range(m.d(5, 3)):
        m.box(0.48, 0.02, 0.06, (0, 0.045, -0.24 + k * 0.12), 'navy', bevel=0.008)


tb.run(build, 'drain')

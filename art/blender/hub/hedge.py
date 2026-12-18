"""A trimmed hedge block (2 units long) with a few flowers (accent). Prop for edging paths."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.box(2.0, 0.6, 0.5, (0, 0.32, 0), 'leaf', mat='matte', bevel=0.12)
    for i in range(m.d(5, 0)):
        m.sphere(0.06, (-0.8 + i * 0.4, 0.5 + (i % 2) * 0.08, 0.26), 'white', mat='accent', seg=6)


tb.run(build, 'hedge')

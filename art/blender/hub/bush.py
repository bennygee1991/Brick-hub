"""A round bush with little flowers (accent: the flower colour). Prop."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    for (x, z, r) in [(0, 0, 0.34), (0.32, 0.05, 0.25), (-0.3, 0.06, 0.27), (0.05, -0.2, 0.24)]:
        m.sphere(r, (x, r * 0.72, z), 'leaf', seg=m.d(12, 8), jit=0.08)
    for (x, y, z) in [(0.1, 0.52, 0.22), (-0.2, 0.44, 0.2), (0.36, 0.38, 0.16), (-0.38, 0.3, 0.12), (0.2, 0.3, 0.26)][:m.d(5, 3)]:
        m.sphere(0.065, (x, y, z), 'white', mat='accent', seg=8)
        if m.hi:
            m.sphere(0.03, (x, y + 0.02, z + 0.05), 'yellow', seg=6)


tb.run(build, 'bush')

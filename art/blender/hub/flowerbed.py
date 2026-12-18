"""A round raised flowerbed with a stone rim and mixed flowers (accent: spring blooms). Prop."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.torus(0.9, 0.14, (0, 0.14, 0), 'stone', mat='matte', rot=(math.pi / 2, 0, 0), seg=24, rseg=8)
    m.cyl(0.85, 0.85, 0.2, (0, 0.12, 0), '#6B4A2B', mat='matte', seg=20)
    cols = ['pink', 'yellow', 'white', 'lilac', 'orange']
    for i in range(m.d(9, 5)):
        a, r = i * 2.4, 0.2 + (i % 3) * 0.22
        x, z = math.cos(a) * r, math.sin(a) * r
        m.sphere(0.09, (x, 0.45, z), cols[i % 5] if i % 2 else 'white', mat='toy' if i % 2 else 'accent', seg=8)
        m.sphere(0.12, (x * 0.9, 0.27, z * 0.9), 'leaf', seg=8, jit=0.1)


tb.run(build, 'flowerbed')

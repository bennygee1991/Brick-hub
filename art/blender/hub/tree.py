"""A toy tree: knobbly leaf clusters (accent: the leaf colour) on a trunk, with fruit or blossom (accent2). Prop, under 2k triangles."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.lathe([(0.0, 0.0), (0.2, 0.0), (0.17, 0.1), (0.12, 0.55), (0.1, 0.95), (0.0, 0.95)], (0, 0, 0), 'wood', mat='plank', seg=10)
    m.cyl(0.035, 0.05, 0.4, (0.16, 0.75, 0.05), 'wood', rot=(0, 0, -0.8), seg=6)
    blobs = [(0, 1.1, 0, 0.5), (0.3, 0.88, 0.12, 0.34), (-0.28, 0.92, -0.08, 0.36), (0.04, 1.45, 0.02, 0.34), (-0.1, 1.0, 0.3, 0.3)]
    for (x, y, z, r) in blobs[:m.d(5, 4)]:
        m.sphere(r, (x, y, z), 'white', mat='accent', seg=m.d(12, 8), scale=(1, 0.92, 1))
    for i in range(m.d(10, 0)):
        bx, by, bz, br = blobs[i % 4]
        a, e = i * 2.4, (i % 3) * 0.45 - 0.2
        m.sphere(0.075, (bx + math.cos(a) * math.cos(e) * br, by + math.sin(e) * br, bz + math.sin(a) * math.cos(e) * br), 'white', mat='accent2', seg=8)


tb.run(build, 'tree')

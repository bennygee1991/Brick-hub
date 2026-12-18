"""The square's fountain (stone, two tiers, studs round the rim). The game adds the water and the jet."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    stone, light = '#E8E1D3', '#F4EFE6'
    m.cyl(1.05, 1.1, 0.22, (0, 0.11, 0), stone, mat='matte', seg=32)
    m.torus(1.0, 0.2, (0, 0.27, 0), light, rot=(math.pi / 2, 0, 0), seg=28, rseg=8)
    for k in range(m.d(12, 0)):
        a = math.tau * k / 12
        m.cyl(0.07, 0.07, 0.06, (math.cos(a) * 1.0, 0.49, math.sin(a) * 1.0), light, seg=10)
    m.lathe([(0.2, 0.2), (0.15, 0.5), (0.12, 0.95), (0.0, 0.95)], (0, 0, 0), stone, seg=14)
    m.lathe([(0.0, 0.9), (0.12, 0.9), (0.36, 1.08), (0.42, 1.18), (0.36, 1.2), (0.0, 1.13)], (0, 0, 0), light, seg=20)
    for k in range(m.d(8, 4)):
        a = math.tau * k / 8
        m.sphere(0.05, (math.cos(a) * 0.4, 1.2, math.sin(a) * 0.4), 'sky', seg=6)


tb.run(build, 'fountain')

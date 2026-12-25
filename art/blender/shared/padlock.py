"""X-19 The friendly padlock: a round butter body, a silver loop that pops open, and a keyhole that smiles. 0.4 tall."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    with m.node('loop', (-0.085, 0.24, 0)):
        k, n = m.d(5, 4), m.d(6, 5)
        path = [(0.085, 0.2, 1, 0)] + [(0.085 * math.cos(math.pi * i / n), 0.28 + 0.09 * math.sin(math.pi * i / n), math.cos(math.pi * i / n), math.sin(math.pi * i / n)) for i in range(n + 1)] + [(-0.085, 0.2, -1, 0)]
        v = [(x + nx * 0.026 * math.cos(math.tau * j / k), y + ny * 0.026 * math.cos(math.tau * j / k), 0.026 * math.sin(math.tau * j / k)) for x, y, nx, ny in path for j in range(k)]
        m.solid(v, [(i * k + j, i * k + (j + 1) % k, i * k + k + (j + 1) % k, i * k + k + j) for i in range(len(path) - 1) for j in range(k)], (0, 0, 0), 'silver', 'tin', smooth_angle=80)
    with m.node('body'):
        m.sphere(0.15, (0, 0.135, 0), 'butter', 'shiny', seg=m.d(12, 8), scale=(1, 0.9, 0.62))
        # The keyhole: a round hole, with a smile under it
        m.cyl(0.036, 0.036, 0.02, (0, 0.172, 0.09), 'ink', 'matte', seg=m.d(8, 6), rot=(math.pi / 2, 0, 0), bevel=0.0)
        k = m.d(5, 4)
        arc = [math.pi * (1.15 + 0.7 * i / k) for i in range(k + 1)]
        m.prism([(0.066 * math.cos(a), 0.066 * math.sin(a)) for a in arc] + [(0.046 * math.cos(a), 0.046 * math.sin(a)) for a in reversed(arc)], 0.02, (0, 0.152, 0.087), 'ink', 'matte', bevel=0.0)


if __name__ == '__main__':
    tb.run(build, 'padlock', budget=300)

"""X-01 The town coin: a fat yellow coin with an orange rim and a toy-brick stud. Brick Town money."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m, n=None):
    """n: how many sides. The sprites ask for more, so their edge is truly round."""
    n = n or m.d(20, 12)

    def ring(r, z):
        return [(r * math.cos(math.tau * i / n), r * math.sin(math.tau * i / n), z) for i in range(n)]

    def bands(count, start=0):
        return [[start + a * n + i, start + a * n + n + i, start + a * n + n + (i + 1) % n, start + a * n + (i + 1) % n] for a in range(count) for i in range(n)]
    # Each face: a stud in the middle, then flat out to the rim
    for s in (1, -1):
        v = [(0, 0, s * 0.056)] + ring(0.072, s * 0.054) + ring(0.086, s * 0.03) + ring(0.19, s * 0.03)
        m.solid(v, [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)] + bands(2, 1), col='yellow', mat='shiny', smooth_angle=30)
    rim = [(0.19, 0.03), (0.207, 0.05), (0.25, 0.028), (0.25, -0.028), (0.207, -0.05), (0.19, -0.03)]
    if n > 24:
        rim = [(0.19, 0.03), (0.196, 0.044), (0.208, 0.05), (0.232, 0.048), (0.246, 0.036), (0.25, 0.018)]
        rim += [(r, -z) for r, z in rim[::-1]]
    m.solid([p for r, z in rim for p in ring(r, z)], bands(len(rim) - 1), col='orange', mat='shiny', smooth_angle=70)


if __name__ == '__main__':
    tb.run(build, 'coin', budget=400)

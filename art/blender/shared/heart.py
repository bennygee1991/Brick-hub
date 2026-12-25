"""X-03 The heart: plump, smooth and never broken. 0.45 across, turning about its middle."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def outline(n, w=0.45):
    """Round a heart, starting at the dip in the top. Points in x-y, anticlockwise."""
    pts = []
    for i in range(n):
        a = -math.tau * i / n
        x = 16 * math.sin(a) ** 3
        y = 13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)
        pts.append((x / 32 * w, (y + 2.5) / 32 * w))
    return pts


def heart(m, at=(0, 0, 0), k=1.0, col='red', mat='shiny', n=20, thick=0.2):
    pts = outline(n)
    rings = [(0.45, 0.94), (0.78, 0.72), (0.96, 0.32), (0.96, -0.32), (0.78, -0.72), (0.45, -0.94)]
    v = [(x * s * k, y * s * k, z * thick / 2 * k) for s, z in rings for x, y in pts]
    v += [(0, 0, thick / 2 * k), (0, 0, -thick / 2 * k)]
    f = [(r * n + i, (r + 1) * n + i, (r + 1) * n + (i + 1) % n, r * n + (i + 1) % n) for r in range(len(rings) - 1) for i in range(n)]
    f += [(len(v) - 2, i, (i + 1) % n) for i in range(n)] + [(len(v) - 1, 5 * n + (i + 1) % n, 5 * n + i) for i in range(n)]
    m.solid(v, f, at, col, mat, smooth_angle=80)


def build(m):
    heart(m, n=m.d(24, 14))


if __name__ == '__main__':
    tb.run(build, 'heart', budget=300)

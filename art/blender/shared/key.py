"""X-05 The toy key: a heart-shaped loop, a fat round stem and two chunky teeth. 0.5 long, turning about its middle."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def loop(m, at, w, r, n, k):
    """A tube that follows a heart, the point of the heart at the stem."""
    pts = []
    for i in range(n):
        a = -math.tau * i / n
        pts.append((0.5 * w * math.sin(a) ** 3, (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) / 32 * w * 0.95))
    # Round off the dip and the point, so the fat tube does not fold into itself there
    pts = [tuple((pts[i - 1][k] + pts[i][k] + pts[(i + 1) % n][k]) / 3 for k in (0, 1)) for i in range(n)]
    v, f = [], []
    for i, (x, y) in enumerate(pts):
        a, b = pts[i - 1], pts[(i + 1) % n]
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        nx, ny = (b[1] - a[1]) / d, -(b[0] - a[0]) / d
        v += [(x + nx * r * math.cos(math.tau * j / k), y + ny * r * math.cos(math.tau * j / k), r * math.sin(math.tau * j / k)) for j in range(k)]
    f = [(i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j) for i in range(n) for j in range(k)]
    m.solid(v, f, at, 'yellow', 'shiny', smooth_angle=80)


def build(m):
    loop(m, (0, 0.135, 0), 0.29, 0.029, m.d(16, 10), m.d(6, 4))
    m.lathe([(0, -0.25), (0.024, -0.244), (0.034, -0.225), (0.034, 0.03)], (0, 0, 0), 'yellow', 'shiny', seg=m.d(10, 6), sharp=60, ends=(True, False))
    m.lathe([(0.034, -0.02), (0.056, -0.008), (0.056, 0.022), (0.034, 0.034)], (0, 0, 0), 'orange', 'shiny', seg=m.d(10, 6), sharp=60, ends=(False, False))
    for y, w in ((-0.2, 0.1), (-0.12, 0.075)):
        m.box(w, 0.055, 0.055, (0.02 + w / 2, y, 0), 'yellow', 'shiny', bevel=0.012, grid=99)


if __name__ == '__main__':
    tb.run(build, 'key', budget=400)

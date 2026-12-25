"""X-09 The goal arch: two toy-brick towers and a banner of stars that bounces. The way through is 4 wide and 2.6 tall."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


X = 2.32


def banner(m, col, r0, h, depth, y0, inset=0.0, mat='toy'):
    """A curved board from tower to tower, higher in the middle."""
    n, w = m.d(10, 6), 2 * X + 0.3 - inset
    line = [(-w / 2 + w * i / n, 0.34 * (1 - (2 * i / n - 1) ** 2)) for i in range(n + 1)]
    m.prism([(x, y + y0) for x, y in line] + [(x, y + y0 + h) for x, y in reversed(line)], depth, (0, 0, 0), col, mat, bevel=r0)


def star(r):
    return [(-math.sin(math.pi * i / 5) * r * (0.52 if i % 2 else 1), math.cos(math.pi * i / 5) * r * (0.52 if i % 2 else 1)) for i in range(10)]


def build(m):
    with m.node('towers'):
        for s, col in ((-1, 'red'), (1, 'blue')):
            for k in range(3):
                a = 0.6 - (0.0 if k % 2 == 0 else 0.05)
                m.box(a, 0.86, a, (s * X, 0.43 + k * 0.87, 0), col if k != 1 else 'cream', bevel=0.05, grid=99)
            m.box(0.72, 0.12, 0.72, (s * X, 0.06, 0), 'yellow', bevel=0.03, grid=99)
    with m.node('banner', (0, 3.5, 0)):
        banner(m, 'orange', 0.0, 0.78, 0.26, 2.62)
        banner(m, 'cream', 0.0, 0.6, 0.32, 2.71, 0.16)
        for i in range(5):
            x = (i - 2) * 0.86
            y = 3.01 + 0.34 * (1 - (x / (X + 0.15)) ** 2)
            for z in (1, -1):
                m.prism(star(0.24 if i != 2 else 0.29), 0.07, (x, y, z * 0.185), 'yellow', 'shiny', rot=(0, 0 if z > 0 else math.pi, 0), bevel=0.0)
        for s, col in ((-1, 'red'), (1, 'blue')):
            for dx in (-0.14, 0.14):
                m.cyl(0.1, 0.1, 0.12, (s * X + dx, 3.46, 0), col, seg=m.d(8, 6), bevel=0.0)
    m.marker('confetti_l', (-X, 3.6, 0))
    m.marker('confetti_r', (X, 3.6, 0))


if __name__ == '__main__':
    tb.run(build, 'goal_arch', budget=1500)

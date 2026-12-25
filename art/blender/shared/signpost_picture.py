"""X-10 A signpost with a picture on it: the game paints the board. 1.8 tall."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


TILT = (-0.14, 0, 0)


def rounded(w, h, r, n):
    return [(sx * (w / 2 - r) + r * math.cos(math.pi / 2 * (q + i / n)), sy * (h / 2 - r) + r * math.sin(math.pi / 2 * (q + i / n)))
            for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for i in range(n + 1)]


def build(m):
    n = m.d(3, 2)
    m.cyl(0.06, 0.07, 1.2, (0, 0.6, -0.06), 'oak', 'plank', seg=m.d(10, 6), bevel=0.0)
    m.lathe([(0.07, 0), (0.085, 0.02), (0.05, 0.06), (0, 0.07)], (0, 1.73, -0.13), 'yellow', 'shiny', seg=m.d(10, 6), ends=(False, True))
    m.prism(rounded(0.98, 0.78, 0.14, n), 0.07, (0, 1.38, 0), 'oak', 'plank', rot=TILT, bevel=0.018)
    m.prism(rounded(0.88, 0.68, 0.1, n), 0.03, (0, 1.386, 0.042), 'cream', 'matte', rot=TILT, bevel=0.0)
    with m.node('picture', (0, 1.387, 0.062)):
        m.box(0.76, 0.56, 0.006, (0, 1.387, 0.062), 'white', 'accent', rot=TILT, bevel=0.0, grid=99)
    for i in range(m.d(7, 5)):
        a = i * 2.4
        r = 0.12 + 0.03 * (i % 2)
        m.cone(0.055, 0.2 + 0.05 * (i % 3), (r * math.cos(a), 0.1, r * math.sin(a) - 0.04), 'leaf' if i % 2 else 'green', 'matte', seg=5, rot=(0.35 * math.sin(a), 0, -0.35 * math.cos(a)))


if __name__ == '__main__':
    tb.run(build, 'signpost_picture', budget=700)

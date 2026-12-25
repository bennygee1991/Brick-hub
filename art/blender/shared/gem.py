"""The gem every game shares: chunky and round-tipped, with a flat top. White facets take the game's colour."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def gem(m, col='white', mat='accent'):
    n = 8
    rings = [(0.05, 0.0), (0.21, 0.25), (0.215, 0.285), (0.135, 0.4)]      # rounded tip, girdle, table
    verts, faces = [], []
    for k, (r, y) in enumerate(rings):
        for i in range(n):
            a = (i + (0.5 if k in (1, 2) else 0)) * math.tau / n
            verts.append((math.cos(a) * r, y, math.sin(a) * r))
    for k in range(len(rings) - 1):
        for i in range(n):
            a, b, c, d = k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i
            faces += [(a, d, c, b)] if k == 1 else ([(a, d, b), (b, d, c)] if k == 0 else [(a, d, b), (d, c, b)])
    faces += [tuple(range(n))[::1], tuple(range(3 * n, 4 * n))[::-1]]
    m.solid(verts, faces, (0, 0, 0), col, mat, smooth_angle=8)


def build(m):
    gem(m)


if __name__ == '__main__':
    tb.run(build, 'gem', budget=300)

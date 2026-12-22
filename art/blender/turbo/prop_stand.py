"""K03 A grandstand 10 m long that joins end to end with the next. The animals in it are cards the game puts at the seats."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    L, D = 10.0, 1.1
    for k in range(4):
        m.box(L - 0.24, 0.6 * (k + 1), D, (0, 0.3 * (k + 1), -k * D), ('silver', 'white')[k % 2], bevel=0.04, grid=4)
        if m.hi:
            for i in range(10):
                m.cyl(0.11, 0.12, 0.07, (-4.5 + i * 1.0, 0.6 * (k + 1) + 0.035, -k * D + 0.42), ('silver', 'white')[k % 2], seg=8, bevel=0)
        for i in range(10):
            m.marker(f'seat_{k * 10 + i + 1:03d}', (-4.5 + i + 0.25 * (k % 2) - 0.12, 0.6 * (k + 1), -k * D))
    # Red side walls, thin so that two stands can touch
    side = [(0.62, 0), (0.62, 0.9), (-3.75, 3.35), (-3.95, 3.35), (-3.95, 0)]
    for s in (-1, 1):
        # Drawn in x-y, then turned to face sideways
        m.prism([(-z, y) for z, y in side], 0.16, (s * (L / 2 - 0.08), 0, 0), 'red', rot=(0, math.pi / 2, 0), bevel=0.04)
    m.box(L - 0.24, 1.0, 0.16, (0, 2.85, -3.85), 'red', bevel=0.04, grid=4)
    # Four posts and a white roof
    for x in (-4.7, 4.7):
        m.cyl(0.11, 0.11, 5.1, (x, 2.55, -3.6), 'white', seg=m.d(10, 6), bevel=0)
        m.cyl(0.11, 0.11, 4.9, (x, 2.45, 0.35), 'white', seg=m.d(10, 6), bevel=0)
    m.box(L, 0.2, 4.9, (0, 5.05, -1.6), 'white', rot=(0.06, 0, 0), bevel=0.05, grid=4)
    m.box(L, 0.34, 0.14, (0, 4.86, 0.84), 'red', bevel=0.04, grid=4)
    # Bunting under the front of the roof
    cols = ('red', 'sky', 'white', 'orange')
    n = 16
    for i in range(n):
        a = -L / 2 + L * i / n + 0.04
        b = a + L / n - 0.08
        y, z = 4.7, 0.86
        m.solid([(a, y, z + 0.015), (b, y, z + 0.015), ((a + b) / 2, y - 0.55, z), (a, y, z - 0.015), (b, y, z - 0.015)], [[0, 1, 2], [3, 4, 2], [0, 3, 2], [1, 4, 2]], col=cols[i % 4], mat='fabric')


if __name__ == '__main__':
    tb.run(build, 'prop_stand', budget=3000)

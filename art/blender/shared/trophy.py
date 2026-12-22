"""X-17 Trophy cups: bronze, silver and gold. A round toy cup, two fat handles, a raised star and an oak base."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def cup(m, col, rim, y0=0.0, k=1.0, x=0.0, star=True):
    """The cup by itself, standing at height y0. Other games add their own base or topper."""
    n = m.d(18, 12)
    prof = [(0.13, 0), (0.13, 0.03), (0.045, 0.07), (0.04, 0.13), (0.09, 0.17), (0.19, 0.24), (0.235, 0.34), (0.24, 0.5)]
    m.lathe([(r * k, y * k) for r, y in prof], (x, y0, 0), col, mat='tin', seg=n, sharp=50, ends=(False, False))
    m.lathe([(r * k, y * k) for r, y in ((0.24, 0.5), (0.262, 0.51), (0.262, 0.54), (0.215, 0.54), (0.19, 0.34))], (x, y0, 0), rim, mat='tin', seg=n, sharp=50, ends=(False, False))
    m.lathe([(0.19 * k, 0.34 * k), (0.1 * k, 0.25 * k), (0, 0.23 * k)], (x, y0, 0), rim, mat='tin', seg=n)
    for s in (-1, 1):
        m.torus(0.105 * k, 0.03 * k, (x + s * 0.265 * k, y0 + 0.37 * k, 0), col, mat='tin', seg=m.d(9, 6), rseg=m.d(5, 4), arc=math.pi * 1.4, rot=(0, 0, -math.pi * 0.78 if s > 0 else math.pi * 0.38))
    if star:
        m.star(0.115 * k, 0.07 * k, (x, y0 + 0.37 * k, 0.232 * k), 'white', rim, mat='shiny', detail=m.d(2, 1))


def trophy(col, rim):
    def build(m):
        m.box(0.44, 0.17, 0.4, (0, 0.085, 0), 'oak', mat='toy', bevel=0.035, grid=9)
        m.box(0.24, 0.09, 0.03, (0, 0.085, 0.2), rim, mat='tin', bevel=0.01, grid=9)
        m.box(0.36, 0.05, 0.33, (0, 0.19, 0), 'red', bevel=0.015, grid=9)
        cup(m, col, rim, y0=0.21, k=1.09)
    return build


if __name__ == '__main__':
    tb.run_many({
        'trophy_bronze': trophy('brick', 'brick_dark'),
        'trophy_silver': trophy('silver', 'steel'),
        'trophy_gold': trophy('yellow', 'orange'),
    }, budget=900)

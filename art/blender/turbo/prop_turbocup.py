"""R04 The Turbo Cup: the shared gold cup, twice the size, with a chequered band and a little car on top.
The bronze, silver and gold cups are art/blender/shared/trophy.py."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "shared"))
import toybrick as tb  # noqa: E402

from trophy import cup  # noqa: E402


def build(m):
    n = m.d(18, 12)
    m.lathe([(0.3, 0), (0.3, 0.05), (0.26, 0.08), (0.26, 0.2), (0.22, 0.24)], (0, 0, 0), 'cream', seg=n, ends=(False, True))
    # The chequered band
    c = 20
    for col, odd in (('white', 0), ('ink', 1)):
        v, f = [], []
        for i in range(c):
            for j in range(2):
                if (i + j) % 2 != odd:
                    continue
                k = len(v)
                for a, y in ((i, 0.09 + j * 0.05), (i + 1, 0.09 + j * 0.05), (i + 1, 0.14 + j * 0.05), (i, 0.14 + j * 0.05)):
                    t = math.tau * a / c
                    v.append((0.268 * math.sin(t), y, 0.268 * math.cos(t)))
                f.append([k, k + 1, k + 2, k + 3])
        m.strip(v, f, col)
    cup(m, 'yellow', 'orange', y0=0.23, k=1.35)
    # A gold lid, and the little car standing on it
    m.lathe([(0.3, 0.95), (0.29, 0.98), (0.16, 1.03), (0, 1.04)], (0, 0, 0), 'yellow', mat='tin', seg=n)
    with m.node('car', (0, 1.03, 0)):
        m.box(0.17, 0.065, 0.32, (0, 1.09, 0), 'red', mat='shiny', bevel=0.025, grid=9)
        m.box(0.13, 0.065, 0.14, (0, 1.145, -0.02), 'white', bevel=0.025, grid=9)
        for x in (-1, 1):
            for z in (-0.1, 0.1):
                m.cyl(0.042, 0.042, 0.035, (x * 0.09, 1.065, z), 'navy', mat='matte', seg=8, rot=(0, 0, math.pi / 2), bevel=0)


if __name__ == '__main__':
    tb.run(build, 'prop_turbocup', budget=1500)

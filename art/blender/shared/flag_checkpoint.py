"""X-08 The checkpoint flag: a stone foot, a white pole and a little flag that slides up when it is reached. 1.6 tall."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


TOP = 1.27


def cloth(m):
    """A thick flag with round corners and a slow wave in it."""
    nx, h, w, t = m.d(5, 3), 0.36, 0.52, 0.045
    v = []
    for i in range(nx + 1):
        x = w * i / nx
        z = 0.035 * math.sin(x / w * math.tau * 0.8)
        hh = h / 2 * (1 if 0 < i < nx else 0.86)
        v += [(x + 0.03, y, z + s * t / 2 * q) for s, y, q in ((1, hh * 0.86, 1), (0, hh, 0), (-1, hh * 0.86, 1), (-1, -hh * 0.86, 1), (0, -hh, 0), (1, -hh * 0.86, 1))]
    f = [(i * 6 + j, i * 6 + (j + 1) % 6, i * 6 + 6 + (j + 1) % 6, i * 6 + 6 + j) for i in range(nx) for j in range(6)]
    f += [tuple(range(6)), tuple(range(nx * 6 + 5, nx * 6 - 1, -1))]
    m.solid(v, f, (0, TOP, 0), 'white', 'accent', smooth_angle=50)


def build(m):
    with m.node('pole'):
        m.lathe([(0.2, 0), (0.21, 0.05), (0.17, 0.13), (0.1, 0.165), (0, 0.17)], (0, 0, 0), 'stone', 'matte', seg=m.d(14, 8), ends=(False, True), sharp=60)
        m.cyl(0.04, 0.045, 1.36, (0, 0.82, 0), 'white', 'shiny', seg=m.d(10, 6), bevel=0.0, caps=False)
        m.sphere(0.085, (0, 1.525, 0), 'yellow', 'shiny', seg=m.d(12, 8))
    with m.node('flag', (0, TOP, 0)):
        cloth(m)
        for s in (1, -1):
            m.cyl(0.055, 0.055, 0.05, (0, TOP + s * 0.12, 0), 'cream', 'toy', seg=m.d(10, 6), bevel=0.0)


if __name__ == '__main__':
    tb.run(build, 'flag_checkpoint', budget=500)

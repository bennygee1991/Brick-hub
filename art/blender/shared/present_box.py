"""X-07 A present for any day: the game picks the colour, the ribbon is cream with a fat bow. 0.6 across."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def bow(m, y):
    for s in (1, -1):
        m.torus(0.07, 0.042, (s * 0.105, y + 0.062, 0), 'cream', 'matte', seg=m.d(8, 6), rseg=m.d(5, 4), rot=(0, 0, s * 0.35))
        m.box(0.07, 0.022, 0.15, (s * 0.075, y + 0.006, 0.08), 'cream', 'matte', bevel=0.008, grid=99, rot=(0.1, s * 0.55, 0))
    m.sphere(0.05, (0, y + 0.045, 0), 'cream', 'matte', seg=m.d(6, 6), scale=(1, 0.95, 1.05))


def build(m):
    with m.node('body'):
        m.box(0.54, 0.44, 0.54, (0, 0.22, 0), 'white', 'accent', bevel=0.035, grid=99)
        m.box(0.12, 0.42, 0.562, (0, 0.215, 0), 'cream', 'matte', bevel=0.0, grid=99)
        m.box(0.562, 0.42, 0.12, (0, 0.2145, 0), 'cream', 'matte', bevel=0.0, grid=99)
    with m.node('lid', (0, 0.43, -0.3)):
        m.box(0.6, 0.13, 0.6, (0, 0.485, 0), 'white', 'accent', bevel=0.03, grid=99)
        m.box(0.125, 0.128, 0.616, (0, 0.492, 0), 'cream', 'matte', bevel=0.008, grid=99)
        m.box(0.616, 0.127, 0.125, (0, 0.4915, 0), 'cream', 'matte', bevel=0.008, grid=99)
        with m.node('bow', (0, 0.55, 0)):
            bow(m, 0.555)


if __name__ == '__main__':
    tb.run(build, 'present_box', budget=600)

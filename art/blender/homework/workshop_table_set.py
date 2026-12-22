"""T-09 The Times Tables table in the classroom: a little oak workbench with a green vice, a toy robot, a
pile of cogs, a crate of bolts, and a pegboard behind with two tools. Made at the size it stands in the
room. The robot's arm is a node, so the room can make it wave."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, 'sprites'), os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402
from _bits import FLAT, cog_points  # noqa: E402

TOP = 0.92      # the bench's top


def bench(m):
    for k in range(2):
        m.box(2.3, 0.14, 0.58, (0, TOP - 0.07, -0.29 + 0.58 * k), 'oak', 'plank', bevel=0.035, grid=1.2)
    m.box(2.1, 0.14, 0.95, (0, TOP - 0.2, 0), 'green', bevel=0.03, grid=1.2)
    for x in (-0.95, 0.95):
        for z in (-0.4, 0.4):
            m.box(0.16, TOP - 0.2, 0.16, (x, (TOP - 0.2) / 2, z), 'wood', bevel=0.03)
    m.box(1.9, 0.07, 0.8, (0, 0.24, 0), 'wood', 'plank', bevel=0.02, grid=1.2)
    # The pegboard
    m.box(2.2, 0.8, 0.07, (0, TOP + 0.42, -0.54), 'oak', bevel=0.03, grid=1.2)
    m.box(2.3, 0.08, 0.11, (0, TOP + 0.84, -0.54), 'wood', bevel=0.02)
    verts, faces = [], []
    for i in range(10):
        for j in range(3):
            n, x, y = len(verts), (i - 4.5) * 0.21, TOP + 0.2 + j * 0.22
            verts += [(x + 0.026 * math.cos(math.tau * k / 6), y + 0.026 * math.sin(math.tau * k / 6), -0.501) for k in range(6)]
            faces.append(tuple(range(n, n + 6)))
    m.strip(verts, faces, 'wood', 'matte')


def tools(m):
    x, y, z = -0.72, TOP + 0.62, -0.45         # a hammer
    m.cyl(0.035, 0.045, 0.46, (x, y - 0.2, z), 'yellow', seg=8, bevel=0.0)
    m.cyl(0.08, 0.08, 0.32, (x, y, z), 'red', seg=10, rot=(0, 0, math.pi / 2), bevel=0.02)
    x = 0.78                                   # and a spanner
    m.torus(0.08, 0.034, (x, y, z), 'steel', 'tin', seg=12, rseg=5)
    m.box(0.08, 0.3, 0.05, (x, y - 0.22, z), 'steel', 'tin', bevel=0.015)
    m.torus(0.09, 0.038, (x, y - 0.44, z), 'steel', 'tin', seg=12, rseg=5, arc=math.radians(280), rot=(0, 0, math.radians(-50)))


def vice(m):
    x, z = -0.8, 0.3
    m.box(0.3, 0.09, 0.3, (x, TOP + 0.045, z), 'leaf', bevel=0.025)
    for dz, c in ((-0.08, 'green'), (0.11, 'green')):
        m.box(0.3, 0.22, 0.09, (x, TOP + 0.19, z + dz), c, bevel=0.025)
    m.cyl(0.035, 0.035, 0.2, (x, TOP + 0.15, z + 0.23), 'silver', 'tin', seg=8, rot=FLAT, bevel=0.0)
    m.cyl(0.02, 0.02, 0.26, (x, TOP + 0.15, z + 0.31), 'orange', seg=6, rot=(0, 0, math.pi / 2), bevel=0.0)


def cogs(m):
    for x, y, z, r, c, t in ((0.02, 0.035, 0.36, 0.17, 'pink', 0.1), (0.3, 0.035, 0.4, 0.14, 'blue', 0.5), (0.15, 0.105, 0.36, 0.15, 'yellow', 0.9)):
        m.prism(cog_points(r, 6, 0.16, t)[::2], 0.07, (x, TOP + y, z), c, rot=FLAT, bevel=0.0)
        m.cyl(r * 0.35, r * 0.35, 0.03, (x, TOP + y + 0.04, z), 'cream', seg=8, bevel=0.0)


def crate(m):
    x, z, w, h = 0.8, 0.12, 0.46, 0.26
    m.box(w - 0.04, 0.05, w - 0.04, (x, TOP + 0.12, z), 'wood', bevel=0.01)
    for s in (-1, 1):
        m.box(w, h, 0.05, (x, TOP + h / 2, z + s * (w / 2 - 0.025)), 'oak', 'plank', bevel=0.015)
        m.box(0.05, h, w - 0.1, (x + s * (w / 2 - 0.025), TOP + h / 2, z), 'oak', 'plank', bevel=0.015)
    for dx, dz, r in ((-0.09, -0.06, 0.4), (0.09, -0.02, -0.5), (-0.03, 0.09, 1.2)):
        m.cyl(0.075, 0.075, 0.06, (x + dx, TOP + 0.27, z + dz), 'silver', 'tin', seg=6, rot=(r * 0.4, 0, 0.3 * r), bevel=0.0)
        m.cyl(0.035, 0.035, 0.14, (x + dx, TOP + 0.19, z + dz), 'steel', 'tin', seg=6, rot=(r * 0.4, 0, 0.3 * r), bevel=0.0)


def robot(m):
    """The robot everyone starts with, as a toy on the bench."""
    o = (-0.3, TOP, 0.02)

    def at(x, y, z=0.0):
        return (o[0] + x, o[1] + y, o[2] + z)
    with m.node('mini_robot', o):
        for s in (-1, 1):
            m.cyl(0.055, 0.055, 0.05, at(0.075 * s, 0.055, 0.01), 'slate', seg=10, rot=FLAT, bevel=0.012)
            m.cyl(0.025, 0.025, 0.02, at(0.075 * s, 0.055, 0.04), 'yellow', seg=6, rot=FLAT, bevel=0.0)
            m.cyl(0.03, 0.03, 0.1, at(0.075 * s, 0.13), 'green', seg=6, bevel=0.0)
            m.sphere(0.045, at(0.19 * s, 0.3), 'blue', seg=8)
        m.lathe([(0, 0.15), (0.13, 0.15), (0.165, 0.2), (0.165, 0.32), (0.1, 0.37), (0, 0.37)], o, 'orange', seg=12)
        m.cyl(0.05, 0.05, 0.02, at(-0.06, 0.26, 0.155), 'cream', seg=8, rot=FLAT, bevel=0.0)
        m.box(0.4, 0.26, 0.26, at(0, 0.51), 'steel', bevel=0.05)
        m.box(0.31, 0.17, 0.02, at(0, 0.51, 0.132), 'ink', bevel=0.008)
        for s in (-1, 1):
            m.box(0.045, 0.065, 0.01, at(0.07 * s, 0.515, 0.147), 'sky', bevel=0.004)
        m.cyl(0.012, 0.012, 0.1, at(0.09, 0.68), 'silver', seg=5, bevel=0.0)
        m.sphere(0.04, at(0.09, 0.75), 'red', 'shiny', seg=8)
        m.cyl(0.028, 0.028, 0.17, at(-0.2, 0.21), 'blue', seg=6, bevel=0.0)
        m.sphere(0.04, at(-0.2, 0.12), 'steel', seg=6)
        with m.node('mini_arm', at(0.19, 0.3)):
            m.cyl(0.028, 0.028, 0.17, at(0.2, 0.21), 'blue', seg=6, bevel=0.0)
            m.sphere(0.04, at(0.2, 0.12), 'steel', seg=6)


def build(m):
    bench(m), tools(m), vice(m), cogs(m), crate(m), robot(m)


if __name__ == '__main__':
    tb.run_many({'workshop_table_set': build}, budget=3000)

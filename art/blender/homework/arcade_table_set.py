"""A16 The Learning Arcade's corner of the classroom: a round table with a plum cabinet on it, Penny's face on its screen,
a small Penny on top, and a row of tokens. Made at the size it stands in.

    npm run models -- homework arcade_table_set --render"""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, 'sprites'), os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402

TOP, FLAT = 0.92, (math.pi / 2, 0, 0)


def table(m):
    m.cyl(1.16, 1.16, 0.13, (0, TOP - 0.065, 0), 'oak', 'plank', seg=20, bevel=0.03)
    m.cyl(1.02, 1.02, 0.1, (0, TOP - 0.17, 0), 'lilac', seg=20, bevel=0.0)
    m.cyl(0.12, 0.17, TOP - 0.2, (0, (TOP - 0.2) / 2, 0), 'wood', seg=12, bevel=0.0)
    m.cyl(0.46, 0.54, 0.08, (0, 0.04, 0), 'wood', seg=20, bevel=0.0)


def face(m, x, y, z, r, seg=16):
    """Penny: a gold token with eyes and a smile."""
    m.cyl(r, r, r * 0.42, (x, y, z), 'orange', 'shiny', seg=seg, rot=FLAT, bevel=0.0)
    m.cyl(r * 0.84, r * 0.84, r * 0.5, (x, y, z), 'yellow', 'shiny', seg=seg, rot=FLAT, bevel=0.0)
    f = z + r * 0.26
    for s in (-1, 1):
        m.sphere(r * 0.2, (x + s * r * 0.33, y + r * 0.12, f), 'white', 'shiny', seg=8, scale=(0.9, 1.15, 0.4))
        m.sphere(r * 0.12, (x + s * r * 0.31, y + r * 0.1, f + r * 0.07), 'ink', 'shiny', seg=6, scale=(0.9, 1.15, 0.4))
        m.sphere(r * 0.12, (x + s * r * 0.58, y - r * 0.2, f - r * 0.02), 'pink', 'matte', seg=6, scale=(1.1, 0.7, 0.3))
    for k in range(5):
        a = math.pi * (1.18 + 0.64 * k / 4)
        m.sphere(r * 0.055, (x + r * 0.34 * math.cos(a), y - r * 0.12 + r * 0.3 * math.sin(a), f + r * 0.01), 'ink', 'matte', seg=4, scale=(1.7, 1, 0.6))


def cabinet(m):
    y = TOP
    m.box(0.72, 1.06, 0.5, (0, y + 0.56, -0.12), 'plum', 'shiny', bevel=0.05, grid=3)
    # The gold trim, the screen, the buttons and the bulbs
    for s in (-1, 1):
        m.box(0.05, 1.04, 0.06, (s * 0.35, y + 0.56, 0.14), 'yellow', 'shiny', bevel=0.0, grid=3)
    m.box(0.74, 0.05, 0.06, (0, y + 1.07, 0.14), 'yellow', 'shiny', bevel=0.0, grid=3)
    m.box(0.6, 0.44, 0.04, (0, y + 0.76, 0.14), 'ink', bevel=0.0, grid=3)
    m.box(0.52, 0.36, 0.03, (0, y + 0.76, 0.155), 'cream', 'matte', bevel=0.0, grid=3)
    face(m, 0, y + 0.76, 0.16, 0.14)
    m.box(0.66, 0.07, 0.24, (0, y + 0.46, 0.2), 'navy', bevel=0.0, rot=(0.3, 0, 0), grid=3)
    for x, c in ((-0.18, 'red'), (0, 'yellow'), (0.18, 'blue')):
        m.sphere(0.048, (x, y + 0.505, 0.22), c, 'shiny', seg=8, scale=(1, 0.7, 1))
    for k in range(6):
        m.sphere(0.03, (-0.26 + k * 0.104, y + 1.015, 0.15), 'butter', 'glow', seg=6)
    m.box(0.42, 0.2, 0.03, (0, y + 0.22, 0.135), 'purple', bevel=0.0, grid=3)


def penny(m):
    x, y, z = 0.02, TOP + 1.36, -0.06
    face(m, x, y, z, 0.2, 16)
    for s, hy in ((-1, -0.1), (1, 0.17)):
        m.cyl(0.024, 0.024, 0.15, (x + s * 0.23, y + hy * 0.5, z), 'orange', seg=8, rot=(0, 0, -s * (0.8 if hy > 0 else 2.2)), bevel=0.0)
        m.sphere(0.042, (x + s * 0.29, y + hy, z + 0.01), 'orange', seg=6)
        m.cyl(0.024, 0.024, 0.09, (x + s * 0.075, y - 0.21, z), 'orange', seg=8, bevel=0.0)
        m.sphere(0.05, (x + s * 0.08, y - 0.25, z + 0.03), 'oak', seg=6, scale=(1, 0.55, 1.3))
    m.cyl(0.075, 0.075, 0.08, (x + 0.02, y + 0.225, z), 'plum', seg=12, bevel=0.0)
    m.cyl(0.083, 0.083, 0.03, (x + 0.02, y + 0.2, z), 'butter', seg=12, bevel=0.0)


def bits(m):
    for i, (x, z) in enumerate(((0.62, 0.4), (0.76, 0.24), (0.5, 0.58), (-0.62, 0.44))):
        for k in range((3, 1, 1, 2)[i]):
            m.cyl(0.085, 0.085, 0.035, (x + 0.01 * k, TOP + 0.018 + k * 0.036, z), 'yellow' if k % 2 == 0 else 'orange', 'shiny', seg=10, bevel=0.0)
    # A duck in a hat, waiting for its turn
    x, z = -0.72, 0.08
    m.sphere(0.12, (x, TOP + 0.08, z), 'yellow', 'shiny', seg=10, scale=(0.9, 0.75, 1.2))
    m.sphere(0.075, (x, TOP + 0.2, z + 0.07), 'yellow', 'shiny', seg=10)
    m.sphere(0.035, (x, TOP + 0.19, z + 0.145), 'orange', seg=6, scale=(1, 0.5, 1.2))
    for s in (-1, 1):
        m.sphere(0.014, (x + s * 0.035, TOP + 0.22, z + 0.13), 'ink', 'shiny', seg=5)
    m.cyl(0.05, 0.06, 0.05, (x, TOP + 0.275, z + 0.06), 'red', seg=12, bevel=0.0)


def build(m):
    table(m), cabinet(m), penny(m), bits(m)


if __name__ == '__main__':
    tb.run_many({'arcade_table_set': build}, budget=3000)

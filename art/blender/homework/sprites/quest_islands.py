"""Q-03 The fourteen islands of the Maths Quest map: painted wooden pieces with scenery on little stands.

    npm run sprites -- homework --only quest_islands

The pack asks for the islands painted into one picture of the lid. The map stretches with the screen, so each is a
picture of its own and stays under its button; the sea and the wooden rim are quest_lid.py. An island is
2 wide and stands on (0, 0, 0). Its colours are regions.ts `look`, and what stands on it is what the
drawing in quest/art.ts shows."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402
from _machines import soft  # noqa: E402
from _quest import DOWN, blob, disc, lolly, pine, slab  # noqa: E402

TOP = 0.0       # where things stand


def flower(m, x, z, col, h=0.2):
    m.cyl(0.018, 0.018, h, (x, h / 2, z), 'leaf', 'matte', seg=8)
    for k in range(5):
        a = math.tau * k / 5
        m.sphere(0.045, (x + 0.05 * math.cos(a), h + 0.05 * math.sin(a), z), col, 'matte', seg=12, scale=(1, 1, 0.6))
    m.sphere(0.035, (x, h, z + 0.025), 'yellow' if col != 'yellow' else 'orange', 'matte', seg=12)


def hoop(m, x, z, col, buttons):
    m.torus(0.27, 0.035, (x, 0.04, z), col, 'toy', seg=48, rseg=12, rot=DOWN)
    for (dx, dz), c in zip(((-0.09, 0.05), (0.09, 0.07), (0.0, -0.09)), buttons):
        m.cyl(0.06, 0.06, 0.05, (x + dx, 0.03, z + dz), c, 'toy', seg=24, bevel=0.015)


def meadow(m):
    lolly(m, -0.62, -0.28, 0.62)
    lolly(m, 0.7, -0.22, 0.46, 'grass')
    hoop(m, -0.28, 0.2, 'red', ('yellow', 'yellow', 'yellow'))
    hoop(m, 0.33, 0.24, 'purple', ('blue', 'blue', 'blue'))
    for x, z, c in ((-0.2, -0.36, 'pink'), (0.08, -0.3, 'yellow'), (0.36, -0.38, 'white'), (0.02, 0.5, 'pink'), (-0.72, 0.16, 'white')):
        flower(m, x, z, c)


def house(m, x, z, w, h, d, wall, roof, door='wood'):
    m.box(w, h, d, (x, h / 2, z), wall, 'matte', bevel=0.025)
    r = h * 0.62
    m.prism([(-w * 0.64, 0), (w * 0.64, 0), (0, r)], d * 1.2, (x, h, z), roof, 'matte', bevel=0.03)
    m.box(w * 0.26, h * 0.5, 0.03, (x - w * 0.18, h * 0.25, z + d / 2), door, 'matte', bevel=0.01)
    m.box(w * 0.26, w * 0.26, 0.03, (x + w * 0.22, h * 0.58, z + d / 2), 'glass', 'matte', bevel=0.01)


def village(m):
    house(m, -0.42, -0.05, 0.52, 0.42, 0.42, 'cream', 'brick')
    # A round house with a pointed hat, and a square one with a flat blue lid: shapes
    m.cyl(0.24, 0.24, 0.5, (0.24, 0.25, -0.26), 'butter', 'matte', seg=36, bevel=0.025)
    m.cone(0.33, 0.4, (0.24, 0.7, -0.26), 'blue', 'matte', seg=36)
    m.cyl(0.085, 0.085, 0.03, (0.24, 0.32, -0.02), 'glass', 'matte', seg=24, rot=FLAT, bevel=0.008)
    m.box(0.4, 0.34, 0.34, (0.62, 0.17, 0.12), 'white', 'matte', bevel=0.025)
    m.box(0.48, 0.09, 0.42, (0.62, 0.38, 0.12), 'red', 'matte', bevel=0.03)
    m.box(0.12, 0.2, 0.03, (0.62, 0.1, 0.29), 'wood', 'matte', bevel=0.01)
    lolly(m, -0.8, 0.12, 0.42)
    lolly(m, 0.1, 0.38, 0.32)


def pwoods(m):
    pine(m, -0.62, -0.12, 0.85)
    pine(m, 0.02, -0.4, 1.05)
    pine(m, 0.64, -0.12, 0.85)
    m.cyl(0.04, 0.045, 0.62, (0.05, 0.31, 0.24), 'wood', 'matte', seg=16, bevel=0.01)
    for y, s, c in ((0.55, 1, 'oak'), (0.36, -1, 'butter')):
        m.prism([(-0.2 * s, -0.07), (0.16 * s, -0.07), (0.28 * s, 0), (0.16 * s, 0.07), (-0.2 * s, 0.07)][::s], 0.05, (0.05, y, 0.3), c, 'matte', bevel=0.012)
    m.cyl(0.14, 0.16, 0.16, (-0.4, 0.08, 0.36), 'wood', 'matte', seg=28, bevel=0.02)
    m.cyl(0.12, 0.12, 0.02, (-0.4, 0.165, 0.36), 'oak', 'matte', seg=28, bevel=0.005)


def falls(m, xs, water, foam=True):
    """Felt water coming over a wooden beam into a round pool."""
    blob(m, 0.72, 0.3, 0.02, (0, 0.0, 0.3), water, seed=4)
    for s in (-1, 1):
        m.box(0.16, 0.72, 0.2, (0.62 * s, 0.36, -0.22), 'wood', 'matte', bevel=0.03)
    m.box(1.5, 0.16, 0.3, (0, 0.76, -0.22), 'wood', 'matte', bevel=0.04)
    for i, x in enumerate(xs):
        c = 'white' if i % 2 else water
        # A ribbon of felt, seen from its side and pushed out along the beam
        bend = [(-0.36, 0.84), (-0.14, 0.85), (-0.05, 0.8), (-0.02, 0.7), (0.02, 0.3), (0.08, 0.02)]
        back = [(z + (0.0 if k < 2 else 0.045), y + (0.045 if k < 3 else 0.01)) for k, (z, y) in enumerate(bend)]
        m.prism([(-z, y) for z, y in bend + back[::-1]], 0.15, (x, 0, 0), c, 'matte', bevel=0.012, rot=(0, math.pi / 2, 0))
        if foam:
            m.sphere(0.1, (x, 0.03, 0.14), 'white', 'matte', seg=20, scale=(1, 0.5, 0.7))


def clock(m, x, y, z, r, rim='wood'):
    m.cyl(r, r, 0.1, (x, y, z), rim, 'toy', seg=48, rot=FLAT, bevel=0.03)
    m.cyl(r * 0.82, r * 0.82, 0.03, (x, y, z + 0.05), 'cream', 'matte', seg=48, rot=FLAT, bevel=0.008)
    for k in range(4):
        a = math.tau * k / 4
        m.sphere(r * 0.07, (x + r * 0.64 * math.sin(a), y + r * 0.64 * math.cos(a), z + 0.065), 'ink', 'matte', seg=10, scale=(1, 1, 0.4))
    # Hour hand purple and minute hand teal, as on every clock here
    m.box(r * 0.13, r * 0.42, 0.02, (x + r * 0.18, y + r * 0.1, z + 0.08), 'purple', 'matte', bevel=0.006, rot=(0, 0, -math.pi / 3))
    m.box(r * 0.1, r * 0.6, 0.02, (x, y + r * 0.27, z + 0.095), 'teal', 'matte', bevel=0.006)
    m.sphere(r * 0.09, (x, y, z + 0.1), 'ink', 'matte', seg=12)


def sfalls(m):
    falls(m, (-0.42, -0.25, 0.25, 0.42), 'blue')
    clock(m, 0, 0.78, 0.0, 0.3)
    lolly(m, -0.84, 0.05, 0.36)
    lolly(m, 0.84, 0.05, 0.36)


def peak(m, x, z, r, h, col, snow=True):
    """A soft mountain: seven sides, rounded, with a cap of snow."""
    prof = [(r, 0), (r * 0.86, h * 0.14), (r * 0.42, h * 0.6), (r * 0.14, h * 0.94), (0, h)]
    m.lathe(prof, (x, 0, z), col, 'matte', seg=9, sharp=20.0)
    if snow:
        m.lathe([(r * 0.44, h * 0.63), (r * 0.46, h * 0.6), (r * 0.2, h * 0.92), (r * 0.1, h * 1.02), (0, h * 1.05)][1:], (x, 0, z), 'white', 'matte', seg=9, sharp=20.0)


def mmountain(m):
    peak(m, -0.14, -0.1, 0.62, 1.02, 'wood')
    peak(m, 0.5, 0.0, 0.42, 0.62, 'brick')
    # A measuring stick against it: plain marks, no numbers
    m.box(0.1, 0.72, 0.05, (-0.72, 0.36, 0.2), 'yellow', 'matte', bevel=0.015)
    for i in range(6):
        m.box(0.055, 0.016, 0.02, (-0.7, 0.1 + i * 0.11, 0.23), 'ink', 'matte', bevel=0.004)
    lolly(m, 0.12, 0.46, 0.3)
    lolly(m, 0.82, 0.24, 0.3)


def mountain(m):
    peak(m, -0.08, -0.12, 0.66, 1.08, 'slate')
    peak(m, 0.48, 0.02, 0.4, 0.62, 'steel')
    m.cyl(0.018, 0.018, 0.34, (-0.08, 1.24, -0.12), 'wood', 'matte', seg=10)
    m.prism([(0, 0.08), (0.24, 0), (0, -0.08)], 0.03, (-0.06, 1.32, -0.12), 'red', 'matte', bevel=0.008)
    tube(m, curve((-0.6, 0.02, 0.36), (-0.2, 0.02, 0.66), (0.42, 0.02, 0.48), 16), 0.03, 'butter', 'matte')
    pine(m, -0.78, 0.12, 0.42)
    pine(m, 0.82, 0.32, 0.36)


def market(m):
    m.box(1.15, 0.34, 0.4, (0, 0.17, 0.1), 'wood', 'plank', bevel=0.03)
    for s in (-1, 1):
        m.cyl(0.035, 0.035, 0.95, (0.52 * s, 0.47, 0.02), 'oak', 'matte', seg=14)
    n = 7
    for i in range(n):
        c, w = ('pink', 'white')[i % 2], 1.36 / n
        x = -0.68 + w * (i + 0.5)
        m.box(w, 0.06, 0.5, (x, 0.92, 0.14), c, 'matte', bevel=0.012, rot=(0.36, 0, 0))
        m.cyl(w / 2, w / 2, 0.06, (x, 0.83, 0.37), c, 'matte', seg=24, rot=FLAT, bevel=0.012)
    for i, c in enumerate(('red', 'orange', 'green')):
        x = -0.36 + 0.36 * i
        for dx, dy, dz in ((-0.08, 0, 0.05), (0.08, 0, 0.05), (0, 0, -0.08), (0, 0.1, 0)):
            m.sphere(0.085, (x + dx, 0.39 + dy, 0.12 + dz), c, 'toy', seg=18)
    m.crate(-0.76, 0, 0.32, 0.22)
    m.barrel(0.78, 0.28, 'oak', h=0.3, r=0.12)


def valley(m):
    for x, z, r in ((-0.6, -0.2, 0.34), (0.56, -0.18, 0.34)):
        m.sphere(r, (x, 0, z), 'purple', 'matte', seg=32, scale=(1, 0.75, 0.7))
    m.box(0.48, 0.8, 0.44, (0, 0.4, -0.08), 'oak', 'matte', bevel=0.03)
    m.box(0.56, 0.08, 0.52, (0, 0.8, -0.08), 'wood', 'matte', bevel=0.025)
    m.cone(0.46, 0.44, (0, 1.05, -0.08), 'red', 'matte', seg=4, rot=(0, math.pi / 4, 0), smooth=False)
    m.sphere(0.055, (0, 1.3, -0.08), 'yellow', 'toy', seg=16)
    clock(m, 0, 0.55, 0.14, 0.19)
    m.box(0.14, 0.24, 0.04, (0, 0.12, 0.15), 'wood', 'matte', bevel=0.012)
    lolly(m, -0.42, 0.34, 0.4)
    lolly(m, 0.44, 0.38, 0.34)


def harbour(m):
    blob(m, 0.86, 0.34, 0.02, (0.02, 0, 0.18), 'blue', seed=2)
    # A lighthouse on a rock, a jetty, and a little boat
    m.sphere(0.24, (0.62, 0, -0.24), 'stone', 'matte', seg=22, scale=(1.1, 0.5, 0.8))
    for i in range(4):
        r0, r1 = 0.17 - i * 0.018, 0.17 - (i + 1) * 0.018
        m.cyl(r1, r0, 0.17, (0.62, 0.17 + i * 0.17, -0.24), ('white', 'red')[i % 2], 'matte', seg=32, bevel=0.008)
    m.cyl(0.085, 0.085, 0.13, (0.62, 0.82, -0.24), 'butter', 'glow', seg=24)
    m.cone(0.14, 0.14, (0.62, 0.95, -0.24), 'red', 'matte', seg=28)
    for i in range(4):
        m.box(0.12, 0.05, 0.28, (-0.86 + i * 0.13, 0.08, 0.06), 'oak', 'matte', bevel=0.012)
    hull = [(-0.34, 0.2), (0.34, 0.2), (0.22, 0.0), (-0.22, 0.0)]
    m.prism(hull, 0.24, (-0.06, 0.05, 0.26), 'wood', 'matte', bevel=0.05)
    m.cyl(0.02, 0.02, 0.76, (-0.06, 0.6, 0.26), 'oak', 'matte', seg=12)
    m.prism([(0.03, 0), (0.34, 0), (0.03, 0.58)], 0.04, (-0.06, 0.34, 0.26), 'red', 'matte', bevel=0.012)
    m.prism([(-0.03, 0.06), (-0.24, 0.06), (-0.03, 0.46)][::-1], 0.04, (-0.06, 0.34, 0.26), 'white', 'matte', bevel=0.012)


def mwoods(m):
    pine(m, -0.62, -0.1, 0.9)
    pine(m, 0.64, -0.1, 0.9)
    pine(m, -0.24, -0.42, 0.72)
    pine(m, 0.28, -0.42, 0.72)
    # A jigsaw piece standing up, with a knob on two sides and a hole on two
    r, s, pts = 0.085, 0.26, []
    def side(ax, ay, bx, by, out):
        """Along one edge from a to b, with a round knob out (or in) half-way."""
        ux, uy = bx - ax, by - ay
        length = math.hypot(ux, uy)
        ux, uy, nx, ny = ux / length, uy / length, uy / length * out, -ux / length * out
        cx, cy = (ax + bx) / 2 + nx * r * 0.8, (ay + by) / 2 + ny * r * 0.8
        pts.append((ax, ay))
        for k in range(15):
            a = math.radians(-143 + 286 * k / 14)
            pts.append((cx + r * (ux * math.sin(a) + nx * math.cos(a)), cy + r * (uy * math.sin(a) + ny * math.cos(a))))
    side(-s, -s, s, -s, -1)
    side(s, -s, s, s, 1)
    side(s, s, -s, s, 1)
    side(-s, s, -s, -s, -1)
    m.prism(pts, 0.13, (0, 0.36, 0.2), 'teal', 'toy', bevel=0.03, segs=3)
    m.box(0.5, 0.09, 0.24, (0, 0.045, 0.2), 'wood', 'matte', bevel=0.025)


def ffalls(m):
    falls(m, (-0.4, -0.13, 0.13, 0.4), 'blue')
    # A measuring jug on the bank, half full, with plain marks
    x, z = 0.0, 0.42
    m.lathe([(0.0, 0.0), (0.17, 0.0), (0.19, 0.03), (0.22, 0.4), (0.25, 0.44), (0.2, 0.44), (0.18, 0.08), (0, 0.08)], (x, 0, z), 'white', 'toy', seg=40)
    m.cyl(0.206, 0.196, 0.2, (x, 0.13, z), 'sky', 'toy', seg=40, bevel=0.01)
    m.torus(0.1, 0.03, (x + 0.25, 0.24, z), 'white', 'toy', seg=32, rseg=12)
    for i in range(4):
        m.box(0.09 if i % 2 else 0.06, 0.016, 0.02, (x - 0.05, 0.12 + i * 0.075, z + 0.2), 'ink', 'matte', bevel=0.004)
    lolly(m, -0.82, 0.08, 0.38)
    lolly(m, 0.82, 0.08, 0.38)


def city(m):
    m.box(0.38, 0.66, 0.36, (-0.56, 0.33, -0.04), 'cream', 'matte', bevel=0.025)
    m.cyl(0.26, 0.26, 0.92, (0, 0.46, -0.2), 'purple', 'matte', seg=6, bevel=0.025, rot=(0, math.pi / 6, 0))
    m.cone(0.3, 0.32, (0, 1.08, -0.2), 'yellow', 'matte', seg=6, rot=(0, math.pi / 6, 0), smooth=False)
    m.cyl(0.21, 0.21, 0.56, (0.54, 0.28, -0.04), 'white', 'matte', seg=40, bevel=0.025)
    m.sphere(0.2, (0.54, 0.64, -0.04), 'orange', 'toy', seg=32)
    for x, y, z in ((-0.64, 0.5, 0.14), (-0.48, 0.5, 0.14), (-0.64, 0.3, 0.14), (-0.48, 0.3, 0.14)):
        m.box(0.09, 0.1, 0.03, (x, y, z), 'glass', 'matte', bevel=0.01)
    for y in (0.3, 0.54, 0.78):
        m.box(0.12, 0.12, 0.03, (0, y, 0.03), 'butter', 'matte', bevel=0.01)
    m.prism([(-0.2, 0), (0.2, 0), (0, 0.32)], 0.2, (-0.16, 0, 0.36), 'teal', 'matte', bevel=0.025)
    m.sphere(0.12, (0.26, 0.12, 0.38), 'pink', 'toy', seg=26)


def cove(m):
    blob(m, 0.8, 0.22, 0.02, (0, 0, 0.42), 'teal', seed=5)
    # A big compass on a stand
    m.box(0.52, 0.1, 0.3, (0, 0.05, -0.06), 'wood', 'matte', bevel=0.03)
    y, z = 0.6, -0.06
    m.cyl(0.46, 0.46, 0.14, (0, y, z), 'yellow', 'shiny', seg=60, rot=FLAT, bevel=0.04)
    m.cyl(0.38, 0.38, 0.03, (0, y, z + 0.07), 'cream', 'matte', seg=60, rot=FLAT, bevel=0.008)
    # A pale star behind the needle, so it is never taken for a clock
    for k in range(4):
        m.prism([(-0.075, 0.06), (0.075, 0.06), (0, 0.33)], 0.02, (0, y, z + 0.085), 'peach', 'matte', bevel=0.005, rot=(0, 0, math.tau * k / 4))
    lean = (0, 0, -0.6)
    m.prism([(-0.1, 0), (0.1, 0), (0, 0.31)], 0.035, (0, y, z + 0.12), 'red', 'matte', bevel=0.008, rot=lean)
    m.prism([(0.1, 0), (-0.1, 0), (0, -0.31)], 0.035, (0, y, z + 0.12), 'ink', 'matte', bevel=0.008, rot=lean)
    m.sphere(0.05, (0, y, z + 0.145), 'yellow', 'shiny', seg=20, scale=(1, 1, 0.6))
    palm(m, -0.68, -0.12, 0.6)
    m.sphere(0.13, (0.7, 0.02, 0.1), 'stone', 'matte', seg=18, scale=(1.2, 0.7, 1))
    m.star(0.12, 0.05, (0.5, 0.05, 0.3), 'orange', 'orange', 'matte', rot=(-1.2, 0, 0.3))


def palm(m, x, z, h):
    tube(m, [(x, 0, z), (x + 0.03, h * 0.4, z), (x + 0.1, h * 0.8, z), (x + 0.16, h, z)], 0.045, 'wood', 'matte', seg=14)
    for k in range(6):
        a = math.tau * k / 6 + 0.3
        ex, ez = 0.34 * math.cos(a), 0.34 * math.sin(a) * 0.8
        tube(m, [(x + 0.16 + ex * t, h + 0.13 * math.sin(math.pi * t * 0.95) - 0.12 * t * t, z + ez * t) for t in (0, 0.3, 0.6, 0.85, 1)], 0.05, ('leaf', 'green')[k % 2], 'matte', seg=12)


def island(m):
    palm(m, -0.52, -0.14, 0.92)
    # A bar chart in blocks: 2, 4, 3
    m.box(0.92, 0.07, 0.3, (0.3, 0.035, 0.02), 'wood', 'matte', bevel=0.02)
    for i, (n, c) in enumerate(((2, 'orange'), (4, 'teal'), (3, 'pink'))):
        for k in range(n):
            m.box(0.22, 0.165, 0.2, (0.02 + i * 0.28, 0.155 + k * 0.175, 0.02), c, 'toy', bevel=0.025)
    house(m, -0.56, 0.3, 0.32, 0.22, 0.26, 'oak', 'orange')
    m.star(0.1, 0.05, (0.2, 0.04, 0.46), 'yellow', 'orange', 'matte', rot=(-1.2, 0, 0.2))


LANDS = {
    'meadow': ('grass', 'leaf', meadow), 'village': ('peach', 'brick', village), 'pwoods': ('leaf', 'oak', pwoods),
    'sfalls': ('sky', 'blue', sfalls), 'mmountain': ('stone', 'wood', mmountain), 'market': ('butter', 'pink', market),
    'valley': ('grass', 'purple', valley), 'harbour': ('sky', 'red', harbour), 'mwoods': ('leaf', 'teal', mwoods),
    'ffalls': ('mint', 'blue', ffalls), 'mountain': ('stone', 'slate', mountain), 'city': ('lilac', 'purple', city),
    'cove': ('sand', 'teal', cove), 'island': ('sand', 'orange', island),
}


def piece(i, land, accent, scenery):
    def build(m):
        # A wooden piece: a painted top, a stripe in the place's own colour, and bare wood below
        slab(m, 1.0, 0.72, 0.1, -0.05, land, seed=i)
        slab(m, 1.0, 0.72, 0.06, -0.13, accent, seed=i)
        slab(m, 0.98, 0.7, 0.1, -0.21, 'oak', seed=i)
        scenery(m)
    return build


def lock(m):
    """The wooden padlock on a place that is not open yet."""
    m.torus(0.22, 0.06, (0, 0.56, 0), 'wood', 'toy', seg=40, rseg=16, arc=math.pi)
    for s in (-1, 1):
        m.cyl(0.06, 0.06, 0.2, (0.22 * s, 0.47, 0), 'wood', 'toy', seg=20)
    soft(m, 0.7, 0.54, 0.24, (0, 0.13, 0), 'oak', r=0.15)
    m.cyl(0.08, 0.08, 0.04, (0, 0.18, 0.12), 'ink', 'matte', seg=28, rot=FLAT, bevel=0.01)
    soft(m, 0.07, 0.18, 0.04, (0, 0.07, 0.12), 'ink', r=0.03)


if __name__ == '__main__':
    sr.group('quest_islands', light='daytime')
    pick = os.environ.get('ONLY')
    for i, (rid, (land, accent, scenery)) in enumerate(LANDS.items()):
        if pick and rid not in pick.split(','):
            continue
        m = sr.model('i', piece(i, land, accent, scenery))
        sr.setup_sprite_scene(384, 2.4, 2.2, angle='table', origin=(0.5, 0.36))
        sr.render_still(m, rid)
    # Laid over any of them by the game, small enough to see what is behind
    m = sr.model('i', lock)
    sr.setup_sprite_scene(384, 3.3, 3.03, angle='front_high', origin=(0.5, 0.36))
    sr.render_still(m, 'lock')
    sr.finish()

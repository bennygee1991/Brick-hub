"""The Homework Hub classroom's room kit: the shell (B-02, with the town outside its windows, B-09), the station
door, rugs (B-03), whiteboard (B-05), trophy shelf (B-06), sticker cupboard (B-10) and plain table (B-12).
Everything stands where src/homework/room.ts puts it. The walls are painted 'accent' and the skirting 'accent2',
so each child's room keeps its own colours."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', 'homework', 'sprites'), os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402
from _bits import FLAT  # noqa: E402

W, D, H = 24.0, 15.0, 5.0
BACK = -D / 2                 # the middle of the back wall; its face is 0.2 in front
FACE = BACK + 0.2
WINDOWS = (-9.4, -5.6)
WW, WH, WY = 2.3, 1.7, 3.0    # the hole, and the height of its middle


def round_rect(w, h, r, n=4):
    pts = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n + 1):
            t = math.radians(a + 90 * k / n)
            pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    return pts


def town(m):
    """Brick Town, a little way off, on painted card outside the windows."""
    z = BACK - 1.0
    m.box(9.6, 3.2, 0.08, (-7.5, 3.1, z - 0.5), 'glass', 'card', bevel=0.0, grid=99)
    m.box(9.6, 0.7, 0.08, (-7.5, 2.05, z - 0.1), 'grass', 'card', bevel=0.0, grid=99)
    homes = ((-10.55, 0.62, 0.62, 'butter', 'brick'), (-9.85, 0.66, 0.85, 'pink', 'blue'), (-9.1, 0.72, 0.55, 'cream', 'terracotta'), (-8.35, 0.6, 0.75, 'mint', 'plum'),
             (-6.7, 0.66, 0.6, 'peach', 'teal'), (-5.95, 0.72, 0.9, 'butter', 'red'), (-5.15, 0.62, 0.6, 'lilac', 'navy'), (-4.5, 0.6, 0.75, 'cream', 'green'))
    for x, w, h, wall, roof in homes:
        m.box(w, h, 0.1, (x, 2.3 + h / 2, z - 0.24), wall, 'card', bevel=0.0, grid=99)
        m.prism([(-w * 0.62, 0), (w * 0.62, 0), (0, 0.36)], 0.12, (x, 2.3 + h, z - 0.23), roof, 'card', bevel=0.0)
        for s in (-1, 1):
            m.box(0.12, 0.15, 0.03, (x + s * w * 0.22, 2.3 + h * 0.62, z - 0.18), 'sky', bevel=0.0, grid=99)
    # A round tree here and there, and two clouds
    for x, r in ((-10.2, 0.2), (-8.72, 0.24), (-7.1, 0.22), (-5.55, 0.2), (-4.85, 0.17)):
        m.sphere(r, (x, 2.55, z - 0.05), 'leaf', 'matte', seg=8, scale=(1, 1.1, 0.4))
    for x, y in ((-9.9, 3.75), (-5.2, 3.7)):
        for dx, r in ((-0.24, 0.14), (0.0, 0.2), (0.26, 0.15)):
            m.sphere(r, (x + dx, y, z - 0.42), 'white', 'matte', seg=8, scale=(1.15, 0.8, 0.3))


def shell(m):
    # Oak planks, over a cream base with a soft front edge
    m.box(W + 0.4, 0.34, D + 0.4, (0, -0.24, 0), 'cream', bevel=0.09, grid=99)
    rows = 25
    for k in range(rows):
        z = -D / 2 + (k + 0.5) * D / rows
        cut = ((k * 7) % 5 - 2) * 3.1
        for a, b in ((-W / 2, cut), (cut, W / 2)):
            m.box(b - a - 0.035, 0.09, D / rows - 0.035, ((a + b) / 2, -0.04, z), 'sand' if (k + (a > -W / 2)) % 3 else 'oak', 'plank', bevel=0.014, grid=4.0, jit=0.03)
    m.box(W - 0.1, 0.02, D - 0.1, (0, -0.07, 0), 'wood', 'matte', bevel=0.0, grid=99)
    # The back wall, in pieces round its two windows
    lo, hi = WY - WH / 2, WY + WH / 2
    xs = [-W / 2, WINDOWS[0] - WW / 2, WINDOWS[0] + WW / 2, WINDOWS[1] - WW / 2, WINDOWS[1] + WW / 2, W / 2]
    for i in (0, 2, 4):
        m.box(xs[i + 1] - xs[i], H, 0.4, ((xs[i] + xs[i + 1]) / 2, H / 2, BACK), 'white', 'accent', bevel=0.0, grid=1.4)
    for x in WINDOWS:
        m.box(WW, lo, 0.4, (x, lo / 2, BACK), 'white', 'accent', bevel=0.0, grid=1.4)
        m.box(WW, H - hi, 0.4, (x, (H + hi) / 2, BACK), 'white', 'accent', bevel=0.0, grid=1.4)
        # A chunky white frame with a cross bar
        for s in (-1, 1):
            m.box(0.19, WH + 0.38, 0.3, (x + s * (WW / 2 + 0.05), WY, FACE), 'white', bevel=0.05, grid=99)
            m.box(WW + 0.29, 0.19, 0.3, (x, WY + s * (WH / 2 + 0.05), FACE), 'white', bevel=0.05, grid=99)
        m.box(0.09, WH, 0.12, (x, WY, FACE), 'white', bevel=0.03, grid=99)
        m.box(WW, 0.09, 0.12, (x, WY, FACE), 'white', bevel=0.03, grid=99)
        m.box(WW + 0.5, 0.12, 0.42, (x, lo - 0.13, FACE + 0.12), 'white', bevel=0.04, grid=99)
    with m.node('town', (0, 0, 0)):
        town(m)
    m.spare('town')      # so the wall's hole doesn't bake it dark
    # The low side walls step down towards the front, so the room is easy to see into
    for s in (-1, 1):
        for h, z0, z1 in ((3.4, -7.5, -2.6), (2.3, -2.6, 2.4), (1.2, 2.4, 7.5)):
            m.box(0.4, h, z1 - z0, (s * W / 2, h / 2, (z0 + z1) / 2), 'white', 'accent', bevel=0.09, grid=2.0)
        m.box(0.12, 0.3, D - 0.4, (s * (W / 2 - 0.24), 0.15, 0.1), 'white', 'accent2', bevel=0.04, grid=99)
    for a, b in ((-W / 2 + 0.2, 3.28), (5.52, W / 2 - 0.2)):     # skirting, with a gap for the door
        m.box(b - a, 0.3, 0.14, ((a + b) / 2, 0.15, FACE + 0.06), 'white', 'accent2', bevel=0.04, grid=99)
    # A cream strip along the top, with studs
    m.box(W + 0.1, 0.24, 0.56, (0, H + 0.1, BACK), 'cream', bevel=0.05, grid=99)
    m.studs(-W / 2 + 0.6, BACK, 29, 1, H + 0.22, 'cream', pitch=0.8)
    # Paint splodges and a crayon sun
    def splodge(x, y, r, c, t):
        pts = [((r * (1 + 0.16 * math.sin(3 * a + t) + 0.07 * math.sin(5 * a))) * math.cos(a), (r * (1 + 0.16 * math.sin(3 * a + t) + 0.07 * math.sin(5 * a))) * math.sin(a)) for a in [math.tau * k / 18 for k in range(18)]]
        m.prism(pts, 0.05, (x, y, FACE + 0.02), c, 'card', bevel=0.015)
    splodge(-11.3, 4.35, 0.26, 'orange', 0.4)
    splodge(-3.1, 1.55, 0.2, 'green', 2.0)
    splodge(1.75, 4.3, 0.24, 'pink', 1.0)
    x, y = 10.9, 4.3
    m.cyl(0.32, 0.32, 0.05, (x, y, FACE + 0.03), 'yellow', 'card', seg=18, rot=FLAT, bevel=0.015)
    for k in range(9):
        a = math.tau * k / 9
        m.box(0.2, 0.07, 0.04, (x + math.cos(a) * 0.5, y + math.sin(a) * 0.5, FACE + 0.02), 'yellow', 'card', bevel=0.015, rot=(0, 0, a))


def door(m):
    """The station door. Its frame stands at the origin; the leaf swings on its left edge."""
    for s in (-1, 1):
        m.box(0.24, 3.19, 0.36, (s * 1.02, 1.595, 0), 'white', bevel=0.05, grid=99)
    m.box(2.28, 0.26, 0.36, (0, 3.33, 0), 'white', bevel=0.05, grid=99)
    m.box(1.86, 3.19, 0.04, (0, 1.6, -0.08), 'glass', 'card', bevel=0.0, grid=99)
    m.box(1.86, 0.5, 0.05, (0, 0.27, -0.05), 'steel', 'matte', bevel=0.0, grid=99)      # the platform beyond
    m.box(1.86, 0.09, 0.06, (0, 0.56, -0.04), 'yellow', 'matte', bevel=0.0, grid=99)
    with m.node('door_leaf', (-0.9, 0, 0.1)):
        pts = round_rect(1.8, 3.1, 0.1, 2)
        m.prism(pts, 0.16, (0, 1.57, 0.1), 'red', bevel=0.035)
        for y, h in ((0.72, 0.95),):
            m.prism(round_rect(1.24, h, 0.12, 3), 0.05, (0, y, 0.19), 'red', bevel=0.02)
        m.torus(0.42, 0.075, (0, 2.3, 0.18), 'white', seg=20, rseg=6)
        m.cyl(0.4, 0.4, 0.05, (0, 2.3, 0.17), 'glass', 'toy', seg=20, rot=FLAT, bevel=0.0)
        m.sphere(0.105, (0.66, 1.45, 0.27), 'yellow', 'shiny', seg=10)
        m.cyl(0.05, 0.08, 0.08, (0.66, 1.45, 0.2), 'orange', seg=10, rot=FLAT, bevel=0.0)


def felt(m, r, soft, stitch='cream'):
    m.lathe([(0, 0), (r, 0), (r, 0.025), (r - 0.04, 0.045), (1.0, 0.045), (0.95, 0.045), (0, 0.045)], (0, 0, 0), soft, 'fabric', seg=44)
    n, verts, faces = 26, [], []
    for k in range(n):                                       # one long stitch, and a gap
        i = len(verts)
        for a, rr in ((0.0, r - 0.2), (0.0, r - 0.14), (0.55, r - 0.14), (0.55, r - 0.2)):
            t = math.tau * (k + a) / n
            verts.append((rr * math.cos(t), 0.052, rr * math.sin(t)))
        faces.append((i, i + 3, i + 2, i + 1))
    m.strip(verts, faces, stitch, 'matte')


def tinted(name, k=0.4):
    """A palette colour, softened towards cream, for a big piece of felt."""
    a, b = (tuple(int(tb.P[n][i:i + 2], 16) for i in (1, 3, 5)) for n in (name, 'cream'))
    return '#%02X%02X%02X' % tuple(round(x * k + y * (1 - k)) for x, y in zip(a, b))


LIE = (-math.pi / 2, 0, 0)


def rug(kind, col, r=3.2, soft=0.32):
    def build(m):
        felt(m, r, tinted(col, soft))
        with m.node('mark', (0, 0, 0)):
            mark(m)
        m.spare('mark')          # flat on the felt, so it shouldn't shade it

    def mark(m):
        c = tinted(col, 0.62)
        if kind == 'maths':
            m.prism([(-0.22, 0.7), (-0.22, 0.22), (-0.7, 0.22), (-0.7, -0.22), (-0.22, -0.22), (-0.22, -0.7), (0.22, -0.7), (0.22, -0.22), (0.7, -0.22), (0.7, 0.22), (0.22, 0.22), (0.22, 0.7)], 0.03, (0, 0.05, 0), c, 'fabric', rot=LIE, bevel=0.0)
        elif kind == 'words':
            for s in (-1, 1):
                m.prism([(0.03 * s, -0.42), (0.8 * s, -0.55), (0.8 * s, 0.42), (0.4 * s, 0.52), (0.03 * s, 0.4)][::s], 0.03, (0, 0.05, 0), c, 'fabric', rot=LIE, bevel=0.0)
                for y in (0.18, -0.05, -0.28):
                    m.box(0.48, 0.02, 0.05, (0.42 * s, 0.068, -y), 'cream', 'matte', bevel=0.0, grid=99, rot=(0, 0.13 * s, 0))
        elif kind == 'world':
            m.cyl(0.72, 0.72, 0.03, (0, 0.05, 0), c, 'fabric', seg=28, bevel=0.0)
            for pts in ([(-0.5, 0.2), (-0.2, 0.5), (0.05, 0.42), (-0.05, 0.12), (-0.3, -0.02)], [(0.05, -0.05), (0.42, 0.18), (0.55, -0.08), (0.3, -0.5), (0.1, -0.4)]):
                m.prism(pts[::-1], 0.03, (0, 0.062, 0), tinted('green', 0.7), 'fabric', rot=LIE, bevel=0.0)
        elif kind == 'arcade':
            m.cyl(0.62, 0.62, 0.03, (0, 0.05, 1.3), c, 'fabric', seg=24, bevel=0.0)
            m.box(0.14, 0.03, 0.62, (0, 0.066, 1.0), 'cream', 'fabric', bevel=0.0, grid=99)
            m.cyl(0.25, 0.25, 0.035, (0, 0.075, 0.68), tinted('red', 0.75), 'fabric', seg=18, bevel=0.0)
    return build


def main_rug(m):
    m.lathe([(0, 0), (2.4, 0), (2.4, 0.025), (2.36, 0.045), (0, 0.045)], (0, 0, 0), 'white', 'accent2', seg=36)
    m.lathe([(0, 0.044), (1.9, 0.044), (1.88, 0.056), (0, 0.056)], (0, 0, 0), 'butter', 'fabric', seg=28)
    m.lathe([(0, 0.055), (1.3, 0.055), (1.28, 0.067), (0, 0.067)], (0, 0, 0), 'cream', 'fabric', seg=22)
    m.star(0.8, 0.03, (0, 0.066, 0), 'yellow', 'orange', 'fabric', rot=LIE, detail=1)


def whiteboard(m):
    """The middle of its back is at the origin. The game hangs its own drawing on the front."""
    w, h = 4.4, 2.4
    m.box(w - 0.1, h - 0.1, 0.12, (0, 0, 0.08), 'white', 'matte', bevel=0.0, grid=99)
    for s in (-1, 1):
        m.box(0.17, h, 0.24, (s * (w / 2 - 0.06), 0, 0.1), 'steel', 'tin', bevel=0.05, grid=99)
        m.box(w + 0.05, 0.17, 0.24, (0, s * (h / 2 - 0.06), 0.1), 'steel', 'tin', bevel=0.05, grid=99)
        m.cyl(0.13, 0.13, 0.06, (s * (w / 2 - 0.06), h / 2 - 0.06, 0.24), 'butter', seg=14, rot=FLAT, bevel=0.015)
    y = -h / 2 - 0.12
    m.box(2.6, 0.08, 0.32, (0, y, 0.24), 'steel', 'tin', bevel=0.025, grid=99)
    for x, c in ((-0.85, 'red'), (-0.4, 'blue'), (0.05, 'green')):
        m.cyl(0.055, 0.055, 0.3, (x, y + 0.09, 0.26), 'white', seg=8, rot=(0, 0, math.pi / 2), bevel=0.0)
        m.cyl(0.06, 0.06, 0.12, (x + 0.18, y + 0.09, 0.26), c, seg=8, rot=(0, 0, math.pi / 2), bevel=0.02)
    m.box(0.42, 0.1, 0.2, (0.75, y + 0.08, 0.25), 'oak', bevel=0.02)
    m.box(0.42, 0.07, 0.2, (0.75, y + 0.16, 0.25), 'navy', 'fabric', bevel=0.02)


def trophy_shelf(m):
    """The top is at y 0, the middle at the origin (src/homework/trophies.ts SHELF)."""
    w, d = 5.2, 0.75
    m.box(w, 0.14, d, (0, -0.07, 0), 'oak', 'plank', bevel=0.04, grid=1.3)
    m.studs(-w / 2 + 0.75 + 0.475, d / 2 - 0.15, 4, 1, 0.0, 'butter', pitch=0.95)
    for x in (-2.1, 0, 2.1):
        m.prism([(0, 0), (0.5, 0), (0.44, -0.1), (0.12, -0.42), (0, -0.46)], 0.14, (x, -0.14, -d / 2), 'wood', rot=(0, -math.pi / 2, 0), bevel=0.02)
    for i, c in enumerate(('blue', 'green', 'purple', 'pink', 'teal')):
        x = -w / 2 + 0.75 + i * 0.95
        m.cyl(0.36, 0.4, 0.06, (x, 0.03, -0.02), 'cream', seg=18, bevel=0.0)
        m.torus(0.385, 0.022, (x, 0.02, -0.02), c, seg=16, rseg=4, rot=FLAT)


def cupboard(m):
    m.box(1.3, 0.12, 0.7, (0, 0.06, 0), 'wood', bevel=0.02)
    m.box(1.3, 1.78, 0.06, (0, 0.95, -0.32), 'cream', 'plank', bevel=0.0, grid=99)
    for s in (-1, 1):
        m.box(0.08, 1.78, 0.68, (s * 0.61, 0.95, 0), 'cream', 'plank', bevel=0.025, grid=99)
    m.box(1.42, 0.12, 0.8, (0, 1.88, 0.01), 'oak', 'plank', bevel=0.04, grid=99)
    for y in (0.72, 1.3):
        m.box(1.16, 0.05, 0.58, (0, y, 0), 'oak', bevel=0.0, grid=99)
    for i, (x, c, h) in enumerate(((-0.42, 'teal', 0.4), (-0.3, 'pink', 0.36), (-0.18, 'orange', 0.42), (0.36, 'purple', 0.38))):
        m.box(0.1, h, 0.36, (x, 0.75 + h / 2, 0), c, bevel=0.015)
    for s, name in ((-1, 'door_l'), (1, 'door_r')):
        with m.node(name, (s * 0.62, 0, 0.34)):
            m.box(0.6, 1.62, 0.07, (s * 0.31, 0.95, 0.365), 'cream', 'plank', bevel=0.03, grid=99)
            m.sphere(0.06, (s * 0.08, 0.95, 0.43), 'blue', 'shiny', seg=10)
            spots = ((0.33, 1.52, 'pink', 0), (0.2, 1.2, 'yellow', 1), (0.45, 1.12, 'teal', 0), (0.32, 0.72, 'purple', 1), (0.2, 0.42, 'orange', 0), (0.46, 0.4, 'green', 0)) if s < 0 else \
                    ((0.32, 1.5, 'yellow', 1), (0.18, 1.24, 'blue', 0), (0.45, 1.16, 'red', 0), (0.3, 0.68, 'lilac', 0), (0.45, 0.44, 'pink', 1), (0.18, 0.4, 'teal', 0))
            for x, y, c, star in spots:
                m.cyl(0.095, 0.095, 0.014, (s * x, y, 0.406), 'white', seg=8, rot=FLAT, bevel=0.0)
                if star:
                    m.star(0.075, 0.025, (s * x, y, 0.414), c, c, detail=1)
                else:
                    m.cyl(0.07, 0.07, 0.02, (s * x, y, 0.41), c, seg=8, rot=FLAT, bevel=0.0)
    # The Sticker Book, on top where it's easy to see
    r = (0, 0.2, 0)
    m.box(0.72, 0.03, 0.52, (0, 1.965, 0.04), 'pink', 'fabric', bevel=0.012, rot=r, grid=99)
    m.box(0.67, 0.09, 0.47, (0.008, 2.02, 0.04), 'cream', 'matte', bevel=0.0, rot=r, grid=99)
    m.box(0.72, 0.03, 0.52, (0, 2.075, 0.04), 'pink', 'fabric', bevel=0.012, rot=r, grid=99)
    m.star(0.17, 0.04, (0, 2.1, 0.04), 'butter', 'yellow', rot=(-math.pi / 2, 0, 0.2))


def activity_table(m):
    """For a table with nothing special of its own yet. Its rim and seats take the area's colour."""
    m.cyl(1.0, 1.0, 0.13, (0, 0.84, 0), 'oak', 'plank', seg=32, bevel=0.03)
    m.lathe([(0.99, 0.76), (1.12, 0.76), (1.16, 0.8), (1.16, 0.87), (1.12, 0.91), (0.99, 0.91)], (0, 0, 0), 'white', 'accent', seg=32, ends=(False, False))
    m.lathe([(0, 0), (0.56, 0), (0.56, 0.05), (0.22, 0.12), (0.13, 0.4), (0.15, 0.78), (0, 0.78)], (0, 0, 0), 'navy', seg=18)


def stools(m):
    """Three seats round a table, where room.ts leaves space for them."""
    for k in range(3):
        a = math.tau * k / 3 + 0.5
        x, z = math.cos(a) * 1.55, math.sin(a) * 1.55
        m.lathe([(0, 0), (0.29, 0), (0.25, 0.2), (0.28, 0.34), (0, 0.34)], (x, 0, z), 'white', seg=16)
        m.lathe([(0.27, 0.33), (0.32, 0.36), (0.3, 0.43), (0, 0.45)], (x, 0, z), 'white', 'accent', seg=16, ends=(False, True))


KIT = {
    'classroom_shell': shell, 'station_door': door, 'whiteboard': whiteboard, 'trophy_shelf': trophy_shelf, 'sticker_cupboard': cupboard, 'activity_table': activity_table, 'stools': stools,
    'rug_main': main_rug, 'rug_maths': rug('maths', 'purple'), 'rug_words': rug('words', 'pink'), 'rug_world': rug('world', 'teal'), 'rug_arcade': rug('arcade', 'plum'),
}
BUDGET = {'classroom_shell': 12000, 'station_door': 1500, 'whiteboard': 1500, 'trophy_shelf': 2800, 'sticker_cupboard': 2400, 'activity_table': 1200, 'stools': 900, **{f'rug_{k}': 700 for k in ('main', 'maths', 'words', 'world', 'arcade')}}
if __name__ == '__main__':
    tb.run_many(KIT, budget=BUDGET)

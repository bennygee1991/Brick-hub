"""Q-05 and Q-08 The fourteen fold-out boards of Maths Quest, and the strip of each that a round is played on.

    npm run sprites -- homework --only quest_boards        (ONLY=meadow,city for just those)

One packed picture for each place, fetched when it is opened: `board_<id>` (the whole board, 12 spaces; where
each one is goes in the list as `at`: s0 to s11) and `strip_<id>` (scenery behind a path; the game draws the
path, because rounds are different lengths). The scenery is the island's own (quest_islands.py) with a second
piece for each place, below."""
import contextlib
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
import bmesh  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402
from _quest import DOWN, blob, disc, lolly, outline, pine  # noqa: E402
from quest_islands import LANDS, clock, hoop, house, palm  # noqa: E402
from mathutils import Vector  # noqa: E402

chest = sr.load('../quest_chest.py').build
W, D = 8.0, 4.6
START, END, N = (-3.35, 1.62), (2.72, -1.42), 12


@contextlib.contextmanager
def placed(m, x, z, k=1.0, y=0.0):
    """Everything made inside is k times the size, and stands at (x, y, z)."""
    plain = m._finish_part

    def finish(bm, col, mat, at, *rest, **o):
        bmesh.ops.scale(bm, vec=(k, k, k), verts=bm.verts)
        return plain(bm, col, mat, (x + at[0] * k, y + at[1] * k, z + at[2] * k), *rest, **o)
    m._finish_part = finish
    try:
        yield
    finally:
        m._finish_part = plain


# ---------------------------------------------------------------- the second piece for each place

def acorns(m):
    for cx, cz, n in ((-0.4, 0.05, 6), (0.42, 0.1, 3)):
        disc(m, 0.4, 0.03, (cx, 0, cz), 'oak')
        for k in range(n):
            a = math.tau * k / n
            x, z = cx + 0.2 * math.cos(a), cz + 0.17 * math.sin(a)
            m.sphere(0.1, (x, 0.13, z), 'oak' if n > 3 else 'butter', 'toy', seg=18, scale=(0.85, 1.15, 0.85))
            m.sphere(0.105, (x, 0.2, z), 'wood', 'matte', seg=18, scale=(1, 0.55, 1))


def well(m):
    m.cyl(0.36, 0.38, 0.4, (0, 0.2, 0), 'stone', 'matte', seg=30, bevel=0.04)
    m.cyl(0.28, 0.28, 0.02, (0, 0.4, 0), 'blue', 'matte', seg=30, bevel=0.005)
    for s in (-1, 1):
        m.cyl(0.035, 0.035, 0.8, (0.3 * s, 0.6, 0), 'wood', 'matte', seg=14)
    m.cone(0.52, 0.4, (0, 1.15, 0), 'brick', 'matte', seg=36)
    m.box(0.3, 0.3, 0.3, (0.75, 0.15, 0.2), 'yellow', 'matte', bevel=0.03)
    m.cone(0.2, 0.36, (-0.72, 0.18, 0.25), 'teal', 'matte', seg=30)


def stumps(m):
    for i in range(3):
        for j in range(3):
            x, z = (i - 1) * 0.5, (j - 1) * 0.42
            m.cyl(0.16, 0.18, 0.18, (x, 0.09, z), 'wood', 'matte', seg=24, bevel=0.02)
            m.cyl(0.135, 0.135, 0.02, (x, 0.19, z), 'oak', 'matte', seg=24, bevel=0.005)


def sun_moon(m):
    for x, c in ((-0.45, 'yellow'), (0.45, 'butter')):
        disc(m, 0.16, 0.05, (x, 0, 0), 'oak')
        m.cyl(0.035, 0.035, 0.6, (x, 0.3, 0), 'wood', 'matte', seg=14)
        if x < 0:
            m.sphere(0.2, (x, 0.78, 0), c, 'toy', seg=28, scale=(1, 1, 0.5))
            for k in range(8):
                a = math.tau * k / 8
                m.sphere(0.05, (x + 0.29 * math.cos(a), 0.78 + 0.29 * math.sin(a), 0), 'orange', 'toy', seg=14)
        else:
            pts = [(0.24 * math.cos(a), 0.24 * math.sin(a)) for a in [0.99 + 4.3 * k / 24 for k in range(25)]]
            pts += [(0.12 + 0.2 * math.cos(a), 0.2 * math.sin(a)) for a in [4.77 - 3.26 * k / 18 for k in range(19)]]
            m.prism(pts, 0.1, (x, 0.8, 0), c, 'toy', bevel=0.02)


def scales(m, tip=0.16, pans=('red', 'blue')):
    """A big wooden balance, one side lower."""
    m.cyl(0.3, 0.34, 0.1, (0, 0.05, 0), 'oak', 'matte', seg=30, bevel=0.03)
    m.cyl(0.05, 0.06, 0.8, (0, 0.45, 0), 'wood', 'matte', seg=16)
    m.box(1.4, 0.08, 0.1, (0, 0.85, 0), 'oak', 'matte', bevel=0.03, rot=(0, 0, tip))
    m.sphere(0.08, (0, 0.87, 0.02), 'yellow', 'toy', seg=18)
    for s, c in zip((-1, 1), pans):
        x, y = 0.62 * s, 0.85 + 0.62 * s * math.tan(tip)
        for dx in (-0.17, 0.17):
            tube(m, [(x, y, 0), (x + dx, y - 0.4, 0)], 0.012, 'wood', 'matte', seg=8)
        m.lathe([(0, 0), (0.18, 0.02), (0.25, 0.09), (0.22, 0.09), (0, 0.05)], (x, y - 0.46, 0), 'butter', 'toy', seg=30)
        if s < 0:
            m.sphere(0.13, (x, y - 0.29, 0), c, 'toy', seg=22)
        else:
            m.box(0.15, 0.15, 0.15, (x, y - 0.31, 0), c, 'toy', bevel=0.03)


def cart(m):
    m.box(0.95, 0.12, 0.55, (0, 0.34, 0), 'wood', 'matte', bevel=0.03)
    for z in (-0.25, 0.25):
        m.box(0.95, 0.2, 0.05, (0, 0.46, z), 'oak', 'matte', bevel=0.02)
        m.torus(0.2, 0.045, (0.1, 0.22, z * 1.35), 'red', 'toy', seg=30, rseg=10)
        m.cyl(0.06, 0.06, 0.06, (0.1, 0.22, z * 1.35), 'yellow', 'toy', seg=16, rot=FLAT)
    tube(m, [(-0.45, 0.36, 0), (-0.95, 0.12, 0)], 0.03, 'oak', 'matte')
    for k in range(9):
        m.sphere(0.11, ((k % 3 - 1) * 0.24, 0.5 + 0.06 * (k % 2), (k // 3 - 1) * 0.15), ('orange', 'red', 'green')[k // 3], 'toy', seg=18)


def boat(m, sail='red'):
    m.prism([(-0.5, 0.26), (0.5, 0.26), (0.32, 0.0), (-0.32, 0.0)], 0.36, (0, 0.02, 0), 'wood', 'matte', bevel=0.06)
    m.cyl(0.025, 0.025, 0.85, (0, 0.68, 0), 'oak', 'matte', seg=12)
    m.prism([(0.04, 0), (0.42, 0), (0.04, 0.66)], 0.04, (0, 0.38, 0), sail, 'matte', bevel=0.012)


def ferry(m):
    blob(m, 1.0, 0.55, 0.02, (0, 0, 0.05), 'blue', seed=3)
    for i in range(5):
        m.box(0.14, 0.06, 0.32, (-0.85 + i * 0.15, 0.1, 0), 'oak', 'matte', bevel=0.012)
    m.box(0.8, 0.14, 0.42, (0.36, 0.1, 0.02), 'red', 'matte', bevel=0.05)
    m.box(0.42, 0.24, 0.3, (0.34, 0.28, 0.02), 'cream', 'matte', bevel=0.03)
    m.box(0.5, 0.06, 0.36, (0.34, 0.42, 0.02), 'purple', 'matte', bevel=0.02)


def quay(m):
    with_crates = ((-0.55, 0.0, 0.36), (-0.1, 0.1, 0.36), (-0.35, 0.0, 0.3))
    for k, (x, z, s) in enumerate(with_crates):
        m.box(s, s, s, (x, s / 2 + (0.36 if k == 2 else 0), z), ('oak', 'butter', 'oak')[k], 'plank', bevel=0.03)
    m.barrel(0.4, 0.05, 'wood', h=0.42, r=0.18)
    m.torus(0.19, 0.055, (0.72, 0.06, 0.2), 'red', 'toy', seg=30, rseg=12, rot=DOWN)


def maze(m):
    m.box(1.4, 0.06, 1.0, (0, 0.03, 0), 'oak', 'matte', bevel=0.02)
    for x, z, w, d in ((0, -0.45, 1.3, 0.07), (0, 0.45, 1.3, 0.07), (-0.62, 0.1, 0.07, 0.7), (0.62, -0.1, 0.07, 0.7), (-0.25, -0.12, 0.07, 0.62), (0.12, 0.14, 0.07, 0.62), (0.36, -0.12, 0.46, 0.07)):
        m.box(w, 0.2, d, (x, 0.14, z), 'teal', 'matte', bevel=0.02)
    for x in (-0.9, 0.9):
        lantern(m, x, 0.2)


def lantern(m, x, z):
    m.cyl(0.03, 0.035, 0.55, (x, 0.28, z), 'wood', 'matte', seg=12)
    m.cyl(0.09, 0.09, 0.17, (x, 0.62, z), 'butter', 'glow', seg=20)
    m.cone(0.13, 0.11, (x, 0.76, z), 'red', 'matte', seg=20)


def tape_bridge(m):
    """A measuring tape across a stream. Plain marks, no numbers."""
    blob(m, 0.42, 0.75, 0.02, (0, 0, 0), 'blue', seed=6)
    for s in (-1, 1):
        for z in (-0.17, 0.17):
            m.cyl(0.035, 0.035, 0.4, (0.72 * s, 0.2, z), 'wood', 'matte', seg=12)
    n = 10
    for i in range(n):
        t = (i + 0.5) / n * 2 - 1
        y = 0.24 - 0.1 * (1 - t * t)
        m.box(1.5 / n + 0.012, 0.035, 0.3, (0.75 * t, y, 0), 'yellow', 'matte', bevel=0.006, rot=(0, 0, 0.2 * t))
        m.box(0.018, 0.02, 0.24 if i % 5 == 4 else 0.13, (0.75 * t + 0.06, y + 0.022, 0.02), 'ink', 'matte', bevel=0.004)
    for z in (-0.17, 0.17):
        tube(m, curve((-0.72, 0.4, z), (0, 0.14, z), (0.72, 0.4, z), 14), 0.016, 'oak', 'matte', seg=8)


def streets(m):
    """Two roads that never meet, one that crosses them squarely, and three solid shapes."""
    for x, z, w, d in ((0, -0.32, 2.0, 0.24), (0, 0.32, 2.0, 0.24), (0.1, 0, 0.24, 1.1)):
        m.box(w, 0.025, d, (x, 0.012 + 0.002 * (d > 1), z), 'slate', 'matte', bevel=0.006)
    for z in (-0.32, 0.32):
        for k in (-4, -3, -2, -1, 1, 2, 3, 4):
            m.box(0.11, 0.01, 0.03, (0.1 + k * 0.2, 0.03, z), 'white', 'matte', bevel=0.002)
    m.box(0.28, 0.28, 0.24, (-0.45, 0.14, 0), 'red', 'toy', bevel=0.03)
    m.cone(0.17, 0.34, (0.55, 0.17, 0), 'teal', 'toy', seg=30)


def rock_grid(m, sea=True):
    for i in range(5):
        for j in range(5):
            m.sphere(0.085, ((i - 2) * 0.32, 0.03, (j - 2) * 0.24), 'stone' if (i, j) != (3, 1) else 'orange', 'matte', seg=16, scale=(1.1, 0.7, 1))
    if sea:
        blob(m, 0.42, 0.4, 0.02, (1.25, 0, 0.1), 'teal', seed=1)
        with placed(m, 1.25, 0.1, 0.62):
            boat(m, 'orange')


def flags(m):
    """A lookout, and flags like a bar chart: 3, 1, 2."""
    for x in (-0.6, -0.28):
        for z in (-0.16, 0.16):
            m.cyl(0.03, 0.035, 0.7, (x, 0.35, z), 'wood', 'matte', seg=12)
    m.box(0.5, 0.07, 0.5, (-0.44, 0.7, 0), 'oak', 'matte', bevel=0.02)
    m.cone(0.36, 0.28, (-0.44, 1.12, 0), 'orange', 'matte', seg=4, rot=(0, math.pi / 4, 0), smooth=False)
    for x in (-0.6, -0.28):
        m.cyl(0.025, 0.025, 0.3, (x, 0.87, 0.14), 'wood', 'matte', seg=10)
    for i, (n, c) in enumerate(((3, 'teal'), (1, 'pink'), (2, 'purple'))):
        x = 0.12 + 0.36 * i
        disc(m, 0.1, 0.04, (x, 0, 0), 'oak')
        m.cyl(0.022, 0.022, 0.24 + n * 0.2, (x, 0.12 + n * 0.1, 0), 'wood', 'matte', seg=10)
        for k in range(n):
            m.prism([(0, 0.075), (0.24, 0), (0, -0.075)], 0.03, (x + 0.02, 0.26 + 0.2 * k, 0), c, 'matte', bevel=0.008)


def hoops(m):
    hoop(m, -0.34, 0, 'orange', ('red', 'red', 'red'))
    hoop(m, 0.34, 0.05, 'teal', ('pink', 'pink', 'pink'))


SECOND = {
    'meadow': acorns, 'village': well, 'pwoods': stumps, 'sfalls': sun_moon, 'mmountain': scales, 'market': cart, 'valley': ferry,
    'harbour': quay, 'mwoods': maze, 'ffalls': scales, 'mountain': tape_bridge, 'city': streets, 'cove': rock_grid, 'island': flags,
}
TREE = {'pwoods': pine, 'mwoods': pine, 'mountain': pine, 'cove': palm, 'island': palm}
# Colours for paint on the land: fields and hills. Never the land's own
PAINT = {'meadow': 'green', 'village': 'butter', 'pwoods': 'grass', 'sfalls': 'glass', 'mmountain': 'sand', 'market': 'peach', 'valley': 'green',
         'harbour': 'glass', 'mwoods': 'grass', 'ffalls': 'glass', 'mountain': 'sand', 'city': 'cream', 'cove': 'butter', 'island': 'butter'}


# ---------------------------------------------------------------- the whole board

ROUTES = (
    # through the front, up by the right side: the big scenery is at the back on the left
    dict(way=[(-1.9, 1.62), (-0.7, 1.1), (0.1, 0.35), (1.1, 0.35), (1.9, 1.15), (2.9, 1.35), (3.35, 0.45), (2.6, -0.3), (1.95, -0.95)], big=(-1.8, -0.75, 1.5), small=(0.72, -1.15, 1.05), trees=((-3.45, 0.55, 0.7), (0.6, 1.55, 0.6), (-0.15, -1.75, 0.55), (3.55, 1.85, 0.5))),
    # up the left side and over the top: the big scenery is in the middle on the right
    dict(way=[(-3.4, 0.6), (-3.1, -0.5), (-2.2, -1.2), (-1.1, -0.85), (-0.75, 0.2), (-0.3, 1.25), (0.8, 1.65), (2.2, 1.6), (3.2, 0.95), (3.4, -0.1)], big=(1.15, -0.35, 1.42), small=(-1.98, 0.62, 0.92), trees=((-3.55, -1.55, 0.7), (-0.35, -1.65, 0.6), (3.6, 1.8, 0.5), (-1.2, 1.75, 0.45))),
)


def route(way):
    """Twelve places the same distance apart along a smooth way."""
    p = [Vector((*START, 0)), *(Vector((*q, 0)) for q in way), Vector((*END, 0))]
    p = [p[0] * 2 - p[1], *p, p[-1] * 2 - p[-2]]
    fine = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for k in range(40):
            t = k / 40
            fine.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    fine.append(p[-2])
    far = [0.0]
    for a, b in zip(fine, fine[1:]):
        far.append(far[-1] + (b - a).length)
    out = []
    for i in range(N):
        want = far[-1] * i / (N - 1)
        k = min(range(len(far)), key=lambda q: abs(far[q] - want))
        out.append((fine[k].x, fine[k].y))
    return out, [(v.x, v.y) for v in fine]


def field(m, rx, rz, x, y, z, col, seed):
    """Paint on the land. In rings, so that the shade of what stands on it falls on it softly."""
    edge, n = outline(rx, rz, seed, 0.09, 60), 60
    rings = 9
    verts, faces = [(x, y, z)], []
    for k in range(1, rings + 1):
        verts += [(x + u * k / rings, y, z - v * k / rings) for u, v in edge]
    for i in range(n):
        j = (i + 1) % n
        faces.append((0, 1 + i, 1 + j))
        for k in range(rings - 1):
            a, b = 1 + k * n, 1 + (k + 1) * n
            faces.append((a + i, b + i, b + j, a + j))
    m.strip(verts, faces, col, 'matte')


def ground(m, land, accent, paint, seed, w=W, d=D):
    m.box(w - 0.3, 0.05, d - 0.3, (0, -0.02, 0), land, 'matte', bevel=0.02, grid=0.3)
    for k, (x, z, rx, rz) in enumerate(((-0.27, -0.22, 0.2, 0.26), (0.24, 0.2, 0.17, 0.22), (0.36, -0.3, 0.1, 0.13), (-0.38, 0.3, 0.09, 0.14))):
        field(m, rx * w, rz * d, x * w, 0.009 + 0.002 * k, z * d, paint if k % 3 else accent if accent not in ('ink', 'slate', 'red', 'purple', 'wood', 'brick') else paint, seed + k)


def board(i, rid):
    land, accent, scenery = LANDS[rid]
    r = ROUTES[i % 2]
    spaces, fine = route(r['way'])

    def build(m):
        # Two leaves of oak, with the fold between them
        for s in (-1, 1):
            m.box(W / 2 - 0.015, 0.2, D, (s * W / 4, -0.13, 0), 'oak', 'plank', bevel=0.06, grid=1.0)
        ground(m, land, accent, PAINT[rid], i)
        m.box(0.035, 0.02, D - 0.3, (0, 0.012, 0), 'wood', 'matte', bevel=0.004, grid=1.0)
        for z in (-1.7, 1.7):
            m.box(0.3, 0.03, 0.36, (0, 0.0, z * 1.24), 'yellow', 'toy', bevel=0.012)
        # A painted path, and its spaces
        for k in range(0, len(fine) - 1, 9):
            m.cyl(0.055, 0.055, 0.012, (fine[k][0], 0.026, fine[k][1]), 'cream', 'matte', seg=14, bevel=0.003)
        for k, (x, z) in enumerate(spaces):
            m.cyl(0.285, 0.285, 0.05, (x, 0.03, z), 'ink', 'matte', seg=44, bevel=0.012)
            m.cyl(0.245, 0.25, 0.06, (x, 0.045, z), 'yellow' if k == N - 1 else 'cream', 'matte', seg=44, bevel=0.015)
        with placed(m, END[0] + 0.72, END[1] - 0.2, 0.62):
            chest(m)
        with placed(m, *r['big']):
            scenery(m)
        x, z, k = r['small']
        with placed(m, x + {'cove': 0.16, 'island': -0.2}.get(rid, 0), z, k):
            rock_grid(m, sea=False) if rid == 'cove' else SECOND[rid](m)
        if rid == 'cove':   # its boat is in the bay here, so the path stays clear
            with placed(m, -2.45, -0.1, 0.62):
                boat(m, 'orange')
        for k, (x, z, h) in enumerate(r['trees']):
            TREE.get(rid, lolly)(m, x, z, h)
    return build, spaces


# ---------------------------------------------------------------- the strip a round is played on

SW, SH = 8.0, 1.84
FRONT = 54 / 184        # how far up the picture the path is


def strip(i, rid):
    land, accent, scenery = LANDS[rid]

    def build(m):
        m.box(11, 0.05, 7, (0, -0.02, -0.5), land, 'matte', bevel=0.0, grid=0.3)
        a = accent if accent not in ('ink', 'slate', 'red', 'purple', 'wood', 'brick') else PAINT[rid]
        for k, (x, z, rx, rz) in enumerate(((-2.6, -1.9, 1.7, 0.75), (1.5, -2.0, 2.1, 0.7), (3.6, -1.5, 1.0, 0.5), (-0.4, 0.75, 2.4, 0.16))):
            field(m, rx, rz, x, 0.009 + 0.002 * k, z, (a, PAINT[rid])[k % 2], i + k)
        with placed(m, -0.55 if i % 2 else 0.75, -0.74, 0.74):
            scenery(m)
        with placed(m, 2.75 if i % 2 else -2.35, -0.7, 0.66):
            SECOND[rid](m)
        for x, z, h in ((-3.6, -0.7, 0.56), (-1.55 if i % 2 else -1.0, -1.05, 0.46), (3.65, -0.8, 0.56), (1.2 if i % 2 else 2.35, -0.95, 0.5)) + (((-2.6, -0.8, 0.6),) if i % 2 else ()):
            TREE.get(rid, lolly)(m, x, z, h)
    return build


if __name__ == '__main__':
    pick = os.environ.get('ONLY')
    for i, rid in enumerate(LANDS):
        if pick and rid not in pick.split(','):
            continue
        sr.group(f'quest_board_{rid}', cropped=True)
        build, spaces = board(i, rid)
        m = sr.model('board', build)
        sr.setup_sprite_scene(1280, 8.3, 8.3 * 9 / 16, angle='board', origin=(0.5, 0.46))
        sr.points(m, {f's{k}': ('body', (x, 0.075, z)) for k, (x, z) in enumerate(spaces)})
        sr.render_still(m, rid)
        sr._g.pop('points')
        m = sr.model('strip', strip(i, rid))
        sr.setup_sprite_scene(1600, SW, SH, angle='table', origin=(0.5, FRONT), outline=False)
        sr.render_still(m, rid)
        sr.finish()

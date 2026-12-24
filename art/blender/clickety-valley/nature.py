"""Trees, animals, flowers, rocks, and the playroom round the table. Four times game size. There are
hundreds of trees, so those are very light."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "lib"))
sys.path.insert(0, HERE)
import toybrick as tb  # noqa: E402


def trunk(m, h, r=0.24):
    m.cyl(r * 0.75, r, h, (0, h / 2, 0), 'wood', mat='matte', seg=6, bevel=0, caps=False)


def tree_round(m):
    trunk(m, 1.3)
    m.sphere(1.25, (0, 2.1, 0), 'leaf', mat='matte', seg=10, scale=(1, 0.85, 1))
    for a, y, r in ((0.5, 2.55, 0.62), (2.6, 2.7, 0.58), (4.6, 2.35, 0.64)):
        m.sphere(r, (math.cos(a) * 0.72, y, math.sin(a) * 0.72), 'grass', mat='matte', seg=7)


def tree_pine(m):
    trunk(m, 0.8, 0.22)
    for y, r, h in ((0.65, 1.15, 1.5), (1.55, 0.92, 1.35), (2.4, 0.66, 1.4)):
        m.lathe([(r * 0.8, y - 0.1), (r, y + 0.08), (0.12, y + h)], (0, 0, 0), 'leaf', mat='matte', seg=9, ends=(True, True))


def apple_tree(m):
    trunk(m, 1.2)
    m.sphere(1.2, (0, 1.85, 0), 'leaf', mat='matte', seg=10, scale=(1, 0.85, 1))
    m.sphere(0.6, (0.4, 2.5, 0.3), 'grass', mat='matte', seg=7)
    for i in range(5):
        a = i * math.tau / 5 + 0.3
        m.sphere(0.17, (math.cos(a) * 1.1, 1.7 + (i % 2) * 0.55, math.sin(a) * 1.1), 'red', seg=6)


def sheep(m):
    for x, y, z, r in ((0, 0.62, 0, 0.36), (0.3, 0.66, 0, 0.3), (-0.32, 0.64, 0, 0.32), (0.05, 0.78, 0.14, 0.28), (-0.05, 0.78, -0.14, 0.28)):
        m.sphere(r, (x, y, z), 'white', mat='fabric', seg=7)
    m.sphere(0.2, (0.62, 0.8, 0), 'navy', mat='matte', seg=8, scale=(1.05, 1, 0.8))
    for s in (-1, 1):
        m.sphere(0.09, (0.56, 0.88, s * 0.19), 'navy', mat='matte', seg=5, scale=(0.6, 0.6, 1.3))
        for x in (-0.24, 0.24):
            m.box(0.1, 0.36, 0.1, (x, 0.18, s * 0.15), 'navy', mat='matte', bevel=0, grid=4)


def cow(m):
    m.box(1.35, 0.72, 0.72, (0, 0.9, 0), 'white', bevel=0.22, grid=2)
    for x, y, z, r in ((-0.25, 1.05, 0.3, 0.26), (0.3, 0.85, -0.3, 0.28), (-0.4, 0.9, -0.3, 0.22), (0.35, 1.2, 0.12, 0.2)):
        m.sphere(r, (x, y, z), 'navy', seg=8, scale=(1.1, 0.85, 0.4 if abs(z) > 0.2 else 1))
    m.box(0.46, 0.5, 0.46, (0.86, 1.22, 0), 'white', bevel=0.13, grid=3)
    m.box(0.2, 0.28, 0.42, (1.1, 1.1, 0), 'pink', bevel=0.09, grid=3)
    for s in (-1, 1):
        m.sphere(0.13, (0.78, 1.38, s * 0.33), 'navy', seg=6, scale=(0.6, 0.7, 1.3))
        m.sphere(0.045, (1.07, 1.34, s * 0.14), 'ink', seg=6)
        for x in (-0.45, 0.45):
            m.box(0.2, 0.6, 0.2, (x, 0.3, s * 0.22), 'white', bevel=0.04, grid=3)
            m.box(0.22, 0.12, 0.22, (x, 0.06, s * 0.22), 'navy', bevel=0, grid=3)
    m.box(0.07, 0.55, 0.07, (-0.72, 0.9, 0), 'white', bevel=0, grid=3, rot=(0, 0, -0.2))


def flowers_clump(m):
    for i, c in enumerate(('pink', 'yellow', 'lilac')):
        a = i * math.tau / 3 + 0.4
        x, z, h = math.cos(a) * 0.24, math.sin(a) * 0.24, 0.42 + i * 0.07
        m.cyl(0.03, 0.03, h, (x, h / 2, z), 'leaf', mat='matte', seg=4, bevel=0, caps=False)
        m.sphere(0.17, (x, h + 0.02, z), c, seg=5, scale=(1, 0.55, 1))
        m.cone(0.09, 0.12, (x, h + 0.13, z), 'yellow' if c != 'yellow' else 'orange', seg=5)
    m.sphere(0.24, (0, 0.06, 0), 'leaf', mat='matte', seg=5, scale=(1.3, 0.5, 1.3))


def rock_set(m):
    for x, z, r, a in ((0, 0, 1.0, 0.3), (1.4, 0.5, 0.65, 1.2), (-1.1, 0.8, 0.5, 2.2), (0.5, -1.1, 0.55, 0.9)):
        m.sphere(r, (x, r * 0.38, z), 'stone', mat='matte', seg=7, scale=(1.15, 0.72, 0.95), rot=(0.2, a, 0.1))


def baseboard_edge(m):
    """'side' is one cell of the board's painted edge, 'plank' one table-top board and 'leg' one leg; the game sizes them to the valley."""
    with m.node('side', (0, 0, 0)):
        m.box(4.0, 2.7, 0.44, (0, -1.35, 0), 'leaf', bevel=0, grid=2)
        m.box(4.0, 0.3, 0.7, (0, -2.6, 0.08), 'wood', bevel=0.05, grid=2)
        m.box(4.0, 0.22, 0.56, (0, -0.05, 0.02), 'grass', bevel=0.05, grid=2)
    with m.node('leg', (0, 0, 10)):
        m.lathe([(2.0, 0), (2.0, -4), (1.5, -5), (1.9, -8), (1.7, -30), (2.1, -32), (2.1, -35), (0, -35)], (0, 0, 10), 'wood', mat='plank', seg=16, ends=(False, True))


def playroom_floor(m):
    """Made at a quarter of its size in the game (forty cells across)."""
    n = 20
    for i in range(n):
        m.box(1.98, 0.1, 40, (-19 + i * 2, -0.05, 0), 'oak', mat='plank', bevel=0, grid=14, jit=0.07)
    m.cyl(8, 8, 0.16, (-14, 0.08, 9), 'pink', mat='fabric', seg=36, bevel=0)
    m.cyl(7, 7, 0.2, (-14, 0.1, 9), 'peach', mat='fabric', seg=36, bevel=0)
    m.cyl(4, 4, 0.22, (-14, 0.11, 9), 'cream', mat='fabric', seg=30, bevel=0)


def giant_props(m):
    """Ordinary things from the playroom, enormous beside the little railway: each is its own node."""
    with m.node('block', (0, 0, 0)):
        m.box(9, 5.2, 9, (0, 2.6, 0), 'blue', bevel=0.35, grid=9)
        for x in (-2.2, 2.2):
            for z in (-2.2, 2.2):
                m.cyl(1.35, 1.35, 1.0, (x, 5.6, z), 'blue', seg=14, bevel=0.14)
    with m.node('crayons', (16, 0, 0)):
        m.cyl(3.0, 2.9, 7.0, (16, 3.5, 0), 'teal', mat='tin', seg=26, bevel=0.1)
        for y in (0.5, 6.5):
            m.torus(3.0, 0.16, (16, y, 0), 'cream', rot=(math.pi / 2, 0, 0), seg=20, rseg=5)
        m.star(R=1.5, thick=0.3, at=(16, 3.4, 2.95), face='yellow', edge='orange')
        for i, c in enumerate(('red', 'yellow', 'green', 'purple')):
            a = i * math.pi / 2 + 0.5
            x, z = 16 + math.cos(a) * 1.3, math.sin(a) * 1.3
            h = 9.5 + (i % 2) * 1.2
            m.cyl(0.72, 0.72, h, (x, h / 2 + 0.3, z), c, seg=12, bevel=0)
            m.cyl(0.75, 0.75, 0.7, (x, h - 0.7, z), 'cream', mat='card', seg=12, bevel=0)
            m.cyl(0.2, 0.62, 1.3, (x, h + 0.95, z), c, seg=12, bevel=0)
    with m.node('teacup', (32, 0, 0)):
        m.lathe([(0, 0), (4.6, 0), (5.4, 0.7), (5.2, 0.85), (3, 0.45), (0, 0.45)], (32, 0, 0), 'cream', mat='shiny', seg=22)
        m.lathe([(1.7, 0.5), (2.0, 0.9), (3.4, 2.4), (3.8, 5.0), (3.55, 5.0), (3.2, 2.7), (0, 1.4)], (32, 0, 0), 'cream', mat='shiny', seg=20)
        m.cyl(3.45, 3.45, 0.08, (32, 4.3, 0), 'wood', mat='shiny', seg=26, bevel=0)
        m.torus(1.3, 0.34, (36.2, 3.0, 0), 'cream', mat='shiny', seg=20, rseg=8)
        m.torus(3.74, 0.12, (32, 4.2, 0), 'pink', rot=(math.pi / 2, 0, 0), seg=20, rseg=5)
    with m.node('book', (48, 0, 0)):
        for s in (-1, 1):
            m.box(6.6, 9.0, 0.35, (48 + s * 2.95, 4.5, -s * s * 0 + 1.5), 'pink', mat='card', bevel=0.1, grid=9, rot=(0, s * 0.5, 0))
            m.box(6.0, 8.4, 0.7, (48 + s * 2.75, 4.5, 1.1), 'cream', mat='card', bevel=0.05, grid=9, rot=(0, s * 0.5, 0))
        m.star(R=1.6, thick=0.2, at=(51.0, 5.0, 3.3), face='yellow', edge='orange', rot=(0, 0.5, 0))


tb.run_many({
    'tree_round': tree_round, 'tree_pine': tree_pine, 'apple_tree': apple_tree, 'sheep': sheep, 'cow': cow, 'flowers_clump': flowers_clump,
    'rock_set': rock_set, 'baseboard_edge': baseboard_edge, 'playroom_floor': playroom_floor, 'giant_props': giant_props,
}, budget={'tree_round': 400, 'tree_pine': 250, 'apple_tree': 450, 'sheep': 500, 'cow': 900, 'flowers_clump': 300, 'rock_set': 500, 'baseboard_edge': 800, 'playroom_floor': 1500, 'giant_props': 6000})

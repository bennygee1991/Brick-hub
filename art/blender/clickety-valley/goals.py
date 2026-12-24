"""What the village builds when the child has helped enough. Every piece is its own node (part_1, part_2, ...)
so the game can pop them up one after another."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "lib"))
sys.path.insert(0, HERE)
import toybrick as tb  # noqa: E402
import _valley as v  # noqa: E402

FLAT = (math.pi / 2, 0, 0)


def goal_cottages(m):
    for i, (door, fl) in enumerate((('blue', ('yellow', 'white')), ('green', ('pink', 'white')), ('pink', ('lilac', 'yellow')))):
        x = (i - 1) * 4.0
        with m.node(f'part_{i + 1}', (x, 0, 0)):
            v.cottage(m, w=3.9, d=3.0, h=2.1 + 0.25 * (i == 1), wall=('white', 'butter', 'white')[i], tiles='terracotta', door=door, x=x, flowers=fl)
    with m.node('part_4', (0, 0, 2.9)):
        for x in range(-6, 7):
            if abs(x) % 4 == 0:
                continue
            m.box(0.22, 0.7, 0.1, (x * 0.95, 0.35, 2.9), 'white', bevel=0.03, grid=4)
        for x in (-4.0 + 0.2, 0, 3.8):
            m.box(1.3, 0.06, 1.5, (x, 0.03, 2.3), 'sand', mat='matte', bevel=0, grid=3)
        for x in (-1.9, 1.9):
            m.box(3.0, 0.12, 0.06, (x, 0.45, 2.86), 'white', bevel=0, grid=3)


def goal_bakery(m):
    with m.node('part_1', (0, 0, 0)):
        m.box(3.0, 1.1, 1.6, (0, 0.55, 0), 'wood', mat='plank', bevel=0.05, grid=1.2)
        m.box(3.3, 0.14, 2.0, (0, 1.17, 0.05), 'oak', mat='plank', bevel=0.04, grid=2)
        m.cyl(0.34, 0.34, 0.06, (0, 0.62, 0.83), 'cream', rot=FLAT, seg=16, bevel=0)
        m.sphere(0.24, (0, 0.6, 0.88), 'oak', seg=10, scale=(1.2, 0.75, 0.4))
        for sx in (-1.45, 1.45):
            for sz in (-0.85, 0.95):
                m.cyl(0.07, 0.07, 3.0, (sx, 1.5, sz), 'white', seg=8, bevel=0)
    with m.node('part_2', (0, 2.9, 0)):
        for k in range(8):
            c = 'yellow' if k % 2 == 0 else 'white'
            x = -1.62 + k * 0.463
            for s in (-1, 1):
                m.box(0.463, 0.1, 1.5, (x, 3.12, 0.05 + s * 0.66), c, mat='fabric', bevel=0, grid=3, rot=(s * 0.36, 0, 0))
                m.cyl(0.23, 0.23, 0.07, (x, 2.74, 0.05 + s * 1.38), c, rot=FLAT, seg=10, bevel=0)
    with m.node('part_3', (-0.6, 1.24, 0)):
        m.box(1.5, 0.12, 1.2, (-0.7, 1.3, 0.15), 'wood', mat='plank', bevel=0.03, grid=2)
        for i in range(3):
            m.sphere(0.24, (-1.2 + i * 0.5, 1.5, -0.1), 'oak', seg=10, scale=(0.8, 0.75, 1.5))
            m.sphere(0.17, (-1.2 + i * 0.5, 1.45, 0.52), 'orange', seg=8, scale=(1, 0.8, 1), jit=0.06)
    with m.node('part_4', (0.9, 1.24, 0.2)):
        m.cyl(0.18, 0.28, 0.3, (0.9, 1.39, 0.2), 'white', seg=12, bevel=0)
        m.cyl(0.6, 0.6, 0.08, (0.9, 1.56, 0.2), 'white', seg=18, bevel=0.02)
        m.cyl(0.46, 0.46, 0.4, (0.9, 1.8, 0.2), 'peach', seg=18, bevel=0.03)
        m.cyl(0.48, 0.48, 0.14, (0.9, 2.03, 0.2), 'pink', seg=18, bevel=0.04)
        for k in range(6):
            a = math.tau * k / 6
            m.sphere(0.08, (0.9 + math.cos(a) * 0.34, 2.13, 0.2 + math.sin(a) * 0.34), 'red', seg=7)


def goal_bridge(m):
    """Ten and a half long (a little more than the river), humped, over one round arch. The way over is x."""
    n = m.seg(18)

    def top(x):
        return 1.2 + 1.1 * math.cos(x / 4.6 * math.pi / 2) ** 1.5 if abs(x) < 4.6 else 1.2
    xs = [-4.6 + 9.2 * i / n for i in range(n + 1)]
    arch = [(1.7 * math.cos(math.pi * k / n), 0.0 + 1.55 * math.sin(math.pi * k / n)) for k in range(n + 1)]
    with m.node('part_1', (0, 0, 0)):
        pts = [(1.7, 0), (4.6, -0.6)] + [(x, top(x) - 0.1) for x in reversed(xs)] + [(-4.6, -0.6), (-1.7, 0)] + arch[::-1][1:-1]
        m.prism(pts, 2.6, (0, 0, 0), 'stone', mat='brick', bevel=0)
    with m.node('part_2', (0, 1.2, 0)):
        for i in range(n):
            x0, x1 = xs[i], xs[i + 1]
            y0, y1 = top(x0), top(x1)
            L, a = math.hypot(x1 - x0, y1 - y0), math.atan2(y1 - y0, x1 - x0)
            m.box(L + 0.04, 0.12, 2.1, ((x0 + x1) / 2, (y0 + y1) / 2 - 0.05, 0), 'butter' if i % 2 else 'sand', mat='matte', bevel=0, grid=3, rot=(0, 0, a))
    with m.node('part_3', (0, 1.2, 0)):
        for s in (-1, 1):
            for i in range(n):
                x0, x1 = xs[i], xs[i + 1]
                y0, y1 = top(x0), top(x1)
                L, a = math.hypot(x1 - x0, y1 - y0), math.atan2(y1 - y0, x1 - x0)
                m.box(L + 0.16, 0.62, 0.3, ((x0 + x1) / 2, (y0 + y1) / 2 + 0.2, s * 1.2), 'sand', mat='matte', bevel=0, grid=3, rot=(0, 0, a))
            for x in (-4.6, 4.6):
                m.box(0.5, 1.7, 0.5, (x, 1.0, s * 1.2), 'stone', mat='matte', bevel=0.06, grid=3)
                m.sphere(0.28, (x, 2.0, s * 1.2), 'sand', mat='matte', seg=10)
    with m.node('part_4', (0, 1.55, 0)):
        k = 9
        for s in (-1, 1):
            for i in range(k):
                a = math.pi * (i + 0.5) / k
                m.box(0.42, 0.42, 0.1, (math.cos(a) * 1.88, math.sin(a) * 1.72, s * 1.32), 'sand', mat='matte', bevel=0.04, grid=3, rot=(0, 0, a - math.pi / 2))


def goal_waiting_room(m):
    with m.node('part_1', (0, 0, 0)):
        v.walls(m, 4.4, 2.5, 3.0, 'cream', mat='plank')
        v.plain_door(m, -1.1, 1.5, 0.95, 1.8, 'purple', 'white')
        v.pane(m, 0.8, 1.45, 1.5, 1.4, 1.0)
        for s in (-1, 1):
            v.pane(m, s * 2.2, 1.45, 0, 0.9, 0.9, side=s)
    with m.node('part_2', (0, 2.5, 0)):
        v.roof(m, 4.4, 3.0, 2.5, 1.5, 'purple', 'cream', over=0.5, rows=0.5)
    with m.node('part_3', (0.9, 0, 2.1)):
        m.bench(0.9, 2.1, 0, w=1.7)
        m.box(0.7, 0.5, 0.5, (-2.0, 0.25, 2.0), 'wood', mat='plank', bevel=0.04, grid=2)
        for i in range(3):
            m.sphere(0.2, (-2.2 + i * 0.2, 0.62, 2.0), ('pink', 'yellow', 'lilac')[i], seg=8)
    # The duck pond, at one side
    X, Z = 4.9, 0.6
    with m.node('part_4', (X, 0, Z)):
        m.cyl(2.3, 2.35, 0.1, (X, 0.05, Z), 'sand', mat='matte', seg=26, bevel=0)
        m.cyl(2.0, 2.0, 0.04, (X, 0.11, Z), 'sky', mat='shiny', seg=26, bevel=0)
        for i in range(9):
            a = math.tau * i / 9
            m.sphere(0.26, (X + math.cos(a) * 2.2, 0.1, Z + math.sin(a) * 2.2), 'stone', mat='matte', seg=7, scale=(1.2, 0.7, 1), jit=0.07)
        for a in (2.3, 2.6, 2.9, 5.2, 5.5):
            m.cyl(0.04, 0.05, 1.2, (X + math.cos(a) * 1.8, 0.6, Z + math.sin(a) * 1.8), 'leaf', seg=5, bevel=0)
            m.cyl(0.09, 0.09, 0.34, (X + math.cos(a) * 1.8, 1.2, Z + math.sin(a) * 1.8), 'wood', seg=7, bevel=0)
    for i, (dx, dz, a) in enumerate(((-0.6, 0.5, 0.4), (0.2, 0.0, 0.2), (0.9, -0.5, 0.3))):
        with m.node(f'duck_{i + 1}', (X + dx, 0.1, Z + dz)):
            c, s = math.cos(a), math.sin(a)
            x, z = X + dx, Z + dz
            m.sphere(0.3, (x, 0.28, z), 'yellow', seg=10, scale=(1.2, 0.8, 0.9), rot=(0, a, 0))
            m.sphere(0.19, (x + 0.26 * c, 0.58, z - 0.26 * s), 'yellow', seg=9)
            m.box(0.16, 0.07, 0.13, (x + 0.46 * c, 0.55, z - 0.46 * s), 'orange', bevel=0.02, grid=4, rot=(0, a, 0))
            for q in (-1, 1):
                m.sphere(0.035, (x + 0.38 * c + q * 0.1 * s, 0.63, z - 0.38 * s + q * 0.1 * c), 'ink', seg=6)


tb.run_many({'goal_cottages': goal_cottages, 'goal_bakery': goal_bakery, 'goal_bridge': goal_bridge, 'goal_waiting_room': goal_waiting_room},
            budget={'goal_cottages': 7000, 'goal_bakery': 3500, 'goal_bridge': 3000, 'goal_waiting_room': 4500})

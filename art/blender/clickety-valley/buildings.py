"""The valley's buildings: the main station, signal box, engine shed, footbridge, barn, windmill, cottage,
mill, branch station, market stalls and the quarry's crane. Made four times game size, fronts to +z."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "lib"))
sys.path.insert(0, HERE)
import toybrick as tb  # noqa: E402
import _valley as v  # noqa: E402

FLAT = (math.pi / 2, 0, 0)


def junction_station(m):
    v.walls(m, 12.0, 3.2, 4.6, 'brick_dark')
    m.box(12.1, 0.2, 4.7, (0, 3.16, 0), 'cream', bevel=0.04, grid=2)
    v.roof(m, 12.0, 4.6, 3.2, 2.0, 'navy', 'brick_dark', rows=0.75)
    f = 2.3
    # The clock gable, in the middle of the front
    m.box(3.0, 4.6, 0.7, (0, 2.3, f + 0.1), 'brick_dark', mat='brick', bevel=0.05, grid=1.2)
    m.prism([(-1.7, 0), (1.7, 0), (0, 1.25)], 0.8, (0, 4.6, f + 0.1), 'cream', bevel=0.05)
    m.prism([(-1.35, 0.12), (1.35, 0.12), (0, 1.05)], 0.86, (0, 4.6, f + 0.1), 'brick_dark', bevel=0.03)
    m.box(1.7, 1.1, 2.6, (0, 5.0, 1.1), 'navy', mat='tile', bevel=0.05, grid=1)
    m.cyl(0.92, 0.92, 0.16, (0, 4.05, f + 0.5), 'yellow', rot=FLAT, seg=26, bevel=0.04)
    m.cyl(0.78, 0.78, 0.18, (0, 4.05, f + 0.52), 'cream', rot=FLAT, seg=26, bevel=0)
    if m.hi:
        for i in range(12):
            a = math.tau * i / 12
            m.box(0.05, 0.12, 0.04, (math.sin(a) * 0.64, 4.05 + math.cos(a) * 0.64, f + 0.62), 'ink', bevel=0, grid=3, rot=(0, 0, -a))
    with m.node('clock_hour', (0, 4.05, f + 0.62)):
        m.box(0.1, 0.4, 0.05, (0, 4.22, f + 0.64), 'ink', bevel=0, grid=3)
    with m.node('clock_minute', (0, 4.05, f + 0.62)):
        m.box(0.07, 0.6, 0.05, (0, 4.32, f + 0.68), 'ink', bevel=0, grid=3)
    m.sphere(0.08, (0, 4.05, f + 0.7), 'red', seg=8)
    # Doors, the ticket window and windows
    v.plain_door(m, 0, f + 0.45, 1.3, 2.2, 'red', 'cream', arch=True)
    v.pane(m, 2.4, 1.5, f, 1.0, 1.0, 'cream')
    m.box(1.7, 0.12, 0.5, (2.4, 0.92, f + 0.2), 'oak', mat='plank', bevel=0.03, grid=3)
    for x in (-4.9, -2.4, 4.7):
        v.pane(m, x, 1.6, f, 0.95, 1.4, 'cream')
    for s in (-1, 1):
        v.pane(m, s * 6.0, 1.7, 0, 1.1, 1.3, 'cream', side=s)
    for x in (-4, 0, 4):
        v.pane(m, x, 1.7, -f, 1.1, 1.3, 'cream', side=2)
    # The canopy, on white columns
    for i in range(12):
        c = 'red' if i % 2 == 0 else 'cream'
        m.box(1.17, 0.12, 2.1, (-6.44 + i * 1.171, 3.0, f + 1.5), c, bevel=0.03, grid=2, rot=(0.12, 0, 0))
        m.cyl(0.5, 0.5, 0.08, (-6.44 + i * 1.171, 2.78, f + 2.55), c, rot=FLAT, seg=12, bevel=0)
    for x in (-6.2, -3.1, 3.1, 6.2):
        m.cyl(0.11, 0.13, 2.7, (x, 1.35, f + 2.3), 'white', seg=10, bevel=0)
        m.cyl(0.24, 0.27, 0.24, (x, 0.12, f + 2.3), 'red', seg=12, bevel=0.03)
    m.bench(-3.6, f + 0.75, 0, w=1.7)
    m.bench(4.4, f + 0.75, 0, w=1.7)
    for x in (-4.5, 4.5):
        v.chimney(m, x, 4.7, -0.3, 1.0)


def signal_box(m):
    v.walls(m, 4.0, 2.4, 3.2, 'brick_dark')
    v.pane(m, 0.9, 1.3, 1.6, 0.8, 0.9, 'cream')
    m.box(4.3, 0.2, 3.5, (0, 2.45, 0), 'cream', bevel=0.05, grid=2)
    # The lever frame, seen through the glass
    m.box(2.5, 0.4, 0.5, (0, 2.75, 0.5), 'red', bevel=0.05, grid=2)
    with m.node('levers', (0, 2.9, 0.5)):
        for i in range(8):
            c = ('red', 'yellow', 'blue', 'green')[i % 4]
            m.box(0.07, 0.75, 0.07, (-1.05 + i * 0.3, 3.3, 0.5), 'silver', mat='tin', bevel=0, grid=3)
            m.box(0.11, 0.22, 0.11, (-1.05 + i * 0.3, 3.65, 0.5), c, bevel=0, grid=3)
    m.box(4.0, 0.5, 3.2, (0, 2.8, -0.0), 'cream', bevel=0.03, grid=2)
    for x in (-1.95, -0.65, 0.65, 1.95):
        for z in (-1.55, 1.55):
            m.box(0.14, 1.75, 0.14, (x, 3.4, z), 'cream', bevel=0.03, grid=3)
    for s in (-1, 1):
        m.box(0.14, 1.75, 0.14, (s * 1.95, 3.4, 0), 'cream', bevel=0.03, grid=3)
        m.box(3.8, 1.1, 0.04, (0, 3.6, s * 1.53), 'glass', mat='glass', bevel=0, grid=2)
        m.box(0.04, 1.1, 2.9, (s * 1.93, 3.6, 0), 'glass', mat='glass', bevel=0, grid=2)
    m.box(4.2, 0.18, 3.4, (0, 4.28, 0), 'cream', bevel=0.04, grid=2)
    v.roof(m, 4.0, 3.2, 4.3, 1.2, 'navy', 'cream', over=0.4, rows=0.5)
    v.chimney(m, 1.2, 4.7, -0.6, 0.9)
    # Steps up the side, and a door at the top
    for i in range(7):
        m.box(0.36, 0.12, 1.0, (-4.0 + i * 0.36 - 0.1, 0.25 + i * 0.36, 0.7), 'oak', mat='plank', bevel=0.02, grid=3)
    for z in (0.22, 1.18):
        m.box(3.4, 0.1, 0.1, (-2.95 - 0.15, 2.2, z), 'white', bevel=0.02, grid=3, rot=(0, 0, math.pi / 4))
        for i in (0, 3, 6):
            m.box(0.08, 0.95, 0.08, (-4.1 + i * 0.36, 0.7 + i * 0.36, z), 'white', bevel=0, grid=3)
    with m.node('door', (-2.02, 2.55, 0.35)):
        m.box(0.1, 1.5, 0.75, (-2.05, 3.3, 0.72), 'red', bevel=0.03, grid=3)


def engine_shed_ext(m):
    v.walls(m, 12.4, 4.0, 7.0, 'brick_dark')
    f = 3.5
    v.roof(m, 12.4, 7.0, 4.0, 2.1, 'slate', 'brick_dark', rows=0.7)
    m.box(12.6, 0.24, 7.2, (0, 3.95, 0), 'cream', bevel=0.05, grid=2)
    for s, n in ((-1, 'door_L'), (1, 'door_R')):
        x = s * 2.9
        k = 12
        pts = [(-1.65, 0.0), (1.65, 0.0)] + [(1.65 * math.cos(math.pi * i / k), 2.0 + 1.35 * math.sin(math.pi * i / k)) for i in range(k + 1)]
        m.prism(pts, 0.16, (x, 0, f + 0.02), 'cream', bevel=0.03)
        with m.node(n, (x + s * 1.4, 0, f + 0.12)):
            pts = [(-1.4, 0.0), (1.4, 0.0)] + [(1.4 * math.cos(math.pi * i / k), 1.95 + 1.15 * math.sin(math.pi * i / k)) for i in range(k + 1)]
            m.prism(pts, 0.14, (x, 0, f + 0.1), 'red', mat='plank', bevel=0.03)
            for y in (0.7, 1.8):
                m.box(2.6, 0.16, 0.06, (x, y, f + 0.2), 'white', bevel=0.02, grid=3)
            m.box(0.08, 2.9, 0.06, (x, 1.5, f + 0.2), 'ink', bevel=0, grid=3)
    # Skylights and roof vents
    ang = math.atan2(2.1, 3.5)
    for x in (-4.2, -1.4, 1.4, 4.2):
        m.box(1.5, 0.08, 1.3, (x, 5.32, 1.75), 'white', bevel=0.03, grid=3, rot=(ang, 0, 0))
        m.box(1.25, 0.1, 1.05, (x, 5.36, 1.77), 'glass', mat='glass', bevel=0, grid=3, rot=(ang, 0, 0))
    for x in (-3.6, 0, 3.6):
        m.box(1.5, 0.6, 0.8, (x, 6.45, 0), 'cream', bevel=0.05, grid=2)
        m.prism([(-0.7, 0), (0.7, 0), (0, 0.45)], 1.8, (x, 6.75, 0), 'red', rot=(0, math.pi / 2, 0), bevel=0.04)
    for s in (-1, 1):
        for z in (-1.6, 1.6):
            v.pane(m, s * 6.2, 2.0, z, 1.2, 1.6, 'cream', side=s)
    for x in (-4, 0, 4):
        v.pane(m, x, 2.0, -f, 1.4, 1.6, 'cream', side=2)
    m.crate(-5.6, 0, 4.2, 0.7)
    m.barrel(5.5, 4.2, 'blue', 0.9, 0.36)


def footbridge(m):
    """Ten long: the deck crosses the rails along x, the stairs come down along z."""
    L, Y = 10.0, 4.3
    m.box(L, 0.18, 1.5, (0, Y, 0), 'oak', mat='plank', bevel=0.03, grid=1)
    for s in (-1, 1):
        z = s * 0.78
        m.box(L + 0.1, 0.24, 0.14, (0, Y - 0.06, z), 'navy', bevel=0.03, grid=2)
        m.box(L + 0.1, 0.14, 0.14, (0, Y + 1.15, z), 'white', bevel=0.03, grid=2)
        n = 8
        step = L / n
        for i in range(n):
            x = -L / 2 + step * (i + 0.5)
            a = math.atan2(1.05, step)
            for q in ((1,) if not m.hi else (1, -1)):
                m.box(math.hypot(1.05, step) - 0.05, 0.08, 0.06, (x, Y + 0.6, z), 'white', bevel=0, grid=4, rot=(0, 0, q * a))
        for i in range(n + 1):
            m.box(0.1, 1.15, 0.1, (-L / 2 + step * i, Y + 0.58, z), 'white', bevel=0, grid=3)
    for s in (-1, 1):
        x = s * (L / 2 + 0.55)
        for z in (-0.65, 0.65):
            for q in (-0.45, 0.45):
                m.box(0.18, Y + 0.1, 0.18, (x + q, Y / 2, z), 'navy', bevel=0.03, grid=2)
        m.box(1.3, 0.18, 1.7, (x, Y, 0), 'oak', mat='plank', bevel=0.03, grid=2)
        m.box(0.12, 1.15, 1.6, (x + s * 0.6, Y + 0.58, 0), 'white', bevel=0.03, grid=2)
        # Stairs, one flight each end, both the same way
        n = 10
        for i in range(n):
            m.box(1.2, 0.12, 0.42, (x, Y - (i + 1) * Y / (n + 1), 0.98 + i * 0.36), 'oak', mat='plank', bevel=0.02, grid=3)
        run = n * 0.36
        a = math.atan2(Y * n / (n + 1), run)
        for q in (-0.62, 0.62):
            m.box(0.12, 0.22, math.hypot(Y, run) - 0.1, (x + q, Y / 2 - 0.02, 0.82 + run / 2), 'navy', bevel=0.03, grid=2, rot=(a, 0, 0))
            m.box(0.1, 0.12, math.hypot(Y, run) - 0.1, (x + q, Y / 2 + 1.05, 0.82 + run / 2), 'white', bevel=0.03, grid=2, rot=(a, 0, 0))
            for i in (0, 3, 6, 9):
                m.box(0.08, 1.0, 0.08, (x + q, Y - (i + 1) * Y / (n + 1) + 0.55, 0.98 + i * 0.36), 'white', bevel=0, grid=3)


def farm_barn(m):
    """Its big doors are on the gable end, facing +z."""
    w, h, d = 5.4, 3.4, 7.0
    m.box(w + 0.16, 0.24, d + 0.16, (0, 0.12, 0), 'stone', mat='matte', bevel=0.04, grid=2)
    m.box(w, h, d, (0, h / 2, 0), 'red', mat='plank', bevel=0.05, grid=1.4)
    top = [(-w / 2, 0), (w / 2, 0), (w * 0.33, 1.7), (0, 2.6), (-w * 0.33, 1.7)]
    m.prism(top, d, (0, h, 0), 'red', mat='plank', bevel=0.03)
    for s in (-1, 1):
        for a, b in (((w / 2 + 0.25, -0.22), (w * 0.33, 1.72)), ((w * 0.33, 1.72), (0, 2.62))):
            dx, dy = b[0] - a[0], b[1] - a[1]
            m.box(math.hypot(dx, dy) + 0.12, 0.18, d + 0.7, (s * (a[0] + b[0]) / 2, h + (a[1] + b[1]) / 2 + 0.08, 0), 'slate', mat='tile', bevel=0.04, grid=1.4, rot=(0, 0, s * math.atan(dy / dx)))
    f = d / 2
    m.box(3.1, 2.75, 0.1, (0, 1.4, f), 'white', bevel=0.03, grid=2)
    for s in (-1, 1):
        x = s * 0.72
        m.box(1.36, 2.5, 0.12, (x, 1.3, f + 0.06), 'red', mat='plank', bevel=0.03, grid=2)
        for y in (0.2, 2.4):
            m.box(1.36, 0.16, 0.08, (x, y, f + 0.14), 'white', bevel=0.02, grid=3)
        for q in (-1, 1):
            m.box(2.45, 0.14, 0.06, (x, 1.3, f + 0.14), 'white', bevel=0, grid=3, rot=(0, 0, q * 1.03))
    # The hay loft
    m.box(1.4, 1.3, 0.1, (0, 4.2, f + 0.02), 'white', bevel=0.03, grid=3)
    m.box(1.15, 1.05, 0.06, (0, 4.2, f + 0.06), 'ink', mat='matte', bevel=0, grid=3)
    m.sphere(0.5, (0, 3.92, f + 0.1), 'butter', mat='fabric', seg=10, scale=(1.05, 0.62, 0.7), jit=0.08)
    m.sphere(0.32, (0.3, 4.15, f + 0.1), 'butter', mat='fabric', seg=8, jit=0.08)
    with m.node('loft_door', (-0.62, 3.6, f + 0.1)):
        m.box(0.08, 1.05, 0.6, (-0.66, 4.2, f + 0.4), 'red', mat='plank', bevel=0.02, grid=3)
    for s in (-1, 1):
        for z in (-1.8, 1.2):
            v.pane(m, s * w / 2, 2.0, z, 0.8, 0.8, 'white', side=s)
    # Hay bales by the door, and a weather vane
    for x, y in ((2.0, 0.4), (2.0, 1.1)):
        m.box(1.0, 0.68, 0.7, (x + 0.1 * y, y - 0.05, f + 0.7), 'butter', mat='fabric', bevel=0.06, grid=2, jit=0.05)
    m.cyl(0.05, 0.05, 1.0, (0, 6.5, 2.2), 'navy', seg=6, bevel=0)
    with m.node('vane', (0, 6.9, 2.2)):
        m.box(1.0, 0.07, 0.07, (0, 6.9, 2.2), 'navy', bevel=0, grid=3)
        m.prism([(0, -0.16), (0.3, 0), (0, 0.16)], 0.06, (0.45, 6.9, 2.2), 'navy', bevel=0)
        m.prism([(-0.4, 0.55), (-0.25, 0.1), (0.2, 0.1), (0.34, 0.5), (0.14, 0.62), (0.1, 0.36), (-0.12, 0.34)], 0.08, (0, 6.95, 2.2), 'yellow', bevel=0.01)
        m.prism([(0.12, 0.6), (0.2, 0.78), (0.32, 0.56)], 0.08, (0, 6.95, 2.2), 'red', bevel=0)


def windmill(m):
    m.lathe([(1.75, 0), (1.75, 0.35), (1.6, 0.4), (1.15, 6.0), (0, 6.0)], (0, 0, 0), 'cream', seg=18, ends=(False, True))
    m.torus(1.42, 0.12, (0, 2.6, 0), 'brick_dark', rot=FLAT, seg=18, rseg=6)
    m.lathe([(1.35, 0), (1.35, 0.3), (0.95, 1.05), (0, 1.55)], (0, 5.95, 0), 'brick_dark', mat='tile', seg=18, ends=(True, False))
    v.plain_door(m, 0, 1.62, 0.9, 1.7, 'green', 'white', arch=True)
    v.pane(m, 0, 3.8, 1.28, 0.7, 0.8)
    m.cyl(0.16, 0.16, 1.2, (0, 6.3, 1.2), 'navy', rot=FLAT, seg=10, bevel=0)
    with m.node('sails', (0, 6.3, 1.75)):
        m.sphere(0.3, (0, 6.3, 1.8), 'red', seg=12)
        for i in range(4):
            a = i * math.pi / 2 + math.pi / 4
            r = (0, 0, a)

            def at(x, y, z=1.78):
                return (x * math.cos(a) - y * math.sin(a), 6.3 + x * math.sin(a) + y * math.cos(a), z)
            m.box(0.13, 3.9, 0.12, at(0, 1.95), 'wood', bevel=0.02, grid=3, rot=r)
            m.box(0.72, 2.9, 0.05, at(0.42, 2.35, 1.82), 'white', mat='toy', bevel=0, grid=2, rot=r)
            for y in (0.95, 1.65, 2.35, 3.05, 3.75):
                m.box(0.84, 0.08, 0.1, at(0.4, y), 'wood', bevel=0, grid=3, rot=r)
            m.box(0.08, 2.9, 0.1, at(0.8, 2.35), 'wood', bevel=0, grid=3, rot=r)


def cottage(m):
    v.cottage(m, wall='white', tiles='terracotta', door='blue')
    m.sphere(0.4, (-2.3, 0.35, 1.7), 'leaf', mat='matte', seg=9, jit=0.06)
    m.sphere(0.32, (2.35, 0.28, 1.6), 'leaf', mat='matte', seg=9, jit=0.06)


def mill_house(m):
    v.walls(m, 4.4, 2.6, 3.4, 'sand', mat='matte')
    v.roof(m, 4.4, 3.4, 2.6, 1.6, 'brick_dark', 'sand', rows=0.5)
    v.plain_door(m, -1.0, 1.7, 0.9, 1.7, 'teal', 'white', arch=True)
    v.pane(m, 0.9, 1.5, 1.7, 0.8, 0.8)
    v.chimney(m, -1.3, 3.4, -0.5, 1.0)
    m.box(0.3, 0.3, 1.0, (2.5, 1.5, 0.9), 'wood', bevel=0.03, grid=3)
    with m.node('water_wheel', (2.75, 1.5, 0)):
        R = (0, math.pi / 2, 0)
        for x in (2.5, 3.1):
            m.torus(1.4, 0.1, (x, 1.5, 0), 'wood', mat='plank', rot=R, seg=20, rseg=6)
        for i in range(10):
            a = math.tau * i / 10
            m.box(0.66, 0.46, 0.07, (2.8, 1.5 + math.cos(a) * 1.42, math.sin(a) * 1.42), 'oak', mat='plank', bevel=0, grid=3, rot=(a, 0, 0))
        for i in range(3):
            m.box(0.12, 2.7, 0.14, (2.8, 1.5, 0), 'wood', bevel=0, grid=3, rot=(math.pi * i / 3, 0, 0))
        m.cyl(0.24, 0.24, 0.8, (2.8, 1.5, 0), 'yellow', rot=(0, 0, math.pi / 2), seg=12, bevel=0.03)


def brick_station(m):
    v.walls(m, 8.6, 2.8, 4.0, 'brick')
    v.roof(m, 8.6, 4.0, 2.8, 1.9, 'terracotta', 'brick', rows=0.5)
    m.box(8.7, 0.18, 4.1, (0, 2.75, 0), 'cream', bevel=0.04, grid=2)
    v.plain_door(m, 0, 2.0, 1.2, 2.0, 'green', 'cream', arch=True)
    for x in (-3.1, -1.6, 1.6, 3.1):
        v.pane(m, x, 1.5, 2.0, 0.8, 1.1, 'cream')
    m.awning(0, 2.6, 2.05, 8.4, 1.3, cols=('green', 'cream'), stripes=10)
    v.chimney(m, -2.8, 3.9, -0.5, 1.1)
    v.chimney(m, 2.8, 3.9, -0.5, 1.1)


def market_stalls(m):
    goods = (('red', 'green'), ('orange', 'yellow'), ('purple', 'blue'))
    for i, c in enumerate(('red', 'yellow', 'blue')):
        x = (i - 1) * 3.2
        m.box(2.4, 1.0, 1.4, (x, 0.5, 0), 'wood', mat='plank', bevel=0.04, grid=1.2)
        m.box(2.6, 0.12, 1.7, (x, 1.06, 0.05), 'oak', mat='plank', bevel=0.03, grid=2)
        for sx in (-1.15, 1.15):
            for sz in (-0.75, 0.85):
                m.cyl(0.06, 0.06, 2.6, (x + sx, 1.3, sz), 'white', seg=8, bevel=0)
        for k in range(6):
            col = c if k % 2 == 0 else 'white'
            sx = x - 1.25 + k * 0.5
            for s in (-1, 1):
                m.box(0.5, 0.09, 1.25, (sx, 2.72, 0.05 + s * 0.55), col, mat='fabric', bevel=0, grid=3, rot=(s * 0.35, 0, 0))
                m.cyl(0.25, 0.25, 0.06, (sx, 2.42, 0.05 + s * 1.16), col, rot=FLAT, seg=10, bevel=0)
        for k in range(2):
            m.box(0.95, 0.22, 1.1, (x - 0.55 + k * 1.1, 1.22, 0.12), 'oak', mat='plank', bevel=0.03, grid=3)
            for a in range(3):
                for b in range(3):
                    m.sphere(0.15, (x - 0.55 + k * 1.1 + (a - 1) * 0.28, 1.38, 0.12 + (b - 1) * 0.32), goods[i][k], seg=6, jit=0.05)


def quarry_hut(m):
    """The quarry's yellow crane, with its hut beside it."""
    m.box(2.6, 1.9, 2.2, (-3.2, 0.95, 0), 'steel', mat='metal', bevel=0.05, grid=1)
    if m.hi:
        for i in range(9):
            m.box(0.12, 1.8, 0.06, (-4.3 + i * 0.28, 0.95, 1.12), 'silver', mat='metal', bevel=0, grid=3)
    m.box(3.0, 0.18, 2.6, (-3.2, 2.0, 0), 'slate', bevel=0.04, grid=2, rot=(0.08, 0, 0))
    v.plain_door(m, -3.5, 1.16, 0.8, 1.45, 'red', 'white')
    for a in (0.5, 2.6, 4.7):
        x, z = math.cos(a) * 1.3, math.sin(a) * 1.3
        m.box(0.2, 5.5, 0.2, (x / 2, 2.6, z / 2), 'yellow', bevel=0.03, grid=2, rot=(-math.atan2(z, 5.3) * 0.98, 0, math.atan2(x, 5.3) * 0.98))
        m.box(0.7, 0.16, 0.7, (x, 0.08, z), 'stone', mat='matte', bevel=0.03, grid=3)
    m.cyl(0.4, 0.45, 0.4, (0, 5.3, 0), 'navy', seg=14, bevel=0.04)
    with m.node('crane_arm', (0, 5.5, 0)):
        m.box(6.0, 0.3, 0.34, (1.8, 5.75, 0), 'yellow', bevel=0.04, grid=1.5)
        m.box(0.9, 0.8, 0.8, (-1.2, 5.6, 0), 'navy', bevel=0.05, grid=2)
        m.cyl(0.04, 0.04, 2.2, (4.4, 4.6, 0), 'navy', seg=6, bevel=0)
        m.box(1.0, 0.7, 0.8, (4.4, 3.3, 0), 'stone', mat='matte', bevel=0.08, grid=2)
        m.box(0.12, 0.76, 0.86, (4.4, 3.3, 0), 'navy', bevel=0, grid=3)


def turntable(m):
    """The little turntable by the engine shed: a stone ring and a deck with rails."""
    m.lathe([(3.7, 0), (3.7, 0.3), (3.5, 0.36), (3.3, 0.34), (3.25, 0.12)], (0, 0, 0), 'stone', mat='matte', seg=30, ends=(False, False))
    m.cyl(3.3, 3.3, 0.12, (0, 0.08, 0), 'slate', mat='matte', seg=30, bevel=0)
    m.box(6.4, 0.2, 1.9, (0, 0.26, 0), 'oak', mat='plank', bevel=0.03, grid=1.5)
    for s in (-1, 1):
        m.box(6.4, 0.14, 0.14, (0, 0.42, s * 0.6), 'slate', mat='metal', bevel=0.02, grid=3)
        m.box(6.2, 0.1, 0.1, (0, 1.0, s * 1.0), 'yellow', bevel=0.02, grid=3)
        for x in (-3, -1, 1, 3):
            m.box(0.1, 0.7, 0.1, (x, 0.68, s * 1.0), 'yellow', bevel=0, grid=3)
    m.box(0.12, 1.0, 0.12, (2.9, 0.8, 1.5), 'red', bevel=0.02, grid=3, rot=(0.3, 0, 0))
    m.sphere(0.14, (2.9, 1.3, 1.65), 'yellow', seg=8)


tb.run_many({
    'junction_station': junction_station, 'signal_box': signal_box, 'engine_shed_ext': engine_shed_ext, 'footbridge': footbridge,
    'farm_barn': farm_barn, 'windmill': windmill, 'cottage': cottage, 'mill_house': mill_house, 'brick_station': brick_station,
    'market_stalls': market_stalls, 'quarry_hut': quarry_hut, 'turntable': turntable,
}, budget={'junction_station': 9000, 'signal_box': 5000, 'engine_shed_ext': 6000, 'footbridge': 4000, 'farm_barn': 4000, 'windmill': 3000, 'cottage': 3000,
           'mill_house': 4000, 'brick_station': 5000, 'market_stalls': 5000, 'quarry_hut': 3000, 'turntable': 1200})

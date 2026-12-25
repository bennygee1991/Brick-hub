"""Workshop Island: Bolt's Workshop, World Gates, level doors, stalls, the Gear Door and the practice button.

The game adds the pictures (numbers, faces, badges) and paints `accent` in the world's colour.
Moves: bolt_workshop gear (turns), crane (swings); level_pad ring; practice_button cap, coil; gate_shut, gate_building shown by turns."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402
from _shapes import FLAT, ring, soft, teeth  # noqa: E402
from things import coil  # noqa: E402
TAU = math.tau


def arch_pts(w, h, n=10):
    return [(-w / 2, 0), (w / 2, 0)] + [(w / 2 * math.cos(math.pi * k / n), h - w / 2 + w / 2 * math.sin(math.pi * k / n)) for k in range(n + 1)]


def workshop(m):
    """5 wide; the front wall is flat at z 1.8. Dotty paints a stripe low on its left side."""
    W, H, fz = 5.0, 3.1, 1.8
    m.box(W + 0.3, 0.24, 3.8, (0, 0.12, -0.05), 'stone', 'matte')
    m.box(W, H, 3.6, (0, H / 2, 0), 'blue', 'brick')
    for x in (-W / 2, W / 2):
        m.box(0.3, H, 0.3, (x, H / 2, fz - 0.06), 'white', bevel=0.05)
        m.box(0.3, H, 0.3, (x, H / 2, -fz + 0.06), 'white', bevel=0.05)
    m.box(W + 0.6, 0.3, 4.2, (0, H + 0.15, 0), 'navy')
    m.box(W + 0.7, 0.12, 4.3, (0, H + 0.02, 0), 'white', bevel=0.03)
    m.studs(-W / 2, fz + 0.05, 13, 1, H + 0.3, 'navy')
    # A tall front with a rounded top, where the gear turns
    pts = [(-1.7, 0), (1.7, 0), (1.7, 0.5)] + [(1.7 * math.cos(math.pi * k / 12), 0.5 + 1.25 * math.sin(math.pi * k / 12)) for k in range(1, 12)] + [(-1.7, 0.5)]
    m.prism(pts, 0.4, (0, H + 0.2, 1.35), 'blue', bevel=0.05)
    m.prism([(x * 1.08, y * 1.06) for x, y in pts], 0.2, (0, H + 0.2, 1.2), 'white', bevel=0.04)
    m.cyl(0.2, 0.2, 0.5, (0, H + 1.0, 1.7), 'navy', seg=12, rot=FLAT, bevel=0.0)
    with m.node('gear', (0, H + 1.0, 1.78)):
        m.prism(teeth(0.86, 10, 0.2), 0.26, (0, H + 1.0, 1.78), 'orange', bevel=0.04, segs=1)
        m.torus(0.52, 0.055, (0, H + 1.0, 1.92), 'yellow', seg=22, rseg=5)
        m.cyl(0.24, 0.26, 0.34, (0, H + 1.0, 1.8), 'navy', seg=16, rot=FLAT, bevel=0.03)
        for k in range(5):
            a = TAU * k / 5
            m.cyl(0.07, 0.07, 0.29, (0.37 * math.sin(a), H + 1.0 + 0.37 * math.cos(a), 1.79), 'butter', seg=8, rot=FLAT, bevel=0.0)
    # A big round-topped door, wide enough for a robot with a toolbox
    m.prism(arch_pts(1.86, 2.24), 0.2, (0, 0.0, fz + 0.02), 'white', bevel=0.04)
    m.prism(arch_pts(1.56, 2.06), 0.26, (0, 0.0, fz + 0.03), 'orange', bevel=0.03)
    m.box(0.05, 1.9, 0.06, (0, 1.0, fz + 0.17), 'wood', bevel=0.0)
    for s in (-1, 1):
        m.box(0.5, 0.62, 0.05, (s * 0.38, 0.62, fz + 0.165), 'yellow', bevel=0.02)
        m.cyl(0.21, 0.21, 0.05, (s * 0.38, 1.42, fz + 0.165), 'white', seg=16, rot=FLAT, bevel=0.0)
        m.cyl(0.15, 0.15, 0.07, (s * 0.38, 1.42, fz + 0.17), 'butter', 'shiny', seg=14, rot=FLAT, bevel=0.0)
        m.sphere(0.06, (s * 0.12, 1.02, fz + 0.21), 'navy', 'shiny', seg=8)
        # Two windows with warm light, above where Dotty paints
        m.window(s * 1.72, 2.05, fz, 0.95, 0.85, 'white')
        m.box(0.94, 0.84, 0.03, (s * 1.72, 2.05, fz + 0.02), 'butter', bevel=0.0)
        # Lamps by the door
        m.box(0.1, 0.24, 0.14, (s * 1.1, 1.98, fz + 0.07), 'navy', bevel=0.02)
        m.sphere(0.11, (s * 1.1, 1.82, fz + 0.17), 'yellow', 'shiny', seg=10)
    m.box(2.1, 0.14, 0.6, (0, 0.07, fz + 0.36), 'sand', 'matte', bevel=0.04)
    # Chimney, with a hat
    m.box(0.72, 1.5, 0.72, (1.75, H + 1.0, -0.85), 'brick_dark', 'brick')
    m.box(0.9, 0.16, 0.9, (1.75, H + 1.8, -0.85), 'white', bevel=0.04)
    m.cyl(0.2, 0.24, 0.3, (1.75, H + 2.0, -0.85), 'navy', seg=14, bevel=0.0)
    m.marker('smoke', (1.75, H + 2.3, -0.85))
    # A little crane, with a crate on its hook
    m.box(0.5, 0.34, 0.5, (-1.95, H + 0.45, -0.6), 'yellow', bevel=0.05)
    m.cyl(0.13, 0.16, 1.5, (-1.95, H + 1.2, -0.6), 'yellow', seg=12, bevel=0.0)
    with m.node('crane', (-1.95, H + 1.95, -0.6)):
        m.box(0.36, 0.3, 0.36, (-1.95, H + 1.95, -0.6), 'red', bevel=0.05)
        m.box(0.18, 0.18, 2.6, (-1.95, H + 1.98, 0.35), 'yellow', bevel=0.04, grid=99)
        m.box(0.4, 0.34, 0.4, (-1.95, H + 1.95, -1.1), 'slate', bevel=0.05)
        m.cyl(0.02, 0.02, 0.7, (-1.95, H + 1.58, 1.5), 'navy', seg=5, bevel=0.0)
        m.box(0.46, 0.4, 0.46, (-1.95, H + 1.05, 1.5), 'teal', bevel=0.05)
        m.box(0.48, 0.09, 0.48, (-1.95, H + 1.05, 1.5), 'white', bevel=0.0)
    # Pipes and drums round the sides
    for y in (0.9, 2.1):
        m.torus(0.16, 0.06, (W / 2 + 0.06, y, -0.9), 'silver', 'shiny', seg=12, rseg=5, rot=(0, math.pi / 2, 0))
    m.cyl(0.1, 0.1, 2.7, (W / 2 + 0.18, 1.5, -0.9), 'silver', 'shiny', seg=10, bevel=0.0)
    m.barrel(2.25, fz + 0.35, 'red')
    m.barrel(2.8, fz + 0.1, 'teal', h=0.7, r=0.28)


def gate_posts(m):
    """Two studded posts and an arch. The post tops are at 2.5; the round sign goes at 3.95."""
    for s in (-1, 1):
        m.lathe([(0, 0), (0.44, 0), (0.46, 0.06), (0.42, 0.28), (0.3, 0.34), (0, 0.34)], (s * 1.6, 0, 0), 'navy', seg=18, sharp=50.0)
        m.cyl(0.24, 0.27, 2.1, (s * 1.6, 1.35, 0), 'white', 'accent2', seg=18, bevel=0.0)
        for y in (0.75, 1.9):
            m.torus(0.25, 0.055, (s * 1.6, y, 0), 'white', 'accent', seg=18, rseg=5, rot=FLAT)
        m.cyl(0.36, 0.3, 0.16, (s * 1.6, 2.46, 0), 'navy', seg=18, bevel=0.0)
        m.sphere(0.17, (s * 2.02, 2.62, 0), 'yellow', 'shiny', seg=10)
    m.torus(1.6, 0.27, (0, 2.5, 0), 'white', 'accent', seg=26, rseg=8, arc=math.pi)
    for k in range(1, 8):
        if k == 4:
            continue
        a = math.pi * k / 8
        m.cyl(0.1, 0.1, 0.1, (1.6 * math.cos(a), 2.5 + 1.6 * math.sin(a), 0.28), 'cream', seg=10, rot=FLAT, bevel=0.0)
    m.cyl(0.86, 0.86, 0.12, (0, 3.95, 0.04), 'navy', seg=28, rot=FLAT, bevel=0.02)


def gate_doors(m):
    for s in (-1, 1):
        for k in range(4):
            m.box(0.33, 2.05 - 0.1 * abs(k - 1.5), 0.13, (s * (0.2 + k * 0.345), 1.13, -0.05), 'oak' if k % 2 else 'wood', 'plank', bevel=0.02, grid=99)
        for y in (0.5, 1.7):
            m.box(1.36, 0.17, 0.08, (s * 0.71, y, 0.04), 'silver', 'shiny', bevel=0.02)
            m.sphere(0.06, (s * 1.25, y, 0.08), 'steel', 'shiny', seg=6)
            m.sphere(0.06, (s * 0.25, y, 0.08), 'steel', 'shiny', seg=6)


def gate_barrier(m):
    for y in (0.72, 1.4):
        m.box(3.0, 0.32, 0.12, (0, y, 0.05), 'yellow', bevel=0.03)
        for x in (-1.05, -0.35, 0.35, 1.05):
            m.prism([(-0.22, -0.155), (0.02, -0.155), (0.22, 0.155), (-0.02, 0.155)], 0.14, (x, y, 0.05), 'navy', bevel=0.0)
    for s in (-1, 1):
        m.box(0.14, 1.7, 0.1, (s * 1.25, 0.85, -0.05), 'wood', 'plank', bevel=0.02)
        m.cyl(0.05, 0.05, 0.06, (s * 1.25, 1.72, 0), 'navy', seg=8, bevel=0.0)
        m.sphere(0.13, (s * 1.25, 1.84, 0), 'orange', 'shiny', seg=10)


def level_pad(m):
    """accent2 the pad (cream or silver), accent the arch. The ring is painted by the game."""
    with m.node('base', (0, 0, 0)):
        m.lathe([(0, 0), (1.35, 0), (1.38, 0.04), (1.3, 0.18), (1.22, 0.23), (0, 0.23)], (0, 0, 0), 'white', 'accent2', seg=32, sharp=50.0)
        for k in range(10):
            a = TAU * (k + 0.5) / 10
            m.cyl(0.05, 0.05, 0.03, (math.sin(a) * 0.86, 0.24, math.cos(a) * 0.86), 'white', 'accent2', seg=8, bevel=0.0)
    with m.node('ring', (0, 0.24, 0)):
        m.torus(1.08, 0.095, (0, 0.24, 0), 'white', 'accent', seg=32, rseg=6, rot=FLAT)
    with m.node('arch', (0, 0.2, -0.9)):
        m.torus(1.15, 0.16, (0, 0.2, -0.9), 'white', 'accent', seg=22, rseg=8, arc=math.pi)
        for s in (-1, 1):
            m.cyl(0.24, 0.27, 0.22, (s * 1.15, 0.11, -0.9), 'navy', seg=14, bevel=0.03)
        for k in (1, 2, 6, 7):
            a = math.pi * k / 8
            m.cyl(0.055, 0.055, 0.07, (1.15 * math.cos(a), 0.2 + 1.15 * math.sin(a), -0.74), 'white', 'shiny', seg=8, rot=FLAT, bevel=0.0)


def gear_door(m):
    with m.node('step', (0, 0, 0)):
        m.box(2.7, 0.24, 1.4, (0, 0.12, 0), 'navy', bevel=0.06)
        m.box(2.3, 0.1, 1.5, (0, 0.05, 0.1), 'slate', bevel=0.02)
        m.studs(-1.15, 0.58, 6, 1, 0.24, 'navy')
    with m.node('rim', (0, 1.5, 0.08)):
        m.torus(1.24, 0.17, (0, 1.5, 0.08), 'slate', seg=32, rseg=8)
        for k in range(8):
            a = TAU * (k + 0.5) / 8
            m.sphere(0.075, (1.24 * math.cos(a), 1.5 + 1.24 * math.sin(a), 0.235), 'yellow', 'shiny', seg=8)
    with m.node('door', (0, 1.5, 0)):
        m.cyl(1.2, 1.2, 0.26, (0, 1.5, 0), 'steel', seg=32, rot=FLAT, bevel=0.0)
        m.torus(1.02, 0.045, (0, 1.5, 0.13), 'silver', 'shiny', seg=28, rseg=5)
        for i in range(3):
            a = math.pi / 2 + TAU * i / 3
            x, y = 0.56 * math.cos(a), 1.5 + 0.56 * math.sin(a)
            m.torus(0.4, 0.035, (x, y, 0.15), 'silver', 'shiny', seg=20, rseg=5)
            m.prism(teeth(0.38, 7, 0.2), 0.04, (x, y, 0.13), 'navy', bevel=0.0)
        m.cyl(0.13, 0.15, 0.12, (0, 1.5, 0.17), 'orange', 'shiny', seg=14, rot=FLAT, bevel=0.02)


def awning(m, col):
    n = 7
    w = 3.36 / n
    for i in range(n):
        x = -1.68 + w * (i + 0.5)
        c = col if i % 2 == 0 else 'white'
        m.box(w, 0.09, 1.75, (x, 2.42, 0.02), c, bevel=0.0, rot=(0.3, 0, 0), grid=99)
        m.cyl(w / 2, w / 2, 0.07, (x, 2.12, 0.86), c, seg=12, rot=FLAT, bevel=0.0)
    for x in (-1.45, 1.45):
        m.cyl(0.08, 0.1, 2.5, (x, 1.25, -0.5), 'cream', seg=10, bevel=0.0)
        m.cyl(0.07, 0.07, 1.2, (x, 1.6, 0.42), 'cream', seg=10, bevel=0.0)


def counter(m):
    m.box(3.0, 0.86, 1.1, (0, 0.43, 0), 'oak', 'plank', bevel=0.05)
    m.box(3.24, 0.14, 1.3, (0, 0.95, 0), 'wood', 'plank', bevel=0.04)
    for x in (-1.0, 0, 1.0):
        m.box(0.84, 0.56, 0.05, (x, 0.45, 0.56), 'cream', bevel=0.02)


def gadget_bench(m):
    counter(m)
    awning(m, 'teal')
    for x in (-1.0, 0, 1.0):
        m.prism(teeth(0.19, 8, 0.22), 0.05, (x, 0.45, 0.6), 'orange', bevel=0.0)
        m.cyl(0.07, 0.07, 0.07, (x, 0.45, 0.6), 'cream', seg=10, rot=FLAT, bevel=0.0)
    # Pegboard with tools on hooks
    m.box(2.7, 1.0, 0.08, (0, 1.62, -0.52), 'cream', bevel=0.02)
    for i, x in enumerate((-1.05, -0.62, -0.2, 0.3, 0.78, 1.12)):
        m.sphere(0.035, (x, 1.98, -0.45), 'navy', seg=6)
        c = ('red', 'steel', 'blue', 'yellow', 'steel', 'green')[i]
        if i % 3 == 1:
            m.torus(0.09, 0.03, (x, 1.88, -0.45), c, 'shiny', seg=10, rseg=5, arc=4.7, rot=(0, 0, 2.2))
            m.box(0.06, 0.42, 0.04, (x, 1.57, -0.45), c, 'shiny', bevel=0.0)
        else:
            m.cyl(0.05, 0.06, 0.24, (x, 1.8, -0.45), c, seg=8, bevel=0.0)
            m.cyl(0.02, 0.02, 0.26, (x, 1.56, -0.45), 'silver', 'shiny', seg=6, bevel=0.0)
    # A vice, a lamp on a bendy arm, a spring, and something half made
    m.box(0.36, 0.14, 0.3, (-1.15, 1.09, 0.1), 'navy', bevel=0.03)
    for x in (-1.27, -1.03):
        m.box(0.09, 0.28, 0.3, (x, 1.25, 0.1), 'blue', bevel=0.02)
    m.cyl(0.03, 0.03, 0.4, (-0.86, 1.22, 0.1), 'silver', 'shiny', seg=6, rot=(0, 0, math.pi / 2), bevel=0.0)
    m.cyl(0.13, 0.15, 0.07, (1.2, 1.05, -0.2), 'navy', seg=12, bevel=0.0)
    m.cyl(0.025, 0.025, 0.42, (1.13, 1.27, -0.2), 'orange', seg=6, rot=(0, 0, 0.35), bevel=0.0)
    m.cyl(0.025, 0.025, 0.4, (0.93, 1.55, -0.12), 'orange', seg=6, rot=(0.3, 0, 0.9), bevel=0.0)
    m.cyl(0.05, 0.16, 0.16, (0.76, 1.62, -0.05), 'yellow', seg=12, rot=(0.2, 0, -0.4), bevel=0.0)
    m.torus(0.17, 0.07, (-0.15, 1.1, 0.12), 'red', seg=14, rseg=6, arc=math.pi * 1.15, rot=(-math.pi / 2, 0, 0.2))
    m.prism(teeth(0.18, 8, 0.22), 0.07, (0.45, 1.06, 0.25), 'yellow', rot=(math.pi / 2, 0, 0), bevel=0.0)
    m.cyl(0.13, 0.11, 0.24, (0.12, 1.14, -0.25), 'pink', seg=12, bevel=0.0)


def paint_stall(m):
    counter(m)
    awning(m, 'pink')
    for i, c in enumerate(('red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink')):
        x, z = -1.32 + (i % 4) * 0.36, 0.32 if i < 4 else -0.1
        y = 1.02 + (0.0 if i < 4 else 0.13)
        if i == 4:
            m.box(1.5, 0.13, 0.34, (-0.78, 1.08, -0.1), 'oak', bevel=0.02)
        m.cyl(0.14, 0.14, 0.22, (x, y + 0.11, z), 'silver', 'shiny', seg=12, bevel=0.0)
        m.cyl(0.122, 0.122, 0.03, (x, y + 0.225, z), c, 'shiny', seg=12, bevel=0.0)
        m.sphere(0.05, (x + 0.06, y + 0.15, z + 0.13), c, 'shiny', seg=6, scale=(1, 1.5, 0.5))
    # A stand with three hats on it, and a mirror
    for i, x in enumerate((0.45, 0.88, 1.3)):
        m.cyl(0.03, 0.03, 0.4 + 0.12 * (i % 2), (x, 1.2 + 0.06 * (i % 2), 0.12), 'wood', seg=6, bevel=0.0)
        y = 1.4 + 0.12 * (i % 2)
        if i == 0:
            m.cyl(0.24, 0.24, 0.035, (x, y, 0.12), 'butter', 'fabric', seg=16, bevel=0.0)
            m.sphere(0.14, (x, y + 0.03, 0.12), 'butter', 'fabric', seg=10, scale=(1, 0.85, 1))
            m.torus(0.14, 0.022, (x, y + 0.035, 0.12), 'pink', seg=12, rseg=4, rot=FLAT)
        elif i == 1:
            m.sphere(0.17, (x, y, 0.12), 'red', 'fabric', seg=12, scale=(1, 1, 1))
            ring(m, 0.16, 0.045, (x, y - 0.03, 0.12), 'cream', 'fabric', seg=12, rseg=5)
            m.sphere(0.065, (x, y + 0.2, 0.12), 'cream', 'fabric', seg=8)
        else:
            m.cyl(0.16, 0.15, 0.1, (x, y + 0.02, 0.12), 'yellow', 'shiny', seg=12, bevel=0.0)
            for k in range(5):
                a = TAU * k / 5
                m.sphere(0.045, (x + math.sin(a) * 0.14, y + 0.12, 0.12 + math.cos(a) * 0.14), 'yellow', 'shiny', seg=6)
    # A big brush leaning on the end
    m.cyl(0.04, 0.05, 1.2, (1.72, 0.62, 0.45), 'wood', seg=8, rot=(0, 0, 0.12), bevel=0.0)
    m.cyl(0.09, 0.07, 0.2, (1.645, 1.28, 0.45), 'silver', 'shiny', seg=10, rot=(0, 0, 0.12), bevel=0.0)
    m.sphere(0.11, (1.62, 1.46, 0.45), 'blue', seg=8, scale=(0.9, 1.4, 0.9))


def book_stand(m):
    """A lectern. The game's picture goes on the page, 1.25 across, tipped back by 0.35."""
    m.lathe([(0, 0), (0.52, 0), (0.55, 0.05), (0.5, 0.14), (0.18, 0.22), (0, 0.22)], (0, 0, 0), 'wood', seg=20, sharp=50.0)
    m.cyl(0.11, 0.15, 0.95, (0, 0.62, 0), 'wood', seg=12, bevel=0.0)
    m.torus(0.15, 0.05, (0, 0.62, 0), 'orange', seg=14, rseg=5, rot=FLAT)
    tip = (-0.35, 0, 0)

    def at(x, y, z):
        c, s = math.cos(-0.35), math.sin(-0.35)
        return (x, 1.35 + y * c - z * s, y * s + z * c)
    m.box(1.86, 1.34, 0.1, at(0, 0, -0.03), 'wood', 'plank', bevel=0.03, rot=tip)
    m.box(1.7, 1.2, 0.06, at(0, 0, 0.03), 'blue', bevel=0.02, rot=tip)
    m.box(1.86, 0.1, 0.2, at(0, -0.68, 0.06), 'wood', bevel=0.02, rot=tip)
    m.box(0.09, 0.5, 0.03, at(0.0, -0.72, 0.15), 'red', bevel=0.0, rot=tip)


def practice_button(m):
    """A great big wobbly button on a spring. Its top is at 0.52, like the button it stands in for."""
    with m.node('base', (0, 0, 0)):
        m.lathe([(0, 0), (1.0, 0), (1.04, 0.05), (0.98, 0.16), (0.4, 0.2), (0, 0.2)], (0, 0, 0), 'navy', seg=28, sharp=50.0)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            m.sphere(0.07, (math.sin(a) * 0.93, 0.14, math.cos(a) * 0.93), 'yellow', 'shiny', seg=8)
    with m.node('coil', (0, 0.16, 0)):
        coil(m, 'silver', r=0.62, turns=1.6, y0=0.18, y1=0.34, t=0.05)
    with m.node('cap', (0, 0.18, 0)):
        m.lathe([(0, 0.3), (0.84, 0.3), (0.9, 0.35), (0.86, 0.45), (0.65, 0.52), (0, 0.53)], (0, 0, 0), 'white', 'accent', seg=28, sharp=60.0)
        m.prism([(-0.14, 0.42), (0.14, 0.42), (0.14, 0), (0.42, 0), (0, -0.45), (-0.42, 0), (-0.14, 0)], 0.05, (0, 0.535, 0), 'white', 'shiny', rot=(-math.pi / 2, 0, 0), bevel=0.0)


def gold_arrow(m):
    m.prism([(-0.17, 0.95), (0.17, 0.95), (0.17, 0.15), (0.5, 0.15), (0, -0.5), (-0.5, 0.15), (-0.17, 0.15)], 0.34, (0, 0.1, 0), 'yellow', 'shiny', bevel=0.06, segs=2)


# ---------------------------------------------------------------- trims for the platforms the game builds
def grass_lip(m):
    """1 long, along x, its top at 0 and its face towards +z: turf hanging over an edge in soft tongues."""
    pts = [(-0.5, 0), (0.5, 0), (0.5, -0.3), (0.42, -0.42), (0.3, -0.46), (0.2, -0.36), (0.1, -0.34), (0.0, -0.5), (-0.12, -0.58), (-0.24, -0.5), (-0.32, -0.36), (-0.42, -0.3), (-0.5, -0.3)]
    m.prism(pts, 0.1, (0, 0, 0), 'white', 'accent', bevel=0.0)


def screw(m):
    m.sphere(0.13, (0, 0, 0), 'silver', 'shiny', seg=10, scale=(1, 0.4, 1))
    m.box(0.17, 0.02, 0.04, (0, 0.05, 0), 'navy', bevel=0.0)


def tooth_trim(m):
    """1 long, along x, facing +z: a strip of rounded cog teeth, hung from 0, for a platform that moves."""
    m.box(1.0, 0.16, 0.06, (0, -0.08, 0.03), 'orange', bevel=0.0)
    for x in (-0.375, -0.125, 0.125, 0.375):
        m.prism([(-0.085, 0.02), (0.085, 0.02), (0.07, -0.13), (0.03, -0.17), (-0.03, -0.17), (-0.07, -0.13)], 0.07, (x, -0.13, 0.04), 'orange', bevel=0.0)


def underside(m):
    """1 in radius, 1 deep, hanging from 0: a lump of earth with roots of rock. The game sizes it."""
    m.lathe([(0, -1.0), (0.12, -0.98), (0.32, -0.8), (0.4, -0.62), (0.66, -0.42), (0.74, -0.24), (0.95, -0.06), (0.95, 0), (0, 0)], (0, 0, 0), 'white', 'accent', seg=14, sharp=40.0)
    for a, y, r, k in ((0.4, -0.3, 0.72, 0.16), (2.3, -0.5, 0.5, 0.14), (4.0, -0.25, 0.78, 0.13), (5.3, -0.62, 0.38, 0.12)):
        m.sphere(k, (math.sin(a) * r, y, math.cos(a) * r), 'stone', 'matte', seg=7, scale=(1.2, 0.8, 1))


if __name__ == '__main__':
    tb.run_many({
        'bolt_workshop': workshop, 'gate_posts': gate_posts, 'gate_doors': gate_doors, 'gate_barrier': gate_barrier, 'level_pad': level_pad, 'gear_door': gear_door,
        'gadget_bench': gadget_bench, 'paint_hat_stall': paint_stall, 'botbook_stand': book_stand, 'hub_bonk_button': practice_button, 'gold_arrow': gold_arrow,
        'grass_lip': grass_lip, 'screw': screw, 'tooth_trim': tooth_trim, 'underside': underside,
    }, budget={
        'bolt_workshop': 9000, 'gate_posts': 2500, 'gate_doors': 1000, 'gate_barrier': 700, 'level_pad': 1600, 'gear_door': 2700,
        'gadget_bench': 4000, 'paint_hat_stall': 4000, 'botbook_stand': 900, 'hub_bonk_button': 1700, 'gold_arrow': 200,
        'grass_lip': 80, 'screw': 100, 'tooth_trim': 110, 'underside': 400,
    }, air=('gold_arrow', 'grass_lip', 'screw', 'tooth_trim', 'underside'))

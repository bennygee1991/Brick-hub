"""T-05 to T-08 The Times Tables workshop's eight machines, for workshop_machines.py and workshop_machines_work.py.

Chunky toys from one family: a slate base with big round bolts, a glossy body in the machine's own
colours (MACHINES in src/homework/workshop/machines.ts), and one obvious moving part each."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402
import toybrick as tb  # noqa: E402
from mathutils import Vector  # noqa: E402

FLAT = (math.pi / 2, 0, 0)      # a disc facing the front
LEAN = 0.55
W, H, PX = 1.5, 1.6, 320       # the frame in units, and its width in pixels


# ---------------------------------------------------------------- shared parts

def bolt(m, x, y, z, r=0.035, col='silver'):
    m.sphere(r, (x, y, z), col, mat='tin', seg=14, scale=(1, 1, 0.55))


def button(m, x, y, z, col, r=0.05):
    m.cyl(r * 1.35, r * 1.35, 0.03, (x, y, z), 'cream', rot=FLAT, seg=24, bevel=0.01)
    m.sphere(r, (x, y, z + 0.02), col, seg=20, scale=(1, 1, 0.7))


def soft(m, w, h, d, at, col, r=0.1, **o):
    """A box with properly round corners, seen from the front."""
    r = min(r, w / 2 - 0.001, h / 2 - 0.001)
    pts = [(sx * (w / 2 - r) + r * math.cos(a0 + math.pi / 2 * k / 6), sy * (h / 2 - r) + r * math.sin(a0 + math.pi / 2 * k / 6))
           for sx, sy, a0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 1.5 * math.pi)) for k in range(7)]
    m.prism(pts, d, at, col, bevel=min(0.045, h / 4), segs=3, **o)


def cog(m, r, at, col, t=0.0):
    """A chunky round-toothed cog facing the front, with a cream hub."""
    pts = []
    for k in range(9 * 6):
        a = math.tau * k / (9 * 6)
        pts.append(tuple(r * (0.88 + 0.13 * math.tanh(2.2 * math.sin(9 * a))) * f for f in (math.cos(a + t), math.sin(a + t))))
    m.prism(pts, 0.07, at, col, bevel=0.018)
    m.cyl(r * 0.36, r * 0.36, 0.02, (at[0], at[1], at[2] + 0.04), 'cream', rot=FLAT, seg=20, bevel=0.008)


def base(m, w=1.08, d=0.6):
    soft(m, w, 0.13, d, (0, 0.065, 0), 'slate', r=0.06)
    for i in range(5):
        bolt(m, (i - 2) * (w - 0.2) / 4, 0.065, d / 2 + 0.004)


def shell(m, w, h, d, y, col, trim, z=0.0):
    """A machine's body: a big soft box with a trim band round its foot."""
    soft(m, w, h, d, (0, y + h / 2, z), col, r=0.13)
    m.box(w + 0.05, 0.08, d + 0.05, (0, y + 0.05, z), trim, bevel=0.03)


def ball(m, x, y, z, col, r=0.07):
    m.sphere(r, (x, y, z), col, mat='shiny', seg=20)


def tube(m, pts, r, col, mat='shiny', seg=14):
    """A smooth round pipe through some points, with round ends."""
    pts = [Vector(p) for p in pts]
    verts, faces, side = [], [], None
    for i, p in enumerate(pts):
        way = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if side is None:
            side = way.cross(Vector((0, 0, 1)) if abs(way.z) < 0.9 else Vector((1, 0, 0)))
        side = (side - way * side.dot(way)).normalized()
        up = way.cross(side)
        verts += [tuple(p + (side * math.cos(math.tau * k / seg) + up * math.sin(math.tau * k / seg)) * r) for k in range(seg)]
        if i:
            o = (i - 1) * seg
            faces += [(o + k, o + (k + 1) % seg, o + seg + (k + 1) % seg, o + seg + k) for k in range(seg)]
    m.solid(verts, faces, col=col, mat=mat)
    for p in (pts[0], pts[-1]):
        m.sphere(r, tuple(p), col, mat=mat, seg=seg)


# ---------------------------------------------------------------- the machines

def packer(m):
    base(m)
    shell(m, 0.78, 0.5, 0.42, 0.13, 'orange', 'wood', z=-0.08)
    # A hopper full of cogs
    m.lathe([(0.17, 0.62), (0.2, 0.66), (0.37, 0.92), (0.4, 0.94), (0.4, 0.98), (0.35, 0.98), (0.3, 0.9), (0, 0.9)], (0, 0, -0.08), 'wood', seg=32)
    for x, y, z, r, c, t in ((-0.17, 1.02, -0.02, 0.13, 'teal', 0.4), (0.13, 1.04, 0.0, 0.14, 'pink', -0.3), (-0.01, 1.09, -0.16, 0.14, 'yellow', 0.1)):
        cog(m, r, (x, y, z), c, t)
    button(m, 0.285, 0.53, 0.135, 'red', 0.036)
    button(m, 0.285, 0.41, 0.135, 'green', 0.036)
    # The doorway the cogs drop from, and its flap
    m.box(0.36, 0.2, 0.04, (0, 0.5, 0.13), 'ink', bevel=0.02)
    with m.node('flap', (0, 0.6, 0.16)):
        m.box(0.38, 0.2, 0.04, (0, 0.5, 0.165), 'yellow', bevel=0.02)
        m.cyl(0.025, 0.025, 0.42, (0, 0.6, 0.16), 'silver', mat='tin', rot=(0, 0, math.pi / 2), seg=14)
    with m.node('drop', (0, 0.42, 0.3)):
        cog(m, 0.095, (0, 0.42, 0.3), 'teal')
    # The crate it fills
    m.box(0.46, 0.05, 0.3, (0, 0.155, 0.3), 'oak', mat='plank', bevel=0.015)
    for z in (0.16, 0.44):
        for y in (0.2, 0.3):
            m.box(0.5, 0.085, 0.035, (0, y, z), 'oak', mat='plank', bevel=0.014)
    for s in (-1, 1):
        for y in (0.2, 0.3):
            m.box(0.035, 0.085, 0.3, (s * 0.235, y, 0.3), 'oak', mat='plank', bevel=0.014)
        m.box(0.06, 0.22, 0.04, (s * 0.215, 0.25, 0.462), 'wood', mat='plank', bevel=0.014)
    for x, c in ((-0.12, 'pink'), (0.12, 'yellow')):
        cog(m, 0.105, (x, 0.35, 0.28), c, x * 3)


def packer_work(m, i, n):
    swing = (0, 0.9, 1.15, 0.45)[i]
    sr.turn(m, 'flap', (-swing, 0, 0))
    sr.show(m, 'drop', i in (1, 2))
    sr.move(m, 'drop', (0, (0, 0.08, -0.04, 0)[i], 0.02))


def press(m):
    base(m)
    # Two posts and a big top
    for s in (-1, 1):
        m.cyl(0.055, 0.055, 0.72, (s * 0.41, 0.5, -0.1), 'silver', mat='tin', seg=20)
        m.cyl(0.09, 0.09, 0.08, (s * 0.41, 0.16, -0.1), 'navy', seg=20, bevel=0.02)
    soft(m, 1.02, 0.28, 0.42, (0, 0.95, -0.08), 'blue', r=0.13)
    m.box(1.06, 0.06, 0.46, (0, 0.83, -0.08), 'navy', bevel=0.025)
    button(m, 0.24, 0.95, 0.135, 'yellow', 0.042)
    button(m, 0.38, 0.95, 0.135, 'green', 0.042)
    m.box(0.46, 0.09, 0.03, (-0.2, 0.95, 0.13), 'sky', bevel=0.013)
    # The lever on the side of the top
    m.cyl(0.03, 0.03, 0.18, (0.0, 1.14, -0.08), 'silver', mat='tin', seg=16)
    m.sphere(0.075, (0.0, 1.25, -0.08), 'red', seg=22)
    # The tray it stamps leans towards us, so its neat rows can be counted. The stamp leans the same way.
    c, n = math.cos(LEAN), math.sin(LEAN)

    def on(x, up, along, y0):
        """A place on a leaning board: `up` off its face, `along` it towards us."""
        return (x, y0 + up * c - along * n, 0.02 + up * n + along * c)
    m.box(0.6, 0.12, 0.2, (0, 0.18, -0.04), 'wood', mat='plank', bevel=0.025)
    m.box(0.74, 0.06, 0.46, on(0, 0, 0, 0.27), 'oak', mat='plank', bevel=0.025, rot=(LEAN, 0, 0))
    for r in range(3):
        for k in range(4):
            m.cyl(0.05, 0.05, 0.05, on(-0.255 + k * 0.17, 0.045, -0.145 + r * 0.145, 0.27), ('yellow', 'orange', 'pink')[r], seg=18, bevel=0.012, rot=(LEAN, 0, 0))
    with m.node('stamp', (0, 0.6, 0)):
        m.cyl(0.055, 0.055, 0.44, (0, 0.84, -0.02), 'silver', mat='tin', seg=20)
        m.box(0.62, 0.1, 0.34, on(0, 0.05, 0, 0.64), 'sky', bevel=0.04, rot=(LEAN, 0, 0))
        m.box(0.66, 0.04, 0.38, on(0, 0, 0, 0.64), 'navy', bevel=0.016, rot=(LEAN, 0, 0))


def press_work(m, i, n):
    sr.move(m, 'stamp', (0, (0.04, -0.12, -0.23, -0.08)[i], 0))
    if i == 2:
        sr.scale(m, 'all', (1.03, 0.97, 1))


def doubler(m):
    base(m, w=1.16)
    shell(m, 0.62, 0.62, 0.44, 0.13, 'green', 'leaf', z=-0.06)
    # A round mirror window: the same picture on both sides
    m.torus(0.19, 0.035, (0, 0.5, 0.17), 'cream', seg=40)
    m.cyl(0.19, 0.19, 0.03, (0, 0.5, 0.165), 'glass', mat='shiny', rot=FLAT, seg=40)
    m.box(0.022, 0.36, 0.03, (0, 0.5, 0.185), 'cream', bevel=0.008)
    for s in (-1, 1):
        m.star(0.065, 0.035, (s * 0.09, 0.5, 0.19), detail=8)
    # A handle to carry it by
    tube(m, [(0.17 * math.cos(math.pi * k / 16), 0.77 + 0.13 * math.sin(math.pi * k / 16), -0.06) for k in range(17)], 0.032, 'yellow')
    # In on the left, out on the right
    for s in (-1, 1):
        m.cyl(0.13, 0.17, 0.16, (s * 0.36, 0.42, -0.02), 'leaf', rot=(0, 0, s * math.pi / 2), seg=28, bevel=0.02)
        m.box(0.3, 0.05, 0.34, (s * 0.46, 0.19, 0.06), 'cream', bevel=0.02)
    for k in range(3):
        ball(m, -0.54 + (k % 2) * 0.13, 0.27 + (0.1 if k == 2 else 0), 0.12 - (0.05 if k == 2 else 0), 'pink')
    for k in range(6):
        row = 0 if k < 3 else 1 if k < 5 else 2
        x = (0.36 + k * 0.13) if row == 0 else (0.425 + (k - 3) * 0.13) if row == 1 else 0.49
        ball(m, x, 0.27 + row * 0.11, 0.14 - row * 0.02, 'pink')
    with m.node('roll', (-0.47, 0.43, 0.1)):
        ball(m, -0.47, 0.43, 0.1, 'pink')


def doubler_work(m, i, n):
    sr.show(m, 'roll', i in (1, 2))
    sr.move(m, 'roll', ((0, 0, 0), (0, 0.06, 0), (0.12, 0.0, 0), (0, 0, 0))[i])
    s = (1, 0.98, 1.03, 1.05)[i]
    sr.scale(m, 'all', (2 - s, s, 1))


def splitter(m):
    base(m, w=1.16)
    shell(m, 0.5, 0.34, 0.36, 0.55, 'pink', 'plum', z=-0.14)
    for s in (-1, 1):
        m.box(0.09, 0.5, 0.12, (s * 0.2, 0.36, -0.2), 'plum', bevel=0.03)
    m.lathe([(0.08, 0.86), (0.1, 0.9), (0.24, 1.06), (0.26, 1.07), (0.26, 1.11), (0.22, 1.11), (0.17, 1.03), (0, 1.03)], (0, 0, -0.14), 'plum', seg=32)
    for x, z, c in ((-0.09, -0.08, 'yellow'), (0.09, -0.08, 'yellow'), (0.0, -0.22, 'yellow'), (0.0, -0.02, 'yellow')):
        ball(m, x, 1.1, z, c)
    button(m, 0.04, 0.75, 0.045, 'teal', 0.034)
    button(m, 0.15, 0.75, 0.045, 'green', 0.034)
    # Four chutes fanning out to four little plates
    for k in range(4):
        x = -0.45 + k * 0.3
        x0 = (k - 1.5) * 0.1
        ln = math.hypot(x - x0, 0.34)
        m.box(0.12, ln, 0.05, ((x + x0) / 2, 0.42, -0.02), 'lilac', bevel=0.022, rot=(0.0, 0, math.atan2(x - x0, 0.34)))
        m.lathe([(0, 0.145), (0.07, 0.145), (0.13, 0.17), (0.14, 0.185), (0.12, 0.185), (0.07, 0.165), (0, 0.165)], (x, 0, 0.13), 'cream', seg=28)
        ball(m, x, 0.225, 0.13, 'yellow', 0.062)
    with m.node('fan', (0, 0.58, 0.09)):
        m.prism([(-0.055, 0.03), (0.055, 0.03), (0.075, -0.13), (0, -0.21), (-0.075, -0.13)], 0.05, (0, 0.58, 0.09), 'plum', bevel=0.018)
        m.sphere(0.055, (0, 0.58, 0.12), 'yellow', seg=20, scale=(1, 1, 0.6))


def splitter_work(m, i, n):
    sr.turn(m, 'fan', (0, 0, (-0.85, -0.3, 0.3, 0.85)[i]))


def dial(m):
    base(m)
    soft(m, 0.66, 0.32, 0.42, (0, 0.27, -0.08), 'plum', r=0.11)
    button(m, 0.08, 0.27, 0.135, 'yellow', 0.042)
    button(m, 0.21, 0.27, 0.135, 'green', 0.042)
    # One big round dial, with a curly question shape in the middle
    m.cyl(0.46, 0.46, 0.24, (0, 0.76, -0.08), 'purple', rot=FLAT, seg=56, bevel=0.06)
    m.torus(0.39, 0.035, (0, 0.76, 0.045), 'lilac', seg=56)
    m.cyl(0.36, 0.36, 0.03, (0, 0.76, 0.045), 'cream', rot=FLAT, seg=56, bevel=0.01)
    for k in range(12):
        a = math.tau * k / 12
        m.sphere(0.022, (0.31 * math.sin(a), 0.76 + 0.31 * math.cos(a), 0.06), ('pink', 'orange', 'green', 'blue')[k % 4], seg=12)
    q = [(0.085 * math.cos(a), 0.83 + 0.085 * math.sin(a), 0.075) for a in [math.pi - math.radians(d) for d in range(10, 251, 20)]] + [(0.0, 0.7, 0.075)]
    tube(m, q, 0.028, 'purple')
    m.sphere(0.036, (0, 0.625, 0.075), 'purple', seg=16)
    with m.node('pointer', (0, 0.76, 0.06)):
        m.prism([(-0.05, 0.0), (0.05, 0.0), (0, 0.13)], 0.06, (0, 1.17, 0.08), 'orange', bevel=0.018)
        m.box(0.045, 0.09, 0.05, (0, 1.15, 0.08), 'orange', bevel=0.015)


def dial_work(m, i, n):
    sr.turn(m, 'pointer', (0, 0, -(0.35, 1.0, 1.35, 1.0)[i]))


def orders(m):
    base(m)
    shell(m, 0.92, 0.42, 0.42, 0.13, 'red', 'cream', z=-0.08)
    button(m, 0.2, 0.36, 0.135, 'yellow', 0.042)
    button(m, 0.34, 0.36, 0.135, 'green', 0.042)
    m.box(0.36, 0.09, 0.05, (-0.18, 0.38, 0.13), 'ink', bevel=0.02)          # where finished orders come out
    m.box(0.3, 0.02, 0.14, (-0.18, 0.355, 0.2), 'cream', mat='card', bevel=0.006)
    # The rail, with three picture cards on clips
    for s in (-1, 1):
        m.cyl(0.03, 0.03, 0.5, (s * 0.43, 0.76, -0.08), 'silver', mat='tin', seg=16)
    m.cyl(0.03, 0.03, 0.98, (0, 0.98, -0.08), 'silver', mat='tin', rot=(0, 0, math.pi / 2), seg=16)
    for k, c in enumerate(('teal', 'orange', 'purple')):
        x = (k - 1) * 0.28
        m.box(0.23, 0.3, 0.025, (x, 0.78, -0.03), 'paper', mat='card', bevel=0.012, rot=(0, 0, (k - 1) * -0.05))
        m.box(0.08, 0.07, 0.07, (x, 0.95, -0.03), 'yellow', bevel=0.02)
        for j in range(4):
            m.cyl(0.034, 0.034, 0.02, (x - 0.045 + (j % 2) * 0.09, 0.8 - (j // 2) * 0.1, -0.01), c, rot=FLAT, seg=16, bevel=0.006)
    m.cyl(0.05, 0.05, 0.05, (0, 1.03, -0.08), 'cream', seg=20, bevel=0.012)
    with m.node('bell', (0, 1.05, -0.08)):
        m.lathe([(0, 1.05), (0.17, 1.05), (0.18, 1.075), (0.155, 1.1), (0.13, 1.18), (0.07, 1.23), (0, 1.24)], (0, 0, -0.08), 'yellow', mat='shiny', seg=36)
        m.sphere(0.035, (0, 1.26, -0.08), 'orange', seg=16)


def orders_work(m, i, n):
    sr.turn(m, 'bell', (0, 0, (0.3, -0.3, 0.2, -0.1)[i]))


SOCK = [(-0.055, 0.0), (0.055, 0.0), (0.055, -0.15), (0.13, -0.2), (0.15, -0.25), (0.12, -0.285), (0.02, -0.285), (-0.04, -0.25), (-0.055, -0.2)]


def socks(m):
    base(m, w=1.16)
    soft(m, 0.74, 0.34, 0.42, (0, 0.29, -0.08), 'teal', r=0.11)
    m.box(0.78, 0.07, 0.46, (0, 0.17, -0.08), 'mint', bevel=0.028)
    # A basket slot with odd socks peeping out
    m.torus(0.1, 0.028, (-0.17, 0.3, 0.13), 'mint', seg=32)
    m.cyl(0.1, 0.1, 0.03, (-0.17, 0.3, 0.12), 'ink', rot=FLAT, seg=32)
    m.sphere(0.062, (-0.19, 0.285, 0.15), 'orange', seg=18, scale=(1.2, 0.8, 0.6))
    m.sphere(0.05, (-0.13, 0.315, 0.145), 'lilac', seg=18, scale=(1, 0.8, 0.6))
    button(m, 0.03, 0.3, 0.135, 'yellow', 0.042)
    button(m, 0.17, 0.3, 0.135, 'pink', 0.042)
    # Two posts and the washing line
    for s in (-1, 1):
        m.cyl(0.04, 0.04, 0.92, (s * 0.5, 0.58, -0.08), 'oak', seg=18)
        m.sphere(0.06, (s * 0.5, 1.06, -0.08), 'mint', seg=20)
    pts = [(-0.5 + k * 0.125, 0.98 - 0.05 * math.sin(math.pi * k / 8), -0.08) for k in range(9)]
    tube(m, pts, 0.012, 'cream')
    with m.node('wash', (0, 0.94, -0.08)):
        for x, c, t in ((-0.32, 'pink', 'cream'), (-0.11, 'pink', 'cream'), (0.13, 'yellow', 'blue'), (0.33, 'yellow', 'blue')):
            y = 0.98 - 0.05 * math.sin(math.pi * (x + 0.5))
            m.prism(SOCK, 0.07, (x - 0.03, y, -0.06), c, bevel=0.024)
            m.box(0.125, 0.045, 0.085, (x - 0.03, y - 0.03, -0.06), t, bevel=0.015)
            m.box(0.035, 0.09, 0.05, (x - 0.03, y + 0.015, -0.03), 'oak', bevel=0.01)
    with m.node('crank', (0.43, 0.36, 0.05)):
        m.cyl(0.05, 0.05, 0.07, (0.43, 0.36, 0.05), 'silver', mat='tin', rot=FLAT, seg=20, bevel=0.012)
        m.box(0.045, 0.14, 0.035, (0.43, 0.41, 0.09), 'silver', mat='tin', bevel=0.014)
        m.cyl(0.036, 0.036, 0.09, (0.43, 0.465, 0.13), 'red', rot=FLAT, seg=18, bevel=0.012)


def socks_work(m, i, n):
    sr.turn(m, 'crank', (0, 0, -math.tau * i / n))
    sr.move(m, 'wash', ((0, 0.012, 0), (0.02, 0, 0), (0, 0.012, 0), (-0.02, 0, 0))[i])


def family(m):
    base(m)
    # A round basin with a pillar in the middle
    m.lathe([(0.3, 0.13), (0.34, 0.16), (0.5, 0.3), (0.53, 0.36), (0.51, 0.4), (0.46, 0.4), (0.43, 0.35), (0, 0.35)], col='sky', seg=48)
    m.torus(0.49, 0.032, (0, 0.4, 0), 'white', seg=48, rot=FLAT)
    m.cyl(0.45, 0.45, 0.03, (0, 0.365, 0), 'blue', mat='shiny', seg=48)
    m.lathe([(0.13, 0.36), (0.09, 0.42), (0.08, 0.72), (0.12, 0.78), (0.2, 0.8), (0.21, 0.84), (0.17, 0.87), (0.08, 0.88), (0.06, 0.98), (0, 0.98)], col='white', seg=36)
    m.sphere(0.085, (0, 1.03, 0), 'yellow', mat='shiny', seg=24)
    # Four coloured spouts: two facts that multiply, two that divide
    with m.node('water', (0, 0.38, 0)):
        for sx, reach, z in ((-1, 0.36, 0.0), (1, 0.36, 0.0), (-1, 0.17, 0.2), (1, 0.17, 0.2)):
            p = [(sx * (0.15 + reach * t * 0.72), 0.86 + 0.42 * t - 0.95 * t * t, z * (0.6 + 0.4 * t)) for t in [k / 8 for k in range(9)]]
            tube(m, p, 0.036, 'sky')
            m.torus(0.06, 0.018, (p[-1][0], 0.385, p[-1][2]), 'white', seg=24, rot=FLAT)
    for sx, z, c in ((-1, 0.0, 'pink'), (1, 0.0, 'orange'), (-1, 0.12, 'purple'), (1, 0.12, 'green')):
        m.sphere(0.06, (sx * 0.15, 0.86, z), c, seg=20)


def family_work(m, i, n):
    s = (0.94, 1.0, 1.05, 1.0)[i]
    sr.scale(m, 'water', (1, s, 1))


# ---------------------------------------------------------------- asleep

def asleep(build):
    """The same machine in its own colours, sleepy and pale (55% cream), with three round puffs and a padlock."""
    def make(m):
        real = dict(tb.P)

        def mix(a, b, t):
            return '#' + ''.join('%02X' % round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t) for i in (1, 3, 5))
        try:
            tb.P.update({k: mix(v, real['cream'], 0.55) for k, v in real.items()})
            build(m)
        finally:
            tb.P.update(real)
        for x, y, r in ((0.36, 1.12, 0.05), (0.46, 1.22, 0.07), (0.57, 1.36, 0.09)):
            m.sphere(r, (x, y, 0.2), 'cream', seg=22)
        with m.node('lock', (0, 0.42, 0.6)):
            m.torus(0.1, 0.03, (0, 0.55, 0.6), 'steel', mat='tin', seg=32, arc=math.pi)
            for s in (-1, 1):
                m.cyl(0.03, 0.03, 0.08, (s * 0.1, 0.52, 0.6), 'steel', mat='tin', seg=16)
            soft(m, 0.32, 0.26, 0.12, (0, 0.38, 0.6), 'yellow', r=0.07)
            m.cyl(0.035, 0.035, 0.02, (0, 0.405, 0.66), 'ink', rot=FLAT, seg=20)
            m.box(0.03, 0.08, 0.02, (0, 0.355, 0.66), 'ink', bevel=0.008)
    return make


HIDDEN = {'packer': ['drop'], 'doubler': ['roll']}      # things that only show while it works
WORK = {'packer': packer_work, 'press': press_work, 'doubler': doubler_work, 'splitter': splitter_work,
        'dial': dial_work, 'orders': orders_work, 'socks': socks_work, 'family': family_work}


def pictures(name, build, take):
    """Build one machine, set up its camera and take its pictures."""
    b = sr.model(name, build)
    sr.setup_sprite_scene(PX, W, H, angle='front_high', origin=(0.5, 0.09))
    for part in HIDDEN.get(name, []):
        sr.show(b, part, False)
    take(b)


MACHINES = {name: globals()[name] for name in WORK}

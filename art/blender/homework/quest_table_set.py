"""Q-07 The Maths Quest table in the classroom: an oak table with the board-game box open on it, its lid leaning
behind with the painted map showing, a folded board, two chunky dice and Fidget's pawn. Made at the size it stands in.

    npm run models -- homework quest_table_set --render"""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, 'sprites'), os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402

TOP = 0.92      # as high as the other tables


def table(m):
    m.box(2.3, 0.14, 1.3, (0, TOP - 0.07, 0), 'oak', 'plank', bevel=0.04, grid=0.8)
    m.box(2.06, 0.12, 1.06, (0, TOP - 0.19, 0), 'purple', bevel=0.02, grid=1.2)
    for x in (-0.95, 0.95):
        for z in (-0.46, 0.46):
            m.box(0.17, TOP - 0.2, 0.17, (x, (TOP - 0.2) / 2, z), 'wood', bevel=0.03)


def tray(m):
    """The box, with an unfinished game in it: the sea, a path and three islands."""
    x, z, w, d, h = -0.42, 0.12, 1.24, 0.84, 0.17
    m.box(w - 0.06, 0.05, d - 0.06, (x, TOP + 0.03, z), 'sky', 'matte', bevel=0.0, grid=0.5)
    for s in (-1, 1):
        m.box(w, h, 0.07, (x, TOP + h / 2, z + s * (d - 0.07) / 2), 'purple', bevel=0.015, grid=2.0)
        m.box(0.07, h, d - 0.14, (x + s * (w - 0.07) / 2, TOP + h / 2, z), 'purple', bevel=0.015, grid=2.0)
        m.box(w + 0.04, 0.045, 0.1, (x, TOP + h + 0.015, z + s * (d - 0.07) / 2), 'oak', bevel=0.014, grid=2.0)
        m.box(0.1, 0.045, d - 0.16, (x + s * (w - 0.07) / 2, TOP + h + 0.015, z), 'oak', bevel=0.014, grid=2.0)
    for dx, dz, c in ((-0.34, 0.14, 'green'), (0.02, -0.16, 'sand'), (0.36, 0.1, 'lilac')):
        m.cyl(0.15, 0.16, 0.05, (x + dx, TOP + 0.075, z + dz), c, 'matte', seg=9, bevel=0.0)
    for dx, dz, r, c in ((-0.38, 0.12, 0.075, 'leaf'), (-0.29, 0.17, 0.06, 'green')):
        m.cone(r, 0.17, (x + dx, TOP + 0.18, z + dz), c, 'matte', seg=8)
    m.cone(0.09, 0.17, (x + 0.02, TOP + 0.18, z - 0.17), 'slate', 'matte', seg=6)
    m.box(0.1, 0.12, 0.1, (x + 0.34, TOP + 0.16, z + 0.1), 'cream', 'matte', bevel=0.015, grid=2.0)
    m.cone(0.09, 0.09, (x + 0.34, TOP + 0.265, z + 0.1), 'red', 'matte', seg=4, rot=(0, math.pi / 4, 0), smooth=False)
    spots = ((-0.17, 0.05), (-0.1, -0.05), (0.18, -0.1), (0.24, -0.01))
    for dx, dz in spots:
        m.cyl(0.03, 0.03, 0.02, (x + dx, TOP + 0.06, z + dz), 'cream', 'matte', seg=6, bevel=0.0)


def lid(m):
    """Leaning behind the box: a purple tray on its side with the map painted in it."""
    lean = -0.24
    c, s = math.cos(lean), math.sin(lean)
    x, y, z = -0.42, TOP + 0.46, -0.48

    def at(u, v, out=0.0):
        return (x + u, y + v * c - out * s, z + v * s + out * c)
    rot = (lean, 0, 0)
    m.box(1.34, 0.92, 0.05, at(0, 0, -0.03), 'purple', bevel=0.012, rot=rot, grid=0.7)
    m.box(1.22, 0.8, 0.02, at(0, 0, 0.0), 'sky', 'matte', bevel=0.0, rot=rot, grid=0.5)
    for v in (-0.43, 0.43):
        m.box(1.36, 0.08, 0.13, at(0, v, 0.03), 'oak', bevel=0.018, rot=rot, grid=2.0)
    for u in (-0.65, 0.65):
        m.box(0.08, 0.8, 0.13, at(u, 0, 0.03), 'oak', bevel=0.018, rot=rot, grid=2.0)
    # Islands in a zigzag, with dots between
    spots = ((-0.46, -0.16, 'grass'), (-0.27, 0.16, 'peach'), (-0.07, -0.14, 'leaf'), (0.14, 0.17, 'mint'), (0.32, -0.12, 'stone'), (0.48, 0.17, 'butter'))
    flat = (math.pi / 2 + lean, 0, 0)
    for u, v, col in spots:
        m.cyl(0.095, 0.095, 0.025, at(u, v, 0.015), col, 'matte', seg=8, rot=flat, bevel=0.0)
        m.cone(0.05, 0.08, at(u, v + 0.03, 0.045), 'red' if col in ('peach', 'butter') else 'green', 'matte', seg=6, rot=rot)
    for (u0, v0, _), (u1, v1, _) in zip(spots, spots[1:]):
        for t in (0.38, 0.62):
            m.cyl(0.018, 0.018, 0.012, at(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, 0.014), 'cream', 'matte', seg=5, rot=flat, bevel=0.0)


def folded(m):
    """A board, folded shut, leaning on nothing: flat on the table with its hinge showing."""
    x, z = 0.72, -0.3
    for k in (0, 1):
        m.box(0.62, 0.05, 0.46, (x, TOP + 0.026 + k * 0.055, z), ('oak', 'wood')[k], 'plank', bevel=0.014, rot=(0, -0.14, 0))
    m.box(0.52, 0.012, 0.36, (x, TOP + 0.111, z), 'teal', 'matte', bevel=0.004, rot=(0, -0.14, 0))
    m.star(0.12, 0.03, (x, TOP + 0.13, z), 'yellow', 'orange', 'toy', rot=(-math.pi / 2, 0, 0.1), detail=1)


def die(m, x, z, turn, faces):
    s, h = 0.2, 0.1
    m.box(s, s, s, (x, TOP + h, z), 'cream', 'toy', bevel=0.035, rot=(0, turn, 0))
    c, n = math.cos(turn), math.sin(turn)
    pips = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)]}
    for side, k in zip(('top', 'front', 'right'), faces):
        for a, b in pips[k]:
            a, b = a * 0.052, b * 0.052
            p = {'top': (a, h + 0.002, -b), 'front': (a, b, h + 0.002), 'right': (h + 0.002, b, -a)}[side]
            rot = {'top': (0, turn, 0), 'front': (math.pi / 2, 0, -turn), 'right': (0, turn, math.pi / 2)}[side]
            m.cyl(0.021, 0.021, 0.008, (x + p[0] * c + p[2] * n, TOP + h + p[1], z - p[0] * n + p[2] * c), 'ink', 'matte', seg=6, rot=rot, bevel=0.0)


def pawn(m):
    x, z, k = 0.64, 0.22, 0.42
    y = TOP
    m.lathe([(r * k, h * k) for r, h in ((0, 0), (0.34, 0), (0.34, 0.09), (0.24, 0.17), (0.14, 0.38), (0.17, 0.54), (0, 0.56))], (x, y, z), 'oak', 'toy', seg=12, sharp=50)
    m.sphere(0.29 * k, (x, y + 0.8 * k, z), 'oak', 'toy', seg=10)
    for s in (-1, 1):
        m.cone(0.12 * k, 0.28 * k, (x + 0.17 * s * k, y + 1.12 * k, z), 'orange', 'toy', seg=6, rot=(0, 0, -0.25 * s))
        m.sphere(0.045 * k, (x + 0.11 * s * k, y + 0.84 * k, z + 0.265 * k), 'ink', 'shiny', seg=6)
    m.sphere(0.12 * k, (x, y + 0.73 * k, z + 0.21 * k), 'cream', 'toy', seg=6, scale=(1.15, 0.8, 0.8))
    m.sphere(0.045 * k, (x, y + 0.77 * k, z + 0.31 * k), 'ink', 'shiny', seg=6)
    for t, (dx, dy, r) in enumerate(((0.36, 0.14, 0.1), (0.46, 0.3, 0.12), (0.44, 0.5, 0.08))):
        m.sphere(r * k, (x + dx * k, y + dy * k, z - 0.08 * k), 'cream' if t == 2 else 'orange', 'toy', seg=6)


def build(m):
    table(m), tray(m), lid(m), folded(m), pawn(m)
    die(m, 0.38, 0.46, 0.35, (5, 3, 1))
    die(m, 0.95, 0.44, -0.5, (2, 1, 3))


if __name__ == '__main__':
    tb.run_many({'quest_table_set': build}, budget=3000)

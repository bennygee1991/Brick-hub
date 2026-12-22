"""T-10 The conveyor that runs along the top of a Times Tables round (src/homework/skins/conveyor.ts).

    npm run sprites -- homework --only workshop_skin

Drawn for a strip 800 x 200, where one unit here is 64 of the strip's. The code slides the ridges along, so
the belt needs no frames of its own, and tips a part over to make it wonky."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _machines as w  # noqa: E402
from _bits import FLAT, cog_points  # noqa: E402

sr, soft, bolt = w.sr, w.soft, w.bolt
U = 1 / 64


def stamper(m):
    """The Fact Factory's own machine: a green press with a fat orange stamp."""
    w.base(m)
    for s in (-1, 1):
        soft(m, 0.2, 0.86, 0.4, (0.4 * s, 0.52, -0.06), 'green', r=0.07)
        bolt(m, 0.4 * s, 0.3, 0.15)
        bolt(m, 0.4 * s, 0.52, 0.15)
    soft(m, 1.04, 0.36, 0.46, (0, 1.02, -0.06), 'green', r=0.15)
    m.box(1.08, 0.06, 0.5, (0, 0.87, -0.06), 'leaf', bevel=0.025)
    # A dial, and two lights
    m.torus(0.105, 0.025, (-0.24, 1.03, 0.18), 'steel', 'tin', seg=36)
    m.cyl(0.1, 0.1, 0.03, (-0.24, 1.03, 0.175), 'cream', rot=FLAT, seg=32, bevel=0.008)
    m.box(0.025, 0.085, 0.02, (-0.215, 1.06, 0.2), 'red', bevel=0.006, rot=(0, 0, -0.6))
    w.button(m, 0.12, 1.03, 0.175, 'yellow', 0.05)
    w.button(m, 0.3, 1.03, 0.175, 'red', 0.05)
    m.cyl(0.1, 0.12, 0.14, (0.3, 1.25, -0.08), 'slate', seg=28, bevel=0.025)      # its little chimney
    m.cyl(0.13, 0.13, 0.05, (0.3, 1.33, -0.08), 'orange', seg=28, bevel=0.018)
    soft(m, 0.56, 0.1, 0.4, (0, 0.18, 0), 'steel', r=0.04)
    with m.node('stamp', (0, 0.6, 0)):
        m.cyl(0.07, 0.07, 0.5, (0, 0.82, -0.02), 'silver', 'tin', seg=24)
        soft(m, 0.5, 0.17, 0.36, (0, 0.6, 0), 'orange', r=0.06)
        soft(m, 0.42, 0.06, 0.3, (0, 0.49, 0), 'navy', r=0.025)


def stamping(m, i, n):
    sr.move(m, 'stamp', (0, (0.02, -0.1, -0.2, -0.07)[i], 0))
    if i == 2:
        sr.scale(m, 'all', (1.05, 0.95, 1))


def board(m):
    m.box(20, 10, 0.2, (0, 0, -0.1), 'oak', bevel=0.02, grid=2)     # its rounded edges are well out of the picture
    verts, faces = [], []
    for i in range(25):
        for j in range(6):
            n, x, y = len(verts), (i - 12) * 0.5, (j - 2.3) * 0.5
            verts += [(x + 0.06 * math.cos(math.tau * k / 16), y + 0.06 * math.sin(math.tau * k / 16), 0.004) for k in range(16)]
            faces.append(tuple(range(n, n + 16)))
    m.strip(verts, faces, 'wood', 'matte')


def belt(m):
    long, high = 772 * U, 28 * U
    soft(m, long, high, 0.4, (0, 0, 0), 'slate', r=high / 2)
    for s in (-1, 1):
        m.box(long - 0.3, 0.05, 0.44, (0, s * high * 0.46, 0), 'steel', 'tin', bevel=0.02, grid=1)
        m.cyl(0.11, 0.11, 0.05, (s * (long / 2 - 0.22), 0, 0.22), 'yellow', rot=FLAT, seg=28, bevel=0.015)
        bolt(m, s * (long / 2 - 0.22), 0, 0.25, r=0.04)


def ridge(m):
    m.box(0.075, 0.27, 0.05, (0, 0, 0), 'navy', bevel=0.02)


def crate(m):
    """Open at the front, so what is inside can be seen."""
    W, H, r = 214 * U, 104 * U, 0.15
    m.box(W - 0.1, H - 0.1, 0.05, (0, 0, -0.2), 'wood', 'plank', bevel=0.01, grid=0.5)
    m.box(W, r, 0.5, (0, -H / 2 + r / 2, 0), 'oak', 'plank', bevel=0.035, grid=0.6)
    m.box(W, r * 0.6, 0.5, (0, H / 2 - r * 0.3, 0), 'oak', 'plank', bevel=0.03, grid=0.6)
    for s in (-1, 1):
        m.box(r, H, 0.52, (s * (W / 2 - r / 2), 0, 0), 'oak', 'plank', bevel=0.035, grid=0.6)
        for t in (-1, 1):
            bolt(m, s * (W / 2 - r / 2), t * (H / 2 - 0.1), 0.265, r=0.04)


def lid(m):
    soft(m, 226 * U, 20 * U, 0.56, (0, 0, 0), 'oak', r=0.09)
    for s in (-1, 1):
        m.box(0.2, 21 * U, 0.58, (s * 1.25, 0, 0), 'steel', 'tin', bevel=0.025)
        bolt(m, s * 1.25, 0, 0.3, r=0.045)


def slot(col, rim):
    def build(m):
        m.cyl(0.3, 0.3, 0.03, (0, 0, 0), col, rot=FLAT, seg=40, bevel=0.008)
        m.torus(0.3, 0.03, (0, 0, 0.01), rim, seg=44)
    return build


def cog(col, hub):
    def build(m):
        m.prism(cog_points(0.3, 8, 0.15), 0.14, (0, 0, 0), col, 'shiny', bevel=0.03, segs=3)
        m.torus(0.115, 0.035, (0, 0, 0.075), hub, seg=30)
        m.cyl(0.09, 0.09, 0.03, (0, 0, 0.07), 'navy' if hub == 'cream' else hub, rot=FLAT, seg=24, bevel=0.008)
    return build


def nut(col, thread):
    """A fat bolt: a six-sided head and a round shank with its thread."""
    def build(m):
        soft(m, 0.5, 0.2, 0.3, (0, 0.17, 0), col, r=0.05)
        for x in (-0.12, 0.12):
            m.box(0.02, 0.17, 0.02, (x, 0.17, 0.15), thread, bevel=0.005)
        m.cyl(0.105, 0.095, 0.36, (0, -0.1, 0), col, 'tin', seg=28, bevel=0.03)
        for k in range(3):
            m.torus(0.105, 0.018, (0, -0.24 + k * 0.09, 0), thread, seg=28, rot=FLAT)
    return build


def wheel(tyre, hub, dot):
    def build(m):
        m.torus(0.21, 0.09, (0, 0, 0), tyre, 'matte', seg=44, rseg=16)
        m.cyl(0.16, 0.16, 0.1, (0, 0, 0.01), hub, rot=FLAT, seg=36, bevel=0.025)
        m.sphere(0.05, (0, 0, 0.07), dot, 'shiny', seg=20)
    return build


def puff(m):
    for x, y, r in ((-0.15, -0.03, 0.15), (0.02, 0.06, 0.19), (0.2, -0.04, 0.13)):
        m.sphere(r, (x, y, 0), 'cream', seg=26)


sr.group('workshop_skin', cropped=True)
m = sr.model('stamper', stamper)
sr.setup_sprite_scene(w.PX, w.W, w.H, angle='front_high', origin=(0.5, 0.09))
sr.render_actions(m, {'work': sr.pose(4, stamping, fps=10)})
m = sr.model('skin', board)
sr.setup_sprite_scene(1600, 12.5, 3.125, angle='front', origin=(0.5, 0.5), outline=False, samples=16)
sr.render_still(m, 'board')
for name, build, wide, high in (
        ('belt', belt, 12.4, 0.8), ('ridge', ridge, 0.3, 0.5), ('crate', crate, 3.6, 1.9), ('lid', lid, 3.8, 0.6),
        ('slot', slot('brick', 'wood'), 0.8, 0.8), ('slot_on', slot('butter', 'yellow'), 0.8, 0.8), ('puff', puff, 0.9, 0.6),
        ('cog_0', cog('orange', 'cream'), 0.8, 0.8), ('cog_1', cog('green', 'cream'), 0.8, 0.8), ('cog_2', cog('pink', 'cream'), 0.8, 0.8),
        ('cog_blank', cog('cream', 'sand'), 0.8, 0.8), ('bolt', nut('silver', 'slate'), 0.8, 0.8), ('bolt_blank', nut('cream', 'sand'), 0.8, 0.8),
        ('wheel', wheel('slate', 'yellow', 'red'), 0.8, 0.8), ('wheel_blank', wheel('cream', 'sand', 'cream'), 0.8, 0.8)):
    m = sr.model('skin', build)
    sr.setup_sprite_scene(None, wide, high, angle='front', origin=(0.5, 0.5), outline=name != 'ridge')
    sr.render_still(m, name)
sr.finish()

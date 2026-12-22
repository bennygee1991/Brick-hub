"""T-04 The workshop's wall and bench (behind the map). The shelves and gears are workshop_map_bits.py.

    npm run sprites -- homework --only workshop_map

The wall is one big picture, cut to fit any screen (workshop/mapArt.ts). A phone cuts the top and bottom off and
a tablet cuts the sides, always keeping the edge of the bench BENCH of the way down, so nothing that matters
is near an edge. The shelves are a picture of their own because the machines' places move with the
screen: painted into the wall they would not line up."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import sprite_render as sr  # noqa: E402
import toybrick as tb  # noqa: E402
from _bits import FLAT, tube  # noqa: E402
from _machines import bolt, soft  # noqa: E402

W, H = 16.0, 9.0
BENCH = 0.66              # how far down the picture the back edge of the bench is
PX = int(os.environ.get('MAP_PX', 2032))
HOLE = 0.42               # between the holes in the pegboard


def peg(m, x, y):
    m.cyl(0.05, 0.05, 0.3, (x, y, 0.15), 'silver', 'tin', seg=16, rot=FLAT, bevel=0.015)


def ring(cx, cy, r, z, a0, a1, n):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n), z) for i in range(n + 1)]


def spanner(m, x, y):
    """Round-ended, hanging from its ring."""
    peg(m, x, y)
    m.torus(0.17, 0.07, (x, y - 0.1, 0.2), 'steel', 'tin', seg=36, rseg=12)
    soft(m, 0.17, 0.95, 0.1, (x, y - 0.74, 0.2), 'steel', r=0.08)
    m.torus(0.2, 0.085, (x, y - 1.42, 0.2), 'steel', 'tin', seg=36, rseg=12, arc=math.radians(280), rot=(0, 0, math.radians(-50)))


def hammer(m, x, y):
    for s in (-1, 1):
        peg(m, x + 0.14 * s, y - 0.22)
    m.cyl(0.075, 0.095, 1.25, (x, y - 0.6, 0.2), 'yellow', seg=24, bevel=0.03)
    m.cyl(0.17, 0.17, 0.62, (x, y, 0.2), 'red', 'shiny', seg=28, rot=(0, 0, math.pi / 2), bevel=0.05)
    for s in (-1, 1):
        m.cyl(0.2, 0.2, 0.12, (x + 0.31 * s, y, 0.2), 'cream', seg=28, rot=(0, 0, math.pi / 2), bevel=0.04)


def ruler(m, x, y):
    """Marks, but no numbers."""
    soft(m, 0.34, 1.75, 0.06, (x, y - 0.75, 0.1), 'yellow', r=0.08)
    peg(m, x, y)
    for i in range(12):
        w = 0.17 if i % 4 == 0 else 0.1
        m.box(w, 0.025, 0.02, (x + 0.165 - w / 2, y - 0.2 - i * 0.12, 0.135), 'navy', bevel=0.004)


def band(m, x, y):
    """A coil of rubber band."""
    peg(m, x, y)
    for i, (r, c) in enumerate(((0.36, 'teal'), (0.33, 'teal'), (0.38, 'teal'))):
        m.torus(r, 0.045, (x + 0.02 * (i - 1), y - r + 0.03, 0.12 + 0.07 * i), c, seg=48, rseg=10)


def snail(m, x, y):
    """A tape measure like a snail: a round shell, and the tape for its foot. A tool, so no face."""
    peg(m, x, y + 0.33)
    m.cyl(0.36, 0.36, 0.2, (x, y, 0.2), 'orange', seg=44, rot=FLAT, bevel=0.06)
    n = 44
    tube(m, [(x + (0.05 + 0.23 * i / n) * math.cos(4.2 * math.pi * i / n), y + (0.05 + 0.23 * i / n) * math.sin(4.2 * math.pi * i / n), 0.31) for i in range(n + 1)], 0.03, 'butter')
    soft(m, 1.0, 0.11, 0.16, (x + 0.2, y - 0.37, 0.2), 'butter', r=0.05)
    for i in range(6):
        m.box(0.022, 0.06, 0.02, (x - 0.1 + i * 0.13, y - 0.345, 0.285), 'navy', bevel=0.004)
    m.cyl(0.07, 0.07, 0.18, (x + 0.7, y - 0.3, 0.2), 'steel', 'tin', seg=20, rot=FLAT, bevel=0.02)


def window(m, x, y, w=2.5, h=2.3):
    m.box(w, h, 0.05, (x, y, 0.06), 'glass', bevel=0.01)
    # A soft hill and a cloud outside
    lo = y - h / 2
    m.prism([(x - w / 2, lo), (x + w / 2, lo)] + [(x + w / 2 - w * i / 20, lo + 0.35 + 0.45 * math.sin(math.pi * (0.1 + 0.8 * i / 20))) for i in range(21)], 0.02, (0, 0, 0.09), 'grass', bevel=0.0)
    for dx, dy, r in ((-0.55, 0.45, 0.2), (-0.3, 0.52, 0.26), (-0.05, 0.45, 0.19)):
        m.sphere(r, (x + dx, y + dy, 0.1), 'white', seg=24, scale=(1, 0.8, 0.12))
    for s in (-1, 1):
        m.box(0.2, h + 0.36, 0.24, (x + s * (w / 2 + 0.08), y, 0.1), 'cream', bevel=0.05)
        m.box(w - 0.02, 0.2, 0.2, (x, y + s * (h / 2 + 0.08), 0.1), 'cream', bevel=0.05)
    m.box(0.1, h, 0.14, (x, y, 0.1), 'cream', bevel=0.03)
    m.box(w, 0.1, 0.14, (x, y, 0.1), 'cream', bevel=0.03)
    m.box(w + 0.7, 0.13, 0.5, (x, y - h / 2 - 0.2, 0.2), 'cream', bevel=0.05)


def lamp(m, x, y):
    z = 1.0
    m.cyl(0.025, 0.025, 4, (x, y + 2.3, z), 'navy', seg=10)
    m.lathe([(0.09, 0.42), (0.13, 0.36), (0.16, 0.22), (0.42, 0.06), (0.56, -0.14), (0.6, -0.2), (0.56, -0.2), (0.4, 0.0), (0.0, 0.12)], (x, y, z), 'green', 'shiny', seg=48)
    m.sphere(0.2, (x, y - 0.12, z), 'butter', 'glow', seg=24)


def wall(m):
    # The pegboard, in panels with a rail between them, with its round holes
    m.box(W + 2, 8.0, 0.2, (0, 3.6, -0.1), 'oak', bevel=0.02, grid=2)
    top, verts, faces = 6.6, [], []
    for i in range(int((W + 1) / HOLE)):
        for j in range(int(top / HOLE)):
            x, y = (i + 0.5) * HOLE - (W + 1) / 2, 0.55 + j * HOLE
            if not (-7.15 < x < -4.35 and 1.45 < y < 4.5):
                n = len(verts)
                verts += [(x + 0.055 * math.cos(math.tau * k / 16), y + 0.055 * math.sin(math.tau * k / 16), 0.004) for k in range(16)]
                faces.append(tuple(range(n, n + 16)))
    m.strip(verts, faces, 'wood', 'matte')     # all in one: hundreds of separate holes take minutes
    m.box(W + 2, 0.24, 0.16, (0, 0.12, 0.06), 'wood', bevel=0.04, grid=4)
    window(m, -5.75, 3.05)
    hammer(m, -2.75, 4.3)
    band(m, -1.75, 4.45)
    spanner(m, 3.5, 4.55)
    ruler(m, 4.45, 4.5)
    snail(m, 3.95, 5.45)
    lamp(m, 1.1, 4.35)
    # The bench: thick planks, the belt along it, then drawers in front
    for k in range(3):
        m.box(W + 2, 0.3, 0.98, (0, -0.15, 0.5 + k), 'oak', bevel=0.05, grid=3)
    m.box(W + 2, 0.12, 0.72, (0, 0.06, 1.5), 'slate', bevel=0.04, grid=3)
    for i in range(60):
        m.box(0.07, 0.04, 0.6, ((i - 29.5) * 0.3, 0.13, 1.5), 'navy', bevel=0.015)
    for s in (-1, 1):
        m.box(W + 2, 0.18, 0.1, (0, 0.09, 1.5 + 0.41 * s), 'steel', 'tin', bevel=0.04, grid=3)
    m.box(W + 2, 5, 0.3, (0, -2.8, 2.7), 'wood', bevel=0.03, grid=3)
    for i in range(6):
        x = (i - 2.5) * 2.75
        soft(m, 2.45, 1.25, 0.16, (x, -1.15, 2.88), 'oak', r=0.14)
        m.torus(0.17, 0.045, (x, -1.0, 2.98), 'steel', 'tin', seg=26, rseg=10, arc=math.pi, rot=(0, 0, math.pi))


def sunshine():
    """The window's shape in warm light on the wall, and the lamp's glow."""
    def add(kind, at, look, power, **o):
        d = bpy.data.lights.new('extra', kind)
        d.energy, d.color = power, tb.colour('#FFE2B0')
        for k, v in o.items():
            setattr(d, k, v)
        ob = bpy.data.objects.new('extra', d)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = tb.to_blender(at)
        ob.rotation_euler = (tb.to_blender(at) - tb.to_blender(look)).to_track_quat('Z', 'Y').to_euler()
    sun, mid = (-6.5, 6.5, 7.0), (-1.5, 1.95)
    add('SPOT', sun, (*mid, 0), 4200, spot_size=math.radians(48), spot_blend=0.0, shadow_soft_size=0.05)
    add('POINT', (1.1, 3.9, 1.6), (1.1, 0, 1), 90, shadow_soft_size=0.3)
    # A card with four holes in it, part of the way to the sun. The camera cannot see it
    us, vs = (-9, -1.25, -0.07, 0.07, 1.25, 9), (-9, -1.05, -0.07, 0.07, 1.05, 9)
    verts = []
    for v in vs:
        for u in us:
            on = (mid[0] + u + 0.35 * v, mid[1] + v, 0)
            verts.append(tb.to_blender(tuple(a + (b - a) * 0.6 for a, b in zip(on, sun))))
    faces = [(j * 6 + i, j * 6 + i + 1, j * 6 + i + 7, j * 6 + i + 6) for j in range(5) for i in range(5) if not (i in (1, 3) and j in (1, 3))]
    me = bpy.data.meshes.new('card')
    me.from_pydata(verts, [], faces)
    card = bpy.data.objects.new('card', me)
    bpy.context.scene.collection.objects.link(card)
    # It stops only this light: the sky and the big sun go past it
    card.visible_camera = card.visible_diffuse = card.visible_glossy = False
    big = next(o for o in bpy.data.objects if o.type == 'LIGHT' and o.data.type == 'SUN')
    past = bpy.data.collections.new('past')
    for o in bpy.data.objects:
        if o.type == 'MESH' and o is not card:
            past.objects.link(o)
    for lamp_ in [big, *(o for o in bpy.data.objects if o.type == 'LIGHT' and o.data.type == 'POINT')]:
        lamp_.light_linking.blocker_collection = past


if __name__ == '__main__':
    sr.group('workshop_map', light='daytime', cropped=True)
    m = sr.model('map', wall)
    sr.setup_sprite_scene(PX, W, H, angle='front_high', origin=(0.5, 1 - BENCH), outline=False, samples=32)
    sunshine()
    sr.render_still(m, 'wall')
    sr.finish()

"""
toybrick: the shared library every Brick Town model script uses.

A model script defines `build(m)` and calls `toybrick.run(build, 'name')`.
Inside build, `m` makes bevelled toy parts in GAME axes (x across, y up, z towards
the camera; the front of a building faces +z), so numbers can be copied from the
game's code. See art/blender/STYLE.md for the look, the palette and the budgets.

run() builds the model twice (lod0 close up, lod1 far away), bakes soft ambient
occlusion into the vertex colours of each, joins the parts into one mesh per node,
and exports a .glb. With --render it also renders preview pictures (three-quarter,
front and side). run_many({'name': build, ...}) makes several models from one script.

Works both as `blender -b -P script.py -- --out x.glb` and, without a Blender
install, as `python script.py -- --out x.glb` with the `bpy` module.
"""
import json
import math
import os
import random
import sys
import zlib

import bpy  # first: with the bpy module, bmesh only exists once bpy is loaded
import bmesh  # noqa: E402
from mathutils import Matrix, Quaternion, Vector

# ---------------------------------------------------------------- style constants

# The same names and values as src/core/palette.ts (tests/palette.test.ts checks)
P = {
    'cream': '#FFF8EC', 'ivory': '#FFF4DC', 'white': '#FFFFFF',
    'brick': '#D9774B', 'brick_dark': '#B5523B', 'terracotta': '#C2410C',
    'red': '#E5484D', 'pink': '#F2729B', 'orange': '#F5A524', 'yellow': '#FFD84D',
    'green': '#7BC74D', 'leaf': '#5DB143', 'grass': '#86CC63', 'teal': '#2EC4B6',
    'sky': '#7DD3FC', 'blue': '#3BA7E8', 'lilac': '#C9A7FF', 'purple': '#8B5CF6',
    'plum': '#5B3FA8', 'navy': '#2F3B52', 'ink': '#23324A', 'slate': '#66768D',
    'steel': '#94A3B8', 'silver': '#CBD5E1', 'stone': '#B9AE9A', 'sand': '#D9C9A8',
    'wood': '#A86B3C', 'oak': '#D9A066', 'glass': '#BFE6FF',
    'mint': '#9EE6C9', 'peach': '#FFC2A1', 'butter': '#FFF1A8', 'french_blue': '#3B5BDB',
    'paper': '#FFF9EE', 'night': '#2B2F6B', 'space': '#1C1A4A',
}

STUD_PITCH = 0.40
STUD_R = 0.12
STUD_H = 0.08
BEVEL_BIG = 0.06
BEVEL_SMALL = 0.025
AO_FLOOR = 0.5      # how dark a fully hidden corner gets (1 = no occlusion)
AO_DISTANCE = 1.4    # how far occlusion reaches, in units

MAX_BONES = 24
FPS = 30   # the clock movements are stored at; a script's own fps is converted

# name: (roughness, texture, texture size in units (u, v), metalness, emission strength)
MATERIALS = {
    'toy': (0.38, None, None, 0.0, 0.0),
    'shiny': (0.25, None, None, 0.0, 0.0),               # toy, with more gloss: coins and treasure
    'matte': (0.80, None, None, 0.0, 0.0),
    'brick': (0.70, 'brick', (1.6, 1.28), 0.0, 0.0),
    'tile': (0.55, 'tile', (1.2, 0.6), 0.0, 0.0),
    'plank': (0.70, 'plank', (1.2, 1.2), 0.0, 0.0),
    'glass': (0.10, None, None, 0.0, 0.0),
    'accent': (0.40, None, None, 0.0, 0.0),
    'accent_tile': (0.55, 'tile', (1.2, 0.6), 0.0, 0.0),
    'accent2': (0.35, None, None, 0.0, 0.0),
    'glow': (0.30, None, None, 0.0, 1.0),
    'card': (0.85, 'card', (1.0, 1.0), 0.0, 0.0),       # pop-up book paper, signs
    'fabric': (0.90, 'fabric', (0.5, 0.5), 0.0, 0.0),    # felt and knit
    'metal': (0.30, 'metal', (1.0, 1.0), 0.6, 0.0),      # brushed tin parts, wheels, rails
    'tin': (0.35, None, None, 0.25, 0.0),                # softer than metal: wind-up tin toys
    'jelly': (0.15, None, None, 0.0, 0.05),              # goo, sweets, bubbles (never see-through)
}


def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def colour(c):
    """A palette name or '#RRGGBB' to linear RGB."""
    h = P.get(c, c).lstrip('#')
    return tuple(srgb_to_lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))


# Game axes (y up, z to camera) to Blender axes (z up, -y to camera): a +90 degree turn about x
TO_BLENDER = Matrix.Rotation(math.radians(90), 4, 'X')


def to_blender(p):
    return (TO_BLENDER @ Vector((p[0], p[1], p[2]))).to_3d()


# ---------------------------------------------------------------- textures (made here, no files to fetch)

def _np():
    import numpy as np
    return np


def _texture(kind, size=256):
    """Greyscale-ish detail maps, tiled. Values near 1 with darker seams, so the vertex colour shows through."""
    np = _np()
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    img = np.ones((size, size), np.float32)
    rng = np.random.default_rng({'brick': 1, 'tile': 2, 'plank': 3, 'card': 4, 'fabric': 5, 'metal': 6}[kind])
    if kind == 'brick':
        rows, cols = 4, 2
        rh, cw = size / rows, size / cols
        r = (y // rh).astype(int)
        off = (r % 2) * (cw / 2)
        cx = ((x + off) % size) // cw
        fy = (y % rh) / rh
        fx = ((x + off) % cw) / cw
        tint = rng.uniform(0.93, 1.0, (rows, cols + 1))
        img = tint[r, cx.astype(int)]
        seam = (fy < 0.06) | (fx < 0.03)
        img = np.where(seam, 0.72, img)
        img = np.where((fy > 0.06) & (fy < 0.16), img * 1.04, img)   # light top lip
        img = np.where(fy > 0.9, img * 0.9, img)                        # soft shade under
    elif kind == 'tile':
        rows, cols = 4, 4
        rh, cw = size / rows, size / cols
        r = (y // rh).astype(int)
        off = (r % 2) * (cw / 2)
        cx = (((x + off) % size) // cw).astype(int)
        fy = (y % rh) / rh
        fx = ((x + off) % cw) / cw
        tint = rng.uniform(0.9, 1.0, (rows, cols + 1))
        img = tint[r, cx] * (0.82 + 0.18 * fy)   # each tile lighter at its lower lip
        img = np.where(fy > 0.92, 0.6, img)
        img = np.where(fx < 0.025, img * 0.8, img)
    elif kind == 'plank':
        rows = 6
        rh = size / rows
        r = (y // rh).astype(int)
        fy = (y % rh) / rh
        tint = rng.uniform(0.9, 1.0, rows)
        grain = 0.04 * np.sin(x / size * math.pi * 2 * 3 + r * 1.7 + np.sin(x / 9.0 + r) * 0.8)
        img = tint[r] + grain
        img = np.where(fy < 0.06, 0.62, img)
        ends = ((x + r * 97) % size) < 3
        img = np.where(ends & (r % 2 == 0), 0.66, img)
    elif kind == 'card':
        # Paper fibre (soft noise, wrapped so it tiles) and a faint grid of printed dots
        n = rng.normal(0, 1, (size, size)).astype(np.float32)
        for ax, k in ((1, 6), (0, 2)):
            n = sum(np.roll(n, i, ax) for i in range(k)) / math.sqrt(k)
        dx, dy = (x % 16) - 8, (y % 16) - 8
        img = 0.965 + 0.015 * n
        img = np.where(dx * dx + dy * dy < 7, img * 0.965, img)
    elif kind == 'fabric':
        # Knit: rows of little V stitches with fuzz
        cw, rh = 16, 16
        fx = np.abs(((x % cw) / cw) - 0.5) * 2
        fy = ((y + fx * rh * 0.55) % rh) / rh
        fuzz = rng.normal(0, 0.02, (size, size)).astype(np.float32)
        img = 0.86 + 0.14 * np.sin(fy * math.pi) ** 0.6 - 0.05 * (fx < 0.12) - 0.04 * (fx > 0.92) + fuzz
    elif kind == 'metal':
        # Faint brushed streaks along u
        n = rng.normal(0, 1, (size, size)).astype(np.float32)
        n = sum(np.roll(n, i, 1) for i in range(48)) / math.sqrt(48)
        img = 0.95 + 0.025 * n
    img = np.clip(img, 0, 1)
    name = 'tex_' + kind
    im = bpy.data.images.get(name) or bpy.data.images.new(name, size, size, alpha=False)
    # Stored as sRGB values; detail maps read the same in either space
    rgba = np.stack([img, img, img, np.ones_like(img)], -1)[::-1].reshape(-1)
    im.pixels.foreach_set(rgba.astype(np.float32))
    im.file_format = 'PNG'
    im.pack()
    return im


# ---------------------------------------------------------------- materials

def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    rough, tex, _, metalness, emission = MATERIALS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metalness
    base = (1, 1, 1, 1)
    if name == 'glass':
        base = (*colour('glass'), 1)
    bsdf.inputs['Base Color'].default_value = base
    if name == 'glow':
        bsdf.inputs['Base Color'].default_value = (*colour('#FFE5A8'), 1)
        bsdf.inputs['Emission Color'].default_value = (*colour('#FFB347'), 1)
        bsdf.inputs['Emission Strength'].default_value = emission
    elif emission:
        bsdf.inputs['Emission Color'].default_value = (1, 1, 1, 1)
        bsdf.inputs['Emission Strength'].default_value = emission
    if tex:
        node = nt.nodes.new('ShaderNodeTexImage')
        node.name = 'detail'
        node.image = _texture(tex)
        node.interpolation = 'Linear'
        node.extension = 'REPEAT'
        nt.links.new(node.outputs['Color'], bsdf.inputs['Base Color'])
    return m


def _link_for_render(on):
    """For previews, multiply the detail texture by the vertex colours; for export, plain links glTF understands."""
    for m in bpy.data.materials:
        if not m.use_nodes or m.name not in MATERIALS:
            continue
        nt = m.node_tree
        bsdf = nt.nodes.get('Principled BSDF')
        for n in [n for n in nt.nodes if n.name in ('vc', 'mul', 'vc2')]:
            nt.nodes.remove(n)
        for l in list(bsdf.inputs['Base Color'].links):
            nt.links.remove(l)
        tex = nt.nodes.get('detail')
        if on and m.name != 'glass' and m.name != 'glow':
            vc = nt.nodes.new('ShaderNodeVertexColor'); vc.name = 'vc'; vc.layer_name = 'Col'
            mul = nt.nodes.new('ShaderNodeMix'); mul.name = 'mul'; mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'
            mul.inputs['Factor'].default_value = 1.0
            nt.links.new(vc.outputs['Color'], mul.inputs[6])
            if tex and m.name.startswith('accent'):
                tint = nt.nodes.new('ShaderNodeMix'); tint.name = 'vc2'; tint.data_type = 'RGBA'; tint.blend_type = 'MULTIPLY'
                tint.inputs['Factor'].default_value = 1.0
                tint.inputs[7].default_value = (*colour('pink'), 1)   # preview the owner colour
                nt.links.new(tex.outputs['Color'], tint.inputs[6])
                nt.links.new(tint.outputs[2], mul.inputs[7])
            elif tex:
                nt.links.new(tex.outputs['Color'], mul.inputs[7])
            else:
                mul.inputs[7].default_value = (*colour('pink'), 1) if m.name.startswith('accent') else (1, 1, 1, 1)
            nt.links.new(mul.outputs[2], bsdf.inputs['Base Color'])
        elif tex:
            nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])


# ---------------------------------------------------------------- the model builder

def star_points(R, inner=0.56, round_=4, tip=0.2):
    """The outline of a star with round tips, tip up. `tip` is the size of the rounding."""
    pts = []
    for k in range(5):
        a = math.pi / 2 + math.tau * k / 5
        r = R * tip
        c = R - r
        half = math.radians(74)
        for i in range(round_ + 1):
            b = a - half + 2 * half * i / round_
            pts.append((c * math.cos(a) + r * math.cos(b), c * math.sin(a) + r * math.sin(b)))
        v = a + math.pi / 5
        pts.append((R * inner * math.cos(v), R * inner * math.sin(v)))
    return pts


class Model:
    def __init__(self, name, lod):
        self.name = name
        self.lod = lod
        self.hi = lod == 0
        self.parts = []
        self.cost = {}
        self.markers = []
        self.actions, self.rigs, self.shapes = {}, {}, {}
        self._node = 'body'
        self._bone = None
        self.spares = set()     # nodes the pictures leave out
        self.bone_of = {}       # nodes and markers that a bone carries
        self.pivots = {'body': (0, 0, 0)}
        self.parent_of = {}
        self.rng = random.Random(zlib.crc32(name.encode()))   # the same model every time it is built
        self.coll = bpy.data.collections.new(f'{name}_lod{lod}')
        bpy.context.scene.collection.children.link(self.coll)

    # Detail switches
    def d(self, hi, lo):
        """hi for lod0, lo for lod1."""
        return hi if self.hi else lo

    def seg(self, n):
        return n if self.hi else max(6, n // 2)

    @property
    def cell(self):
        return 0.7 if self.hi else 1.4

    # Nodes (things the game moves) -------------------------------------------
    class _NodeCtx:
        def __init__(self, m, name, pivot):
            self.m, self.name, self.pivot = m, name, pivot

        def __enter__(self):
            self.prev = self.m._node
            self.m._node = self.name
            self.m.pivots[self.name] = self.pivot
            if self.prev != 'body':
                self.m.parent_of[self.name] = self.prev
            self.bone, self.m._bone = self.m._bone, None
            if self.bone:
                self.m.bone_of[self.name] = self.bone
            return self

        def __exit__(self, *a):
            self.m._node = self.prev
            self.m._bone = self.bone

    def node(self, name, pivot=(0, 0, 0)):
        """Parts made inside `with m.node('door', pivot):` join into one movable node with its origin at pivot."""
        return Model._NodeCtx(self, name, pivot)

    class _BoneCtx:
        def __init__(self, m, name):
            self.m, self.name = m, name

        def __enter__(self):
            self.prev, self.m._bone = self.m._bone, self.name
            return self

        def __exit__(self, *a):
            self.m._bone = self.prev

    def bone(self, name):
        """Parts made inside `with m.bone('head'):` follow that bone and no other, like the hard parts of a
        jointed toy. Nodes and markers made inside are carried by it (a hat, a whisk in a hand)."""
        return Model._BoneCtx(self, name)

    def spare(self, *names):
        """Nodes the game shows only sometimes (an outfit, something to hold). They are in the file, but
        pictures leave them out and they do not darken the parts they cover."""
        self.spares.update(names)

    def marker(self, name, at):
        """An empty the game finds by name (smoke, flags, zzz...)."""
        if self._bone:
            self.bone_of[name] = self._bone
        self.markers.append((name, at, self._node))

    # Movement -----------------------------------------------------------------
    # Most things need none of this: give a part its own node and let the game turn it.
    def action(self, name, fps, loop, keys):
        """A named movement the game can play (src/core/animate.ts).

        keys: {node or bone: {'rot': {frame: (x, y, z)}, 'pos': {frame: (x, y, z)},
               'scale': {frame: (x, y, z) or one number}, 'shape:<name>': {frame: 0..1}}}
        Turns are in radians and moves are measured from where the part was built, both in
        game axes. For a loop, make the last key the same as the first.
        """
        self.actions[name] = {'fps': fps, 'loop': loop, 'keys': keys}

    def bones(self, node, bones):
        """Bend one node with a few bones: {'hip': (head, tail, parent or None), ...}. 24 at most.
        Each corner follows the two nearest bones, unless its part was made inside m.bone()."""
        if len(bones) > MAX_BONES:
            raise ValueError(f'{self.name}: {len(bones)} bones, {MAX_BONES} at most')
        self.rigs[node] = bones

    def shape(self, node, name, fn):
        """A second shape for a node to blend towards: fn(x, y, z) -> (x, y, z), in game axes."""
        self.shapes.setdefault(node, {})[name] = fn

    # Part making --------------------------------------------------------------
    def _finish_part(self, bm, col, mat, at, rot, scale, bevel_faces=None, smooth_angle=35.0, all_smooth=False, jit=0.0, uvscale=None):
        if scale is not None:
            bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
        if rot is not None:
            # Game (three.js) Euler order XYZ
            R = Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[2], 4, 'Z')
            bmesh.ops.transform(bm, matrix=R, verts=bm.verts)
        bmesh.ops.translate(bm, vec=Vector(at), verts=bm.verts)
        bm.normal_update()
        # Shading: smooth inside bevels and round things, crisp where flat faces meet
        bev = set(bevel_faces or [])
        for f in bm.faces:
            f.smooth = True
        for e in bm.edges:
            lf = e.link_faces
            if len(lf) != 2:
                e.smooth = False
                continue
            if all_smooth:
                e.smooth = True
                continue
            a, b = lf[0] in bev, lf[1] in bev
            ang = math.degrees(e.calc_face_angle(0.0))
            if a and b:
                e.smooth = True
            elif a or b:
                e.smooth = ang < 1.0
            else:
                e.smooth = ang < smooth_angle
        # Box-projected UVs in world units (for the tiled detail textures)
        uvl = bm.loops.layers.uv.new('UVMap')
        us, vs = uvscale or MATERIALS[mat][2] or (1.0, 1.0)
        for f in bm.faces:
            n = f.normal
            ax = max(range(3), key=lambda i: abs(n[i]))
            for l in f.loops:
                p = l.vert.co
                if ax == 1:
                    u, v = p.x, p.z
                elif ax == 0:
                    u, v = p.z * (1 if n.x > 0 else -1), p.y
                else:
                    u, v = p.x * (1 if n.z > 0 else -1), p.y
                l[uvl].uv = (u / us, v / vs)
        # Colour (palette x a little per-part variety), stored per corner
        c = colour(col) if isinstance(col, str) else col
        if jit:
            k = 1 + self.rng.uniform(-jit, jit)
            c = tuple(min(1, x * k) for x in c)
        if mat.startswith('accent'):
            c = (1, 1, 1)
        cl = bm.loops.layers.float_color.new('base')
        for f in bm.faces:
            for l in f.loops:
                l[cl] = (*c, 1)
        # To Blender axes
        bmesh.ops.transform(bm, matrix=TO_BLENDER, verts=bm.verts)
        tris = sum(len(f.verts) - 2 for f in bm.faces)
        if not tris:
            bm.free()
            return None
        if self.hi:
            import inspect
            fr = [f for f in inspect.stack()[1:8] if not f.filename.endswith('toybrick.py')]
            lab = f'line {fr[0].lineno}' if fr else '?'
            self.cost[lab] = self.cost.get(lab, 0) + tris
        me = bpy.data.meshes.new('part')
        bm.to_mesh(me)
        bm.free()
        me.materials.append(material(mat))
        ob = bpy.data.objects.new('part', me)
        ob['node'] = self._node
        if self._bone:
            g = ob.vertex_groups.new(name=self._bone + ('' if self.hi else '_l1'))
            g.add(range(len(me.vertices)), 1.0, 'REPLACE')
        self.coll.objects.link(ob)
        self.parts.append(ob)
        return ob

    #: Set to 1 in a script for crisp one-step edges: a third of the triangles, for things always seen from far off
    bevel_steps = None

    def _bevel(self, bm, width, segs=None, angle=30.0):
        if width <= 0:
            return []
        segs = segs or self.bevel_steps or self.d(2, 1)
        edges = [e for e in bm.edges if len(e.link_faces) == 2 and math.degrees(e.calc_face_angle(0)) > angle]
        if not edges:
            return []
        res = bmesh.ops.bevel(bm, geom=edges, offset=width, offset_type='OFFSET', segments=segs, profile=0.5, affect='EDGES', clamp_overlap=True)
        return res.get('faces', [])

    def box(self, w, h, d, at=(0, 0, 0), col='cream', mat='toy', bevel=None, rot=None, grid=None, jit=0.0, uvscale=None):
        """A bevelled box centred at `at`. Big boxes are split into a grid so the occlusion bake has room to shade."""
        bm = bmesh.new()
        cell = grid or self.cell
        nx, ny, nz = (max(1, round(s / cell)) for s in (w, h, d))
        xs = [-w / 2 + w * i / nx for i in range(nx + 1)]
        ys = [-h / 2 + h * i / ny for i in range(ny + 1)]
        zs = [-d / 2 + d * i / nz for i in range(nz + 1)]
        vm = {}

        def V(x, y, z):
            k = (round(x, 5), round(y, 5), round(z, 5))
            if k not in vm:
                vm[k] = bm.verts.new((x, y, z))
            return vm[k]

        def sheet(us_, vs_, f):
            for i in range(len(us_) - 1):
                for j in range(len(vs_) - 1):
                    q = [f(us_[i], vs_[j]), f(us_[i + 1], vs_[j]), f(us_[i + 1], vs_[j + 1]), f(us_[i], vs_[j + 1])]
                    bm.faces.new(q)

        sheet(zs, ys, lambda a, b: V(w / 2, b, a))
        sheet(ys, zs, lambda a, b: V(-w / 2, a, b))
        sheet(xs, zs, lambda a, b: V(a, h / 2, b))
        # The underside is never seen: one face round its edge, not a grid
        ring = [V(x, -h / 2, -d / 2) for x in xs] + [V(w / 2, -h / 2, z) for z in zs[1:]] + [V(x, -h / 2, d / 2) for x in xs[-2::-1]] + [V(-w / 2, -h / 2, z) for z in zs[-2:0:-1]]
        bm.faces.new(ring)
        sheet(ys, xs, lambda a, b: V(b, a, d / 2))
        sheet(xs, ys, lambda a, b: V(a, b, -d / 2))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bevel is None:
            bevel = BEVEL_BIG if min(w, h, d) >= 0.6 else BEVEL_SMALL
        bevel = min(bevel, min(w, h, d) * 0.45)
        # Two-segment rounded edges only where they show; thin trims get one
        bf = self._bevel(bm, bevel, segs=self.d(2 if min(w, h, d) >= 0.3 else 1, 1))
        return self._finish_part(bm, col, mat, at, rot, None, bf, jit=jit, uvscale=uvscale)

    def cyl(self, rt, rb, h, at=(0, 0, 0), col='cream', mat='toy', seg=20, rot=None, bevel=None, caps=True, jit=0.0):
        """A cylinder (or tapered drum) standing up the y axis, centred at `at`."""
        bm = bmesh.new()
        seg = self.seg(seg)
        bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=rb, radius2=rt, depth=h)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(-90), 3, 'X'), verts=bm.verts)
        cuts = max(0, round(h / self.cell) - 1)
        if cuts:
            vert = [e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) > h * 0.9]
            bmesh.ops.subdivide_edges(bm, edges=vert, cuts=cuts, use_grid_fill=False)
        if bevel is None:
            bevel = BEVEL_SMALL if min(rt, rb, h) < 0.4 else BEVEL_BIG * 0.8
        bf = self._bevel(bm, min(bevel, h * 0.3, max(rt, rb) * 0.3), angle=60.0 if seg < 7 else 40.0) if caps else []
        return self._finish_part(bm, col, mat, at, rot, None, bf, smooth_angle=50.0, jit=jit)

    def cone(self, r, h, at=(0, 0, 0), col='cream', mat='toy', seg=20, rot=None, smooth=True):
        bm = bmesh.new()
        seg = self.seg(seg) if seg > 8 else seg
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=0.0, depth=h)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(-90), 3, 'X'), verts=bm.verts)
        return self._finish_part(bm, col, mat, at, rot, None, None, smooth_angle=50.0 if smooth else 5.0)

    def sphere(self, r, at=(0, 0, 0), col='cream', mat='toy', seg=16, scale=None, rot=None, jit=0.0):
        bm = bmesh.new()
        u = self.seg(seg)
        bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=max(4, u // 2 + 1), radius=r)
        return self._finish_part(bm, col, mat, at, rot, scale, None, all_smooth=True, jit=jit)

    def torus(self, R, r, at=(0, 0, 0), col='cream', mat='toy', seg=32, rseg=10, arc=math.tau, rot=None):
        """A ring lying in the x-y plane (facing +z), like a door rim. `arc` < tau makes an arch from the right."""
        bm = bmesh.new()
        seg, rseg = self.seg(seg), self.seg(rseg)
        full = arc >= math.tau - 1e-6
        n = seg if full else seg + 1
        rings = []
        for i in range(n):
            a = arc * i / seg
            ring = []
            for j in range(rseg):
                b = math.tau * j / rseg
                rr = R + r * math.cos(b)
                ring.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), r * math.sin(b))))
            rings.append(ring)
        for i in range(seg):
            a, b = rings[i], rings[(i + 1) % n]
            for j in range(rseg):
                bm.faces.new([a[j], b[j], b[(j + 1) % rseg], a[(j + 1) % rseg]])
        if not full:
            for ring in (rings[0], rings[-1]):
                bm.faces.new(ring)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._finish_part(bm, col, mat, at, rot, None, None, smooth_angle=60.0)

    def prism(self, pts, depth, at=(0, 0, 0), col='cream', mat='toy', rot=None, bevel=None, uvscale=None, segs=None):
        """A flat shape (points in x-y) pushed out along z, centred on z. Gables, signs, fins.
        `segs`: how many steps round its edges (more for a big soft bevel, such as a car body)."""
        bm = bmesh.new()
        front = [bm.verts.new((x, y, -depth / 2)) for x, y in pts]
        back = [bm.verts.new((x, y, depth / 2)) for x, y in pts]
        n = len(pts)
        bm.faces.new(front)
        bm.faces.new(back[::-1])
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new([front[i], front[j], back[j], back[i]])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bf = self._bevel(bm, BEVEL_SMALL if bevel is None else bevel, segs=segs)
        return self._finish_part(bm, col, mat, at, rot, None, bf, uvscale=uvscale)

    def lathe(self, prof, at=(0, 0, 0), col='cream', mat='toy', seg=20, rot=None, sharp=35.0, scale=None, jit=0.0, ends=(True, True)):
        """Spin a profile of (radius, y) points round the y axis: posts, pots, bins, bells.
        `ends`: whether to close the first and last rings (leave open where another part fills the hole)."""
        bm = bmesh.new()
        seg = self.seg(seg)
        rings = []
        for k in range(seg):
            a = math.tau * k / seg
            rings.append([bm.verts.new((r * math.cos(a), y, -r * math.sin(a))) for r, y in prof])
        for k in range(seg):
            A, B = rings[k], rings[(k + 1) % seg]
            for i in range(len(prof) - 1):
                q = [A[i], B[i], B[i + 1], A[i + 1]]
                try:
                    bm.faces.new(q)
                except ValueError:
                    pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        # Close the ends
        for i in (0, len(prof) - 1):
            if prof[i][0] > 1e-4 and ends[1 if i else 0]:
                ring = [rings[k][i] for k in range(seg)]
                ring = [v for v in ring if v.is_valid]
                if len(ring) >= 3:
                    try:
                        bm.faces.new(ring)
                    except ValueError:
                        pass
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._finish_part(bm, col, mat, at, rot, scale, None, smooth_angle=sharp, jit=jit)

    def solid(self, verts, faces, at=(0, 0, 0), col='cream', mat='toy', rot=None, smooth_angle=60.0):
        """Any shape from its corners and faces (lists of corner numbers)."""
        bm = bmesh.new()
        vs = [bm.verts.new(v) for v in verts]
        for f in faces:
            bm.faces.new([vs[i] for i in f])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._finish_part(bm, col, mat, at, rot, None, None, smooth_angle=smooth_angle)

    def strip(self, verts, faces, col='cream', mat='toy', smooth_angle=80.0):
        """An open skin whose back can never be seen (icing on a doughnut). The faces keep the order given,
        so list each one anticlockwise as seen from outside."""
        bm = bmesh.new()
        vs = [bm.verts.new(v) for v in verts]
        for f in faces:
            bm.faces.new([vs[i] for i in f])
        return self._finish_part(bm, col, mat, (0, 0, 0), None, None, None, smooth_angle=smooth_angle)

    def star(self, R=0.3, thick=0.15, at=(0, 0, 0), face='yellow', edge='orange', mat='toy', rot=None, inner=0.56, detail=None):
        """A chunky five-point star facing +z: rounded tips, puffed in the middle."""
        out = star_points(R, inner, detail or self.d(4, 2))
        n, h = len(out), thick / 2

        def ring(k, z):
            return [(x * k, y * k, z) for x, y in out]
        for s in (1, -1):
            v = [(0, 0, s * h)] + ring(0.5, s * h * 0.94) + ring(0.86, s * h * 0.72)
            f = [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)]
            f += [[1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n] for i in range(n)]
            if s < 0:
                f = [q[::-1] for q in f]
            self.solid(v, f, at, face, mat, rot, 80.0)
        rings = [ring(0.86, h * 0.72), ring(1.0, h * 0.3), ring(1.0, -h * 0.3), ring(0.86, -h * 0.72)]
        self.solid([p for q in rings for p in q], [[a * n + i, a * n + n + i, a * n + n + (i + 1) % n, a * n + (i + 1) % n] for a in range(3) for i in range(n)], at, edge, mat, rot, 80.0)

    def cut(self, part, tool):
        """Take one part away from another: wheel arches, the inside of a van. The hole's walls keep the
        tool's colour. Both parts must wear the same material. The tool is used up."""
        mod = part.modifiers.new('cut', 'BOOLEAN')
        mod.operation, mod.solver, mod.object = 'DIFFERENCE', 'EXACT', tool
        me = bpy.data.meshes.new_from_object(part.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        part.modifiers.clear()
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.dissolve_degenerate(bm, dist=1e-4, edges=bm.edges)
        for e in bm.edges:
            if len(e.link_faces) == 2 and math.degrees(e.calc_face_angle(0.0)) > 40:
                e.smooth = False
        bm.to_mesh(me)
        bm.free()
        part.data = me
        self.parts.remove(tool)
        bpy.data.objects.remove(tool)
        return part

    # Toy-brick details --------------------------------------------------------
    def studs(self, x0, z0, nx, nz, y, col='cream', mat='toy', pitch=STUD_PITCH):
        """A grid of studs on a top surface at height y, starting at stud centre (x0, z0). Skipped far away."""
        if not self.hi:
            return None
        bm = bmesh.new()
        for i in range(nx):
            for j in range(nz):
                g = bmesh.new()
                bmesh.ops.create_cone(g, cap_ends=True, cap_tris=False, segments=14, radius1=STUD_R, radius2=STUD_R, depth=STUD_H)
                bmesh.ops.rotate(g, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(-90), 3, 'X'), verts=g.verts)
                # Drop the hidden bottom cap
                g.normal_update()
                bot = [f for f in g.faces if f.calc_center_median().y < -STUD_H / 2 + 1e-4 and len(f.verts) > 4]
                bmesh.ops.delete(g, geom=bot, context='FACES_ONLY')
                bevel_edges = [e for e in g.edges if len(e.link_faces) == 2 and math.degrees(e.calc_face_angle(0)) > 40]
                bmesh.ops.bevel(g, geom=bevel_edges, offset=0.018, offset_type='OFFSET', segments=1, profile=0.5, affect='EDGES', clamp_overlap=True)
                bmesh.ops.translate(g, vec=(x0 + i * pitch, y + STUD_H / 2, z0 + j * pitch), verts=g.verts)
                me = bpy.data.meshes.new('t')
                g.to_mesh(me)
                g.free()
                bm.from_mesh(me)
                bpy.data.meshes.remove(me)
        return self._finish_part(bm, col, mat, (0, 0, 0), None, None, None, smooth_angle=40.0)

    def stud_row(self, x0, x1, z, y, col='cream', mat='toy'):
        n = max(1, int(round((x1 - x0) / STUD_PITCH)) + 1)
        step = (x1 - x0) / max(1, n - 1)
        return self.studs(x0, z, n, 1, y, col, mat, pitch=step if n > 1 else STUD_PITCH)

    def window(self, x, y, z, w=0.9, h=0.9, frame='white', facing='front', panes=True, sill=True, shutters=None, shutter_mat='toy'):
        """A framed window with glass, cross bars and a sill, on a wall whose face is at z (front, back) or x (side)."""
        fd = 0.1
        parts = []
        if facing == 'front':
            def at(dx, dy, dz):
                return (x + dx, y + dy, z + dz)
            rot = None
        elif facing == 'back':
            def at(dx, dy, dz):
                return (x - dx, y + dy, z - dz)
            rot = (0, math.pi, 0)
        else:
            sgn = 1 if facing == 'right' else -1

            def at(dx, dy, dz):
                return (x + dz * sgn, y + dy, z - dx * sgn)
            rot = (0, sgn * math.pi / 2, 0)
        t = 0.09
        self.box(w + 2 * t, t, fd, at(0, h / 2 + t / 2, 0.02), frame, rot=rot)
        self.box(w + 2 * t, t, fd, at(0, -h / 2 - t / 2, 0.02), frame, rot=rot)
        self.box(t, h, fd, at(-w / 2 - t / 2, 0, 0.02), frame, rot=rot)
        self.box(t, h, fd, at(w / 2 + t / 2, 0, 0.02), frame, rot=rot)
        self.box(w, h, 0.04, at(0, 0, -0.01), 'glass', mat='glass', bevel=0.005, rot=rot)
        if panes and self.hi and w > 0.5:
            self.box(0.05, h, 0.05, at(0, 0, 0.02), frame, rot=rot, bevel=0.01)
            if h > 0.6:
                self.box(w, 0.05, 0.05, at(0, 0, 0.02), frame, rot=rot, bevel=0.01)
        if sill:
            self.box(w + 0.36, 0.1, 0.22, at(0, -h / 2 - t - 0.05, 0.07), frame, rot=rot)
        if shutters:
            for s in (-1, 1):
                self.box(w * 0.42, h + 0.1, 0.06, at(s * (w / 2 + t + w * 0.23), 0, 0.03), shutters, mat=shutter_mat, rot=rot)
        return parts

    def door(self, x, z, w, h, col, frame='white', hinge='left', round_top=False, step=True, mat='toy', knob='yellow', name='door', panels=True):
        """A panelled door on the front wall at z, as its own node 'door' hinged on its left edge."""
        if step:
            self.box(w + 0.5, 0.12, 0.5, (x, 0.06, z + 0.2), 'stone', mat='matte')
        t = 0.1
        top = h + (w / 2 if round_top else 0)
        self.box(t, h, 0.14, (x - w / 2 - t / 2, h / 2, z), frame)
        self.box(t, h, 0.14, (x + w / 2 + t / 2, h / 2, z), frame)
        if round_top:
            self.torus(w / 2 + t / 2, t / 2, (x, h, z), frame, arc=math.pi, seg=20, rseg=8)
        else:
            self.box(w + 2 * t, t, 0.14, (x, h + t / 2, z), frame)
        self.box(w, top, 0.04, (x, top / 2, z - 0.04), 'ink', mat='matte', bevel=0.005)
        with self.node(name, (x - w / 2, 0, z)):
            leaf_d = 0.12
            if round_top:
                # One arched slab (a box with a disc on top would bury half the disc,
                # and its hidden corners bake black and smear across the door face)
                n = self.seg(20)
                pts = [(-w / 2, 0.0), (w / 2, 0.0)] + [((w / 2) * math.cos(math.pi * k / n), h + (w / 2) * math.sin(math.pi * k / n)) for k in range(n + 1)]
                self.prism(pts, leaf_d, (x, 0, z + 0.01), col, mat=mat)
            else:
                self.box(w, h, leaf_d, (x, h / 2, z + 0.01), col, mat=mat)
            if panels and self.hi:
                pw, ph = w * 0.32, h * 0.3
                for px in (-1, 1):
                    for py in (0.28, 0.66):
                        self.box(pw, ph, 0.04, (x + px * w * 0.22, h * py, z + 0.08), col, mat=mat, bevel=0.015, jit=0.04)
            self.sphere(0.07, (x + w * 0.34, h * 0.48, z + 0.1), knob, seg=10)

    def gable_roof(self, w, d, y, height, col, overhang=0.3, thick=0.16, mat='tile', ridge=None, x=0.0, z=0.0, eaves=True):
        """A pitched roof with two tiled slopes meeting at a ridge along z."""
        run = w / 2 + overhang
        pitch = math.atan2(height, w / 2)
        slope = math.hypot(run, run * math.tan(pitch))
        for s in (-1, 1):
            cx = x + s * (run / 2 - 0.02)
            cy = y + (run / 2) * math.tan(pitch) - thick * 0.25
            self.box(slope + 0.05, thick, d + 2 * overhang, (cx, cy, z), col, mat=mat, rot=(0, 0, -s * pitch), grid=self.d(0.45, 1.0), uvscale=(1.2, 0.6))
            if self.hi:
                # Tile rows: little steps down each slope
                rows = int(slope / 0.3)
                for k in range(1, rows):
                    t = k / rows
                    px = x + s * (run * t)
                    py = y + (run - run * t) * math.tan(pitch) + thick * 0.45
                    self.box(0.06, 0.05, d + 2 * overhang - 0.04, (px, py, z), col, mat=mat, rot=(0, 0, -s * pitch), bevel=0.02, grid=2.0)
        rc = ridge or col
        self.cyl(0.13, 0.13, d + 2 * overhang + 0.06, (x, y + height + 0.04, z), rc, mat='toy', rot=(math.pi / 2, 0, 0), seg=12)
        # Gable ends (wall-coloured triangles are added by the caller)
        return pitch

    def gable_end(self, w, y, height, z, col, mat='toy', depth=0.2):
        self.prism([(-w / 2, 0), (w / 2, 0), (0, height)], depth, (0, y, z), col, mat=mat)

    def awning(self, x, y, z, w, depth, cols=('red', 'white'), stripes=8, drop=0.35, scallop=True):
        """A striped shop awning sloping out from the wall at z."""
        sw = w / stripes
        ang = math.atan2(drop, depth)
        L = math.hypot(depth, drop)
        for i in range(stripes):
            c = cols[i % len(cols)]
            cx = x - w / 2 + sw * (i + 0.5)
            self.box(sw + 0.005, 0.06, L, (cx, y - drop / 2, z + depth / 2), c, rot=(ang, 0, 0), bevel=0.015, grid=2.0)
            if scallop and self.hi:
                self.cyl(sw * 0.42, sw * 0.42, 0.05, (cx, y - drop - 0.06, z + depth + 0.01), c, rot=(math.pi / 2, 0, 0), seg=12, bevel=0.01)
        for s in (-1, 1):
            self.cyl(0.03, 0.03, L, (x + s * (w / 2 - 0.05), y - drop / 2 - 0.05, z + depth / 2), 'white', rot=(ang + math.pi / 2, 0, 0), seg=8)

    def planter(self, x, z, w=1.0, col='wood', flowers=('pink', 'yellow', 'white', 'lilac'), y=0.0):
        self.box(w, 0.35, 0.4, (x, y + 0.175, z), col, mat='plank' if col in ('wood', 'oak') else 'toy')
        self.box(w - 0.1, 0.05, 0.3, (x, y + 0.34, z), '#6B4A2B', mat='matte', bevel=0.01)
        n = max(2, int(w / 0.32))
        for i in range(n):
            fx = x - w / 2 + 0.15 + i * (w - 0.3) / max(1, n - 1)
            self.sphere(0.12, (fx, y + 0.45, z + (0.05 if i % 2 else -0.05)), 'leaf', seg=8, jit=0.08)
            if self.hi or i % 2 == 0:
                self.sphere(0.08, (fx + 0.04, y + 0.55, z + 0.06), flowers[i % len(flowers)], seg=8)

    def gear(self, r, teeth, depth, at, col='orange', mat='toy', rot=None, hub='navy'):
        """A toy cog facing +z (turns about z)."""
        pts = []
        rin = r * 0.78
        for k in range(teeth):
            a = math.tau * k / teeth
            da = math.tau / teeth
            for f, rr in ((0.0, rin), (0.12, r), (0.38, r), (0.5, rin)):
                pts.append((rr * math.cos(a + da * f), rr * math.sin(a + da * f)))
        self.prism(pts, depth, at, col, mat=mat, rot=rot, bevel=0.03)
        self.cyl(r * 0.32, r * 0.32, depth + 0.08, at, hub, rot=(math.pi / 2, 0, 0) if rot is None else rot, seg=16)
        for k in range(self.d(5, 0)):
            a = math.tau * k / 5 + 0.3
            self.cyl(r * 0.1, r * 0.1, depth + 0.04, (at[0] + math.cos(a) * r * 0.55, at[1] + math.sin(a) * r * 0.55, at[2]), hub, rot=(math.pi / 2, 0, 0), seg=10)

    def barrel(self, x, z, col='blue', h=0.9, r=0.34, y=0.0):
        self.lathe([(0.0, y), (r * 0.9, y), (r, y + 0.08), (r * 1.06, y + h * 0.5), (r, y + h - 0.08), (r * 0.9, y + h), (0.0, y + h)], (x, 0, z), col, seg=16)
        if self.hi:
            for f in (0.22, 0.78):
                self.torus(r * (1.0 + 0.06 * (1 - abs(f - 0.5) * 2)) + 0.01, 0.025, (x, y + h * f, z), 'slate', rot=(math.pi / 2, 0, 0), seg=18, rseg=6)
            self.cyl(r * 0.18, r * 0.18, 0.06, (x + r * 0.45, y + h + 0.02, z), 'slate', seg=10)

    def crate(self, x, y, z, s=0.6, col='oak', rot=None):
        self.box(s, s, s, (x, y + s / 2, z), col, mat='plank', rot=rot, bevel=0.03)
        if self.hi:
            t = s * 0.12
            for fy in (0.18, 0.82):
                self.box(s + 0.03, t, s + 0.03, (x, y + s * fy, z), 'wood', rot=rot, bevel=0.015)

    def bench(self, x, z, ry=0.0, col='wood', legs='navy', w=1.6):
        rot = (0, ry, 0)
        c, sn = math.cos(ry), math.sin(ry)

        def at(dx, dy, dz):
            return (x + dx * c + dz * sn, dy, z - dx * sn + dz * c)
        for i in range(3):
            self.box(w, 0.06, 0.13, at(0, 0.45, -0.17 + i * 0.16), col, mat='plank', rot=rot, bevel=0.02)
        for i in range(2):
            self.box(w, 0.13, 0.05, at(0, 0.66 + i * 0.18, -0.3), col, mat='plank', rot=(0.15, ry, 0), bevel=0.02)
        for s_ in (-1, 1):
            self.box(0.08, 0.45, 0.5, at(s_ * (w / 2 - 0.15), 0.22, -0.02), legs, rot=rot, bevel=0.025)
            self.box(0.08, 0.5, 0.06, at(s_ * (w / 2 - 0.15), 0.7, -0.3), legs, rot=rot, bevel=0.02)

    def bin(self, x, z, col='green'):
        self.lathe([(0.0, 0.0), (0.24, 0.0), (0.27, 0.75), (0.0, 0.75)], (x, 0, z), col, seg=16)
        self.lathe([(0.0, 0.74), (0.3, 0.74), (0.3, 0.8), (0.22, 0.86), (0.0, 0.88)], (x, 0, z), 'navy', seg=16)
        if self.hi:
            self.box(0.14, 0.18, 0.04, (x, 0.45, z + 0.26), 'white', bevel=0.01)

    def lamp_post(self, x, z, col='navy', h=2.6):
        self.cyl(0.18, 0.22, 0.25, (x, 0.125, z), col, seg=12)
        self.lathe([(0.1, 0.25), (0.07, 0.6), (0.06, h - 0.2), (0.0, h - 0.2)], (x, 0, z), col, seg=12)
        self.box(0.42, 0.08, 0.42, (x, h - 0.16, z), col, bevel=0.025)
        self.sphere(0.2, (x, h + 0.08, z), 'yellow', mat='glow', seg=14)
        self.cone(0.26, 0.18, (x, h + 0.36, z), col, seg=12)

    def ground_patch(self, w, d, at=(0, 0, 0), col='sand', mat='matte', h=0.12):
        return self.box(w, h, d, (at[0], h / 2 + at[1], at[2]), col, mat=mat, bevel=0.05)

    # Finishing ------------------------------------------------------------------
    def finish(self):
        """Bake occlusion, set the final colours, and join the parts into one object per node."""
        for name in [None, *sorted(self.spares)]:
            for ob in self.parts:
                ob.hide_render = ob['node'] in self.spares and ob['node'] != name
            mine = [ob for ob in self.parts if (ob['node'] == name if name else ob['node'] not in self.spares)]
            if mine:
                bake_ao(mine)
        for ob in self.parts:
            _final_colour(ob)
        for ob in self.parts:
            ob.hide_render = False
        root = bpy.data.objects.new(f'lod{self.lod}', None)
        self.coll.objects.link(root)
        groups = {}
        for ob in self.parts:
            groups.setdefault(ob['node'], []).append(ob)
        objs = {}
        for name, obs in groups.items():
            ob = _join(obs)
            ob.name = name if self.lod == 0 else f'{name}_l1'
            ob.data.name = ob.name
            pv = to_blender(self.pivots.get(name, (0, 0, 0)))
            ob.data.transform(Matrix.Translation(-pv))
            ob.location = pv
            objs[name] = ob
        for name, ob in objs.items():
            par = objs.get(self.parent_of.get(name, ''))
            if par is not None:
                ob.parent = par
                ob.location = ob.location - to_blender(self.pivots.get(self.parent_of[name], (0, 0, 0)))
            else:
                ob.parent = root
        for name, at, node in self.markers:
            e = bpy.data.objects.new(name if self.lod == 0 else f'{name}_l1', None)
            self.coll.objects.link(e)
            pv = to_blender(self.pivots.get(node, (0, 0, 0)))
            p = to_blender(at)
            parent = objs.get(node, root)
            e.parent = parent
            e.location = p - pv if parent is not root else p
            objs[f'marker {name}'] = e
        self.root = root
        held = {n: objs[n] if n in objs else objs[f'marker {n}'] for n in self.bone_of}
        objs = {n: ob for n, ob in objs.items() if not n.startswith('marker ')}
        self.objs = list(objs.values())
        movers = dict(objs)
        for node, shapes in self.shapes.items():
            self._add_shapes(objs[node], self.pivots.get(node, (0, 0, 0)), shapes)
        for node, bones in self.rigs.items():
            arm = self._add_bones(objs[node], self.pivots.get(node, (0, 0, 0)), bones, node)
            movers.update({b: (arm, b) for b in bones})
            for n, b in self.bone_of.items():
                if b in bones:
                    ob = held[n]
                    at = to_blender(self.pivots[n] if n in self.pivots else next(m[1] for m in self.markers if m[0] == n))
                    ob.parent, ob.parent_type, ob.parent_bone = arm, 'BONE', b + ('' if self.hi else '_l1')
                    bpy.context.view_layer.update()
                    ob.matrix_world = Matrix.Translation(at)
        # Only the close-up version carries the movements; the game plays them on both
        if self.hi:
            for name, a in self.actions.items():
                self._add_action(name, a, movers)
        return root

    def _add_shapes(self, ob, pivot, shapes):
        pv = to_blender(pivot)
        ob.shape_key_add(name='Basis', from_mix=False)
        for name, fn in shapes.items():
            k = ob.shape_key_add(name=name, from_mix=False)
            k.value = 0
            for i, v in enumerate(ob.data.vertices):
                g = TO_BLENDER.inverted() @ (v.co + pv)
                k.data[i].co = to_blender(fn(g.x, g.y, g.z)) - pv

    def _add_bones(self, ob, pivot, bones, node):
        tail_ = '' if self.lod == 0 else '_l1'
        pv = to_blender(pivot)
        ad = bpy.data.armatures.new(f'{node}_rig{tail_}')
        arm = bpy.data.objects.new(ad.name, ad)
        self.coll.objects.link(arm)
        arm.parent = ob.parent
        arm.location = ob.location
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode='EDIT')
        for b, (head, tail, _) in bones.items():
            eb = ad.edit_bones.new(b + tail_)
            eb.head, eb.tail = to_blender(head) - pv, to_blender(tail) - pv
        for b, (_, _, par) in bones.items():
            if par:
                ad.edit_bones[b + tail_].parent = ad.edit_bones[par + tail_]
        bpy.ops.object.mode_set(mode='OBJECT')
        ends = [(b + tail_, to_blender(h) - pv, to_blender(t) - pv) for b, (h, t, _) in bones.items()]
        groups = {b: ob.vertex_groups.get(b) or ob.vertex_groups.new(name=b) for b, _, _ in ends}
        for v in ob.data.vertices:
            if v.groups:
                continue   # made inside m.bone()
            near = []
            for b, h, t in ends:
                d = t - h
                k = max(0.0, min(1.0, (v.co - h).dot(d) / max(d.length_squared, 1e-9)))
                near.append(((v.co - (h + d * k)).length, b))
            near = sorted(near)[:2]
            w = [1 / max(dist, 1e-4) ** 4 for dist, _ in near]
            for (_, b), x in zip(near, w):
                if x / sum(w) > 0.02:
                    groups[b].add([v.index], x / sum(w), 'REPLACE')
        ob.parent = arm
        ob.location = (0, 0, 0)
        ob.modifiers.new('bones', 'ARMATURE').object = arm
        return arm

    def _add_action(self, name, a, movers):
        sc = bpy.context.scene
        sc.render.fps = FPS
        act = bpy.data.actions.new(name)
        made = {}   # each thing that moves has its own slot in the action

        def start(owner):
            if owner not in made:
                owner.animation_data_create()
                owner.animation_data.action = act
                made[owner] = act.slots.new(owner.id_type, f'{len(made)}')
                owner.animation_data.action_slot = made[owner]

        T = TO_BLENDER.to_quaternion()
        for target, tracks in a['keys'].items():
            if target not in movers:
                raise ValueError(f'{self.name}: action {name} moves {target}, which is not a node or a bone')
            mv = movers[target]
            bone = mv[0].pose.bones[mv[1]] if isinstance(mv, tuple) else None
            owner = mv[0] if bone else mv
            rest = bone.bone.matrix_local.to_quaternion() if bone else Quaternion()
            base = Vector() if bone else owner.location.copy()
            thing = bone or owner
            # A node carried by a bone is built turned to cancel the bone's own direction: keep that, and turn on top of it
            built, carry = Quaternion(), Quaternion()
            if not bone and owner.parent_type == 'BONE':
                bpy.context.view_layer.update()
                built = owner.matrix_basis.to_quaternion()
                carry = owner.matrix_world.to_quaternion() @ built.inverted()
            for kind, frames in tracks.items():
                before = None
                for f, v in frames.items():
                    at = f / a['fps'] * FPS
                    if kind.startswith('shape:'):
                        keys = owner.data.shape_keys
                        start(keys)
                        kb = keys.key_blocks[kind[6:]]
                        kb.value = v
                        kb.keyframe_insert('value', frame=at)
                        kb.value = 0
                        continue
                    start(owner)
                    if kind == 'rot':
                        g = Quaternion((1, 0, 0), v[0]) @ Quaternion((0, 1, 0), v[1]) @ Quaternion((0, 0, 1), v[2])
                        thing.rotation_mode = 'QUATERNION'
                        q = rest.inverted() @ (T @ g @ T.inverted()) @ rest
                        q = carry.inverted() @ q @ carry @ built
                        if before and before.dot(q) < 0:
                            q = -q   # the short way round
                        before = q
                        thing.rotation_quaternion = q
                        thing.keyframe_insert('rotation_quaternion', frame=at)
                        thing.rotation_quaternion = built
                    elif kind == 'pos':
                        thing.location = base + carry.inverted() @ (rest.inverted() @ to_blender(v))
                        thing.keyframe_insert('location', frame=at)
                        thing.location = base
                    elif kind == 'scale':
                        if isinstance(v, (int, float)):
                            v = (v, v, v)
                        if bone:
                            up = bone.bone.tail_local - bone.bone.head_local
                            if len(set(v)) > 1 and (v[0] != v[2] or up.normalized().z < 0.999):
                                raise ValueError(f'{self.name}: scale a bone by one number, or (side, up, side) if it points straight up')
                            thing.scale = v   # a bone's own y runs along it
                        else:
                            thing.scale = (v[0], v[2], v[1])
                        thing.keyframe_insert('scale', frame=at)
                        thing.scale = (1, 1, 1)
                    else:
                        raise ValueError(f'{self.name}: action {name} has an unknown track {kind}')
        # Park the action on a track, so a thing can have several and rests in its built pose
        for owner, slot in made.items():
            owner.animation_data.action = None
            tr = owner.animation_data.nla_tracks.new()
            tr.name = name
            strip = tr.strips.new(name, 0, act)
            strip.action_slot = slot
            strip.action_frame_start, strip.action_frame_end = act.frame_range
            strip.frame_start, strip.frame_end = act.frame_range
            tr.mute = True   # previews and sprites show the still pose

    @property
    def moves(self):
        return bool(self.actions or self.rigs or self.shapes)

    def triangles(self):
        n = 0
        for ob in self.objs:
            for p in ob.data.polygons:
                n += len(p.vertices) - 2
        return n


def _join(obs):
    if len(obs) == 1:
        return obs[0]
    with bpy.context.temp_override(active_object=obs[0], selected_editable_objects=obs, selected_objects=obs):
        bpy.ops.object.join()
    return obs[0]


_ground = None


#: Set to False in a script for things that fly: nothing under them, so no shadow round their middles
GROUND = True


def _bake_ground():
    global _ground
    if _ground is None:
        me = bpy.data.meshes.new('ground')
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=40)
        bm.to_mesh(me)
        bm.free()
        _ground = bpy.data.objects.new('ground', me)
        bpy.context.scene.collection.objects.link(_ground)
        gm = bpy.data.materials.new('ground_mat')
        gm.use_nodes = True
        gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*colour('#7DC65E'), 1)
        gm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
        me.materials.append(gm)
    _ground.location.z = 0 if GROUND else -500
    return _ground


def bake_ao(parts):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 96
    sc.render.bake.target = 'VERTEX_COLORS'
    sc.render.bake.use_selected_to_active = False
    if not sc.world:
        sc.world = bpy.data.worlds.new('world')
    sc.world.light_settings.distance = AO_DISTANCE
    _bake_ground()
    for ob in bpy.data.objects:
        ob.select_set(False)
    for ob in parts:
        me = ob.data
        if 'ao' not in me.color_attributes:
            me.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER')
        me.color_attributes.active_color = me.color_attributes['ao']
        ob.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.bake(type='AO')


def _final_colour(ob):
    np = _np()
    me = ob.data
    n = len(me.loops)
    base = np.empty(n * 4, np.float32)
    ao = np.empty(n * 4, np.float32)
    me.color_attributes['base'].data.foreach_get('color', base)
    me.color_attributes['ao'].data.foreach_get('color', ao)
    a = ao.reshape(-1, 4)[:, 0:1]
    f = AO_FLOOR + (1 - AO_FLOOR) * np.clip(a, 0, 1) ** 0.8
    out = base.reshape(-1, 4).copy()
    out[:, :3] *= f
    out[:, 3] = 1
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    col.data.foreach_set('color', out.reshape(-1))
    me.color_attributes.remove(me.color_attributes['base'])
    me.color_attributes.remove(me.color_attributes['ao'])
    me.color_attributes.active_color = me.color_attributes['Col']
    me.color_attributes.render_color_index = me.color_attributes.active_color_index


# ---------------------------------------------------------------- preview render

# The daytime light from the art direction: the game's own rig (src/core/engine.ts)
VIEWS = {   # name: (direction from the model to the camera, orthographic?)
    '': ((0.47, 0.574, 0.671), False),   # three-quarter: 35 degrees down, 35 to the side
    'front': ((0, 0, 1), True),
    'side': ((1, 0, 0), True),
}


def day_light(sc, sky='#D6EEFF', ground='#F2D7B0', ambient=1.15, sun='#FFF1D6', power=2.4, up=50, left=35):
    """Sky light from above, ground light from below, and one sun. Returns the sun object."""
    if not sc.world:
        sc.world = bpy.data.worlds.new('world')
    w = sc.world
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    bg = nt.nodes.new('ShaderNodeBackground')
    ramp = nt.nodes.new('ShaderNodeMix')
    ramp.data_type = 'RGBA'
    ramp.inputs[6].default_value = (*colour(ground), 1)
    ramp.inputs[7].default_value = (*colour(sky), 1)
    geo = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    up_ = nt.nodes.new('ShaderNodeMapRange')
    up_.inputs['From Min'].default_value = -1
    nt.links.new(geo.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], up_.inputs['Value'])
    nt.links.new(up_.outputs['Result'], ramp.inputs['Factor'])
    nt.links.new(ramp.outputs[2], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = ambient * 0.85   # with the sun, a lit face comes out close to its palette colour
    nt.links.new(bg.outputs[0], out.inputs['Surface'])
    d = bpy.data.lights.new('sun', 'SUN')
    d.energy = power
    d.color = colour(sun)
    d.angle = math.radians(6)
    ob = bpy.data.objects.new('sun', d)
    sc.collection.objects.link(ob)
    a, e = math.radians(left), math.radians(up)
    towards = to_blender((-math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)))
    ob.rotation_euler = towards.to_track_quat('Z', 'Y').to_euler()
    return ob


def picture_settings(sc, size, samples):
    """Clear background and the same colour handling as the game."""
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.view_settings.view_transform = 'Khronos PBR Neutral'
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'


def render(path, coll_root):
    """Preview pictures: <name>.png (three-quarter), <name>_front.png and <name>_side.png."""
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    _link_for_render(True)
    if _ground:
        _ground.hide_render = True   # a clear background, and no green light bounced off the lawn
    pts = [ob.matrix_world @ Vector(c) for ob in coll_root.children_recursive if ob.type == 'MESH' for c in ob.bound_box]
    lo, hi = (Vector([f(p[i] for p in pts) for i in range(3)]) for f in (min, max))
    centre, radius = (lo + hi) / 2, (hi - lo).length / 2
    sun = day_light(sc)
    for name, (view, ortho) in VIEWS.items():
        cam_d = bpy.data.cameras.new('cam')
        cam_d.lens = 50
        cam_d.clip_end = max(500, radius * 8)
        cam = bpy.data.objects.new('cam', cam_d)
        sc.collection.objects.link(cam)
        size = (1600, 900) if not ortho else (600, 600)
        if ortho:
            cam_d.type = 'ORTHO'
            cam_d.ortho_scale = radius * 2.1
        cam.location = centre + to_blender(view).normalized() * radius * (5.4 if not ortho else 6)
        cam.rotation_euler = (centre - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.camera = cam
        picture_settings(sc, size, 16)
        sc.render.filepath = path if not name else path.replace('.png', f'_{name}.png')
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(cam)
    bpy.data.objects.remove(sun)
    _link_for_render(False)


# ---------------------------------------------------------------- export and the runner entry point

def _args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = {'out': None, 'render': None, 'outdir': None, 'renderdir': None, 'only': None, 'lods': '0,1'}
    i = 0
    while i < len(argv):
        k = argv[i].lstrip('-')
        if k in out and i + 1 < len(argv):
            out[k] = argv[i + 1]
            i += 2
        else:
            i += 1
    return out


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global _ground
    _ground = None


def run(build, name, budget=None):
    """Build one model. `budget` is the most triangles the close-up version should have."""
    run_many({name: build}, budget=budget)


def run_many(builds, budget=None, air=()):
    """Build several models from one script: {'bld_shop': build_shop, ...}. `budget` is one number, or one per name.
    `air`: the names of things that float, so the ground makes no shade on them."""
    global GROUND
    a = _args()
    ground = GROUND
    only = a['only'].split(',') if a['only'] else None
    over = []
    for name, build in builds.items():
        if only and name not in only:
            continue
        b = budget.get(name) if isinstance(budget, dict) else budget
        GROUND = ground and name not in air
        out = a['out'] or (a['outdir'] and os.path.join(a['outdir'], name + '.glb'))
        pic = a['render'] or (a['renderdir'] and os.path.join(a['renderdir'], name + '.png'))
        tris = _one(build, name, out, pic, [int(x) for x in a['lods'].split(',')], b)
        if b and tris > b * 1.25:
            over.append(f'{name}: {tris} triangles, budget {b}')
    if over:
        print('OVER BUDGET by more than a quarter. ' + '; '.join(over), flush=True)
        sys.stdout.flush()
        os._exit(3)


def _one(build, name, out, pic, lods, budget):
    reset()
    top = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(top)
    stats = {'name': name, 'tris': {}, 'budget': budget}
    models = []
    for lod in lods:
        for mo in models:
            for ob in mo.root.children_recursive + [mo.root]:
                ob.hide_render = True
        m = Model(name, lod)
        build(m)
        m.finish()
        m.root.parent = top
        stats['tris'][f'lod{lod}'] = m.triangles()
        if lod == 0:
            stats['top'] = sorted(m.cost.items(), key=lambda kv: -kv[1])[:8]
        models.append(m)
    if pic:
        os.makedirs(os.path.dirname(os.path.abspath(pic)), exist_ok=True)
        for i, mo in enumerate(models):
            for ob in mo.root.children_recursive:
                ob.hide_render = i > 0 or ob.name in mo.spares
        render(pic, models[0].root)
    for mo in models:
        for ob in mo.root.children_recursive + [mo.root]:
            ob.hide_render = False
    if out:
        os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        if _ground:
            bpy.data.objects.remove(_ground)
        for ob in bpy.data.objects:
            ob.select_set(False)
        top.select_set(True)
        for ob in top.children_recursive:
            ob.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=out, export_format='GLB', use_selection=True, export_yup=True,
            export_apply=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False,
            export_active_vertex_color_when_no_material=True, export_image_format='WEBP',
            export_image_quality=88, export_texcoords=True, export_normals=True,
            export_materials='EXPORT', export_cameras=False, export_lights=False, export_extras=False,
            export_animations=bool(models[0].actions), export_animation_mode='ACTIONS', export_merge_animation='ACTION', export_force_sampling=True,
            export_optimize_animation_size=True, export_skins=bool(models[0].rigs), export_influence_nb=4,
            export_morph=bool(models[0].shapes), export_morph_normal=True, export_def_bones=False,
        )
    if models[0].actions:
        stats['actions'] = {k: {'loop': a['loop']} for k, a in models[0].actions.items()}
    print('TOYBRICK_STATS ' + json.dumps(stats), flush=True)
    return stats['tris'].get('lod0', 0)

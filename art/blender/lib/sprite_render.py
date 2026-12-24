"""Pictures of toybrick models for the 2D games and the Homework Hub.

A script in art/blender/<area>/sprites/ makes one group of sprites. npm run sprites packs a
group into one picture (@2x and @1x WebP) and one list (.json). See SPRITES.md.

    import sprite_render as sr

    sr.group('coin', light='daytime')
    m = sr.model('coin', build)                       # a toybrick build(m), close-up version
    sr.setup_sprite_scene(128, 0.6, 0.6, angle='front', origin=(0.5, 0.5))
    sr.render_still(m, 'still')
    sr.render_actions(m, {'spin': sr.pose(8, lambda m, i, n: sr.turn(m, 'body', (0, math.tau * i / n, 0)))})
    sr.finish()
"""
import importlib.util
import json
import math
import os
import sys

import bpy
from mathutils import Quaternion, Vector

import toybrick as tb

TILE = 128           # one unit is one game tile: 128 px in the big (@2x) picture
OUTLINE_PX = 3       # at @2x
OUTLINE_ALPHA = 0.6

# From the art direction, section 4. Games pick one; they never invent their own.
LIGHTS = {
    'daytime': {},
    'portrait': dict(sun='#FFD9A8', power=2.0, up=35, left=45),   # a golden sun in a daytime sky
    'golden': dict(sky='#FFC2A1', ground='#C9A7FF', ambient=1.05, sun='#FFD9A8', power=2.0, up=28, left=50),
    'cosy': dict(sky='#FFF1A8', ground='#FFC2A1', ambient=1.0, sun='#FFE2B0', power=1.8, up=55, left=25),
    'underground': dict(sky='#9EE6C9', ground='#C9A7FF', ambient=0.9, sun='#FFF1A8', power=1.5, up=60, left=30),
    'night': dict(sky='#5B3FA8', ground='#2B2F6B', ambient=0.95, sun='#C9D8FF', power=1.5, up=50, left=35),
    'torch': dict(sky='#5B3FA8', ground='#2B2F6B', ambient=0.8, sun='#FFE2B0', power=2.2, up=20, left=20),
    'space': dict(sky='#C9A7FF', ground='#2EC4B6', ambient=0.6, sun='#F4F1FF', power=2.0, up=40, left=45),
}
# Which way the camera looks from. 'side' and 'front' are the same camera: a side-on game's
# characters are modelled facing right (+x), everything else facing the camera (+z).
ANGLES = {'side': (0, 0, 1), 'front': (0, 0, 1), 'three_quarter': (0.47, 0.574, 0.671), 'top': (0, 1, 0),
          'front_high': (0, 0.3, 0.95),   # from the front, looking down a little: into a box or a basket
          'table': (0, 0.643, 0.766),     # looking down at a board game from a chair
          'room': (0, 0.259, 0.966),        # 15 degrees down, into a toy room
          'board': (0, 0.819, 0.574),       # 55 degrees down, standing at the table
          'portrait': (0.171, 0.174, 0.97)}   # 10 degrees round and 10 degrees down

_g = {}


def group(name, light='daytime', cropped=False):
    """Start a group: one packed picture. `light` is one of LIGHTS. `cropped`: pictures may run off their frame (a portrait)."""
    if light not in LIGHTS:
        raise ValueError(f'no light called {light}: {", ".join(LIGHTS)}')
    a = tb._args()
    out = os.path.join(a['outdir'] or '.', name)
    os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if f.endswith('.png') or f == 'group.json':
            os.remove(os.path.join(out, f))
    _g.clear()
    _g.update(name=name, light=light, cropped=cropped, dir=out, frames={}, anims={})


def photo(name, kind, light='daytime', clear=False):
    """Start one whole picture with nothing see-through: public/assets/sprites/<area>/<kind>_<name>.webp,
    listed in pictures.json there with its places. Take it with
    take(m), after setup_sprite_scene(1600, ...). `clear` keeps the see-through background. Its shadows come from the light alone (see plain_shade)."""
    group(name, light, cropped=True)
    _g.update(photo=kind, clear=clear)


def plain_shade(on=True):
    """Leave out the shade painted on each corner. Big flat walls and floors have few corners to paint it on, so
    in a whole room it turns to smudges; the real light makes the shadows there."""
    if not hasattr(tb, '_bake_ao'):
        tb._bake_ao = tb.bake_ao

    def white(parts):
        import numpy as np
        for ob in parts:
            a = ob.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER')
            a.data.foreach_set('color', np.ones(len(ob.data.loops) * 4, np.float32))
    tb.bake_ao = white if on else tb._bake_ao


def take(m, anchors=None, moment=None):
    """The photo. `anchors`: {name: (x, y, z)}, noted as [percent from the left, percent up from the bottom].
    `moment`: ('idle', 0) takes that frame of an action the model was given with m.action()."""
    if moment:
        for tr in _tracks(m, moment[0]):
            tr.mute = False
        bpy.context.scene.frame_set(moment[1])
    _picture(_g['name'])
    if anchors:
        cam, sc = bpy.context.scene.camera, bpy.context.scene
        q = cam.rotation_euler.to_quaternion()
        w, h = _g['px']
        k = max(w, h) / cam.data.ortho_scale
        out = {}
        for n, at in anchors.items():
            p = tb.to_blender(at) - cam.location
            out[n] = [round(50 + 100 * p.dot(q @ Vector((1, 0, 0))) * k / w, 1), round(50 + 100 * p.dot(q @ Vector((0, 1, 0))) * k / h, 1)]
        _g['anchors'] = out


def load(path):
    """Import another art script by path from the calling script, e.g. load('../coin.py').build"""
    here = os.path.dirname(os.path.abspath(sys._getframe(1).f_code.co_filename))
    full = os.path.join(here, path)
    spec = importlib.util.spec_from_file_location('art_' + os.path.basename(path)[:-3], full)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def model(name, build):
    """Build a toybrick model to photograph. The one before it is cleared away."""
    tb.reset()
    m = tb.Model(name, 0)
    build(m)
    m.finish()
    if tb._ground:
        bpy.data.objects.remove(tb._ground)
        tb._ground = None
    tb._link_for_render(True)
    for ob in m.root.children_recursive:
        ob.hide_render = ob.name in m.spares
    # What each part looked like when built, so a pose can start from it
    m.rest = {ob.name: (ob.location.copy(), ob.matrix_basis.to_quaternion(), ob.scale.copy()) for ob in [m.root, *m.root.children_recursive]}
    m.part = {ob.name: ob for ob in m.root.children_recursive}
    m.part['all'] = m.root
    return m


def setup_sprite_scene(frame_px=None, tiles_w=1, tiles_h=1, light=None, angle='side', outline=True, origin=(0.5, 0.0), samples=24):
    """The camera and light for the next pictures.

    frame_px: the width in pixels of a frame at @2x (128 for each tile if left out).
    tiles_w, tiles_h: how much of the world is in the frame, in units.
    origin: where the model's own (0, 0, 0) sits in the frame, from the bottom left (0..1).
    outline: True for the ink line, False for none, or a palette colour for a solid 2 px card edge.
    It becomes the sprite's pivot: the feet for a character, the middle for a coin.
    """
    sc = bpy.context.scene
    w = int(frame_px or tiles_w * TILE)
    h = int(round(w * tiles_h / tiles_w))
    tb.picture_settings(sc, (w, h), samples)
    sc.render.use_persistent_data = True
    for ob in [o for o in bpy.data.objects if o.type in ('LIGHT', 'CAMERA')]:
        bpy.data.objects.remove(ob)
    tb.day_light(sc, **LIGHTS[light or _g['light']])
    cd = bpy.data.cameras.new('cam')
    cd.type = 'ORTHO'
    cd.ortho_scale = max(tiles_w, tiles_h)
    cd.clip_end = 200
    cam = bpy.data.objects.new('cam', cd)
    sc.collection.objects.link(cam)
    view = tb.to_blender(ANGLES[angle]).normalized()
    cam.rotation_euler = view.to_track_quat('Z', 'Y').to_euler()
    q = cam.rotation_euler.to_quaternion()
    right, up = q @ Vector((1, 0, 0)), q @ Vector((0, 1, 0))
    cam.location = view * 50 + right * (0.5 - origin[0]) * tiles_w + up * (0.5 - origin[1]) * tiles_h
    sc.camera = cam
    _g.update(px=(w, h), pivot=(origin[0] * w, (1 - origin[1]) * h), outline=outline)


# ---------------------------------------------------------------- posing

def rest(m):
    for ob in m.root.children_recursive:
        for b in ob.pose.bones if ob.type == 'ARMATURE' else ():
            b.matrix_basis.identity()
    for name, (loc, rot, scale) in m.rest.items():
        ob = m.root if name == m.root.name else m.part[name]
        ob.rotation_mode = 'QUATERNION'
        ob.location, ob.rotation_quaternion, ob.scale = loc, rot, scale


def turn(m, part, rot):
    """Turn a node (or 'all') by radians round its pivot, in game axes."""
    ob = m.part[part]
    T = tb.TO_BLENDER.to_quaternion()
    g = Quaternion((1, 0, 0), rot[0]) @ Quaternion((0, 1, 0), rot[1]) @ Quaternion((0, 0, 1), rot[2])
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = T @ g @ T.inverted()


def move(m, part, by):
    ob = m.part[part]
    ob.location = m.rest[ob.name][0] + tb.to_blender(by)


def scale(m, part, s):
    if isinstance(s, (int, float)):
        s = (s, s, s)
    m.part[part].scale = (s[0], s[2], s[1])


def points(m, places):
    """Note where some places on the model are in every picture from now on, so the game can lay another
    picture there (a face on a screen, a hat): {'face': (node, (x, y, z))}, as built, in game axes.
    Each frame gets {'face': [x, y, rx, ry, ux, uy, f]}: where it is, one unit right and one unit up
    there, all in @2x pixels from the pivot with y down, and how much it faces us (1 fully, below 0 away)."""
    _g['points'] = (m, places)


def _where():
    m, places = _g['points']
    bpy.context.view_layer.update()
    q = bpy.context.scene.camera.rotation_euler.to_quaternion()
    right, up, view = q @ Vector((1, 0, 0)), q @ Vector((0, 1, 0)), q @ Vector((0, 0, 1))
    k = max(_g['px']) / bpy.context.scene.camera.data.ortho_scale
    out = {}
    for name, (node, at) in places.items():
        w = m.part[node].matrix_world
        p = w @ (tb.to_blender(at) - tb.to_blender(m.pivots.get(node, (0, 0, 0))))
        r, u, f = (w.to_3x3() @ tb.to_blender(v) for v in ((1, 0, 0), (0, 1, 0), (0, 0, 1)))
        out[name] = [round(n, 2) for v in (p, r, u) for n in (v.dot(right) * k, -v.dot(up) * k)] + [round(f.normalized().dot(view), 2)]
    return out


def show(m, part, on=True):
    m.part[part].hide_render = not on


def pose(frames, fn, fps=12, loop=True):
    """An animation made by a function: fn(m, i, n) poses frame i of n, starting from the built pose."""
    return {'n': frames, 'fn': fn, 'fps': fps, 'loop': loop}


# ---------------------------------------------------------------- pictures

def _picture(name):
    path = os.path.join(_g['dir'], name + '.png')
    sc = bpy.context.scene
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    if _g['outline'] is True:
        _outline(path)
    elif _g['outline']:
        _outline(path, _g['outline'], 2, 1.0)
    _g['frames'][name] = {'ox': _g['pivot'][0], 'oy': _g['pivot'][1]}
    if _g.get('points'):
        _g['frames'][name]['at'] = _where()


def _outline(path, col='ink', r=OUTLINE_PX, strength=OUTLINE_ALPHA):
    """A soft ink line round the shape. Drawn on the finished picture (not as a second shell
    round the model), so it is the same width everywhere and never shows inside the shape."""
    import numpy as np
    im = bpy.data.images.load(path)
    w, h = im.size
    px = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    a = px[..., 3]
    grown = a.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            k = min(1.0, max(0.0, r + 0.5 - math.hypot(dx, dy)))
            if k <= 0:
                continue
            src = a[max(0, -dy):h - max(0, dy), max(0, -dx):w - max(0, dx)] * k
            dst = grown[max(0, dy):h - max(0, -dy), max(0, dx):w - max(0, -dx)]
            np.maximum(dst, src, out=dst)
    ink = np.array([int(tb.P[col][i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
    under = grown * strength * (1 - a)
    out = a + under
    px[..., :3] = np.where(out[..., None] > 0, (px[..., :3] * a[..., None] + ink * under[..., None]) / np.maximum(out, 1e-6)[..., None], 0)
    px[..., 3] = out
    im.pixels.foreach_set(px.reshape(-1))
    im.filepath_raw = path
    im.file_format = 'PNG'
    im.save()
    bpy.data.images.remove(im)


def render_still(m, name):
    """One picture: <model>_<name>."""
    _picture(f'{m.name}_{name}')


def render_moment(m, action, frame, name):
    """One picture of a frame of an action the model was given with m.action(): <model>_<name>."""
    sc, tracks = bpy.context.scene, _tracks(m, action)
    for tr in tracks:
        tr.mute = False
    at = frame / m.actions[action]['fps'] * tb.FPS
    sc.frame_set(int(at), subframe=at % 1)
    _picture(f'{m.name}_{name}')
    for tr in tracks:
        tr.mute = True
    sc.frame_set(0)
    rest(m)


def render_actions(m, actions, fps=12, loop=True):
    """Animations: <model>_<action>_<nn>.

    Each is pose(frames, fn), or (start, end, step) frames of an action the model was
    given with m.action(): end is included, so for a loop stop one step before the end.
    """
    sc = bpy.context.scene
    for action, a in actions.items():
        key = f'{m.name}_{action}'
        names = []
        if isinstance(a, dict):
            for i in range(a['n']):
                rest(m)
                a['fn'](m, i, a['n'])
                names.append(f'{key}_{i:02d}')
                _picture(names[-1])
            rest(m)
        else:
            tracks = _tracks(m, action)
            for tr in tracks:
                tr.mute = False
            made = m.actions[action]
            for i, f in enumerate(range(a[0], a[1] + 1, a[2])):
                at = f / made['fps'] * tb.FPS
                sc.frame_set(int(at), subframe=at % 1)
                names.append(f'{key}_{i:02d}')
                _picture(names[-1])
            for tr in tracks:
                tr.mute = True
            sc.frame_set(0)
            rest(m)
        _g['anims'][key] = {'frames': names, 'fps': a['fps'] if isinstance(a, dict) else fps, 'loop': a['loop'] if isinstance(a, dict) else loop}


def _tracks(m, action):
    if action not in m.actions:
        raise ValueError(f'{m.name} has no action called {action}')
    out = []
    for ob in m.root.children_recursive:
        for owner in (ob, getattr(ob.data, 'shape_keys', None) if ob.type == 'MESH' else None):
            if owner and owner.animation_data:
                out += [tr for tr in owner.animation_data.nla_tracks if tr.name == action]
    return out


def finish():
    """Write the group's list for scripts/sprites.mjs to pack."""
    with open(os.path.join(_g['dir'], 'group.json'), 'w') as f:
        json.dump({'group': _g['name'], 'cropped': _g['cropped'], 'photo': _g.get('photo'), 'clear': _g.get('clear', False), 'anchors': _g.get('anchors'), 'frames': _g['frames'], 'anims': _g['anims']}, f)
    print('SPRITE_GROUP ' + json.dumps({'group': _g['name'], 'frames': len(_g['frames'])}), flush=True)

"""T1 to T8, P12 and P13: the ground, bricks, ledges, water, crumbling blocks and brambles of each world.

The ground is a set of 47 tiles, one for each way a tile can meet its neighbours. A tile's name is
ground_<mask>: 1 up, 2 up-right, 4 right, 8 down-right, 16 down, 32 down-left, 64 left, 128 up-left, and
a corner only counts when both sides next to it are there too. Every tile is built past the edge of its
picture where it joins another, and the camera cuts it off, so the join never shows."""
import math
import os
import random
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, mix, tube  # noqa: E402

N, NE, E, SE, SO, SW, W, NW = 1, 2, 4, 8, 16, 32, 64, 128
MASKS = sorted({m & ~(0 if m & N and m & E else NE) & ~(0 if m & E and m & SO else SE) & ~(0 if m & SO and m & W else SW) & ~(0 if m & W and m & N else NW) for m in range(256)})
IN = 0.035        # an open side stops this far inside the tile, to leave room for the ink line
OUT = 0.35        # a joined side goes on this far past it
TOP = 0.24        # how thick the grass is

WORLDS = {
    'meadow': dict(light='daytime', top='grass', body='oak', dark='wood', ledge='wood', water='blue', brick='stone', mortar='sand', bush='leaf', berry='pink', crumb='grass'),
    'sands': dict(light='daytime', top='#EBDDBC', body='oak', dark='wood', ledge='terracotta', water='teal', brick='sand', mortar='oak', bush='green', berry='orange', crumb='sand'),
    'frost': dict(light='daytime', top='white', body='glass', dark='sky', ledge='steel', water='blue', brick='white', mortar='sky', bush='#E6F5FF', berry='red', crumb='glass'),
    'jungle': dict(light='daytime', top='green', body='wood', dark='brick_dark', ledge='wood', water='teal', brick='stone', mortar='leaf', bush='leaf', berry='yellow', crumb='oak'),
    'caves': dict(light='underground', top='lilac', body='purple', dark='plum', ledge='lilac', water='teal', brick='lilac', mortar='purple', bush='lilac', berry='teal', crumb='lilac'),
    'sky': dict(light='daytime', top='white', body='cream', dark='lilac', ledge='pink', water='sky', brick='pink', mortar='cream', bush='pink', berry='butter', crumb='white'),
    'castle': dict(light='cosy', top='cream', body='stone', dark='slate', ledge='wood', water='lilac', brick='stone', mortar='slate', bush='leaf', berry='red', crumb='cream'),
    'peak': dict(light='daytime', top='cream', body='lilac', dark='purple', ledge='oak', water='blue', brick='sand', mortar='oak', bush='#E6F5FF', berry='red', crumb='cream'),
}


def outline_of(mask, r=0.14):
    """The shape of the block, as one or more boxes with round corners: (x0, y0, x1, y1), centre 0."""
    lo, hi = -0.5 + IN, 0.5 - IN
    far = 0.5 + OUT
    x0, x1 = -far if mask & W else lo, far if mask & E else hi
    y0, y1 = -far if mask & SO else lo, far if mask & N else hi
    return x0, y0, x1, y1


def rounded(x0, y0, x1, y1, r, n=5):
    pts = []
    for cx, cy, a in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, 1), (x0 + r, y0 + r, 2), (x1 - r, y0 + r, 3)):
        pts += [(cx + r * math.cos((a + k / n) * math.pi / 2), cy + r * math.sin((a + k / n) * math.pi / 2)) for k in range(n + 1)]
    return pts


def slab(m, box, r, depth, z, col, mat, bevel=0.03):
    """A flat block facing us, with its front at z. Ours is anticlockwise, prism wants clockwise."""
    m.prism(rounded(*box, r)[::-1], depth, (0, 0, z - depth / 2), col, mat, bevel=bevel)


def ground(world, mask, extra=0):
    c = WORLDS[world]
    rnd = random.Random(f'{world}{mask}{extra}')

    def build(m):
        x0, y0, x1, y1 = outline_of(mask)
        cuts = [(s, u) for bit, s, u, need in ((NE, 1, 1, N | E), (SE, 1, -1, E | SO), (SW, -1, -1, SO | W), (NW, -1, 1, W | N)) if not mask & bit and mask & need == need]
        if cuts:
            # An inside corner: one shape with that corner left out (overlapping blocks would flicker black)
            e, pts = 0.5 - IN, []
            for (s, u), turn in (((1, 1), 1), ((-1, 1), 0), ((-1, -1), 1), ((1, -1), 0)):
                X, Y = x1 if s > 0 else x0, y1 if u > 0 else y0
                if (s, u) in cuts:
                    a, b = (X, u * e), (s * e, Y)
                    pts += [a, (s * e, u * e), b] if turn else [b, (s * e, u * e), a]
                else:
                    pts.append((X, Y))
            m.prism(pts[::-1], 0.5, (0, 0, 0), c['body'], 'matte', bevel=0)
        else:
            slab(m, (x0, y0, x1, y1), 0.13, 0.5, 0.25, c['body'], 'matte', 0.04)
        inside(m, world, c, rnd, mask)
        if not mask & N:
            top(m, world, c, rnd, x0, x1, extra)
        for s, u in cuts:
            if u > 0:
                # The grass of the tile up there turns the corner here
                x = 0.5 * s
                m.sphere(0.11, (x, 0.5, 0.18), c['top'], 'matte', seg=16, scale=(0.8, 0.7, 0.9))
    return build


def inside(m, world, c, rnd, mask):
    """A few quiet marks, kept away from the edges so they never meet a neighbour's."""
    lo = -0.36
    hi = 0.12 if not mask & N else 0.36
    col = mix(c['body'], c['dark'], 0.5)
    spots = [(-0.24, 0.0), (0.2, 0.14), (0.02, -0.26), (0.27, -0.24), (-0.2, 0.27)]
    rnd.shuffle(spots)
    for x, y in spots[:rnd.choice((2, 3))]:
        if y > hi or y < lo:
            continue
        x, y = x + rnd.uniform(-0.05, 0.05), y + rnd.uniform(-0.05, 0.05)
        if world in ('castle',):
            continue
        if world in ('caves', 'peak', 'frost'):
            r = rnd.uniform(0.05, 0.085)
            m.prism([(x + r * math.cos(TAU * k / 5 + r * 30), y + r * 0.8 * math.sin(TAU * k / 5 + r * 30)) for k in range(5)][::-1], 0.03, (0, 0, 0.255), 'teal' if world == 'caves' and rnd.random() < 0.3 else col, 'shiny' if world != 'peak' else 'matte', bevel=0.01)
        elif world == 'jungle':
            tube(m, [(x - 0.1, y, 0.25), (x, y + 0.03, 0.262), (x + 0.1, y - 0.02, 0.25)], 0.018, col, 'matte', seg=8)
        else:
            m.sphere(rnd.uniform(0.045, 0.075), (x, y, 0.25), col, 'matte', seg=14, scale=(1.3, 0.85, 0.25))
    if world == 'castle':
        # Big flat stones: the lines sit at the same height in every tile
        for y, xs in ((0.0, (0.0,)), (-0.5, (-0.5, 0.5))):
            m.box(1.7, 0.03, 0.02, (0, y, 0.246), col, 'matte', bevel=0.005)
            for x in xs:
                m.box(0.03, 0.5, 0.02, (x, y + 0.25, 0.246), col, 'matte', bevel=0.005)


def top(m, world, c, rnd, x0, x1, extra):
    y1 = 0.5 - IN
    y0 = y1 - TOP
    open_l, open_r = x0 > -0.5, x1 < 0.5
    x0, x1 = x0 - (0.02 if open_l else 0), x1 + (0.02 if open_r else 0)
    col = c['top']
    slab(m, (x0, y0, x1, y1), 0.1, 0.58, 0.29, col, 'matte', 0.05)
    # The edge hangs down in soft scallops: four to a tile, so they line up with next door
    drip = {'frost': (0.13, 0.2, 0.11, 0.16), 'peak': (0.13, 0.18, 0.11, 0.15), 'sky': (0.17, 0.2, 0.18, 0.16), 'castle': None, 'sands': (0.11, 0.13, 0.12, 0.13)}.get(world, (0.15, 0.17, 0.14, 0.16))
    for k in range(-4, 8):
        x = -0.375 + 0.25 * k
        if drip is None or x < x0 + 0.08 or x > x1 - 0.08:
            continue
        m.sphere(0.135, (x, y0 + 0.02, 0.2), col, 'matte', seg=18, scale=(1, drip[k % 4] / 0.135, 0.62))
    light = mix(col, 'white', 0.35)
    if world in ('meadow', 'jungle'):
        for k in range(3):
            x = -0.33 + 0.33 * k + rnd.uniform(-0.05, 0.05)
            m.box(0.12, 0.022, 0.02, (x, y1 - 0.075 - 0.05 * rnd.random(), 0.286), light, 'matte', bevel=0.008)
    if extra == 0 and world != 'castle':
        return
    if world == 'meadow':
        for x, col2 in ((-0.22 if extra == 1 else 0.05, 'white'), (0.24, 'pink' if extra == 1 else 'yellow')):
            y = y1 - 0.12
            for k in range(5):
                a = TAU * k / 5
                m.sphere(0.036, (x + 0.042 * math.cos(a), y + 0.042 * math.sin(a), 0.292), col2, 'matte', seg=10, scale=(1, 1, 0.4))
            m.sphere(0.026, (x, y, 0.3), 'orange' if col2 == 'white' else 'butter', 'matte', seg=10, scale=(1, 1, 0.6))
    elif world == 'sands':
        x = -0.15 if extra == 1 else 0.2
        m.sphere(0.07, (x, y1 - 0.12, 0.288), 'pink' if extra == 1 else 'white', 'toy', seg=16, scale=(1, 0.85, 0.35))
        for k in (-1, 0, 1):
            tube(m, [(x, y1 - 0.17, 0.3), (x + 0.045 * k, y1 - 0.075, 0.302)], 0.007, 'oak', 'matte', seg=6)
        for k in range(3):
            m.sphere(0.016, (0.3 - 0.27 * k + (0.1 if extra == 2 else 0), y1 - 0.18, 0.29), 'oak', 'matte', seg=8)
    elif world == 'jungle':
        for s in (-1, 1):
            m.sphere(0.075, (0.1 * extra - 0.1 + 0.075 * s, y1 - 0.1, 0.292), 'leaf', 'toy', seg=14, scale=(1.3, 0.55, 0.3), rot=(0, 0, 0.5 * s))
        m.sphere(0.03, (0.1 * extra - 0.1, y1 - 0.13, 0.3), 'red', 'shiny', seg=10)
    elif world == 'caves':
        for k, (dx, h) in enumerate(((-0.06, 0.09), (0.02, 0.13), (0.085, 0.08))):
            m.cone(0.035, h, (0.15 * (-1) ** extra + dx, y1 - 0.13, 0.3), 'teal', 'glow', seg=6, rot=(0, 0, -dx * 3))
    elif world in ('frost', 'peak'):
        for k in range(2):
            m.sphere(0.032, (-0.2 + 0.38 * k + 0.05 * extra, y1 - 0.09 - 0.04 * k, 0.285), 'sky' if world == 'frost' else 'butter', 'shiny', seg=10, scale=(1.3, 0.8, 0.4))
    elif world == 'castle':
        for x in (-0.5, 0, 0.5):
            m.box(0.022, TOP - 0.03, 0.02, (x, y1 - TOP / 2, 0.284), mix(col, 'slate', 0.4), 'matte', bevel=0.006)


def brick(world, studs):
    c = WORLDS[world]

    def build(m):
        glow = 'glow' if world == 'caves' else 'toy'
        m.box(0.96, 0.96, 0.42, (0, 0, 0), c['mortar'], 'matte', bevel=0.03)
        for x, y, w in ((-0.245, 0.245, 0.45), (0.245, 0.245, 0.45), (-0.36, -0.245, 0.22), (0.12, -0.245, 0.7)):
            m.box(w, 0.44, 0.12, (x, y, 0.2), c['brick'], 'toy', bevel=0.045)
        if world == 'jungle':
            m.sphere(0.12, (-0.35, 0.43, 0.24), 'leaf', 'matte', seg=14, scale=(1.4, 0.6, 0.4))
        if world == 'caves':
            m.prism([(0.12, -0.16), (0.2, -0.25), (0.12, -0.34), (0.04, -0.25)][::-1], 0.04, (0, 0, 0.27), 'butter', glow, bevel=0.01)
        if studs:
            for x in (-0.24, 0.24):
                m.cyl(0.14, 0.14, 0.1, (x, 0.51, 0), c['brick'], 'toy', seg=22, bevel=0.02)
    return build


def ledge(world, part):
    """A one-way ledge. Its top is at the top of the tile."""
    c = WORLDS[world]

    def build(m):
        x0, x1 = -0.5 + IN if part in ('left', 'one') else -0.85, 0.5 - IN if part in ('right', 'one') else 0.85
        if world in ('sky', 'peak'):
            slab(m, (x0, 0.24, x1, 0.47), 0.1, 0.4, 0.2, 'white', 'matte', 0.05)
            for k in range(-3, 7):
                x = -0.375 + 0.25 * k
                if x0 + 0.08 < x < x1 - 0.08:
                    m.sphere(0.13, (x, 0.24, 0.1), 'white', 'matte', seg=18, scale=(1.05, 0.7 + 0.2 * (k % 2), 0.8))
            return
        slab(m, (x0, 0.2, x1, 0.47), 0.09, 0.4, 0.2, c['ledge'], 'toy', 0.045)
        slab(m, (x0 - 0.0, 0.38, x1 + 0.0, 0.485), 0.045, 0.46, 0.23, mix(c['ledge'], 'white', 0.3) if world != 'jungle' else 'leaf', 'toy', 0.03)
        for s, on in ((-1, part in ('left', 'one')), (1, part in ('right', 'one'))):
            if on:
                m.cyl(0.055, 0.055, 0.1, (0.34 * s, 0.28, 0.22), 'yellow', 'shiny', seg=16, rot=(math.pi / 2, 0, 0), bevel=0.02)
                m.cyl(0.075, 0.05, 0.2, (0.34 * s, 0.12, 0.02), mix(c['ledge'], 'ink', 0.15), 'toy', seg=16, bevel=0.02)
        if part == 'mid':
            m.box(0.024, 0.15, 0.02, (0, 0.285, 0.2), mix(c['ledge'], 'ink', 0.25), 'matte', bevel=0.006)
    return build


def water(world, frame):
    """frame None: deep water. Otherwise the rippling top, `frame` of 4."""
    col = WORLDS[world]['water']

    def build(m):
        if frame is None:
            m.box(1.9, 1.9, 0.2, (0, 0, 0), mix(col, 'ink', 0.08), 'matte', bevel=0)
            return
        ph = TAU * frame / 4
        n = 48
        line = [(-0.9 + 1.8 * k / n, 0.2 + 0.05 * math.sin(TAU * (-0.9 + 1.8 * k / n) + ph)) for k in range(n + 1)]
        m.prism([(-0.9, -0.9), *line, (0.9, -0.9)], 0.2, (0, 0, 0), mix(col, 'ink', 0.08), 'matte', bevel=0)
        tube(m, [(x, y - 0.05, 0.08) for x, y in line], 0.075, col, 'shiny', seg=10)
        tube(m, [(x, y + 0.0, 0.13) for x, y in line], 0.024, mix(col, 'white', 0.75), 'shiny', seg=8)
        for x, y in ((-0.2, -0.12), (0.25, -0.28)):
            tube(m, [(x + 0.03 * math.sin(ph) + dx, y + 0.012 * math.cos(dx * 30), 0.105) for dx in (-0.09, -0.03, 0.03, 0.09)], 0.014, mix(col, 'white', 0.35), 'matte', seg=6)
    return build


def bush(world):
    c = WORLDS[world]
    rnd = random.Random(world)

    def build(m):
        with m.node('bush', (0, -0.5, 0)):
            for x, y, r in ((0, -0.08, 0.33), (-0.24, -0.22, 0.24), (0.24, -0.22, 0.24), (-0.16, 0.14, 0.22), (0.18, 0.12, 0.22)):
                m.sphere(r, (x, y, 0), c['bush'], 'matte', seg=22, scale=(1, 1, 0.75))
            nub = mix(c['bush'], 'white' if world not in ('frost', 'peak') else 'sky', 0.4)
            for k in range(14):
                a = TAU * k / 14 + 0.2
                m.cone(0.05, 0.13, (0.405 * math.cos(a), -0.05 + 0.385 * math.sin(a), 0.05), nub, 'toy', seg=12, rot=(0, 0, a - math.pi / 2))
                m.sphere(0.022, (0.455 * math.cos(a), -0.05 + 0.44 * math.sin(a), 0.05), nub, 'toy', seg=8)
            for x, y in ((-0.13, 0.13), (0.17, 0.05), (-0.2, -0.17), (0.05, -0.18), (0.27, -0.28), (0.02, 0.27)):
                m.sphere(0.03, (x + 0.09, y + 0.05, 0.3), nub, 'toy', seg=8, scale=(1, 1, 1.4))
            for x, y in ((-0.02, 0.05), (-0.27, -0.03), (0.28, -0.1), (-0.08, -0.3), (0.12, 0.24)):
                x, y = x + rnd.uniform(-0.02, 0.02), y + rnd.uniform(-0.02, 0.02)
                m.sphere(0.066, (x, y, 0.27), c['berry'], 'shiny', seg=14)
                m.sphere(0.018, (x - 0.02, y + 0.025, 0.33), 'white', 'shiny', seg=8)
    return build


def crumble(world, stage):
    c = WORLDS[world]
    crack = mix(c['crumb'], 'wood' if world not in ('frost', 'caves', 'sky', 'peak') else 'plum', 0.55)

    def build(m):
        m.box(0.9, 0.9, 0.44, (0, 0, 0), c['crumb'], 'matte', bevel=0.09)
        for x, y in ((-0.28, 0.28), (0.3, 0.12), (-0.12, -0.3)):
            m.sphere(0.035, (x, y, 0.22), mix(c['crumb'], 'white', 0.6), 'matte', seg=10, scale=(1.3, 0.8, 0.3))
        lines = [[(-0.16, 0.44), (-0.05, 0.22), (-0.13, 0.05), (0.02, -0.08)], [(0.44, -0.04), (0.24, -0.1), (0.15, -0.27)], [(-0.43, -0.12), (-0.28, -0.2), (-0.22, -0.43)], [(0.02, -0.08), (0.1, 0.12), (0.28, 0.2)]]
        for ln in lines[:(1, 2, 4)[stage]]:
            tube(m, [(x, y, 0.222) for x, y in ln], 0.016 + 0.005 * stage, crack, 'matte', seg=6)
        if stage == 2:
            for x, y, r in ((-0.4, -0.45, 0.05), (0.18, -0.46, 0.06), (0.4, -0.4, 0.04)):
                m.box(r * 1.5, r * 1.5, r * 1.5, (x, y, 0.2), c['crumb'], 'matte', bevel=0.015, rot=(0.3, 0.4, x * 3))
    return build


def even_out(names):
    """The shade under the grass reaches the bottom of its tile, but not the tile below, and that would
    show as a line. So the bottom half is eased to the colour of deep ground."""
    import bpy
    import numpy as np

    def read(name):
        im = bpy.data.images.load(os.path.join(sr._g['dir'], name + '.png'))
        px = np.empty(im.size[0] * im.size[1] * 4, np.float32)
        im.pixels.foreach_get(px)
        return im, px.reshape(im.size[1], im.size[0], 4)      # row 0 is the bottom
    im, deep = read('ground_255')
    want = np.median(deep[:3, 20:-20, :3], axis=(0, 1))
    bpy.data.images.remove(im)
    for name in names:
        im, px = read(name)
        have = np.median(px[:3, 20:-20, :3], axis=(0, 1))
        k = np.clip(1 - np.arange(px.shape[0]) / (px.shape[0] * 0.6), 0, 1)[:, None, None]
        px[..., :3] *= 1 + (want / np.maximum(have, 1e-3) - 1) * k * k * (3 - 2 * k)
        im.pixels.foreach_set(np.clip(px, 0, 1).reshape(-1))
        im.filepath_raw, im.file_format = os.path.join(sr._g['dir'], name + '.png'), 'PNG'
        im.save()
        bpy.data.images.remove(im)


def pictures(world):
    sr.group(f'tiles-{world}', light=WORLDS[world]['light'], cropped=True)
    # The pivot of every tile is its middle
    def shoot(name, build, outline=True):
        m = sr.model(name, build)
        sr.setup_sprite_scene(128, 1.0, 1.0, angle='front', outline=outline, origin=(0.5, 0.5))
        return m
    for mask in MASKS:
        sr.render_still(shoot('ground', ground(world, mask)), str(mask))
    for mask in (E | SE | SO | SW | W, 255):
        for extra in (1, 2):
            sr.render_still(shoot('ground', ground(world, mask, extra)), f'{mask}_{extra}')
    even_out([n for n in sr._g['frames'] if n.startswith('ground_') and not int(n.split('_')[1]) & N and int(n.split('_')[1]) & SO])
    sr.render_still(shoot('brick', brick(world, False)), 'still')
    for part in ('left', 'mid', 'right', 'one'):
        sr.render_still(shoot('ledge', ledge(world, part)), part)
    for k in range(4):
        sr.render_still(shoot('water', water(world, k), outline=False), f'top_{k:02d}')
    sr._g['anims']['water_top'] = {'frames': [f'water_top_{k:02d}' for k in range(4)], 'fps': 3, 'loop': True}
    sr.render_still(shoot('water', water(world, None), outline=False), 'body')
    m = shoot('thorn', bush(world))
    sr.render_actions(m, {'sway': sr.pose(4, lambda m, i, n: sr.turn(m, 'bush', (0, 0, 0.035 * math.sin(TAU * i / n))), fps=3)})
    for k in range(3):
        sr.render_still(shoot('crumble', crumble(world, k)), str(k))
    sr.finish()

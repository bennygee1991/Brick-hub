"""P1 to P8, P10 and P11: the things that stand in a level. Straight on, so they sit in a row with the tiles."""
import math
import os
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, ease, mix, smile, tube  # noqa: E402

sr.group('props')
TEAL_DARK = mix('teal', 'ink', 0.35)
FOOT = (0.5, 0.0)


# ---- P1 to P4 crates. y runs from 0 to 1, so a crate fills its tile
def crate(side, post, badge):
    def build(m):
        m.box(0.94, 0.94, 0.5, (0, 0.5, 0), side, 'toy', bevel=0.05)
        for y in (0.32, 0.5, 0.68):
            m.box(0.8, 0.018, 0.02, (0, y, 0.246), mix(side, 'ink', 0.3), 'matte', bevel=0.004)
        for x in (-0.435, 0.435):
            m.box(0.13, 1.0, 0.56, (x, 0.5, 0), post, 'toy', bevel=0.04)
        for y in (0.065, 0.935):
            m.box(1.0, 0.13, 0.54, (0, y, 0), post, 'toy', bevel=0.04)
        for x in (-0.435, 0.435):
            for y in (0.065, 0.935):
                m.sphere(0.028, (x, y, 0.285), 'yellow', 'shiny', seg=10, scale=(1, 1, 0.6))
        with m.node('badge', (0, 0.5, 0.26)):
            badge(m)
    return build


def star_badge(m):
    m.star(0.27, 0.13, (0, 0.49, 0.29), 'yellow', 'butter', 'shiny')


def feather_badge(m):
    m.sphere(0.2, (0.02, 0.54, 0.27), 'yellow', 'shiny', seg=20, scale=(0.55, 1.35, 0.35), rot=(0, 0, -0.55))
    tube(m, [(-0.16, 0.25, 0.3), (-0.05, 0.42, 0.34), (0.11, 0.7, 0.33)], 0.02, 'orange', 'shiny', seg=8)


def used_badge(m):
    for s in (-1, 1):
        m.sphere(0.042, (0.13 * s, 0.57, 0.265), 'brick_dark', 'matte', seg=12, scale=(0.9, 1.2, 0.5))
    smile(m, 0, 0.38, 0.268, 0.15, 0.07, 0.024, 'brick_dark')


def dots_badge(m):
    for x, y in ((-0.13, 0.62), (-0.07, 0.715), (0.03, 0.745), (0.125, 0.69), (0.13, 0.585), (0.055, 0.5), (0.0, 0.415), (0.0, 0.26)):
        m.sphere(0.042, (x, y, 0.255), 'white', 'shiny', seg=12, scale=(1, 1, 0.6))


def bump(m, i, n):
    sr.move(m, 'all', (0, (0.1, 0.17, 0.05, 0)[i], 0)); sr.scale(m, 'all', ((0.98, 1.03, 1.05, 1)[i], (1.03, 1.0, 0.94, 1)[i], 1))


def appear(m, i, n):
    k = (0.35, 0.8, 1.1, 1)[i]
    sr.scale(m, 'all', k); sr.move(m, 'all', (0, 0.5 - 0.5 * k, 0))


for name, side, post, badge, acts in (
        ('crate_gem', 'orange', 'oak', star_badge, {'bump': sr.pose(4, bump, fps=14, loop=False)}),
        ('crate_cap', 'teal', 'oak', feather_badge, {'bump': sr.pose(4, bump, fps=14, loop=False)}),
        ('crate_used', 'oak', 'oak', used_badge, {}),
        ('crate_secret', 'lilac', 'oak', dots_badge, {'appear': sr.pose(4, appear, fps=14, loop=False)})):
    m = sr.model(name, crate(side, post, badge))
    sr.setup_sprite_scene(168, 1.31, 1.31, angle='front', outline=True, origin=(0.5, 0.08))
    if name == 'crate_used':
        sr.scale(m, 'all', (1, 0.97, 1))
    sr.render_still(m, 'still')
    if acts:
        sr.render_actions(m, acts)


# ---- P5 spring: a toy mushroom to bounce on
def spring(m):
    m.cyl(0.4, 0.44, 0.12, (0, 0.06, 0), 'oak', 'toy', seg=30, bevel=0.03)
    with m.node('top', (0, 0.1, 0)):
        m.lathe([(0.17, 0.1), (0.15, 0.25), (0.19, 0.4)], (0, 0, 0), 'cream', 'toy', seg=24, sharp=80)
        m.lathe([(0.2, 0.36), (0.44, 0.4), (0.475, 0.47), (0.4, 0.6), (0.24, 0.69), (0.03, 0.71)], (0, 0, 0), 'red', 'shiny', seg=32, sharp=80)
        for x, y, r in ((-0.24, 0.545, 0.075), (0.05, 0.585, 0.09), (0.3, 0.52, 0.062), (0.17, 0.665, 0.045), (-0.1, 0.675, 0.05)):
            z = math.sqrt(max(0, 0.45 ** 2 - x * x)) * (1 - 0.9 * max(0, y - 0.5) / 0.25)
            m.sphere(r, (x, y, z), 'white', 'toy', seg=14, scale=(1, 0.85, 0.4), rot=(-0.6, x * 1.6, 0))


m = sr.model('spring', spring)
sr.setup_sprite_scene(168, 1.31, 1.31, angle='front', origin=(0.5, 0.08))
sr.render_still(m, 'still')
sr.render_actions(m, {'squash': sr.pose(4, lambda m, i, n: sr.scale(m, 'top', ((1.12, 1.0, 0.96, 1)[i], (0.5, 0.85, 1.18, 1)[i], (1.12, 1, 0.96, 1)[i])), fps=16, loop=False)})


# ---- P6 flag
def cloth(phase, out):
    """A pennant in the wind. `out` 0 is furled against the pole."""
    def build(m):
        with m.node('cloth', (0.05, 1.7, 0)):
            verts, faces, n = [], [], 14
            for s in (0.028, -0.028):
                for i in range(n + 1):
                    t = i / n
                    x = 0.05 + 0.86 * t * out
                    z = 0.09 * out * math.sin(phase + t * 6) * t
                    droop = (1 - out) * t * 0.72
                    h = 0.29 * (1 - t) + 0.02
                    mid = 1.6 - droop + 0.045 * out * math.sin(phase + t * 5) * t
                    verts += [(x, mid + h, z + s), (x, mid - h, z + s)]
            k = 2 * (n + 1)
            for i in range(n):
                a = 2 * i
                faces += [(a + 1, a + 3, a + 2, a), (k + a, k + a + 2, k + a + 3, k + a + 1), (a, a + 2, k + a + 2, k + a), (a + 1, k + a + 1, k + a + 3, a + 3)]
            faces += [(0, k, k + 1, 1), (2 * n, 2 * n + 1, k + 2 * n + 1, k + 2 * n)]
            m.solid(verts, faces, col='silver' if out < 0.3 else 'green', mat='fabric')
            if out > 0.5:
                x = 0.05 + 0.86 * 0.26 * out
                m.star(0.13, 0.05, (x, 1.6 + 0.045 * math.sin(phase + 1.3) * 0.26, 0.04 + 0.09 * math.sin(phase + 1.56) * 0.26), 'yellow', 'orange', 'shiny')
    return build


def pole(m, on=True):
    m.cyl(0.17, 0.2, 0.09, (0, 0.045, 0), 'wood', 'toy', seg=22, bevel=0.03)
    m.cyl(0.05, 0.055, 1.95, (0, 0.98, 0), 'oak', 'toy', seg=16, bevel=0.01)
    m.sphere(0.095, (0, 2.0, 0), 'yellow', 'shiny', seg=20)


def flag(phase, out):
    def build(m):
        pole(m); cloth(phase, out)(m)
        if out < 0.3:
            for y in (1.78, 1.5):
                m.torus(0.085, 0.022, (0.04, y, 0), 'red', 'fabric', seg=16, rseg=8, rot=(math.pi / 2, 0, 0))
    return build


def one(name, builds, action, fps, loop):
    """A little film where each frame is its own model."""
    for i, b in enumerate(builds):
        m = sr.model(name, b)
        sr.setup_sprite_scene(*FRAME[name], angle='front', origin=ORIGIN[name])
        sr.render_still(m, f'{action}_{i:02d}')
    sr._g['anims'][f'{name}_{action}'] = {'frames': [f'{name}_{action}_{i:02d}' for i in range(len(builds))], 'fps': fps, 'loop': loop}


FRAME = {'flag': (272, 2.12, 2.4)}
ORIGIN = {'flag': (0.42, 0.06)}
m = sr.model('flag', flag(0, 0.12))
sr.setup_sprite_scene(*FRAME['flag'], angle='front', origin=ORIGIN['flag'])
sr.render_still(m, 'down')
one('flag', [flag(k * 1.0, ease((k + 1) / 6) * (1.06 if k == 4 else 1)) for k in range(6)], 'unfurl', 12, False)
one('flag', [flag(-TAU * k / 6, 1) for k in range(6)], 'wave', 8, True)


# ---- P7 the way out
def gate(m):
    for s in (-1, 1):
        m.cyl(0.21, 0.24, 0.16, (1.12 * s, 0.08, 0), 'wood', 'toy', seg=24, bevel=0.04)
        m.cyl(0.14, 0.15, 2.0, (1.12 * s, 1.08, 0), 'oak', 'toy', seg=22, bevel=0.04)
        m.torus(0.15, 0.035, (1.12 * s, 0.5, 0), 'orange', 'toy', seg=22, rseg=8, rot=(math.pi / 2, 0, 0))
        m.sphere(0.17, (1.12 * s, 2.2, 0), 'yellow', 'shiny', seg=20)
    tube(m, [(1.12 * math.cos(a), 2.02 + 0.52 * math.sin(a), 0) for a in [math.pi * k / 24 for k in range(25)]], 0.12, 'wood', 'toy', seg=14)
    with m.node('banner', (0, 2.42, 0.1)):
        pts = [(-0.62, 0.17), (0.62, 0.17), (0.62, -0.32), (0.31, -0.2), (0, -0.36), (-0.31, -0.2), (-0.62, -0.32)]
        m.prism([(x, y + 2.42) for x, y in pts][::-1], 0.07, (0, 0, 0.14), 'orange', 'fabric', bevel=0.02)
        m.cyl(0.19, 0.19, 0.04, (0, 2.4, 0.19), 'white', 'toy', seg=26, rot=(math.pi / 2, 0, 0), bevel=0.012)
        m.sphere(0.1, (0, 2.38, 0.2), 'orange', 'toy', seg=18, scale=(1.1, 0.9, 0.4))
        for s in (-1, 1):
            m.cone(0.032, 0.08, (0.065 * s, 2.485, 0.2), 'orange', 'toy', seg=10)
            m.sphere(0.017, (0.045 * s, 2.4, 0.243), 'ink', 'shiny', seg=8)
    with m.node('bell', (0, 1.98, 0)):
        tube(m, [(0, 2.44, -0.02), (0, 1.95, 0)], 0.022, 'red', 'fabric', seg=8)
        m.lathe([(0.24, 1.48), (0.2, 1.54), (0.17, 1.7), (0.13, 1.82), (0.02, 1.86)], (0, 0, 0), 'yellow', 'shiny', seg=26, sharp=80)
        m.torus(0.225, 0.03, (0, 1.49, 0), 'orange', 'shiny', seg=26, rseg=8, rot=(math.pi / 2, 0, 0))
        m.sphere(0.06, (0, 1.43, 0), 'orange', 'shiny', seg=14)
    for k in range(4):
        s = 1 if k % 2 else -1
        with m.node(f'arc{k}', (0, 1.62, 0)):
            r = 0.4 + 0.15 * (k // 2)
            tube(m, [(s * r * math.cos(a), 1.62 + r * math.sin(a), 0.05) for a in [-0.45 + 0.9 * j / 8 for j in range(9)]], 0.026, 'yellow', 'glow', seg=8)
    m.spare('arc0', 'arc1', 'arc2', 'arc3')


m = sr.model('exit_gate', gate)
sr.setup_sprite_scene(384, 3.05, 3.05, angle='front', origin=(0.5, 0.03))


def ripple(m, i, n, ring=False):
    a = TAU * i / n
    sr.turn(m, 'banner', (0.12 * math.sin(a), 0, 0.02 * math.cos(a)))
    sr.turn(m, 'bell', (0, 0, (0.5 if ring else 0.05) * math.sin(a)))
    for k in range(4):
        sr.show(m, f'arc{k}', ring and i % 3 != 0 and (k // 2 == 0 or i % 3 == 2))


sr.render_actions(m, {'idle': sr.pose(4, ripple, fps=4), 'ring': sr.pose(6, lambda m, i, n: ripple(m, i, n, True), fps=10)})


# ---- P8 Clue Stone
def stone(m):
    m.sphere(0.5, (0, 0.56, 0), 'stone', 'matte', seg=28, scale=(0.86, 1.24, 0.6))
    m.sphere(0.3, (-0.3, 0.13, 0.1), 'stone', 'matte', seg=18, scale=(0.8, 0.5, 0.7))
    m.sphere(0.24, (0.33, 0.1, 0.12), 'stone', 'matte', seg=18, scale=(0.9, 0.5, 0.7))
    m.sphere(0.12, (-0.33, 0.24, 0.24), 'leaf', 'matte', seg=12, scale=(1.5, 0.5, 0.8))
    m.sphere(0.09, (0.3, 0.2, 0.26), 'green', 'matte', seg=12, scale=(1.6, 0.5, 0.8))
    lid = lambda k, s: [(-0.25 + 0.5 * j / 14, s * k * 0.17 * math.sin(math.pi * j / 14)) for j in range(15)]
    with m.node('eye', (0, 0.72, 0.28)):
        m.prism([(x, 0.72 + y) for x, y in lid(1, 1) + lid(1, -1)[::-1][1:-1]][::-1], 0.05, (0, 0, 0.29), TEAL_DARK, 'shiny', bevel=0.012)
        m.prism([(x * 0.82, 0.72 + y * 0.78) for x, y in lid(1, 1) + lid(1, -1)[::-1][1:-1]][::-1], 0.05, (0, 0, 0.305), 'mint', 'shiny', bevel=0.01)
        m.sphere(0.1, (0, 0.72, 0.325), 'teal', 'shiny', seg=18, scale=(1, 1, 0.35))
        m.sphere(0.055, (0, 0.72, 0.352), 'ink', 'shiny', seg=14, scale=(1, 1, 0.35))
        m.sphere(0.024, (-0.03, 0.755, 0.37), 'white', 'shiny', seg=8)
    smile(m, 0, 0.44, 0.292, 0.1, 0.045, 0.016, TEAL_DARK)
    for k, (x, y) in enumerate(((-0.42, 1.05), (0.44, 0.98), (0.34, 1.2))):
        with m.node(f'sp{k}', (x, y, 0.3)):
            m.prism([(x + (0.085 if j % 2 == 0 else 0.026) * math.cos(TAU * j / 8), y + (0.085 if j % 2 == 0 else 0.026) * math.sin(TAU * j / 8)) for j in range(8)], 0.03, (0, 0, 0.3), 'mint', 'glow', bevel=0.005)
    m.spare('sp0', 'sp1', 'sp2')


m = sr.model('clue_stone', stone)
sr.setup_sprite_scene(184, 1.2, 1.42, angle='front', origin=(0.5, 0.05))


def stone_idle(m, i, n):
    for k in range(3):
        sr.show(m, f'sp{k}', False)
    sr.scale(m, 'eye', (1, 0.12 if i == 3 else 1, 1))


def stone_glow(m, i, n):
    for k in range(3):
        sr.show(m, f'sp{k}', (i + k) % 3 != 2); sr.scale(m, f'sp{k}', 0.7 + 0.5 * math.sin(TAU * i / n + k * 2))
    sr.scale(m, 'eye', 1.1 + 0.05 * math.sin(TAU * i / n))


sr.render_actions(m, {'idle': sr.pose(4, stone_idle, fps=1.5), 'glow': sr.pose(6, stone_glow, fps=8)})


# ---- P10 signpost
def signpost(m):
    m.cyl(0.17, 0.2, 0.09, (0, 0.045, 0), 'wood', 'toy', seg=20, bevel=0.03)
    m.cyl(0.06, 0.065, 1.2, (0, 0.62, 0), 'oak', 'toy', seg=16, bevel=0.02)
    arrow = [(-0.46, 0.27), (0.24, 0.27), (0.52, 0), (0.24, -0.27), (-0.46, -0.27)]
    for k, col, z, dep in ((1.0, 'wood', 0.08, 0.1), (0.86, 'cream', 0.12, 0.08)):
        m.prism([(x * k, 1.02 + y * k) for x, y in arrow][::-1], dep, (0, 0, z), col, 'toy', bevel=0.025)
    x, y, z = -0.18, 1.0, 0.175
    m.sphere(0.07, (x + 0.02, y + 0.1, z), 'teal', 'toy', seg=14, scale=(1, 1, 0.4))
    m.sphere(0.1, (x + 0.02, y + 0.15, z), 'teal', 'toy', seg=14, scale=(1.15, 0.22, 0.4))
    tube(m, [(x + 0.01, y + 0.04, z), (x - 0.02, y - 0.06, z)], 0.045, 'teal', 'toy', seg=10)
    for p in ([(x - 0.02, y - 0.06, z), (x + 0.07, y - 0.11, z), (x + 0.06, y - 0.17, z)], [(x - 0.02, y - 0.06, z), (x - 0.08, y - 0.13, z), (x - 0.14, y - 0.12, z)],
              [(x, y + 0.03, z), (x + 0.09, y - 0.01, z)], [(x, y + 0.03, z), (x - 0.09, y + 0.0, z)]):
        tube(m, p, 0.022, 'teal', 'toy', seg=8)
    tube(m, [(0.03, y, z), (0.24, y, z)], 0.032, 'leaf', 'toy', seg=8)
    m.prism([(0.2, y + 0.11), (0.34, y), (0.2, y - 0.11)][::-1], 0.05, (0, 0, z), 'leaf', 'toy', bevel=0.015)


m = sr.model('signpost', signpost)
sr.setup_sprite_scene(184, 1.25, 1.42, angle='front', origin=(0.45, 0.05))
sr.render_still(m, 'still')


# ---- P11 moving ledges. The top is at y = 0
def ledge(theme, body, trim):
    def build(m):
        if theme in ('sky', 'peak'):
            for x, r in ((-1.2, 0.24), (-0.65, 0.3), (0, 0.32), (0.65, 0.3), (1.2, 0.24)):
                m.sphere(r, (x, -0.2, 0), body, 'matte', seg=22, scale=(1.5, 0.62, 0.8))
            m.box(2.8, 0.1, 0.4, (0, -0.06, 0), 'white', 'matte', bevel=0.045)
            return
        m.box(3.0, 0.24, 0.44, (0, -0.14, 0), body, 'toy', bevel=0.1)
        m.box(2.96, 0.09, 0.5, (0, -0.045, 0), trim, 'glow' if theme == 'caves' else 'toy', bevel=0.04)
        for s in (-1, 1):
            m.sphere(0.13, (1.12 * s, -0.3, 0.05), trim if theme != 'frost' else 'silver', 'toy', seg=16, scale=(1.5, 0.6, 0.7), rot=(0, 0, 0.35 * s))
            m.sphere(0.04, (1.3 * s, -0.15, 0.22), 'yellow', 'shiny', seg=10)
            m.sphere(0.04, (0.5 * s, -0.15, 0.22), 'yellow', 'shiny', seg=10)
        if theme == 'jungle':
            m.sphere(0.2, (0.9, -0.2, 0.22), 'leaf', 'toy', seg=14, scale=(1.3, 0.55, 0.3), rot=(0, 0, 0.5))
        if theme == 'frost':
            for x in (-1.0, -0.3, 0.45, 1.1):
                m.sphere(0.09, (x, -0.12, 0.2), 'white', 'matte', seg=12, scale=(1, 1.4, 0.5))
    return build


for theme, body, trim in (('meadow', 'oak', 'green'), ('sands', 'terracotta', 'sand'), ('frost', 'steel', 'white'), ('jungle', 'wood', 'leaf'), ('caves', 'purple', 'lilac'), ('sky', 'pink', 'white'), ('castle', 'oak', 'orange'), ('peak', 'lilac', 'white')):
    m = sr.model(f'ledge_{theme}', ledge(theme, body, trim))
    sr.setup_sprite_scene(416, 3.25, 0.75, angle='front', origin=(0.5, 0.8))
    sr.render_still(m, 'still')
sr.finish()

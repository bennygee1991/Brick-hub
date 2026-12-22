"""C1 to C6 and H6: what Wren collects, and Flicker the firefly."""
import math
import os
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, eyes, mix, smile, tube  # noqa: E402

sr.group('things')
MID = (0.5, 0.5)
spin = lambda n=8: sr.pose(n, lambda m, i, n: sr.turn(m, 'all', (0, TAU * i / n, 0)), fps=10)


# ---- C1 gem: eight fat facets
def gem(m):
    m.lathe([(0.03, -0.25), (0.05, -0.245), (0.205, 0.03), (0.2, 0.06)], (0, 0, 0), 'teal', 'shiny', seg=8, sharp=5, ends=(True, False))
    m.lathe([(0.2, 0.06), (0.12, 0.185)], (0, 0, 0), mix('teal', 'sky', 0.75), 'shiny', seg=8, sharp=5, ends=(False, False))
    m.lathe([(0.12, 0.185), (0.1, 0.2)], (0, 0, 0), 'white', 'shiny', seg=8, sharp=5, ends=(False, True))
    m.box(0.04, 0.1, 0.02, (-0.07, 0.0, 0.17), 'white', 'shiny', bevel=0.008, rot=(-0.55, -0.4, 0.3))


g = sr.model('gem', gem)
sr.setup_sprite_scene(80, 0.62, 0.62, angle='front', origin=MID)
sr.render_actions(g, {'spin': sr.pose(6, lambda m, i, n: sr.turn(m, 'all', (0.12, TAU / 8 * i / n * 1.0, 0)), fps=10)})


# ---- C2 Dragon Scale: a fat rounded shield
def shield(k):
    pts = []
    for i in range(40):
        a = TAU * i / 40
        x, y = math.sin(a), math.cos(a)
        w = 0.25 * (1 - 0.12 * y - 0.1 * y * y)
        pts.append((x * w * k, (y * 0.3 - (0.03 if y < -0.8 else 0)) * k))
    return pts[::-1]


def scale(m, body='orange', rim='red'):
    m.prism(shield(1.0), 0.13, (0, 0, 0), rim, 'shiny', bevel=0.045)
    m.prism(shield(0.8), 0.17, (0, 0, 0), body, 'shiny', bevel=0.04)
    for s in (-1, 1):
        tube(m, [((0.022 + 0.0125 * a) * math.cos(a + 0.6), -0.075 + (0.022 + 0.0125 * a) * math.sin(a + 0.6), s * 0.088) for a in [7.2 * k / 26 for k in range(27)]], 0.014, rim, 'shiny', seg=8)
    m.sphere(0.034, (-0.075, 0.13, 0.083), 'white', 'shiny', seg=10, scale=(0.8, 1.7, 0.4), rot=(0, 0, -0.35))
    with m.node('shine', (0, 0, 0)):
        tube(m, [(0.06 + 0.055 * math.cos(a), 0.02 + 0.14 * math.sin(a), 0.082) for a in [-0.2 + 1.5 * k / 8 for k in range(9)]], 0.02, 'butter', 'shiny', seg=8)


s = sr.model('dragon_scale', scale)
sr.setup_sprite_scene(112, 0.8, 0.8, angle='front', origin=MID)


def rock(m, i, n):
    a = TAU * i / n
    sr.turn(m, 'all', (0, 0.42 * math.sin(a), 0.05 * math.cos(a)))
    sr.move(m, 'shine', (-0.03 * math.sin(a), 0.02 * math.cos(a), 0))


sr.render_actions(s, {'shine': sr.pose(8, rock, fps=8)})
sr.render_still(s, 'still')


# ---- C3 Star Shard
def shard(m):
    m.star(0.29, 0.16, (0, 0, 0), 'yellow', 'orange', 'shiny')
    m.sphere(0.035, (-0.06, 0.1, 0.095), 'white', 'shiny', seg=10, scale=(1.5, 0.8, 0.4), rot=(0, 0, 0.6))
    for k in range(4):
        x, y = ((-0.3, 0.27), (0.32, 0.2), (0.28, -0.27), (-0.29, -0.22))[k]
        with m.node(f'tw{k}', (x, y, 0.02)):
            m.prism([(x + p, y + q) for p, q in four(0.075)], 0.03, (0, 0, 0.02), 'white', 'glow', bevel=0.005)


def four(r):
    out = []
    for k in range(8):
        a, d = TAU * k / 8, r if k % 2 == 0 else r * 0.3
        out.append((d * math.cos(a), d * math.sin(a)))
    return out


s = sr.model('star_shard', shard)
sr.setup_sprite_scene(128, 0.98, 0.98, angle='front', origin=MID)


def twinkle(m, i, n):
    a = TAU * i / n
    sr.turn(m, 'all', (0, 0.35 * math.sin(a), 0.08 * math.sin(a)))
    for k in range(4):
        sr.scale(m, f'tw{k}', max(0.15, 0.5 + 0.6 * math.sin(a + k * TAU / 4)))


sr.render_actions(s, {'twinkle': sr.pose(8, twinkle, fps=8)})


# ---- C4 Dragon Coin: Ember's smiling head on a thick coin
def coin(m):
    m.cyl(0.4, 0.4, 0.12, (0, 0, 0), 'yellow', 'shiny', seg=40, rot=(math.pi / 2, 0, 0), bevel=0.04)
    for f in (1, -1):
        turn = (0, 0 if f > 0 else math.pi, 0)
        m.torus(0.34, 0.026, (0, 0, 0.056 * f), 'orange', 'shiny', seg=40, rseg=8)
        def at(x, y, z):
            return (x * f, y, z * f)
        m.sphere(0.185, at(0, -0.03, 0.05), 'oak', 'shiny', seg=24, scale=(1.12, 0.92, 0.3))
        m.sphere(0.105, at(0, -0.1, 0.085), 'oak', 'shiny', seg=20, scale=(1.35, 0.72, 0.4))
        for k in (-1, 1):
            m.cone(0.05, 0.13, at(k * 0.105, 0.155, 0.055), 'oak', 'shiny', seg=16, rot=(0, 0, -0.35 * k * f))
            m.sphere(0.034, at(k * 0.08, 0.02, 0.108), 'ink', 'shiny', seg=12, scale=(0.85, 1.2, 0.4))
            m.sphere(0.012, at(k * 0.035, -0.07, 0.125), 'wood', 'matte', seg=8)
        tube(m, [at(0.085 * k, -0.125 + 0.03 * k * k, 0.125 - 0.012 * k * k) for k in [j / 4 - 1 for j in range(9)]], 0.012, 'ink', 'matte', seg=8)
        del turn


c = sr.model('dragon_coin', coin)
sr.setup_sprite_scene(136, 0.98, 0.98, angle='front', origin=MID)
sr.render_actions(c, {'spin': spin()})
sr.render_still(c, 'still')


def socket(m):
    m.torus(0.36, 0.05, (0, 0, 0), 'silver', 'toy', seg=40, rseg=10)


c = sr.model('dragon_coin', socket)
sr.setup_sprite_scene(136, 0.98, 0.98, angle='front', origin=MID)
sr.render_still(c, 'socket')


# ---- C5 Feather Cap: a big soft golden feather
def feather(m):
    quill = [(0.0, 0.0), (0.012, 0.16), (0.05, 0.34), (0.13, 0.52), (0.24, 0.66)]
    pts = [(-0.02, 0.1), (-0.11, 0.2), (-0.135, 0.33), (-0.09, 0.47), (0.02, 0.61), (0.14, 0.7), (0.25, 0.73), (0.3, 0.7), (0.29, 0.6), (0.24, 0.47), (0.17, 0.33), (0.1, 0.2), (0.04, 0.1)]
    m.prism(soft(pts)[::-1], 0.09, (0, 0, 0), 'yellow', 'shiny', bevel=0.035)
    tube(m, [(x, y, z) for z in (0.045,) for x, y in soft(quill, False)], 0.02, 'orange', 'shiny', seg=8)
    for t, w in ((0.24, -0.09), (0.36, -0.1), (0.48, -0.09)):
        x = 0.012 + (t - 0.16) * 0.3
        tube(m, [(x, t, 0.05), (x + w * 0.55, t + 0.045, 0.048), (x + w, t + 0.055, 0.04)], 0.011, 'butter', 'shiny', seg=6)
        tube(m, [(x + 0.01, t, 0.05), (x + 0.07, t + 0.02, 0.048), (x + 0.115, t + 0.015, 0.04)], 0.011, 'butter', 'shiny', seg=6)


def soft(pts, closed=True, n=5):
    """A smooth line through the points."""
    out, k = [], len(pts)
    P = lambda i: pts[i % k] if closed else pts[max(0, min(k - 1, i))]
    for i in range(k if closed else k - 1):
        a, b, c, d = P(i - 1), P(i), P(i + 1), P(i + 2)
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3) for p, q, r, s in zip(a, b, c, d)))
    return out if closed else out + [pts[-1]]


f = sr.model('feather_cap', feather)
sr.setup_sprite_scene(112, 0.72, 0.94, angle='front', origin=(0.36, 0.09))
sr.render_actions(f, {'float': sr.pose(6, lambda m, i, n: (sr.turn(m, 'all', (0, 0.35 * math.sin(TAU * i / n), 0.12 * math.sin(TAU * i / n))), sr.move(m, 'all', (0, 0.025 * math.cos(TAU * i / n), 0))), fps=8)})
sr.setup_sprite_scene(112, 1.0, 1.0, angle='front', origin=(0.7, 0.15))
sr.scale(f, 'all', (-1, 1, 1))
sr.render_still(f, 'worn')      # lies back over the brim, behind a Wren who faces right


# ---- C6 Golden Acorn
def acorn(m):
    m.sphere(0.19, (0, -0.06, 0), 'yellow', 'shiny', seg=24, scale=(1, 1.12, 1))
    m.cone(0.05, 0.08, (0, -0.285, 0), 'orange', 'shiny', seg=16, rot=(math.pi, 0, 0))
    m.lathe([(0.205, 0.0), (0.225, 0.02), (0.21, 0.085), (0.14, 0.155), (0.03, 0.18)], (0, 0, 0), 'oak', 'matte', seg=28, sharp=80)
    for k in range(10):
        for s in (-1, 1):
            a = TAU * k / 10
            tube(m, [(r * math.sin(a + s * t), y, r * math.cos(a + s * t)) for r, y, t in ((0.223, 0.03, 0), (0.205, 0.095, 0.22), (0.14, 0.158, 0.45))], 0.009, 'wood', 'matte', seg=6)
    tube(m, [(0, 0.17, 0), (0.01, 0.22, 0), (0.035, 0.26, 0)], 0.022, 'wood', 'matte', seg=8)
    m.sphere(0.03, (-0.085, 0.0 - 0.03, 0.165), 'white', 'shiny', seg=10, scale=(0.8, 1.6, 0.5), rot=(0, -0.45, -0.1))
    for s in (-1, 1):
        m.sphere(0.017, (s * 0.055, -0.07, 0.18), 'ink', 'shiny', seg=10)
    smile(m, 0, -0.125, 0.186, 0.035, 0.018, 0.008)


a = sr.model('golden_acorn', acorn)
sr.setup_sprite_scene(96, 0.66, 0.72, angle='front', origin=(0.5, 0.5))
sr.render_actions(a, {'wobble': sr.pose(6, lambda m, i, n: sr.turn(m, 'all', (0, 0.2 * math.cos(TAU * i / n), 0.16 * math.sin(TAU * i / n))), fps=8)})


# ---- H6 Flicker. The soft glow round him is drawn by the game
def flicker(m):
    m.sphere(0.155, (-0.03, -0.075, -0.05), 'butter', 'jelly', seg=22, scale=(1.05, 1.0, 1))
    m.torus(0.1, 0.016, (0.03, 0.0, -0.02), 'yellow', 'jelly', seg=20, rseg=8, rot=(math.pi / 2 - 0.4, 0, 0.6))
    m.sphere(0.075, (0.04, 0.02, 0.02), 'ink', 'shiny', seg=16)
    with m.node('head', (0.07, 0.06, 0.05)):
        m.sphere(0.125, (0.07, 0.095, 0.05), 'ink', 'shiny', seg=22, scale=(1.05, 0.96, 1))
        for s in (-1, 1):
            m.sphere(0.052, (0.075 + s * 0.054, 0.1, 0.145), 'white', 'shiny', seg=14, scale=(0.95, 1.2, 0.5), rot=(0, 0.3 * s, 0))
            m.sphere(0.03, (0.082 + s * 0.054, 0.098, 0.166), 'ink', 'shiny', seg=12, scale=(0.95, 1.2, 0.5))
            m.sphere(0.013, (0.074 + s * 0.054, 0.113, 0.18), 'white', 'shiny', seg=8)
            m.sphere(0.02, (0.075 + s * 0.088, 0.05, 0.142), 'pink', 'matte', seg=8, scale=(1.2, 0.8, 0.5))
            tube(m, [(0.07 + s * 0.04, 0.2, 0.05), (0.075 + s * 0.065, 0.255, 0.055), (0.1 + s * 0.08, 0.285, 0.06)], 0.011, 'ink', 'shiny', seg=6)
            m.sphere(0.024, (0.1 + s * 0.08, 0.29, 0.06), 'yellow', 'shiny', seg=10)
        smile(m, 0.078, 0.042, 0.168, 0.026, 0.014, 0.007, 'white')
    for s, z in ((-1, -0.12), (1, 0.06)):
        with m.node('wing_l' if s < 0 else 'wing_r', (-0.02, 0.05, z)):
            m.sphere(0.13, (-0.12, 0.17, z), mix('sky', 'white', 0.55), 'shiny', seg=16, scale=(0.62, 1.15, 0.16), rot=(0, 0, 0.75))


f = sr.model('flicker', flicker)
sr.setup_sprite_scene(112, 0.86, 0.86, angle='front', origin=MID)


def flap(m, i):
    for w in ('wing_l', 'wing_r'):
        sr.turn(m, w, (0, 0, 0.35 if i % 2 else -0.45))


def fly(m, i, n):
    flap(m, i); sr.move(m, 'all', (0, 0.02 * math.sin(TAU * i / n), 0))


def point(m, i, n):
    flap(m, i); sr.turn(m, 'all', (0, 0, -0.35)); sr.turn(m, 'head', (0, 0, -0.1 - 0.12 * (i % 2)))


def knock(m, i, n):
    flap(m, i); k = (0, 1, 0, 1)[i]; sr.move(m, 'all', (0.05 * k, 0, 0)); sr.turn(m, 'head', (0, 0, -0.5 * k))


def happy(m, i, n):
    flap(m, i); a = TAU * i / n; sr.move(m, 'all', (0.09 * math.sin(a), 0.07 - 0.07 * math.cos(a), 0)); sr.turn(m, 'all', (0, 0, a))


sr.render_actions(f, {'fly': sr.pose(4, fly), 'point': sr.pose(4, point), 'knock': sr.pose(4, knock, fps=8), 'happy': sr.pose(6, happy)})
sr.finish()

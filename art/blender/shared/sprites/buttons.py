"""X-13 Six big toys for title screens: play, map, book, basket, medal and dressing-up hat."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402



def play(m):
    pts, r, R = [], 0.11, 0.3
    for k in range(3):
        a = math.tau * k / 3
        for i in range(7):
            b = a - math.pi / 3 + 2 * math.pi / 3 * i / 6
            pts.append((R * math.cos(a) + r * math.cos(b), R * math.sin(a) + r * math.sin(b)))
    m.prism(pts, 0.22, (-0.04, 0, 0), 'green', bevel=0.05)
    m.prism([(x * 0.62, y * 0.62) for x, y in pts], 0.06, (-0.04, 0, 0.125), 'white', bevel=0.02)


def treasure_map(m):
    # Three folded pages, a dotted path and a flag
    w = 0.29
    for k, (col, ry) in enumerate((('butter', 0.3), ('paper', -0.3), ('butter', 0.3))):
        m.box(w, 0.62, 0.05, ((k - 1) * w * 0.95, 0, 0), col, mat='card', bevel=0.02, rot=(0, ry, 0))
    m.sphere(0.12, (-0.26, 0.14, 0.05), 'green', seg=20, scale=(1, 0.8, 0.4))
    m.sphere(0.13, (0.03, -0.18, 0.05), 'sky', seg=20, scale=(1, 0.7, 0.35))
    for x, y in ((-0.3, -0.18), (-0.21, -0.09), (-0.1, -0.02), (0.02, 0.03), (0.13, 0.05)):
        m.sphere(0.026, (x, y, 0.08), 'orange', seg=12)
    m.cyl(0.017, 0.017, 0.3, (0.24, 0.12, 0.09), 'wood', seg=12)
    m.prism([(0, 0), (0.17, -0.07), (0, -0.14)], 0.035, (0.255, 0.27, 0.09), 'red', bevel=0.012)


def book(m):
    m.box(0.6, 0.7, 0.05, (0, 0, -0.1), 'purple', bevel=0.025)
    m.box(0.53, 0.64, 0.17, (0.02, 0, 0), 'paper', mat='card', bevel=0.02)
    m.box(0.6, 0.7, 0.05, (0, 0, 0.1), 'purple', bevel=0.025)
    m.cyl(0.125, 0.125, 0.7, (-0.28, 0, 0), 'purple', seg=20)
    m.star(0.19, 0.09, (0.04, 0.03, 0.135), detail=10)
    m.prism([(-0.045, 0), (0.045, 0), (0.045, -0.24), (0, -0.19), (-0.045, -0.24)], 0.03, (0.2, -0.24, 0.02), 'red', bevel=0.01)


def basket(m):
    m.lathe([(0.24, -0.3), (0.27, -0.28), (0.36, 0.0), (0.33, 0.0), (0.24, -0.26), (0, -0.26)], col='oak', seg=28)
    for y, r in ((-0.2, 0.305), (-0.1, 0.337)):
        m.torus(r, 0.022, (0, y, 0), 'wood', seg=32, rseg=8, rot=(math.pi / 2, 0, 0))
    m.torus(0.355, 0.038, (0, 0.01, 0), 'wood', seg=32, rseg=10, rot=(math.pi / 2, 0, 0))
    m.torus(0.31, 0.034, (0, 0.02, 0), 'wood', seg=32, rseg=10, arc=math.pi)
    m.sphere(0.145, (-0.16, 0.05, 0.1), 'red', seg=24)
    m.sphere(0.145, (0.15, 0.04, 0.12), 'orange', seg=24)
    m.sphere(0.13, (0.0, 0.1, -0.06), 'green', seg=24)
    m.cyl(0.012, 0.012, 0.08, (-0.16, 0.21, 0.1), 'wood', seg=8)


def medal(m):
    for s in (1, -1):
        m.box(0.15, 0.42, 0.045, (s * 0.12, 0.24, -0.03 - s * 0.012), 'blue' if s > 0 else 'french_blue', bevel=0.015, rot=(0, 0, -s * 0.42))
    m.cyl(0.27, 0.27, 0.11, (0, -0.12, 0.03), 'orange', mat='shiny', seg=36, rot=(math.pi / 2, 0, 0))
    m.cyl(0.215, 0.215, 0.05, (0, -0.12, 0.095), 'yellow', mat='shiny', seg=36, rot=(math.pi / 2, 0, 0))
    m.star(0.15, 0.09, (0, -0.12, 0.135), face='white', edge='orange', detail=10)


def hat(m):
    m.lathe([(0, -0.2), (0.42, -0.2), (0.435, -0.175), (0.42, -0.15), (0.24, -0.14), (0.225, -0.1), (0.255, 0.22), (0.24, 0.25), (0, 0.255)], col='purple', seg=36, sharp=50)
    m.lathe([(0.238, -0.125), (0.252, -0.12), (0.262, -0.01), (0.246, 0.0)], col='yellow', seg=36)
    m.star(0.12, 0.07, (0.03, -0.055, 0.265), face='white', edge='orange', detail=10)
    for k, c in enumerate(('teal', 'pink')):
        m.sphere(0.2, (0.24 + k * 0.05, 0.13 - k * 0.05, 0.03 + k * 0.08), c, seg=20, scale=(0.32, 1.0, 0.3), rot=(0, 0, -0.35 - k * 0.3))


sr.group('buttons')
for name, make, turn in (('play', play, (0, -0.3, 0)), ('map', treasure_map, (-0.15, 0.2, 0.06)), ('book', book, (0.1, 0.45, -0.08)),
                         ('basket', basket, (0, 0, 0)), ('medal', medal, (0, -0.2, 0)), ('hat', hat, (0, 0, 0.1))):
    b = sr.model('button', make)
    sr.setup_sprite_scene(256, 1.0, 1.0, angle='front_high' if name in ('basket', 'hat') else 'front', origin=(0.5, 0.5))
    sr.turn(b, 'all', turn)
    sr.scale(b, 'all', 0.93 if name == 'book' else 1)
    sr.render_still(b, name)
sr.finish()

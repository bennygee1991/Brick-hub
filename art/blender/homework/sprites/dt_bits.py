"""D5, D6 and D10 to D12: Dot's kiosk, the six neighbourhoods for the map (and one wrapped up), the badges, and small things.

    npm run sprites -- homework --only dt_bits        BITS=kiosk,badge_0 for some of them"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _dt import FLAT, TAU, ball, curve, lying, mix, rim, rod, slab, sr, tube, turned  # noqa: E402


def lens_shape(m, x, y, z, r, tip, handle='wood'):
    rod(m, (x + r * 0.75, y - r * 0.75, z), tip, r * 0.24, handle)
    rim(m, r, r * 0.19, (x, y, z), 'silver', 'metal')
    ball(m, r * 0.95, x, y, z - r * 0.02, 'glass', 1, 1, 0.14, 'shiny', seg=32)
    ball(m, r * 0.24, x - r * 0.35, y + r * 0.38, z + r * 0.12, 'white', 1.5, 0.6, 0.2, 'shiny', rot=(0, 0, 0.7), seg=14)


def kiosk(m):
    # A round wooden kiosk. The board on its front is left bare for the photos.
    m.cyl(1.2, 1.24, 0.12, (0, 0.06, 0), 'stone', 'matte', seg=56, bevel=0.03)
    m.cyl(1.05, 1.05, 1.75, (0, 0.95, 0), 'oak', 'plank', seg=56, bevel=0.02)
    for k in range(9):
        a = math.pi * k / 8
        rod(m, (1.06 * math.cos(a), 0.12, 1.06 * math.sin(a)), (1.06 * math.cos(a), 1.8, 1.06 * math.sin(a)), 0.05, 'wood')
    m.box(1.66, 1.02, 0.12, (0, 0.75, 1.06), 'wood', bevel=0.05)
    m.box(1.5, 0.87, 0.05, (0, 0.75, 1.12), mix('oak', 'butter', 0.25), 'fabric', bevel=0.02)
    # A striped awning, then the tin roof
    n = 26
    for k in range(n):
        a0, a1 = TAU * k / n, TAU * (k + 1) / n
        c = 'red' if k % 2 else 'cream'
        up, low = (1.12, 1.92), (1.52, 1.5)
        pts = [(r * math.cos(a), y, r * math.sin(a)) for r, y, a in ((up[0], up[1], a0), (low[0], low[1], a0), (low[0], low[1], a1), (up[0], up[1], a1))]
        m.strip(pts, [(0, 1, 2, 3)], c, 'fabric')
        m.strip(pts, [(3, 2, 1, 0)], c, 'fabric')
        am = (a0 + a1) / 2
        ball(m, 0.18, 1.5 * math.cos(am), 1.5, 1.5 * math.sin(am), c, 1.0, 0.75, 0.25, 'fabric', rot=(0, math.pi / 2 - am, 0), seg=18)
    turned(m, [(1.35, 1.86), (1.3, 1.98), (1.05, 2.3), (0.55, 2.52), (0, 2.6)], (0, 0, 0), 'teal', 'shiny', seg=56)
    lying(m, 1.33, 0.06, (0, 1.9, 0), 'yellow')
    for k in range(18):
        a = TAU * k / 18
        ball(m, 0.05, 1.2 * math.cos(a), 2.14, 1.2 * math.sin(a), 'mint', seg=14)
    lens_shape(m, -0.05, 3.0, 0.1, 0.34, (0.45, 2.5, 0.1))


def house(m, x, z, w, h, wall, roof, door='cream', d=0.5):
    m.box(w, h, d, (x, h / 2, z), wall, bevel=0.03)
    slab(m, [(-w / 2, h), (w / 2, h), (0, h + w * 0.42)], d * 0.98, wall, (x, 0, z), bevel=0.01)
    for s in (-1, 1):
        m.box(w * 0.74, 0.07, d + 0.14, (x + s * w * 0.27, h + w * 0.23, z), roof, 'tile', bevel=0.025, rot=(0, 0, -s * 0.7))
    m.box(w * 0.3, h * 0.5, 0.04, (x, h * 0.26, z + d / 2 + 0.01), door, 'matte', bevel=0.015)
    for s in (-1, 1):
        m.box(w * 0.18, w * 0.18, 0.04, (x + s * w * 0.32, h * 0.7, z + d / 2 + 0.01), 'butter', 'glow', bevel=0.015)


def bush(m, x, z, r=0.17, col='leaf'):
    ball(m, r, x, r * 0.7, z, col, 1.1, 0.95, 0.9, 'matte')


def base(m, col='grass'):
    m.cyl(1.0, 1.04, 0.09, (0, -0.045, 0), col, 'matte', seg=60, bevel=0.03)


def hood_bakery(m):
    base(m)
    house(m, -0.52, -0.1, 0.5, 0.5, 'peach', 'red')
    house(m, 0.53, -0.1, 0.5, 0.48, 'cream', 'teal')
    house(m, 0, 0.05, 0.62, 0.62, 'peach', 'purple', 'oak')
    # A great big bun on the bakery's roof
    ball(m, 0.26, 0, 1.02, 0.08, mix('oak', 'orange', 0.3), 1.1, 0.72, 1, 'shiny', seg=34)
    ball(m, 0.14, 0, 1.18, 0.1, 'cream', 1.2, 0.4, 1.1, 'matte')
    ball(m, 0.06, 0, 1.26, 0.12, 'red', mat='shiny')
    bush(m, -0.78, 0.4)
    bush(m, 0.76, 0.42)


def hood_pond(m):
    base(m)
    ball(m, 0.6, 0.1, 0.0, 0.35, 'sky', 1.15, 0.08, 0.85, 'shiny', seg=44)
    house(m, -0.52, -0.2, 0.5, 0.42, 'cream', 'red', 'slate')
    for k in range(9):
        a = math.pi * (0.1 + 0.8 * k / 8)
        m.box(0.12, 0.05, 0.3, (0.38 + 0.36 * math.cos(a), 0.08 + 0.3 * math.sin(a), 0.02), 'oak', 'plank', bevel=0.012, rot=(0, 0, a - math.pi / 2))
    for x, y, z, r in ((0.62, 0.62, -0.4, 0.27), (0.42, 0.5, -0.36, 0.2), (0.8, 0.48, -0.32, 0.19)):
        ball(m, r, x, y, z, 'leaf', mat='matte')
    rod(m, (0.62, 0, -0.42), (0.62, 0.5, -0.42), 0.07, 'wood', 'matte')
    ball(m, 0.13, -0.02, 0.13, 0.5, 'yellow', 1.2, 0.85, 0.9)
    ball(m, 0.085, 0.1, 0.27, 0.53, 'yellow')
    ball(m, 0.035, 0.185, 0.26, 0.55, 'orange', 1.3, 0.6, 1)
    ball(m, 0.016, 0.135, 0.3, 0.6, 'ink', mat='shiny', seg=10)
    bush(m, -0.82, 0.3, 0.13)


def hood_garden(m):
    base(m)
    house(m, -0.48, -0.15, 0.58, 0.52, 'oak', 'teal', 'wood')
    for i, x in enumerate((0.15, 0.52)):
        m.box(0.3, 0.12, 0.9, (x, 0.05, 0.12), 'wood', 'plank', bevel=0.03)
        for k in range(4):
            z = -0.2 + k * 0.23
            if i:
                ball(m, 0.09, x, 0.16, z, 'leaf', mat='matte', seg=18)
                ball(m, 0.05, x, 0.24, z, 'red', mat='shiny', seg=14)
            else:
                ball(m, 0.06, x, 0.12, z, 'orange', seg=14)
                for a in (-0.5, 0, 0.5):
                    ball(m, 0.05, x + 0.06 * math.sin(a), 0.22, z, 'green', 0.4, 1.3, 0.4, rot=(0, 0, -a), seg=10)
    ball(m, 0.17, -0.3, 0.13, 0.52, 'orange', 1.15, 0.85, 1)
    rod(m, (-0.3, 0.26, 0.52), (-0.28, 0.34, 0.52), 0.025, 'leaf')
    for x in (-0.85, 0.9):
        rod(m, (x, 0, 0.1), (x, 0.42, 0.1), 0.025, 'leaf')
        ball(m, 0.13, x, 0.46, 0.1, 'yellow', sz=0.4)
        ball(m, 0.07, x, 0.46, 0.15, 'wood', sz=0.4)


def hood_toys(m):
    base(m, 'lilac')
    m.box(0.95, 0.62, 0.55, (0, 0.31, -0.15), 'pink', bevel=0.04)
    m.awning(0, 0.62, 0.13, 0.98, 0.26, ('cream', 'red'), 8, 0.14)
    m.box(0.6, 0.3, 0.04, (-0.12, 0.27, 0.14), 'glass', 'shiny', bevel=0.02)
    m.box(0.18, 0.42, 0.04, (0.34, 0.22, 0.14), 'purple', bevel=0.02)
    for x, y, c in ((-0.24, 0.79, 'blue'), (0.04, 0.79, 'yellow'), (-0.1, 1.07, 'red')):
        m.box(0.27, 0.27, 0.27, (x, y - 0.02, -0.15), c, bevel=0.04)
    ball(m, 0.15, 0.33, 0.77, -0.12, 'teal')
    ball(m, 0.17, -0.66, 0.15, 0.32, 'orange')
    turned(m, [(0, 0.0), (0.03, 0.03), (0.17, 0.17), (0.17, 0.22), (0.05, 0.26), (0, 0.26)], (0.64, 0, 0.4), 'purple')
    rod(m, (0.64, 0.26, 0.4), (0.64, 0.37, 0.4), 0.022, 'yellow')


def hood_harbour(m):
    base(m, 'blue')
    m.box(0.9, 0.2, 0.85, (-0.42, 0.05, -0.1), 'stone', 'matte', bevel=0.05)
    for k in range(5):
        y = 0.15 + k * 0.17
        m.cyl(0.2 - 0.018 * (k + 1), 0.2 - 0.018 * k, 0.17, (-0.6, y + 0.085, -0.15), 'cream' if k % 2 else 'red', seg=32)
    m.cyl(0.15, 0.15, 0.05, (-0.6, 1.02, -0.15), 'navy', seg=30, bevel=0.01)
    m.cyl(0.09, 0.09, 0.16, (-0.6, 1.12, -0.15), 'butter', 'glow', seg=24)
    m.cone(0.15, 0.15, (-0.6, 1.2, -0.15), 'red', seg=28)
    house(m, -0.14, -0.2, 0.4, 0.34, 'cream', 'teal', 'orange', 0.4)
    for x, z, c, s in ((0.55, 0.25, 'yellow', 1.0), (0.42, -0.45, 'red', 0.7)):
        slab(m, [(-0.27 * s, 0.17 * s), (0.27 * s, 0.17 * s), (0.18 * s, 0.0), (-0.18 * s, 0.0)], 0.24 * s, c, (x, 0.02, z), bevel=0.03)
        rod(m, (x, 0.15 * s, z), (x, 0.72 * s, z), 0.018, 'wood')
        slab(m, [(0.03, 0.24 * s), (0.25 * s, 0.24 * s), (0.03, 0.68 * s)], 0.02, 'cream', (x, 0, z), bevel=0.008)
    for x, z in ((0.1, 0.6), (0.75, -0.15), (-0.35, 0.72)):
        rod(m, (x - 0.1, 0.01, z), (x + 0.1, 0.01, z), 0.015, 'sky', 'shiny')


def hood_fair(m):
    base(m)
    for k in range(7):
        r = 0.23 - 0.018 * k
        m.cyl(r - 0.018, r, 0.15, (-0.55, 0.075 + 0.15 * k, -0.1), 'cream' if k % 2 else 'red', seg=32)
    m.cone(0.17, 0.22, (-0.55, 1.05, -0.1), 'purple', seg=28)
    tube(m, [(-0.55 + 0.3 * math.cos(a), 0.95 - 0.88 * t, -0.1 + 0.3 * math.sin(a)) for t, a in [(k / 40, 0.6 + 2.6 * TAU * k / 40 / 1.6) for k in range(41)]], 0.045, 'yellow')
    cx, cy = 0.35, 0.66
    for z in (-0.3, -0.14):
        rim(m, 0.46, 0.022, (cx, cy, z), 'pink')
    for k in range(8):
        a = TAU * k / 8
        rod(m, (cx, cy, -0.22), (cx + 0.46 * math.cos(a), cy + 0.46 * math.sin(a), -0.22), 0.014, 'cream')
        ball(m, 0.085, cx + 0.46 * math.cos(a), cy + 0.46 * math.sin(a) - 0.03, -0.18, ('yellow', 'teal', 'red', 'blue')[k % 4], seg=18)
    ball(m, 0.07, cx, cy, -0.12, 'yellow')
    for s in (-1, 1):
        rod(m, (cx, cy, -0.05), (cx + s * 0.26, 0, -0.02), 0.028, 'purple')
    m.cyl(0.2, 0.2, 0.18, (0.02, 0.09, 0.52), 'teal', seg=30, bevel=0.03)
    for k in range(10):
        a = TAU * k / 10
        s = 'cream' if k % 2 else 'orange'
        pts = [(0.02, 0.6, 0.52), (0.02 + 0.3 * math.cos(a), 0.4, 0.52 + 0.3 * math.sin(a)), (0.02 + 0.3 * math.cos(a + TAU / 10), 0.4, 0.52 + 0.3 * math.sin(a + TAU / 10))]
        m.strip(pts, [(0, 1, 2)], s, 'fabric')
        m.strip(pts, [(2, 1, 0)], s, 'fabric')
    rod(m, (0.02, 0.18, 0.52), (0.02, 0.42, 0.52), 0.03, 'cream')
    ball(m, 0.04, 0.02, 0.62, 0.52, 'red', seg=14)


def wrapped(m):
    base(m)
    m.box(1.15, 0.72, 0.85, (0, 0.36, 0), 'cream', 'card', bevel=0.04)
    m.box(1.23, 0.18, 0.93, (0, 0.78, 0), 'ivory', 'card', bevel=0.04)
    for x, w in ((0, 0.17),):
        m.box(w, 0.74, 0.89, (x, 0.365, 0), 'pink', 'fabric', bevel=0.02)
        m.box(w, 0.2, 0.97, (x, 0.785, 0), 'pink', 'fabric', bevel=0.02)
    for s in (-1, 1):
        pts = [(s * 0.2 * (1 - math.cos(a)) * 1.0, 0.9 + 0.17 * math.sin(a) + 0.08 * (1 - math.cos(a)), 0) for a in [TAU * k / 24 for k in range(25)]]
        for z in (-0.05, 0, 0.05):
            tube(m, [(x, y, z) for x, y, _ in pts], 0.042, 'pink', 'fabric')
    ball(m, 0.085, 0, 0.93, 0, 'red', mat='fabric')


ENAMEL = ('orange', 'green', 'blue', 'pink', 'purple', 'yellow')


def badge(i):
    def build(m):
        for s in (-1, 1):
            slab(m, [(-0.1, 0), (0.1, 0), (0.12, -0.34), (0, -0.26), (-0.12, -0.34)], 0.05, ENAMEL[i], (s * 0.13, -0.18, -0.05), 'fabric', 0.012, rot=(0, 0, s * 0.3))
        n = 48
        slab(m, [((0.41 + 0.025 * math.cos(12 * TAU * k / n * 1.0)) * math.cos(TAU * k / n), (0.41 + 0.025 * math.cos(12 * TAU * k / n)) * math.sin(TAU * k / n)) for k in range(n)], 0.1, 'oak', bevel=0.03)
        rim(m, 0.31, 0.035, (0, 0, 0.055), 'yellow', 'shiny')
        m.cyl(0.3, 0.3, 0.03, (0, 0, 0.055), ENAMEL[i], 'shiny', seg=44, rot=FLAT)
        z = 0.09
        if i == 5:
            slab(m, [(-0.19, -0.12), (0.19, -0.12), (0.22, 0.12), (0.1, 0.02), (0, 0.18), (-0.1, 0.02), (-0.22, 0.12)], 0.05, 'orange', (0, 0, z), bevel=0.015)
            for x, y in ((-0.22, 0.13), (0, 0.19), (0.22, 0.13)):
                ball(m, 0.035, x, y, z, 'red', mat='shiny', seg=14)
        else:
            # As many stars as badges so far
            at = [[(0, 0)], [(-0.12, 0), (0.12, 0)], [(0, 0.11), (-0.12, -0.08), (0.12, -0.08)], [(-0.11, 0.11), (0.11, 0.11), (-0.11, -0.11), (0.11, -0.11)], [(0, 0), (-0.14, 0.12), (0.14, 0.12), (-0.14, -0.12), (0.14, -0.12)]][i]
            for x, y in at:
                r = (0.2, 0.125, 0.115, 0.1, 0.085)[i]
                m.star(r, 0.05, (x, y, z), 'butter', 'butter', 'shiny')
    return build


def case_file(m):
    slab(m, [(-0.42, -0.3), (0.42, -0.3), (0.42, 0.24), (0.0, 0.24), (-0.06, 0.33), (-0.36, 0.33), (-0.42, 0.24)], 0.04, 'orange', (0, 0, -0.05), 'card', 0.015)
    slab(m, [(-0.36, -0.26), (0.38, -0.26), (0.38, 0.26), (-0.36, 0.26)], 0.03, 'white', (0.0, 0.02, -0.01), 'card', 0.006, rot=(0, 0, 0.04))
    slab(m, [(-0.42, -0.3), (0.42, -0.3), (0.42, 0.17), (-0.42, 0.17)], 0.035, 'cream', (0, 0, 0.035), 'card', 0.015)
    lens_shape(m, -0.06, -0.02, 0.09, 0.12, (0.13, -0.2, 0.09))


def casebook(m):
    m.box(0.62, 0.78, 0.1, (0, 0, 0), 'cream', 'matte', bevel=0.01)
    for z in (-0.065, 0.065):
        m.box(0.68, 0.84, 0.035, (0, 0, z), 'teal', bevel=0.016)
    m.box(0.09, 0.84, 0.17, (-0.33, 0, 0), mix('teal', 'ink', 0.25), bevel=0.03)
    m.box(0.36, 0.18, 0.02, (0.05, 0.2, 0.09), 'cream', 'matte', bevel=0.012)
    lens_shape(m, 0.05, -0.12, 0.12, 0.14, (0.26, -0.34, 0.12))


def album(m):
    m.box(0.72, 0.68, 0.1, (0, 0, 0), 'cream', 'matte', bevel=0.01)
    for z in (-0.065, 0.065):
        m.box(0.78, 0.74, 0.035, (0, 0, z), 'pink', bevel=0.016)
    m.box(0.09, 0.74, 0.17, (-0.38, 0, 0), mix('pink', 'ink', 0.22), bevel=0.03)
    m.box(0.46, 0.5, 0.03, (0.05, 0, 0.095), 'cream', 'matte', bevel=0.02)
    m.box(0.38, 0.42, 0.02, (0.05, 0, 0.11), 'sky', 'matte', bevel=0.01)
    ball(m, 0.15, 0.05, -0.17, 0.12, 'oak', 1.05, 0.9, 0.3)
    ball(m, 0.125, 0.05, 0.05, 0.13, 'oak', 1, 0.95, 0.4)
    for s in (-1, 1):
        ball(m, 0.045, 0.05 + s * 0.1, 0.14, 0.13, 'oak', sz=0.5, seg=14)
        ball(m, 0.02, 0.05 + s * 0.045, 0.06, 0.18, 'ink', mat='shiny', seg=10)
    ball(m, 0.045, 0.05, 0.02, 0.18, 'cream', 1.1, 0.7, 0.4, 'matte', seg=14)


def folded_map(m):
    for k in range(3):
        x = (k - 1) * 0.29
        m.box(0.3, 0.6, 0.03, (x, 0.03 * (-1) ** k, 0.02 * (-1) ** k), ('grass', 'mint', 'grass')[k], 'card', bevel=0.008, rot=(0, 0.22 * (-1) ** k, 0))
    tube(m, [(-0.4, -0.17, 0.06), (-0.27, -0.13, 0.055), (-0.17, 0.02, 0.055), (-0.02, 0.06, 0.055), (0.12, 0.0, 0.06), (0.24, 0.05, 0.06), (0.33, 0.14, 0.06)], 0.03, 'cream', 'matte')
    ball(m, 0.075, 0.33, 0.27, 0.1, 'red', mat='shiny')
    m.lathe([(0, -0.11), (0.012, -0.09), (0.06, 0.02), (0, 0.03)], (0.33, 0.24, 0.1), 'red', 'shiny', seg=20)


def stamp(m):
    rim(m, 0.38, 0.045, (0, 0, 0), 'leaf')
    m.cyl(0.35, 0.35, 0.05, (0, 0, -0.01), 'mint', 'toy', seg=48, rot=FLAT, bevel=0.012)
    tube(m, [(-0.17, 0.0, 0.05), (-0.05, -0.13, 0.05), (0.18, 0.14, 0.05)], 0.05, 'leaf')


def hiding_bush(m):
    for x, y, z, r, c in ((-0.32, 0.2, 0, 0.22, 'leaf'), (0.32, 0.2, 0, 0.22, 'leaf'), (0, 0.32, -0.05, 0.3, 'leaf'), (-0.14, 0.18, 0.14, 0.2, 'grass'), (0.16, 0.17, 0.14, 0.2, 'grass')):
        ball(m, r, x, y, z, c, 1.05, 0.95, 0.9, 'matte')
    for x, y, z in ((-0.3, 0.3, 0.19), (0.05, 0.48, 0.18), (0.3, 0.28, 0.2), (-0.05, 0.22, 0.32)):
        for k in range(5):
            ball(m, 0.03, x + 0.04 * math.cos(TAU * k / 5), y + 0.04 * math.sin(TAU * k / 5), z, 'white', sz=0.5, seg=10)
        ball(m, 0.025, x, y, z + 0.02, 'yellow', sz=0.6, seg=10)


def magnifier(m):
    lens_shape(m, -0.12, 0.12, 0, 0.27, (0.38, -0.38, 0), 'wood')


BITS = {'kiosk': (kiosk, 640, 3.6, 3.8, 'front_high', 0.12)}
for h, f in (('bakery', hood_bakery), ('pond', hood_pond), ('garden', hood_garden), ('toys', hood_toys), ('harbour', hood_harbour), ('fair', hood_fair), ('wrapped', wrapped)):
    BITS[f'hood_{h}'] = (f, 352, 2.2, 2.2, 'table', 0.37)
for i in range(6):
    BITS[f'badge_{i}'] = (badge(i), 220, 1.05, 1.05, 'front', 0.56)
for n, f in (('file', case_file), ('casebook', casebook), ('album', album), ('map', folded_map), ('stamp', stamp), ('lens', magnifier)):
    BITS[n] = (f, 200, 1.05, 1.05, 'portrait' if n not in ('stamp', 'lens') else 'front', 0.5)
BITS['bush'] = (hiding_bush, 260, 1.25, 0.85, 'front', 0.1)

if __name__ == '__main__':
    sr.group('dt_bits', light='portrait')
    some = [w for w in os.environ.get('BITS', '').split(',') if w]
    for name, (fn, px, w, h, angle, foot) in BITS.items():
        if some and name not in some:
            continue
        b = sr.model('bit', fn)
        sr.setup_sprite_scene(px, w, h, angle=angle, origin=(0.5, foot), samples=20)
        sr.render_still(b, name)
    sr.finish()

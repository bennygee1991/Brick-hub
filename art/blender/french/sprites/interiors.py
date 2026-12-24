"""I1 to I6: what French Town's places look like inside. Each is a toy room with no ceiling, 10 wide and 5.6 tall in
the picture, seen from 15 degrees up.

    npm run sprites -- french --only interiors         all six
    PLACES=gare,parc npm run sprites -- french --only interiors

The shopkeeper's picture stands on the floor in the left quarter, and the cards cover most of the rest, so the
right two thirds stay pale and quiet and the detail is round the edges. Counter tops are 38% up."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib'), os.path.join(HERE, '..', '..', 'homework', 'sprites')]
import sprite_render as sr  # noqa: E402
import toybrick as tb  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402

W, H = 10, 5.625
UP, IN = math.cos(math.radians(15)), math.sin(math.radians(15))
WALL = -5.0


def at(u, v, z):
    """The place that shows `u` percent across and `v` percent up the picture, `z` towards us."""
    return ((u - 50) / 100 * W, (v / 100 * H + z * IN) / UP, z)


def mix(a, b, k):
    """Paler or softer: some of a, some of b."""
    a, b = (tb.P.get(c, c) for c in (a, b))
    return '#' + ''.join(f'{round(int(a[i:i + 2], 16) * (1 - k) + int(b[i:i + 2], 16) * k):02X}' for i in (1, 3, 5))


def ball(m, r, p, col, k=(1, 1, 1), mat='toy', rot=None, seg=24):
    m.sphere(r, p, col, mat, seg=seg, scale=k, rot=rot)


def room(m, wall, floor, low=None, mat='plank', stripes=None):
    """Back wall, floor, skirting; `low` is a dado of another colour, `stripes` wallpaper."""
    m.box(13, 7, 0.3, (0, 3.3, WALL - 0.15), wall, 'matte', bevel=0.01)
    if stripes:
        for k in range(16):
            m.box(0.4, 6.6, 0.02, (-6 + 0.8 * k, 3.4, WALL + 0.005), stripes, 'matte', bevel=0.004)
    if low:
        m.box(13, 1.25, 0.08, (0, 0.62, WALL + 0.03), low, 'matte', bevel=0.02)
        m.box(13, 0.12, 0.14, (0, 1.27, WALL + 0.06), 'white', 'toy', bevel=0.03)
    m.box(13, 0.22, 0.16, (0, 0.11, WALL + 0.07), 'white', 'toy', bevel=0.04)
    if mat == 'check':
        for i in range(-7, 7):
            for j in range(9):
                m.box(0.99, 0.2, 0.99, (i + 0.5, -0.1, WALL + 0.5 + j), floor[(i + j) % 2], 'toy', bevel=0.02)
    else:
        m.box(13, 0.2, 9, (0, -0.1, WALL + 4.4), floor, mat, bevel=0.01, grid=1.0)


def big_window(m, u, v, w=1.9, h=1.9, frame='white', shut=None, hill='green'):
    """A window with a sunny day in it."""
    x, y, z = at(u, v, WALL)
    m.box(w, h, 0.04, (x, y, z + 0.02), 'glass', 'matte', bevel=0.004)
    for dx, half, up, col, dz in ((0.27, 0.27, 0.24, 'leaf', 0.03), (-0.13, 0.37, 0.3, hill, 0.045)):
        m.prism([(-half * w, 0), (half * w, 0)] + [(half * w * math.cos(a), up * h * math.sin(a)) for a in [math.pi * k / 20 for k in range(1, 20)]], 0.02, (x + dx * w, y - h / 2, z + dz), col, 'matte', bevel=0.004)
    ball(m, 0.17, (x + w * 0.26, y + h * 0.26, z + 0.03), 'yellow', (1, 1, 0.2), 'matte')
    for dx, dy, r in ((-0.3, 0.27, 0.13), (-0.18, 0.31, 0.16), (-0.06, 0.27, 0.12)):
        ball(m, r, (x + dx * w, y + dy * h, z + 0.03), 'white', (1.1, 0.8, 0.15), 'matte')
    t = 0.13
    for bw, bh, dx, dy in ((w + 2 * t, t, 0, h / 2 + t / 2), (w + 2 * t, t * 1.3, 0, -h / 2 - t * 0.65), (t, h, -w / 2 - t / 2, 0), (t, h, w / 2 + t / 2, 0), (0.07, h, 0, 0), (w, 0.07, 0, 0)):
        m.box(bw, bh, 0.14, (x + dx, y + dy, z + 0.09), frame, 'toy', bevel=0.03)
    m.box(w + 0.5, 0.12, 0.34, (x, y - h / 2 - 0.2, z + 0.17), frame, 'toy', bevel=0.04)
    if shut:
        for s in (-1, 1):
            m.box(0.42, h + 0.16, 0.08, (x + s * (w / 2 + 0.38), y, z + 0.06), shut, 'toy', bevel=0.03)


def curtains(m, u, v, w, h, col):
    x, y, z = at(u, v, WALL)
    tube(m, [(x - w / 2 - 0.25, y + h / 2 + 0.2, z + 0.25), (x + w / 2 + 0.25, y + h / 2 + 0.2, z + 0.25)], 0.05, 'wood', 'toy')
    for s in (-1, 1):
        for k in range(4):
            tube(m, curve((x + s * (w / 2 + 0.12 - 0.13 * k), y + h / 2 + 0.16, z + 0.24), (x + s * (w / 2 + 0.05 - 0.05 * k), y - 0.1, z + 0.3), (x + s * (w / 2 + 0.2 - 0.07 * k), y - h / 2 - 0.25, z + 0.24), 10), 0.095, col, 'fabric', seg=12)


def counter(m, col, top, u0=25, u1=104, z=0.0, deep=1.0, panel=None, v=38, mat='toy'):
    """A counter from u0 to u1 across. Its top edge at the front is `v` percent up."""
    x0, y, _ = at(u0, v, z)
    x1 = at(u1, v, z)[0]
    cx, w = (x0 + x1) / 2, x1 - x0
    m.box(w, 0.16, deep + 0.2, (cx, y - 0.08, z - deep / 2), top, 'toy', bevel=0.05)
    m.box(w - 0.2, y - 0.16, deep - 0.1, (cx, (y - 0.16) / 2, z - deep / 2 - 0.05), col, mat, bevel=0.05)
    m.box(w - 0.14, 0.2, deep, (cx, 0.1, z - deep / 2), mix(col, 'ink', 0.25), 'toy', bevel=0.04)
    if panel:
        n = 5
        for k in range(n):
            pw = (w - 0.5) / n
            m.box(pw - 0.2, y - 0.75, 0.07, (x0 + 0.25 + pw * (k + 0.5), y / 2 - 0.02, z - 0.085), panel, 'toy', bevel=0.05)
    return y


def pot(m, p, s=1.0, col='terracotta', kind='bush'):
    x, y, z = p
    m.lathe([(0, 0), (0.2 * s, 0), (0.28 * s, 0.42 * s), (0.31 * s, 0.42 * s), (0.31 * s, 0.52 * s), (0, 0.5 * s)], (x, y, z), col, 'toy', seg=30, sharp=40)
    if kind == 'bush':
        for a, h, r in ((0, 0.95, 0.27), (1.6, 0.75, 0.24), (3.2, 0.72, 0.24), (4.6, 0.8, 0.25)):
            ball(m, r * s, (x + 0.17 * s * math.cos(a), y + h * s, z + 0.17 * s * math.sin(a)), 'leaf', mat='matte')
    else:
        for k in range(9):
            a = math.tau * k / 9
            tube(m, curve((x, y + 0.45 * s, z), (x + 0.16 * s * math.cos(a), y + 1.15 * s, z + 0.12 * s * math.sin(a)), (x + 0.55 * s * math.cos(a), y + (1.1 + 0.25 * (k % 2)) * s, z + 0.3 * s * math.sin(a))), 0.055 * s, 'green' if k % 2 else 'leaf', 'matte', seg=10)


def frame(m, u, v, w, h, col, z=WALL + 0.06, back='cream'):
    x, y, _ = at(u, v, WALL)
    m.box(w, h, 0.05, (x, y, z), back, 'matte', bevel=0.01)
    t = 0.09
    for bw, bh, dx, dy in ((w + t, t, 0, h / 2), (w + t, t, 0, -h / 2), (t, h - t, -w / 2, 0), (t, h - t, w / 2, 0)):
        m.box(bw, bh, 0.12 if dy else 0.1, (x + dx, y + dy, z + 0.04), col, 'toy', bevel=0.03)
    return x, y, z + 0.05


def clock(m, u, v, r, rim='navy', z=WALL + 0.05):
    x, y, _ = at(u, v, WALL)
    m.cyl(r, r, 0.1, (x, y, z), 'white', 'matte', seg=44, rot=FLAT, bevel=0.02)
    m.torus(r, 0.07, (x, y, z + 0.05), rim, 'toy', seg=44)
    for k in range(12):
        a = math.tau * k / 12
        ball(m, 0.028 if k % 3 else 0.045, (x + 0.8 * r * math.cos(a), y + 0.8 * r * math.sin(a), z + 0.06), 'ink', (1, 1, 0.4), 'matte', seg=12)
    tube(m, [(x, y, z + 0.08), (x + 0.42 * r, y + 0.28 * r, z + 0.08)], 0.035, 'ink', 'matte')
    tube(m, [(x, y, z + 0.09), (x - 0.04 * r, y + 0.66 * r, z + 0.09)], 0.028, 'red', 'matte')


def bunting(m, u0, u1, v, cols, z=WALL + 0.3, n=12, sag=0.35, extra=None):
    x0, y, _ = at(u0, v, z)
    x1 = at(u1, v, z)[0]
    f = lambda t: (x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t), z)
    tube(m, [f(k / 24) for k in range(25)], 0.018, 'white', 'fabric', seg=8)
    for k in range(n):
        x, yy, _ = f((k + 0.5) / n)
        w = (x1 - x0) / n * 0.8
        m.prism([(-w / 2, 0), (w / 2, 0), (0, -w * 1.05)], 0.04, (x, yy - 0.01, z), cols[k % len(cols)], 'fabric', bevel=0.012)
        if extra:
            extra(m, k, x, yy - w * 0.36, z + 0.035)


# ---------------------------------------------------------------- the school

def ecole(m):
    room(m, mix('peach', 'cream', 0.55), 'oak', low=mix('blue', 'white', 0.55))
    big_window(m, 14, 74, 1.7, 1.75, shut=None)
    curtains(m, 14, 74, 1.7, 1.75, 'french_blue')

    def picture(m, k, x, y, z):       # little pictures, no letters
        kind = k % 4
        c = ('red', 'yellow', 'leaf', 'blue')[kind]
        if kind == 1:
            m.star(0.1, 0.03, (x, y, z), 'orange', 'orange', 'matte')
        elif kind == 2:
            ball(m, 0.075, (x, y + 0.02, z), c, (1, 1, 0.3)); m.box(0.03, 0.09, 0.03, (x, y - 0.075, z), 'wood', bevel=0.005)
        else:
            ball(m, 0.08, (x, y, z), c, (1, 1 if kind else 0.9, 0.3))
    bunting(m, 29, 97, 97, ('white', 'butter', 'white', 'mint'), n=14, extra=picture, sag=0.2)
    # The blackboard, with a sun, a house and a flower in chalk
    x, y, z = at(63, 68, WALL)
    m.box(5.2, 2.1, 0.08, (x, y, z + 0.06), mix('teal', 'ink', 0.62), 'matte', bevel=0.01)
    for w, h, dx, dy in ((5.4, 0.14, 0, 1.05), (5.4, 0.14, 0, -1.05), (0.14, 2.1, -2.63, 0), (0.14, 2.1, 2.63, 0)):
        m.box(w, h, 0.16, (x + dx, y + dy, z + 0.1), 'oak', 'plank', bevel=0.04)
    m.box(5.0, 0.07, 0.3, (x, y - 1.14, z + 0.22), 'oak', 'plank', bevel=0.02)
    for k, c in enumerate(('white', 'yellow', 'pink')):
        m.cyl(0.035, 0.035, 0.24, (x + 1.4 + 0.3 * k, y - 1.07, z + 0.28), c, 'matte', rot=(0, 0, math.pi / 2), seg=12)
    ch = lambda pts, c='white': tube(m, [(x + px, y + py, z + 0.105) for px, py in pts], 0.022, c, 'matte', seg=8)
    sun = (-2.05, 0.55)
    ch([(sun[0] + 0.22 * math.cos(a), sun[1] + 0.22 * math.sin(a)) for a in [math.tau * k / 20 for k in range(21)]], 'yellow')
    for k in range(8):
        a = math.tau * k / 8
        ch([(sun[0] + r * math.cos(a), sun[1] + r * math.sin(a)) for r in (0.3, 0.42)], 'yellow')
    hx = 1.85
    ch([(hx - 0.35, -0.6), (hx - 0.35, 0.0), (hx, 0.4), (hx + 0.35, 0.0), (hx + 0.35, -0.6), (hx - 0.35, -0.6)])
    ch([(hx - 0.35, 0), (hx + 0.35, 0)]); ch([(hx - 0.09, -0.6), (hx - 0.09, -0.27), (hx + 0.1, -0.27), (hx + 0.1, -0.6)], 'pink')
    fx = -2.2
    ch([(fx, -0.72), (fx, -0.3)], 'mint')
    for k in range(5):
        a = math.tau * k / 5 + 0.3
        ball(m, 0.07, (x + fx + 0.12 * math.cos(a), y - 0.2 + 0.12 * math.sin(a), z + 0.1), 'pink', (1, 1, 0.3), 'matte')
    # The teacher's long table, with a globe, books and an apple; little desks behind
    for u in (36, 58, 80):
        dx, _, _ = at(u, 0, 0)
        m.box(1.15, 0.12, 0.8, (dx, 1.0, -3.0), 'oak', 'plank', bevel=0.04)
        for s in (-1, 1):
            m.box(0.1, 1.0, 0.6, (dx + 0.45 * s, 0.5, -3.0), 'red', 'toy', bevel=0.03)
    y = counter(m, 'oak', mix('oak', 'cream', 0.3), panel=mix('oak', 'cream', 0.25))
    gx = 4.35
    m.cyl(0.24, 0.3, 0.09, (gx, y + 0.045, -0.5), 'wood', 'toy', seg=30, bevel=0.03)
    ball(m, 0.42, (gx, y + 0.62, -0.5), 'blue', seg=40)
    for a, up, r, k in ((0.2, 0.2, 0.2, (1.3, 1, 0.3)), (-0.6, -0.25, 0.17, (1, 1.3, 0.3)), (0.75, -0.3, 0.13, (1, 1, 0.3)), (-0.45, 0.65, 0.16, (1.2, 0.8, 0.3))):
        ball(m, r, (gx + 0.39 * math.sin(a) * math.cos(up), y + 0.62 + 0.39 * math.sin(up), -0.5 + 0.39 * math.cos(a) * math.cos(up)), 'green', k, 'matte', (-up, a, 0))
    m.torus(0.5, 0.03, (gx, y + 0.62, -0.5), 'yellow', 'shiny', seg=40, arc=math.pi * 1.1, rot=(0, 0.5, math.pi * 1.45))
    return {'counter_top': at(50, 38, 0)}


# ---------------------------------------------------------------- the bakery

def boulangerie(m):
    room(m, mix('butter', 'white', 0.35), ('cream', mix('orange', 'cream', 0.72)), low=mix('orange', 'cream', 0.6), mat='check', stripes=mix('butter', 'white', 0.6))
    big_window(m, 14, 76, 1.6, 1.5, shut='leaf')
    slots = {}
    # Three shelves, with room for six things on each
    x0, x1 = at(33, 0, 0)[0], at(84, 0, 0)[0]
    for r, v in enumerate((50, 67, 84)):
        y = at(0, v, WALL + 0.35)[1]
        m.box(x1 - x0, 0.1, 0.6, ((x0 + x1) / 2, y - 0.05, WALL + 0.35), 'oak', 'plank', bevel=0.03)
        for u in (36, 58.5, 81):
            m.box(0.09, 0.24, 0.4, (at(u, 0, 0)[0], y - 0.2, WALL + 0.24), 'wood', 'toy', bevel=0.03)
        for k in range(6):
            slots[f'shelf_{r * 6 + k}'] = (x0 + (x1 - x0) * (k + 0.5) / 6, y, WALL + 0.45)
    # The brick oven at the far right, glowing
    ox = 4.35
    m.box(1.7, 2.5, 1.0, (ox, 1.25, WALL + 0.55), 'brick', 'brick', bevel=0.06, grid=0.5)
    m.cyl(0.32, 0.42, 2.6, (ox, 3.6, WALL + 0.5), 'brick', 'brick', seg=24, bevel=0.03)
    m.box(1.9, 0.16, 1.15, (ox, 2.5, WALL + 0.6), 'cream', 'toy', bevel=0.05)
    m.prism([(-0.5, -0.4), (0.5, -0.4)] + [(0.5 * math.cos(a), 0.1 + 0.42 * math.sin(a)) for a in [math.pi * k / 14 for k in range(15)]], 0.12, (ox, 1.75, WALL + 1.05), 'brick_dark', 'matte', bevel=0.02)
    m.prism([(-0.38, -0.32), (0.38, -0.32)] + [(0.38 * math.cos(a), 0.06 + 0.32 * math.sin(a)) for a in [math.pi * k / 14 for k in range(15)]], 0.12, (ox, 1.75, WALL + 1.08), 'orange', 'glow', bevel=0.02)
    # A basket of baguettes on the floor
    for bx in (-2.55,):
        m.lathe([(0, 0), (0.34, 0), (0.44, 0.75), (0.39, 0.76), (0.3, 0.1), (0, 0.1)], (bx, 0, WALL + 0.7), 'oak', 'plank', seg=32, sharp=40)
        for k in range(6):
            a = math.tau * k / 6
            tube(m, [(bx + 0.15 * math.cos(a), 0.2, WALL + 0.7 + 0.15 * math.sin(a)), (bx + 0.34 * math.cos(a), 1.35 + 0.1 * (k % 2), WALL + 0.7 + 0.26 * math.sin(a))], 0.105, mix('oak', 'orange', 0.35), 'toy', seg=16)
    # The glass counter
    y = counter(m, mix('orange', 'cream', 0.45), 'cream', panel='glass')
    # The till at the end
    tx = 4.3
    m.box(0.95, 0.4, 0.62, (tx, y + 0.2, -0.45), 'red', 'toy', bevel=0.08)
    m.prism([(-0.31, 0), (0.31, 0), (-0.12, 0.42), (-0.31, 0.42)], 0.85, (tx, y + 0.39, -0.45), 'red', 'toy', rot=(0, -math.pi / 2, 0), bevel=0.05)
    for i in range(3):
        for j in range(2):
            ball(m, 0.062, (tx - 0.24 + 0.24 * i, y + 0.52 + 0.15 * j, -0.2 - 0.075 * j), ('yellow', 'white', 'sky')[(i + j) % 3], (1, 1, 0.7))
    m.box(0.5, 0.24, 0.1, (tx, y + 0.93, -0.62), 'navy', 'toy', bevel=0.04)
    ball(m, 0.07, (tx + 0.3, y + 0.2, -0.13), 'yellow', mat='shiny')
    return {'counter_top': at(50, 38, 0), **slots}


# ---------------------------------------------------------------- the market

def crate(m, x, y, z, w=1.05, h=0.42, d=0.7):
    for s in (-1, 1):
        m.box(0.07, h, d, (x + s * (w / 2 - 0.035), y + h / 2, z), 'oak', 'plank', bevel=0.02)
        for k in range(2):
            m.box(w, h * 0.42, 0.06, (x, y + h * (0.24 + 0.5 * k), z + s * (d / 2 - 0.03)), 'oak', 'plank', bevel=0.02)
    m.box(w - 0.1, 0.05, d - 0.1, (x, y + 0.05, z), 'wood', 'plank', bevel=0.01)


def sky_and_houses(m, floor='sand', sky='sky'):
    m.box(16, 9, 0.2, (0, 4, WALL - 2.4), mix(sky, 'white', 0.45), 'matte', bevel=0.01)
    m.box(14, 0.2, 11, (0, -0.1, WALL + 3.2), floor, 'matte', bevel=0.01, grid=1.0)


def little_house(m, x, w, h, col, roof, z=WALL - 1.0):
    m.box(w, h, 0.9, (x, h / 2, z), mix(col, 'white', 0.35), 'matte', bevel=0.04)
    m.prism([(-w / 2 - 0.1, 0), (w / 2 + 0.1, 0), (w / 2 - 0.15, 0.75), (-w / 2 + 0.15, 0.75)], 1.05, (x, h - 0.02, z), mix(roof, 'white', 0.3), 'toy', bevel=0.05)
    for s in (-1, 1):
        for hh in (0.42, 0.74):
            m.box(0.3, 0.42, 0.05, (x + s * w * 0.23, h * hh, z + 0.46), mix('glass', 'white', 0.4), 'matte', bevel=0.02)


def marche(m):
    sky_and_houses(m)
    for i in range(-7, 7):
        for j in range(9):
            if (i + j) % 2:
                m.box(0.92, 0.05, 0.92, (i + 0.5, 0.01, WALL - 0.4 + j), mix('sand', 'cream', 0.4), 'matte', bevel=0.02)
    for x, w, h, c in ((-4.4, 1.9, 2.6, 'pink'), (-2.4, 1.8, 2.9, 'butter'), (-0.5, 1.7, 2.5, 'mint'), (1.4, 1.9, 3.0, 'peach'), (3.4, 1.8, 2.6, 'lilac'), (5.2, 1.7, 2.9, 'butter')):
        little_house(m, x, w, h, c, 'slate')
    # The stall: posts, a striped roof, a slope of empty crates, and the counter
    zf = 0.0
    y = counter(m, 'wood', 'oak', u0=26, u1=103, z=zf, mat='plank')
    top = at(0, 90, 0.3)[1]
    for u in (27.5, 98.5):
        x = at(u, 0, 0)[0]
        m.box(0.16, top, 0.16, (x, top / 2, -1.15), 'white', 'toy', bevel=0.04)
        m.box(0.16, top, 0.16, (x, top / 2, -0.02), 'white', 'toy', bevel=0.04)
    n, x0, x1 = 14, at(24.5, 0, 0)[0], at(101.5, 0, 0)[0]
    sw = (x1 - x0) / n
    for k in range(n):
        c, x = ('red', 'white')[k % 2], x0 + sw * (k + 0.5)
        m.box(sw + 0.01, 0.08, 1.9, (x, top + 0.16, -0.45), c, 'fabric', rot=(0.38, 0, 0), bevel=0.02)
        m.cyl(sw * 0.5, sw * 0.5, 0.07, (x, top - 0.2, 0.44), c, 'fabric', seg=22, rot=FLAT, bevel=0.02)
    slots = {}
    for k in range(6):
        x = at(35.5 + 11.4 * k, 0, 0)[0]
        crate(m, x, 1.72, -2.2)
        m.box(1.05, 1.72, 0.6, (x, 0.86, -2.2), 'wood', 'plank', bevel=0.03)
        slots[f'crate_{k}'] = (x, 2.12, -2.2)
    # Scales at the right end; a chalk board with a picture on the left
    sx = 4.25
    m.cyl(0.3, 0.38, 0.28, (sx, y + 0.14, -0.5), 'red', 'toy', seg=36, bevel=0.05)
    m.cyl(0.07, 0.07, 0.3, (sx, y + 0.4, -0.5), 'silver', 'shiny', seg=18)
    m.lathe([(0, 0.5), (0.3, 0.54), (0.48, 0.7), (0.44, 0.71), (0.28, 0.59), (0, 0.55)], (sx, y, -0.5), 'yellow', 'shiny', seg=40, sharp=40)
    ball(m, 0.17, (sx - 0.12, y + 0.72, -0.45), 'red', mat='shiny'); ball(m, 0.16, (sx + 0.15, y + 0.71, -0.5), 'green', mat='shiny')
    # Sacks and a lamp of leaves at the far left
    bx = -4.45
    for dx, c, dz in ((0, 'oak', 0.0), (0.62, 'sand', -0.25)):
        ball(m, 0.42, (bx + dx, 0.36, -3.2 + dz), c, (0.95, 1, 0.85), 'fabric')
        m.torus(0.25, 0.07, (bx + dx, 0.72, -3.2 + dz), c, 'fabric', seg=26, rot=FLAT)
        for k in range(6):
            a = math.tau * k / 6
            ball(m, 0.12, (bx + dx + 0.15 * math.cos(a), 0.78, -3.2 + dz + 0.13 * math.sin(a)), 'orange' if dx else 'red', mat='shiny', seg=16)
    return {'counter_top': at(50, 38, 0), **slots}


# ---------------------------------------------------------------- the park

def tree(m, x, z, h=2.4, r=0.9, col='leaf'):
    m.cyl(0.13, 0.17, h - r * 0.5, (x, (h - r * 0.5) / 2, z), 'wood', 'toy', seg=18, bevel=0.03)
    ball(m, r, (x, h, z), col, mat='matte', seg=36)
    ball(m, r * 0.72, (x + r * 0.5, h - r * 0.35, z + 0.15), col, mat='matte'); ball(m, r * 0.7, (x - r * 0.52, h - r * 0.3, z + 0.1), col, mat='matte')


def parc(m):
    m.box(18, 10, 0.2, (0, 4, WALL - 4.4), mix('sky', 'white', 0.35), 'matte', bevel=0.01)
    m.box(16, 0.2, 14, (0, -0.1, 2.4), 'grass', 'matte', bevel=0.01, grid=1.0)
    for x, r, c in ((-4.6, 2.2, 'grass'), (-1.2, 2.8, 'green'), (2.6, 2.4, 'grass'), (5.4, 2.6, 'green')):
        ball(m, r, (x, -0.6, WALL - 1.9), mix(c, 'white', 0.18), (1.3, 0.75, 0.5), 'matte', seg=44)
    for x, y, k in ((-1.5, 2.45, 1), (1.6, 2.1, 0.85), (4.1, 2.6, 0.9)):
        for dx, dy, r in ((-0.4, 0, 0.27), (0, 0.12, 0.36), (0.42, 0, 0.28)):
            ball(m, r * k, (x + dx * k, y + dy * k, WALL - 3.8), 'white', (1.15, 0.85, 0.4), 'matte')
    # Trees and bushes round the edges, a pond in the middle right
    tree(m, -4.7, -4.2, 2.7, 0.85); tree(m, -3.2, -5.4, 2.3, 0.7, 'green'); tree(m, 4.75, -4.4, 2.8, 0.9); tree(m, 3.3, -5.6, 2.2, 0.68, 'green')
    for x, z, r in ((-3.9, -3.6, 0.42), (4.2, -3.5, 0.45), (4.75, -3.1, 0.38), (0.4, -5.3, 0.4), (-0.3, -5.3, 0.34), (1.0, -5.4, 0.3)):
        ball(m, r, (x, r * 0.55, z), 'leaf', (1.2, 0.85, 1), 'matte')
    px, pz = 1.6, -1.0
    m.lathe([(0, 0.035), (0.93, 0.035), (0.95, 0.09), (1.03, 0.1), (1.06, 0.0)], (px, 0, pz), 'cream', 'matte', seg=60, sharp=50, scale=(2.2, 1, 1.25))
    m.lathe([(0, 0.055), (0.94, 0.055), (0.94, 0.03)], (px, 0, pz), 'sky', 'shiny', seg=60, sharp=50, scale=(2.2, 1, 1.25))
    for dx, dz in ((-1.2, 0.35), (1.3, -0.4)):
        m.cyl(0.24, 0.24, 0.03, (px + dx, 0.075, pz + dz), 'leaf', 'matte', seg=26, bevel=0.01)
        ball(m, 0.07, (px + dx, 0.13, pz + dz), 'pink', mat='matte', seg=14)
    m.bench(-1.75, -4.1, 0.0, 'oak', 'navy', 1.5)
    # Flowers along the front corners
    for k in range(16):
        x = (-4.9 + 0.32 * (k % 8)) if k < 8 else (2.6 + 0.32 * (k % 8))
        z = 1.7 + 0.35 * (k % 3) if k >= 8 else 2.2 + 0.25 * (k % 2)
        ball(m, 0.13, (x, 0.09, z), 'leaf', (1, 0.7, 1), 'matte', seg=14)
        ball(m, 0.09, (x, 0.22, z + 0.03), ('red', 'yellow', 'pink', 'white')[k % 4], (1, 0.8, 1), 'matte', seg=14)
    out = {'counter_top': at(50, 46, WALL)}
    for k in range(12):
        out[f'spot_{k}'] = at(34 + 11.5 * (k % 6), 24 + 26 * (k // 6), -1)
    return out


# ---------------------------------------------------------------- the station

def gare(m):
    room(m, mix('sky', 'white', 0.55), ('silver', mix('silver', 'white', 0.55)), low=mix('french_blue', 'white', 0.45), mat='check')
    clock(m, 14, 82, 0.52)
    # The ticket window, on the left behind him
    x, y, z = at(13, 58, WALL)
    m.box(1.7, 1.05, 0.06, (x, y, z + 0.05), 'navy', 'matte', bevel=0.02)
    for bw, bh, dx, dy in ((1.95, 0.15, 0, 0.55), (0.15, 1.1, -0.88, 0), (0.15, 1.1, 0.88, 0)):
        m.box(bw, bh, 0.18, (x + dx, y + dy, z + 0.1), 'oak', 'toy', bevel=0.04)
    m.box(2.1, 0.14, 0.45, (x, y - 0.55, z + 0.22), 'oak', 'toy', bevel=0.04)
    ball(m, 0.13, (x, y + 0.27, z + 0.12), 'yellow', mat='glow')
    # Through three arches: the platform and the train, a plain round-ended carriage
    m.box(7.3, 2.75, 0.05, (1.75, at(0, 72, WALL)[1], WALL + 0.03), mix('sky', 'white', 0.75), 'matte', bevel=0.01)
    ty = at(0, 62, WALL)[1]
    from _machines import soft
    soft(m, 6.6, 1.35, 0.2, (1.75, ty, WALL + 0.1), 'french_blue', r=0.4)
    m.box(6.6, 0.16, 0.22, (1.75, ty - 0.28, WALL + 0.11), 'red', 'toy', bevel=0.03)
    for k in range(6):
        soft(m, 0.68, 0.5, 0.22, (-0.85 + 1.04 * k, ty + 0.2, WALL + 0.12), 'white', r=0.14)
        soft(m, 0.56, 0.38, 0.24, (-0.85 + 1.04 * k, ty + 0.2, WALL + 0.13), 'glass', r=0.1)
    for k in range(4):
        m.cyl(0.24, 0.24, 0.2, (-0.7 + 1.65 * k, ty - 0.75, WALL + 0.12), 'navy', 'toy', seg=30, rot=FLAT, bevel=0.04)
        m.cyl(0.1, 0.1, 0.24, (-0.7 + 1.65 * k, ty - 0.75, WALL + 0.13), 'silver', 'shiny', seg=20, rot=FLAT, bevel=0.02)
    for u in (28.5, 53, 77, 101):
        px = at(u, 0, 0)[0]
        m.box(0.3, 5, 0.3, (px, 2.5, WALL + 0.45), 'cream', 'toy', bevel=0.06)
    m.box(7.7, 0.55, 0.36, (1.75, at(0, 97, WALL + 0.45)[1], WALL + 0.45), 'cream', 'toy', bevel=0.05)
    # The board of trains: pictures of where they go, and coloured lights
    bx, by, bz = at(65, 89, WALL + 0.7)
    m.box(3.6, 0.66, 0.16, (bx, by, bz), 'navy', 'toy', bevel=0.06)
    for k, c in enumerate(('yellow', 'green', 'sky', 'orange')):
        xx = bx - 1.3 + 0.87 * k
        m.box(0.66, 0.44, 0.05, (xx, by, bz + 0.08), 'cream', 'matte', bevel=0.03)
        if k == 0:
            ball(m, 0.13, (xx, by, bz + 0.12), 'orange', (1, 1, 0.3), 'matte')
        elif k == 1:
            ball(m, 0.13, (xx, by + 0.05, bz + 0.12), 'leaf', (1, 1, 0.3), 'matte'); m.box(0.05, 0.14, 0.04, (xx, by - 0.12, bz + 0.12), 'wood', bevel=0.01)
        elif k == 2:
            for j in range(3):
                ball(m, 0.09, (xx - 0.15 + 0.15 * j, by - 0.06, bz + 0.12), 'blue', (1, 0.8, 0.3), 'matte')
        else:
            m.prism([(-0.16, -0.14), (0.16, -0.14), (0.16, 0.03), (0, 0.17), (-0.16, 0.03)], 0.05, (xx, by, bz + 0.12), 'red', 'matte', bevel=0.01)
    # A stone edge with a yellow line, and the desk
    y = counter(m, mix('french_blue', 'white', 0.25), 'oak', panel=mix('french_blue', 'white', 0.45))
    # A suitcase or two at the end
    m.box(0.95, 0.62, 0.45, (4.2, y + 0.31, -0.45), 'orange', 'toy', bevel=0.1)
    for s in (-1, 1):
        m.box(0.09, 0.64, 0.47, (4.2 + 0.28 * s, y + 0.31, -0.45), 'wood', 'toy', bevel=0.03)
    tube(m, curve((4.03, y + 0.62, -0.45), (4.2, y + 0.86, -0.45), (4.37, y + 0.62, -0.45)), 0.035, 'wood', 'toy')
    return {'counter_top': at(50, 38, 0)}


# ---------------------------------------------------------------- the house

def maison(m):
    room(m, mix('lilac', 'white', 0.6), 'oak', low=None, stripes=mix('lilac', 'white', 0.72))
    big_window(m, 13, 74, 1.55, 1.6)
    curtains(m, 13, 74, 1.55, 1.6, 'pink')
    slots = {}
    places = ((36, 87, 0.8, 0.85), (47.5, 88, 0.8, 0.85), (59, 87, 0.8, 0.85), (70.5, 88, 0.8, 0.85), (82, 87, 0.8, 0.85), (41.5, 66, 0.8, 0.85), (76.5, 66, 0.8, 0.85))
    for k, (u, v, w, h) in enumerate(places):
        slots[f'frame_{k}'] = frame(m, u, v, w, h, ('orange', 'teal', 'yellow', 'pink', 'blue', 'green', 'purple')[k])
    # The sofa, in the middle of the back wall, with cushions
    sx, sz = 0.95, WALL + 1.1
    m.box(4.4, 0.55, 1.1, (sx, 0.5, sz), 'teal', 'fabric', bevel=0.16)
    m.box(4.4, 1.15, 0.45, (sx, 1.05, sz - 0.45), 'teal', 'fabric', bevel=0.18)
    for s in (-1, 1):
        m.box(0.5, 0.95, 1.2, (sx + 2.2 * s, 0.62, sz), mix('teal', 'white', 0.12), 'fabric', bevel=0.18)
        ball(m, 0.09, (sx + 1.9 * s, 0.08, sz + 0.45), 'wood')
    for x, c, t in ((-0.55, 'yellow', 0.15), (2.45, 'pink', -0.2)):
        m.box(0.62, 0.62, 0.24, (x, 1.12, sz + 0.05), c, 'fabric', bevel=0.11, rot=(-0.25, 0, t))
    # A tall lamp and a leafy plant at the right edge
    lx = 4.45
    m.cyl(0.3, 0.36, 0.1, (lx, 0.05, WALL + 1.0), 'wood', 'toy', seg=30, bevel=0.03)
    m.cyl(0.045, 0.045, 2.6, (lx, 1.35, WALL + 1.0), 'wood', 'toy', seg=14)
    m.lathe([(0.52, 2.45), (0.3, 3.1), (0.27, 3.1), (0.49, 2.45)], (lx, 0, WALL + 1.0), 'butter', 'fabric', seg=36, sharp=50)
    ball(m, 0.16, (lx, 2.62, WALL + 1.0), 'butter', mat='glow')
    m.lathe([(0, 0.04), (0.62, 0.045), (0.64, 0.02)], (-3.55, 0, -0.9), mix('pink', 'white', 0.3), 'fabric', seg=52, sharp=60, scale=(2.2, 1, 2.0))
    m.lathe([(0, 0.06), (0.45, 0.06), (0.46, 0.03)], (-3.55, 0, -0.9), 'cream', 'fabric', seg=52, sharp=60, scale=(2.2, 1, 2.0))
    y = counter(m, mix('oak', 'cream', 0.15), 'oak', panel=mix('oak', 'cream', 0.45))
    pot(m, (4.35, y, -0.5), 0.85, 'purple', 'leafy')
    return {'counter_top': at(50, 38, 0), **slots}


ALL = {'ecole': ecole, 'boulangerie': boulangerie, 'marche': marche, 'parc': parc, 'gare': gare, 'maison': maison}

sr.plain_shade()
for name in (os.environ.get('PLACES') or ','.join(ALL)).split(','):
    sr.photo(name, 'interior')
    places = {}
    m = sr.model(name, lambda m, f=ALL[name]: places.update(f(m)))
    sr.setup_sprite_scene(1600, W, H, angle='room', outline=False, origin=(0.5, 0.0), samples=int(os.environ.get('SAMPLES', 48)))
    sr.take(m, places)
    sr.finish()

"""F01-F10, F17, F18, F21 The Hollow's furniture. Each piece fills one square of the hill: 1 unit is one square,
the floor is y = 0, the back wall is near z = -0.35 and the front faces the camera."""
import math
from _hollow import FLAT, H, SIDE, blob, mushroom, tb


def bed(m):
    for x in (-0.38, 0.38):
        for z in (-0.24, 0.24):
            m.sphere(0.07, (x, 0.055, z), 'wood', seg=m.d(8, 6), scale=(1, 0.8, 1))
    m.box(0.86, 0.14, 0.58, (0, 0.16, 0), 'oak', 'plank', bevel=0.04)
    # Round-topped ends
    for x, h, w in ((-0.41, 0.52, 0.60), (0.41, 0.34, 0.60)):
        pts = [(-w / 2, 0.08), (w / 2, 0.08), (w / 2, h - 0.12)] + [(w / 2 * math.cos(a), h - 0.12 + 0.12 * math.sin(a)) for a in (0.5, 1.05, 1.57, 2.09, 2.64)] + [(-w / 2, h - 0.12)]
        m.prism(pts, 0.08, (x, 0, 0), 'wood', rot=(0, math.pi / 2, 0), bevel=0.025)
    m.sphere(0.05, (-0.41, 0.52, 0.0), 'orange', seg=8)
    m.box(0.76, 0.1, 0.52, (0, 0.27, 0), 'paper', 'fabric', bevel=0.045)
    blob(m, 0.13, (-0.25, 0.345, 0), 'white', seg=12, scale=(0.95, 0.5, 1.5))
    with m.node('blanket', (0.1, 0.25, 0)):
        m.box(0.54, 0.13, 0.6, (0.12, 0.315, 0), 'blue', 'fabric', bevel=0.055, grid=0.3)
        m.box(0.1, 0.145, 0.61, (-0.14, 0.32, 0), 'cream', 'fabric', bevel=0.045)
        if m.hi:
            for x in (0.02, 0.16, 0.30):
                m.box(0.05, 0.05, 0.012, (x, 0.32, 0.3), 'cream', 'fabric', bevel=0.0, rot=(0, 0, 0.78))
    m.marker('sleeper', (-0.05, 0.4, 0))


def lamp(m):
    m.lathe([(0, 0), (0.17, 0), (0.18, 0.05), (0.12, 0.1), (0, 0.1)], (0, 0, 0), 'stone', seg=m.d(12, 8))
    m.lathe([(0.05, 0.08), (0.032, 0.2), (0.046, 0.3), (0.032, 0.4), (0.04, 0.52), (0, 0.52)], (0, 0, 0), 'wood', seg=8)
    with m.node('bulb', (0, 0.57, 0)):
        m.sphere(0.115, (0, 0.57, 0), H['bulb'], 'glow', seg=m.d(12, 8), scale=(1, 0.95, 1))
    m.lathe([(0.12, 0.575), (0.265, 0.6), (0.275, 0.64), (0.2, 0.76), (0.09, 0.83), (0, 0.845)], (0, 0, 0), 'green', 'fabric', seg=m.d(16, 9), ends=(False, True))
    for a, y, r, s in ((-0.75, 0.69, 0.235, 0.042), (0.25, 0.73, 0.2, 0.05), (1.15, 0.675, 0.24, 0.04)):
        m.sphere(s, (math.sin(a) * r, y, math.cos(a) * r), 'cream', 'fabric', seg=6, scale=(1, 0.9, 0.55))
    m.marker('light', (0, 0.57, 0.1))


def table(m):
    m.lathe([(0.16, 0), (0.1, 0.1), (0.09, 0.3), (0.13, 0.38)], (0, 0, 0), 'wood', seg=m.d(9, 6), ends=(True, True))
    for a in (0.5, 2.6, 4.7):
        blob(m, 0.075, (math.cos(a) * 0.16, 0.035, math.sin(a) * 0.16), 'wood', 'toy', seg=7, scale=(1.2, 0.7, 1.2))
    m.cyl(0.35, 0.35, 0.05, (0, 0.4, 0), 'oak', 'toy', seg=m.d(14, 8), bevel=0.0)
    # A cloth with a scalloped edge
    m.lathe([(0, 0.447), (0.35, 0.445), (0.375, 0.42), (0.37, 0.37)], (0, 0, 0), 'pink', 'fabric', seg=m.d(16, 10), ends=(True, False))
    for i in range(m.d(10, 0)):
        a = math.tau * (i + 0.5) / 10
        m.cyl(0.075, 0.075, 0.02, (math.cos(a) * 0.365, 0.375, math.sin(a) * 0.365), 'pink' if i % 2 else 'cream', 'fabric', seg=6, rot=(math.pi / 2, math.pi / 2 - a, 0), bevel=0.0)
    m.lathe([(0, 0.45), (0.15, 0.45), (0.19, 0.475), (0.15, 0.475), (0, 0.465)], (0, 0, 0.03), 'paper', seg=m.d(10, 7))
    for x, z, c in ((-0.08, 0.06, 'red'), (0.02, 0.1, 'red'), (-0.02, 0.0, 'purple')):
        m.sphere(0.055, (x, 0.51, z), c, 'shiny', seg=6)
    mushroom(m, 0.16, 0.075, (0.1, 0.47, 0.03), 'orange', seg=7, spots=False)
    m.marker('seat_l', (-0.4, 0, 0.1)); m.marker('seat_r', (0.4, 0, 0.1))


def rug(m):
    for R, c, y in ((0.45, 'pink', 0.018), (0.325, 'butter', 0.024), (0.2, 'green', 0.03)):
        m.lathe([(R, 0), (R - 0.015, y), (0, y)], (0, 0, 0), c, 'fabric', seg=m.d(20, 12), scale=(1, 1, 0.68), ends=(False, True))
    m.sphere(0.07, (0, 0.03, 0), 'cream', 'fabric', seg=8, scale=(1, 0.2, 0.7))


def door(m):
    # A chunky frame, arched at the top
    w, h, t = 0.46, 0.62, 0.1
    outer = [(-w, 0), (-w, h)] + [(-w * math.cos(a), h + (0.99 - h) * math.sin(a)) for a in (0.4, 0.8, 1.2, 1.57, 1.94, 2.34, 2.74)] + [(w, h), (w, 0)]
    iw, ih = w - t, h
    inner = [(iw, 0), (iw, ih)] + [(iw * math.cos(a), ih + (0.88 - ih) * math.sin(a)) for a in (0.4, 0.8, 1.2, 1.57, 1.94, 2.34, 2.74)] + [(-iw, ih), (-iw, 0)]
    m.prism(outer + inner, 0.2, (0, 0, -0.12), 'wood', bevel=0.02)
    with m.node('door', (-iw, 0, -0.1)):
        cols = ('oak', H['oak_light'], 'oak', H['oak_light'])
        for i in range(4):
            x0, x1 = -iw + 0.01 + i * (iw * 2 - 0.02) / 4, -iw + 0.01 + (i + 1) * (iw * 2 - 0.02) / 4
            top = lambda x: ih + (0.87 - ih) * math.sqrt(max(0, 1 - (x / iw) ** 2))  # noqa: E731
            m.prism([(x0, 0.01), (x1, 0.01), (x1, top(x1) - 0.005), ((x0 + x1) / 2, top((x0 + x1) / 2) - 0.005), (x0, top(x0) - 0.005)], 0.08, (0, 0, -0.1), cols[i], 'plank', bevel=0.0)
        for y in (0.2, 0.6):
            m.box(iw * 1.8, 0.07, 0.03, (0, y, -0.05), 'wood', bevel=0.01)
        m.sphere(0.055, (0.22, 0.42, -0.02), 'orange', 'shiny', seg=m.d(10, 7))
    # A little garland of leaves
    n = m.d(7, 5)
    for i in range(n):
        a = math.pi * (0.12 + 0.76 * i / (n - 1))
        x, y = 0.42 * math.cos(a), h + 0.31 * math.sin(a)
        m.sphere(0.052, (x, y, 0.0), 'leaf' if i % 2 else 'grass', 'fabric', seg=5, scale=(1.35, 0.75, 0.5), rot=(0, 0, a - math.pi / 2 + (0.5 if i % 2 else -0.5)))


def kitchen(m):
    m.box(0.86, 0.42, 0.44, (0, 0.21, -0.1), 'cream', 'toy', bevel=0.03)
    m.box(0.92, 0.06, 0.52, (0, 0.45, -0.08), 'oak', 'plank', bevel=0.02)
    # A checked curtain under the counter, between two painted doors
    for i in range(5):
        for j in range(4):
            m.box(0.08, 0.082, 0.03, (-0.16 + i * 0.08, 0.075 + j * 0.082, 0.135), 'red' if (i + j) % 2 else 'cream', 'fabric', bevel=0.0) if m.hi else None
    if not m.hi:
        m.box(0.4, 0.33, 0.03, (0, 0.2, 0.135), 'pink', 'fabric', bevel=0.0)
    m.cyl(0.018, 0.018, 0.46, (0, 0.385, 0.16), 'wood', seg=6, rot=SIDE, bevel=0.0)
    for s in (-1, 1):
        m.box(0.17, 0.3, 0.03, (s * 0.32, 0.2, 0.13), 'mint', bevel=0.012)
        m.sphere(0.025, (s * 0.26, 0.2, 0.155), 'orange', seg=6)
    # A bowl of soup and a chopping board
    m.lathe([(0.05, 0.48), (0.13, 0.54), (0.14, 0.58), (0.115, 0.58), (0, 0.55)], (-0.2, 0, -0.04), 'teal', seg=m.d(14, 8))
    m.cyl(0.11, 0.11, 0.01, (-0.2, 0.572, -0.04), 'orange', seg=m.d(12, 8), bevel=0.0)
    m.box(0.24, 0.025, 0.17, (0.2, 0.49, -0.02), 'wood', bevel=0.01, rot=(0, 0.2, 0))
    mushroom(m, 0.12, 0.06, (0.16, 0.5, -0.02), 'red', seg=8)
    m.sphere(0.04, (0.26, 0.54, 0.0), 'purple', seg=7)
    # The dresser shelf with three jars, and two pans hanging
    for s in (-1, 1):
        m.box(0.05, 0.48, 0.16, (s * 0.41, 0.7, -0.27), 'oak', bevel=0.015)
    m.box(0.92, 0.045, 0.2, (0, 0.74, -0.26), 'oak', 'plank', bevel=0.012)
    m.box(0.94, 0.05, 0.2, (0, 0.945, -0.26), 'wood', bevel=0.015)
    for x, c in ((-0.26, 'red'), (0.0, 'green'), (0.26, 'orange')):
        m.cyl(0.062, 0.062, 0.1, (x, 0.812, -0.23), 'glass', 'toy', seg=m.d(9, 6), bevel=0.0)
        m.cyl(0.055, 0.055, 0.035, (x, 0.878, -0.23), c, seg=m.d(9, 6), bevel=0.0)
    with m.node('pans', (0, 0.7, -0.16)):
        for x, r in ((-0.02, 0.075), (0.25, 0.06)):
            m.cyl(r, r, 0.035, (x, 0.62 - r * 0.2, -0.17), 'steel', 'tin', seg=m.d(12, 8), rot=FLAT, bevel=0.0)
            m.box(0.025, 0.09, 0.02, (x, 0.69, -0.17), 'slate', 'tin', bevel=0.0)
    m.marker('steam', (-0.2, 0.62, -0.04))


def stove(m):
    for x, z in ((-0.17, 0.06), (0.17, 0.06), (0, -0.24)):
        m.sphere(0.06, (x, 0.04, z), H['edge'], seg=7)
    m.lathe([(0, 0.05), (0.2, 0.05), (0.29, 0.14), (0.31, 0.3), (0.28, 0.46), (0.22, 0.55), (0, 0.55)], (0, 0, -0.08), 'terracotta', 'shiny', seg=m.d(18, 10))
    m.lathe([(0, 0.54), (0.26, 0.54), (0.27, 0.58), (0, 0.6)], (0, 0, -0.08), 'oak', seg=m.d(18, 10))
    m.torus(0.145, 0.032, (0, 0.29, 0.215), 'oak', seg=m.d(18, 10), rseg=m.d(7, 5))
    with m.node('fire', (0, 0.29, 0.2)):
        m.cyl(0.14, 0.14, 0.03, (0, 0.29, 0.205), 'orange', 'glow', seg=m.d(14, 8), rot=FLAT, bevel=0.0)
        for x, h, c in ((-0.05, 0.12, 'yellow'), (0.045, 0.16, 'yellow'), (0.0, 0.09, 'butter')):
            m.cone(0.045, h, (x, 0.2 + h / 2, 0.222 + (0.012 if c == 'butter' else 0)), c, 'glow', seg=6)
    # The kettle, whose lid can hop
    x, z = -0.07, 0.0
    m.lathe([(0, 0.59), (0.1, 0.59), (0.125, 0.65), (0.095, 0.73), (0.05, 0.75), (0, 0.75)], (x, 0, z), 'teal', 'shiny', seg=m.d(12, 8))
    m.cyl(0.018, 0.03, 0.13, (x - 0.135, 0.69, z), 'teal', 'shiny', seg=6, rot=(0, 0, 0.8), bevel=0.0)
    m.torus(0.08, 0.014, (x, 0.755, z), 'wood', seg=10, rseg=5, arc=math.pi)
    with m.node('lid', (x, 0.75, z)):
        m.sphere(0.03, (x, 0.765, z), 'yellow', seg=6)
    m.cyl(0.055, 0.055, 0.42, (0.13, 0.79, -0.2), H['edge'], seg=m.d(10, 7), bevel=0.0)
    m.torus(0.058, 0.018, (0.13, 0.72, -0.2), 'oak', seg=10, rseg=5, rot=FLAT)
    m.marker('smoke', (0.13, 1.02, -0.2)); m.marker('warm', (0, 0.3, 0.35))


def toybox(m):
    m.box(0.74, 0.34, 0.44, (0, 0.19, 0), 'yellow', 'toy', bevel=0.035)
    for x in (-0.3, 0.3):
        m.box(0.07, 0.36, 0.47, (x, 0.19, 0), 'oak', bevel=0.015)
    m.star(0.105, 0.05, (0, 0.2, 0.225), 'red', 'red')
    m.box(0.66, 0.02, 0.36, (0, 0.355, 0), H['edge'], bevel=0.0)
    with m.node('lid', (0, 0.36, -0.21)):
        # Propped open behind
        m.box(0.74, 0.34, 0.07, (0, 0.53, -0.26), 'red', bevel=0.03, rot=(-0.22, 0, 0))
        for x in (-0.3, 0.3):
            m.box(0.07, 0.36, 0.09, (x, 0.53, -0.26), 'oak', bevel=0.015, rot=(-0.22, 0, 0))
    m.sphere(0.115, (-0.2, 0.43, 0.04), 'blue', 'shiny', seg=m.d(12, 8))
    m.torus(0.113, 0.014, (-0.2, 0.43, 0.04), 'cream', seg=m.d(14, 8), rseg=5, rot=(0.5, 0.5, 0))
    # A tiny felt Pebbling
    m.sphere(0.085, (0.02, 0.42, 0.06), 'stone', 'fabric', seg=m.d(10, 7), scale=(1, 0.95, 0.9))
    m.cone(0.09, 0.12, (0.02, 0.535, 0.055), 'green', 'fabric', seg=m.d(10, 7))
    m.sphere(0.022, (0.02, 0.6, 0.055), 'orange', seg=6)
    if m.hi:
        for s in (-1, 1):
            m.sphere(0.012, (0.02 + s * 0.03, 0.435, 0.137), 'ink', seg=5)
    m.box(0.12, 0.12, 0.12, (0.22, 0.42, 0.06), 'mint', bevel=0.02, rot=(0, 0.5, 0.1))
    m.box(0.1, 0.1, 0.1, (0.23, 0.53, 0.05), 'pink', bevel=0.02, rot=(0, -0.3, 0))


def broom(m):
    m.box(0.56, 0.93, 0.34, (-0.1, 0.5, -0.17), 'oak', 'plank', bevel=0.03)
    m.box(0.62, 0.07, 0.4, (-0.1, 0.97, -0.17), 'wood', bevel=0.025)
    m.box(0.58, 0.06, 0.37, (-0.1, 0.03, -0.17), 'wood', bevel=0.02)
    with m.node('door', (-0.33, 0.5, 0.0)):
        m.box(0.44, 0.8, 0.05, (-0.1, 0.5, 0.015), 'mint', bevel=0.02)
        m.torus(0.1, 0.022, (-0.1, 0.67, 0.045), 'oak', seg=m.d(16, 9), rseg=5)
        m.cyl(0.09, 0.09, 0.02, (-0.1, 0.67, 0.035), 'glass', seg=m.d(12, 8), rot=FLAT, bevel=0.0)
        m.box(0.3, 0.22, 0.02, (-0.1, 0.3, 0.045), H['oak_light'], bevel=0.01)
        m.sphere(0.03, (0.07, 0.47, 0.06), 'orange', seg=7)
    # The broom, and a dustpan on a hook
    m.cyl(0.022, 0.022, 0.66, (0.34, 0.58, 0.1), 'oak', seg=7, rot=(0, 0, 0.1), bevel=0.0)
    m.lathe([(0.03, 0.26), (0.06, 0.2), (0.115, 0.0), (0, 0.0)], (0.375, 0.01, 0.1), 'butter', 'fabric', seg=m.d(10, 7), scale=(1, 1, 0.65))
    m.torus(0.052, 0.018, (0.375, 0.2, 0.1), 'red', 'fabric', seg=9, rseg=5, rot=FLAT)


def store(m):
    """A rack with a floor tray and a shelf. The game puts what's stored on both, so it is made empty."""
    for x in (-0.42, 0.42):
        m.box(0.075, 0.86, 0.08, (x, 0.43, -0.36), 'wood', bevel=0.018)
        m.box(0.07, 0.3, 0.07, (x, 0.15, 0.15), 'wood', bevel=0.018)
        m.sphere(0.045, (x, 0.32, 0.15), 'orange', seg=7)
        # A slanting prop under the shelf
        m.box(0.05, 0.34, 0.05, (x, 0.44, -0.24), H['wood_light'], bevel=0.0, rot=(0.75, 0, 0))
    m.box(0.92, 0.055, 0.6, (0, 0.0275, -0.1), H['wood_light'], 'plank', bevel=0.012)
    m.box(0.92, 0.055, 0.36, (0, 0.55, -0.24), 'oak', 'plank', bevel=0.012)
    m.box(0.78, 0.06, 0.03, (0, 0.8, -0.37), 'oak', bevel=0.01)
    for i in range(3):
        m.box(0.82, 0.045, 0.02, (0, 0.16 + i * 0.13, -0.385), 'oak' if i % 2 else H['oak_light'], bevel=0.0)


def shroomlamp(m):
    m.lathe([(0, 0), (0.36, 0), (0.33, 0.05), (0.2, 0.09), (0, 0.1)], (0, 0, 0), 'grass', 'fabric', seg=m.d(12, 8), scale=(1, 1, 0.75))
    for x, z, h, r, c, t in ((0.02, -0.04, 0.76, 0.23, 'pink', 0.05), (-0.24, 0.04, 0.46, 0.15, 'orange', 0.12), (0.26, 0.08, 0.34, 0.12, 'butter', -0.12)):
        m.lathe([(r * 0.44, 0), (r * 0.3, h * 0.4), (r * 0.34, h * 0.72)], (x, 0.05, z), 'cream', seg=m.d(9, 6), ends=(False, True))
        with m.node('caps', (0, 0.1, 0)):
            m.lathe([(0, h * 0.64), (r * 0.82, h * 0.66), (r, h * 0.74), (r * 0.84, h * 0.89), (r * 0.48, h * 0.98), (0, h)], (x, 0.05, z), c, 'jelly', seg=m.d(10, 7), rot=(0, 0, t))
        if m.hi:
            for a, up, k in ((-0.8, 0.84, 0.92), (0.2, 0.92, 0.7), (1.0, 0.83, 0.93)):
                m.sphere(r * 0.16, (x + math.sin(a) * r * k, 0.05 + h * up, z + math.cos(a) * r * k), 'white', seg=5, scale=(1, 0.8, 0.6))
    m.marker('light', (0, 0.6, 0.15))


def crystallamp(m):
    m.lathe([(0, 0), (0.24, 0), (0.25, 0.05), (0.15, 0.12), (0.12, 0.26), (0.19, 0.36), (0.2, 0.4), (0, 0.4)], (0, 0, 0), H['deep'], seg=m.d(12, 8))
    m.torus(0.135, 0.035, (0, 0.42, 0), 'oak', seg=m.d(14, 8), rseg=6, rot=FLAT)
    def crystal(at, r, h, col, rot, mat='jelly'):
        m.lathe([(0, -h * 0.5), (r * 0.7, -h * 0.36), (r, h * 0.12), (r * 0.55, h * 0.36), (0, h * 0.5)], at, col, mat, seg=6, rot=rot, sharp=20.0)
    with m.node('gem', (0, 0.6, 0)):
        crystal((0, 0.62, 0), 0.125, 0.44, 'butter', (0, 0.3, 0))
        crystal((-0.1, 0.52, 0.03), 0.06, 0.24, 'yellow', (0, 0, 0.45))
        crystal((0.1, 0.51, 0.02), 0.06, 0.22, 'yellow', (0, 0.4, -0.45))
    for x, z, h, t in ((-0.24, 0.1, 0.22, 0.35), (0.25, 0.08, 0.26, -0.3), (0.12, 0.2, 0.15, -0.15)):
        crystal((x, h * 0.42, z), 0.055, h, 'lilac', (0, 0, t), 'shiny')
    m.marker('light', (0, 0.62, 0.12))


def findshelf(m):
    for x in (-0.43, 0.43):
        m.box(0.07, 0.96, 0.3, (x, 0.48, -0.2), 'wood', bevel=0.02)
    m.box(0.82, 0.88, 0.03, (0, 0.5, -0.33), 'teal', 'fabric', bevel=0.0)
    for y in (0.06, 0.5, 0.95):
        m.box(0.92, 0.055, 0.34, (0, y, -0.19), 'oak', 'plank', bevel=0.015)
    m.stud_row(-0.3, 0.3, -0.19, 0.975, 'oak')
    # A pennant in the middle
    m.prism([(-0.1, 0.92), (0.1, 0.92), (0.0, 0.76)], 0.02, (0, 0, -0.01), 'red', 'fabric', bevel=0.0)
    for i in range(10):
        m.marker(f'find_{i + 1}', (-0.32 + (i % 5) * 0.16, 0.09 if i < 5 else 0.53, -0.14))


if __name__ == '__main__':
    tb.run_many({'bed': bed, 'lamp': lamp, 'table': table, 'rug': rug, 'door': door, 'kitchen': kitchen, 'stove': stove, 'toybox': toybox,
                 'broom': broom, 'store': store, 'shroomlamp': shroomlamp, 'crystallamp': crystallamp, 'findshelf': findshelf},
                budget={'bed': 1000, 'lamp': 600, 'table': 800, 'rug': 300, 'door': 800, 'kitchen': 1500, 'stove': 1200, 'toybox': 1200,
                        'broom': 900, 'store': 900, 'shroomlamp': 600, 'crystallamp': 500, 'findshelf': 800})

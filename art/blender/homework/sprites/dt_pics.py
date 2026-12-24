"""D13 The little pictures for Read it alone: every `pic` in src/homework/detective/bank.ts, all of one family.

    npm run sprites -- homework --only dt_pics        PICS=cat,run for some of them"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _dt import PROP, TAU, ball, curve, eyes, friend, jam, lying, mix, rod, slab, smile, sock, sr, tube, turned  # noqa: E402

SKIN = 'peach'


def animal(kind, col, ears, face, extra=''):
    def build(m):
        PROP['nothing'] = lambda q: None
        friend(kind, col, 'nothing', ears, face, extra)(m)
    return build


def box(m):
    m.box(0.8, 0.56, 0.6, (0, 0.28, 0), 'oak', 'card', bevel=0.03)
    m.box(0.68, 0.02, 0.48, (0, 0.565, 0), 'wood', 'matte', bevel=0.005)
    for s in (-1, 1):
        m.box(0.3, 0.035, 0.58, (s * 0.53, 0.6, 0), 'oak', 'card', bevel=0.012, rot=(0, 0, s * 0.45))
    m.box(0.13, 0.22, 0.02, (0, 0.47, 0.3), 'butter', 'matte', bevel=0.006)


def rope(m):
    for k, r in enumerate((0.33, 0.33, 0.3, 0.25)):
        lying(m, r, 0.075, (0, 0.08 + k * 0.125, 0), 'oak' if k % 2 else mix('oak', 'cream', 0.3), 'fabric')
    tube(m, curve((0.2, 0.55, 0.1), (0.42, 0.72, 0.15), (0.5, 0.3, 0.2)), 0.07, mix('oak', 'cream', 0.3), 'fabric')
    ball(m, 0.1, 0.5, 0.26, 0.2, 'red', mat='fabric', seg=18)


def cup(m):
    turned(m, [(0, 0.02), (0.24, 0.02), (0.33, 0.1), (0.35, 0.62), (0.31, 0.62), (0.29, 0.5), (0, 0.5)], (-0.07, 0, 0), 'teal', 'shiny')
    m.cyl(0.305, 0.305, 0.02, (-0.07, 0.585, 0), 'sky', 'shiny', seg=36, bevel=0.004)
    tube(m, curve((0.25, 0.48, 0), (0.64, 0.44, 0), (0.22, 0.17, 0), 18), 0.05, 'teal', 'shiny')


def hat(m):
    lying(m, 0.4, 0.05, (0, 0.13, 0), 'red', 'fabric')
    m.cyl(0.42, 0.42, 0.05, (0, 0.13, 0), 'red', 'fabric', seg=44, bevel=0.02)
    turned(m, [(0.27, 0.12), (0.27, 0.4), (0.2, 0.54), (0, 0.55)], (0, 0, 0), 'red', 'fabric')
    lying(m, 0.27, 0.045, (0, 0.22, 0), 'yellow', 'fabric')


def bag(m):
    m.box(0.62, 0.62, 0.36, (0, 0.36, 0), 'blue', 'fabric', bevel=0.12)
    m.box(0.46, 0.28, 0.14, (0, 0.24, 0.18), 'sky', 'fabric', bevel=0.05)
    m.box(0.58, 0.2, 0.36, (0, 0.6, 0.03), 'navy', 'fabric', bevel=0.09)
    m.box(0.1, 0.1, 0.04, (0, 0.49, 0.22), 'yellow', bevel=0.015)
    tube(m, curve((-0.13, 0.68, 0), (0, 0.92, 0), (0.13, 0.68, 0), 14), 0.032, 'navy', 'fabric')


def pen(m):
    a, b = (0.3, 0.8, 0), (-0.22, 0.16, 0)
    rod(m, a, b, 0.085, 'blue', 'shiny')
    rod(m, (0.3, 0.8, 0), (0.12, 0.58, 0), 0.1, 'navy', 'shiny')
    rod(m, (0.34, 0.66, 0.1), (0.2, 0.5, 0.1), 0.02, 'silver', 'metal')
    rod(m, b, (-0.31, 0.05, 0), 0.05, 'silver', 'metal')
    tube(m, [(-0.35, 0.02, 0), (-0.2, 0.04, 0.02), (-0.08, 0.0, 0.02), (0.08, 0.04, 0.02), (0.24, 0.01, 0.02)], 0.018, 'blue', 'matte')


def bed(m):
    for x, h in ((-0.5, 0.62), (0.5, 0.42)):
        m.box(0.08, h, 0.62, (x, h / 2 + 0.03, 0), 'wood', bevel=0.03)
    m.box(0.96, 0.14, 0.56, (0, 0.2, 0), 'oak', bevel=0.03)
    m.box(0.92, 0.13, 0.54, (0, 0.31, 0), 'white', 'fabric', bevel=0.05)
    ball(m, 0.17, -0.31, 0.43, 0, 'cream', 0.8, 0.5, 1.25, 'fabric')
    m.box(0.62, 0.15, 0.6, (0.13, 0.33, 0), 'blue', 'fabric', bevel=0.06)
    m.box(0.1, 0.16, 0.61, (-0.16, 0.335, 0), 'sky', 'fabric', bevel=0.05)


def door(m):
    m.box(0.68, 1.02, 0.08, (0, 0.51, -0.03), 'cream', bevel=0.02)
    m.box(0.54, 0.92, 0.08, (0, 0.47, 0.02), 'red', bevel=0.025)
    for s in (-1, 1):
        m.box(0.19, 0.28, 0.03, (s * 0.125, 0.68, 0.06), 'glass', 'shiny', bevel=0.012)
        m.box(0.19, 0.28, 0.03, (s * 0.125, 0.25, 0.06), 'brick', bevel=0.015)
    ball(m, 0.042, 0.2, 0.46, 0.085, 'yellow', seg=18)
    m.box(0.78, 0.07, 0.26, (0, 0.03, 0.08), 'stone', 'matte', bevel=0.02)


def tent(m):
    w, h, d = 0.55, 0.78, 0.35
    for s in (-1, 1):
        m.strip([(0, h, d), (0, h, -d), (s * w, 0.02, -d), (s * w, 0.02, d)], [(0, 1, 2, 3)], 'orange', 'fabric')
        m.strip([(0, h, d), (0, h, -d), (s * w, 0.02, -d), (s * w, 0.02, d)], [(3, 2, 1, 0)], 'orange', 'fabric')
        slab(m, [(0, h), (s * w, 0.02), (s * 0.2, 0.02)][::s], 0.02, 'yellow', (0, 0, d), 'fabric', 0.004)
        rod(m, (s * w, 0.03, d), (s * (w + 0.0), 0.0, d), 0.03, 'wood')
    slab(m, [(-0.2, 0.02), (0.2, 0.02), (0, h)], 0.02, 'plum', (0, 0, d - 0.03), 'matte', 0.004)
    rod(m, (0, 0.72, d), (0, 0.92, d), 0.02, 'wood')
    slab(m, [(0, 0.8), (0.18, 0.86), (0, 0.92)], 0.02, 'red', (0.01, 0, d), 'fabric', 0.004)


def milk(m):
    turned(m, [(0, 0.02), (0.25, 0.02), (0.25, 0.5), (0.12, 0.68), (0.12, 0.84), (0, 0.84)], (0, 0, 0), 'white', 'shiny')
    m.cyl(0.14, 0.14, 0.09, (0, 0.88, 0), 'blue', seg=30, bevel=0.025)
    m.box(0.3, 0.24, 0.03, (0, 0.28, 0.245), 'sky', 'matte', bevel=0.012)
    ball(m, 0.055, 0, 0.26, 0.265, 'white', 1, 1, 0.4)
    slab(m, [(-0.05, 0.28), (0.05, 0.28), (0, 0.38)], 0.02, 'white', (0, 0, 0.265), 'toy', 0.004)


def chair(m):
    m.box(0.56, 0.08, 0.5, (0, 0.44, 0), 'oak', bevel=0.03)
    for x in (-0.23, 0.23):
        rod(m, (x, 0.02, 0.2), (x, 0.42, 0.2), 0.035, 'wood')
        rod(m, (x, 0.02, -0.2), (x, 0.98, -0.22), 0.035, 'wood')
    for y in (0.66, 0.88):
        m.box(0.5, 0.12, 0.05, (0, y, -0.21), 'oak', bevel=0.02)
    m.box(0.46, 0.06, 0.4, (0, 0.5, 0.01), 'red', 'fabric', bevel=0.03)


def sun(m):
    ball(m, 0.27, 0, 0.5, 0, 'yellow', sz=0.6, seg=34)
    for k in range(10):
        a = TAU * k / 10
        ball(m, 0.075, 0.41 * math.cos(a), 0.5 + 0.41 * math.sin(a), -0.02, 'orange', 1.25, 0.65, 0.5, rot=(0, 0, a), seg=16)


def shop(m):
    m.box(0.92, 0.62, 0.5, (0, 0.33, 0), 'cream', bevel=0.03)
    m.box(0.98, 0.1, 0.56, (0, 0.66, 0), 'wood', bevel=0.03)
    m.awning(0, 0.64, 0.26, 0.98, 0.24, ('cream', 'pink'), 8, 0.13)
    m.box(0.46, 0.26, 0.04, (-0.16, 0.24, 0.255), 'glass', 'shiny', bevel=0.012)
    m.box(0.22, 0.4, 0.04, (0.28, 0.22, 0.255), 'teal', bevel=0.015)
    for x, c in ((-0.3, 'red'), (-0.17, 'yellow'), (-0.04, 'green')):
        ball(m, 0.055, x, 0.15, 0.29, c, mat='shiny', seg=16)
    m.box(0.56, 0.17, 0.06, (0, 0.8, 0.2), 'pink', bevel=0.03)
    ball(m, 0.05, 0, 0.8, 0.24, 'butter', seg=14)
    m.box(1.06, 0.05, 0.64, (0, 0.02, 0.04), 'stone', 'matte', bevel=0.015)


def park(m):
    m.cyl(0.58, 0.6, 0.07, (0, 0.03, 0), 'grass', 'matte', seg=50, bevel=0.02)
    turned(m, [(0.07, 0.05), (0.05, 0.35)], (-0.33, 0, -0.14), 'wood', 'matte')
    for x, y, r in ((-0.33, 0.62, 0.22), (-0.46, 0.5, 0.14), (-0.2, 0.5, 0.14)):
        ball(m, r, x, y, -0.14, 'leaf', mat='matte')
    # A slide
    for s in (-1, 1):
        rod(m, (0.03, 0.05, s * 0.1 + 0.05), (0.03, 0.66, s * 0.1 + 0.05), 0.024, 'blue')
    for y in (0.18, 0.31, 0.44):
        rod(m, (0.03, y, -0.05), (0.03, y, 0.15), 0.02, 'yellow')
    m.box(0.24, 0.04, 0.24, (0.1, 0.53, 0.05), 'red', bevel=0.015)
    m.box(0.52, 0.04, 0.22, (0.36, 0.32, 0.05), 'red', 'shiny', bevel=0.015, rot=(0, 0, -0.87))
    for s in (-1, 1):
        m.box(0.52, 0.055, 0.025, (0.375, 0.34, 0.05 + s * 0.11), 'orange', 'shiny', bevel=0.012, rot=(0, 0, -0.87))


def bath(m):
    ball(m, 0.5, 0, 0.36, 0, 'white', 1.05, 0.62, 0.62, 'shiny', seg=40)
    ball(m, 0.5, 0, 0.52, 0, 'cream', 1.12, 0.09, 0.7, 'shiny', seg=40)
    for s in (-1, 1):
        ball(m, 0.07, s * 0.32, 0.06, 0.12, 'yellow', seg=18)
    for x, y, z, r in ((-0.33, 0.6, 0.05, 0.12), (-0.18, 0.68, 0.0, 0.15), (0, 0.64, 0.08, 0.14), (0.16, 0.68, 0, 0.13), (0.32, 0.6, 0.05, 0.12), (-0.06, 0.8, 0, 0.1), (0.1, 0.56, 0.18, 0.11), (-0.2, 0.56, 0.18, 0.11)):
        ball(m, r, x, y, z, 'glass' if x > 0 else 'white', mat='shiny', seg=22)
    ball(m, 0.09, 0.3, 0.76, 0.12, 'yellow', 1.2, 0.85, 0.9, seg=20)
    ball(m, 0.062, 0.36, 0.86, 0.13, 'yellow', seg=18)
    ball(m, 0.026, 0.43, 0.85, 0.14, 'orange', 1.3, 0.6, 1, seg=12)
    ball(m, 0.012, 0.375, 0.88, 0.19, 'ink', mat='shiny', seg=8)


def snow(m):
    ball(m, 0.5, 0, 0.0, 0, 'white', 1.15, 0.28, 0.75, 'matte', seg=40)
    for x, z, h in ((-0.27, -0.1, 0.62), (0.32, -0.12, 0.5)):
        rod(m, (x, 0.05, z), (x, 0.2, z), 0.04, 'wood')
        for k in range(3):
            m.cone(0.2 * h / 0.6 * (1 - k * 0.22), 0.26 * h / 0.6, (x, 0.28 * h / 0.6 + k * 0.17 * h / 0.6, z), 'leaf', 'matte', seg=24)
            ball(m, 0.09 * h / 0.6 * (1 - k * 0.2), x, 0.36 * h / 0.6 + k * 0.17 * h / 0.6, z, 'white', 1.05, 0.5, 1.05, 'matte', seg=18)
    for x, y in ((-0.45, 0.85), (-0.05, 0.95), (0.12, 0.62), (0.46, 0.86), (0.02, 0.38), (-0.55, 0.5), (0.58, 0.55), (0.26, 0.98)):
        ball(m, 0.035, x, y, 0.1, 'white', seg=12)


def mud(m):
    for x, z, r in ((0, 0, 0.42), (-0.3, 0.1, 0.24), (0.32, 0.08, 0.25), (0.1, 0.2, 0.28)):
        ball(m, r, x, 0.02, z, 'wood', 1.1, 0.2, 0.8, 'shiny', seg=30)
    for x, y, z, r in ((-0.42, 0.24, 0.1, 0.05), (0.45, 0.28, 0.05, 0.055), (0.36, 0.42, 0.0, 0.035), (-0.34, 0.4, 0.0, 0.035)):
        ball(m, r, x, y, z, 'wood', 0.8, 1.2, 0.8, 'shiny', seg=14)
    for x in (-0.13, 0.13):
        turned(m, [(0.1, 0.08), (0.095, 0.3), (0.115, 0.62), (0.095, 0.62), (0.075, 0.4)], (x, 0, -0.02), 'red', 'shiny')
        lying(m, 0.105, 0.025, (x, 0.61, -0.02), 'cream', 'shiny')
        ball(m, 0.11, x, 0.13, 0.08, 'red', 0.95, 0.75, 1.5, 'shiny', seg=22)
        m.cyl(0.085, 0.085, 0.01, (x, 0.585, -0.02), 'brick_dark', 'matte', seg=20)


def bug(m):
    ball(m, 0.33, 0, 0.32, -0.04, 'teal', 1.15, 0.88, 0.8, 'shiny', seg=36)
    rod(m, (0, 0.6, -0.02), (0, 0.2, 0.21), 0.012, 'ink', 'matte')
    for x, y in ((0.16, 0.45), (0.24, 0.27), (0.1, 0.24)):
        for s in (-1, 1):
            z = -0.04 + 0.264 * math.sqrt(max(0, 1 - (x / 0.38) ** 2 - ((y - 0.32) / 0.29) ** 2))
            ball(m, 0.05, s * x, y, z, 'yellow', 1, 1, 0.45, seg=16)
    ball(m, 0.2, 0, 0.68, 0.06, 'navy', 1.05, 0.9, 0.9, seg=28)
    eyes(m, 0.08, 0.7, 0.23, 0.055, 0.0, tall=1.1, splay=0.3, name='eyes')
    smile(m, 0, 0.6, 0.235, 0.04, 0.02, 0.01, 'white', curve=0.015)
    for s in (-1, 1):
        tube(m, curve((s * 0.07, 0.83, 0.05), (s * 0.1, 0.94, 0.05), (s * 0.18, 0.96, 0.06)), 0.015, 'navy')
        ball(m, 0.035, s * 0.19, 0.965, 0.06, 'orange', seg=14)
        for y, dx in ((0.42, 0.5), (0.26, 0.54), (0.12, 0.44)):
            tube(m, curve((s * 0.32, y, 0), (s * dx, y + 0.04, 0.03), (s * dx, y - 0.1, 0.06)), 0.022, 'navy')


# ---------------------------------------------------------------- people

def head(m, x, y, z, r, hair, style='short', joy=False, beard=False):
    ball(m, r, x, y, z, SKIN, 1, 1, 0.95, seg=34)
    h = lambda rr, hx, hy, hz, sx=1, sy=1, sz=1: ball(m, rr * r, x + hx * r, y + hy * r, z + hz * r, hair, sx, sy, sz, 'fabric', seg=26)  # noqa: E731
    h(1.06, 0, 0.16, -0.18, 1.02, 0.98, 0.96)
    if style == 'long':
        for s in (-1, 1):
            h(0.42, s * 0.88, -0.35, -0.12, 0.8, 1.9, 0.9)
        h(0.8, 0, -0.45, -0.55, 1.1, 1.1, 0.6)
        h(0.55, 0.35, 0.66, 0.5, 1.4, 0.55, 0.7)
    elif style == 'bunches':
        for s in (-1, 1):
            h(0.42, s * 1.18, 0.15, -0.1)
        h(0.5, -0.3, 0.7, 0.45, 1.5, 0.5, 0.7)
    else:
        h(0.5, 0.25, 0.75, 0.45, 1.6, 0.55, 0.7)
    if beard:
        for k in range(9):
            a = math.pi * (1.05 + 0.9 * k / 8)
            h(0.3, 0.72 * math.cos(a), 0.76 * math.sin(a) - 0.02, 0.45, 1, 1, 0.8)
        for s in (-1, 1):
            h(0.17, s * 0.2, -0.26, 0.92, 1.4, 0.7, 0.6)
    ball(m, 0.13 * r, x, y - 0.06 * r, z + 0.95 * r, mix(SKIN, 'orange', 0.25), seg=14)
    for s in (-1, 1):
        ball(m, 0.15 * r, x + s * 0.55 * r, y - 0.25 * r, z + 0.75 * r, 'pink', 1, 0.7, 0.4, 'matte', rot=(0, s * 0.7, 0), seg=14)
    if joy == 'sing':
        ball(m, 0.17 * r, x, y - 0.45 * r, z + 0.83 * r, 'brick_dark', 0.9, 1.1, 0.4, 'matte', seg=16)
    else:
        smile(m, x, y - (0.42 if not beard else 0.47) * r, z + 0.9 * r, 0.22 * r, 0.11 * r, 0.045 * r, 'brick_dark', curve=0.06 * r)
    for s in (-1, 1):
        ball(m, 0.115 * r, x + s * 0.36 * r, y + 0.12 * r, z + 0.88 * r, 'ink', 1, 1.25, 0.5, 'shiny', seg=16)
        ball(m, 0.035 * r, x + s * 0.36 * r + 0.03 * r, y + 0.17 * r, z + 0.95 * r, 'white', seg=8)


def grown_up(style, hair, top, beard=False):
    def build(m):
        ball(m, 0.34, 0, 0.06, 0, top, 1.2, 0.85, 0.7, 'fabric', seg=34)
        m.cyl(0.09, 0.1, 0.14, (0, 0.36, 0), SKIN, seg=20)
        head(m, 0, 0.66, 0, 0.28, hair, style, beard=beard)
    return build


def child(arms, legs, top, trousers, hair, style='short', joy=False, lean=0.0, extra=None, y0=0.0):
    """`arms` and `legs` are each two bent lines: (elbow, hand) and (knee, foot), left of the picture first."""
    def build(m):
        ball(m, 0.17, lean * 0.5, 0.42 + y0, 0, top, 0.95, 1.1, 0.8, 'fabric', rot=(0, 0, -lean), seg=28)
        ball(m, 0.145, 0, 0.31 + y0, 0, trousers, 1.05, 0.75, 0.85, 'fabric', seg=26)
        for s, (knee, foot) in zip((-1, 1), legs):
            tube(m, [(s * 0.07, 0.3 + y0, 0), knee, foot], 0.058, trousers, 'fabric')
            ball(m, 0.075, foot[0] + 0.025, foot[1] - 0.01, foot[2] + 0.03, 'red', 1.2, 0.7, 1.25, seg=18)
        for s, (elbow, hand) in zip((-1, 1), arms):
            sh = (lean * 0.8 + s * 0.13, 0.51 + y0, 0.02)
            tube(m, [sh, elbow], 0.05, top, 'fabric')
            tube(m, [elbow, hand], 0.042, SKIN)
            ball(m, 0.052, *hand, SKIN, seg=16)
        head(m, lean, 0.76 + y0, 0.02, 0.2, hair, style, joy)
        if extra:
            extra(m)
    return build


def notes(m):
    for x, y in ((0.42, 0.72), (0.52, 0.9)):
        rod(m, (x + 0.045, y, 0.05), (x + 0.045, y + 0.17, 0.05), 0.014, 'purple')
        ball(m, 0.05, x, y, 0.05, 'purple', 1.2, 0.85, 0.6, seg=16)
        ball(m, 0.03, x + 0.07, y + 0.15, 0.05, 'purple', 1.4, 0.7, 0.6, seg=12)


def claps(m):
    for a in (-0.7, 0, 0.7):
        rod(m, (0.1 * math.sin(a), 0.47 + 0.11 * math.cos(a), 0.33), (0.17 * math.sin(a), 0.47 + 0.19 * math.cos(a), 0.33), 0.014, 'yellow')


def hopping(m):
    m.cyl(0.24, 0.24, 0.012, (0, 0.005, 0), mix('stone', 'white', 0.3), 'matte', seg=36, bevel=0.0)


stand = (((-0.08, 0.17, 0), (-0.09, 0.05, 0.02)), ((0.08, 0.17, 0), (0.09, 0.05, 0.02)))
PICS = {
    'cat': animal('cat', 'orange', 'point', 'muzzle'), 'dog': animal('puppy', 'oak', 'floppy', 'muzzle'), 'fox': animal('fox', 'brick', 'point', 'snout'),
    'pig': animal('pig', 'pink', 'point', 'snout'), 'hen': animal('hen', 'white', 'none', 'beak', 'wings'),
    'box': box, 'rope': rope, 'cup': cup, 'hat': hat, 'bag': bag, 'pen': pen, 'bed': bed, 'door': door, 'tent': tent, 'milk': milk, 'chair': chair, 'sun': sun,
    'jam': jam, 'sock': sock, 'shop': shop, 'park': park, 'bath': bath, 'snow': snow, 'mud': mud, 'bug': bug,
    'mum': grown_up('long', 'wood', 'teal'), 'dad': grown_up('short', mix('wood', 'ink', 0.4), 'blue', True),
    'run': child((((-0.18, 0.38, 0.1), (-0.05, 0.36, 0.2)), ((0.3, 0.44, -0.08), (0.36, 0.58, -0.02))), (((-0.2, 0.2, 0), (-0.37, 0.24, -0.06)), ((0.2, 0.24, 0.06), (0.25, 0.05, 0.08))), 'orange', 'blue', 'wood', lean=0.08),
    'hop': child((((-0.29, 0.56, 0.02), (-0.36, 0.74, 0.04)), ((0.29, 0.56, 0.02), (0.36, 0.74, 0.04))), (((-0.09, 0.17, 0.05), (-0.08, 0.05, 0)), ((0.18, 0.24, 0.1), (0.12, 0.13, -0.05))), 'pink', 'purple', 'oak', 'bunches', extra=hopping, y0=0.16),
    'sing': child((((-0.26, 0.4, 0.06), (-0.34, 0.52, 0.12)), ((0.26, 0.4, 0.06), (0.34, 0.52, 0.12))), stand, 'purple', 'blue', 'ink', joy='sing', extra=notes),
    'clap': child((((-0.25, 0.32, 0.1), (-0.05, 0.47, 0.27)), ((0.25, 0.32, 0.1), (0.05, 0.47, 0.27))), stand, 'green', 'blue', 'wood', extra=claps),
}


def comb(m):
    """The hen's red comb and wattle."""
    for x, y, r in ((0, 1.03, 0.07), (0, 1.0, 0.055), (0, 1.0, 0.05)):
        ball(m, r, x, y, {0.07: 0, 0.055: 0.1, 0.05: -0.09}[r], 'red', seg=16)
    ball(m, 0.04, 0, 0.52, 0.29, 'red', 0.8, 1.2, 0.7, seg=14)


if __name__ == '__main__':
    sr.group('dt_pics', light='portrait')
    some = [w for w in os.environ.get('PICS', '').split(',') if w]
    for name, fn in PICS.items():
        if some and name not in some:
            continue

        def build(m, fn=fn, name=name):
            fn(m)
            if name == 'hen':
                comb(m)
        m = sr.model('pic', build)
        if name in ('jam', 'sock'):
            # One of the friends' hand toys, bigger
            sr.scale(m, 'all', 3.2)
            sr.move(m, 'all', (-0.1 if name == 'sock' else 0, 0.62 if name == 'sock' else 0.5, 0))
        sr.setup_sprite_scene(246, 1.46, 1.42, angle='front_high', origin=(0.5, 0.17), samples=20)
        sr.render_still(m, name)
    sr.finish()

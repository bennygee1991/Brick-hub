"""A03, A08, A12 to A14, A24, A25 and A28: the big machines, the cabinets, the Prize Counter and its prizes.

    npm run sprites -- homework --only arcade_machines        TOYS=box,claw for some of them

The machines face the front. Numbers, words and the pictures on the screens are drawn by the game."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arcade import FLAT, TAU, ball, curve, disc, duck, frog, lying, mix, professor, racer, rim, rod, slab, smile, sr, star_pts, token, tube, turned  # noqa: E402
from arcade_games import shoot  # noqa: E402
import arcade_penny as pn  # noqa: E402

CAPS = ('blue', 'pink', 'green', 'yellow', 'orange', 'purple')


def round_rect(w, h, r, n=8):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a0 + 90 * k / n)), cy + r * math.sin(math.radians(a0 + 90 * k / n))) for k in range(n + 1)]
    return pts


def plate(m, w, h, r, d, col, at, mat='toy', bevel=0.03):
    slab(m, round_rect(w, h, r), d, col, at, mat, bevel=bevel)


def frame(m, w, h, r, t, col, z, mat='toy'):
    """A round-cornered frame, like a pipe bent into a window."""
    pts = [(x, y, z) for x, y in round_rect(w, h, r)]
    tube(m, pts + pts[:2], t, col, mat, seg=12)


def bulbs(m, n, w, y, z, r, cols=('butter', 'yellow')):
    for k in range(n):
        x = -w / 2 + w * k / (n - 1)
        m.cyl(r * 1.15, r * 1.15, r * 0.6, (x, y, z), 'slate', 'metal', seg=20, rot=FLAT)
        ball(m, r, x, y, z + r * 0.5, cols[k % len(cols)], mat='shiny', seg=18)


# ---------------------------------------------------------------- the cabinets on the floor (1.2 x 1.8, as the game's drawing)

def cabinet(col):
    def build(m):
        W, H = 1.02, 1.54
        for s in (-1, 1):
            ball(m, 0.07, s * 0.36, -0.79, 0.12, 'ink', 1.2, 0.8, 1)
        plate(m, W, H, 0.13, 0.5, col, (0, 0, 0), 'shiny', 0.05)
        plate(m, 0.9, 0.62, 0.08, 0.1, 'ink', (0, 0.38, 0.25), 'toy')
        plate(m, 0.8, 0.52, 0.05, 0.06, 'cream', (0, 0.38, 0.29), 'matte', 0.015)
        m.box(0.96, 0.2, 0.34, (0, -0.075, 0.3), 'navy', bevel=0.055, rot=(0.35, 0, 0))
        for x, c in ((-0.25, 'red'), (0, 'yellow'), (0.25, 'blue')):
            m.cyl(0.078, 0.078, 0.06, (x, -0.025, 0.46), mix(c, 'ink', 0.35), seg=26, rot=(0.9, 0, 0))
            ball(m, 0.07, x, -0.02, 0.48, c, 1, 1, 0.7, 'shiny', rot=(-0.6, 0, 0))
        plate(m, 0.86, 0.46, 0.08, 0.04, mix(col, 'ink', 0.1), (0, -0.45, 0.24), 'shiny')
    return build


def trim(col, edge, mat):
    def build(m):
        frame(m, 1.08, 1.6, 0.15, 0.045, col, 0.1, mat)
        for s in (-1, 1):
            for t in (-1, 1):
                ball(m, 0.075, s * 0.505, t * 0.765, 0.12, edge, mat='shiny')
    return build


def plaque(col, edge, mat):
    def build(m):
        plate(m, 0.5, 0.2, 0.08, 0.08, edge, (0, 0, 0), mat)
        plate(m, 0.44, 0.145, 0.06, 0.1, col, (0, 0, 0.01), mat)
        slab(m, star_pts(0.075), 0.03, edge, (0, 0, 0.07), 'shiny', bevel=0.008)
    return build


# ---------------------------------------------------------------- roll-a-ball and pinball

def board(m):
    plate(m, 3.16, 1.32, 0.22, 0.16, 'oak', (0, 0, -0.1), 'plank', 0.06)
    plate(m, 2.98, 1.14, 0.17, 0.12, 'cream', (0, 0, -0.03), 'matte', 0.03)
    for s in (-1, 1):
        for t in (-1, 1):
            ball(m, 0.05, s * 1.45, t * 0.53, 0.05, 'wood', sz=0.6)


def ring_cup(col):
    def build(m):
        disc(m, 0.38, 0.06, (0, 0, -0.1), 'navy', 'matte', 0.01)
        turned(m, [(0.5, -0.1), (0.52, 0.02), (0.44, 0.12), (0.35, 0.1), (0.33, -0.08)], (0, 0, 0), col, 'shiny', rot=FLAT)
        rim(m, 0.43, 0.075, (0, 0, 0.05), col, 'shiny')
    return build


def big_ball(m):
    ball(m, 0.5, 0, 0, 0, 'red', mat='shiny', seg=56)
    m.torus(0.475, 0.04, (0, 0, 0), 'butter', 'shiny', seg=56, rseg=12, rot=(0.7, 0, 0.5))


def pinball_table(m):
    plate(m, 4.72, 2.76, 0.32, 0.3, 'oak', (0, 0, -0.2), 'plank', 0.07)
    plate(m, 4.44, 2.48, 0.22, 0.1, 'plum', (0, 0, -0.03), 'toy', 0.03)
    frame(m, 4.48, 2.52, 0.24, 0.055, 'silver', 0.05, 'metal')
    bulbs(m, 9, 3.96, 1.32, -0.02, 0.045)
    for x, y, r in ((-1.45, 0.95, 0.1), (0.1, -0.2, 0.08), (1.3, 0.3, 0.09), (-1.2, -0.75, 0.07), (0.9, -0.85, 0.08), (0.2, 1.0, 0.07)):
        slab(m, star_pts(r), 0.03, mix('plum', 'lilac', 0.45), (x, y, 0.03), bevel=0.01)

    def way(p0, p1, p2, col, r, z):
        tube(m, [(x / 100 - 2.4, 1.4 - y / 100, z) for x, y in [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]) for t in [k / 16 for k in range(17)]]], r, col)
    way((424, 74), (424, 160), (424, 250), 'lilac', 0.03, 0.05)
    way((214, 28), (190, 46), (200, 66), 'lilac', 0.03, 0.05)
    way((340, 28), (358, 46), (344, 64), 'lilac', 0.03, 0.05)
    way((110, 246), (150, 254), (190, 260), 'lilac', 0.03, 0.05)


def bumper(col):
    def build(m):
        disc(m, 0.52, 0.2, (0, 0, 0), mix(col, 'ink', 0.25), 'toy', 0.05)
        turned(m, [(0.5, 0.08), (0.52, 0.16), (0.42, 0.26), (0, 0.28)], (0, 0, 0), col, 'shiny', rot=FLAT, seg=52)
        disc(m, 0.31, 0.08, (0, 0, 0.3), 'white', 'shiny', 0.02)
        slab(m, star_pts(0.21), 0.05, col, (0, 0, 0.36), 'shiny', bevel=0.015)
    return build


def knob(m):
    rod(m, (0, -0.72, -0.1), (0, -0.3, -0.1), 0.08, 'silver', 'metal')
    for k in range(4):
        m.torus(0.1, 0.03, (0, -0.68 + k * 0.09, -0.1), 'steel', 'metal', seg=24, rseg=8, rot=(0.12, 0, 0))
    ball(m, 0.5, 0, 0, 0, 'red', 1, 1, 0.45, 'shiny', seg=52)
    disc(m, 0.375, 0.1, (0, 0, 0.2), 'cream', 'toy', 0.03)


def steel_ball(m):
    ball(m, 0.5, 0, 0, 0, 'silver', mat='metal', seg=44)
    ball(m, 0.1, -0.17, 0.2, 0.42, 'white', 1.3, 0.8, 0.4, 'shiny')


# ---------------------------------------------------------------- the riddle box

def riddle_box(m):
    plate(m, 1.5, 1.05, 0.09, 1.0, 'teal', (0, 0, -0.4), 'toy', 0.05)
    plate(m, 0.86, 0.72, 0.1, 0.08, mix('teal', 'white', 0.18), (0, 0, 0.12), 'toy')
    for s in (-1, 1):
        for t in (-1, 1):
            ball(m, 0.15, s * 0.66, t * 0.44, 0.02, 'butter', mat='shiny')
        tube(m, [(s * 0.72, -0.34, 0.1), (s * 0.72, 0.34, 0.1)], 0.035, 'plum')
        tube(m, [(-0.56, s * 0.49, 0.1), (0.56, s * 0.49, 0.1)], 0.035, 'plum')


def lid(m):
    m.box(1.52, 0.12, 1.0, (0, 0, -0.4), 'teal', bevel=0.05)
    tube(m, [(-0.7, 0.0, 0.11), (0.7, 0.0, 0.11)], 0.035, 'plum')
    ball(m, 0.09, 0, 0.12, -0.3, 'butter', mat='shiny')


def crank(m):
    disc(m, 0.1, 0.12, (-0.12, -0.14, 0), 'silver', 'metal')
    tube(m, [(-0.12, -0.14, 0.05), (0.12, -0.14, 0.08), (0.12, 0.12, 0.08)], 0.045, 'silver', 'metal')
    ball(m, 0.13, 0.12, 0.2, 0.08, 'orange', mat='shiny')


def prof_up(m):
    # Up on his spring, pointing at the joke
    professor(m)
    pts = []
    for k in range(66):
        a = TAU * k / 11
        pts.append((0.26 * math.cos(a), -1.62 + 0.92 * k / 65, 0.26 * math.sin(a)))
    tube(m, pts, 0.045, 'pink', 'shiny', seg=10)
    turned(m, [(0, -0.82), (0.36, -0.8), (0.34, -0.66), (0.2, -0.46), (0, -0.42)], (0, 0, 0), 'plum', seg=36)
    for s in (-1, 1):
        ball(m, 0.12, s * 0.12, -0.5, 0.26, 'orange', 1, 0.7, 0.5, 'fabric', rot=(0, 0, s * 0.3))
    ball(m, 0.05, 0, -0.5, 0.32, 'orange', mat='fabric')
    tube(m, [(0.28, -0.62, 0.05), (0.55, -0.55, 0.15), (0.72, -0.34, 0.25)], 0.075, 'plum')
    ball(m, 0.13, 0.76, -0.27, 0.27, 'white')
    tube(m, [(0.8, -0.25, 0.3), (1.0, -0.2, 0.34)], 0.045, 'white')
    ball(m, 0.05, 0.7, -0.15, 0.3, 'white', 0.8, 1.3, 0.8)
    tube(m, [(-0.28, -0.62, 0.05), (-0.5, -0.72, 0.18), (-0.38, -0.88, 0.32)], 0.075, 'plum')
    ball(m, 0.12, -0.36, -0.9, 0.34, 'white')


# ---------------------------------------------------------------- the token pusher (3.6 x 2.5, as the game's drawing)

def pusher(m):
    plate(m, 3.46, 2.36, 0.26, 0.4, 'red', (0, 0, -0.3), 'shiny', 0.08)
    plate(m, 3.16, 1.48, 0.14, 0.1, 'ink', (0, 0.13, -0.09), 'toy')
    plate(m, 3.06, 1.38, 0.1, 0.08, 'plum', (0, 0.13, -0.05), 'matte', 0.02)
    bulbs(m, 11, 2.9, 1.01, -0.1, 0.06)
    plate(m, 0.52, 0.15, 0.07, 0.1, 'yellow', (0, 0.85, 0.02), 'shiny')
    plate(m, 0.36, 0.06, 0.028, 0.12, 'ink', (0, 0.85, 0.03), 'matte', 0.01)
    plate(m, 2.24, 0.4, 0.15, 0.12, mix('red', 'ink', 0.35), (0, -0.92, -0.06), 'shiny')
    plate(m, 2.1, 0.28, 0.11, 0.1, 'navy', (0, -0.92, 0.0), 'matte')


def shelf(m):
    m.box(2.7, 0.1, 1.0, (0, 0, -0.5), 'lilac', 'shiny', bevel=0.03)
    m.box(2.82, 0.2, 0.1, (0, -0.06, 0.02), 'purple', 'shiny', bevel=0.04)


def low_shelf(m):
    m.box(2.9, 0.1, 1.05, (0, 0, -0.5), 'mint', 'shiny', bevel=0.03)
    m.box(2.96, 0.12, 0.1, (0, -0.02, 0.03), 'leaf', 'shiny', bevel=0.04)


def gift(m):
    m.box(0.8, 0.62, 0.6, (0, 0.33, 0), 'pink', 'toy', bevel=0.06)
    m.box(0.16, 0.65, 0.63, (0, 0.33, 0), 'butter', bevel=0.03)
    m.box(0.83, 0.65, 0.14, (0, 0.33, 0), 'butter', bevel=0.03)
    for s in (-1, 1):
        ball(m, 0.17, s * 0.17, 0.76, 0, 'butter', 1.1, 0.7, 0.55, 'fabric', rot=(0, 0, s * 0.45))
    ball(m, 0.08, 0, 0.7, 0.05, 'yellow', mat='fabric')


# ---------------------------------------------------------------- the claw (2.7 square, as the game's drawing)

def claw_machine(m):
    plate(m, 2.6, 2.6, 0.24, 0.5, 'red', (0, 0, -0.4), 'shiny', 0.08)
    plate(m, 2.4, 1.98, 0.12, 0.1, 'ink', (0, 0.07, -0.14), 'toy')
    plate(m, 2.28, 1.87, 0.08, 0.08, 'sky', (0, 0.07, -0.1), 'matte', 0.02)
    m.box(2.26, 0.1, 0.12, (0, 0.95, -0.02), 'silver', 'metal', bevel=0.03)
    plate(m, 0.24, 0.62, 0.04, 0.12, 'navy', (1.0, -0.55, -0.04), 'matte', 0.02)
    m.box(0.06, 0.68, 0.16, (0.87, -0.52, -0.02), 'silver', 'metal', bevel=0.02)
    m.box(1.4, 0.2, 0.34, (-0.36, -1.08, 0.0), 'navy', bevel=0.05, rot=(0.25, 0, 0))
    for x, c in ((-0.88, 'yellow'), (-0.64, 'blue')):
        ball(m, 0.075, x, -1.04, 0.17, c, 1, 1, 0.6, 'shiny')
    rod(m, (-0.25, -1.04, 0.15), (-0.2, -0.9, 0.3), 0.03, 'silver', 'metal')
    ball(m, 0.085, -0.19, -0.88, 0.32, 'pink', mat='shiny')
    plate(m, 0.62, 0.3, 0.08, 0.12, 'navy', (0.87, -1.08, 0.0), 'matte')
    plate(m, 0.5, 0.18, 0.05, 0.1, 'ink', (0.87, -1.09, 0.03), 'matte')


def capsule(col):
    def build(m):
        ball(m, 0.5, 0, 0, 0, 'glass', mat='shiny', seg=44)
        ball(m, 0.505, 0, -0.012, 0, col, mat='shiny', seg=44)
        # The clear half sits in front of the coloured one
        turned(m, [(0.515, 0), (0.5, 0.14), (0.42, 0.3), (0.26, 0.45), (0, 0.515)], (0, 0, 0), mix('glass', 'white', 0.5), 'shiny')
        lying(m, 0.505, 0.035, (0, 0, 0), 'white')
        ball(m, 0.09, -0.2, 0.28, 0.4, 'white', 1.4, 0.7, 0.4, 'shiny', rot=(0, 0, 0.6))
    return build


def claw_hand(m):
    m.cyl(0.13, 0.17, 0.2, (0, 0.12, 0), 'silver', 'metal', seg=30, bevel=0.03)
    lying(m, 0.16, 0.03, (0, 0.06, 0), 'steel', 'metal')
    for k, s in enumerate((-1, 1)):
        pts = [(s * 0.1, 0.02, 0), (s * 0.27, -0.04, 0), (s * 0.3, -0.2, 0), (s * 0.24, -0.34, 0), (s * 0.12, -0.42, 0)]
        tube(m, pts, 0.042, 'silver', 'metal')
        ball(m, 0.06, *pts[-1], 'pink', mat='shiny')
    tube(m, [(0, 0.02, -0.1), (0, -0.05, -0.27), (0, -0.2, -0.3), (0, -0.4, -0.13)], 0.04, 'steel', 'metal')


def a_star(m):
    slab(m, star_pts(0.5), 0.2, 'yellow', mat='shiny', bevel=0.06)


def beach_ball(m):
    ball(m, 0.5, 0, 0, 0, 'red', mat='shiny', seg=44)
    for k in range(3):
        m.torus(0.47, 0.05, (0, 0, 0), ('butter', 'white', 'yellow')[k], 'shiny', seg=48, rseg=12, rot=(0.4, k * 1.05, 0.3))


# ---------------------------------------------------------------- the Prize Counter and prizes

def counter(m):
    m.box(2.4, 0.86, 0.7, (0, 0.45, 0), 'plum', bevel=0.07)
    m.box(2.2, 0.6, 0.1, (0, 0.47, 0.34), 'cream', 'matte', bevel=0.03)
    for x, c in ((-0.75, 'red'), (-0.25, 'yellow'), (0.25, 'green'), (0.75, 'blue')):
        ball(m, 0.17, x, 0.42, 0.42, c, 1, 1, 0.6, 'shiny')
    m.box(2.6, 0.15, 0.95, (0, 0.93, 0.03), 'oak', 'plank', bevel=0.05)
    m.box(2.52, 0.12, 0.8, (0, 0.05, 0.02), 'oak', 'plank', bevel=0.04)
    # What is on it
    m.box(0.5, 0.42, 0.42, (-0.8, 1.22, 0.05), 'pink', bevel=0.05)
    m.box(0.1, 0.44, 0.44, (-0.8, 1.22, 0.05), 'butter', bevel=0.02)
    for s in (-1, 1):
        ball(m, 0.12, -0.8 + s * 0.12, 1.5, 0.05, 'butter', 1.1, 0.7, 0.5, 'fabric', rot=(0, 0, s * 0.45))
    slab(m, star_pts(0.32), 0.13, 'yellow', (0.0, 1.31, 0.08), 'shiny', bevel=0.04)
    ball(m, 0.24, 0.68, 1.2, 0.05, 'green', 1.1, 0.85, 0.9, 'shiny')
    for s in (-1, 1):
        ball(m, 0.09, 0.68 + s * 0.12, 1.42, 0.08, 'green', mat='shiny')
        ball(m, 0.055, 0.68 + s * 0.12, 1.43, 0.14, 'white', mat='shiny', seg=16)
        ball(m, 0.032, 0.68 + s * 0.115, 1.43, 0.18, 'ink', mat='shiny', seg=12)
    turned(m, [(0, 0.12), (0.06, 0.1), (0.12, 0.02), (0.13, 0), (0, 0)], (1.1, 1.01, 0.25), 'silver', 'metal', seg=30)


def shelf_plank(m):
    m.box(6.0, 0.16, 0.5, (0, 0, 0), 'plum', 'shiny', bevel=0.06)
    for k in range(22):
        ball(m, 0.05, -2.84 + k * 0.27, 0.0, 0.27, 'butter', mat='shiny', seg=14)


def mini_pinball(m):
    for x in (-0.36, 0.36):
        for z in (-0.4, 0.4):
            rod(m, (x, 0, z), (x, 0.4 + (0.18 if z < 0 else 0), z), 0.045, 'navy')
    m.box(0.95, 0.14, 1.1, (0, 0.5, 0), 'purple', bevel=0.05, rot=(0.2, 0, 0))
    m.box(0.8, 0.05, 0.92, (0, 0.575, 0.01), mix('purple', 'white', 0.3), 'shiny', bevel=0.02, rot=(0.2, 0, 0))
    for x, z, c in ((-0.18, -0.1, 'red'), (0.18, -0.16, 'yellow'), (0.0, 0.18, 'blue')):
        m.cyl(0.12, 0.12, 0.13, (x, 0.65 - z * 0.2, z), c, 'shiny', seg=26, bevel=0.03)
    m.box(0.95, 0.5, 0.14, (0, 0.95, -0.52), 'teal', bevel=0.05)
    slab(m, star_pts(0.17), 0.05, 'yellow', (0, 0.95, -0.43), 'shiny')
    ball(m, 0.055, 0.32, 0.56, 0.3, 'silver', mat='metal')


def mini_claw(m):
    m.box(0.86, 0.36, 0.72, (0, 0.18, 0), 'red', 'shiny', bevel=0.06)
    m.box(0.86, 0.2, 0.72, (0, 1.12, 0), 'red', 'shiny', bevel=0.06)
    m.box(0.72, 0.66, 0.1, (0, 0.7, -0.3), 'sky', 'matte', bevel=0.02)
    for x in (-0.39, 0.39):
        for z in (-0.31, 0.31):
            rod(m, (x, 0.3, z), (x, 1.1, z), 0.04, 'red')
    rod(m, (0, 1.02, 0), (0, 0.86, 0), 0.02, 'slate')
    for s in (-1, 1):
        tube(m, [(0, 0.86, 0), (s * 0.12, 0.8, 0), (s * 0.12, 0.68, 0)], 0.025, 'silver', 'metal', seg=8)
    for x, z, c in ((-0.2, 0.1, 'pink'), (0.03, 0.16, 'yellow'), (0.24, 0.06, 'green'), (-0.06, -0.12, 'blue')):
        ball(m, 0.12, x, 0.46, z, c, mat='shiny')
    m.box(0.3, 0.16, 0.05, (0.2, 0.16, 0.36), 'navy', bevel=0.03)
    ball(m, 0.05, -0.2, 0.2, 0.38, 'yellow', mat='shiny')
    for k in range(6):
        ball(m, 0.035, -0.33 + k * 0.132, 1.12, 0.37, 'butter', mat='shiny', seg=12)


def sweet_bench(m):
    m.box(2.2, 0.14, 0.75, (0, 0.5, 0.05), 'oak', 'plank', bevel=0.05)
    for s, lid_ in ((-1, 'red'), (1, 'blue')):
        x = s * 0.72
        m.cyl(0.24, 0.27, 0.45, (x, 0.22, 0.05), 'navy', seg=30, bevel=0.03)
        for k in range(17):
            a = k * 2.4
            ball(m, 0.13, x + 0.2 * math.cos(a), 0.7 + (k // 4) * 0.17, -0.02 + 0.2 * math.sin(a), ('pink', 'yellow', 'green', 'orange', 'purple', 'teal')[(k + (s > 0)) % 6], mat='shiny', seg=18)
        lying(m, 0.33, 0.045, (x, 0.6, 0), 'glass', 'shiny')
        lying(m, 0.33, 0.045, (x, 1.4, 0), 'glass', 'shiny')
        for t in (-1, 1):
            tube(m, [(x + t * 0.36, 0.6, 0), (x + t * 0.37, 1.0, 0), (x + t * 0.33, 1.42, 0)], 0.032, 'glass', 'shiny')
        m.cyl(0.35, 0.37, 0.15, (x, 1.5, 0), lid_, 'shiny', seg=36, bevel=0.04)


def penny_statue(m):
    m.box(1.3, 0.34, 0.8, (0, -0.95, 0), 'stone', 'matte', bevel=0.07)
    m.box(1.05, 0.12, 0.66, (0, -0.76, 0), mix('stone', 'white', 0.3), 'matte', bevel=0.04)
    pn.penny(pn.cap, 'wave')(m)


def duck_pond(m):
    m.torus(1.1, 0.19, (0, 0.13, 0), 'stone', 'matte', seg=56, rseg=16, rot=FLAT)
    m.cyl(1.05, 1.05, 0.1, (0, 0.1, 0), 'sky', 'shiny', seg=56)
    for x, z, hat, s in ((-0.45, -0.12, 'red', 1.15), (0.42, -0.28, 'blue', 0.95), (0.25, 0.42, 'pink', 0.95)):
        y = 0.14
        ball(m, 0.3 * s, x, y + 0.14 * s, z, 'yellow', 1.15, 0.75, 0.9, 'shiny')
        ball(m, 0.13 * s, x - 0.31 * s, y + 0.26 * s, z, 'yellow', 1, 0.8, 0.8, 'shiny')
        ball(m, 0.19 * s, x + 0.15 * s, y + 0.44 * s, z + 0.04, 'yellow', mat='shiny')
        ball(m, 0.08 * s, x + 0.33 * s, y + 0.41 * s, z + 0.08, 'orange', 1.2, 0.45, 1, 'shiny')
        ball(m, 0.032 * s, x + 0.24 * s, y + 0.49 * s, z + 0.19 * s, 'ink', mat='shiny', seg=12)
        ball(m, 0.15 * s, x + 0.12 * s, y + 0.59 * s, z + 0.02, hat, 1, 0.75, 1, 'fabric')
        lying(m, 0.14 * s, 0.03 * s, (x + 0.12 * s, y + 0.57 * s, z + 0.02), 'cream')


def bulb_arch(m):
    pts = [(-1.0, 0.1, 0)] + [(-1.0 * math.cos(a), 1.15 + 1.0 * math.sin(a), 0) for a in [math.pi * k / 24 for k in range(25)]] + [(1.0, 0.1, 0)]
    tube(m, pts, 0.14, 'plum', 'shiny', seg=20)
    for s in (-1, 1):
        m.cyl(0.24, 0.3, 0.16, (s * 1.0, 0.08, 0), 'oak', 'plank', seg=32, bevel=0.04)
    for k in range(13):
        a = math.pi * k / 12
        ball(m, 0.09, -math.cos(a), 1.15 + math.sin(a), 0.15, 'butter' if k % 2 else 'yellow', mat='shiny')
    for s in (-1, 1):
        for y in (0.85, 0.55):
            ball(m, 0.09, s * 1.0, y, 0.15, 'butter' if y > 0.7 else 'yellow', mat='shiny')


def small_prof(m):
    prof_up(m)
    with m.node('case', (0, -1.6, 0)):
        plate(m, 1.1, 0.8, 0.08, 0.9, 'teal', (0, -1.85, 0), 'toy', 0.05)
        for s in (-1, 1):
            for t in (-1, 1):
                ball(m, 0.11, s * 0.48, -1.85 + t * 0.33, 0.4, 'butter', mat='shiny')


COLS = ('teal', 'green', 'pink', 'blue', 'orange', 'red', 'purple', 'lilac', 'yellow', 'mint')
TRIMS = {'bronze': ('oak', 'orange', 'shiny'), 'silver': ('silver', 'steel', 'metal'), 'gold': ('yellow', 'orange', 'shiny')}
GROUPS = {
    'arcade_floor': {**{f'cab_{c}': (cabinet(c), 300, 1.2, 1.8, 'front', 0.5) for c in COLS},
                     **{f'trim_{t}': (trim(*v), 300, 1.24, 1.8, 'front', 0.5) for t, v in TRIMS.items()},
                     **{f'plaque_{t}': (plaque(*v), 120, 0.6, 0.3, 'front', 0.5) for t, v in TRIMS.items()},
                     'counter': (counter, 440, 2.75, 1.9, 'room', 0.09)},
    'arcade_ball': {'board': (board, 1040, 3.3, 1.45, 'front', 0.5), 'ball': (big_ball, 220, 1.1, 1.1, 'front', 0.5),
                    **{f'ring_{c}': (ring_cup(c), 180, 1.1, 1.1, 'front', 0.5) for c in ('red', 'yellow', 'blue', 'green', 'orange')}},
    'arcade_pinball': {'table': (pinball_table, 1240, 4.9, 2.94, 'front', 0.5), 'knob': (knob, 220, 1.1, 1.35, 'front', 0.6), 'steel': (steel_ball, 72, 1.1, 1.1, 'front', 0.5),
                       **{f'bumper_{c}': (bumper(c), 170, 1.15, 1.15, 'front', 0.5) for c in ('red', 'yellow', 'blue')}},
    'arcade_riddle': {'box': (riddle_box, 480, 1.7, 1.2, 'front', 0.5), 'lid': (lid, 480, 1.7, 0.6, 'front_high', 0.3), 'crank': (crank, 130, 0.62, 0.7, 'front', 0.5), 'prof': (prof_up, 560, 2.3, 2.5, 'front', 0.7)},
    'arcade_pusher': {'machine': (pusher, 1000, 3.62, 2.52, 'front', 0.5), 'shelf': (shelf, 820, 2.95, 1.15, 'table', 0.2), 'low': (low_shelf, 860, 3.1, 1.15, 'table', 0.2),
                      'gift': (gift, 140, 1.05, 1.2, 'front_high', 0.17)},
    'arcade_claw': {'machine': (claw_machine, 800, 2.75, 2.75, 'front', 0.5), 'claw': (claw_hand, 170, 0.8, 0.85, 'front', 0.6), 'star': (a_star, 170, 1.1, 1.1, 'front', 0.5), 'ball': (beach_ball, 170, 1.1, 1.1, 'front', 0.5),
                    **{f'cap_{c}': (capsule(c), 110, 1.12, 1.12, 'front', 0.5) for c in CAPS}},
    'arcade_prizes': {'pinball': (mini_pinball, 240, 1.65, 1.95, 'three_quarter', 0.27), 'mini_claw': (mini_claw, 220, 1.35, 1.75, 'three_quarter', 0.17), 'professor': (small_prof, 260, 2.3, 3.3, 'front', 0.72),
                      'bench': (sweet_bench, 260, 2.4, 1.85, 'room', 0.12), 'statue': (penny_statue, 260, 1.95, 2.3, 'front', 0.52), 'pond': (duck_pond, 260, 2.75, 2.1, 'table', 0.46), 'arch': (bulb_arch, 260, 2.7, 2.45, 'room', 0.08),
                      'star_flat': (a_star, 200, 1.1, 1.1, 'front', 0.5)},
}

if __name__ == '__main__':
    shoot(GROUPS)

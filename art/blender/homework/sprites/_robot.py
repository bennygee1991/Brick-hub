"""T-03 the child's robot, made of glossy construction-kit parts. Each part is a picture of its own, so the
game can show the ones built so far; `paper` makes the same shapes as cream templates for the rest.
The screen is left empty: the game lays a face on it, and a hat on the head (see POINTS)."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube as fine_tube  # noqa: E402

FOOT, HIP, SHOULDER, NECK, TOP = 0.27, 0.56, 0.95, 1.09, 1.56
HATS = ('party', 'top', 'crown', 'propeller', 'chef', 'cowhand', 'flowerpot', 'cone')
PAINTS = ('orange', 'blue', 'green', 'pink', 'purple', 'teal')
# Which nodes make up each part the child wins. The first is the back of the picture, the last the front
PARTS = {'jetpack': ('jetpack', 'flame'), 'legs': ('leg_r', 'leg_l'), 'wheels': ('wheel_r', 'wheel_l'), 'antenna': ('antenna', 'ball'),
         'body': ('trunk',), 'head': ('head',), 'arms': ('arm_r', 'arm_l'), 'heart': ('heart',)}
# Where the face and the hat go: (node, place). Each picture says where they are in it
POINTS = {'face': ('head', (0, 1.325, 0.262)), 'hat': ('head', (-0.07, TOP - 0.01, 0)), 'crate': ('trunk', (0, 0.72, 0.62))}


def tube(m, pts, r, col, mat='shiny', seg=14):
    """A pipe, with fewer steps in the light version for the 3D room."""
    if getattr(m, 'light', False):
        pts = [*pts[:-1][::2], pts[-1]]
        seg = 6 if r > 0.03 else 5 if r > 0.015 else 4
    fine_tube(m, pts, r, col, mat, seg)


def lighten(m):
    """The same robot with far fewer corners, all of one material, to stand in a 3D room."""
    m.light = True
    for name, least in (('cyl', 10), ('sphere', 8), ('torus', 14), ('lathe', 10), ('cone', 8)):
        def wrap(plain, name=name, least=least):
            def made(*a, **k):
                small = name == 'sphere' and a[0] < 0.045
                k['seg'] = 6 if small else max(least, round(k.get('seg', 20) * 0.39))
                if 'rseg' in k:
                    k['rseg'] = 4 if a[1] < 0.025 else 5
                return plain(*a, **k)
            return made
        setattr(m, name, wrap(getattr(m, name)))
    prism, bevel, part = m.prism, m._bevel, m._finish_part
    m.prism = lambda pts, *a, **k: prism(pts[::3] if len(pts) > 20 else pts, *a, **{**k, 'segs': 1})
    m._bevel = lambda bm, width, segs=None, angle=30.0: bevel(bm, width, 1, angle)
    m._finish_part = lambda bm, col, mat, *a, **k: part(bm, col, 'toy', *a, **k)


def round_rect(w, h, r, n=6):
    out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        out += [(cx + r * math.cos(math.radians(a0 + 90 * k / n)), cy + r * math.sin(math.radians(a0 + 90 * k / n))) for k in range(n + 1)]
    return out


def heart_points(s, n=36):
    return [(s * 16 * math.sin(t) ** 3 / 17, s * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17) for t in (-math.tau * k / n for k in range(n))]


def on_barrel(a, r=0.335):
    return r * math.sin(a), r * math.cos(a)


def build(m, paint='orange', arms='blue', paper=False, hats=True):
    hats, light = hats and not paper, getattr(m, 'light', False)
    if paper:
        plain = m._finish_part
        m._finish_part = lambda bm, col, mat, *a, **k: plain(bm, 'cream', 'matte', *a, **k)
    # Two wheels, side on so they show
    for s, n in ((-1, 'r'), (1, 'l')):
        x = 0.2 * s
        with m.node(f'wheel_{n}', (x, 0.145, 0.02)):
            m.torus(0.1, 0.047, (x, 0.145, 0.02), 'slate', 'matte', seg=36, rseg=14)
            m.cyl(0.085, 0.085, 0.09, (x, 0.145, 0.02), 'yellow', seg=30, rot=FLAT, bevel=0.018)
            for k in range(3):
                a = math.tau * k / 3 + 0.5
                m.sphere(0.017, (x + 0.05 * math.cos(a), 0.145 + 0.05 * math.sin(a), 0.066), 'slate', 'tin', seg=10, scale=(1, 1, 0.6))
            m.sphere(0.024, (x, 0.145, 0.07), 'silver', 'tin', seg=12, scale=(1, 1, 0.7))
        # A green spring for a leg, with a foot that holds the wheel
        with m.node(f'leg_{n}', (x, FOOT, 0)):
            m.box(0.15, 0.06, 0.2, (x, FOOT + 0.03, -0.03), 'green', bevel=0.022)
            m.box(0.05, 0.17, 0.05, (x, FOOT - 0.06, -0.09), 'steel', 'tin', bevel=0.014)
            turns, k = 3.6, 60
            tube(m, [(x + 0.072 * math.cos(math.tau * turns * i / k), FOOT + 0.07 + (HIP - FOOT - 0.11) * i / k, 0.072 * math.sin(math.tau * turns * i / k)) for i in range(k + 1)], 0.022, 'green', 'shiny', seg=10)
            m.cyl(0.095, 0.095, 0.05, (x, HIP - 0.025, 0), 'green', seg=24, bevel=0.016)
    with m.node('trunk', (0, HIP, 0)):
        # The barrel, with a cream dial that has a red middle and one hand
        m.lathe([(0, HIP - 0.02), (0.22, HIP - 0.02), (0.27, HIP), (0.318, HIP + 0.1), (0.335, HIP + 0.25), (0.318, HIP + 0.4), (0.27, HIP + 0.49), (0.21, HIP + 0.515), (0, HIP + 0.515)], (0, 0, 0), paint, 'shiny', seg=44)
        for y, r in ((HIP + 0.045, 0.297), (HIP + 0.455, 0.297)):
            m.torus(r, 0.02, (0, y, 0), 'steel', 'tin', seg=44, rseg=8, rot=FLAT)
        a = -0.36
        x, z = on_barrel(a, 0.322)
        y = HIP + 0.2
        m.cyl(0.115, 0.115, 0.05, (x, y, z), 'slate', 'tin', seg=32, rot=out(a), bevel=0.014)
        x, z = on_barrel(a, 0.336)
        m.cyl(0.095, 0.095, 0.05, (x, y, z), 'cream', seg=32, rot=out(a), bevel=0.012)
        x, z = on_barrel(a, 0.366)
        m.box(0.018, 0.075, 0.01, (x + 0.02, y + 0.032, z), 'ink', 'matte', bevel=0.004, rot=(0, a, -0.6))
        m.sphere(0.028, (x, y, z), 'red', 'shiny', seg=16, scale=(1, 1, 0.6))
        m.cyl(0.1, 0.12, 0.09, (0, NECK, 0), 'steel', 'tin', seg=24, bevel=0.014)        # neck
        # The heart lamp
        a = 0.42
        with m.node('heart', (*on_barrel(a)[:1], HIP + 0.32, on_barrel(a)[1])):
            x, z = on_barrel(a, 0.335)
            m.prism(heart_points(0.125), 0.06, (x, HIP + 0.32, z), 'cream', 'tin', bevel=0.016, rot=(0, a, 0))
            x, z = on_barrel(a, 0.352)
            m.prism(heart_points(0.097), 0.07, (x, HIP + 0.32, z), 'pink', 'jelly', bevel=0.022, segs=3, rot=(0, a, 0))
        # Two silver tubes on the back, with a stubby toy flame under each
        with m.node('jetpack', (0, 0.9, -0.26)):
            m.box(0.5, 0.2, 0.08, (0, 0.92, -0.31), 'slate', 'tin', bevel=0.03)
            for s in (-1, 1):
                m.lathe([(0, 0.62), (0.09, 0.62), (0.115, 0.66), (0.12, 0.76), (0.12, 1.08), (0.105, 1.17), (0.06, 1.235), (0, 1.25)], (0.39 * s, 0, -0.27), 'silver', 'tin', seg=30)
                m.torus(0.12, 0.018, (0.39 * s, 1.03, -0.27), 'red', seg=30, rseg=8, rot=FLAT)
                m.cyl(0.075, 0.1, 0.06, (0.39 * s, 0.6, -0.27), 'slate', 'tin', seg=24, bevel=0.012)
            with m.node('flame', (0, 0.57, -0.27)):
                for s in (-1, 1):
                    m.lathe([(0, 0.4), (0.03, 0.43), (0.062, 0.5), (0.07, 0.55), (0.055, 0.585), (0, 0.585)], (0.39 * s, 0, -0.27), 'orange', 'jelly', seg=20)
                    if not light:
                        m.lathe([(0, 0.455), (0.02, 0.47), (0.04, 0.52), (0.035, 0.57), (0, 0.575)], (0.39 * s, 0, -0.225), 'yellow', 'jelly', seg=16)
        # Bendy arms, with clamps for hands
        for s, n in ((-1, 'r'), (1, 'l')):
            hand = (0.55 * s, 0.68, 0.12)
            with m.node(f'arm_{n}', (0.31 * s, SHOULDER, 0.02)):
                m.sphere(0.085, (0.325 * s, SHOULDER, 0.02), arms, 'shiny', seg=24)
                tube(m, curve((0.33 * s, SHOULDER, 0.02), (0.58 * s, SHOULDER + 0.01, 0.03), hand, 14), 0.047, arms, 'shiny', seg=16)
                m.cyl(0.066, 0.066, 0.05, (hand[0], hand[1] - 0.005, hand[2]), 'slate', 'tin', seg=22, bevel=0.014)
                m.torus(0.068, 0.029, (hand[0], hand[1] - 0.095, hand[2]), 'steel', 'tin', seg=26, rseg=12, arc=math.radians(262), rot=(0, 0, math.radians(-41)))
                for k in (-41, 221):
                    m.sphere(0.03, (hand[0] + 0.068 * math.cos(math.radians(k)), hand[1] - 0.095 + 0.068 * math.sin(math.radians(k)), hand[2]), 'steel', 'tin', seg=12)
        # A rounded box for a head, with a dark screen
        with m.node('head', (0, NECK + 0.02, 0)):
            m.prism(round_rect(0.74, 0.46, 0.13), 0.44, (0, 1.33, 0), 'steel', 'tin', bevel=0.05, segs=4)
            m.prism(round_rect(0.62, 0.35, 0.1), 0.05, (0, 1.325, 0.215), 'silver', 'tin', bevel=0.016, segs=2)
            m.prism(round_rect(0.56, 0.29, 0.08), 0.05, (0, 1.325, 0.232), 'ink', 'shiny', bevel=0.01, segs=2)
            for s in (-1, 1):
                m.cyl(0.085, 0.085, 0.06, (0.385 * s, 1.32, 0), 'yellow', seg=26, rot=(0, 0, math.pi / 2), bevel=0.018)
                if not light:
                    m.sphere(0.03, (0.418 * s, 1.32, 0), 'slate', 'tin', seg=14, scale=(0.6, 1, 1))
            with m.node('antenna', (0.22, TOP, -0.06)):
                m.cyl(0.05, 0.065, 0.045, (0.22, TOP + 0.01, -0.06), 'slate', 'tin', seg=20, bevel=0.012)
                tube(m, [(0.22 + 0.028 * math.cos(math.tau * 4 * i / 56), TOP + 0.03 + 0.15 * i / 56, -0.06 + 0.028 * math.sin(math.tau * 4 * i / 56)) for i in range(57)], 0.0105, 'silver', 'tin', seg=8)
                with m.node('ball', (0.22, TOP + 0.24, -0.06)):
                    m.sphere(0.075, (0.22, TOP + 0.24, -0.06), 'red', 'shiny', seg=24)
            if hats:
                for h in HATS:
                    with m.node(f'hat_{h}', (-0.07, TOP - 0.01, 0)):
                        hat(m, h, -0.07, TOP - 0.015)
    for h in HATS if hats else ():
        m.spare(f'hat_{h}')


def hat(m, kind, x, y):
    if kind == 'party':
        m.lathe([(0, 0), (0.185, 0), (0.19, 0.012), (0.012, 0.4), (0, 0.4)], (x, y, 0), 'pink', seg=36)
        for h, r, n, c in ((0.08, 0.158, 7, 'yellow'), (0.18, 0.112, 5, 'sky'), (0.275, 0.068, 4, 'yellow')):
            for k in range(n):
                a = math.tau * k / n + h * 9
                m.sphere(0.026, (x + r * math.sin(a), y + h, r * math.cos(a)), c, seg=12, scale=(1, 1, 1))
        m.sphere(0.055, (x, y + 0.41, 0), 'white', 'fabric', seg=16)
    elif kind == 'top':
        m.lathe([(0, 0), (0.25, 0), (0.262, 0.018), (0.25, 0.036), (0.165, 0.04), (0.155, 0.2), (0.175, 0.33), (0.165, 0.35), (0, 0.35)], (x, y, 0), 'plum', seg=40)
        m.cyl(0.166, 0.17, 0.06, (x, y + 0.075, 0), 'yellow', seg=40, bevel=0.01)
    elif kind == 'crown':
        pts = 5
        m.cyl(0.19, 0.18, 0.12, (x, y + 0.06, 0), 'yellow', 'metal', seg=40, bevel=0.014)
        for k in range(pts):
            a = math.tau * k / pts
            m.cone(0.085, 0.17, (x + 0.15 * math.sin(a), y + 0.19, 0.15 * math.cos(a)), 'yellow', 'metal', seg=20)
            m.sphere(0.036, (x + 0.15 * math.sin(a), y + 0.285, 0.15 * math.cos(a)), 'red' if k % 2 == 0 else 'sky', 'shiny', seg=14)
            b = a + math.pi / pts
            m.sphere(0.028, (x + 0.185 * math.sin(b), y + 0.06, 0.185 * math.cos(b)), 'teal', 'shiny', seg=12)
        m.sphere(0.165, (x, y + 0.08, 0), 'purple', 'fabric', seg=24, scale=(1, 0.8, 1))
    elif kind == 'propeller':
        m.lathe([(0, 0)] + [(0.2 * math.cos(math.pi / 2 * k / 10), 0.01 + 0.17 * math.sin(math.pi / 2 * k / 10)) for k in range(10)] + [(0, 0.18)], (x, y, 0), 'blue', seg=36)
        m.torus(0.198, 0.02, (x, y + 0.02, 0), 'yellow', seg=36, rseg=8, rot=FLAT)
        m.cyl(0.015, 0.015, 0.09, (x, y + 0.2, 0), 'slate', 'tin', seg=12)
        for s in (-1, 1):
            m.sphere(0.1, (x + 0.1 * s, y + 0.245, 0), 'red' if s > 0 else 'yellow', seg=20, scale=(1, 0.16, 0.45), rot=(0.35 * s, 0, 0))
        m.sphere(0.032, (x, y + 0.255, 0), 'slate', 'tin', seg=14)
    elif kind == 'chef':
        m.cyl(0.165, 0.155, 0.15, (x, y + 0.075, 0), 'white', 'fabric', seg=36, bevel=0.016)
        for k in range(7):
            a = math.tau * k / 7
            m.sphere(0.1, (x + 0.115 * math.sin(a), y + 0.21, 0.115 * math.cos(a)), 'white', 'fabric', seg=18)
        m.sphere(0.13, (x, y + 0.26, 0), 'white', 'fabric', seg=20)
    elif kind == 'cowhand':
        m.lathe([(0, 0.02), (0.15, 0.015), (0.27, 0.05), (0.31, 0.1), (0.315, 0.12), (0.27, 0.08), (0.17, 0.045), (0.16, 0.16), (0.12, 0.235), (0.04, 0.215), (0, 0.205)], (x, y, 0), 'oak', 'fabric', seg=40, scale=(1, 1, 0.78))
        m.torus(0.163, 0.02, (x, y + 0.065, 0), 'red', 'fabric', seg=36, rseg=8, rot=FLAT)
    elif kind == 'flowerpot':
        m.lathe([(0, 0), (0.12, 0), (0.15, 0.15), (0.175, 0.15), (0.18, 0.21), (0.16, 0.215), (0, 0.19)], (x, y, 0), 'terracotta', 'matte', seg=36)
        m.cyl(0.15, 0.15, 0.02, (x, y + 0.2, 0), 'wood', 'matte', seg=30)
        tube(m, curve((x, y + 0.2, 0), (x - 0.03, y + 0.3, 0), (x + 0.01, y + 0.38, 0.02)), 0.014, 'leaf', 'matte', seg=8)
        for s in (-1, 1):
            m.sphere(0.055, (x + 0.055 * s, y + 0.255, 0.01), 'leaf', seg=14, scale=(1, 0.5, 0.35), rot=(0, 0, 0.5 * s))
        for k in range(9):
            a = math.tau * k / 9
            m.sphere(0.036, (x + 0.01 + 0.066 * math.cos(a), y + 0.41 + 0.066 * math.sin(a), 0.03), 'white', seg=12, scale=(1, 1, 0.4))
        m.sphere(0.042, (x + 0.01, y + 0.41, 0.045), 'yellow', seg=16, scale=(1, 1, 0.6))
    elif kind == 'cone':
        m.box(0.4, 0.045, 0.4, (x, y + 0.022, 0), 'orange', bevel=0.018)
        m.lathe([(0, 0.04), (0.15, 0.04), (0.145, 0.06), (0.05, 0.36), (0.035, 0.38), (0, 0.385)], (x, y, 0), 'orange', seg=36)


def out(a):
    """A disc that faces out from the barrel at angle a."""
    from mathutils import Matrix
    e = (Matrix.Rotation(a, 3, 'Y') @ Matrix.Rotation(math.pi / 2, 3, 'X')).to_euler('ZYX')
    return (e.x, e.y, e.z)


# ---------------------------------------------------------------- faces: flat, to lay on the screen (one unit wide)

def dot(m, x, y, rx, ry, c):
    m.prism([(rx * math.cos(t), ry * math.sin(t)) for t in (math.tau * k / 36 for k in range(36))], 0.02, (x, y, 0), c, 'matte', bevel=0)


def line(m, pts, c, r=0.032):
    tube(m, [(x, y, 0) for x, y in pts], r, c, 'matte', seg=12)


def arc(x, y, r, a0, a1, n=12, up=1.0):
    return [(x + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), y + up * r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]


def swirl(x, y, s):
    return [(x + (0.012 + 0.0052 * k) * math.cos(k * 0.55 * s), y + (0.012 + 0.0052 * k) * math.sin(k * 0.55 * s)) for k in range(17)]


E = 0.2             # how far each eye is from the middle
FACES = {
    'happy': lambda m: [dot(m, s * E, 0.05, 0.062, 0.078, 'sky') for s in (-1, 1)] + [line(m, arc(0, -0.05, 0.09, 200, 340), 'sky', 0.02)],
    'very_happy': lambda m: [line(m, arc(s * E, -0.01, 0.085, 20, 160), 'sky') for s in (-1, 1)] + [dot(m, 0, -0.12, 0.075, 0.05, 'sky')],
    'surprised': lambda m: [dot(m, s * E, 0.05, 0.085, 0.1, 'sky') for s in (-1, 1)] + [dot(m, 0, -0.14, 0.04, 0.05, 'sky')],
    'sleepy': lambda m: [line(m, arc(s * E, 0.05, 0.08, 200, 340), 'sky', 0.024) for s in (-1, 1)] + [line(m, [(-0.04, -0.12), (0.04, -0.12)], 'sky', 0.018)],
    'love': lambda m: [m.prism(heart_points(0.1), 0.02, (s * E, 0.02, 0), 'pink', 'matte', bevel=0) for s in (-1, 1)] + [line(m, arc(0, -0.08, 0.075, 200, 340), 'pink', 0.02)],
    'dizzy': lambda m: [line(m, swirl(s * E, 0.03, s), 'sky', 0.014) for s in (-1, 1)] + [line(m, [(-0.08 + 0.02 * k, -0.15 + 0.018 * math.sin(k * 1.4)) for k in range(9)], 'sky', 0.016)],
    # One for each picture name, in the order of ROBOT_NAMES
    'own_0': lambda m: [dot(m, s * E, 0.0, 0.075, 0.075, 'sky') for s in (-1, 1)],
    'own_1': lambda m: [line(m, arc(s * E, -0.05, 0.085, 20, 160), 'butter') for s in (-1, 1)],
    'own_2': lambda m: [m.prism(round_rect(0.15, 0.15, 0.03), 0.02, (s * E, 0, 0), 'mint', 'matte', bevel=0) for s in (-1, 1)],
    'own_3': lambda m: [dot(m, s * E, 0.05, 0.06, 0.06, 'mint') for s in (-1, 1)] + [line(m, arc(0, -0.04, 0.1, 205, 335), 'mint', 0.024)],
    'own_4': lambda m: [line(m, [(s * (E + 0.06), 0.08), (s * (E - 0.05), 0), (s * (E + 0.06), -0.08)], 'yellow', 0.028) for s in (-1, 1)],
    'own_5': lambda m: [dot(m, -E, 0.0, 0.1, 0.1, 'butter'), dot(m, E, 0.0, 0.062, 0.062, 'butter')],
    'own_6': lambda m: [m.prism(round_rect(0.18, 0.075, 0.036), 0.02, (s * E, 0.03, 0), 'orange', 'matte', bevel=0) for s in (-1, 1)] + [line(m, [(-0.06, -0.13), (0.06, -0.13)], 'orange', 0.022)],
    'own_7': lambda m: [m.prism([(r * math.cos(t), r * math.sin(t)) for r, t in ((0.12 if k % 2 == 0 else 0.052, math.pi / 4 * k) for k in range(8))], 0.02, (s * E, 0, 0), 'yellow', 'matte', bevel=0) for s in (-1, 1)],
}
SCREEN = 0.56       # how wide the screen is on the robot, for a face one unit wide


# ---------------------------------------------------------------- movements

TURN = 0.3          # he looks a little to our right


def sit(m, by):
    """The springs: how much lower (or higher) than standing the body is."""
    sr.move(m, 'trunk', (0, -by, 0))
    k = 1 - by / (HIP - FOOT)
    for n in ('leg_l', 'leg_r'):
        sr.scale(m, n, (1, k, 1))


def arms(m, r, l=None, fwd=0.0):
    """How far each arm is lifted out to the side, in radians."""
    l = r if l is None else l
    sr.turn(m, 'arm_r', (-fwd, 0, -r))
    sr.turn(m, 'arm_l', (-fwd, 0, l))


def stand(m, turn=0.0, lean=0.0, x=0.0, y=0.0):
    sr.turn(m, 'all', (0, TURN + turn, lean))
    if x or y:
        sr.move(m, 'all', (x, y, 0))
    sr.scale(m, 'flame', (1, 0.55, 1))


def wheels(m, a):
    for n in ('wheel_l', 'wheel_r'):
        sr.turn(m, n, (0, 0, -a))


def boing(m, a):
    """The ball on the antenna is always a beat behind."""
    sr.turn(m, 'antenna', (0, 0, a))


def still(m, i=0, n=1):
    stand(m)


def idle(m, i, n):
    a = math.tau * i / n
    stand(m)
    sit(m, 0.02 - 0.02 * math.cos(a))
    arms(m, 0.06 * math.sin(a), 0.06 * math.sin(a))
    sr.turn(m, 'head', (0, 0, 0.03 * math.sin(a)))
    boing(m, 0.14 * math.sin(a - 0.9))


def roll(m, i, n):
    a = math.tau * i / n
    stand(m, 0.35, -0.1)
    sit(m, 0.012 * (1 - math.cos(2 * a)))
    wheels(m, a / 3)            # three bolts: a third of a turn looks the same
    arms(m, 0.5 + 0.08 * math.sin(a), 0.15 - 0.08 * math.sin(a))
    boing(m, 0.3 + 0.08 * math.sin(2 * a))


def spin(m, i, n):
    stand(m, math.tau * i / n)
    sit(m, 0.02)
    arms(m, 0.7)
    boing(m, 0.2)


def dance_1(m, i, n):
    """A side shuffle."""
    a = math.tau * i / n
    stand(m, 0, 0.09 * math.sin(a), 0.14 * math.sin(a))
    sit(m, 0.03 * (1 - math.cos(2 * a)))
    wheels(m, 0.9 * math.sin(a))
    arms(m, 0.35 + 0.35 * math.sin(a), 0.35 - 0.35 * math.sin(a))
    sr.turn(m, 'head', (0, 0, -0.14 * math.sin(a)))
    boing(m, -0.3 * math.sin(a - 0.7))


def dance_2(m, i, n):
    """A wave that runs along both arms."""
    a = math.tau * i / n
    stand(m)
    sit(m, 0.02 * (1 - math.cos(2 * a)))
    arms(m, 0.95 + 0.6 * math.sin(a), 0.95 + 0.6 * math.sin(a + math.pi))
    sr.turn(m, 'trunk', (0, 0, 0.09 * math.sin(a)))
    sr.turn(m, 'head', (0, 0, 0.1 * math.sin(a + 0.8)))
    boing(m, 0.25 * math.sin(a))


def dance_3(m, i, n):
    """A big bounce on the springs."""
    t = i / n
    up = math.sin(math.pi * (t - 0.3) / 0.5) if 0.3 < t < 0.8 else 0
    down = math.sin(math.pi * t / 0.3) if t <= 0.3 else math.sin(math.pi * (t - 0.8) / 0.2) * 0.6 if t >= 0.8 else 0
    stand(m, 0, 0, 0, 0.24 * up)
    sit(m, 0.11 * down - 0.05 * up)
    arms(m, 0.1 + 1.5 * up)
    boing(m, 0.2 * down - 0.2 * up)


def dance_4(m, i, n):
    """A spin, then a pose."""
    t = min(1, i / (n * 0.6))
    e = t * t * (3 - 2 * t)
    done = max(0, (i / (n - 1) - 0.55) / 0.45)
    p = min(1, done * 2.5)
    stand(m, math.tau * e, 0.1 * p)
    sit(m, 0.05 * math.sin(math.pi * t))
    arms(m, 0.6 * (1 - p) + 1.6 * p, 0.6 * (1 - p) + 0.75 * p)
    sr.turn(m, 'head', (0, 0, 0.14 * p))
    boing(m, 0.25 * math.sin(done * 9) * (1 - done))


def dance_5(m, i, n):
    """Robot arms: stops and starts."""
    steps = ((0.0, 1.45, 0.2), (1.45, 1.45, -0.2), (1.45, 0.0, -0.2), (0.75, 0.75, 0.2))
    r, l, h = steps[i * 4 // n]
    r2, l2, h2 = steps[(i * 4 // n + 1) % 4]
    k = 0 if (i * 4 % n) / n < 0.5 else 0.5
    stand(m)
    sit(m, 0.02 if k else 0)
    arms(m, r + (r2 - r) * k, l + (l2 - l) * k)
    sr.turn(m, 'head', (0, h + (h2 - h) * k, 0))


def dance_6(m, i, n):
    """A hop on the jet pack."""
    t = i / (n - 1)
    y = math.sin(math.pi * t) ** 0.8
    stand(m, 0, 0.05 * math.sin(math.tau * t), 0, 0.42 * y)
    sit(m, 0.05 if i in (0, n - 1) else -0.04 * y)
    arms(m, 0.5 * y)
    sr.scale(m, 'flame', (1 + 0.15 * y, 0.55 + (0.95 if i % 2 else 0.7) * y, 1 + 0.15 * y))
    boing(m, 0.15 * math.sin(math.tau * t))


def happy_shake(m, i, n):
    a = math.tau * 2 * i / n
    stand(m, 0.16 * math.sin(a))
    sit(m, 0.02 * (1 - math.cos(2 * a)))
    arms(m, 1.2 + 0.25 * math.sin(a), 1.2 - 0.25 * math.sin(a))
    sr.turn(m, 'head', (0, 0, 0.12 * math.sin(a)))
    boing(m, -0.4 * math.sin(a - 0.6))


def carry_crate(m, i, n):
    a = math.tau * i / n
    stand(m, 0.25, -0.03)
    sit(m, 0.015 * (1 - math.cos(a)))
    wheels(m, a / 3)
    for s, p in ((-1, 'arm_r'), (1, 'arm_l')):
        sr.turn(m, p, (-1.25, 0, -0.6 * s))
    boing(m, 0.15 + 0.08 * math.sin(a))


def wave(m, i, n):
    a = math.tau * 2 * i / n
    stand(m)
    sit(m, 0.01 * (1 - math.cos(a)))
    arms(m, 0.05, 1.5 + 0.28 * math.sin(a))
    sr.turn(m, 'head', (0, 0, -0.09))
    boing(m, 0.12 * math.sin(a))


def climb(m, i, n):
    """Up a ladder, seen from behind."""
    a = math.tau * i / n
    sr.turn(m, 'all', (0, math.pi - 0.25, 0))
    sr.move(m, 'all', (0, 0.03 * abs(math.sin(a)), 0))
    sr.scale(m, 'flame', (1, 0.55, 1))
    sit(m, 0.03 * (1 - math.cos(2 * a)))
    arms(m, 1.45 + 0.3 * math.sin(a), 1.45 - 0.3 * math.sin(a))
    boing(m, 0.15 * math.sin(2 * a))


def films(groups):
    """Pictures of the whole robot doing things: {group: {action: (pictures, a second, does it repeat)}}."""
    for group, actions in groups.items():
        sr.group(group)
        m = sr.model('robot', build)
        sr.points(m, POINTS)
        sr.setup_sprite_scene(384, 2.6, 2.7, angle='front_high', origin=(0.5, 0.08))
        sr.render_actions(m, {n: sr.pose(k, globals()[n], fps=f, loop=r) for n, (k, f, r) in actions.items()})
        sr.finish()

"""What Word Detectives' toys share: the friends' kit, and what each is holding.

A friend is drawn from its line in src/homework/detective/friends.ts, so the two always agree. One unit is 100 of the
drawing there: the feet are at y 0, the middle of the head at 0.7."""
import math
import os
import re
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _ww import FLAT, TAU, curve, eyes, lying, mix, only, rim, shut_eyes, smile, sr, tube, turned  # noqa: E402,F401
import toybrick as tb  # noqa: E402

NAME = {v.upper(): k for k, v in reversed(list(tb.P.items()))}
INKY = mix('ink', 'navy', 0.5)


def friends():
    """[(hood, id, kind, colour, prop, ears, face, extra)] from the game's own list."""
    text = open(os.path.join(HERE, '..', '..', '..', '..', 'src', 'homework', 'detective', 'friends.ts'), encoding='utf8').read()
    text = text[text.index('const LIST'):text.index('export const FRIENDS')]
    out, hood = [], None
    for line in text.split('\n'):
        h = re.match(r"\s*'?([a-z-]+)'?: `", line)
        if h:
            hood = h.group(1)
        f = re.match(r"\s*([a-z-]+): ([^|`]+) \| (.*?)`?,?$", line)
        if f:
            bits = [b.strip() for b in f.group(3).split('|')] + ['']
            kind, col, prop, _, ears, face, extra = bits[:7]
            out.append((hood, f.group(1), kind, NAME.get(col.upper(), col), prop, ears, face, extra))
    return out


def ball(m, r, x, y, z, col, sx=1, sy=1, sz=1, mat='toy', rot=None, seg=26):
    m.sphere(r, (x, y, z), col, mat, seg=seg, scale=(sx, sy, sz), rot=rot)


def rod(m, a, b, r, col, mat='toy'):
    tube(m, [a, b], r, col, mat, seg=14)


def slab(m, pts, d, col, at=(0, 0, 0), mat='toy', bevel=0.012, rot=None):
    m.prism(pts, d, at, col, mat, bevel=bevel, rot=rot)


# ---------------------------------------------------------------- what they hold: about 0.34 across, middle at (0, 0, 0)

def rolling_pin(m):
    rod(m, (-0.13, -0.11, 0), (0.13, 0.11, 0), 0.025, 'wood')
    rod(m, (-0.075, -0.063, 0), (0.075, 0.063, 0), 0.058, 'oak')


def a_ball(m):
    ball(m, 0.14, 0, 0, 0, 'red')
    m.torus(0.13, 0.022, (0, 0, 0), 'cream', 'toy', seg=32, rseg=10, rot=(1.1, 0, 0.3))


def cheese(m):
    slab(m, [(-0.15, -0.09), (0.15, -0.09), (0.15, 0.05), (0.08, 0.11), (-0.15, 0.02)], 0.13, 'yellow', bevel=0.02)
    for x, y, r in ((-0.05, -0.04, 0.025), (0.06, 0.02, 0.022), (0.09, -0.05, 0.016)):
        ball(m, r, x, y, 0.062, 'orange', sz=0.4)


def spoon(m):
    rod(m, (0, -0.17, 0), (0, 0.02, 0), 0.025, 'wood')
    ball(m, 0.08, 0, 0.09, 0, 'oak', 0.9, 1.2, 0.45)


def whisk(m):
    rod(m, (0, -0.18, 0), (0, -0.05, 0), 0.026, 'wood')
    for k in range(4):
        a = math.pi * k / 4
        tube(m, [(math.cos(a) * 0.075 * math.sin(math.pi * t / 14), -0.05 + 0.23 * (1 - math.cos(math.pi * t / 14)) / 2, math.sin(a) * 0.075 * math.sin(math.pi * t / 14)) for t in range(15)], 0.009, 'silver', 'tin', seg=8)
        tube(m, [(-math.cos(a) * 0.075 * math.sin(math.pi * t / 14), -0.05 + 0.23 * (1 - math.cos(math.pi * t / 14)) / 2, -math.sin(a) * 0.075 * math.sin(math.pi * t / 14)) for t in range(15)], 0.009, 'silver', 'tin', seg=8)


def jam(m):
    m.cyl(0.105, 0.105, 0.2, (0, -0.03, 0), 'red', 'shiny', seg=30, bevel=0.03)
    m.cyl(0.118, 0.125, 0.06, (0, 0.1, 0), 'cream', 'fabric', seg=30, bevel=0.02)
    m.box(0.1, 0.08, 0.02, (0, -0.03, 0.1), 'cream', 'matte', bevel=0.008)


def sock(m):
    tube(m, curve((-0.02, 0.1, 0), (-0.02, -0.1, 0), (0.1, -0.1, 0)), 0.062, 'pink', 'fabric')
    m.cyl(0.075, 0.072, 0.06, (-0.02, 0.13, 0), 'cream', 'fabric', seg=24, bevel=0.018)
    ball(m, 0.064, 0.1, -0.1, 0, 'cream', mat='fabric')


def bubbles(m):
    for x, y, r in ((-0.06, -0.05, 0.075), (0.07, 0.03, 0.095), (-0.05, 0.12, 0.05)):
        ball(m, r, x, y, 0, 'glass', mat='shiny')
        ball(m, r * 0.2, x - r * 0.35, y + r * 0.42, r * 0.8, 'white', mat='shiny', seg=12)


def lily_pad(m):
    pts = [(0, 0)] + [(0.15 * math.cos(a), 0.15 * math.sin(a)) for a in [math.radians(75 + 330 * k / 30) for k in range(31)]]
    slab(m, pts, 0.03, 'grass')
    for k in range(5):
        ball(m, 0.035, 0.04 * math.cos(TAU * k / 5), 0.04 * math.sin(TAU * k / 5), 0.03, 'pink', seg=16)
    ball(m, 0.022, 0, 0, 0.055, 'yellow', seg=14)


def music(m):
    for x, y in ((-0.09, -0.1), (0.08, -0.06)):
        ball(m, 0.05, x, y, 0, 'purple', 1.15, 0.8, 0.7, rot=(0, 0, 0.3))
        rod(m, (x + 0.045, y, 0), (x + 0.045, y + 0.2, 0), 0.014, 'purple')
    rod(m, (-0.045, 0.1, 0), (0.125, 0.14, 0), 0.025, 'purple')


def pebble(m):
    ball(m, 0.14, 0, -0.03, 0, 'steel', 1, 0.72, 0.7, 'shiny')
    ball(m, 0.05, -0.05, 0.03, 0.075, 'silver', 1, 0.5, 0.3, 'shiny')


def umbrella(m):
    rod(m, (0, 0.02, 0), (0, -0.14, 0), 0.014, 'wood')
    tube(m, [(0.03 - 0.03 * math.cos(a), -0.14 - 0.03 * math.sin(a), 0) for a in [math.pi * k / 8 for k in range(9)]], 0.014, 'wood')
    turned(m, [(0.185, 0.0), (0.17, 0.08), (0.1, 0.15), (0, 0.17)], (0, 0, 0), 'red')
    m.cyl(0.18, 0.18, 0.012, (0, 0.0, 0), 'brick_dark', 'matte', seg=36)
    ball(m, 0.02, 0, 0.18, 0, 'wood', seg=12)


def carrot(m):
    turned(m, [(0, -0.17), (0.035, -0.14), (0.075, 0.0), (0.07, 0.055), (0, 0.07)], (0, 0, 0), 'orange')
    for a in (-0.5, 0, 0.5):
        ball(m, 0.055, 0.07 * math.sin(a), 0.13 * math.cos(a) - 0.0, 0, 'leaf', 0.4, 1.2, 0.4, rot=(0, 0, -a))


def trowel(m):
    rod(m, (0, 0.17, 0), (0, 0.08, 0), 0.032, 'red')
    rod(m, (0, 0.07, 0), (0, 0.0, 0), 0.014, 'steel', 'tin')
    ball(m, 0.085, 0, -0.07, 0, 'silver', 0.8, 1.15, 0.28, 'tin')


def flower(m):
    rod(m, (0, -0.18, 0), (0, 0.02, 0), 0.014, 'leaf')
    for k in range(5):
        a = TAU * k / 5 + math.pi / 2
        ball(m, 0.055, 0.075 * math.cos(a), 0.05 + 0.075 * math.sin(a), 0.01, 'pink', sz=0.5, seg=18)
    ball(m, 0.045, 0, 0.05, 0.035, 'yellow', sz=0.6, seg=18)


def acorn(m):
    ball(m, 0.09, 0, -0.04, 0, 'oak', 1, 1.25, 1, 'shiny')
    turned(m, [(0.112, 0.0), (0.108, 0.05), (0.05, 0.1), (0, 0.105)], (0, 0, 0), 'wood', 'fabric')
    rod(m, (0, 0.1, 0), (0.015, 0.16, 0), 0.016, 'wood')


def leaf(m):
    slab(m, [(-0.15, -0.12), (-0.13, 0.0), (-0.05, 0.1), (0.06, 0.14), (0.15, 0.14), (0.15, 0.04), (0.1, -0.05), (0.0, -0.12)], 0.03, 'leaf')
    rod(m, (-0.19, -0.16, 0.005), (0.09, 0.08, 0.018), 0.01, 'grass')


def watering_can(m):
    m.cyl(0.09, 0.1, 0.16, (0.02, -0.02, 0), 'teal', seg=28, bevel=0.015)
    rod(m, (-0.06, -0.06, 0), (-0.19, 0.06, 0), 0.02, 'teal')
    m.cyl(0.05, 0.025, 0.04, (-0.2, 0.07, 0), 'yellow', seg=20, rot=(0, 0, 0.82), bevel=0.006)
    tube(m, curve((0.1, 0.05, 0), (0.24, 0.03, 0), (0.11, -0.08, 0)), 0.016, 'yellow')


def book(m):
    m.box(0.27, 0.2, 0.05, (0, 0, 0), 'red', bevel=0.015)
    m.box(0.25, 0.18, 0.055, (0.012, 0, 0.0), 'cream', 'matte', bevel=0.008)
    m.box(0.27, 0.2, 0.012, (0, 0, 0.032), 'red', bevel=0.006)
    m.star(0.05, 0.02, (0.02, 0, 0.045), 'yellow', 'yellow')


def trumpet(m):
    rod(m, (-0.18, 0, 0), (0.06, 0, 0), 0.022, 'yellow', 'shiny')
    m.lathe([(0.022, 0), (0.03, 0.04), (0.055, 0.08), (0.1, 0.115), (0.105, 0.12), (0.09, 0.12), (0, 0.06)], (0.05, 0, 0), 'yellow', 'shiny', seg=30, rot=(0, 0, -math.pi / 2))
    for x in (-0.09, -0.03, 0.03):
        rod(m, (x, 0, 0), (x, 0.075, 0), 0.015, 'orange')


def spinning_top(m):
    turned(m, [(0, -0.16), (0.03, -0.13), (0.14, -0.02), (0.14, 0.03), (0.05, 0.06), (0, 0.06)], (0, 0, 0), 'purple')
    lying(m, 0.14, 0.02, (0, 0.005, 0), 'yellow')
    rod(m, (0, 0.06, 0), (0, 0.15, 0), 0.02, 'red')


def paintbrush(m):
    rod(m, (0, -0.18, 0), (0, 0.0, 0), 0.026, 'oak')
    m.cyl(0.035, 0.035, 0.05, (0, 0.02, 0), 'silver', 'tin', seg=20, bevel=0.008)
    ball(m, 0.055, 0, 0.1, 0, 'pink', 0.8, 1.25, 0.8, 'shiny')


def scarf(m):
    pass     # worn: see friend()


def duster(m):
    rod(m, (0, -0.17, 0), (0, 0.0, 0), 0.024, 'wood')
    for k in range(12):
        a = k * 2.4
        ball(m, 0.055, 0.055 * math.cos(a), 0.03 + 0.012 * k, 0.055 * math.sin(a), 'sky', mat='fabric', seg=14)


def bow(m):
    for s in (-1, 1):
        ball(m, 0.09, s * 0.085, 0, 0, 'yellow', 1.05, 0.95, 0.5, 'fabric')
    ball(m, 0.042, 0, 0, 0.03, 'orange', mat='fabric', seg=16)


def sandwich(m):
    for z, c, k in ((-0.035, 'butter', 1), (0, 'green', 1.06), (0.035, 'butter', 1)):
        slab(m, [(-0.15 * k, -0.09 * k), (0.15 * k, -0.09 * k), (0, 0.13 * k)], 0.03, c, (0, 0, z), 'matte')


def teacup(m):
    turned(m, [(0.0, -0.1), (0.055, -0.1), (0.1, -0.02), (0.11, 0.08), (0.095, 0.08), (0.07, 0.02), (0, 0.0)], (-0.02, 0, 0), 'white', 'shiny')
    rim(m, 0.045, 0.014, (0.1, 0.0, 0), 'white')
    lying(m, 0.108, 0.01, (-0.02, 0.05, 0), 'pink')
    m.cyl(0.09, 0.09, 0.01, (-0.02, 0.055, 0), 'wood', 'shiny', seg=26)


def bucket(m):
    turned(m, [(0, -0.13), (0.08, -0.13), (0.115, 0.08), (0.1, 0.08), (0.08, -0.05), (0, -0.05)], (0, 0, 0), 'blue')
    tube(m, [(0.115 * math.cos(a), 0.07 + 0.12 * math.sin(a), 0) for a in [math.pi * k / 14 for k in range(15)]], 0.011, 'cream')
    lying(m, 0.113, 0.014, (0, 0.08, 0), 'cream')


def rubber_ring(m):
    for k in range(8):
        a = TAU * k / 8
        m.torus(0.105, 0.045, (0, 0, 0), 'red' if k % 2 else 'white', 'shiny', seg=10, rseg=14, arc=TAU / 8, rot=(0, 0, a))


def ribbon(m):
    for s in (-1, 1):
        tube(m, [(s * 0.1 * (1 - math.cos(a)), 0.03 + 0.075 * math.sin(a), 0) for a in [TAU * k / 20 for k in range(21)]], 0.022, 'pink', 'fabric')
        rod(m, (0, 0.03, 0), (s * 0.08, -0.14, 0), 0.022, 'pink', 'fabric')
    ball(m, 0.036, 0, 0.03, 0.01, 'red', mat='fabric', seg=16)


def pears(m):
    for x, y in ((-0.09, -0.08), (0.09, -0.08), (0, 0.08)):
        ball(m, 0.066, x, y - 0.02, 0, 'green', seg=20)
        ball(m, 0.042, x, y + 0.045, 0, 'green', seg=18)
        rod(m, (x, y + 0.08, 0), (x + 0.012, y + 0.115, 0), 0.009, 'wood')


def balloon(m):
    ball(m, 0.13, 0, 0.09, 0, 'red', 0.95, 1.15, 0.95, 'shiny')
    m.cone(0.025, 0.035, (0, -0.07, 0), 'red', seg=14)
    tube(m, curve((0, -0.08, 0), (0.03, -0.12, 0), (0, -0.18, 0)), 0.007, 'cream')


def ticket(m):
    slab(m, [(-0.16, -0.09), (0.16, -0.09), (0.16, -0.03), (0.135, 0), (0.16, 0.03), (0.16, 0.09), (-0.16, 0.09), (-0.16, 0.03), (-0.135, 0), (-0.16, -0.03)], 0.025, 'yellow', bevel=0.006, rot=(0, 0, 0.25))
    m.star(0.05, 0.02, (0, 0, 0.018), 'orange', 'orange')


def bell(m):
    turned(m, [(0.13, -0.08), (0.11, -0.05), (0.085, 0.04), (0.06, 0.1), (0, 0.12)], (0, 0, 0), 'yellow', 'shiny')
    ball(m, 0.035, 0, -0.09, 0, 'orange', seg=16)
    rim(m, 0.025, 0.01, (0, 0.135, 0), 'orange')


def ice_cream(m):
    m.lathe([(0, -0.19), (0.015, -0.18), (0.075, 0.01), (0, 0.01)], (0, 0, 0), 'oak', 'fabric', seg=26)
    ball(m, 0.095, 0, 0.07, 0, 'pink', mat='matte')
    ball(m, 0.03, 0.01, 0.17, 0, 'red', mat='shiny', seg=16)


PROP = {k: v for k, v in {'rolling pin': rolling_pin, 'ball': a_ball, 'cheese': cheese, 'spoon': spoon, 'whisk': whisk, 'jam': jam, 'sock': sock, 'bubbles': bubbles, 'lily pad': lily_pad,
    'music': music, 'pebble': pebble, 'umbrella': umbrella, 'carrot': carrot, 'trowel': trowel, 'flower': flower, 'acorn': acorn, 'leaf': leaf, 'watering can': watering_can, 'book': book,
    'trumpet': trumpet, 'spinning top': spinning_top, 'paintbrush': paintbrush, 'scarf': scarf, 'duster': duster, 'bow': bow, 'sandwich': sandwich, 'teacup': teacup, 'bucket': bucket,
    'rubber ring': rubber_ring, 'ribbon': ribbon, 'pears': pears, 'balloon': balloon, 'ticket': ticket, 'bell': bell, 'ice cream': ice_cream}.items()}


# ---------------------------------------------------------------- the friend

def friend(kind, col, prop, ears, face, extra, happy=False):
    pale = col in ('cream', 'white')
    belly = 'peach' if pale else 'cream'
    dark = mix(col, 'ink', 0.18)

    def build(m):
        with m.node('me', (0, 0, 0)):
            # Feet, a pear of a body, and the head
            if extra != 'arms':
                for s in (-1, 1):
                    ball(m, 0.085, s * 0.13, 0.055, 0.08, 'orange' if face == 'beak' else dark if not pale else 'silver', 1, 0.65, 1.35, seg=20)
            ball(m, 0.25, 0, 0.29, 0, col, 1.05, 1, 0.92, 'toy', seg=32)
            if kind == 'bee':
                for y, r in ((0.2, 0.245), (0.31, 0.258)):
                    lying(m, r, 0.032, (0, y, 0), 'ink')
            else:
                ball(m, 0.19, 0, 0.27, 0.09, belly, 1, 1.05, 0.85, 'matte', seg=30)
            ball(m, 0.3, 0, 0.71, 0, col, 1.02, 0.94, 0.92, 'toy', seg=36)
            for s in (-1, 1):
                ball(m, 0.045, s * 0.205, 0.61, 0.195, 'pink', 1.1, 0.75, 0.4, 'matte', rot=(0, s * 0.7, 0), seg=14)
            on_top(m, kind, col, ears, dark, pale)
            on_back(m, kind, col, extra, dark)
            on_face(m, kind, col, face, belly)
            if kind == 'panda':
                for s in (-1, 1):
                    ball(m, 0.1, s * 0.115, 0.715, 0.215, 'slate', 0.9, 1.15, 0.45, 'matte', rot=(0, s * 0.35, s * 0.3), seg=20)
            if kind == 'badger':
                ball(m, 0.09, 0, 0.8, 0.2, 'white', 0.6, 1.5, 0.75, 'matte', rot=(-0.5, 0, 0), seg=20)
            if kind == 'cat':
                for x in (-0.075, 0, 0.075):
                    tube(m, [(x, 0.93 - abs(x) * 0.4, 0.13), (x * 0.9, 0.86, 0.225)], 0.019, 'wood', 'matte', seg=10)
            if kind == 'giraffe':
                for x, y, z in ((-0.19, 0.87, 0.14), (0.17, 0.9, 0.12), (0.02, 0.945, 0.14), (-0.21, 0.36, 0.12), (0.23, 0.3, 0.09)):
                    ball(m, 0.045, x, y, z, 'wood', 1.1, 0.85, 0.6, 'matte', seg=14)
            if prop == 'scarf':
                m.torus(0.19, 0.055, (0, 0.475, 0.01), 'red', 'fabric', seg=36, rseg=14, rot=FLAT)
                m.box(0.1, 0.2, 0.05, (0.1, 0.36, 0.23), 'red', 'fabric', bevel=0.02, rot=(-0.15, 0, 0.1))
        gap = 0.115 if kind != 'octopus' else 0.12
        # Never both: a hidden one would still leave its shade on the face
        if happy:
            shut_eyes(m, gap, 0.72, 0.285, 0.055)
        else:
            eyes(m, gap, 0.72, 0.262, 0.07, 0.0, tall=1.15, splay=0.3, name='eyes')
        # Arms (or wings, or fins) that can go up
        for s, nm in ((-1, 'arm_r'), (1, 'arm_l')):
            with m.node(nm, (s * 0.21, 0.4, 0.03)):
                if extra in ('wings', 'fins'):
                    ball(m, 0.13, s * 0.27, 0.29, 0.05, dark if not pale else 'silver', 0.42, 1.1, 0.8, rot=(0, 0, s * 0.4), seg=20)
                elif kind == 'crab':
                    tube(m, curve((s * 0.2, 0.36, 0.03), (s * 0.38, 0.32, 0.05), (s * 0.4, 0.46, 0.08)), 0.042, col)
                    for k in (-1, 1):
                        ball(m, 0.075, s * 0.4 + k * 0.045, 0.55, 0.08, col, 0.62, 1.15, 0.7, rot=(0, 0, -k * 0.25), seg=18)
                else:
                    tube(m, curve((s * 0.2, 0.4, 0.04), (s * 0.31, 0.36, 0.06), (s * 0.3, 0.23, 0.14)), 0.055, col)
                if s == 1 and prop != 'scarf':
                    x, y, z = 0.37, 0.24, 0.24
                    PROP[prop](Shifted(m, (x, y, z), 1.0))
    return build


class Shifted:
    """The same model, with everything moved."""
    def __init__(self, m, by, k=1.0):
        self.m, self.by, self.k = m, by, k

    def _at(self, at):
        return tuple(self.by[i] + at[i] * self.k for i in range(3))

    def __getattr__(self, name):
        fn = getattr(self.m, name)
        slot = {'sphere': 1, 'cyl': 3, 'cone': 2, 'box': 3, 'torus': 2, 'prism': 2, 'lathe': 1, 'solid': 2, 'star': 2}.get(name)
        if slot is None:
            return fn

        def call(*a, **o):
            a = list(a)
            if 'at' in o:
                o['at'] = self._at(o['at'])
            elif len(a) > slot:
                a[slot] = self._at(a[slot])
            else:
                o['at'] = self._at((0, 0, 0))
            return fn(*a, **o)
        return call


def on_top(m, kind, col, ears, dark, pale):
    inner = 'peach'
    for s in (-1, 1):
        if ears == 'round':
            big = kind == 'elephant'
            r = 0.19 if big else 0.1
            x, y = (s * 0.34, 0.8) if big else (s * 0.215, 0.925)
            c = 'slate' if kind == 'panda' else 'wood' if kind == 'lion' else col
            ball(m, r, x, y, -0.02, c, 1, 1, 0.5)
            ball(m, r * 0.62, x, y, 0.03 + r * 0.12, inner, 1, 1, 0.4, 'matte')
        elif ears == 'long':
            ball(m, 0.085, s * 0.12, 1.08, -0.02, col, 0.85, 2.0, 0.6, rot=(0, 0, -s * 0.12))
            ball(m, 0.055, s * 0.12, 1.07, 0.03, inner, 0.75, 2.2, 0.5, 'matte', rot=(0, 0, -s * 0.12))
        elif ears == 'point':
            slab(m, [(-0.1, 0), (0.1, 0), (0.06, 0.15), (0.0, 0.2), (-0.06, 0.15)], 0.09, col, (s * 0.2, 0.88, 0), bevel=0.03, rot=(0, 0, -s * 0.35))
            slab(m, [(-0.05, 0), (0.05, 0), (0.03, 0.08), (0.0, 0.11), (-0.03, 0.08)], 0.02, inner, (s * 0.21, 0.92, 0.05), 'matte', 0.008, rot=(0, 0, -s * 0.35))
        elif ears == 'floppy':
            ball(m, 0.12, s * 0.31, 0.72, 0.02, 'silver' if pale else 'wood', 0.5, 1.35, 0.8, rot=(0, 0, s * 0.18))
        elif ears == 'horn':
            tube(m, curve((s * 0.1, 0.95, 0), (s * 0.13, 1.03, 0), (s * 0.15, 1.12, -0.02)), 0.034, 'wood' if kind == 'goat' else 'oak', 'matte')
            ball(m, 0.09, s * 0.32, 0.83, 0, col, 1.2, 0.5, 0.6, rot=(0, 0, -s * 0.25))
    if ears == 'tuft':
        for x, y, r in ((0, 1.05, 0.06), (-0.07, 1.0, 0.045), (0.07, 1.0, 0.045)):
            ball(m, r, x, y, 0, dark, mat='fabric', seg=16)
    if ears == 'stalks' or kind in ('bee', 'crab'):
        for s in (-1, 1):
            tube(m, curve((s * 0.08, 0.95, 0), (s * 0.1, 1.06, 0.01), (s * 0.18, 1.1, 0.02)), 0.018, dark)
            ball(m, 0.045, s * 0.19, 1.11, 0.02, col, seg=16)


def on_back(m, kind, col, extra, dark):
    if extra == 'spikes':
        n = 90
        for k in range(n):
            y = 1 - 2 * (k + 0.5) / n
            a, q = k * 2.39996, math.sqrt(1 - y * y)
            x, z = q * math.cos(a), q * math.sin(a)
            if z > (0.36 if y > 0.5 else 0.02):
                continue
            ball(m, 0.07, x * 0.36, 0.56 + y * 0.5, z * 0.3 - 0.03, (mix('wood', 'ink', 0.35), 'plum', mix('plum', 'ink', 0.3))[k % 3], mat='fabric', seg=14)
    elif extra == 'mane':
        for k in range(12):
            a = TAU * k / 12
            ball(m, 0.12, 0.31 * math.cos(a), 0.71 + 0.3 * math.sin(a), -0.05, ('wood', mix('wood', 'orange', 0.35))[k % 2], mat='fabric', seg=20)
    elif extra == 'wool':
        for k in range(26):
            a, y = k * 2.39996, 0.13 + 0.3 * (k + 0.5) / 26
            ball(m, 0.085, 0.25 * math.cos(a), y, 0.2 * math.sin(a) - 0.06, col, mat='fabric', seg=16)
        for k in range(9):
            a = math.pi * (k / 8)
            ball(m, 0.085, 0.27 * math.cos(a), 0.78 + 0.22 * math.sin(a), -0.02, col, mat='fabric', seg=16)
        ball(m, 0.09, 0, 0.98, 0.1, col, mat='fabric', seg=18)
    elif extra == 'shell':
        ball(m, 0.31, 0, 0.34, -0.13, 'wood', 1.08, 0.95, 0.75)
        m.torus(0.31, 0.035, (0, 0.34, -0.08), 'oak', 'toy', seg=40, rseg=12, rot=(0, 0, 0))
    elif extra == 'fins' and kind == 'fish':
        ball(m, 0.13, 0, 1.0, -0.03, dark, 0.35, 1, 1, rot=(0.4, 0, 0))
        ball(m, 0.13, 0.27, 0.12, -0.16, dark, 1.1, 0.8, 0.35)
    elif kind == 'octopus':
        for k in range(6):
            a = math.pi * (k + 0.5) / 6
            x, z = math.cos(a), math.sin(a)
            tube(m, curve((x * 0.17, 0.2, z * 0.12), (x * 0.3, 0.02, z * 0.2), (x * 0.4, 0.07, z * 0.28)), 0.055, col)
    elif kind == 'crab':
        for s in (-1, 1):
            for k in range(2):
                tube(m, curve((s * 0.15, 0.14, 0.02), (s * (0.26 + k * 0.05), 0.12, 0.08 - k * 0.1), (s * (0.23 + k * 0.08), 0.03, 0.1 - k * 0.1)), 0.035, dark)
    if kind == 'squirrel':
        ball(m, 0.16, -0.3, 0.42, -0.16, col, 0.8, 1.5, 0.8, 'fabric', rot=(0, 0, 0.25))
        ball(m, 0.1, -0.33, 0.62, -0.13, 'cream', mat='fabric', seg=18)
    if kind == 'fox':
        ball(m, 0.13, -0.32, 0.26, -0.14, col, 1.35, 0.8, 0.8, 'fabric', rot=(0, 0, -0.5))
        ball(m, 0.08, -0.45, 0.33, -0.13, 'cream', mat='fabric', seg=18)
    if kind in ('monkey', 'cat'):
        tube(m, curve((-0.12, 0.16, -0.18), (-0.42, 0.1, -0.2), (-0.38, 0.42, -0.18), 16), 0.03, col)


def on_face(m, kind, col, face, belly):
    if face == 'muzzle':
        ball(m, 0.12, 0, 0.6, 0.225, belly, 1.12, 0.78, 0.62, 'matte', seg=24)
        ball(m, 0.036, 0, 0.645, 0.3, INKY, 1.25, 0.85, 0.7, 'shiny', seg=16)
        for s in (-1, 1):
            smile(m, s * 0.028, 0.578, 0.3, 0.028, 0.018, 0.0085, curve=0.004)
    elif face == 'snout':
        ball(m, 0.078, 0, 0.61, 0.265, mix('pink', 'peach', 0.3) if kind == 'pig' else belly, 1.2, 0.85, 0.75, 'matte', seg=22)
        if kind == 'pig':
            for s in (-1, 1):
                ball(m, 0.014, s * 0.032, 0.615, 0.323, 'brick_dark', 0.8, 1.3, 0.4, 'matte', seg=12)
        else:
            ball(m, 0.036, 0, 0.64, 0.318, 'pink' if kind in ('mouse', 'rabbit', 'mole') else INKY, 1.2, 0.85, 0.7, 'shiny', seg=16)
        smile(m, 0, 0.532, 0.262, 0.045, 0.024, 0.009, curve=0.012)
    elif face == 'beak':
        big = kind in ('duck', 'pelican')
        ball(m, 0.085, 0, 0.62, 0.285, 'orange', 1.35 if big else 0.85, 0.5, 1.15 if big else 0.95, seg=22)
        ball(m, 0.07, 0, 0.588, 0.27, mix('orange', 'brick', 0.4), 1.2 if big else 0.7, 0.42, 1.05 if big else 0.8, seg=20)
        if kind == 'pelican':
            ball(m, 0.09, 0, 0.55, 0.26, 'butter', 1, 0.7, 0.8, 'matte', seg=20)
    elif face == 'trunk':
        tube(m, curve((0, 0.63, 0.24), (0, 0.42, 0.4), (0.1, 0.4, 0.36), 16), 0.055, col)
        for t in (0.25, 0.45, 0.62):
            p = curve((0, 0.63, 0.24), (0, 0.42, 0.4), (0.1, 0.4, 0.36), 100)[int(t * 100)]
            ball(m, 0.058, p.x, p.y, p.z, mix(col, 'blue', 0.3), 1, 0.2, 1, seg=16)
    else:
        smile(m, 0, 0.585, 0.262, 0.07, 0.035, 0.012, curve=0.025)

"""Q-15 Small things in Ezra's and Ebony-Rose's Maths Quest questions, and what the Market Stall sells.

    npm run sprites -- homework --only quest_things

`quest_things`: a ball, leaf, button and flower in each sorting colour; the acorn, fish, apple, duck, car and
biscuit that are counted, matched and priced; the pictogram's shell and star; a tree stump.
`quest_shop`: the ten things on the stall. Each is about 1.8 across, with its middle at (0, 0, 0)."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402
from quest_finds import smooth  # noqa: E402

COLS = {'red': 'red', 'blue': 'blue', 'yellow': 'yellow', 'green': 'leaf', 'purple': 'purple'}
PALE = 'cream'


def ball(col, band=PALE):
    def build(m):
        m.sphere(0.86, (0, 0, 0), col, 'toy', seg=56)
        for y in (-0.3, 0.3):
            m.torus(math.sqrt(0.86 ** 2 - y * y) - 0.02, 0.055, (0, y * math.cos(0.2), y * math.sin(0.2)), band, 'toy', seg=64, rseg=12, rot=(math.pi / 2 + 0.2, 0, 0))
    return build


def leaf(col):
    def build(m):
        edge = [(-0.72, -0.62)] + [(-0.72 + 1.5 * t - 0.42 * math.sin(math.pi * t), -0.62 + 1.4 * t + 0.42 * math.sin(math.pi * t) ** 0.8) for t in (k / 14 for k in range(1, 14))] + [(0.78, 0.8)]
        edge += [(-0.72 + 1.5 * t + 0.44 * math.sin(math.pi * t), -0.62 + 1.4 * t - 0.42 * math.sin(math.pi * t) ** 0.8) for t in (1 - k / 14 for k in range(1, 14))]
        m.prism(edge[::-1], 0.16, (0, 0, 0), col, 'toy', bevel=0.06, segs=4)
        tube(m, [(-0.92, -0.84, 0.02), (-0.6, -0.5, 0.09), (0.45, 0.48, 0.09)], 0.05, PALE, 'toy', seg=12)
        for t in (0.3, 0.55):
            x, y = -0.72 + 1.5 * t, -0.62 + 1.4 * t
            tube(m, [(x, y, 0.09), (x - 0.06, y + 0.3, 0.09)], 0.032, PALE, 'toy', seg=10)
            tube(m, [(x, y, 0.09), (x + 0.32, y - 0.02, 0.09)], 0.032, PALE, 'toy', seg=10)
    return build


def button(col):
    def build(m):
        m.cyl(0.86, 0.86, 0.24, (0, 0, 0), col, 'toy', seg=72, rot=FLAT, bevel=0.08)
        m.torus(0.7, 0.085, (0, 0, 0.12), col, 'toy', seg=72, rseg=14)
        for x in (-0.2, 0.2):
            for y in (-0.2, 0.2):
                m.cyl(0.11, 0.11, 0.05, (x, y, 0.11), 'ink', 'matte', seg=26, rot=FLAT, bevel=0.01)
    return build


def flower(col):
    def build(m):
        for k in range(5):
            a = math.pi / 2 + math.tau * k / 5
            m.sphere(0.4, (0.5 * math.cos(a), 0.5 * math.sin(a), 0), col, 'toy', seg=30, scale=(1, 1, 0.45))
        m.sphere(0.3, (0, 0, 0.14), PALE, 'toy', seg=30, scale=(1, 1, 0.6))
    return build


def acorn(m):
    """An everyday one: the golden acorn is a discovery."""
    m.lathe([*smooth([(0, -0.88), (0.07, -0.83), (0.24, -0.68), (0.5, -0.38), (0.62, -0.05), (0.6, 0.2)]), (0, 0.24)], (0, 0, 0), 'oak', 'toy', seg=48, sharp=70)
    m.lathe([(0, 0.1), *smooth([(0.68, 0.1), (0.74, 0.2), (0.7, 0.36), (0.46, 0.55), (0.14, 0.63), (0, 0.64)])], (0, 0, 0), 'wood', 'fabric', seg=48, sharp=70)
    for row, (r, y) in enumerate(((0.71, 0.26), (0.6, 0.42), (0.38, 0.55))):
        n = (14, 12, 8)[row]
        for k in range(n):
            a = math.tau * (k + row * 0.5) / n
            m.sphere(0.075, (r * math.cos(a), y, r * math.sin(a)), 'wood', 'fabric', seg=12)
    tube(m, curve((0, 0.6, 0), (0, 0.78, 0), (0.1, 0.88, 0)), 0.07, 'wood', 'matte')


def fish(col):
    def build(m):
        m.prism([(0.42, 0), (0.92, 0.42), (0.84, 0), (0.92, -0.42)][::-1], 0.18, (0, 0, 0), col, 'toy', bevel=0.07, segs=4)
        m.prism([(-0.3, 0.3), (0.25, 0.3), (0.2, 0.66), (0.02, 0.68)][::-1], 0.14, (0, 0, 0), col, 'toy', bevel=0.05, segs=3)
        m.sphere(0.5, (-0.2, 0, 0), col, 'toy', seg=48, scale=(1.42, 0.92, 0.62))
        m.sphere(0.16, (0.04, -0.04, 0.29), 'cream', 'toy', seg=20, scale=(1.3, 0.75, 0.4), rot=(0, 0, 0.3))
        m.sphere(0.115, (-0.55, 0.1, 0.225), 'white', 'shiny', seg=22, scale=(1, 1, 0.5))
        m.sphere(0.07, (-0.565, 0.1, 0.275), 'ink', 'shiny', seg=18, scale=(1, 1, 0.5))
    return build


def apple(col):
    def build(m):
        m.lathe(smooth([(0, -0.62), (0.2, -0.76), (0.46, -0.66), (0.76, -0.16), (0.8, 0.22), (0.62, 0.52), (0.32, 0.58), (0.1, 0.44), (0, 0.4)]), (0, 0, 0), col, 'shiny', seg=56, sharp=80)
        tube(m, curve((0, 0.4, 0), (0, 0.72, 0), (0.12, 0.9, 0)), 0.055, 'wood', 'matte')
        m.sphere(0.22, (0.32, 0.74, 0.02), 'leaf', 'toy', seg=24, scale=(1.3, 0.55, 0.25), rot=(0, 0, 0.45))
    return build


def duck(m):
    """A bath duck, looking to our right."""
    m.sphere(0.62, (-0.1, -0.34, 0), 'yellow', 'toy', seg=48, scale=(1.18, 0.72, 0.85))
    m.sphere(0.26, (-0.72, -0.12, 0), 'yellow', 'toy', seg=26, scale=(1.05, 0.8, 0.7), rot=(0, 0, -0.7))
    m.sphere(0.42, (0.2, 0.34, 0), 'yellow', 'toy', seg=44)
    m.sphere(0.3, (-0.2, -0.24, 0.42), 'orange', 'toy', seg=30, scale=(1.15, 0.72, 0.4), rot=(0, 0, -0.25))
    m.sphere(0.2, (0.62, 0.27, 0.06), 'orange', 'toy', seg=26, scale=(1.3, 0.55, 1))
    m.sphere(0.08, (0.36, 0.46, 0.345), 'ink', 'shiny', seg=20, scale=(1, 1.15, 0.5))
    m.sphere(0.028, (0.38, 0.5, 0.385), 'white', 'shiny', seg=12)


def car(col):
    """A wooden car: no face."""
    def build(m):
        m.prism([(-0.5, 0), (0.56, 0), (0.3, 0.46), (-0.3, 0.46)][::-1], 0.62, (0, 0.02, 0), col, 'toy', bevel=0.09, segs=4)
        m.box(1.8, 0.46, 0.8, (0, -0.16, 0), col, 'toy', bevel=0.15)
        for pts in ([(-0.36, 0.08), (-0.05, 0.08), (-0.05, 0.36), (-0.22, 0.36)], [(0.05, 0.08), (0.4, 0.08), (0.24, 0.36), (0.05, 0.36)]):
            m.prism(pts, 0.66, (0, 0.02, 0), 'glass', 'toy', bevel=0.02)
        for x in (-0.5, 0.5):
            m.cyl(0.29, 0.29, 0.2, (x, -0.38, 0.4), 'slate', 'matte', seg=40, rot=FLAT, bevel=0.05)
            m.cyl(0.14, 0.14, 0.05, (x, -0.38, 0.51), 'cream', 'toy', seg=28, rot=FLAT, bevel=0.02)
        m.sphere(0.08, (0.9, -0.1, 0.2), 'butter', 'shiny', seg=16)
    return build


def biscuit(m):
    m.cyl(0.82, 0.82, 0.24, (0, 0, 0), 'oak', 'fabric', seg=64, rot=FLAT, bevel=0.1)
    for x, y, r in ((-0.36, 0.3, 0.13), (0.26, 0.4, 0.12), (0.02, -0.06, 0.14), (-0.42, -0.3, 0.12), (0.4, -0.26, 0.14), (0.04, -0.52, 0.1)):
        m.sphere(r, (x, y, 0.11), 'wood', 'toy', seg=20, scale=(1, 0.95, 0.6))


def shell(m):
    for k in range(5):
        a = math.radians(-40 + 20 * k)
        for i in range(12):
            t = i / 11
            m.sphere(0.07 + 0.14 * t, (0.95 * t * math.sin(a), -0.68 + 1.2 * t * math.cos(a), 0.06 * t), ('pink', 'peach')[k % 2], 'toy', seg=16)
    m.box(0.5, 0.2, 0.26, (0, -0.72, 0), 'pink', 'toy', bevel=0.08)


def star(m):
    m.star(0.92, 0.32, (0, 0, 0), 'yellow', 'orange', 'toy')


def stump(m):
    m.lathe([(0, -0.4), (0.92, -0.4), (0.86, -0.3), (0.82, 0), (0, 0)], (0, 0, 0), 'wood', 'fabric', seg=48, sharp=50)
    m.cyl(0.84, 0.84, 0.07, (0, 0.015, 0), 'oak', 'matte', seg=60, bevel=0.025)
    for r in (0.27, 0.54):
        m.torus(r, 0.022, (0, 0.055, 0), 'wood', 'matte', seg=48, rseg=8, rot=FLAT)


# ---------------------------------------------------------------- the stall

def pear(m):
    m.lathe(smooth([(0, -0.84), (0.26, -0.84), (0.58, -0.62), (0.66, -0.28), (0.48, 0.06), (0.32, 0.34), (0.26, 0.56), (0.12, 0.68), (0, 0.68)]), (0, 0, 0), 'green', 'shiny', seg=52, sharp=80)
    tube(m, curve((0, 0.64, 0), (0, 0.84, 0), (0.1, 0.94, 0)), 0.05, 'wood', 'matte')
    m.sphere(0.2, (0.26, 0.76, 0.02), 'leaf', 'toy', seg=24, scale=(1.25, 0.5, 0.25), rot=(0, 0, 0.35))


def roll(m):
    m.sphere(0.74, (0, -0.1, 0), 'oak', 'fabric', seg=52, scale=(1.2, 0.72, 0.9))
    for x in (-0.42, 0, 0.42):
        tube(m, curve((x - 0.12, 0.3 - 0.35 * abs(x) ** 1.5, 0.42), (x, 0.24, 0.62), (x + 0.14, 0.02, 0.62 - 0.4 * x * x), 14), 0.05, 'butter', 'matte', seg=12)


def jam(m):
    m.lathe([(0, -0.84), (0.5, -0.84), (0.6, -0.72), (0.6, 0.2), (0.48, 0.42), (0, 0.42)], (0, 0, 0), 'pink', 'shiny', seg=52, sharp=50)
    m.cyl(0.56, 0.56, 0.3, (0, 0.55, 0), 'yellow', 'fabric', seg=52, bevel=0.07)
    m.cyl(0.61, 0.61, 0.5, (0, -0.24, 0), 'cream', 'matte', seg=52, bevel=0.02)
    m.sphere(0.16, (0, -0.27, 0.62), 'red', 'toy', seg=24, scale=(1, 1.15, 0.35))
    m.sphere(0.09, (0, -0.08, 0.62), 'leaf', 'toy', seg=16, scale=(1.5, 0.6, 0.35))


def kite(m):
    m.prism([(0, -0.62), (0.62, 0.22), (0, 0.9), (-0.62, 0.22)], 0.1, (0, 0, 0), 'purple', 'toy', bevel=0.04, segs=3)
    tube(m, [(0, -0.56, 0.06), (0, 0.84, 0.06)], 0.035, 'cream', 'toy', seg=10)
    tube(m, [(-0.56, 0.22, 0.06), (0.56, 0.22, 0.06)], 0.035, 'cream', 'toy', seg=10)
    tube(m, [(0, -0.6, 0), (-0.1, -0.7, 0), (0.0, -0.78, 0), (0.12, -0.86, 0), (0.06, -0.95, 0)], 0.026, 'cream', 'toy', seg=10)
    for x, y in ((-0.06, -0.72), (0.09, -0.86)):
        for s in (-1, 1):
            m.sphere(0.075, (x + 0.075 * s, y, 0.03), 'yellow', 'toy', seg=14, scale=(1.2, 0.7, 0.5))


def bucket(m):
    m.lathe([(0, -0.8), (0.46, -0.8), (0.5, -0.74), (0.66, 0.36), (0.72, 0.38), (0.72, 0.46), (0.6, 0.46), (0.44, -0.66), (0, -0.66)], (0, 0, 0), 'teal', 'toy', seg=52, sharp=40)
    m.torus(0.66, 0.05, (0, 0.4, 0), 'yellow', 'toy', seg=52, rseg=12, arc=math.pi)
    for s in (-1, 1):
        m.sphere(0.1, (0.67 * s, 0.4, 0), 'yellow', 'toy', seg=18)
    m.star(0.24, 0.08, (0, -0.16, 0.6), 'yellow', 'orange', 'toy', rot=(-0.14, 0, 0))


def carrot(m):
    lean = (0, 0, 0.55)
    m.lathe(smooth([(0, -1.0), (0.09, -0.94), (0.22, -0.56), (0.36, -0.02), (0.38, 0.22), (0.24, 0.38), (0, 0.4)]), (0.0, 0.0, 0), 'orange', 'toy', seg=44, sharp=80, rot=lean)
    for x, y, w in ((0.02, 0.14, 0.17), (0.16, -0.18, 0.13), (0.24, -0.5, 0.09)):
        tube(m, curve((x - w, y - 0.05, 0.3), (x, y - 0.1, 0.38), (x + w, y + 0.09, 0.3)), 0.022, 'brick', 'matte', seg=8)
    for a, l in ((0.1, 0.56), (0.55, 0.66), (1.0, 0.54)):
        tube(m, curve((-0.2, 0.32, 0), (-0.2 - 0.25 * math.sin(a), 0.32 + 0.34 * math.cos(a), 0), (-0.2 - l * math.sin(a), 0.32 + l * math.cos(a), 0)), 0.085, 'leaf', 'fabric', seg=14)


def cheese(m):
    m.prism([(-0.88, -0.5), (0.76, -0.5), (0.76, 0.42)], 0.62, (0, 0, 0), 'yellow', 'toy', bevel=0.06, segs=4)
    for x, y, r in ((0.42, 0.02, 0.14), (0.08, -0.28, 0.11), (0.5, -0.34, 0.09), (-0.32, -0.36, 0.08)):
        m.cyl(r, r, 0.03, (x, y, 0.31), 'orange', 'matte', seg=28, rot=FLAT, bevel=0.008)


def hat(m):
    m.lathe([(0, -0.5), (0.88, -0.5), (0.94, -0.44), (0.88, -0.38), (0.5, -0.34), (0, -0.34)], (0, 0, 0), 'red', 'fabric', seg=56, sharp=50, rot=(0.22, 0, 0))
    m.lathe(smooth([(0.54, -0.42), (0.54, -0.1), (0.46, 0.24), (0.24, 0.44), (0, 0.48)]), (0, 0, 0), 'red', 'fabric', seg=52, sharp=80, rot=(0.22, 0, 0))
    m.torus(0.545, 0.06, (0, -0.28, -0.05), 'cream', 'fabric', seg=52, rseg=14, rot=(math.pi / 2 + 0.22, 0, 0))
    m.sphere(0.13, (0.3, -0.26, 0.42), 'yellow', 'toy', seg=20, scale=(1, 1, 0.6))


def stills(name, px, items, **o):
    only = os.environ.get('ONLY')
    sr.group(name)
    for n, build in items.items():
        if only and n not in only.split(','):
            continue
        m = sr.model('t', build)
        sr.setup_sprite_scene(px, 2, 2, **{'angle': 'side', 'origin': (0.5, 0.5), **o})
        sr.render_still(m, n)
    sr.finish()


if __name__ == '__main__':
    small = {f'{k}_{c}': make(p) for k, make in (('ball', ball), ('leaf', leaf), ('button', button), ('flower', flower)) for c, p in COLS.items()}
    small |= {'acorn': acorn, 'biscuit': biscuit, 'duck': duck, 'shell': shell, 'star': star}
    small |= {f'fish_{i}': fish(c) for i, c in enumerate(('blue', 'orange', 'mint'))}
    small |= {f'apple_{i}': apple(c) for i, c in enumerate(('red', 'green'))}
    small |= {f'car_{i}': car(c) for i, c in enumerate(('blue', 'red', 'leaf'))}
    stills('quest_things', 144, small)
    stills('quest_shop', 224, {'apple': apple('red'), 'pear': pear, 'roll': roll, 'jam': jam, 'ball': ball('blue', 'white'), 'kite': kite, 'bucket': bucket, 'carrot': carrot, 'cheese': cheese, 'hat': hat}, angle='portrait')
    stills('quest_stump', 160, {'stump': stump}, angle='table', origin=(0.5, 0.58))

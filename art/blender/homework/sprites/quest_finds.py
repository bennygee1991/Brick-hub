"""Q-11 The fourteen discoveries of the treasure map, one for each place, and each of them turning once round.

    npm run sprites -- homework --only quest_finds

`quest_finds` has them all from the front. `quest_turn_r` and `quest_turn_3` have the turns (8 pictures, the first
one from the front), only fetched when one has just been found. Each stands about 1.8 tall round (0, 0, 0)."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402

LONG = (0, 0, -math.pi / 2)


def smooth(prof, n=6):
    """The same outline with soft corners."""
    p = [prof[0], *prof, prof[-1]]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        out += [tuple(max(0, 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t ** 3)) if i == 0 else 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t ** 3) for i in (0, 1)) for t in (k / n for k in range(n))]
    return out + [prof[-1]]


def acorn(m):
    m.lathe([*smooth([(0, -0.92), (0.07, -0.86), (0.22, -0.7), (0.48, -0.4), (0.6, -0.05), (0.58, 0.2)]), (0, 0.24)], (0, 0, 0), 'yellow', 'shiny', seg=48, sharp=70)
    m.lathe([(0, 0.12), *smooth([(0.66, 0.12), (0.72, 0.2), (0.68, 0.36), (0.44, 0.56), (0.14, 0.64), (0, 0.65)])], (0, 0, 0), 'orange', 'shiny', seg=48, sharp=70)
    for row, (r, y) in enumerate(((0.69, 0.26), (0.58, 0.42), (0.38, 0.55))):
        n = (14, 12, 8)[row]
        for k in range(n):
            a = math.tau * (k + row * 0.5) / n
            m.sphere(0.08, (r * math.cos(a), y, r * math.sin(a)), 'orange', 'shiny', seg=14)
    tube(m, curve((0, 0.6, 0), (0, 0.8, 0), (0.12, 0.9, 0)), 0.07, 'wood', 'matte')


def key(m):
    m.torus(0.34, 0.12, (0, 0.5, 0), 'yellow', 'shiny', seg=48, rseg=18)
    m.sphere(0.1, (0, 0.96, 0), 'orange', 'shiny', seg=20)
    m.cyl(0.11, 0.11, 0.95, (0, -0.42, 0), 'yellow', 'shiny', seg=28, bevel=0.03)
    m.torus(0.13, 0.05, (0, 0.06, 0), 'orange', 'shiny', seg=30, rseg=12, rot=FLAT)
    m.box(0.36, 0.17, 0.14, (0.2, -0.76, 0), 'yellow', 'shiny', bevel=0.04)
    m.box(0.27, 0.15, 0.14, (0.17, -0.48, 0), 'yellow', 'shiny', bevel=0.04)


def feather(m):
    """A quill down the middle of a long leaf shape with a few nicks in it: red, and yellow towards the middle."""
    spine = curve((-0.5, -0.98, 0), (-0.3, 0.15, 0), (0.46, 0.96, 0), 40)

    def leaf(first, last, wide, col, thick, nicks=()):
        left, right = [], []
        for k in range(first, last + 1):
            t = (k - first) / (last - first)
            p, q = spine[k], spine[min(k + 1, 40)] - spine[k - 1]
            q.normalize()
            w = wide * math.sin(math.pi * t ** 1.25) ** 0.75
            for side, out in ((1, left), (-1, right)):
                n = w * (0.5 if (k, side) in nicks else 1)
                out.append((p.x - q.y * n * side, p.y + q.x * n * side))
        m.prism([*left, *right[1:-1][::-1]][::-1], thick, (0, 0, 0), col, 'matte', bevel=0.03, segs=3)
    leaf(9, 39, 0.4, 'red', 0.12, ((16, 1), (24, 1), (19, -1), (28, -1)))
    leaf(12, 34, 0.2, 'yellow', 0.18)
    tube(m, [tuple(p) for p in spine[:36:2]], 0.05, 'cream', 'toy', seg=12)
    for z in (0.075, -0.075):
        tube(m, [(p.x, p.y, z) for p in spine[8:36:2]], 0.035, 'cream', 'toy', seg=10)


def pearl(m):
    """In its open shell, so that it still looks like something from the side."""
    for turn, y, col in ((0.25, -0.46, 'pink'), (-1.15, -0.4, 'pink')):
        m.lathe([(0, -0.2), (0.3, -0.18), (0.66, -0.02), (0.82, 0.12), (0.74, 0.12), (0.4, 0.0), (0, -0.06)], (0, y + (0.62 if turn < 0 else 0), -0.52 if turn < 0 else 0.05), col, 'toy', seg=56, rot=(turn if turn > 0 else math.pi / 2 - 0.35, 0, 0), sharp=70)
    m.sphere(0.36, (0, -0.1, 0.1), 'cream', 'shiny', seg=44)


def crystal(m):
    for x, z, h, r, lean, c in ((0, 0, 1.7, 0.36, 0, 'lilac'), (-0.42, 0.1, 1.0, 0.24, 0.32, 'purple'), (0.42, 0.08, 1.15, 0.25, -0.28, 'lilac'), (0.1, 0.36, 0.7, 0.2, -0.1, 'purple')):
        m.lathe([(0, 0), (r * 0.8, 0), (r, h * 0.62), (0.03, h), (0, h)], (x, -0.86, z), c, 'shiny', seg=6, rot=(0.15 if z > 0.3 else 0, 0, lean), sharp=10)
    m.lathe([(0, -0.02), (0.62, -0.02), (0.72, 0.1), (0.6, 0.24), (0.2, 0.3), (0, 0.3)], (0, -0.94, 0.05), 'stone', 'matte', seg=14, sharp=40)


def purse(m):
    m.lathe([*smooth([(0, -0.8), (0.42, -0.76), (0.74, -0.52), (0.82, -0.18), (0.66, 0.16), (0.56, 0.3)]), (0, 0.3)], (0, 0, 0), 'pink', 'fabric', seg=48, sharp=70, scale=(1, 1, 0.62))
    m.box(1.24, 0.17, 0.36, (0, 0.34, 0), 'yellow', 'shiny', bevel=0.07)
    for s in (-1, 1):
        m.sphere(0.13, (0.1 * s, 0.52, 0.04 * s), 'orange', 'shiny', seg=24)
        # Stitches down the front and the back
        for k in range(5):
            m.box(0.03, 0.11, 0.03, (0.3 * s + 0.05 * s * math.sin(k), 0.1 - k * 0.17, 0.44 + 0.055 * math.sin(k * 0.75)), 'cream', 'matte', bevel=0.008)
    m.star(0.2, 0.08, (0, -0.24, 0.5), 'yellow', 'orange', 'toy')


def compass(m):
    m.cyl(0.8, 0.8, 0.26, (0, -0.1, 0), 'yellow', 'shiny', seg=72, rot=FLAT, bevel=0.09)
    m.torus(0.14, 0.055, (0, 0.8, 0), 'orange', 'shiny', seg=32, rseg=12)
    m.cyl(0.64, 0.64, 0.04, (0, -0.1, 0.13), 'cream', 'matte', seg=72, rot=FLAT, bevel=0.012)
    for k in range(4):
        m.prism([(-0.13, 0.1), (0.13, 0.1), (0, 0.57)], 0.02, (0, -0.1, 0.155), 'peach', 'matte', bevel=0.005, rot=(0, 0, math.tau * k / 4))
    lean = (0, 0, -0.6)
    m.prism([(-0.15, 0), (0.15, 0), (0, 0.52)], 0.05, (0, -0.1, 0.2), 'red', 'matte', bevel=0.012, rot=lean)
    m.prism([(0.15, 0), (-0.15, 0), (0, -0.52)], 0.05, (0, -0.1, 0.2), 'ink', 'matte', bevel=0.012, rot=lean)
    m.sphere(0.08, (0, -0.1, 0.24), 'yellow', 'shiny', seg=20, scale=(1, 1, 0.6))
    m.star(0.42, 0.06, (0, -0.1, -0.15), 'orange', 'orange', 'shiny')


def bell(m):
    m.lathe([*smooth([(0, 0.62), (0.2, 0.6), (0.36, 0.46), (0.42, 0.2), (0.48, -0.16), (0.6, -0.4), (0.74, -0.5)]), (0.74, -0.6), (0.66, -0.62), (0.4, -0.4), (0, -0.36)], (0, 0, 0), 'yellow', 'shiny', seg=56, sharp=60)
    m.torus(0.5, 0.045, (0, -0.16, 0), 'orange', 'shiny', seg=56, rseg=12, rot=FLAT)
    m.sphere(0.16, (0, -0.72, 0), 'orange', 'shiny', seg=26)
    m.torus(0.15, 0.06, (0, 0.74, 0), 'orange', 'shiny', seg=32, rseg=12)
    tube(m, curve((0.0, 0.68, 0.08), (0.5, 0.7, 0.2), (0.62, 0.2, 0.42)), 0.045, 'red', 'fabric')
    m.sphere(0.09, (0.62, 0.16, 0.43), 'red', 'fabric', seg=18)


def lantern(m):
    m.cyl(0.52, 0.58, 0.18, (0, -0.8, 0), 'wood', 'toy', seg=8, bevel=0.04)
    m.cyl(0.36, 0.36, 0.9, (0, -0.24, 0), 'butter', 'glow', seg=36, bevel=0.06)
    for k in range(4):
        a = math.tau * k / 4 + math.pi / 4
        m.cyl(0.05, 0.05, 1.0, (0.45 * math.cos(a), -0.24, 0.45 * math.sin(a)), 'wood', 'toy', seg=14)
    m.cone(0.66, 0.44, (0, 0.46, 0), 'green', 'toy', seg=8, smooth=False)
    m.cyl(0.6, 0.6, 0.08, (0, 0.24, 0), 'wood', 'toy', seg=8, bevel=0.02)
    m.torus(0.2, 0.05, (0, 0.78, 0), 'yellow', 'shiny', seg=36, rseg=12)


def shell(m):
    """A fan shell, a rib for each colour."""
    cols = ('red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink')
    for i, c in enumerate(cols):
        a = math.radians(-66 + 22 * i)
        d = 0.92 - 0.1 * abs(i - 3) / 3
        for s, col in ((1, c), (-1, c)):
            pts = [(0.09 * math.sin(a), -0.7, 0.05 * s), (d * 0.5 * math.sin(a), -0.7 + d * 0.72 * math.cos(a), 0.17 * s), (d * math.sin(a), -0.7 + 1.5 * d * math.cos(a), 0.05 * s)]
            fine = curve(*pts, 14)
            for k, p in enumerate(fine):
                m.sphere(0.05 + 0.125 * k / 14, tuple(p), col, 'toy', seg=16)
    m.box(0.62, 0.22, 0.28, (0, -0.76, 0), 'peach', 'toy', bevel=0.08)


def telescope(m):
    # Three tubes, one inside the next, pointing up to our right
    a = -0.95
    ux, uy = -math.sin(a), math.cos(a)

    def at(d):
        return (ux * d, uy * d, 0)
    for d, r, h, c in ((-0.6, 0.2, 0.56, 'orange'), (-0.1, 0.25, 0.56, 'yellow'), (0.44, 0.31, 0.66, 'wood')):
        m.cyl(r, r, h, at(d), c, 'shiny' if c != 'wood' else 'toy', seg=40, rot=(0, 0, a), bevel=0.03)
    for d, r in ((-0.88, 0.25), (-0.34, 0.27), (0.14, 0.34), (0.78, 0.37)):
        m.cyl(r, r, 0.12, at(d), 'yellow', 'shiny', seg=44, rot=(0, 0, a), bevel=0.035)
    m.cyl(0.29, 0.29, 0.04, at(0.84), 'sky', 'shiny', seg=40, rot=(0, 0, a), bevel=0.01)


def crown(m):
    m.cyl(0.7, 0.68, 0.42, (0, -0.44, 0), 'yellow', 'shiny', seg=56, bevel=0.07)
    m.sphere(0.6, (0, -0.24, 0), 'purple', 'fabric', seg=36, scale=(1, 0.62, 1))
    for k in range(6):
        a = math.tau * k / 6 + math.pi / 2
        x, z = 0.6 * math.cos(a), 0.6 * math.sin(a)
        m.lathe([(0, 0), (0.29, 0), (0.24, 0.3), (0.1, 0.66), (0, 0.7)], (x, -0.4, z), 'yellow', 'shiny', seg=24, sharp=60, rot=(0.12 * math.sin(a), 0, -0.12 * math.cos(a)))
        m.sphere(0.13, (x * 1.13, 0.34, z * 1.13), 'orange', 'shiny', seg=24)
        b = a + math.pi / 6
        m.sphere(0.1, (0.7 * math.cos(b), -0.48, 0.7 * math.sin(b)), 'pink', 'shiny', seg=18)


def anchor(m):
    m.torus(0.17, 0.07, (0, 0.76, 0), 'silver', 'tin', seg=36, rseg=14)
    m.cyl(0.1, 0.1, 1.36, (0, -0.1, 0), 'silver', 'tin', seg=28, bevel=0.02)
    m.cyl(0.085, 0.085, 0.96, (0, 0.38, 0), 'silver', 'tin', seg=24, rot=LONG, bevel=0.02)
    for s in (-1, 1):
        m.sphere(0.12, (0.48 * s, 0.38, 0), 'steel', 'tin', seg=22)
    arc = [(0.68 * math.sin(t), -0.1 - 0.68 * math.cos(t), 0) for t in (math.radians(-78 + 156 * k / 24) for k in range(25))]
    tube(m, arc, 0.11, 'silver', 'tin', seg=20)
    for s in (-1, 1):
        m.prism([(-0.2, 0), (0.2, 0), (0, 0.34)][::1], 0.14, (0.68 * s, -0.24, 0), 'silver', 'tin', bevel=0.04, rot=(0, 0, -0.18 * s))
    tube(m, curve((0.1, 0.68, 0.1), (0.62, 0.3, 0.34), (-0.12, -0.12, 0.12)), 0.05, 'sand', 'fabric')
    tube(m, curve((-0.12, -0.12, 0.12), (-0.3, -0.24, 0), (-0.05, -0.36, -0.13)), 0.05, 'sand', 'fabric')


box = sr.load('../quest_chest.py')


def chest(m):
    """The big one, small and shut."""
    from quest_boards import placed
    with placed(m, 0, 0, 1.42, y=-0.68):
        box.build(m)


FINDS = {'r': (acorn, key, feather, pearl, crystal, purse), '3': (compass, bell, lantern, shell, telescope, crown, anchor, chest)}


def whole(build):
    def made(m):
        with m.node('turn', (0, 0, 0)):
            if build is chest:
                chest(m)
            else:
                build(m)
    return made


if __name__ == '__main__':
    pick = os.environ.get('ONLY')
    sr.group('quest_finds')
    for build in (b for bs in FINDS.values() for b in bs):
        if pick and build.__name__ not in pick.split(','):
            continue
        m = sr.model('find', whole(build))
        sr.setup_sprite_scene(256, 2.4, 2.4, angle='side', origin=(0.5, 0.5))
        sr.render_still(m, build.__name__)
    sr.finish()
    if not pick:
        for t, builds in FINDS.items():
            sr.group(f'quest_turn_{t}')
            for build in builds:
                m = sr.model(build.__name__, whole(build))
                sr.setup_sprite_scene(256, 2.4, 2.4, angle='side', origin=(0.5, 0.5))
                sr.render_actions(m, {'turn': sr.pose(8, lambda m, i, n: sr.turn(m, 'turn', (0, math.tau * i / n, 0)), fps=8)})
            sr.finish()

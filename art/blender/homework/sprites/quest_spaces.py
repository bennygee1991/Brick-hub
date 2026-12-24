"""Q-08 The small pieces of a round's path: a space (plain, lit, and the gold last one), a puff of dust for
the pawn to land in, and a wooden die that rolls by at the start (only for show: it never decides anything).

    npm run sprites -- homework --only quest_spaces"""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_render as sr  # noqa: E402
from _machines import soft  # noqa: E402


def space(top, rim='ink'):
    def build(m):
        m.cyl(0.5, 0.5, 0.09, (0, 0.045, 0), rim, 'matte', seg=72, bevel=0.03)
        m.cyl(0.43, 0.44, 0.1, (0, 0.07, 0), top, 'matte', seg=72, bevel=0.03)
    return build


def lit(m):
    # A pale ring of light round it
    m.cyl(0.59, 0.59, 0.02, (0, 0.01, 0), 'yellow', 'matte', seg=72, bevel=0.005)
    space('butter')(m)


PUFFS = [(math.tau * k / 9 + 0.2, 0.08 + 0.035 * (k % 3)) for k in range(9)]


def dust(m):
    for k, (a, r) in enumerate(PUFFS):
        with m.node(f'p{k}', (0.2 * math.cos(a), 0.06, 0.2 * math.sin(a))):
            m.sphere(r, (0.2 * math.cos(a), 0.06, 0.2 * math.sin(a)), ('oak', 'sand', 'oak')[k % 3], 'matte', seg=18)


def puff(m, i, n):
    t = (i + 0.6) / n
    for k, (a, _) in enumerate(PUFFS):
        sr.move(m, f'p{k}', (0.36 * t * math.cos(a), 0.16 * math.sin(2.2 * t) * (1 + k % 2), 0.36 * t * math.sin(a)))
        sr.scale(m, f'p{k}', 1.15 * math.sin(math.pi * min(1, 0.25 + 0.72 * t)))


# where the pips of each face are, in the die's own thirds; opposite faces add up to seven
PIPS = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, 1), (1, 1), (-1, -1), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)],
        6: [(-1, 1), (1, 1), (-1, 0), (1, 0), (-1, -1), (1, -1)]}


def die(m, at=(0, 0.3, 0), s=0.6, seg=16):
    x, y, z = at
    h, d, r = s / 2, s * 0.25, s * 0.075
    soft(m, s, s, s, at, 'cream', r=s * 0.16) if seg > 10 else m.box(s, s, s, at, 'cream', 'toy', bevel=s * 0.14)
    for n, put in ((3, lambda a, b: (a, b, h)), (4, lambda a, b: (a, b, -h)), (5, lambda a, b: (a, h, -b)), (2, lambda a, b: (a, -h, b)), (1, lambda a, b: (h, b, -a)), (6, lambda a, b: (-h, b, a))):
        for a, b in PIPS[n]:
            px, py, pz = put(a * d, b * d)
            flat = tuple(0.28 if abs(abs(v) - h) < 1e-6 else 1 for v in (px, py, pz))
            m.sphere(r, (x + px, y + py, z + pz), 'ink', 'matte', seg=seg, scale=flat)


def roll(m, i, n):
    a = math.pi / 2 * i / n
    # Tumbling to our right about its lower edge, so it never sinks into the board
    sr.turn(m, 'die', (0, 0, -a))
    sr.move(m, 'die', (0, 0.3 * (abs(math.sin(a)) + abs(math.cos(a)) - 1), 0))


def whole_die(m):
    with m.node('die', (0, 0.3, 0)):
        die(m)


if __name__ == '__main__':
    sr.group('quest_spaces')
    for name, build in (('plain', space('cream')), ('lit', lit), ('gold', space('yellow', 'orange'))):
        m = sr.model('space', build)
        sr.setup_sprite_scene(176, 1.3, 1.0, angle='table', origin=(0.5, 0.45), outline=False)
        sr.render_still(m, name)
    m = sr.model('dust', dust)
    sr.setup_sprite_scene(230, 1.95, 1.5, angle='table', origin=(0.5, 0.42), outline=False)
    sr.render_actions(m, {'puff': sr.pose(4, puff, fps=11, loop=False)})
    m = sr.model('die', whole_die)
    sr.setup_sprite_scene(112, 1.1, 1.2, angle='table', origin=(0.5, 0.26))
    sr.render_actions(m, {'roll': sr.pose(6, roll, fps=14)})
    sr.finish()

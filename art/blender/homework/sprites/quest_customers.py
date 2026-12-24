"""Q-16 Who comes to the Market Stall: eight small toy animals in jumpers, each with three pictures: on the way in,
waiting, and off home with a wave.

    npm run sprites -- homework --only quest_customers"""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import curve, tube  # noqa: E402
from quest_friends import eyes  # noqa: E402

FLAT = (math.pi / 2, 0, 0)
HY, HR = 1.02, 0.33


def around(m, r, at, col, mat='toy', k=(1, 1, 1), rot=None, seg=26):
    m.sphere(r, at, col, mat, seg=seg, scale=k, rot=rot)


def smile(m, y, z, w=0.075):
    tube(m, curve((-w, y, z - 0.012), (0, y - w * 0.95, z + 0.012), (w, y, z - 0.012)), 0.014, 'ink', 'matte', seg=8)


def critter(fur, coat, extra, trim='cream', legs=None):
    """Body, jumper, arms, feet and a head; `extra` makes it the animal it is."""
    def build(m):
        for s, n in ((-1, 'leg_r'), (1, 'leg_l')):
            with m.node(n, (0.15 * s, 0.24, 0)):
                m.sphere(0.12, (0.16 * s, 0.075, 0.07), legs or fur, 'matte', seg=24, scale=(0.95, 0.65, 1.4))
        m.sphere(0.34, (0, 0.44, 0), fur, 'matte', seg=40, scale=(1, 1.08, 0.92))
        m.sphere(0.365, (0, 0.47, 0), coat, 'fabric', seg=44, scale=(1, 0.94, 0.93))
        m.torus(0.325, 0.045, (0, 0.27, 0), trim, 'fabric', seg=44, rseg=12, rot=FLAT)
        m.torus(0.21, 0.05, (0, 0.735, 0.01), trim, 'fabric', seg=36, rseg=12, rot=FLAT)
        for s, n in ((-1, 'arm_r'), (1, 'arm_l')):
            with m.node(n, (0.31 * s, 0.63, 0.04)):
                tube(m, [(0.3 * s, 0.63, 0.04), (0.4 * s, 0.5, 0.1), (0.41 * s, 0.39, 0.18)], 0.085, coat, 'fabric', seg=18)
                m.sphere(0.092, (0.41 * s, 0.345, 0.205), fur, 'matte', seg=20)
        with m.node('head', (0, 0.78, 0)):
            extra(m)
    return build


def skull(m, col, k=(1.08, 0.95, 0.95)):
    m.sphere(HR, (0, HY, 0.03), col, 'matte', seg=44, scale=k)


def look(m, dx=0.125, y=0.05, z=0.3, r=0.056):
    eyes(m, dx, HY + y, z, r)


def cheeks(m, col='peach', x=0.215, z=0.255):
    for s in (-1, 1):
        m.sphere(0.05, (x * s, HY - 0.07, z), col, 'matte', seg=14, scale=(1.1, 0.8, 0.4), rot=(0, 0.7 * s, 0))


def nose(m, col, y=-0.045, z=0.345, r=0.042):
    m.sphere(r, (0, HY + y, z), col, 'shiny', seg=18, scale=(1.2, 0.85, 0.8))


def rabbit(m):
    skull(m, 'sand')
    for s in (-1, 1):
        around(m, 0.1, (0.13 * s, HY + 0.44, -0.02), 'sand', 'matte', (0.85, 2.5, 0.6), (0, 0, -0.14 * s))
        around(m, 0.06, (0.132 * s, HY + 0.44, 0.03), 'pink', 'matte', (0.8, 2.9, 0.45), (0, 0, -0.14 * s))
        around(m, 0.085, (0.06 * s, HY - 0.1, 0.29), 'cream', 'matte', (1, 0.8, 0.8))
    look(m); nose(m, 'pink', z=0.36); smile(m, HY - 0.13, 0.355, 0.05); cheeks(m)


def hedgehog(m):
    # A ring of spines behind his face, longer towards the top
    for ring, (r, z, l, n) in enumerate(((0.3, 0.07, 0.2, 15), (0.29, -0.05, 0.24, 14), (0.23, -0.16, 0.24, 11))):
        for k in range(n):
            a = -0.55 + (math.pi + 1.1) * (k + 0.5 * (ring % 2)) / (n - 1)
            x, y = math.cos(a), math.sin(a)
            m.cone(0.075, l, (x * (r + l * 0.33), HY + y * (r + l * 0.33), z), 'wood', 'fabric', seg=12, rot=(-0.12, 0, a - math.pi / 2))
    m.sphere(0.32, (0, HY + 0.02, -0.05), 'wood', 'fabric', seg=36)
    m.sphere(0.28, (0, HY - 0.02, 0.1), 'oak', 'matte', seg=38, scale=(1.08, 0.95, 0.88))
    look(m, 0.11, 0.04, 0.31, 0.05); nose(m, 'ink', -0.04, 0.37, 0.05); smile(m, HY - 0.12, 0.335, 0.06)
    for s in (-1, 1):
        around(m, 0.075, (0.24 * s, HY + 0.2, 0.1), 'oak', 'matte', (1, 1, 0.6))


def duckling(m):
    skull(m, 'yellow', (1, 0.98, 0.95))
    for x, a in ((-0.05, 0.4), (0.02, -0.05), (0.08, -0.5)):
        around(m, 0.055, (x, HY + 0.36, 0.0), 'yellow', 'matte', (0.7, 1.8, 0.7), (0, 0, a))
    look(m, 0.12, 0.06, 0.3)
    m.sphere(0.13, (0, HY - 0.05, 0.35), 'orange', 'toy', seg=28, scale=(1.2, 0.42, 0.9))
    m.sphere(0.1, (0, HY - 0.105, 0.33), 'orange', 'toy', seg=24, scale=(1.05, 0.4, 0.8))
    cheeks(m)


def mouse(m):
    skull(m, 'silver', (1.02, 0.95, 0.95))
    for s in (-1, 1):
        around(m, 0.2, (0.29 * s, HY + 0.29, -0.04), 'silver', 'matte', (1, 1, 0.4), (0, 0.15 * s, 0))
        around(m, 0.14, (0.29 * s, HY + 0.29, 0.025), 'pink', 'matte', (1, 1, 0.3), (0, 0.15 * s, 0))
    m.sphere(0.13, (0, HY - 0.07, 0.27), 'silver', 'matte', seg=28, scale=(1.1, 0.8, 1))
    look(m, 0.12, 0.06, 0.295); nose(m, 'pink', -0.03, 0.395, 0.045); smile(m, HY - 0.135, 0.365, 0.05)
    for s in (-1, 1):
        for k in (-1, 1):
            tube(m, [(0.11 * s, HY - 0.07 + 0.015 * k, 0.35), (0.3 * s, HY - 0.06 + 0.05 * k, 0.3)], 0.007, 'slate', 'matte', seg=6)


def frog(m):
    skull(m, 'green', (1.16, 0.86, 0.95))
    for s in (-1, 1):
        around(m, 0.125, (0.17 * s, HY + 0.24, 0.06), 'green', 'matte')
    m.sphere(0.27, (0, HY - 0.11, 0.08), 'butter', 'matte', seg=36, scale=(1.2, 0.6, 0.92))
    look(m, 0.17, 0.26, 0.16, 0.062)
    tube(m, curve((-0.2, HY - 0.0, 0.28), (0, HY - 0.16, 0.42), (0.2, HY - 0.0, 0.28), 16), 0.016, 'ink', 'matte', seg=8)


def bear(m):
    skull(m, 'wood')
    for s in (-1, 1):
        around(m, 0.115, (0.25 * s, HY + 0.25, 0), 'wood', 'matte', (1, 1, 0.65))
        around(m, 0.07, (0.25 * s, HY + 0.25, 0.055), 'sand', 'matte', (1, 1, 0.5))
    m.sphere(0.15, (0, HY - 0.09, 0.26), 'sand', 'matte', seg=30, scale=(1.1, 0.8, 0.85))
    look(m, 0.13, 0.07, 0.29); nose(m, 'ink', -0.04, 0.385, 0.05); smile(m, HY - 0.125, 0.375, 0.055)


def cat(m):
    skull(m, 'steel')
    for s in (-1, 1):
        m.prism([(-0.12, -0.04), (0.12, -0.04), (0.03 * s, 0.2)], 0.1, (0.21 * s, HY + 0.24, 0), 'steel', 'matte', bevel=0.035, segs=4, rot=(0, 0, -0.25 * s))
        m.prism([(-0.06, 0), (0.06, 0), (0.02 * s, 0.12)], 0.03, (0.21 * s, HY + 0.24, 0.05), 'pink', 'matte', bevel=0.01, rot=(0, 0, -0.25 * s))
        around(m, 0.085, (0.06 * s, HY - 0.1, 0.29), 'cream', 'matte', (1, 0.8, 0.8))
        for k in (-1, 1):
            tube(m, [(0.12 * s, HY - 0.095 + 0.015 * k, 0.33), (0.34 * s, HY - 0.08 + 0.05 * k, 0.27)], 0.008, 'cream', 'matte', seg=6)
    look(m, 0.13, 0.05, 0.302, 0.055); nose(m, 'pink', z=0.36); smile(m, HY - 0.13, 0.36, 0.05)


def lamb(m):
    m.sphere(0.3, (0, HY - 0.02, 0.06), 'peach', 'matte', seg=40, scale=(1, 1.02, 0.95))
    for x, y, z, r in ((0, 0.27, 0.1, 0.14), (-0.16, 0.24, 0.07, 0.13), (0.16, 0.24, 0.07, 0.13), (-0.26, 0.12, -0.02, 0.13), (0.26, 0.12, -0.02, 0.13), (-0.1, 0.3, -0.08, 0.15), (0.1, 0.3, -0.08, 0.15), (0, 0.1, -0.16, 0.26), (-0.2, -0.08, -0.1, 0.16), (0.2, -0.08, -0.1, 0.16)):
        around(m, r, (x, HY + y, z), 'white', 'fabric', seg=20)
    for s in (-1, 1):
        around(m, 0.1, (0.36 * s, HY + 0.02, 0.0), 'peach', 'matte', (1.35, 0.6, 0.5), (0, 0, -0.35 * s))
    look(m, 0.115, 0.03, 0.32, 0.054); nose(m, 'pink', -0.08, 0.345); smile(m, HY - 0.15, 0.325, 0.05)


WHO = {'rabbit': critter('sand', 'blue', rabbit), 'hedgehog': critter('oak', 'leaf', hedgehog), 'duck': critter('yellow', 'teal', duckling, legs='orange'),
       'mouse': critter('silver', 'purple', mouse), 'frog': critter('green', 'orange', frog), 'bear': critter('wood', 'red', bear, trim='butter'),
       'cat': critter('steel', 'yellow', cat), 'lamb': critter('cream', 'pink', lamb)}


def pose(m, i, _n):
    come, wave = i == 0, i == 2
    sr.show(m, 'eyes', not wave)
    sr.show(m, 'eyes_shut', wave)
    sr.turn(m, 'all', (0, 0.42 if come else 0.18, -0.06 if come else 0.05 if wave else 0))
    sr.turn(m, 'head', (0, 0, 0.1 if wave else 0.05 if come else 0))
    if come:        # half way through a step, arms swinging
        sr.turn(m, 'leg_l', (-0.75, 0, 0)); sr.turn(m, 'leg_r', (0.45, 0, 0))
        sr.turn(m, 'arm_l', (0.6, 0, 0)); sr.turn(m, 'arm_r', (-0.7, 0, 0))
    if wave:
        sr.turn(m, 'arm_r', (0, 0, -2.2)); sr.turn(m, 'arm_l', (0, 0, 0.35))


if __name__ == '__main__':
    only = os.environ.get('ONLY')
    sr.group('quest_customers')
    for name, build in WHO.items():
        if only and name not in only.split(','):
            continue
        m = sr.model(name, build)
        sr.setup_sprite_scene(288, 1.6, 1.9, angle='front_high', origin=(0.5, 0.08))
        sr.render_actions(m, {'is': sr.pose(3, pose, fps=1, loop=False)})
    sr.finish()

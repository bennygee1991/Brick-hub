"""P7 to P12, P18 and P20 The Word Workshop's machines, and the jar's marbles and cork.

    npm run sprites -- homework --only ww_machines"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _ww import FLAT, TAU, curve, lying, mix, rim, sr, tube, turned  # noqa: E402
from _machines import bolt, soft  # noqa: E402


def feet(m, w, d=0.5):
    soft(m, w, 0.12, d, (0, 0.06, 0), 'oak', r=0.05)
    m.box(w - 0.06, 0.03, d + 0.02, (0, 0.03, 0), 'wood', bevel=0.012)


def dial(m, x, y, z, r, a):
    """A gauge with a cream face and a smile of a needle."""
    m.cyl(r, r, 0.05, (x, y, z), 'silver', 'tin', seg=32, rot=FLAT, bevel=0.015)
    m.cyl(r * 0.8, r * 0.8, 0.02, (x, y, z + 0.025), 'cream', 'matte', seg=30, rot=FLAT, bevel=0.006)
    tube(m, [(x, y, z + 0.045), (x + r * 0.6 * math.cos(a), y + r * 0.6 * math.sin(a), z + 0.045)], r * 0.1, 'red', seg=8)
    m.sphere(r * 0.17, (x, y, z + 0.045), 'ink', seg=12)


def letter(m, x, y, z, s, col, rot=None):
    m.box(s, s, s, (x, y, z), 'oak', bevel=s * 0.14, rot=rot)
    m.box(s * 0.78, s * 0.78, s * 0.16, (x, y, z + s * 0.46), col, bevel=s * 0.07, rot=rot)


def studio(m):
    feet(m, 1.0)
    soft(m, 0.84, 0.36, 0.44, (0, 0.3, -0.02), 'pink', r=0.09)
    for s in (-1, 1):
        m.box(0.06, 0.38, 0.47, (s * 0.41, 0.3, -0.02), 'oak', bevel=0.022)
    dial(m, -0.2, 0.3, 0.215, 0.11, 2.2)
    dial(m, 0.08, 0.3, 0.215, 0.11, 0.9)
    for k, c in enumerate(('yellow', 'green')):
        m.sphere(0.034, (0.28, 0.36 - k * 0.12, 0.215), c, 'shiny', seg=14)
    # The record, and a big brass horn that opens towards us
    m.cyl(0.25, 0.25, 0.03, (-0.12, 0.51, -0.02), 'ink', 'shiny', seg=40, bevel=0.01)
    m.cyl(0.1, 0.1, 0.034, (-0.12, 0.512, -0.02), 'teal', seg=30, bevel=0.01)
    tube(m, curve((0.3, 0.48, -0.16), (0.42, 0.86, -0.3), (0.16, 0.92, -0.12)), 0.045, 'yellow', 'metal')
    horn = [(0.045, 0), (0.07, 0.1), (0.13, 0.2), (0.24, 0.29), (0.36, 0.35), (0.375, 0.37), (0.355, 0.375), (0.23, 0.31), (0.11, 0.22), (0.0, 0.12)]
    turned(m, horn, (0.14, 0.92, -0.14), 'yellow', 'shiny', seg=48, rot=(1.25, 0, 0.35))
    m.sphere(0.055, (0.03, 1.05, 0.1), 'orange', 'shiny', seg=16)


def builder(m):
    feet(m, 1.05)
    for s in (-1, 1):
        m.box(0.09, 0.95, 0.16, (s * 0.46, 0.55, -0.12), 'wood', bevel=0.03)
    m.box(1.04, 0.1, 0.2, (0, 1.04, -0.12), 'oak', bevel=0.035)
    for k in range(5):
        m.sphere(0.032, (-0.4 + k * 0.2, 1.1, -0.12), 'yellow', seg=14)
    m.box(0.9, 0.07, 0.3, (0, 0.58, -0.06), 'oak', bevel=0.025)
    for x, y, c, r in ((-0.29, 0.255, 'blue', 0), (0, 0.255, 'red', 0), (0.29, 0.255, 'green', 0), (-0.24, 0.75, 'orange', 0.06), (0.05, 0.75, 'blue', -0.05)):
        letter(m, x, y, 0.04, 0.26, c, (0, 0, r))
    # The next block, on its way down on a hook
    tube(m, [(0.3, 1.02, -0.02), (0.3, 0.93, 0.0)], 0.014, 'steel', 'tin', seg=8)
    letter(m, 0.31, 0.82, 0.0, 0.2, 'red', (0, 0, -0.15))


def theatre(m):
    feet(m, 1.15)
    m.box(1.0, 0.74, 0.06, (0, 0.49, -0.2), 'butter', 'matte', bevel=0.02)
    m.box(1.02, 0.06, 0.42, (0, 0.15, 0.0), 'cream', bevel=0.02)
    for s in (-1, 1):
        m.box(0.12, 0.8, 0.2, (s * 0.5, 0.52, 0.02), 'oak', bevel=0.035)
        for k in range(4):
            m.cyl(0.06, 0.075, 0.68, (s * (0.41 - k * 0.075), 0.51, 0.02 - (k % 2) * 0.03), 'pink' if k % 2 == 0 else mix('pink', 'plum', 0.18), 'fabric', seg=16, bevel=0.02)
    m.prism([(-0.63, 0), (0.63, 0), (0.55, 0.13), (0.3, 0.2), (0, 0.33), (-0.3, 0.2), (-0.55, 0.13)], 0.24, (0, 0.88, 0.03), 'red', bevel=0.035)
    m.box(1.16, 0.06, 0.27, (0, 0.89, 0.04), 'yellow', bevel=0.022)
    m.star(0.105, 0.05, (0, 1.04, 0.17))
    for k in range(6):
        m.sphere(0.045, (-0.35 + k * 0.14, 0.83, 0.1), 'yellow', 'fabric', seg=14)
    # A little stand to spell at
    m.box(0.16, 0.2, 0.1, (0, 0.28, 0.08), 'wood', bevel=0.025)
    m.box(0.22, 0.035, 0.15, (0, 0.39, 0.09), 'oak', bevel=0.012, rot=(0.3, 0, 0))


def machine(m):
    feet(m, 1.05)
    soft(m, 0.76, 0.66, 0.42, (-0.06, 0.45, -0.04), 'teal', r=0.13)
    m.box(0.8, 0.07, 0.46, (-0.06, 0.17, -0.04), mix('teal', 'navy', 0.25), bevel=0.028)
    m.box(0.54, 0.2, 0.05, (-0.06, 0.62, 0.17), 'silver', 'tin', bevel=0.03)
    m.box(0.46, 0.14, 0.03, (-0.06, 0.62, 0.195), 'glass', 'matte', bevel=0.02)
    dial(m, -0.26, 0.39, 0.175, 0.085, 2.3)
    dial(m, -0.05, 0.39, 0.175, 0.085, 0.8)
    for k, c in enumerate(('butter', 'yellow', 'orange')):
        m.sphere(0.032, (0.12 + k * 0.075, 0.42, 0.175), c, 'shiny', seg=14)
    m.box(0.24, 0.05, 0.12, (-0.06, 0.245, 0.2), 'ink', 'matte', bevel=0.02)
    # Hopper on top, with a block going in
    m.lathe([(0.1, 0.76), (0.13, 0.82), (0.27, 0.98), (0.29, 1.0), (0.27, 1.02), (0.23, 0.99), (0, 0.9)], (-0.12, 0, -0.04), 'yellow', seg=36)
    letter(m, -0.12, 1.04, -0.02, 0.2, 'blue', (0, 0, 0.25))
    # The big lever
    m.cyl(0.1, 0.1, 0.08, (0.37, 0.42, -0.02), 'slate', 'tin', seg=26, rot=(0, 0, math.pi / 2), bevel=0.02)
    tube(m, [(0.42, 0.42, -0.02), (0.5, 0.88, 0.02)], 0.032, 'silver', 'tin')
    m.sphere(0.095, (0.51, 0.95, 0.03), 'red', 'shiny', seg=24)


def factory(m):
    for s in (-1, 1):
        for z in (-0.16, 0.16):
            m.box(0.08, 0.26, 0.08, (s * 0.44, 0.13, z), 'oak', bevel=0.025)
    soft(m, 1.2, 0.2, 0.42, (0, 0.34, 0), 'slate', r=0.099)
    for k in range(5):
        x = -0.46 + k * 0.23
        m.cyl(0.055, 0.055, 0.03, (x, 0.34, 0.215), 'silver', 'tin', seg=20, rot=FLAT, bevel=0.01)
        m.sphere(0.02, (x, 0.34, 0.235), 'slate', seg=10)
    m.box(1.0, 0.025, 0.4, (0, 0.445, 0), 'teal', 'matte', bevel=0.01)
    for x, c in ((-0.36, 'cream'), (0.0, 'cream')):
        m.box(0.29, 0.2, 0.06, (x, 0.56, 0.08), c, 'card', bevel=0.022)
        m.box(0.17, 0.028, 0.02, (x, 0.565, 0.112), 'sand', 'matte', bevel=0.008)
    # A small crane with a round magnet, putting the last word in
    m.box(0.2, 0.62, 0.16, (0.46, 0.75, -0.14), 'yellow', bevel=0.05)
    m.box(0.62, 0.13, 0.15, (0.24, 1.06, -0.1), 'yellow', bevel=0.045)
    m.box(0.12, 0.12, 0.17, (0.46, 1.06, -0.1), 'orange', bevel=0.035)
    tube(m, [(0.02, 1.02, -0.06), (0.02, 0.97, 0.04), (0.3, 0.97, 0.04)][:2], 0.016, 'steel', 'tin', seg=8)
    m.cyl(0.085, 0.105, 0.07, (0.02, 0.92, 0.05), 'red', seg=26, bevel=0.02)
    m.box(0.29, 0.2, 0.06, (0.02, 0.785, 0.06), 'butter', 'card', bevel=0.022)
    m.box(0.17, 0.028, 0.02, (0.02, 0.79, 0.092), 'oak', 'matte', bevel=0.008)


def desk(m):
    for s in (-1, 1):
        soft(m, 0.24, 0.42, 0.42, (s * 0.41, 0.21, -0.02), 'wood', r=0.05)
        m.box(0.17, 0.12, 0.03, (s * 0.41, 0.3, 0.2), 'oak', bevel=0.015)
        m.sphere(0.022, (s * 0.41, 0.3, 0.225), 'yellow', seg=12)
    m.box(1.18, 0.09, 0.54, (0, 0.46, 0), 'oak', bevel=0.032)
    # The page, leaning so we can see it, with a word in a ring
    m.box(0.56, 0.62, 0.035, (-0.14, 0.81, -0.03), 'white', 'card', bevel=0.014, rot=(-0.2, 0, 0.04))
    for k in range(4):
        m.box((0.4, 0.3, 0.4, 0.24)[k], 0.03, 0.015, (-0.14 - (0.4 - (0.4, 0.3, 0.4, 0.24)[k]) / 2, 0.98 - k * 0.11, 0.028 - k * 0.0215 + 0.02), 'silver', 'matte', bevel=0.007, rot=(-0.2, 0, 0.04))
    # A lamp, a round magnifier and a pot of ink
    tube(m, curve((-0.5, 0.5, -0.1), (-0.62, 0.95, -0.1), (-0.38, 1.12, 0.0)), 0.024, 'pink')
    m.lathe([(0.04, 0.12), (0.075, 0.1), (0.15, 0), (0.13, 0), (0, 0.06)], (-0.33, 1.06, 0.04), 'pink', seg=32, rot=(0, 0, 0.45))
    m.sphere(0.055, (-0.31, 1.06, 0.05), 'butter', 'glow', seg=16)
    m.cyl(0.11, 0.12, 0.03, (-0.5, 0.52, -0.1), 'pink', seg=28, bevel=0.012)
    rim(m, 0.165, 0.028, (0.24, 0.77, 0.16), 'silver', 'tin')
    m.cyl(0.155, 0.155, 0.015, (0.24, 0.77, 0.155), 'glass', 'matte', seg=36, rot=FLAT)
    tube(m, [(0.355, 0.645, 0.16), (0.47, 0.525, 0.17)], 0.035, 'red')
    m.lathe([(0, 0.505), (0.08, 0.505), (0.1, 0.55), (0.09, 0.6), (0.045, 0.63), (0.05, 0.66), (0, 0.66)], (0.45, 0, -0.1), 'teal', seg=26)
    m.prism([(-0.012, 0), (0.012, 0), (0.05, 0.12), (0.045, 0.24), (0, 0.32), (-0.045, 0.22), (-0.045, 0.1)], 0.025, (0.45, 0.68, -0.1), 'lilac', rot=(0, 0, -0.3), bevel=0.01)


def marble(col):
    def build(m):
        m.sphere(0.3, (0, 0.3, 0), col, 'jelly', seg=36)
        m.sphere(0.075, (-0.1, 0.42, 0.25), 'white', 'matte', seg=14, scale=(1.2, 0.8, 0.3), rot=(-0.4, -0.35, 0.5))
    return build


def cork(m):
    m.lathe([(0, 0), (0.26, 0), (0.3, 0.16), (0.3, 0.2), (0.27, 0.24), (0, 0.25)], (0, 0, 0), 'oak', 'matte', seg=36)
    for k in range(9):
        a = k * 2.4
        m.sphere(0.018, (0.27 * math.cos(a) * 0.98, 0.05 + 0.02 * (k % 5), 0.28 * abs(math.sin(a))), 'wood', 'matte', seg=8)
    lying(m, 0.3, 0.035, (0, -0.03, 0), 'pink', 'fabric')


sr.group('ww_machines', light='portrait')
for name, fn in (('studio', studio), ('builder', builder), ('theatre', theatre), ('machine', machine), ('factory', factory), ('desk', desk)):
    b = sr.model(name, fn)
    sr.setup_sprite_scene(300, 1.36, 1.44, angle='front_high', origin=(0.5, 0.09))
    sr.render_still(b, 'open')
for k, c in (('consonant', 'blue'), ('vowel', 'red'), ('digraph', 'green'), ('trigraph', 'orange')):
    b = sr.model(f'marble_{k}', marble(c))
    sr.setup_sprite_scene(48, 0.66, 0.66, angle='front', origin=(0.5, 0.05), outline=False)
    sr.render_still(b, 'still')
b = sr.model('cork', cork)
sr.setup_sprite_scene(160, 0.76, 0.42, angle='front', origin=(0.5, 0.2))
sr.render_still(b, 'still')
sr.finish()

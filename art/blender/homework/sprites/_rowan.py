"""Q-01 Rowan the young map-maker: an explorer's hat with a red feather, short curls, a teal jacket with four
pockets, and a rolled map. The skeleton and movements are shared with Tilly (_tilly.py, turbo/_folk.py)."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib'), os.path.join(HERE, '..', '..', 'turbo')]
import toybrick as tb  # noqa: E402,F401
import _folk as folk  # noqa: E402
import _tilly as tl  # noqa: E402
from _bits import curve, tube  # noqa: E402
from mathutils import Vector  # noqa: E402

EYES, MOUTH, SQ = (0.18, 1.43, 0.455), (0, 1.18, 0.444), tl.SQ
TILT = -0.2                             # the hat sits back, so the face is clear
SHEET = (0, 0.98, 0.5)                  # the top of the open map
CLOTH = folk.mix('teal', 'ink', 0.82)          # pockets and cuffs, a little darker
SHUT, PART, OPEN = folk.SHUT, folk.PART, folk.OPEN


def build(m):
    skin = 'wood'
    rosy = folk.mix('peach', skin, 0.35)
    with m.bone('hips'):
        m.lathe(tl.BODY[:3] + [(0.38, 0.42)], (0, 0, 0), 'cream', 'fabric', seg=28, sharp=80, ends=(True, False), scale=(1, 1, SQ))
        m.torus(0.362, 0.03, (0, 0.42, 0), 'oak', 'fabric', seg=36, rseg=10, rot=(math.pi / 2, 0, 0))
    with m.bone('chest'):
        m.lathe([(0.385, 0.42)] + [(r + 0.02, y) for r, y in tl.BODY[3:]], (0, 0, 0), 'teal', 'fabric', seg=28, sharp=80, ends=(False, True), scale=(1, 1, SQ))
        # The jacket's edge down the middle, with buttons, and its four pockets
        tube(m, [(0, y, (tl.girth(y) + 0.022) * SQ) for y in (0.45, 0.55, 0.65, 0.75, 0.84)], 0.013, CLOTH, 'fabric', seg=8)
        for y in (0.52, 0.66):
            m.sphere(0.024, (0.045, y, (tl.girth(y) + 0.035) * SQ), 'butter', 'shiny', seg=14, scale=(1, 1, 0.6))
        for y, w in ((0.535, 0.15), (0.725, 0.115)):
            for s in (-1, 1):
                a, r = 0.62 * s, tl.girth(y) + 0.025
                at = (r * math.sin(a), y, r * math.cos(a) * SQ)
                m.box(w, w * 0.8, 0.05, at, CLOTH, 'fabric', bevel=0.02, rot=(0, a * 1.1, 0))
                m.box(w * 1.1, 0.045, 0.07, (at[0], y + w * 0.36, at[2]), 'teal', 'fabric', bevel=0.018, rot=(0, a * 1.1, 0))
        # Neckerchief
        m.torus(0.2, 0.062, (0, 0.94, 0.01), 'butter', 'fabric', seg=32, rseg=12, rot=(math.pi / 2 + 0.12, 0, 0))
        m.prism([(-0.16, 0.03), (0.16, 0.03), (0.02, -0.16), (-0.02, -0.16)], 0.045, (0, 0.905, 0.25), 'butter', 'fabric', bevel=0.018, rot=(-0.25, 0, 0))
        m.sphere(0.052, (0, 0.925, 0.27), 'butter', 'fabric', seg=16)
        with m.node('sheet', SHEET):
            sheet(m)
    folk.legs(m, skin, 'oak')
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'thigh_{n}'):
            m.lathe([(0.15, 0.17), (0.172, 0.165), (0.175, 0.3), (0.15, 0.36)], (0.18 * s, 0, 0), 'cream', 'fabric', seg=22, sharp=60)
        with m.bone(f'foot_{n}'):
            m.lathe([(0.125, 0.1), (0.15, 0.115), (0.152, 0.155), (0.13, 0.17)], (0.19 * s, 0, 0), 'oak', 'fabric', seg=22, sharp=60)
            m.cyl(0.13, 0.135, 0.045, (0.19 * s, 0.024, 0.07), 'wood', seg=26, bevel=0.012)
            for y in (0.13, 0.17):
                m.sphere(0.02, (0.19 * s, y, 0.17), 'cream', 'fabric', seg=10, scale=(2.4, 0.8, 0.8))
    folk.arms(m, 'teal', skin, cuff=CLOTH)
    with m.bone('hand_l'):
        # The rolled map, held along the arm
        with m.node('roll', tuple(Vector(folk.SHOULDER) + folk.OUT * (folk.L1 + folk.L2))):
            c = Vector(folk.SHOULDER) + folk.OUT * (folk.L1 + folk.L2) + Vector((0.01, 0, 0.13))
            m.cyl(0.072, 0.072, 0.56, tuple(c), 'cream', 'matte', seg=26, bevel=0.012, rot=(0, 0, math.pi / 2 - 0.15))
            way = Vector((math.cos(0.15), math.sin(-0.15), 0))
            for s in (-1, 1):
                e = c + way * 0.282 * s
                m.torus(0.04, 0.011, tuple(e), 'sand', 'matte', seg=20, rseg=8, rot=(0, math.pi / 2, 0))
            m.torus(0.076, 0.016, tuple(c), 'ink', 'fabric', seg=24, rseg=8, rot=(0, math.pi / 2, 0))
    with m.bone('head'):
        y = folk.HEAD
        m.sphere(0.5, (0, y, 0), skin, seg=36, scale=(1.0, 0.95, 0.94))
        for s in (-1, 1):
            m.sphere(0.1, (0.49 * s, y - 0.03, -0.01), skin, seg=18, scale=(0.6, 1, 0.8))
            m.sphere(0.088, (0.34 * s, y - 0.17, 0.315), rosy, 'matte', seg=16, scale=(1.15, 0.8, 0.4), rot=(0.25, 0.75 * s, 0))
        m.sphere(0.05, (0, y - 0.09, 0.475), folk.mix('peach', skin, 0.14), seg=16, scale=(1.1, 0.85, 0.8))
        # Short curls: behind, round the ears, and along the brow under the hat
        m.sphere(0.5, (0, y + 0.03, -0.09), 'ink', 'fabric', seg=32, scale=(1.03, 0.97, 0.94))
        for a, up, r in ((0.62, 0.62, 0.105), (0.32, 0.7, 0.11), (0.0, 0.73, 0.115), (-0.32, 0.7, 0.11), (-0.62, 0.62, 0.105), (0.92, 0.45, 0.1), (-0.92, 0.45, 0.1), (1.14, 0.2, 0.09), (-1.14, 0.2, 0.09), (1.75, -0.12, 0.12), (-1.75, -0.12, 0.12), (1.85, 0.2, 0.13), (-1.85, 0.2, 0.13)):
            m.sphere(r, tuple(tl.on_head(a, up, 0.46)), 'ink', 'fabric', seg=16, scale=(1, 0.95, 0.85))
        hat(m)
        # A pencil behind the right ear
        way = Vector((-0.1, 0.45, 0.85)).normalized()
        lean, at = folk._turn(Vector((0, 1, 0)).rotation_difference(way)), Vector((-0.565, y + 0.06, 0.1))
        for k, ln, r0, r1, col in ((0.0, 0.34, 0.028, 0.028, 'yellow'), (-0.2, 0.06, 0.028, 0.028, 'pink'), (0.205, 0.07, 0.01, 0.028, 'butter'), (0.25, 0.03, 0.002, 0.01, 'ink')):
            m.cyl(r0, r1, ln, tuple(at + way * k), col, seg=12, bevel=0, rot=lean)
    folk.eyes_on(m, EYES, r=0.12, fine=3, lift=0.27)
    x, y, z = MOUTH
    with m.bone('smile'):
        tube(m, [(0.17 * math.sin(a), y + 0.17 - 0.17 * math.cos(a), z + 0.006 - 0.3 * (0.17 * math.sin(a)) ** 2 / 0.17) for a in [-0.85 + 1.7 * k / 14 for k in range(15)]], 0.0165, 'ink', 'matte', seg=8)
    with m.bone('mouth'):
        grin = [(0.115 * math.cos(a), 0.022 * math.cos(a) ** 2 - (0.125 * math.sin(a) if a > 0 else 0)) for a in [math.pi * k / 16 for k in range(17)]]
        m.prism(grin[::-1], 0.03, (x, y + 0.02, z - 0.004), folk.mix('brick_dark', 'ink', 0.6), 'matte', bevel=0.008)
        m.sphere(0.058, (x, y - 0.066, z + 0.01), 'pink', 'matte', seg=16, scale=(1.05, 0.55, 0.22))
    m.spare('sheet')
    folk.bones(m, EYES, MOUTH, extra={'smile': (MOUTH, (0, MOUTH[1] + 0.1, MOUTH[2]), 'head')})
    movements(m)


def hat(m):
    """A round explorer's hat, tipped back."""
    y, z = 1.79, -0.05
    c, n = math.cos(TILT), math.sin(TILT)

    def at(x, up, out):
        return (x, y + up * c - out * n, z + up * n + out * c)
    rot = (TILT, 0, 0)
    m.lathe([(0, -0.03), (0.45, -0.03), (0.66, -0.055), (0.7, -0.04), (0.7, -0.015), (0.66, 0.0), (0.45, 0.03), (0, 0.03)], (0, y, z), 'oak', 'fabric', seg=48, sharp=80, rot=rot)
    m.lathe([(0.46, 0.0), (0.45, 0.14), (0.4, 0.27), (0.29, 0.36), (0.14, 0.395), (0, 0.4)], (0, y, z), 'oak', 'fabric', seg=44, sharp=80, rot=rot)
    m.lathe([(0.455, 0.02), (0.478, 0.03), (0.47, 0.115), (0.445, 0.125)], (0, y, z), 'wood', 'fabric', seg=44, sharp=60, rot=rot)
    # The red feather, tucked in the band
    m.prism([(-0.02, -0.04), (0.02, -0.04), (0.085, 0.1), (0.09, 0.26), (0.03, 0.42), (-0.05, 0.3), (-0.075, 0.12)], 0.04, at(0.4, 0.1, 0.25), 'red', 'fabric', bevel=0.016, segs=2, rot=(TILT, 0.3, -0.42))
    a = Vector(at(0.4, 0.06, 0.275))
    tube(m, [tuple(a), tuple(a + Vector((0.165, 0.37, -0.04)))], 0.01, 'cream', 'matte', seg=8)


def sheet(m):
    """The open map, hanging from its top roll: islands, a dotted way and a star to find."""
    x, y, z = SHEET
    w, h = 0.86, 0.6
    m.box(w, h, 0.025, (x, y - h / 2, z), 'cream', 'matte', bevel=0.01)
    m.box(w * 0.9, h * 0.82, 0.02, (x, y - h / 2, z + 0.008), 'sky', 'matte', bevel=0.008)
    for u, v, r, col in ((-0.25, -0.15, 0.095, 'green'), (0.02, -0.28, 0.08, 'sand'), (0.27, -0.42, 0.095, 'grass'), (-0.2, -0.44, 0.07, 'green')):
        m.sphere(r, (x + u, y + v, z + 0.018), col, 'matte', seg=22, scale=(1.15, 0.8, 0.12))
    for u, v in ((-0.14, -0.19), (-0.085, -0.225), (0.115, -0.33), (0.17, -0.365)):
        m.sphere(0.014, (x + u, y + v, z + 0.026), 'ink', 'matte', seg=10)
    m.star(0.07, 0.03, (x + 0.27, y - 0.41, z + 0.04), 'yellow', 'orange')
    for v, r in ((0, 0.045), (-h, 0.04)):
        m.cyl(r, r, w + 0.06, (x, y + v, z), 'cream', 'matte', seg=20, bevel=0.01, rot=(0, 0, math.pi / 2))
        for s in (-1, 1):
            m.sphere(r * 0.95, (x + (w / 2 + 0.045) * s, y + v, z), 'wood', seg=16)


REST = tl.REST
HOLD = ((0.44, 0.56, 0.24), (1, 0, -0.3))        # the left hand, with the rolled map


def movements(m):
    j, act, arm = folk.join, tl.act, folk.arm_keys
    same = lambda last: arm('l', {0: HOLD, last: HOLD})  # noqa: E731
    act(m, 'idle', True, j(
        same(90), arm('r', {0: REST, 90: REST}),
        {'hips': {'rot': {0: (0, 0, 0), 22: (0, 0, 0.035), 45: (0, 0, 0), 68: (0, 0, -0.035), 90: (0, 0, 0)},
                  'scale': {0: (1, 1, 1), 22: (1.012, 0.982, 1.012), 45: (1, 1, 1), 68: (1.012, 0.982, 1.012), 90: (1, 1, 1)}},
         'head': {'rot': {0: (0, 0, 0), 26: (0, -0.06, -0.05), 45: (0.02, 0, 0), 72: (0, 0.06, 0.05), 90: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 90: SHUT}}}, folk.blinks(40, last=90)))
    say = {0: (0.48, 0.74, 0.34), 10: (0.42, 0.88, 0.38), 20: (0.54, 0.8, 0.34), 30: (0.48, 0.74, 0.34)}
    act(m, 'talk', True, j(
        same(30), arm('r', say), folk.chatter(30),
        {'head': {'rot': {0: (0, 0, 0.02), 8: (0.05, 0, 0.05), 16: (-0.03, 0, 0), 24: (0.05, 0, -0.03), 30: (0, 0, 0.02)}},
         'chest': {'rot': {0: (0, 0, 0), 15: (0.03, 0, -0.02), 30: (0, 0, 0)}}}))
    # The arm with the map does the pointing: it is the one next to the words
    pt = ((0.88, 0.98, 0.24), (0.2, -1, -0.2))
    act(m, 'point', False, j(
        arm('l', {0: HOLD, 5: (0.5, 0.55, 0.22), 14: pt, 24: pt}), arm('r', {0: REST, 24: REST}),
        {'chest': {'rot': {0: (0, 0, 0), 5: (0, -0.08, 0.03), 14: (0, 0.16, -0.05), 24: (0, 0.14, -0.04)}},
         'head': {'rot': {0: (0, 0, 0), 14: (0, 0.14, -0.05), 24: (0, 0.12, -0.04)}},
         'mouth': {'scale': {0: SHUT, 12: OPEN, 24: 0.8}}}))
    act(m, 'cheer', False, folk.cheer(REST))
    act(m, 'wave', False, folk.wave(REST))
    # A hand to the chin, eyes up, and an idea. 1.6 s
    chin = ((0.13, 1.0, 0.47), (1, -0.6, 0))
    act(m, 'think', False, j(
        arm('r', {0: REST, 12: chin, 38: chin, 48: REST}), same(48),
        {'head': {'rot': {0: (0, 0, 0), 12: (0.06, 0, 0), 20: (-0.1, 0.12, 0.13), 36: (-0.1, 0.14, 0.13), 48: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 38: SHUT, 43: 0.9, 48: SHUT}}}, folk.blinks(24, last=48)))
    up = ((0.62, 0.82, 0.3), (0.6, -1, -0.3))
    act(m, 'oops', False, j(
        *(arm(n, {0: rest, 8: up, 16: up, 24: rest}) for n, rest in (('l', HOLD), ('r', REST))),
        {'head': {'rot': {0: (0, 0, 0), 8: (0.05, 0, 0.16), 16: (0.05, 0, 0.16), 24: (0, 0, 0)}},
         'chest': {'pos': {0: (0, 0, 0), 8: (0, 0.03, 0), 16: (0, 0.03, 0), 24: (0, 0, 0)}, 'rot': {0: (0, 0, 0), 24: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 8: 0.7, 16: 0.7, 24: SHUT}}}))
    # Both hands to the top of the map, and it drops open. Held, then rolled up again. 2.4 s
    top = ((0.4, 1.0, 0.44), (1, -0.4, 0))
    act(m, 'unroll_map', False, j(
        arm('l', {0: HOLD, 10: top, 62: top, 72: HOLD}), arm('r', {0: REST, 10: top, 62: top, 72: REST}),
        {'roll': {'scale': {0: 1, 9: 1, 11: 0.01, 61: 0.01, 63: 1, 72: 1}},
         'sheet': {'scale': {0: (0.01, 0.01, 0.01), 9: (0.01, 0.01, 0.01), 11: (1, 0.1, 1), 22: (1, 1.06, 1), 27: (1, 1, 1), 52: (1, 1, 1), 61: (1, 0.1, 1), 63: (0.01, 0.01, 0.01), 72: (0.01, 0.01, 0.01)}},
         'head': {'rot': {0: (0, 0, 0), 22: (0.16, 0, 0.04), 34: (0.18, 0.1, 0.04), 46: (0.18, -0.1, -0.04), 56: (-0.04, 0, 0), 72: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 20: SHUT, 28: OPEN, 50: PART, 72: SHUT}}}, folk.blinks(48, last=72)))

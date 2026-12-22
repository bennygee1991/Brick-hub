"""C03 Dot the hedgehog baker: a round, always smiling hedgehog with soft spikes, a floppy hat and a stripy apron."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
import _folk as folk  # noqa: E402

EYES, MOUTH = (0.19, 1.47, 0.46), (0, 1.165, 0.565)
SQ = 0.94                                      # the body is a little flatter from front to back
BODY = [(0.2, 0.22), (0.37, 0.25), (0.45, 0.36), (0.465, 0.48), (0.44, 0.62), (0.37, 0.78), (0.28, 0.9), (0.2, 0.96)]


def girth(y):
    for (r0, y0), (r1, y1) in zip(BODY, BODY[1:]):
        if y0 <= y <= y1:
            return r0 + (r1 - r0) * (y - y0) / (y1 - y0)
    return BODY[-1][0]


def spike(m, at, to, col, r=0.115, h=0.29):
    """A cone with a big round tip, pointing along `to`."""
    d = folk.Vector(to).normalized()
    m.lathe([(r, -0.05), (r * 0.92, h * 0.35), (r * 0.66, h * 0.78), (r * 0.36, h * 0.97), (0, h)] if m.hi else [(r, -0.05), (r * 0.7, h * 0.7), (0, h)], at, col, seg=6, sharp=80, ends=(False, True),
            rot=(math.atan2(d.z, d.y), 0, math.asin(max(-1, min(1, -d.x)))))


def apron(m):
    """Pink and cream stripes that follow her tummy."""
    n, span = 7, 1.9
    ys = (0.3, 0.42, 0.54, 0.66, 0.77) if m.hi else (0.3, 0.5, 0.66, 0.77)
    for i in range(n):
        v, f = [], []
        for y in ys:
            wide = span * (1 if y < 0.6 else 0.72)
            for a in (i, i + 0.5, i + 1):
                t = (a / n - 0.5) * wide
                r = girth(y) + 0.02
                v.append((r * math.sin(t), y, r * math.cos(t) * SQ))
        for k in range(len(ys) - 1):
            for q in range(2):
                a = k * 3 + q
                f.append([a, a + 1, a + 4, a + 3])
        m.strip(v, f, ('pink', 'cream')[i % 2], 'fabric')


def build(m):
    skin = 'peach'
    with m.bone('hips'):
        m.lathe(BODY[:4] + [(0.43, 0.58)], (0, 0, 0), skin, seg=20, sharp=80, ends=(True, False), scale=(1, 1, SQ))
    with m.bone('chest'):
        m.lathe(BODY[3:], (0, 0, 0), skin, seg=20, sharp=80, ends=(False, True), scale=(1, 1, SQ))
        apron(m)
        # Its band round her middle, the loop round her neck, and the pocket
        m.lathe([(girth(0.56), 0.535), (girth(0.56) + 0.03, 0.54), (girth(0.6) + 0.03, 0.59), (girth(0.6), 0.6)], (0, 0, 0), 'pink', 'fabric', seg=20, sharp=50, ends=(False, False), scale=(1, 1, SQ))
        m.torus(0.24, 0.03, (0, 0.9, 0.0), 'pink', 'fabric', seg=20, rseg=5, rot=(math.pi / 2 + 0.2, 0, 0))
        for s in (-1, 1):
            a, b = folk.Vector((0.2 * s, 0.755, 0.33)), folk.Vector((0.17 * s, 0.94, 0.17))
            m.cyl(0.028, 0.028, (b - a).length, tuple((a + b) / 2), 'pink', 'fabric', seg=6, bevel=0, rot=folk._turn(folk.Vector((0, 1, 0)).rotation_difference(b - a)))
        m.box(0.26, 0.17, 0.07, (-0.03, 0.42, 0.455), 'cream', 'fabric', bevel=0.03, grid=9)
        m.box(0.28, 0.035, 0.08, (-0.03, 0.505, 0.455), 'pink', 'fabric', bevel=0, grid=9)
        m.cyl(0.026, 0.026, 0.12, (0.03, 0.56, 0.47), 'orange', 'shiny', seg=8, rot=(0, 0, -0.2), bevel=0)
        # Spikes down her back
        rows = ((0.8, 3), (0.62, 4), (0.44, 3))
        for r, (y, n) in enumerate(rows):
            for i in range(n):
                t = math.pi + (i - (n - 1) / 2) * 0.58
                g = girth(y) - 0.03
                spike(m, (g * math.sin(t), y, g * math.cos(t) * SQ), (math.sin(t), -0.25, math.cos(t)), ('oak', 'wood')[(i + r) % 2], r=0.135, h=0.25)
    folk.legs(m, skin, skin)
    folk.arms(m, skin, skin, mat='toy')
    with m.bone('head'):
        y = folk.HEAD
        m.sphere(0.5, (0, y, 0), skin, seg=22, scale=(1.05, 0.95, 0.96))
        # A cap of oak behind her face, and three layers of spikes leaning back from it
        m.sphere(0.5, (0, y + 0.03, -0.09), 'oak', seg=16, scale=(1.08, 0.99, 0.94))
        layers = ((0.12, 8, 0.12), (-0.2, 7, 0.45), (-0.36, 5, 0.95))
        for r, (z, n, back) in enumerate(layers):
            for i in range(n):
                a = math.pi * (-0.03 + 1.06 * i / (n - 1))
                k = math.sqrt(max(0, 1 - ((z + 0.09) / 0.47) ** 2))
                if r == 0 and 3 <= i <= 4:
                    continue   # where the hat sits
                at = (0.51 * k * math.cos(a), y + 0.03 + 0.47 * k * math.sin(a), z)
                spike(m, at, (math.cos(a), math.sin(a), -back), ('oak', 'wood')[(i + r) % 2])
        for x, yy in ((0, y + 0.05), (0.17, y - 0.17), (-0.17, y - 0.17)):
            spike(m, (x, yy, -0.52), (x, 0.1, -1), 'wood')
        for s in (-1, 1):
            m.sphere(0.12, (0.4 * s, y + 0.33, 0.14), skin, seg=12, scale=(1, 1, 0.55), rot=(0, 0.3 * s, 0))
            m.sphere(0.07, (0.405 * s, y + 0.33, 0.19), folk.mix('pink', skin, 0.55), 'matte', seg=8, scale=(1, 1, 0.5), rot=(0, 0.3 * s, 0))
            m.sphere(0.09, (0.36 * s, y - 0.12, 0.36), folk.mix('pink', skin, 0.65), 'matte', seg=10, scale=(1.2, 0.85, 0.45), rot=(0, 0.75 * s, 0))
        m.sphere(0.21, (0, y - 0.16, 0.39), 'ivory', seg=16, scale=(1.2, 0.85, 0.86))
        m.sphere(0.085, (0, y - 0.05, 0.575), 'ink', 'shiny', seg=12, scale=(1.1, 0.9, 0.8))
        # The baker's hat, flopping to one side
        tip = (-0.08, 0, 0.1)
        m.lathe([(0.27, 0), (0.29, 0.02), (0.29, 0.13), (0.26, 0.15)], (0, 1.84, 0.02), 'white', 'fabric', seg=20, rot=tip, sharp=50, ends=(False, False))
        m.sphere(0.3, (-0.03, 2.07, 0.01), 'white', 'fabric', seg=14, scale=(1.12, 0.62, 1.08), rot=(0, 0, 0.12))
        m.sphere(0.2, (0.19, 2.06, 0.03), 'white', 'fabric', seg=12, scale=(1.1, 0.75, 1.05), rot=(0, 0, -0.5))
        m.sphere(0.17, (-0.13, 2.14, 0.08), 'white', 'fabric', seg=10, scale=(1.1, 0.75, 1))
        m.marker('hat', (0, 1.9, 0))
    folk.face(m, EYES, MOUTH, r=0.12)
    hand = tuple(folk.Vector(folk.SHOULDER) + folk.OUT * (folk.L1 + folk.L2))
    with m.bone('hand_r'):
        x, y, z = folk.side(-1, hand)
        m.marker('hand_r_prop', (x, y, z))
        with m.node('whisk', (x, y, z)):
            whisk(m, x, y, z)
    with m.bone('hand_l'):
        x, y, z = hand
        with m.node('bowl', (x, y, z)):
            # Beside the hand, towards the middle and the front: she holds it by the rim
            n, at = 14, (x - 0.16, y - 0.03, z + 0.13)
            m.lathe([(0.09, -0.06), (0.17, 0.0), (0.21, 0.09), (0.215, 0.15), (0.19, 0.15), (0.17, 0.1)], at, 'sky', 'shiny', seg=n, sharp=60, ends=(True, False))
            m.lathe([(0.18, 0.115), (0, 0.13)], at, 'butter', 'matte', seg=n, sharp=80)
    folk.bones(m, EYES, MOUTH)
    movements(m)


def whisk(m, x, y, z):
    """It leans out of the hand towards the bowl."""
    down = folk.Vector((0.2, -0.3, 0.16)).normalized()
    lean = folk.Vector((0, -1, 0)).rotation_difference(down)
    at = lambda k: tuple(folk.Vector((x, y, z)) + down * k)  # noqa: E731
    m.cyl(0.026, 0.03, 0.26, at(0.04), 'pink', 'shiny', seg=8, bevel=0, rot=folk._turn(lean))
    for i in range(2):
        m.torus(0.075, 0.011, at(0.24), 'silver', 'tin', seg=10, rseg=4, rot=folk._turn(lean @ folk.Quaternion((0, 1, 0), math.pi / 2 * i)))


REST = ((0.47, 0.42, 0.16), (1, 0, -0.3))
CLASP = ((0.12, 0.66, 0.5), (1, -0.35, -0.1))     # hands together in front of the apron
SHUT, PART = folk.SHUT, folk.PART


def away(last):
    """The whisk and bowl only come out for baking."""
    k = {'scale': {0: 0.001, last: 0.001}}
    return {'whisk': k, 'bowl': {'scale': dict(k['scale'])}}


def movements(m):
    j = folk.join
    # Hums to herself, swaying from foot to foot. 3 s
    hold = {0: CLASP, 90: CLASP}
    m.action('idle', 30, True, j(
        folk.arm_keys('l', hold), folk.arm_keys('r', hold), away(90),
        {'hips': {'rot': {0: (0, 0, 0), 22: (0, 0, 0.05), 45: (0, 0, 0), 68: (0, 0, -0.05), 90: (0, 0, 0)},
                  'scale': {0: (1, 1, 1), 11: (1.015, 0.98, 1.015), 22: (1, 1, 1), 34: (1.015, 0.98, 1.015), 45: (1, 1, 1), 56: (1.015, 0.98, 1.015), 68: (1, 1, 1), 79: (1.015, 0.98, 1.015), 90: (1, 1, 1)}},
         'head': {'rot': {0: (0, 0, 0), 26: (0, 0.06, 0.09), 45: (0.02, 0, 0), 72: (0, -0.06, -0.09), 90: (0, 0, 0)}},
         'mouth': {'scale': {0: 0.3, 22: 0.45, 45: 0.3, 68: 0.45, 90: 0.3}}},
        folk.blinks(30, 74, last=90)))
    talk = {0: CLASP, 12: (0.42, 0.86, 0.36), 24: (0.54, 0.8, 0.32), 36: (0.4, 0.9, 0.38), 48: (0.5, 0.8, 0.32), 60: CLASP}
    m.action('talk', 30, True, j(
        folk.arm_keys('l', talk), folk.arm_keys('r', talk), folk.chatter(60), away(60),
        {'chest': {'rot': {0: (0, 0, 0), 15: (0.05, 0, 0.03), 30: (0, 0, 0), 45: (0.05, 0, -0.03), 60: (0, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 8: (0.06, 0, 0.06), 18: (-0.03, 0, 0), 28: (0.06, 0, -0.06), 38: (-0.03, 0, 0), 48: (0.06, 0, 0.06), 60: (0, 0, 0)}}},
        folk.blinks(34, last=60)))
    m.action('wave', 30, False, j(folk.wave(REST), away(60)))
    m.action('cheer', 30, False, j(folk.cheer(REST), away(48)))
    # Holds the bowl to her tummy and whisks round and round. 2 s
    bowl = ((0.22, 0.6, 0.45), (1, -0.3, -0.2))
    stir = {}
    for i in range(17):
        a = math.tau * i / 8
        stir[round(i * 60 / 16)] = ((0.14 + 0.04 * math.cos(a), 0.95, 0.42 + 0.04 * math.sin(a)), (1, 0.2, -0.2))
    m.action('bake', 30, True, j(
        folk.arm_keys('l', {0: bowl, 60: bowl}, level=True), folk.arm_keys('r', stir, level=True),
        {'whisk': {'scale': {0: 1, 60: 1}}, 'bowl': {'scale': {0: 1, 60: 1}},
         'hips': {'rot': {0: (0, 0, 0), 15: (0, 0.04, 0.02), 30: (0, 0, 0), 45: (0, -0.04, -0.02), 60: (0, 0, 0)}},
         'chest': {'rot': {0: (0, 0, 0), 60: (0, 0, 0)}},
         'head': {'rot': {0: (0.12, 0, 0), 15: (0.14, 0.05, 0.05), 30: (0.1, 0, 0), 45: (0.14, -0.05, -0.05), 60: (0.12, 0, 0)}},
         'mouth': {'scale': {0: 0.35, 30: 0.55, 60: 0.35}}},
        folk.blinks(40, last=60)))


if __name__ == '__main__':
    tb.run(build, 'char_dot', budget=6000)

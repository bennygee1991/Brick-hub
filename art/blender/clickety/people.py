"""The people of Clickety Junction: Barnaby Brock, Mabel Mole and Gus Gearwhistle, on the shared skeleton from
Turbo Town (about 2 tall, looking along +z), and Toot the little robot. The game makes them passenger size."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "lib"))
sys.path.insert(0, os.path.join(HERE, "..", "turbo"))
import toybrick as tb  # noqa: E402
import _folk as folk  # noqa: E402

REST = ((0.44, 0.36, 0.06), (1, -0.2, -0.35))
SHUT, PART = folk.SHUT, folk.PART


def body(m, col, belly=None, wide=1.0, mat='fabric'):
    with m.bone('hips'):
        m.lathe([(0.2, 0.22), (0.38, 0.25), (0.46, 0.38), (0.455, 0.5)], (0, 0, 0), col, mat, seg=20, sharp=80, ends=(True, False), scale=(wide, 1, 0.95 * wide))
    with m.bone('chest'):
        m.lathe([(0.455, 0.44), (0.45, 0.56), (0.41, 0.72), (0.33, 0.86), (0.22, 0.97)], (0, 0, 0), col, mat, seg=20, sharp=80, ends=(False, True), scale=(wide, 1, 0.95 * wide))
        if belly:
            m.sphere(0.36, (0, 0.6, 0.2 * wide), belly, 'toy', seg=16, scale=(0.95, 1, 0.75))


def moves(m, extra=()):
    j = folk.join
    still = {0: REST, 90: REST}
    m.action('idle', 30, True, j(
        folk.arm_keys('l', still), folk.arm_keys('r', still),
        {'chest': {'rot': {0: (0, 0, 0), 45: (0.03, 0, 0), 90: (0, 0, 0)}},
         'hips': {'scale': {0: (1, 1, 1), 45: (1.012, 0.985, 1.012), 90: (1, 1, 1)}},
         'head': {'rot': {0: (0, 0, 0), 25: (0.02, 0.15, 0.02), 65: (0, -0.15, -0.02), 90: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 90: SHUT}}}, folk.blinks(20, 60, last=90)))
    say = {0: REST, 12: (0.52, 0.9, 0.32), 22: (0.6, 0.82, 0.28), 32: (0.5, 0.94, 0.34), 46: (0.58, 0.84, 0.3), 60: REST}
    m.action('talk', 30, True, j(
        folk.arm_keys('r', say), folk.arm_keys('l', {0: REST, 60: REST}), folk.chatter(60),
        {'chest': {'rot': {0: (0, 0, 0), 30: (0.04, 0.05, 0), 60: (0, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 8: (0.07, 0, 0.03), 18: (-0.03, 0.05, 0), 28: (0.07, 0.04, -0.03), 44: (-0.03, -0.04, 0), 60: (0, 0, 0)}}},
        folk.blinks(38, last=60)))
    m.action('wave', 30, False, folk.wave(REST))
    m.action('cheer', 30, False, folk.cheer(REST))
    up = ((0.5, 0.98, 0.5), (1, -0.2, -0.3))
    m.action('thumbs_up', 30, False, j(
        folk.arm_keys('r', {0: REST, 10: up, 14: ((0.5, 1.04, 0.52), (1, -0.2, -0.3)), 18: up, 40: up, 50: REST}), folk.arm_keys('l', {0: REST, 50: REST}),
        {'head': {'rot': {0: (0, 0, 0), 12: (0.1, 0, 0.08), 20: (0, 0, 0.08), 40: (0, 0, 0.08), 50: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 12: 0.9, 38: PART, 50: SHUT}}}, folk.blinks(24, last=50)))
    for name, fps, loop, keys in extra:
        m.action(name, fps, loop, keys)


def barnaby(m):
    fur, eyes, mouth = 'slate', (0.2, 1.47, 0.44), (0, 1.17, 0.57)
    body(m, 'navy', wide=1.1)
    with m.bone('chest'):
        # Waistcoat: a white shirt front, brass buttons
        m.sphere(0.3, (0, 0.8, 0.22), 'white', 'fabric', seg=14, scale=(0.62, 0.72, 0.6))
        for y, z in ((0.44, 0.465), (0.57, 0.462), (0.7, 0.425)):
            m.cyl(0.036, 0.036, 0.04, (0, y, z), 'yellow', 'tin', seg=10, rot=(math.pi / 2 - 0.15, 0, 0), bevel=0)
    folk.legs(m, 'navy', 'slate')
    folk.arms(m, 'navy', fur, cuff='white')
    with m.bone('tail'):
        m.sphere(0.13, (0, 0.42, -0.5), fur, seg=10, scale=(1, 1.1, 1.3))
    with m.bone('head'):
        y = folk.HEAD
        m.sphere(0.5, (0, y, 0), 'white', seg=24, scale=(1.05, 0.94, 0.96))
        # Two dark stripes, over the eyes and back over the head; the white one runs between
        for s in (-1, 1):
            m.sphere(0.36, (0.25 * s, y + 0.06, 0.03), 'navy', seg=18, scale=(0.66, 1.12, 1.29))
            m.sphere(0.12, (0.4 * s, y + 0.42, -0.06), 'navy', seg=12, scale=(1, 1, 0.6))
            m.sphere(0.07, (0.4 * s, y + 0.42, 0.0), 'white', seg=10, scale=(1, 1, 0.6))
            m.sphere(0.085, (0.36 * s, y - 0.17, 0.36), folk.mix('pink', 'white', 0.5), 'matte', seg=10, scale=(1.1, 0.75, 0.4), rot=(0, 0.75 * s, 0))
        m.sphere(0.25, (0, y - 0.17, 0.36), 'white', seg=16, scale=(1.05, 0.82, 0.95))
        m.sphere(0.095, (0, y - 0.05, 0.6), 'ink', 'shiny', seg=12, scale=(1.2, 0.82, 0.75))
        # The red conductor's cap
        tip = (-0.08, 0, 0)
        m.lathe([(0.41, 0), (0.43, 0.02), (0.43, 0.12)], (0, 1.77, -0.03), 'ink', 'matte', seg=20, rot=tip, ends=(False, False))
        m.lathe([(0.435, 0.11), (0.455, 0.2), (0.45, 0.3), (0.4, 0.34), (0, 0.35)], (0, 1.77, -0.03), 'red', 'fabric', seg=20, rot=tip, sharp=50, ends=(False, True))
        m.lathe([(0.27, -0.02), (0.33, 0), (0.27, 0.022), (0, 0.045)], (0, 1.79, 0.28), 'ink', 'shiny', seg=16, scale=(1.05, 1, 0.72), rot=(0.14, 0, 0), sharp=80)
        m.cyl(0.085, 0.085, 0.04, (0, 2.0, 0.41), 'yellow', 'tin', seg=14, rot=(math.pi / 2 - 0.08, 0, 0), bevel=0.012)
    folk.face(m, eyes, mouth, r=0.105)
    hand = folk.side(-1, tuple(folk.Vector(folk.SHOULDER) + folk.OUT * (folk.L1 + folk.L2)))
    with m.bone('hand_r'):
        with m.node('bell', hand):
            x, yy, z = hand
            m.cyl(0.035, 0.035, 0.16, (x, yy + 0.02, z + 0.1), 'wood', 'toy', seg=8, bevel=0)
            m.lathe([(0, 0), (0.06, -0.01), (0.09, -0.1), (0.14, -0.17), (0.12, -0.18), (0, -0.14)], (x, yy - 0.05, z + 0.1), 'yellow', 'tin', seg=14)
    folk.bones(m, eyes, mouth, tail=((0, 0.42, -0.4), (0, 0.42, -0.62)))
    ring = {0: REST}
    for i, f in enumerate(range(8, 44, 5)):
        ring[f] = ((0.56, 1.0, 0.36), (1, -0.3, -0.3)) if i % 2 else ((0.66, 0.9, 0.3), (1, -0.3, -0.3))
    ring[52] = REST
    moves(m, [('ring_bell', 30, False, folk.join(folk.arm_keys('r', ring), folk.arm_keys('l', {0: REST, 52: REST}), folk.chatter(50, 7) and {'mouth': {'scale': {0: SHUT, 10: 1, 40: 0.8, 52: SHUT}}}, folk.blinks(20, last=52)))])


def mabel(m):
    fur, eyes, mouth = 'navy', (0.17, 1.46, 0.45), (0, 1.13, 0.55)
    body(m, 'orange', wide=1.08)
    with m.bone('chest'):
        # Hi-vis waistcoat: two pale bands
        for a, r in ((0.46, 0.468), (0.68, 0.432)):
            m.lathe([(r - 0.01, a), (r + 0.012, a + 0.005), (r + 0.004, a + 0.075), (r - 0.02, a + 0.08)], (0, 0, 0), 'butter', 'matte', seg=20, sharp=50, ends=(False, False), scale=(1.08, 1, 1.03))
    folk.legs(m, fur, 'wood')
    folk.arms(m, fur, 'pink')
    with m.bone('tail'):
        m.lathe([(0.05, 0), (0.05, 0.1), (0, 0.16)], (0, 0.34, -0.44), 'pink', seg=8, rot=(-1.1, 0, 0))
    with m.bone('head'):
        y = folk.HEAD
        m.sphere(0.5, (0, y, 0), fur, seg=24, scale=(1.05, 0.95, 0.96))
        # A long soft snout with a pink nose at the end
        m.lathe([(0.27, 0), (0.24, 0.12), (0.17, 0.23), (0.1, 0.29), (0, 0.31)], (0, y - 0.13, 0.36), folk.mix('steel', fur, 0.45), seg=16, rot=(math.pi / 2, 0, 0), sharp=80)
        m.sphere(0.12, (0, y - 0.11, 0.68), 'pink', 'shiny', seg=14, scale=(1.1, 0.9, 0.8))
        for s in (-1, 1):
            m.sphere(0.085, (0.36 * s, y - 0.14, 0.34), 'pink', 'matte', seg=10, scale=(1.1, 0.75, 0.4), rot=(0, 0.75 * s, 0))
            # Little round glasses
            m.torus(0.15, 0.02, (0.18 * s, 1.46, 0.56), 'yellow', 'tin', seg=20, rseg=5, rot=(0, 0.24 * s, 0))
        m.cyl(0.016, 0.016, 0.1, (0, 1.48, 0.59), 'yellow', 'tin', seg=6, rot=(0, 0, math.pi / 2), bevel=0)
        # The yellow hard hat
        m.lathe([(0.475, 0), (0.48, 0.05), (0.45, 0.2), (0.34, 0.33), (0.16, 0.4), (0, 0.41)], (0, 1.68, -0.04), 'yellow', 'shiny', seg=22, rot=(-0.1, 0, 0), sharp=60, ends=(False, True))
        m.lathe([(0.45, 0.01), (0.56, -0.01), (0.57, 0.02), (0.47, 0.05)], (0, 1.68, 0.0), 'yellow', 'shiny', seg=22, rot=(-0.1, 0, 0), scale=(1, 1, 1.1), sharp=50, ends=(False, False))
        m.torus(0.35, 0.04, (0, 1.72, -0.03), 'yellow', 'shiny', seg=16, rseg=6, arc=math.pi, rot=(0, math.pi / 2, 0))
    folk.eyes_on(m, eyes, 0.095)
    x, yy, z = mouth
    with m.bone('head'):
        m.torus(0.08, 0.016, (x, yy + 0.09, z), 'ink', 'matte', seg=12, rseg=5, arc=2.2, rot=(0.1, 0, -math.pi / 2 - 1.1))
    with m.bone('mouth'):
        m.sphere(0.055, (x, yy - 0.01, z - 0.02), 'brick_dark', 'matte', seg=10, scale=(1, 0.95, 0.4))
    hand = tuple(folk.Vector(folk.SHOULDER) + folk.OUT * (folk.L1 + folk.L2))
    with m.bone('hand_l'):
        with m.node('clipboard', hand):
            x, yy, z = hand
            m.box(0.32, 0.42, 0.035, (x, yy + 0.1, z + 0.14), 'oak', 'toy', bevel=0.015, grid=3, rot=(-0.35, 0, 0))
            m.box(0.26, 0.33, 0.02, (x, yy + 0.09, z + 0.165), 'white', 'card', bevel=0, grid=3, rot=(-0.35, 0, 0))
            m.box(0.14, 0.05, 0.05, (x, yy + 0.29, z + 0.09), 'steel', 'tin', bevel=0.01, grid=3, rot=(-0.35, 0, 0))
    folk.bones(m, eyes, mouth, tail=((0, 0.36, -0.42), (0, 0.4, -0.6)))
    moves(m)


def gus(m):
    fur, eyes, mouth = 'cream', (0.19, 1.49, 0.44), (0, 1.13, 0.58)
    body(m, fur)
    with m.bone('hips'):
        m.lathe([(0.21, 0.215), (0.39, 0.245), (0.472, 0.38), (0.468, 0.5)], (0, 0, 0), 'blue', 'fabric', seg=20, sharp=80, ends=(True, False), scale=(1, 1, 0.95))
    with m.bone('chest'):
        # Dungarees: a bib, two straps and splodges of every paint in the shed
        m.lathe([(0.468, 0.43), (0.462, 0.56), (0.45, 0.6), (0.43, 0.6)], (0, 0, 0), 'blue', 'fabric', seg=20, sharp=60, ends=(False, False), scale=(1, 1, 0.95))
        m.box(0.44, 0.3, 0.07, (0, 0.7, 0.385), 'blue', 'fabric', bevel=0.03, grid=3, rot=(-0.32, 0, 0))
        for s in (-1, 1):
            m.box(0.085, 0.3, 0.04, (0.2 * s, 0.86, 0.29), 'blue', 'fabric', bevel=0.012, grid=3, rot=(-0.75, 0, 0.12 * s))
            m.cyl(0.04, 0.04, 0.03, (0.18 * s, 0.81, 0.375), 'yellow', 'tin', seg=10, rot=(math.pi / 2 - 0.4, 0, 0), bevel=0)
        for i, (x, y, c) in enumerate(((-0.1, 0.72, 'red'), (0.08, 0.64, 'yellow'), (0.22, 0.52, 'green'), (-0.26, 0.5, 'pink'), (0.0, 0.5, 'white'), (0.13, 0.78, 'pink'))):
            z = math.sqrt(max(0.01, 0.2 - x * x)) + 0.0 if y < 0.58 else 0.43 - (y - 0.6) * 0.32
            m.sphere(0.055 + 0.012 * (i % 3), (x, y, z), c, 'shiny', seg=9, scale=(1, 0.85, 0.3), rot=(-0.2, x * 1.5, 0))
    folk.legs(m, 'blue', 'wood')
    folk.arms(m, fur, 'wood', mat='toy')
    with m.bone('tail'):
        m.sphere(0.1, (0, 0.5, -0.47), fur, seg=10, scale=(0.9, 1.4, 1), rot=(0.5, 0, 0))
    with m.bone('head'):
        y = folk.HEAD
        m.sphere(0.48, (0, y, 0), fur, seg=24, scale=(1, 0.98, 0.96))
        m.sphere(0.26, (0, y - 0.19, 0.36), 'white', seg=16, scale=(1.05, 0.85, 0.95))
        m.sphere(0.08, (0, y - 0.09, 0.6), 'pink', 'shiny', seg=12, scale=(1.35, 0.75, 0.7))
        for s in (-1, 1):
            m.sphere(0.085, (0.35 * s, y - 0.12, 0.34), folk.mix('pink', fur, 0.55), 'matte', seg=10, scale=(1.1, 0.75, 0.4), rot=(0, 0.75 * s, 0))
            # Small rounded horns, curling back
            for k in range(m.d(4, 3)):
                a = k * 0.42
                m.sphere(0.095 - 0.014 * k, (0.2 * s + 0.012 * k * s, y + 0.43 + 0.1 * math.sin(a), 0.02 - 0.1 * (1 - math.cos(a)) - 0.05 * k), 'oak', 'toy', seg=10)
        # A tuft of beard and a tuft of hair
        m.cone(0.09, 0.26, (0, y - 0.46, 0.44), 'white', seg=10, rot=(math.pi - 0.25, 0, 0))
        for x in (-0.07, 0, 0.07):
            m.sphere(0.075, (x, y + 0.47, 0.17), 'white', seg=8, scale=(0.9, 1.35, 0.9), rot=(0.4, 0, -x * 4))
        # A dab of paint on one cheek
        m.sphere(0.05, (-0.24, y + 0.18, 0.4), 'blue', 'shiny', seg=8, scale=(1.2, 0.9, 0.35), rot=(-0.3, -0.5, 0))
    folk.face(m, eyes, mouth, r=0.11)
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'ear_{n}'):
            m.sphere(0.13, (0.55 * s, 1.5, -0.03), fur, seg=12, scale=(1.55, 0.62, 0.5), rot=(0, 0, -0.3 * s))
            m.sphere(0.08, (0.56 * s, 1.49, 0.02), 'pink', 'matte', seg=8, scale=(1.5, 0.5, 0.4), rot=(0, 0, -0.3 * s))
    hand = folk.side(-1, tuple(folk.Vector(folk.SHOULDER) + folk.OUT * (folk.L1 + folk.L2)))
    with m.bone('hand_r'):
        with m.node('spanner', hand):
            x, yy, z = hand
            m.box(0.07, 0.42, 0.045, (x, yy + 0.06, z + 0.13), 'silver', 'tin', bevel=0.015, grid=3)
            m.torus(0.075, 0.032, (x, yy + 0.33, z + 0.13), 'silver', 'tin', seg=12, rseg=6, arc=math.tau * 0.74, rot=(0, 0, math.pi * 0.76))
    folk.bones(m, eyes, mouth, ears=((0.42, 1.52, -0.03), (0.72, 1.44, -0.03)), tail=((0, 0.44, -0.4), (0, 0.6, -0.5)))
    # Scrubbing in circles, and holding out the spray
    scrub = {0: REST}
    for i in range(12):
        a = i * math.tau / 4
        scrub[6 + i * 4] = ((0.36 + 0.12 * math.cos(a), 0.92 + 0.12 * math.sin(a), 0.52), (1, -0.2, -0.3))
    scrub[60] = REST
    out = ((0.34, 0.98, 0.56), (1, -0.2, -0.3))
    moves(m, [
        ('scrub', 30, False, folk.join(folk.arm_keys('r', scrub), folk.arm_keys('l', {0: REST, 60: REST}), {'mouth': {'scale': {0: SHUT, 12: PART, 48: PART, 60: SHUT}}}, folk.blinks(24, last=60))),
        ('spray', 30, False, folk.join(folk.arm_keys('r', {0: REST, 10: out, 20: ((0.5, 1.02, 0.52), (1, -0.2, -0.3)), 30: ((0.2, 0.96, 0.58), (1, -0.2, -0.3)), 40: out, 50: REST}), folk.arm_keys('l', {0: REST, 50: REST}), {'mouth': {'scale': {0: SHUT, 12: 0.9, 38: 0.8, 50: SHUT}}}, folk.blinks(26, last=50))),
    ])


def toot(m):
    """Toot: a round orange robot with a visor, a blue cap and a lamp on a spring. 2 tall, like the others."""
    m.bones('body', {
        'hips': ((0, 0.24, 0), (0, 0.5, 0), None), 'eye_l': ((0.2, 1.2, 0.58), (0.2, 1.3, 0.58), 'hips'), 'eye_r': ((-0.2, 1.2, 0.58), (-0.2, 1.3, 0.58), 'hips'),
        'arm_l': ((0.6, 0.86, 0), (0.86, 0.6, 0), 'hips'), 'arm_r': ((-0.6, 0.86, 0), (-0.86, 0.6, 0), 'hips'),
        'aerial_1': ((0.3, 1.72, -0.05), (0.3, 1.84, -0.05), 'hips'), 'aerial_2': ((0.3, 1.84, -0.05), (0.3, 1.96, -0.05), 'aerial_1'), 'aerial_3': ((0.3, 1.96, -0.05), (0.3, 2.1, -0.05), 'aerial_2'),
        'foot_l': ((0.24, 0.2, 0), (0.24, 0.08, 0.1), 'hips'), 'foot_r': ((-0.24, 0.2, 0), (-0.24, 0.08, 0.1), 'hips'),
    })
    with m.bone('hips'):
        m.lathe([(0, 0.24), (0.38, 0.25), (0.58, 0.38), (0.65, 0.62), (0.655, 1.1), (0.6, 1.42), (0.46, 1.6), (0, 1.66)], (0, 0, 0), 'orange', 'toy', seg=26, sharp=80, scale=(1, 1, 0.86))
        # The dark visor, wrapped round the front
        m.sphere(0.5, (0, 1.17, 0.17), 'ink', 'shiny', seg=24, scale=(1.12, 0.62, 0.92))
        for y in (0.44, 0.6, 0.76):
            m.cyl(0.05, 0.05, 0.05, (0, y, 0.555 - abs(y - 0.68) * 0.06), 'cream', 'shiny', seg=12, rot=(math.pi / 2, 0, 0), bevel=0.012)
        # A blue cap with a peak
        m.lathe([(0.5, 0), (0.52, 0.03), (0.5, 0.14), (0.36, 0.26), (0, 0.3)], (0, 1.5, -0.02), 'blue', 'fabric', seg=22, rot=(-0.08, 0, 0), sharp=60, scale=(1, 1, 0.9), ends=(False, True))
        m.lathe([(0.3, -0.02), (0.37, 0), (0.3, 0.025), (0, 0.05)], (0, 1.52, 0.36), 'blue', 'toy', seg=18, scale=(1.15, 1, 0.8), rot=(0.12, 0, 0), sharp=80)
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'eye_{n}'):
            m.sphere(0.125, (0.2 * s, 1.2, 0.585), 'sky', 'shiny', seg=16, scale=(0.95, 1.15, 0.4), rot=(0, 0.25 * s, 0))
            m.sphere(0.04, (0.2 * s + 0.04, 1.26, 0.635), 'white', 'shiny', seg=8, scale=(1, 1, 0.5))
        with m.bone(f'arm_{n}'):
            m.sphere(0.13, (0.63 * s, 0.86, 0), 'slate', 'toy', seg=12)
            m.cyl(0.085, 0.085, 0.24, (0.735 * s, 0.735, 0), 'orange', 'toy', seg=12, rot=(0, 0, math.pi / 4 * s), bevel=0.02)
            m.sphere(0.13, (0.84 * s, 0.62, 0), 'cream', 'toy', seg=12)
        with m.bone(f'foot_{n}'):
            m.lathe([(0, 0), (0.2, 0), (0.21, 0.08), (0.14, 0.2), (0, 0.22)], (0.24 * s, 0, 0.05), 'slate', 'toy', seg=14, scale=(1, 1, 1.25), sharp=60)
    for i in (1, 2, 3):
        with m.bone(f'aerial_{i}'):
            y = 1.72 + 0.12 * (i - 1)
            m.torus(0.05, 0.016, (0.3, y + 0.03, -0.05), 'steel', 'tin', seg=12, rseg=5, rot=(math.pi / 2, 0, 0))
            m.torus(0.05, 0.016, (0.3, y + 0.09, -0.05), 'steel', 'tin', seg=12, rseg=5, rot=(math.pi / 2, 0, 0))
            m.cyl(0.018, 0.018, 0.13, (0.3, y + 0.06, -0.05), 'steel', 'tin', seg=6, bevel=0)
            if i == 3:
                m.sphere(0.1, (0.3, y + 0.19, -0.05), 'yellow', 'glow', seg=14)
    boing = lambda last, k: {f'aerial_{i}': {'rot': {0: (0, 0, 0), last // 4: (0, 0, k * i), last // 2: (0, 0, -k * i), last * 3 // 4: (0, 0, k * i * 0.6), last: (0, 0, 0)}} for i in (1, 2, 3)}  # noqa: E731
    wink = lambda f, last: {f'eye_{n}': {'scale': {0: (1, 1, 1), f: (1, 1, 1), f + 3: (1.05, 0.12, 1.05), f + 6: (1, 1, 1), last: (1, 1, 1)}} for n in 'lr'}  # noqa: E731
    J = folk.join
    m.action('idle', 30, True, J({'hips': {'pos': {0: (0, 0, 0), 30: (0, 0.03, 0), 60: (0, 0, 0)}, 'rot': {0: (0, 0, 0), 20: (0, 0.1, 0), 45: (0, -0.1, 0), 60: (0, 0, 0)}}}, boing(60, 0.05), wink(34, 60)))
    m.action('talk', 30, True, J({'hips': {'scale': {0: (1, 1, 1), 8: (1.03, 0.96, 1.03), 15: (0.98, 1.03, 0.98), 23: (1.03, 0.96, 1.03), 30: (1, 1, 1)}}, 'eye_l': {'scale': {0: (1, 1, 1), 8: (1.05, 0.8, 1.05), 15: (1, 1.1, 1), 30: (1, 1, 1)}}, 'eye_r': {'scale': {0: (1, 1, 1), 8: (1.05, 0.8, 1.05), 15: (1, 1.1, 1), 30: (1, 1, 1)}},
                                  'arm_r': {'rot': {0: (0, 0, 0), 15: (0, 0, -0.5), 30: (0, 0, 0)}}}, boing(30, 0.07)))
    m.action('point', 30, False, J({'arm_r': {'rot': {0: (0, 0, 0), 8: (-0.6, 0, -1.0), 36: (-0.6, 0, -1.0), 46: (0, 0, 0)}}, 'hips': {'rot': {0: (0, 0, 0), 8: (0, 0.2, 0.06), 36: (0, 0.2, 0.06), 46: (0, 0, 0)}}}, boing(46, 0.08)))
    m.action('cheer', 30, False, J({'hips': {'pos': {0: (0, 0, 0), 6: (0, -0.05, 0), 15: (0, 0.35, 0), 24: (0, 0, 0), 36: (0, 0, 0)}, 'rot': {0: (0, 0, 0), 6: (0, 0, 0), 12: (0, 2.1, 0), 18: (0, 4.2, 0), 24: (0, math.tau, 0), 36: (0, math.tau, 0)}},
                                    'arm_l': {'rot': {0: (0, 0, 0), 10: (0, 0, 2.0), 26: (0, 0, 2.0), 36: (0, 0, 0)}}, 'arm_r': {'rot': {0: (0, 0, 0), 10: (0, 0, -2.0), 26: (0, 0, -2.0), 36: (0, 0, 0)}}}, boing(36, 0.12)))
    m.action('wave', 30, False, J({'arm_r': {'rot': {0: (0, 0, 0), 8: (0, 0, -2.0), 15: (0, 0, -1.5), 22: (0, 0, -2.0), 29: (0, 0, -1.5), 36: (0, 0, -2.0), 46: (0, 0, 0)}}}, boing(46, 0.08), wink(20, 46)))
    m.action('oops', 30, False, J({'hips': {'scale': {0: (1, 1, 1), 5: (1.05, 0.92, 1.05), 12: (1.04, 0.94, 1.04), 18: (1, 1, 1)}, 'rot': {0: (0, 0, 0), 6: (0.1, 0, 0), 12: (0.1, 0, 0), 18: (0, 0, 0)}}}, boing(18, 0.15), wink(5, 18)))


tb.run_many({'barnaby_brock': barnaby, 'mabel_mole': mabel, 'gus_gearwhistle': gus, 'toot_robot': toot}, budget={'barnaby_brock': 7000, 'mabel_mole': 7000, 'gus_gearwhistle': 7000, 'toot_robot': 5000})

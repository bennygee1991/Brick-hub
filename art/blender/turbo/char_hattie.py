"""C02 Chief Hattie Hound: a kind, slightly flustered police chief with floppy ears, a peaked cap and a whistle."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
import _folk as folk  # noqa: E402

EYES, MOUTH = (0.19, 1.49, 0.45), (0, 1.17, 0.6)


def build(m):
    fur, ear = 'oak', 'wood'
    with m.bone('hips'):
        # Round navy tunic with a sky hem
        m.lathe([(0.2, 0.24), (0.36, 0.26), (0.43, 0.36), (0.428, 0.5)], (0, 0, 0), 'navy', 'fabric', seg=20, sharp=80, ends=(True, False), scale=(1, 1, 0.92))
        m.lathe([(0.4, 0.275), (0.425, 0.27), (0.45, 0.33), (0.435, 0.345)], (0, 0, 0), 'sky', 'fabric', seg=20, sharp=80, ends=(False, False), scale=(1, 1, 0.92))
    with m.bone('chest'):
        m.lathe([(0.435, 0.4), (0.435, 0.5), (0.41, 0.66), (0.35, 0.82), (0.27, 0.93), (0.2, 0.98)], (0, 0, 0), 'navy', 'fabric', seg=20, sharp=80, ends=(False, True), scale=(1, 1, 0.92))
        # Belt, buttons and a sky collar
        m.lathe([(0.435, 0.43), (0.455, 0.435), (0.455, 0.505), (0.43, 0.51)], (0, 0, 0), 'ink', 'matte', seg=20, sharp=50, ends=(False, False), scale=(1, 1, 0.92))
        m.box(0.13, 0.1, 0.04, (0, 0.47, 0.425), 'yellow', 'shiny', bevel=0.02, grid=9)
        for y, z in ((0.6, 0.395), (0.74, 0.36)):
            m.cyl(0.04, 0.04, 0.035, (0, y, z), 'white', 'shiny', seg=10, rot=(math.pi / 2 - 0.25, 0, 0), bevel=0)
        m.torus(0.235, 0.05, (0, 0.95, 0.01), 'sky', 'fabric', seg=18, rseg=5, rot=(math.pi / 2 + 0.12, 0, 0))
        # The whistle on its cord
        if m.hi:
            m.torus(0.2, 0.014, (0, 0.8, 0.31), 'white', 'matte', seg=18, rseg=4, rot=(-0.42, 0, 0))
        m.cyl(0.055, 0.055, 0.07, (0.1, 0.62, 0.44), 'silver', 'tin', seg=12, rot=(0, 0, math.pi / 2), bevel=0.012)
        m.box(0.045, 0.04, 0.09, (0.1, 0.65, 0.5), 'silver', 'tin', bevel=0.01, grid=9)
    folk.legs(m, 'navy', fur)
    folk.arms(m, 'navy', fur, cuff='sky')
    with m.bone('tail'):
        m.lathe([(0.055, 0), (0.07, 0.12), (0.06, 0.25), (0, 0.31)], (0, 0.4, -0.36), fur, seg=8, rot=(-0.85, 0, 0), sharp=80)
    with m.bone('head'):
        y = folk.HEAD
        m.sphere(0.5, (0, y, 0), fur, seg=24, scale=(1.05, 0.95, 0.96))
        # Muzzle: one soft cream shape, with two round cheeks at the front
        m.sphere(0.27, (0, y - 0.18, 0.36), 'cream', seg=18, scale=(1.18, 0.82, 0.92))
        for s in (-1, 1):
            m.sphere(0.155, (0.1 * s, y - 0.13, 0.5), 'cream', seg=12, scale=(1, 0.82, 0.85))
            m.sphere(0.085, (0.37 * s, y - 0.11, 0.33), folk.mix('pink', fur, 0.55), 'matte', seg=10, scale=(1.2, 0.8, 0.45), rot=(0, 0.75 * s, 0))
            # Worried little eyebrows
            m.sphere(0.06, (0.2 * s, y + 0.245, 0.435), ear, seg=10, scale=(1.35, 0.42, 0.5), rot=(0, 0.3 * s, -0.32 * s))
        m.sphere(0.1, (0, y - 0.04, 0.61), 'ink', 'shiny', seg=14, scale=(1.2, 0.82, 0.75))
    folk.face(m, EYES, MOUTH, r=0.12)
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'ear_{n}'):
            # Long, flat and heavy at the bottom
            m.lathe([(0, 0.09), (0.1, 0.05), (0.13, -0.1), (0.17, -0.34), (0.175, -0.46), (0.12, -0.58), (0, -0.61)], (0.47 * s, 1.63, -0.02), ear, seg=14, sharp=80, scale=(0.42, 1, 1), rot=(0, 0, 0.16 * s))
    with m.bone('head'):
        # Peaked cap: a band, a wide crown that leans, a brim and the star
        tip = (-0.06, 0, 0)
        m.lathe([(0.455, 0), (0.47, 0.02), (0.47, 0.13)], (0, 1.72, -0.03), 'ink', 'matte', seg=20, rot=tip, ends=(False, False))
        m.lathe([(0.475, 0.125), (0.545, 0.2), (0.555, 0.25), (0.51, 0.3), (0, 0.345)], (0, 1.72, -0.03), 'navy', 'fabric', seg=20, rot=tip, sharp=60, ends=(False, True))
        m.torus(0.555, 0.018, (0, 1.965, -0.045), 'sky', 'fabric', seg=20, rseg=4, rot=(math.pi / 2 - 0.06, 0, 0))
        m.lathe([(0.3, -0.02), (0.36, 0), (0.3, 0.022), (0, 0.045)], (0, 1.735, 0.32), 'ink', 'shiny', seg=18, scale=(1.05, 1, 0.72), rot=(0.14, 0, 0), sharp=80)
        m.star(0.125, 0.07, (0, 1.915, 0.485), 'yellow', 'orange', 'shiny', rot=(0.5, 0, 0), detail=m.d(2, 1))
        m.marker('hat', (0, 1.98, -0.02))
    with m.bone('hand_r'):
        m.marker('hand_r_prop', folk.side(-1, tuple(folk.Vector(folk.SHOULDER) + folk.OUT * (folk.L1 + folk.L2))))
    folk.bones(m, EYES, MOUTH, ears=((0.45, 1.66, -0.02), (0.55, 1.1, -0.02)), tail=((0, 0.4, -0.36), (0, 0.6, -0.6)))
    movements(m)


HIPS = ((0.47, 0.56, 0.12), (1, 0.1, -0.25))     # a hand on her hip, elbow out
SHUT, PART = folk.SHUT, folk.PART


def movements(m):
    j = folk.join
    still = {0: HIPS, 90: HIPS}
    lean = 0.05
    # Hands on hips, breathing, a look round, ears a moment behind the head. 3 s
    m.action('idle', 30, True, j(
        folk.arm_keys('l', still), folk.arm_keys('r', still),
        {'chest': {'rot': {0: (lean, 0, 0), 45: (lean + 0.025, 0, 0), 90: (lean, 0, 0)}},
         'hips': {'scale': {0: (1, 1, 1), 45: (1.012, 0.985, 1.012), 90: (1, 1, 1)}},
         'head': {'rot': {0: (0, 0, 0), 22: (0.02, 0.16, 0.03), 45: (0.02, 0.1, 0), 68: (0, -0.16, -0.03), 90: (0, 0, 0)}},
         'tail': {'rot': {0: (0, 0, 0), 12: (0, 0.35, 0), 24: (0, -0.35, 0), 36: (0, 0.3, 0), 48: (0, 0, 0), 90: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 90: SHUT}}},
        folk.ears({0: 0, 28: 0.09, 50: -0.02, 74: 0.09, 90: 0}), folk.blinks(20, 62, last=90)))
    # One hand explains, the head bobs. 2 s
    say = {0: HIPS, 12: (0.52, 0.92, 0.3), 22: (0.6, 0.84, 0.26), 32: (0.5, 0.96, 0.32), 44: (0.58, 0.86, 0.28), 60: HIPS}
    m.action('talk', 30, True, j(
        folk.arm_keys('r', say), folk.arm_keys('l', {0: HIPS, 60: HIPS}), folk.chatter(60),
        {'chest': {'rot': {0: (lean, 0, 0), 30: (lean + 0.04, 0.05, 0), 60: (lean, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 8: (0.07, 0, 0.03), 16: (-0.03, 0.05, 0), 26: (0.07, 0.05, -0.03), 36: (-0.03, 0, 0), 46: (0.06, -0.05, 0.03), 60: (0, 0, 0)}}},
        folk.ears({0: 0, 12: 0.1, 22: 0, 32: 0.1, 42: 0, 60: 0}), folk.blinks(38, last=60)))
    m.action('wave', 30, False, j(folk.wave(HIPS), folk.ears({0: 0, 18: 0.14, 30: 0.04, 42: 0.14, 60: 0})))
    m.action('cheer', 30, False, j(folk.cheer(HIPS), folk.ears({0: 0, 9: -0.05, 16: 0.1, 23: 1.0, 30: -0.03, 38: 0.45, 44: 0, 48: 0})))
    # A quick droop: hands to her cheeks, ears down. 0.9 s
    cheeks = (0.36, 1.08, 0.42)
    m.action('oops', 30, False, j(
        folk.arm_keys('l', {0: HIPS, 9: cheeks, 20: cheeks, 27: HIPS}), folk.arm_keys('r', {0: HIPS, 9: cheeks, 20: cheeks, 27: HIPS}),
        {'hips': {'scale': {0: (1, 1, 1), 5: (0.97, 1.04, 0.97), 12: (1.05, 0.92, 1.05), 27: (1, 1, 1)}},
         'chest': {'rot': {0: (lean, 0, 0), 12: (0.14, 0, 0), 20: (0.14, 0, 0), 27: (lean, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 4: (-0.08, 0, 0), 12: (0.16, 0, 0.1), 20: (0.16, 0, 0.1), 27: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 6: 0.8, 18: 0.7, 27: SHUT}}},
        folk.ears({0: 0, 6: 0.2, 14: -0.06, 27: 0}), folk.blinks(8, last=27)))
    # A smart salute, held for a moment. 1.6 s
    brow = ((0.52, 1.4, 0.36), (1, -0.1, -0.3))
    m.action('salute', 30, False, j(
        folk.arm_keys('r', {0: HIPS, 7: (0.5, 0.5, 0.2), 15: brow, 36: brow, 48: HIPS}), folk.arm_keys('l', {0: HIPS, 14: (0.44, 0.36, 0.02), 36: (0.44, 0.36, 0.02), 48: HIPS}),
        {'hips': {'scale': {0: (1, 1, 1), 7: (1.04, 0.94, 1.04), 15: (0.97, 1.04, 0.97), 22: (1, 1, 1), 48: (1, 1, 1)}},
         'chest': {'rot': {0: (lean, 0, 0), 15: (-0.05, 0, 0), 36: (-0.05, 0, 0), 48: (lean, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 7: (0.08, 0, 0), 15: (-0.05, 0, 0), 36: (-0.05, 0, 0), 48: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 16: PART, 34: PART, 48: SHUT}}},
        folk.ears({0: 0, 8: -0.03, 17: 0.28, 25: 0, 48: 0}), folk.blinks(26, last=48)))


if __name__ == '__main__':
    tb.run(build, 'char_hattie', budget=7000)

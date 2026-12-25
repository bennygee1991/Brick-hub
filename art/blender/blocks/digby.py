"""C1 Digby the Mole, foreman of the quarry: round, short-sighted and kind. A yellow hard hat with a lamp, small round
glasses, an orange waistcoat and big soft digging paws. A little taller than one block, and he looks along +z."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402

BODY = [(0.0, 0.08), (0.24, 0.09), (0.375, 0.18), (0.4, 0.3), (0.375, 0.44), (0.31, 0.57), (0.25, 0.66), (0.0, 0.7)]
DEEP = 0.82
EYE = (0.125, 0.8, 0.262)
SHOULDER = (0.3, 0.53, 0.05)
PAW = (0.43, 0.33, 0.14)


def girth(y0):
    for (r0, a), (r1, b) in zip(BODY, BODY[1:]):
        if a <= y0 <= b:
            return r0 + (r1 - r0) * (y0 - a) / (b - a)
    return 0


def shell(m, y0, y1, out, col, gap=0.0, mat='fabric'):
    """A band that follows his tummy: the waistcoat, and the stripe on it. `gap`: how far it stays open at the front."""
    n, rows = m.d(26, 14), m.d(5, 3) if y1 - y0 > 0.15 else 1
    a0, a1 = gap, math.tau - gap
    v, f = [], []
    for j in range(rows + 1):
        y = y0 + (y1 - y0) * j / rows
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n
            r = girth(y) + out
            v.append((r * math.sin(a), y, r * math.cos(a) * DEEP))
    w = n + 1
    for j in range(rows):
        for i in range(n):
            f.append([j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i])
    m.strip(v, f, col, mat)


def build(m):
    b = {
        'hips': ((0, 0.12, 0), (0, 0.24, 0), None),
        'chest': ((0, 0.3, 0), (0, 0.6, 0), 'hips'),
        'head': ((0, 0.64, 0), (0, 1.0, 0), 'chest'),
        'snout': ((0, 0.69, 0.2), (0, 0.79, 0.2), 'head'),
        'mouth': ((0, 0.615, 0.3), (0, 0.715, 0.3), 'head'),
        'hat': ((0, 0.9, 0), (0, 1.15, 0), 'head'),
    }
    for n, s in (('l', 1), ('r', -1)):
        b[f'arm_{n}'] = ((SHOULDER[0] * s, *SHOULDER[1:]), (PAW[0] * s, PAW[1] + 0.05, PAW[2] - 0.03), 'chest')
        b[f'paw_{n}'] = ((PAW[0] * s, PAW[1] + 0.05, PAW[2] - 0.03), (PAW[0] * s, PAW[1] - 0.06, PAW[2] + 0.03), f'arm_{n}')
        b[f'foot_{n}'] = ((0.17 * s, 0.1, 0), (0.17 * s, 0.1, 0.14), 'hips')
        b[f'eye_{n}'] = ((EYE[0] * s, EYE[1], EYE[2]), (EYE[0] * s, EYE[1] + 0.1, EYE[2]), 'head')
    m.bones('body', b)

    with m.node('body', (0, 0, 0)):
        with m.bone('hips'):
            m.lathe(BODY, (0, 0, 0), 'wood', 'matte', seg=22, sharp=80, scale=(1, 1, DEEP))
            shell(m, 0.2, 0.6, 0.016, 'orange', gap=0.34)
            shell(m, 0.31, 0.37, 0.024, 'white', gap=0.34)
            shell(m, 0.44, 0.49, 0.024, 'white', gap=0.34)
            m.sphere(0.2, (0, 0.35, 0.232), 'peach', 'matte', seg=16, scale=(0.9, 0.9, 0.62))
        for n, s in (('l', 1), ('r', -1)):
            with m.bone(f'foot_{n}'):
                m.sphere(0.14, (0.17 * s, 0.07, 0.1), 'peach', 'matte', seg=12, scale=(0.9, 0.5, 1.3))
            with m.bone(f'arm_{n}'):
                x0, y0, z0 = SHOULDER
                d = math.dist(SHOULDER, PAW)
                mid = [(a + c) / 2 for a, c in zip(SHOULDER, PAW)]
                m.sphere(0.115, (x0 * s, y0, z0), 'wood', 'matte', seg=10)
                m.sphere(0.1, (mid[0] * s, mid[1], mid[2]), 'wood', 'matte', seg=10, scale=(0.95, d * 7.6, 0.95), rot=(-0.4, 0, 0.53 * s))
            with m.bone(f'paw_{n}'):
                x, y, z = PAW
                m.sphere(0.125, (x * s, y - 0.02, z), 'peach', 'matte', seg=12, scale=(1.05, 0.95, 0.6))
                for i in range(m.d(4, 0)):       # four soft bumps, no claws
                    a = -0.75 + i * 0.5
                    m.sphere(0.045, (x * s + math.sin(a) * 0.12, y - 0.03 - math.cos(a) * 0.095, z + 0.012), 'peach', 'matte', seg=7, scale=(1, 1.1, 0.85))
        with m.bone('head'):
            m.sphere(0.292, (0, 0.8, 0), 'wood', 'matte', seg=20, scale=(1, 0.86, 0.93))
            for s in (-1, 1):
                m.sphere(0.06, (0.282 * s, 0.855, -0.01), 'peach', 'matte', seg=8, scale=(0.5, 1, 0.8))
                m.sphere(0.05, (0.2 * s, 0.69, 0.185), 'pink', 'matte', seg=8, scale=(1.1, 0.8, 0.45), rot=(0, 0.65 * s, 0))
                m.torus(0.106, 0.0145, (EYE[0] * s, EYE[1], EYE[2] + 0.078), 'ink', 'shiny', seg=m.d(20, 12), rseg=m.d(6, 4), rot=(0, 0.2 * s, 0))
            m.torus(0.034, 0.012, (0, 0.81, 0.348), 'ink', 'shiny', seg=8, rseg=5, arc=math.pi)
            # A pencil behind his ear
            m.cyl(0.018, 0.018, 0.2, (-0.31, 0.87, 0.06), 'yellow', seg=6, rot=(1.25, 0, 0), bevel=0)
            m.cone(0.018, 0.04, (-0.31, 0.907, 0.173), 'oak', seg=6, rot=(1.25, 0, 0))
            m.cyl(0.019, 0.019, 0.03, (-0.31, 0.834, -0.05), 'pink', seg=6, rot=(1.25, 0, 0), bevel=0)
        with m.bone('snout'):
            m.sphere(0.15, (0, 0.69, 0.255), 'peach', 'matte', seg=14, scale=(1.02, 0.72, 0.98))
            m.sphere(0.066, (0, 0.735, 0.4), 'pink', 'shiny', seg=12, scale=(1.15, 0.9, 0.8))
            m.torus(0.062, 0.011, (0, 0.712, 0.372), 'ink', 'matte', seg=10, rseg=5, arc=2.2, rot=(0.62, 0, -math.pi / 2 - 1.1))
        with m.bone('mouth'):
            m.sphere(0.052, (0, 0.617, 0.335), 'brick_dark', 'matte', seg=10, scale=(1, 0.8, 0.55))
        for n, s in (('l', 1), ('r', -1)):
            x, y, z = EYE[0] * s, EYE[1], EYE[2]
            turn = (0, 0.2 * s, 0)
            with m.bone(f'eye_{n}'):
                m.sphere(0.092, (x, y, z), 'white', 'shiny', seg=14, scale=(1, 1.05, 0.55), rot=turn)
                m.sphere(0.058, (x - 0.012 * s, y - 0.004, z + 0.034), 'ink', 'shiny', seg=12, scale=(1, 1.12, 0.5), rot=turn)
                m.sphere(0.02, (x + 0.012, y + 0.026, z + 0.06), 'white', 'shiny', seg=6, scale=(1, 1, 0.6))
                if m.hi:
                    m.sphere(0.01, (x - 0.02, y - 0.024, z + 0.061), 'white', 'shiny', seg=6, scale=(1, 1, 0.6))
        with m.bone('hat'):
            m.lathe([(0.315, 0), (0.318, 0.05), (0.29, 0.15), (0.21, 0.24), (0.1, 0.285), (0, 0.292)], (0, 0.93, -0.01), 'yellow', 'shiny', seg=22, sharp=80, ends=(False, True))
            m.lathe([(0.29, 0.0), (0.355, -0.005), (0.365, 0.015), (0.35, 0.035), (0.3, 0.035)], (0, 0.925, -0.01), 'yellow', 'shiny', seg=22, sharp=60)
            m.box(0.36, 0.035, 0.16, (0, 0.95, 0.35), 'yellow', 'shiny', bevel=0.016, rot=(-0.05, 0, 0))
            for x in (-0.12, 0, 0.12):           # ridges over the top
                m.torus(0.3 - abs(x) * 0.5, 0.022, (x, 0.93, -0.01), 'yellow', 'shiny', seg=m.d(12, 8), rseg=5, arc=math.pi, rot=(0, math.pi / 2, 0))
    with m.bone('hat'):
        with m.node('hat_lamp', (0, 1.045, 0.31)):
            m.cyl(0.075, 0.085, 0.07, (0, 1.045, 0.3), 'slate', seg=14, rot=(math.pi / 2, 0, 0), bevel=0.012)
            m.sphere(0.06, (0, 1.045, 0.335), 'butter', 'glow', seg=12, scale=(1, 1, 0.5))
    moves(m)


def blink(*at, last):
    k = {0: (1, 1, 1), last: (1, 1, 1)}
    for f in at:
        k.update({f: (1, 1, 1), f + 3: (1.05, 0.1, 1.05), f + 5: (1.05, 0.1, 1.05), f + 8: (1, 1, 1)})
    k = dict(sorted(k.items()))
    return {'eye_l': {'scale': k}, 'eye_r': {'scale': dict(k)}}


def both(frames):
    """Both arms alike: {frame: (forward and up, out to the side)}."""
    return {'arm_l': {'rot': {f: (-u, 0, o) for f, (u, o) in frames.items()}}, 'arm_r': {'rot': {f: (-u, 0, -o) for f, (u, o) in frames.items()}}}


Z, ONE = (0, 0, 0), (1, 1, 1)


def moves(m):
    def act(name, last, loop, *parts):
        keys = {}
        for p in parts:
            for bone, tracks in p.items():
                keys.setdefault(bone, {}).update(tracks)
        keys.setdefault('mouth', {}).setdefault('scale', {0: (1, 0.15, 1), last: (1, 0.15, 1)})
        m.action(name, 30, loop, keys)

    act('idle', 90, True, blink(42, last=90), both({0: (0, 0), 45: (0.08, 0.06), 90: (0, 0)}),
        {'chest': {'scale': {0: ONE, 45: (1.02, 1.03, 1.02), 90: ONE}}, 'head': {'rot': {0: Z, 30: (0, 0.1, 0.03), 62: (0, -0.08, -0.03), 90: Z}},
         'snout': {'rot': {0: Z, 66: Z, 69: (0, 0.09, 0), 72: (0, -0.09, 0), 75: (0, 0.06, 0), 78: Z, 90: Z}}})
    act('walk', 24, True, {'hips': {'rot': {0: (0, 0, 0.1), 12: (0, 0, -0.1), 24: (0, 0, 0.1)}, 'pos': {0: Z, 6: (0, 0.035, 0), 12: Z, 18: (0, 0.035, 0), 24: Z}},
        'foot_l': {'rot': {0: (0.4, 0, 0), 12: (-0.4, 0, 0), 24: (0.4, 0, 0)}}, 'foot_r': {'rot': {0: (-0.4, 0, 0), 12: (0.4, 0, 0), 24: (-0.4, 0, 0)}},
        'arm_l': {'rot': {0: (-0.35, 0, 0.1), 12: (0.35, 0, 0.1), 24: (-0.35, 0, 0.1)}}, 'arm_r': {'rot': {0: (0.35, 0, -0.1), 12: (-0.35, 0, -0.1), 24: (0.35, 0, -0.1)}}})
    act('talk', 36, True, blink(20, last=36), {
        'mouth': {'scale': {f: (1, s, 1) for f, s in zip(range(0, 37, 4), (0.15, 1.1, 0.5, 1.2, 0.3, 1.0, 0.6, 1.2, 0.4, 0.15))}},
        'snout': {'rot': {0: Z, 8: (-0.07, 0, 0), 16: (0.03, 0, 0), 26: (-0.07, 0, 0), 36: Z}}, 'head': {'rot': {0: Z, 12: (0.05, 0.08, 0.04), 24: (-0.03, -0.06, -0.03), 36: Z}},
        'arm_r': {'rot': {0: Z, 10: (-0.9, 0, -0.5), 18: (-0.7, 0, -0.35), 26: (-0.95, 0, -0.55), 36: Z}}, 'arm_l': {'rot': {0: Z, 14: (-0.35, 0, 0.3), 36: Z}}})
    act('cheer', 45, False, blink(last=45), both({0: (0, 0), 7: (-0.3, 0.2), 15: (2.6, 0.5), 22: (2.4, 0.75), 30: (2.6, 0.45), 45: (0, 0)}), {
        'hips': {'pos': {0: Z, 7: Z, 16: (0, 0.24, 0), 24: Z, 45: Z}, 'scale': {0: ONE, 7: (1.08, 0.84, 1.08), 13: (0.94, 1.1, 0.94), 20: ONE, 26: (1.09, 0.86, 1.09), 33: ONE, 45: ONE}},
        'head': {'rot': {0: Z, 7: (0.12, 0, 0), 16: (-0.15, 0, 0), 30: (0, 0, 0.08), 45: Z}}, 'hat': {'pos': {0: Z, 14: Z, 20: (0, 0.09, 0), 26: Z, 45: Z}},
        'mouth': {'scale': {0: (1, 0.15, 1), 12: (1.2, 1.4, 1.2), 36: (1.2, 1.3, 1.2), 45: (1, 0.15, 1)}}})
    act('dig', 30, True, {
        'arm_l': {'rot': {0: (-1.5, 0, 0.2), 8: (-0.8, 0, 0.7), 15: (0.2, 0, 0.4), 23: (-0.7, 0, -0.1), 30: (-1.5, 0, 0.2)}},
        'arm_r': {'rot': {0: (0.2, 0, -0.4), 8: (-0.7, 0, 0.1), 15: (-1.5, 0, -0.2), 23: (-0.8, 0, -0.7), 30: (0.2, 0, -0.4)}},
        'hips': {'rot': {0: (0.12, 0, 0.05), 15: (0.12, 0, -0.05), 30: (0.12, 0, 0.05)}}, 'head': {'rot': {0: (0.1, 0.06, 0), 15: (0.1, -0.06, 0), 30: (0.1, 0.06, 0)}}})
    act('point', 30, False, blink(18, last=30), {'arm_r': {'rot': {0: Z, 9: (-0.2, 0, -1.7), 13: (-0.2, 0, -1.45), 30: (-0.2, 0, -1.5)}},
        'head': {'rot': {0: Z, 10: (0, -0.45, -0.05), 30: (0, -0.4, -0.05)}}, 'chest': {'rot': {0: Z, 10: (0, 0, -0.06), 30: (0, 0, -0.05)}},
        'mouth': {'scale': {0: (1, 0.15, 1), 10: (1.1, 1.2, 1.1), 30: (1, 0.6, 1)}}})
    act('peek', 36, False, blink(24, last=36), both({0: (0.6, 0.2), 12: (0.9, 0.4), 36: (0, 0)}), {
        'hips': {'pos': {0: (0, -0.9, 0), 11: (0, 0.06, 0), 15: Z, 36: Z}, 'rot': {0: Z, 6: (0, 0, 0.1), 12: (0, 0, -0.07), 18: Z, 36: Z}},
        'head': {'rot': {0: Z, 16: (0, 0.4, 0), 21: (0, 0.4, 0), 28: (0, -0.35, 0), 36: Z}}})
    act('salute', 30, False, blink(last=30), {'arm_r': {'rot': {0: Z, 8: (-2.35, 0, -0.55), 20: (-2.35, 0, -0.55), 30: Z}}, 'paw_r': {'rot': {0: Z, 8: (0, 0, 0.7), 20: (0, 0, 0.7), 30: Z}},
        'chest': {'scale': {0: ONE, 8: (0.98, 1.05, 0.98), 20: (0.98, 1.05, 0.98), 30: ONE}}, 'head': {'rot': {0: Z, 8: (-0.08, 0, 0), 20: (-0.08, 0, 0), 30: Z}}})
    act('hold_hat', 24, False, both({0: (0, 0), 6: (2.5, 0.1), 18: (2.5, 0.1), 24: (0, 0)}), {
        'eye_l': {'scale': {0: ONE, 5: (1.05, 0.1, 1.05), 19: (1.05, 0.1, 1.05), 24: ONE}}, 'eye_r': {'scale': {0: ONE, 5: (1.05, 0.1, 1.05), 19: (1.05, 0.1, 1.05), 24: ONE}},
        'hips': {'scale': {0: ONE, 6: (1.08, 0.84, 1.08), 18: (1.07, 0.86, 1.07), 24: ONE}}, 'head': {'rot': {0: Z, 6: (0.2, 0, 0), 18: (0.2, 0, 0), 24: Z}}})
    act('yawn', 60, False, {'mouth': {'scale': {0: (1, 0.15, 1), 18: (1.2, 1.9, 1.2), 38: (1.2, 1.9, 1.2), 50: (1, 0.15, 1), 60: (1, 0.15, 1)}},
        'eye_l': {'scale': {0: ONE, 16: (1.05, 0.15, 1.05), 44: (1.05, 0.15, 1.05), 52: ONE, 60: ONE}}, 'eye_r': {'scale': {0: ONE, 16: (1.05, 0.15, 1.05), 44: (1.05, 0.15, 1.05), 52: ONE, 60: ONE}},
        'arm_r': {'rot': {0: Z, 16: (-1.9, 0, 0.35), 40: (-1.9, 0, 0.35), 54: Z, 60: Z}}, 'head': {'rot': {0: Z, 20: (-0.16, 0, 0), 38: (-0.16, 0, 0), 52: Z, 60: Z}},
        'chest': {'scale': {0: ONE, 22: (1.03, 1.05, 1.03), 50: ONE, 60: ONE}}})


tb.run(build, 'digby', budget=6000)

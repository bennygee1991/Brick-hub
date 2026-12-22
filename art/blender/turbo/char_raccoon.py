"""C04 The Sticky Paws: Nibbles, Crumb and Sprinkles. Not baddies, just very, very fond of doughnuts.

One raccoon in one file, so the children download it once. WHO says what makes each of them: how the cap is
turned, whether the glasses are on, and how the whole figure is stretched. The game does the same.
Kept out of the pictures: overalls (pit crew) and box (of doughnuts, in the right hand)."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
import _folk as folk  # noqa: E402

WHO = {
    'nibbles': {'cap': 0.0, 'glasses': False, 'stretch': (1.08, 0.97, 1.08)},          # round, cap forwards
    'crumb': {'cap': math.pi, 'glasses': False, 'stretch': (0.93, 1.08, 0.93)},        # tall and thin, cap backwards
    'sprinkles': {'cap': -1.05, 'glasses': True, 'stretch': (1.0, 1.0, 1.0)},          # cap to the side, round glasses
}
EYES, MOUTH = (0.19, 1.46, 0.465), (0, 1.17, 0.545)
SQ = 0.93
BODY = [(0.2, 0.22), (0.36, 0.25), (0.425, 0.36), (0.43, 0.48), (0.4, 0.62), (0.34, 0.78), (0.26, 0.9), (0.2, 0.96)]
TAIL = [((0, 0.38, -0.3), 0.07), ((0, 0.4, -0.43), 0.12), ((0, 0.46, -0.56), 0.16), ((0, 0.57, -0.67), 0.185), ((0, 0.7, -0.74), 0.195),
        ((0, 0.84, -0.77), 0.19), ((0, 0.97, -0.76), 0.165), ((0, 1.08, -0.72), 0.12), ((0, 1.15, -0.67), 0.05)]
V = folk.Vector


def tail(m):
    """A big bushy tail with four navy rings. Its three bones bend it softly."""
    n = m.d(9, 6)
    rings = []
    for i, (p, r) in enumerate(TAIL):
        a, b = V(TAIL[max(0, i - 1)][0]), V(TAIL[min(len(TAIL) - 1, i + 1)][0])
        along = (b - a).normalized()
        up = V((1, 0, 0)).cross(along)
        rings.append([tuple(V(p) + V((1, 0, 0)) * r * math.cos(math.tau * j / n) + up * r * math.sin(math.tau * j / n)) for j in range(n)])
    for col, odd in (('steel', 0), ('navy', 1)):
        v, f = [], []
        for i in range(len(rings) - 1):
            if i % 2 != odd:
                continue
            k = len(v)
            v += rings[i] + rings[i + 1]
            f += [[k + j, k + n + j, k + n + (j + 1) % n, k + (j + 1) % n][::-1] for j in range(n)]
        m.strip(v, f, col)
    m.strip(rings[-1] + [(0, 1.18, -0.64)], [[j, (j + 1) % n, n] for j in range(n)], 'navy')


def girth(y0):
    for (r0, a), (r1, b) in zip(BODY, BODY[1:]):
        if a <= y0 <= b:
            return r0 + (r1 - r0) * (y0 - a) / (b - a)
    return BODY[-1][0]


def tummy(m):
    """A smooth cream oval that follows his front."""
    n = m.d(20, 12)
    v = [(0, 0.55, (girth(0.55) + 0.036) * SQ)]
    for k, out in ((0.5, 0.034), (1.0, 0.02)):
        for i in range(n):
            a = math.tau * i / n
            t, y = 0.72 * k * math.cos(a), 0.55 + 0.27 * k * math.sin(a)
            r = girth(y) + out
            v.append((r * math.sin(t), y, r * math.cos(t) * SQ))
    f = [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)] + [[1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n] for i in range(n)]
    m.strip(v, f, 'cream')


def cap(m, at):
    """A baseball cap, its peak to the front."""
    x, y, z = at
    m.lathe([(0.44, -0.02), (0.445, 0.07), (0.38, 0.2), (0.25, 0.285), (0, 0.32)], at, 'purple', 'fabric', seg=20, sharp=80, ends=(False, True))
    m.sphere(0.04, (x, y + 0.325, z), 'lilac', 'fabric', seg=8, scale=(1, 0.7, 1))
    # The peak: a rounded tongue that curves down a little
    n, v = 8, []
    for h in (0.02, -0.02):
        v += [(x + 0.35 * math.cos(math.pi * i / n), y + h - 0.07 * math.cos(math.pi * i / n) ** 2, z + 0.27 + 0.36 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    k = n + 1
    f = [list(range(k)), list(range(k, 2 * k))[::-1]] + [[i, i + 1, i + 1 + k, i + k] for i in range(n)] + [[n, 0, k, n + k]]
    m.solid(v, f, col='purple', mat='fabric', smooth_angle=30)
    m.lathe([(0.446, -0.02), (0.456, -0.01), (0.456, 0.035), (0.444, 0.045)], at, 'plum', 'fabric', seg=20, ends=(False, False))


def build(m):
    fur, dark = 'steel', 'navy'
    with m.bone('hips'):
        m.lathe(BODY[:4] + [(0.4, 0.58)], (0, 0, 0), fur, seg=16, sharp=80, ends=(True, False), scale=(1, 1, SQ))
    with m.bone('chest'):
        m.lathe(BODY[3:], (0, 0, 0), fur, seg=16, sharp=80, ends=(False, True), scale=(1, 1, SQ))
        tummy(m)
    folk.legs(m, fur, dark)
    folk.arms(m, fur, dark, mat='toy')
    tail(m)
    y = folk.HEAD
    with m.bone('head'):
        m.sphere(0.5, (0, y, 0), fur, seg=20, scale=(1.05, 0.93, 0.95))
        for s in (-1, 1):
            m.sphere(0.17, (0.38 * s, y + 0.36, -0.04), fur, seg=12, scale=(1, 1.05, 0.55), rot=(0, 0, -0.35 * s))
            m.sphere(0.1, (0.385 * s, y + 0.365, 0.04), 'peach', seg=8, scale=(1, 1.05, 0.5), rot=(0, 0, -0.35 * s))
            # Pale brows, then the mask: it droops at the outside, so the eyes look big and kind
            m.sphere(0.22, (0.215 * s, y + 0.1, 0.33), 'cream', seg=12, scale=(1.12, 0.92, 0.55), rot=(0, 0.42 * s, -0.4 * s))
            m.sphere(0.215, (0.235 * s, y + 0.02, 0.355), dark, seg=12, scale=(1.22, 0.86, 0.55), rot=(0, 0.42 * s, -0.45 * s))
            m.sphere(0.075, (0.37 * s, y - 0.18, 0.34), folk.mix('pink', fur, 0.6), 'matte', seg=8, scale=(1.2, 0.8, 0.45), rot=(0, 0.75 * s, 0))
        m.sphere(0.215, (0, y - 0.17, 0.37), 'cream', seg=14, scale=(1.2, 0.8, 0.88))
        m.sphere(0.08, (0, y - 0.05, 0.56), 'ink', 'shiny', seg=12, scale=(1.15, 0.85, 0.8))
        m.marker('hat', (0, y + 0.45, 0))
        with m.node('glasses', (0, EYES[1], 0.55)):
            for s in (-1, 1):
                m.torus(0.165, 0.026, (EYES[0] * s * 1.03, EYES[1], 0.555), 'lilac', 'shiny', seg=14, rseg=4, rot=(0, 0.24 * s, 0))
                a, b = V((0.35 * s, EYES[1] + 0.03, 0.5)), V((0.53 * s, EYES[1] + 0.05, 0.06))
                m.cyl(0.018, 0.018, (b - a).length, tuple((a + b) / 2), 'lilac', 'shiny', seg=5, bevel=0, rot=folk._turn(V((0, 1, 0)).rotation_difference(b - a)))
                for i, c in enumerate(('yellow', 'red', 'mint', 'white', 'pink') if m.hi else ()):
                    a = math.tau * i / 5 + 0.5
                    m.sphere(0.02, (EYES[0] * s * 1.03 + 0.165 * math.cos(a) * 0.97, EYES[1] + 0.165 * math.sin(a), 0.583 - 0.04 * s * math.cos(a)), c, 'shiny', seg=5)
            m.cyl(0.02, 0.02, 0.09, (0, EYES[1] + 0.04, 0.595), 'lilac', 'shiny', seg=6, bevel=0, rot=(0, 0, math.pi / 2))
    folk.face(m, EYES, MOUTH, r=0.12)
    top = (0, 1.745, -0.02)
    with m.bone('cap'):
        with m.node('hat_cap', top):
            cap(m, top)
    hand = folk.side(-1, tuple(V(folk.SHOULDER) + folk.OUT * (folk.L1 + folk.L2)))
    with m.bone('hand_r'):
        m.marker('hand_r_prop', hand)
        with m.node('box', hand):
            x, h, z = hand[0] + 0.14, hand[1] + 0.02, hand[2] + 0.2
            m.box(0.42, 0.17, 0.42, (x, h, z), 'cream', 'card', bevel=0.02, grid=9)
            m.box(0.44, 0.045, 0.44, (x, h + 0.095, z), 'cream', 'card', bevel=0.015, grid=9)
            m.box(0.43, 0.05, 0.43, (x, h - 0.02, z), 'pink', bevel=0, grid=9)
    with m.bone('chest'):
        with m.node('overalls', (0, 0.42, 0)):
            wide = lambda y0: girth(y0) + 0.05  # noqa: E731
            m.lathe([(0.2, 0.2), (0.38, 0.225)] + [(wide(q), q) for q in (0.36, 0.48, 0.6)] + [(wide(0.62) - 0.03, 0.62)], (0, 0, 0), 'red', 'fabric', seg=18, sharp=70, ends=(True, False), scale=(1, 1, SQ))
            # The bib, its white patch, and two straps with yellow buttons
            m.box(0.34, 0.24, 0.05, (0, 0.69, 0.415), 'red', 'fabric', bevel=0.02, grid=9, rot=(-0.3, 0, 0))
            m.box(0.19, 0.12, 0.02, (0, 0.7, 0.445), 'white', 'fabric', bevel=0, grid=9, rot=(-0.3, 0, 0))
            for s in (-1, 1):
                pts = [V((0.15 * s, 0.77, 0.39)), V((0.2 * s, 0.92, 0.19)), V((0.19 * s, 0.94, -0.1)), V((0.12 * s, 0.62, -0.39))]
                for a, b in zip(pts, pts[1:]):
                    m.box(0.07, (b - a).length + 0.03, 0.03, tuple((a + b) / 2), 'red', 'fabric', bevel=0, grid=9, rot=folk._turn(V((0, 1, 0)).rotation_difference(b - a)))
                m.sphere(0.035, (0.13 * s, 0.79, 0.415), 'yellow', 'shiny', seg=8, scale=(1, 1, 0.6))
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'thigh_{n}'):
            with m.node(f'overalls_{n}', (0.19 * s, 0.34, 0)):
                m.lathe([(0.155, 0.12), (0.165, 0.15), (0.15, 0.3)], (0.19 * s, 0, 0), 'red', 'fabric', seg=12, ends=(False, False))
    m.spare('overalls', 'overalls_l', 'overalls_r', 'box', 'glasses')
    folk.bones(m, EYES, MOUTH, extra={
        'cap': (top, (0, 1.95, 0), 'head'),
        'tail_1': (TAIL[0][0], TAIL[2][0], 'hips'), 'tail_2': (TAIL[2][0], TAIL[5][0], 'tail_1'), 'tail_3': (TAIL[5][0], TAIL[8][0], 'tail_2'),
    })
    movements(m)


HOLD = ((0.18, 0.6, 0.46), (1, -0.3, -0.2))      # paws together over his tummy, up to something
SIDE = ((0.5, 0.44, 0.12), (1, 0, -0.3))
SHUT, PART = folk.SHUT, folk.PART


def swish(last, times=2, much=0.3):
    """The tail goes from side to side, the tip a moment later."""
    out = {}
    for b, late, k in (('tail_1', 0, 0.6), ('tail_2', 0.12, 0.8), ('tail_3', 0.24, 1.1)):
        n = times * 4
        out[b] = {'rot': {round(last * i / n): (0, much * k * (math.sin(math.tau * (i / 4 - late)) + math.sin(math.tau * late)), 0) for i in range(n + 1)}}
    return out


def movements(m):
    j = folk.join
    still = {0: HOLD, 45: ((0.16, 0.63, 0.46), HOLD[1]), 90: HOLD}
    # Looks this way and that, up to something. 3 s
    m.action('idle', 30, True, j(
        folk.arm_keys('l', still), folk.arm_keys('r', still), swish(90),
        {'hips': {'scale': {0: (1, 1, 1), 22: (1.015, 0.98, 1.015), 45: (1, 1, 1), 68: (1.015, 0.98, 1.015), 90: (1, 1, 1)}},
         'chest': {'rot': {0: (0.05, 0, 0), 45: (0.08, 0, 0), 90: (0.05, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 12: (0.02, 0.34, 0.05), 36: (0.02, 0.34, 0.05), 48: (0.03, -0.34, -0.05), 72: (0.03, -0.34, -0.05), 90: (0, 0, 0)}},
         'mouth': {'scale': {0: 0.2, 90: 0.2}}},
        folk.blinks(38, 76, last=90)))
    talk = {0: HOLD, 12: (0.46, 0.88, 0.34), 24: (0.56, 0.78, 0.28), 36: (0.44, 0.92, 0.36), 48: (0.54, 0.8, 0.3), 60: HOLD}
    m.action('talk', 30, True, j(
        folk.arm_keys('l', talk), folk.arm_keys('r', talk), folk.chatter(60), swish(60, 1),
        {'chest': {'rot': {0: (0.05, 0, 0), 30: (0, 0.05, 0), 60: (0.05, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 9: (0.07, 0, 0.07), 20: (-0.04, 0, 0), 31: (0.07, 0, -0.07), 42: (-0.04, 0, 0), 60: (0, 0, 0)}}},
        folk.blinks(26, last=60)))
    # Paws over his mouth, shoulders shaking. 1.6 s
    paws = ((0.13, 1.1, 0.6), (1, -0.4, 0))
    shake = {f: (0.12 + (0.05 if i % 2 else 0), 0, 0.03 * (-1) ** (i // 2)) for i, f in enumerate(range(9, 40, 4))}
    bob = {f: (0, -0.03 if i % 2 else 0.0, 0) for i, f in enumerate(range(9, 40, 4))}
    glee = {0: (1, 1, 1), 8: (1.05, 0.38, 1.05), 38: (1.05, 0.38, 1.05), 48: (1, 1, 1)}
    m.action('giggle', 30, True, j(
        folk.arm_keys('l', {0: HOLD, 8: paws, 38: paws, 48: HOLD}), folk.arm_keys('r', {0: HOLD, 8: paws, 38: paws, 48: HOLD}), swish(48, 3, 0.35),
        {'chest': {'rot': {0: (0.05, 0, 0), **shake, 48: (0.05, 0, 0)}}, 'hips': {'pos': {0: (0, 0, 0), **bob, 48: (0, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 9: (0.2, 0, 0.08), 24: (0.2, 0, -0.08), 38: (0.2, 0, 0.08), 48: (0, 0, 0)}},
         'eye_l': {'scale': glee}, 'eye_r': {'scale': dict(glee)},
         'mouth': {'scale': {0: 0.2, 10: 0.9, 36: 0.9, 48: 0.2}}}))
    # Cap off, a bow, a peep up, and cap back on. 2.6 s
    front = ((0.36, 0.66, 0.38), (1, -0.4, -0.1))
    lift = (0.4, 1.3, 0.3)
    off = (0, -1.12, 0.36)
    m.action('sorry', 30, False, j(
        folk.arm_keys('l', {0: HOLD, 8: lift, 18: front, 60: front, 70: lift, 78: HOLD}), folk.arm_keys('r', {0: HOLD, 8: lift, 18: front, 60: front, 70: lift, 78: HOLD}),
        {'cap': {'pos': {0: (0, 0, 0), 8: (0, 0.06, 0.04), 12: (0, 0.02, 0.62), 18: off, 60: off, 66: (0, 0.02, 0.62), 71: (0, 0.08, 0.04), 75: (0, 0, 0), 78: (0, 0, 0)},
                 'rot': {0: (0, 0, 0), 8: (-0.1, 0, 0), 18: (-0.1, 0, 0), 30: (-0.5, 0, 0), 46: (-0.5, 0, 0), 60: (-0.1, 0, 0), 71: (-0.1, 0, 0), 78: (0, 0, 0)},
                 'scale': {0: 1, 10: 1, 18: 0.8, 60: 0.8, 68: 1, 78: 1}},
         'chest': {'rot': {0: (0.05, 0, 0), 8: (-0.04, 0, 0), 20: (0, 0, 0), 30: (0.32, 0, 0), 46: (0.32, 0, 0), 58: (0.05, 0, 0), 78: (0.05, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 20: (0, 0, 0), 30: (0.22, 0, 0), 40: (0.2, 0, 0), 48: (-0.12, 0, 0.08), 58: (-0.05, 0, 0.08), 78: (0, 0, 0)}},
         'mouth': {'scale': {0: 0.2, 30: 0.12, 52: 0.7, 62: 0.6, 78: 0.2}},
         'tail_1': {'rot': {0: (0, 0, 0), 26: (-0.35, 0, 0), 46: (-0.35, 0, 0), 62: (0, 0, 0)}}, 'tail_2': {'rot': {0: (0, 0, 0), 28: (-0.35, 0, 0), 48: (-0.35, 0, 0), 64: (0, 0, 0)}}},
        folk.blinks(34, last=78)))
    m.action('cheer', 30, False, j(folk.cheer(HOLD), swish(48, 2, 0.45)))
    m.action('wave', 30, False, j(folk.wave(SIDE), swish(60)))
    # A cartoon scamper: little legs very fast, paws paddling in front. 0.53 s
    n = 16
    pad = {n * i // 4: ((0.34, 0.82 + 0.12 * c, 0.4 + 0.1 * c), (1, -0.6, -0.4)) for i, c in enumerate((1, 0, -1, 0, 1))}
    dap = {n * i // 4: ((0.34, 0.82 + 0.12 * c, 0.4 + 0.1 * c), (1, -0.6, -0.4)) for i, c in enumerate((-1, 0, 1, 0, -1))}
    m.action('run', 30, True, j(
        folk.arm_keys('l', pad), folk.arm_keys('r', dap),
        {'thigh_l': {'rot': {0: (0.95, 0, 0), 4: (0.1, 0, 0), 8: (-0.95, 0, 0), 12: (0.1, 0, 0), 16: (0.95, 0, 0)}},
         'thigh_r': {'rot': {0: (-0.95, 0, 0), 4: (0.1, 0, 0), 8: (0.95, 0, 0), 12: (0.1, 0, 0), 16: (-0.95, 0, 0)}},
         'foot_l': {'rot': {0: (0.5, 0, 0), 8: (-0.2, 0, 0), 12: (0.6, 0, 0), 16: (0.5, 0, 0)}}, 'foot_r': {'rot': {0: (-0.2, 0, 0), 4: (0.6, 0, 0), 8: (0.5, 0, 0), 16: (-0.2, 0, 0)}},
         'hips': {'pos': {0: (0, 0.02, 0), 4: (0, 0.1, 0), 8: (0, 0.02, 0), 12: (0, 0.1, 0), 16: (0, 0.02, 0)}, 'rot': {0: (0.12, 0.1, 0), 8: (0.12, -0.1, 0), 16: (0.12, 0.1, 0)}},
         'chest': {'rot': {0: (0.12, -0.16, 0), 8: (0.12, 0.16, 0), 16: (0.12, -0.16, 0)}},
         'head': {'rot': {0: (-0.16, 0.05, 0.04), 8: (-0.16, -0.05, -0.04), 16: (-0.16, 0.05, 0.04)}},
         'mouth': {'scale': {0: 0.8, 16: 0.8}},
         'tail_1': {'rot': {0: (-0.5, 0.15, 0), 8: (-0.5, -0.15, 0), 16: (-0.5, 0.15, 0)}}, 'tail_2': {'rot': {0: (-0.3, 0.2, 0), 8: (-0.3, -0.2, 0), 16: (-0.3, 0.2, 0)}},
         'tail_3': {'rot': {0: (0.2, -0.2, 0), 8: (0.2, 0.2, 0), 16: (0.2, -0.2, 0)}}}))


if __name__ == '__main__':
    tb.run(build, 'char_raccoon', budget=6000)   # with the outfit, the glasses and the box: 4,500 or so are ever on show

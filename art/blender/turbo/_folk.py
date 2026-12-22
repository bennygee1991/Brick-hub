"""The skeleton, faces and movements that the people of Cup Week share.

They are the size of the children's own animals (about 2 tall, the head's middle at 1.42) and look along +z,
so any of them can sit in a car. `_l` is their own left, which is +x."""
import math

from mathutils import Quaternion, Vector

import toybrick as tb

HEAD = 1.42
L1, L2 = 0.24, 0.31                        # shoulder to elbow, elbow to the middle of the hand
SHOULDER = (0.35, 0.86, 0.0)
OUT = Vector((math.sin(0.7), -math.cos(0.7), 0))   # which way the arms hang when built
FPS = 30


def mix(a, b, k):
    """A little of colour a over colour b: rosy cheeks."""
    return tuple(x * k + y * (1 - k) for x, y in zip(tb.colour(a), tb.colour(b)))


def side(s, p):
    return (p[0] * s, p[1], p[2])


def bones(m, eyes, mouth, ears=None, tail=None, extra=None):
    """eyes: the middle of the left eye. mouth: where it hinges. ears: (top, tip) of the left ear. tail: (root, tip).
    extra: more bones, as m.bones() takes them."""
    b = {
        'hips': ((0, 0.3, 0), (0, 0.42, 0), None),
        'chest': ((0, 0.42, 0), (0, 0.95, 0), 'hips'),
        'head': ((0, 1.0, 0), (0, 1.9, 0), 'chest'),
        'mouth': (mouth, (mouth[0], mouth[1] + 0.1, mouth[2]), 'head'),
    }
    sh = Vector(SHOULDER)
    for n, s in (('l', 1), ('r', -1)):
        at = [side(s, tuple(sh + OUT * k)) for k in (0, L1, L1 + L2 - 0.09, L1 + L2 + 0.05)]
        b[f'upper_arm_{n}'] = (at[0], at[1], 'chest')
        b[f'forearm_{n}'] = (at[1], at[2], f'upper_arm_{n}')
        b[f'hand_{n}'] = (at[2], at[3], f'forearm_{n}')
        b[f'thigh_{n}'] = (side(s, (0.19, 0.34, 0)), side(s, (0.19, 0.14, 0)), 'hips')
        b[f'foot_{n}'] = (side(s, (0.19, 0.14, 0)), side(s, (0.19, 0.07, 0.16)), f'thigh_{n}')
        b[f'eye_{n}'] = (side(s, eyes), side(s, (eyes[0], eyes[1] + 0.1, eyes[2])), 'head')
        if ears:
            b[f'ear_{n}'] = (side(s, ears[0]), side(s, ears[1]), 'head')
    if tail:
        b['tail'] = (*tail, 'hips')
    b.update(extra or {})
    m.bones('body', b)


def arms(m, sleeve, hand, cuff=None, mat='fabric', thumb=True):
    sh = Vector(SHOULDER)
    for n, s in (('l', 1), ('r', -1)):
        rot = (0, 0, 0.7 * s)
        at = lambda k: side(s, tuple(sh + OUT * k))  # noqa: E731
        with m.bone(f'upper_arm_{n}'):
            m.lathe([(0, 0.1), (0.075, 0.08), (0.11, 0.02), (0.108, -L1)], at(0), sleeve, mat, seg=12, rot=rot, sharp=80, ends=(True, False))
        with m.bone(f'forearm_{n}'):
            m.lathe([(0, 0.105), (0.076, 0.075), (0.107, 0), (0.108, -0.14)] + ([] if cuff else [(0.085, -0.2)]), at(L1), sleeve, mat, seg=12, rot=rot, sharp=80, ends=(True, False))
            if cuff:
                m.lathe([(0.112, -0.135), (0.13, -0.14), (0.13, -0.19), (0.1, -0.195)], at(L1), cuff, mat, seg=12, rot=rot, sharp=50)
        with m.bone(f'hand_{n}'):
            m.sphere(0.135, at(L1 + L2), hand, seg=12, scale=(1, 1.05, 0.88), rot=rot)
            if thumb and m.hi:
                t = Vector(at(L1 + L2 - 0.03)) + Vector((-0.06 * s, 0.03, 0.1))
                m.sphere(0.055, tuple(t), hand, seg=8, scale=(1, 1.3, 1), rot=rot)


def legs(m, leg, foot, pad=None):
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'thigh_{n}'):
            m.cyl(0.135, 0.13, 0.22, (0.19 * s, 0.22, 0), leg, 'fabric' if leg != foot else 'toy', seg=12, bevel=0, caps=False)
        with m.bone(f'foot_{n}'):
            m.sphere(0.17, (0.19 * s, 0.105, 0.07), foot, seg=12, scale=(1, 0.62, 1.38))


def eyes_on(m, eyes, r=0.125, fine=1, lift=0.21):
    """Big eyes that can blink. For close-up pictures: `fine` 2 or 3 for smoother edges, and `lift` the dark part clear of the white."""
    for n, s in (('l', 1), ('r', -1)):
        x, y, z = side(s, eyes)
        turn = (0, 0.24 * s, 0)
        with m.bone(f'eye_{n}'):
            m.sphere(r, (x, y, z), 'white', 'shiny', seg=14 * fine, scale=(0.92, 1.16, 0.5), rot=turn)
            m.sphere(r * 0.76, (x - 0.008 * s, y - 0.004, z + r * lift), 'ink', 'shiny', seg=12 * fine, scale=(0.9, 1.14, 0.5), rot=turn)
            m.sphere(r * 0.25, (x + r * 0.2, y + r * 0.42, z + r * (lift + 0.29)), 'white', 'shiny', seg=6 * fine, scale=(1, 1, 0.6))
            if m.hi:
                m.sphere(r * 0.13, (x - r * 0.26, y - r * 0.3, z + r * (lift + 0.31)), 'white', 'shiny', seg=6 * fine, scale=(1, 1, 0.6))


def face(m, eyes, mouth, r=0.125):
    """Big eyes that can blink, and a smile with a mouth that opens under it."""
    eyes_on(m, eyes, r)
    x, y, z = mouth
    with m.bone('head'):
        m.torus(0.1, 0.016, (x, y + 0.1, z), 'ink', 'matte', seg=m.d(12, 12), rseg=m.d(5, 6), arc=2.2, rot=(0.12, 0, -math.pi / 2 - 1.1))
    with m.bone('mouth'):
        m.sphere(0.068, (x, y - 0.03, z - 0.012), 'brick_dark', 'matte', seg=12, scale=(1, 0.95, 0.42))
        m.sphere(0.04, (x, y - 0.058, z + 0.004), 'pink', 'matte', seg=8, scale=(1.05, 0.7, 0.5))


# ------------------------------------------------------------------------- movements

def _turn(q):
    e = q.to_matrix().to_euler('ZYX')
    return (e.x, e.y, e.z)


def reach(s, hand, elbow=(1, -0.3, -0.4), level=False):
    """How to turn one arm so its hand gets to `hand` (given for the left; s = -1 mirrors it).
    `elbow`: which way the elbow points. Returns the turns of the upper arm and the forearm,
    and the turn of the hand that keeps what it holds upright."""
    sh, to, fore = Vector(SHOULDER), Vector(hand), L2
    if level:   # the hand hangs straight, so aim the wrist
        fore = L2 - 0.09
        to = to - OUT * 0.09
    d = to - sh
    n = min(d.length, (L1 + fore) * 0.995)
    d.normalize()
    along = (L1 * L1 - fore * fore + n * n) / (2 * n)
    out = Vector(elbow) - d * Vector(elbow).dot(d)
    out.normalize()
    joint = d * along + out * math.sqrt(max(0.0, L1 * L1 - along * along))
    q1 = OUT.rotation_difference(joint.normalized())
    q2 = OUT.rotation_difference(q1.inverted() @ (d * n - joint).normalized())
    a, b, c = _turn(q1), _turn(q2), _turn((q1 @ q2).inverted())
    if s < 0:   # the mirror image: turns about y and z go the other way
        a, b, c = ((t[0], -t[1], -t[2]) for t in (a, b, c))
    return a, b, c


def arm_keys(n, frames, level=False):
    """{frame: where the hand is, or (where, elbow)} for one arm. `level`: the hand is holding something upright."""
    s = 1 if n == 'l' else -1
    up, fore, hand = {}, {}, {}
    for f, at in frames.items():
        up[f], fore[f], hand[f] = reach(s, *at, level=level) if isinstance(at[0], (tuple, list)) else reach(s, at, level=level)
    keys = {f'upper_arm_{n}': {'rot': up}, f'forearm_{n}': {'rot': fore}}
    if level:
        keys[f'hand_{n}'] = {'rot': hand}
    return keys


def blinks(*frames, last):
    k = {0: (1, 1, 1), last: (1, 1, 1)}
    for f in frames:
        k.update({f: (1, 1, 1), f + 3: (1.05, 0.1, 1.05), f + 5: (1.05, 0.1, 1.05), f + 9: (1, 1, 1)})
    k = dict(sorted(k.items()))
    return {'eye_l': {'scale': k}, 'eye_r': {'scale': dict(k)}}


SHUT, PART, OPEN = 0.12, 0.6, 1.0


def chatter(last, step=5):
    """The mouth while talking: never the same size twice running, closed at both ends."""
    sizes = (PART, OPEN, 0.35, 0.85, 0.25, OPEN, PART, 0.3)
    k = {0: SHUT}
    for i, f in enumerate(range(step, last - step + 1, step)):
        k[f] = sizes[i % len(sizes)]
    k[last] = SHUT
    return {'mouth': {'scale': k}}


def join(*parts):
    """Put sets of keys together. A bone may be in several, for different things (turning, moving)."""
    out = {}
    for p in parts:
        for b, tracks in p.items():
            out.setdefault(b, {}).update(tracks)
    return out


def ears(frames):
    """{frame: how far the ears swing out}."""
    return {'ear_l': {'rot': {f: (0, 0, v) for f, v in frames.items()}}, 'ear_r': {'rot': {f: (0, 0, -v) for f, v in frames.items()}}}


def cheer(rest):
    """Down, a jump with both arms up, a soft landing, and a second little one. 1.6 s."""
    up, wide = (0.76, 1.32, 0.08), (0.84, 1.12, 0.12)
    hands = {0: rest, 8: (0.5, 0.42, 0.1), 16: up, 24: wide, 32: up, 40: wide, 48: rest}
    return join(
        arm_keys('l', hands), arm_keys('r', hands),
        {'hips': {'pos': {0: (0, 0, 0), 8: (0, -0.07, 0), 17: (0, 0.3, 0), 25: (0, 0, 0), 28: (0, -0.05, 0), 35: (0, 0.12, 0), 41: (0, 0, 0), 48: (0, 0, 0)},
                  'scale': {0: (1, 1, 1), 8: (1.07, 0.88, 1.07), 14: (0.95, 1.08, 0.95), 20: (1, 1, 1), 27: (1.06, 0.9, 1.06), 34: (0.98, 1.03, 0.98), 48: (1, 1, 1)}},
         'head': {'rot': {0: (0, 0, 0), 8: (0.12, 0, 0), 17: (-0.16, 0, 0), 28: (0.05, 0, 0.08), 38: (-0.1, 0, -0.08), 48: (0, 0, 0)}},
         'thigh_l': {'rot': {8: (0, 0, 0), 17: (0.2, 0, 0.35), 25: (0, 0, 0)}}, 'thigh_r': {'rot': {8: (0, 0, 0), 17: (0.2, 0, -0.35), 25: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 8: PART, 14: 1.25, 40: 1.15, 48: SHUT}}},
        blinks(last=48))


def wave(rest, sway=0.06):
    """Lean, wave three times with the right hand, and back. 2 s."""
    hi = {0: rest, 6: (0.5, 0.5, 0.08)}
    for i, f in enumerate(range(16, 50, 6)):
        hi[f] = ((0.74, 1.16, 0.2) if i % 2 == 0 else (0.48, 1.32, 0.24), (1, -0.5, -0.2))
    hi[60] = rest
    return join(
        arm_keys('r', hi), arm_keys('l', {0: rest, 60: rest}),
        {'chest': {'rot': {0: (0, 0, 0), 14: (0, 0, sway), 48: (0, 0, sway), 60: (0, 0, 0)}},
         'head': {'rot': {0: (0, 0, 0), 6: (0.08, 0, 0), 16: (-0.05, 0, 0.1), 32: (-0.05, 0.05, 0.02), 48: (-0.05, 0, 0.1), 60: (0, 0, 0)}},
         'mouth': {'scale': {0: SHUT, 12: 0.9, 30: PART, 44: 0.9, 60: SHUT}}},
        blinks(26, last=60))

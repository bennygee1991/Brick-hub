"""T-02 Cog, Tilly's little helper, made of construction-kit parts: a cog for a head, a barrel of silver
strips, bendy arms and one big wheel. He is posed part by part."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, cog_points, curve, spanner, tube  # noqa: E402

HEAD, BODY, WHEEL = 1.13, 0.53, 0.2          # how high the middle of each is
HANDS = ((-0.42, 0.5, 0.18), (0.42, 0.5, 0.18))


def build(m):
    # One big wheel, side on so it shows, and a rubber foot behind to balance on
    with m.node('wheel', (0, WHEEL, 0)):
        m.torus(0.155, 0.058, (0, WHEEL, 0), 'slate', 'matte', seg=44, rseg=16)
        m.cyl(0.125, 0.125, 0.07, (0, WHEEL, 0), 'yellow', seg=36, rot=FLAT, bevel=0.02)
        for k in range(5):
            a = math.tau * k / 5
            m.sphere(0.021, (0.078 * math.cos(a), WHEEL + 0.078 * math.sin(a), 0.036), 'slate', 'tin', seg=12, scale=(1, 1, 0.6))
        m.sphere(0.036, (0, WHEEL, 0.04), 'silver', 'tin', seg=16, scale=(1, 1, 0.7))
    m.box(0.07, 0.24, 0.035, (0, 0.31, -0.085), 'steel', 'tin', bevel=0.014)      # what holds it, behind
    tube(m, curve((0, 0.36, -0.12), (0, 0.26, -0.3), (0, 0.06, -0.28)), 0.026, 'steel', 'tin')
    m.sphere(0.05, (0, 0.05, -0.28), 'slate', 'matte', seg=16)
    # The barrel: silver strips with round holes, and big slate bolts
    m.lathe([(0, 0.35), (0.17, 0.35), (0.2, 0.37), (0.245, 0.45), (0.258, 0.54), (0.245, 0.63), (0.2, 0.71), (0.17, 0.73), (0, 0.73)], (0, 0, 0), 'silver', 'tin', seg=36)
    for y, r in ((0.42, 0.236), (0.66, 0.236)):
        m.torus(r, 0.022, (0, y, 0), 'steel', 'tin', seg=36, rseg=8, rot=FLAT)
    for k in range(-2, 3):
        a = k * 0.5
        m.cyl(0.036, 0.036, 0.03, (0.25 * math.sin(a), 0.54, 0.25 * math.cos(a)), 'ink', 'matte', seg=18, rot=folkless(a), bevel=0)
        m.torus(0.038, 0.009, (0.262 * math.sin(a), 0.54, 0.262 * math.cos(a)), 'steel', 'tin', seg=18, rseg=6, rot=(0, a, 0))
    m.cyl(0.06, 0.07, 0.12, (0, 0.77, 0), 'steel', 'tin', seg=20, bevel=0.012)       # neck
    with m.node('key', (-0.06, 0.6, -0.24)):
        x, y, z = -0.06, 0.6, -0.24
        m.cyl(0.028, 0.028, 0.16, (x, y, z - 0.07), 'steel', 'tin', seg=14, rot=FLAT)
        for s in (-1, 1):
            m.torus(0.095, 0.036, (x + 0.125 * s, y, z - 0.16), 'orange', seg=26, rseg=12)
        m.sphere(0.05, (x, y, z - 0.16), 'orange', seg=16)
    # Bendy arms with round bolts for hands. The right one has a spanner
    for s, name, hand in ((-1, 'arm_r', HANDS[0]), (1, 'arm_l', HANDS[1])):
        with m.node(name, (0.22 * s, 0.63, 0)):
            m.sphere(0.055, (0.235 * s, 0.63, 0), 'slate', 'tin', seg=18)
            tube(m, curve((0.235 * s, 0.63, 0), (0.44 * s, 0.68, 0.02), hand), 0.034, 'steel', 'tin')
            m.sphere(0.075, hand, 'slate', 'tin', seg=20)
            if s < 0:
                with m.node('spanner', hand):
                    spanner(m, *hand, 0.85, 'silver', rot=(0.25, 0, 0.25))
    with m.node('head', (0, 0.8, 0)):
        with m.node('ring', (0, HEAD, 0)):
            m.prism(cog_points(0.44, 12, 0.085), 0.18, (0, HEAD, 0), 'steel', 'tin', bevel=0.016, segs=2)
        m.cyl(0.31, 0.31, 0.06, (0, HEAD, 0.105), 'silver', 'tin', seg=44, rot=FLAT, bevel=0.02)
        m.cyl(0.28, 0.28, 0.05, (0, HEAD, 0.13), 'butter', seg=44, rot=FLAT, bevel=0.018)
        for k in range(4):
            a = math.pi / 4 + math.pi / 2 * k
            m.sphere(0.024, (0.305 * math.cos(a), HEAD + 0.305 * math.sin(a), 0.135), 'slate', 'tin', seg=12)
        z = 0.16
        with m.node('eyes', (0, HEAD + 0.05, z)):
            for s in (-1, 1):
                m.sphere(0.066, (0.105 * s, HEAD + 0.05, z), 'ink', 'shiny', seg=20, scale=(1, 1.2, 0.4))
                m.sphere(0.023, (0.105 * s + 0.02, HEAD + 0.083, z + 0.024), 'white', 'shiny', seg=12, scale=(1, 1, 0.5))
                m.sphere(0.012, (0.105 * s - 0.022, HEAD + 0.022, z + 0.024), 'white', 'shiny', seg=10, scale=(1, 1, 0.5))
        with m.node('eyes_dizzy', (0, HEAD + 0.05, z)):
            for s in (-1, 1):
                tube(m, [(0.11 * s + (0.008 + 0.0065 * k) * math.cos(k * 0.6 * s), HEAD + 0.05 + (0.008 + 0.0065 * k) * math.sin(k * 0.6 * s), z) for k in range(11)], 0.0105, 'ink', 'matte', seg=8)
        for s in (-1, 1):
            m.sphere(0.045, (0.185 * s, HEAD - 0.045, z - 0.01), 'pink', 'matte', seg=14, scale=(1.1, 0.75, 0.3))
        with m.node('smile', (0, HEAD - 0.07, z)):
            tube(m, [(0.085 * math.sin(a), HEAD - 0.03 - 0.075 * math.cos(a), z + 0.002) for a in [-1.15 + 2.3 * k / 12 for k in range(13)]], 0.013, 'ink', 'matte', seg=8)
        with m.node('mouth_o', (0, HEAD - 0.085, z)):
            m.sphere(0.056, (0, HEAD - 0.09, z - 0.002), 'brick_dark', 'matte', seg=18, scale=(1.05, 1, 0.3))
            m.sphere(0.032, (0, HEAD - 0.115, z + 0.012), 'pink', 'matte', seg=12, scale=(1.1, 0.6, 0.3))
        with m.node('worried', (0, HEAD - 0.09, z)):
            tube(m, [(-0.075 + 0.0125 * k, HEAD - 0.095 + 0.014 * math.sin(k * 1.05), z + 0.002) for k in range(13)], 0.012, 'ink', 'matte', seg=8)


def folkless(a):
    """A disc that faces out from the barrel at angle a."""
    from mathutils import Matrix
    e = (Matrix.Rotation(a, 3, 'Y') @ Matrix.Rotation(math.pi / 2, 3, 'X')).to_euler('ZYX')
    return (e.x, e.y, e.z)


# ---------------------------------------------------------------- movements

def face(m, eyes='eyes', mouth='smile'):
    for n in ('eyes', 'eyes_dizzy'):
        sr.show(m, n, n == eyes)
    for n in ('smile', 'mouth_o', 'worried'):
        sr.show(m, n, n == mouth)


def ease(t):
    return t * t * (3 - 2 * t)


def wind(m, i, n, turns=1):
    """His key never stops turning."""
    sr.turn(m, 'key', (0, 0, -math.tau * turns * i / n))


def idle(m, i, n):
    a = math.tau * i / n
    face(m)
    if i == n // 2:
        sr.scale(m, 'eyes', (1, 0.12, 1))
    wind(m, i, n)
    sr.turn(m, 'all', (0, TURN, 0.03 * math.sin(a)))
    sr.turn(m, 'head', (0, 0, -0.06 * math.sin(a)))
    sr.turn(m, 'arm_l', (0, 0, 0.08 * math.sin(a)))


def talk(m, i, n):
    face(m, mouth='mouth_o' if i % 2 == 0 else 'smile')
    wind(m, i, n)
    sr.scale(m, 'mouth_o', (1, (0.6, 1.1, 0.8, 1.2)[i // 2 % 4], 1))
    sr.turn(m, 'all', (0, TURN, 0))
    sr.turn(m, 'head', (0, 0, 0.07 * math.sin(math.tau * i / n)))
    sr.turn(m, 'arm_l', (0, 0, 0.5 + 0.25 * math.sin(math.tau * i / n)))


def cheer(m, i, n):
    t = i / (n - 1)
    face(m, mouth='mouth_o')
    wind(m, i, n, 2)
    up = math.sin(math.pi * min(1, t * 1.15)) if t < 0.87 else 0
    sr.turn(m, 'all', (0, TURN, 0))
    sr.move(m, 'all', (0, 0.2 * up, 0))
    sr.turn(m, 'ring', (0, 0, -math.tau * ease(t)))
    for s, a in ((1, 'arm_l'), (-1, 'arm_r')):
        sr.turn(m, a, (0, 0, s * 1.35 * up))


def count_point(m, i, n):
    face(m, mouth='mouth_o')
    wind(m, i, n)
    d = (0, 0.6, 1, 0.85)[min(i, 3)] if n > 1 else 1
    sr.turn(m, 'all', (0, TURN + 0.1 * d, -0.05 * d))
    sr.turn(m, 'arm_l', (0, 0, 0.75 * d))


def hammer_tap(m, i, n):
    face(m)
    wind(m, i, n)
    d = (-0.5, -0.9, 0.7, 0.9, 0.2, 0)[i]
    sr.turn(m, 'all', (0.06 * d, TURN, 0))
    sr.turn(m, 'arm_r', (0.9 * d, 0, 0))


def dizzy(m, i, n):
    t = i / (n - 1)
    spin = t < 0.45
    face(m, 'eyes' if spin else 'eyes_dizzy', 'mouth_o' if spin else 'worried')
    wind(m, i, n, 3)
    sr.turn(m, 'ring', (0, 0, -math.tau * 2 * min(1, t / 0.45)))
    w = 0 if spin else math.sin((t - 0.45) * 14) * (1.1 - t) * 0.5
    sr.turn(m, 'all', (0, TURN, w * 0.6))
    sr.turn(m, 'head', (0, 0, -w))


def spanner_drop(m, i, n):
    t = i / (n - 1)
    fall = min(1, max(0, (t - 0.1) / 0.3))
    hop = math.sin(math.pi * (t - 0.4) / 0.35) if 0.4 < t < 0.75 else 0
    face(m, mouth='worried' if fall < 1 else 'mouth_o' if t < 0.8 else 'smile')
    wind(m, i, n)
    sr.turn(m, 'all', (0, TURN, 0))
    sr.move(m, 'all', (0, 0.16 * hop, 0))
    sr.move(m, 'spanner', (0.3 * fall, -0.36 * fall * fall, 0.14 * fall))
    sr.turn(m, 'spanner', (0, 0, -1.5 * fall))
    for s, a in ((1, 'arm_l'), (-1, 'arm_r')):
        sr.turn(m, a, (0, 0, s * 0.9 * hop))


def oil_hiccup(m, i, n):
    k = (0, 1, 0.5, 0.15, 0)[min(i, 4)]
    face(m, mouth='mouth_o' if k > 0.3 else 'smile')
    wind(m, i, n)
    sr.turn(m, 'all', (0, TURN, 0))
    sr.move(m, 'head', (0, 0.07 * k, 0))
    sr.scale(m, 'eyes', (1 + 0.15 * k, 1 + 0.15 * k, 1))


def hop(m, i, n):
    t = i / (n - 1)
    face(m)
    wind(m, i, n)
    y = math.sin(math.pi * t)
    sr.turn(m, 'all', (0, TURN, 0))
    sr.move(m, 'all', (0, 0.18 * y, 0))
    q = 1 + 0.05 * y - (0.06 if i in (0, n - 1) else 0)
    sr.scale(m, 'all', (2 - q, q, 2 - q))


TURN = 0.3          # he looks a little to our right, where the words are

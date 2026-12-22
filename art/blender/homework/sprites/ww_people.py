"""P1 and P2 Professor Quill and Pipkin, facing us. Each is a body, and the bits that change laid over it in the
same frame: mouths, shut eyes, Pipkin's hats and Quill's glasses. The names match src/homework/spell/cosmetics.ts.

    npm run sprites -- homework --only ww_people"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _ww import FLAT, TAU, curve, eyes, lying, mix, only, rim, shut_eyes, smile, sr, tube, turned  # noqa: E402

FUR = mix('oak', 'sand', 0.35)
SPINE = (mix('wood', 'ink', 0.45), mix('wood', 'ink', 0.25), mix('wood', 'ink', 0.6))
SKIN = mix('peach', 'cream', 0.45)
EX, EY, EZ = 0.125, 0.8, 0.345          # Quill's right eye


def quill(m):
    with m.node('me', (0, 0, 0)):
        for s in (-1, 1):
            m.sphere(0.105, (s * 0.135, 0.065, 0.1), FUR, seg=20, scale=(1, 0.65, 1.35))
        m.sphere(0.29, (0, 0.34, 0), FUR, 'matte', seg=30, scale=(1.03, 1.1, 0.92))
        m.sphere(0.225, (0, 0.33, 0.1), SKIN, 'matte', seg=28, scale=(1, 1.12, 0.86))
        m.sphere(0.335, (0, 0.8, 0), FUR, 'matte', seg=36, scale=(1.13, 0.96, 0.95))
        m.sphere(0.285, (0, 0.765, 0.105), SKIN, 'matte', seg=34, scale=(1.13, 0.88, 0.86))
        m.sphere(0.115, (0, 0.71, 0.325), SKIN, 'matte', seg=24, scale=(1.15, 0.85, 0.9))
        m.sphere(0.05, (0, 0.74, 0.43), 'ink', 'shiny', seg=20, scale=(1.15, 0.9, 0.8))
        # Soft felt bobbles for spines, never pointed
        n = 110
        for k in range(n):
            y = 1 - 2 * (k + 0.5) / n
            a, q = k * 2.39996, math.sqrt(1 - y * y)
            x, z = q * math.cos(a), q * math.sin(a)
            if z > 0.12 + (0.32 if y > 0.62 else 0) or y < -0.7 or y > 0.7:
                continue
            m.sphere(0.074 + 0.012 * (k % 3), (x * 0.42, 0.81 + y * 0.35, z * 0.34), SPINE[k % 3], 'fabric', seg=14)
        for k in range(5):
            for s in (-1, 1):
                m.sphere(0.062, (s * (0.27 + 0.02 * math.sin(k)), 0.24 + k * 0.075, -0.06), SPINE[k % 3], 'fabric', seg=14)
        for s in (-1, 1):
            m.sphere(0.085, (s * 0.31, 1.0, 0.13), FUR, 'matte', seg=20, scale=(1, 1, 0.6))
            m.sphere(0.055, (s * 0.31, 0.995, 0.17), SKIN, 'matte', seg=16, scale=(1, 1, 0.5))
            m.sphere(0.055, (s * 0.235, 0.7, 0.285), 'pink', 'matte', seg=16, scale=(1.1, 0.75, 0.4), rot=(0, s * 0.6, 0))
        # A bow tie, and a feather pen behind one ear
        for s in (-1, 1):
            m.sphere(0.075, (s * 0.085, 0.525, 0.265), 'purple', seg=18, scale=(1.15, 0.8, 0.55), rot=(0, 0, s * 0.35))
        m.sphere(0.035, (0, 0.525, 0.295), 'lilac', seg=14)
        m.prism([(-0.02, 0), (0.02, 0), (0.075, 0.16), (0.065, 0.32), (0.0, 0.42), (-0.06, 0.3), (-0.065, 0.15)], 0.035, (0.37, 1.02, 0.02), 'teal', rot=(0, 0, -0.55), bevel=0.012)
        tube(m, [(0.35, 0.98, 0.06), (0.55, 1.32, 0.05)], 0.01, 'glass', 'matte', seg=8)
        # The mortarboard
        m.cyl(0.215, 0.23, 0.1, (0, 1.12, 0.0), 'navy', 'matte', seg=36, bevel=0.02, rot=(0.12, 0, 0))
        m.box(0.6, 0.04, 0.6, (0, 1.19, 0.0), 'navy', 'matte', bevel=0.018, rot=(0.17, 0.7, 0.0))
        m.sphere(0.03, (0, 1.225, 0.0), 'butter', seg=14)
        tube(m, curve((0, 1.225, 0.0), (0.2, 1.24, 0.16), (0.27, 1.17, 0.24)), 0.012, 'butter', 'matte', seg=8)
        tube(m, [(0.27, 1.17, 0.24), (0.275, 1.05, 0.25)], 0.012, 'butter', 'matte', seg=8)
        m.lathe([(0, 0.95), (0.03, 0.95), (0.034, 0.99), (0.02, 1.04), (0, 1.05)], (0.275, 0, 0.25), 'butter', 'fabric', seg=14)
    for s, nm in ((-1, 'arm_r'), (1, 'arm_l')):
        with m.node(nm, (s * 0.25, 0.47, 0.04)):
            tube(m, curve((s * 0.24, 0.47, 0.04), (s * 0.38, 0.42, 0.08), (s * 0.33, 0.27, 0.2)), 0.058, FUR, 'matte')
            m.sphere(0.07, (s * 0.33, 0.265, 0.205), SKIN, 'matte', seg=18)
    eyes(m, EX, EY, EZ, 0.075, 0.0, name='eyes')
    shut_eyes(m, EX, EY - 0.01, EZ + 0.02, 0.055)
    with m.node('smile', (0, 0.64, 0.4)):
        smile(m, 0, 0.632, 0.408, 0.06, 0.03, 0.012)
    with m.node('talk', (0, 0.63, 0.4)):
        m.sphere(0.047, (0, 0.63, 0.405), 'brick_dark', 'matte', seg=18, scale=(1.1, 0.95, 0.4))
        m.sphere(0.028, (0, 0.61, 0.418), 'pink', 'matte', seg=12, scale=(1.1, 0.6, 0.4))
    with m.node('oh', (0, 0.63, 0.4)):
        m.sphere(0.03, (0, 0.635, 0.41), 'brick_dark', 'matte', seg=16, scale=(1, 1.1, 0.4))

    gz = EZ + 0.085

    def pair(name, shape):
        with m.node(name, (0, EY, gz)):
            for s in (-1, 1):
                shape(s * 0.13)
            tube(m, [(-0.03, EY + 0.02, gz + 0.012), (0.0, EY + 0.03, gz + 0.018), (0.03, EY + 0.02, gz + 0.012)], 0.013, {'glasses': 'teal', 'red': 'red', 'star': 'yellow', 'square': 'green', 'heart': 'pink'}[name.split('-')[-1]], seg=8)

    def loop(pts, col):
        def shape(x):
            tube(m, [(x + px, EY + py, gz) for px, py in pts + pts[:2]], 0.017, col, seg=10)
        return shape
    ringed = [(0.1 * math.cos(TAU * k / 28), 0.1 * math.sin(TAU * k / 28)) for k in range(28)]
    pair('glasses', loop(ringed, 'teal'))
    pair('glasses-red', loop(ringed, 'red'))
    pair('glasses-square', loop([(max(-0.095, min(0.095, 0.13 * math.cos(TAU * k / 40))), max(-0.085, min(0.085, 0.12 * math.sin(TAU * k / 40)))) for k in range(40)], 'green'))
    st = []
    for k in range(10):
        a, r = math.pi / 2 + k * math.pi / 5, 0.085 if k % 2 else 0.135
        st.append((r * math.cos(a), r * math.sin(a)))
    pair('glasses-star', loop([(st[k][0] * (1 - j / 3) + st[(k + 1) % 10][0] * j / 3, st[k][1] * (1 - j / 3) + st[(k + 1) % 10][1] * j / 3) for k in range(10) for j in range(3)], 'yellow'))
    pair('glasses-heart', loop([(0.0068 * 16 * math.sin(t) ** 3, 0.0068 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) + 0.01) for t in [TAU * k / 36 for k in range(36)]], 'pink'))


SKY = mix('blue', 'sky', 0.55)
TOP = 0.85              # the top of Pipkin's round head


def pipkin(m):
    with m.node('me', (0, 0, 0)):
        for s in (-1, 1):
            tube(m, [(s * 0.13, 0.12, 0.05), (s * 0.13, 0.035, 0.08)], 0.022, 'orange', seg=10)
            for k in (-1, 0, 1):
                m.sphere(0.04, (s * 0.13 + k * 0.05, 0.03, 0.14 - abs(k) * 0.02), 'orange', seg=14, scale=(0.8, 0.7, 1.3))
        for x, y in ((0, 0.42), (-0.07, 0.35), (0.07, 0.35)):
            m.sphere(0.09, (x, y, -0.4), SKY, 'fabric', seg=16)
        m.sphere(0.4, (0, 0.47, 0), SKY, seg=44, scale=(1.02, 0.98, 0.95))
        m.sphere(0.27, (0, 0.33, 0.15), 'white', 'matte', seg=32, scale=(1.05, 0.95, 0.93))
        for s in (-1, 1):
            m.sphere(0.055, (s * 0.255, 0.47, 0.28), 'pink', 'matte', seg=16, scale=(1.1, 0.75, 0.4), rot=(0, s * 0.7, 0))
    for s, nm in ((-1, 'wing_r'), (1, 'wing_l')):
        with m.node(nm, (s * 0.38, 0.5, 0.0)):
            m.sphere(0.17, (s * 0.41, 0.4, 0.04), mix('blue', 'navy', 0.1), seg=22, scale=(0.45, 1.05, 0.8), rot=(0, 0, s * 0.35))
    with m.node('wing_up', (0, 0.5, 0)):
        for s in (-1, 1):
            m.sphere(0.17, (s * 0.46, 0.63, 0.04), mix('blue', 'navy', 0.1), seg=22, scale=(0.45, 1.05, 0.8), rot=(0, 0, -s * 0.75))
    eyes(m, 0.13, 0.57, 0.335, 0.075, 0.0, name='eyes')
    shut_eyes(m, 0.13, 0.555, 0.36, 0.055)
    with m.node('smile', (0, 0.48, 0.38)):
        m.sphere(0.07, (0, 0.485, 0.395), 'orange', seg=20, scale=(1.05, 0.62, 0.9))
        smile(m, 0, 0.462, 0.455, 0.045, 0.02, 0.008, mix('orange', 'wood', 0.7), curve=0.02)
    with m.node('talk', (0, 0.48, 0.38)):
        m.sphere(0.07, (0, 0.51, 0.395), 'orange', seg=20, scale=(1.05, 0.5, 0.9))
        m.sphere(0.045, (0, 0.47, 0.4), 'brick_dark', 'matte', seg=16, scale=(1, 0.8, 0.8))
        m.sphere(0.055, (0, 0.435, 0.385), 'orange', seg=18, scale=(1, 0.42, 0.9))
    with m.node('tuft', (0, TOP, 0)):
        for x, y, r in ((0, 0.09, 0.065), (-0.07, 0.045, 0.05), (0.07, 0.045, 0.05)):
            m.sphere(r, (x, TOP + y, 0), 'orange', 'fabric', seg=16)
    y = TOP - 0.1
    with m.node('hat-bobble', (0, y, 0)):
        turned(m, [(0.29, y), (0.3, y + 0.07), (0.27, y + 0.2), (0.17, y + 0.3), (0, y + 0.34)], (0, 0, 0), 'red', 'fabric')
        lying(m, 0.3, 0.05, (0, y + 0.03, 0), 'cream', 'fabric')
        lying(m, 0.265, 0.018, (0, y + 0.18, 0), 'cream', 'fabric')
        m.sphere(0.085, (0, y + 0.39, 0), 'cream', 'fabric', seg=20)
    with m.node('hat-builder', (0, y, 0)):
        turned(m, [(0.3, y), (0.31, y + 0.07), (0.27, y + 0.19), (0.16, y + 0.28), (0, y + 0.31)], (0, 0, 0), 'yellow')
        m.cyl(0.4, 0.4, 0.035, (0, y + 0.01, 0.03), 'orange', seg=40, bevel=0.014)
        for x in (-0.09, 0.0, 0.09):
            tube(m, [(x, y + 0.29 * math.cos(a) + 0.03, 0.3 * math.sin(a)) for a in [-0.2 + 1.5 * k / 9 for k in range(10)]], 0.022, 'orange', seg=8)
    with m.node('hat-chef', (0, y, 0)):
        m.cyl(0.25, 0.25, 0.16, (0, y + 0.08, 0), 'white', 'matte', seg=36, bevel=0.02)
        for k in range(6):
            m.sphere(0.135, (0.16 * math.cos(TAU * k / 6), y + 0.25, 0.16 * math.sin(TAU * k / 6)), 'white', 'matte', seg=20)
        m.sphere(0.18, (0, y + 0.31, 0), 'white', 'matte', seg=22)
    with m.node('hat-straw', (0, y, 0)):
        m.cyl(0.47, 0.48, 0.035, (0, y + 0.03, 0.02), 'yellow', 'fabric', seg=44, bevel=0.014)
        turned(m, [(0.27, y + 0.03), (0.26, y + 0.15), (0.2, y + 0.24), (0, y + 0.27)], (0, 0, 0), 'butter', 'fabric')
        lying(m, 0.272, 0.03, (0, y + 0.075, 0), 'pink', 'fabric')
    with m.node('hat-cap', (0, y, 0)):
        turned(m, [(0.29, y), (0.29, y + 0.08), (0.24, y + 0.2), (0.12, y + 0.27), (0, y + 0.285)], (0, 0, 0), 'purple', 'fabric')
        m.sphere(0.27, (0, y + 0.03, 0.26), 'red', seg=30, scale=(0.95, 0.12, 0.85), rot=(0.2, 0, 0))
        m.sphere(0.035, (0, y + 0.29, 0), 'red', seg=14)
    with m.node('hat-crown', (0, y, 0)):
        for k in range(10):
            a = TAU * k / 10
            x, z = 0.26 * math.cos(a), 0.26 * math.sin(a)
            m.prism([(-0.082, 0), (0.082, 0), (0.07, 0.13), (0, 0.25), (-0.07, 0.13)], 0.035, (x, y + 0.02, z), 'yellow', rot=(0, math.pi / 2 - a, 0), bevel=0.012)
            m.sphere(0.03, (x, y + 0.27, z), 'orange', seg=12)
        lying(m, 0.27, 0.024, (0, y + 0.035, 0), 'orange')
        for x, c in ((-0.13, 'blue'), (0, 'red'), (0.13, 'green')):
            m.sphere(0.035, (x, y + 0.115, math.sqrt(0.285 ** 2 - x * x)), c, 'shiny', seg=14)
    with m.node('hat-explorer', (0, y, 0)):
        m.cyl(0.43, 0.44, 0.035, (0, y + 0.03, 0.02), 'wood', 'fabric', seg=44, bevel=0.014)
        turned(m, [(0.28, y + 0.03), (0.27, y + 0.16), (0.235, y + 0.25), (0.13, y + 0.27), (0, y + 0.23)], (0, 0, 0), 'oak', 'fabric')
        lying(m, 0.28, 0.028, (0, y + 0.075, 0), 'ink', 'fabric')
    with m.node('hat-beret', (0, y, 0)):
        m.sphere(0.36, (0.07, y + 0.13, 0), 'purple', 'fabric', seg=34, scale=(1, 0.38, 0.95), rot=(0, 0, -0.2))
        lying(m, 0.26, 0.032, (0, y + 0.03, 0), 'plum', 'fabric')
        tube(m, [(0.08, y + 0.25, 0), (0.1, y + 0.34, 0)], 0.02, 'plum', seg=8)


sr.group('ww_people', light='portrait')
q = sr.model('quill', quill)
sr.setup_sprite_scene(300, 1.5, 1.62, angle='front', origin=(0.5, 0.06))
ARMS = ('arm_l', 'arm_r')
only(q, 'me', *ARMS)
sr.render_still(q, 'body')
sr.turn(q, 'arm_l', (0, 0, 1.9))
sr.turn(q, 'arm_r', (0, 0, -1.9))
sr.render_still(q, 'cheer')
sr.rest(q)
for part in ('eyes', 'shut', 'smile', 'talk', 'oh', 'glasses', 'glasses-red', 'glasses-star', 'glasses-square', 'glasses-heart'):
    only(q, part)
    sr.render_still(q, part)
p = sr.model('pipkin', pipkin)
sr.setup_sprite_scene(300, 1.25, 1.35, angle='front', origin=(0.5, 0.06))
only(p, 'me', 'wing_l', 'wing_r')
sr.render_still(p, 'body')
only(p, 'me', 'wing_up')
sr.render_still(p, 'cheer')
for part in ('eyes', 'shut', 'smile', 'talk', 'tuft', *[n for n in p.part if n.startswith('hat-')]):
    only(p, part)
    sr.render_still(p, part)
sr.finish()

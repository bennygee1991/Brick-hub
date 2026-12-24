"""D1 Detective Dot: a ladybird in a checked deerstalker, with her magnifier. Standing, cheering, puzzled.

    npm run sprites -- homework --only dt_people"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _dt import FLAT, TAU, ball, curve, eyes, mix, rim, rod, shut_eyes, smile, sr, tube, turned  # noqa: E402

SKIN = mix('navy', 'slate', 0.35)


def dot(happy=False, puzzled=False):
    def build(m):
        with m.node('me', (0, 0, 0)):
            for s in (-1, 1):
                rod(m, (s * 0.12, 0.16, 0.02), (s * 0.13, 0.06, 0.04), 0.045, SKIN)
                ball(m, 0.08, s * 0.135, 0.05, 0.08, SKIN, 1, 0.65, 1.35)
            # Her shell, wide behind her like a coat, and a cream tummy
            for s in (-1, 1):
                ball(m, 0.3, s * 0.05, 0.36, -0.03, 'red', 1.02, 1.0, 0.86, 'shiny', seg=36)
                for x, y, r in ((0.25, 0.47, 0.06), (0.29, 0.28, 0.05), (0.19, 0.15, 0.04)):
                    z = -0.03 + 0.258 * math.sqrt(max(0, 1 - ((x - 0.05) / 0.306) ** 2 - ((y - 0.36) / 0.3) ** 2))
                    ball(m, r, s * x, y, z, 'ink', 1, 1, 0.45, 'shiny', rot=(0, s * 0.9, 0))
            ball(m, 0.22, 0, 0.34, 0.13, 'cream', 0.95, 1.15, 0.75, 'matte', seg=32)
            # Head
            ball(m, 0.27, 0, 0.77, 0.02, SKIN, 1.12, 0.95, 0.95, seg=38)
            for s in (-1, 1):
                ball(m, 0.045, s * 0.19, 0.685, 0.215, 'pink', 1.1, 0.75, 0.4, 'matte', rot=(0, s * 0.7, 0), seg=14)
                tube(m, curve((s * 0.12, 0.98, 0.0), (s * 0.16, 1.14, 0.02), (s * 0.27, 1.17, 0.04)), 0.018, SKIN)
                ball(m, 0.045, s * 0.28, 1.17, 0.04, 'red', seg=18)
            # The deerstalker: checked, with a peak in front and behind, and the flaps tied up on top
            y = 0.905
            turned(m, [(0.275, y - 0.02), (0.28, y + 0.04), (0.23, y + 0.14), (0.12, y + 0.19), (0, y + 0.2)], (0, 0, 0), 'oak', 'fabric')
            for k in range(10):
                a = TAU * k / 10
                tube(m, [(rr * math.cos(a), y + yy, rr * math.sin(a)) for rr, yy in ((0.281, 0.0), (0.279, 0.05), (0.236, 0.135), (0.13, 0.19))], 0.011, 'cream', 'fabric', seg=8)
            for rr, yy in ((0.276, 0.05), (0.232, 0.135)):
                m.torus(rr, 0.011, (0, y + yy, 0), 'cream', 'fabric', seg=40, rseg=8, rot=FLAT)
            ball(m, 0.2, 0, y - 0.005, 0.24, 'wood', 1.15, 0.13, 0.75, 'fabric', rot=(0.3, 0, 0), seg=28)
            for s in (-1, 1):
                ball(m, 0.09, s * 0.07, y + 0.2, 0, 'wood', 1, 0.45, 0.7, 'fabric', rot=(0, 0, -s * 0.45))
            ball(m, 0.032, 0, y + 0.235, 0.02, 'cream', mat='fabric', seg=14)
            if happy:
                shut_eyes(m, 0.115, 0.755, 0.27, 0.055, col='white')
                ball(m, 0.055, 0, 0.665, 0.262, 'brick_dark', 1.2, 0.85, 0.35, 'matte')
                ball(m, 0.034, 0, 0.645, 0.275, 'pink', 1.2, 0.6, 0.35, 'matte')
            else:
                eyes(m, 0.115, 0.76, 0.245, 0.08, 0.012, tall=1.12, splay=0.3, name='eyes')
                if puzzled:
                    ball(m, 0.028, 0, 0.655, 0.27, 'white', 1, 1, 0.4, 'matte')
                else:
                    smile(m, 0, 0.65, 0.268, 0.062, 0.032, 0.013, 'white', curve=0.025)
        with m.node('arm_r', (-0.24, 0.47, 0.03)):
            tube(m, curve((-0.23, 0.47, 0.03), (-0.37, 0.42, 0.06), (-0.34, 0.27, 0.13)), 0.045, SKIN)
            ball(m, 0.06, -0.34, 0.26, 0.14, SKIN, seg=20)
        with m.node('arm_l', (0.24, 0.47, 0.03)):
            tube(m, curve((0.23, 0.47, 0.03), (0.38, 0.38, 0.1), (0.42, 0.44, 0.2)), 0.045, SKIN)
            ball(m, 0.06, 0.425, 0.45, 0.21, SKIN, seg=20)
            rod(m, (0.425, 0.39, 0.215), (0.485, 0.56, 0.235), 0.028, 'oak')
            rim(m, 0.115, 0.022, (0.5, 0.67, 0.245), 'silver', 'metal')
            ball(m, 0.108, 0.5, 0.67, 0.24, 'glass', 1, 1, 0.16, 'shiny', seg=28)
            ball(m, 0.03, 0.465, 0.71, 0.262, 'white', 1.3, 0.6, 0.2, 'shiny', rot=(0, 0, 0.7), seg=12)
    return build


if __name__ == '__main__':
    sr.group('dt_people', light='portrait')
    for name, o in (('dot', {}), ('dot_yes', {'happy': True}), ('dot_oops', {'puzzled': True})):
        m = sr.model('dot', dot(**o))
        sr.setup_sprite_scene(436, 1.35, 1.3, angle='front', origin=(0.5, 0.03), samples=24)
        if name == 'dot_yes':
            sr.turn(m, 'arm_l', (0, 0, 0.16))
            sr.move(m, 'arm_l', (0, 0.09, 0))
            sr.turn(m, 'arm_r', (0, 0, -2.0))
        if name == 'dot_oops':
            sr.turn(m, 'arm_r', (0, 0, -0.9))
            sr.turn(m, 'me', (0, 0, 0.06))
        sr.render_still(m, name)
    sr.finish()

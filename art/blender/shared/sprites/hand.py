"""X-20 The pointing hand: a white toy glove with a blue cuff. It presses, and a soft ring opens under the finger.
It points up and to the left, and its middle is the finger tip, so it never covers what it shows."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402


TILT = 0.62


def capsule(m, a, b, r):
    d = (b[0] - a[0], b[1] - a[1])
    m.cyl(r, r, math.hypot(*d), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]), 'white', 'toy', seg=24, rot=(0, 0, -math.atan2(d[0], d[1])), caps=False)
    for p in (a, b):
        m.sphere(r, p, 'white', 'toy', seg=24)


def build(m):
    with m.node('hand', (0, 0, 0)):
        # Built with the finger tip at the middle and the arm straight down, then tilted
        capsule(m, (0, -0.075, 0.1), (0, -0.4, 0.1), 0.075)
        for i, x in enumerate((0.135, 0.255, 0.365)):
            capsule(m, (x, -0.36 - 0.025 * i, 0.12), (x, -0.5, 0.12), 0.07 - 0.004 * i)
        m.sphere(0.24, (0.16, -0.56, 0.06), 'white', 'toy', seg=32, scale=(1.02, 0.95, 0.6))
        capsule(m, (-0.13, -0.47, 0.14), (0.02, -0.62, 0.14), 0.066)
        m.cyl(0.2, 0.215, 0.14, (0.16, -0.8, 0.05), 'blue', 'toy', seg=32, bevel=0.03)
        m.cyl(0.215, 0.215, 0.04, (0.16, -0.735, 0.05), 'sky', 'toy', seg=32, bevel=0.012)
    for i, (r, t) in enumerate(((0.12, 0.022), (0.19, 0.014))):
        with m.node(f'ring_{i}'):
            m.torus(r, t, (0, 0, 0), 'butter', 'toy', seg=40, rseg=10)


def press(m, i, n):
    sr.turn(m, 'hand', (0, 0, TILT))
    d = (0.09, 0.03, 0.0, 0.05)[i]
    sr.move(m, 'hand', (d * math.sin(TILT), -d * math.cos(TILT), 0))
    sr.scale(m, 'hand', (1.0, 0.98, 0.95, 0.98)[i])
    sr.show(m, 'ring_0', i == 2)
    sr.show(m, 'ring_1', i == 3)


sr.group('hand')
hand = sr.model('hand', build)
sr.setup_sprite_scene(160, 1.16, 1.16, angle='front', origin=(0.22, 0.8))
sr.render_actions(hand, {'tap': sr.pose(4, press, fps=5)})
press(hand, 0, 4)
sr.render_still(hand, 'still')
sr.finish()

"""Gloopy, Sticky Gloopy, Buzzbee, Grumble Gear, Baron Gloop, the Bubble Blower and Big Buzz. Cheeky, never cross.

Nodes that src/games/platformer moves:
  gloopy, sticky_gloopy   blob (feet: squashes, everything rides on it), cross / happy (its two faces)
  buzzbee                 wing_l, wing_r (roots: flap about z), body
  grumble_gear            wheel (axle: turns about its own z; the game stands it on its edge), face, cross / happy
  baron_gloop             blob, crown (turns), button (glows when he is dizzy), cross / happy
  bubble_blower           tank (wobbles), horn (turns round the machine), cone (pivot 0,0.95,2.6), fan (0.9,5,-0.3)
  blower_button           base, cap (sinks)
  big_buzz                body, key (axle), wing_l, wing_r (roots), eye_l, eye_r, brows, smile, frown
`accent` is the jelly: purple, then pink when it is happy."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'lib'), os.path.join(HERE, '..', 'homework', 'sprites')]
import toybrick as tb  # noqa: E402
from _shapes import FLAT, capsule, eye, soft, teeth  # noqa: E402
UP = math.pi


def smile(m, r, t, at, col='ink', up=True, seg=12, rot=(0, 0)):
    m.torus(r, t, at, col, 'shiny', seg=seg, rseg=5, arc=math.pi, rot=(rot[0], rot[1], UP if up else 0))


def gloopy(m, sticky=False):
    with m.node('blob', (0, 0, 0)):
        m.lathe([(0, 0), (0.46, 0), (0.53, 0.05), (0.52, 0.12), (0.475, 0.24), (0.39, 0.37), (0.27, 0.46), (0.14, 0.5), (0, 0.515)], (0, 0, 0), 'white', 'accent', seg=22, sharp=80.0)
        for a, r in ((0.95, 0.15), (-1.3, 0.17), (2.6, 0.19)):
            m.sphere(r, (math.sin(a) * 0.47, 0.055, math.cos(a) * 0.47), 'white', 'accent', seg=10, scale=(1, 0.6, 1))
        # A little wobbly curl on top, and a drip at the back
        if not sticky:
            m.sphere(0.12, (0, 0.52, 0), 'white', 'accent', seg=10, scale=(1, 0.9, 1))
            m.sphere(0.065, (0.045, 0.635, 0), 'white', 'accent', seg=8)
        capsule(m, 0.07, 0.12, (0, 0.3, -0.45), 'white', 'accent', seg=8)
        for x, y, z, r in ((-0.3, 0.32, 0.27, 0.05), (0.36, 0.19, 0.33, 0.04)):
            m.sphere(r, (x, y, z), 'lilac', 'jelly', seg=8, scale=(1, 1, 0.6))
        for s in (-1, 1):
            eye(m, 0.125, (0.155 * s, 0.375, 0.335), look=(-0.12 * s, -0.05))
            m.sphere(0.045, (0.29 * s, 0.24, 0.4), 'pink', 'shiny', seg=6, scale=(1.2, 0.8, 0.5))
        with m.node('cross', (0, 0, 0)):
            for s in (-1, 1):
                capsule(m, 0.026, 0.13, (0.155 * s, 0.53, 0.405), 'plum', rot=(0, 0, math.pi / 2 - 0.35 * s), seg=6)
            smile(m, 0.055, 0.02, (0, 0.18, 0.475), up=False, seg=8)
        with m.node('happy', (0, 0, 0)):
            for s in (-1, 1):
                capsule(m, 0.026, 0.13, (0.155 * s, 0.56, 0.36), 'plum', rot=(0, 0, math.pi / 2 + 0.2 * s), seg=6)
            smile(m, 0.09, 0.022, (0, 0.235, 0.475), seg=10)
        m.spare('happy')
        if sticky:
            # A cap of honey with drips, and a honey dipper stuck in it
            m.lathe([(0, 0.4), (0.41, 0.4), (0.43, 0.43), (0.33, 0.52), (0.16, 0.585), (0, 0.6)], (0, 0, -0.06), 'orange', 'shiny', seg=16, sharp=80.0)
            for a, l in ((0.0, 0.05), (1.5, 0.13), (2.6, 0.1), (3.7, 0.15), (4.8, 0.11)):
                capsule(m, 0.055, l, (math.sin(a) * 0.4, 0.42 - l / 2, -0.06 + math.cos(a) * 0.36), 'orange', 'shiny', seg=6)
            m.cyl(0.022, 0.022, 0.3, (0.13, 0.74, -0.12), 'wood', seg=6, rot=(0, 0, -0.4), bevel=0.0)
            for k in range(3):
                m.sphere(0.075 - abs(k - 1) * 0.015, (0.19 + k * 0.02, 0.88 + k * 0.045, -0.12), 'oak', seg=8, scale=(1, 0.4, 1), rot=(0, 0, -0.4))




def buzzbee(m):
    with m.node('fuzz', (0, 0, 0)):
        m.sphere(0.34, (0, 0, 0), 'yellow', seg=16, scale=(1, 0.95, 1.12))
        for z in (-0.2, -0.02):
            r = math.sqrt(1 - (z / 0.38) ** 2) * 0.335
            m.torus(r - 0.012, 0.045, (0, 0, z), 'navy', seg=16, rseg=6)
        for s in (-1, 1):
            eye(m, 0.105, (0.13 * s, 0.09, 0.3), look=(-0.1 * s, 0))
            m.sphere(0.045, (0.22 * s, -0.05, 0.3), 'pink', 'shiny', seg=6, scale=(1, 0.8, 0.5))
            m.cyl(0.014, 0.014, 0.19, (0.12 * s, 0.38, 0.16), 'navy', seg=5, rot=(0.3, 0, -0.4 * s), bevel=0.0)
            m.sphere(0.05, (0.16 * s, 0.48, 0.19), 'navy', seg=8)
        smile(m, 0.06, 0.016, (0, -0.035, 0.38), seg=8)
        # The wire it hangs from, like a toy on a mobile
        m.cyl(0.012, 0.012, 0.24, (0, 0.42, -0.08), 'silver', 'shiny', seg=5, bevel=0.0)
        m.torus(0.04, 0.013, (0, 0.57, -0.08), 'silver', 'shiny', seg=8, rseg=5)
        m.sphere(0.07, (0, -0.02, -0.38), 'navy', seg=8)
    for s, side in ((-1, 'l'), (1, 'r')):
        with m.node('wing_' + side, (0.1 * s, 0.3, -0.02)):
            m.sphere(0.2, (0.3 * s, 0.31, -0.02), 'white', 'shiny', seg=12, scale=(1.2, 0.13, 0.8))
            m.sphere(0.13, (0.32 * s, 0.322, -0.02), 'glass', 'shiny', seg=12, scale=(1.2, 0.19, 0.8))


def grumble(m):
    with m.node('wheel', (0, 0, 0)):
        m.prism(teeth(0.62, 10), 0.3, (0, 0, 0), 'orange', bevel=0.035, segs=1)
        for s in (-1, 1):
            m.torus(0.42, 0.028, (0, 0, 0.15 * s), 'yellow', seg=16, rseg=4)
        m.cyl(0.12, 0.12, 0.42, (0, 0, 0), 'navy', seg=12, rot=FLAT, bevel=0.0)
    # A face plate on each side, so there is always one to see. They stay the right way up
    with m.node('face', (0, 0, 0)):
        for s in (-1, 1):
            q = s * math.pi / 2

            def put(x, y, z):
                return (s * z, y, -s * x)
            m.cyl(0.33, 0.35, 0.07, (s * 0.215, 0, 0), 'cream', seg=20, rot=(0, 0, -q), bevel=0.02)
            for e in (-1, 1):
                m.sphere(0.1, put(0.125 * e, 0.06, 0.255), 'white', 'shiny', seg=12, scale=(0.6, 1.1, 1))
                m.sphere(0.052, put(0.11 * e, 0.045, 0.305), 'ink', 'shiny', seg=8, scale=(0.6, 1.1, 1))
                m.sphere(0.016, put(0.1 * e + 0.015, 0.07, 0.336), 'white', 'shiny', seg=5)
                capsule(m, 0.075, 0.06, (s * 0.2, -0.5, 0.1 * e), 'navy', rot=FLAT, seg=6)
        with m.node('cross', (0, 0, 0)):
            for s in (-1, 1):
                for e in (-1, 1):
                    capsule(m, 0.028, 0.13, (s * 0.29, 0.2, 0.125 * e), 'plum', rot=(math.pi / 2 + 0.35 * e, 0, 0), seg=6)
                m.torus(0.06, 0.018, (s * 0.26, -0.18, 0), 'ink', 'shiny', seg=8, rseg=5, arc=math.pi, rot=(0, math.pi / 2, 0))
        with m.node('happy', (0, 0, 0)):
            for s in (-1, 1):
                for e in (-1, 1):
                    capsule(m, 0.028, 0.13, (s * 0.28, 0.23, 0.125 * e), 'plum', rot=(math.pi / 2 - 0.2 * e, 0, 0), seg=6)
                m.torus(0.09, 0.02, (s * 0.26, -0.1, 0), 'ink', 'shiny', seg=10, rseg=5, arc=math.pi, rot=(0, math.pi / 2, math.pi))
        m.spare('happy')


def baron(m):
    with m.node('blob', (0, 0, 0)):
        m.lathe([(0, 0), (1.55, 0), (1.72, 0.1), (1.74, 0.3), (1.6, 0.5), (1.6, 0.8), (1.46, 1.15), (1.2, 1.5), (0.8, 1.74), (0.4, 1.83), (0, 1.85)], (0, 0, 0), 'white', 'accent', seg=36, sharp=80.0)
        for k in range(9):
            a = k * math.tau / 9 + 0.35
            r = (0.42, 0.34, 0.48)[k % 3]
            m.sphere(r, (math.sin(a) * 1.55, 0.13, math.cos(a) * 1.55), 'white', 'accent', seg=12, scale=(1, 0.62, 1))
        for s in (-1, 1):       # little arms, hands on hips
            m.sphere(0.4, (1.55 * s, 0.85, 0.3), 'white', 'accent', seg=12, scale=(0.9, 0.75, 0.8), rot=(0, 0, 0.5 * s))
            m.sphere(0.25, (1.72 * s, 0.62, 0.6), 'white', 'accent', seg=10)
        for x, y, r in ((-1.02, 1.25, 0.13), (-1.2, 0.95, 0.09), (1.12, 1.2, 0.1), (0.62, 0.36, 0.1), (-0.5, 0.3, 0.13)):
            z = math.sqrt(max(0.1, 1 - (x / 1.62) ** 2)) * (1.62 if y < 0.9 else 1.3) * (1 if y < 0.6 else 0.98)
            m.sphere(r, (x, y, z * 0.97 if y > 0.9 else z), 'lilac', 'jelly', seg=8, scale=(1, 1.1, 0.6))
        for s in (-1, 1):
            eye(m, 0.36, (0.45 * s, 1.18, 1.16), look=(-0.1 * s, -0.08))
            m.sphere(0.17, (0.95 * s, 0.78, 1.33), 'pink', 'shiny', seg=10, scale=(1.1, 0.7, 0.5))
        with m.node('cross', (0, 0, 0)):
            for s in (-1, 1):
                capsule(m, 0.09, 0.42, (0.47 * s, 1.63, 1.24), 'plum', rot=(-0.3, 0, math.pi / 2 - 0.28 * s), seg=8)
            m.torus(0.3, 0.06, (0, 0.5, 1.6), 'ink', 'shiny', seg=16, rseg=6, arc=math.pi, rot=(-0.1, 0, 0.1))
        with m.node('happy', (0, 0, 0)):
            for s in (-1, 1):
                capsule(m, 0.09, 0.36, (0.47 * s, 1.72, 1.13), 'plum', rot=(-0.3, 0, math.pi / 2 + 0.22 * s), seg=8)
            m.torus(0.36, 0.065, (0, 0.76, 1.55), 'ink', 'shiny', seg=16, rseg=6, arc=math.pi, rot=(0, 0, math.pi))
            m.sphere(0.13, (0, 0.47, 1.57), 'pink', 'shiny', seg=8, scale=(1.2, 0.6, 0.4))
        m.spare('happy')
    with m.node('crown', (0, 1.95, 0)):
        m.lathe([(0.55, 1.72), (0.62, 1.7), (0.64, 1.77), (0.6, 1.84), (0.58, 2.02), (0.62, 2.05), (0.6, 2.1), (0.52, 2.1), (0.5, 1.75), (0.55, 1.72)], (0, 0, 0), 'yellow', 'shiny', seg=24, sharp=60.0, ends=(False, False))
        for i in range(5):
            a = i * math.tau / 5
            c, s = math.cos(a), math.sin(a)
            m.cyl(0.05, 0.17, 0.38, (s * 0.56, 2.25, c * 0.56), 'yellow', 'shiny', seg=10, bevel=0.0)
            m.sphere(0.09, (s * 0.56, 2.48, c * 0.56), 'orange', 'shiny', seg=8)
            b = a + math.pi / 5
            m.sphere(0.075, (math.sin(b) * 0.605, 1.94, math.cos(b) * 0.605), 'pink' if i % 2 else 'teal', 'shiny', seg=8)
    with m.node('button', (0, 1.85, 0)):
        m.lathe([(0, 1.8), (0.43, 1.8), (0.45, 1.86), (0.42, 1.95), (0.28, 2.02), (0, 2.04)], (0, 0, 0), 'white', 'accent2', seg=24, sharp=60.0)


def blower(m):
    with m.node('tank', (0, 0, 0)):
        m.lathe([(0, 0.05), (2.6, 0.05), (2.72, 0.15), (2.7, 0.42), (2.5, 0.52), (0, 0.52)], (0, 0, 0), 'navy', seg=36, sharp=40.0)
        m.lathe([(2.36, 0.5), (2.4, 0.8), (2.34, 1.5), (2.2, 2.2), (2.08, 2.5), (0, 2.5)], (0, 0, 0), 'purple', 'shiny', seg=36, sharp=60.0, ends=(False, False))
        for y, r in ((0.72, 2.4), (2.38, 2.14)):
            m.torus(r, 0.13, (0, y, 0), 'silver', 'shiny', seg=36, rseg=6, rot=FLAT)
        m.lathe([(2.06, 2.44), (1.9, 2.9), (1.45, 3.3), (0.8, 3.5), (0, 3.56)], (0, 0, 0), 'silver', 'shiny', seg=32, sharp=60.0, ends=(False, False))
        for i in range(12):
            a = (i + 0.5) / 12 * math.tau
            m.sphere(0.13, (math.sin(a) * 2.36, 1.55, math.cos(a) * 2.36), 'yellow', 'shiny', seg=8)
        for i in range(6):      # rivets in the dome
            a = i / 6 * math.tau
            m.sphere(0.09, (math.sin(a) * 1.72, 3.1, math.cos(a) * 1.72), 'steel', 'shiny', seg=6)
        # The tank of bubble mix, with a stripe to show how full, and its lid
        m.sphere(0.78, (-0.75, 3.85, -0.3), 'lilac', 'jelly', seg=20, scale=(1, 1.12, 1))
        for y, r in ((3.4, 0.62), (4.25, 0.68)):
            m.torus(r, 0.07, (-0.75, y, -0.3), 'silver', 'shiny', seg=20, rseg=5, rot=FLAT)
        for x, y, r in ((-0.95, 3.85, 0.1), (-0.6, 4.05, 0.07), (-0.72, 3.62, 0.06)):
            m.sphere(r, (x, y, 0.45), 'white', 'jelly', seg=8, scale=(1, 1, 0.5))
        m.cyl(0.42, 0.46, 0.28, (-0.75, 4.78, -0.3), 'orange', seg=18, bevel=0.05)
        # The chimney the fan spins on, a bent pipe, and a crank
        m.cyl(0.26, 0.34, 1.6, (0.9, 4.05, -0.3), 'silver', 'shiny', seg=16, bevel=0.0)
        m.torus(0.33, 0.1, (0.9, 4.78, -0.3), 'orange', seg=18, rseg=6, rot=FLAT)
        m.torus(0.72, 0.15, (0.1, 3.75, -1.15), 'orange', seg=16, rseg=8, arc=math.pi)
        for s, c in ((-1, 'teal'), (1, 'teal')):
            m.cyl(0.2, 0.2, 0.3, (0.1 + s * 0.72, 3.68, -1.15), c, seg=12, bevel=0.0)
        m.cyl(0.14, 0.14, 0.6, (2.5, 1.55, -0.6), 'steel', 'shiny', seg=10, rot=(0, 0, math.pi / 2), bevel=0.0)
        m.box(0.14, 0.85, 0.2, (2.78, 1.8, -0.6), 'steel', 'shiny', bevel=0.04)
        m.sphere(0.2, (2.98, 2.18, -0.6), 'pink', seg=10, scale=(1.2, 1, 1))
        with m.node('fan', (0.9, 5, -0.3)):
            m.sphere(0.13, (0.9, 5.02, -0.3), 'navy', seg=10)
            for i, c in enumerate(('pink', 'yellow', 'teal')):
                a = i / 3 * math.tau
                soft(m, 0.72, 0.07, 0.34, (0.9 + math.cos(a) * 0.42, 5, -0.3 + math.sin(a) * 0.42), c, n=3, power=3.0, rot=(0, -a, 0))
    with m.node('horn', (0, 0, 0)):
        m.cyl(0.42, 0.46, 0.95, (0, 0.95, 2.3), 'silver', 'shiny', seg=18, rot=FLAT, bevel=0.0)
        with m.node('cone', (0, 0.95, 2.6)):
            m.torus(0.47, 0.1, (0, 0.95, 2.62), 'teal', seg=18, rseg=6)
            m.lathe([(0.3, -0.05), (0.42, -0.05), (0.52, 0.25), (0.8, 0.62), (0.98, 0.78), (0.98, 0.88), (0.86, 0.88), (0.7, 0.66), (0.42, 0.3), (0.3, 0.1), (0, 0.08)], (0, 0.95, 2.6), 'orange', 'shiny', seg=26, rot=FLAT, sharp=60.0, ends=(False, False))
            m.torus(0.93, 0.085, (0, 0.95, 3.46), 'yellow', 'shiny', seg=26, rseg=6)


def blower_button(m):
    with m.node('base', (0, 0, 0)):
        m.lathe([(0, 0), (1.22, 0), (1.26, 0.04), (1.22, 0.1), (0, 0.1)], (0, 0, 0), 'navy', seg=28, sharp=40.0)
        for i in range(8):
            a = (i + 0.5) / 8 * math.tau
            m.sphere(0.055, (math.sin(a) * 1.13, 0.1, math.cos(a) * 1.13), 'sky', 'shiny', seg=6)
    with m.node('cap', (0, 0.16, 0)):
        m.lathe([(0, 0.04), (1.0, 0.04), (1.03, 0.1), (1.0, 0.24), (0.8, 0.29), (0, 0.3)], (0, 0, 0), 'white', 'accent', seg=28, sharp=50.0)


def big_buzz(m):
    with m.node('fur', (0, 0, 0)):
        m.sphere(1, (0, 2.1, 0), 'yellow', seg=32, scale=(1.75, 1.7, 2.15))
        for z in (-1.3, -0.45, 0.45):
            k = math.sqrt(1 - (z / 2.15) ** 2)
            ring_pts = [(math.cos(a * math.tau / 32) * 1.75 * k, math.sin(a * math.tau / 32) * 1.7 * k) for a in range(32)]
            band(m, ring_pts, 2.1, z, 0.17, 0.075)
        m.sphere(1.15, (0, 2.35, 2.35), 'yellow', seg=26)
        m.sphere(0.3, (0, 2.1, -2.12), 'cream', seg=10)
        for s in (-1, 1):
            m.sphere(0.21, (s * 0.8, 2.05, 3.16), 'pink', 'shiny', seg=10, scale=(1.1, 0.8, 0.5))
            m.cyl(0.055, 0.075, 0.85, (s * 0.5, 3.72, 2.55), 'navy', seg=8, rot=(0, 0, -s * 0.35), bevel=0.0)
            m.sphere(0.2, (s * 0.67, 4.2, 2.55), 'navy', seg=12)
            for z in (-0.9, 0.1, 1.1):
                capsule(m, 0.14, 0.42, (s * 0.98, 0.42, z), 'navy', rot=(0, 0, s * 0.25), seg=8)
                m.sphere(0.2, (s * 1.05, 0.18, z + 0.05), 'navy', seg=8, scale=(1, 0.75, 1.3))
        with m.node('key', (0, 2.1, -2.2)):
            m.cyl(0.13, 0.13, 0.7, (0, 2.1, -2.55), 'silver', 'shiny', seg=12, rot=FLAT, bevel=0.0)
            for s in (-1, 1):
                m.torus(0.36, 0.13, (s * 0.43, 2.1, -2.85), 'silver', 'shiny', seg=18, rseg=8)
        for s, side in ((-1, 'l'), (1, 'r')):
            with m.node('eye_' + side, (s * 0.42, 2.6, 3.25)):
                eye(m, 0.34, (s * 0.42, 2.6, 3.25), look=(-0.08 * s, -0.04))
                for a in (0.35, 0.8, 1.25):       # lashes
                    m.cyl(0.018, 0.03, 0.15, (s * (0.42 + math.sin(a) * 0.4), 2.6 + math.cos(a) * 0.42, 3.29), 'navy', seg=5, rot=(0, 0, -s * a), bevel=0.0)
            with m.node('wing_' + side, (s * 0.95, 3.35, 0.5)):
                m.sphere(1, (s * 2.4, 3.36, 0.5), 'white', 'shiny', seg=22, scale=(1.5, 0.09, 0.85))
                m.sphere(0.72, (s * 2.45, 3.385, 0.5), 'glass', 'shiny', seg=18, scale=(1.5, 0.125, 0.85))
                m.sphere(0.16, (s * 0.98, 3.35, 0.5), 'orange', seg=8)
        with m.node('brows', (0, 0, 0)):
            for s in (-1, 1):
                capsule(m, 0.07, 0.38, (s * 0.42, 3.06, 3.2), 'navy', rot=(0, 0, math.pi / 2 + s * 0.3), seg=8)
        with m.node('frown', (0, 0, 0)):
            smile(m, 0.2, 0.05, (0, 1.86, 3.42), up=False)
        with m.node('smile', (0, 0, 0)):
            smile(m, 0.32, 0.055, (0, 2.06, 3.46), seg=16)
        m.spare('smile')


def band(m, pts, y, z, half, up):
    """A soft stripe round a ball."""
    n = len(pts)
    rows = [(-half, 1.0), (-half * 0.75, 1 + up * 0.5), (0, 1 + up * 0.62), (half * 0.75, 1 + up * 0.5), (half, 1.0), (0, 0.93)]
    v = [(x * k, yy * k + y, z + dz) for dz, k in rows for x, yy in pts]
    f = [[a * n + i, a * n + (i + 1) % n, ((a + 1) % 6) * n + (i + 1) % n, ((a + 1) % 6) * n + i] for a in range(6) for i in range(n)]
    m.solid(v, f, col='navy', smooth_angle=80.0)


if __name__ == '__main__':
    tb.run_many({
        'gloopy': gloopy, 'sticky_gloopy': lambda m: gloopy(m, True), 'buzzbee': buzzbee, 'grumble_gear': grumble,
        'baron_gloop': baron, 'bubble_blower': blower, 'blower_button': blower_button, 'big_buzz': big_buzz,
    }, budget={'gloopy': 1900, 'sticky_gloopy': 2300, 'buzzbee': 2200, 'grumble_gear': 2800, 'baron_gloop': 7000, 'bubble_blower': 8000, 'blower_button': 800, 'big_buzz': 7000}, air=('buzzbee', 'grumble_gear'))

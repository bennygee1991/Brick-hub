"""Big Mop and Tick-Tock. Fussy and punctual, never frightening.

  big_mop_boss    joints head, brow (up when he is happy), eye_l eye_r, mouth, strand_0..strand_11 (each swishes from
                  its top), handle (twirls from the band); node spot (the ticklish swirl)
  tick_tock_boss  nodes door (hinged at the dial's left edge) carrying hands, pendulum (swings from its top),
                  key (on his back); joints eye_l eye_r, mouth, foot_l foot_r"""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _tower import FLAT, blush, both, eyes, joints, smile, soften, tube  # noqa: E402


def mop(m):
    n = 12
    ang = [math.tau * (i + 0.5) / n for i in range(n)]
    joints(m, {'head': (0, 1.2, 0), 'brow': (0, 2.62, 1.02), 'mouth': (0, 1.62, 1.12), 'handle': (0, 2.9, 0), **{f'strand_{i}': (math.sin(a) * 0.8, 1.55, math.cos(a) * 0.8) for i, a in enumerate(ang)}, **both({'eye': (0.36, 2.12, 1.0)})},
           brow='head', mouth='head', eye_l='head', eye_r='head', handle='head')
    tint = soften('silver', 'lilac', 0.45)
    with m.node('body'):
        with m.bone('head'):
            m.sphere(1.12, (0, 1.95, 0), 'silver', 'fabric', seg=20, scale=(1, 0.86, 1))
            # Locks lying over the top of the head, parted in the middle
            for k in range(m.d(10, 6)):
                a = math.tau * (k + 0.5) / m.d(10, 6)
                if math.cos(a) > 0.75:
                    continue
                s, c = math.sin(a), math.cos(a)
                tube(m, [(s * 0.4, 2.86, c * 0.4), (s * 0.85, 2.62, c * 0.85), (s * 1.12, 2.15, c * 1.12), (s * 1.16, 1.75, c * 1.16)], 0.17, 'silver' if k % 2 else tint, 'fabric', seg=6, r1=0.13, smooth=2)
            # A fringe over the forehead
            for x, y, r in ((-0.52, 2.72, 0.2), (0.5, 2.72, 0.2), (-0.2, 2.8, 0.2), (0.17, 2.82, 0.2)):
                m.sphere(r, (x, y, math.sqrt(max(0, 0.86 - x * x)) * 0.86), 'silver' if x < 0 else tint, 'fabric', seg=9, scale=(1.2, 0.8, 1))
            blush(m, 0.68, 1.78, 0.84, 0.16, 0.7, 'pink', bone='head')
            m.lathe([(0, 2.7), (0.66, 2.7), (0.72, 2.76), (0.66, 3.06), (0.58, 3.12), (0, 3.12)], (0, 0, 0), 'purple', seg=22, sharp=50)
            m.torus(0.7, 0.05, (0, 2.8, 0), 'lilac', seg=22, rseg=5, rot=FLAT)
        with m.bone('handle'):
            m.lathe([(0, 3.06), (0.26, 3.06), (0.24, 3.2), (0.155, 3.32), (0.15, 6.0), (0.2, 6.1), (0.2, 6.25), (0.12, 6.36), (0, 6.38)], (0, 0, 0), 'oak', 'toy', seg=14, sharp=50)
            for y in (4.95, 5.15, 5.35):
                m.cyl(0.185, 0.185, 0.12, (0, y, 0), 'wood', seg=14, bevel=0.03 if m.hi else 0)
        for i, a in enumerate(ang):
            with m.bone(f'strand_{i}'):
                for d, k in ((-0.13, 0), (0.13, 1)):
                    s, c = math.sin(a + d), math.cos(a + d)
                    out = 0.12 if k else 0.0
                    tube(m, [(s * 0.78, 1.6, c * 0.78), (s * (1.02 + out), 1.0, c * (1.02 + out)), (s * (1.14 + out), 0.45, c * (1.14 + out)), (s * (1.3 + out), 0.19, c * (1.3 + out))], 0.19, 'silver' if k else tint, 'fabric', seg=6, r1=0.15, smooth=2)
                    m.sphere(0.185, (s * (1.34 + out), 0.18, c * (1.34 + out)), 'lilac', 'fabric', seg=7)
        eyes(m, 0.36, 2.12, 0.98, 0.25, 0.3, seg=14)
        with m.bone('brow'):
            # One bushy eyebrow, so he looks fussy, not cross
            for x, y, r in ((-0.5, 2.44, 0.1), (-0.3, 2.49, 0.13), (-0.1, 2.47, 0.125), (0.1, 2.47, 0.125), (0.3, 2.49, 0.13), (0.5, 2.44, 0.1)):
                m.sphere(r, (x, y, 1.0 - abs(x) * 0.22), 'navy', 'toy', seg=8, scale=(1.25, 0.8, 0.8))
        with m.bone('mouth'):
            tube(m, [(-0.22, 1.58, 1.075), (-0.1, 1.65, 1.105), (0.02, 1.58, 1.11), (0.13, 1.65, 1.1), (0.24, 1.6, 1.07)], 0.035, 'ink', seg=5, smooth=2)
    with m.node('spot', (0, 1.05, 1.42)):
        for r, c, z in ((0.44, 'cream', 0), (0.33, 'pink', 0.035), (0.2, 'cream', 0.07), (0.1, 'pink', 0.1)):
            m.cyl(r, r, 0.06, (0, 1.05, 1.42 + z), c, seg=20, bevel=0, rot=FLAT)
    m.spare('spot')


def clock(m):
    joints(m, {'mouth': (0, 4.4, 0.85), **both({'eye': (0.27, 4.86, 0.82), 'foot': (0.62, 0.14, 0.7)})})
    trim = soften('wood', 'ink', 0.4)
    with m.node('body'):
        with m.bone('all'):
            m.box(2.4, 0.42, 1.6, (0, 0.37, 0), 'brick_dark', bevel=0.1)
            m.box(2.1, 0.14, 1.45, (0, 0.63, 0), 'oak', bevel=0.05)
            m.box(1.8, 3.0, 1.2, (0, 2.1, -0.05), 'wood', 'plank', bevel=0.1)
            # The window: a dark alcove in an oak frame, for the pendulum to swing in
            m.box(1.24, 2.5, 0.04, (0, 2.1, 0.55), trim, 'matte', bevel=0)
            for s in (1, -1):
                m.box(0.16, 2.72, 0.24, (0.68 * s, 2.1, 0.6), 'oak', bevel=0.045)
                m.box(1.5, 0.16, 0.24, (0, 2.1 + 1.33 * s, 0.6), 'oak', bevel=0.045)
                m.box(0.1, 2.3, 0.9, (0.9 * s, 2.1, -0.05), 'oak', bevel=0.04)
            m.box(2.5, 0.16, 1.62, (0, 3.66, 0), 'oak', bevel=0.06)
            m.box(2.24, 2.0, 1.36, (0, 4.72, -0.04), 'wood', 'plank', bevel=0.14)
            m.box(2.5, 0.16, 1.62, (0, 5.78, 0), 'oak', bevel=0.06)
            crown = [(-1.15, 0)] + [(-1.15 + 2.3 * k / 12, 0.12 + 0.62 * math.sin(math.pi * k / 12) ** 1.6) for k in range(13)] + [(1.15, 0)]
            m.prism(crown, 1.2, (0, 5.84, 0), 'brick_dark', bevel=0.06)
            m.sphere(0.17, (0, 6.62, 0.1), 'yellow', seg=12)
            for s in (1, -1):
                m.sphere(0.14, (1.02 * s, 6.0, 0.35), 'yellow', seg=10)
            # Behind the dial: a sunny yellow face
            m.torus(0.88, 0.09, (0, 4.7, 0.66), 'oak', seg=30, rseg=7)
            m.cyl(0.84, 0.84, 0.08, (0, 4.7, 0.65), 'yellow', seg=30, bevel=0, rot=FLAT)
            blush(m, 0.5, 4.56, 0.7, 0.12, 0.1, 'pink')
        eyes(m, 0.27, 4.84, 0.71, 0.2, 0.05, seg=14)
        smile(m, 0, 4.28, 0.71, 0.24, 0.04, wide=2.3, tilt=0)
        for n, s in (('l', 1), ('r', -1)):
            with m.bone(f'foot_{n}'):
                m.sphere(0.32, (0.62 * s, 0.15, 0.62), 'wood', seg=12, scale=(1, 0.52, 1.35))
    with m.node('door', (-0.85, 4.7, 0.78)):
        m.cyl(0.86, 0.86, 0.09, (0, 4.7, 0.8), 'cream', seg=30, bevel=0.03, rot=FLAT)
        for k in range(12):
            a = math.tau * k / 12
            big = k % 3 == 0
            m.sphere(0.072 if big else 0.045, (math.sin(a) * 0.68, 4.7 + math.cos(a) * 0.68, 0.85), 'ink', seg=8, scale=(1, 1, 0.4))
        with m.node('hands', (0, 4.7, 0.87)):
            m.box(0.09, 0.5, 0.035, (0, 4.92, 0.885), 'ink', bevel=0.015)
            m.box(0.07, 0.66, 0.035, (0.28, 4.8, 0.915), 'ink', bevel=0.015, rot=(0, 0, -1.2))
            m.sphere(0.075, (0, 4.7, 0.92), 'orange', seg=8, scale=(1, 1, 0.5))
    with m.node('pendulum', (0, 3.4, 0.66)):
        m.cyl(0.045, 0.045, 1.9, (0, 2.45, 0.66), 'orange', seg=8, bevel=0)
        m.cyl(0.36, 0.36, 0.1, (0, 1.42, 0.68), 'yellow', 'toy', seg=24, bevel=0.035, rot=FLAT)
        m.torus(0.22, 0.028, (0, 1.42, 0.735), 'orange', seg=18, rseg=5)
    with m.node('key', (0, 3.0, -0.95)):
        m.cyl(0.12, 0.12, 0.55, (0, 3.0, -0.9), 'orange', 'glow', seg=12, bevel=0, rot=FLAT)
        for s in (1, -1):
            m.torus(0.33, 0.12, (0.4 * s, 3.0, -1.22), 'yellow', 'glow', seg=18, rseg=8)
        m.sphere(0.17, (0, 3.0, -1.22), 'orange', 'glow', seg=10)


tb.run_many({'big_mop_boss': mop, 'tick_tock_boss': clock}, budget={'big_mop_boss': 7000, 'tick_tock_boss': 8000})

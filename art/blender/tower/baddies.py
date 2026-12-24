"""The eight mischief-makers of the first four floors. Cross at worst, never scary: big eyes and round corners.

Joints the game turns (src/games/tower/art.ts), besides eye_l eye_r (blink) and mouth:
  dust_bunny ear_l ear_r            grumble_pot lid, brow
  sock_snatcher seg_1..seg_3, head  flying_book cover_l cover_r (flap about z), ribbon
  ink_blot lobe_0..lobe_3           gear_bug shell (rolls about x), antenna_l antenna_r
  cuckoo_bird door, arm (pops out along z)      windup_mouse key (turns about z), ear_l ear_r, tail"""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _tower import FLAT, blush, both, eyes, joints, pout, smile, soften, tube  # noqa: E402

E = 10          # how smooth their eyes are (there may be six of them in a room)


def bunny(m):
    joints(m, {'mouth': (0, 0.37, 0.44), **both({'ear': (0.15, 0.82, -0.02), 'eye': (0.15, 0.56, 0.36)})})
    dark = soften('silver', 'lilac', 0.55)
    with m.node('body'):
        with m.bone('all'):
            m.sphere(0.42, (0, 0.45, 0), 'silver', 'matte', seg=14)
            # Tufts of fluff, lilac underneath, all round but clear of the face
            for a, y, r in ((1.35, 0.5, 0.19), (-1.35, 0.5, 0.19), (0.95, 0.2, 0.17), (-0.95, 0.2, 0.17), (2.3, 0.62, 0.2), (-2.3, 0.62, 0.2), (3.14, 0.4, 0.21), (2.4, 0.24, 0.18), (-2.4, 0.24, 0.18), (0, 0.13, 0.17)):
                k = math.sqrt(max(0.05, 1 - ((y - 0.45) / 0.46) ** 2)) * 0.36
                m.sphere(r, (math.sin(a) * k, y, math.cos(a) * k), dark if y < 0.3 else 'silver', 'matte', seg=8)
            m.sphere(0.15, (0.05, 0.86, 0.08), 'silver', 'matte', seg=8, scale=(1, 0.8, 1))
            m.sphere(0.055, (0, 0.47, 0.425), 'pink', seg=8, scale=(1.2, 0.9, 0.8))
            blush(m, 0.27, 0.45, 0.33, 0.06, 0.7, soften('silver', 'pink', 0.5))
        eyes(m, 0.15, 0.58, 0.355, 0.105, 0.3, seg=E)
        with m.bone('mouth'):
            m.sphere(0.042, (0, 0.365, 0.415), 'ink', seg=8, scale=(0.9, 1.1, 0.5))
        for n, s in (('l', 1), ('r', -1)):
            with m.bone(f'ear_{n}'):
                rot = (-0.12, 0, -0.26 * s)
                m.sphere(0.12, (0.22 * s, 1.08, -0.05), 'silver', 'matte', seg=10, scale=(0.95, 2.5, 0.6), rot=rot)
                m.sphere(0.075, (0.222 * s, 1.07, 0.0), 'pink', 'matte', seg=8, scale=(0.9, 2.5, 0.5), rot=rot)


def pot(m):
    joints(m, {'lid': (0, 0.93, -0.38), 'brow': (0, 0.76, 0.48), 'mouth': (0, 0.4, 0.53), **both({'eye': (0.18, 0.6, 0.46)})})
    with m.node('body'):
        with m.bone('all'):
            m.lathe([(0, 0.12), (0.3, 0.13), (0.46, 0.24), (0.545, 0.42), (0.55, 0.58), (0.5, 0.76), (0.44, 0.86), (0.48, 0.9), (0.48, 0.94), (0, 0.94)], (0, 0, 0), 'steel', seg=20, sharp=50)
            for s in (1, -1):
                m.torus(0.13, 0.045, (0.58 * s, 0.68, 0), 'slate', seg=12, rseg=6, rot=(0, 0, 0))
                m.sphere(0.12, (0.24 * s, 0.09, 0.16), 'slate', seg=8, scale=(1, 0.75, 1.25))
            blush(m, 0.34, 0.47, 0.43, 0.065, 0.7)
        with m.bone('lid'):
            m.lathe([(0, 0.95), (0.5, 0.95), (0.515, 0.985), (0.44, 1.06), (0.24, 1.13), (0, 1.15)], (0, 0, 0), 'slate', seg=20, sharp=50)
            m.sphere(0.095, (0, 1.2, 0), 'yellow', seg=10)
        eyes(m, 0.18, 0.6, 0.465, 0.115, 0.32, seg=E)
        with m.bone('brow'):
            for s in (1, -1):
                m.box(0.23, 0.065, 0.06, (0.18 * s, 0.75, 0.505), 'ink', bevel=0.024, rot=(0, 0.3 * s, 0.32 * s))
        pout(m, 0, 0.43, 0.54, 0.1, 0.02)


def sock(m):
    pts = [(0, 0.12, -0.02), (0, 0.34, -0.06), (0, 0.56, -0.05), (0, 0.76, 0.02), (0, 0.9, 0.12)]
    joints(m, {'seg_1': (0, 0.28, -0.05), 'seg_2': (0, 0.5, -0.05), 'seg_3': (0, 0.7, 0), 'head': (0, 0.82, 0.06), 'mouth': (0, 0.78, 0.44), **both({'eye': (0.14, 1.0, 0.36)})},
           seg_2='seg_1', seg_3='seg_2', head='seg_3', eye_l='head', eye_r='head', mouth='head')
    with m.node('body'):
        with m.bone('all'):
            # The ribbed cuff it stands on
            m.lathe([(0, 0), (0.3, 0.0), (0.33, 0.04), (0.33, 0.14), (0.29, 0.18), (0, 0.18)], (0, 0, 0), 'teal', 'matte', seg=16, sharp=60)
        cols = ('pink', 'cream')
        for i in range(8):
            t0, t1 = i / 8 * 4, (i + 1) / 8 * 4

            def at(t):
                k = min(3, int(t))
                f = t - k
                return [pts[k][j] * (1 - f) + pts[k + 1][j] * f for j in range(3)]
            a, b = at(t0), at(t1)
            lean = math.atan2(b[2] - a[2], b[1] - a[1])
            with m.bone(('all', 'seg_1', 'seg_2', 'seg_3')[min(3, i // 2)] if i > 1 else 'all'):
                r = 0.27
                h = math.dist(a, b)
                m.lathe([(0, -h / 2 - 0.03), (r - 0.02, -h / 2 - 0.02), (r + 0.012, 0), (r - 0.02, h / 2 + 0.02), (0, h / 2 + 0.03)], tuple((p + q) / 2 for p, q in zip(a, b)), cols[i % 2], 'matte', seg=14, sharp=80, rot=(lean, 0, 0))
        with m.bone('head'):
            m.sphere(0.3, (0, 0.95, 0.13), 'pink', 'matte', seg=14, scale=(1, 0.95, 1))
            m.sphere(0.27, (0, 0.88, 0.26), 'teal', 'matte', seg=14, scale=(1.04, 0.86, 0.95))
            m.sphere(0.13, (0, 1.17, -0.08), 'teal', 'matte', seg=8, scale=(1, 0.7, 1))
            blush(m, 0.2, 0.86, 0.45, 0.05, 0.7, soften('teal', 'white', 0.35))
        eyes(m, 0.135, 1.05, 0.355, 0.115, 0.25, seg=E, look=(0.6, 0))
        smile(m, 0.02, 0.775, 0.5, 0.1, 0.017, wide=1.9, tilt=-0.1)


def book(m):
    joints(m, {'ribbon': (0, -0.02, -0.4), 'mouth': (0, 0.2, 0.48), **both({'cover': (0.05, 0, 0), 'eye': (0.15, 0.36, 0.44)})})
    with m.node('body'):
        with m.bone('all'):
            m.cyl(0.075, 0.075, 0.86, (0, 0, 0), 'yellow', seg=12, rot=FLAT, bevel=0.02)
            # The block of pages in the middle stands up like a head
            m.box(0.52, 0.46, 0.12, (0, 0.3, 0.36), 'cream', bevel=0.05)
            m.box(0.58, 0.52, 0.06, (0, 0.3, 0.28), 'yellow', bevel=0.025)
            blush(m, 0.19, 0.22, 0.42, 0.045, 0.1)
        for n, s in (('l', 1), ('r', -1)):
            with m.bone(f'cover_{n}'):
                m.box(0.62, 0.055, 0.86, (0.36 * s, 0, 0), 'white', 'accent', bevel=0.024)
                for k in range(m.d(3, 1)):
                    m.box(0.5 - k * 0.05, 0.04, 0.74, (0.3 * s - 0.012 * k * s, 0.05 + 0.042 * k, 0), 'cream' if k % 2 == 0 else 'ivory', bevel=0.012, rot=(0, 0, 0.06 * k * s))
        eyes(m, 0.13, 0.36, 0.42, 0.105, 0.05, seg=E)
        smile(m, 0, 0.17, 0.43, 0.07, 0.013, tilt=0)
        with m.bone('ribbon'):
            m.box(0.09, 0.025, 0.42, (0.0, -0.06, -0.58), 'red', bevel=0.01, rot=(0.25, 0, 0))


def ink(m):
    joints(m, {'mouth': (0, 0.24, 0.52), **{f'lobe_{i}': (math.sin(a) * 0.3, 0.1, math.cos(a) * 0.3) for i, a in enumerate((0.95, 2.3, 3.98, 5.33))}, **both({'eye': (0.17, 0.44, 0.36)})})
    with m.node('body'):
        with m.bone('all'):
            m.lathe([(0, 0.0), (0.44, 0.0), (0.53, 0.05), (0.55, 0.14), (0.5, 0.3), (0.38, 0.48), (0.2, 0.6), (0.07, 0.68), (0, 0.72)], (0, 0, 0), 'plum', 'shiny', seg=20, sharp=80)
            m.sphere(0.1, (-0.22, 0.52, 0.19), 'lilac', 'shiny', seg=8, scale=(1.2, 0.7, 0.35), rot=(-0.7, -0.6, 0.4))
            m.sphere(0.04, (-0.34, 0.4, 0.23), 'lilac', 'shiny', seg=6, scale=(1, 1, 0.4), rot=(-0.4, -0.8, 0))
        for i, a in enumerate((0.95, 2.3, 3.98, 5.33)):
            with m.bone(f'lobe_{i}'):
                m.sphere(0.21, (math.sin(a) * 0.52, 0.07, math.cos(a) * 0.52), 'plum', 'shiny', seg=10, scale=(1, 0.42, 1))
        eyes(m, 0.17, 0.42, 0.4, 0.125, 0.3, mat='shiny', seg=E, tilt=-0.25)
        smile(m, 0, 0.16, 0.54, 0.12, 0.02, mat='shiny', tilt=-0.1, col='white')


def gearbug(m):
    joints(m, {'shell': (0, 0.52, -0.14), **both({'antenna': (0.1, 0.62, 0.42), 'eye': (0.14, 0.53, 0.5)}), 'mouth': (0, 0.34, 0.56), **{f'leg_{i}': (0.3 * (1 if i < 3 else -1), 0.2, 0.25 - 0.25 * (i % 3)) for i in range(6)}})
    side = (0, math.pi / 2, 0)
    with m.node('body'):
        with m.bone('all'):
            m.sphere(0.27, (0, 0.44, 0.33), 'slate', seg=12, scale=(1.05, 0.95, 0.9))
            m.box(0.66, 0.14, 0.72, (0, 0.2, -0.08), 'slate', bevel=0.06)
            blush(m, 0.21, 0.42, 0.5, 0.045, 0.5, 'pink')
        with m.bone('shell'):
            # A fat toothed wheel, turning on the beetle's back
            n = 10
            m.cyl(0.4, 0.4, 0.34, (0, 0.52, -0.14), 'orange', seg=16, bevel=0.05, rot=(0, 0, math.pi / 2))
            for k in range(n):
                a = math.tau * k / n
                m.box(0.3, 0.15, 0.17, (0, 0.52 + math.cos(a) * 0.43, -0.14 + math.sin(a) * 0.43), 'wood', bevel=0.045 if m.hi else 0, rot=(a, 0, 0))
            for s in (1, -1):
                m.cyl(0.16, 0.16, 0.05, (0.185 * s, 0.52, -0.14), 'yellow', seg=12, bevel=0, rot=(0, 0, math.pi / 2))
        eyes(m, 0.14, 0.53, 0.53, 0.115, 0.25, seg=E)
        smile(m, 0, 0.31, 0.565, 0.065, 0.014, tilt=0.35, col='cream')
        for n, s in (('l', 1), ('r', -1)):
            with m.bone(f'antenna_{n}'):
                tube(m, [(0.09 * s, 0.62, 0.42), (0.13 * s, 0.84, 0.48), (0.21 * s, 0.94, 0.56)], 0.02, 'slate', seg=5, smooth=2)
                m.sphere(0.052, (0.215 * s, 0.96, 0.57), 'yellow', seg=8)
        for i in range(6):
            s = 1 if i < 3 else -1
            z = 0.25 - 0.25 * (i % 3)
            with m.bone(f'leg_{i}'):
                m.sphere(0.1, (0.34 * s, 0.1, z - 0.06), 'slate', seg=7, scale=(1.1, 1.0, 1))


def cuckoo(m):
    joints(m, {'arm': (0, 0.5, 0.1), 'mouth': (0, 0.44, 0.42), 'door': (-0.2, 0.5, 0.27), **both({'eye': (0.085, 0.56, 0.36)})}, eye_l='arm', eye_r='arm', mouth='arm')
    with m.node('body'):
        with m.bone('all'):
            m.box(0.7, 0.62, 0.5, (0, 0.41, 0), 'wood', bevel=0.05, grid=2)
            m.box(0.76, 0.1, 0.56, (0, 0.1, 0), 'oak', bevel=0.035, grid=2)
            m.prism([(-0.36, 0), (0.36, 0), (0, 0.32)], 0.5, (0, 0.7, 0), 'wood', bevel=0.02)
            for s in (1, -1):
                m.box(0.6, 0.08, 0.66, (0.225 * s, 0.87, 0), 'terracotta', bevel=0.03, grid=2, rot=(0, 0, -0.727 * s))
            m.cyl(0.215, 0.215, 0.03, (0, 0.5, 0.25), 'cream', seg=16, bevel=0, rot=FLAT)
            m.cyl(0.175, 0.175, 0.03, (0, 0.5, 0.256), soften('wood', 'ink', 0.45), seg=18, bevel=0, rot=FLAT)
            m.sphere(0.055, (0, 0.88, 0.265), 'yellow', seg=8, scale=(1, 1, 0.5))
            for s in (1, -1):    # two little pine-shaped weights on cords
                m.cyl(0.012, 0.012, 0.16, (0.16 * s, 0.0, 0.1), 'slate', seg=4, bevel=0)
                m.sphere(0.055, (0.16 * s, -0.11 - 0.04 * s, 0.1), 'oak', seg=8, scale=(0.8, 1.5, 0.8))
        with m.bone('door'):
            m.cyl(0.17, 0.17, 0.035, (-0.37, 0.5, 0.32), 'teal', seg=12, bevel=0, rot=(math.pi / 2, 0, 0))
        with m.bone('arm'):
            for k in range(m.d(2, 1)):
                m.torus(0.06, 0.018, (0, 0.5, 0.1 + k * 0.06), 'silver', seg=8, rseg=4)
            m.sphere(0.165, (0, 0.5, 0.29), 'butter', seg=12, scale=(1, 1, 0.95))
            m.cone(0.055, 0.13, (0, 0.485, 0.475), 'orange', seg=8, rot=FLAT)
            m.sphere(0.045, (0, 0.67, 0.28), 'orange', seg=6, scale=(0.6, 1.3, 1))
            for s in (1, -1):
                m.sphere(0.08, (0.155 * s, 0.47, 0.27), soften('butter', 'orange', 0.35), seg=8, scale=(0.4, 0.8, 1.1), rot=(0.4, 0, 0))
            blush(m, 0.1, 0.45, 0.405, 0.032, 0.6, 'pink', bone='arm')
        eyes(m, 0.075, 0.56, 0.4, 0.062, 0.3, seg=E)


def windup(m):
    joints(m, {'key': (0, 0.52, -0.2), 'tail': (0, 0.24, -0.42), 'mouth': (0, 0.2, 0.42), **both({'ear': (0.2, 0.5, 0.08), 'eye': (0.12, 0.42, 0.32)})})
    with m.node('body'):
        with m.bone('all'):
            # A teardrop lying on its side: round behind, a pointy nose in front
            m.lathe([(0, -0.44), (0.17, -0.41), (0.28, -0.3), (0.325, -0.12), (0.31, 0.05), (0.25, 0.22), (0.16, 0.38), (0.08, 0.48), (0, 0.51)], (0, 0.3, 0), 'silver', 'toy', seg=16, rot=FLAT, sharp=80, scale=None)
            m.torus(0.322, 0.018, (0, 0.3, -0.12), 'slate', 'toy', seg=16, rseg=4)
            m.sphere(0.062, (0, 0.29, 0.52), 'pink', seg=8)
            for s in (1, -1):
                for z in (0.16, -0.22):
                    m.cyl(0.11, 0.11, 0.07, (0.2 * s, 0.11, z), 'slate', seg=10, bevel=0, rot=(0, 0, math.pi / 2))
            blush(m, 0.2, 0.26, 0.3, 0.045, 0.9, 'pink')
        with m.bone('key'):
            m.cyl(0.03, 0.03, 0.2, (0, 0.62, -0.2), 'orange', seg=8, bevel=0)
            for s in (1, -1):
                m.torus(0.1, 0.032, (0.1 * s, 0.77, -0.2), 'yellow', seg=10, rseg=5)
        for n, s in (('l', 1), ('r', -1)):
            with m.bone(f'ear_{n}'):
                m.cyl(0.155, 0.155, 0.05, (0.24 * s, 0.6, 0.06), 'silver', 'toy', seg=12, bevel=0, rot=(math.pi / 2 - 0.15, 0, -0.2 * s))
                m.cyl(0.105, 0.105, 0.02, (0.243 * s, 0.605, 0.092), 'pink', 'toy', seg=10, bevel=0, rot=(math.pi / 2 - 0.15, 0, -0.2 * s))
        eyes(m, 0.115, 0.44, 0.3, 0.085, 0.45, seg=E, tilt=-0.3)
        smile(m, 0, 0.18, 0.44, 0.05, 0.011, tilt=0.5)
        with m.bone('tail'):
            tube(m, [(0, 0.24, -0.42), (0.03, 0.2, -0.56), (0.12, 0.3, -0.64), (0.06, 0.4, -0.7), (-0.05, 0.33, -0.76), (0.0, 0.24, -0.84)], 0.02, 'slate', seg=5, smooth=2)


tb.run_many({'dust_bunny': bunny, 'grumble_pot': pot, 'sock_snatcher': sock, 'flying_book': book, 'ink_blot': ink, 'gear_bug': gearbug, 'cuckoo_bird': cuckoo, 'windup_mouse': windup},
            budget={'dust_bunny': 2000, 'grumble_pot': 2000, 'sock_snatcher': 1800, 'flying_book': 1500, 'ink_blot': 1200, 'gear_bug': 2000, 'cuckoo_bird': 1800, 'windup_mouse': 1600})

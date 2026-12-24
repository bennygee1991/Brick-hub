"""Wick, Shuffle, Mrs Teacup and Bramble.

Joints the game turns (src/games/tower/art.ts):
  wick_hero       arm_l arm_r (shoulders: swing about x, lift about z), foot_l foot_r, eye_l eye_r (blink: scale y),
                  mouth; nodes flame and flame_blue (stretch and sway from their base); marks hat_socket, light
  shuffle_spirit  band_0..band_4 (fold: move and scale y), cap_top, cap_bottom, tassel, hand_l hand_r, eyes, mouth
  mrs_teacup      cup (rocks on the saucer) carrying tea, eyes, mouth, arm_l arm_r; nodes steam_0..steam_2
  bramble_mouse   head (nods) carrying ears, eyes; arm_l arm_r; hammer (at the grip); tail"""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _tower import FLAT, blush, both, eyes, flame, joints, smile, soften, tube  # noqa: E402


def wick(m):
    H = 0.9
    joints(m, {**both({'eye': (0.165, 0.56, 0.4), 'arm': (0.42, 0.5, 0.02), 'foot': (0.19, 0.08, 0.1)}), 'mouth': (0, 0.38, 0.43)})
    with m.node('body'):
        with m.bone('all'):
            m.lathe([(0, 0.05), (0.38, 0.05), (0.45, 0.1), (0.462, 0.2), (0.44, 0.5), (0.425, 0.8), (0.405, H - 0.02), (0.35, H + 0.05), (0.24, H + 0.095), (0, H + 0.11)], (0, 0, 0), 'cream', 'toy', seg=30, sharp=70)
            # Drips of wax, each ending in a fat blob
            for a, ln in ((0.0, 0.13), (1.02, 0.3), (1.8, 0.17), (2.55, 0.38), (3.35, 0.22), (4.2, 0.36), (5.1, 0.22)):
                sx, cz = math.sin(a), math.cos(a)
                r = 0.425
                tube(m, [(sx * 0.33, H + 0.045, cz * 0.33), (sx * r * 0.97, H - 0.005, cz * r * 0.97), (sx * (r + 0.005), H - 0.1, cz * (r + 0.005)), (sx * (r + 0.01), H - ln, cz * (r + 0.01))], 0.055, 'ivory', seg=8, r1=0.058, smooth=2)
                m.sphere(0.078, (sx * (r + 0.012), H - ln - 0.02, cz * (r + 0.012)), 'ivory', seg=10, scale=(1, 1.15, 1))
            # Sweet-shop stripes winding round the sides and the back, clear of the face
            for i, c in enumerate(('pink', 'sky', 'yellow', 'pink')):
                n = m.d(14, 8)
                V, F = [], []
                for k in range(n + 1):
                    t = k / n
                    a, y = 0.9 + i * 0.96 + t * 1.6, 0.15 + t * 0.6
                    rr = 0.462 - max(0, y - 0.2) * 0.062
                    w = 0.052 * math.sin(math.pi * min(1, 0.12 + 2.2 * min(t, 1 - t)) / 2)
                    for dy, dr in ((-w, 0.0), (-w * 0.6, 0.014), (w * 0.6, 0.014), (w, 0.0)):
                        V.append((math.sin(a) * (rr + dr), y + dy, math.cos(a) * (rr + dr)))
                    if k:
                        b = (k - 1) * 4
                        F += [[b + j, b + 4 + j, b + 5 + j, b + 1 + j] for j in range(3)]
                m.strip(V, F, c)
            blush(m, 0.27, 0.45, 0.375, 0.07, 0.62)
            m.lathe([(0, H + 0.08), (0.036, H + 0.09), (0.03, H + 0.2), (0, H + 0.21)], (0, 0, 0), 'wood', seg=8)
        eyes(m, 0.165, 0.56, 0.39, 0.115, 0.3, seg=14)
        smile(m, 0, 0.335, 0.437, 0.095, wide=2.3, tilt=0)
        for n, s in (('l', 1), ('r', -1)):
            with m.bone(f'arm_{n}'):
                m.sphere(0.088, (0.475 * s, 0.42, 0.03), 'cream', seg=12, scale=(0.9, 1.5, 0.95), rot=(0, 0, 0.35 * s))
            with m.bone(f'foot_{n}'):
                m.sphere(0.15, (0.19 * s, 0.07, 0.12), 'ivory', seg=12, scale=(1, 0.6, 1.35))
    for name, o, i in (('flame', 'orange', 'yellow'), ('flame_blue', 'blue', 'glass')):
        with m.node(name, (0, H + 0.17, 0)):
            flame(m, (0, H + 0.13, 0), 0.92, 0.33, o, i, seg=18)
    m.spare('flame_blue')
    m.marker('hat_socket', (0, H + 0.1, 0))
    m.marker('light', (0, H + 0.5, 0))


def shuffle(m):
    R, A = 0.6, 0.62           # half as wide, half as tall
    n, wrap = 5, 0.0
    at = {f'band_{i}': (0, -A + (i + 0.5) * 2 * A / n, 0) for i in range(n)}
    joints(m, {**at, 'cap_top': (0, A, 0), 'cap_bottom': (0, -A, 0), 'tassel': (0, -A - 0.12, 0), 'mouth': (0, -0.14, 0.6), **both({'eye': (0.19, 0.12, 0.55), 'hand': (0.6, -0.04, 0.05)})}, tassel='cap_bottom')
    w = lambda y: R * math.sqrt(max(0.0, 1 - (y / (A * 1.13)) ** 2))  # noqa: E731
    with m.node('body'):
        for i in range(n):
            y0, y1 = -A + i * 2 * A / n, -A + (i + 1) * 2 * A / n
            with m.bone(f'band_{i}'):
                k = [0, 0.2, 0.5, 0.8, 1] if m.hi else [0, 0.5, 1]
                prof = [(w(y0 + (y1 - y0) * t) * (0.965 if t in (0, 1) else 1.0 if t != 0.5 else 1.018), y0 + (y1 - y0) * t) for t in k]
                m.lathe(prof, (0, 0, 0), 'butter', 'glow', seg=20, sharp=60, ends=(False, False))
                if i:
                    m.torus(w(y0) * 0.985, 0.022, (0, y0, 0), 'orange', 'toy', seg=20, rseg=4, rot=FLAT)
        with m.bone('cap_top'):
            m.lathe([(0, A - 0.06), (0.27, A - 0.06), (0.29, A - 0.02), (0.22, A + 0.09), (0.12, A + 0.12), (0, A + 0.12)], (0, 0, 0), 'plum', seg=16, sharp=50)
            m.torus(0.1, 0.028, (0, A + 0.2, 0), 'plum', seg=12, rseg=5)
        with m.bone('cap_bottom'):
            m.lathe([(0, -A - 0.12), (0.12, -A - 0.12), (0.22, -A - 0.09), (0.29, -A + 0.02), (0.27, -A + 0.06), (0, -A + 0.06)], (0, 0, 0), 'plum', seg=16, sharp=50)
        with m.bone('tassel'):
            m.sphere(0.075, (0, -A - 0.16, 0), 'lilac', seg=10)
            for a in (0.4, 2.5, 4.6):
                x, z = math.sin(a) * 0.05, math.cos(a) * 0.05
                tube(m, [(x * 0.5, -A - 0.18, z * 0.5), (x, -A - 0.3, z), (x * 1.5, -A - 0.44, z * 1.5)], 0.034, 'lilac', seg=5, r1=0.042, smooth=2)
        eyes(m, 0.19, 0.12, 0.535, 0.125, 0.3, look=(1.0, 0.1), seg=12)
        smile(m, 0.03, -0.235, 0.59, 0.17, 0.026, wide=2.1, tilt=0.12)
        with m.bone('band_2'):
            blush(m, 0.36, -0.04, 0.465, 0.075, 0.65, soften('butter', 'pink', 0.55))
        for nme, s in (('l', 1), ('r', -1)):
            with m.bone(f'hand_{nme}'):
                m.box(0.2, 0.13, 0.05, (0.68 * s, -0.02, 0.08), 'butter', 'toy', bevel=0.024, rot=(0, -0.3 * s, 0.3 * s))
                m.box(0.14, 0.12, 0.05, (0.81 * s, 0.05, 0.12), 'butter', 'toy', bevel=0.024, rot=(0, -0.7 * s, 0.7 * s))
    m.marker('light', (0, 0, 0))


def teacup(m):
    joints(m, {'cup': (0, 0.12, 0), 'mouth': (0, 0.46, 0.7), **both({'eye': (0.2, 0.7, 0.68), 'arm': (0.7, 0.5, 0.18)})}, mouth='cup', eye_l='cup', eye_r='cup', arm_l='cup', arm_r='cup')
    cup = [(0.0, 0.14), (0.36, 0.14), (0.42, 0.18), (0.46, 0.26), (0.6, 0.42), (0.71, 0.62), (0.77, 0.84), (0.8, 1.06), (0.79, 1.1), (0.75, 1.1), (0.73, 1.02), (0.72, 0.99)]
    r_at = lambda y: 0.46 + (0.77 - 0.46) * math.sin(math.pi / 2 * min(1, max(0, (y - 0.26) / 0.62)))  # noqa: E731
    with m.node('body'):
        with m.bone('all'):
            m.lathe([(0, 0.02), (0.5, 0.0), (0.62, 0.03), (0.92, 0.11), (1.0, 0.16), (0.99, 0.19), (0.93, 0.18), (0.6, 0.1), (0.42, 0.1), (0, 0.1)], (0, 0, 0), 'white', seg=22, sharp=60)
            m.torus(0.965, 0.026, (0, 0.185, 0), 'sky', seg=22, rseg=4, rot=FLAT)
        with m.bone('cup'):
            m.lathe(cup, (0, 0, 0), 'sky', seg=22, sharp=70, ends=(True, False))
            m.cyl(0.725, 0.725, 0.02, (0, 0.99, 0), 'oak', seg=22, bevel=0)
            m.torus(0.24, 0.07, (-0.88, 0.62, -0.02), 'sky', seg=14, rseg=6, arc=math.tau)
            m.torus(0.775, 0.03, (0, 1.1, 0), 'white', seg=22, rseg=5, rot=FLAT)
            # Dots like painted roses, round the sides and the back
            for a, y in ((1.25, 0.5), (1.75, 0.82), (2.35, 0.5), (2.9, 0.82), (3.5, 0.5), (4.05, 0.82), (5.05, 0.5)):
                r = r_at(y)
                m.sphere(0.075, (math.sin(a) * r, y, math.cos(a) * r), 'pink', seg=7, scale=(1, 1, 0.3), rot=(-0.35, a, 0))
            blush(m, 0.36, 0.55, 0.555, 0.085, 0.6, 'pink')
            for s in (1, -1):
                m.torus(0.155, 0.02, (0.2 * s, 0.7, 0.755), 'silver', seg=14, rseg=4, rot=(0.1, 0.24 * s, 0))
            m.cyl(0.016, 0.016, 0.1, (0, 0.715, 0.8), 'silver', seg=6, bevel=0, rot=(0, 0, math.pi / 2))
        eyes(m, 0.2, 0.7, 0.675, 0.105, 0.24, seg=12)
        smile(m, 0, 0.42, 0.665, 0.11, 0.02, wide=2.1, tilt=-0.35)
        for n, s in (('l', 1), ('r', -1)):
            with m.bone(f'arm_{n}'):
                tube(m, [(0.64 * s, 0.52, 0.2), (0.82 * s, 0.42, 0.34), (0.8 * s, 0.36, 0.54)], 0.062, 'sky', seg=6, r1=0.058, smooth=2)
                m.sphere(0.088, (0.78 * s, 0.37, 0.58), 'sky', seg=10)
    for i, (x, z, h) in enumerate(((-0.28, 0.05, 0.0), (0.02, -0.12, 0.1), (0.3, 0.06, 0.03))):
        with m.node(f'steam_{i}', (x, 1.12, z)):
            b = 1.16 + h
            tube(m, [(x, b, z), (x + 0.07, b + 0.1, z), (x, b + 0.22, z), (x - 0.06, b + 0.33, z), (x + 0.01, b + 0.44, z)], 0.03, 'white', 'glow', seg=5, r1=0.014, smooth=2)


def bramble(m):
    joints(m, {'head': (0, 0.9, 0), 'nose': (0, 1.05, 0.33), 'hammer': (-0.52, 0.52, 0.3), 'tail': (0, 0.2, -0.36), **both({'ear': (0.2, 1.32, -0.02), 'eye': (0.13, 1.14, 0.27), 'arm': (0.33, 0.74, 0.02)})},
           ear_l='head', ear_r='head', eye_l='head', eye_r='head', nose='head', hammer='arm_r')
    fur = 'stone'
    with m.node('body'):
        with m.bone('all'):
            m.lathe([(0, 0.06), (0.3, 0.07), (0.4, 0.2), (0.42, 0.38), (0.36, 0.6), (0.26, 0.8), (0.2, 0.92), (0, 0.95)], (0, 0, 0), fur, seg=20, sharp=80)
            for s in (1, -1):
                m.sphere(0.13, (0.18 * s, 0.07, 0.16), 'pink', seg=10, scale=(1, 0.6, 1.4))
            # A leather apron with a pocket, tied behind
            ap = []
            nx, ny = m.d(8, 5), m.d(5, 3)
            for j in range(ny + 1):
                y = 0.14 + 0.5 * j / ny
                r = 0.405 + 0.03 * math.sin(math.pi * j / ny) - max(0, y - 0.42) * 0.28
                w = 1.02 - 0.32 * (j / ny) ** 3
                ap += [(math.sin(w * (2 * i / nx - 1)) * r * 1.03, y, math.cos(w * (2 * i / nx - 1)) * r * 1.05) for i in range(nx + 1)]
            m.strip(ap, [[j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i] for j in range(ny) for i in range(nx)], 'wood', 'matte')
            m.box(0.28, 0.17, 0.05, (0, 0.32, 0.445), 'oak', 'matte', bevel=0.022)

        with m.bone('head'):
            m.sphere(0.33, (0, 1.12, 0), fur, seg=20, scale=(1, 0.95, 0.95))
            m.sphere(0.14, (0, 1.02, 0.24), soften('stone', 'cream', 0.55), seg=12, scale=(1.15, 0.8, 0.8))
            for s in (1, -1):
                for k in range(m.d(3, 0)):
                    m.cyl(0.007, 0.01, 0.24, (0.23 * s, 1.03 - 0.035 * (k - 1), 0.3), 'slate', seg=4, bevel=0, rot=(0, -0.35 * s, (math.pi / 2 + (k - 1) * 0.22 * s)))
            blush(m, 0.2, 1.02, 0.235, 0.05, 0.7, 'pink')
        with m.bone('nose'):
            m.sphere(0.055, (0, 1.06, 0.355), 'pink', seg=9, scale=(1.15, 0.9, 0.8))
        for n, s in (('l', 1), ('r', -1)):
            with m.bone(f'ear_{n}'):
                m.sphere(0.2, (0.28 * s, 1.42, -0.03), fur, seg=16, scale=(1, 1, 0.32), rot=(0, 0.25 * s, 0))
                m.sphere(0.135, (0.285 * s, 1.415, 0.015), 'pink', seg=14, scale=(1, 1, 0.25), rot=(0, 0.25 * s, 0))
            with m.bone(f'arm_{n}'):
                tube(m, [(0.29 * s, 0.72, 0.04), (0.45 * s, 0.6, 0.12), (0.5 * s, 0.53, 0.26)], 0.075, fur, seg=8, r1=0.068)
                m.sphere(0.085, (0.52 * s, 0.52, 0.3), 'pink', seg=10)
        eyes(m, 0.13, 1.15, 0.265, 0.085, 0.3)
        smile(m, 0, 0.945, 0.335, 0.055, 0.011, wide=2.2, tilt=0.2, bone='head')
        with m.bone('hammer'):
            m.cyl(0.032, 0.036, 0.62, (-0.52, 0.68, 0.32), 'oak', seg=8, bevel=0.01)
            m.box(0.2, 0.17, 0.36, (-0.52, 1.02, 0.32), 'steel', 'toy', bevel=0.035)
            m.box(0.215, 0.185, 0.07, (-0.52, 1.02, 0.36), 'silver', 'toy', bevel=0.02) if m.hi else None
        with m.bone('tail'):
            tube(m, [(0, 0.2, -0.34), (0.05, 0.12, -0.55), (0.2, 0.14, -0.7), (0.32, 0.27, -0.66), (0.3, 0.38, -0.55)], 0.045, 'pink', seg=7, r1=0.018)


tb.run_many({'wick_hero': wick, 'shuffle_spirit': shuffle, 'mrs_teacup': teacup, 'bramble_mouse': bramble},
            budget={'wick_hero': 5000, 'shuffle_spirit': 3000, 'mrs_teacup': 3500, 'bramble_mouse': 3500})

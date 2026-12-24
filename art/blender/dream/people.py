"""Dream House's people: Pom-Pom, the three neighbours and the three pets.
Real toy sizes; the game makes the neighbours as tall as the children's animals.
Nodes the game moves: head, eye_l, eye_r (blink), arm_l, arm_r, leg_l, leg_r (or leg_fl, leg_fr, leg_bl, leg_br), and
Pom-Pom tuft, hand_l, hand_r, foot_l, foot_r; Lulu bag; Barnaby ear_l, ear_r, cupcake; Mr Bumble antenna_l, antenna_r,
wing_l, wing_r; kitten tail, tail_2, tail_3; puppy ear_l, ear_r, tail; bunny ear_l, ear_r, tail, nose. Marker: sparkle."""
import math
from _dream import FLAT, tb


def eyes(m, x, y, z, r=0.045, turn=0.2, seg=12):
    """Big glossy eyes, each in a node of its own so that it can blink."""
    for s, n in ((-1, 'eye_l'), (1, 'eye_r')):
        with m.node(n, (s * x, y, z)):
            m.sphere(r, (s * x, y, z), 'white', 'shiny', seg=m.d(seg, 8), scale=(0.9, 1.08, 0.55), rot=(0, s * turn, 0))
            m.sphere(r * 0.74, (s * (x + r * 0.05), y - r * 0.02, z + r * 0.3), 'ink', 'shiny', seg=m.d(seg, 8), scale=(0.88, 1.08, 0.5), rot=(0, s * turn, 0))
            m.sphere(r * 0.24, (s * x + r * 0.22, y + r * 0.34, z + r * 0.62), 'white', 'shiny', seg=6, scale=(1, 1, 0.6))


def cheeks(m, x, y, z, r=0.03, turn=0.6):
    for s in (-1, 1):
        m.sphere(r, (s * x, y, z), 'pink', 'fabric', seg=m.d(8, 6), scale=(1.2, 0.8, 0.35), rot=(0, s * turn, 0))


def smile(m, y, z, r=0.03, thick=0.007):
    m.torus(r, thick, (0, y, z), 'ink', 'toy', seg=m.d(8, 5), rseg=5, arc=math.pi, rot=(0, 0, math.pi))


def limb(m, a, b, r, col, mat='toy', end=0.9):
    """A stubby round-ended limb from a to b."""
    d = [b[j] - a[j] for j in range(3)]
    L = math.sqrt(sum(x * x for x in d)); d = [x / L for x in d]
    ref = (1, 0, 0) if abs(d[0]) < 0.8 else (0, 0, 1)
    u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]
    k = math.sqrt(sum(x * x for x in u)); u = [x / k for x in u]
    v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]
    n = m.d(9, 6)
    e = r * end
    caps = m.d((0.35, 0.95), (0.6,))
    rings = [(-r * math.cos(c), r * math.sin(c)) for c in caps] + [(0, r), (L, e)] + [(L + e * math.cos(c), e * math.sin(c)) for c in caps[::-1]]
    verts = [tuple(a[j] - d[j] * r for j in range(3))]
    for h, q in rings:
        verts += [tuple(a[j] + d[j] * h + (u[j] * math.cos(t) + v[j] * math.sin(t)) * q for j in range(3)) for t in (math.tau * i / n for i in range(n))]
    verts.append(tuple(b[j] + d[j] * e for j in range(3)))
    N = len(rings)
    faces = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    for k in range(N - 1):
        faces += [(1 + k * n + i, 1 + k * n + (i + 1) % n, 1 + (k + 1) * n + (i + 1) % n, 1 + (k + 1) * n + i) for i in range(n)]
    faces += [(len(verts) - 1, 1 + (N - 1) * n + i, 1 + (N - 1) * n + (i + 1) % n) for i in range(n)]
    m.solid(verts, faces, (0, 0, 0), col, mat)


def pompom(m):
    fur = dict(col='peach', mat='fabric')
    m.sphere(0.27, (0, 0.33, 0), **fur, seg=m.d(20, 12), scale=(1, 0.94, 0.94))
    # A soft scalloped edge all round
    n = m.d(18, 10)
    for i in range(n):
        a = math.tau * (i + 0.5) / n
        x, z = math.cos(a), math.sin(a)
        if z < 0.5:
            m.sphere(0.075, (x * 0.255, 0.31 + 0.05 * math.sin(i * 2.4), z * 0.235), **fur, seg=m.d(8, 6))
    for x, y, z in ((-0.13, 0.52, -0.02), (0.13, 0.52, -0.02), (0, 0.5, -0.15), (0, 0.55, 0.06)):
        m.sphere(0.085, (x, y, z), **fur, seg=m.d(8, 6))
    eyes(m, 0.105, 0.37, 0.24, 0.066)
    cheeks(m, 0.185, 0.295, 0.215, 0.036); smile(m, 0.31, 0.262, 0.032)
    with m.node('tuft', (0, 0.58, 0)):
        for i in range(m.d(8, 6)):
            k = i / (m.d(8, 6) - 1)
            a = k * 4.4
            m.sphere(0.05 - 0.022 * k, (math.sin(a) * 0.05 * k * 1.6, 0.6 + 0.15 * math.sin(min(k * 2.0, 1.57)) - 0.05 * max(0, k - 0.75), 0.06 * k * math.cos(a * 0.6)), 'pink', 'fabric', seg=m.d(8, 6))
    for s, f, h in ((-1, 'foot_l', 'hand_l'), (1, 'foot_r', 'hand_r')):
        with m.node(f, (s * 0.11, 0.07, 0.02)):
            m.sphere(0.085, (s * 0.11, 0.05, 0.06), 'pink', 'fabric', seg=m.d(10, 7), scale=(1, 0.6, 1.35))
        with m.node(h, (s * 0.26, 0.3, 0.06)):
            m.sphere(0.052, (s * 0.3, 0.27, 0.1), 'pink', 'fabric', seg=m.d(8, 6))
    m.marker('sparkle', (0, 0.85, 0))


def nb_lulu(m):
    wool = dict(col='white', mat='fabric')
    m.sphere(0.17, (0, 0.38, 0), **wool, seg=m.d(12, 8))
    for y, n, r in ((0.29, 6, 0.09), (0.4, 7, 0.095), (0.49, 4, 0.08)):
        for i in range(n if m.hi else n - 1):
            a = math.tau * (i + (0.5 if y == 0.4 else 0)) / (n if m.hi else n - 1)
            R = 0.13 if y < 0.45 else 0.08
            m.sphere(r, (math.cos(a) * R, y, math.sin(a) * R * 0.9), **wool, seg=m.d(8, 6))
    for s, a, l in ((-1, 'arm_l', 'leg_l'), (1, 'arm_r', 'leg_r')):
        with m.node(l, (s * 0.09, 0.24, 0)):
            limb(m, (s * 0.09, 0.22, 0), (s * 0.09, 0.1, 0.01), 0.055, 'peach')
            m.cyl(0.06, 0.068, 0.08, (s * 0.09, 0.04, 0.015), 'oak', seg=m.d(10, 7), bevel=0.015)
        with m.node(a, (s * 0.19, 0.46, 0.02)):
            limb(m, (s * 0.2, 0.45, 0.03), (s * 0.29, 0.31, 0.07), 0.046, 'peach')
            m.sphere(0.05, (s * 0.3, 0.285, 0.075), 'oak', seg=m.d(8, 6))
            if s > 0:
                with m.node('bag', (0.29, 0.34, 0.07)):
                    m.torus(0.05, 0.01, (0.31, 0.27, 0.09), 'pink', seg=m.d(12, 8), rseg=5)
                    m.box(0.15, 0.12, 0.07, (0.31, 0.19, 0.09), 'pink', bevel=0.028)
                    m.sphere(0.018, (0.31, 0.205, 0.13), 'butter', 'shiny', seg=6)
    with m.node('head', (0, 0.55, 0)):
        m.sphere(0.195, (0, 0.7, 0.02), 'peach', 'toy', seg=m.d(18, 11), scale=(1, 0.95, 0.9))
        for x, y, z in ((0, 0.88, 0.05), (-0.1, 0.86, 0.04), (0.1, 0.86, 0.04), (-0.16, 0.78, -0.02), (0.16, 0.78, -0.02), (0, 0.87, -0.08), (-0.1, 0.8, -0.12), (0.1, 0.8, -0.12), (0, 0.72, -0.15), (-0.13, 0.68, -0.1), (0.13, 0.68, -0.1)):
            m.sphere(0.078, (x, y, z), **wool, seg=m.d(8, 6))
        for s in (-1, 1):
            m.sphere(0.065, (s * 0.225, 0.71, 0), 'peach', seg=m.d(9, 6), scale=(1.35, 0.55, 0.6), rot=(0, 0, s * -0.45))
            m.sphere(0.036, (s * 0.24, 0.703, 0.028), 'pink', seg=6, scale=(1.35, 0.5, 0.4), rot=(0, 0, s * -0.45))
        eyes(m, 0.078, 0.71, 0.18, 0.046)
        cheeks(m, 0.135, 0.65, 0.155); smile(m, 0.655, 0.192, 0.024, 0.006)
        m.sphere(0.017, (0, 0.672, 0.196), 'pink', seg=6, scale=(1.3, 0.8, 0.7))
        # A bow in the wool
        for s in (-1, 1):
            m.sphere(0.036, (0.14 + s * 0.035, 0.88 - s * 0.012, 0.09), 'pink', 'fabric', seg=m.d(8, 6), scale=(1.15, 0.8, 0.6), rot=(0, 0, -0.3))
        m.sphere(0.018, (0.14, 0.88, 0.108), 'pink', seg=6)


def cupcake(m, at):
    x, y, z = at
    m.cyl(0.052, 0.036, 0.06, (x, y, z), 'peach', seg=m.d(12, 8), bevel=0.008)
    for dy, r in ((0.042, 0.055), (0.075, 0.038)):
        m.sphere(r, (x, y + dy, z), 'pink', seg=m.d(10, 7), scale=(1, 0.6, 1))
    m.sphere(0.018, (x, y + 0.106, z), 'red', 'shiny', seg=6)


def nb_barnaby(m):
    fur = dict(col='oak', mat='fabric')
    m.sphere(0.19, (0, 0.36, 0), **fur, seg=m.d(16, 10), scale=(0.95, 1.15, 0.85))
    # The apron follows his tummy
    m.sphere(0.185, (0, 0.345, 0.022), 'mint', 'fabric', seg=m.d(16, 10), scale=(0.86, 1.02, 0.86))
    m.box(0.13, 0.075, 0.02, (0, 0.33, 0.181), 'white', 'fabric', bevel=0.008)
    for s in (-1, 1):
        m.sphere(0.034, (s * 0.04, 0.4, -0.165), 'mint', 'fabric', seg=6, scale=(1.3, 0.8, 0.6))
    m.sphere(0.05, (0, 0.27, -0.17), 'cream', 'fabric', seg=m.d(8, 6))
    for s, a, l in ((-1, 'arm_l', 'leg_l'), (1, 'arm_r', 'leg_r')):
        with m.node(l, (s * 0.09, 0.2, 0)):
            limb(m, (s * 0.09, 0.17, 0), (s * 0.09, 0.08, 0), 0.058, **fur)
            m.sphere(0.07, (s * 0.09, 0.045, 0.04), **fur, seg=m.d(9, 6), scale=(0.9, 0.62, 1.4))
        with m.node(a, (s * 0.17, 0.46, 0.02)):
            b = (s * 0.26, 0.33, 0.1) if s < 0 else (0.23, 0.38, 0.17)
            limb(m, (s * 0.175, 0.45, 0.03), b, 0.047, **fur)
            if s > 0:
                with m.node('cupcake', (0.235, 0.43, 0.2)):
                    cupcake(m, (0.235, 0.46, 0.2))
    with m.node('head', (0, 0.53, 0)):
        m.sphere(0.195, (0, 0.68, 0.01), **fur, seg=m.d(18, 11), scale=(1, 0.95, 0.92))
        for s in (-1, 1):
            m.sphere(0.055, (s * 0.038, 0.63, 0.17), 'cream', 'fabric', seg=m.d(9, 6), scale=(1, 0.82, 0.7))
        m.sphere(0.024, (0, 0.665, 0.208), 'pink', 'shiny', seg=m.d(8, 6), scale=(1.25, 0.9, 0.8))
        eyes(m, 0.085, 0.725, 0.165, 0.046)
        cheeks(m, 0.145, 0.655, 0.14)
        # Hat first, ears either side of it
        m.cyl(0.085, 0.08, 0.08, (0, 0.88, 0.03), 'white', 'fabric', seg=m.d(14, 9), bevel=0.012)
        for x, z in ((-0.05, 0.03), (0.05, 0.03), (0, -0.02), (0, 0.08)):
            m.sphere(0.065, (x, 0.945, z), 'white', 'fabric', seg=m.d(8, 6))
        for s, n in ((-1, 'ear_l'), (1, 'ear_r')):
            with m.node(n, (s * 0.12, 0.83, -0.02)):
                m.sphere(0.052, (s * 0.14, 0.95, -0.02), **fur, seg=m.d(10, 7), scale=(0.95, 2.7, 0.6), rot=(0, 0, s * -0.16))
                m.sphere(0.032, (s * 0.141, 0.95, 0.004), 'pink', 'fabric', seg=m.d(8, 6), scale=(0.85, 3.0, 0.5), rot=(0, 0, s * -0.16))
                if s > 0:
                    m.sphere(0.046, (0.19, 1.07, 0.0), **fur, seg=m.d(8, 6), scale=(1.5, 0.8, 0.75), rot=(0, 0, -0.5))


def nb_bumble(m):
    m.sphere(0.235, (0, 0.36, 0), 'yellow', 'fabric', seg=m.d(20, 12), scale=(1, 1.02, 0.92))
    for y in (0.24, 0.36, 0.48):
        # Soft bands that follow his tummy
        def R(q, out): return 0.235 * math.sqrt(max(0.0, 1 - ((q - 0.36) / 0.24) ** 2)) + out
        m.lathe([(R(y - 0.036, -0.006), y - 0.036), (R(y - 0.026, 0.009), y - 0.026), (R(y, 0.013), y), (R(y + 0.026, 0.009), y + 0.026), (R(y + 0.036, -0.006), y + 0.036)], (0, 0, 0), 'navy', 'fabric', seg=m.d(20, 12), scale=(1, 1, 0.92))
    m.sphere(0.06, (0, 0.27, -0.21), 'navy', 'fabric', seg=m.d(8, 6))
    for s, a, l, w in ((-1, 'arm_l', 'leg_l', 'wing_l'), (1, 'arm_r', 'leg_r', 'wing_r')):
        with m.node(l, (s * 0.09, 0.16, 0)):
            limb(m, (s * 0.09, 0.14, 0), (s * 0.09, 0.08, 0), 0.042, 'yellow', 'fabric')
            m.sphere(0.068, (s * 0.09, 0.045, 0.03), 'navy', seg=m.d(10, 7), scale=(0.95, 0.66, 1.35))
        with m.node(a, (s * 0.21, 0.44, 0.03)):
            limb(m, (s * 0.215, 0.43, 0.04), (s * 0.31, 0.33, 0.09), 0.042, 'yellow', 'fabric')
        with m.node(w, (s * 0.06, 0.46, -0.2)):
            m.sphere(0.12, (s * 0.19, 0.55, -0.25), 'sky', 'shiny', seg=m.d(12, 8), scale=(1.15, 0.85, 0.16), rot=(0, s * 0.25, s * 0.5))
            m.sphere(0.085, (s * 0.17, 0.4, -0.25), 'sky', 'shiny', seg=m.d(10, 7), scale=(1.1, 0.8, 0.16), rot=(0, s * 0.25, s * -0.2))
    with m.node('head', (0, 0.56, 0)):
        m.sphere(0.19, (0, 0.7, 0.02), 'yellow', 'fabric', seg=m.d(18, 11), scale=(1.04, 0.95, 0.94))
        eyes(m, 0.08, 0.715, 0.17, 0.05)
        cheeks(m, 0.142, 0.65, 0.15); smile(m, 0.665, 0.196, 0.028)
        for s, n in ((-1, 'antenna_l'), (1, 'antenna_r')):
            with m.node(n, (s * 0.07, 0.86, 0.02)):
                m.cyl(0.012, 0.014, 0.12, (s * 0.085, 0.91, 0.03), 'navy', seg=6, rot=(0.15, 0, s * -0.25), bevel=0)
                m.sphere(0.036, (s * 0.102, 0.975, 0.04), 'orange', 'shiny', seg=m.d(10, 6))
    # A smart bow tie
    for s in (-1, 1):
        m.sphere(0.045, (s * 0.05, 0.545, 0.17), 'red', seg=m.d(9, 6), scale=(1.15, 0.85, 0.5), rot=(0, 0, s * 0.25))
    m.sphere(0.022, (0, 0.545, 0.188), 'red', seg=6)


def quad(m, coat, r=0.04, paw=0.052, paw_col=None, z0=0.09, z1=-0.1, x=0.07):
    for s, sn in ((-1, 'l'), (1, 'r')):
        for z, zn in ((z0, 'f'), (z1, 'b')):
            with m.node(f'leg_{zn}{sn}', (s * x, 0.16, z)):
                limb(m, (s * x, 0.13, z), (s * x, 0.06, z), r, **coat)
                m.sphere(paw, (s * x, 0.038, z + 0.015), paw_col or coat['col'], coat['mat'], seg=m.d(8, 6), scale=(1, 0.72, 1.2))


def collar(m, y, z, col, tag, r=0.085, rot=0.5):
    m.torus(r, 0.014, (0, y, z), col, seg=m.d(14, 8), rseg=5, rot=(math.pi / 2 + rot, 0, 0))
    m.sphere(0.022, (0, y - 0.05, z + r * 0.98), tag, 'shiny', seg=m.d(8, 6))


def pet_kitten(m):
    fur = dict(col='cream', mat='fabric')
    m.sphere(0.12, (0, 0.2, -0.01), **fur, seg=m.d(12, 8), scale=(0.92, 0.88, 1.35))
    quad(m, fur)
    collar(m, 0.262, 0.1, 'mint', 'yellow')
    with m.node('head', (0, 0.27, 0.1)):
        m.sphere(0.155, (0, 0.38, 0.12), **fur, seg=m.d(16, 10), scale=(1.1, 0.95, 0.95))
        for s in (-1, 1):
            m.prism([(-0.055, 0), (0.055, 0), (0.012, 0.1), (-0.012, 0.1)], 0.045, (s * 0.1, 0.475, 0.09), 'cream', 'fabric', rot=(0, 0, s * -0.25), bevel=0.016, segs=1)
            m.prism([(-0.03, 0), (0.03, 0), (0.006, 0.06), (-0.006, 0.06)], 0.02, (s * 0.1, 0.488, 0.12), 'pink', 'fabric', rot=(0, 0, s * -0.25), bevel=0.0)
            m.sphere(0.036, (s * 0.026, 0.338, 0.25), 'white', 'fabric', seg=m.d(8, 6), scale=(1, 0.8, 0.8))
        m.sphere(0.017, (0, 0.362, 0.272), 'pink', 'shiny', seg=6, scale=(1.3, 0.85, 0.8))
        eyes(m, 0.072, 0.4, 0.245, 0.04, seg=10); cheeks(m, 0.118, 0.345, 0.22, 0.024)
    # The tail curls in three bits, each carrying the next
    def bit(i, a, b, r):
        limb(m, a, b, r, **fur)
    p = [(0, 0.24, -0.15), (0, 0.31, -0.23), (0, 0.42, -0.25), (0, 0.51, -0.21)]
    with m.node('tail', p[0]):
        bit(0, p[0], p[1], 0.034)
        with m.node('tail_2', p[1]):
            bit(1, p[1], p[2], 0.032)
            with m.node('tail_3', p[2]):
                bit(2, p[2], p[3], 0.031)
                m.sphere(0.043, p[3], 'pink', 'fabric', seg=m.d(8, 6))


def pet_puppy(m):
    fur = dict(col='oak', mat='fabric')
    m.sphere(0.13, (0, 0.21, -0.02), **fur, seg=m.d(14, 9), scale=(0.92, 0.88, 1.4))
    m.sphere(0.105, (0, 0.175, 0.03), 'peach', 'fabric', seg=m.d(12, 8), scale=(0.82, 0.78, 1.25))
    quad(m, fur, 0.043, 0.056, 'peach', 0.1, -0.13, 0.075)
    collar(m, 0.28, 0.11, 'blue', 'yellow', 0.092)
    with m.node('head', (0, 0.29, 0.1)):
        m.sphere(0.165, (0, 0.4, 0.13), **fur, seg=m.d(16, 10), scale=(1.05, 0.96, 0.95))
        m.sphere(0.085, (0, 0.355, 0.255), 'peach', 'fabric', seg=m.d(12, 8), scale=(1.1, 0.8, 0.85))
        m.sphere(0.032, (0, 0.4, 0.322), 'ink', 'shiny', seg=m.d(9, 6), scale=(1.2, 0.85, 0.8))
        smile(m, 0.352, 0.327, 0.024, 0.006)
        eyes(m, 0.078, 0.435, 0.265, 0.042, seg=10); cheeks(m, 0.135, 0.375, 0.225, 0.024)
        for s, n in ((-1, 'ear_l'), (1, 'ear_r')):
            with m.node(n, (s * 0.13, 0.5, 0.11)):
                m.sphere(0.062, (s * 0.178, 0.4, 0.12), 'wood', 'fabric', seg=m.d(10, 7), scale=(0.6, 1.75, 0.95), rot=(0, 0, s * 0.18))
    with m.node('tail', (0, 0.27, -0.18)):
        limb(m, (0, 0.27, -0.18), (0, 0.38, -0.235), 0.036, 'oak', 'fabric')
        m.sphere(0.035, (0, 0.4, -0.243), 'wood', 'fabric', seg=m.d(8, 6))


def pet_bunny(m):
    fur = dict(col='white', mat='fabric')
    m.sphere(0.12, (0, 0.165, -0.03), **fur, seg=m.d(14, 9), scale=(0.98, 1.05, 1.15))
    m.sphere(0.075, (0, 0.23, 0.05), **fur, seg=m.d(10, 7))
    for s, sn in ((-1, 'l'), (1, 'r')):
        with m.node(f'foot_{sn}', (s * 0.08, 0.07, -0.05)):
            m.sphere(0.062, (s * 0.085, 0.09, -0.06), **fur, seg=m.d(9, 6), scale=(0.8, 1.1, 1.2))
            m.sphere(0.05, (s * 0.09, 0.03, 0.01), **fur, seg=m.d(9, 6), scale=(0.85, 0.6, 1.7))
        with m.node(f'leg_f{sn}', (s * 0.045, 0.16, 0.09)):
            limb(m, (s * 0.045, 0.14, 0.095), (s * 0.045, 0.04, 0.11), 0.032, **fur)
    with m.node('head', (0, 0.26, 0.06)):
        m.sphere(0.145, (0, 0.355, 0.08), **fur, seg=m.d(16, 10), scale=(1.04, 0.95, 0.96))
        for s in (-1, 1):
            m.sphere(0.036, (s * 0.026, 0.315, 0.205), **fur, seg=m.d(8, 6), scale=(1, 0.85, 0.8))
        with m.node('nose', (0, 0.342, 0.225)):
            m.sphere(0.016, (0, 0.342, 0.228), 'pink', 'shiny', seg=6, scale=(1.3, 0.85, 0.8))
        eyes(m, 0.07, 0.378, 0.195, 0.04, seg=10); cheeks(m, 0.11, 0.322, 0.178, 0.023)
        for s, n in ((-1, 'ear_l'), (1, 'ear_r')):
            with m.node(n, (s * 0.05, 0.46, 0.06)):
                m.sphere(0.046, (s * 0.075, 0.57, 0.05), **fur, seg=m.d(10, 7), scale=(0.85, 2.8, 0.6), rot=(0, 0, s * -0.16))
                m.sphere(0.028, (s * 0.075, 0.57, 0.072), 'lilac', 'fabric', seg=m.d(8, 6), scale=(0.85, 3.2, 0.5), rot=(0, 0, s * -0.16))
                if s > 0:
                    for q in (-1, 1):
                        m.sphere(0.03, (0.06 + q * 0.03, 0.478, 0.105), 'mint', 'fabric', seg=m.d(8, 6), scale=(1.15, 0.8, 0.6), rot=(0, 0, q * 0.25))
                    m.sphere(0.014, (0.06, 0.478, 0.122), 'mint', seg=6)
    with m.node('tail', (0, 0.17, -0.16)):
        m.sphere(0.055, (0, 0.18, -0.175), **fur, seg=m.d(9, 6))


if __name__ == '__main__':
    tb.run_many({'pompom': pompom, 'nb_lulu': nb_lulu, 'nb_barnaby': nb_barnaby, 'nb_bumble': nb_bumble, 'pet_kitten': pet_kitten, 'pet_puppy': pet_puppy, 'pet_bunny': pet_bunny},
                budget={'pompom': 3000, 'nb_lulu': 4000, 'nb_barnaby': 4000, 'nb_bumble': 3500, 'pet_kitten': 2500, 'pet_puppy': 2500, 'pet_bunny': 2500})

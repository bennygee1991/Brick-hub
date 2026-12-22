"""C01 The racing helmet every player animal wears. (0, 0, 0) is the middle of the head, so the game hangs it there.

The face is open and the visor is up, so a child can always see their animal. Turn the node `visor` by +x to
bring it down. The node `ears` holds two cosy pockets, tucked away inside until the game stretches them with a
shape: ears_round, ears_pointy or ears_long. A horn or an antenna simply pokes through the top."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402

RX, RY, RZ = 0.62, 0.575, 0.61


def on(a, y, k=1.0):
    """A point on the dome: a = which way (0 is the front), y = how high from -1 to 1, k = how far out."""
    r = math.sqrt(max(0.0, 1 - y * y))
    return (RX * k * r * math.sin(a), RY * k * y, RZ * k * r * math.cos(a))


def rim(a):
    """How low the dome comes: a high brow over the face, then down round the cheeks and the back."""
    t = max(0.0, min(1.0, (abs(a) - 0.75) / 0.75))
    t = t * t * (3 - 2 * t)
    return 0.56 + (-0.5 - 0.56) * t


def dome(m):
    cols, rows = m.d(22, 14), m.d(5, 4)
    out, inn = [], []
    for i in range(cols):
        a = -math.pi + math.tau * i / cols
        lo = math.asin(rim(a))
        for j in range(rows + 1):
            y = math.sin(lo + (math.pi / 2 - lo) * j / (rows + 0.6))
            out.append(on(a, y))
            inn.append(on(a, y, 0.91))
    n = rows + 1
    f = [[i * n + j, ((i + 1) % cols) * n + j, ((i + 1) % cols) * n + j + 1, i * n + j + 1] for i in range(cols) for j in range(rows)]
    top = [[i * n + rows, ((i + 1) % cols) * n + rows, cols * n] for i in range(cols)]
    m.strip(out + [(0, RY, 0)], f + top, 'white', 'accent')
    # Only the first row of the lining can ever be seen
    m.strip(inn, [q[::-1] for q in f if q[0] % n < 2], 'navy', 'matte')
    # A soft rolled edge
    ring = []
    k = m.d(4, 3)
    for i in range(cols):
        p, q = tb.Vector(out[i * n]), tb.Vector(inn[i * n])
        c, r = (p + q) / 2, (p - q).length / 2 + 0.012
        side = (p - q).normalized()
        a = tb.Vector(out[((i + 1) % cols) * n]) - tb.Vector(out[((i - 1) % cols) * n])
        up = side.cross(a.normalized())
        ring.append([tuple(c + side * r * math.cos(math.tau * j / k) + up * r * math.sin(math.tau * j / k)) for j in range(k)])
    m.solid([p for q in ring for p in q], [[i * k + j, ((i + 1) % cols) * k + j, ((i + 1) % cols) * k + (j + 1) % k, i * k + (j + 1) % k] for i in range(cols) for j in range(k)], col='white', mat='accent2', smooth_angle=80)


def stripe(m):
    """One raised stripe from the brow to the back."""
    n = m.d(12, 7)
    v = []
    a0, a1 = math.asin(0.6), math.pi + 0.42
    for i in range(n + 1):
        t = a0 + (a1 - a0) * i / n
        for x, k in ((-0.095, 0.99), (-0.08, 1.035), (0.08, 1.035), (0.095, 0.99)):
            v.append((x, RY * k * math.sin(t), RZ * k * math.cos(t)))
    f = [[i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4] for i in range(n) for j in range(3)]
    f += [[3, 2, 1, 0], [n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3]]
    m.strip(v, f, 'white', 'accent2', smooth_angle=50)


def visor(m):
    """A curved window, flipped up on the dome."""
    n, wide = m.d(12, 6), 1.25
    v = []
    lo, hi = 0.62, 0.92
    for i in range(n + 1):
        a = -wide + 2 * wide * i / n
        drop = 0.16 * (a / wide) ** 4      # rounder corners
        for e, k in ((lo + drop, 1.06), (hi - drop, 1.06), (hi - drop, 1.11), (lo + drop, 1.11)):
            v.append(on(a, math.sin(e), k))
    f = [[i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j] for i in range(n) for j in range(4)]
    f += [[0, 1, 2, 3], [n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4]]
    m.solid(v, f, col='sky', mat='glass', smooth_angle=50)
    for s in (-1, 1):
        # Little arms down to the hinges
        a, b = tb.Vector((0.625 * s, 0.05, 0.03)), tb.Vector(on(wide * s * 0.97, math.sin(0.77), 1.085))
        q = tb.Vector((0, 1, 0)).rotation_difference(b - a).to_matrix().to_euler('ZYX')
        m.box(0.035, (b - a).length, 0.09, tuple((a + b) / 2), 'navy', 'matte', bevel=0, grid=9, rot=(q.x, q.y, q.z))


POCKET = (0.27, 0.27, -0.02, 0.06)
# name: (middle, (half width, half height, half depth), lean) of a pocket round one ear. Sizes from src/core/avatar3d.ts
EARS = {
    'ears_round': ((0.39, 0.39, -0.05), (0.215, 0.215, 0.15), -0.7),
    'ears_pointy': ((0.32, 0.47, -0.02), (0.205, 0.33, 0.2), -0.35),
    'ears_long': ((0.17, 0.72, -0.05), (0.155, 0.42, 0.15), -0.15),
}


def ears(m):
    x, y, z, r = POCKET
    for s in (-1, 1):
        m.sphere(r, (x * s, y, z), 'white', 'accent', seg=10)
    for name, (at, size, lean) in EARS.items():
        def stretch(px, py, pz, at=at, size=size, lean=lean):
            s = 1 if px > 0 else -1
            u, v, w = (px * s - x) / r * size[0], (py - y) / r * size[1], (pz - z) / r * size[2]
            c, d = math.cos(lean), math.sin(lean)
            return (s * (at[0] + u * c - v * d), at[1] + u * d + v * c, at[2] + w)
        m.shape('ears', name, stretch)


def build(m):
    dome(m)
    stripe(m)
    for s in (-1, 1):
        m.cyl(0.085, 0.095, 0.05, (0.63 * s, 0.03, 0.03), 'white', 'accent2', seg=12, rot=(0, 0, -math.pi / 2 * s), bevel=0.012 if m.hi else 0)
    # The strap under the chin
    m.torus(0.545, 0.028, (0, -0.02, 0.06), 'navy', 'matte', seg=10, rseg=4, arc=math.pi * 0.86, rot=(0, 0, math.pi * 1.07))
    with m.node('ears', (0, 0, 0)):
        ears(m)
    with m.node('visor', (0, 0.05, 0.03)):
        visor(m)


if __name__ == '__main__':
    tb.run(build, 'char_helmet', budget=1200)

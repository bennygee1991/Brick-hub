"""Comet Couriers' ten ships: wind-up tin rockets from ONE kit of parts, nose to +z.

The shapes come from the HULLS table in src/games/comet/ship.ts, so a ship looks like itself in Blender or in code.
The game repaints the `accent` parts (the child's body colour) and the `accent2` parts (the trim), seats the
child's animal at `pilot_seat`, hangs a rope from `hook`, and scales the flames at `flame`, `flame_l` and `flame_r`."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _bits import FLAT, rod  # noqa: E402
import toybrick as tb  # noqa: E402

UP, SIDE, T = 0, math.pi / 2, math.pi / 3
# len, rad, nose, fins (0 is straight up), finScale, wings (1 swept, 2 delta), twin, pods, halo, stripes
HULLS = {
    'dipper': (1, 1, 'cone', (math.pi, T, -T), 1, 0, False, 0, False, ()),
    'sparrow': (1.1, 0.82, 'needle', (UP,), 0.8, 1, False, 0, False, ('white',)),
    'mule': (0.95, 1.25, 'round', (math.pi, SIDE, -SIDE), 0.8, 0, False, 2, False, ()),
    'pathfinder': (1.05, 0.95, 'cone', (math.pi, T, -T), 0.9, 0, False, 0, True, ()),
    'dart': (1.25, 0.8, 'needle', (T, -T), 0.9, 2, True, 0, False, ()),
    'zoomtail': (1.3, 0.74, 'needle', (UP,), 1.35, 1, False, 0, False, ('yellow', 'navy')),
    'barge': (1.1, 1.32, 'round', (SIDE, -SIDE), 0.9, 0, True, 4, False, ('navy',)),
    'nomad': (1.15, 1, 'round', (SIDE, -SIDE), 1.1, 1, False, 0, True, ()),
    'streak': (1.4, 0.7, 'needle', (math.pi, SIDE, -SIDE), 1.1, 2, True, 0, False, ('white',)),
    'glider': (1.2, 0.9, 'needle', (math.pi, T, -T), 1.2, 2, False, 0, True, ('red', 'yellow', 'green', 'blue')),
}


def build(m, h):
    L, R, nose, fins, fs, wings, twin, pods, halo, stripes = HULLS[h]
    shape = {'needle': 0.8, 'round': 0.4, 'cone': 0.6}[nose]

    def hull_r(z):
        t = max(0, min(1, (z / L + 1.7) / 3.6))
        return 1.05 * R * math.sin(math.pi * (0.12 + 0.88 * t)) ** shape

    # The cockpit sits just proud of the top of the hull
    pz = 0.55 * L
    py = hull_r(pz - 0.62) + 0.09

    with m.node('body', (0, 0, 0)):
        # The hull: one smooth egg, a little shinier tin than anything else
        n = m.d(16, 9)
        prof = [(0, -1.7 * L)] + [(max(0.0, hull_r((-1.7 + 3.6 * i / n) * L)), (-1.7 + 3.6 * i / n) * L) for i in range(n + 1)]
        prof[-1] = (0, 1.9 * L)
        hull = m.lathe(prof, (0, 0, 0), 'white', 'accent', seg=28, rot=FLAT, sharp=50)
        # Trim band with its rivets
        z = 0.35 * L
        r = hull_r(z)
        band = m.lathe([(r - 0.06, -0.21), (r + 0.045, -0.17), (r + 0.07, 0), (r + 0.045, 0.17), (r - 0.06, 0.21)], (0, 0, z), 'white', 'accent2', seg=28, rot=FLAT, sharp=70)
        for i in range(12 if m.hi else 0):
            a = 0.26 + math.tau * i / 12
            x, y = (r + 0.065) * math.cos(a), (r + 0.065) * math.sin(a)
            if y < 0 or math.hypot(x, z - pz) > 0.8:   # none under the pilot's feet
                m.sphere(0.052, (x, y, z), 'silver', 'metal', seg=6)
        if nose == 'cone':
            r = hull_r(1.42 * L)
            m.lathe([(r * 0.96, -0.02), (r + 0.045, 0.02), (r + 0.045, 0.1), (r * 0.72, 0.42), (r * 0.36, 0.7), (0.1, 0.84), (0, 0.87)], (0, 0, 1.42 * L), 'white', 'accent2', seg=22, rot=FLAT, sharp=45)
        elif nose == 'needle':
            r = hull_r(1.5 * L)
            m.lathe([(r * 0.96, -0.02), (r + 0.035, 0.02), (r + 0.035, 0.1), (r * 0.62, 0.5), (0.17 * R, 1.0), (0.09, 1.36), (0.05, 1.42), (0, 1.44)], (0, 0, 1.5 * L), 'white', 'accent2', seg=20, rot=FLAT, sharp=45)
        else:
            # A round bumper nose in the trim colour, with a silver button
            r = hull_r(1.5 * L)
            m.lathe([(r * 0.95, -0.02), (r + 0.045, 0.02), (r + 0.045, 0.1), (r * 0.9, 0.3), (r * 0.62, 0.5), (r * 0.3, 0.6), (0, 0.62)], (0, 0, 1.5 * L), 'white', 'accent2', seg=24, rot=FLAT, sharp=45)
            m.sphere(0.16, (0, 0, 1.5 * L + 0.6), 'silver', 'metal', seg=12, scale=(1, 1, 0.6))
        for i, c in enumerate(stripes):
            z = -0.55 * L - i * 0.24
            r = hull_r(z)
            m.lathe([(r - 0.05, -0.1), (r + 0.035, -0.08), (r + 0.035, 0.08), (r - 0.05, 0.1)], (0, 0, z), c, 'tin', seg=28, rot=FLAT, sharp=60)
        # Engine: a steel bell in a chrome ring
        z = -1.62 * L
        r = hull_r(z)
        m.torus(r + 0.02, 0.09, (0, 0, z), 'silver', 'metal', seg=24, rseg=7)
        m.lathe([(0.3 * R, 0.12), (0.3 * R, 0), (0.46 * R, -0.34), (0.5 * R, -0.4), (0.42 * R, -0.42), (0.26 * R, -0.12), (0, -0.1)], (0, 0, -1.72 * L), 'steel', 'metal', seg=20, rot=FLAT, sharp=45)
        m.cyl(0.3 * R, 0.3 * R, 0.05, (0, 0, -1.72 * L - 0.17), 'butter', 'glow', seg=16, rot=FLAT, bevel=0)
        # Fins: soft paddles, like the key of a wind-up toy
        k = m.d(3, 1)
        fin = [(0.0, -0.05), (0.95, -0.05), (1.02, 0.1)]
        for cx, cy, a0, a1 in ((1.2, 0.86, -0.35, 1.7), (0.98, 0.9, 1.7, 2.6)):
            fin += [(cx + 0.2 * math.cos(a0 + (a1 - a0) * i / k), cy + 0.2 * math.sin(a0 + (a1 - a0) * i / k)) for i in range(k + 1)]
        fin += [(0.42, 0.42), (0.08, 0.12)]
        for a in fins:
            pts = [(-x * fs, y * fs + 0.82 * hull_r(-1.0 * L)) for x, y in fin]
            # Its own frame: x back along the hull, y out from it; stood up at its angle round the ship
            verts, faces = fin_solid(pts, 0.17)
            c, s = math.cos(a), math.sin(a)
            verts = [(d * c - y * s, d * s + y * c, x - 0.5 * L) for x, y, d in verts]
            m.solid(verts, faces, (0, 0, 0), 'white', 'accent2', smooth_angle=50)
        if wings:
            for s in (-1, 1):
                x0 = 0.62 * R
                if wings == 1:
                    pts = [(x0, 0.5), (x0 + 1.75, -0.62), (x0 + 1.95, -0.78), (x0 + 1.98, -0.98), (x0 + 1.8, -1.1), (x0, -0.75)]
                else:
                    pts = [(x0, 0.95), (x0 + 0.5, 0.45), (x0 + 1.75, -0.74), (x0 + 1.9, -0.92), (x0 + 1.72, -1.06), (x0, -1.0)]
                pts = [(x * s, z * L - 0.3 * L) for x, z in pts]
                verts, faces = fin_solid(pts, 0.17)
                m.solid([(x, d - 0.15 * R, z) for x, z, d in verts], faces, (0, 0, 0), 'white', 'accent2', smooth_angle=50)
        if twin:
            for s in (-1, 1):
                x = (1.05 * R + 0.55) * s
                z0 = -0.6 * L
                m.lathe([(0.2, -0.85 * L), (0.29, -0.8 * L), (0.34, -0.2 * L), (0.34, 0.5 * L), (0.24, 0.78 * L), (0, 0.9 * L)], (x, -0.2, z0), 'white', 'accent', seg=16, rot=FLAT, sharp=45)
                m.torus(0.33, 0.055, (x, -0.2, z0 + 0.5 * L), 'white', 'accent2', seg=16, rseg=6)
                m.lathe([(0.2, 0.06), (0.2, 0), (0.3, -0.2), (0.24, -0.21), (0, -0.08)], (x, -0.2, z0 - 0.83 * L), 'steel', 'metal', seg=14, rot=FLAT, sharp=45)
                m.cyl(0.2, 0.2, 0.04, (x, -0.2, z0 - 0.83 * L - 0.12), 'butter', 'glow', seg=12, rot=FLAT, bevel=0)
                m.box(0.62, 0.13, 0.6, (x * 0.72, -0.2, z0), 'white', 'accent2', bevel=0.05, grid=9)
        for i in range(pods):
            s = 1 if i % 2 else -1
            z = ((0.45 if i < 2 else -0.85) if pods == 4 else -0.2) * L
            x, y = (1.05 * R + 0.26) * s, -0.35 * R
            p = 0.36
            m.lathe([(0, -0.56), (p * 0.6, -0.52), (p, -0.34), (p, 0.34), (p * 0.6, 0.52), (0, 0.56)], (x, y, z), 'oak', 'tin', seg=16, rot=FLAT, sharp=50)
            for d in (-0.24, 0.24):
                m.torus(p + 0.005, 0.035, (x, y, z + d), 'steel', 'metal', seg=16, rseg=5)
            rod(m, (x * 0.99, y + 0.1, z), (0.6 * R * s, y + 0.25, z), 0.07, 'steel', 'metal', seg=7)
        if halo:
            z = -0.1 * L
            H = 1.55 * R
            m.torus(H, 0.1, (0, 0, z), 'white', 'accent2', seg=34, rseg=7)
            for i in range(6):
                a = math.tau * (i + 0.5) / 6
                m.sphere(0.12, (H * math.cos(a), H * math.sin(a), z + 0.05), 'teal', 'glow', seg=9)
            for a in (SIDE, SIDE + math.tau / 3, SIDE - math.tau / 3):
                verts, faces = strut(a, 0.9 * hull_r(z), H, 0.055, m.d(8, 5))
                m.solid([(x, y, q + z) for x, y, q in verts], faces, (0, 0, 0), 'silver', 'metal')
        # The cockpit: a round tub standing out of the hull, so the pilot can see and be seen
        m.lathe([(0.84, -0.62), (0.73, -0.24), (0.66, -0.02), (0.56, -0.02), (0.55, -0.12), (0, -0.12)], (0, py, pz), 'white', 'accent', seg=24, sharp=45)
        m.torus(0.62, 0.075, (0, py, pz), 'silver', 'metal', seg=26, rseg=7, rot=FLAT)
        m.cyl(0.54, 0.54, 0.06, (0, py - 0.1, pz), 'navy', 'fabric', seg=20, bevel=0)
        # Nothing of the hull shows inside it
        for part, tin in ((hull, 'accent'), (band, 'accent2')):
            m.cut(part, m.cyl(0.6, 0.6, 1.2, (0, py + 0.48, pz), 'white', tin, seg=20, bevel=0))
        # Aerial, side lights, bubble horn and tow hook
        ay = hull_r(-0.75 * L)
        m.cyl(0.028, 0.034, 0.5, (0, ay + 0.2, -0.75 * L), 'silver', 'metal', seg=7, bevel=0)
        m.torus(0.13, 0.035, (0, -0.32, -2.02 * L), 'silver', 'metal', seg=12, rseg=6, rot=(0, math.pi / 2, 0))
        rod(m, (0, -0.24, -1.9 * L), (0, -0.2, -1.55 * L), 0.045, 'silver', 'metal', seg=6)
        bz = 1.2 * L
        by = -hull_r(bz) - 0.04
        m.lathe([(0.07, -0.1), (0.09, 0.04), (0.18, 0.16), (0.21, 0.18), (0.15, 0.18), (0, 0.06)], (0, by, bz), 'teal', 'tin', seg=14, rot=FLAT, sharp=45)
    with m.node('lights', (0, 0, 0)):
        for s, c in ((-1, 'pink'), (1, 'teal')):
            m.sphere(0.085, (hull_r(-0.2 * L) * s * 1.01, 0.12, -0.2 * L), c, 'glow', seg=9)
    with m.node('beacon', (0, hull_r(-0.75 * L) + 0.48, -0.75 * L)):
        m.sphere(0.1, (0, hull_r(-0.75 * L) + 0.48, -0.75 * L), 'red', 'glow', seg=10)
    m.marker('pilot_seat', (0, py, pz))
    m.marker('hook', (0, -0.32, -2.05 * L))
    m.marker('flame', (0, 0, -1.72 * L - 0.2))
    if twin:
        for n, s in (('flame_l', -1), ('flame_r', 1)):
            m.marker(n, ((1.05 * R + 0.55) * s, -0.2, -1.45 * L - 0.1))


def fin_solid(pts, depth):
    """A flat shape with soft edges: corners and faces, as (x, y, depth). Thinner towards its rim."""
    n = len(pts)
    cx, cy = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n

    def ring(k, d):
        return [(cx + (x - cx) * k, cy + (y - cy) * k, d) for x, y in pts]
    v = ring(0.9, -depth / 2) + ring(1, -depth / 5) + ring(1, depth / 5) + ring(0.9, depth / 2)
    f = [[a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i] for a in range(3) for i in range(n)]
    f += [list(range(n))[::-1], [3 * n + i for i in range(n)]]
    return v, f


def strut(a, r0, r1, t, n):
    """A round bar from the hull out to the halo at angle a, in the x-y plane."""
    c, s = math.cos(a), math.sin(a)
    v = []
    for r in (r0, r1):
        for i in range(n):
            b = math.tau * i / n
            u, w = t * math.cos(b), t * math.sin(b)
            v.append((r * c - u * s, r * s + u * c, w))
    f = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [list(range(n))[::-1], [n + i for i in range(n)]]
    return v, f


if __name__ == '__main__':
    tb.run_many({f'ship_{h}': (lambda m, h=h: build(m, h)) for h in HULLS}, budget=6500)

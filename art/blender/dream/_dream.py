"""Shared bits for Dream House's furniture. 1 unit is 1 metre, y = 0 is the floor, the front faces +z.
Whatever takes the child's colour uses the `accent` material, painted white."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
import toybrick as tb  # noqa: E402

FLAT = (math.pi / 2, 0, 0)      # turns a drum to face the camera
SIDE = (0, 0, math.pi / 2)      # lays a pole along x
TURN = (0, math.pi / 2, 0)      # turns a flat shape to face sideways



ACC = dict(col='white', mat='accent')


def heart(w, n=5):
    """Points of a rounded heart, w across, point at the bottom, centred."""
    r = w / 4
    pts = [(0, -w * 0.52)]
    pts += [(max(0.012 * w, r + r * 1.02 * math.cos(a)), r * 0.7 + r * math.sin(a)) for a in (math.pi * (-0.18 + 1.12 * i / n) for i in range(n + 1))]
    left = [(-x, y) for x, y in pts[1:]][::-1]
    return pts + left


def arch(w, h, r, n=4):
    """A flat shape w across and h tall from y = 0, with round top corners."""
    pts = [(-w / 2, 0), (w / 2, 0)]
    pts += [(w / 2 - r + r * math.cos(a), h - r + r * math.sin(a)) for a in (math.pi / 2 * i / n for i in range(n + 1))]
    pts += [(-w / 2 + r - r * math.sin(a), h - r + r * math.cos(a)) for a in (math.pi / 2 * i / n for i in range(n + 1))]
    return pts


def scallop(w, h, bumps, up, n=5):
    """A flat shape w across and h tall whose top is a row of round bumps, each `up` high."""
    pts = [(-w / 2, 0), (w / 2, 0)]
    b = w / bumps
    for i in range(bumps):
        cx = w / 2 - b * (i + 0.5)
        pts += [(cx + b / 2 * math.cos(a), h - up + up * math.sin(a)) for a in (math.pi * (k + 0.5) / n for k in range(n))]
    return pts


def feet(m, xs, zs, r=0.09, col='wood'):
    for x in xs:
        for z in zs:
            m.sphere(r, (x, r * 0.8, z), col, seg=m.d(8, 6), scale=(1, 0.8, 1))


def pole(m, a, b, r, col='silver', mat='toy', seg=8):
    """A round bar from a to b, in a plane facing the front or the side."""
    dx, dy, dz = (b[i] - a[i] for i in range(3))
    L = math.sqrt(dx * dx + dy * dy + dz * dz)
    at = tuple((a[i] + b[i]) / 2 for i in range(3))
    rot = (0, 0, -math.atan2(dx, dy)) if abs(dz) < 1e-6 else (math.atan2(dz, dy), 0, 0)
    m.cyl(r, r, L, at, col, mat, seg=min(seg, m.d(seg, 5)), rot=rot, bevel=0.0)


def cushion(m, w, h, d, at, col='white', mat='accent', rot=None):
    """A plump square cushion."""
    m.box(w, h, d, at, col, mat, bevel=min(w, h, d) * 0.42, grid=max(0.25, min(w, d) / 2), rot=rot)


def flower(m, at, col='pink', r=0.07, mat='fabric', heart_col='yellow'):
    x, y, z = at
    for i in range(m.d(5, 4)):
        a = math.tau * i / m.d(5, 4)
        m.sphere(r * 0.62, (x + math.cos(a) * r * 0.7, y + math.sin(a) * r * 0.7, z), col, mat, seg=6, scale=(1, 1, 0.6))
    m.sphere(r * 0.5, (x, y, z + r * 0.3), heart_col, 'toy', seg=6)

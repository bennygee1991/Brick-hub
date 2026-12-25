"""What Comet Couriers' models share: wind-up tin space toys, glossy and riveted, with a soft glow.
Sizes and fronts match the code-made versions in src/games/comet/models.ts, so either can stand in for the other."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'lib'))
sys.path.append(os.path.join(HERE, '..', 'museum'))
import toybrick as tb  # noqa: E402,F401
from _toys import beads, mix, rod  # noqa: E402,F401

tb.GROUND = False   # everything here floats in space
FLAT = (math.pi / 2, 0, 0)
SIDE = (0, 0, math.pi / 2)


def eye(m, x, y, z, r, turn=0.0, seg=14):
    """One big glossy eye: white, ink and two sparkles, looking a little inwards."""
    s = 0 if abs(x) < 1e-6 else math.copysign(1, x)
    m.sphere(r, (x, y, z), 'white', 'shiny', seg=seg, scale=(1, 1.1, 0.62), rot=(0, turn * s, 0))
    ix, iz = x - 0.12 * r * s + math.sin(turn * s) * r * 0.4, z + r * 0.36
    m.sphere(r * 0.64, (ix, y - r * 0.02, iz), 'ink', 'shiny', seg=max(8, seg - 3), scale=(1, 1.12, 0.52), rot=(0, turn * s, 0))
    m.sphere(r * 0.2, (ix + r * 0.22, y + r * 0.3, iz + r * 0.3), 'white', 'shiny', seg=7, scale=(1, 1, 0.6))
    m.sphere(r * 0.1, (ix - r * 0.24, y - r * 0.3, iz + r * 0.3), 'white', 'shiny', seg=6, scale=(1, 1, 0.6))


def cheek(m, x, y, z, r, turn=0.7):
    m.sphere(r, (x, y, z), mix('pink', 'peach', 0.35), 'matte', seg=8, scale=(1.15, 0.75, 0.4), rot=(0, turn * math.copysign(1, x), 0))


def smile(m, x, y, z, w, col='ink', thick=0.16, arc=2.2):
    m.torus(w, w * thick, (x, y, z), col, 'matte', seg=12, rseg=5, arc=arc, rot=(0, 0, -math.pi / 2 - arc / 2))


def rivets(m, n, R, at, r=0.05, col='silver', plane='z', start=0.0):
    """A ring of small rivets round `at`: in the x-y plane ('z') or lying flat ('y')."""
    for i in range(n if m.hi else 0):
        a = start + math.tau * i / n
        c, s = R * math.cos(a), R * math.sin(a)
        p = (at[0] + c, at[1] + s, at[2]) if plane == 'z' else (at[0] + c, at[1], at[2] + s)
        m.sphere(r, p, col, 'metal', seg=6)


def heart_pts(w, n):
    """The outline of a heart w wide."""
    out = []
    for i in range(n):
        t = math.tau * i / n
        out.append((w / 32 * 16 * math.sin(t) ** 3, w / 32 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))))
    return out


class Placed:
    """Everything made inside `with Placed(m, at, up, turn):` is built standing at the origin, then carried to `at`
    and stood up along `up`: trees and houses on a round planet."""

    def __init__(self, m, at, up=(0, 1, 0), turn=0.0, scale=1.0):
        self.m, self.at, self.up, self.turn, self.scale = m, at, up, turn, scale

    def __enter__(self):
        self.first = len(self.m.parts)

    def __exit__(self, *a):
        from mathutils import Matrix, Vector
        q = Vector((0, 1, 0)).rotation_difference(Vector(self.up))
        M = Matrix.Translation(Vector(self.at)) @ q.to_matrix().to_4x4() @ Matrix.Rotation(self.turn, 4, 'Y') @ Matrix.Scale(self.scale, 4)
        M = tb.TO_BLENDER.to_4x4() @ M @ tb.TO_BLENDER.to_4x4().inverted()
        for ob in self.m.parts[self.first:]:
            ob.data.transform(M)
            ob.data.update()


def spot(lat, lon, r):
    """A place on a ball, and the way up from it."""
    n = (math.cos(lat) * math.cos(lon), math.sin(lat), math.cos(lat) * math.sin(lon))
    return tuple(c * r for c in n), n


def paint(ob, fn):
    """Colour a part corner by corner: fn(x, y, z) gives a palette name, or (name, name, how far between)."""
    if ob is None:
        return
    back = tb.TO_BLENDER.to_3x3().inverted()
    layer = ob.data.color_attributes['base'].data
    seen = {}
    for loop in ob.data.loops:
        c = seen.get(loop.vertex_index)
        if c is None:
            p = back @ ob.data.vertices[loop.vertex_index].co
            v = fn(*p)
            a = tb.colour(v if isinstance(v, str) else v[0])
            if not isinstance(v, str):
                b, k = tb.colour(v[1]), max(0.0, min(1.0, v[2]))
                a = tuple(a[i] * (1 - k) + b[i] * k for i in range(3))
            c = seen[loop.vertex_index] = (*a[:3], 1)
        layer[loop.index].color = c


def scatter(m, n, top=1.15, low=-1.2, start=0.0):
    """n places spread evenly over a ball (a sunflower pattern), leaving its top and bottom clear."""
    out = []
    hi, lo = math.sin(top), math.sin(low)
    for i in range(n):
        out.append((math.asin(hi + (lo - hi) * (i + 0.5) / n), start + i * 2.39996))
    return out

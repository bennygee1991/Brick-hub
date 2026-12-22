"""Small shapes the workshop's people and machines share."""
import math

from mathutils import Vector

FLAT = (math.pi / 2, 0, 0)      # a disc facing the front


def tube(m, pts, r, col, mat='shiny', seg=14):
    """A smooth round pipe through some points, with round ends."""
    pts = [Vector(p) for p in pts]
    verts, faces, side = [], [], None
    for i, p in enumerate(pts):
        way = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if side is None:
            side = way.cross(Vector((0, 0, 1)) if abs(way.z) < 0.9 else Vector((1, 0, 0)))
        side = (side - way * side.dot(way)).normalized()
        up = way.cross(side)
        verts += [tuple(p + (side * math.cos(math.tau * k / seg) + up * math.sin(math.tau * k / seg)) * r) for k in range(seg)]
        if i:
            o = (i - 1) * seg
            faces += [(o + k, o + (k + 1) % seg, o + seg + (k + 1) % seg, o + seg + k) for k in range(seg)]
    m.solid(verts, faces, col=col, mat=mat)
    for p in (pts[0], pts[-1]):
        m.sphere(r, tuple(p), col, mat=mat, seg=seg)


def curve(a, b, c, n=12):
    """Points along a soft bend from a to c, pulled towards b."""
    a, b, c = Vector(a), Vector(b), Vector(c)
    return [a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t for t in (k / n for k in range(n + 1))]


def cog_points(r, teeth, deep=0.13, turn=0.0):
    """The outline of a cog with chunky round teeth."""
    n = teeth * 8
    out = []
    for k in range(n):
        a = math.tau * k / n
        rr = r * (1 - deep + deep * math.tanh(2.2 * math.sin(teeth * a)))
        out.append((rr * math.cos(a + turn), rr * math.sin(a + turn)))
    return out


def spanner(m, x, y, z, s=1.0, handle='steel', rot=(0, 0, 0)):
    """A round-ended toy spanner standing up, held near its foot at (x, y, z)."""
    c = [(0.0, -0.06), (0.03, -0.055), (0.034, 0.0), (0.03, 0.2), (0.07, 0.235), (0.085, 0.29), (0.07, 0.345), (0.035, 0.35), (0.032, 0.29), (0.0, 0.265)]
    pts = [(px * s, py * s) for px, py in c] + [(-px * s, py * s) for px, py in reversed(c[1:-1])]
    m.prism(pts, 0.05 * s, (x, y, z), handle, 'tin', bevel=0.014 * s, rot=rot)

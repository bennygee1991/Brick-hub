"""Shapes that Bolt's Big Rescue scripts share: soft boxes, jelly domes and googly eyes."""
import math

FLAT = (math.pi / 2, 0, 0)      # a disc facing the front


def soft(m, w, h, d, at=(0, 0, 0), col='cream', mat='toy', n=5, power=5.0, rot=None):
    """A soft box: between a ball and a box, with even squares all over. `n` is squares along each side."""
    n = m.d(n, max(2, n // 2))
    verts, faces, seen = [], [], {}

    def corner(p):
        k = tuple(round(c, 6) for c in p)
        if k not in seen:
            s = sum(abs(c) ** power for c in p) ** (-1 / power)
            seen[k] = len(verts)
            verts.append((p[0] * s * w / 2, p[1] * s * h / 2, p[2] * s * d / 2))
        return seen[k]
    grid = [math.tan((i / n * 2 - 1) * math.pi / 4) for i in range(n + 1)]
    for ax in range(3):
        for s in (-1, 1):
            def at_(i, j):
                p = [0, 0, 0]
                p[ax], p[(ax + 1) % 3], p[(ax + 2) % 3] = s, grid[i], grid[j]
                return corner(p)
            for i in range(n):
                for j in range(n):
                    faces.append([at_(i, j), at_(i + 1, j), at_(i + 1, j + 1), at_(i, j + 1)])
    return m.solid(verts, faces, at, col, mat, rot, 89.0)


def ring(m, R, r, at, col, mat='toy', seg=20, rseg=6, rot=FLAT):
    """A ring lying flat (or turned by `rot`)."""
    return m.torus(R, r, at, col, mat, seg=seg, rseg=rseg, rot=rot)


def eye(m, r, at, look=(0, 0), mat='shiny', pupil=0.52):
    """A round white eye facing +z with a big pupil and a glint."""
    x, y, z = at
    m.sphere(r, at, 'white', mat, seg=14, scale=(1, 1.08, 0.7))
    px, py = x + look[0] * r, y + look[1] * r
    m.sphere(r * pupil, (px, py, z + r * 0.42), 'ink', mat, seg=12, scale=(1, 1.1, 0.7))
    m.sphere(r * 0.17, (px + r * 0.17, py + r * 0.22, z + r * 0.76), 'white', mat, seg=6)


def capsule(m, r, length, at, col, mat='toy', rot=None, seg=10):
    """A fat round-ended bar standing up the y axis."""
    h = length / 2
    k = 0.7071 * r
    return m.lathe([(0, -h - r), (k, -h - k), (r, -h), (r, h), (k, h + k), (0, h + r)], at, col, mat, seg=seg, rot=rot, sharp=80.0)


def panel(m, w, h, deep, at, col, mat='toy', n=28, power=4.0, bevel=0.018):
    """A flat screen or sign with very round corners, facing +z."""
    n = m.d(n, 16)
    pts = []
    for i in range(n):
        a = math.tau * i / n
        c, s = math.cos(a), math.sin(a)
        k = (abs(c) ** power + abs(s) ** power) ** (-1 / power)
        pts.append((c * k * w / 2, s * k * h / 2))
    return m.prism(pts, deep, at, col, mat, bevel=bevel, segs=1)


def teeth(r, n, deep=0.17):
    """The outline of a cog with chunky, slightly rounded teeth."""
    pts = []
    for k in range(n):
        for f, d in ((-0.3, 1.0), (-0.2, 0.0), (0.2, 0.0), (0.3, 1.0)):
            a = math.tau * (k + f) / n
            pts.append((r * (1 - deep * d) * math.cos(a), r * (1 - deep * d) * math.sin(a)))
    return pts

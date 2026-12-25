"""X-16 The children's own animals. One model each, named player_fox and so on.

Every number that something else depends on is copied from src/core/avatar3d.ts, so all the clothes, cars and
seats still fit: the skull is 1.08 x 0.94 x 0.98 round (0, 1.42, 0), the body 0.72 across, hands and feet turn about
the same places. Main fur is `accent` and second fur `accent2`: the child picks both. Eyes, mouth, rosy cheeks and
freckles are not here. The child picks those too, so avatar3d.ts puts them on."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402

FUR, FUR2 = ('white', 'accent'), ('white', 'accent2')
HEAD = 1.42
SKULL = (0.54, 0.47, 0.49)
BODY_R, BODY_Y, BODY_H = 0.36, 0.72, 0.14          # a capsule: 0.36 round, 0.28 between its ends


def lerp(a, b, k):
    return a + (b - a) * k


def smooth(pts, n):
    """A soft closed line through some points (Catmull-Rom), n steps between each two."""
    out, m = [], len(pts)
    for i in range(m):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % m], pts[(i + 2) % m]
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3) for k in (0, 1)))
    return out


def patch(m, line, depth, middle, col, mat, rings=5, proud=0.02):
    """A patch of the other fur, lying on the body: `line` is its edge seen from the front, depth(x, y) is how far
    forward the body is there. It is thin at its edge, so there is no step."""
    if sum(line[i - 1][0] * p[1] - p[0] * line[i - 1][1] for i, p in enumerate(line)) < 0:
        line = line[::-1]         # anticlockwise, so it faces us
    n = len(line)
    v = [(middle[0], middle[1], depth(*middle) + proud)]
    for r in range(1, rings + 1):
        k = r / rings
        for x, y in line:
            px, py = lerp(middle[0], x, k), lerp(middle[1], y, k)
            v.append((px, py, depth(px, py) + (proud if r < rings else 0.006)))
    f = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    f += [(1 + (r - 1) * n + i, 1 + r * n + i, 1 + r * n + (i + 1) % n, 1 + (r - 1) * n + (i + 1) % n) for r in range(1, rings) for i in range(n)]
    m.strip(v, f, col, mat, smooth_angle=80)


def tube(m, path, radii, col, mat, k, zig=0.0, close=(True, True), at=(0, 0, 0), rot=None, span=None):
    """A soft shape along a line in the y-z plane (a tail). `zig` gives its first edge a zigzag, like fluffy fur."""
    v, n, span = [], len(path), span or (0, len(path) - 1)
    for i, (y, z) in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(n - 1, i + 1)]
        d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
        uy, uz = -(b[1] - a[1]) / d, (b[0] - a[0]) / d        # across the line, in the plane
        for j in range(k):
            t = math.tau * j / k
            back = zig * (1 if j % 2 else -1) if i == 0 else 0
            v.append((radii[i] * math.cos(t), y + uy * radii[i] * math.sin(t) - uz * back, z + uz * radii[i] * math.sin(t) + uy * back))
    v, n = v[span[0] * k:(span[1] + 1) * k], span[1] - span[0] + 1
    f = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n - 1) for j in range(k)]
    if close[0]:
        f.append(tuple(range(k))[::-1])
    if close[1]:
        f.append(tuple(range((n - 1) * k, n * k)))
    m.solid(v, f, at, col, mat, rot=rot, smooth_angle=80)


# ---------------------------------------------------------------- the parts every animal has

def face_at(x, y):
    """How far forward the skull is, measured from the middle of the head."""
    q = 1 - (x / SKULL[0]) ** 2 - (y / SKULL[1]) ** 2
    return SKULL[2] * math.sqrt(max(0.0, q))


def chest_at(x, y):
    dy = max(0.0, abs(y - BODY_Y) - BODY_H)
    q = BODY_R ** 2 - x * x - dy * dy
    return math.sqrt(max(0.0, q))


def skull(m, seg=20):
    m.sphere(1.0, (0, HEAD, 0), *FUR, seg=m.d(seg, 14), scale=SKULL)


def torso(m):
    n = m.d(4, 2)
    prof = [(BODY_R * math.sin(math.pi / 2 * i / n), BODY_Y - BODY_H - BODY_R * math.cos(math.pi / 2 * i / n)) for i in range(n + 1)]
    prof += [(BODY_R * math.cos(math.pi / 2 * i / n), BODY_Y + BODY_H + BODY_R * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]
    m.lathe(prof, (0, 0, 0), *FUR, seg=m.d(18, 10), sharp=80)


def limbs(m, paw=FUR, arm=FUR, foot=None, toes=3, flipper=False, sole=True):
    foot = foot or paw
    for s, side in ((-1, 'l'), (1, 'r')):
        px, py, pz = 0.4 * s, 0.86, 0.04
        with m.node(f'arm_{side}', (px, py, pz)):
            m.sphere(1.0, (px + 0.03 * s, py - 0.1, pz + 0.02), *arm, seg=m.d(10, 6), scale=(0.082, 0.155, 0.082), rot=(0, 0, 0.35 * s))
        with m.node(f'hand_{side}', (px, py, pz)):
            hx, hy, hz = px + 0.06 * s, py - 0.2, pz + 0.04
            if flipper:
                m.sphere(1.0, (hx - 0.005 * s, hy + 0.02, hz - 0.02), *paw, seg=m.d(12, 8), scale=(0.062, 0.2, 0.13), rot=(0, 0, 0.3 * s))
            else:
                m.sphere(0.13, (hx, hy, hz), *paw, seg=m.d(12, 8), scale=(1, 1.02, 1))
            if m.lod == 0 and not flipper:
                m.sphere(0.055, (hx - 0.1 * s, hy + 0.01, hz + 0.055), *paw, seg=7, scale=(0.9, 1.15, 0.9))
        fx, fy, fz = 0.19 * s, 0.3, 0.05
        with m.node(f'leg_{side}', (fx, fy, fz)):
            # The foot, and just enough leg to join it to the body when it swings
            m.sphere(1.0, (fx, fy - 0.2, fz), *foot, seg=m.d(12, 8), scale=(0.155, 0.098, 0.2))
            m.sphere(1.0, (fx, fy - 0.12, fz - 0.03), *foot, seg=m.d(8, 6), scale=(0.115, 0.13, 0.115))
        if m.lod == 0 and toes:
            with m.node(f'toes_{side}', (fx, fy, fz)):  # off inside shoes
                for i in (-1, 0, 1):
                    m.sphere(0.058, (fx + i * 0.078, fy - 0.205, fz + 0.165 - abs(i) * 0.02), *foot, seg=7, scale=(1, 0.95, 1))
        if m.lod == 0 and sole:
            with m.node(f'sole_{side}', (fx, fy, fz)):
                m.sphere(0.07, (fx, fy - 0.272, fz + 0.07), *FUR2, seg=6, scale=(1.2, 0.5, 1.1))


def snout(m, col, mat, w=0.275, h=0.17, out=0.176, y=-0.13):
    m.sphere(1.0, (0, HEAD + y, 0.42), col, mat, seg=m.d(14, 10), scale=(w, h, out))


def nose(m, y=-0.055, z=0.595):
    """A soft triangle, broad side up."""
    m.sphere(0.06, (0, HEAD + y, z), 'ink', 'shiny', seg=m.d(10, 6), scale=(1.15, 0.72, 0.75))
    m.sphere(0.035, (0, HEAD + y - 0.03, z + 0.002), 'ink', 'shiny', seg=m.d(8, 6), scale=(0.8, 1, 0.75))


def ear(m, s, line, at, rot, col, mat, inner, depth=0.13):
    """A cupped ear: `line` is its outline (tip up, base at 0), fat at the back and hollow in front."""
    n = len(line)
    cy = sum(p[1] for p in line) / n
    ring = lambda k, z: [(x * k, cy + (y - cy) * k, z) for x, y in line]  # noqa: E731
    v = ring(0.7, 0.012) + ring(0.9, 0.055) + ring(1.0, 0.02) + ring(0.72, -depth * 0.62) + [(0, cy, -depth * 0.8)]
    f = [(r * n + i, (r + 1) * n + i, (r + 1) * n + (i + 1) % n, r * n + (i + 1) % n) for r in range(3) for i in range(n)]
    f += [(3 * n + i, 4 * n, 3 * n + (i + 1) % n) for i in range(n)] + [tuple(range(n))]
    m.solid(v, f, at, col, mat, rot=rot, smooth_angle=80)
    v = [(0, cy, 0.018)] + ring(0.74, 0.03)
    m.solid(v + [(0, cy, -0.02)], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(n + 1, 1 + (i + 1) % n, 1 + i) for i in range(n)], at, *inner, rot=rot, smooth_angle=80)


def tuft(m, base, tip, r, col, mat, k=6):
    """A soft lock of fur, fat in the middle and round at its point."""
    d = [tip[i] - base[i] for i in range(3)]
    L = math.sqrt(sum(c * c for c in d))
    u = [c / L for c in d]
    q = (1, 0, 0) if abs(u[0]) < 0.6 else (0, 0, 1)
    a = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]]
    n = math.sqrt(sum(c * c for c in a))
    a = [c / n for c in a]
    b = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]]
    v = []
    for rr, h in ((r * 0.85, 0), (r, L * 0.3), (r * 0.66, L * 0.68)):
        for j in range(k):
            t = math.tau * j / k
            v.append(tuple(base[i] + u[i] * h + rr * (a[i] * math.cos(t) + b[i] * math.sin(t)) for i in range(3)))
    v.append(tuple(tip))
    f = [(q * k + j, q * k + (j + 1) % k, (q + 1) * k + (j + 1) % k, (q + 1) * k + j) for q in (0, 1) for j in range(k)]
    f += [(2 * k + j, 2 * k + (j + 1) % k, 3 * k) for j in range(k)] + [tuple(range(k))[::-1]]
    m.solid(v, f, (0, 0, 0), col, mat, smooth_angle=80)


def flow(path, n):
    """A soft open line through some points, n steps between each two. Works for radii too."""
    out, last = [], len(path) - 1
    for i in range(last):
        p0, p1, p2, p3 = path[max(0, i - 1)], path[i], path[i + 1], path[min(last, i + 2)]
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3) for k in range(len(p1))))
    return out + [path[-1]]


# ---------------------------------------------------------------- the animals

def fox(m):
    with m.node('body'):
        torso(m)
    with m.node('belly'):
        # A soft white front, with a fluffy edge under the chin
        half = [(0.0, 1.09), (0.13, 1.06), (0.2, 0.93), (0.235, 0.76), (0.215, 0.58), (0.12, 0.43)]
        line = smooth(half + [(0, 0.385)] + [(-x, y) for x, y in half[:0:-1]], m.d(2, 1))
        patch(m, line, chest_at, (0, 0.74), *FUR2, rings=m.d(4, 3))
    if m.lod == 0:
        with m.node('ruff'):                          # off when a scarf or a bow tie goes there
            for x, y, dx in ((0, 0.93, 0), (-0.085, 0.965, -0.035), (0.085, 0.965, 0.035)):
                z = chest_at(x, y)
                tuft(m, (x, y + 0.05, z - 0.03), (x + dx, y - 0.09, z + 0.035), 0.06, *FUR2)
    limbs(m)
    with m.node('head', (0, HEAD, 0)):
        skull(m)
        # White cheeks that sweep up beside the nose, with the orange coming down between them
        half = [(0.0, -0.05), (0.07, -0.015), (0.17, -0.05), (0.28, -0.045), (0.395, 0.055), (0.462, 0.03), (0.44, -0.12), (0.33, -0.27), (0.17, -0.36)]
        line = smooth(half + [(0, -0.385)] + [(-x, y) for x, y in half[:0:-1]], m.d(2, 1))
        patch(m, [(x, y + HEAD) for x, y in line], lambda x, y: face_at(x, y - HEAD), (0, HEAD - 0.17), *FUR2, rings=m.d(4, 3))
        snout(m, *FUR2)
        nose(m)
        for s in (-1, 1):
            # Fluffy cheeks, low enough to miss every hat and pair of headphones
            tuft(m, (0.34 * s, HEAD - 0.08, 0.17), (0.34 * s, HEAD - 0.2, 0.473), 0.085, *FUR2, k=m.d(6, 5))
            tuft(m, (0.3 * s, HEAD - 0.2, 0.18), (0.3 * s, HEAD - 0.35, 0.447), 0.08, *FUR2, k=m.d(6, 5))
    if m.lod == 0:
        with m.node('lock', (0, HEAD, 0)):            # off under a hat
            for x, z, tx, tz in ((-0.05, 0.12, -0.09, 0.3), (0.05, 0.12, 0.1, 0.29), (0, 0.14, 0.01, 0.34)):
                tuft(m, (x, HEAD + 0.43, z), (tx, HEAD + 0.475, tz), 0.05, *FUR)
    for s, side in ((-1, 'l'), (1, 'r')):
        with m.node(f'ear_{side}', (0.29 * s, HEAD + 0.34, -0.02)):
            line = smooth([(0.0, 0.4), (0.085, 0.27), (0.165, 0.08), (0.12, -0.07), (0, -0.1), (-0.12, -0.07), (-0.165, 0.08), (-0.085, 0.27)], m.d(2, 1))
            ear(m, s, line, (0.29 * s, HEAD + 0.37, 0.0), (-0.06, 0.18 * s, -0.33 * s), *FUR, FUR2)
    with m.node('tail', (0, 0.5, -0.32)):
        path = [(0.5, -0.26), (0.48, -0.42), (0.5, -0.57), (0.58, -0.71), (0.71, -0.81), (0.85, -0.86)]
        rad = [0.05, 0.062, 0.105, 0.155, 0.178, 0.165]
        k = m.d(12, 8)
        tube(m, path, rad, *FUR, k)
        # The white end: its edge zigzags a little into the orange
        end = [(0.8, -0.845), (0.88, -0.865), (0.99, -0.86), (1.09, -0.82), (1.15, -0.77)]
        tube(m, end, [0.183, 0.172, 0.135, 0.078, 0.02], *FUR2, k, zig=0.045)
    m.marker('hat_socket', (0, HEAD, 0))


# ---- shapes several of them share

WHITE, INK = ('white', 'matte'), ('ink', 'shiny')


def mirror(half, bottom):
    """A whole outline from its right half (top middle first) and its lowest point."""
    return half + [(0, bottom)] + [(-x, y) for x, y in half[:0:-1]]


def tummy(m, fur=FUR2, wide=1.0, top=1.07, low=0.4):
    half = [(x * wide, lerp(top, low, k)) for x, k in ((0.0, 0), (0.13, 0.06), (0.205, 0.25), (0.24, 0.49), (0.215, 0.75), (0.12, 0.93))]
    with m.node('belly'):
        patch(m, smooth(mirror(half, low), m.d(2, 1)), chest_at, (0, (top + low) / 2), *fur, rings=m.d(4, 3))


def face(m, half, low, middle, fur=FUR2, proud=0.02):
    line = smooth(mirror(half, low), m.d(2, 1))
    patch(m, [(x, y + HEAD) for x, y in line], lambda x, y: face_at(x, y - HEAD), (0, HEAD + middle), *fur, rings=m.d(4, 3), proud=proud)


def on_skull(yaw, up, out=0.0):
    """A place on the head: yaw round from the front, up from its middle (both in radians)."""
    c = math.cos(up)
    d = (math.sin(yaw) * c, math.sin(up), math.cos(yaw) * c)
    return tuple(d[i] * (SKULL[i] + out) + (HEAD if i == 1 else 0) for i in range(3))


def on_body(yaw, y, out=0.0):
    k = chest_at(0, y) + out
    return (math.sin(yaw) * k, y, math.cos(yaw) * k)


def stripe(m, place, a, b, w, col, mat, n=5):
    """A soft painted stripe from a to b (each a pair for `place`), fat in the middle and pointed at its ends."""
    da, db = b[0] - a[0], b[1] - a[1]
    d = math.hypot(da, db)
    na, nb = -db / d * w, da / d * w
    v = []
    for i in range(n + 1):
        t = i / n
        k = math.sin(math.pi * (0.06 + 0.88 * t)) ** 0.7
        p, q = lerp(a[0], b[0], t), lerp(a[1], b[1], t)
        v += [place(p + na * k, q + nb * k, 0.008), place(p, q, 0.02), place(p - na * k, q - nb * k, 0.008)]
    f = []
    for i in range(n):
        for j in (0, 1):
            f.append((3 * i + j, 3 * i + j + 1, 3 * i + j + 4, 3 * i + j + 3))
    # Whichever way it was drawn, it faces out
    p, q, r = v[0], v[1], v[4]
    c = place((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0)
    u, w2 = [q[i] - p[i] for i in range(3)], [r[i] - p[i] for i in range(3)]
    nrm = (u[1] * w2[2] - u[2] * w2[1], u[2] * w2[0] - u[0] * w2[2], u[0] * w2[1] - u[1] * w2[0])
    if nrm[0] * c[0] + nrm[1] * (c[1] - (HEAD if place is on_skull else 0.72)) + nrm[2] * c[2] < 0:
        f = [g[::-1] for g in f]
    m.strip(v, f, col, mat)


def spot(m, place, yaw, y, r, col, mat, n=8):
    """A round spot lying on the head or body. `r` is in the same measure as `place`."""
    v = [place(yaw, y, 0.022)] + [place(yaw + r[0] * math.sin(math.tau * i / n), y + r[1] * math.cos(math.tau * i / n), 0.006) for i in range(n)]
    m.strip(v, [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)], col, mat)


def round_ear(m, s, r, at, fur, inner, turn=0.0):
    side = 'l' if s < 0 else 'r'
    with m.node(f'ear_{side}', (at[0] * s, HEAD + at[1], at[2])):
        n = m.d(14, 8)
        line = [(r * math.sin(-math.tau * i / n), r * math.cos(-math.tau * i / n)) for i in range(n)]
        ear(m, s, line, (at[0] * s, HEAD + at[1], at[2]), (0, turn * s, 0), *fur, inner)


def flat(m, line, thick, at, rot, col, mat):
    """A padded flat shape (a wing, a leaf): `line` is its outline, round some middle it can all be seen from."""
    n = len(line)
    cx, cy = sum(p[0] for p in line) / n, sum(p[1] for p in line) / n
    ring = lambda k, z: [(lerp(cx, x, k), lerp(cy, y, k), z) for x, y in line]  # noqa: E731
    v = ring(0.8, thick / 2) + ring(1, 0) + ring(0.8, -thick / 2) + [(cx, cy, thick / 2), (cx, cy, -thick / 2)]
    f = [(q * n + i, (q + 1) * n + i, (q + 1) * n + (i + 1) % n, q * n + (i + 1) % n) for q in (0, 1) for i in range(n)]
    f += [(3 * n, i, (i + 1) % n) for i in range(n)] + [(3 * n + 1, 2 * n + (i + 1) % n, 2 * n + i) for i in range(n)]
    m.solid(v, f, at, col, mat, rot=rot, smooth_angle=80)


def pillow(m, w, h, d, at, col, mat, seg=24, power=0.5):
    """A box so soft it is nearly a ball: the robot."""
    rows = seg // 2
    p = lambda c: math.copysign(abs(c) ** power, c)  # noqa: E731
    v = [(0, -h / 2, 0)]
    for i in range(1, rows):
        b = math.pi * (i / rows - 0.5)
        for j in range(seg):
            a = math.tau * (j + 0.5) / seg
            v.append((w / 2 * p(math.cos(b)) * p(math.sin(a)), h / 2 * p(math.sin(b)), d / 2 * p(math.cos(b)) * p(math.cos(a))))
    v.append((0, h / 2, 0))
    top = len(v) - 1
    f = [(0, 1 + (j + 1) % seg, 1 + j) for j in range(seg)]
    f += [(1 + i * seg + j, 1 + i * seg + (j + 1) % seg, 1 + (i + 1) * seg + (j + 1) % seg, 1 + (i + 1) * seg + j) for i in range(rows - 2) for j in range(seg)]
    f += [(top, 1 + (rows - 2) * seg + j, 1 + (rows - 2) * seg + (j + 1) % seg) for j in range(seg)]
    m.solid(v, f, at, col, mat, smooth_angle=80)


def forelock(m, fur=FUR):
    if m.lod == 0:
        with m.node('lock', (0, HEAD, 0)):
            for x, z, tx, tz in ((-0.05, 0.12, -0.09, 0.3), (0.05, 0.12, 0.1, 0.29), (0, 0.14, 0.01, 0.34)):
                tuft(m, (x, HEAD + 0.43, z), (tx, HEAD + 0.475, tz), 0.05, *fur)


def bobtail(m, col, mat):
    with m.node('tail', (0, 0.5, -0.32)):
        m.sphere(0.115, (0, 0.52, -0.38), col, mat, seg=m.d(10, 6))
        if m.lod == 0:
            for x, y in ((-0.06, 0.55), (0.06, 0.55), (-0.045, 0.46), (0.045, 0.46)):
                m.sphere(0.075, (x, y, -0.43), col, mat, seg=7)


def done(m):
    m.marker('hat_socket', (0, HEAD, 0))


# ---- and the other eleven

def panda(m):
    with m.node('body'):
        torso(m)
    tummy(m, WHITE, top=0.86)
    with m.node('marks'):                             # its dark shoulders; off under a top
        n = m.d(18, 12)
        rows = [(1.075, 0.004), (1.02, 0.016), (0.94, 0.016), (0.865, 0.006)]
        v = [on_body(math.tau * i / n, y + (0.05 * math.cos(math.tau * i / n) if q > 1 else 0), o) for q, (y, o) in enumerate(rows) for i in range(n)]
        m.strip(v, [(q * n + i, (q + 1) * n + i, (q + 1) * n + (i + 1) % n, q * n + (i + 1) % n) for q in range(3) for i in range(n)], *FUR2)
    limbs(m, FUR2, FUR2)
    with m.node('head', (0, HEAD, 0)):
        skull(m)
        snout(m, *WHITE, w=0.26, h=0.165)
        nose(m)
        for s in (-1, 1):
            # Droopy patches, with a pale rim so its eyes shine out
            n = m.d(12, 8)
            c, t = (0.205 * s, 0.055), 0.42 * s
            line = [(c[0] + 0.145 * math.sin(a) * math.cos(t) - 0.19 * math.cos(a) * math.sin(-t), c[1] + 0.19 * math.cos(a) * math.cos(t) + 0.145 * math.sin(a) * math.sin(-t)) for a in (math.tau * i / n for i in range(n))]
            patch(m, [(x, y + HEAD) for x, y in line], lambda x, y: face_at(x, y - HEAD), (c[0], c[1] + HEAD), *FUR2, rings=2)
            rim = [(0.19 * s + 0.124 * math.sin(math.tau * i / n), 0.082 + 0.15 * math.cos(math.tau * i / n)) for i in range(n)]
            patch(m, [(x, y + HEAD) for x, y in rim], lambda x, y: face_at(x, y - HEAD) + 0.02, (0.19 * s, 0.082 + HEAD), *WHITE, rings=1, proud=0.008)
    forelock(m)
    for s in (-1, 1):
        round_ear(m, s, 0.17, (0.38, 0.38, -0.05), FUR2, FUR2, 0.2)
    bobtail(m, *FUR2)
    done(m)


def lion(m):
    with m.node('body'):
        torso(m)
    tummy(m, ('ivory', 'matte'))
    limbs(m)
    with m.node('head', (0, HEAD, 0)):
        skull(m, 16)
        # A big soft mane: a ring of locks round its face, and the rest hanging down behind
        count, top = m.d(12, 10), []
        for i in range(count):
            a = math.tau * (i + 0.5) / count
            x, y = math.cos(a), math.sin(a)
            lock = ((x * 0.48, HEAD + y * 0.43, 0.0), (x * 0.76, HEAD + y * 0.71, -0.03), 0.145)
            if y > 0.6:
                top.append(lock)
            else:
                tuft(m, *lock, *FUR2, k=m.d(6, 5))
        for up, n in (((0.85, 3), (0.25, 4), (-0.35, 5)) if m.lod == 0 else ((0.5, 3), (-0.2, 4))):
            for i in range(n):
                yaw = math.pi + (i - (n - 1) / 2) * 0.48
                b, t = on_skull(yaw, up, 0.0), on_skull(yaw, up - 0.62, 0.18)
                tuft(m, (b[0], b[1], b[2] - 0.03), t, 0.17, *FUR2, k=m.d(6, 5))
        m.sphere(1.0, (0, HEAD, -0.1), *FUR2, seg=m.d(12, 8), scale=(0.6, 0.53, 0.45))
        snout(m, 'ivory', 'matte')
        nose(m)
    with m.node('lock', (0, HEAD, 0)):                # the top of the mane; off under a hat
        for lock in top:
            tuft(m, *lock, *FUR2, k=m.d(6, 5))
    for s in (-1, 1):
        round_ear(m, s, 0.13, (0.33, 0.42, 0.13), FUR, ('ivory', 'matte'), 0.1)
    with m.node('tail', (0, 0.5, -0.32)):
        path = [(0.5, -0.26), (0.47, -0.42), (0.52, -0.56), (0.66, -0.62), (0.78, -0.62)]
        tube(m, path, [0.05, 0.048, 0.045, 0.043, 0.04], *FUR, m.d(8, 6))
        for x, z in ((0, -0.68), (-0.06, -0.62), (0.06, -0.62), (0, -0.56)):
            tuft(m, (x * 0.4, 0.74, -0.62), (x * 1.3, 0.95 - abs(x), z), 0.075, *FUR2)
    done(m)


def frog(m):
    with m.node('body'):
        torso(m)
    tummy(m)
    limbs(m)
    with m.node('head', (0, HEAD, 0)):
        skull(m)
        for s in (-1, 1):
            m.sphere(0.172, (0.26 * s, HEAD + 0.34, 0.26), *FUR, seg=m.d(16, 10))
            m.sphere(0.018, (0.045 * s, HEAD + 0.045, 0.487), *INK, seg=6)
        # A pale chin, just below its smile
        face(m, [(0.0, -0.215), (0.16, -0.2), (0.3, -0.16), (0.345, -0.23), (0.24, -0.34)], -0.41, -0.29)
        if m.lod == 0:
            for yaw, up, k in ((2.5, 0.35, 0.2), (-2.55, 0.5, 0.15), (3.0, -0.05, 0.13), (-2.2, 0.02, 0.17), (2.1, 0.75, 0.13)):
                spot(m, on_skull, yaw, up, (k / math.cos(up), k), *FUR2)
    if m.lod == 0:
        with m.node('marks'):
            for yaw, y, k in ((2.7, 0.92, 0.07), (-2.75, 0.76, 0.085), (3.0, 0.62, 0.05)):
                spot(m, on_body, yaw, y, (k / 0.36, k), *FUR2)
    done(m)


def tiger(m):
    dark = ('ink', 'matte')
    with m.node('body'):
        torso(m)
    tummy(m)
    limbs(m)
    with m.node('marks'):
        for s in (-1, 1):
            for y in (0.96, 0.79, 0.62):
                stripe(m, on_body, (0.85 * s, y - 0.03), (2.0 * s, y + 0.02), 0.032, *dark, n=m.d(5, 3))
    with m.node('head', (0, HEAD, 0)):
        skull(m)
        face(m, [(0.0, -0.08), (0.1, -0.05), (0.24, -0.09), (0.39, -0.03), (0.43, -0.13), (0.33, -0.27), (0.17, -0.36)], -0.385, -0.19)
        snout(m, *FUR2)
        nose(m)
        for s in (-1, 1):
            for up, a, b in ((0.06, 1.12, 1.75), (-0.2, 1.15, 1.72), (0.34, 1.05, 1.7)):
                stripe(m, on_skull, (a * s, up - 0.04), (b * s, up + 0.06), 0.052, *dark, n=m.d(4, 3))
            tuft(m, (0.36 * s, HEAD - 0.13, 0.2), (0.62 * s, HEAD - 0.27, 0.14), 0.09, *FUR2, k=m.d(6, 5))
        # The three on its forehead, and three down the back
        stripe(m, on_skull, (0.0, 0.62), (0.0, 1.2), 0.075, *dark, n=m.d(4, 3))
        for s in (-1, 1):
            stripe(m, on_skull, (0.3 * s, 0.72), (0.5 * s, 1.1), 0.075, *dark, n=m.d(4, 3))
        if m.lod == 0:
            for up in (0.55, 0.2, -0.15):
                stripe(m, on_skull, (math.pi - 0.5, up), (math.pi + 0.5, up), 0.06, *dark)
    for s in (-1, 1):
        round_ear(m, s, 0.16, (0.38, 0.38, -0.05), FUR, FUR2, 0.15)
    with m.node('tail', (0, 0.5, -0.32)):
        path = [(0.5, -0.26), (0.46, -0.41), (0.5, -0.55), (0.62, -0.64), (0.77, -0.66), (0.89, -0.61), (0.93, -0.55)]
        k = m.d(8, 6)
        for i in range(6):
            tube(m, path, [0.058, 0.06, 0.06, 0.06, 0.06, 0.058, 0.03], *(FUR if i % 2 == 0 else dark), k, close=(i == 0, i == 5), span=(i, i + 1))
    done(m)


def rabbit(m):
    with m.node('body'):
        torso(m)
    tummy(m)
    if m.lod == 0:
        with m.node('ruff'):
            for x, y, dx in ((0, 0.93, 0), (-0.085, 0.965, -0.035), (0.085, 0.965, 0.035)):
                z = chest_at(x, y)
                tuft(m, (x, y + 0.05, z - 0.03), (x + dx, y - 0.09, z + 0.035), 0.06, *FUR2)
    limbs(m)
    with m.node('head', (0, HEAD, 0)):
        skull(m)
        snout(m, *FUR2, w=0.2, h=0.13, out=0.16, y=-0.17)
        for s in (-1, 1):                              # two soft whisker pads
            m.sphere(1.0, (0.1 * s, HEAD - 0.125, 0.44), *FUR2, seg=m.d(12, 8), scale=(0.155, 0.125, 0.145))
        nose(m)
    forelock(m)
    for s, side in ((-1, 'l'), (1, 'r')):
        with m.node(f'ear_{side}', (0.17 * s, HEAD + 0.38, -0.03)):
            line = smooth([(0.0, 0.66), (0.085, 0.56), (0.12, 0.36), (0.1, 0.14), (0.06, 0.0), (0, -0.04), (-0.06, 0.0), (-0.1, 0.14), (-0.12, 0.36), (-0.085, 0.56)], m.d(2, 1))
            ear(m, s, line, (0.17 * s, HEAD + 0.38, -0.03), (-0.05, 0.1 * s, -0.13 * s), *FUR, FUR2, depth=0.1)
    bobtail(m, *WHITE)
    done(m)


def koala(m):
    with m.node('body'):
        torso(m)
    tummy(m)
    limbs(m)
    with m.node('head', (0, HEAD, 0)):
        skull(m)
        snout(m, *FUR2, w=0.235, h=0.15, out=0.17, y=-0.17)
        # Its big soft nose
        m.sphere(1.0, (0, HEAD - 0.045, 0.505), *INK, seg=m.d(14, 8), scale=(0.088, 0.115, 0.095))
    forelock(m)
    for s in (-1, 1):
        round_ear(m, s, 0.21, (0.43, 0.33, -0.05), FUR, FUR2, 0.25)
        if m.lod == 0:
            with m.node('ear_l' if s < 0 else 'ear_r', (0.43 * s, HEAD + 0.33, -0.05)):
                for a in (-0.5, 0.1, 0.7, 1.3, 1.9):
                    dx, dy = math.cos(a), math.sin(a)
                    tuft(m, ((0.43 + dx * 0.13) * s, HEAD + 0.33 + dy * 0.13, -0.04), ((0.43 + dx * 0.265) * s, HEAD + 0.33 + dy * 0.265, -0.02), 0.062, *FUR, k=5)
                for a in (-0.4, 0.3, 1.0):
                    dx, dy = math.cos(a), math.sin(a)
                    tuft(m, ((0.4 + dx * 0.04) * s, HEAD + 0.31 + dy * 0.04, -0.005), ((0.4 + dx * 0.17) * s, HEAD + 0.31 + dy * 0.17, 0.03), 0.045, *FUR2, k=5)
    bobtail(m, *FUR)
    done(m)


RAINBOW = ['pink', 'orange', 'yellow', 'green', 'blue', 'purple']


def unicorn(m):
    with m.node('body'):
        torso(m)
    tummy(m)
    limbs(m, toes=0, sole=False)
    for s, side in ((-1, 'l'), (1, 'r')):             # hooves; off inside shoes
        with m.node(f'sole_{side}', (0.19 * s, 0.3, 0.05)):
            m.lathe([(0.12, 0.035), (0.172, 0.04), (0.168, 0.105), (0.14, 0.135)], (0.19 * s, 0, 0.055), *FUR2, seg=m.d(12, 8), sharp=80, scale=(1, 1, 1.24))
    with m.node('head', (0, HEAD, 0)):
        skull(m)
        snout(m, *FUR2)
        for s in (-1, 1):
            m.sphere(0.024, (0.075 * s, HEAD - 0.075, 0.585), *INK, seg=6, scale=(1, 1.25, 0.7))
        # The mane down the back of its head, a curl of each colour
        for i, c in enumerate(RAINBOW):
            if i == 0:
                continue                               # the first is with the horn, off under a hat
            up = 0.95 - i * 0.33
            for s in ((-1, 1) if m.lod == 0 else (0,)):
                x, y, z = on_skull(math.pi + 0.13 * s, up, -0.01)
                x2, y2, z2 = on_skull(math.pi + 0.24 * s, up - 0.5, 0.15)
                tuft(m, (x, y, z), (x2, y2, z2), 0.105, c, 'toy', k=m.d(6, 5))
    with m.node('lock', (0, HEAD, 0)):
        for s in (-1, 1):
            tuft(m, on_skull(math.pi + 0.13 * s, 0.95, -0.01), on_skull(math.pi + 0.24 * s, 0.45, 0.15), 0.105, RAINBOW[0], 'toy', k=m.d(6, 5))
        prof = [(0.082, 0)]
        for i in range(m.d(5, 1)):
            r1 = 0.082 * (1 - (i + 0.5) / 5.6)
            prof += [(r1 + 0.012, 0.03 + i * 0.066), (r1 - 0.004, 0.062 + i * 0.066)]
        m.lathe(prof + [(0, 0.38)], (0, HEAD + 0.4, 0.23), 'yellow', 'shiny', seg=m.d(10, 6), sharp=80, rot=(0.34, 0, 0), ends=(False, True))
        for i, (x, tx, ty, tz) in enumerate(((-0.05, -0.17, 0.41, 0.31), (0.05, 0.19, 0.4, 0.28), (0.0, -0.05, 0.38, 0.4))):
            tuft(m, (x, HEAD + 0.45, 0.06), (tx, HEAD + ty, tz), 0.075, RAINBOW[(0, 2, 5)[i]], 'toy', k=m.d(6, 5))
    for s, side in ((-1, 'l'), (1, 'r')):
        with m.node(f'ear_{side}', (0.3 * s, HEAD + 0.34, -0.04)):
            line = smooth([(0.0, 0.27), (0.07, 0.17), (0.105, 0.05), (0.07, -0.06), (0, -0.08), (-0.07, -0.06), (-0.105, 0.05), (-0.07, 0.17)], m.d(2, 1))
            ear(m, s, line, (0.3 * s, HEAD + 0.38, -0.02), (-0.05, 0.15 * s, -0.4 * s), *FUR, FUR2, depth=0.1)
    with m.node('tail', (0, 0.5, -0.32)):
        for i, c in enumerate(RAINBOW[:5] if m.lod == 0 else RAINBOW[1:4]):
            x = (i - 2) * 0.062 if m.lod == 0 else (i - 1) * 0.1
            out = 0.05 * abs(i - 2)
            line = flow([(0.56, -0.28, 0.045), (0.62, -0.43, 0.07), (0.5, -0.57 + out, 0.08), (0.33, -0.56 + out, 0.065), (0.22, -0.63 + out, 0.014)], m.d(2, 1))
            tube(m, [p[:2] for p in line], [p[2] for p in line], c, 'toy', 5, at=(x, 0, 0), rot=None)
    done(m)


def octopus(m):
    with m.node('body'):
        torso(m)
    tummy(m)
    limbs(m, toes=0)
    with m.node('skirt'):
        for yaw in (1.05, 1.85, 2.65, -1.05, -1.85, -2.65):
            path = [(0.46, 0.16), (0.33, 0.29), (0.17, 0.36), (0.085, 0.45), (0.12, 0.555), (0.2, 0.55), (0.215, 0.48)]
            rad = [0.1, 0.094, 0.082, 0.07, 0.056, 0.044, 0.02]
            line = flow([p + (q,) for p, q in zip(path, rad)], 2) if m.lod == 0 else [p + (q,) for p, q in zip(path, rad)][::2]
            tube(m, [p[:2] for p in line], [p[2] for p in line], *FUR, m.d(8, 6), rot=(0, yaw, 0))
    with m.node('head', (0, HEAD, 0)):
        skull(m)
        for yaw, up, k in ((-0.72, 0.8, 0.17), (0.25, 1.05, 0.12), (0.95, 0.62, 0.13)):
            spot(m, on_skull, yaw, up, (k / math.cos(up), k), *FUR2, n=m.d(9, 6))
        if m.lod == 0:
            for yaw, up, k in ((2.4, 0.5, 0.2), (-2.6, 0.75, 0.14), (3.0, 0.05, 0.16), (-2.1, 0.15, 0.2), (-2.75, -0.2, 0.1)):
                spot(m, on_skull, yaw, up, (k / math.cos(up), k), *FUR2, n=9)
    done(m)


def dragon(m):
    with m.node('body'):
        torso(m)
    with m.node('belly'):                             # soft plates, like a toy crocodile's
        rows = m.d(5, 3)
        for i in range(rows):
            y0, y1 = 0.42 + i * 0.64 / rows, 0.42 + (i + 1) * 0.64 / rows - 0.018
            n, v = m.d(6, 4), []
            for q, (y, o) in enumerate(((y0, 0.004), (lerp(y0, y1, 0.3), 0.03), (lerp(y0, y1, 0.75), 0.026), (y1, 0.004))):
                w = 0.72 * math.sin(math.pi * lerp(0.2, 0.8, (y - 0.42) / 0.64)) ** 0.8
                v += [on_body(lerp(-w, w, j / n), y, o if 0 < j < n else 0.002) for j in range(n + 1)]
            m.strip(v, [(q * (n + 1) + j, q * (n + 1) + j + 1, (q + 1) * (n + 1) + j + 1, (q + 1) * (n + 1) + j) for q in range(3) for j in range(n)], *FUR2)
    limbs(m)
    with m.node('head', (0, HEAD, 0)):
        skull(m)
        snout(m, *FUR2)
        for s in (-1, 1):
            m.sphere(0.03, (0.085 * s, HEAD - 0.055, 0.572), *INK, seg=m.d(8, 6), scale=(1, 0.85, 0.6))
        if m.lod == 0:
            for up, k in ((2.65, 0.15), (3.1, 0.12)):       # the crest down the back of its head
                x, y, z = on_skull(0, up, -0.02)
                x2, y2, z2 = on_skull(0, up + 0.15, k)
                tuft(m, (x, y, z), (x2, y2, z2), 0.075, *FUR2)
    for s, side in ((-1, 'l'), (1, 'r')):
        with m.node(f'ear_{side}', (0.24 * s, HEAD + 0.36, -0.06)):
            # Little rounded horns, and a leaf-shaped ear outside each
            tube(m, [(0, 0), (0.12, -0.01), (0.21, -0.04), (0.27, -0.09)], [0.085, 0.072, 0.05, 0.018], *FUR2, m.d(8, 6), at=(0.2 * s, HEAD + 0.38, -0.04), rot=(0, 0, -0.3 * s))
            line = smooth([(0.0, 0.25), (0.075, 0.13), (0.08, 0.02), (0, -0.05), (-0.08, 0.02), (-0.075, 0.13)], m.d(2, 1))
            ear(m, s, line, (0.44 * s, HEAD + 0.26, -0.03), (-0.05, 0.2 * s, -0.95 * s), *FUR, FUR2, depth=0.08)
    if m.lod == 0:
        with m.node('lock', (0, HEAD, 0)):
            tuft(m, (0, HEAD + 0.43, 0.03), (0, HEAD + 0.585, -0.04), 0.075, *FUR2)
            tuft(m, on_skull(0, 2.2, -0.02), on_skull(0, 2.35, 0.17), 0.075, *FUR2)
    with m.node('back'):                              # off when a bag, cape or jetpack goes there
        for s in (-1, 1):
            line = [(0.0, 0.0), (0.05, 0.16), (0.18, 0.27), (0.34, 0.28), (0.45, 0.2), (0.38, 0.12), (0.37, 0.0), (0.27, 0.0), (0.21, -0.1), (0.12, -0.05)]
            flat(m, [(x * s, y) for x, y in smooth(line, m.d(2, 1))][::s], 0.05, (0.08 * s, 0.84, -0.36), (0.15, 0.35 * s, 0.1 * s), *FUR2)
        for y in (0.99, 0.72, 0.6):
            tuft(m, (0, y, -0.32), (0, y + 0.03, -0.46), 0.065, *FUR2)
    with m.node('tail', (0, 0.5, -0.32)):
        path = [(0.46, -0.24), (0.37, -0.42), (0.32, -0.58), (0.36, -0.73), (0.47, -0.82)]
        tube(m, path, [0.16, 0.13, 0.095, 0.065, 0.04], *FUR, m.d(10, 6))
        for y, z, d in ((0.47, -0.45, 0.06), (0.4, -0.6, 0.02)):
            tuft(m, (0, y, z), (0, y + 0.1, z - d), 0.05, *FUR2, k=5)
        leaf = smooth([(0, 0.24), (0.1, 0.1), (0.06, -0.02), (0, -0.04), (-0.06, -0.02), (-0.1, 0.1)], m.d(2, 1))
        flat(m, leaf[::-1], 0.07, (0, 0.47, -0.82), (-0.5, 0, 0), *FUR2)
    done(m)


def robot(m):
    n = m.d(24, 16)
    with m.node('body'):
        pillow(m, 0.8, 0.75, 0.6, (0, 0.72, 0), *FUR, seg=n)
    for s, side in ((-1, 'l'), (1, 'r')):
        px, py, pz = 0.4 * s, 0.86, 0.04
        with m.node(f'arm_{side}', (px, py, pz)):     # a bendy pipe
            k = [0.085, 0.066, 0.082, 0.064, 0.08, 0.062]
            m.lathe([(k[i], 0.1 - i * 0.045) for i in range(6)], (px + 0.03 * s, py - 0.1, pz + 0.02), *FUR, seg=m.d(12, 8), sharp=80, rot=(0, 0, 0.35 * s))
        with m.node(f'hand_{side}', (px, py, pz)):
            hx, hy, hz = px + 0.06 * s, py - 0.2, pz + 0.04
            pillow(m, 0.25, 0.25, 0.25, (hx, hy, hz), *FUR, seg=m.d(12, 8), power=0.75)
            m.sphere(0.055, (hx - 0.105 * s, hy + 0.02, hz + 0.06), *FUR, seg=7)
            m.lathe([(0.075, 0.09), (0.105, 0.12), (0.1, 0.15), (0.07, 0.16)], (hx - 0.012 * s, hy, hz - 0.01), *FUR, seg=m.d(12, 8), sharp=80)
        fx, fz = 0.19 * s, 0.05
        with m.node(f'leg_{side}', (fx, 0.3, fz)):
            pillow(m, 0.31, 0.17, 0.42, (fx, 0.1, fz + 0.01), *FUR, seg=m.d(14, 8), power=0.6)
            m.lathe([(0.1, 0.16), (0.078, 0.2), (0.095, 0.24), (0.075, 0.28), (0.09, 0.33)], (fx, 0, fz - 0.03), *FUR, seg=m.d(10, 6), sharp=80)
    with m.node('head', (0, HEAD, 0)):
        pillow(m, 1.05, 0.82, 0.86, (0, HEAD, 0), *FUR, seg=n)
        pillow(m, 0.88, 0.58, 0.12, (0, HEAD, 0.4), *FUR2, seg=n, power=0.42)       # the frame of its screen
        pillow(m, 0.8, 0.5, 0.12, (0, HEAD, 0.42), 'ink', 'shiny', seg=n, power=0.42)
        for s in (-1, 1):                              # ears like dials
            m.lathe([(0.15, -0.02), (0.15, 0.05), (0.11, 0.085), (0, 0.09)], (0.5 * s, HEAD, 0), *FUR2, seg=m.d(14, 8), sharp=50, rot=(0, 0, -math.pi / 2 * s), ends=(False, True))
    with m.node('lock', (0, HEAD, 0)):
        m.lathe([(0.12, 0.39), (0.11, 0.425), (0.035, 0.45), (0.026, 0.62)], (0, HEAD, 0), 'steel', 'tin', seg=m.d(10, 6), sharp=60, ends=(False, False))
        m.sphere(0.09, (0, HEAD + 0.7, 0), *FUR2, seg=m.d(12, 8))
    done(m)


def penguin(m):
    beak = ('orange', 'matte')
    with m.node('body'):
        torso(m)
    tummy(m, wide=1.22, top=1.09, low=0.375)
    limbs(m, FUR, FUR, foot=beak, flipper=True, sole=False)
    with m.node('head', (0, HEAD, 0)):
        skull(m)
        # A white heart round its eyes
        face(m, [(0.0, 0.16), (0.09, 0.25), (0.21, 0.285), (0.335, 0.22), (0.4, 0.07), (0.385, -0.1), (0.3, -0.25), (0.16, -0.34)], -0.37, -0.04)
        m.sphere(1.0, (0, HEAD - 0.12, 0.45), *beak, seg=m.d(14, 10), scale=(0.2, 0.125, 0.17))
        m.sphere(1.0, (0, HEAD - 0.17, 0.43), *beak, seg=m.d(12, 8), scale=(0.17, 0.12, 0.17))
    forelock(m)
    with m.node('tail', (0, 0.5, -0.32)):
        tube(m, [(0.52, -0.24), (0.45, -0.38), (0.42, -0.5), (0.43, -0.56)], [0.13, 0.1, 0.06, 0.02], *FUR, m.d(8, 6))
    done(m)


BUILDS = {'player_' + f.__name__: f for f in (fox, panda, lion, frog, tiger, rabbit, koala, unicorn, octopus, dragon, robot, penguin)}

if __name__ == '__main__':
    tb.run_many(BUILDS, budget=3500)

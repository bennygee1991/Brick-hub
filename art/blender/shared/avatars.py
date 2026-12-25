"""X-16 The children's own animals. player_fox first; the other eleven follow once its look is agreed.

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


def tube(m, path, radii, col, mat, k, zig=0.0, close=(True, True)):
    """A soft shape along a line in the y-z plane (a tail). `zig` gives its first edge a zigzag, like fluffy fur."""
    v, n = [], len(path)
    for i, (y, z) in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(n - 1, i + 1)]
        d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
        uy, uz = -(b[1] - a[1]) / d, (b[0] - a[0]) / d        # across the line, in the plane
        for j in range(k):
            t = math.tau * j / k
            back = zig * (1 if j % 2 else -1) if i == 0 else 0
            v.append((radii[i] * math.cos(t), y + uy * radii[i] * math.sin(t) - uz * back, z + uz * radii[i] * math.sin(t) + uy * back))
    f = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n - 1) for j in range(k)]
    if close[0]:
        f.append(tuple(range(k))[::-1])
    if close[1]:
        f.append(tuple(range((n - 1) * k, n * k)))
    m.solid(v, f, (0, 0, 0), col, mat, smooth_angle=80)


# ---------------------------------------------------------------- the parts every animal has

def face_at(x, y):
    """How far forward the skull is, measured from the middle of the head."""
    q = 1 - (x / SKULL[0]) ** 2 - (y / SKULL[1]) ** 2
    return SKULL[2] * math.sqrt(max(0.0, q))


def chest_at(x, y):
    dy = max(0.0, abs(y - BODY_Y) - BODY_H)
    q = BODY_R ** 2 - x * x - dy * dy
    return math.sqrt(max(0.0, q))


def skull(m):
    m.sphere(1.0, (0, HEAD, 0), *FUR, seg=m.d(20, 14), scale=SKULL)


def torso(m):
    n = m.d(4, 2)
    prof = [(BODY_R * math.sin(math.pi / 2 * i / n), BODY_Y - BODY_H - BODY_R * math.cos(math.pi / 2 * i / n)) for i in range(n + 1)]
    prof += [(BODY_R * math.cos(math.pi / 2 * i / n), BODY_Y + BODY_H + BODY_R * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]
    m.lathe(prof, (0, 0, 0), *FUR, seg=m.d(18, 10), sharp=80)


def limbs(m, paw=FUR):
    for s, side in ((-1, 'l'), (1, 'r')):
        px, py, pz = 0.4 * s, 0.86, 0.04
        with m.node(f'arm_{side}', (px, py, pz)):
            m.sphere(1.0, (px + 0.03 * s, py - 0.1, pz + 0.02), *FUR, seg=m.d(10, 6), scale=(0.082, 0.155, 0.082), rot=(0, 0, 0.35 * s))
        with m.node(f'hand_{side}', (px, py, pz)):
            hx, hy, hz = px + 0.06 * s, py - 0.2, pz + 0.04
            m.sphere(0.13, (hx, hy, hz), *paw, seg=m.d(12, 8), scale=(1, 1.02, 1))
            if m.lod == 0:
                m.sphere(0.055, (hx - 0.1 * s, hy + 0.01, hz + 0.055), *paw, seg=7, scale=(0.9, 1.15, 0.9))
        fx, fy, fz = 0.19 * s, 0.3, 0.05
        with m.node(f'leg_{side}', (fx, fy, fz)):
            # The foot, and just enough leg to join it to the body when it swings
            m.sphere(1.0, (fx, fy - 0.2, fz), *paw, seg=m.d(12, 8), scale=(0.155, 0.098, 0.2))
            m.sphere(1.0, (fx, fy - 0.12, fz - 0.03), *paw, seg=m.d(8, 6), scale=(0.115, 0.13, 0.115))
        if m.lod == 0:
            with m.node(f'toes_{side}', (fx, fy, fz)):  # off inside shoes
                for i in (-1, 0, 1):
                    m.sphere(0.058, (fx + i * 0.078, fy - 0.205, fz + 0.165 - abs(i) * 0.02), *paw, seg=7, scale=(1, 0.95, 1))
        if m.lod == 0:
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
    prof = [(r * 0.85, 0), (r, L * 0.3), (r * 0.66, L * 0.68), (0, L)]
    yaw, tilt = math.atan2(d[0], d[2]), math.acos(max(-1, min(1, d[1] / L)))
    m.lathe(prof, base, col, mat, seg=k, sharp=80, rot=(tilt, yaw, 0), ends=(False, True))


# ---------------------------------------------------------------- the animals

def fox(m):
    d = m.d(4, 2)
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
            tuft(m, (0.34 * s, HEAD - 0.08, 0.17), (0.635 * s, HEAD - 0.2, 0.1), 0.085, *FUR2, k=m.d(6, 5))
            tuft(m, (0.3 * s, HEAD - 0.2, 0.18), (0.555 * s, HEAD - 0.35, 0.1), 0.08, *FUR2, k=m.d(6, 5))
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


BUILDS = {'player_fox': fox}

if __name__ == '__main__':
    tb.run_many({'player_fox': fox}, budget=3500)

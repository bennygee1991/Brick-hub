"""What the museum's exhibit toys share. Each toy stands on the ground, about 1.2 high and 1.3 wide, to fill its case.

The game moves these parts by name when a toy wakes up or does something silly:
turn (round and round), sway (rocks from side to side), nod (tips forward and back), hop (jumps), swell (puffs up).
Animals have eyes. Things, planets and vehicles never do."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))

FLAT = (math.pi / 2, 0, 0)
SIDE = (0, 0, math.pi / 2)


def mix(a, b, k):
    """A palette colour, part of the way to another."""
    import toybrick as tb
    a, b = tb.P[a], tb.P[b]
    return '#' + ''.join(f'{round(int(a[i:i + 2], 16) * (1 - k) + int(b[i:i + 2], 16) * k):02X}' for i in (1, 3, 5))


def eye(m, x, y, z, r=0.07, turn=0.0):
    s = 1 if x >= 0 else -1
    m.sphere(r, (x, y, z), 'white', 'shiny', seg=12, scale=(1, 1.08, 0.6), rot=(0, turn * s, 0))
    m.sphere(r * 0.62, (x - 0.1 * r * s, y, z + r * 0.36), 'ink', 'shiny', seg=10, scale=(1, 1.1, 0.55), rot=(0, turn * s, 0))
    m.sphere(r * 0.2, (x + r * 0.16, y + r * 0.3, z + r * 0.68), 'white', 'shiny', seg=6)


def smile(m, x, y, z, w=0.07, col='ink'):
    m.torus(w, w * 0.17, (x, y, z), col, 'matte', seg=10, rseg=5, arc=2.2, rot=(0, 0, -math.pi / 2 - 1.1))


def pebble(m, r, at, col, sc=(1.1, 0.75, 1)):
    m.sphere(r, at, col, 'matte', seg=9, scale=sc)


def rod(m, a, b, r, col, mat='toy', seg=8, r2=None):
    """A round bar from a to b."""
    import toybrick as tb  # noqa: F401
    d = [b[i] - a[i] for i in range(3)]
    n = math.sqrt(sum(c * c for c in d))
    # Turn the upright bar to point along d: about z first, then about x
    rx = math.atan2(d[2], math.hypot(d[0], d[1])) if abs(d[2]) > 1e-6 else 0
    rz = -math.atan2(d[0], d[1])
    if abs(d[2]) < 1e-6 or abs(d[0]) < 1e-6:
        rot = (math.atan2(d[2], d[1]), 0, 0) if abs(d[0]) < 1e-6 else (0, 0, rz)
        m.cyl(r2 or r, r, n, [(a[i] + b[i]) / 2 for i in range(3)], col, mat, seg=seg, rot=rot, bevel=0)
        return
    beads(m, [a, b], r, col, mat, seg, r2)


def beads(m, path, r, col, mat='toy', seg=8, r2=None, ring=False):
    """A soft tube through points, thick r at the start and r2 at the end (or r(t) for a shape of its own)."""
    n = len(path)
    k = m.d(seg, max(5, seg - 3))
    r2 = (r(1) if callable(r) else r) if r2 is None else r2
    V, F = [], []
    up = (0, 1, 0)
    for i, p in enumerate(path):
        q, s = path[max(0, i - 1)], path[min(n - 1, i + 1)]
        d = [s[c] - q[c] for c in range(3)]
        L = math.sqrt(sum(c * c for c in d)) or 1
        d = [c / L for c in d]
        ref = up if abs(d[1]) < 0.9 else (0, 0, 1)
        a = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]
        L = math.sqrt(sum(c * c for c in a)) or 1
        a = [c / L for c in a]
        b = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]]
        rr = r(i / (n - 1)) if callable(r) else r + (r2 - r) * i / (n - 1)
        for j in range(k):
            t = math.tau * j / k
            V.append(tuple(p[c] + rr * (math.cos(t) * a[c] + math.sin(t) * b[c]) for c in range(3)))
    for i in range(n - 1):
        for j in range(k):
            F.append([i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j])
    if ring:
        F += [[(n - 1) * k + j, (n - 1) * k + (j + 1) % k, (j + 1) % k, j] for j in range(k)]
        m.solid(V, F, (0, 0, 0), col, mat, smooth_angle=80)
        return
    F += [list(range(k)), [(n - 1) * k + j for j in range(k)][::-1]]
    m.solid(V, F, (0, 0, 0), col, mat, smooth_angle=80)
    m.sphere(r2 * 1.02, path[-1], col, mat, seg=k)


def curve(f, n):
    return [f(i / n) for i in range(n + 1)]


def flower(m, x, y, z, R, col, mid='yellow', n=8, tilt=0.0, mat='toy'):
    """A flower head facing +z."""
    for i in range(n):
        a = math.tau * i / n
        m.sphere(R * 0.36, (x + math.cos(a) * R * 0.68, y + math.sin(a) * R * 0.68, z), col, mat, seg=9, scale=(1.35, 0.85, 0.35), rot=(0, 0, a))
    m.sphere(R * 0.44, (x, y, z + 0.02), mid, 'matte', seg=14, scale=(1, 1, 0.45))


def pot(m, x, z, r, h, col='terracotta'):
    m.lathe([(0, 0), (r * 0.72, 0), (r * 0.95, h * 0.72), (r * 1.08, h * 0.72), (r * 1.08, h), (r * 0.9, h), (r * 0.88, h * 0.86), (0, h * 0.86)], (x, 0, z), col, 'matte', seg=18)
    m.cyl(r * 0.88, r * 0.88, 0.03, (x, h * 0.88, z), 'wood', 'matte', seg=14, bevel=0)


def leaf(m, x, y, z, size, turn, tilt=0.5, col='leaf'):
    m.sphere(size, (x + math.cos(turn) * size * 0.9, y + tilt * size * 0.7, z + math.sin(turn) * size * 0.9), col, 'toy', seg=9, scale=(1.05, 0.16, 0.5), rot=(0, -turn, tilt))


def crater(m, c, R, d, r, floor, rim):
    """A shallow crater on a ball: centre c, radius R, in direction d."""
    ref = (0, 1, 0) if abs(d[1]) < 0.9 else (1, 0, 0)
    a = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]
    L = math.sqrt(sum(q * q for q in a))
    a = [q / L for q in a]
    b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]]
    n, D = m.d(14, 9), math.sqrt(R * R - r * r)

    def ringat(rr, up):
        return [tuple(c[q] + d[q] * up + rr * (math.cos(math.tau * i / n) * a[q] + math.sin(math.tau * i / n) * b[q]) for q in range(3)) for i in range(n)]
    V = [tuple(c[q] + d[q] * (R + 0.004) for q in range(3)), *ringat(r, D + 0.006), tuple(c[q] + d[q] * (D - 0.05) for q in range(3))]
    F = [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)] + [[n + 1, 1 + (i + 1) % n, 1 + i] for i in range(n)]
    m.solid(V, F, (0, 0, 0), floor, 'matte', smooth_angle=80)
    if m.hi:
        beads(m, ringat(r, D + 0.004), 0.016, rim, 'matte', 6, ring=True)

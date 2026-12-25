"""C01 to C09 Who lives in the Hollow: Pebblings and their felt hats, Old Granite, Hazel, the Gobblegrubs, Toasty and
Lumen. Each is a few parts, named for what the game moves. A Pebbling's hat is painted by the game (`accent`).
Pebblings, Granite, Toasty and Lumen face us; Hazel and the Gobblegrub face right."""
import math
from _hollow import FLAT, H, SIDE, blob, tb

TAU = math.tau


def smile(m, at, r=0.05, t=0.014, flip=True):
    m.torus(r, t, at, 'ink', 'shiny', seg=m.d(8, 5), rseg=4, arc=math.pi, rot=(0, 0, math.pi if flip else 0))


def eye(m, x, y, z, r, side=False):
    """White, with a big dark middle and a glint."""
    dx, dz = (1, 0) if side else (0, 1)
    k = (0.5, 1.1, 1) if side else (1, 1.1, 0.5)
    m.sphere(r, (x, y, z), 'white', 'shiny', seg=m.d(12, 8), scale=k)
    m.sphere(r * 0.66, (x + dx * r * 0.3, y, z + dz * r * 0.3), 'ink', 'shiny', seg=m.d(10, 6), scale=(0.45, 1.05, 1) if side else (1, 1.05, 0.45))
    if m.hi:
        m.sphere(r * 0.24, (x + (r * 0.55 if side else r * 0.24), y + r * 0.3, z + (r * 0.24 if side else r * 0.55)), 'white', 'shiny', seg=5)


def stone_body(m, k, col, speck, feet, dents=4):
    """A dome of stone, flat underneath."""
    prof = [(0, 0), (0.25, 0.0), (0.305, 0.03), (0.314, 0.1), (0.3, 0.2), (0.258, 0.295), (0.18, 0.378), (0.09, 0.42), (0, 0.432)]
    m.lathe([(r * k, y * k) for r, y in prof], (0, 0, 0), col, 'matte', seg=m.d(20, 12), scale=(1, 1, 0.9))
    for s in (-1, 1):
        m.sphere(0.075 * k, (s * 0.13 * k, 0.03 * k, 0.2 * k), feet, 'matte', seg=m.d(8, 5), scale=(1, 0.6, 1.35))
        m.sphere(0.055 * k, (s * 0.185 * k, 0.145 * k, 0.225 * k), 'pink', 'matte', seg=m.d(8, 5), scale=(1.1, 0.65, 0.4))
    for x, y, z, r in ((-0.24, 0.24, 0.12, 0.03), (0.27, 0.19, 0.08, 0.036), (0.06, 0.07, 0.275, 0.022), (-0.29, 0.12, 0.05, 0.026), (0.2, 0.31, 0.1, 0.02), (-0.12, 0.33, 0.15, 0.024))[:dents]:
        m.sphere(r * k, (x * k, y * k, z * k), speck, 'matte', seg=5, scale=(1, 1, 0.8))


def arm(m, name, s, k, col):
    with m.node(name, (s * 0.285 * k, 0.21 * k, 0.02)):
        m.sphere(0.06 * k, (s * 0.32 * k, 0.145 * k, 0.03 * k), col, 'matte', seg=m.d(8, 5), scale=(0.9, 1.45, 0.95), rot=(0, 0, s * 0.25))


def pebbling(m):
    with m.node('base', (0, 0, 0)):
        stone_body(m, 1, 'stone', 'steel', H['granite'])
    with m.node('eyes', (0, 0.225, 0.25)):
        for x in (-0.095, 0.095):
            eye(m, x, 0.225, 0.252, 0.056)
    with m.node('mouth', (0, 0.145, 0.27)):
        smile(m, (0, 0.145, 0.28), 0.044)
    arm(m, 'arm_l', -1, 1, 'stone')
    arm(m, 'arm_r', 1, 1, 'stone')


# ---------------------------------------------------------------- hats: their ring is at (0, 0, 0), 0.25 round
def brim(m, r=0.265, h=0.075, col='white', mat='accent', seg=16):
    m.torus(r - 0.03, h * 0.55, (0, 0.02, 0), col, mat, seg=m.d(seg, 10), rseg=6, rot=FLAT)


def hat_pointed(m):
    brim(m)
    rings = [(0.235, 0.02, 0), (0.2, 0.12, 0), (0.135, 0.24, 0.02), (0.075, 0.33, 0.055), (0.03, 0.38, 0.1)]
    n = m.d(14, 9)
    v = [(x + r * math.cos(TAU * j / n), y, r * math.sin(TAU * j / n)) for r, y, x in rings for j in range(n)]
    f = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(rings) - 1) for j in range(n)] + [list(range((len(rings) - 1) * n, len(rings) * n))]
    m.solid(v, [list(reversed(q)) for q in f[:-1]] + [list(reversed(f[-1]))], col='white', mat='accent', smooth_angle=80)
    blob(m, 0.068, (0.125, 0.4, 0), 'orange', seg=9)


def hat_beanie(m):
    m.lathe([(0.24, 0.02), (0.245, 0.1), (0.2, 0.2), (0.11, 0.265), (0, 0.285)], (0, 0, 0), 'white', 'accent', seg=m.d(16, 10), ends=(False, False))
    m.lathe([(0.255, -0.03), (0.285, 0.0), (0.285, 0.065), (0.25, 0.085)], (0, 0, 0), 'cream', 'fabric', seg=m.d(16, 10), ends=(True, True))
    blob(m, 0.06, (0, 0.31, 0), 'yellow', seg=8)


def hat_flower(m):      # a beret with a felt daisy
    m.lathe([(0.22, -0.01), (0.27, 0.05), (0.33, 0.1), (0.3, 0.165), (0.15, 0.2), (0, 0.205)], (0.02, 0, 0), 'white', 'accent', seg=m.d(16, 10), rot=(0, 0, 0.1), ends=(True, False))
    for k in range(5):
        a = TAU * k / 5
        m.sphere(0.042, (0.13 + 0.055 * math.cos(a), 0.12 + 0.055 * math.sin(a), 0.315), 'cream', 'fabric', seg=6, scale=(1, 1, 0.5))
    m.sphere(0.036, (0.13, 0.12, 0.335), 'orange', 'fabric', seg=7, scale=(1, 1, 0.7))


def hat_acorn(m):
    m.lathe([(0.235, -0.02), (0.275, 0.02), (0.265, 0.1), (0.19, 0.19), (0.08, 0.235), (0, 0.24)], (0, 0, 0), 'white', 'accent', seg=m.d(16, 10), ends=(True, False))
    m.cyl(0.026, 0.034, 0.12, (0.01, 0.28, 0), 'wood', seg=6, rot=(0, 0, -0.2), bevel=0.0)
    if m.hi:
        for i, (r, y) in enumerate(((0.268, 0.055),)):
            for k in range(7):
                a = TAU * (k + i * 0.5) / 7
                m.sphere(0.03, (r * math.cos(a), y, r * math.sin(a)), 'oak', 'matte', seg=4, scale=(1, 0.8, 1))


def hat_bobble(m):      # a stripy stocking hat
    brim(m, 0.26, 0.08, 'cream', 'fabric')
    for r0, y0, r1, y1, c in ((0.24, 0.04, 0.215, 0.12, 0), (0.215, 0.12, 0.165, 0.2, 1), (0.165, 0.2, 0.1, 0.27, 0), (0.1, 0.27, 0.0, 0.31, 1)):
        m.lathe([(r0, y0), (r1, y1)], (0, 0, 0), 'cream' if c else 'white', 'fabric' if c else 'accent', seg=m.d(16, 10), ends=(False, False))
    blob(m, 0.075, (0, 0.34, 0), 'cream', seg=9)


def hat_leaf(m):        # one big leaf, a rim turned up all round, and its stalk
    n = m.d(16, 10)
    rings = [(0, 0.2), (0.12, 0.185), (0.23, 0.11), (0.31, 0.055)]
    v = [(0, 0.2, 0)] + [(r * math.cos(TAU * j / n) * (1.12 if math.cos(TAU * j / n) > 0 else 1), y + 0.03 * math.cos(3 * TAU * j / n) * r * 3, r * math.sin(TAU * j / n)) for r, y in rings[1:] for j in range(n)]
    f = [[0, 1 + (j + 1) % n, 1 + j] for j in range(n)] + [[1 + i * n + j, 1 + i * n + (j + 1) % n, 1 + (i + 1) * n + (j + 1) % n, 1 + (i + 1) * n + j] for i in range(2) for j in range(n)]
    m.solid(v, f, col='white', mat='accent', smooth_angle=80)
    m.solid([(x * 0.98, y - 0.025, z * 0.98) for x, y, z in v], [list(reversed(q)) for q in f], col='leaf', mat='fabric', smooth_angle=80)
    m.cyl(0.018, 0.026, 0.16, (0.02, 0.27, 0), 'leaf', 'fabric', seg=6, rot=(0, 0, -0.35), bevel=0.0)
    if m.hi:
        for a in (0.5, 1.2, 1.95, 2.65):
            m.box(0.2, 0.012, 0.018, (0.17 * math.cos(a), 0.168, 0.17 * math.sin(a)), 'leaf', 'fabric', rot=(0, -a, -0.33), bevel=0.0)


# ---------------------------------------------------------------- Old Granite
def granite(m):
    k = 1.35
    with m.node('base', (0, 0, 0)):
        stone_body(m, k, H['granite'], 'slate', 'slate', 6)
        # A droopy hat with a tuft of moss
        m.torus(0.33, 0.05, (0, 0.485, 0), 'leaf', 'fabric', seg=m.d(20, 12), rseg=6, rot=FLAT)
        pts = [(0.32, 0.48, 0), (0.27, 0.62, 0.01), (0.19, 0.75, 0.06), (0.12, 0.81, 0.18), (0.07, 0.76, 0.3), (0.03, 0.67, 0.36)]
        n = m.d(14, 9)
        v = [(x + r * math.cos(TAU * j / n), y + (0.5 * r * -math.cos(TAU * j / n) if x > 0.1 else 0), r * math.sin(TAU * j / n)) for r, y, x in pts for j in range(n)]
        m.solid(v, [[(i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n, i * n + j] for i in range(len(pts) - 1) for j in range(n)] + [list(range((len(pts) - 1) * n, len(pts) * n))[::-1]], col='leaf', mat='fabric', smooth_angle=80)
        for x, y, z, r in ((0.37, 0.63, 0, 0.065), (0.42, 0.6, 0.03, 0.05), (0.34, 0.585, 0.03, 0.05)):
            blob(m, r, (x, y, z), 'grass', seg=7)
        # Bushy eyebrows
        for s in (-1, 1):
            m.sphere(0.07, (s * 0.135, 0.415, 0.325), 'grass', 'fabric', seg=m.d(8, 5), scale=(1.35, 0.5, 0.6), rot=(0, 0, s * -0.2))
    with m.node('eyes', (0, 0.32, 0.33)):
        for x in (-0.125, 0.125):
            eye(m, x, 0.32, 0.345, 0.062)
    with m.node('mouth', (0, 0.225, 0.38)):
        smile(m, (0, 0.225, 0.385), 0.05)
    with m.node('beard', (0, 0.21, 0.32)):
        for x, y, z, r, sy in ((0, 0.12, 0.37, 0.15, 1.0), (-0.13, 0.13, 0.33, 0.11, 1.05), (0.13, 0.13, 0.33, 0.11, 1.05), (-0.06, 0.04, 0.4, 0.085, 0.8), (0.075, 0.035, 0.4, 0.075, 0.8)):
            m.sphere(r, (x, y, z), 'grass', 'fabric', seg=m.d(10, 6), scale=(1, sy, 0.62))
    arm(m, 'arm_l', -1, k, H['granite'])
    with m.node('arm_r', (0.385, 0.285, 0.03)):
        m.sphere(0.08, (0.44, 0.24, 0.08), H['granite'], 'matte', seg=m.d(8, 5), scale=(1.2, 0.95, 1))
        for (ax, ay), (bx, by) in (((0.45, 0.0), (0.47, 0.3)), ((0.47, 0.3), (0.45, 0.56)), ((0.45, 0.56), (0.49, 0.8))):
            m.cyl(0.026, 0.032, math.hypot(bx - ax, by - ay) + 0.03, ((ax + bx) / 2, (ay + by) / 2, 0.12), 'wood', 'plank', seg=m.d(7, 5), rot=(0, 0, math.atan2(by - ay, bx - ax) - math.pi / 2), bevel=0.0)
        m.sphere(0.075, (0.49, 0.83, 0.12), 'leaf', 'fabric', seg=m.d(9, 6), scale=(1.1, 0.9, 1.1))


# ---------------------------------------------------------------- Hazel
def hazel(m):
    with m.node('base', (0, 0, 0)):
        m.sphere(0.34, (0, 0.36, 0), 'wood', 'fabric', seg=m.d(16, 10), scale=(1.12, 1, 0.92))
        m.sphere(0.27, (0.13, 0.31, 0.06), 'peach', 'matte', seg=m.d(14, 9), scale=(1, 1, 1.02))
        # Soft rounded spines, in rows over her back
        for row, (up, n) in enumerate(((0.05, 6), (0.45, 7), (0.85, 6), (1.22, 4))):
            for j in range(n):
                a = math.pi * 0.42 + (math.pi * 1.28) * (j + 0.5 * (row % 2)) / (n - 0.5)
                dx, dy, dz = math.cos(a) * math.cos(up), math.sin(up), math.sin(a) * math.cos(up)
                p = (dx * 0.36, 0.37 + dy * 0.32, dz * 0.31)
                m.lathe([(0.06, -0.03), (0.052, 0.05), (0.028, 0.12), (0, 0.135)], p, 'oak' if (row + j) % 3 == 0 else H['edge'], 'fabric', seg=5, rot=_aim(dx, dy, dz), ends=(False, False))
        for z in (-0.13, 0.17):
            m.sphere(0.085, (0.14, 0.05, z), H['wood_light'], 'matte', seg=m.d(8, 5), scale=(1.4, 0.65, 1))
            m.sphere(0.085, (-0.16, 0.05, z), H['wood_light'], 'matte', seg=m.d(8, 5), scale=(1.4, 0.65, 1))
        # Her big red satchel
        m.torus(0.35, 0.022, (0.0, 0.36, 0.06), 'red', 'fabric', seg=m.d(20, 12), rseg=4, rot=(0.12, 0, 0.0))
        m.box(0.3, 0.24, 0.13, (-0.1, 0.24, 0.36), 'red', 'fabric', bevel=0.04)
        m.box(0.31, 0.11, 0.15, (-0.1, 0.33, 0.365), 'brick', 'fabric', bevel=0.03)
        m.cyl(0.032, 0.032, 0.03, (-0.1, 0.285, 0.445), 'orange', 'shiny', seg=m.d(10, 6), rot=FLAT, bevel=0.0)
    with m.node('head', (0.2, 0.4, 0.06)):
        m.sphere(0.2, (0.24, 0.42, 0.08), 'peach', 'matte', seg=m.d(14, 9), scale=(1, 0.95, 1))
        m.lathe([(0.13, 0), (0.09, 0.1), (0.05, 0.17), (0, 0.19)], (0.36, 0.385, 0.1), 'peach', 'matte', seg=m.d(10, 7), rot=(0, 0, -math.pi / 2 - 0.05), ends=(False, False))
        m.sphere(0.05, (0.55, 0.395, 0.1), 'ink', 'shiny', seg=m.d(9, 6))
        for z in (-0.02, 0.22):
            m.sphere(0.065, (0.17, 0.6, z), 'oak', 'fabric', seg=m.d(9, 6), scale=(0.6, 1, 1))
        for z in (0.0, 0.2):
            eye(m, 0.385, 0.48, z, 0.048, side=True)
        m.sphere(0.045, (0.33, 0.38, 0.265), 'pink', 'matte', seg=m.d(7, 5), scale=(1, 0.7, 0.5))
        m.torus(0.05, 0.012, (0.43, 0.345, 0.165), 'ink', 'shiny', seg=m.d(7, 5), rseg=4, arc=math.pi, rot=(0, 0.75, math.pi))
    with m.node('paw', (0.16, 0.3, 0.27)):
        m.sphere(0.06, (0.22, 0.26, 0.32), H['wood_light'], 'matte', seg=m.d(8, 5), scale=(1.5, 0.95, 0.95), rot=(0, 0, 0.5))


def _aim(dx, dy, dz):
    """Turns that point +y along (dx, dy, dz), as the library's x, y, z angles."""
    from mathutils import Vector
    T = tb.TO_BLENDER.to_3x3()
    q = (T @ Vector((0, 1, 0))).rotation_difference(T @ Vector((dx, dy, dz)).normalized())
    g = (T.inverted() @ q.to_matrix() @ T).to_euler('XYZ')
    return (g.x, g.y, g.z)


# ---------------------------------------------------------------- Gobblegrub
def gobblegrub(m):
    with m.node('base', (0, 0, 0)):
        m.sphere(0.24, (-0.03, 0.2, 0), 'leaf', 'shiny', seg=m.d(16, 10), scale=(1.18, 0.82, 0.92))
        m.torus(0.2, 0.012, (-0.03, 0.2, 0), H['leaf_dark'], 'toy', seg=m.d(16, 10), rseg=4, arc=math.pi)
        for x, y, z in ((-0.13, 0.33, 0.12), (0.06, 0.35, 0.11), (-0.22, 0.21, 0.155), (-0.02, 0.22, 0.215), (0.15, 0.24, 0.165)):
            m.sphere(0.042, (x, y, z), 'grass', 'shiny', seg=m.d(7, 5), scale=(1, 1, 0.7))
        for s in (-1, 1):
            m.sphere(0.042, (-0.13, 0.33, -0.12) if s < 0 else (0.06, 0.35, -0.11), 'grass', 'shiny', seg=5)
    for name, legs in (('legs_a', ((-0.17, 1), (0.03, -1), (0.17, 1))), ('legs_b', ((-0.17, -1), (0.03, 1), (0.17, -1)))):
        with m.node(name, (0, 0.12, 0)):
            for x, s in legs:
                m.sphere(0.04, (x, 0.055, s * 0.15), H['leaf_dark'], 'toy', seg=m.d(6, 5), scale=(1, 1.6, 1), rot=(s * -0.35, 0, 0))
    with m.node('head', (0.2, 0.18, 0)):
        m.sphere(0.135, (0.27, 0.19, 0), H['leaf_dark'], 'toy', seg=m.d(12, 8))
        for z in (-0.055, 0.085):
            eye(m, 0.35, 0.265, z, 0.056, side=True)
            m.sphere(0.034, (0.375, 0.15, z * 1.15), 'pink', 'matte', seg=5, scale=(0.6, 0.8, 1))
            pts = [(0.26, 0.3), (0.29, 0.38), (0.36, 0.43)]
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                m.cyl(0.011, 0.011, math.hypot(bx - ax, by - ay) + 0.01, ((ax + bx) / 2, (ay + by) / 2, z), H['leaf_dark'], seg=4, rot=(0, 0, math.atan2(by - ay, bx - ax) - math.pi / 2), bevel=0.0)
            m.sphere(0.028, (0.37, 0.435, z), 'grass', 'shiny', seg=6)
        m.torus(0.045, 0.011, (0.4, 0.165, 0.02), 'white', 'shiny', seg=m.d(7, 5), rseg=4, arc=math.pi, rot=(0, math.pi / 2, math.pi))


def crumb_ball(m):      # a lumpy ball of biscuit crumbs
    m.sphere(0.155, (0, 0, 0), 'oak', 'matte', seg=m.d(12, 8), jit=0.012)
    for a, b in ((0.3, 0.4), (1.3, -0.5), (2.2, 0.7), (3.2, -0.2), (4.1, 0.5), (5.1, -0.6), (5.8, 0.1), (0.9, 1.2), (3.6, -1.1)):
        m.sphere(0.034, (0.145 * math.cos(a) * math.cos(b), 0.145 * math.sin(b), 0.145 * math.sin(a) * math.cos(b)), 'butter' if a < 3.3 else 'wood', 'matte', seg=5)


# ---------------------------------------------------------------- Toasty
def toasty(m):
    prof = [(0, 0), (0.62, 0.0), (0.72, 0.07), (0.735, 0.22), (0.66, 0.45), (0.5, 0.64), (0.28, 0.765), (0.1, 0.8), (0, 0.802)]

    def top(x, y):
        """How far forward his front is at this spot."""
        for (ra, ya), (rb, yb) in zip(prof[1:], prof[2:]):
            if ya <= y <= yb:
                rr = ra + (rb - ra) * (y - ya) / (yb - ya)
                return 0.72 * math.sqrt(max(0.0, rr * rr - x * x))
        return 0.0
    with m.node('base', (0, 0, 0)):
        m.lathe(prof, (0, 0, 0), 'brick', 'matte', seg=m.d(26, 14), scale=(1, 1, 0.72))
        for s in (-1, 1):
            m.sphere(0.2, (s * 0.63, 0.12, 0.14), 'brick', 'matte', seg=m.d(12, 7), scale=(1, 0.8, 1))
            m.sphere(0.085, (s * 0.33, 0.27, top(s * 0.33, 0.27) + 0.005), 'peach', 'matte', seg=m.d(8, 5), scale=(1.1, 0.7, 0.4))
            m.torus(0.08, 0.019, (s * 0.18, 0.4, top(s * 0.18, 0.4) + 0.022), 'ink', 'shiny', seg=m.d(9, 6), rseg=4, arc=math.pi, rot=(0, 0, math.pi))
        # Warm wavy lines, like a pattern on a mug
        for pts in (((-0.57, 0.2), (-0.5, 0.27), (-0.49, 0.38), (-0.4, 0.45), (-0.36, 0.55)), ((0.62, 0.16), (0.54, 0.24), (0.52, 0.34), (0.44, 0.42))):
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                za, zb = top(ax, ay) + 0.012, top(bx, by) + 0.012
                m.box(math.hypot(bx - ax, by - ay) + 0.03, 0.04, 0.03, ((ax + bx) / 2, (ay + by) / 2, (za + zb) / 2), 'orange', 'glow', rot=(0, -math.atan2(zb - za, bx - ax), math.atan2(by - ay, bx - ax)), bevel=0.0)
        # A little felt blanket over his top, with cream stitches round it
        n = m.d(18, 12)
        rings = [(0.0, 0.83), (0.22, 0.825), (0.44, 0.745), (0.62, 0.59)]
        v = [(0, 0.83, 0)] + [(r * math.cos(TAU * j / n), y + (0.035 * math.cos(4 * TAU * j / n) if i == 2 else 0), r * math.sin(TAU * j / n) * 0.75) for i, (r, y) in enumerate(rings[1:]) for j in range(n)]
        f = [[0, 1 + (j + 1) % n, 1 + j] for j in range(n)] + [[1 + i * n + j, 1 + i * n + (j + 1) % n, 1 + (i + 1) * n + (j + 1) % n, 1 + (i + 1) * n + j] for i in range(2) for j in range(n)]
        m.solid(v, f, col='mint', mat='fabric', smooth_angle=80)
        for j in range(n):
            a = TAU * (j + 0.5) / n
            m.box(0.07, 0.022, 0.02, (0.59 * math.cos(a), 0.64, 0.59 * math.sin(a) * 0.75), 'cream', 'fabric', rot=(0, -a + math.pi / 2, 0), bevel=0.0)
    with m.node('mouth', (0, 0.27, 0.5)):
        smile(m, (0, 0.28, top(0, 0.28) + 0.02), 0.065, 0.018)
    with m.node('yawn', (0, 0.26, 0.5)):
        m.sphere(0.09, (0, 0.25, top(0, 0.25)), 'ink', 'shiny', seg=m.d(12, 7), scale=(1, 1.2, 0.4))
        m.sphere(0.05, (0, 0.2, top(0, 0.2) + 0.022), 'pink', 'matte', seg=m.d(8, 5), scale=(1.1, 0.7, 0.4))


# ---------------------------------------------------------------- Lumen
def gem(m, x, z, h, r, tilt, col, mat='toy', n=6):
    """A chunky six-sided crystal with soft edges and a stubby point, leaning."""
    b = m.d(1, 0)
    prof = [(r * 0.78, 0), (r, h * 0.22), (r * 0.96, h * 0.72), (r * 0.42, h * 0.95), (r * 0.12, h)]
    nn = n * 2 if b else n
    c, s = math.cos(tilt), math.sin(tilt)
    v = []
    for rr, y in prof:
        for j in range(nn):
            a = TAU * (j // 2 + (0.09 if j % 2 else -0.09)) / n + 0.26 if b else TAU * j / n + 0.26
            px, pz = rr * math.cos(a), rr * math.sin(a)
            v.append((x + px * c - y * s, px * s + y * c, z + pz))
    f = [[(i + 1) * nn + j, (i + 1) * nn + (j + 1) % nn, i * nn + (j + 1) % nn, i * nn + j] for i in range(len(prof) - 1) for j in range(nn)] + [list(range((len(prof) - 1) * nn, len(prof) * nn))[::-1]]
    m.solid(v, f, col=col, mat=mat, smooth_angle=12)


def lumen(m):
    # `shell` is lit by the game as the glow paths come alight
    with m.node('shell', (0, 0, 0)):
        gem(m, 0, 0, 2.35, 0.64, 0, 'butter')
        gem(m, -0.72, 0.05, 1.15, 0.3, 0.3, 'butter')
        gem(m, 0.74, 0.0, 1.35, 0.32, -0.27, 'butter')
    with m.node('base', (0, 0, 0)):
        for x, z, h, r, t in ((-0.46, 0.48, 0.58, 0.19, 0.22), (0.5, 0.5, 0.5, 0.18, -0.3), (-0.95, 0.34, 0.5, 0.17, 0.5), (1.0, 0.3, 0.58, 0.18, -0.5), (0.06, 0.62, 0.3, 0.13, 0.05)):
            gem(m, x, z, h, r, t, 'lilac', 'shiny')
        for x, z, r in ((-0.72, 0.5, 0.15), (0.24, 0.66, 0.13), (0.78, 0.5, 0.16), (-0.24, 0.66, 0.12)):
            m.sphere(r, (x, 0.05, z), H['deep'], 'matte', seg=m.d(8, 5), scale=(1.2, 0.7, 1))
    z = 0.645
    with m.node('face', (0, 1.12, z)):
        for s in (-1, 1):
            m.sphere(0.075, (s * 0.32, 0.98, z - 0.02), 'pink', 'matte', seg=m.d(8, 5), scale=(1.1, 0.65, 0.35))
        smile(m, (0, 1.0, z + 0.01), 0.085, 0.02)
    with m.node('shut', (0, 1.12, z)):
        for s in (-1, 1):
            smile(m, (s * 0.2, 1.15, z + 0.005), 0.085, 0.02)
    with m.node('wide', (0, 1.12, z)):
        for s in (-1, 1):
            eye(m, s * 0.2, 1.13, z, 0.095)


if __name__ == '__main__':
    B = {'pebbling': pebbling, 'hat_0': hat_pointed, 'hat_1': hat_beanie, 'hat_2': hat_flower, 'hat_3': hat_acorn, 'hat_4': hat_bobble, 'hat_5': hat_leaf,
         'granite': granite, 'hazel': hazel, 'gobblegrub': gobblegrub, 'crumb_ball': crumb_ball, 'toasty': toasty, 'lumen': lumen}
    hats = {f'hat_{i}': 420 for i in range(6)}
    tb.run_many(B, air=tuple(hats) + ('crumb_ball',), budget={'pebbling': 1500, 'granite': 2600, 'hazel': 3200, 'gobblegrub': 2200, 'crumb_ball': 700, 'toasty': 2200, 'lumen': 2100} | hats)

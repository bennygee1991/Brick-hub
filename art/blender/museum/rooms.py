"""E1 to E9 and E12 The museum itself: the round hall (floor, wall and roof, arch, column, desk, stairs), the globe, an
exhibit case, a gallery's floor and frame, one big toy for each gallery, and the mystery crate on its dock.
How many doors and cases there are depends on the child, so the game puts the pieces out. `accent` parts take the
gallery's colour."""
import math
from _toys import FLAT, SIDE, beads, eye, mix, rod, smile  # noqa: F401
import toybrick as tb

TAU = math.tau
R = 9.6             # the hall
TEAL_DARK = mix('teal', 'ink', 0.3)
SPAN = 2.15         # how far round the wall goes, each way from the back


def disc(m, r, y, col, mat='matte', seg=48, inner=0.0):
    """A flat ring or circle laid on the floor."""
    seg = m.d(seg, max(12, seg // 2))
    if not inner:
        m.strip([(0, y, 0)] + [(math.sin(TAU * k / seg) * r, y, math.cos(TAU * k / seg) * r) for k in range(seg)], [(0, k + 1, (k + 1) % seg + 1) for k in range(seg)], col, mat)
        return
    v = [(math.sin(TAU * k / seg) * q, y, math.cos(TAU * k / seg) * q) for k in range(seg) for q in (inner, r)]
    m.strip(v, [(2 * k, 2 * k + 1, (2 * k + 3) % (2 * seg), (2 * k + 2) % (2 * seg)) for k in range(seg)], col, mat)


def tri(m, a, b, c, col, mat='matte'):
    m.strip([a, b, c], [(0, 1, 2)], col, mat)


# ---------------------------------------------------------------- the hall
def hall_floor(m):
    m.lathe([(R + 0.5, -0.35), (R + 0.6, -0.25), (R + 0.6, -0.1), (R + 0.45, -0.01), (R - 0.05, -0.01)], (0, 0, 0), 'wood', 'matte', seg=64, ends=(False, False))
    n, w = 16, 2 * R / 16
    for k in range(n):              # planks, cut to the circle
        z0, z1 = -R + k * w + 0.025, -R + (k + 1) * w - 0.025
        side = [(math.sqrt(max(0, R * R - z * z)), z) for z in (z0, (z0 * 2 + z1) / 3, (z0 + z1 * 2) / 3, z1)]
        pts = [(x, 0.03, z) for x, z in side] + [(-x, 0.03, z) for x, z in side[::-1]]
        m.strip(pts, [tuple(range(len(pts)))[::-1]], mix('oak', 'cream', (0.0, 0.22, 0.1, 0.3)[(k * 3) % 4]), 'matte')
    disc(m, R, 0.0, 'wood', seg=40)
    disc(m, 7.4, 0.036, 'cream', inner=7.0, seg=56)
    disc(m, 7.28, 0.04, 'teal', inner=7.12, seg=56)
    # The compass rose
    disc(m, 3.75, 0.038, 'teal', seg=48)
    disc(m, 3.6, 0.042, 'cream', seg=48)
    for k in range(8):
        a, long_ = TAU * k / 8, 3.5 if k % 2 == 0 else 2.7
        for s, col in ((1, 'teal' if k % 2 == 0 else 'yellow'), (-1, TEAL_DARK if k % 2 == 0 else 'orange')):
            t = (math.sin(a) * long_, 0.046 + 0.002 * (k % 2 == 0), math.cos(a) * long_)
            q = (math.sin(a + s * 0.34) * 1.62, t[1], math.cos(a + s * 0.34) * 1.62)
            o = (math.sin(a) * 1.4, t[1], math.cos(a) * 1.4)
            tri(m, *((o, q, t) if s < 0 else (o, t, q)), col)


def curved(m, r0, r1, y0, y1, col, mat='matte', seg=44, span=SPAN):
    """A band round the back of the hall, seen from the middle."""
    seg = m.d(seg, seg // 2)
    v = []
    for k in range(seg + 1):
        a = -span + 2 * span * k / seg
        v += [(math.sin(a) * r0, y0, -math.cos(a) * r0), (math.sin(a) * r1, y1, -math.cos(a) * r1)]
    m.strip(v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(seg)], col, mat)


def hall_wall(m):
    curved(m, R, R, 0.0, 5.2, 'cream')
    curved(m, R - 0.14, R - 0.14, 0.0, 0.42, 'teal', 'toy')
    curved(m, R - 0.14, R, 0.42, 0.5, 'teal', 'toy')
    for k in range(m.d(30, 14)):       # painted panels along the bottom
        n = m.d(30, 14)
        a = -SPAN + 2 * SPAN * (k + 0.5) / n
        h = SPAN / n * 0.82
        r = R - 0.03
        v = [(math.sin(a + s * h) * r, y, -math.cos(a + s * h) * r) for y in (0.62, 1.5) for s in (-1, 1)]
        m.strip(v, [(0, 1, 3, 2)], mix('mint', 'cream', 0.35), 'matte')
    curved(m, R - 0.02, R - 0.12, 1.62, 1.66, 'oak', 'toy')
    curved(m, R - 0.12, R - 0.12, 1.66, 1.8, 'oak', 'toy')
    curved(m, R - 0.12, R, 1.8, 1.86, 'oak', 'toy')
    curved(m, R, R - 0.24, 4.78, 4.95, TEAL_DARK, 'toy')
    curved(m, R - 0.24, R - 0.24, 4.95, 5.22, TEAL_DARK, 'toy')
    curved(m, R - 0.24, R, 5.22, 5.26, TEAL_DARK, 'toy')
    # The roof: painted panels, sky to pale glass, between oak ribs
    n, rows = 14, 4
    span = 2.0
    up = [0.04 + 0.95 * k / rows for k in range(rows + 1)]

    def at(a, e, r=R - 0.05):
        return (math.sin(a) * r * math.cos(e), 5.24 + r * math.sin(e) * 0.55, -math.cos(a) * r * math.cos(e))
    for i in range(n):
        a0, a1 = -span + 2 * span * i / n, -span + 2 * span * (i + 1) / n
        for j in range(rows):
            m.strip([at(a0, up[j]), at(a1, up[j]), at(a1, up[j + 1]), at(a0, up[j + 1])], [(0, 1, 2, 3)], mix('glass', 'sky', 0.75 - j * 0.24 + 0.08 * (i % 2)), 'matte')
    for i in range(n + 1):
        a = -span + 2 * span * i / n
        for j in range(rows):
            rod(m, at(a, up[j], R - 0.1), at(a, up[j + 1], R - 0.1), 0.09, 'oak', 'toy', 5)
    for j in (2, 4):
        for i in range(n):
            rod(m, at(-span + 2 * span * i / n, up[j], R - 0.1), at(-span + 2 * span * (i + 1) / n, up[j], R - 0.1), 0.07, 'oak', 'toy', 5)


def hall_arch(m):
    """A doorway of chunky toy blocks, with the next room glowing behind it."""
    for s in (-1, 1):
        m.box(0.62, 0.3, 0.72, (s * 1.25, 0.15, 0), 'white', 'accent', bevel=0.06, grid=99)
        for k in range(3):
            m.box(0.5, 0.68, 0.58, (s * 1.25, 0.65 + k * 0.7, 0), ('white', 'cream', 'white')[k], 'accent' if k != 1 else 'toy', bevel=0.07, grid=99)
        m.box(0.62, 0.16, 0.7, (s * 1.25, 2.45, 0), 'white', 'accent', bevel=0.05, grid=99)
    n = 7
    for k in range(n):
        a0, a1 = math.pi * k / n + 0.02, math.pi * (k + 1) / n - 0.02
        key = k == n // 2
        r0, r1 = 0.99, 1.62 if key else 1.5
        q = [(math.cos(a) * r1, math.sin(a) * r1) for a in (a0, (a0 + a1) / 2, a1)] + [(math.cos(a) * r0, math.sin(a) * r0) for a in (a1, (a0 + a1) / 2, a0)]
        m.prism(q, 0.7 if key else 0.58, (0, 2.53, 0), 'cream' if k % 2 else 'white', 'toy' if k % 2 else 'accent', bevel=0.05)
    pts = [(1.02, 0.0), (1.02, 2.5)] + [(math.cos(math.pi * k / 10) * 1.02, 2.5 + math.sin(math.pi * k / 10) * 1.02) for k in range(1, 10)] + [(-1.02, 2.5), (-1.02, 0.0)]
    m.prism(pts, 0.06, (0, 0.02, -0.22), 'butter', 'glow', bevel=0.0)
    m.box(2.4, 0.08, 0.85, (0, 0.05, 0.62), 'white', 'accent', bevel=0.03, grid=99)


def hall_column(m):
    m.lathe([(0.5, 0), (0.5, 0.2), (0.44, 0.28), (0.4, 0.34)], (0, 0, 0), 'oak', 'toy', seg=18, ends=(False, False))
    m.lathe([(0.35, 0.3), (0.33, 2.4), (0.31, 4.3)], (0, 0, 0), 'white', 'matte', seg=18, ends=(False, False))
    m.torus(0.35, 0.06, (0, 0.42, 0), 'teal', 'toy', seg=18, rseg=6, rot=FLAT)
    m.torus(0.33, 0.06, (0, 4.18, 0), 'teal', 'toy', seg=18, rseg=6, rot=FLAT)
    m.lathe([(0.32, 4.28), (0.46, 4.4), (0.48, 4.6), (0.42, 4.66), (0, 4.66)], (0, 0, 0), 'oak', 'toy', seg=18, ends=(False, False))
    m.cyl(0.2, 0.2, 0.16, (0, 4.74, 0), 'oak', 'toy', seg=14)


def hall_desk(m):
    """Curio's counter: a teal front with an owl-eye badge, a bell, a notebook and a cup of pencils."""
    m.box(2.3, 0.95, 0.85, (0, 0.5, 0), 'oak', 'toy', bevel=0.1, grid=99)
    m.box(2.4, 0.14, 0.95, (0, 0.08, 0), 'wood', 'toy', bevel=0.04, grid=99)
    for k in (-1, 0, 1):
        m.box(0.62, 0.56, 0.06, (k * 0.72, 0.52, 0.42), 'teal', 'toy', bevel=0.025, grid=99)
    for s in (-1, 1):
        m.cyl(0.13, 0.13, 0.05, (s * 0.14, 0.55, 0.47), 'cream', 'toy', seg=16, rot=FLAT)
        m.cyl(0.07, 0.07, 0.05, (s * 0.13, 0.55, 0.49), 'ink', 'toy', seg=12, rot=FLAT)
    m.cone(0.05, 0.1, (0, 0.46, 0.49), 'orange', 'toy', seg=8, rot=(math.pi, 0, 0))
    m.box(2.55, 0.12, 1.1, (0, 1.04, 0), TEAL_DARK, 'toy', bevel=0.05, grid=99)
    # The bell
    m.cyl(0.17, 0.19, 0.05, (0.62, 1.12, 0.12), 'wood', 'toy', seg=16)
    m.lathe([(0.16, 0), (0.155, 0.05), (0.11, 0.12), (0, 0.15)], (0.62, 1.15, 0.12), 'yellow', 'shiny', seg=16, ends=(False, False))
    m.sphere(0.035, (0.62, 1.32, 0.12), 'yellow', 'shiny', seg=8)
    # His notebook, open, and a pencil on it
    for s in (-1, 1):
        m.box(0.36, 0.05, 0.48, (-0.42 + s * 0.18, 1.14, 0.1), 'cream', 'matte', bevel=0.015, rot=(0, 0, -s * 0.09), grid=99)
    m.box(0.78, 0.03, 0.54, (-0.42, 1.115, 0.1), 'red', 'matte', bevel=0.01, grid=99)
    rod(m, (-0.5, 1.2, 0.24), (-0.2, 1.2, 0.02), 0.025, 'yellow', 'toy', 6)
    m.lathe([(0.1, 0), (0.11, 0.2), (0.085, 0.2), (0.08, 0.04)], (-0.98, 1.1, -0.1), 'lilac', 'toy', seg=14, ends=(True, False))
    for dx, dz, c in ((-0.03, 0, 'red'), (0.04, 0.02, 'green'), (0, -0.04, 'blue')):
        rod(m, (-0.98 + dx * 0.6, 1.14, -0.1 + dz * 0.6), (-0.98 + dx * 2.2, 1.45, -0.1 + dz * 2.2), 0.022, c, 'toy', 6)


def hall_stairs(m):
    """Four steps up to My Museum. The bottom one is at the front, and they climb away from it."""
    for k in range(4):
        h = 0.32 * (k + 1)
        m.box(2.2, h, 0.56, (0, h / 2, -k * 0.52), ('yellow', 'cream')[k % 2], 'matte', bevel=0.05, grid=99)
        m.box(1.3, 0.03, 0.5, (0, h + 0.015, -k * 0.52 + 0.01), 'red', 'matte', bevel=0.01, grid=99)
        m.box(1.3, 0.3, 0.03, (0, h - 0.15, -k * 0.52 + 0.29), 'red', 'matte', bevel=0.01, grid=99)
    for s in (-1, 1):
        for k in (0, 3):
            y = 0.32 * k
            m.cyl(0.08, 0.1, 1.35, (s * 1.12, y + 0.68, -k * 0.52 + 0.1), 'wood', 'toy', seg=10)
            m.sphere(0.14, (s * 1.12, y + 1.44, -k * 0.52 + 0.1), 'yellow', 'toy', seg=12)
        rod(m, (s * 1.12, 1.18, 0.1), (s * 1.12, 0.96 + 1.18, -1.46), 0.06, 'oak', 'toy', 8)
        for k in (1, 2):
            y = 0.32 * (k + 1)
            rod(m, (s * 1.12, y - 0.1, -k * 0.52), (s * 1.12, 1.2 + 0.32 * k + 0.08, -k * 0.52), 0.045, 'cream', 'toy', 8)


# ---------------------------------------------------------------- the globe
LANDS = [   # latitude, longitude, how wide, how tall: friendly blobs, about where the real ones are
    (0.85, -1.7, 0.62, 0.42), (0.45, -1.75, 0.3, 0.32), (-0.05, -1.1, 0.36, 0.36), (-0.45, -1.15, 0.22, 0.4),
    (0.2, 0.2, 0.42, 0.36), (-0.25, 0.4, 0.3, 0.42), (0.85, 0.3, 0.34, 0.26), (0.9, 1.35, 0.85, 0.42), (0.5, 1.45, 0.62, 0.34),
    (0.2, 1.35, 0.2, 0.26), (-0.45, 2.35, 0.4, 0.28), (1.2, -0.7, 0.25, 0.2),
]


def globe(m):
    m.lathe([(1.65, 0.0), (1.65, 0.2), (1.55, 0.36), (1.3, 0.4)], (0, 0, 0), 'wood', 'toy', seg=36, ends=(False, False))
    m.lathe([(1.36, 0.38), (1.3, 0.5), (1.1, 0.56), (0, 0.58)], (0, 0, 0), 'oak', 'toy', seg=36, ends=(False, False))
    m.torus(1.5, 0.07, (0, 0.38, 0), 'teal', 'toy', seg=36, rseg=6, rot=FLAT)
    c, tilt, r = 1.95, 0.35, 1.15
    # The arm holds it by the poles
    m.torus(1.34, 0.075, (0, c, 0), 'yellow', 'shiny', seg=26, rseg=7, arc=math.pi, rot=(0, 0, tilt - math.pi / 2))
    m.lathe([(0.3, 0.52), (0.16, 0.6), (0.12, 0.72)], (0, 0, 0), 'yellow', 'shiny', seg=14, ends=(False, False))
    ax = (-math.sin(tilt), math.cos(tilt))
    for s in (-1, 1):
        rod(m, (ax[0] * s * 1.12, c + ax[1] * s * 1.12, 0), (ax[0] * s * 1.42, c + ax[1] * s * 1.42, 0), 0.07, 'yellow', 'shiny', 8)
    with m.node('ball', (0, c, 0)):        # upright here: the game leans it over
        m.sphere(r, (0, c, 0), 'blue', 'toy', seg=36)
        for la, lo, w, h in LANDS:
            n = m.d(12, 8)
            rows, v = ((1.0, -0.02), (0.95, 0.045), (0.7, 0.075)), []
            u = (math.cos(la) * math.sin(lo), math.sin(la), math.cos(la) * math.cos(lo))
            e = (math.cos(lo), 0, -math.sin(lo))
            nn = (-math.sin(la) * math.sin(lo), math.cos(la), -math.sin(la) * math.cos(lo))
            for k, lift in rows:
                for i in range(n):
                    a = TAU * i / n
                    wob = 1 + 0.16 * math.sin(3 * a + la * 7 + lo * 3)
                    x, y = math.cos(a) * w * k * wob, math.sin(a) * h * k * wob
                    p = [u[j] + e[j] * x + nn[j] * y for j in range(3)]
                    q = (r + lift) / math.sqrt(sum(t * t for t in p))
                    v.append((p[0] * q, p[1] * q + c, p[2] * q))
            v.append((u[0] * (r + 0.085), u[1] * (r + 0.085) + c, u[2] * (r + 0.085)))
            f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(2) for i in range(n)] + [(2 * n + i, 2 * n + (i + 1) % n, 3 * n) for i in range(n)]
            m.strip(v, f, 'green', 'matte')
        for s in (-1, 1):
            m.sphere(0.46, (0, c + s * 1.0, 0), 'white', 'matte', seg=16, scale=(1, 0.42, 1))


# ---------------------------------------------------------------- an exhibit case
def case(m):
    m.box(1.84, 0.16, 1.64, (0, 0.08, 0), 'wood', 'toy', bevel=0.05, grid=99)
    m.box(1.66, 0.82, 1.46, (0, 0.52, 0), 'oak', 'toy', bevel=0.07, grid=99)
    for s in (-1, 1):
        for z in (-1, 1):
            m.box(0.2, 0.76, 0.2, (s * 0.76, 0.53, z * 0.66), 'wood', 'toy', bevel=0.05, grid=99)
        m.box(0.04, 0.5, 0.9, (s * 0.835, 0.53, 0), mix('oak', 'cream', 0.4), 'matte', bevel=0.015, grid=99)
    # Where the ring of six sits, with a round boss in the middle
    m.cyl(0.46, 0.46, 0.06, (0, 0.48, 0.75), 'cream', 'toy', seg=28, rot=FLAT)
    m.cyl(0.21, 0.24, 0.1, (0, 0.48, 0.78), 'oak', 'toy', seg=18, rot=FLAT)
    m.lathe([(0.52, 1.0), (0.52, 1.05), (0.44, 1.1), (0, 1.1)], (0, 0, 0), 'white', 'toy', seg=24, ends=(False, False))
    with m.node('rim'):
        m.box(1.86, 0.13, 1.66, (0, 0.97, 0), 'white', 'accent', bevel=0.05, grid=99)
    with m.node('lid'):             # posts, top and handle: the game adds the glass and lifts it all
        for s in (-1, 1):
            for z in (-1, 1):
                m.box(0.09, 1.5, 0.09, (s * 0.78, 1.8, z * 0.68), 'white', 'accent', bevel=0.025, grid=99)
        m.box(1.74, 0.13, 1.54, (0, 2.6, 0), 'white', 'accent', bevel=0.05, grid=99)
        m.box(1.3, 0.09, 1.1, (0, 2.69, 0), 'white', 'accent', bevel=0.04, grid=99)


# ---------------------------------------------------------------- a gallery
W, D = 14.0, 8.0


def gallery_room(m):
    """Floor, low sides and the frame round the painted wall."""
    m.box(W + 0.8, 0.28, D + 0.8, (0, -0.19, 0), 'wood', 'toy', bevel=0.08, grid=99)
    for k in range(8):
        z, cut = -D / 2 + (k + 0.5), (-3.4, 1.2, -0.6, 3.6)[k % 4]
        for i, (a, b) in enumerate(((-W / 2, cut), (cut, W / 2))):
            m.box(b - a - 0.04, 0.08, 0.96, ((a + b) / 2, -0.01, z), mix('oak', 'cream', (0.05, 0.3, 0.16, 0.38, 0.1)[(k * 2 + i) % 5]), 'matte', bevel=0.02, grid=99)
    # A long rug for walking along
    m.box(9.6, 0.03, 2.3, (0, 0.045, 1.45), 'white', 'accent', bevel=0.01, grid=99)
    m.box(9.25, 0.03, 1.95, (0, 0.06, 1.45), 'cream', 'matte', bevel=0.01, grid=99)
    for k in range(7):
        m.cyl(0.24, 0.24, 0.02, (-3.9 + k * 1.3, 0.08, 1.45), 'white', 'accent', seg=16)
    # The frame, with a stud on each corner
    m.box(W + 0.7, 0.34, 0.44, (0, 4.74, -D / 2 - 0.08), 'white', 'accent', bevel=0.09, grid=99)
    m.box(W + 0.2, 0.36, 0.2, (0, 0.2, -D / 2 + 0.02), 'white', 'accent', bevel=0.05, grid=99)
    m.box(W + 0.2, 0.08, 0.26, (0, 0.42, -D / 2 + 0.02), 'cream', 'toy', bevel=0.03, grid=99)
    for s in (-1, 1):
        x = s * (W / 2 + 0.1)
        m.box(0.46, 4.7, 0.46, (x, 2.35, -D / 2 - 0.08), 'white', 'accent', bevel=0.1, grid=99)
        m.cyl(0.19, 0.19, 0.16, (x, 4.98, -D / 2 - 0.08), 'white', 'accent', seg=14)
        m.box(0.26, 1.02, D - 0.4, (x, 0.55, 0), 'cream', 'matte', bevel=0.06, grid=99)
        for k in range(5):
            m.box(0.06, 0.6, 1.1, (x - s * 0.13, 0.56, -2.9 + k * 1.45), mix('mint', 'cream', 0.4), 'matte', bevel=0.02, grid=99)
        m.box(0.42, 0.16, D - 0.3, (x, 1.12, 0), 'white', 'accent', bevel=0.05, grid=99)
        m.box(0.46, 1.34, 0.46, (x, 0.67, D / 2 - 0.1), 'white', 'accent', bevel=0.1, grid=99)
        m.sphere(0.2, (x, 1.46, D / 2 - 0.1), 'cream', 'toy', seg=14)


def pot(m, x, z, r, h, col='brick'):
    m.lathe([(r * 0.72, 0), (r, h * 0.8), (r * 1.14, h * 0.8), (r * 1.14, h), (r * 0.92, h), (r * 0.9, h * 0.9)], (x, 0, z), col, 'toy', seg=18, ends=(True, False))
    m.lathe([(r * 0.92, h * 0.88), (0, h * 0.96)], (x, 0, z), 'wood', 'matte', seg=14, ends=(False, False))


def leaf(m, at, l, w, rot, col='green'):
    m.sphere(1.0, at, col, 'matte', seg=10, scale=(w, 0.05, l), rot=rot)


def big_plants(m):
    """A sunflower taller than a grown-up, with little friends and a watering can."""
    pot(m, 0, 0, 0.5, 0.72)
    beads(m, [(0, 0.6, 0), (0.05, 1.3, 0.02), (-0.04, 2.0, 0.04), (0, 2.75, 0.1)], 0.085, 'leaf', 'toy', 7)
    leaf(m, (0.42, 1.35, 0.08), 0.24, 0.44, (0, 0, 0.45))
    leaf(m, (-0.44, 1.75, 0.08), 0.24, 0.44, (0, 0, -0.45))
    for ring, (n, r, l, col) in enumerate(((13, 0.55, 0.32, 'orange'), (13, 0.5, 0.3, 'yellow'))):
        for k in range(n):
            a = TAU * (k + ring * 0.5) / n
            m.sphere(1.0, (math.cos(a) * r, 2.85 + math.sin(a) * r, 0.18 + ring * 0.05), col, 'toy', seg=8, scale=(l, 0.12, 0.05), rot=(0, 0, a))
    m.sphere(0.43, (0, 2.85, 0.22), 'wood', 'matte', seg=20, scale=(1, 1, 0.4))
    for k in range(m.d(14, 0)):
        r, a = 0.075 * math.sqrt(k + 0.4), k * 2.4
        m.sphere(0.04, (math.cos(a) * r, 2.85 + math.sin(a) * r, 0.37 - r * r * 0.35), 'oak', 'matte', seg=6)
    # Two smaller pots
    pot(m, -0.98, 0.2, 0.3, 0.42, 'teal')
    for k in range(7):
        a = TAU * k / 7
        leaf(m, (-0.98 + math.cos(a) * 0.2, 0.62, 0.2 + math.sin(a) * 0.2), 0.09, 0.26, (0, -a, 0.75), ('green', 'leaf')[k % 2])
    pot(m, 0.95, 0.3, 0.27, 0.38, 'lilac')
    rod(m, (0.95, 0.34, 0.3), (0.95, 0.85, 0.3), 0.04, 'leaf', 'toy', 7)
    for k in range(6):
        a = TAU * k / 6
        m.sphere(0.11, (0.95 + math.cos(a) * 0.15, 0.95 + math.sin(a) * 0.15, 0.32), 'pink', 'toy', seg=9, scale=(1, 1, 0.5))
    m.sphere(0.09, (0.95, 0.95, 0.36), 'yellow', 'toy', seg=9)
    # The watering can
    m.lathe([(0.17, 0), (0.2, 0.02), (0.17, 0.28), (0.13, 0.28)], (-0.42, 0, 0.62), 'blue', 'toy', seg=16, ends=(True, True))
    rod(m, (-0.28, 0.1, 0.62), (0.02, 0.32, 0.62), 0.035, 'blue', 'toy', 7)
    m.cyl(0.08, 0.04, 0.07, (0.05, 0.345, 0.62), 'yellow', 'toy', seg=12, rot=(0, 0, -0.95))
    m.torus(0.13, 0.025, (-0.6, 0.17, 0.62), 'blue', 'toy', seg=14, rseg=6)


def big_animals(m):
    """A toy tree with a monkey swinging from it, and a chunky fence."""
    m.lathe([(0.42, 0), (0.28, 0.25), (0.22, 0.8), (0.24, 1.5)], (0.25, 0, 0), 'wood', 'matte', seg=14, ends=(False, False))
    rod(m, (0.25, 1.25, 0), (-0.75, 1.95, 0.1), 0.13, 'wood', 'matte', 9, 0.09)
    for x, y, z, r, c in ((0.3, 2.35, 0, 0.78, 'green'), (-0.35, 2.5, -0.1, 0.55, 'leaf'), (0.92, 2.15, 0, 0.5, 'leaf'), (0.45, 2.95, 0, 0.5, 'green'), (-0.85, 2.15, 0.05, 0.36, 'green')):
        m.sphere(r, (x, y, z), c, 'matte', seg=14, scale=(1, 0.82, 0.9))
    for x, y in ((0.65, 2.1), (0.0, 2.7), (0.35, 2.05)):
        m.sphere(0.1, (x, y, 0.68), 'red', 'toy', seg=10)
    # The monkey, holding on with one hand
    x, y, z = -0.72, 1.12, 0.32
    m.sphere(0.24, (x, y, z), 'brick', 'matte', seg=14, scale=(1, 1.12, 0.9))
    m.sphere(0.16, (x, y - 0.02, z + 0.12), 'peach', 'matte', seg=12, scale=(1, 1.15, 0.7))
    m.sphere(0.25, (x, y + 0.42, z + 0.04), 'brick', 'matte', seg=16)
    m.sphere(0.18, (x, y + 0.38, z + 0.15), 'peach', 'matte', seg=12, scale=(1.05, 0.9, 0.7))
    for s in (-1, 1):
        m.sphere(0.09, (x + s * 0.25, y + 0.45, z + 0.03), 'peach', 'matte', seg=10, scale=(1, 1, 0.5))
        eye(m, x + s * 0.08, y + 0.49, z + 0.24, 0.045)
        rod(m, (x + s * 0.12, y - 0.18, z), (x + s * 0.2, y - 0.42, z + 0.1), 0.06, 'brick', 'matte', 8)
        m.sphere(0.08, (x + s * 0.21, y - 0.45, z + 0.14), 'peach', 'matte', seg=8, scale=(1, 0.7, 1.3))
    smile(m, x, y + 0.36, z + 0.275, 0.06)
    rod(m, (x + 0.18, y + 0.12, z), (x + 0.33, y + 0.78, z - 0.12), 0.06, 'brick', 'matte', 8)
    m.sphere(0.08, (x + 0.33, y + 0.78, z - 0.12), 'peach', 'matte', seg=8)
    rod(m, (x - 0.18, y + 0.1, z), (x - 0.4, y - 0.05, z + 0.12), 0.06, 'brick', 'matte', 8)
    m.sphere(0.08, (x - 0.42, y - 0.06, z + 0.13), 'peach', 'matte', seg=8)
    beads(m, [(x, y - 0.18, z - 0.18), (x - 0.12, y - 0.42, z - 0.24), (x - 0.34, y - 0.4, z - 0.22), (x - 0.38, y - 0.22, z - 0.2)], 0.04, 'brick', 'matte', 7)
    for k in range(4):
        m.box(0.24, 0.5, 0.16, (-1.05 + k * 0.7, 0.25, 0.62), 'cream', 'toy', bevel=0.05, grid=99)
        m.cone(0.14, 0.14, (-1.05 + k * 0.7, 0.56, 0.62), 'orange', 'toy', seg=8)
    m.box(2.4, 0.11, 0.09, (0, 0.3, 0.52), 'orange', 'toy', bevel=0.03, grid=99)


def big_body(m):
    """A big mirror to pull faces in, on soft mats, with a height chart beside it."""
    m.box(2.4, 0.1, 1.4, (0, 0.05, 0), 'peach', 'matte', bevel=0.04, grid=99)
    m.box(1.1, 0.06, 1.2, (-0.55, 0.12, 0), 'lilac', 'matte', bevel=0.03, grid=99)
    m.box(1.1, 0.06, 1.2, (0.6, 0.12, 0), 'mint', 'matte', bevel=0.03, grid=99)
    m.sphere(1.0, (-0.35, 1.5, 0.0), 'sky', 'shiny', seg=26, scale=(0.72, 1.06, 0.05))
    n = 14
    for k in range(n):                       # a frame of soft beads
        a = TAU * k / n
        m.sphere(0.17, (-0.35 + math.cos(a) * 0.79, 1.5 + math.sin(a) * 1.13, 0.0), ('pink', 'white')[k % 2], 'toy', seg=11)
    for s in (-1, 1):                        # a painted gleam
        rod(m, (-0.72 + s * 0.09, 1.55 + s * 0.1, 0.055), (-0.42 + s * 0.09, 2.0 + s * 0.1, 0.05), 0.035, 'white', 'matte', 6)
        m.box(0.24, 0.5, 0.6, (-0.35 + s * 0.42, 0.34, 0), 'pink', 'toy', bevel=0.09, grid=99)
    # The height chart, with a foot at the bottom and a star at the top
    m.box(0.52, 2.5, 0.12, (0.86, 1.35, -0.1), 'cream', 'matte', bevel=0.05, grid=99)
    for k in range(9):
        w = 0.34 if k % 2 == 0 else 0.2
        m.box(w, 0.07, 0.04, (0.86 - (0.34 - w) / 2, 0.5 + k * 0.22, -0.03), ('red', 'orange', 'yellow', 'green', 'blue')[k % 5], 'toy', bevel=0.015, grid=99)
    m.star(0.27, 0.12, (0.86, 2.7, -0.06))
    m.box(0.72, 0.16, 0.4, (0.86, 0.2, -0.05), 'pink', 'toy', bevel=0.05, grid=99)


def big_space(m):
    """The planets on a wooden mobile. It hangs from its top (0, 0, 0) and turns."""
    m.sphere(0.1, (0, 0.62, 0), 'oak', 'toy', seg=10)
    m.cyl(0.03, 0.03, 0.6, (0, 0.3, 0), 'cream', 'matte', seg=6)
    m.sphere(0.48, (0, -0.35, 0), 'yellow', 'glow', seg=20)
    for k in range(10):
        a = TAU * k / 10
        m.cone(0.13, 0.26, (math.cos(a) * 0.55, -0.35 + math.sin(a) * 0.55, 0), 'orange', 'toy', seg=8, rot=(0, 0, a - math.pi / 2))
    for r, s, col, a, drop in ((1.35, 0.18, 'stone', 0.4, 0.5), (1.75, 0.24, 'orange', 2.3, 0.35), (2.2, 0.28, 'blue', 4.2, 0.55), (2.6, 0.22, 'brick', 5.5, 0.4), (3.2, 0.46, 'sand', 1.3, 0.5), (3.7, 0.4, 'butter', 3.2, 0.42), (4.1, 0.3, 'sky', 5.0, 0.5), (4.4, 0.3, 'french_blue', 0.0, 0.38)):
        x, z = math.cos(a) * r, math.sin(a) * r * 0.62
        rod(m, (0, 0.08, 0), (x, 0.08, z), 0.045, 'oak', 'toy', 6)
        m.sphere(0.075, (x, 0.08, z), 'oak', 'toy', seg=8)
        rod(m, (x, 0.05, z), (x, -drop, z), 0.014, 'cream', 'matte', 5)
        y = -drop - s
        m.sphere(s, (x, y, z), col, 'toy', seg=18 if s > 0.35 else 14)
        if col == 'sand':
            for dy, c in ((0.16, 'brick'), (-0.08, 'orange')):
                m.torus(math.sqrt(s * s - dy * dy), 0.035, (x, y + dy, z), c, 'matte', seg=20, rseg=5, rot=FLAT)
            m.sphere(0.1, (x + 0.14, y - 0.2, z + 0.39), 'red', 'matte', seg=8, scale=(1.4, 0.8, 0.3))
        if col == 'butter':
            m.lathe([(0.54, -0.02), (0.78, -0.02), (0.78, 0.02), (0.54, 0.02), (0.54, -0.02)], (x, y, z), 'lilac', 'toy', seg=26, rot=(0.35, 0, 0.2), ends=(False, False))
        if col == 'blue':
            for p in ((0.12, 0.1, 0.22), (-0.14, -0.06, 0.2), (0.05, 0.14, -0.2)):
                m.sphere(0.12, (x + p[0], y + p[1], z + p[2]), 'green', 'matte', seg=8, scale=(1.1, 0.8, 0.6))


def big_science(m):
    """A crane with a big magnet that has caught some nuts and bolts, and a giant torch."""
    m.box(1.5, 0.26, 1.1, (0.3, 0.13, 0), 'oak', 'toy', bevel=0.07, grid=99)
    m.box(0.34, 2.3, 0.34, (0.75, 1.35, -0.1), 'yellow', 'toy', bevel=0.07, grid=99)
    for k in range(3):
        m.box(0.36, 0.13, 0.36, (0.75, 0.75 + k * 0.62, -0.1), 'navy', 'toy', bevel=0.03, grid=99)
    with m.node('crane_arm', (0.75, 2.45, -0.1)):
        m.box(1.75, 0.26, 0.28, (0.12, 2.55, -0.1), 'yellow', 'toy', bevel=0.07, grid=99)
        m.box(0.42, 0.4, 0.42, (1.0, 2.55, -0.1), 'navy', 'toy', bevel=0.08, grid=99)
        m.cyl(0.17, 0.17, 0.34, (-0.6, 2.55, -0.1), 'red', 'toy', seg=16, rot=FLAT)
        rod(m, (-0.6, 2.5, -0.1), (-0.6, 1.98, -0.1), 0.035, 'cream', 'matte', 6)
        m.torus(0.36, 0.15, (-0.6, 1.6, -0.1), 'red', 'toy', seg=16, rseg=10, arc=math.pi)
        for s, c in ((-1, 'red'), (1, 'blue')):
            m.cyl(0.15, 0.15, 0.32, (-0.6 + s * 0.36, 1.45, -0.1), c, 'toy', seg=14)
            m.cyl(0.155, 0.155, 0.17, (-0.6 + s * 0.36, 1.22, -0.1), 'silver', 'toy', seg=14)
        m.cyl(0.12, 0.12, 0.09, (-0.98, 1.09, -0.08), 'steel', 'toy', seg=6, rot=(0.2, 0, 0.25))
        m.cyl(0.05, 0.05, 0.3, (-0.24, 1.0, -0.1), 'steel', 'toy', seg=8, rot=(0, 0, 0.15))
        m.cyl(0.11, 0.11, 0.08, (-0.26, 1.13, -0.1), 'steel', 'toy', seg=6, rot=(0, 0, 0.15))
    # The torch, leaning back on its stand
    rot = (0.95, 0, 0)
    m.box(0.5, 0.36, 0.5, (0.22, 0.42, 0.12), 'teal', 'toy', bevel=0.08, grid=99)
    m.cyl(0.17, 0.17, 0.75, (0.22, 0.72, 0.1), 'red', 'toy', seg=16, rot=rot)
    m.cyl(0.3, 0.18, 0.28, (0.22, 1.0, 0.5), 'red', 'toy', seg=18, rot=rot)
    m.cyl(0.33, 0.33, 0.09, (0.22, 1.1, 0.64), 'silver', 'toy', seg=18, rot=rot)
    m.sphere(0.27, (0.22, 1.13, 0.68), 'butter', 'glow', seg=16, scale=(1, 0.35, 1), rot=rot)
    m.box(0.12, 0.05, 0.16, (0.22, 0.9, 0.05), 'yellow', 'toy', bevel=0.02, rot=rot, grid=99)


def big_earth(m):
    """A sandpit dig: an ammonite and a bone half out of the sand, with a spade, a brush and a sieve."""
    for s in (-1, 1):
        m.box(2.5, 0.42, 0.18, (0, 0.21, s * 0.78), 'wood', 'toy', bevel=0.05, grid=99)
        m.box(0.18, 0.42, 1.5, (s * 1.16, 0.21, 0), 'wood', 'toy', bevel=0.05, grid=99)
        for z in (-1, 1):
            m.cyl(0.15, 0.15, 0.52, (s * 1.16, 0.26, z * 0.78), 'oak', 'toy', seg=12)
    nx, nz = 9, 6

    def sand(x, z):
        return 0.36 + 0.07 * math.sin(x * 2.6 + 0.4) * math.cos(z * 3.1) + 0.05 * math.sin(x * 4 + z * 3)
    v = [(-1.1 + 2.2 * i / nx, sand(-1.1 + 2.2 * i / nx, -0.72 + 1.44 * j / nz), -0.72 + 1.44 * j / nz) for j in range(nz + 1) for i in range(nx + 1)]
    m.strip(v, [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(nz) for i in range(nx)], 'sand', 'matte')
    # The ammonite: a curl of beads that shrink towards the middle
    n = 30
    for k in range(n):
        a = k * 0.45 + 0.6
        r, s = 0.5 * 0.945 ** k, 0.2 * 0.945 ** k
        m.sphere(s, (-0.4 + math.cos(a) * r, 0.78 + math.sin(a) * r * 0.92, 0.0 - math.sin(a) * r * 0.42), mix('brick', 'cream', (0.35, 0.55)[k % 2]), 'matte', seg=9)
    # A cartoon bone
    rod(m, (0.35, 0.44, -0.42), (0.85, 0.52, -0.3), 0.055, 'cream', 'matte', 8)
    for x, y, z in ((0.33, 0.47, -0.5), (0.31, 0.45, -0.36), (0.89, 0.55, -0.36), (0.87, 0.52, -0.23)):
        m.sphere(0.085, (x, y, z), 'cream', 'matte', seg=9)
    # The spade stands in the sand
    rod(m, (0.55, 0.55, 0.3), (0.72, 1.3, 0.22), 0.045, 'oak', 'toy', 8)
    m.box(0.34, 0.07, 0.09, (0.73, 1.33, 0.22), 'red', 'toy', bevel=0.03, rot=(0, 0, -0.22), grid=99)
    m.box(0.32, 0.44, 0.07, (0.54, 0.53, 0.3), 'red', 'toy', bevel=0.028, rot=(0.1, 0, -0.22), grid=99)
    # A brush lying down
    rod(m, (-0.1, 0.47, 0.5), (0.18, 0.49, 0.42), 0.04, 'blue', 'toy', 7)
    m.box(0.16, 0.05, 0.12, (-0.2, 0.46, 0.53), 'butter', 'matte', bevel=0.015, rot=(0, 0.28, 0), grid=99)
    # A little flag marks the find
    rod(m, (-1.0, 0.35, -0.5), (-1.0, 1.25, -0.5), 0.03, 'oak', 'toy', 6)
    m.prism([(0, 0), (0.42, -0.15), (0, -0.32)][::-1], 0.04, (-0.98, 1.24, -0.5), 'orange', 'matte', bevel=0.0)


def big_past(m):
    """A big wooden spinning top at rest on its rug, a ball and a stack of bricks from long ago."""
    m.cyl(1.35, 1.35, 0.05, (0, 0.03, 0), 'brick', 'matte', seg=30)
    m.cyl(1.1, 1.1, 0.03, (0, 0.06, 0), 'cream', 'matte', seg=30)
    rot, at = (0.15, 0, -0.98), (0.15, 0.86, 0)
    up = [(0, -0.95), (0.05, -0.92), (0.6, -0.22), (0.86, 0.06)]
    m.lathe(up, at, 'oak', 'toy', seg=26, rot=rot, ends=(False, False))
    m.lathe([(0.86, 0.06), (0.9, 0.16), (0.84, 0.26)], at, 'teal', 'toy', seg=26, rot=rot, ends=(False, False))
    m.lathe([(0.84, 0.26), (0.62, 0.42)], at, 'red', 'toy', seg=26, rot=rot, ends=(False, False))
    m.lathe([(0.62, 0.42), (0.4, 0.52)], at, 'yellow', 'toy', seg=26, rot=rot, ends=(False, False))
    m.lathe([(0.4, 0.52), (0.14, 0.58), (0.09, 0.62), (0.08, 0.95), (0.16, 1.02), (0.15, 1.14), (0, 1.18)], at, 'red', 'toy', seg=20, rot=rot, ends=(False, False))
    for (x, y, z), c, s in (((-0.9, 0.27, 0.35), 'blue', 0.4), ((-0.47, 0.25, 0.5), 'green', 0.36), ((-0.72, 0.64, 0.42), 'yellow', 0.36)):
        m.box(s, s, s, (x, y, z), c, 'toy', bevel=0.05, rot=(0, 0.2 * s + x, 0), grid=99)
    m.sphere(0.24, (0.85, 0.3, 0.62), 'red', 'toy', seg=16)
    m.torus(0.235, 0.02, (0.85, 0.3, 0.62), 'cream', 'toy', seg=20, rseg=5, rot=(0.3, 0, 0.4))


# ---------------------------------------------------------------- the crates
def mystery_crate(m):
    for y in (0.2, 0.5, 0.8):
        for z in (-1, 1):
            m.box(1.06, 0.28, 0.08, (0, y, z * 0.46), mix('oak', 'cream', (0.0, 0.2, 0.08)[int(y * 3) % 3]), 'matte', bevel=0.02, grid=99)
        for x in (-1, 1):
            m.box(0.08, 0.28, 0.9, (x * 0.53, y, 0), mix('oak', 'cream', (0.15, 0.0, 0.2)[int(y * 3) % 3]), 'matte', bevel=0.02, grid=99)
    m.box(1.0, 0.8, 0.86, (0, 0.5, 0), 'wood', 'matte', bevel=0.0, grid=99)
    for x in (-1, 1):
        for z in (-1, 1):
            m.box(0.17, 0.98, 0.17, (x * 0.52, 0.49, z * 0.45), 'wood', 'toy', bevel=0.04, grid=99)
    m.box(1.2, 0.11, 1.04, (0, 0.12, 0), 'white', 'accent', bevel=0.03, grid=99)
    # A round plate with a question mark made of toy tube
    m.cyl(0.33, 0.33, 0.06, (0, 0.52, 0.52), 'cream', 'toy', seg=24, rot=FLAT)
    pts = [(-0.13, 0.62), (-0.1, 0.72), (0.0, 0.77), (0.11, 0.72), (0.12, 0.61), (0.03, 0.53), (0.0, 0.42)]
    beads(m, [(x, y, 0.57) for x, y in pts], 0.045, 'plum', 'toy', 8)
    m.sphere(0.052, (0, 0.31, 0.57), 'plum', 'toy', seg=10)
    with m.node('lid', (0, 0.98, -0.5)):
        for z in (-0.35, 0, 0.35):
            m.box(1.2, 0.11, 0.34, (0, 1.03, z), mix('oak', 'cream', 0.1 + abs(z) * 0.4), 'matte', bevel=0.03, grid=99)
    for k, x in enumerate((-0.38, 0, 0.38)):
        with m.node(f'tape_{k}', (x, 1.09, 0.5)):
            m.box(0.15, 0.03, 1.1, (x, 1.1, 0), 'white', 'accent', bevel=0.008, grid=99)
            m.box(0.15, 0.24, 0.03, (x, 0.99, 0.545), 'white', 'accent', bevel=0.008, grid=99)


def crate_dock(m):
    """A low platform with room for two crates, an arrow and a bell to ring."""
    for k in range(4):
        m.box(3.4, 0.1, 0.37, (0, 0.08, -0.6 + k * 0.4), mix('oak', 'cream', (0.05, 0.25, 0.12, 0.3)[k]), 'matte', bevel=0.025, grid=99)
    for x in (-1.45, 0, 1.45):
        m.box(0.2, 0.08, 1.6, (x, 0.03, 0), 'wood', 'matte', bevel=0.02, grid=99)
    m.cyl(0.06, 0.08, 1.5, (-1.85, 0.75, -0.55), 'wood', 'toy', seg=10)
    m.box(0.5, 0.09, 0.09, (-1.68, 1.46, -0.55), 'wood', 'toy', bevel=0.025, grid=99)
    m.lathe([(0.17, 0), (0.12, 0.06), (0.1, 0.18), (0, 0.24)], (-1.5, 1.16, -0.55), 'yellow', 'shiny', seg=16, ends=(True, False))
    m.sphere(0.05, (-1.5, 1.14, -0.55), 'orange', 'toy', seg=8)
    a = [(-0.36, 0.07), (-0.36, -0.07), (0.05, -0.07), (0.05, -0.2), (0.36, 0), (0.05, 0.2), (0.05, 0.07)]
    m.prism(a, 0.09, (-1.85, 1.75, -0.55), 'lilac', 'toy', bevel=0.02)
    m.cyl(0.05, 0.05, 0.2, (-1.85, 1.6, -0.55), 'wood', 'toy', seg=8)


FLOOR = ('hall_floor', 'hall_wall', 'big_space')
tb.run_many({'hall_floor': hall_floor, 'hall_wall': hall_wall, 'hall_arch': hall_arch, 'hall_column': hall_column, 'hall_desk': hall_desk, 'hall_stairs': hall_stairs,
             'globe': globe, 'case': case, 'gallery_room': gallery_room, 'big_plants': big_plants, 'big_animals': big_animals, 'big_body': big_body,
             'big_space': big_space, 'big_science': big_science, 'big_earth': big_earth, 'big_past': big_past, 'mystery_crate': mystery_crate, 'crate_dock': crate_dock}, budget=6000, air=FLOOR)

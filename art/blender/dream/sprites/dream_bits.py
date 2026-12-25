"""present_box, glitter_star, fx_puff, fx_heart, fx_sparkle: a present to unwrap, and the little things that float up.

    npm run sprites -- dream --only dream_bits

The present is two pictures on one spot (its lid flies off), and takes the place of the drawing in games/dream/present.ts.
The little things fill a square with their middle at (0, 0, 0), and take the place of the drawings in games/dream/fx.ts."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..'), os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402

FLAT = (math.pi / 2, 0, 0)


def tube(m, pts, r, col, mat='toy', seg=10):
    """Balls and bars along a path: a bent, round-ended rod."""
    for a, b in zip(pts, pts[1:]):
        d = [b[i] - a[i] for i in range(2)]
        m.cyl(r, r, math.hypot(*d), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0), col, mat, seg=seg, rot=(0, 0, -math.atan2(d[0], d[1])), bevel=0)
    for p in pts:
        m.sphere(r, (p[0], p[1], 0), col, mat, seg=seg)


def base(m):
    m.box(0.9, 0.62, 0.9, (0, 0.31, 0), 'pink', 'toy', bevel=0.06, grid=99)
    for i, (x, y) in enumerate(((-0.3, 0.46), (-0.27, 0.16), (0.29, 0.42), (0.31, 0.13))):
        m.sphere(0.055, (x, y, 0.45), 'butter', 'toy', seg=12, scale=(1, 1, 0.25))
    m.box(0.17, 0.63, 0.93, (0, 0.31, 0), 'mint', 'toy', bevel=0.03, grid=99)
    m.box(0.925, 0.624, 0.17, (0, 0.31, 0), 'mint', 'toy', bevel=0.03, grid=99)


def lid(m):
    m.box(1.0, 0.2, 1.0, (0, 0.7, 0), 'peach', 'toy', bevel=0.06, grid=99)
    m.box(0.18, 0.21, 1.03, (0, 0.7, 0), 'mint', 'toy', bevel=0.03, grid=99)
    m.box(1.026, 0.206, 0.18, (0, 0.7, 0), 'mint', 'toy', bevel=0.03, grid=99)
    for s in (-1, 1):
        # A loop of ribbon, and a tail below it
        m.torus(0.15, 0.062, (s * 0.2, 0.95, 0.03), 'mint', 'toy', seg=26, rseg=12, rot=(0, 0, s * 0.35))
        m.sphere(0.1, (s * 0.19, 0.83, 0.15), 'mint', 'toy', seg=14, scale=(1.7, 0.5, 0.8), rot=(0.4, 0, -s * 0.3))
    m.sphere(0.105, (0, 0.88, 0.05), 'teal', 'toy', seg=16)


def heart(m):
    """A puffy cushion: the outline, drawn in smaller and nearer to us each time."""
    n, up = 48, 9
    line = []
    for k in range(n):
        a = math.tau * k / n
        line.append((0.026 * 16 * math.sin(a) ** 3, 0.026 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) + 0.06))
    v = []
    for j in range(up):
        t = math.pi / 2 * j / up
        v += [(x * math.cos(t) ** 0.8, y * math.cos(t) ** 0.8, 0.24 * math.sin(t)) for x, y in line]
    v.append((0, 0, 0.24))
    f = [(j * n + (k + 1) % n, j * n + k, (j + 1) * n + k, (j + 1) * n + (k + 1) % n) for j in range(up - 1) for k in range(n)] + [((up - 1) * n + (k + 1) % n, (up - 1) * n + k, up * n) for k in range(n)]
    m.strip(v, f, 'pink', 'shiny')


def star(m):
    m.star(0.46, 0.22)


def puff(m):
    for x, y, r in ((-0.22, -0.08, 0.22), (0.2, -0.08, 0.24), (0.0, 0.14, 0.24), (0.0, -0.14, 0.2)):
        m.sphere(r, (x, y, 0), 'cream', 'matte', seg=24)


def bubble(m):
    m.sphere(0.42, (0, 0, 0), 'glass', 'shiny', seg=36)
    m.sphere(0.1, (-0.16, 0.18, 0.36), 'white', 'matte', seg=16, scale=(1.2, 0.8, 0.3), rot=(0, 0, 0.6))
    m.sphere(0.04, (0.18, -0.2, 0.34), 'white', 'matte', seg=12, scale=(1, 1, 0.4))


def drop(m):
    prof = [(0.75 * math.sqrt(t) * (1 - t) ** 1.15, -0.4 + 0.86 * t) for t in [k / 22 for k in range(23)]]
    m.lathe([(0, -0.4)] + prof[1:-1] + [(0, 0.46)], (0, 0, 0), 'sky', 'shiny', seg=36, sharp=70, ends=(False, False))


def note(m):
    m.sphere(0.17, (-0.13, -0.27, 0), 'purple', 'toy', seg=20, scale=(1.15, 0.85, 0.7), rot=(0, 0, 0.3))
    tube(m, [(0.03, -0.24), (0.03, 0.34), (0.2, 0.26), (0.27, 0.08)], 0.055, 'purple')


def zed(m):
    tube(m, [(-0.25, 0.28), (0.25, 0.28), (-0.25, -0.28), (0.25, -0.28)], 0.075, 'purple')


sr.group('bits')
for name, build in {'heart': heart, 'star': star, 'puff': puff, 'bubble': bubble, 'drop': drop, 'note': note, 'zed': zed}.items():
    m = sr.model('fx', build)
    sr.setup_sprite_scene(128, 1.02, 1.02, angle='front', origin=(0.5, 0.5))
    sr.render_still(m, name)
for name, build in {'base': base, 'lid': lid}.items():
    m = sr.model('gift', build)
    sr.setup_sprite_scene(512, 1.7, 1.7, angle='three_quarter', origin=(0.5, 0.2))
    sr.render_still(m, name)
sr.finish()

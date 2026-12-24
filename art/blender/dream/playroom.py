"""Dream House playroom furniture.
Nodes the game moves: horse rocker; tent flap; easel board; drum skin, stick_l, stick_r; blocks bricks.
Markers: horse ride; slide climb_start, top, slide_end; tent pop."""
import math
from _dream import ACC, FLAT, SIDE, TURN, pole, tb


def horse(m):
    with m.node('rocker', (0, 0, 0)):
        for z in (-0.22, 0.22):
            pts = [(0.72 * math.sin(a) * 1.02, 0.95 - 0.93 * math.cos(a)) for a in [(-0.95 + 1.9 * i / m.d(9, 6)) for i in range(m.d(9, 6) + 1)]]
            inner = [(x * 0.92, y + 0.1) for x, y in pts][::-1]
            m.prism(pts + inner, 0.08, (0, 0, z), 'red', bevel=0.015)
        for x in (-0.38, 0.38):
            m.cyl(0.03, 0.03, 0.44, (x, 0.2, 0), 'yellow', seg=6, rot=FLAT, bevel=0)
            for z in (-0.17, 0.17):
                m.cyl(0.075, 0.06, 0.42, (x * 0.9, 0.38, z), **ACC, seg=m.d(8, 6), bevel=0)
        m.sphere(0.27, (0, 0.72, 0), **ACC, seg=m.d(14, 8), scale=(1.75, 0.92, 0.92))
        m.cyl(0.12, 0.19, 0.5, (0.47, 1.0, 0), **ACC, seg=m.d(10, 7), rot=(0, 0, -0.42), bevel=0)
        m.sphere(0.17, (0.6, 1.24, 0), **ACC, seg=m.d(10, 7), scale=(1.1, 1, 0.9)); m.sphere(0.12, (0.76, 1.15, 0), 'peach', 'fabric', seg=8, scale=(1.05, 0.9, 1))
        for z in (-0.09, 0.09):
            m.cone(0.05, 0.13, (0.53, 1.43, z), **ACC, seg=6); m.sphere(0.028, (0.7, 1.28, z * 1.5), 'ink', 'shiny', seg=5)
        for i in range(5):
            t = i / 4
            m.sphere(0.1, (0.5 - 0.27 * t, 1.42 - 0.5 * t, 0), 'orange', 'fabric', seg=6, scale=(0.9, 1, 0.8))
        m.sphere(0.12, (-0.56, 0.72, 0), 'orange', 'fabric', seg=7, scale=(0.7, 1.7, 0.7), rot=(0, 0, -0.45))
        m.box(0.44, 0.08, 0.5, (-0.04, 0.98, 0), 'blue', 'fabric', bevel=0.035); m.sphere(0.12, (-0.22, 1.02, 0), 'blue', 'fabric', seg=7, scale=(0.5, 0.8, 1.5))
        m.cyl(0.028, 0.028, 0.44, (0.4, 1.16, 0), 'yellow', seg=6, rot=FLAT, bevel=0)
    m.marker('ride', (-0.02, 1.02, 0))


def slide(m):
    for x in (-0.38, 0.38):
        pole(m, (x, 0, -1.14), (x, 1.55, -0.74), 0.05, 'red', seg=8); pole(m, (x, 0, -0.32), (x, 1.55, -0.36), 0.05, 'red', seg=8)
        m.sphere(0.075, (x, 1.57, -0.735), 'yellow', seg=6); m.sphere(0.075, (x, 1.57, -0.36), 'yellow', seg=6)
        pole(m, (x, 1.45, -0.72), (x, 1.45, -0.36), 0.03, 'red', seg=6)
    for i in range(4):
        y = 0.24 + i * 0.24
        m.cyl(0.035, 0.035, 0.76, (0, y, -1.14 + y * 0.258), 'yellow', seg=6, rot=SIDE, bevel=0)
    m.box(0.86, 0.09, 0.5, (0, 1.14, -0.54), 'yellow', bevel=0.03)
    with m.node('chute', (0, 1.14, -0.3)):
        # The chute: a wavy side view, pushed out sideways, with a raised edge each side
        N = m.d(9, 6)
        zs = [-0.32 + 1.5 * i / N for i in range(N + 1)]

        def h(z):
            t = (z + 0.32) / 1.5
            return 1.16 - 1.04 * (t * t * (3 - 2 * t)) + 0.05 * math.sin(t * math.tau * 1.5) * (1 - t)
        for w, lift, th, xs in ((0.62, 0.0, 0.09, (0,)), (0.1, 0.13, 0.22, (-0.34, 0.34))):
            pts = [(-z, h(z) + lift) for z in zs] + [(-z, h(z) + lift - th) for z in zs[::-1]]
            for x in xs:
                m.prism(pts, w, (x, 0, 0), **ACC, rot=(0, math.pi / 2, 0), bevel=0.02 if w < 0.2 else 0)
    m.marker('climb_start', (0, 0, -1.2)); m.marker('top', (0, 1.19, -0.52)); m.marker('slide_end', (0, 0.14, 1.2))


def tent(m):
    H, a, b = 1.92, 0.88, 0.78
    k = 0.09
    # Four cloth sides; the front one has a doorway
    top = (0, H, 0)

    def side(p, q, col='white', mat='accent', t=0.03):
        n = ((q[2] - p[2]), 0, -(q[0] - p[0]))
        L = math.hypot(n[0], n[2]); n = (n[0] / L * t, t * 0.4, n[2] / L * t)
        o = [p, q, top]
        i = [tuple(v[j] - n[j] for j in range(3)) for v in o]
        m.solid(o + i, [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], col=col, mat=mat, smooth_angle=20)
    y = 0.02
    c = [(-a, y, b), (a, y, b), (a, y, -b), (-a, y, -b)]
    side(c[1], c[2]); side(c[2], c[3]); side(c[3], c[0])

    def f(x, u):
        """A point on the front side: x across (as a share of the width there), u up."""
        return (x * a * (1 - u), y + (H - y) * u, b * (1 - u))
    for s in (-1, 1):
        pts = [f(s * 0.42, 0), f(s, 0), f(s * 0.02, 0.72), f(s, 0.72)]
        o = [f(s * 0.42, 0), f(s, 0), f(s, 0.62), f(0, 0.62)]
        i = [(x, yy - 0.01, z - 0.035) for x, yy, z in o]
        m.solid(o + i, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], **ACC, smooth_angle=20)
    o = [f(-1, 0.62), f(1, 0.62), top]; i = [(x, yy - 0.01, z - 0.035) for x, yy, z in o]
    m.solid(o + i, [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], **ACC, smooth_angle=20)
    m.box(1.5, 0.03, 1.3, (0, 0.015, 0), 'navy', 'fabric', bevel=0)
    for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1)):
        m.sphere(0.07, (x * a, 0.06, z * b), 'wood', seg=6)
    m.sphere(0.075, (0, H, 0), 'wood', seg=8); m.cyl(0.025, 0.025, 0.28, (0, H + 0.14, 0), 'wood', seg=6, bevel=0)
    m.prism([(0, 0), (0.3, 0.075), (0, 0.15)], 0.03, (0.02, H + 0.12, 0), 'red', 'fabric', bevel=0.008)
    with m.node('flap', (0, 1.2, 0.33)):
        m.cyl(0.075, 0.075, 0.36, (0, 1.18, 0.36), 'cream', 'fabric', seg=8, rot=SIDE, bevel=0.02)
        for x in (-0.1, 0.1):
            m.torus(0.08, 0.015, (x, 1.18, 0.36), 'red', seg=8, rseg=4, rot=TURN)
    cu = 0.2
    m.box(0.5, 0.16, 0.4, (0.32, 0.12, -0.2), 'yellow', 'fabric', bevel=0.07)
    m.marker('pop', (0, 0.3, 0.1))


def easel(m):
    for x in (-0.4, 0.4):
        pole(m, (x, 0, 0.3), (x, 1.5, -0.06), 0.04, 'wood', 'plank', seg=6)
    m.cyl(0.04, 0.04, 1.4, (0, 0.68, -0.25), 'wood', 'plank', seg=6, rot=(0.2, 0, 0), bevel=0)
    m.box(0.94, 0.07, 0.07, (0, 1.5, -0.05), 'wood', 'plank', bevel=0.02)
    m.box(1.0, 0.07, 0.2, (0, 0.66, 0.24), 'wood', 'plank', bevel=0.02)
    with m.node('board', (0, 1.12, 0.08)):
        t = (-0.235, 0, 0)
        m.box(0.94, 0.8, 0.05, (0, 1.1, 0.09), **ACC, bevel=0.02, rot=t)
        m.box(0.82, 0.68, 0.03, (0, 1.108, 0.122), 'paper', 'card', bevel=0, rot=t)
        for x, y, r, c in ((-0.18, 1.16, 0.13, ACC), (-0.1, 1.05, 0.08, ACC), (0.17, 1.2, 0.1, dict(col='yellow', mat='toy')), (0.14, 1.0, 0.07, dict(col='pink', mat='toy'))):
            m.sphere(r, (x, y, 0.137 - (y - 1.1) * 0.24), **c, seg=7, scale=(1, 0.95, 0.12), rot=t)
    for x, c in ((-0.28, 'red'), (0, 'blue'), (0.28, 'yellow')):
        m.cyl(0.075, 0.06, 0.12, (x, 0.755, 0.27), 'white', seg=8, bevel=0); m.cyl(0.062, 0.062, 0.02, (x, 0.82, 0.27), c, seg=8, bevel=0)


def drum(m):
    n = m.d(18, 9)
    m.cyl(0.36, 0.36, 0.42, (0, 0.27, 0), **ACC, seg=n, bevel=0)
    for y in (0.08, 0.46):
        m.torus(0.37, 0.045, (0, y, 0), 'yellow', seg=n, rseg=5, rot=FLAT)
    for i in range(m.d(8, 0)):
        a0, a1 = math.tau * i / 8, math.tau * (i + 1) / 8
        up = i % 2
        p, q = ((math.cos(a) * 0.375, y, math.sin(a) * 0.375) for a, y in ((a0, 0.42 if up else 0.12), (a1, 0.12 if up else 0.42)))
        mid = [(p[j] + q[j]) / 2 for j in range(3)]
        m.box(0.024, 0.4, 0.02, mid, 'white', bevel=0, rot=(0, math.pi / 2 - (a0 + a1) / 2, (0.75 if up else -0.75)))
    with m.node('skin', (0, 0.48, 0)):
        m.cyl(0.35, 0.35, 0.04, (0, 0.49, 0), 'white', 'fabric', seg=n, bevel=0)
    for s, nn in ((-1, 'stick_l'), (1, 'stick_r')):
        with m.node(nn, (s * 0.3, 0.68, 0.32)):
            pole(m, (s * 0.14, 0.66, 0.36), (s * 0.14, 0.55, -0.08), 0.022, 'wood', seg=6); m.sphere(0.05, (s * 0.14, 0.55, -0.1), 'wood', seg=6)


def blocks(m):
    def brick(w, h, d, at, col, rot):
        m.box(w, h, d, at, **col, bevel=0.03, rot=(0, rot, 0))
        for i in (-1, 1):
            for j in ((-1, 1) if d > 0.3 else (0,)):
                x, z = i * w * 0.24, j * d * 0.24
                m.cyl(0.062, 0.062, 0.06, (at[0] + x * math.cos(rot) + z * math.sin(rot), at[1] + h / 2 + 0.03, at[2] - x * math.sin(rot) + z * math.cos(rot)), **col, seg=m.d(8, 6), bevel=0)
    with m.node('bricks', (0, 0, 0)):
        t = lambda c: dict(col=c, mat='toy')
        brick(0.44, 0.26, 0.38, (-0.21, 0.13, 0.04), ACC, 0.12); brick(0.4, 0.26, 0.38, (0.23, 0.13, -0.08), t('red'), -0.2)
        brick(0.42, 0.26, 0.36, (0.0, 0.39, -0.03), t('yellow'), 0.5); brick(0.3, 0.2, 0.2, (0.18, 0.1, 0.32), t('green'), 0.35)


if __name__ == '__main__':
    tb.run_many({'horse': horse, 'slide': slide, 'tent': tent, 'easel': easel, 'drum': drum, 'blocks': blocks},
                budget={'horse': 1900, 'slide': 2200, 'tent': 1000, 'easel': 1000, 'drum': 1000, 'blocks': 900})

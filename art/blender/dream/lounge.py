"""Dream House living room furniture.
Nodes the game moves: sofa seat_l, seat_r; armchair seat; beanbag bag; tv screen (own material), antenna_l, antenna_r;
fishtank fish_1, fish_2; clock hand_h, hand_m, door, bird; lights lanterns. Markers: sofa sit_l, sit_r; armchair sit; beanbag sit; fishtank bubbles."""
import math
from _dream import ACC, FLAT, SIDE, TURN, arch, cushion, feet, pole, tb


def arm(m, x, d, y0, h, r):
    """A rolled arm along z."""
    m.box(r * 1.5, h - y0, d, (x, y0 + (h - y0) / 2, 0.02), **ACC, bevel=0.06)
    m.cyl(r, r, d + 0.04, (x, h, 0.02), **ACC, seg=m.d(12, 8), rot=FLAT, bevel=0.03)
    m.cyl(r * 0.45, r * 0.45, 0.03, (x, h, d / 2 + 0.05), 'yellow', seg=8, rot=FLAT, bevel=0)


def sofa(m):
    feet(m, (-0.95, 0.95), (-0.33, 0.33), 0.1)
    m.box(2.2, 0.32, 0.94, (0, 0.33, 0), **ACC, bevel=0.08)
    m.prism(arch(2.1, 0.95, 0.24, m.d(4, 2)), 0.26, (0, 0.25, -0.36), **ACC, bevel=0.07)
    for x in (-1.04, 1.04):
        arm(m, x, 0.88, 0.2, 0.74, 0.15)
    for s, n in ((-1, 'seat_l'), (1, 'seat_r')):
        with m.node(n, (s * 0.44, 0.48, 0.08)):
            cushion(m, 0.88, 0.26, 0.74, (s * 0.44, 0.6, 0.1), **ACC)
        cushion(m, 0.84, 0.5, 0.24, (s * 0.44, 0.94, -0.2), **ACC, rot=(-0.16, 0, 0))
        m.marker('sit_l' if s < 0 else 'sit_r', (s * 0.44, 0.74, 0.12))
    cushion(m, 0.36, 0.36, 0.15, (0.72, 0.9, 0.02), 'pink', 'fabric', rot=(-0.25, -0.3, 0.2))


def armchair(m):
    feet(m, (-0.42, 0.42), (-0.32, 0.32), 0.09)
    m.box(1.04, 0.3, 0.92, (0, 0.31, 0), **ACC, bevel=0.08)
    m.prism(arch(1.12, 1.12, 0.4, m.d(6, 3)), 0.24, (0, 0.2, -0.36), **ACC, bevel=0.07)
    for x in (-0.5, 0.5):
        arm(m, x, 0.84, 0.2, 0.7, 0.13)
        m.prism([(-0.15, 0), (0.2, 0), (0.02, 0.4), (-0.15, 0.44)], 0.12, (x, 0.76, -0.18), **ACC, rot=(0, -math.pi / 2, 0), bevel=0.04)
    cushion(m, 0.7, 0.52, 0.2, (0, 0.94, -0.2), **ACC, rot=(-0.14, 0, 0))
    m.sphere(0.05, (0, 0.95, -0.075), 'yellow', seg=8, scale=(1, 1, 0.5))
    with m.node('seat', (0, 0.44, 0.08)):
        cushion(m, 0.76, 0.24, 0.72, (0, 0.56, 0.1), **ACC)
    m.marker('sit', (0, 0.68, 0.12))


def beanbag(m):
    with m.node('bag', (0, 0, 0)):
        n = m.d(18, 9)
        m.lathe([(0, 0.0), (0.38, 0.0), (0.49, 0.14), (0.5, 0.28), (0.45, 0.42), (0.36, 0.5), (0.2, 0.53), (0, 0.53)], (0, 0, 0.04), **ACC, seg=n)
        # The high back
        m.sphere(0.42, (0, 0.45, -0.1), **ACC, seg=m.d(12, 7), scale=(1.08, 0.9, 0.88))
        m.sphere(0.32, (0, 0.68, -0.19), **ACC, seg=m.d(12, 7), scale=(1.08, 0.95, 0.72), rot=(-0.25, 0, 0))
        m.sphere(0.17, (0, 0.89, -0.25), **ACC, seg=m.d(8, 6), scale=(1.1, 0.9, 0.8))
        m.sphere(0.05, (0, 1.03, -0.28), 'white', 'fabric', seg=6)
        m.box(0.1, 0.13, 0.02, (0.42, 0.3, 0.36), 'white', 'fabric', bevel=0, rot=(0, 0.75, 0))
        for i in range(m.d(5, 0)):
            a = 0.35 + 0.6 * i
            m.box(0.012, 0.012, 0.05, (math.cos(a) * 0.5, 0.27, 0.04 + math.sin(a) * 0.5), 'white', 'fabric', bevel=0, rot=(0, -a, 0))
    m.marker('sit', (0, 0.55, 0.05))


def tv(m):
    feet(m, (-0.68, 0.68), (-0.2, 0.2), 0.07)
    m.box(1.6, 0.46, 0.58, (0, 0.34, 0), **ACC, bevel=0.07)
    for x in (-0.39, 0.39):
        m.box(0.7, 0.32, 0.04, (x, 0.34, 0.3), **ACC, bevel=0.015); m.sphere(0.045, (x * 0.35, 0.34, 0.345), 'yellow', seg=8)
    for x in (-0.4, 0.4):
        m.cyl(0.05, 0.07, 0.08, (x, 0.61, 0), 'navy', seg=8, bevel=0)
    m.box(1.4, 0.88, 0.4, (0, 1.08, 0), 'navy', bevel=0.12)
    m.box(1.02, 0.7, 0.03, (-0.13, 1.09, 0.205), 'slate', bevel=0.012)
    with m.node('screen', (-0.13, 1.09, 0.22)):
        m.box(0.92, 0.6, 0.03, (-0.13, 1.09, 0.225), 'sky', 'shiny', bevel=0.012, grid=2)
    for y, c in ((1.28, 'yellow'), (1.04, 'yellow')):
        m.cyl(0.07, 0.08, 0.06, (0.54, y, 0.22), c, seg=m.d(10, 6), rot=FLAT, bevel=0.012)
    for i in range(m.d(3, 0)):
        m.box(0.16, 0.025, 0.02, (0.54, 0.82 + i * 0.05, 0.205), 'slate', bevel=0)
    for s, n in ((-1, 'antenna_l'), (1, 'antenna_r')):
        with m.node(n, (s * 0.06, 1.52, 0)):
            pole(m, (s * 0.06, 1.5, 0), (s * 0.28, 1.76, 0), 0.016, 'silver', seg=6)
            m.sphere(0.045, (s * 0.28, 1.77, 0), 'red', seg=6)
    m.sphere(0.1, (0, 1.51, 0), 'slate', seg=8, scale=(1, 0.5, 1))


def fishtank(m):
    feet(m, (-0.48, 0.48), (-0.2, 0.2), 0.07)
    m.box(1.2, 0.58, 0.58, (0, 0.4, 0), **ACC, bevel=0.06)
    for x in (-0.29, 0.29):
        m.box(0.52, 0.42, 0.04, (x, 0.39, 0.3), **ACC, bevel=0.015); m.sphere(0.04, (x * 0.3, 0.42, 0.345), 'yellow', seg=6)
    m.box(1.14, 0.07, 0.56, (0, 0.72, 0), 'white', bevel=0.02)
    m.box(1.06, 0.62, 0.38, (0, 1.05, -0.06), 'sky', 'toy', bevel=0.05)
    m.box(1.1, 0.06, 0.5, (0, 1.4, 0), 'white', bevel=0.02)
    for x in (-0.52, 0.52):
        m.cyl(0.03, 0.03, 0.64, (x, 1.06, 0.2), 'white', seg=6, bevel=0)
    m.box(1.02, 0.09, 0.1, (0, 0.79, 0.17), 'stone', 'matte', bevel=0.03)
    for x, h in ((-0.4, 0.34), (-0.32, 0.22), (0.38, 0.28)):
        m.sphere(0.05, (x, 0.82 + h / 2, 0.16), 'green', 'fabric', seg=6, scale=(1, h * 10, 0.6))
    m.sphere(0.09, (0.12, 0.86, 0.18), 'peach', seg=8, scale=(1.1, 0.8, 0.6))
    for n, x, y, c, s in (('fish_1', -0.14, 1.12, 'orange', 1), ('fish_2', 0.22, 1.2, 'pink', -1)):
        with m.node(n, (x, y, 0.2)):
            m.sphere(0.085, (x, y, 0.2), c, seg=8, scale=(1.3, 0.95, 0.6))
            m.cone(0.07, 0.1, (x - s * 0.14, y, 0.2), c, seg=6, rot=(0, 0, -s * math.pi / 2))
            m.sphere(0.018, (x + s * 0.06, y + 0.025, 0.25), 'ink', seg=5)
    m.marker('bubbles', (0.12, 0.95, 0.2))


def picture(m):
    with m.node('frame', (0, 0, 0)):
        m.box(1.1, 0.8, 0.05, (0, 0, 0.03), 'yellow', bevel=0.02)
        for y in (-0.4, 0.4):
            m.box(1.2, 0.11, 0.1, (0, y, 0.06), 'yellow', bevel=0.03)
        for x in (-0.55, 0.55):
            m.box(0.11, 0.7, 0.09, (x, 0, 0.055), 'yellow', bevel=0.03)
        m.box(0.98, 0.68, 0.02, (0, 0, 0.062), **ACC, bevel=0)
        m.cyl(0.1, 0.1, 0.02, (0.27, 0.17, 0.08), 'butter', 'card', seg=m.d(12, 8), rot=FLAT, bevel=0)
        for x, w, h, c, z in ((-0.22, 0.54, 0.3, 'leaf', 0.078), (0.2, 0.58, 0.22, 'green', 0.088)):
            pts = [(-w / 2, 0), (w / 2, 0)] + [(w / 2 * math.cos(a), h * math.sin(a)) for a in (math.pi * k / 6 for k in range(1, 6))]
            m.prism(pts, 0.016, (x, -0.34, z), c, 'card', bevel=0)


def clock(m):
    m.cyl(0.38, 0.38, 0.08, (0, -0.05, 0.05), **ACC, seg=m.d(18, 10), rot=FLAT, bevel=0.02)
    m.cyl(0.3, 0.3, 0.03, (0, -0.05, 0.1), 'white', seg=m.d(16, 10), rot=FLAT, bevel=0)
    for i in range(4):
        a = math.tau * i / 4
        m.cyl(0.026, 0.026, 0.02, (math.cos(a) * 0.24, -0.05 + math.sin(a) * 0.24, 0.12), 'orange', seg=5, rot=FLAT, bevel=0)
    m.box(0.36, 0.28, 0.1, (0, 0.36, 0.05), **ACC, bevel=0.02)
    m.prism([(-0.29, 0.4), (-0.24, 0.35), (0, 0.55), (0.24, 0.35), (0.29, 0.4), (0, 0.65)], 0.17, (0, 0, 0.085), 'red', bevel=0.015)
    m.box(0.2, 0.2, 0.02, (0, 0.36, 0.105), 'navy', bevel=0)
    with m.node('bird', (0, 0.36, 0.0)):
        m.sphere(0.065, (0, 0.35, 0.03), 'yellow', seg=6); m.cone(0.025, 0.05, (0, 0.355, 0.1), 'orange', seg=5, rot=FLAT)
        for x in (-0.03, 0.03):
            m.sphere(0.012, (x, 0.38, 0.085), 'ink', seg=5)
    with m.node('door', (-0.1, 0.36, 0.125)):
        m.box(0.2, 0.2, 0.025, (0, 0.36, 0.13), 'yellow', bevel=0.008); m.sphere(0.018, (0.06, 0.36, 0.15), 'red', seg=5)
    with m.node('hand_h', (0, -0.05, 0.13)):
        m.box(0.045, 0.16, 0.02, (0, 0.02, 0.125), 'ink', bevel=0)
    with m.node('hand_m', (0, -0.05, 0.145)):
        m.box(0.03, 0.23, 0.018, (0, 0.055, 0.145), 'ink', bevel=0); m.sphere(0.03, (0, -0.05, 0.15), 'red', seg=6, scale=(1, 1, 0.6))


def lights(m):
    at = lambda x: 0.18 - 0.28 * (1 - (x / 1.08) ** 2)
    xs = [-1.08 + 2.16 * i / 6 for i in range(7)]
    for a, b in zip(xs, xs[1:]):
        pole(m, (a, at(a), 0.06), (b, at(b), 0.06), 0.014, 'cream', seg=4)
    for x in (-1.08, 1.08):
        m.sphere(0.05, (x, 0.18, 0.05), 'pink', seg=6)
    with m.node('lanterns', (0, 0.18, 0.06)):
        for i, x in enumerate((-0.8, -0.4, 0, 0.4, 0.8)):
            y = at(x) - 0.13
            m.sphere(0.115, (x, y, 0.09), **ACC, seg=m.d(7, 6), scale=(1, 0.95, 0.8))
            m.cyl(0.05, 0.05, 0.03, (x, y + 0.11, 0.08), 'orange', seg=5, bevel=0)
            m.sphere(0.045, (x, y, 0.17), 'butter', 'glow', seg=5)


if __name__ == '__main__':
    tb.run_many({'sofa': sofa, 'armchair': armchair, 'beanbag': beanbag, 'tv': tv, 'fishtank': fishtank, 'picture': picture, 'clock': clock, 'lights': lights},
                budget={'sofa': 2400, 'armchair': 1600, 'beanbag': 900, 'tv': 1400, 'fishtank': 1600, 'picture': 400, 'clock': 600, 'lights': 600})

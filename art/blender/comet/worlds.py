"""The Sparkle System's worlds and Comet Central, at the game's own sizes (src/games/comet/system.ts, regions.ts).

Planets are balls round the origin. `planet` turns; `top` stands still at the north pole, where the ships land.
The game adds the people (Gran, owls, penguins), the whale, the bubbles, the landing ring and the soft glows."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _bits import FLAT, Placed, beads, mix, paint, rivets, rod, scatter, spot  # noqa: E402
import toybrick as tb  # noqa: E402


def swell(x, a=0.0, b=1.0):
    x = max(0.0, min(1.0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


def jellybean(m):
    r = 16
    sweets = ('peach', 'lilac', 'mint', 'butter', 'pink')
    with m.node('planet', (0, 0, 0)):
        ball = m.sphere(r, (0, 0, 0), 'pink', 'toy', seg=64)

        def swirl(x, y, z):
            lon, lat = math.atan2(z, x), math.asin(max(-1, min(1, y / r)))
            return 'pink', 'peach', swell(math.sin(3 * lon + 5.5 * lat), 0.1, 0.55)
        paint(ball, swirl)
        for i, (lat, lon) in enumerate(scatter(m, 13, 0.95, -0.9)):
            p, n = spot(lat, lon, r - 0.5)
            with Placed(m, p, n):
                R = 1.9 + 0.8 * ((i * 7) % 5) / 4
                m.sphere(R, (0, 0, 0), sweets[i % 5], 'jelly' if i % 3 == 0 else 'toy', seg=14, scale=(1, 0.72, 1))
        for i, (lat, lon) in enumerate(scatter(m, m.d(9, 5), 0.9, -0.8, 1.3)):
            p, n = spot(lat, lon, r - 0.1)
            c = ('teal', 'yellow', 'purple')[i % 3]
            with Placed(m, p, n, i * 1.1):
                m.cyl(0.13, 0.13, 2.4, (0, 1.2, 0), 'white', 'toy', seg=7, bevel=0)
                m.cyl(1.05, 1.05, 0.38, (0, 3.1, 0), c, 'toy', seg=20, rot=FLAT, bevel=0.1)
                for s in (-1, 1):
                    path = [(math.cos(t) * t * 0.074, 3.1 + math.sin(t) * t * 0.074, 0.19 * s) for t in [k * 0.55 for k in range(2, m.d(22, 11))]]
                    beads(m, path, 0.075, 'white', 'toy', 4)
        for i, (lat, lon) in enumerate(scatter(m, m.d(16, 6), 1.0, -1.0, 2.2)):
            p, n = spot(lat, lon, r)
            with Placed(m, p, n):
                m.lathe([(0.5, 0), (0.46, 0.4), (0.26, 0.72), (0, 0.8)], (0, 0, 0), sweets[(i + 2) % 5], 'jelly', seg=9, sharp=80, ends=(False, True))
    y0 = r - 0.2
    with m.node('top', (0, y0, 0)):
        at = lambda x, y, z: (x, y0 + y, z)  # noqa: E731
        # A round lawn of icing, then Courier HQ: a tin tower like a squat rocket
        m.lathe([(0, 0.55), (4.6, 0.42), (5.4, 0.1), (5.6, -0.9), (0, -0.9)], at(0, 0, 0), 'cream', 'toy', seg=26, sharp=60)
        m.lathe([(2.75, 0.3), (2.85, 0.6), (2.6, 2.4), (2.45, 4.3), (0, 4.3)], at(0, 0, 0), 'purple', 'tin', seg=26, sharp=45)
        for y, R in ((0.62, 2.88), (4.25, 2.56)):
            m.torus(R, 0.2, at(0, y, 0), 'yellow', 'tin', seg=26, rseg=7, rot=FLAT)
        rivets(m, 14, 2.62, at(0, 3.85, 0), 0.09, 'silver', 'y')
        m.lathe([(2.75, 4.35), (2.4, 5.1), (1.7, 6.0), (0.9, 6.8), (0.35, 7.15), (0, 7.2)], at(0, 0, 0), 'pink', 'tin', seg=24, sharp=60)
        m.sphere(0.38, at(0, 7.4, 0), 'yellow', 'glow', seg=12)
        # The big round window, and smaller ones round the side
        for a, R, y, w in ((0, 2.5, 2.65, 0.95), (1.9, 2.52, 2.75, 0.5), (-1.9, 2.52, 2.75, 0.5), (math.pi, 2.52, 2.75, 0.5)):
            with Placed(m, at(R * math.sin(a), y, R * math.cos(a)), (0, 1, 0), a):
                m.cyl(w, w, 0.12, (0, 0, 0.0), 'butter', 'glow', seg=18, rot=FLAT, bevel=0)
                m.torus(w, 0.15, (0, 0, 0.05), 'yellow', 'tin', seg=18, rseg=7)
                m.box(0.09, w * 1.9, 0.09, (0, 0, 0.07), 'yellow', 'tin', bevel=0.02, grid=99)
                m.box(w * 1.9, 0.09, 0.09, (0, 0, 0.07), 'yellow', 'tin', bevel=0.02, grid=99)
        # Door, parcel chute and a stack of parcels
        m.box(1.3, 1.5, 0.35, at(0, 1.05, 2.72), 'teal', 'tin', bevel=0.12, grid=99)
        m.sphere(0.09, at(0.42, 1.05, 2.94), 'yellow', 'metal', seg=7)
        chute = [at(-2.2, 2.3, 1.5), at(-3.2, 1.5, 2.1), at(-3.9, 1.05, 2.5)]
        beads(m, chute, 0.42, 'silver', 'tin', 10, r2=0.55)
        m.torus(0.55, 0.1, chute[-1], 'yellow', 'tin', seg=16, rseg=6, rot=(0.3, -0.95, 0))
        for x, y, z, s, c in ((-4.1, 0.85, 1.0, 0.95, 'oak'), (-4.0, 1.7, 0.95, 0.7, 'teal'), (-3.2, 0.8, 0.3, 0.8, 'pink')):
            m.box(s, s, s, at(x, y, z), c, 'toy', bevel=0.09, grid=99)
            m.box(s * 1.03, s * 1.03, s * 0.2, at(x, y, z), 'cream', 'fabric', bevel=0.03, grid=99)
        # A flag with a little comet on it
        m.cyl(0.07, 0.09, 3.2, at(3.0, 1.9, -2.2), 'silver', 'metal', seg=7, bevel=0)
        m.prism([(0, 0), (1.9, -0.1), (1.6, -0.6), (1.9, -1.15), (0, -1.2)], 0.12, at(3.05, 3.45, -2.2), 'yellow', 'fabric', bevel=0.04)
        for dy, l in ((0.14, 0.45), (-0.05, 0.6), (-0.24, 0.42)):
            rod(m, at(3.75, 2.9 + dy, -2.12), at(3.75 - l, 2.9 + dy * 1.7, -2.12), 0.07, 'orange', 'toy', seg=5, r2=0.03)
        m.sphere(0.22, at(3.8, 2.85, -2.12), 'pink', 'toy', seg=9, scale=(1, 1, 0.5))
    m.marker('ring', (0, r + 8, 0))


def round_tree(m, c, s=1.0, trunk='wood'):
    m.cyl(0.14, 0.2, 1.0, (0, 0.5, 0), trunk, 'matte', seg=6, bevel=0)
    m.sphere(0.95 * s, (0, 1.0 + 0.8 * s, 0), c, 'toy', seg=10, scale=(1, 1.08, 1))


def hootle(m):
    r = 13
    with m.node('planet', (0, 0, 0)):
        ball = m.sphere(r, (0, 0, 0), 'leaf', 'matte', seg=60)

        def land(x, y, z):
            lon, lat = math.atan2(z, x), math.asin(max(-1, min(1, y / r)))
            d = min(abs(lat - 0.45 - 0.2 * math.sin(3 * lon)), abs(lat + 0.35 - 0.18 * math.sin(4 * lon + 1)))
            if d < 0.085:
                return 'oak'
            n = math.sin(x * 0.42 + 1) * math.sin(y * 0.5) + math.sin(z * 0.46 + x * 0.2)
            return 'leaf', 'grass', swell(n, 0.0, 0.4)
        paint(ball, land)
        for i, (lat, lon) in enumerate(scatter(m, m.d(30, 14), 1.1, -1.1)):
            p, n = spot(lat, lon, r - 0.1)
            with Placed(m, p, n, i, 0.9 + 0.55 * ((i * 5) % 7) / 6):
                round_tree(m, ('green', mix('leaf', 'teal', 0.35), 'grass')[i % 3])
        for i, (lat, lon) in enumerate(scatter(m, m.d(8, 0), 0.9, -0.9, 0.7)):
            p, n = spot(lat, lon, r)
            with Placed(m, p, n, i):
                m.cyl(0.13, 0.16, 0.4, (0, 0.2, 0), 'cream', 'matte', seg=6, bevel=0)
                m.sphere(0.42, (0, 0.42, 0), ('red', 'pink')[i % 2], 'toy', seg=9, scale=(1, 0.65, 1))
    y0 = r - 0.2
    with m.node('top', (0, y0, 0)):
        at = lambda x, y, z: (x, y0 + y, z)  # noqa: E731
        m.lathe([(0, 0.35), (4.0, 0.25), (4.7, -0.1), (4.8, -0.8), (0, -0.8)], at(0, 0, 0), 'grass', 'matte', seg=24, sharp=60)
        # The hollow tree post office
        m.lathe([(3.3, 0.2), (2.6, 0.7), (2.2, 1.8), (2.05, 3.4), (2.25, 4.6), (2.7, 5.2), (0, 5.2)], at(0, 0, 0), 'wood', 'matte', seg=20, sharp=70)
        for a in (0.6, 1.9, 3.3, 4.6, 5.6):
            beads(m, [at(2.0 * math.cos(a), 0.9, 2.0 * math.sin(a)), at(2.9 * math.cos(a), 0.45, 2.9 * math.sin(a)), at(3.8 * math.cos(a + 0.12), 0.15, 3.8 * math.sin(a + 0.12))], 0.42, 'wood', 'matte', 7, r2=0.16)
        for x, y, z, R, c in ((0, 6.8, 0, 2.7, 'leaf'), (2.0, 6.2, 0.6, 1.7, 'green'), (-2.0, 6.3, 0.4, 1.75, 'grass'), (0.4, 6.1, 1.8, 1.5, 'green'), (-0.5, 6.2, -1.9, 1.7, 'green'), (0.6, 8.4, 0.2, 1.6, 'grass')):
            m.sphere(R, at(x, y, z), c, 'toy', seg=16, scale=(1, 0.86, 1))
        # A round red door, windows that glow, and perches for the owls
        m.cyl(1.0, 1.0, 0.3, at(0, 1.45, 2.3), 'red', 'toy', seg=20, rot=FLAT, bevel=0.06)
        m.torus(1.02, 0.17, at(0, 1.45, 2.42), 'oak', 'matte', seg=20, rseg=7)
        m.sphere(0.12, at(0.55, 1.4, 2.5), 'yellow', 'metal', seg=7)
        for x, y, z, a in ((1.55, 2.9, 1.35, 0.85), (-1.55, 2.7, 1.35, -0.85), (0, 3.2, -2.05, math.pi)):
            with Placed(m, at(x, y, z), (0, 1, 0), a):
                m.cyl(0.46, 0.46, 0.12, (0, 0, 0), 'butter', 'glow', seg=14, rot=FLAT, bevel=0)
                m.torus(0.47, 0.11, (0, 0, 0.05), 'oak', 'matte', seg=14, rseg=6)
        for x, y, z in ((1.8, 4.6, 1.6), (-1.9, 4.2, 1.4), (0, 3.6, 2.3)):
            k = 0.62
            m.cyl(0.62, 0.5, 0.2, at(x * 1.05, y - 0.08, z * 1.05), 'oak', 'matte', seg=12)
            rod(m, at(x * k, y - 0.8, z * k), at(x, y - 0.15, z), 0.16, 'wood', 'matte', seg=6)
        # Red postbox, a stamp-shaped sign and an owl weather vane
        m.lathe([(0.55, 0.2), (0.55, 0.35), (0.45, 0.4), (0.45, 1.5), (0.56, 1.55), (0.5, 1.75), (0, 1.9)], at(2.9, 0, 2.2), 'red', 'toy', seg=16, sharp=40)
        m.box(0.5, 0.1, 0.12, at(2.9, 1.28, 2.62), 'ink', 'matte', bevel=0.03, grid=99)
        m.cyl(0.08, 0.1, 1.6, at(-3.0, 0.9, 2.2), 'wood', 'matte', seg=7, bevel=0)
        m.box(1.15, 1.35, 0.14, at(-3.0, 2.2, 2.2), 'white', 'card', bevel=0.05, grid=99)
        for i in range(5):
            for s in (-1, 1):
                m.sphere(0.13, at(-3.0 + (i - 2) * 0.27, 2.2 + 0.68 * s, 2.2), 'white', 'card', seg=6)
        m.box(0.85, 1.05, 0.2, at(-3.0, 2.2, 2.2), 'lilac', 'toy', bevel=0.04, grid=99)
        m.sphere(0.3, at(-3.0, 2.15, 2.32), 'wood', 'toy', seg=9, scale=(1, 1.15, 0.4))
        for s in (-1, 1):
            m.sphere(0.11, at(-3.0 + 0.12 * s, 2.28, 2.44), 'white', 'shiny', seg=8, scale=(1, 1, 0.5))
            m.sphere(0.055, at(-3.0 + 0.12 * s, 2.28, 2.49), 'ink', 'shiny', seg=6, scale=(1, 1, 0.5))
        m.cyl(0.06, 0.08, 1.4, at(0.6, 10.4, 0.2), 'silver', 'metal', seg=7, bevel=0)
    with m.node('vane', (0.6, y0 + 11.1, 0.2)):
        c = (0.6, y0 + 11.1, 0.2)
        m.box(2.0, 0.1, 0.1, c, 'silver', 'metal', bevel=0.03, grid=99)
        m.prism([(0, 0.28), (0.5, 0), (0, -0.28)], 0.1, (c[0] + 0.95, c[1], c[2]), 'yellow', 'tin', bevel=0.03)
        m.sphere(0.42, (c[0], c[1] + 0.5, c[2]), 'yellow', 'tin', seg=10, scale=(0.9, 1.1, 0.4))
        for s in (-1, 1):
            m.sphere(0.13, (c[0] + 0.24 * s, c[1] + 0.93, c[2]), 'yellow', 'tin', seg=6, scale=(0.7, 1.4, 0.5))
    m.marker('ring', (0, r + 8, 0))


def fizz(m):
    r = 17
    with m.node('planet', (0, 0, 0)):
        ball = m.sphere(r, (0, 0, 0), 'sky', 'shiny', seg=66)

        def sea(x, y, z):
            lon, lat = math.atan2(z, x), math.asin(max(-1, min(1, y / r)))
            return 'sky', 'blue', swell(math.sin(9 * lat + 0.5 * math.sin(5 * lon)), 0.25, 0.7) * 0.85
        paint(ball, sea)
        # Foam caps
        for i, (lat, lon) in enumerate(scatter(m, m.d(26, 10), 1.05, -1.1)):
            p, n = spot(lat, lon, r - 0.02)
            with Placed(m, p, n, i):
                for x, s in ((-0.55, 0.75), (0.1, 1.0), (0.75, 0.7)):
                    m.sphere(0.52 * s, (x, 0, 0.15 * abs(x)), 'white', 'toy', seg=7, scale=(1.2, 0.4, 0.8))
        for i, (lat, lon) in enumerate(scatter(m, 6, 0.8, -0.8, 0.5)):
            p, n = spot(lat, lon, r + 0.2)
            with Placed(m, p, n, i * 2):
                m.sphere(2.0, (0, 0, 0), 'sand', 'matte', seg=14, scale=(1, 0.35, 1))
                m.sphere(1.45, (0, 0.32, 0), 'green', 'matte', seg=12, scale=(1, 0.35, 1))
                beads(m, [(0.3, 0.7, 0), (0.45, 1.5, 0), (0.35, 2.3, 0.05)], 0.16, 'wood', 'matte', 6, r2=0.11)
                m.sphere(0.95, (0.35, 2.6, 0.05), 'leaf', 'toy', seg=10, scale=(1.15, 0.62, 1.15))
                m.sphere(0.3, (-0.7, 0.85, 0.5), ('red', 'yellow', 'pink')[i % 3], 'toy', seg=7)
        for i, (lat, lon) in enumerate(scatter(m, m.d(7, 3), 0.7, -0.7, 2.1)):
            p, n = spot(lat, lon, r + 0.4)
            with Placed(m, p, n):
                for x, y, z, s in ((0, 0.3, 0, 0.8), (0.75, 0.1, 0.35, 0.5), (-0.5, 0.95, 0.2, 0.42)):
                    m.sphere(s, (x, y, z), 'glass', 'jelly', seg=10)
    y0 = r - 0.2
    with m.node('top', (0, y0, 0)):
        at = lambda x, y, z: (x, y0 + y, z)  # noqa: E731
        m.lathe([(0, 0.95), (2.6, 0.85), (3.8, 0.45), (4.6, -0.1), (4.7, -0.9), (0, -0.9)], at(0, 0, 0), 'sand', 'matte', seg=26, sharp=70)
        m.lathe([(0, 1.08), (1.9, 1.05), (2.35, 0.8), (2.3, 0.7), (0, 0.7)], at(0, 0, 0), 'green', 'matte', seg=20, sharp=70)
        # The penguins' lighthouse: red and white, with a lamp that turns
        bands = [(1.5, 0.8), (1.36, 1.75), (1.24, 2.7), (1.13, 3.65), (1.04, 4.6)]
        for i in range(4):
            (R0, a), (R1, b) = bands[i], bands[i + 1]
            m.lathe([(R0, a), (R1, b), (0, b)], at(0, 0, 0), 'red' if i % 2 == 0 else 'white', 'tin', seg=20, sharp=40, ends=(False, True))
        m.lathe([(1.04, 4.55), (1.5, 4.7), (1.5, 4.9), (0, 4.9)], at(0, 0, 0), 'navy', 'tin', seg=20, sharp=40)
        for i in range(6):
            a = math.tau * (i + 0.5) / 6
            m.cyl(0.06, 0.06, 1.1, at(0.92 * math.cos(a), 5.4, 0.92 * math.sin(a)), 'navy', 'tin', seg=5, bevel=0)
        m.lathe([(1.3, 5.9), (1.35, 6.05), (0.95, 6.6), (0.4, 7.0), (0, 7.1)], at(0, 0, 0), 'red', 'tin', seg=20, sharp=50)
        m.sphere(0.2, at(0, 7.2, 0), 'yellow', 'metal', seg=8)
        m.box(0.8, 1.1, 0.3, at(0, 1.35, 1.38), 'blue', 'tin', bevel=0.12, grid=99)
        m.sphere(0.07, at(0.22, 1.35, 1.56), 'yellow', 'metal', seg=6)
        for y in (2.9, 3.9):
            m.cyl(0.26, 0.26, 0.2, at(0, y, 1.13 - (y - 2.9) * 0.1), 'butter', 'glow', seg=12, rot=FLAT, bevel=0)
            m.torus(0.27, 0.07, at(0, y, 1.23 - (y - 2.9) * 0.1), 'yellow', 'tin', seg=12, rseg=5)
        for x, z, c in ((3.3, -1.2, 'pink'), (-3.1, -1.4, 'orange')):
            m.star(0.5, 0.25, at(x, 0.72, z), c, c, 'toy', detail=2, rot=(-math.pi / 2 + 0.2, 0, 0))
    with m.node('lamp', (0, y0 + 5.4, 0)):
        m.cyl(0.55, 0.55, 0.85, (0, y0 + 5.4, 0), 'butter', 'glow', seg=14, bevel=0.08)
        for s in (-1, 1):
            m.lathe([(0.34, 0), (0.42, 0.35), (0, 0.35)], (0, y0 + 5.4, 0.45 * s), 'yellow', 'glow', seg=12, rot=(math.pi / 2 * s, 0, 0), sharp=40)
    m.marker('ring', (0, r + 8, 0))


def rock(m, i):
    """A friendly potato of a rock, one paint so hundreds can be drawn at once."""
    ob = m.sphere(1.0, (0, 0, 0), 'stone', 'matte', seg=18)
    back = tb.TO_BLENDER.to_3x3().inverted()
    k = [1.7 + 0.31 * i, 2.1 - 0.17 * i, 1.4 + 0.23 * i]

    def lump(x, y, z):
        return (1 + 0.1 * math.sin(k[0] * x * 1.5 + i) + 0.09 * math.sin(k[1] * y * 1.4 + 2 * i) + 0.08 * math.sin(k[2] * z * 1.6 + x)) / 1.06

    for v in ob.data.vertices:
        p = back @ v.co
        v.co *= lump(p.x, p.y, p.z)
    ob.data.update()
    paint(ob, lambda x, y, z: ('stone', 'sand', swell(math.sin(x * 5 + i) * math.sin(y * 6) + math.sin(z * 5.5 + i), 0.2, 0.8)))
    for a, b, R in ((0.7, 0.4, 0.26), (-0.5, 2.4, 0.2), (0.1, 4.4, 0.23)):
        # A crater: a soft rim sunk into the rock, wherever the rock's own skin is there
        p, n = spot(a, b + i, 1)
        s = lump(*n)
        with Placed(m, [c * (s - R * R * 0.5) for c in n], n):
            m.torus(R, 0.075, (0, 0, 0), 'stone', 'matte', seg=12, rseg=6, rot=FLAT)
    if i in (2, 4):
        for a, b, s in ((0.9, 1.2 + i, 1), (0.6, 1.7 + i, 0.75), (1.1, 2.3 + i, 0.65)):
            p, n = spot(a, b, 1)
            with Placed(m, [c * (lump(*n) - 0.14) for c in n], n, 0, s):
                m.lathe([(0.12, 0), (0.15, 0.3), (0.08, 0.5), (0, 0.55)], (0, 0, 0), 'lilac', 'matte', seg=6, sharp=25, ends=(False, True))


def station(m):
    """Comet Central: the great clockwork wheel turns below the flying plane; the spire comes up through it."""
    W = -32
    with m.node('wheel', (0, W, 0)):
        at = lambda a, R, y: (R * math.cos(a), W + y, R * math.sin(a))  # noqa: E731
        m.torus(100, 6.4, (0, W, 0), 'silver', 'tin', seg=72, rseg=9, rot=FLAT)
        m.torus(100, 4.4, (0, W + 3.2, 0), 'blue', 'tin', seg=72, rseg=6, rot=FLAT)
        # Clockwork teeth round the outside
        for i in range(m.d(40, 20)):
            a = math.tau * i / m.d(40, 20)
            m.box(6.5, 5, 6, at(a, 107.5, 0), 'steel', 'tin', bevel=0, grid=99, rot=(0, -a, 0))
        for i in range(10):
            a = math.tau * i / 10
            rod(m, at(a, 20, 0), at(a, 95, 0), 2.1, 'silver', 'tin', seg=9)
            for R in (40, 68):
                rod(m, at(a, R - 1.5, 0), at(a, R + 1.5, 0), 2.9, 'steel', 'metal', seg=9)
            # A round pod with a blue roof and lit windows
            with Placed(m, at(a, 100, 5), (0, 1, 0), -a):
                m.lathe([(8, -4), (9, -1.5), (9, 3.4), (8.3, 4.6), (0, 4.6)], (0, 0, 0), 'white', 'tin', seg=16, sharp=45)
                m.lathe([(9.8, 4.2), (9.9, 5.1), (7.6, 8), (4, 10), (0, 10.8)], (0, 0, 0), 'blue' if i % 2 else 'purple', 'tin', seg=16, sharp=50)
                for k in range(m.d(6, 4)):
                    b = math.tau * k / m.d(6, 4)
                    m.sphere(1.35, (9.0 * math.cos(b), 1.2, 9.0 * math.sin(b)), 'butter', 'glow', seg=6)
                m.cyl(0.25, 0.3, 3.4, (0, 12.2, 0), 'silver', 'metal', seg=6, bevel=0)
                m.sphere(0.75, (0, 14.2, 0), ('pink', 'teal')[i % 2], 'glow', seg=7)
        m.lathe([(14, -7), (21, -5.5), (22.5, -1), (22.5, 4), (20, 6.5), (0, 7.5)], (0, W, 0), 'silver', 'tin', seg=36, sharp=45)
        m.torus(22.4, 1.2, (0, W + 2.6, 0), 'blue', 'tin', seg=36, rseg=7, rot=FLAT)
        for i in range(m.d(20, 10)):
            a = math.tau * i / m.d(20, 10)
            m.sphere(0.8, at(a, 18.6, 6.9), 'steel', 'metal', seg=6)
    with m.node('body', (0, 0, 0)):
        # White and purple stripes up the spire, with a riveted band at every join
        ys = [-38, -28, -19, -11, -4.6, 4.6]
        rad = lambda y: 12 - 3 * (y + 38) / 44  # noqa: E731
        for i in range(5):
            a, b = ys[i], ys[i + 1]
            m.lathe([(rad(a), a), (rad(b), b), (0, b)], (0, 0, 0), 'purple' if i % 2 else 'white', 'tin', seg=32, sharp=40, ends=(False, True))
        for y in ys[1:]:
            m.torus(rad(y) + 0.05, 0.55, (0, y, 0), 'yellow' if y > 4 else 'silver', 'tin', seg=28, rseg=6, rot=FLAT)
        for y in (-28, -11, 4.6):
            rivets(m, 14, rad(y) + 0.6, (0, y, 0), 0.28, 'steel', 'y')
        m.lathe([(9.2, 4.8), (8.6, 7), (6.6, 10), (4, 12.8), (1.6, 14.8), (0, 15.2)], (0, 0, 0), 'blue', 'tin', seg=32, sharp=60)
        for i in range(10):
            a = math.tau * (i + 0.5) / 10
            if math.sin(a) < 0.75:
                m.sphere(0.85, (9.25 * math.cos(a), 1.2, 9.25 * math.sin(a)), 'butter', 'glow', seg=7)
        # The docking mouth: a big rounded arch with teal and yellow chevrons
        m.box(13.6, 9.6, 3.4, (0, 0, 8.4), 'navy', 'tin', bevel=1.4, grid=99)
        m.box(10.2, 6.6, 0.5, (0, 0, 10.05), 'space', 'matte', bevel=0.2, grid=99)
        m.box(9.0, 5.4, 0.4, (0, 0, 10.12), 'night', 'matte', bevel=0.15, grid=99)
        for s in (-1, 1):
            for k in range(4):
                y = -3 + k * 2
                for u in (-1, 1):
                    m.box(1.0, 0.5, 0.4, (5.95 * s + 0.32 * u * s, y, 10.15), 'yellow', 'tin', bevel=0.12, grid=99, rot=(0, 0, 0.75 * u))
    with m.node('dock_lights', (0, 0, 10)):
        # The guide lights round the mouth: orange, and green when you are lined up
        for w, h, x, y in ((11, 0.55, 0, 3.75), (11, 0.55, 0, -3.75), (0.55, 7.4, 5.2, 0), (0.55, 7.4, -5.2, 0)):
            m.box(w, h, 0.7, (x, y, 10.2), 'white', 'accent', bevel=0.2, grid=99)
    with m.node('halo', (0, 9, 0)):
        m.torus(14, 0.75, (0, 9, 0), 'teal', 'tin', seg=44, rseg=7, rot=FLAT)
        for i in range(12):
            a = math.tau * i / 12
            m.sphere(0.75, (14 * math.cos(a), 9.55, 14 * math.sin(a)), 'butter', 'glow', seg=7)
        for i in range(3):
            a = math.tau * i / 3 + 0.4
            rod(m, (5.5 * math.cos(a), 9, 5.5 * math.sin(a)), (14 * math.cos(a), 9, 14 * math.sin(a)), 0.3, 'silver', 'metal', seg=6)
    with m.node('beacon', (0, 16.5, 0)):
        m.cyl(0.3, 0.5, 1.4, (0, 15.6, 0), 'silver', 'metal', seg=8, bevel=0)
        m.sphere(1.0, (0, 16.7, 0), 'red', 'glow', seg=12)
    m.marker('dock', (0, 0, 13.5))


def giant(m):
    """The far ringed planet, a hundredth of its size in the game."""
    with m.node('body', (0, 0, 0)):
        ball = m.sphere(1.7, (0, 0, 0), 'lilac', 'matte', seg=52)
        bands = ('lilac', 'peach', 'pink', 'peach', 'lilac', 'cream', 'peach', 'lilac', 'pink')

        def band(x, y, z):
            t = max(0, min(7.999, (y / 1.7 + 1) * 4 + 0.12 * math.sin(4 * math.atan2(z, x))))
            i = int(t)
            return bands[i], bands[i + 1], swell(t - i, 0.55, 0.95)
        paint(ball, band)
    with m.node('ring', (0, 0, 0)):
        for a, b, c in ((2.15, 2.5, 'butter'), (2.54, 2.92, 'lilac'), (2.96, 3.25, 'teal')):
            m.lathe([(a, -0.015), (b, -0.015), (b, 0.015), (a, 0.015), (a, -0.015)], (0, 0, 0), c, 'matte', seg=64, sharp=30, ends=(False, False))


if __name__ == '__main__':
    tb.run_many({'planet_jellybean': jellybean, 'planet_hootle': hootle, 'planet_fizz': fizz, 'station_central': station, 'giant_ringed': giant,
                 **{f'rock_{i}': (lambda m, i=i: rock(m, i)) for i in range(1, 6)}},
                budget={'planet_jellybean': 16000, 'planet_hootle': 16000, 'planet_fizz': 14000, 'station_central': 20000, 'giant_ringed': 4500, **{f'rock_{i}': 700 for i in range(1, 6)}})

"""Q-15 Little stage sets for Ezra's Maths Quest: the story cards (a day, a seed, an egg, a house), the three skies,
and teddy with his box.

    npm run sprites -- homework --only quest_scenes

A stage is a rounded back wall and a floor. `quest_scenes` has the cards, 3.7 wide in a frame of 4 x 3.25 (a card
is drawn 160 x 130), and the skies; `quest_teddy` has teddy in the six places, 7 x 5 (drawn 280 x 200)."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402
from _machines import soft  # noqa: E402

BACK = -0.75


def wall(m, col, w=3.76, h=2.72, r=0.3, z=BACK, foot=-0.12):
    """Paint, in rings, so that a shadow on it stays where it falls."""
    h, mid = h - foot, (h + foot) / 2
    edge = [(sx * (w / 2 - r) + r * math.cos(a0 + math.pi / 2 * k / 8), mid + sy * (h / 2 - r) + r * math.sin(a0 + math.pi / 2 * k / 8))
            for sx, sy, a0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 1.5 * math.pi)) for k in range(9)]
    n, rings, cy = len(edge), 10, mid
    verts, faces = [(0, cy, z)], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for k in range(1, rings + 1):
        verts += [(x * k / rings, cy + (y - cy) * k / rings, z) for x, y in edge]
    for k in range(rings - 1):
        for i in range(n):
            j, a, b = (i + 1) % n, 1 + k * n, 1 + (k + 1) * n
            faces.append((a + i, b + i, b + j, a + j))
    m.strip(verts, faces, col, 'matte')


def floor(m, col, w=3.76, d=1.5, mat='matte'):
    soft(m, w, 0.2, d, (0, -0.1, BACK + d / 2), col, r=0.09, mat=mat)


def ball(m, r, x, y, z, col, k=(1, 1, 1), mat='toy', rot=None, seg=26):
    m.sphere(r, (x, y, z), col, mat, seg=seg, scale=k, rot=rot)


def sun(m, x, y, r=0.32, rays=False, z=BACK + 0.12):
    m.sphere(r, (x, y, z), 'yellow', 'toy', seg=36, scale=(1, 1, 0.35))
    if rays:
        for k in range(8):
            a = math.tau * k / 8
            tube(m, [(x + (r + 0.13) * math.cos(a), y + (r + 0.13) * math.sin(a), z), (x + (r + 0.3) * math.cos(a), y + (r + 0.3) * math.sin(a), z)], 0.05, 'orange', 'toy', seg=12)


def moon(m, x, y, r=0.34, z=BACK + 0.12):
    out = [(r * math.cos(a), r * math.sin(a)) for a in [math.radians(60 + 240 * k / 26) for k in range(27)]]
    end, start = out[-1], out[0]
    inner = curve((end[0], end[1], 0), (-r * 0.62, 0.0, 0), (start[0], start[1], 0), 16)[1:-1]
    m.prism([*out, *[(p.x, p.y) for p in inner]], 0.1, (x, y, z), 'butter', 'toy', bevel=0.03, rot=(0, 0, 0.35))


def stars(m, at, z=BACK + 0.06):
    for x, y in at:
        m.star(0.1, 0.05, (x, y, z), 'butter', 'butter', 'matte')


def cloud(m, x, y, k=1.0, z=BACK + 0.14):
    for dx, dy, r in ((-0.24, 0, 0.15), (0, 0.07, 0.2), (0.25, 0, 0.16)):
        ball(m, r * k, x + dx * k, y + dy * k, z, 'white', (1.15, 0.85, 0.5), 'matte')


NIGHT = ((-1.45, 2.3), (-0.75, 2.45), (-1.1, 1.85), (0.35, 2.35), (0.7, 1.75))


# ---------------------------------------------------------------- the day

def in_bed(m, awake):
    if awake:
        wall(m, 'butter'); floor(m, 'oak')
        m.box(1.0, 0.95, 0.06, (1.05, 1.85, BACK + 0.04), 'sky', 'matte', bevel=0.02)
        m.sphere(0.3, (1.05, 1.6, BACK + 0.07), 'yellow', 'toy', seg=30, scale=(1, 1, 0.2))
        for w, h, x, y in ((1.16, 0.09, 1.05, 2.33), (1.16, 0.11, 1.05, 1.37), (0.09, 1.0, 0.52, 1.85), (0.09, 1.0, 1.58, 1.85), (0.06, 0.95, 1.05, 1.85)):
            m.box(w, h, 0.1, (x, y, BACK + 0.09), 'white', 'toy', bevel=0.025)
    else:
        wall(m, 'night'); floor(m, 'plum')
        moon(m, 1.15, 2.1); stars(m, NIGHT)
    cover = 'blue' if awake else 'purple'
    m.box(0.16, 1.15, 0.95, (-1.55, 0.57, -0.1), 'wood', 'toy', bevel=0.06)
    m.box(0.16, 0.72, 0.95, (1.55, 0.36, -0.1), 'wood', 'toy', bevel=0.06)
    m.box(3.0, 0.3, 0.86, (0, 0.34, -0.1), 'cream', 'fabric', bevel=0.1)
    if awake:
        # Sitting up with a big stretch
        ball(m, 0.27, -0.85, 0.7, -0.1, 'teal', (1, 1.25, 0.85), 'fabric')
        for s, x in ((-1, -1.27), (1, -0.43)):
            tube(m, curve((-0.85 + 0.2 * s, 0.82, 0), (x, 0.95, 0.05), (x + 0.05 * s, 1.42, 0.05)), 0.09, 'teal', 'fabric')
            ball(m, 0.1, x + 0.05 * s, 1.5, 0.05, 'peach', mat='matte')
        child_head(m, -0.85, 1.3, 0, 'peach', 'wood')
    else:
        m.box(0.8, 0.22, 0.7, (-1.05, 0.56, -0.1), 'white', 'fabric', bevel=0.1, rot=(0, 0, 0.1))
        child_head(m, -0.92, 0.86, 0.08, 'peach', 'wood', shut=True)
    m.box(2.0 if awake else 2.1, 0.34, 1.0, (0.52, 0.53, -0.08), cover, 'fabric', bevel=0.14)
    m.box(0.3, 0.37, 1.03, (-0.4, 0.54, -0.08), 'cream', 'fabric', bevel=0.13)


def child_head(m, x, y, z, skin, hair, shut=False, r=0.32):
    m.sphere(r, (x, y, z), skin, 'matte', seg=36)
    m.sphere(r * 1.07, (x, y + r * 0.13, z - r * 0.2), hair, 'fabric', seg=36, scale=(1.03, 0.98, 0.95))
    for dx in (-0.5, 0.05, 0.55):
        m.sphere(r * 0.42, (x + dx * r, y + r * 0.72, z + r * 0.42), hair, 'fabric', seg=18, scale=(1, 0.75, 0.8))
    for s in (-1, 1):
        if shut:
            tube(m, [(x + 0.12 * s + 0.055 * math.cos(a), y - 0.01 - 0.03 * math.sin(a), z + r * 0.93) for a in [math.pi * k / 8 for k in range(9)]], 0.013, 'ink', 'matte', seg=8)
        else:
            m.sphere(0.045, (x + 0.12 * s, y + 0.01, z + r * 0.92), 'ink', 'shiny', seg=16, scale=(1, 1.15, 0.5))
    tube(m, curve((x - 0.08, y - 0.12, z + r * 0.92), (x, y - 0.2, z + r * 0.95), (x + 0.08, y - 0.12, z + r * 0.92)), 0.014, 'ink', 'matte', seg=8)


def walker(m, x, z=0.1):
    """On foot, with a school bag."""
    for s in (-1, 1):
        tube(m, [(x + 0.1 * s, 0.45, z), (x + 0.12 * s, 0.1, z + 0.16 * s)], 0.085, 'navy', 'fabric')
        ball(m, 0.1, x + 0.13 * s, 0.07, z + 0.16 * s + 0.05, 'ink', (1, 0.65, 1.4))
    ball(m, 0.27, x, 0.66, z, 'red', (0.95, 1.2, 0.8), 'fabric')
    m.box(0.42, 0.5, 0.24, (x - 0.12, 0.72, z - 0.27), 'blue', 'fabric', bevel=0.1)
    for s in (-1, 1):
        tube(m, curve((x + 0.2 * s, 0.82, z), (x + 0.38 * s, 0.66, z + 0.05), (x + 0.36 * s, 0.48, z + 0.12)), 0.075, 'red', 'fabric')
        ball(m, 0.08, x + 0.36 * s, 0.44, z + 0.13, 'wood', mat='matte')
        tube(m, [(x + 0.13 * s, 0.93, z + 0.12), (x + 0.15 * s, 0.6, z + 0.2)], 0.03, 'blue', 'fabric', seg=10)
    child_head(m, x, 1.2, z + 0.03, 'wood', 'ink', r=0.31)


def house(m, x, w, h, d, col, roof, door, z=-0.2, gable=0.62, seen=()):
    m.box(w, h, d, (x, h / 2, z), col, 'toy', bevel=0.04)
    m.prism([(-w / 2 - 0.13, 0), (w / 2 + 0.13, 0), (0, gable)], d + 0.16, (x, h - 0.02, z), roof, 'toy', bevel=0.05)
    m.box(0.36, 0.6, 0.06, (x, 0.3, z + d / 2 + 0.02), door, 'toy', bevel=0.025)
    ball(m, 0.035, x + 0.11, 0.3, z + d / 2 + 0.07, 'yellow', mat='shiny')
    for wx, wy in seen:
        m.box(0.36, 0.36, 0.05, (x + wx, wy, z + d / 2 + 0.01), 'white', 'toy', bevel=0.02)
        m.box(0.27, 0.27, 0.05, (x + wx, wy, z + d / 2 + 0.03), 'glass', 'matte', bevel=0.01)


def breakfast(m):
    wall(m, 'butter'); floor(m, 'oak', mat='plank')
    sun(m, -1.2, 2.05, 0.24, True)
    m.lathe([(0, 0.02), (0.4, 0.02), (0.44, 0.1), (0.78, 0.62), (0.7, 0.64), (0.36, 0.16), (0, 0.14)], (-0.4, 0, 0.1), 'blue', 'toy', seg=48, sharp=50)
    m.cyl(0.66, 0.6, 0.1, (-0.4, 0.53, 0.1), 'cream', 'matte', seg=44, bevel=0.03)
    for k in range(9):
        a = 2.4 * k
        q = 0.16 * math.sqrt(k)
        m.torus(0.085, 0.04, (-0.4 + q * math.cos(a), 0.61, 0.1 + q * math.sin(a)), 'orange', 'toy', seg=18, rseg=10, rot=(math.pi / 2 + 0.3 * math.sin(k), 0.3 * math.cos(k), 0))
    tube(m, [(-0.1, 0.6, 0.15), (0.52, 1.35, 0.1)], 0.045, 'steel', 'shiny')
    ball(m, 0.1, 0.56, 1.4, 0.1, 'steel', (0.8, 1.3, 0.5), 'shiny', (0, 0, -0.7))
    m.cyl(0.29, 0.24, 0.85, (1.1, 0.43, 0.0), 'white', 'toy', seg=40, bevel=0.05)
    m.cyl(0.235, 0.235, 0.03, (1.1, 0.86, 0.0), 'orange', 'matte', seg=36)


def school(m):
    wall(m, 'sky'); floor(m, 'grass')
    cloud(m, -1.2, 2.25)
    house(m, 0.72, 1.7, 1.25, 0.7, 'brick', 'red', 'blue', seen=((-0.55, 0.75), (0.55, 0.75)))
    m.cyl(0.15, 0.15, 0.05, (0.72, 1.45, 0.24), 'cream', 'matte', seg=28, rot=FLAT, bevel=0.015)
    tube(m, [(0.72, 1.45, 0.28), (0.72, 1.54, 0.28)], 0.014, 'ink', 'matte', seg=8); tube(m, [(0.72, 1.45, 0.28), (0.78, 1.43, 0.28)], 0.014, 'ink', 'matte', seg=8)
    walker(m, -1.15)


def home(m):
    wall(m, 'peach'); floor(m, 'grass')
    sun(m, -1.35, 1.05, 0.3)
    house(m, 0.85, 1.25, 1.1, 0.7, 'butter', 'green', 'red', gable=0.8, seen=((-0.4, 0.72), (0.4, 0.72)))
    walker(m, -0.6)


def night(m):
    wall(m, 'night'); floor(m, 'leaf')
    moon(m, 1.2, 2.05); stars(m, NIGHT)
    house(m, -0.2, 1.05, 0.9, 0.7, 'navy', 'plum', 'wood', gable=0.55)
    for s in (-1, 1):
        m.box(0.2, 0.24, 0.06, (-0.2 + 0.36 * s, 0.58, 0.17), 'yellow', 'glow', bevel=0.02)


# ---------------------------------------------------------------- a seed

def soil(m, col='sky'):
    wall(m, col)
    soft(m, 3.76, 0.72, 1.35, (0, 0.14, BACK + 0.67), 'wood', r=0.2, mat='fabric')


TOP = 0.5


def seed(m):
    soil(m)
    m.sphere(0.3, (-0.2, TOP - 0.05, 0.18), 'ink', 'matte', seg=30, scale=(1.25, 0.3, 0.8))
    ball(m, 0.17, -0.2, TOP + 0.08, 0.22, 'butter', (1, 0.75, 0.8))
    # A watering can, tipped
    a = 0.35
    m.cyl(0.34, 0.38, 0.6, (1.12, 1.75, 0), 'blue', 'toy', seg=40, rot=(0, 0, a), bevel=0.06)
    m.torus(0.24, 0.05, (1.42, 1.98, 0), 'blue', 'toy', seg=36, rseg=12)
    tube(m, [(0.85, 1.6, 0), (0.25, 1.75, 0)], 0.08, 'blue', 'toy'); m.cyl(0.17, 0.09, 0.16, (0.2, 1.75, 0), 'blue', 'toy', seg=26, rot=(0, 0, math.pi / 2 + 0.1), bevel=0.03)
    for x, y in ((0.02, 1.5), (-0.13, 1.2), (0.1, 1.12), (-0.28, 1.5), (-0.33, 1.05), (-0.05, 0.86)):
        ball(m, 0.05, x, y, 0.1, 'blue', (0.8, 1.6, 0.8), 'shiny')


def leaf(m, x, y, s, col='green', k=1.0):
    ball(m, 0.3 * k, x + 0.27 * s * k, y + 0.1 * k, 0.05, col, (1.15, 0.5, 0.3), rot=(0, 0, 0.45 * s))


def shoot(m):
    soil(m); sun(m, 1.2, 2.05, 0.26, True)
    tube(m, [(0, TOP - 0.05, 0), (0, 1.1, 0)], 0.075, 'leaf')
    leaf(m, 0, 1.05, -1); leaf(m, 0, 1.12, 1)


def bloom(m):
    soil(m); sun(m, 1.2, 2.05, 0.26, True)
    tube(m, [(-0.1, TOP - 0.05, 0), (-0.1, 1.7, 0)], 0.075, 'leaf')
    leaf(m, -0.1, 0.85, -1); leaf(m, -0.1, 1.0, 1)
    for k in range(6):
        a = math.tau * k / 6 + 0.26
        ball(m, 0.25, -0.1 + 0.33 * math.cos(a), 1.82 + 0.33 * math.sin(a), 0.05, 'pink', (1, 1, 0.4))
    ball(m, 0.21, -0.1, 1.82, 0.14, 'yellow', (1, 1, 0.6))


# ---------------------------------------------------------------- an egg

def nest(m, front=True):
    for k in range(3):
        m.torus(0.66 - 0.05 * k, 0.12, (0, 0.12 + 0.13 * (2 - k) * 0 + 0.13 * k, 0), ('wood', 'oak', 'wood')[k], 'fabric', seg=44, rseg=12, rot=FLAT)
    for k in range(9):
        a = math.tau * k / 9
        tube(m, [(0.7 * math.cos(a), 0.2, 0.7 * math.sin(a)), (0.86 * math.cos(a + 0.4), 0.42, 0.62 * math.sin(a + 0.4))], 0.03, 'butter', 'matte', seg=8)


def egg(kind):
    def build(m):
        wall(m, 'mint'); floor(m, 'grass'); nest(m)
        if kind != 'chick':
            m.sphere(0.54, (0, 0.98, 0), 'cream', 'toy', seg=48, scale=(1, 1.3, 1))
        if kind == 'crack':
            pts = [(-0.5, 1.12), (-0.33, 1.3), (-0.17, 1.08), (0.0, 1.32), (0.16, 1.07), (0.32, 1.28), (0.48, 1.12)]
            fine = [(a + (c - a) * k / 4, b + (d - b) * k / 4) for (a, b), (c, d) in zip(pts, pts[1:]) for k in range(4)]
            tube(m, [(x, y, math.sqrt(max(0.0, 1 - (x / 0.54) ** 2 - ((y - 0.98) / 0.702) ** 2)) * 0.54 + 0.005) for x, y in fine], 0.032, 'ink', 'matte', seg=8)
        if kind == 'chick':
            ball(m, 0.48, 0, 1.1, 0.0, 'yellow', mat='matte', seg=44)
            for x, a in ((-0.05, 0.4), (0.05, -0.3)):
                ball(m, 0.06, x, 1.62, 0, 'yellow', (0.7, 1.7, 0.7), 'matte', (0, 0, a))
            
            for s in (-1, 1):
                ball(m, 0.07, 0.17 * s, 1.2, 0.43, 'ink', (1, 1.15, 0.5), 'shiny'); ball(m, 0.025, 0.17 * s + 0.02, 1.23, 0.465, 'white', mat='shiny')
            m.cone(0.11, 0.2, (0, 1.06, 0.53), 'orange', 'toy', seg=24, rot=(math.pi / 2, 0, 0))
            m.lathe([(0, 0.3), (0.36, 0.38), (0.54, 0.66), (0.57, 0.8), (0.5, 0.8), (0.32, 0.5), (0, 0.42)], (0, 0, 0), 'cream', 'toy', seg=48, sharp=50)
            for k in range(12):
                a = math.tau * k / 12
                m.prism([(-0.14, -0.05), (0.14, -0.05), (0, 0.17)], 0.05, (0.545 * math.sin(a), 0.8, 0.545 * math.cos(a)), 'cream', 'toy', bevel=0.02, rot=(0, a, 0))
    return build


# ---------------------------------------------------------------- a house of bricks

def brick(m, x, y, col, w=1.0, z=0.05):
    """A toy brick with round studs, 1 x 0.5."""
    m.box(w - 0.02, 0.5, 0.62, (x, y + 0.25, z), col, 'toy', bevel=0.045)
    for dx in (-0.25, 0.25):
        for dz in (-0.15, 0.15):
            m.cyl(0.12, 0.12, 0.1, (x + dx, y + 0.54, z + dz), col, 'toy', seg=24, bevel=0.025)


def bricks(kind):
    def build(m):
        wall(m, 'glass'); floor(m, 'grass')
        if kind == 'one':
            brick(m, 0, 0, 'red')
            return
        if kind == 'wall':
            for x, y, c in ((-1, 0, 'red'), (0, 0, 'yellow'), (1, 0, 'blue'), (-0.5, 0.5, 'green'), (0.5, 0.5, 'red')):
                brick(m, x, y, c)
            return
        for x, y, c in ((-1, 0, 'red'), (1, 0, 'blue'), (-1, 0.5, 'green'), (0, 0.5, 'yellow'), (1, 0.5, 'red'), (-1, 1.0, 'blue'), (0, 1.0, 'red'), (1, 1.0, 'green')):
            brick(m, x, y, c)
        m.box(0.95, 0.52, 0.5, (0, 0.26, 0), 'butter', 'toy', bevel=0.03)
        m.box(0.62, 0.86, 0.1, (0, 0.43, 0.37), 'wood', 'toy', bevel=0.04)
        ball(m, 0.05, 0.18, 0.42, 0.45, 'yellow', mat='shiny')
        m.prism([(-1.72, 0), (1.72, 0), (0, 0.98)], 0.85, (0, 1.5, 0.05), 'orange', 'toy', bevel=0.07)
    return build


# ---------------------------------------------------------------- the sky

def sky(part):
    def build(m):
        wall(m, {'morning': 'peach', 'afternoon': 'sky', 'night': 'night'}[part])
        soft(m, 3.76, 0.52, 1.35, (0, 0.04, BACK + 0.67), 'leaf' if part == 'night' else 'grass', r=0.2, mat='matte')
        for x, r in ((-1.0, 0.75), (0.25, 0.6), (1.0, 0.62)):
            m.sphere(r, (x, 0.2, BACK + 0.45), 'leaf', 'matte', seg=36, scale=(1.1, 0.5, 0.6))
        if part == 'morning':
            sun(m, -1.0, 0.98, 0.42, True, BACK + 0.06)
        elif part == 'afternoon':
            sun(m, 0.55, 1.85, 0.4, True); cloud(m, -1.0, 1.75, 1.2)
        else:
            moon(m, 0.75, 2.0, 0.45); stars(m, ((-1.4, 2.2), (-0.7, 2.4), (-0.95, 1.6), (1.45, 1.35), (-0.15, 1.8)))
    return build


# ---------------------------------------------------------------- teddy

def teddy(m, x, y, z, k=1.0):
    """Sitting, facing us."""
    def b(r, dx, dy, dz, c, s=(1, 1, 1), mat='fabric'):
        m.sphere(r * k, (x + dx * k, y + dy * k, z + dz * k), c, mat, seg=32, scale=s)
    b(0.52, 0, 0.55, 0, 'oak', (1, 1.05, 0.9)); b(0.36, 0, 0.52, 0.22, 'sand', (1, 1.05, 0.8))
    for s in (-1, 1):
        b(0.2, 0.5 * s, 0.7, 0.14, 'oak', (0.8, 1.35, 0.9)); b(0.22, 0.34 * s, 0.18, 0.36, 'oak', (0.95, 0.9, 1.25)); b(0.13, 0.35 * s, 0.19, 0.57, 'sand', (1, 1, 0.5))
        b(0.2, 0.37 * s, 1.72, -0.02, 'oak', (1, 1, 0.6)); b(0.12, 0.37 * s, 1.72, 0.08, 'wood', (1, 1, 0.5))
        b(0.065, 0.17 * s, 1.43, 0.435, 'ink', (1, 1.1, 0.6), 'shiny')
    b(0.48, 0, 1.36, 0, 'oak', (1.05, 0.95, 0.95)); b(0.21, 0, 1.24, 0.38, 'sand', (1.15, 0.85, 0.75)); b(0.07, 0, 1.31, 0.54, 'ink', (1.2, 0.85, 0.7), 'shiny')
    tube(m, curve((x - 0.09 * k, y + 1.2 * k, z + 0.52 * k), (x, y + 1.1 * k, z + 0.56 * k), (x + 0.09 * k, y + 1.2 * k, z + 0.52 * k)), 0.016 * k, 'ink', 'matte', seg=8)


W, H, D = 2.5, 1.5, 1.4


def box(m, open_=False):
    t = 0.12
    if open_:
        for w, d, x, z in ((W, t, 0, D / 2 - t / 2), (W, t, 0, -D / 2 + t / 2), (t, D - 2 * t, W / 2 - t / 2, 0), (t, D - 2 * t, -W / 2 + t / 2, 0)):
            m.box(w, H, d, (x, H / 2, z), 'green', 'toy', bevel=0.03, grid=0.3)
        m.box(W - 0.1, 0.1, D - 0.1, (0, 0.06, 0), 'leaf', 'matte', bevel=0.01)
    else:
        m.box(W, H - 0.1, D, (0, H / 2 - 0.05, 0), 'green', 'toy', bevel=0.07)
        m.box(W + 0.14, 0.3, D + 0.14, (0, H - 0.14, 0), 'leaf', 'toy', bevel=0.07)
    m.star(0.34, 0.1, (0, 0.62, D / 2 + 0.03), 'yellow', 'orange', 'toy')


def place(where):
    def build(m):
        soft(m, 6.6, 3.4, 0.16, (0, -0.09, 0.2), 'mint', r=1.2, rot=(-math.pi / 2, 0, 0))
        if where == 'on':
            box(m); teddy(m, 0, H, 0.05)
        elif where == 'under':      # the box stands on legs, like a table
            for sx in (-1, 1):
                for sz in (-1, 1):
                    m.cyl(0.11, 0.11, 2.2, (1.25 * sx, 1.1, -0.1 + 0.55 * sz), 'wood', 'toy', seg=24, bevel=0.03)
            m.box(3.0, 0.95, 1.5, (0, 2.6, -0.1), 'green', 'toy', bevel=0.08)
            m.box(3.14, 0.2, 1.64, (0, 3.05, -0.1), 'leaf', 'toy', bevel=0.07)
            m.star(0.28, 0.1, (0, 2.6, 0.68), 'yellow', 'orange', 'toy')
            teddy(m, 0, 0, 0.0)
        elif where == 'next to':
            m.node('moved', (0, 0, 0))
            box(m); teddy(m, 2.1, 0, 0.1)
        elif where == 'in':
            box(m, True); teddy(m, 0, 0.62, 0)
        elif where == 'behind':
            box(m); teddy(m, 0.35, 0, -1.45, 1.32)
        else:
            box(m); teddy(m, 0, 0, 1.35)
    return build


CARDS = {'wake': lambda m: in_bed(m, True), 'bed': lambda m: in_bed(m, False), 'breakfast': breakfast, 'school': school, 'home': home, 'stars': night,
         'seed': seed, 'shoot': shoot, 'bloom': bloom, 'egg': egg('whole'), 'crack': egg('crack'), 'chick': egg('chick'),
         'brick': bricks('one'), 'wall': bricks('wall'), 'house': bricks('house')}
SKIES = {f'sky_{p}': sky(p) for p in ('morning', 'afternoon', 'night')}
PLACES = {w.replace(' ', '_'): place(w) for w in ('on', 'under', 'next to', 'in', 'behind', 'in front of')}

if __name__ == '__main__':
    only = os.environ.get('ONLY')
    for group, builds, frame in (('quest_scenes', CARDS | SKIES, dict(frame_px=320, tiles_w=4, tiles_h=3.25, origin=(0.5, 0.135), outline=False)),
                                 ('quest_teddy', PLACES, dict(frame_px=420, tiles_w=7, tiles_h=5, origin=(0.5, 0.2)))):
        if only and not any(n in builds for n in only.split(',')):
            continue
        sr.group(group)
        for n, build in builds.items():
            if only and n not in only.split(','):
                continue
            m = sr.model('c', build)
            sr.setup_sprite_scene(angle='front_high', **frame)
            sr.render_still(m, n)
        sr.finish()

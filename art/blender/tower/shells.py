"""The four rooms and Cellar Camp: dolls'-house boxes with the front cut low.

One file per floor. Each wall comes twice, whole and with a doorway, and the game keeps the one the room needs:
floor, back / back_door, left / left_door, right / right_door, front / front_door. The sizes are ROOM in
src/games/tower/room.ts. Tiles and bricks are real little raised shapes, so there are no pictures to load and
one room is one or two things to draw."""
import math
import os
import random
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _tower import FLAT, soften, tube  # noqa: E402

HW, HD, WALL, DOOR = 9.6, 6.2, 3.2, 1.5
SIDE, LOW, LINTEL = 1.6, 0.45, 2.4
T = 0.6             # how thick the walls are


class Skin:
    """Gathers lots of little raised tiles of a few colours, then makes one part per colour."""

    def __init__(self, m, place, mat='matte'):
        self.m, self.place, self.mat, self.by = m, place, mat, {}

    def tile(self, u0, v0, u1, v1, col, up=0.05, soft=0.05):
        if u1 - u0 < 2.2 * soft or v1 - v0 < 2.2 * soft:
            return
        V, F = self.by.setdefault(col, ([], []))
        b = len(V)
        V += [self.place(u, v, 0) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
        V += [self.place(u, v, up) for u, v in ((u0 + soft, v0 + soft), (u1 - soft, v0 + soft), (u1 - soft, v1 - soft), (u0 + soft, v1 - soft))]
        F += [[b + 4, b + 5, b + 6, b + 7]] + [[b + k, b + (k + 1) % 4, b + 4 + (k + 1) % 4, b + 4 + k] for k in range(4)]

    def shape(self, pts, col, up=0.02):
        V, F = self.by.setdefault(col, ([], []))
        b = len(V)
        V += [self.place(u, v, up) for u, v in pts]
        F.append([b + k for k in range(len(pts))])

    def done(self):
        for col, (V, F) in self.by.items():
            self.m.strip(V, F, col, self.mat, smooth_angle=20)


# ---------------------------------------------------------------- what each floor's walls and floor look like

def bricks(s, a, b, h, rng, y0=0.0):
    rows = max(1, round((h - y0) / 0.4))
    rh = (h - y0) / rows
    cols = ('brick', soften('brick', 'peach', 0.22), soften('brick', 'brick_dark', 0.4), 'brick')
    for r in range(rows):
        u = -12.0 + (r % 2) * 0.48
        k = 0
        while u < b:
            c = cols[(r * 3 + k * 5 + rng.randrange(2)) % 4]
            s.tile(max(a, u) + 0.03, y0 + r * rh + 0.03, min(b, u + 0.96) - 0.03, y0 + (r + 1) * rh - 0.03, c, 0.06, 0.05)
            u += 0.96
            k += 1


def paper(s, a, b, h, rng, y0=0.0):
    """Striped wallpaper with little stars, over oak panels."""
    rail = min(0.95, h * 0.55)
    if h > 0.6:
        w = 0.6
        u = math.floor(a / w) * w
        k = round(u / w)
        while u < b:
            s.shape([(max(a, u), max(y0, rail)), (min(b, u + w), max(y0, rail)), (min(b, u + w), h), (max(a, u), h)], 'blue' if k % 2 else soften('blue', 'sky', 0.55), 0.01)
            for r in range(3):
                x, y = u + w / 2, rail + 0.45 + r * 0.74 + (k % 2) * 0.36
                if a < x - 0.12 and x + 0.12 < b and y0 + 0.12 < y < h - 0.15 and y > rail + 0.15:
                    s.shape([((0.105 if j % 2 else 0.045) * math.sin(math.tau * (j + 1) / 10) + x, y + (0.105 if j % 2 else 0.045) * math.cos(math.tau * (j + 1) / 10)) for j in range(10)][::-1], 'butter', 0.02)
            u += w
            k += 1
    else:
        rail = h
    if y0 < rail:
        n = max(1, round((b - a) / 1.2))
        for k in range(n):
            s.tile(a + (b - a) * k / n + 0.05, y0 + 0.14, a + (b - a) * (k + 1) / n - 0.05, rail - 0.12, 'oak', 0.06, 0.08)
        s.tile(a, y0, b, y0 + 0.13, 'navy', 0.1, 0.03)
        if h > 0.6:
            s.tile(a, rail - 0.1, b, rail + 0.04, 'navy', 0.12, 0.03)


def panes(s, a, b, h, rng, y0=0.0):
    """Glass in white frames, with leaves growing behind."""
    n = max(1, round((b - a) / 1.2))
    rows = max(1, round((h - y0) / 1.05))
    rh = (h - y0) / rows
    for r in range(rows):
        for k in range(n):
            u0, u1 = a + (b - a) * k / n + 0.07, a + (b - a) * (k + 1) / n - 0.07
            v0, v1 = y0 + r * rh + 0.07, y0 + (r + 1) * rh - 0.07
            if v1 - v0 < 0.2:
                s.tile(u0, v0, u1, v1, 'mint', 0.03, 0.04)
                continue
            mid = (v0 + v1) / 2
            s.shape([(u0, v0), (u1, v0), (u1, mid), (u0, mid)], soften('mint', 'glass', 0.35), 0.01)
            s.shape([(u0, mid), (u1, mid), (u1, v1), (u0, v1)], soften('mint', 'glass', 0.75), 0.01)
            if r == 0 or rng.random() < 0.35:
                for j in range(3):
                    x = u0 + (u1 - u0) * (0.2 + 0.3 * j) + rng.uniform(-0.05, 0.05)
                    y, t, ln = v0 + 0.02, rng.uniform(-0.45, 0.45), rng.uniform(0.35, 0.62) * (v1 - v0)
                    hw = 0.11
                    pts = [(0, 0), (hw, 0.4 * ln), (hw * 0.75, 0.75 * ln), (0, ln), (-hw * 0.75, 0.75 * ln), (-hw, 0.4 * ln)]
                    s.shape([(min(u1, max(u0, x + p * math.cos(t) - q * math.sin(t))), y + abs(q * math.cos(t) + p * math.sin(t))) for p, q in pts], ('leaf', 'grass', 'green')[(j + k) % 3], 0.02)
            s.shape([(u0 + 0.12, v1 - 0.45), (u0 + 0.2, v1 - 0.45), (u0 + 0.34, v1 - 0.1), (u0 + 0.26, v1 - 0.1)], 'white', 0.03)


def boards(s, a, b, h, rng, y0=0.0):
    n = max(1, round((b - a) / 0.55))
    for k in range(n):
        c = soften('oak', 'orange', (0.12, 0.3, 0.2)[(k * 2 + rng.randrange(2)) % 3])
        s.tile(a + (b - a) * k / n + 0.015, y0, a + (b - a) * (k + 1) / n - 0.015, h, c, 0.05, 0.03)


def flags(s, rng):
    cols = ('sand', soften('sand', 'peach', 0.4), soften('sand', 'stone', 0.45), soften('sand', 'cream', 0.3))
    nx, nz = 16, 10
    w, d = 2 * HW / nx, 2 * HD / nz
    done = set()
    for j in range(nz):
        for i in range(nx):
            if (i, j) in done:
                continue
            a = 2 if i + 1 < nx and (i + 1, j) not in done and rng.random() < 0.25 else 1
            b = 2 if a == 1 and j + 1 < nz and (i, j + 1) not in done and rng.random() < 0.2 else 1
            done |= {(i + p, j + q) for p in range(a) for q in range(b)}
            s.tile(-HW + i * w + 0.035, -HD + j * d + 0.035, -HW + (i + a) * w - 0.035, -HD + (j + b) * d - 0.035, cols[rng.randrange(4)], 0.04, 0.06)


def planks(a, b, k0, k1):
    def fn(s, rng):
        n = 16
        d = 2 * HD / n
        for j in range(n):
            u = -HW - rng.uniform(0, 2.4)
            while u < HW:
                ln = rng.uniform(2.6, 4.2)
                s.tile(max(-HW, u) + 0.012, -HD + j * d + 0.012, min(HW, u + ln) - 0.012, -HD + (j + 1) * d - 0.012, soften(a, b, rng.choice((k0, (k0 + k1) / 2, k1))), 0.03, 0.02)
                u += ln
    return fn


def tiles(s, rng):
    nx, nz = 20, 13
    w, d = 2 * HW / nx, 2 * HD / nz
    for j in range(nz):
        for i in range(nx):
            c = soften('brick', 'peach', 0.3 if (i + j) % 2 else 0.06)
            s.tile(-HW + i * w + 0.03, -HD + j * d + 0.03, -HW + (i + 1) * w - 0.03, -HD + (j + 1) * d - 0.03, c, 0.035, 0.05)


LOOKS = {   # walls, floor, colour in the wall's gaps, in the floor's gaps, the trim
    'cellar': (bricks, flags, soften('sand', 'brick_dark', 0.45), 'stone', 'wood'),
    'library': (paper, planks('oak', 'cream', 0.0, 0.22), 'blue', soften('wood', 'ink', 0.15), 'navy'),
    'greenhouse': (panes, tiles, 'white', 'grass', 'white'),
    'loft': (boards, planks('wood', 'oak', 0.35, 0.7), soften('wood', 'oak', 0.4), soften('wood', 'ink', 0.3), 'wood'),
}


def shell(look):
    face, ground, gap, seam, trim = LOOKS[look]

    def build(m):
        rng = random.Random(7)

        def wall(place, turn, a, b, h, y0=0.0):
            """One stretch of wall from a to b along it, seen from inside the room."""
            x, y, z = place((a + b) / 2, (y0 + h) / 2, -T / 2 - 0.001)
            m.box(b - a, h - y0, T, (x, y, z), gap, 'matte', bevel=0, rot=(0, turn, 0), grid=2)
            if m.hi:
                s = Skin(m, place)
                face(s, a, b, h, rng, y0)
                s.done()
            x, y, z = place((a + b) / 2, h + 0.05, -T / 2 + 0.02)
            m.box(b - a + 0.08, 0.2, T + 0.16, (x, y, z), trim, 'matte', bevel=0.05, rot=(0, turn, 0), grid=4)

        def posts(place, turn, h, wide=0.3):
            for s_ in (1, -1):
                x, y, z = place(s_ * (DOOR + wide / 2 - 0.05), (h + 0.22) / 2, -T / 2 + 0.05)
                m.box(wide, h + 0.22, T + 0.26, (x, y, z), trim, 'matte', bevel=0.06, rot=(0, turn, 0), grid=4)

        with m.node('floor'):
            m.box(2 * HW + 1.9, 0.9, 2 * HD + 1.9, (0, -0.56, 0), 'white' if look == 'greenhouse' else 'wood', 'matte', bevel=0.2, grid=4)
            m.box(2 * HW, 0.1, 2 * HD, (0, -0.095, 0), seam, 'matte', bevel=0, grid=2)
            s = Skin(m, lambda u, v, up: (u, -0.045 + up, v))
            ground(s, rng)
            # The skin above is seen from the top, so its corners go round the other way
            s.by = {c: (V, [f[::-1] for f in F]) for c, (V, F) in s.by.items()}
            s.done()

        back = lambda u, v, up: (u, v, -HD + up)  # noqa: E731
        e = HW + T
        with m.node('back'):
            wall(back, 0, -e, e, WALL)
            dress(m, look, False)
        with m.node('back_door'):
            wall(back, 0, -e, -DOOR, WALL)
            wall(back, 0, DOOR, e, WALL)
            wall(back, 0, -DOOR, DOOR, WALL, LINTEL)
            posts(back, 0, LINTEL)
            m.box(2 * DOOR + 0.5, 0.24, T + 0.3, (0, LINTEL + 0.08, -HD - T / 2 + 0.07), trim, 'matte', bevel=0.06, grid=4)
            # The stairwell beyond, dark blue with a warm light at the bottom
            m.strip([(-DOOR, 0, -HD - T), (DOOR, 0, -HD - T), (DOOR, 1.0, -HD - T), (-DOOR, 1.0, -HD - T)], [[0, 1, 2, 3]], soften('night', 'purple', 0.35), 'matte')
            m.strip([(-DOOR, 1.0, -HD - T), (DOOR, 1.0, -HD - T), (DOOR, LINTEL, -HD - T), (-DOOR, LINTEL, -HD - T)], [[0, 1, 2, 3]], 'night', 'matte')
            dress(m, look, True)
        for name, sx in (('left', -1), ('right', 1)):
            # Along the wall is +u from the back to the front on the right, and the other way on the left
            place = lambda u, v, up, sx=sx: (sx * (HW - up), v, u * sx)  # noqa: E731
            turn = -math.pi / 2 * sx
            with m.node(name):
                wall(place, turn, -HD, HD, SIDE)
            with m.node(f'{name}_door'):
                wall(place, turn, -HD, -DOOR, SIDE)
                wall(place, turn, DOOR, HD, SIDE)
                posts(place, turn, SIDE)
        # The front is cut low: you look over it, and see its outside
        with m.node('front'):
            low(m, face, gap, trim, rng, ((-e, e),))
        with m.node('front_door'):
            low(m, face, gap, trim, rng, ((-e, -DOOR), (DOOR, e)))
            for s_ in (1, -1):
                m.box(0.3, LOW + 0.24, T + 0.2, (s_ * (DOOR + 0.1), (LOW + 0.24) / 2, HD + T / 2), trim, 'matte', bevel=0.06, grid=4)
        m.spare('back_door', 'left_door', 'right_door', 'front_door')
    return build


def low(m, face, gap, trim, rng, spans):
    for a, b in spans:
        m.box(b - a, LOW, T, ((a + b) / 2, LOW / 2, HD + T / 2), gap, 'matte', bevel=0, grid=2)
        if m.hi:
            s = Skin(m, lambda u, v, up: (u, v, HD + T + up))
            face(s, a, b, LOW, rng, 0.0)
            s.done()
        m.box(b - a + 0.08, 0.16, T + 0.14, ((a + b) / 2, LOW + 0.04, HD + T / 2), trim, 'matte', bevel=0.05, grid=4)


def moon(m, x, y, z, r):
    m.cyl(r, r, 0.02, (x, y, z), 'butter', 'glow', seg=18, bevel=0, rot=FLAT)


def dress(m, look, door):
    """What makes each back wall its own: windows to the night, beams, a trellis. Clear of the two candles (x = 5.3)."""
    z = -HD + 0.08
    sides = (1, -1) if door else (1, -1)
    if look == 'cellar':
        for sx in sides[:1]:
            x = 3.1 * sx
            m.box(1.5, 0.95, 0.03, (x, 2.3, z), 'night', 'matte', bevel=0, grid=3)
            moon(m, x + 0.4, 2.52, z + 0.02, 0.13)
            for k, (dx, h) in enumerate(((-0.55, 0.3), (-0.25, 0.42), (0.08, 0.26), (0.5, 0.36))):
                m.sphere(0.2, (x + dx, 1.86 + h * 0.4, z + 0.02), 'mint' if k % 2 else soften('mint', 'night', 0.35), 'matte', seg=8, scale=(1, 1.1, 0.1))
            for s_ in (1, -1):
                m.box(0.17, 1.24, 0.2, (x + 0.8 * s_, 2.3, z + 0.04), 'stone', 'matte', bevel=0.05, grid=3)
                m.box(1.75, 0.17, 0.22, (x, 2.3 + 0.54 * s_, z + 0.04), 'stone', 'matte', bevel=0.05, grid=3)
            for k in range(3):
                m.cyl(0.035, 0.035, 0.95, (x - 0.38 + 0.38 * k, 2.3, z + 0.08), 'navy', 'matte', seg=6, bevel=0)
    elif look == 'library':
        for sx in sides[:1]:
            x = 3.35 * sx
            def arch(r, h):
                return [(-r, -h), (r, -h)] + [(r * math.cos(math.pi * k / 12), r * math.sin(math.pi * k / 12)) for k in range(13)]
            m.prism(arch(0.82, 1.2), 0.1, (x, 2.02, z + 0.02), 'navy', 'matte', bevel=0.03)
            m.prism(arch(0.68, 1.06), 0.02, (x, 2.02, z + 0.085), 'night', 'matte', bevel=0)
            moon(m, x + 0.25, 2.3, z + 0.1, 0.17)
            for dx, w, h in ((-0.46, 0.3, 0.42), (-0.12, 0.34, 0.28), (0.22, 0.28, 0.5), (0.5, 0.26, 0.34)):   # Brick Town's rooftops
                m.prism([(-w / 2, 0), (w / 2, 0), (w / 2, h * 0.65), (0, h), (-w / 2, h * 0.65)], 0.015, (x + dx, 0.97, z + 0.105), 'plum', 'matte', bevel=0)
                m.box(0.06, 0.07, 0.01, (x + dx, 0.97 + h * 0.4, z + 0.118), 'yellow', 'glow', bevel=0)
            m.box(0.06, 1.75, 0.05, (x, 1.83, z + 0.12), 'navy', 'matte', bevel=0, grid=3)
            m.box(1.36, 0.06, 0.05, (x, 2.02, z + 0.12), 'navy', 'matte', bevel=0, grid=3)
            m.box(1.9, 0.13, 0.3, (x, 0.78, z + 0.08), 'oak', 'matte', bevel=0.04, grid=3)
    elif look == 'greenhouse':
        # Ivy along the top of the glass, and a leafy arch over the door
        rng = random.Random(3)
        for k in range(m.d(26, 12)):
            x = -HW + (k + 0.5) * 2 * HW / m.d(26, 12)
            if abs(abs(x) - 5.3) < 0.6 or (door and abs(x) < 2):
                continue
            m.sphere(rng.uniform(0.2, 0.32), (x, WALL - rng.uniform(0.0, 0.3), z + 0.14), rng.choice(('leaf', 'grass', 'green')), 'matte', seg=6, scale=(1.2, 0.7, 0.6))
        if door:
            for s_ in (1, -1):
                for k in range(5):
                    m.box(0.5, 0.05, 0.05, (s_ * (DOOR + 0.32), 0.4 + 0.45 * k, z + 0.2), 'oak', 'matte', bevel=0, grid=3)
                m.box(0.06, 2.6, 0.06, (s_ * (DOOR + 0.55), 1.3, z + 0.18), 'oak', 'matte', bevel=0, grid=3)
            for k in range(m.d(15, 9)):
                a = math.pi * k / (m.d(15, 9) - 1)
                x, y = math.cos(a) * (DOOR + 0.4), 1.7 + math.sin(a) * 1.35
                m.sphere(0.24, (x, y, z + 0.28), ('leaf', 'grass')[k % 2], 'matte', seg=6, scale=(1, 0.9, 0.7))
                if k % 2:
                    m.sphere(0.095, (x + 0.05, y + 0.04, z + 0.46), ('pink', 'white', 'yellow')[k % 3], 'matte', seg=6)
    else:
        # Roof beams leaning across the top, and a round window
        for x in (-7.6, -4.0, 4.0, 7.6) if door else (-7.6, -3.8, 0.0, 3.8, 7.6):
            m.box(0.24, 3.3, 0.24, (x, 1.65, z + 0.1), 'wood', 'matte', bevel=0.05, grid=4)
        for x, t in ((-5.8, 1), (-2.0, 1), (2.0, -1), (5.8, -1)):
            if not door or abs(x) > 3:
                m.box(0.2, 2.1, 0.18, (x, 2.55, z + 0.08), 'wood', 'matte', bevel=0.04, rot=(0, 0, 1.12 * t), grid=4)
        m.box(2 * HW, 0.26, 0.3, (0, WALL - 0.1, z + 0.12), 'wood', 'matte', bevel=0.05, grid=6)
        x = 2.85
        m.cyl(0.62, 0.62, 0.04, (x, 1.75, z + 0.04), 'night', 'matte', seg=22, bevel=0, rot=FLAT)
        moon(m, x - 0.18, 1.9, z + 0.07, 0.16)
        for dx, dy in ((0.25, 0.25), (0.3, -0.12), (-0.3, -0.25)):
            m.star(0.06, 0.02, (x + dx, 1.75 + dy, z + 0.075), 'butter', 'butter', 'glow', detail=1)
        m.torus(0.66, 0.1, (x, 1.75, z + 0.08), 'cream', 'matte', seg=24, rseg=6)
        m.box(0.06, 1.26, 0.06, (x, 1.75, z + 0.1), 'cream', 'matte', bevel=0, grid=3)
        m.box(1.26, 0.06, 0.06, (x, 1.75, z + 0.1), 'cream', 'matte', bevel=0, grid=3)


tb.run_many({f'room_shell_{k}': shell(k) for k in LOOKS}, budget=14000)

"""U-02 to U-04 and E-03 The hub's own pictures: the open Sticker Book, four classroom stickers, the cards on the
whiteboard, and the glints for right answers in a row.

    npm run sprites -- classroom --only hub_pictures

They take the place of drawings in src/homework: stickerBook.ts (book), stickers.ts (stickers), planBoard.ts (board)
and src/ui/celebrate.ts (glints). The crayon line is white, because the board paints it in each table's colour."""
import math
import os
import random
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..'), os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
import things as th  # noqa: E402

FLAT = (math.pi / 2, 0, 0)


def rod(m, a, b, r, col, mat='toy', seg=8):
    """A flat-lying bar in the picture's own plane, with round ends."""
    d = (b[0] - a[0], b[1] - a[1])
    z = a[2] if len(a) > 2 else 0
    m.cyl(r, r, math.hypot(*d), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z), col, mat, seg=seg, rot=(0, 0, -math.atan2(d[0], d[1])), bevel=0)
    for p in (a, b):
        m.sphere(r, (p[0], p[1], z), col, mat, seg=seg)


def rounded(w, h, r, n=8):
    out = []
    for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for i in range(n + 1):
            a = math.pi / 2 * (q + i / n)
            out.append((sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)))
    return out


def sheet(m, w, h, r, depth, z, col, mat='matte', x=0.0, y=0.0, bevel=0.0):
    m.prism(rounded(w, h, r), depth, (x, y, z), col, mat, bevel=bevel)


# ---------------------------------------------------------------- the Sticker Book, lying open
BW, BH = 7.0, 4.0
SPLIT = -BW / 2 + 0.06 + (BW - 0.12) * 0.22


def spread(m):
    sheet(m, BW - 0.03, BH - 0.03, 0.18, 0.12, 0, 'pink', 'fabric', bevel=0.03)
    for (x0, x1), k in (((-BW / 2 + 0.1, SPLIT - 0.02), -1), ((SPLIT + 0.02, BW / 2 - 0.1), 1)):
        w = x1 - x0
        for j in range(3):          # a few pages under the top one
            sheet(m, w - j * 0.03, BH - 0.2 - (2 - j) * 0.035, 0.12, 0.02, 0.08 + j * 0.025, ('silver', 'sand', 'cream')[j], x=(x0 + x1) / 2 - k * j * 0.012)
    # Blanket stitches all round the felt
    for k in range(56):
        x = -BW / 2 + 0.2 + k * (BW - 0.4) / 55
        for s in (-1, 1):
            m.box(0.018, 0.075, 0.02, (x, s * (BH / 2 - 0.055), 0.07), 'cream', 'matte', bevel=0.0, grid=99)
    for k in range(31):
        y = -BH / 2 + 0.2 + k * (BH - 0.4) / 30
        for s in (-1, 1):
            m.box(0.075, 0.018, 0.02, (s * (BW / 2 - 0.055), y, 0.07), 'cream', 'matte', bevel=0.0, grid=99)
    # Butter lines on the big page, and rings down the fold
    for k in range(9):
        m.box(BW / 2 - SPLIT - 0.45, 0.012, 0.01, ((SPLIT + BW / 2) / 2, 1.52 - k * 0.38, 0.142), 'ivory', 'matte', bevel=0.0, grid=99)
    for k in range(5):
        y = 1.44 - k * 0.72
        for s in (-1, 1):
            m.cyl(0.05, 0.05, 0.02, (SPLIT + s * 0.1, y, 0.142), 'pink', 'matte', seg=14, rot=FLAT)
        m.torus(0.1, 0.028, (SPLIT, y, 0.15), 'yellow', 'shiny', seg=20, rseg=8, arc=math.pi, rot=(math.pi / 2, 0, 0))
    # An appliqué star on the corner
    m.star(0.1, 0.05, (-BW / 2 + 0.24, BH / 2 - 0.24, 0.17), 'butter', 'yellow', mat='matte')


# ---------------------------------------------------------------- stickers: each fills a square 1 wide, middle at (0, 0)
def s_ticket(m):
    n, w, h, bite = 10, 0.92, 0.52, 0.09
    pts = [(w / 2, h / 2), (-w / 2, h / 2), (-w / 2, bite)] + [(-w / 2 + math.sin(math.pi * k / n) * bite, bite * math.cos(math.pi * k / n)) for k in range(1, n)]
    pts += [(-w / 2, -bite), (-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, -bite)] + [(w / 2 - math.sin(math.pi * k / n) * bite, -bite * math.cos(math.pi * k / n)) for k in range(1, n)] + [(w / 2, bite)]
    with m.node('t'):
        m.prism(pts, 0.05, (0, 0, 0), 'yellow', 'matte', bevel=0.012)
        for k in range(5):
            m.box(0.018, 0.05, 0.01, (-0.2, 0.19 - k * 0.095, 0.03), 'orange', 'matte', bevel=0.0, grid=99)
        # A little train: no words
        m.box(0.36, 0.1, 0.03, (0.13, -0.05, 0.035), 'red', 'toy', bevel=0.012, grid=99)
        m.box(0.13, 0.16, 0.03, (0.02, 0.06, 0.035), 'blue', 'toy', bevel=0.012, grid=99)
        m.box(0.06, 0.07, 0.03, (0.02, 0.075, 0.045), 'cream', 'toy', bevel=0.008, grid=99)
        m.box(0.045, 0.09, 0.03, (0.24, 0.035, 0.035), 'wood', 'toy', bevel=0.008, grid=99)
        for x in (0.02, 0.15, 0.26):
            m.cyl(0.042, 0.042, 0.04, (x, -0.12, 0.045), 'navy', 'toy', seg=16, rot=FLAT)
            m.cyl(0.018, 0.018, 0.045, (x, -0.12, 0.05), 'yellow', 'toy', seg=10, rot=FLAT)
        for x, y, r in ((0.27, 0.13, 0.03), (0.32, 0.17, 0.038)):
            m.sphere(r, (x, y, 0.035), 'white', 'matte', seg=12, scale=(1, 1, 0.4))


def tick(m, x, y, z, s, col='green'):
    """A chunky tick, cut from one piece."""
    pts = [(-0.23, 0.0), (-0.15, 0.08), (-0.05, -0.02), (0.16, 0.21), (0.24, 0.13), (-0.04, -0.18), (-0.06, -0.18)]
    m.prism([(px * s, py * s) for px, py in pts][::-1], 0.08 * s, (x, y, z), col, 'toy', bevel=0.022 * s)


def s_plan(m):
    for k, (x, y, a, c) in enumerate(((-0.27, -0.02, 0.16, 'blue'), (0.27, -0.02, -0.16, 'purple'), (0, 0.03, 0, 'pink'))):
        with m.node(f'card_{k}', (x, y, k * 0.05)):
            sheet(m, 0.4, 0.62, 0.06, 0.03, k * 0.05, c, 'toy', x, y, bevel=0.008)
            sheet(m, 0.33, 0.55, 0.045, 0.02, k * 0.05 + 0.015, 'cream', 'matte', x, y, bevel=0.0)
            tick(m, x, y + 0.03, k * 0.05 + 0.04, 0.6 if k < 2 else 0.72)
    m.star(0.17, 0.08, (0.0, 0.36, 0.24))


def s_biscuit(m):
    th.biscuit(m)
    with m.node('carrot', (0, 0.13, 0.62)):
        th.carrot_shape(m, (0, 0.13, 0.62))


def s_flowers(m):
    m.box(0.86, 0.2, 0.3, (0, 0.1, 0), 'green', 'toy', bevel=0.04, grid=99)
    m.box(0.92, 0.06, 0.34, (0, 0.21, 0), 'cream', 'toy', bevel=0.02, grid=99)
    for k in range(5):
        m.cyl(0.03, 0.03, 0.02, (-0.32 + k * 0.16, 0.09, 0.152), 'cream', 'toy', seg=10, rot=FLAT)
    for k, (f, x, up) in enumerate(((th.f_pom, -0.34, 0.06), (th.f_star, 0.0, 0.16), (th.f_tulip, 0.34, 0.07), (th.f_daisy, -0.17, 0.0), (th.f_round, 0.17, 0.02))):
        with m.node(f'flower_{k}', (0, 0, 0)):
            f(m)
    with m.node('butterfly', (0, 0, 0)):
        m.sphere(0.02, (0, 0, 0), 'ink', seg=8, scale=(0.8, 3, 0.8))
        for s in (-1, 1):
            m.sphere(0.07, (s * 0.07, 0.03, 0), 'blue', seg=12, scale=(1, 0.85, 0.3))
            m.sphere(0.05, (s * 0.055, -0.045, 0), 'sky', seg=12, scale=(1, 0.85, 0.3))
            m.sphere(0.026, (s * 0.075, 0.035, 0.018), 'butter', seg=8, scale=(1, 1, 0.3))


# ---------------------------------------------------------------- the whiteboard's cards: 292 x 326 on the board
CW, CH = 2.92, 3.26


def card(m):
    sheet(m, CW, CH, 0.36, 0.05, 0, 'cream', 'card', bevel=0.012)


def crayon(m):
    """A line gone over twice by hand: a tube that wanders a little, thick and thin."""
    rnd = random.Random(7)
    path = rounded(CW - 0.14, CH - 0.14, 0.32, 9)
    pts = []
    for i, p in enumerate(path):
        q = path[(i + 1) % len(path)]
        n = max(1, int(math.hypot(q[0] - p[0], q[1] - p[1]) / 0.16))
        pts += [(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n) for k in range(n)]
    for turn_ in range(2):
        n, k = len(pts), 8
        v, wob, r = [], [rnd.uniform(-0.014, 0.014) for _ in pts], [0.05 + rnd.uniform(-0.009, 0.01) for _ in pts]
        for i, (x, y) in enumerate(pts):
            a, b = pts[i - 1], pts[(i + 1) % n]
            d = math.hypot(b[0] - a[0], b[1] - a[1])
            nx, ny = (b[1] - a[1]) / d, -(b[0] - a[0]) / d
            o = wob[i] + (turn_ - 0.5) * 0.035
            for j in range(k):
                t = math.tau * j / k
                v.append((x + nx * (o + r[i] * math.cos(t)), y + ny * (o + r[i] * math.cos(t)), r[i] * 0.6 * math.sin(t) + turn_ * 0.01))
        m.solid(v, [(i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j) for i in range(n) for j in range(k)], col='white', mat='card', smooth_angle=80)


def b_star(m):
    m.star(0.46, 0.22)


def b_unlit(m):
    m.star(0.46, 0.1, face='cream', edge='silver', mat='matte')


# ---------------------------------------------------------------- glints
def glint(col, n=4):
    """A soft-pointed twinkle, its sides curving in."""
    def build(m):
        pts = []
        for k in range(n * 10):
            t = (k % 10) / 10
            a = math.tau * k / (n * 10)
            r = 0.48 if n == 4 or (k // 10) % 2 == 0 and t < 0.5 or (k // 10) % 2 == 1 and t >= 0.5 else 0.3
            pts.append((math.sin(a) * (0.13 + (r - 0.13) * abs(2 * t - 1) ** 2.6), math.cos(a) * (0.13 + (r - 0.13) * abs(2 * t - 1) ** 2.6)))
        m.prism(pts[::-1], 0.1, (0, 0, 0), col, 'toy', bevel=0.012)
        m.sphere(0.13, (0, 0, 0.03), 'white', 'toy', seg=16, scale=(1, 1, 0.4))
    return build


def picture(name, build, still, px, w, h, origin=(0.5, 0.5), outline=True, angle='front', pose=None):
    m = sr.model(name, build)
    if pose:
        pose(m)
    sr.setup_sprite_scene(px, w, h, angle=angle, origin=origin, outline=outline)
    sr.render_still(m, still)


def tilt_ticket(m):
    sr.turn(m, 't', (0, 0, 0.2))


def fan(m):
    for k, a in enumerate((0.16, -0.16, 0)):
        sr.turn(m, f'card_{k}', (0, 0, a))


def look(m):
    m.root.rotation_euler[2] += -0.55


def plant(m):
    for k, (x, up, z) in enumerate(((-0.33, 0.14, -0.06), (0.0, 0.24, -0.08), (0.33, 0.14, -0.06), (-0.17, 0.12, 0.06), (0.17, 0.14, 0.06))):
        sr.move(m, f'flower_{k}', (x, up, z))
    sr.move(m, 'butterfly', (0.3, 0.83, 0.1))
    sr.turn(m, 'butterfly', (0, 0, -0.35))


sr.group('stickers')
picture('hub', s_ticket, 'ticket', 256, 1.08, 1.08, pose=tilt_ticket)
picture('hub', s_plan, 'plan', 256, 1.12, 1.12, (0.5, 0.46), pose=fan)
picture('hub', s_biscuit, 'biscuit', 256, 1.24, 1.24, (0.5, 0.24), pose=look)
picture('hub', s_flowers, 'flowers', 256, 1.02, 1.02, (0.5, 0.05), pose=plant)
sr.finish()
sr.group('book')
picture('book', spread, 'spread', 1400, BW, BH, outline=False)
sr.finish()
sr.group('board')
picture('board', card, 'card', 292, CW, CH, outline=False)
picture('board', crayon, 'crayon', 292, CW, CH, outline=False)
picture('board', b_star, 'star', 128, 1, 1)
picture('board', b_unlit, 'empty', 128, 1, 1)
sr.finish()
sr.group('fx')
picture('glint', glint('yellow'), 'yellow', 96, 1, 1, outline=False)
picture('glint', glint('butter'), 'white', 96, 1, 1, outline=False)
picture('glint', glint('yellow', 8), 'big', 96, 1, 1, outline=False)
sr.finish()

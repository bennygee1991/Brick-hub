"""T01 to T06, T10, T15, T16 and part of F19 The hill itself: blocks, back walls, ladder, crystal shards, front door,
dock, the Glow Stone, warm pipes, Lumen's dais and a glow path tile, and lantern strings. Blocks and walls are drawn by
the hundred, so the game shades each one: they are white where it paints them (`accent`)."""
import math
from _hollow import FLAT, H, SIDE, blob, tb
from characters import gem

TAU = math.tau


def slab(m, w, h, front, back, r, round_=0.05, at=(0, 0), col='white', mat='accent', n=2, sides=True):
    """A block's front and sides, with soft edges and no back: it always stands against the hill."""
    n = m.d(n, 1)

    def ring(k, z):
        ww, hh, rr = w / 2 - k, h / 2 - k, max(0.01, r - k * 0.6)
        out = []
        for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for i in range(n + 1):
                a = math.pi / 2 * (q + i / n)
                out.append((at[0] + sx * (ww - rr) + rr * math.cos(a), at[1] + sy * (hh - rr) + rr * math.sin(a), z))
        return out
    rings = ([ring(0, back)] if sides else []) + [ring(0, front - round_), ring(round_, front)]
    q = len(rings) - 1
    c = len(rings[0])
    v = [p for g in rings for p in g]
    f = [[i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j] for i in range(q) for j in range(c)] + [[q * c + j for j in range(c)]]
    m.solid(v, f, col=col, mat=mat, smooth_angle=50)


F, B = 0.85, -1.15      # the front of a block, and how far its sides reach


def dome(m, x, y, r, col, mat='matte', z=F, seg=6, up=0.45, flat=0.85):
    """A shallow lump on the front of a block."""
    m.lathe([(r, -0.01), (r * 0.75, r * up * 0.75), (0, r * up)], (x, y, z), col, mat, seg=seg, rot=FLAT, scale=(1, 1, flat), ends=(False, False))


def block_soil(m):
    slab(m, 0.99, 0.99, F, B, 0.12)
    for x, y, r, c in ((-0.27, 0.2, 0.085, 'oak'), (0.24, -0.23, 0.1, 'stone')):
        dome(m, x, y, r, c, seg=5)


def block_grass(m):
    # Earth, with a thick green top hanging over in scallops
    slab(m, 0.99, 0.72, F - 0.03, B, 0.1, at=(0, -0.13), col='wood', mat='matte')
    w, n = 0.995, m.d(3, 2)
    y0 = 0.13
    pts = [(w / 2, 0.42), (w / 2 - 0.08, 0.5), (-w / 2 + 0.08, 0.5), (-w / 2, 0.42)]
    for i in range(4):
        cx = -w / 2 + (i + 0.5) * w / 4
        for k in range(n + 1):
            a = math.pi - math.pi * k / n
            pts.append((cx + math.cos(a) * w / 8, y0 - math.sin(a) * (0.13 if i % 2 else 0.08)))
    q = [p for i, p in enumerate(pts) if i == 0 or math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.002]
    m.prism(q[::-1], F - B + 0.03, (0, 0, (F + B) / 2 + 0.03), 'white', 'accent', bevel=0.0)


def block_rock(m):      # three big chunky stones
    # Its own front is hidden by the stones, so it is a plain box without one
    slab(m, 0.99, 0.99, F - 0.04, B, 0.1, 0.02, n=1)
    for x, y, w, h in ((-0.22, 0.24, 0.5, 0.42), (0.27, 0.2, 0.38, 0.5), (0.03, -0.25, 0.86, 0.4)):
        slab(m, w, h, F + 0.01, 0, 0.11, 0.055, at=(x, y), n=1, sides=False)


def block_crystal(m):
    block_rock(m)


def block_bedrock(m):
    slab(m, 0.99, 0.99, F, B, 0.1)
    slab(m, 0.6, 0.55, F + 0.03, F - 0.05, 0.12, 0.05, at=(-0.08, 0.05))


def block_cap(m):       # a round pink mushroom, sunk into the hill, with cream spots
    slab(m, 0.99, 0.99, F - 0.09, B, 0.2)
    m.lathe([(0.46, 0), (0.42, 0.08), (0.27, 0.16), (0, 0.19)], (0, 0, F - 0.1), 'white', 'accent', seg=m.d(12, 8), rot=FLAT, ends=(False, False))
    for x, y, r in ((-0.17, 0.17, 0.1), (0.2, 0.05, 0.085), (-0.08, -0.2, 0.075), (0.1, 0.3, 0.05)):
        z = F - 0.1 + 0.19 * math.sqrt(max(0, 1 - (x * x + y * y) / 0.2025))
        dome(m, x, y, r, 'cream', z=z - 0.005, seg=m.d(7, 5), up=0.35, flat=1)


def block_warm(m):
    block_soil_plain(m)
    pts = ((-0.34, 0.27), (-0.13, 0.04), (0.08, 0.14), (0.3, -0.24))
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        m.box(math.hypot(bx - ax, by - ay) + 0.045, 0.06, 0.05, ((ax + bx) / 2, (ay + by) / 2, F), 'orange', 'glow', rot=(0, 0, math.atan2(by - ay, bx - ax)), bevel=0.0)


def block_soil_plain(m):
    slab(m, 0.99, 0.99, F, B, 0.12)


def block_vein(m):
    slab(m, 0.99, 0.99, F, B, 0.12, col=H['deep'], mat='matte')
    for x, y, h, r, t in ((-0.17, -0.02, 0.36, 0.1, 0.35), (0.06, -0.33, 0.4, 0.11, -0.25), (0.2, 0.06, 0.26, 0.08, -0.5)):
        m.lathe([(r * 0.7, 0), (r, h * 0.3), (r * 0.8, h * 0.75), (0, h)], (x, y, F + 0.02), 'yellow', 'glow', seg=6, rot=(0.0, 0, t), ends=(True, False), sharp=10)


def wall(name):
    """The back of a dug-out room: one plain board and something small on it for each floor."""
    def make(m):
        m.solid([(-0.5, -0.5, 0.15), (0.5, -0.5, 0.15), (0.5, 0.5, 0.15), (-0.5, 0.5, 0.15)], [[0, 1, 2, 3]], col='white', mat='accent')
        z = 0.15
        if name == 0:       # wooden boards
            for y in (-0.25, 0.25):
                slab(m, 1.02, 0.47, z + 0.02, 0, 0.02, 0.015, at=(0, y), n=1, sides=False)
        elif name == 1:     # big worn stones
            slab(m, 0.62, 0.5, z + 0.02, 0, 0.12, 0.025, at=(-0.16, 0.2), sides=False)
        elif name == 2:     # soft ripples
            for y in (-0.3, 0.0, 0.3):
                m.box(1.0, 0.1, 0.03, (0, y, z), 'white', 'accent', bevel=0.0)
        elif name == 3:     # a pale toadstool
            m.sphere(0.2, (0.12, 0.08, z), 'white', 'accent', seg=8, scale=(1, 0.75, 0.2))
        elif name == 4:     # brick bond
            for x, y in ((-0.25, 0.25), (0.25, 0.25), (0, -0.25)):
                m.box(0.47, 0.46, 0.03, (x, y, z), 'white', 'accent', bevel=0.0)
        else:               # a faint crystal
            m.prism([(0, 0.3), (0.16, 0.08), (0.1, -0.24), (-0.1, -0.24), (-0.16, 0.08)][::-1], 0.04, (-0.08, 0, z), 'white', 'accent', bevel=0.0)
    return make


def ladder(m):
    for x in (-0.25, 0.25):
        m.box(0.085, 1.0, 0.08, (x, 0, 0), 'wood', bevel=0.0)
    for y in (-0.375, -0.125, 0.125, 0.375):
        m.cyl(0.036, 0.036, 0.52, (0, y, 0.015), 'oak', seg=6, rot=SIDE, bevel=0.0)


def shards(m):
    for x, y, h, r, t in ((-0.2, -0.2, 0.42, 0.095, 0.42), (0.03, -0.24, 0.56, 0.12, 0.0), (0.24, -0.2, 0.36, 0.085, -0.45)):
        m.lathe([(r * 0.7, 0), (r, h * 0.3), (r * 0.85, h * 0.72), (0, h)], (x, y, 0.02), 'lilac', 'shiny', seg=6, rot=(0.12, 0, t), ends=(False, False), sharp=10)


def front_door(m):
    """A round green door in the hillside, 1.9 across, standing on the grass."""
    with m.node('base', (0, 0, 0)):
        n = m.d(13, 9)
        for i in range(n):          # a ring of river stones
            a = -0.42 + (math.pi + 0.84) * i / (n - 1)
            m.sphere(0.155, (math.cos(a) * 0.86, 0.78 + math.sin(a) * 0.86, 0), ('stone', H['granite'], H['stone_light'])[i % 3], 'matte', seg=m.d(7, 5), scale=(1.05, 0.95, 0.95), rot=(0, 0, a))
        m.cyl(0.8, 0.8, 0.1, (0, 0.78, -0.12), H['mud'], 'matte', seg=m.d(24, 14), rot=FLAT, bevel=0.0)
        m.box(1.0, 0.09, 0.4, (0, 0.045, 0.2), H['stone_light'], 'matte', bevel=0.03)
        # A little roof of turf with daisies
        for x, y, r in ((-0.55, 1.6, 0.17), (-0.2, 1.76, 0.2), (0.2, 1.76, 0.2), (0.55, 1.6, 0.17)):
            m.sphere(r, (x, y, 0.02), 'grass', 'fabric', seg=m.d(9, 6), scale=(1.25, 0.75, 1))
        for x, y in ((-0.4, 1.76), (0.32, 1.84)):
            m.sphere(0.05, (x, y, 0.17), 'cream', 'fabric', seg=6, scale=(1, 1, 0.5))
            m.sphere(0.022, (x, y, 0.2), 'orange', 'fabric', seg=5)
        # A lantern on a hook
        m.box(0.05, 0.05, 0.3, (0.98, 1.1, 0.1), 'navy', bevel=0.0)
        m.cyl(0.075, 0.09, 0.17, (0.98, 0.93, 0.22), 'butter', 'glow', seg=8, bevel=0.0)
        m.cone(0.115, 0.09, (0.98, 1.06, 0.22), 'navy', seg=8)
    with m.node('door', (-0.7, 0.78, 0.02)):
        m.cyl(0.7, 0.7, 0.1, (0, 0.78, 0.0), 'green', 'plank', seg=m.d(24, 14), rot=FLAT, bevel=0.025)
        for x in (-0.24, 0.24):
            m.box(0.035, 1.2, 0.025, (x, 0.78, 0.055), H['leaf_dark'], bevel=0.0)
        m.cyl(0.21, 0.21, 0.04, (0, 1.0, 0.06), 'cream', seg=m.d(16, 9), rot=FLAT, bevel=0.0)
        m.cyl(0.16, 0.16, 0.05, (0, 1.0, 0.062), 'butter', 'glow', seg=m.d(14, 8), rot=FLAT, bevel=0.0)
        m.box(0.33, 0.03, 0.03, (0, 1.0, 0.085), 'cream', bevel=0.0)
        m.box(0.03, 0.33, 0.03, (0, 1.0, 0.086), 'cream', bevel=0.0)
        m.sphere(0.065, (0.46, 0.72, 0.09), 'orange', 'shiny', seg=m.d(9, 6))


def dock(m):
    """The river dock: the top of its boards is at y = 0.04."""
    for i in range(4):
        m.box(0.275, 0.08, 1.24, (-0.43 + i * 0.29, 0, 0), 'wood' if i % 2 else 'oak', 'plank', bevel=0.02)
    for x in (-0.52, 0.52):
        m.cyl(0.075, 0.085, 1.15, (x, -0.22, 0.56), H['edge'], seg=m.d(9, 6), bevel=0.0)
        m.sphere(0.09, (x, 0.36, 0.56), 'orange' if x < 0 else 'cream', seg=m.d(8, 5), scale=(1, 0.7, 1))
    # A mooring post with rope round it, a coil and a swinging sign
    for y in (0.16, 0.2, 0.24):
        m.torus(0.085, 0.02, (-0.52, y, 0.56), 'butter', 'fabric', seg=m.d(10, 7), rseg=4, rot=FLAT)
    for i, r in enumerate((0.15, 0.13)):
        m.torus(r, 0.03, (0.25, 0.07 + i * 0.05, 0.38), 'butter', 'fabric', seg=m.d(12, 8), rseg=4, rot=FLAT)
    m.box(0.07, 1.0, 0.07, (-0.5, 0.52, -0.5), 'wood', bevel=0.0)
    m.box(0.55, 0.06, 0.06, (-0.27, 0.98, -0.5), 'wood', bevel=0.0)
    m.box(0.42, 0.26, 0.05, (-0.2, 0.76, -0.5), 'cream', bevel=0.02)
    for x in (-0.35, -0.05):
        m.box(0.02, 0.09, 0.02, (x, 0.92, -0.5), 'butter', bevel=0.0)
    # On the sign, a little raft with a sail
    m.box(0.2, 0.035, 0.02, (-0.2, 0.69, -0.47), 'wood', bevel=0.0)
    m.prism([(0, 0), (0.1, 0), (0, 0.13)], 0.02, (-0.2, 0.72, -0.47), 'sky', bevel=0.0)


def glow_stone(m):
    with m.node('base', (0, 0, 0)):
        for x, z, r in ((-0.55, 0.1, 0.18), (0.55, 0.05, 0.2), (-0.2, 0.32, 0.15), (0.25, 0.33, 0.17), (0, -0.25, 0.2)):
            m.sphere(r, (x, 0.07, z), H['deep'], 'matte', seg=m.d(8, 5), scale=(1.25, 0.7, 1))
        for x, z, h, r, t in ((-0.5, 0.18, 0.5, 0.12, 0.4), (0.52, 0.16, 0.56, 0.13, -0.38), (-0.2, 0.38, 0.32, 0.09, 0.15), (0.24, 0.4, 0.28, 0.085, -0.2)):
            m.lathe([(r * 0.8, 0), (r, h * 0.25), (r * 0.85, h * 0.72), (r * 0.1, h)], (x, 0.05, z), 'mint', 'glow', seg=6, rot=(0, 0, t), ends=(False, True), sharp=10)
    with m.node('stone', (0, 0.72, 0)):
        m.lathe([(0.16, -0.6), (0.4, -0.36), (0.5, 0.0), (0.42, 0.32), (0.22, 0.56), (0.05, 0.66)], (0, 0.72, 0), 'sky', 'glow', seg=m.d(9, 7), scale=(1, 1, 0.85), sharp=10)


PZ = -0.62


def pipe_hub(m):
    """The middle of a clay pipe on the back wall, with a round window that is lit when the pipe is warm."""
    m.sphere(0.15, (0, 0.5, PZ), 'brick', seg=m.d(9, 6))
    m.cyl(0.095, 0.095, 0.04, (0, 0.5, PZ + 0.14), 'cream', seg=m.d(9, 6), rot=FLAT, bevel=0.0)
    m.cyl(0.065, 0.065, 0.05, (0, 0.5, PZ + 0.142), 'butter', 'glow', seg=m.d(8, 6), rot=FLAT, bevel=0.0)


def pipe_arm(m):
    """An arm to the right. The game turns it whichever way the pipe joins on."""
    m.cyl(0.1, 0.1, 0.5, (0.25, 0, 0), 'brick', seg=m.d(9, 6), rot=SIDE, bevel=0.0, caps=False)
    m.cyl(0.135, 0.135, 0.08, (0.42, 0, 0), 'orange', seg=m.d(9, 6), rot=SIDE, bevel=0.0)


def dais(m):
    m.cyl(1.05, 1.2, 0.09, (0, 0.045, 0), H['deep'], 'matte', seg=m.d(26, 14), bevel=0.02)
    m.cyl(0.86, 0.98, 0.09, (0, 0.13, 0), 'lilac', 'matte', seg=m.d(26, 14), bevel=0.02)
    for i in range(9):
        a = TAU * i / 9
        m.sphere(0.06, (math.cos(a) * 1.02, 0.1, math.sin(a) * 1.02), 'yellow', 'glow', seg=6)


def lanterns(m):
    """Three paper lanterns on a cord, 4 squares wide."""
    pts = [((i / 16 - 0.5) * 4.0, 0.92 - 0.1 * math.sin(math.pi * ((i / 16 * 3) % 1))) for i in range(17)]
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        m.box(math.hypot(bx - ax, by - ay) + 0.01, 0.025, 0.025, ((ax + bx) / 2, (ay + by) / 2, 0.4), 'cream', 'fabric', rot=(0, 0, math.atan2(by - ay, bx - ax)), bevel=0.0)
    for i, c in enumerate(('orange', 'yellow', 'pink')):
        x, y = (i - 1) * 1.33, 0.6
        m.lathe([(0.07, -0.15), (0.15, -0.09), (0.18, 0), (0.15, 0.09), (0.07, 0.15)], (x, y, 0.4), c, 'glow', seg=m.d(10, 7), ends=(False, False))
        for dy in (-0.155, 0.155):
            m.cyl(0.075, 0.075, 0.03, (x, y + dy, 0.4), 'wood', seg=m.d(8, 6), bevel=0.0)
        m.box(0.018, 0.1, 0.018, (x, y + 0.2, 0.4), 'cream', 'fabric', bevel=0.0)
        m.cone(0.03, 0.1, (x, y - 0.22, 0.4), c, 'fabric', seg=5)


if __name__ == '__main__':
    blocks = {'block_soil': block_soil, 'block_grass': block_grass, 'block_rock': block_rock, 'block_bedrock': block_bedrock, 'block_cap': block_cap, 'block_warm': block_warm, 'block_vein': block_vein}
    walls = {f'wall_{i}': wall(i) for i in range(6)}
    rest = {'ladder': ladder, 'shards': shards, 'front_door': front_door, 'dock': dock, 'glow_stone': glow_stone, 'dais': dais, 'lanterns': lanterns, 'pipe_hub': pipe_hub, 'pipe_arm': pipe_arm}
    tb.run_many(blocks | walls | rest, air=tuple(blocks) + tuple(walls) + ('pipe_hub', 'pipe_arm', 'ladder', 'shards', 'lanterns'), budget={b: 260 for b in blocks} | {'block_cap': 330} | {w: 105 for w in walls} | {
        'ladder': 150, 'shards': 120, 'front_door': 1700, 'dock': 1100, 'glow_stone': 700, 'dais': 1100, 'lanterns': 700, 'pipe_hub': 200, 'pipe_arm': 90})

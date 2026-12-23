"""Q-03 and Q-18 The inside of the box lid: the painted sea, its wooden rim, the compass rose, and the bridge that joins
two maps in the Together Hunt.

    npm run sprites -- homework --only quest_lid

The sea is one opaque picture, cut to fit any screen, so there is nothing in it but waves. The rim is a square
frame the style sheet stretches along the sides (border-image), its corners RIM wide."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_render as sr  # noqa: E402
from _bits import FLAT, tube  # noqa: E402
from _machines import soft  # noqa: E402

W, H = 16.0, 9.0


def sea(m):
    # One sheet with its corners out of the picture: a corner under a wave would leave a smudge
    m.box(W + 8, H + 8, 0.2, (0, 0, -0.1), 'sky', 'matte', bevel=0.0, grid=60)
    # Brush strokes of paler and deeper paint, then the waves in rows that do not line up
    k = 0
    for j in range(7):
        for i in range(5):
            k += 1
            x, y = -W / 2 + 1.0 + i * 3.5 + (j % 2) * 1.75 + 0.3 * math.sin(k * 2.3), -H / 2 + 0.7 + j * 1.3 + 0.22 * math.sin(k * 1.7)
            n, s = 3 if k % 3 else 2, 0.34 + 0.06 * math.sin(k * 3.1)
            pts = [(x + s * t, y + 0.14 * math.sin(math.pi * t) ** 2, 0.005) for t in (q / 8 for q in range(n * 8 + 1))]
            tube(m, pts, 0.05, 'blue' if k % 4 else 'glass', 'matte', seg=10)


def rim(m):
    """Four planks and four rounded corners, open in the middle."""
    a, b = 2.0, 1.56        # half the outside, half the inside
    def ring(r_out, h, r):
        out = []
        for q in range(4):
            cx, cy = (1, -1, -1, 1)[q] * (h - r), (1, 1, -1, -1)[q] * (h - r)
            out += [(cx + r * math.cos(math.pi / 2 * (q + k / 10)), cy + r * math.sin(math.pi / 2 * (q + k / 10))) for k in range(11)]
        return out
    o, i = ring(a, a, 0.5), ring(b, b, 0.2)
    n = len(o)
    # In from the outside edge, up over the round top and down to the sea
    rows = []
    for t in range(9):
        f = t / 8
        z = 0.24 * math.sin(math.pi * f) ** 0.6 if 0 < f < 1 else 0.0
        rows.append([(ox + (ix - ox) * f, oy + (iy - oy) * f, z) for (ox, oy), (ix, iy) in zip(o, i)])
    verts = [v for row in rows for v in row]
    faces = [(r * n + k, r * n + (k + 1) % n, (r + 1) * n + (k + 1) % n, (r + 1) * n + k) for r in range(8) for k in range(n)]
    m.strip(verts, faces, 'oak', 'matte')
    # A darker line inside, where the paper meets the wood
    for s in (-1, 1):
        m.box(b * 2 - 0.3, 0.05, 0.05, (0, s * b, 0.0), 'wood', 'matte', bevel=0.015)
        m.box(0.05, b * 2 - 0.3, 0.05, (s * b, 0, 0.0), 'wood', 'matte', bevel=0.015)


def rose(m):
    m.cyl(1.0, 1.0, 0.1, (0, 0, 0), 'cream', 'matte', seg=72, rot=FLAT, bevel=0.03)
    m.torus(0.86, 0.03, (0, 0, 0.05), 'oak', 'matte', seg=72, rseg=10)
    for q in range(4):
        m.prism([(-0.13, 0.1), (0.13, 0.1), (0, 0.66)], 0.05, (0, 0, 0.06), 'butter', 'matte', bevel=0.012, rot=(0, 0, math.pi / 4 + math.pi / 2 * q))
    for q in range(4):
        m.prism([(-0.19, 0), (0.19, 0), (0, 1.12)], 0.09, (0, 0, 0.09), 'red' if q == 0 else ('sky', 'ink', 'sky')[q - 1], 'matte', bevel=0.02, rot=(0, 0, math.pi / 2 * q))
    m.sphere(0.15, (0, 0, 0.15), 'yellow', 'shiny', seg=28, scale=(1, 1, 0.5))


def bridge(m):
    n = 9
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.27
        y = 0.16 * (1 - (x / 1.2) ** 2)
        soft(m, 0.24, 1.0, 0.1, (x, y, 0), ('oak', 'wood')[i % 3 == 1], r=0.035)
        for s in (-1, 1):
            m.cyl(0.022, 0.022, 0.03, (x, y + 0.36 * s, 0.06), 'steel', 'tin', seg=14, rot=FLAT, bevel=0.008)
    for s in (-1, 1):
        rail = [(-1.2 + 2.4 * t / 20, 0.16 * (1 - (-1 + t / 10) ** 2) + s * 0.52, 0.16) for t in range(21)]
        tube(m, rail, 0.05, 'wood', 'matte')
        for x in (-1.2, 0, 1.2):
            m.sphere(0.085, (x, 0.16 * (1 - (x / 1.2) ** 2) + s * 0.52, 0.18), 'yellow', 'toy', seg=22)


if __name__ == '__main__':
    sr.group('quest_sea', light='daytime', cropped=True)
    m = sr.model('sea', sea)
    sr.setup_sprite_scene(1920, W, H, angle='front', origin=(0.5, 0.5), outline=False, samples=24)
    sr.render_still(m, 'sea')
    sr.finish()
    sr.group('quest_lid', light='daytime')
    m = sr.model('lid', rim)
    sr.setup_sprite_scene(640, 4.2, 4.2, angle='front', origin=(0.5, 0.5), outline=False)
    sr.render_still(m, 'rim')
    m = sr.model('lid', rose)
    sr.setup_sprite_scene(256, 2.6, 2.6, angle='front', origin=(0.5, 0.5))
    sr.render_still(m, 'rose')
    m = sr.model('lid', bridge)
    sr.setup_sprite_scene(420, 2.8, 1.6, angle='front', origin=(0.5, 0.5))
    sr.render_still(m, 'bridge')
    sr.finish()

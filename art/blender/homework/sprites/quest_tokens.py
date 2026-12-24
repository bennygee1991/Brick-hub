"""Q-12 What the Maths Quest stickers are made of: a turned wooden token with a painted middle and a white sticker
edge, small stars, a ticked card and a wooden friend's badge. The picture on a token is one already made for the
place, its friend or the chest, so the eighty stickers need no eighty pictures.

    npm run sprites -- homework --only quest_tokens"""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_render as sr  # noqa: E402
from _bits import FLAT, tube  # noqa: E402
from _machines import soft  # noqa: E402


def painted(m, r, z, col, n=72, rings=8):
    """A round of paint. In rings, so that the shade at its edge stays at its edge."""
    verts = [(0, 0, z)] + [(r * k / rings * math.cos(math.tau * i / n), r * k / rings * math.sin(math.tau * i / n), z) for k in range(1, rings + 1) for i in range(n)]
    faces = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    faces += [(1 + k * n + i, 1 + (k + 1) * n + i, 1 + (k + 1) * n + (i + 1) % n, 1 + k * n + (i + 1) % n) for k in range(rings - 1) for i in range(n)]
    m.strip(verts, faces, col, 'matte')


def token(face, rim='oak', ring='wood'):
    """40 across is 1 here: the drawing's token is 80 wide."""
    def build(m):
        m.cyl(0.985, 0.985, 0.05, (0, 0, -0.08), 'white', 'matte', seg=96, rot=FLAT, bevel=0.015)
        m.cyl(0.92, 0.92, 0.16, (0, 0, 0), rim, 'toy' if rim == 'oak' else 'shiny', seg=96, rot=FLAT, bevel=0.06)
        m.torus(0.755, 0.03, (0, 0, 0.08), ring, 'toy', seg=96, rseg=12)
        painted(m, 0.75, 0.09, face)
    return build


def star(m):
    m.star(0.9, 0.34, (0, 0, 0), 'yellow', 'orange', 'toy')


def ticked(m):
    soft(m, 1.7, 1.3, 0.12, (0, 0, 0), 'oak', r=0.26)
    soft(m, 1.46, 1.06, 0.1, (0, 0, 0.05), 'white', r=0.17, mat='matte')
    pts = [(-0.42, 0.02, 0.12), (-0.12, -0.28, 0.12), (0.46, 0.34, 0.12)]
    tube(m, pts, 0.1, 'green', 'matte', seg=16)


if __name__ == '__main__':
    sr.group('quest_tokens')
    for name, face, rim, ring in (('cream', 'cream', 'oak', 'wood'), ('butter', 'butter', 'oak', 'wood'), ('gold', 'butter', 'yellow', 'orange')):
        m = sr.model('token', token(face, rim, ring))
        sr.setup_sprite_scene(256, 2, 2, angle='side', origin=(0.5, 0.5), outline=False)
        sr.render_still(m, name)
    for name, build, px in (('star', star, 96), ('card', ticked, 128)):
        m = sr.model('token', build)
        sr.setup_sprite_scene(px, 2, 2, angle='side', origin=(0.5, 0.5))
        sr.render_still(m, name)
    sr.finish()

"""P13 The Word Workshop's cabinet, behind the front page: a wall with a shelf of books and a round window, the
worktop, and the striped cloth. The bands are the ones in CABINET (src/homework/spell/cabinetArt.ts): the shelf at 40
down, the worktop at 78, the cloth from 148 of 188. No writing: spines are blank.

    npm run sprites -- homework --only ww_cabinet"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _ww import FLAT, TAU, curve, mix, rim, sr, tube  # noqa: E402

W, H = 40.0, 18.8          # 1 unit = 10 of the drawing's
PX = int(os.environ.get('CAB_PX', 1600))


def Y(v):
    return H - v / 10


WALL = mix('butter', 'cream', 0.72)
DEEP = mix('oak', 'cream', 0.58)


def book(m, x, y, w, h, col, lean=0.0):
    m.box(w, h, 0.9, (x + w / 2, y + h / 2, 0.75), col, 'matte', bevel=0.07, rot=(0, 0, lean))
    for v in (0.2, 0.82):
        m.box(w + 0.01, 0.09, 0.02, (x + w / 2, y + h * v, 1.2), 'cream', 'matte', bevel=0.005, rot=(0, 0, lean))


def block(m, x, y, s, col, r=0.0):
    m.box(s, s, s, (x + s / 2, y + s / 2, 0.9), 'oak', bevel=0.2, rot=(0, r, 0))
    m.box(s * 0.74, s * 0.74, 0.1, (x + s / 2, y + s / 2, 0.9 + s / 2), col, bevel=0.06, rot=(0, r, 0))


def back(m):
    # Boards on the wall
    m.box(W + 1, 11, 0.3, (W / 2, H - 4.4, -0.2), WALL, 'matte', bevel=0)
    for k in range(20):
        m.box(1.94, 9, 0.12, (0.95 + k * 2.05, H - 4.2, 0.0), WALL if k % 2 else mix('butter', 'cream', 0.62), 'matte', bevel=0.05)
    # The round window, with a hill and a sunny sky
    x, y = 6.0, Y(38)
    m.cyl(2.9, 2.9, 0.1, (x, y, 0.1), mix('sky', 'white', 0.35), 'matte', seg=64, rot=FLAT, bevel=0)
    m.prism([(2.8 * math.cos(a), max(-2.8, 2.8 * math.sin(a))) for a in [math.radians(-12 - 156 * k / 24) for k in range(25)]] + [(-1.6, 0.1), (-0.6, 0.35), (0.6, 0.0), (1.7, -0.5)], 0.06, (x, y, 0.16), 'leaf', 'matte', bevel=0.01)
    m.prism([(2.8 * math.cos(a), 2.8 * math.sin(a)) for a in [math.radians(-22 - 122 * k / 24) for k in range(25)]] + [(-1.0, -0.95), (0.3, -0.55), (1.5, -0.6)], 0.06, (x, y, 0.21), 'green', 'matte', bevel=0.01)
    for dx, r in ((-0.4, 0.36), (0.05, 0.48), (0.5, 0.34)):
        m.sphere(r, (x + 0.9 + dx, y + 1.2, 0.2), 'white', 'matte', seg=20, scale=(1, 0.8, 0.2))
    rim(m, 2.95, 0.34, (x, y, 0.3), 'oak')
    m.box(5.6, 0.2, 0.2, (x, y, 0.35), 'oak', bevel=0.07)
    m.box(0.2, 5.6, 0.2, (x, y, 0.35), 'oak', bevel=0.07)
    # The shelf of books, with letter blocks to stand between
    sy = Y(40)
    m.box(18.0, 0.55, 1.7, (19.8, sy - 0.28, 0.85), 'oak', bevel=0.12)
    for bx in (12.4, 27.2):
        m.prism([(-0.7, 0), (0.7, 0), (0.7, 0.35), (-0.15, 1.0), (-0.7, 1.0)][::-1], 0.3, (bx, sy - 1.45, 0.75), 'wood', bevel=0.06, rot=(0, -math.pi / 2, 0))
    cols = ['red', 'blue', 'yellow', 'green', 'pink', 'teal', 'orange', 'lilac']
    at = 11.6
    for k in range(6):
        w = (0.86, 1.05, 0.72, 0.95, 0.8, 1.0)[k]
        book(m, at, sy, w, (2.3, 2.75, 2.1, 2.55, 2.2, 2.7)[k], cols[k], 0)
        at += w + 0.06
    for k, c in enumerate(('blue', 'red', 'green')):
        block(m, 17.8 + k * 1.85, sy, 1.6, c, (0.12, -0.08, 0.1)[k])
    at = 24.0
    for k in range(4):
        w = (0.95, 0.78, 1.0, 0.85)[k]
        book(m, at, sy, w, (2.6, 2.2, 2.7, 2.35)[k], cols[(k + 4) % 8], 0)
        at += w + 0.06
    # A small plant at the far end
    m.lathe([(0, 0), (0.5, 0), (0.62, 0.9), (0.66, 1.0), (0.55, 1.0), (0, 0.85)], (28.25, sy, 0.9), 'terracotta', seg=30)
    for k in range(9):
        a = TAU * k / 9
        tube(m, curve((28.25, sy + 0.9, 0.9), (28.25 + 0.4 * math.cos(a), sy + 1.9, 0.9 + 0.3 * math.sin(a)), (28.25 + 0.95 * math.cos(a), sy + 1.75 + 0.5 * math.sin(a * 2), 0.9 + 0.5 * math.sin(a))), 0.13, ('green', 'leaf')[k % 2])
    # Bunting
    line = [(29.6 + k * 0.49, Y(9) - 1.15 * math.sin(math.pi * k / 20), 0.5) for k in range(21)]
    tube(m, line, 0.05, 'wood', 'matte', seg=8)
    for k in range(7):
        p = line[2 + k * 3 - (1 if k else 0)] if 2 + k * 3 < 21 else line[-2]
        m.prism([(-0.55, 0), (0, -1.15), (0.55, 0)], 0.1, (p[0], p[1] - 0.02, 0.55), cols[k % 6], 'fabric', bevel=0.03)
    # Back edge of the worktop, the worktop, and its front with the cloth
    m.box(W + 1, 0.8, 0.8, (W / 2, Y(82), 0.5), 'oak', bevel=0.12)
    m.box(W + 1, 6.6, 0.4, (W / 2, Y(117.5), 0.1), DEEP, 'matte', bevel=0)
    for k in range(4):
        for j in range(5):
            x = j * 9.1 + (k % 2) * 4.3 - 1
            m.box(9.0, 1.52, 0.12, (x + 4, Y(94.5 + k * 15.6), 0.3), mix('oak', 'cream', 0.62 + 0.05 * ((j + k) % 3)), 'matte', bevel=0.04)
    m.box(W + 1, 0.75, 1.5, (W / 2, Y(150), 0.9), 'oak', bevel=0.2)
    m.box(W + 1, 4.2, 0.4, (W / 2, Y(170), 0.0), 'oak', 'matte', bevel=0)
    for k in range(20):
        c = 'cream' if k % 2 else 'pink'
        x = 1 + k * 2
        m.prism([(-1.0, 0.0), (1.0, 0.0)] + [(math.cos(a), -0.85 + 0.75 * math.sin(a)) for a in [-math.pi * k / 20 for k in range(21)]], 0.25, (x, Y(152.5), 1.1), c, 'fabric', bevel=0.04)


sr.group('ww_cabinet', light='portrait', cropped=True)
m = sr.model('cabinet', back)
sr.setup_sprite_scene(PX, W, H, angle='front', origin=(0.0, 0.0), outline=False, samples=32)
sr.render_still(m, 'back')
sr.finish()

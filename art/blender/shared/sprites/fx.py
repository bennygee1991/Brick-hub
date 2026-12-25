"""X-11 Effects for every game: paper confetti, a twinkle, a toy cloud, a ring and three music notes."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402


import toybrick as tb  # noqa: E402

FLAT = (math.pi / 2, 0, 0)


def disc(n, r=0.13):
    return [(r * math.cos(math.tau * i / n), r * math.sin(math.tau * i / n)) for i in range(n)]


def rounded(w, h, r, n=5):
    return [(sx * (w / 2 - r) + r * math.cos(math.pi / 2 * (q + i / n)), sy * (h / 2 - r) + r * math.sin(math.pi / 2 * (q + i / n)))
            for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for i in range(n + 1)]


def wave():
    top = [(-0.15 + 0.3 * i / 12, 0.05 * math.sin(i / 12 * math.tau)) for i in range(13)]
    return [(x, y - 0.045) for x, y in top] + [(x, y + 0.045) for x, y in reversed(top)]


PAPER = {'pink': rounded(0.28, 0.16, 0.05), 'yellow': tb.star_points(0.17), 'blue': disc(20), 'green': rounded(0.2, 0.2, 0.06),
         'lilac': wave(), 'orange': [(0.15 * math.cos(math.tau * (k / 3 + 0.25)) + 0.03 * math.cos(math.tau * (k / 3 + 0.25 + j / 9)), 0.15 * math.sin(math.tau * (k / 3 + 0.25)) + 0.03 * math.sin(math.tau * (k / 3 + 0.25 + j / 9))) for k in range(3) for j in (-1, 0, 1)]}


def paper(col):
    def build(m):
        m.prism(PAPER[col], 0.03, (0, 0, 0), col, 'toy', bevel=0.006)
    return build


def twinkle(m):
    pts = []
    for k in range(48):
        r = 0.09 + 0.36 * abs(2 * ((k % 12) / 12) - 1) ** 2.8
        pts.append((math.sin(math.tau * k / 48) * r, math.cos(math.tau * k / 48) * r))
    m.prism(pts[::-1], 0.08, (0, 0, 0), 'butter', 'toy', bevel=0.012)
    m.sphere(0.09, (0, 0, 0.03), 'white', 'toy', seg=16, scale=(1, 1, 0.4))


BALLS = [(0, 0.02, 0.27), (0.25, -0.05, 0.19), (-0.25, -0.04, 0.2), (0.13, 0.19, 0.18), (-0.14, 0.18, 0.17), (0.02, -0.18, 0.17)]


def cloud(m):
    for i, (x, y, r) in enumerate(BALLS):
        with m.node(f'ball_{i}', (x, y, 0)):
            m.sphere(r, (x, y, 0.02 * i), 'cream', 'matte', seg=24)


def swell(m, i, n):
    size = (0.45, 0.8, 1.0, 0.86, 0.6, 0.3)[i]
    apart = (0.4, 0.8, 1.0, 1.2, 1.38, 1.5)[i]
    for k, (x, y, r) in enumerate(BALLS):
        sr.scale(m, f'ball_{k}', size if k else size * (1 if i < 3 else 0.7))
        sr.move(m, f'ball_{k}', (x * (apart - 1), y * (apart - 1) + 0.02 * i, 0))


def ring(r, thick):
    def build(m):
        m.torus(r, thick, (0, 0, 0), 'white', 'toy', seg=48, rseg=12)
    return build


def notes(kind, col):
    def head(m, x, y=-0.24):
        m.sphere(0.125, (x, y, 0), col, 'shiny', seg=24, scale=(1.18, 0.88, 0.7), rot=(0, 0, 0.35))
        m.cyl(0.033, 0.033, 0.5, (x + 0.11, y + 0.27, 0), col, 'shiny', seg=12)

    def build(m):
        if kind == 'one':
            head(m, -0.06)
            m.prism([(0.03, 0.3), (0.25, 0.14), (0.27, 0.0), (0.03, 0.15)], 0.07, (0, 0, 0), col, 'shiny', bevel=0.02)
        elif kind == 'two':
            head(m, -0.24, -0.27)
            head(m, 0.13, -0.2)
            m.prism([(-0.165, 0.27), (0.275, 0.36), (0.275, 0.22), (-0.165, 0.13)], 0.08, (0, 0, 0), col, 'shiny', bevel=0.02)
        else:
            head(m, -0.05)
    return build


FRAME = dict(angle='front', origin=(0.5, 0.5), outline=False)
sr.group('fx')
for col in PAPER:
    p = sr.model('confetti', paper(col))
    sr.setup_sprite_scene(48, 0.4, 0.4, **FRAME)
    sr.render_actions(p, {col: sr.pose(4, lambda m, i, n: sr.turn(m, 'all', ((0, 0.6, 1.15, 2.5)[i], (0, 0.4, 0.2, 0.5)[i], 0.5 * i)))})
p = sr.model('sparkle', twinkle)
sr.setup_sprite_scene(96, 1, 1, **FRAME)
sr.render_actions(p, {'twinkle': sr.pose(6, lambda m, i, n: (sr.scale(m, 'all', (0.25, 0.65, 1.0, 0.85, 0.55, 0.2)[i]), sr.turn(m, 'all', (0, 0, 0.12 * i))), loop=False)})
p = sr.model('puff', cloud)
sr.setup_sprite_scene(160, 1.3, 1.3, **FRAME)
sr.render_actions(p, {'pop': sr.pose(6, swell, loop=False)})
names = []
for i, (r, thick) in enumerate(((0.12, 0.06), (0.24, 0.055), (0.34, 0.042), (0.42, 0.026), (0.47, 0.011))):
    p = sr.model('ring', ring(r, thick))
    sr.setup_sprite_scene(160, 1, 1, **FRAME)
    sr.render_still(p, f'grow_{i:02d}')
    names.append(f'ring_grow_{i:02d}')
sr._g['anims']['ring_grow'] = {'frames': names, 'fps': 12, 'loop': False}
for kind, col in (('one', 'lilac'), ('two', 'teal'), ('three', 'yellow')):
    p = sr.model('note', notes(kind, col))
    sr.setup_sprite_scene(64, 0.84, 0.84, **FRAME)
    sr.render_still(p, kind)
sr.finish()

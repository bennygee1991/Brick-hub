"""X-14 The end of a round: an oak frame for the card, with toy-brick corners (it stretches), a ribbon, a plinth for each
star, and a round window with a sunburst for the child's animal. The page paints the cream inside the frame."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402


def frame(m):
    a = 0.89
    for s in (1, -1):
        m.box(1.7, 0.13, 0.16, (0, s * a, 0), 'oak', 'toy', bevel=0.03, grid=99)
        m.box(0.13, 1.7, 0.16, (s * a, 0, 0), 'oak', 'toy', bevel=0.03, grid=99)
    for x, y, col in ((-1, 1, 'red'), (1, 1, 'blue'), (-1, -1, 'green'), (1, -1, 'yellow')):
        m.box(0.26, 0.26, 0.22, (x * (a - 0.03), y * (a - 0.03), 0.02), col, 'toy', bevel=0.035, grid=99)
        m.cyl(0.075, 0.075, 0.08, (x * (a - 0.03), y * (a - 0.03), 0.15), col, 'toy', seg=28, rot=(math.pi / 2, 0, 0), bevel=0.02)


def ribbon(m):
    for s in (1, -1):
        m.prism([(s * p[0], p[1]) for p in ((1.05, 0.12), (1.68, 0.12), (1.53, -0.09), (1.68, -0.3), (1.05, -0.3))][::s], 0.06, (0, 0, -0.08), 'orange', 'toy', bevel=0.015)
        m.prism([(s * p[0], p[1]) for p in ((1.05, -0.2), (1.3, -0.2), (1.05, -0.3))][::s], 0.07, (0, 0, -0.04), 'brick', 'toy', bevel=0.0)
    m.box(2.6, 0.5, 0.1, (0, 0.06, 0), 'yellow', 'toy', bevel=0.035, grid=99)
    for s in (1, -1):
        m.box(2.44, 0.022, 0.02, (0, 0.06 + s * 0.19, 0.05), 'butter', 'toy', bevel=0.0, grid=99)


def plinth(m):
    m.box(0.92, 0.2, 0.5, (0, 0.1, 0), 'blue', 'toy', bevel=0.04, grid=99)
    m.box(0.8, 0.1, 0.42, (0, 0.24, 0), 'sky', 'toy', bevel=0.03, grid=99)


def window(m):
    R = 0.8
    n = 16
    for i in range(n):
        a, b = math.tau * i / n, math.tau * (i + 1) / n
        k = [(0, 0)] + [(R * math.cos(a + (b - a) * j / 4), R * math.sin(a + (b - a) * j / 4)) for j in range(5)]
        m.prism(k, 0.03, (0, 0, -0.05), 'butter' if i % 2 else 'yellow', 'matte', bevel=0.0)
    m.torus(R, 0.085, (0, 0, 0), 'oak', 'toy', seg=72, rseg=16)
    m.torus(R - 0.085, 0.022, (0, 0, 0.02), 'cream', 'toy', seg=72, rseg=10)


sr.group('results')
FRONT = dict(angle='front', origin=(0.5, 0.5), outline=False)
p = sr.model('results', frame)
sr.setup_sprite_scene(512, 2, 2, **FRONT)
sr.render_still(p, 'card')
p = sr.model('results', ribbon)
sr.setup_sprite_scene(700, 3.5, 0.8, **FRONT)
sr.render_still(p, 'ribbon')
p = sr.model('results', plinth)
sr.setup_sprite_scene(192, 1, 0.42, angle='front_high', origin=(0.5, 0.18), outline=False)
sr.render_still(p, 'plinth')
p = sr.model('results', window)
sr.setup_sprite_scene(384, 1.84, 1.84, **FRONT)
sr.render_still(p, 'window')
sr.finish()

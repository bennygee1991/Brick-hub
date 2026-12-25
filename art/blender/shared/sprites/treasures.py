"""X-03, X-04 and X-05 The heart (full, empty and a gentle beat), the gem in five colours, and the key."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402


def dashes(m, pts, n, r=0.012):
    """A dashed silver line where one will go."""
    pts = pts + pts[:1]
    ends = [0.0]
    for a, b in zip(pts, pts[1:]):
        ends.append(ends[-1] + math.dist(a, b))

    def at(s):
        s %= ends[-1]
        i = next(i for i in range(len(pts) - 1) if ends[i + 1] >= s)
        k = (s - ends[i]) / (ends[i + 1] - ends[i])
        return (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k)
    step = ends[-1] / n
    for d in range(n):
        line = [at(step * d + step * 0.56 * j / 3) for j in range(4)]
        for p in line:
            m.sphere(r, (*p, 0), 'silver', seg=12)
        for p, q in zip(line, line[1:]):
            m.cyl(r, r, math.dist(p, q), ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0), 'silver', seg=12, rot=(0, 0, math.atan2(q[1] - p[1], q[0] - p[0]) - math.pi / 2), caps=False)


H = sr.load('../heart.py')
G = sr.load('../gem.py')
FRAME = dict(tiles_w=0.58, tiles_h=0.58, angle='front', origin=(0.5, 0.5))

sr.group('heart')
heart = sr.model('heart', lambda m: H.heart(m, n=56))
sr.setup_sprite_scene(192, **FRAME)
sr.render_still(heart, 'full')
sr.render_actions(heart, {'beat': sr.pose(6, lambda m, i, n: sr.scale(m, 'all', (1.0, 1.08, 1.13, 1.06, 0.98, 1.0)[i]))}, fps=8)
heart = sr.model('heart', lambda m: dashes(m, H.outline(64, 0.43), 16))
sr.setup_sprite_scene(192, **FRAME, outline=False)
sr.render_still(heart, 'empty')
sr.finish()

sr.group('gem')
for col in ('pink', 'teal', 'lilac', 'green', 'blue'):
    gem = sr.model('gem', lambda m: G.gem(m, col, 'shiny'))
    sr.setup_sprite_scene(128, 0.52, 0.52, angle='front_high', origin=(0.5, 0.14))
    sr.render_still(gem, col)
sr.finish()

sr.group('key')
key = sr.model('key', sr.load('../key.py').build)
sr.setup_sprite_scene(128, 0.6, 0.6, angle='front', origin=(0.5, 0.5))
sr.render_still(key, 'still')
sr.render_actions(key, {'spin': sr.pose(8, lambda m, i, n: sr.turn(m, 'all', (0, math.tau * i / n, 0)))})
sr.finish()

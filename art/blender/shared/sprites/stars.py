"""X-02 The star set: full, empty (a dashed outline) and a 4-frame pop."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402

import toybrick as tb  # noqa: E402

FRAME = dict(tiles_w=0.78, tiles_h=0.78, angle='front', origin=(0.5, 0.48))


def empty(m):
    """A dashed silver line where a star will go."""
    pts = tb.star_points(0.285, round_=8)
    pts.append(pts[0])
    ends = [0.0]
    for a, b in zip(pts, pts[1:]):
        ends.append(ends[-1] + math.dist(a, b))

    def at(s):
        s %= ends[-1]
        i = next(i for i in range(len(pts) - 1) if ends[i + 1] >= s)
        k = (s - ends[i]) / (ends[i + 1] - ends[i])
        return (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k)
    n, r = 20, 0.016
    step = ends[-1] / n
    for d in range(n):
        line = [at(step * d + step * 0.56 * j / 3) for j in range(4)]
        for p in line:
            m.sphere(r, (*p, 0), 'silver', seg=12)
        for p, q in zip(line, line[1:]):
            m.cyl(r, r, math.dist(p, q), ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0), 'silver', seg=12, rot=(0, 0, math.atan2(q[1] - p[1], q[0] - p[0]) - math.pi / 2), caps=False)


sr.group('stars')
star = sr.model('star', lambda m: sr.load('../star.py').build(m, 12))
sr.setup_sprite_scene(256, **FRAME)
sr.render_still(star, 'full')
sr.render_actions(star, {'pop': sr.pose(4, lambda m, i, n: sr.scale(m, 'all', (0.3, 1.2, 0.95, 1.0)[i]), loop=False)})
star = sr.model('star', empty)
sr.setup_sprite_scene(256, **FRAME, outline=False)
sr.render_still(star, 'empty')
sr.finish()

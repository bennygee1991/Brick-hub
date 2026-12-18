"""Burrow Door (the Pebblings' home): a grassy hill with a round green door, a round window, a chimney pipe, a lantern and mushrooms."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    R, H = 3.6, 2.7
    n = m.d(10, 6)
    prof = [(R * math.cos(t), H * math.sin(t)) for t in [k / n * math.pi / 2 for k in range(n + 1)]]
    m.lathe(prof, (0, 0, -0.6), 'grass', mat='matte', seg=32)
    # Bushes round the top
    for i in range(m.d(10, 6)):
        a = (i / 9) * math.pi - math.pi
        m.sphere(0.62, (math.cos(a) * 2.6, 2.0 + math.sin(i) * 0.2, -0.6 - math.sin(a) * 1.2 + 0.4), 'leaf', mat='matte', seg=12, jit=0.12)
    # Stone face round the door
    m.cyl(1.45, 1.5, 0.7, (0, 1.05, 2.3), 'stone', mat='brick', rot=(math.pi / 2, 0, 0), seg=28)
    m.torus(0.86, 0.14, (0, 1.05, 2.68), 'wood', seg=28, rseg=8)
    m.door(0, 2.66, 1.4, 1.05, 'green', frame='wood', round_top=True, panels=False)
    m.box(1.7, 0.12, 0.5, (0, 0.06, 2.95), 'stone', mat='matte')
    # Round window with wood rim and cross bars
    m.cyl(0.42, 0.42, 0.3, (-2.0, 1.25, 2.2), 'stone', mat='matte', rot=(math.pi / 2, 0, 0), seg=20)
    m.torus(0.33, 0.07, (-2.0, 1.25, 2.37), 'wood', seg=20, rseg=6)
    m.cyl(0.3, 0.3, 0.04, (-2.0, 1.25, 2.33), 'glass', mat='glass', rot=(math.pi / 2, 0, 0), seg=20)
    m.box(0.05, 0.6, 0.05, (-2.0, 1.25, 2.38), 'wood', bevel=0.01)
    m.box(0.6, 0.05, 0.05, (-2.0, 1.25, 2.38), 'wood', bevel=0.01)
    # Chimney pipe poking out of the hill
    m.cyl(0.22, 0.22, 1.2, (1.4, 2.9, -1.2), 'slate', seg=14)
    m.cyl(0.3, 0.3, 0.16, (1.4, 3.5, -1.2), 'navy', seg=14)
    m.marker('smoke', (1.4, 3.7, -1.2))
    # Lantern on a post
    m.cyl(0.05, 0.05, 1.5, (1.75, 0.75, 2.9), 'navy', seg=8)
    m.box(0.36, 0.08, 0.36, (1.75, 1.5, 2.9), 'navy', bevel=0.02)
    m.box(0.28, 0.38, 0.28, (1.75, 1.72, 2.9), 'yellow', mat='glow', bevel=0.03)
    m.cone(0.26, 0.2, (1.75, 2.0, 2.9), 'navy', seg=4, smooth=False)
    # Mushrooms, pebbles and flowers
    for (mx, mz, ms, mc) in [(-2.7, 2.3, 1.0, 'red'), (-2.3, 2.7, 0.6, 'red'), (2.6, 2.2, 0.8, 'orange'), (2.9, 1.7, 0.55, 'red')][:m.d(4, 2)]:
        m.cyl(0.08 * ms, 0.1 * ms, 0.35 * ms, (mx, 0.17 * ms, mz), 'cream', seg=10)
        m.sphere(0.25 * ms, (mx, 0.36 * ms, mz), mc, seg=12, scale=(1, 0.6, 1))
    for i in range(m.d(7, 3)):
        a = i * 0.9 - 0.6
        m.sphere(0.12 + (i % 3) * 0.04, (math.sin(a) * 1.4, 0.05, 2.9 + math.cos(a) * 0.4), 'stone', mat='matte', seg=8, scale=(1, 0.5, 1), jit=0.1)
    for i in range(m.d(8, 0)):
        x = -1.2 + i * 0.35
        m.sphere(0.08, (x if abs(x) > 0.8 else x * 3, 0.15, 3.2), ['pink', 'yellow', 'white', 'lilac'][i % 4], seg=8)


tb.run(build, 'burrow')

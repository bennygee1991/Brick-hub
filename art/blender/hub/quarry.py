"""Quarry (Blocks game): stacks of stone toy bricks, a swinging crane, a mine cart on rails and a little shed."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402

STONES = ['#B9AE9A', '#CFC6B4', '#A39882']


def build(m):
    m.box(7.4, 0.14, 5.2, (0, 0.07, 0), 'sand', mat='matte', bevel=0.06)
    # Stone bricks, stacked like toy bricks (with studs on the top ones)
    blocks = [(-2.4, 0, -0.8), (-1.25, 0, -0.6), (-0.1, 0, -0.8), (-1.85, 1, -0.7), (-0.7, 1, -0.7), (-1.25, 2, -0.7)]
    for i, (x, lvl, z) in enumerate(blocks):
        y = 0.14 + lvl * 0.9
        m.box(1.1, 0.9, 1.1, (x, y + 0.45, z), STONES[i % 3], mat='brick', jit=0.05)
        top = not any(b[1] == lvl + 1 and abs(b[0] - x) < 0.7 for b in blocks)
        if top:
            m.studs(x - 0.4, z - 0.4, 3, 3, y + 0.9, STONES[i % 3], mat='matte')
    for (x, z, s) in [(-3.1, 1.0, 0.45), (-2.6, 1.3, 0.35), (0.6, -1.6, 0.5)][:m.d(3, 1)]:
        m.box(s, s * 0.8, s, (x, 0.14 + s * 0.4, z), STONES[1], mat='matte', rot=(0, x, 0), bevel=0.05)
    # Crane: post, cab and a swinging arm with a hook and a stone
    m.box(0.8, 0.3, 0.8, (1.8, 0.29, -1), 'navy')
    for dx in (-0.14, 0.14):
        for dz in (-0.14, 0.14):
            m.box(0.08, 4.3, 0.08, (1.8 + dx, 2.4, -1 + dz), 'orange', bevel=0.02)
    for k in range(m.d(8, 4)):
        y = 0.7 + k * 0.5
        m.box(0.36, 0.05, 0.05, (1.8, y, -0.86), 'orange', rot=(0, 0, 0.6 if k % 2 else -0.6), bevel=0.01)
    with m.node('arm', (1.8, 4.6, -1)):
        m.box(0.9, 0.7, 0.7, (1.8 + 0.2, 4.75, -1), 'yellow')
        m.box(0.5, 0.4, 0.05, (1.8 + 0.25, 4.8, -0.64), 'glass', mat='glass', bevel=0.01)
        m.box(4.2, 0.24, 0.24, (1.8 - 1.4, 5.0, -1), 'orange', bevel=0.04)
        m.box(0.6, 0.5, 0.5, (1.8 + 0.9, 4.95, -1), 'slate')
        m.cyl(0.02, 0.02, 1.5, (1.8 - 2.8, 4.2, -1), 'ink', seg=6)
        m.torus(0.1, 0.03, (1.8 - 2.8, 3.38, -1), 'slate', seg=12, rseg=6)
        m.box(0.6, 0.5, 0.6, (1.8 - 2.8, 3.0, -1), STONES[0], mat='brick')
    # Rails, sleepers and the cart (rolls along z)
    for x in (-0.35, 0.35):
        m.box(0.08, 0.06, 4.4, (3 + x, 0.2, 0.6), 'slate', bevel=0.015, grid=2.0)
    for k in range(m.d(9, 5)):
        m.box(1.0, 0.06, 0.18, (3, 0.15, -1.4 + k * 4.0 / (m.d(9, 5) - 1)), 'wood', mat='plank', bevel=0.015)
    with m.node('cart', (3, 0, 0.6)):
        m.box(1.0, 0.55, 1.2, (3, 0.62, 0.6), 'wood', mat='plank')
        m.box(1.08, 0.1, 1.28, (3, 0.9, 0.6), 'slate', bevel=0.02)
        for x in (-0.42, 0.42):
            for z in (-0.38, 0.38):
                m.cyl(0.15, 0.15, 0.1, (3 + x, 0.32, 0.6 + z), 'ink', rot=(0, 0, math.pi / 2), seg=14)
        for i in range(m.d(3, 1)):
            m.sphere(0.22, (3 - 0.2 + i * 0.2, 0.95, 0.5 + (i % 2) * 0.2), STONES[i % 3], mat='matte', seg=10, jit=0.1)
    # The shed with the door
    m.box(2.0, 1.9, 1.6, (-0.6, 1.09, 1.4), 'oak', mat='plank')
    m.gable_roof(2.0, 1.6, 2.04, 0.8, 'slate', overhang=0.2, z=1.4, x=-0.6)
    m.gable_end(2.0, 2.04, 0.8, 1.4 + 0.72, 'oak', mat='plank')
    m.gable_end(2.0, 2.04, 0.8, 1.4 - 0.72, 'oak', mat='plank')
    m.door(-0.6, 2.22, 0.9, 1.45, 'slate', frame='wood')
    m.window(0.2, 1.3, 2.22, 0.35, 0.4, 'wood', panes=False)
    # Pickaxe and a barrel by the door
    m.barrel(-2.0, 2.2, 'red', h=0.7, r=0.28)
    m.cyl(0.03, 0.03, 1.0, (-1.55, 0.5, 2.35), 'wood', rot=(0, 0, 0.3), seg=6)
    m.box(0.6, 0.08, 0.08, (-1.7, 0.98, 2.35), 'slate', rot=(0, 0, 0.3), bevel=0.02)


tb.run(build, 'quarry')

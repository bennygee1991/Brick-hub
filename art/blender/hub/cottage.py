"""A child's cottage. Door, shutters, roof and chimney cap are 'accent': painted in the owner's colour in game."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
import toybrick as tb  # noqa: E402


def build(m):
    W, D = 4.4, 3.4
    fz = D / 2
    # Stone plinth and cream brick walls
    m.box(W + 0.3, 0.3, D + 0.3, (0, 0.15, 0), 'stone', mat='matte')
    m.box(W, 2.3, D, (0, 0.3 + 1.15, 0), 'cream', mat='brick')
    for x in (-W / 2, W / 2):
        for z in (-fz, fz):
            m.box(0.32, 2.3, 0.32, (x, 1.45, z), 'white')
    m.box(W + 0.2, 0.16, D + 0.2, (0, 2.62, 0), 'white')
    # Roof (owner colour) with gable ends
    m.gable_roof(W, D, 2.7, 1.8, 'white', mat='accent_tile', ridge='white')
    m.gable_end(W, 2.7, 1.8, fz - 0.1, 'cream', mat='brick')
    m.gable_end(W, 2.7, 1.8, -fz + 0.1, 'cream', mat='brick')
    m.window(0, 3.35, fz + 0.02, 0.5, 0.5, 'white', panes=False, sill=False)
    # Chimney with a studded cap
    m.box(0.62, 1.5, 0.62, (1.2, 4.1, -0.5), 'brick_dark', mat='brick')
    m.box(0.8, 0.16, 0.8, (1.2, 4.9, -0.5), 'white', mat='accent')
    m.studs(1.2 - 0.2, -0.5 - 0.2, 2, 2, 4.98, 'white', mat='accent')
    m.marker('smoke', (1.2, 5.1, -0.5))
    # Door and windows with shutters and flower boxes
    m.door(0, fz, 1.1, 1.9, 'white', mat='accent', round_top=False)
    m.box(1.6, 0.12, 0.7, (0, 2.25, fz + 0.32), 'white', rot=(0.25, 0, 0))
    for x in (-1.4, 1.4):
        m.window(x, 1.55, fz, 0.8, 0.8, 'white', shutters='white', shutter_mat='accent')
        m.planter(x, fz + 0.28, 0.9, 'wood', y=0.95) if m.hi else None
    for z in (-0.6, 0.6):
        m.window(W / 2, 1.55, z, 0.7, 0.7, 'white', facing='right')
        m.window(-W / 2, 1.55, z, 0.7, 0.7, 'white', facing='left')
    # Wall lamp by the door
    m.box(0.08, 0.3, 0.12, (0.85, 2.0, fz + 0.06), 'navy')
    m.box(0.2, 0.28, 0.2, (0.85, 1.8, fz + 0.2), 'yellow', mat='glow')
    # Front garden: path, flower beds, picket fence
    for i in range(3):
        m.cyl(0.26, 0.26, 0.06, (0.05 * (-1) ** i, 0.03, fz + 0.75 + i * 0.5), 'stone', mat='matte', seg=12)
    for side in (-1, 1):
        m.box(1.7, 0.16, 0.7, (side * 1.5, 0.08, fz + 1.0), '#6B4A2B', mat='matte', bevel=0.04)
        for i in range(m.d(6, 3)):
            fx = side * (0.85 + i * 0.26)
            m.sphere(0.13, (fx, 0.25, fz + 0.9 + (i % 2) * 0.2), 'leaf', seg=8, jit=0.1)
            m.sphere(0.09, (fx, 0.36, fz + 0.95 + (i % 2) * 0.2), ['pink', 'yellow', 'lilac', 'white'][i % 4], seg=8)
    posts = m.d(13, 7)
    for i in range(posts):
        x = -2.7 + i * 5.4 / (posts - 1)
        if abs(x) < 0.5:
            continue
        m.box(0.12, 0.6, 0.08, (x, 0.3, fz + 1.6), 'white', bevel=0.02)
        m.cone(0.08, 0.12, (x, 0.66, fz + 1.6), 'white', mat='accent', seg=4, smooth=False)
    for y in (0.2, 0.45):
        for s in (-1, 1):
            m.box(2.2, 0.07, 0.05, (s * 1.6, y, fz + 1.55), 'white', bevel=0.015)
    # Post box at the gate
    m.box(0.08, 0.7, 0.08, (-0.75, 0.35, fz + 1.75), 'wood', bevel=0.02)
    m.box(0.36, 0.28, 0.24, (-0.75, 0.82, fz + 1.75), 'red', bevel=0.04)


tb.run(build, 'cottage')

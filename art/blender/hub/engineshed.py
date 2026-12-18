"""Engine Shed (Clickety Junction): a red-brick shed with an arched doorway, rails and a little tank engine nosing out (no face)."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def tank_engine(m, x, z):
    """A small red tank engine facing +z. Trains never have faces."""
    m.box(1.1, 0.2, 1.7, (x, 0.42, z), 'ink', bevel=0.04)
    m.box(1.15, 0.65, 1.0, (x, 0.85, z + 0.3), 'red')
    m.cyl(0.42, 0.42, 1.0, (x, 0.98, z + 0.35), 'red', rot=(math.pi / 2, 0, 0), seg=20)
    m.cyl(0.44, 0.44, 0.08, (x, 0.98, z + 0.86), 'navy', rot=(math.pi / 2, 0, 0), seg=20)
    m.box(1.15, 0.95, 0.65, (x, 1.0, z - 0.45), 'red')
    m.box(1.3, 0.12, 0.85, (x, 1.52, z - 0.45), 'navy')
    m.box(0.55, 0.32, 0.05, (x, 1.15, z - 0.12), 'glass', mat='glass', bevel=0.01)
    m.cyl(0.13, 0.17, 0.5, (x, 1.6, z + 0.6), 'navy', seg=12)
    m.cyl(0.2, 0.2, 0.08, (x, 1.86, z + 0.6), 'navy', seg=12)
    m.sphere(0.16, (x, 1.45, z + 0.2), 'yellow', seg=12)
    m.sphere(0.09, (x, 0.98, z + 0.92), 'yellow', mat='glow', seg=10)
    for s in (-1, 1):
        m.cyl(0.07, 0.07, 0.14, (x + s * 0.38, 0.5, z + 0.92), 'slate', rot=(math.pi / 2, 0, 0), seg=10)
        for dz in (-0.45, 0.0, 0.45):
            m.cyl(0.24, 0.24, 0.1, (x + s * 0.55, 0.32, z + dz), 'ink', rot=(0, 0, math.pi / 2), seg=16)
            m.cyl(0.1, 0.1, 0.12, (x + s * 0.57, 0.32, z + dz), 'red', rot=(0, 0, math.pi / 2), seg=10)
        m.box(0.04, 0.06, 1.0, (x + s * 0.62, 0.32, z), 'slate', bevel=0.01)


def build(m):
    m.box(5.2, 0.25, 4.4, (0, 0.125, 0), 'sand', mat='matte')
    m.box(4.6, 2.6, 3.4, (0, 1.55, -0.3), 'brick_dark', mat='brick')
    for x in (-2.3, 2.3):
        m.box(0.3, 2.6, 0.3, (x, 1.55, 1.4), 'brick', mat='brick')
    m.box(4.8, 0.16, 3.6, (0, 2.9, -0.3), 'cream')
    m.gable_roof(4.6, 3.4, 2.95, 1.2, '#6E3A2A', mat='tile', ridge='navy', z=-0.3)
    m.gable_end(4.6, 2.95, 1.2, 1.3, 'brick_dark', mat='brick')
    m.gable_end(4.6, 2.95, 1.2, -1.9, 'brick_dark', mat='brick')
    m.box(0.9, 0.45, 2.4, (0, 4.35, -0.3), 'navy')
    m.box(1.1, 0.1, 2.6, (0, 4.62, -0.3), 'slate', bevel=0.03)
    m.marker('smoke', (0, 4.8, -0.3))
    # Arched doorway with a cream brick arch
    m.box(2.2, 1.9, 0.1, (0, 1.2, 1.42), 'ink', mat='matte', bevel=0.01)
    m.cyl(1.1, 1.1, 0.1, (0, 2.15, 1.40), 'ink', mat='matte', rot=(math.pi / 2, 0, 0), seg=24)
    m.torus(1.22, 0.14, (0, 2.15, 1.45), 'cream', arc=math.pi, seg=20, rseg=8)
    for x in (-1.22, 1.22):
        m.box(0.28, 1.95, 0.26, (x, 1.2, 1.45), 'cream')
    for x in (-1.75, 1.75):
        m.window(x, 1.9, 1.42, 0.55, 0.8, 'cream', panes=True)
    # Rails out of the door, on sleepers
    for k in range(m.d(6, 4)):
        m.box(1.4, 0.07, 0.22, (0, 0.28, 0.1 + k * 2.4 / (m.d(6, 4) - 1)), 'wood', mat='plank', bevel=0.015)
    for x in (-0.45, 0.45):
        m.box(0.1, 0.08, 3.2, (x, 0.34, 0.9), 'steel', bevel=0.015, grid=2.0)
    m.box(1.6, 0.4, 0.3, (0, 0.45, 2.35), 'red', bevel=0.05)
    with m.node('engine', (0, 0, 1.6)):
        tank_engine(m, 0, 1.6)
    # Coal bunker and a water tower
    m.box(0.9, 0.6, 0.7, (-2.4, 0.55, 1.9), 'slate')
    for i in range(m.d(6, 2)):
        m.sphere(0.14, (-2.6 + (i % 3) * 0.2, 0.9, 1.8 + (i // 3) * 0.2), 'ink', mat='matte', seg=8, jit=0.2)
    for dx in (-0.3, 0.3):
        m.box(0.08, 1.6, 0.08, (2.55 + dx, 1.05, 1.9), 'navy', bevel=0.02)
    m.cyl(0.5, 0.5, 0.7, (2.55, 2.1, 1.9), 'teal', seg=18)
    m.cone(0.56, 0.3, (2.55, 2.6, 1.9), 'navy', seg=18)


tb.run(build, 'engineshed')

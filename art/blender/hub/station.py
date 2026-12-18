"""Brick Town Station: a red-brick station with a clock, a canopy, a platform with a bench and lamp, and the Brainwave Express (no faces)."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    # Platform and track behind the building, along x
    m.box(9.0, 0.4, 2.2, (0, 0.2, -2.6), 'sand', mat='matte')
    m.box(9.0, 0.06, 0.25, (0, 0.43, -3.6), 'yellow', bevel=0.02)
    m.box(10.0, 0.08, 1.6, (0, 0.04, -4.4), '#A08F78', mat='matte', bevel=0.02)
    for z in (-4.0, -4.8):
        m.box(10.0, 0.08, 0.12, (0, 0.13, z), 'steel', bevel=0.02, grid=3.0)
    for i in range(m.d(12, 6)):
        m.box(0.25, 0.06, 1.5, (-4.6 + i * 9.2 / (m.d(12, 6) - 1), 0.08, -4.4), 'wood', mat='plank', bevel=0.015)
    m.bench(-2.6, -2.3, math.pi, 'wood', 'red', w=1.4)
    # Building
    m.box(5.0, 2.6, 3.0, (0, 1.5, 0), 'brick', mat='brick')
    m.box(5.3, 0.2, 3.3, (0, 0.1, 0), 'stone', mat='matte')
    for x in (-2.5, 2.5):
        for z in (-1.5, 1.5):
            m.box(0.3, 2.6, 0.3, (x, 1.5, z), 'cream')
    m.box(5.2, 0.16, 3.2, (0, 2.85, 0), 'cream')
    m.gable_roof(5.0, 3.0, 2.9, 1.3, 'navy', mat='tile', ridge='red')
    m.gable_end(5.0, 2.9, 1.3, 1.4, 'brick', mat='brick')
    m.gable_end(5.0, 2.9, 1.3, -1.4, 'brick', mat='brick')
    # Canopy over the door, on white posts
    m.box(4.2, 0.16, 1.4, (0, 2.55, 2.05), 'red')
    for i in range(m.d(10, 0)):
        m.cone(0.11, 0.14, (-1.9 + i * 0.42, 2.41, 2.73), 'white', seg=6, rot=(math.pi, 0, 0))
    for x in (-1.9, 1.9):
        m.cyl(0.07, 0.07, 2.5, (x, 1.25, 2.6), 'white', seg=10)
    m.door(0, 1.5, 1.2, 2.0, 'blue', frame='cream')
    for x in (-1.6, 1.6):
        m.window(x, 1.5, 1.5, 0.9, 0.9, 'cream')
    for z in (-0.6, 0.6):
        m.window(2.5, 1.5, z, 0.6, 0.8, 'cream', facing='right')
        m.window(-2.5, 1.5, z, 0.6, 0.8, 'cream', facing='left')
    # Clock over the door (the minute hand turns)
    m.cyl(0.6, 0.6, 0.14, (0, 3.4, 1.5), 'yellow', rot=(math.pi / 2, 0, 0), seg=28)
    m.cyl(0.5, 0.5, 0.06, (0, 3.4, 1.58), 'white', rot=(math.pi / 2, 0, 0), seg=28)
    m.box(0.05, 0.36, 0.04, (0, 3.4 + 0.14, 1.63), 'navy', bevel=0.01)
    with m.node('hand_minute', (0, 3.4, 1.66)):
        m.box(0.05, 0.46, 0.04, (0, 3.4 + 0.2, 1.66), 'red', bevel=0.01)
    # The Brainwave Express: engine and a coach, waiting at the platform
    with m.node('train', (0.6, 0.1, -4.4)):
        ox, oy, oz = 0.6, 0.1, -4.4
        m.box(2.2, 1.3, 1.3, (ox, oy + 0.95, oz), 'red')
        m.box(2.5, 0.16, 1.5, (ox, oy + 1.68, oz), 'navy')
        m.box(0.5, 0.45, 1.34, (ox - 0.4, oy + 1.15, oz), 'glass', mat='glass', bevel=0.02)
        m.cyl(0.6, 0.6, 2.0, (ox + 1.9, oy + 0.95, oz), 'green', rot=(0, 0, math.pi / 2), seg=22)
        m.cyl(0.62, 0.62, 0.1, (ox + 2.9, oy + 0.95, oz), 'navy', rot=(0, 0, math.pi / 2), seg=22)
        for bx in (1.4, 2.4):
            m.torus(0.62, 0.04, (ox + bx, oy + 0.95, oz), 'yellow', rot=(0, math.pi / 2, 0), seg=24, rseg=6)
        m.cyl(0.2, 0.26, 0.7, (ox + 2.4, oy + 1.85, oz), 'navy', seg=14)
        m.sphere(0.12, (ox + 2.96, oy + 0.95, oz), 'yellow', mat='glow', seg=10)
        m.box(3.4, 0.2, 1.2, (ox + 0.9, oy + 0.32, oz), 'ink', bevel=0.04)
        for x in (-0.6, 0.6, 1.6, 2.5):
            for z in (-0.62, 0.62):
                m.cyl(0.32, 0.32, 0.14, (ox + x, oy + 0.32, oz + z), 'ink', rot=(math.pi / 2, 0, 0), seg=12)
                if m.hi:
                    m.cyl(0.14, 0.14, 0.16, (ox + x, oy + 0.32, oz + z), 'red', rot=(math.pi / 2, 0, 0), seg=8)
        cx = ox - 2.8
        m.box(2.4, 1.2, 1.3, (cx, oy + 0.9, oz), 'blue')
        m.box(2.6, 0.14, 1.42, (cx, oy + 1.56, oz), 'white')
        for x in (-0.6, 0.6):
            m.box(0.6, 0.5, 1.34, (cx + x, oy + 1.1, oz), 'glass', mat='glass', bevel=0.02)
        m.box(2.42, 0.1, 1.32, (cx, oy + 0.6, oz), 'yellow', bevel=0.02)
        for x in (-0.7, 0.7):
            for z in (-0.62, 0.62):
                m.cyl(0.3, 0.3, 0.14, (cx + x, oy + 0.3, oz + z), 'ink', rot=(math.pi / 2, 0, 0), seg=12)
    m.marker('puff', (3.0, 2.6, -4.4))


tb.run(build, 'station')

"""Dragon Mountain: a craggy peak with a snowy top, a round door with six coin slots, and Ember the dragon asleep on a ledge."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    rock = ['#8E7AA6', '#A795BD', '#7C6A96']
    m.cone(3.4, 5.2, (0, 2.6, -0.6), rock[0], mat='matte', seg=7, smooth=False)
    m.cone(2.2, 3.6, (-2.2, 1.8, -1.2), rock[1], mat='matte', seg=7, smooth=False, rot=(0, 0.4, 0))
    m.cone(1.9, 3.0, (2.4, 1.5, -1.3), rock[2], mat='matte', seg=7, smooth=False, rot=(0, 0.9, 0))
    m.cone(1.2, 1.8, (0, 4.3, -0.6), '#F2EAF6', mat='matte', seg=7, smooth=False)
    m.cone(0.75, 1.1, (-2.2, 3.1, -1.2), '#F2EAF6', mat='matte', seg=7, smooth=False, rot=(0, 0.4, 0))
    # Boulders round the foot
    for i, (x, z, r) in enumerate([(-3.0, 1.2, 0.55), (-2.4, 1.9, 0.4), (2.7, 1.5, 0.5), (3.3, 0.6, 0.6), (-3.5, 0.2, 0.5)][:m.d(5, 3)]):
        m.sphere(r, (x, r * 0.5, z), rock[i % 3], mat='matte', seg=8, scale=(1.2, 0.8, 1), jit=0.08)
    # The door: a stone face, a gold rim and six coin slots
    m.cyl(1.55, 1.7, 0.9, (0, 1.05, 1.9), rock[1], mat='brick', rot=(math.pi / 2, 0, 0), seg=9)
    m.torus(0.95, 0.16, (0, 0.95, 2.42), 'yellow', seg=28, rseg=8)
    m.door(0, 2.44, 1.6, 0.95, '#B9461F', frame='yellow', round_top=True, panels=False)
    for i in range(6):
        a = math.pi * (0.15 + (i / 5) * 0.7)
        m.cyl(0.14, 0.14, 0.1, (math.cos(a) * 1.35, 0.95 + math.sin(a) * 1.35, 2.36), 'yellow', rot=(math.pi / 2, 0, 0), seg=14)
        m.cyl(0.08, 0.08, 0.12, (math.cos(a) * 1.35, 0.95 + math.sin(a) * 1.35, 2.38), 'orange', rot=(math.pi / 2, 0, 0), seg=10)
    m.box(1.8, 0.14, 0.6, (0, 0.07, 2.75), 'stone', mat='matte')
    m.window(-1.65, 2.3, 1.72, 0.45, 0.45, 'plum', panes=False)
    # A ledge, and Ember asleep on it
    m.cyl(1.0, 1.15, 0.3, (1.7, 2.2, 0.5), rock[0], mat='matte', seg=9)
    ex, ey, ez = 1.7, 2.75, 0.6
    with m.node('ember', (ex, ey - 0.4, ez)):
        m.sphere(0.55, (ex, ey, ez), 'orange', seg=16, scale=(1.3, 0.8, 1))
        m.sphere(0.36, (ex + 0.7, ey + 0.05, ez + 0.2), 'orange', seg=14, scale=(1.15, 0.95, 1))
        m.sphere(0.2, (ex + 0.98, ey - 0.02, ez + 0.28), '#FFB347', seg=10)
        for s in (-1, 1):
            m.box(0.12, 0.03, 0.03, (ex + 0.82, ey + 0.08, ez + 0.2 + s * 0.15), 'ink', bevel=0.01, rot=(0, 0.3, 0))
            m.cone(0.08, 0.28, (ex + 0.62 + (s + 1) * 0.08, ey + 0.38, ez + 0.2), '#FFF1C9', seg=8)
        m.prism([(0, 0), (0.8, 0.2), (0.6, -0.2), (0.2, -0.25)], 0.06, (ex - 0.4, ey + 0.45, ez), '#FFB347', rot=(math.pi / 2 - 0.4, 0, 0))
        for k in range(m.d(4, 2)):
            m.cone(0.09, 0.22, (ex - 0.45 + k * 0.28, ey + 0.42, ez - 0.05), 'red', seg=6)
        m.cyl(0.12, 0.04, 0.9, (ex - 0.8, ey - 0.2, ez + 0.35), 'orange', rot=(0, 0.6, 1.3), seg=10)
        for s in (-1, 1):
            m.sphere(0.13, (ex + 0.3, ey - 0.38, ez + s * 0.35), 'orange', seg=8)
    m.marker('zzz', (2.4, 3.3, 0.8))
    # Torches by the door
    for x in (-1.25, 1.25):
        m.cyl(0.05, 0.06, 1.0, (x, 0.5, 2.6), 'wood', seg=8)
        m.cone(0.14, 0.32, (x, 1.12, 2.6), 'orange', mat='glow', seg=8)


tb.run(build, 'mountain')

"""Launch Pad (Comet Couriers): a round pad with a gleaming rocket, a service tower and a parcel depot."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    cx, cz = 0.8, -0.4
    m.cyl(2.6, 2.8, 0.4, (cx, 0.2, cz), 'silver', seg=40)
    m.torus(2.2, 0.08, (cx, 0.42, cz), 'yellow', rot=(math.pi / 2, 0, 0), seg=40, rseg=6)
    for k in range(m.d(8, 4)):
        a = math.tau * k / 8
        m.box(0.5, 0.06, 0.18, (cx + math.cos(a) * 1.6, 0.42, cz + math.sin(a) * 1.6), 'navy', rot=(0, -a, 0), bevel=0.02)
    # Service tower (orange lattice) to one side
    tx, tz = cx + 1.9, cz - 1.0
    for dx in (-0.3, 0.3):
        for dz in (-0.3, 0.3):
            m.box(0.12, 4.2, 0.12, (tx + dx, 2.5, tz + dz), 'orange', bevel=0.02)
    for y in [0.9 + k * 0.7 for k in range(m.d(6, 3))]:
        m.box(0.7, 0.08, 0.08, (tx, y, tz + 0.3), 'orange', bevel=0.02)
        m.box(0.7, 0.08, 0.08, (tx, y, tz - 0.3), 'orange', bevel=0.02)
    m.box(0.9, 0.12, 0.9, (tx, 4.6, tz), 'navy')
    m.box(1.0, 0.1, 0.16, (tx - 0.8, 3.4, tz + 0.2), 'orange', rot=(0, -0.5, 0), bevel=0.02)
    m.sphere(0.12, (tx, 4.8, tz), 'red', mat='glow', seg=8)
    # The rocket (bobs on the pad)
    with m.node('rocket', (cx, 0.4, cz)):
        y0 = 0.4
        m.lathe([(0.0, y0 + 0.35), (0.62, y0 + 0.35), (0.7, y0 + 1.2), (0.66, y0 + 2.6), (0.5, y0 + 3.3), (0.0, y0 + 3.35)], (cx, 0, cz), 'white', seg=24)
        m.lathe([(0.0, y0 + 3.2), (0.52, y0 + 3.2), (0.38, y0 + 3.9), (0.12, y0 + 4.35), (0.0, y0 + 4.45)], (cx, 0, cz), 'purple', seg=24)
        m.cyl(0.4, 0.55, 0.4, (cx, y0 + 0.2, cz), 'slate', seg=20)
        m.torus(0.69, 0.06, (cx, y0 + 1.25, cz), 'purple', rot=(math.pi / 2, 0, 0), seg=28, rseg=6)
        m.cyl(0.3, 0.3, 0.12, (cx, y0 + 2.2, cz + 0.64), 'yellow', rot=(math.pi / 2, 0, 0), seg=20)
        m.cyl(0.22, 0.22, 0.06, (cx, y0 + 2.2, cz + 0.71), 'glass', mat='glass', rot=(math.pi / 2, 0, 0), seg=20)
        for i in range(3):
            a = (i / 3) * math.tau + math.pi / 2
            m.prism([(0, 0), (0.75, -0.25), (0.75, -0.75), (0, -0.4)], 0.1, (cx + math.cos(a) * 0.6, y0 + 1.25, cz + math.sin(a) * 0.6), 'purple', rot=(0, -a, 0))
    # Parcel depot
    m.box(2.4, 2.0, 2.0, (-2.4, 1.0, 0.6), 'lilac', mat='brick')
    m.box(2.7, 0.3, 2.3, (-2.4, 2.15, 0.6), 'plum')
    m.studs(-3.5, 1.65, 6, 1, 2.3, 'plum')
    m.door(-2.4, 1.6, 0.95, 1.5, 'plum', frame='white')
    m.window(-3.2, 1.3, 1.6, 0.3, 0.5, 'white', panes=False)
    m.window(-1.6, 1.3, 1.6, 0.3, 0.5, 'white', panes=False)
    m.box(1.3, 0.3, 0.12, (-2.4, 1.85, 1.68), 'purple', bevel=0.03)
    # Parcels waiting
    for i, (px, py, pz, s) in enumerate([(-1.0, 0, 2.0, 0.45), (-0.55, 0, 2.15, 0.4), (-0.8, 0.45, 2.05, 0.36), (-0.3, 0, 1.75, 0.3)][:m.d(4, 2)]):
        m.box(s, s, s, (px, py + s / 2, pz), 'oak', bevel=0.03, jit=0.08)
        if m.hi:
            m.box(s + 0.01, s + 0.01, 0.06, (px, py + s / 2, pz), 'red', bevel=0.01)
    m.lamp_post(-0.9, 2.9, h=2.0)


tb.run(build, 'launchpad')

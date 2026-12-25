"""C1 Curio the owl guide: one soft round teal egg with a cream-mint tummy, big glossy eyes, a navy cap with a star and
a brass magnifying glass. Built at the size the 3D museum uses (about 1.9 high). The game bends him by turning his parts:
beak, wing_l and wing_r (at the shoulder; the glass is in wing_r) and cap (which blows off)."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _toys import FLAT, mix  # noqa: E402
import toybrick as tb  # noqa: E402

DARK = mix('teal', 'ink', 0.32)


def build(m):
    with m.node('body', (0, 0, 0)):
        # One egg, a little wider low down
        m.lathe([(0, 0.13), (0.26, 0.15), (0.46, 0.27), (0.585, 0.47), (0.63, 0.7), (0.62, 0.92), (0.565, 1.13), (0.45, 1.32), (0.27, 1.45), (0, 1.5)], (0, 0, 0), 'teal', 'toy', seg=26, sharp=80, scale=(1, 1, 0.93))
        m.sphere(0.47, (0, 0.6, 0.21), 'mint', 'matte', seg=20, scale=(0.92, 0.95, 0.96))
        # Three feather chevrons on his tummy
        for x, y in ((-0.15, 0.66), (0.15, 0.66), (0, 0.48)):
            z = 0.21 + 0.47 * 0.96 * math.sqrt(max(0, 1 - (x / 0.43) ** 2 - ((y - 0.6) / 0.446) ** 2)) + 0.004
            m.torus(0.066, 0.022, (x, y + 0.04, z), 'teal', 'matte', seg=10, rseg=5, arc=2.3, rot=(0, 0.35 * x / 0.15, -math.pi / 2 - 1.15))
        for s in (-1, 1):
            # Soft tufts
            m.sphere(0.13, (0.35 * s, 1.39, 0.02), 'teal', 'toy', seg=12, scale=(0.72, 1.45, 0.62), rot=(0, 0, -0.5 * s))
            # Eyes: white, ink, and two sparkles
            m.sphere(0.235, (0.225 * s, 1.03, 0.415), 'white', 'shiny', seg=16, scale=(1, 1.05, 0.7), rot=(0, 0.22 * s, 0))
            m.sphere(0.145, (0.205 * s, 1.025, 0.525), 'ink', 'shiny', seg=13, scale=(1, 1.1, 0.5), rot=(0, 0.18 * s, 0))
            m.sphere(0.047, (0.205 * s + 0.05, 1.095, 0.588), 'white', 'shiny', seg=9, scale=(1, 1, 0.6))
            m.sphere(0.024, (0.205 * s - 0.05, 0.965, 0.594), 'white', 'shiny', seg=7, scale=(1, 1, 0.6))
            m.sphere(0.075, (0.41 * s, 0.8, 0.45), 'pink', 'matte', seg=8, scale=(1.1, 0.72, 0.5), rot=(0, 0.8 * s, 0))
            # Three round toes each
            for d in (-0.105, 0, 0.105):
                m.sphere(0.082, (0.235 * s + d, 0.075, 0.27 + (0.03 if d == 0 else 0)), 'orange', 'toy', seg=7, scale=(0.85, 0.8, 1.45), rot=(0, d * 2.5, 0))
            m.cyl(0.06, 0.07, 0.14, (0.235 * s, 0.15, 0.16), 'orange', 'toy', seg=10, bevel=0)
    with m.node('beak', (0, 0.9, 0.6)):
        m.sphere(0.1, (0, 0.9, 0.62), 'orange', 'toy', seg=14, scale=(0.95, 1.05, 1.1), rot=(0.4, 0, 0))
        m.sphere(0.058, (0, 0.845, 0.665), 'orange', 'toy', seg=10, scale=(0.9, 1.1, 0.9))
    for n, s in (('wing_l', -1), ('wing_r', 1)):
        with m.node(n, (0.56 * s, 1.0, 0)):
            m.sphere(0.32, (0.6 * s, 0.72, 0.02), DARK, 'toy', seg=13, scale=(0.36, 1.18, 0.82), rot=(0, 0, 0.1 * s))
            for k in range(3):
                m.sphere(0.1, (0.625 * s, 0.42 + 0.035 * abs(k - 1), -0.12 + k * 0.125), DARK, 'toy', seg=7, scale=(0.5, 1.15, 0.85))
            if s > 0:
                z = 0.26
                m.cyl(0.034, 0.03, 0.3, (0.68, 0.52, z), 'wood', 'toy', seg=8, bevel=0)
                m.cyl(0.042, 0.042, 0.05, (0.68, 0.36, z), 'yellow', 'metal', seg=12, bevel=0)
                m.torus(0.175, 0.034, (0.68, 0.17, z), 'yellow', 'metal', seg=20, rseg=6)
                m.cyl(0.16, 0.16, 0.016, (0.68, 0.17, z), 'glass', 'shiny', seg=22, rot=FLAT, bevel=0)
                m.sphere(0.03, (0.63, 0.23, z + 0.012), 'white', 'shiny', seg=7, scale=(1, 1.4, 0.3), rot=(0, 0, 0.6))
    with m.node('cap', (0, 1.42, 0.06)):
        m.lathe([(0.365, 0.0), (0.38, 0.06), (0.425, 0.14), (0.42, 0.21), (0.32, 0.285), (0.16, 0.315), (0, 0.32)], (0, 1.38, 0.0), 'navy', 'fabric', seg=22, sharp=60, ends=(True, True))
        m.torus(0.381, 0.016, (0, 1.435, 0), 'yellow', 'toy', seg=22, rseg=4, rot=FLAT)
        # A short soft peak
        n = m.d(12, 8)
        pts = [(0.31 * math.cos(math.pi * k / n), 0.23 * math.sin(math.pi * k / n)) for k in range(n + 1)]
        m.prism(pts, 0.05, (0, 1.395, 0.3), 'navy', 'shiny', bevel=0.018, rot=(math.pi / 2 + 0.22, 0, 0))
        m.star(0.095, 0.05, (0, 1.545, 0.45), 'yellow', 'orange', 'shiny', detail=2, rot=(0.1, 0, 0))


tb.run(build, 'curio', budget=5200)

"""T1 and T2. The plant and animal exhibit toys: friendly, and right enough to learn from."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _toys import FLAT, beads, curve, eye, flower, leaf, pot, smile  # noqa: E402
import toybrick as tb  # noqa: E402


def sunflower(m):
    pot(m, 0, 0, 0.27, 0.32)
    with m.node('sway', (0, 0.3, 0)):
        m.cyl(0.035, 0.045, 0.6, (0, 0.56, 0), 'leaf', seg=9, bevel=0)
        for t, y in ((0.15, 0.45), (2.9, 0.56)):
            leaf(m, 0, y, 0.02, 0.19, t)
        for ring, (n, R, c) in enumerate(((13, 0.3, 'orange'), (13, 0.27, 'yellow'))):
            for i in range(n):
                a = math.tau * (i + ring * 0.5) / n
                m.sphere(0.1, (math.cos(a) * R, 0.92 + math.sin(a) * R, 0.03 + ring * 0.035), c, seg=8, scale=(1.25, 0.62, 0.25), rot=(0, 0, a))
        m.sphere(0.215, (0, 0.92, 0.075), 'wood', 'matte', seg=18, scale=(1, 1, 0.42))
        # Seeds in a sunflower's own spiral
        for i in range(m.d(26, 0)):
            r, a = 0.036 * math.sqrt(i + 0.6), i * 2.39996
            m.sphere(0.018, (math.cos(a) * r, 0.92 + math.sin(a) * r, 0.165 - r * r * 1.1), 'ink' if i % 2 else 'brick_dark', 'matte', seg=5)


def plant_pot(m):
    """A seedling with the front of its pot cut away, so the roots show."""
    m.box(0.95, 0.09, 0.62, (0, 0.045, 0), 'terracotta', 'matte', bevel=0.03)
    for s in (-1, 1):
        m.box(0.08, 0.6, 0.62, (0.435 * s, 0.36, 0), 'terracotta', 'matte', bevel=0.03)
    m.box(0.95, 0.09, 0.09, (0, 0.65, 0.29), 'terracotta', 'matte', bevel=0.03)
    m.box(0.8, 0.52, 0.42, (0, 0.34, -0.05), 'wood', 'matte', bevel=0.02)
    for a in ([(0, 0.6, 0.18), (0.02, 0.45, 0.19), (-0.02, 0.28, 0.19), (0.01, 0.13, 0.18)], [(0, 0.5, 0.18), (0.14, 0.4, 0.19), (0.2, 0.25, 0.18)], [(0, 0.46, 0.18), (-0.14, 0.38, 0.19), (-0.23, 0.22, 0.18)], [(0, 0.34, 0.18), (0.08, 0.25, 0.19), (0.1, 0.15, 0.18)]):
        beads(m, a, 0.022, 'ivory', 'matte', 6, 0.01)
    for x, y in ((-0.3, 0.5), (0.31, 0.45), (-0.32, 0.14), (0.3, 0.12)):
        m.sphere(0.03, (x, y, 0.165), 'sand', 'matte', seg=6)
    with m.node('sway', (0, 0.6, 0)):
        m.cyl(0.028, 0.036, 0.5, (0, 0.84, 0), 'green', seg=8, bevel=0)
        for t, y, s in ((0.2, 0.74, 0.16), (2.95, 0.8, 0.16), (0.5, 0.98, 0.14), (2.6, 1.02, 0.14)):
            leaf(m, 0, y, 0, s, t, 0.6)
        m.sphere(0.06, (0, 1.12, 0), 'green', seg=9, scale=(0.8, 1.3, 0.8))


def bee_flower(m):
    m.cyl(0.42, 0.46, 0.08, (0, 0.04, 0), 'grass', 'matte', seg=20)
    m.cyl(0.03, 0.04, 0.42, (-0.12, 0.28, 0), 'leaf', seg=8, bevel=0)
    leaf(m, -0.12, 0.22, 0, 0.16, 2.8)
    leaf(m, -0.12, 0.16, 0, 0.16, 0.3)
    for i in range(7):
        a = math.tau * i / 7
        m.sphere(0.15, (-0.12 + math.cos(a) * 0.22, 0.5, math.sin(a) * 0.22), 'pink', seg=10, scale=(1.25, 0.28, 0.8), rot=(0, -a, 0.25))
    m.sphere(0.13, (-0.12, 0.53, 0), 'yellow', 'matte', seg=12, scale=(1, 0.5, 1))
    with m.node('hop', (0.06, 0.9, 0)):
        m.sphere(0.23, (0.06, 0.9, 0), 'yellow', 'matte', seg=18, scale=(1.25, 1, 1))
        for x, r in ((-0.1, 0.212), (0.06, 0.226), (0.21, 0.186)):
            m.torus(r, 0.028, (x, 0.9, 0), 'ink', 'matte', seg=20, rseg=6, rot=(0, math.pi / 2, 0))
        m.sphere(0.17, (-0.26, 0.93, 0), 'yellow', 'matte', seg=14)
        for s in (-1, 1):
            m.sphere(0.052, (-0.36, 0.97, 0.085 * s), 'white', 'shiny', seg=10)
            m.sphere(0.033, (-0.4, 0.97, 0.09 * s), 'ink', 'shiny', seg=8)
            m.cyl(0.011, 0.011, 0.14, (-0.33, 1.12, 0.06 * s), 'ink', seg=5, rot=(0.25 * s, 0, 0.35), bevel=0)
            m.sphere(0.026, (-0.355, 1.19, 0.078 * s), 'ink', seg=6)
            m.sphere(0.17, (0.1, 1.16, 0.15 * s), 'glass', 'shiny', seg=10, scale=(0.75, 1, 0.14), rot=(0.75 * s, 0, -0.3))
            m.sphere(0.052, (0.02, 0.69, 0.13 * s), 'orange', 'matte', seg=8, scale=(1.1, 1.25, 0.7))


def tiger(m):
    """Lying down like a proud cat, stripes and all."""
    m.sphere(0.3, (0.08, 0.32, -0.08), 'orange', 'matte', seg=15, scale=(1.35, 0.92, 0.9))
    m.sphere(0.2, (0.08, 0.2, 0.05), 'white', 'matte', seg=10, scale=(1.5, 0.75, 0.9))
    for x in (-0.12, 0.08, 0.28):
        r = 0.272 * math.sqrt(max(0.1, 1 - ((x - 0.08) / 0.41) ** 2))
        m.torus(r, 0.026, (x, 0.325, -0.08), 'ink', 'matte', seg=m.d(12, 9), rseg=4, arc=3.5, rot=(0, math.pi / 2, 0.0))
    for x in (-0.24, 0.0):
        m.sphere(0.1, (x, 0.11, 0.22), 'orange', 'matte', seg=10, scale=(0.95, 0.95, 2.4), rot=(0.12, 0, 0))
        m.sphere(0.085, (x, 0.075, 0.45), 'white', 'matte', seg=10, scale=(1.05, 0.85, 0.8))
    m.sphere(0.16, (0.36, 0.16, 0.08), 'orange', 'matte', seg=12, scale=(1, 0.95, 1.2))
    m.sphere(0.085, (0.36, 0.07, 0.27), 'white', 'matte', seg=10, scale=(1, 0.8, 1.2))
    with m.node('sway', (0.44, 0.28, -0.14)):
        pts = curve(lambda t: (0.44 + 0.2 * math.sin(t * 2.6), 0.24 + 0.62 * t, -0.16 - 0.06 * t), m.d(9, 6))
        beads(m, pts, 0.06, 'orange', 'matte', 7, 0.05)
        for k in (2, 4, 6):
            if k < len(pts):
                m.sphere(0.066, pts[k], 'ink', 'matte', seg=7, scale=(1, 0.42, 1))
        m.sphere(0.068, pts[-1], 'ink', 'matte', seg=9)
    with m.node('nod', (-0.16, 0.52, 0.06)):
        m.sphere(0.32, (-0.18, 0.76, 0.12), 'orange', 'matte', seg=17, scale=(1.08, 0.94, 0.9))
        for s in (-1, 1):
            m.sphere(0.11, (-0.18 + 0.25 * s, 1.02, 0.06), 'orange', 'matte', seg=11, scale=(1, 1, 0.55))
            m.sphere(0.066, (-0.18 + 0.25 * s, 1.02, 0.115), 'pink', 'matte', seg=9, scale=(1, 1, 0.4))
            m.sphere(0.115, (-0.18 + 0.085 * s, 0.66, 0.37), 'white', 'matte', seg=9, scale=(1, 0.8, 0.7))
            # Three stripes on each cheek and one over each eye
            for j, (dy, w) in enumerate(((0.06, 0.1), (-0.03, 0.12), (-0.12, 0.09))):
                m.sphere(w, (-0.18 + 0.292 * s, 0.76 + dy, 0.225 - abs(dy) * 0.25), 'ink', 'matte', seg=5, scale=(0.32, 0.17, 0.72), rot=(0, 0.62 * s, 0.25 * s))
        for x, h in ((-0.09, 0.09), (0, 0.13), (0.09, 0.09)):
            m.sphere(h, (-0.18 + x, 1.0, 0.24 - abs(x) * 0.2), 'ink', 'matte', seg=7, scale=(0.2, 0.62, 0.32), rot=(-0.75, 0, 0))
        eye(m, -0.18 - 0.12, 0.82, 0.375, 0.066, 0.25)
        eye(m, -0.18 + 0.12, 0.82, 0.375, 0.066, 0.25)
        m.sphere(0.046, (-0.18, 0.725, 0.45), 'pink', 'shiny', seg=9, scale=(1.3, 0.85, 0.7))
        smile(m, -0.225, 0.675, 0.452, 0.045)
        smile(m, -0.135, 0.675, 0.452, 0.045)


def monkey(m):
    """Hanging about on a branch by the tail, the way a woolly monkey can."""
    m.cyl(0.4, 0.44, 0.08, (0, 0.04, 0), 'grass', 'matte', seg=18)
    m.cyl(0.05, 0.065, 1.16, (0.42, 0.6, -0.1), 'wood', 'plank', seg=9, bevel=0)
    m.cyl(0.045, 0.055, 0.92, (0.02, 1.15, -0.1), 'wood', 'plank', seg=9, rot=(0, 0, math.pi / 2 + 0.06), bevel=0)
    for x, y in ((0.42, 1.24), (0.27, 1.27), (0.52, 1.18)):
        m.sphere(0.13, (x, y, -0.1), 'leaf', 'matte', seg=9, scale=(1, 0.75, 1))
    with m.node('sway', (0.15, 1.15, -0.1)):
        beads(m, [(0.2, 1.07, -0.02), (0.22, 1.2, -0.03), (0.17, 1.25, -0.1), (0.13, 1.2, -0.17), (0.15, 1.08, -0.16), (0.22, 0.9, -0.12), (0.24, 0.7, -0.1), (0.18, 0.48, -0.1), (0.05, 0.38, -0.08), (-0.08, 0.38, -0.05)], 0.034, 'wood', 'matte', 7, 0.042)
        x0, y0 = -0.08, 0.5
        m.sphere(0.2, (x0, y0 - 0.02, -0.02), 'wood', 'matte', seg=15, scale=(1, 1.08, 0.88))
        m.sphere(0.14, (x0, y0 - 0.03, 0.09), 'peach', 'matte', seg=12, scale=(1, 1.1, 0.7))
        for s in (-1, 1):
            beads(m, [(x0 + 0.15 * s, y0 + 0.1, 0), (x0 + 0.3 * s, y0 + 0.06, 0.05), (x0 + 0.36 * s, y0 + 0.24, 0.07)], 0.05, 'wood', 'matte', 7, 0.045)
            m.sphere(0.062, (x0 + 0.36 * s, y0 + 0.28, 0.07), 'peach', 'matte', seg=9)
            beads(m, [(x0 + 0.1 * s, y0 - 0.17, 0), (x0 + 0.2 * s, y0 - 0.26, 0.12), (x0 + 0.17 * s, y0 - 0.36, 0.13)], 0.055, 'wood', 'matte', 7, 0.045)
            m.sphere(0.068, (x0 + 0.17 * s, y0 - 0.37, 0.17), 'peach', 'matte', seg=9, scale=(0.9, 0.7, 1.3))
            m.sphere(0.1, (x0 + 0.25 * s, y0 + 0.36, 0.02), 'wood', 'matte', seg=10, scale=(0.8, 1, 0.5))
            m.sphere(0.066, (x0 + 0.255 * s, y0 + 0.36, 0.055), 'peach', 'matte', seg=9, scale=(0.8, 1, 0.4))
        m.sphere(0.23, (x0, y0 + 0.36, 0.05), 'wood', 'matte', seg=18, scale=(1, 0.95, 0.92))
        for s in (-1, 1):
            m.sphere(0.115, (x0 + 0.075 * s, y0 + 0.4, 0.185), 'peach', 'matte', seg=11, scale=(1, 1, 0.65))
        m.sphere(0.135, (x0, y0 + 0.28, 0.2), 'peach', 'matte', seg=12, scale=(1.12, 0.8, 0.72))
        eye(m, x0 - 0.075, y0 + 0.41, 0.25, 0.05)
        eye(m, x0 + 0.075, y0 + 0.41, 0.25, 0.05)
        m.sphere(0.022, (x0, y0 + 0.325, 0.3), 'wood', 'matte', seg=6, scale=(1.5, 0.8, 0.7))
        smile(m, x0, y0 + 0.285, 0.294, 0.055)


def hamster(m):
    """Cheeks full of seeds. The cheeks puff."""
    m.cyl(0.46, 0.5, 0.1, (0, 0.05, 0), 'butter', 'matte', seg=20)
    m.sphere(0.36, (0, 0.45, -0.04), 'oak', 'matte', seg=20, scale=(1.05, 1.02, 0.92))
    m.sphere(0.27, (0, 0.38, 0.11), 'cream', 'matte', seg=15, scale=(1, 1.05, 0.75))
    m.sphere(0.32, (0, 0.84, 0.03), 'oak', 'matte', seg=20, scale=(1.08, 0.88, 0.95))
    m.sphere(0.17, (0, 0.76, 0.2), 'cream', 'matte', seg=13, scale=(1.1, 0.85, 0.8))
    for s in (-1, 1):
        m.sphere(0.1, (0.23 * s, 1.1, -0.02), 'oak', 'matte', seg=11, scale=(1, 1, 0.5))
        m.sphere(0.062, (0.23 * s, 1.1, 0.03), 'pink', 'matte', seg=9, scale=(1, 1, 0.4))
        m.sphere(0.075, (0.11 * s, 0.5, 0.33), 'peach', 'matte', seg=9, scale=(0.9, 0.8, 1.1))
        m.sphere(0.1, (0.2 * s, 0.12, 0.26), 'peach', 'matte', seg=10, scale=(0.9, 0.6, 1.4))
    with m.node('swell', (0, 0.74, 0.12)):
        for s in (-1, 1):
            m.sphere(0.155, (0.21 * s, 0.75, 0.16), 'cream', 'matte', seg=13, scale=(1.05, 0.92, 0.9))
            m.sphere(0.05, (0.27 * s, 0.77, 0.275), 'pink', 'matte', seg=8, scale=(1, 0.7, 0.4), rot=(0, 0.6 * s, 0))
    eye(m, -0.125, 0.92, 0.285, 0.056, 0.2)
    eye(m, 0.125, 0.92, 0.285, 0.056, 0.2)
    m.sphere(0.035, (0, 0.83, 0.34), 'pink', 'shiny', seg=8, scale=(1.2, 0.8, 0.8))
    smile(m, -0.036, 0.795, 0.336, 0.036)
    smile(m, 0.036, 0.795, 0.336, 0.036)
    # A sunflower seed, held tight
    m.sphere(0.075, (0, 0.54, 0.4), 'ink', 'matte', seg=9, scale=(0.75, 1.25, 0.5))
    m.sphere(0.05, (0, 0.54, 0.425), 'white', 'matte', seg=7, scale=(0.25, 1.4, 0.4))


def octopus(m):
    """Eight arms, all with suckers."""
    n = 8
    for i in range(n):
        a = math.tau * (i + 0.5) / n
        c, s = math.cos(a), math.sin(a)
        curl = 1 if i % 2 else -1

        def at(t, c=c, s=s, curl=curl):
            r = 0.14 + 0.47 * t
            w = 0.13 * math.sin(t * 4.2) * curl
            y = 0.34 * (1 - t) ** 2 + 0.06 + (0.2 * max(0, t - 0.72) / 0.28 if i % 3 == 0 else 0)
            return (c * r - s * w, y, s * r + c * w)
        beads(m, curve(at, m.d(7, 5)), 0.085, 'pink', 'toy', 6, 0.035)
        for k in range(m.d(4, 0)):
            x, y, z = at(0.4 + k * 0.16)
            m.sphere(0.026, (x + c * 0.03, y + 0.048 - k * 0.004, z + s * 0.03), 'peach', 'toy', seg=5, scale=(1, 0.6, 1))
    with m.node('swell', (0, 0.3, 0)):
        m.sphere(0.36, (0, 0.74, -0.05), 'pink', 'toy', seg=18, scale=(0.96, 1.18, 0.96))
        m.sphere(0.27, (0, 0.42, 0.02), 'pink', 'toy', seg=16, scale=(1, 0.75, 1))
        for x, y, z, r in ((-0.17, 1.0, 0.12, 0.05), (0.2, 0.95, 0.12, 0.042), (0.06, 1.1, 0.09, 0.036), (-0.3, 0.8, 0.02, 0.036)):
            m.sphere(r, (x, y, z), 'peach', 'toy', seg=8, scale=(1, 1, 0.5))
        eye(m, -0.135, 0.68, 0.27, 0.092, 0.2)
        eye(m, 0.135, 0.68, 0.27, 0.092, 0.2)
        smile(m, 0, 0.55, 0.3, 0.06)


def minibeasts(m):
    """A ladybird on a leaf, a snail and a worm, on a mossy log."""
    m.cyl(0.21, 0.21, 1.16, (0, 0.21, -0.05), 'wood', 'plank', seg=16, rot=(0, 0, math.pi / 2), bevel=0.03)
    for s in (-1, 1):
        m.cyl(0.165, 0.165, 0.03, (0.585 * s, 0.21, -0.05), 'oak', 'matte', seg=14, rot=(0, 0, math.pi / 2), bevel=0)
        m.torus(0.085, 0.014, (0.602 * s, 0.21, -0.05), 'wood', 'matte', seg=14, rseg=4, rot=(0, math.pi / 2, 0))
    for x, z, r in ((-0.38, 0.0, 0.14), (0.08, -0.12, 0.16), (0.42, 0.02, 0.12)):
        m.sphere(r, (x, 0.4, z - 0.05), 'grass', 'matte', seg=9, scale=(1.3, 0.35, 0.9))
    # Ladybird: six legs
    with m.node('hop', (0.28, 0.5, 0)):
        m.sphere(0.2, (0.28, 0.55, 0.02), 'red', 'shiny', seg=16, scale=(1, 0.8, 1.1))
        m.torus(0.16, 0.012, (0.28, 0.55, 0.02), 'ink', 'matte', seg=m.d(12, 8), rseg=4, arc=2.6, rot=(-0.27, math.pi / 2, 0))
        m.sphere(0.115, (0.28, 0.54, 0.22), 'ink', 'shiny', seg=12)
        eye(m, 0.235, 0.58, 0.31, 0.036)
        eye(m, 0.325, 0.58, 0.31, 0.036)
        for s in (-1, 1):
            for x, y, z in ((0.1, 0.675, 0.1), (0.105, 0.665, -0.07), (0.16, 0.6, 0.02)):
                m.sphere(0.034, (0.28 + x * s, y, z), 'ink', 'matte', seg=7, scale=(1, 0.6, 1))
            for z in (0.13, 0.02, -0.1):
                m.cyl(0.018, 0.018, 0.14, (0.28 + 0.19 * s, 0.46, z), 'ink', seg=5, rot=(0, 0, 0.8 * s), bevel=0)
    # Snail
    with m.node('sway', (-0.28, 0.42, 0)):
        beads(m, [(-0.02, 0.45, 0.05), (-0.2, 0.46, 0.05), (-0.4, 0.47, 0.05), (-0.5, 0.58, 0.05), (-0.52, 0.7, 0.05)], 0.05, 'sand', 'toy', 9, 0.085)
        m.torus(0.13, 0.095, (-0.24, 0.66, 0.05), 'orange', 'shiny', seg=18, rseg=10)
        m.torus(0.06, 0.075, (-0.24, 0.66, 0.07), 'yellow', 'shiny', seg=14, rseg=8)
        m.sphere(0.05, (-0.24, 0.66, 0.13), 'orange', 'shiny', seg=9)
        for s in (-1, 1):
            m.cyl(0.013, 0.016, 0.17, (-0.535 - 0.012, 0.83, 0.05 + 0.05 * s), 'sand', seg=5, rot=(0.25 * s, 0, 0.1), bevel=0)
            m.sphere(0.042, (-0.555, 0.92, 0.05 + 0.072 * s), 'white', 'shiny', seg=9)
            m.sphere(0.027, (-0.578, 0.925, 0.05 + 0.08 * s), 'ink', 'shiny', seg=7)
    # Worm, popping out of the front of the log
    beads(m, [(-0.02, 0.2, 0.12), (-0.02, 0.21, 0.27), (0.02, 0.28, 0.36), (0.06, 0.4, 0.37), (0.07, 0.48, 0.36)], 0.055, 'pink', 'toy', 9, 0.055)
    m.torus(0.05, 0.014, (0.035, 0.33, 0.365), 'peach', 'toy', seg=12, rseg=5, rot=FLAT)
    eye(m, 0.045, 0.5, 0.405, 0.024)
    eye(m, 0.098, 0.5, 0.405, 0.024)


tb.run_many({'toy_sunflowers': sunflower, 'toy_plants': plant_pot, 'toy_bee-and-flower': bee_flower, 'toy_tigers': tiger, 'toy_monkeys': monkey,
             'toy_hamsters': hamster, 'toy_octopuses': octopus, 'toy_minibeasts': minibeasts}, budget=3600)

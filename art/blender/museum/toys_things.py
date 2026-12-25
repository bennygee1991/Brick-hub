"""T3 to T7. The body, space, science, earth and long-ago toys. None of these things has a face, but for the friendly
skeleton, the senses head and the small toy teddies."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _toys import FLAT, SIDE, beads, crater, curve, eye, flower, pebble, pot, smile  # noqa: E402
import toybrick as tb  # noqa: E402


def stand(m, r=0.44, col='oak'):
    m.cyl(r, r + 0.04, 0.08, (0, 0.04, 0), col, seg=22)


def bone(m, a, b, r=0.034):
    beads(m, [a, b], r, 'white', 'toy', 6)
    m.sphere(r * 1.45, b, 'ivory', 'toy', seg=7)


def skeleton(m):
    """Mr Bones, small: round, smiling, waving, in a red bow tie."""
    stand(m)
    with m.node('sway', (0, 0.08, 0)):
        for s in (-1, 1):
            bone(m, (0.085 * s, 0.4, 0), (0.1 * s, 0.25, 0.02))
            bone(m, (0.1 * s, 0.25, 0.02), (0.1 * s, 0.13, 0))
            m.sphere(0.07, (0.11 * s, 0.11, 0.05), 'white', 'toy', seg=10, scale=(0.9, 0.55, 1.35))
        m.sphere(0.13, (0, 0.42, 0), 'white', 'toy', seg=14, scale=(1.15, 0.62, 0.75))
        for k in range(5):
            m.sphere(0.042, (0, 0.5 + k * 0.055, -0.01), 'ivory', 'toy', seg=9, scale=(1, 0.6, 1))
        for y, r in ((0.55, 0.115), (0.615, 0.14), (0.68, 0.14)):
            m.torus(r, 0.022, (0, y, 0.0), 'white', 'toy', seg=14, rseg=5, rot=FLAT)
        bone(m, (-0.17, 0.72, 0), (0.17, 0.72, 0), 0.026)
        bone(m, (-0.18, 0.71, 0), (-0.27, 0.56, 0.04))
        bone(m, (-0.27, 0.56, 0.04), (-0.23, 0.42, 0.1))
        m.sphere(0.06, (-0.23, 0.39, 0.11), 'white', 'toy', seg=9)
        with m.node('nod', (0.18, 0.71, 0)):
            bone(m, (0.18, 0.71, 0), (0.33, 0.76, 0.02))
            bone(m, (0.33, 0.76, 0.02), (0.36, 0.93, 0.05))
            m.sphere(0.065, (0.365, 0.98, 0.055), 'white', 'toy', seg=10)
            for k in range(3):
                m.sphere(0.03, (0.325 + k * 0.042, 1.045, 0.06), 'white', 'toy', seg=7, scale=(0.8, 1.5, 0.8))
        m.sphere(0.235, (0, 1.02, 0.02), 'white', 'toy', seg=18, scale=(1.06, 0.98, 0.95))
        m.sphere(0.13, (0, 0.88, 0.09), 'white', 'toy', seg=11, scale=(1.1, 0.7, 0.9))
        for s in (-1, 1):
            m.sphere(0.054, (0.092 * s, 1.03, 0.222), 'ink', 'shiny', seg=11, scale=(0.85, 1.25, 0.5))
            m.sphere(0.017, (0.092 * s + 0.018, 1.06, 0.25), 'white', 'shiny', seg=6)
            m.sphere(0.042, (0.165 * s, 0.945, 0.175), 'pink', 'matte', seg=8, scale=(1, 0.6, 0.4), rot=(0, 0.6 * s, 0))
            m.sphere(0.065, (0.07 * s, 0.752, 0.15), 'red', 'toy', seg=8, scale=(1.15, 0.8, 0.5))
        m.sphere(0.03, (0, 0.752, 0.175), 'yellow', 'toy', seg=8)
        m.sphere(0.02, (0, 0.965, 0.25), 'silver', 'toy', seg=7)
        smile(m, 0, 0.918, 0.228, 0.058)


def senses(m):
    """A toy head with a big eye, ear, nose and tongue, and a hand to touch with."""
    stand(m)
    m.cyl(0.13, 0.16, 0.2, (-0.06, 0.17, 0), 'peach', 'matte', seg=14)
    m.sphere(0.36, (-0.06, 0.6, 0), 'peach', 'matte', seg=22, scale=(1, 1.06, 0.92))
    m.sphere(0.375, (-0.06, 0.68, -0.05), 'wood', 'matte', seg=20, scale=(1.02, 0.96, 0.92))
    m.sphere(0.31, (-0.06, 0.62, 0.1), 'peach', 'matte', seg=20, scale=(1, 1, 0.92))
    for s in (-1, 1):
        eye(m, -0.06 + 0.12 * s, 0.7, 0.335, 0.072, 0.25)
        m.torus(0.085, 0.034, (-0.06 + 0.37 * s, 0.6, 0.02), 'peach', 'matte', seg=14, rseg=7, rot=(0, 0.5 * s, 0))
        m.sphere(0.06, (-0.06 + 0.37 * s, 0.6, 0.02), 'pink', 'matte', seg=9, scale=(1, 1, 0.5))
    m.sphere(0.07, (-0.06, 0.585, 0.4), 'peach', 'matte', seg=11, scale=(1, 0.95, 1))
    m.sphere(0.11, (-0.06, 0.45, 0.33), 'brick_dark', 'matte', seg=12, scale=(1.15, 0.62, 0.5))
    with m.node('swell', (-0.06, 0.44, 0.36)):
        m.sphere(0.066, (-0.06, 0.415, 0.385), 'pink', 'shiny', seg=10, scale=(1.1, 1, 0.55))
    with m.node('sway', (0.44, 0.1, 0.12)):
        m.cyl(0.055, 0.06, 0.3, (0.44, 0.23, 0.12), 'teal', 'matte', seg=11, bevel=0)
        m.sphere(0.1, (0.44, 0.46, 0.12), 'peach', 'matte', seg=11, scale=(1, 1.1, 0.55))
        for k in range(4):
            m.sphere(0.034, (0.372 + k * 0.045, 0.615 - abs(k - 1.5) * 0.016, 0.12), 'peach', 'matte', seg=7, scale=(0.75, 2.2, 0.8))
        m.sphere(0.036, (0.33, 0.49, 0.12), 'peach', 'matte', seg=7, scale=(0.8, 1.9, 0.8), rot=(0, 0, 0.75))


def food_plate(m):
    """A tilted plate with something for every job."""
    m.box(0.9, 0.08, 0.6, (0, 0.04, -0.05), 'oak', bevel=0.03)
    m.box(0.5, 0.5, 0.07, (0, 0.28, -0.27), 'oak', bevel=0.03, rot=(-0.3, 0, 0))
    t = -0.33                        # leaning back, so the food can be seen
    c, s = math.cos(t), math.sin(t)

    def on(x, y, z):                 # x, y on the plate, z out from it
        return (x, 0.63 + y * c - z * s, -0.02 + y * s + z * c)
    face = (math.pi / 2 + t, 0, 0)
    m.cyl(0.56, 0.5, 0.06, on(0, 0, 0), 'white', 'shiny', seg=32, rot=face, bevel=0.02)
    m.torus(0.5, 0.032, on(0, 0, 0.04), 'sky', 'shiny', seg=32, rseg=6, rot=(t, 0, 0))
    # Broccoli and a carrot
    m.cyl(0.05, 0.06, 0.18, on(-0.24, 0.14, 0.1), 'mint', 'matte', seg=9, rot=(t, 0, 0), bevel=0)
    for x, y, z, r in ((-0.33, 0.27, 0.12, 0.088), (-0.17, 0.28, 0.12, 0.088), (-0.25, 0.34, 0.12, 0.1), (-0.25, 0.27, 0.17, 0.088)):
        m.sphere(r, on(x, y, z), 'leaf', 'matte', seg=9)
    # Bread
    m.box(0.27, 0.2, 0.08, on(0.22, 0.2, 0.09), 'oak', 'matte', bevel=0.03, rot=(t, 0, 0))
    m.sphere(0.155, on(0.22, 0.31, 0.09), 'oak', 'matte', seg=12, scale=(1, 0.55, 0.3), rot=(t, 0, 0))
    m.box(0.21, 0.19, 0.03, on(0.22, 0.215, 0.125), 'ivory', 'matte', bevel=0.02, rot=(t, 0, 0))
    # Egg
    m.sphere(0.17, on(0.22, -0.19, 0.055), 'white', 'shiny', seg=14, scale=(1.1, 0.95, 0.24), rot=(t, 0, 0))
    m.sphere(0.075, on(0.22, -0.18, 0.09), 'orange', 'shiny', seg=11, scale=(1, 1, 0.65), rot=(t, 0, 0))
    # Cheese with holes
    tri = [(-0.17, -0.09), (0.16, -0.09), (0.16, 0.06)]
    m.prism(tri, 0.13, on(-0.22, -0.12, 0.1), 'yellow', bevel=0.02, rot=(t, 0, 0))
    for x, y, r in ((-0.12, -0.16, 0.028), (-0.2, -0.17, 0.022)):
        m.sphere(r, on(x, y, 0.165), 'orange', seg=8, scale=(1, 1, 0.4), rot=(t, 0, 0))
    # An apple to go with it, on its own
    with m.node('hop', (0.4, 0.08, 0.2)):
        m.sphere(0.13, (0.4, 0.2, 0.2), 'red', 'shiny', seg=14, scale=(1.05, 0.95, 1.05))
        m.cyl(0.014, 0.014, 0.08, (0.4, 0.34, 0.2), 'wood', seg=5, rot=(0, 0, -0.2), bevel=0)
        m.sphere(0.05, (0.45, 0.35, 0.2), 'green', seg=7, scale=(1.3, 0.25, 0.7), rot=(0, 0, 0.4))


def moon(m):
    """The Moon on a stand, with its own craters. A night shade slides round it to make the phases."""
    stand(m, 0.36, 'purple')
    m.cyl(0.045, 0.06, 0.16, (0, 0.14, 0), 'silver', 'metal', seg=12, bevel=0)
    m.torus(0.5, 0.026, (0, 0.72, 0), 'silver', 'metal', seg=30, rseg=6, arc=math.pi, rot=(0, math.pi / 2, math.pi))
    with m.node('turn', (0, 0.7, 0)):
        m.sphere(0.46, (0, 0.7, 0), 'ivory', 'matte', seg=26)
        for la, lo, r in ((0.45, 0.1, 0.12), (0.1, -0.65, 0.09), (-0.35, 0.35, 0.14), (0.15, 0.75, 0.07), (-0.6, -0.35, 0.08), (0.75, -0.5, 0.07), (-0.1, 1.5, 0.11), (0.4, 2.4, 0.13), (-0.35, 3.1, 0.12), (0.2, 4.0, 0.1), (-0.2, -1.4, 0.09)):
            d = (math.cos(la) * math.sin(lo), math.sin(la), math.cos(la) * math.cos(lo))
            crater(m, (0, 0.7, 0), 0.46, d, r, 'sand', 'cream')


def planets(m):
    """The Sun and its eight planets on wires, in the right order. (Sizes and gaps are squeezed to fit a toy.)"""
    stand(m, 0.42, 'purple')
    m.cyl(0.035, 0.05, 0.62, (0, 0.38, 0), 'silver', 'metal', seg=10, bevel=0)
    m.sphere(0.17, (0, 0.78, 0), 'yellow', 'glow', seg=18)
    P = [('steel', 0.032), ('butter', 0.05), ('blue', 0.053), ('brick', 0.041), ('oak', 0.122), ('sand', 0.098), ('sky', 0.074), ('blue', 0.071)]
    A = [0.5, 2.4, 4.2, 5.9, 2.0, 0.15, 3.35, 5.0]
    with m.node('turn', (0, 0.78, 0)):
        for k, ((c, r), a) in enumerate(zip(P, A)):
            R = 0.215 + k * 0.058 + (0.02 if k > 3 else 0)
            y = 0.78 + (0.18 - k * 0.045)
            x, z = math.cos(a) * R, math.sin(a) * R * 0.95
            beads(m, [(0, 0.66 - k * 0.022, 0), (x, 0.66 - k * 0.022, z), (x, y, z)], 0.0085, 'silver', 'metal', 5)
            m.sphere(r, (x, y, z), c, 'shiny', seg=13)
            if k == 2:
                m.sphere(r * 0.72, (x + 0.01, y + 0.012, z + 0.018), 'green', 'shiny', seg=8, scale=(0.9, 0.8, 0.8))
            if k == 4:
                for dy in (-0.045, 0.0, 0.045):
                    m.torus(math.sqrt(r * r - dy * dy) - 0.004, 0.01, (x, y + dy, z), 'brick' if dy else 'cream', 'shiny', seg=16, rseg=5, rot=FLAT)
            if k == 5:
                m.torus(0.165, 0.022, (x, y, z), 'oak', 'shiny', seg=22, rseg=4, rot=(math.pi / 2 - 0.35, 0, 0))


def torch_teddy(m):
    """A torch shining on a small teddy, who makes a shadow."""
    m.box(1.15, 0.08, 0.7, (0, 0.04, 0), 'blue', bevel=0.03)
    m.sphere(0.24, (0.36, 0.087, -0.1), 'navy', 'matte', seg=16, scale=(1.25, 0.04, 0.8))
    with m.node('nod', (-0.36, 0.3, 0.02)):
        m.cyl(0.03, 0.05, 0.28, (-0.36, 0.2, 0.02), 'slate', seg=10, bevel=0)
        m.cyl(0.095, 0.095, 0.3, (-0.42, 0.44, 0.02), 'red', 'shiny', seg=16, rot=(0, 0, -math.pi / 2 - 0.12), bevel=0.02)
        m.cyl(0.165, 0.1, 0.16, (-0.19, 0.415, 0.02), 'yellow', 'shiny', seg=18, rot=(0, 0, -math.pi / 2 - 0.12), bevel=0.02)
        m.sphere(0.145, (-0.112, 0.405, 0.02), 'butter', 'glow', seg=14, scale=(0.3, 1, 1))
        m.sphere(0.035, (-0.43, 0.545, 0.02), 'white', 'shiny', seg=8, scale=(1.3, 0.6, 1))
    with m.node('hop', (0.24, 0.08, 0.02)):
        x = 0.24
        m.sphere(0.19, (x, 0.3, 0), 'wood', 'matte', seg=15, scale=(1, 1.05, 0.88))
        m.sphere(0.12, (x, 0.29, 0.1), 'peach', 'matte', seg=11, scale=(1, 1.1, 0.6))
        m.sphere(0.19, (x, 0.62, 0.02), 'wood', 'matte', seg=16, scale=(1.05, 0.95, 0.92))
        m.sphere(0.088, (x, 0.575, 0.16), 'peach', 'matte', seg=10, scale=(1.15, 0.85, 0.8))
        m.sphere(0.03, (x, 0.605, 0.225), 'ink', 'shiny', seg=8, scale=(1.3, 0.85, 0.7))
        for s in (-1, 1):
            m.sphere(0.075, (x + 0.15 * s, 0.78, 0), 'wood', 'matte', seg=10, scale=(1, 1, 0.6))
            m.sphere(0.043, (x + 0.15 * s, 0.78, 0.034), 'peach', 'matte', seg=8, scale=(1, 1, 0.5))
            m.sphere(0.027, (x + 0.07 * s, 0.665, 0.175), 'ink', 'shiny', seg=7)
            m.sphere(0.075, (x + 0.12 * s, 0.13, 0.12), 'wood', 'matte', seg=10, scale=(0.95, 0.95, 1.25))
            m.sphere(0.066, (x + 0.2 * s, 0.38, 0.05), 'wood', 'matte', seg=9, scale=(0.9, 1.55, 0.9), rot=(0, 0, 0.6 * s))
        m.sphere(0.05, (x, 0.455, 0.15), 'teal', seg=8, scale=(1.6, 0.8, 0.6))


def magnets(m):
    """A big horseshoe magnet with paper clips hanging on, and two bar magnets."""
    m.box(1.1, 0.08, 0.7, (0, 0.04, 0), 'silver', bevel=0.03)
    # A frame to hang it from
    for s in (-1, 1):
        m.cyl(0.035, 0.045, 1.0, (0.47 * s, 0.56, -0.2), 'oak', seg=9, bevel=0)
    m.cyl(0.035, 0.035, 1.04, (0, 1.08, -0.2), 'oak', seg=9, rot=SIDE, bevel=0)
    with m.node('sway', (0, 1.08, -0.1)):
        m.torus(0.05, 0.017, (0, 1.06, -0.16), 'navy', 'metal', seg=12, rseg=5, rot=(0, math.pi / 2, 0))
        m.torus(0.23, 0.095, (0, 0.76, -0.1), 'red', 'shiny', seg=22, rseg=12, arc=math.pi)
        for s in (-1, 1):
            m.cyl(0.095, 0.095, 0.2, (0.23 * s, 0.67, -0.1), 'red' if s < 0 else 'blue', 'shiny', seg=14, bevel=0)
            m.cyl(0.098, 0.098, 0.1, (0.23 * s, 0.52, -0.1), 'silver', 'metal', seg=14, bevel=0.012)
            for k, (dx, dz) in enumerate(((-0.05, 0.03), (0.05, -0.02), (0.0, 0.06))):
                x, z = 0.23 * s + dx, -0.1 + dz
                m.torus(0.03, 0.0075, (x, 0.44, z), 'slate', 'metal', seg=9, rseg=4, rot=(0, k * 0.9, 0))
                m.torus(0.03, 0.0075, (x, 0.39, z), 'slate', 'metal', seg=9, rseg=4, rot=(0, k * 0.9, 0))
    for x, z, a in ((-0.2, 0.2, 0.15), (0.3, 0.2, -0.2)):
        c, s = math.cos(a), math.sin(a)
        for k, col in ((-1, 'red'), (1, 'blue')):
            m.box(0.18, 0.09, 0.11, (x + 0.09 * k * c, 0.125, z - 0.09 * k * s), col, 'shiny', bevel=0.02, rot=(0, a, 0))


def materials(m):
    """An open box with wood, glass, metal, cloth and plastic."""
    m.box(1.0, 0.08, 0.66, (0, 0.1, 0), 'oak', 'plank', bevel=0.02)
    for s in (-1, 1):
        m.box(1.0, 0.3, 0.06, (0, 0.24, 0.31 * s), 'oak', 'plank', bevel=0.02)
        m.box(0.06, 0.3, 0.66, (0.49 * s, 0.24, 0), 'oak', 'plank', bevel=0.02)
        for z in (-1, 1):
            m.sphere(0.05, (0.42 * s, 0.045, 0.25 * z), 'wood', seg=8)
    m.box(0.24, 0.24, 0.24, (-0.31, 0.46, -0.08), 'wood', 'plank', bevel=0.03, rot=(0.1, 0.4, 0.12))
    m.sphere(0.14, (-0.06, 0.44, 0.12), 'sky', 'jelly', seg=16)
    m.sphere(0.03, (-0.1, 0.51, 0.215), 'white', 'shiny', seg=7)
    # A spoon standing up
    m.cyl(0.021, 0.026, 0.5, (0.02, 0.62, -0.16), 'silver', 'metal', seg=8, rot=(0, 0, -0.12), bevel=0)
    m.sphere(0.105, (0.062, 0.95, -0.16), 'silver', 'metal', seg=13, scale=(0.8, 1.15, 0.3), rot=(0, 0, -0.12))
    # Cloth over the edge
    n = m.d(10, 6)
    V, F = [], []
    path = [(0.52, 0.16, 0.0), (0.545, 0.3, 0.0), (0.53, 0.42, 0.0), (0.42, 0.435, 0.0), (0.3, 0.4, 0.0), (0.24, 0.36, 0.0)]
    for i, (x, y, _) in enumerate(path):
        for j in range(n + 1):
            t = j / n
            V.append((x + 0.02 * math.sin(t * 14 + i), y + 0.012 * math.sin(t * 14), -0.16 + 0.33 * t))
    for i in range(len(path) - 1):
        for j in range(n):
            q = [i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j]
            F += [q[::-1]]
    m.strip(V, F, 'pink', 'fabric')
    m.strip([(x - 0.01, y - 0.012, z) for x, y, z in V], [f[::-1] for f in F], 'pink', 'fabric')
    # A plastic duck
    with m.node('hop', (0.28, 0.42, 0.02)):
        m.sphere(0.15, (0.29, 0.53, 0.02), 'yellow', 'shiny', seg=14, scale=(1.2, 0.85, 0.95))
        m.sphere(0.06, (0.45, 0.6, 0.02), 'yellow', 'shiny', seg=8, scale=(1.2, 0.8, 0.9), rot=(0, 0, 0.5))
        m.sphere(0.11, (0.19, 0.72, 0.02), 'yellow', 'shiny', seg=13)
        m.sphere(0.045, (0.085, 0.71, 0.02), 'orange', 'shiny', seg=8, scale=(1.2, 0.6, 1))
        for s in (-1, 1):
            m.sphere(0.02, (0.115, 0.755, 0.02 + 0.066 * s), 'ink', 'shiny', seg=7)


def rocks(m):
    """Three sorts of rock, and a real spiral ammonite."""
    m.box(1.1, 0.1, 0.72, (0, 0.05, 0), 'oak', 'plank', bevel=0.03)
    # Granite: speckled
    m.sphere(0.23, (-0.31, 0.27, -0.08), 'steel', 'matte', seg=9, scale=(1.05, 0.85, 0.95), jit=0.12)
    for i in range(m.d(22, 6)):
        a, b = i * 2.4, -0.25 + (i % 11) * 0.11
        d = (math.cos(a) * math.cos(b), math.sin(b), math.sin(a) * math.cos(b))
        m.sphere(0.026, (-0.31 + d[0] * 0.225, 0.27 + d[1] * 0.186, -0.08 + d[2] * 0.205), ('ink', 'white', 'pink')[i % 3], 'matte', seg=5)
    # Sandstone: layers laid down one by one
    for k, (c, w) in enumerate((('brick', 0.42), ('sand', 0.4), ('oak', 0.38), ('butter', 0.33), ('brick', 0.27))):
        m.box(w, 0.075, w * 0.75, (0.33, 0.137 + k * 0.071, -0.12), c, 'matte', bevel=0.022, rot=(0, 0.12 * (k % 2), 0))
    # Chalk pebbles
    for x, z, r in ((-0.38, 0.23, 0.075), (-0.24, 0.26, 0.055), (0.42, 0.22, 0.065)):
        pebble(m, r, (x, 0.1 + r * 0.7, z), 'white')
    # The ammonite, standing up in the middle
    with m.node('sway', (0.02, 0.1, 0.12)):
        n, turns = m.d(64, 26), 2.6
        R = lambda t: 0.262 * math.exp(-0.64 * turns * t)  # noqa: E731
        pts = [(0.02 + math.cos(-0.5 + t * math.tau * turns) * R(t), 0.46 + math.sin(-0.5 + t * math.tau * turns) * R(t), 0.12) for t in [i / n for i in range(n + 1)]]
        ribs = 0.07 if m.hi else 0           # every other step stands proud: the ribs of the shell
        beads(m, pts, lambda t: 0.325 * R(t) * (1 + ribs * (1 if round(t * n) % 2 else -1)), 'sand', 'matte', 9)
        m.box(0.3, 0.07, 0.2, (0.02, 0.12, 0.12), 'stone', 'matte', bevel=0.025)


def weather(m):
    """A weather house: out comes the Sun on one side, or the rain cloud on the other."""
    m.box(1.06, 0.1, 0.66, (0, 0.05, 0), 'grass', 'matte', bevel=0.03)
    m.box(0.8, 0.5, 0.4, (0, 0.35, -0.08), 'cream', bevel=0.03)
    m.prism([(-0.4, 0.59), (0.4, 0.59), (0, 0.98)], 0.4, (0, 0, -0.08), 'cream', bevel=0.02)
    for s in (-1, 1):
        m.box(0.68, 0.07, 0.56, (0.235 * s, 0.81, -0.08), 'brick', 'tile', bevel=0.02, rot=(0, 0, -0.77 * s))
        arch = [(0.12 * math.cos(a), 0.18 + 0.12 * math.sin(a)) for a in [math.pi * k / 10 for k in range(11)]]
        m.prism([(-0.12, 0), (0.12, 0), *arch], 0.03, (0.2 * s, 0.11, 0.125), 'ink', 'matte', bevel=0)
    m.cyl(0.07, 0.07, 0.03, (0, 0.74, 0.125), 'glass', 'shiny', seg=14, rot=FLAT, bevel=0)
    m.torus(0.075, 0.018, (0, 0.74, 0.135), 'wood', seg=16, rseg=6)
    with m.node('turn', (0, 0.12, 0.05)):
        m.box(0.62, 0.035, 0.1, (0, 0.12, 0.2), 'wood', bevel=0.012)
        m.cyl(0.012, 0.012, 0.14, (-0.24, 0.2, 0.22), 'wood', seg=6, bevel=0)
        m.sphere(0.092, (-0.24, 0.35, 0.22), 'yellow', 'glow', seg=13, scale=(1, 1, 0.6))
        for k in range(8):
            a = math.tau * k / 8
            m.sphere(0.028, (-0.24 + math.cos(a) * 0.125, 0.35 + math.sin(a) * 0.125, 0.22), 'orange', seg=6, scale=(1.4, 0.8, 0.7), rot=(0, 0, a))
        m.cyl(0.012, 0.012, 0.14, (0.24, 0.2, 0.22), 'wood', seg=6, bevel=0)
        for x, y, r in ((0.17, 0.38, 0.062), (0.24, 0.41, 0.082), (0.32, 0.38, 0.062), (0.245, 0.365, 0.066)):
            m.sphere(r, (x, y, 0.22), 'white', seg=10, scale=(1, 0.9, 0.75))
        for x, y in ((0.18, 0.285), (0.31, 0.285), (0.29, 0.22)):
            m.sphere(0.019, (x, y, 0.235), 'blue', 'shiny', seg=6, scale=(0.8, 1.5, 0.8))


def seasons(m):
    """One tree, a quarter for each season."""
    for k, (c, a) in enumerate((('grass', 0), ('leaf', 1), ('oak', 2), ('white', 3))):
        q = [(0, 0)] + [(0.5 * math.cos(t), 0.5 * math.sin(t)) for t in [a * math.pi / 2 + math.pi / 2 * i / 7 for i in range(8)]]
        m.prism(q, 0.09, (0, 0.045, 0), c, 'matte', bevel=0.012, rot=(math.pi / 2, 0, 0))
    with m.node('turn', (0, 0.09, 0)):
        m.cyl(0.055, 0.09, 0.5, (0, 0.33, 0), 'wood', 'matte', seg=11, bevel=0)
        for k, a in enumerate([math.pi / 4 + k * math.pi / 2 for k in range(4)]):
            x, z = math.cos(a), math.sin(a)
            beads(m, [(0, 0.42, 0), (x * 0.2, 0.66, z * 0.2), (x * 0.27, 0.9, z * 0.27)], 0.042, 'wood', 'matte', 7, 0.022)
            beads(m, [(x * 0.2, 0.66, z * 0.2), (x * 0.34, 0.74, z * 0.34)], 0.028, 'wood', 'matte', 6, 0.016)
            col = ('green', 'leaf', 'orange', None)[k]
            if col:
                for j, (dx, dy, dz, r) in enumerate(((0, 0, 0, 0.19), (0.11, 0.17, -0.08, 0.15), (-0.11, 0.18, 0.09, 0.15), (0, 0.3, 0, 0.13))):
                    m.sphere(r, (x * 0.25 + dx * 0.8, 0.78 + dy, z * 0.25 + dz * 0.8), col, 'matte', seg=11)
                if k in (0, 2) and m.hi:       # spring blossom, autumn's red leaves
                    for j in range(9):
                        dx, dy, dz, r = ((0, 0, 0, 0.19), (0.11, 0.17, -0.08, 0.15), (-0.11, 0.18, 0.09, 0.15), (0, 0.3, 0, 0.13))[j % 4]
                        b, e = a + (j - 4) * 0.42, 0.15 + (j % 3) * 0.28
                        m.sphere(0.036, (x * 0.25 + dx * 0.8 + math.cos(b) * math.cos(e) * r, 0.78 + dy + math.sin(e) * r, z * 0.25 + dz * 0.8 + math.sin(b) * math.cos(e) * r), 'pink' if k == 0 else 'red', 'matte', seg=6)
            else:                              # winter: bare, with snow along the branches
                beads(m, [(x * 0.22, 0.78, z * 0.22), (x * 0.2 - 0.13 * z, 0.98, z * 0.2 + 0.13 * x)], 0.026, 'wood', 'matte', 6, 0.014)
                for px, py, pz in ((x * 0.27, 0.93, z * 0.27), (x * 0.35, 0.765, z * 0.35), (x * 0.2 - 0.13 * z, 1.0, z * 0.2 + 0.13 * x)):
                    m.sphere(0.052, (px, py, pz), 'white', 'matte', seg=8, scale=(1.2, 0.6, 1.2))


def soil_jar(m):
    """A jar of soil with its layers, and a toy worm looking out of the top."""
    m.cyl(0.42, 0.44, 0.06, (0, 0.03, 0), 'oak', seg=22)
    y = 0.07
    for c, h in (('steel', 0.18), ('sand', 0.23), ('wood', 0.27), ('brick_dark', 0.09)):
        m.cyl(0.355, 0.355, h, (0, y + h / 2, 0), c, 'matte', seg=24, bevel=0.012)
        y += h
    for i in range(m.d(9, 4)):                 # stones in the subsoil
        a = 0.4 + i * 0.68
        m.sphere(0.033 + (i % 3) * 0.008, (math.sin(a) * 0.35, 0.32 + (i % 2) * 0.09, math.cos(a) * 0.35), 'stone', 'matte', seg=7, scale=(1, 0.8, 0.6), rot=(0, a, 0))
    for i in range(m.d(11, 5)):                # leaves on top
        a, r = i * 2.4, 0.08 + (i % 4) * 0.07
        m.sphere(0.075, (math.sin(a) * r, y + 0.012, math.cos(a) * r), ('orange', 'brick', 'oak')[i % 3], 'matte', seg=7, scale=(1.2, 0.18, 0.65), rot=(0.15, a, 0.1))
    for a in (-0.5, 0.35):                     # roots down the side of the glass
        beads(m, [(math.sin(a) * 0.35, 0.76, math.cos(a) * 0.35), (math.sin(a + 0.06) * 0.358, 0.65, math.cos(a + 0.06) * 0.358), (math.sin(a - 0.03) * 0.358, 0.54, math.cos(a - 0.03) * 0.358)], 0.014, 'ivory', 'matte', 5, 0.007)
    m.torus(0.385, 0.03, (0, 0.97, 0), 'teal', 'shiny', seg=26, rseg=7, rot=FLAT)
    for k in range(4):                         # the jar's edges: chunky glass bars, so you can always see in
        a = math.pi / 4 + k * math.pi / 2
        m.cyl(0.02, 0.02, 0.9, (math.sin(a) * 0.385, 0.51, math.cos(a) * 0.385), 'glass', 'shiny', seg=7, bevel=0)
    for x in (-0.18, 0.02, 0.2):
        beads(m, [(x, 0.84, -0.12), (x + 0.02, 1.02, -0.12)], 0.016, 'green', 'toy', 6, 0.01)
        for s in (-1, 1):
            m.sphere(0.045, (x + 0.02 + 0.035 * s, 1.03, -0.12), 'green', seg=7, scale=(1.2, 0.4, 0.7), rot=(0, 0, 0.5 * s))
    with m.node('sway', (0.02, 0.84, 0.12)):
        beads(m, [(-0.08, 0.83, 0.1), (0.0, 0.93, 0.13), (0.03, 1.05, 0.13), (-0.02, 1.15, 0.15)], 0.055, 'pink', 'toy', 10, 0.06)
        m.torus(0.053, 0.014, (0.026, 1.03, 0.13), 'peach', 'toy', seg=12, rseg=5, rot=FLAT)
        eye(m, -0.047, 1.17, 0.2, 0.025)
        eye(m, 0.01, 1.17, 0.2, 0.025)


def toys_past(m):
    """A rocking horse with a red saddle, a striped top and a wooden cube."""
    with m.node('sway', (0, 0.05, -0.05)):
        for s in (-1, 1):
            beads(m, curve(lambda t, s=s: (-0.5 + t, 0.05 + 0.62 * (t - 0.5) ** 2, -0.05 + 0.17 * s), m.d(10, 6)), 0.036, 'red', 'toy', 7)
            for x in (-0.2, 0.2):
                beads(m, [(x, 0.5, -0.05 + 0.1 * s), (x * 1.25, 0.1, -0.05 + 0.17 * s)], 0.05, 'oak', 'toy', 9, 0.04)
        for x in (-0.33, 0.33):
            m.cyl(0.026, 0.026, 0.34, (x, 0.12, -0.05), 'wood', seg=8, rot=(math.pi / 2, 0, 0), bevel=0)
        m.sphere(0.2, (0, 0.58, -0.05), 'oak', 'toy', seg=17, scale=(1.65, 0.85, 0.85))
        beads(m, [(-0.24, 0.64, -0.05), (-0.36, 0.86, -0.05), (-0.38, 0.98, -0.05)], 0.12, 'oak', 'toy', 12, 0.09)
        m.sphere(0.12, (-0.43, 1.0, -0.05), 'oak', 'toy', seg=13, scale=(1.5, 0.85, 0.85), rot=(0, 0, 0.5))
        m.sphere(0.072, (-0.54, 0.95, -0.05), 'cream', 'toy', seg=10, scale=(1, 0.95, 1))
        for s in (-1, 1):
            m.sphere(0.04, (-0.33, 1.13, -0.05 + 0.055 * s), 'oak', 'toy', seg=7, scale=(0.7, 1.5, 0.6))
            m.sphere(0.022, (-0.47, 1.04, -0.05 + 0.088 * s), 'ink', 'shiny', seg=7)
        for k in range(5):
            m.sphere(0.065, (-0.27 + k * 0.032, 1.08 - k * 0.095, -0.05), 'wood', 'matte', seg=8, scale=(1, 1.1, 0.75))
        beads(m, [(0.3, 0.62, -0.05), (0.42, 0.6, -0.05), (0.47, 0.42, -0.05)], 0.05, 'wood', 'matte', 8, 0.03)
        m.sphere(0.15, (0.02, 0.7, -0.05), 'red', 'toy', seg=13, scale=(1.15, 0.5, 1.12))
        m.sphere(0.05, (0.17, 0.78, -0.05), 'red', 'toy', seg=8, scale=(0.7, 1, 1.5))
    with m.node('turn', (0.34, 0.02, 0.36)):
        x, z = 0.34, 0.36
        m.lathe([(0, 0.0), (0.03, 0.02), (0.13, 0.13), (0.15, 0.17)], (x, 0, z), 'yellow', 'toy', seg=18, ends=(True, False))
        m.lathe([(0.15, 0.17), (0.155, 0.2), (0.14, 0.23)], (x, 0, z), 'red', 'toy', seg=18, ends=(False, False))
        m.lathe([(0.14, 0.23), (0.09, 0.26), (0.028, 0.275), (0.024, 0.37), (0.0, 0.38)], (x, 0, z), 'blue', 'toy', seg=18, ends=(False, True))


tb.run_many({'toy_skeleton': skeleton, 'toy_senses': senses, 'toy_food-and-teeth': food_plate, 'toy_moon': moon, 'toy_planets': planets, 'toy_light': torch_teddy,
             'toy_magnets': magnets, 'toy_materials': materials, 'toy_rocks': rocks, 'toy_weather': weather, 'toy_seasons': seasons, 'toy_soil-sandwich': soil_jar, 'toy_toys-long-ago': toys_past}, budget=3600)

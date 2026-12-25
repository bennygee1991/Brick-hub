"""Bobbin, Wisp and everyone who talks to them: Mrs Thimbleby, Dozy the lamplighter, the owl and Countess Honkington."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _book import CREAM, EAR, FLAT, FUR, GRAN, LYING, NOSE, beads, cheeks, eyes, foot, mix, mouse_ears, rod, smile  # noqa: E402
import toybrick as tb  # noqa: E402


def bobbin(m):
    """The hero. The scarf ring and the thimble are 'accent': the outfits colour them. The long scarf tail, the
    glider and the outfit's topper are the game's own, so they can stream and be striped."""
    with m.node('hero', (0, 0.3, 0)):
        m.lathe([(0, -0.24), (0.15, -0.225), (0.235, -0.13), (0.25, -0.02), (0.21, 0.11), (0.14, 0.2), (0, 0.24)], (0, 0.3, 0), FUR, 'matte', seg=22, sharp=80, scale=(1, 1, 0.95))
        m.sphere(0.175, (0, 0.27, 0.128), CREAM, 'matte', seg=20, scale=(1, 1.08, 0.8))
        with m.node('scarf_ring', (0, 0.47, 0)):
            m.torus(0.165, 0.058, (0, 0.475, 0.0), 'white', 'accent', seg=22, rseg=9, rot=(math.pi / 2 + 0.06, 0, 0))
            m.sphere(0.062, (0.11, 0.455, 0.15), 'white', 'accent', seg=9, scale=(1, 0.9, 0.8))
        with m.node('tail', (0, 0.18, -0.2)):
            beads(m, [(0, 0.17, -0.18), (0, 0.17, -0.3), (0, 0.24, -0.42), (0, 0.38, -0.47), (0.02, 0.5, -0.41), (0.03, 0.53, -0.32), (0.03, 0.47, -0.28)], 0.03, EAR, 'matte', 8, r2=0.018)
        for name, s in (('arm_l', -1), ('arm_r', 1)):
            with m.node(name, (0.2 * s, 0.39, 0)):
                rod(m, (0.2 * s, 0.39, 0), (0.2 * s, 0.235, 0), 0.05, FUR, 'matte', seg=9)
                m.sphere(0.062, (0.2 * s, 0.215, 0.005), EAR, 'matte', seg=10)
        for name, s in (('leg_l', -1), ('leg_r', 1)):
            with m.node(name, (0.1 * s, 0.13, 0)):
                m.sphere(0.075, (0.1 * s, 0.13, 0), FUR, 'matte', seg=9)
                foot(m, 0.105 * s, 0.05, 0.035, 0.078, EAR)
        with m.node('head', (0, 0.6, 0.02)):
            m.sphere(0.235, (0, 0.62, 0.02), FUR, 'matte', seg=26, scale=(1.06, 0.94, 0.98))
            m.sphere(0.125, (0, 0.555, 0.19), CREAM, 'matte', seg=16, scale=(1.2, 0.8, 0.85))
            m.sphere(0.042, (0, 0.6, 0.297), NOSE, 'shiny', seg=11, scale=(1.15, 0.85, 0.8))
            smile(m, 0, 0.555, 0.297, 0.036, thick=0.17)
            cheeks(m, 0.165, 0.555, 0.17, 0.038, 0.75)
            for s in (-1, 1):
                for k in (-1, 1):
                    rod(m, (0.12 * s, 0.55 + k * 0.014, 0.225), (0.24 * s, 0.55 + k * 0.045, 0.215), 0.0055, 'wood', 'matte', seg=5)
            mouse_ears(m, 0.2, 0.805, 0.0, 0.145, FUR)
            eyes(m, 0.1, 0.665, 0.215, 0.066, 0.3)
            with m.node('thimble', (0, 0.77, 0.02)):
                m.lathe([(0.182, 0), (0.197, 0.012), (0.197, 0.034), (0.178, 0.045), (0.162, 0.13), (0.146, 0.2), (0.11, 0.238), (0.05, 0.254), (0, 0.256)], (0, 0.755, 0.02), 'white', 'accent', seg=26, sharp=40)
            with m.node('dimples', (0, 0.77, 0.02)):
                for row, (y, r, n) in enumerate(((0.8, 0.172, 14), (0.85, 0.163, 14), (0.9, 0.156, 12), (0.945, 0.147, 12))):
                    for i in range(n if m.hi else 0):
                        a = math.tau * (i + row % 2 / 2) / n
                        m.sphere(0.0165, (r * math.cos(a), y, 0.02 + r * math.sin(a)), 'white', 'accent', seg=6)
    m.marker('topper', (0, 1.01, 0.02))


def wisp(m):
    """A firefly in a tiny wooden lantern. The game makes `core` shine."""
    for y, r in ((-0.115, 0.1), (0.115, 0.085)):
        m.lathe([(r * 0.72, -0.018), (r, -0.012), (r, 0.012), (r * 0.72, 0.018), (0, 0.018), (0, -0.018)], (0, y, 0), 'oak', 'toy', seg=16, sharp=50)
    for i in range(4):
        a = math.tau * (i + 0.5) / 4
        rod(m, (0.078 * math.cos(a), -0.11, 0.078 * math.sin(a)), (0.068 * math.cos(a), 0.11, 0.068 * math.sin(a)), 0.0095, 'wood', 'toy', seg=6)
    m.lathe([(0.06, 0.13), (0.03, 0.16), (0, 0.165)], (0, 0, 0), 'wood', 'toy', seg=12, sharp=60)
    m.torus(0.03, 0.008, (0, 0.19, 0), 'orange', 'metal', seg=12, rseg=5)
    with m.node('core', (0, 0, 0)):
        m.sphere(0.066, (0, 0.0, 0), 'yellow', 'glow', seg=14, scale=(1, 1.08, 1))
        m.sphere(0.045, (0, -0.045, -0.012), 'butter', 'glow', seg=10)
    for s in (-1, 1):
        m.sphere(0.0125, (0.024 * s, 0.018, 0.06), 'ink', 'shiny', seg=7, scale=(1, 1.25, 0.6))
        rod(m, (0.015 * s, 0.058, 0.015), (0.035 * s, 0.098, 0.03), 0.004, 'ink', 'matte', seg=5)
    smile(m, 0, 0.0, 0.066, 0.014, thick=0.2)
    for name, s in (('wing_l', -1), ('wing_r', 1)):
        with m.node(name, (0.05 * s, 0.13, -0.02)):
            for (dx, dy, r) in ((0.075, 0.05, 0.4), (0.06, -0.005, -0.15)):
                m.sphere(0.06, ((0.05 + dx) * s, 0.13 + dy, -0.03), 'sky', 'jelly', seg=10, scale=(1.3, 0.66, 0.16), rot=(0, 0, r * s))


def thimbleby(m):
    with m.node('person', (0, 0, 0)):
        m.lathe([(0, 0.06), (0.24, 0.07), (0.37, 0.18), (0.385, 0.34), (0.32, 0.54), (0.21, 0.7), (0, 0.74)], (0, 0, 0), 'purple', 'fabric', seg=24, sharp=80, scale=(1, 1, 0.92))
        # Apron with a pocket and two reels of thread
        m.sphere(0.3, (0, 0.31, 0.15), 'cream', 'fabric', seg=18, scale=(0.95, 1.0, 0.76))
        m.box(0.27, 0.15, 0.05, (0, 0.27, 0.372), 'teal', 'fabric', bevel=0.022, grid=9)
        for x, c in ((-0.065, 'pink'), (0.065, 'yellow')):
            m.cyl(0.03, 0.03, 0.075, (x, 0.36, 0.372), c, 'fabric', seg=10, bevel=0.008)
            m.cyl(0.041, 0.041, 0.018, (x, 0.405, 0.372), 'oak', 'toy', seg=10, bevel=0.005)
        # Shawl with a row of bobbles, and the tape measure round her neck
        m.lathe([(0.17, 0.74), (0.27, 0.68), (0.36, 0.56), (0.37, 0.52), (0.33, 0.52), (0, 0.6)], (0, 0, 0), 'lilac', 'fabric', seg=22, sharp=60, scale=(1, 1, 0.95))
        for i in range(m.d(16, 8)):
            a = math.tau * i / m.d(16, 8)
            m.sphere(0.028, (0.37 * math.cos(a), 0.505, 0.35 * math.sin(a)), 'cream', 'fabric', seg=7)
        for s in (-1, 1):
            beads(m, [(0.16 * s, 0.76, 0.05), (0.17 * s, 0.7, 0.21), (0.13 * s, 0.6, 0.325), (0.125 * s, 0.47, 0.385)], 0.022, 'yellow', 'toy', 6)
            foot(m, 0.14 * s, 0.055, 0.17, 0.095, EAR)
        for name, s in (('arm_l', -1), ('arm_r', 1)):
            with m.node(name, (0.31 * s, 0.56, 0.06)):
                beads(m, [(0.31 * s, 0.56, 0.06), (0.4 * s, 0.44, 0.17), (0.28 * s, 0.4, 0.32)], 0.07, 'purple', 'fabric', 9, r2=0.06)
                m.sphere(0.072, (0.255 * s, 0.41, 0.345), GRAN, 'matte', seg=10)
        with m.node('head', (0, 0.8, 0)):
            m.sphere(0.32, (0, 0.98, 0), GRAN, 'matte', seg=26, scale=(1.06, 0.94, 0.96))
            m.sphere(0.17, (0, 0.88, 0.22), CREAM, 'matte', seg=16, scale=(1.2, 0.78, 0.8))
            m.sphere(0.052, (0, 0.945, 0.355), NOSE, 'shiny', seg=10, scale=(1.15, 0.85, 0.8))
            cheeks(m, 0.225, 0.885, 0.215, 0.05, 0.75)
            mouse_ears(m, 0.27, 1.22, -0.04, 0.17, GRAN)
            eyes(m, 0.135, 1.015, 0.272, 0.066, 0.3)
            for s in (-1, 1):
                m.torus(0.095, 0.014, (0.135 * s, 1.01, 0.325), 'yellow', 'metal', seg=20, rseg=6, rot=(0, 0.3 * s, 0))
            m.torus(0.035, 0.011, (0, 1.015, 0.35), 'yellow', 'metal', seg=8, rseg=5, arc=math.pi)
            # A silver bun with a pin through it
            m.sphere(0.235, (0, 1.12, -0.07), 'cream', 'fabric', seg=18, scale=(1.08, 0.72, 1))
            m.sphere(0.13, (0, 1.32, -0.07), 'cream', 'fabric', seg=14, scale=(1, 0.86, 1))
            rod(m, (-0.2, 1.26, -0.06), (0.19, 1.4, -0.06), 0.012, 'silver', 'metal', seg=6)
            m.sphere(0.035, (0.2, 1.405, -0.06), 'pink', 'shiny', seg=9)
            mouth(m, 0, 0.845, 0.335, 0.05)


def mouth(m, x, y, z, r):
    """A little open mouth: the game squashes it shut and opens it to talk or yawn."""
    with m.node('mouth', (x, y, z)):
        m.sphere(r, (x, y, z), 'brick_dark', 'matte', seg=12, scale=(1.05, 0.9, 0.45))
        m.sphere(r * 0.62, (x, y - r * 0.34, z + r * 0.2), 'pink', 'matte', seg=8, scale=(1, 0.55, 0.45))


def dozy(m):
    fur = mix('oak', 'peach', 0.45)
    with m.node('person', (0, 0, 0)):
        m.lathe([(0, 0.06), (0.22, 0.07), (0.34, 0.18), (0.35, 0.34), (0.29, 0.54), (0.19, 0.7), (0, 0.74)], (0, 0, 0), fur, 'matte', seg=24, sharp=80, scale=(1, 1, 0.92))
        m.sphere(0.27, (0, 0.33, 0.165), CREAM, 'matte', seg=20, scale=(0.95, 1.1, 0.74))
        for s in (-1, 1):
            foot(m, 0.14 * s, 0.055, 0.17, 0.09, EAR)
        # A big fluffy tail curled up behind
        with m.node('tail', (0, 0.2, -0.25)):
            beads(m, [(0.05, 0.18, -0.25), (-0.22, 0.2, -0.42), (-0.44, 0.42, -0.42), (-0.47, 0.7, -0.36), (-0.36, 0.9, -0.32)], lambda t: 0.09 + 0.1 * math.sin(math.pi * min(1, t * 1.05)) ** 0.7, 'oak', 'fabric', 12)
        # A striped scarf, and the lamplighter's pole with its bulb
        m.torus(0.2, 0.06, (0, 0.7, 0.01), 'french_blue', 'fabric', seg=20, rseg=8, rot=LYING)
        with m.node('arm_l', (-0.28, 0.55, 0.06)):
            beads(m, [(-0.27, 0.55, 0.06), (-0.36, 0.42, 0.15), (-0.27, 0.35, 0.28)], 0.068, fur, 'matte', 9)
        with m.node('arm_r', (0.28, 0.55, 0.06)):
            beads(m, [(0.27, 0.55, 0.06), (0.4, 0.5, 0.14), (0.45, 0.6, 0.2)], 0.068, fur, 'matte', 9)
            m.sphere(0.078, (0.455, 0.62, 0.2), fur, 'matte', seg=10)
            rod(m, (0.455, 0.0, 0.2), (0.455, 2.12, 0.2), 0.03, 'wood', 'toy', seg=8)
            m.torus(0.1, 0.022, (0.455, 2.2, 0.2), 'orange', 'metal', seg=16, rseg=6, arc=4.4, rot=(0, 0, -0.6))
            m.sphere(0.085, (0.455, 2.2, 0.2), 'butter', 'glow', seg=12)
        with m.node('head', (0, 0.8, 0)):
            m.sphere(0.32, (0, 0.98, 0), fur, 'matte', seg=26, scale=(1.08, 0.93, 0.96))
            m.sphere(0.17, (0, 0.88, 0.22), CREAM, 'matte', seg=16, scale=(1.2, 0.8, 0.8))
            m.sphere(0.05, (0, 0.945, 0.355), NOSE, 'shiny', seg=10, scale=(1.15, 0.85, 0.8))
            cheeks(m, 0.23, 0.885, 0.21, 0.056, 0.75)
            mouse_ears(m, 0.29, 1.13, -0.02, 0.115, fur, 0.55)
            eyes(m, 0.135, 1.0, 0.272, 0.068, 0.3, lids=fur)
            # A long floppy nightcap with a star on the end
            m.torus(0.245, 0.055, (0, 1.185, -0.01), 'sky', 'fabric', seg=22, rseg=8, rot=LYING)
            m.torus(0.222, 0.03, (0, 1.31, -0.01), 'sky', 'fabric', seg=20, rseg=6, rot=LYING)
            m.lathe([(0.24, 1.17), (0.235, 1.3), (0.17, 1.42), (0, 1.47)], (0, 0, -0.01), 'french_blue', 'fabric', seg=20, sharp=80)
            beads(m, [(0.02, 1.37, -0.01), (0.14, 1.5, -0.01), (0.3, 1.48, 0.0), (0.4, 1.34, 0.02)], 0.16, 'french_blue', 'fabric', 12, r2=0.05)
            m.star(0.095, 0.07, (0.415, 1.24, 0.03), 'butter', 'yellow', 'fabric', detail=2)
            mouth(m, 0, 0.845, 0.335, 0.05)


def owl(m):
    """The wise owl of Whistlewood, holding a lantern."""
    with m.node('person', (0, 0, 0)):
        m.lathe([(0, 0.04), (0.26, 0.06), (0.42, 0.22), (0.44, 0.46), (0.37, 0.74), (0.24, 0.94), (0, 0.98)], (0, 0, 0), 'wood', 'matte', seg=24, sharp=80, scale=(1, 1, 0.9))
        m.sphere(0.32, (0, 0.44, 0.205), CREAM, 'matte', seg=22, scale=(0.95, 1.12, 0.72))
        for r, (y, n) in enumerate(((0.56, 3), (0.44, 4), (0.32, 3))):
            for i in range(n):
                x = (i - (n - 1) / 2) * 0.125
                m.sphere(0.042, (x, y, 0.43 - abs(x) * 0.35 - abs(y - 0.44) * 0.2), 'oak', 'matte', seg=8, scale=(1, 0.7, 0.4))
        for s in (-1, 1):
            for d in (-0.06, 0, 0.06):
                m.sphere(0.045, (0.15 * s + d, 0.035, 0.27), 'orange', 'toy', seg=7, scale=(0.8, 0.7, 1.6))
        for name, s in (('wing_l', -1), ('wing_r', 1)):
            with m.node(name, (0.38 * s, 0.74, 0)):
                m.sphere(0.3, (0.44 * s, 0.5, 0.02), mix('wood', 'ink', 0.14), 'matte', seg=14, scale=(0.32, 1.05, 0.72), rot=(0, 0, 0.12 * s))
        with m.node('head', (0, 0.86, 0)):
            m.sphere(0.37, (0, 1.05, 0), 'wood', 'matte', seg=26, scale=(1.08, 0.88, 0.95))
            for s in (-1, 1):
                m.sphere(0.175, (0.155 * s, 1.06, 0.265), CREAM, 'matte', seg=16, scale=(1, 1, 0.45), rot=(0, 0.35 * s, 0))
                m.lathe([(0.1, 0), (0.075, 0.12), (0.03, 0.22), (0, 0.235)], (0.24 * s, 1.27, -0.02), mix('wood', 'ink', 0.14), 'matte', seg=10, sharp=80, rot=(0, 0, -0.4 * s))
            eyes(m, 0.15, 1.065, 0.33, 0.1, 0.3)
            m.lathe([(0.058, 0), (0.05, 0.05), (0.022, 0.12), (0, 0.13)], (0, 0.975, 0.33), 'orange', 'toy', seg=10, sharp=80, rot=(2.5, 0, 0))
            mouth(m, 0, 0.83, 0.315, 0.045)


def countess(m):
    white, shade = 'white', mix('white', 'lilac', 0.18)
    with m.node('person', (0, 0, 0)):
        m.sphere(0.62, (0, 0.72, -0.05), white, 'toy', seg=28, scale=(0.9, 0.92, 1.25))
        # A plump chest and a perky tail
        m.sphere(0.42, (0, 0.82, 0.42), white, 'toy', seg=20, scale=(1, 1, 0.95))
        for x, y, r in ((0, 1.02, 0), (-0.13, 0.97, 0.3), (0.13, 0.97, -0.3)):
            m.sphere(0.19, (x, y, -0.85), shade, 'toy', seg=12, scale=(0.62, 0.5, 1.35), rot=(0.55, r * -0.6, 0))
        for s in (-1, 1):
            rod(m, (0.2 * s, 0.28, 0.05), (0.2 * s, 0.06, 0.08), 0.055, 'orange', 'toy', seg=8)
            for d in (-0.09, 0, 0.09):
                m.sphere(0.075, (0.2 * s + d, 0.045, 0.2 - abs(d) * 0.4), 'orange', 'toy', seg=8, scale=(0.85, 0.55, 1.6))
        # The neck: one graceful S
        beads(m, [(0, 0.98, 0.5), (0, 1.2, 0.62), (0, 1.42, 0.56), (0, 1.62, 0.5), (0, 1.8, 0.56)], lambda t: 0.24 - 0.1 * min(1, t * 1.7), white, 'toy', 16)
        # Nine pearls
        for i in range(m.d(13, 8)):
            a = math.tau * i / m.d(13, 8)
            m.sphere(0.052, (0.205 * math.cos(a), 1.2 - 0.075 * math.sin(a), 0.615 + 0.19 * math.sin(a)), 'ivory', 'shiny', seg=9)
        for name, s in (('wing_l', -1), ('wing_r', 1)):
            with m.node(name, (0.5 * s, 0.95, 0.1)):
                m.sphere(0.46, (0.55 * s, 0.76, -0.1), shade, 'toy', seg=18, scale=(0.26, 0.62, 1.15), rot=(-0.2, 0, 0.1 * s))
                for i in range(3):
                    m.sphere(0.2, ((0.57 - i * 0.015) * s, 0.7 - i * 0.1, -0.5 - i * 0.03), 'white', 'toy', seg=10, scale=(0.3, 0.42, 1.2), rot=(-0.25, 0, 0))
        with m.node('head', (0, 1.82, 0.56)):
            m.sphere(0.27, (0, 1.92, 0.6), white, 'toy', seg=24, scale=(1, 0.98, 1.05))
            # A long round beak, top and bottom: `beak` drops open to honk
            m.sphere(0.13, (0, 1.88, 0.92), 'orange', 'toy', seg=14, scale=(0.95, 0.52, 1.5))
            with m.node('beak', (0, 1.84, 0.84)):
                m.sphere(0.11, (0, 1.82, 0.9), mix('orange', 'brick', 0.35), 'toy', seg=12, scale=(0.9, 0.36, 1.4))
            for s in (-1, 1):
                m.sphere(0.014, (0.04 * s, 1.93, 1.02), 'brick_dark', 'matte', seg=6)
            eyes(m, 0.13, 1.99, 0.8, 0.075, 0.42, lids=mix('white', 'lilac', 0.45))
            cheeks(m, 0.215, 1.87, 0.72, 0.055, 0.95)
            with m.node('brows', (0, 2.1, 0.78)):
                for s in (-1, 1):
                    m.sphere(0.055, (0.125 * s, 2.105, 0.795), shade, 'toy', seg=8, scale=(1.5, 0.5, 0.6), rot=(0, 0.4 * s, 0.35 * s))
            # Her crown, worn a little to one side
            with m.node('crown', (0, 2.13, 0.55)):
                m.lathe([(0.15, 0), (0.165, 0.02), (0.165, 0.05), (0.15, 0.065), (0.158, 0.13), (0.13, 0.13), (0, 0.07)], (0, 2.14, 0.55), 'yellow', 'shiny', seg=22, sharp=40)
                for i in range(5):
                    a = math.tau * i / 5 + math.pi / 2
                    x, z = 0.143 * math.cos(a), 0.55 + 0.143 * math.sin(a)
                    m.lathe([(0.045, 0), (0.026, 0.07), (0, 0.09)], (x, 2.26, z), 'yellow', 'shiny', seg=8, sharp=80)
                    m.sphere(0.03, (x, 2.36, z), 'yellow' if i else 'red', 'shiny', seg=8)
                m.sphere(0.034, (0, 2.205, 0.71), 'red', 'shiny', seg=9, scale=(1, 1.1, 0.6))


if __name__ == '__main__':
    tb.run_many({'bobbin_hero': bobbin, 'wisp': wisp, 'mrs_thimbleby': thimbleby, 'dozy': dozy, 'owl': owl, 'countess': countess},
                budget={'bobbin_hero': 7000, 'wisp': 2200, 'mrs_thimbleby': 7000, 'dozy': 6000, 'owl': 5000, 'countess': 6500})

"""The people of Comet Couriers: Gran Galaxy in her rocket chair, Captain Glint and the Space Magpies, Zip and Zap in
their saucers, a post owl, a penguin, the whale and Nova the ship computer. The game turns their parts by name:
head, arm_l, arm_r, wing_l, wing_r, tail, alien, antenna_l, antenna_r, wool, thruster."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _bits import FLAT, SIDE, beads, cheek, eye, mix, rivets, rod, smile  # noqa: E402
import toybrick as tb  # noqa: E402


# ------------------------------------------------------------------ Gran Galaxy
def gran(m):
    skin = 'grass'
    dark = mix('leaf', 'ink', 0.12)
    with m.node('body', (0, 0, 0)):
        # The rocket chair: a round tin tub with a padded back, three fins and a thruster underneath
        m.lathe([(0, 0.12), (0.5, 0.12), (0.8, 0.22), (0.93, 0.42), (0.95, 0.58), (0.88, 0.62), (0, 0.6)], (0, 0, 0), 'purple', 'tin', seg=24, sharp=50, scale=(1, 1, 0.86))
        m.torus(0.93, 0.055, (0, 0.6, 0), 'silver', 'metal', seg=24, rseg=6, rot=FLAT)
        n = m.d(14, 9)
        back = [(0.86 * math.cos(math.pi * k / n), 0.55 + 0.95 * math.sin(math.pi * k / n) ** 0.8) for k in range(n + 1)]
        m.prism(back, 0.24, (0, 0, -0.62), 'purple', 'tin', bevel=0.07)
        m.prism([(x * 0.8, 0.55 + (y - 0.55) * 0.86) for x, y in back], 0.12, (0, 0, -0.5), 'peach', 'fabric', bevel=0.045)
        for s in (-1, 1):
            m.sphere(0.17, (0.86 * s, 0.72, 0.02), 'purple', 'tin', seg=10, scale=(0.85, 0.75, 2.1))
            m.prism([(0, 0), (0.42, -0.28), (0.5, -0.12), (0.42, 0.26), (0, 0.3)] if s > 0 else [(0, 0.3), (-0.42, 0.26), (-0.5, -0.12), (-0.42, -0.28), (0, 0)], 0.1, (0.82 * s, 0.3, -0.28), 'orange', 'tin', bevel=0.04)
        m.prism([(0, 0), (0.42, -0.28), (0.5, -0.12), (0.42, 0.26), (0, 0.3)], 0.1, (0, 0.3, -0.66), 'orange', 'tin', bevel=0.04, rot=(0, math.pi / 2, 0))
        # Shell: a dome with a rim and soft plates
        m.sphere(0.72, (0, 0.98, -0.1), 'leaf', 'toy', seg=22, scale=(1, 0.86, 0.72))
        m.sphere(0.46, (0, 0.92, 0.27), mix('butter', 'peach', 0.3), 'matte', seg=16, scale=(1.05, 0.95, 0.72))
        for x, y, z, tx in ((-0.52, 1.24, 0.04, 0), (0.52, 1.24, 0.04, 0), (0, 1.58, -0.06, 0), (-0.67, 0.92, 0.0, 0), (0.67, 0.92, 0.0, 0)):
            m.sphere(0.19, (x, y, z), dark, 'toy', seg=6, scale=(1, 1, 1) if x == 0 else (0.6, 1.05, 1.05))
        for s in (-1, 1):
            m.sphere(0.19, (0.36 * s, 0.66, 0.68), skin, 'toy', seg=12, scale=(0.9, 0.8, 1.25))
    with m.node('head', (0, 1.3, 0.35)):
        m.sphere(0.46, (0, 1.62, 0.42), skin, 'toy', seg=24, scale=(1, 0.94, 0.94))
        m.sphere(0.2, (0, 1.28, 0.28), skin, 'toy', seg=12, scale=(1, 1.3, 1))
        m.sphere(0.3, (0, 1.47, 0.62), mix('grass', 'butter', 0.25), 'toy', seg=16, scale=(1.05, 0.7, 0.75))
        for s in (-1, 1):
            eye(m, 0.17 * s, 1.69, 0.77, 0.125, 0.15)
            # Kind, sleepy lids and round tin spectacles
            m.sphere(0.137, (0.17 * s, 1.745, 0.765), skin, 'toy', seg=12, scale=(1.02, 0.62, 0.7), rot=(0.12, 0, 0))
            m.torus(0.165, 0.02, (0.17 * s, 1.685, 0.875), 'silver', 'metal', seg=20, rseg=5)
            cheek(m, 0.3 * s, 1.49, 0.72, 0.075)
            m.sphere(0.018, (0.055 * s, 1.55, 0.845), dark, 'matte', seg=6)
        m.torus(0.04, 0.016, (0, 1.7, 0.875), 'silver', 'metal', seg=8, rseg=5, arc=math.pi)
        smile(m, 0, 1.475, 0.845, 0.085)
        # Headband with a knot
        m.torus(0.425, 0.062, (0, 1.865, 0.39), 'red', 'fabric', seg=26, rseg=8, rot=(math.pi / 2 + 0.16, 0, 0))
        m.sphere(0.085, (0.4, 1.86, 0.28), 'red', 'fabric', seg=8)
        rod(m, (0.42, 1.86, 0.26), (0.62, 1.7, 0.26), 0.035, 'red', 'fabric', seg=6, r2=0.055)
        rod(m, (0.42, 1.86, 0.26), (0.6, 1.92, 0.26), 0.035, 'red', 'fabric', seg=6, r2=0.055)
    for name, s in (('arm_l', -1), ('arm_r', 1)):
        with m.node(name, (0.5 * s, 1.05, 0.38)):
            beads(m, [(0.52 * s, 1.05, 0.32), (0.53 * s, 0.92, 0.56), (0.3 * s, 0.9, 0.78)], 0.115, skin, 'toy', 9)
            m.sphere(0.135, (0.28 * s, 0.9, 0.79), skin, 'toy', seg=10)
            rod(m, (0.34 * s, 0.86, 0.88), (-0.12 * s, 1.13, 0.88 + 0.03 * s), 0.024, 'oak', 'toy', seg=6)
            m.sphere(0.045, (0.35 * s, 0.855, 0.88), 'yellow', 'toy', seg=7)
    with m.node('wool', (0, 0.78, 0.8)):
        m.sphere(0.17, (0, 0.76, 0.82), 'lilac', 'fabric', seg=12)
        for k, r in ((0, (0, 0, 0)), (1, (0, 1.05, 0)), (2, (1.2, 0, 0))):
            m.torus(0.165, 0.02, (0, 0.76, 0.82), mix('lilac', 'purple', 0.3), 'fabric', seg=16, rseg=5, rot=r)
        m.box(0.3, 0.3, 0.05, (0, 0.96, 0.89), 'lilac', 'fabric', bevel=0.02, grid=9)
    with m.node('thruster', (0, 0.1, 0)):
        m.lathe([(0.2, 0.13), (0.26, 0.02), (0.34, -0.1), (0.3, -0.1), (0, -0.04)], (0, 0, 0), 'steel', 'metal', seg=16, sharp=40)
        m.sphere(0.22, (0, -0.08, 0), 'butter', 'glow', seg=12, scale=(1, 0.55, 1))
    m.marker('flame', (0, -0.2, 0))


# ------------------------------------------------------------------ Magpies
def bird(m, captain):
    k = 1.0
    with m.node('body', (0, 0, 0)):
        m.sphere(0.56, (0, 0, 0), 'ink', 'toy', seg=22, scale=(0.98, 0.94, 1.16))
        m.sphere(0.46, (0, -0.14, 0.17), 'white', 'matte', seg=18, scale=(0.98, 0.84, 1.08))
        for s in (-1, 1):
            m.cyl(0.035, 0.035, 0.18, (0.17 * s, -0.55, 0.05), 'orange', 'toy', seg=6, bevel=0)
            for d in (-0.07, 0, 0.07):
                m.sphere(0.05, (0.17 * s + d, -0.645, 0.13 - abs(d) * 0.4), 'orange', 'toy', seg=6, scale=(0.85, 0.7, 1.6))
    with m.node('head', (0, 0.3, 0.4)):
        m.sphere(0.4, (0, 0.5, 0.52), 'ink', 'toy', seg=22)
        for s in (-1, 1):
            eye(m, 0.165 * s, 0.57, 0.82, 0.145, 0.22)
            m.sphere(0.17, (0.17 * s, 0.56, 0.745), mix('ink', 'white', 0.22), 'toy', seg=12, scale=(1, 1.05, 0.5), rot=(0, 0.22 * s, 0))
            cheek(m, 0.27 * s, 0.39, 0.78, 0.055)
        # A short round beak
        m.lathe([(0.115, 0), (0.105, 0.1), (0.07, 0.22), (0.03, 0.285), (0, 0.295)], (0, 0.44, 0.84), 'orange', 'toy', seg=12, rot=(math.pi / 2, 0, 0), sharp=80, scale=(1, 1, 0.8))
        if captain:
            for s in (1,):
                m.torus(0.17, 0.022, (0.17 * s, 0.565, 0.91), 'silver', 'metal', seg=20, rseg=6, rot=(0, 0.15 * s, 0))
                beads(m, [(0.33, 0.55, 0.88), (0.38, 0.4, 0.8), (0.36, 0.22, 0.72)], 0.012, 'silver', 'metal', 5)
            m.lathe([(0.3, 0), (0.32, 0.07), (0.41, 0.17), (0.4, 0.24), (0.2, 0.29), (0, 0.3)], (0, 0.8, 0.47), 'navy', 'tin', seg=20, sharp=50)
            m.torus(0.315, 0.026, (0, 0.85, 0.47), 'yellow', 'metal', seg=20, rseg=5, rot=FLAT)
            n = m.d(10, 6)
            m.prism([(0.27 * math.cos(math.pi * i / n), 0.17 * math.sin(math.pi * i / n)) for i in range(n + 1)], 0.05, (0, 0.82, 0.72), 'silver', 'metal', bevel=0.018, rot=(math.pi / 2 + 0.25, 0, 0))
            m.star(0.1, 0.06, (0, 0.98, 0.86), 'yellow', 'orange', 'shiny', detail=2, rot=(-0.25, 0, 0))
        else:
            # One eyebrow tuft and a windblown quiff
            m.sphere(0.06, (0.19, 0.78, 0.8), 'ink', 'toy', seg=7, scale=(1.6, 0.6, 0.7), rot=(0, 0, 0.4))
            for x, y, r in ((-0.05, 0.92, -0.25), (0.05, 0.94, 0.3)):
                m.sphere(0.075, (x, y, 0.5), 'ink', 'toy', seg=7, scale=(0.6, 1.7, 0.6), rot=(0, 0, -r))
    if not captain:
        with m.node('courier_cap', (0, 0.8, 0.48)):
            m.lathe([(0.32, 0), (0.33, 0.06), (0.33, 0.13), (0.2, 0.22), (0, 0.24)], (0, 0.8, 0.48), 'teal', 'fabric', seg=18, sharp=50)
            n = m.d(10, 6)
            m.prism([(0.26 * math.cos(math.pi * i / n), 0.18 * math.sin(math.pi * i / n)) for i in range(n + 1)], 0.05, (0, 0.83, 0.75), 'teal', 'fabric', bevel=0.018, rot=(math.pi / 2 + 0.2, 0, 0))
            m.star(0.085, 0.05, (0, 0.93, 0.815), 'yellow', 'orange', 'shiny', detail=2)
        m.spare('courier_cap')
    for name, s in (('wing_l', -1), ('wing_r', 1)):
        with m.node(name, (0.46 * s, 0.14, 0)):
            m.sphere(0.4, (0.78 * s, 0.13, -0.02), 'ink', 'toy', seg=14, scale=(1.05, 0.16, 0.72))
            m.sphere(0.24, (0.66 * s, 0.16, 0.04), 'white', 'toy', seg=10, scale=(1.05, 0.2, 0.8))
            for i, (x, z) in enumerate(((1.12, 0.12), (1.14, -0.06), (1.05, -0.22))):
                m.sphere(0.15, (x * s, 0.13, z), 'blue', 'shiny', seg=9, scale=(1.35, 0.3, 0.62), rot=(0, s * (0.25 - i * 0.4) * -1, 0))
    with m.node('tail', (0, 0.05, -0.55)):
        for i in (-1, 0, 1):
            m.sphere(0.3, (0.17 * i, 0.16, -0.9), 'ink', 'toy', seg=10, scale=(0.42, 0.18, 1.35), rot=(0, -0.28 * i, 0))
            m.sphere(0.15, (0.29 * i, 0.165, -1.26 + abs(i) * 0.05), 'blue', 'shiny', seg=9, scale=(0.72, 0.34, 1.1), rot=(0, -0.28 * i, 0))
    if captain:
        m.marker('monocle_glint', (0.24, 0.66, 1.0))
    else:
        m.marker('parcel', (0, -0.75, 0.05))
    del k


# ------------------------------------------------------------------ Zip and Zap
def alien(m, zap):
    paint, body = ('orange', mix('purple', 'lilac', 0.35)) if zap else ('teal', 'lilac')
    with m.node('body', (0, 0, 0)):
        m.lathe([(0, -0.42), (0.5, -0.4), (1.05, -0.24), (1.5, -0.06), (1.62, 0.02), (1.5, 0.12), (1.1, 0.26), (0.86, 0.32), (0, 0.3)], (0, 0, 0), paint, 'tin', seg=30, sharp=60)
        m.torus(1.6, 0.085, (0, 0.02, 0), 'silver', 'metal', seg=30, rseg=7, rot=FLAT)
        m.torus(0.88, 0.07, (0, 0.33, 0), 'white', 'tin', seg=24, rseg=6, rot=FLAT)
        # Racing stripes over the front and back of the rim
        for x in (-0.17, 0.17):
            for z in (-1, 1):
                m.box(0.17, 0.03, 0.55, (x, 0.24, 1.2 * z), 'white', 'tin', bevel=0.012, grid=9, rot=(0.39 * z, 0, 0))
        m.lathe([(0.3, -0.4), (0.4, -0.52), (0.32, -0.55), (0, -0.52)], (0, 0, 0), 'steel', 'metal', seg=16, sharp=40)
        m.sphere(0.24, (0, -0.52, 0), 'butter', 'glow', seg=10, scale=(1, 0.45, 1))
    with m.node('rim_lights', (0, 0, 0)):
        for i in range(8):
            a = math.tau * (i + 0.5) / 8
            m.sphere(0.085, (1.4 * math.cos(a), 0.17, 1.4 * math.sin(a)), 'butter', 'glow', seg=8)
    with m.node('alien', (0, 0.3, 0)):
        m.sphere(0.62, (0, 0.72, 0), body, 'toy', seg=24, scale=(1, 0.98, 0.96))
        m.sphere(0.4, (0, 0.5, 0.24), mix(body if body[0] != '#' else 'lilac', 'white', 0.45), 'matte', seg=14, scale=(1, 0.72, 0.9))
        eye(m, 0, 0.88, 0.5, 0.27, 0, seg=18)
        for s in (-1, 1):
            cheek(m, 0.33 * s, 0.6, 0.48, 0.075)
            beads(m, [(0.52 * s, 0.6, 0.12), (0.72 * s, 0.5, 0.32), (0.76 * s, 0.38, 0.5)], 0.085, body, 'toy', 8)
            m.sphere(0.105, (0.76 * s, 0.38, 0.52), body, 'toy', seg=8)
        # A wide open smile
        m.lathe([(0.17, 0), (0.17, 0.03), (0, 0.03)], (0, 0.555, 0.568), 'ink', 'matte', seg=14, rot=(math.pi / 2 + 0.2, 0, 0), scale=(1, 1, 0.55))
        m.sphere(0.085, (0, 0.515, 0.6), 'pink', 'matte', seg=8, scale=(1.1, 0.5, 0.25))
    for name, s in (('antenna_l', -1), ('antenna_r', 1)):
        with m.node(name, (0.22 * s, 1.26, 0)):
            c = -0.55 if zap else 1
            path = [(0.2 * s, 1.24, 0), (0.25 * s, 1.44, 0), ((0.27 + 0.05 * c) * s, 1.6, 0), ((0.27 + 0.18 * c) * s, 1.7, 0)]
            beads(m, path, 0.032, body, 'toy', 7)
            m.sphere(0.1, ((0.27 + 0.2 * c) * s, 1.73, 0), 'yellow', 'glow', seg=10)


# ------------------------------------------------------------------ Owl
def owl(m, feathers=None):
    """Every owl has its own feathers: the game paints them, or a picture says which colour."""
    coat = (feathers, 'toy') if feathers else ('white', 'accent')
    wing = (mix(feathers, 'ink', 0.18), 'toy') if feathers else ('silver', 'accent')
    with m.node('body', (0, 0, 0)):
        m.sphere(0.52, (0, 0.52, 0), *coat, seg=22, scale=(1, 1.12, 0.92))
        m.sphere(0.4, (0, 0.38, 0.19), 'peach', 'matte', seg=16, scale=(0.95, 0.92, 0.82))
        for x, y in ((-0.12, 0.42), (0.12, 0.42), (0, 0.27)):
            z = 0.19 + 0.328 * math.sqrt(max(0, 1 - (x / 0.38) ** 2 - ((y - 0.38) / 0.368) ** 2)) + 0.004
            smile(m, x, y + 0.04, z, 0.055, 'oak', 0.3, 2.4)
        for s in (-1, 1):
            for d in (-0.07, 0, 0.07):
                m.sphere(0.055, (0.18 * s + d, 0.03, 0.27), 'orange', 'toy', seg=6, scale=(0.9, 0.8, 1.4))
        # Post satchel on a strap
        m.torus(0.5, 0.03, (0, 0.47, 0.0), 'wood', 'fabric', seg=22, rseg=5, rot=(0, 0.55, 0))
        m.box(0.24, 0.24, 0.12, (0.42, 0.28, 0.3), 'oak', 'fabric', bevel=0.035, grid=9, rot=(0, 0.85, 0))
        m.sphere(0.03, (0.475, 0.28, 0.36), 'yellow', 'metal', seg=6)
    with m.node('head', (0, 0.75, 0)):
        m.sphere(0.44, (0, 0.93, 0.02), *coat, seg=22, scale=(1.05, 0.86, 0.95))
        for s in (-1, 1):
            m.sphere(0.215, (0.17 * s, 0.93, 0.29), 'peach', 'matte', seg=14, scale=(1, 1.05, 0.6), rot=(0, 0.25 * s, 0))
            eye(m, 0.165 * s, 0.94, 0.41, 0.135, 0.2)
            m.sphere(0.12, (0.31 * s, 1.25, 0), *coat, seg=9, scale=(0.7, 1.5, 0.6), rot=(0, 0, -0.45 * s))
            cheek(m, 0.29 * s, 0.76, 0.38, 0.05)
        m.sphere(0.07, (0, 0.82, 0.48), 'orange', 'toy', seg=9, scale=(0.85, 1.25, 0.95))
    for name, s in (('wing_l', -1), ('wing_r', 1)):
        with m.node(name, (0.46 * s, 0.75, 0)):
            m.sphere(0.26, (0.52 * s, 0.5, 0.02), *wing, seg=12, scale=(0.35, 1.2, 0.85), rot=(0, 0, 0.12 * s))


# ------------------------------------------------------------------ Penguin
def penguin(m):
    with m.node('body', (0, 0, 0)):
        m.lathe([(0, 0.06), (0.24, 0.08), (0.4, 0.2), (0.47, 0.42), (0.44, 0.68), (0.37, 0.86), (0.34, 0.98), (0.27, 1.1), (0.14, 1.18), (0, 1.2)], (0, 0, 0), 'navy', 'toy', seg=22, sharp=80, scale=(1, 1, 0.95))
        m.sphere(0.39, (0, 0.43, 0.15), 'white', 'matte', seg=24, scale=(0.94, 0.96, 0.88))
        for s in (-1, 1):
            m.sphere(0.165, (0.115 * s, 0.9, 0.24), 'white', 'matte', seg=16, scale=(0.95, 1.1, 0.72))
            eye(m, 0.12 * s, 0.91, 0.325, 0.09, 0.15, seg=12)
            cheek(m, 0.2 * s, 0.77, 0.31, 0.045)
            m.sphere(0.12, (0.17 * s, 0.05, 0.17), 'orange', 'toy', seg=9, scale=(1, 0.45, 1.5), rot=(0, 0.2 * s, 0))
        m.sphere(0.075, (0, 0.8, 0.39), 'orange', 'toy', seg=10, scale=(1.15, 0.62, 1.2))
    for name, s in (('wing_l', -1), ('wing_r', 1)):
        with m.node(name, (0.42 * s, 0.72, 0)):
            m.sphere(0.24, (0.49 * s, 0.5, 0), 'navy', 'toy', seg=11, scale=(0.3, 1.25, 0.7), rot=(0, 0, 0.32 * s))


# ------------------------------------------------------------------ Whale
def whale(m):
    n = m.d(26, 14)
    with m.node('body', (0, 0, 0)):
        prof = [(0, -2.75), (0.3, -2.6), (0.62, -2.0), (1.02, -1.2), (1.4, -0.2), (1.55, 0.7), (1.5, 1.45), (1.2, 2.12), (0.7, 2.5), (0, 2.65)]
        m.lathe(prof, (0, 0, 0), 'blue', 'toy', seg=n, rot=FLAT, sharp=85, scale=(1, 1, 0.9))
        belly = [(0, -1.9), (0.5, -1.5), (0.95, -0.6), (1.28, 0.6), (1.3, 1.5), (1.05, 2.1), (0.55, 2.45), (0, 2.55)]
        m.lathe(belly, (0, -0.32, 0.05), 'sky', 'matte', seg=n, rot=FLAT, sharp=85, scale=(1.02, 1, 0.88))
        for s in (-1, 1):
            eye(m, 1.23 * s, 0.24, 1.83, 0.24, 0.95)
            cheek(m, 1.26 * s, -0.2, 1.72, 0.17, 0.95)
            m.sphere(0.6, (1.5 * s, -0.62, 0.55), 'blue', 'toy', seg=12, scale=(1, 0.2, 0.52), rot=(0, 0.5 * s, 0))
        # A gentle smile round the front
        path = []
        for i in range(m.d(13, 8)):
            a = -0.95 + 1.9 * i / (m.d(13, 8) - 1)
            path.append((1.08 * math.sin(a), -0.42 + 0.2 * (abs(a) / 0.95) ** 2, 0.72 + 1.94 * math.cos(a) ** 0.62 + 0.02))
        beads(m, path, 0.036, 'ink', 'matte', 6)
        m.torus(0.17, 0.06, (0, 1.31, 1.05), mix('blue', 'ink', 0.25), 'toy', seg=12, rseg=6, rot=FLAT)
    with m.node('tail', (0, 0.05, -2.35)):
        m.sphere(0.36, (0, 0.05, -2.6), 'blue', 'toy', seg=12, scale=(0.95, 0.7, 1.5))
        for s in (-1, 1):
            m.sphere(0.62, (0.55 * s, 0.1, -3.12), 'blue', 'toy', seg=13, scale=(1.15, 0.2, 0.62), rot=(0, 0.5 * s, 0))
    m.marker('spout', (0, 1.35, 1.05))


# ------------------------------------------------------------------ Nova
def nova(m):
    with m.node('body', (0, 0, 0)):
        m.box(1.0, 0.9, 0.36, (0, 0, 0), 'silver', 'tin', bevel=0.13)
        m.box(0.86, 0.74, 0.1, (0, 0, 0.17), 'navy', 'toy', bevel=0.05, grid=9)
        for i, (x, y) in enumerate(((-0.39, 0.33), (0.39, 0.33), (-0.39, -0.33), (0.39, -0.33), (0, 0.345), (0, -0.345), (-0.405, 0), (0.405, 0))):
            m.sphere(0.026, (x, y, 0.225), 'silver', 'metal', seg=6)
        for s in (-1, 1):
            m.torus(0.13, 0.045, (0.53 * s, 0, 0), 'steel', 'metal', seg=12, rseg=6)
    with m.node('screen', (0, 0, 0.23)):
        m.box(0.7, 0.58, 0.05, (0, 0, 0.225), 'teal', 'jelly', bevel=0.02, grid=9)
    with m.node('face', (0, 0, 0.26)):
        for s in (-1, 1):
            m.sphere(0.06, (0.14 * s, 0.05, 0.255), 'ink', 'shiny', seg=12, scale=(1, 1.35, 0.3))
            m.sphere(0.018, (0.14 * s + 0.02, 0.085, 0.272), 'white', 'glow', seg=6)
            m.sphere(0.045, (0.24 * s, -0.09, 0.25), 'pink', 'matte', seg=8, scale=(1.2, 0.7, 0.25))
        smile(m, 0, -0.06, 0.254, 0.085)
    with m.node('antenna', (0, 0.45, 0)):
        m.cyl(0.05, 0.07, 0.06, (0, 0.47, 0), 'steel', 'metal', seg=10, bevel=0)
        m.cyl(0.02, 0.026, 0.3, (0, 0.63, 0), 'steel', 'metal', seg=7, bevel=0)
        m.sphere(0.085, (0, 0.82, 0), 'butter', 'glow', seg=12)
    with m.node('thruster', (0, -0.45, 0)):
        m.lathe([(0.13, 0.03), (0.17, -0.05), (0.23, -0.14), (0.19, -0.14), (0, -0.1)], (0, -0.45, 0), 'steel', 'metal', seg=14, sharp=40)
        m.sphere(0.15, (0, -0.58, 0), 'butter', 'glow', seg=10, scale=(1, 0.5, 1))


if __name__ == '__main__':
    tb.run_many({
        'gran_galaxy': gran,
        'captain_glint': lambda m: bird(m, True),
        'magpie': lambda m: bird(m, False),
        'alien_zip': lambda m: alien(m, False),
        'alien_zap': lambda m: alien(m, True),
        'owl': owl,
        'penguin': penguin,
        'whale': whale,
        'nova': nova,
    }, budget={'gran_galaxy': 7500, 'captain_glint': 5500, 'magpie': 5500, 'alien_zip': 4200, 'alien_zap': 4200, 'owl': 3800, 'penguin': 2800, 'whale': 3600, 'nova': 3200})

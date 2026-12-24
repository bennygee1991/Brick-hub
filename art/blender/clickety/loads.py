"""What the wagons carry, one for each place in the five frame: crates, bricks, flour, stone, milk, apples, logs, letters.
Each is one mesh in one material, so the game can draw every load on a train at once."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402

W, D = 0.34, 0.92


def crate(m):
    m.bevel_steps = 1
    m.box(W, 0.4, D, (0, 0.2, 0), "oak", bevel=0.03, grid=3)
    for z in (-0.4, 0, 0.4):
        m.box(W + 0.03, 0.42, 0.08, (0, 0.21, z), "wood", bevel=0, grid=3)


def bricks(m):
    m.bevel_steps = 1
    for k in range(2):
        for i in range(3 if k == 0 else 2):
            z = -0.31 + i * 0.31 + k * 0.155
            m.box(W - 0.02, 0.19, 0.29, (0, 0.1 + k * 0.2, z), ("brick_dark", "brick")[(i + k) % 2], bevel=0.02, grid=3)


def flour(m):
    m.bevel_steps = 1
    for z in (-0.23, 0.23):
        m.lathe([(0, 0), (0.17, 0.02), (0.19, 0.16), (0.16, 0.3), (0.06, 0.36), (0.1, 0.44), (0, 0.42)], (0, 0, z), "ivory", seg=9)
        m.torus(0.065, 0.02, (0, 0.36, z), "red", seg=8, rseg=4, rot=(math.pi / 2, 0, 0))


def stone(m):
    for i, (x, y, z, r) in enumerate(((0, 0.14, -0.3, 0.19), (0.02, 0.15, 0.02, 0.21), (-0.01, 0.13, 0.32, 0.18), (0, 0.32, -0.13, 0.15), (0.01, 0.31, 0.17, 0.14))):
        m.sphere(r, (x, y, z), ("steel", "slate", "silver")[i % 3], mat="toy", seg=6, rot=(i, i * 1.7, 0))


def milk(m):
    for z in (-0.23, 0.23):
        m.lathe([(0, 0), (0.16, 0), (0.17, 0.28), (0.1, 0.38), (0.12, 0.45), (0, 0.47)], (0, 0, z), "silver", seg=10)
        m.cyl(0.175, 0.175, 0.05, (0, 0.2, z), "blue", seg=10, bevel=0, caps=False)


def apples(m):
    m.lathe([(0, 0), (0.14, 0), (0.18, 0.24), (0.15, 0.24), (0, 0.18)], (0, 0, 0), "oak", seg=10, scale=(0.95, 1, 2.4))
    for i in range(6):
        m.sphere(0.09, ((-0.05, 0.05)[i % 2], 0.27 + 0.03 * (i % 3 == 1), -0.28 + i * 0.112), ("red", "red", "green")[i % 3], seg=6)


def logs(m):
    # Lying along the wagon: end grain at both ends
    for z, y in ((-0.28, 0.15), (0.0, 0.15), (0.28, 0.15), (-0.14, 0.39), (0.14, 0.39)):
        m.cyl(0.135, 0.135, 0.5, (0, y, z), "wood", seg=9, rot=(0, 0, math.pi / 2), bevel=0)
        m.cyl(0.105, 0.105, 0.52, (0, y, z), "oak", seg=8, rot=(0, 0, math.pi / 2), bevel=0)


def letters(m):
    m.bevel_steps = 1
    for k, (c, z) in enumerate((("white", -0.2), ("sky", 0.22))):
        m.box(W - 0.04, 0.3, 0.36, (0, 0.15, z), c, bevel=0.02, grid=3)
        m.box(W, 0.32, 0.06, (0, 0.155, z), "red", bevel=0, grid=3)
        m.box(0.06, 0.32, 0.38, (0, 0.155, z), "red", bevel=0, grid=3)


tb.run_many({"load_crates": crate, "load_bricks": bricks, "load_flour": flour, "load_stone": stone, "load_milk": milk,
             "load_apples": apples, "load_logs": logs, "load_letters": letters}, budget=320)

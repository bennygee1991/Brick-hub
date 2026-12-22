"""V12 Chief Hattie's police car: white and round, checked sides, two gentle lamps on the roof. No face."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _bits import SIDE_ON, soften, wheels  # noqa: E402


def build(m):
    W, R = 1.5, 0.33
    fz, rz = 0.85, -0.85
    steps = m.d(4, 1)
    side = soften([(-1.38, 0.26, 0.14), (1.36, 0.26, 0.14), (1.42, 0.74, 0.26), (0.5, 0.92, 0.2), (-0.98, 0.92, 0.16), (-1.42, 0.84, 0.22)], steps)
    body = m.prism(side, W, (0, 0, 0), "white", mat="shiny", rot=SIDE_ON, bevel=0.15, segs=m.d(3, 1))
    for z in (fz, rz):
        for s in (-1, 1):
            m.cut(body, m.cyl(R + 0.08, R + 0.08, 0.32, (s * W / 2, R, z), "navy", mat="shiny", seg=24, rot=(0, 0, math.pi / 2), bevel=0))
    # An open cabin, so the driver shows
    m.cut(body, m.box(1.14, 0.7, 1.12, (0, 0.8, -0.2), "navy", mat="shiny", bevel=0.05))
    m.box(0.94, 0.16, 0.5, (0, 0.53, -0.3), "sky", mat="fabric", bevel=0.06)
    m.box(0.94, 0.56, 0.14, (0, 0.82, -0.6), "sky", mat="fabric", bevel=0.06)
    # Steering wheel
    if m.hi:
        m.torus(0.15, 0.026, (0, 0.92, 0.18), "navy", mat="matte", seg=14, rseg=5, rot=(-0.5, 0, 0))
        m.cyl(0.025, 0.025, 0.2, (0, 0.86, 0.27), "navy", mat="matte", seg=8, rot=(math.pi / 2 - 0.5, 0, 0))
    # Roof on four round posts, with a windscreen
    roof = soften([(-0.92, 1.56, 0.06), (0.34, 1.56, 0.06), (0.3, 1.7, 0.1), (-0.88, 1.7, 0.1)], m.d(3, 1))
    m.prism(roof, 1.26, (0, 0, 0), "white", mat="shiny", rot=SIDE_ON, bevel=0.05, segs=m.d(2, 1))
    for s in (-1, 1):
        for z0, z1 in ((0.46, 0.26), (-0.98, -0.84)):
            L = math.hypot(z1 - z0, 0.68)
            m.cyl(0.045, 0.045, L, (s * 0.55, 1.22, (z0 + z1) / 2), "white", mat="shiny", seg=10, rot=(math.atan2(z1 - z0, 0.68), 0, 0), bevel=0)
    m.box(1.02, 0.6, 0.035, (0, 1.2, 0.37), "glass", mat="glass", bevel=0.01, grid=3, rot=(-math.atan2(0.2, 0.68), 0, 0))
    # Checked band along both sides, between the wheels and past them
    size = 0.105
    for s in (-1, 1):
        m.box(0.02, size * 2, 1.9, (s * (W / 2 + 0.002), 0.655 + size / 2, 0), "sky", bevel=0, grid=3)
        for i in range(m.d(18, 9)):
            w = 1.9 / m.d(18, 9)
            m.box(0.02, size, w, (s * (W / 2 + 0.006), 0.655 + (i % 2) * size, -0.95 + (i + 0.5) * w), "navy", bevel=0, grid=3)
        # Lamps, wide apart; bumpers
        m.cyl(0.12, 0.12, 0.07, (s * 0.5, 0.6, 1.385), "silver", mat="tin", seg=16, rot=(math.pi / 2, 0, 0))
        m.cyl(0.09, 0.09, 0.05, (s * 0.5, 0.6, 1.42), "butter", mat="shiny", seg=12, rot=(math.pi / 2, 0, 0))
        m.box(0.2, 0.1, 0.05, (s * 0.52, 0.66, -1.405), "red", mat="shiny", bevel=0.02)
    m.box(1.36, 0.16, 0.16, (0, 0.33, 1.4), "navy", mat="shiny", bevel=0.065, grid=3)
    m.box(1.36, 0.16, 0.16, (0, 0.33, -1.42), "navy", mat="shiny", bevel=0.065, grid=3)
    m.box(1.06, 0.03, 0.5, (0, 0.868, 0.8), "sky", mat="shiny", bevel=0.012, grid=3, rot=(0.19, 0, 0))
    # A star badge on each side and on the bonnet
    with m.node("sticker_decal", (0, 0.7, -0.1)):
        for s in (-1, 1):
            m.cyl(0.21, 0.21, 0.03, (s * (W / 2 + 0.022), 0.66, -0.0), "navy", seg=20, rot=(0, 0, math.pi / 2), bevel=0)
            m.star(0.155, 0.05, (s * (W / 2 + 0.045), 0.655, -0.0), "white", "silver", rot=(0, s * math.pi / 2, 0), detail=m.d(2, 1))
        m.star(0.18, 0.05, (0, 0.888, 0.8), "white", "silver", rot=(-math.pi / 2 + 0.19, 0, math.pi), detail=m.d(2, 1))
    # The roof bar: two lenses the game can glow in turn
    m.box(0.92, 0.07, 0.24, (0, 1.735, -0.26), "navy", bevel=0.03, grid=3)
    for name, x, c in (("light_L", 0.27, "blue"), ("light_R", -0.27, "red")):
        with m.node(name, (x, 1.77, -0.26)):
            m.box(0.32, 0.17, 0.19, (x, 1.85, -0.26), c, mat="shiny", bevel=0.05, grid=3)
    m.box(0.14, 0.12, 0.17, (0, 1.82, -0.26), "silver", mat="tin", bevel=0.03)
    wheels(m, 0.74, fz, rz, R, 0.27)
    m.marker("driver_seat", (0, 0.61, -0.3))
    m.marker("roof", (0, 1.7, -0.6))
    m.marker("exhaust", (0.45, 0.3, -1.5))


tb.run(build, "car_police", budget=6000)

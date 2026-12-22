"""V11 The Sticky Paws doughnut van: purple and bubbly, with a giant doughnut on the roof. No face: it is a van."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _bits import SIDE_ON, doughnut, soften, wheels  # noqa: E402


def build(m):
    W, R = 1.72, 0.36
    fz, rz = 1.02, -1.0
    steps = m.d(4, 1)
    # One soft body, short nose at the front
    side = soften([(-1.7, 0.3, 0.16), (1.68, 0.3, 0.16), (1.72, 0.95, 0.3), (1.12, 1.12, 0.22), (0.72, 1.86, 0.34), (-1.7, 1.94, 0.3)], steps)
    body = m.prism(side, W, (0, 0, 0), "purple", mat="shiny", rot=SIDE_ON, bevel=0.17, segs=m.d(4, 1))
    # Wheel arches, and the room in the back
    for z in (fz, rz):
        for s in (-1, 1):
            m.cut(body, m.cyl(R + 0.09, R + 0.09, 0.38, (s * W / 2, R, z), "plum", mat="shiny", seg=24, rot=(0, 0, math.pi / 2), bevel=0))
    m.cut(body, m.box(1.2, 1.2, 1.5, (0, 1.13, -1.2), "plum", mat="shiny", bevel=0.05))
    # Three little seats for the raccoons
    for i, x in enumerate(() if not m.hi else (-0.39, 0, 0.39)):
        m.box(0.34, 0.14, 0.4, (x, 0.58, -0.72), "pink", mat="fabric", bevel=0.05)
        m.box(0.34, 0.44, 0.1, (x, 0.86, -0.52), "pink", mat="fabric", bevel=0.045)
    # The lilac stripe and bumpers
    for s in (-1, 1):
        m.box(0.03, 0.2, 2.95, (s * (W / 2 + 0.008), 0.98, -0.1), "lilac", mat="shiny", bevel=0.012, grid=3)
    m.box(1.62, 0.2, 0.2, (0, 0.38, 1.7), "white", bevel=0.08, grid=3)
    m.box(1.62, 0.18, 0.18, (0, 0.38, -1.72), "white", bevel=0.07, grid=3)
    # Glass: the windscreen lies on the slope
    slope = math.atan2(1.86 - 1.12, 1.12 - 0.72)
    m.box(1.34, 0.56, 0.05, (0, 1.47, 0.945), "white", bevel=0.02, grid=3, rot=(-(math.pi / 2 - slope), 0, 0))
    m.box(1.22, 0.45, 0.05, (0, 1.478, 0.965), "glass", mat="glass", bevel=0.02, grid=3, rot=(-(math.pi / 2 - slope), 0, 0))
    for s in (-1, 1):
        m.prism(soften([(0.02, 1.2, 0.08), (0.86, 1.2, 0.08), (0.62, 1.68, 0.1), (0.02, 1.68, 0.08)], m.d(3, 1)), 0.05, (s * (W / 2 + 0.005), 0, 0), "white", rot=SIDE_ON, bevel=0.015, segs=1)
        m.prism(soften([(0.08, 1.26, 0.06), (0.77, 1.26, 0.06), (0.585, 1.62, 0.07), (0.08, 1.62, 0.06)], m.d(3, 1)), 0.05, (s * (W / 2 + 0.018), 0, 0), "glass", mat="glass", rot=SIDE_ON, bevel=0.012, segs=1)
        m.box(0.05, 0.05, 0.2, (s * (W / 2 + 0.02), 1.1, 0.16), "silver", mat="tin", bevel=0.02)
        # Lamps, set wide and low, with an orange one beside
        m.cyl(0.13, 0.13, 0.07, (s * 0.6, 0.72, 1.7), "silver", mat="tin", seg=16, rot=(math.pi / 2, 0, 0))
        m.cyl(0.1, 0.1, 0.05, (s * 0.6, 0.72, 1.735), "butter", mat="shiny", seg=12, rot=(math.pi / 2, 0, 0))
        m.box(0.12, 0.2, 0.05, (s * 0.76, 0.72, -1.7), "red", mat="shiny", bevel=0.02)
        m.cyl(0.035, 0.035, 0.18, (s * 0.92, 1.36, 0.92), "white", seg=8, rot=(0, 0, math.pi / 2), bevel=0)
        m.box(0.08, 0.24, 0.16, (s * 1.0, 1.38, 0.92), "purple", mat="shiny", bevel=0.035)
    # Paw prints on both sides
    with m.node("sticker_decal", (0, 1.4, -0.72)):
        for s in (-1, 1):
            x = s * (W / 2 + 0.004)
            m.sphere(0.17, (x, 1.36, -0.72), "white", seg=12, scale=(0.14, 0.82, 1.1))
            for k, (dz, dy) in enumerate(((-0.2, 0.13), (-0.075, 0.23), (0.075, 0.23), (0.2, 0.13))):
                m.sphere(0.068, (x, 1.36 + dy, -0.72 + dz), "white", seg=8, scale=(0.3, 1.15, 1))
    # The back door lifts up on its top edge
    with m.node("doors", (0, 1.76, -1.72)):
        m.box(1.3, 1.2, 0.07, (0, 1.14, -1.72), "purple", mat="shiny", bevel=0.03)
        m.box(0.86, 0.38, 0.05, (0, 1.42, -1.75), "white", bevel=0.02, grid=3)
        m.box(0.76, 0.28, 0.05, (0, 1.42, -1.765), "glass", mat="glass", bevel=0.02, grid=3)
        m.box(1.3, 0.14, 0.03, (0, 0.98, -1.762), "lilac", mat="shiny", bevel=0.012, grid=3)
        m.box(0.3, 0.06, 0.06, (0, 0.78, -1.775), "silver", mat="tin", bevel=0.02)
    # The giant doughnut, on a little white stand
    m.cyl(0.26, 0.34, 0.12, (0, 1.95, -0.5), "white", seg=20)
    with m.node("doughnut", (0, 2.0, -0.5)):
        doughnut(m, 0.47, (0, 2.22, -0.5), seg=m.d(28, 14), tube=m.d(9, 6), sprinkles=m.d(20, 6), drips=7)
    wheels(m, 0.835, fz, rz, R, 0.3)
    m.marker("driver_seat", (0, 0.75, 0.3))
    m.marker("roof", (0, 1.95, 0.3))
    m.marker("exhaust", (0.5, 0.32, -1.8))


tb.run(build, "car_doughnutvan", budget=7000)

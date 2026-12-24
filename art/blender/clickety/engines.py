"""The steam engines: the Little Tank Engine, the Branch Line Steamer and the Big Tender Engine."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _rail import ACROSS, axle, bell, boiler, buffers, chimney, dome, end_pane, frame, lamp, name_plate, pane, rods, roof  # noqa: E402


def cab(m, x, L, y0, y1, W=1.72, roof_col="navy", over=0.3, window="square", front=0.0):
    """A cab with walls you can see through: sides with windows, an open back, a curved roof."""
    h = y1 - y0
    t = 0.12
    low = h * 0.44
    for s in (-1, 1):
        z = s * (W / 2 - t / 2)
        m.box(L, low, t, (x, y0 + low / 2, z), "white", mat="accent", bevel=0.03, grid=3)
        for dx in (-L / 2 + 0.09, L / 2 - 0.09):
            m.box(0.18, h, t, (x + dx, y0 + h / 2, z), "white", mat="accent", bevel=0.03, grid=3)
        m.box(L, 0.16, t, (x, y1 - 0.08, z), "white", mat="accent", bevel=0.03, grid=3)
        m.box(L + 0.02, 0.07, t + 0.05, (x, y0 + low, z), "white", mat="accent2", bevel=0.02, grid=3)
        name_plate(m, x, y0 + low * 0.5, s * (W / 2 + 0.01), s, w=min(0.9, L - 0.26))
    # The front wall, with an upright window each side of the boiler (square, so they never look like eyes)
    m.box(t, h, W - 0.06, (x + L / 2 - t / 2, y0 + h / 2, 0), "white", mat="accent", bevel=0.03, grid=3)
    for s in (-1, 1):
        end_pane(m, x + L / 2 + 0.01, y1 - 0.36 - front, s * 0.66, 0.2, 0.46, 1, "yellow")
    # The floor and the firebox door inside, so it isn't hollow
    m.box(L, 0.1, W - 0.2, (x, y0 + 0.03, 0), "wood", mat="toy", bevel=0.01, grid=3)
    m.box(0.12, low, 0.7, (x + L / 2 - 0.2, y0 + low / 2, 0), "slate", bevel=0.03, grid=3)
    roof(m, x, y1 + 0.06, L + over, W + 0.22, roof_col)
    m.marker("cab", (x + L * 0.1, 2.0, 0))


def tank_engine(m):
    L = 3.6
    frame(m, L)
    buffers(m, L)
    r = 0.36
    for i, x in enumerate((1.02, 0.1, -0.82)):
        axle(m, f"wheel_{i + 1}", x, r, "red")
    rods(m, -0.82, 1.02, r)
    boiler(m, -0.7, 1.52, 1.42, 0.5)
    m.box(0.5, 0.36, 0.9, (1.25, 0.93, 0), "navy", bevel=0.04, grid=3)
    # Water tanks hugging the boiler
    for s in (-1, 1):
        m.box(1.62, 0.78, 0.4, (0.2, 1.17, s * 0.62), "white", mat="accent", bevel=0.1, grid=3)
        m.box(1.5, 0.08, 0.05, (0.2, 1.4, s * 0.825), "white", mat="accent2", bevel=0.02, grid=3)
        m.cyl(0.12, 0.12, 0.1, (0.55, 1.58, s * 0.62), "yellow", mat="tin", seg=12, bevel=0.02)
        m.box(0.42, 0.06, 0.24, (1.5, 0.6, s * 0.78), "navy", bevel=0.02, grid=3)
    chimney(m, 1.27, 1.88, 0.66, 0.18)
    dome(m, 0.42, 1.88)
    bell(m, -0.16, 1.88)
    cab(m, -1.17, 1.02, 0.78, 2.12)
    lamp(m, "lamp_front", 1.72, 1.98, 0, 0.13)
    m.box(0.36, 0.08, 0.1, (1.52, 1.86, 0), "navy", bevel=0.02, grid=3)


def branch_steamer(m):
    L = 4.0
    frame(m, L)
    buffers(m, L)
    axle(m, "wheel_1", 1.36, 0.27, "red", spokes=6)
    for i, x in enumerate((0.42, -0.72)):
        axle(m, f"wheel_{i + 2}", x, 0.46, "red", spokes=8)
        for s in (-1, 1):
            # Curved splashers over the big wheels
            n = m.d(10, 5)
            pts = [(0.62 * math.cos(math.pi * k / n), 0.46 + 0.5 * math.sin(math.pi * k / n)) for k in range(n + 1)]
            m.prism([(0.62, 0.42)] + pts + [(-0.62, 0.42)], 0.24, (x, 0.28, s * 0.68), "white", mat="accent", bevel=0.03, segs=1)
            for k in range(m.d(9, 0)):
                a = math.pi * (k + 0.5) / 9
                m.box(0.23, 0.05, 0.27, (x + 0.63 * math.cos(a), 0.74 + 0.51 * math.sin(a), s * 0.68), "white", mat="accent2", bevel=0, grid=3, rot=(0, 0, a + math.pi / 2))
    rods(m, -0.72, 0.42, 0.46)
    boiler(m, -0.8, 1.72, 1.5, 0.47)
    m.box(0.5, 0.45, 0.8, (1.42, 0.98, 0), "navy", bevel=0.04, grid=3)
    chimney(m, 1.44, 1.93, 0.68, 0.16, cap="brick", capmat="tin")
    dome(m, 0.62, 1.93, 0.22, 0.4, "brick")
    # Safety valve
    for z in (-0.09, 0.09):
        m.cyl(0.06, 0.08, 0.3, (-0.3, 2.08, z), "yellow", mat="tin", seg=10, bevel=0.015)
    m.cyl(0.2, 0.24, 0.1, (-0.3, 1.97, 0), "yellow", mat="tin", seg=14, bevel=0.02)
    cab(m, -1.36, 1.08, 0.78, 2.2, roof_col="slate", over=0.42)
    lamp(m, "lamp_front", 1.92, 2.04, 0, 0.13)
    m.box(0.36, 0.08, 0.1, (1.72, 1.92, 0), "navy", bevel=0.02, grid=3)


def tender_engine(m):
    # The engine at the front of the length, its tender behind
    X = 1.0
    with_frame = m.box(3.8, 0.2, 1.4, (X, 0.78, 0), "navy", bevel=0.04, grid=2)
    del with_frame
    m.box(0.14, 0.34, 1.66, (2.9, 0.82, 0), "red", bevel=0.045, grid=3)
    for s in (-1, 1):
        m.cyl(0.07, 0.09, 0.16, (3.0, 0.82, s * 0.5), "slate", seg=10, rot=(0, 0, math.pi / 2), bevel=0)
        m.cyl(0.15, 0.15, 0.06, (3.08, 0.82, s * 0.5), "silver", mat="tin", seg=16, rot=(0, 0, math.pi / 2), bevel=0.02)
    for i, x in enumerate((2.62, 2.12)):
        axle(m, f"wheel_{i + 1}", x, 0.24, "red", spokes=6)
    for i, x in enumerate((1.36, 0.46, -0.44)):
        axle(m, f"wheel_{i + 3}", x, 0.44, "red", spokes=6 if not m.hi else 8)
    rods(m, -0.44, 1.36, 0.44)
    boiler(m, -0.5, 2.7, 1.62, 0.5, smoke=0.62)
    # A running board with a white line, and rounded smoke deflectors
    for s in (-1, 1):
        m.box(3.4, 0.1, 0.44, (1.2, 1.02, s * 0.68), "white", mat="accent", bevel=0.03, grid=3)
        m.box(3.4, 0.05, 0.04, (1.2, 1.02, s * 0.905), "white", bevel=0, grid=3)
        m.box(0.8, 0.7, 0.07, (2.4, 1.52, s * 0.72), "white", mat="accent", bevel=0.03, grid=3)
        m.box(0.62, 0.06, 0.09, (2.4, 1.72, s * 0.72), "white", mat="accent2", bevel=0.015, grid=3)
        m.box(0.6, 0.3, 0.2, (2.3, 0.72, s * 0.78), "navy", bevel=0.05, grid=3)
    chimney(m, 2.4, 2.08, 0.52, 0.18)
    dome(m, 1.5, 2.08, 0.23, 0.3)
    m.cyl(0.18, 0.22, 0.16, (0.7, 2.14, 0), "yellow", mat="tin", seg=14, bevel=0.03)
    cab(m, -0.92, 1.0, 0.86, 2.42, W=1.76, over=0.36)
    lamp(m, "lamp_front", 2.88, 2.18, 0, 0.13)
    m.box(0.36, 0.08, 0.1, (2.68, 2.06, 0), "navy", bevel=0.02, grid=3)
    # The tender
    with m.node("tender", (-2.2, 0, 0)):
        m.box(1.5, 0.2, 1.4, (-2.24, 0.74, 0), "navy", bevel=0.04, grid=2)
        m.box(1.44, 0.8, 1.6, (-2.24, 1.22, 0), "white", mat="accent", bevel=0.08, grid=3)
        for s in (-1, 1):
            m.box(1.2, 0.07, 0.04, (-2.24, 1.4, s * 0.81), "white", mat="accent2", bevel=0.015, grid=3)
            m.box(1.2, 0.07, 0.04, (-2.24, 1.04, s * 0.81), "white", bevel=0.015, grid=3)
        for i in range(m.d(9, 5)):
            a = i * 2.4
            rr = 0.16 + 0.42 * math.sqrt((i + 0.4) / 9)
            m.sphere(0.2 + 0.05 * ((i * 7) % 3), (-2.24 + rr * math.cos(a), 1.66 + 0.16 * (1 - rr), rr * 1.1 * math.sin(a)), "navy", mat="matte", seg=6, rot=(i, i * 2, 0))
        m.box(0.1, 0.3, 1.5, (-2.96, 0.8, 0), "red", bevel=0.03, grid=3)
    for i, x in enumerate((-1.84, -2.62)):
        axle(m, f"wheel_{i + 6}", x, 0.3, "red", spokes=6)


tb.run_many({"tank_engine": tank_engine, "branch_steamer": branch_steamer, "tender_engine": tender_engine},
            budget={"tank_engine": 8000, "branch_steamer": 8000, "tender_engine": 10000})

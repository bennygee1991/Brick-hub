"""The Yard Shunter and the Mainline Diesel."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _rail import axle, buffers, end_pane, frame, lamp, name_plate, pane, rods, roof  # noqa: E402


def hazard(m, x, y, h=0.34, w=1.62, face=1):
    """Yellow and ink slanting stripes on a buffer beam."""
    m.box(0.12, h, w, (x, y, 0), "yellow", bevel=0.03, grid=3)
    n = 6
    for i in range(n):
        z = -w / 2 + (i + 0.5) * w / n
        k = w / n * 0.25
        zs = [(z - k - 0.06, -h / 2 + 0.03), (z + k - 0.06, -h / 2 + 0.03), (z + k + 0.06, h / 2 - 0.03), (z - k + 0.06, h / 2 - 0.03)]
        m.prism([(-a, b) for a, b in zs] if face > 0 else zs, 0.02, (x + face * 0.065, y, 0), "ink", rot=(0, face * math.pi / 2, 0), bevel=0)


def yard_shunter(m):
    L = 3.2
    frame(m, L, y=0.62)
    for e in (1, -1):
        hazard(m, e * (L / 2 - 0.08), 0.74, face=e)
        for s in (-1, 1):
            m.cyl(0.08, 0.1, 0.14, (e * (L / 2 + 0.02), 0.74, s * 0.52), "slate", seg=10, rot=(0, 0, math.pi / 2), bevel=0)
            m.cyl(0.15, 0.15, 0.06, (e * (L / 2 + 0.1), 0.74, s * 0.52), "silver", mat="tin", seg=16, rot=(0, 0, math.pi / 2), bevel=0.02)
    axle(m, "wheel_1", 0.82, 0.38, "navy", tyre="slate")
    axle(m, "wheel_2", -0.82, 0.38, "navy", tyre="slate")
    rods(m, -0.82, 0.82, 0.38)
    # The bonnet: long and low, with grille slats and an exhaust stack
    m.box(1.86, 0.92, 1.3, (0.52, 1.18, 0), "white", mat="accent", bevel=0.12, grid=2)
    m.box(1.4, 0.07, 0.9, (0.52, 1.66, 0), "slate", bevel=0.025, grid=3)
    for i in range(m.d(7, 3)):
        x = 0.02 + i * 1.1 / m.d(6, 2)
        for s in (-1, 1):
            m.box(0.07, 0.46, 0.04, (x, 1.24, s * 0.66), "navy", bevel=0.01, grid=3)
    for s in (-1, 1):
        m.box(1.7, 0.09, 0.04, (0.52, 0.86, s * 0.66), "white", mat="accent2", bevel=0.015, grid=3)
    for i in range(4):
        m.box(0.05, 0.07, 0.8, (1.46, 0.98 + i * 0.13, 0), "navy", bevel=0.01, grid=3)
    m.cyl(0.1, 0.12, 0.42, (0.95, 1.86, 0.2), "slate", seg=12, bevel=0.02)
    m.cyl(0.13, 0.13, 0.07, (0.95, 2.06, 0.2), "navy", seg=12, bevel=0.015)
    m.marker("exhaust", (0.95, 2.16, 0.2))
    # The cab: big square windows all round
    x, y0, y1, W, cl = -0.98, 0.72, 2.08, 1.68, 1.12
    m.box(cl, y1 - y0, W, (x, (y0 + y1) / 2, 0), "white", mat="accent", bevel=0.07, grid=2)
    for s in (-1, 1):
        pane(m, x, 1.68, s * W / 2, 0.74, 0.5, s)
        m.box(cl - 0.06, 0.08, 0.05, (x, 1.3, s * (W / 2 + 0.005)), "white", mat="accent2", bevel=0.015, grid=3)
        name_plate(m, x, 1.05, s * (W / 2 + 0.01), s, 0.82)
        # Chunky handrails
        for xx in (-0.36, -1.6):
            m.cyl(0.035, 0.035, 0.7, (xx, 1.15, s * (W / 2 + 0.06)), "white", seg=8, bevel=0)
    end_pane(m, x + cl / 2, 1.88, 0, 1.2, 0.22, 1)
    end_pane(m, x - cl / 2, 1.68, 0, 1.2, 0.5, -1)
    roof(m, x, 2.12, cl + 0.24, W + 0.16, "navy", rise=0.16)
    m.marker("cab", (x + 0.1, 1.95, 0))
    # One lamp each end, up to one side
    lamp(m, "lamp_front", 1.48, 1.52, 0.42, 0.11)
    lamp(m, "lamp_back", -1.56, 1.1, 0.52, 0.1, face=-1)


def mainline_diesel(m):
    m.bevel_steps = 1
    L = 5.6
    W = 1.7
    m.box(L - 0.9, 0.22, 1.4, (0, 0.72, 0), "navy", bevel=0.05, grid=2)
    # The body: a soft-nosed loaf, both ends alike
    y0, y1 = 0.8, 2.02
    n = m.d(6, 3)
    def nose(e):
        out = []
        for i in range(n + 1):
            a = math.pi / 2 * i / n
            out.append((e * (L / 2 - 0.62 + 0.56 * math.cos(a)), y1 - 0.6 + 0.6 * math.sin(a)))
        return out
    side = [(-L / 2 + 0.1, y0), (L / 2 - 0.1, y0)] + nose(1) + nose(-1)[::-1]
    m.prism(side, W, (0, 0, 0), "white", mat="accent", bevel=0.16, segs=m.d(3, 1))
    for s in (-1, 1):
        z = s * (W / 2 + 0.005)
        m.box(L - 0.9, 0.26, 0.05, (0, 1.16, z), "white", mat="accent2", bevel=0.02, grid=3)
        for e in (1, -1):
            pane(m, e * 1.98, 1.62, s * W / 2, 0.42, 0.36, s)
            name_plate(m, 0, 1.16, s * (W / 2 + 0.03), s, 0.9) if e > 0 else None
            m.box(0.06, 0.86, 0.05, (e * 1.66, 1.42, z), "slate", bevel=0.01, grid=3)
        for i in range(m.d(8, 4)):
            m.box(0.08, 0.34, 0.05, (-1.12 + i * 2.24 / m.d(7, 3), 1.64, z), "slate", bevel=0.015, grid=3)
    # One wide wrap-round windscreen at each end (one pane, never two)
    for e in (1, -1):
        m.box(0.07, 0.42, 1.3, (e * (L / 2 - 0.1), 1.66, 0), "white", bevel=0.03, grid=3, rot=(0, 0, e * 0.42))
        m.box(0.07, 0.32, 1.2, (e * (L / 2 - 0.07), 1.67, 0), "glass", mat="glass", bevel=0.025, grid=3, rot=(0, 0, e * 0.42))
        m.box(0.12, 0.3, 1.5, (e * (L / 2 - 0.02), 0.86, 0), "slate", bevel=0.05, grid=3)
        for s in (-1, 1):
            m.cyl(0.07, 0.09, 0.12, (e * (L / 2 + 0.05), 0.82, s * 0.5), "slate", seg=10, rot=(0, 0, math.pi / 2), bevel=0)
            m.cyl(0.14, 0.14, 0.06, (e * (L / 2 + 0.12), 0.82, s * 0.5), "silver", mat="tin", seg=14, rot=(0, 0, math.pi / 2), bevel=0.02)
        lamp(m, "lamp_front" if e > 0 else "lamp_back", e * (L / 2 - 0.02), 1.2, 0.45 * e, 0.11, face=e)
        m.marker("cab" if e > 0 else "cab_back", (e * 1.98, 1.9, 0))
    m.box(3.3, 0.1, 1.2, (0, 2.03, 0), "slate", bevel=0.04, grid=2)
    # Three round fans on the roof
    for i, x in enumerate((-1.0, 0, 1.0)):
        m.cyl(0.42, 0.42, 0.06, (x, 2.1, 0), "navy", seg=20, bevel=0.015)
        m.torus(0.42, 0.045, (x, 2.13, 0), "silver", mat="tin", seg=20, rseg=6, rot=(math.pi / 2, 0, 0))
        with m.node(f"fan_{i + 1}", (x, 2.14, 0)):
            for k in range(2):
                m.box(0.72, 0.03, 0.13, (x, 2.145, 0), "silver", mat="tin", bevel=0.01, grid=3, rot=(0, math.pi / 2 * k, 0))
    # Two bogies with three axles each
    k = 1
    for b, bx in (("bogie_front", 1.62), ("bogie_back", -1.62)):
        for s in (-1, 1):
            m.box(1.66, 0.2, 0.12, (bx, 0.42, s * 0.86), "navy", bevel=0.04, grid=3)
            for dx in (-0.6, 0, 0.6):
                m.box(0.2, 0.26, 0.16, (bx + dx, 0.36, s * 0.86), "slate", bevel=0.03, grid=3)
        for dx in (0.6, 0, -0.6):
            axle(m, f"wheel_{k}", bx + dx, 0.27, "slate", tyre="navy", spokes=4, plain=True)
            k += 1


tb.run_many({"yard_shunter": yard_shunter, "mainline_diesel": mainline_diesel}, budget={"yard_shunter": 7000, "mainline_diesel": 8000})

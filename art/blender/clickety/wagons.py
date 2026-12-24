"""Cars for goods: the Open Wagon, the Hopper, the Milk Tank Wagon and the Log Flatbed. Each holds five."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _rail import axle, couplers, frame  # noqa: E402


def slots(m, L, y):
    """Where the five loads stand: a five frame."""
    for i in range(5):
        m.marker(f"load_{i + 1}", (-L * 0.4 + (i + 0.5) * L * 0.16, y, 0))


def wagon_open(m):
    m.bevel_steps = 1
    L, W = 2.4, 1.52
    frame(m, L - 0.1, y=0.52, w=1.36, h=0.16)
    couplers(m, L)
    axle(m, "wheel_1", 0.7, 0.26, "slate", spokes=4, plain=True)
    axle(m, "wheel_2", -0.7, 0.26, "slate", spokes=4, plain=True)
    y = 0.6
    m.box(L - 0.12, 0.1, W - 0.06, (0, y + 0.05, 0), "oak", mat="plank", bevel=0.02, grid=3)
    for i in range(1, 5):
        m.box(0.04, 0.05, W - 0.24, (-L * 0.4 + i * L * 0.16, y + 0.12, 0), "wood", bevel=0.01, grid=3)
    for k in range(2):
        yy = y + 0.17 + k * 0.23
        for s in (-1, 1):
            m.box(L - 0.12, 0.21, 0.08, (0, yy, s * (W / 2 - 0.04)), "wood", mat="plank", bevel=0.02, grid=3)
            m.box(0.08, 0.21, W - 0.1, (s * (L / 2 - 0.1), yy, 0), "wood", mat="plank", bevel=0.02, grid=3)
    for e in (-1, 1):
        for s in (-1, 1):
            m.box(0.16, 0.5, 0.05, (e * (L / 2 - 0.16), y + 0.29, s * (W / 2 + 0.01)), "navy", bevel=0.015, grid=3)
    for s in (-1, 1):
        for x in (-0.36, 0.36):
            m.box(0.08, 0.48, 0.05, (x, y + 0.29, s * (W / 2 + 0.01)), "navy", bevel=0.015, grid=3)
    slots(m, L, y + 0.1)


def hopper(m):
    m.bevel_steps = 1
    L, W = 2.4, 1.52
    frame(m, L - 0.1, y=0.5, w=0.9, h=0.14)
    couplers(m, L)
    axle(m, "wheel_1", 0.78, 0.26, "slate", spokes=4, plain=True)
    axle(m, "wheel_2", -0.78, 0.26, "slate", spokes=4, plain=True)
    # A funnel: wide at the top, meeting at a chute underneath
    t, b = (L / 2 - 0.08, W / 2), (0.42, 0.42)
    yt, ym, yb = 1.44, 1.1, 0.56
    def ring(hx, hz, y):
        return [(hx, y, hz), (-hx, y, hz), (-hx, y, -hz), (hx, y, -hz)]
    v = ring(*t, yt) + ring(*t, ym) + ring(*b, yb) + ring(t[0] - 0.1, t[1] - 0.1, yt) + ring(t[0] - 0.1, t[1] - 0.1, 1.16)
    f = []
    def band(a, c, flip=False):
        for i in range(4):
            j = (i + 1) % 4
            q = [a + i, a + j, c + j, c + i]
            f.append(q if flip else q[::-1])
    band(4, 0)
    band(8, 4)
    band(0, 12)
    band(12, 16)
    f.append([16, 17, 18, 19][::-1])
    f.append([8, 9, 10, 11])
    m.solid(v, f, col="steel", smooth_angle=10)
    for s in (-1, 1):
        for x in (-0.8, -0.27, 0.27, 0.8):
            m.box(0.08, 0.36, 0.06, (x, 1.27, s * (W / 2 + 0.01)), "slate", bevel=0.015, grid=3)
        m.box(L - 0.1, 0.08, 0.1, (0, yt, s * (W / 2 - 0.03)), "slate", bevel=0.025, grid=3)
        m.box(0.1, 0.08, W, (s * (L / 2 - 0.1), yt, 0), "slate", bevel=0.025, grid=3)
    with m.node("chute", (0, 0.56, 0)):
        m.box(0.7, 0.14, 0.7, (0, 0.44, 0), "yellow", bevel=0.03, grid=3)
    # A ladder at one end
    for z in (-0.16, 0.16):
        m.cyl(0.03, 0.03, 0.86, (-L / 2 + 0.02, 1.02, 0.4 + z), "silver", seg=6, bevel=0)
    for i in range(m.d(4, 2)):
        m.cyl(0.025, 0.025, 0.32, (-L / 2 + 0.02, 0.72 + i * 0.2, 0.4), "silver", seg=6, rot=(math.pi / 2, 0, 0), bevel=0)
    slots(m, L, 1.2)


def milk_tank(m):
    m.bevel_steps = 1
    L, W = 2.4, 1.52
    frame(m, L - 0.1, y=0.52, w=1.36, h=0.16)
    couplers(m, L)
    axle(m, "wheel_1", 0.7, 0.26, "slate", spokes=4, plain=True)
    axle(m, "wheel_2", -0.7, 0.26, "slate", spokes=4, plain=True)
    R, y = 0.6, 1.22
    m.lathe([(0, -0.98), (R * 0.7, -0.98), (R * 0.94, -0.92), (R, -0.8), (R, 0.8), (R * 0.94, 0.92), (R * 0.7, 0.98), (0, 0.98)], (0, y, 0), "cream", mat="shiny", seg=28, rot=(0, 0, math.pi / 2))
    for x in (-0.6, 0.6):
        m.box(0.2, 0.26, 1.1, (x, 0.68, 0), "navy", bevel=0.04, grid=3)
    # Friesian patches: flat blobs on the curve, on the sides only
    def blob(cx, ca, rx, ra, k):
        n = m.d(12, 8)
        pts = [(cx + rx * (1 + 0.22 * math.sin(3 * a + k)) * math.cos(a), ca + ra * (1 + 0.2 * math.sin(2 * a + k * 2)) * math.sin(a)) for a in (math.tau * i / n for i in range(n))]
        rr = R + 0.012
        def at(px, pa):
            return (px, y + rr * math.sin(pa), rr * math.cos(pa))
        v = [at(cx, ca)] + [at((cx + p[0]) / 2, (ca + p[1]) / 2) for p in pts] + [at(*p) for p in pts]
        f = []
        for i in range(n):
            j = (i + 1) % n
            f += [[0, 1 + i, 1 + j], [1 + i, 1 + n + i, 1 + n + j, 1 + j]]
        m.strip(v, f, "navy", mat="shiny")
    for cx, ca, rx, ra, k in ((-0.5, 0.35, 0.26, 0.36, 0), (0.28, 0.75, 0.22, 0.3, 2), (0.56, 0.0, 0.2, 0.26, 4), (-0.1, -0.12, 0.16, 0.22, 1),
                              (-0.35, 2.7, 0.24, 0.34, 3), (0.4, 2.3, 0.24, 0.32, 1), (0.5, 3.2, 0.18, 0.24, 5), (-0.6, 2.0, 0.16, 0.24, 2)):
        blob(cx, ca, rx, ra, k)
    m.cyl(0.2, 0.22, 0.12, (0, y + R + 0.03, 0), "slate", seg=16, bevel=0.02)
    with m.node("hatch", (-0.18, y + R + 0.1, 0)):
        m.cyl(0.24, 0.24, 0.07, (0, y + R + 0.12, 0), "silver", mat="tin", seg=16, bevel=0.025)
        m.sphere(0.05, (0, y + R + 0.19, 0), "yellow", seg=8)
    for x in (0.3, 0.54):
        m.cyl(0.025, 0.025, 1.0, (x, 1.12, 0.7), "silver", seg=6, bevel=0)
    for i in range(m.d(5, 2)):
        m.cyl(0.022, 0.022, 0.24, (0.42, 0.72 + i * 0.2, 0.7), "silver", seg=6, rot=(0, 0, math.pi / 2), bevel=0)
    slots(m, L, y + R)


def log_flatbed(m):
    m.bevel_steps = 1
    L, W = 3.2, 1.52
    frame(m, L - 0.1, y=0.52, w=1.36, h=0.16)
    couplers(m, L)
    axle(m, "wheel_1", 1.0, 0.26, "slate", spokes=4, plain=True)
    axle(m, "wheel_2", -1.0, 0.26, "slate", spokes=4, plain=True)
    m.box(L - 0.1, 0.12, W, (0, 0.64, 0), "oak", mat="plank", bevel=0.025, grid=2)
    for i in range(4):
        x = -1.26 + i * 0.84
        for s in (-1, 1):
            m.box(0.13, 0.72, 0.13, (x, 1.02, s * (W / 2 - 0.07)), "wood", bevel=0.03, grid=3)
            m.box(0.2, 0.16, 0.08, (x, 0.64, s * (W / 2 + 0.03)), "navy", bevel=0.02, grid=3)
            if m.hi:
                m.torus(0.05, 0.016, (x, 1.4, s * (W / 2 - 0.07)), "silver", mat="tin", seg=8, rseg=4)
    slots(m, L, 0.7)


tb.run_many({"wagon_open": wagon_open, "hopper": hopper, "milk_tank": milk_tank, "log_flatbed": log_flatbed}, budget=2200)

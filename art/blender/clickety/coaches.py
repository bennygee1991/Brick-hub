"""Cars for people and post: the Little Coach, the Big Coach, the Observation Car, the Mail Van and the Guard's Van."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _rail import axle, couplers, frame, pane, roof  # noqa: E402


def shell(m, L, y0, y1, W, per_side, col=None, upper="cream", rows=1, x0=None, x1=None, seats=True):
    """A coach: coloured below, cream above, windows in fives so the seats make a ten frame."""
    x0 = -L / 2 + 0.08 if x0 is None else x0
    x1 = L / 2 - 0.08 if x1 is None else x1
    mid = (x0 + x1) / 2
    hy = y0 + (y1 - y0) * 0.45
    paint = dict(col="white", mat="accent") if col is None else dict(col=col, mat="toy")
    m.box(x1 - x0, hy - y0, W, (mid, (y0 + hy) / 2, 0), bevel=0.05, grid=2, **paint)
    m.box(x1 - x0, y1 - hy, W - 0.02, (mid, (hy + y1) / 2, 0), upper, bevel=0.04, grid=2)
    pitch = (x1 - x0 - 0.5) / per_side
    for s in (-1, 1):
        m.box(x1 - x0 - 0.04, 0.07, 0.05, (mid, hy, s * (W / 2 + 0.005)), "white", mat="accent2", bevel=0.015, grid=3)
        for i in range(per_side):
            x = x0 + 0.25 + (i + 0.5) * pitch
            m.box(pitch * 0.76, (y1 - hy) * 0.62, 0.05, (x, (hy + y1) / 2 + 0.03, s * (W / 2 + 0.005)), "glass", mat="glass", bevel=0.02, grid=3)
            if seats:
                m.marker(f"seat_{0 if s < 0 else 1}_{i}", (x, (hy + y1) / 2 - 0.05, s * (W / 2 + 0.06)))
    return hy


def side_doors(m, L, y0, y1, W, col="white"):
    for s, n in ((-1, "door_L"), (1, "door_R")):
        with m.node(n, (0, y0, s * W / 2)):
            for e in (-1, 1):
                x = e * (L / 2 - 0.17)
                m.box(0.17, y1 - y0 - 0.2, 0.05, (x, (y0 + y1) / 2, s * (W / 2 + 0.02)), col, bevel=0.02, grid=3)
                m.box(0.05, 0.05, 0.05, (x - e * 0.04, (y0 + y1) / 2 - 0.1, s * (W / 2 + 0.06)), "yellow", mat="tin", bevel=0.01, grid=3)


def coach_little(m):
    m.bevel_steps = 1
    L, W = 3.2, 1.6
    frame(m, L - 0.1, y=0.56, w=1.4)
    couplers(m, L)
    axle(m, "wheel_1", 0.98, 0.28, "slate", spokes=4, plain=True)
    axle(m, "wheel_2", -0.98, 0.28, "slate", spokes=4, plain=True)
    shell(m, L, 0.66, 1.84, W, 5)
    side_doors(m, L, 0.66, 1.84, W)
    roof(m, 0, 1.86, L + 0.02, W + 0.1, "slate", rise=0.22)
    for x in (-0.8, 0.8):
        m.cyl(0.1, 0.12, 0.1, (x, 2.1, 0), "navy", seg=10, bevel=0.02)


def bogie(m, k, bx, gap=0.36):
    for s in (-1, 1):
        m.box(1.0, 0.16, 0.1, (bx, 0.38, s * 0.84), "navy", bevel=0.03, grid=3)
    for dx in (gap, -gap):
        axle(m, f"wheel_{k}", bx + dx, 0.25, "slate", spokes=4, plain=True)
        k += 1
    return k


def coach_big(m):
    m.bevel_steps = 1
    L, W = 4.4, 1.6
    frame(m, L - 0.1, y=0.58, w=1.36)
    couplers(m, L)
    k = bogie(m, 1, 1.46)
    bogie(m, k, -1.46)
    shell(m, L, 0.68, 1.9, W, 10)
    side_doors(m, L, 0.68, 1.9, W)
    roof(m, 0, 1.92, L + 0.02, W + 0.1, "slate", rise=0.22)
    for x in (-1.5, -0.5, 0.5, 1.5):
        m.box(0.3, 0.1, 0.24, (x, 2.17, 0), "navy", bevel=0.03, grid=3)


def observation_car(m):
    m.bevel_steps = 1
    L, W = 3.2, 1.6
    frame(m, L - 0.1, y=0.56, w=1.4)
    couplers(m, L)
    axle(m, "wheel_1", 0.98, 0.28, "slate", spokes=4, plain=True)
    axle(m, "wheel_2", -0.98, 0.28, "slate", spokes=4, plain=True)
    # A round glass end at the back
    shell(m, L, 0.66, 1.76, W, 5, x0=-0.86)
    m.cyl(W / 2, W / 2, 0.5, (-0.82, 0.91, 0), "white", mat="accent", seg=28, bevel=0.04)
    m.cyl(W / 2 - 0.03, W / 2 - 0.03, 0.56, (-0.82, 1.44, 0), "glass", mat="glass", seg=28, bevel=0.03)
    for i in range(5):
        a = math.pi / 2 + math.pi * (i + 0.5) / 5
        m.box(0.06, 0.58, 0.06, (-0.82 + math.cos(a) * (W / 2 - 0.02), 1.44, math.sin(a) * (W / 2 - 0.02)), "white", bevel=0.015, grid=3)
    m.cyl(W / 2 + 0.04, W / 2 + 0.04, 0.1, (-0.82, 1.78, 0), "slate", seg=28, bevel=0.03)
    m.box(2.4, 0.1, W + 0.08, (0.4, 1.78, 0), "slate", bevel=0.03, grid=2)
    # The dome for looking at the view, with thin ribs
    m.lathe([(0.66, 0), (0.64, 0.12), (0.5, 0.34), (0.26, 0.46), (0, 0.49)], (0.35, 1.84, 0), "glass", mat="glass", seg=24, scale=(1.45, 1, 1), ends=(False, True))
    m.lathe([(0.72, 0), (0.72, 0.07), (0.62, 0.08), (0, 0.08)], (0.35, 1.8, 0), "white", mat="accent2", seg=24, scale=(1.42, 1, 1), ends=(False, True))


def mail_van(m):
    m.bevel_steps = 1
    L, W = 2.8, 1.6
    frame(m, L - 0.1, y=0.56, w=1.4)
    couplers(m, L)
    axle(m, "wheel_1", 0.82, 0.28, "slate", spokes=4, plain=True)
    axle(m, "wheel_2", -0.82, 0.28, "slate", spokes=4, plain=True)
    m.box(L - 0.16, 1.2, W, (0, 1.26, 0), "white", mat="accent", bevel=0.06, grid=2)
    roof(m, 0, 1.88, L + 0.02, W + 0.1, "slate", rise=0.22)
    for s in (-1, 1):
        z = s * (W / 2 + 0.01)
        m.box(L - 0.2, 0.07, 0.05, (0, 1.02, z), "white", mat="accent2", bevel=0.015, grid=3)
        # An envelope, so nobody needs to read
        ex = 0.78
        m.box(0.76, 0.5, 0.05, (ex, 1.44, z + s * 0.01), "white", bevel=0.02, grid=3)
        flap = [(-0.36, 0.23), (0.36, 0.23), (0, -0.05)]
        m.prism(flap[::-1], 0.03, (ex, 1.44, z + s * 0.045), "silver", bevel=0.01, segs=1)
        m.cyl(0.07, 0.07, 0.04, (ex, 1.42, z + s * 0.07), "red", seg=12, rot=(math.pi / 2, 0, 0), bevel=0.01)
    with m.node("door_side", (-0.35, 0.7, W / 2)):
        for s in (-1, 1):
            m.box(0.86, 0.98, 0.07, (-0.35, 1.22, s * (W / 2 + 0.035)), "yellow", bevel=0.025, grid=3)
            m.box(0.07, 0.24, 0.05, (-0.06, 1.22, s * (W / 2 + 0.09)), "navy", bevel=0.015, grid=3)
    for s in (-1, 1):
        m.box(1.86, 0.07, 0.07, (-0.35, 1.76, s * (W / 2 + 0.05)), "slate", bevel=0.02, grid=3)
    with m.node("arm", (-1.2, 1.0, W / 2)):
        m.box(0.07, 0.6, 0.07, (-1.2, 1.28, W / 2 + 0.06), "silver", mat="tin", bevel=0.02, grid=3)
        m.box(0.07, 0.07, 0.26, (-1.2, 1.56, W / 2 + 0.16), "silver", mat="tin", bevel=0.02, grid=3)


def guards_van(m):
    m.bevel_steps = 1
    L, W = 2.0, 1.52
    frame(m, L - 0.1, y=0.56, w=1.4)
    couplers(m, L)
    axle(m, "wheel_1", 0.56, 0.28, "slate", spokes=4, plain=True)
    axle(m, "wheel_2", -0.56, 0.28, "slate", spokes=4, plain=True)
    # The hut, and a little veranda at the back
    m.box(1.3, 1.12, W, (0.26, 1.22, 0), "brick_dark", bevel=0.05, grid=2)
    for s in (-1, 1):
        pane(m, 0.26, 1.42, s * W / 2, 0.46, 0.4, s)
        for i in range(m.d(5, 0)):
            m.box(0.04, 1.0, 0.03, (-0.28 + i * 0.27, 1.2, s * (W / 2 + 0.005)), "wood", bevel=0, grid=3)
        m.cyl(0.045, 0.045, 1.16, (-0.86, 1.24, s * (W / 2 - 0.08)), "white", seg=8, bevel=0)
        m.box(0.44, 0.07, 0.06, (-0.64, 1.12, s * (W / 2 - 0.08)), "white", bevel=0.02, grid=3)
    m.box(0.06, 0.07, W - 0.14, (-0.86, 1.12, 0), "white", bevel=0.02, grid=3)
    for i in range(m.d(4, 2)):
        m.box(0.05, 0.42, 0.05, (-0.86, 0.9, -0.42 + i * 0.84 / m.d(3, 1)), "white", bevel=0.01, grid=3)
    m.box(L - 0.08, 0.08, W, (0, 0.7, 0), "oak", mat="plank", bevel=0.02, grid=3)
    roof(m, 0, 1.82, L + 0.06, W + 0.12, "slate", rise=0.2)
    m.cyl(0.09, 0.09, 0.34, (0.6, 2.1, 0.2), "navy", seg=12, bevel=0.02)
    m.cyl(0.13, 0.13, 0.06, (0.6, 2.28, 0.2), "navy", seg=12, bevel=0.015)
    m.marker("chimney", (0.6, 2.36, 0.2))
    m.cyl(0.13, 0.13, 0.1, (-1.0, 0.98, 0.5), "slate", seg=14, rot=(0, 0, math.pi / 2), bevel=0.02)
    with m.node("lamp_tail", (-1.05, 0.98, 0.5)):
        m.cyl(0.1, 0.1, 0.08, (-1.06, 0.98, 0.5), "red", mat="glow", seg=14, rot=(0, 0, math.pi / 2), bevel=0.02)


tb.run_many({"coach_little": coach_little, "coach_big": coach_big, "observation_car": observation_car, "mail_van": mail_van, "guards_van": guards_van},
            budget={"coach_little": 3000, "coach_big": 3500, "observation_car": 3000, "mail_van": 2500, "guards_van": 2200})

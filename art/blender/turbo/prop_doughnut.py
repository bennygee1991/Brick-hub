"""R05 A doughnut, and a box of four with a lid that flips open."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toybrick as tb  # noqa: E402
from _bits import doughnut  # noqa: E402


def one(m):
    with m.node("doughnut", (0, 0.05, 0)):
        doughnut(m, 0.1, (0, 0.05, 0), seg=m.d(16, 10), tube=6, sprinkles=m.d(12, 5), drips=4)


def box(m):
    W, H, T = 0.5, 0.15, 0.02
    m.box(W, T, W, (0, T / 2, 0), "cream", mat="card", bevel=0.005, grid=1)
    for s in (-1, 1):
        m.box(T, H - T, W, (s * (W - T) / 2, (H + T) / 2, 0), "cream", mat="card", bevel=0.005, grid=1)
        m.box(W - 2 * T, H - T, T, (0, (H + T) / 2, s * (W - T) / 2), "cream", mat="card", bevel=0.005, grid=1)
    for s in (-1, 1):
        m.box(W + 0.01, 0.045, 0.008, (0, 0.075, s * W / 2), "pink", mat="card", bevel=0.002, grid=1)
        m.box(0.008, 0.045, W + 0.01, (s * W / 2, 0.075, 0), "pink", mat="card", bevel=0.002, grid=1)
    for i in range(4):
        doughnut(m, 0.066, ((i % 2 - 0.5) * 0.22, 0.062, (i // 2 - 0.5) * 0.22), seg=m.d(12, 8), tube=4, sprinkles=0, drips=3, icing=("pink", "butter", "lilac", "pink")[i])
    with m.node("lid", (0, H, -W / 2)):
        # Built standing open; the game folds it down (a quarter turn and a bit) to shut it
        m.box(W + 0.02, W + 0.02, T, (0, H + W / 2, -W / 2 - 0.01), "cream", mat="card", bevel=0.006, grid=1)
        m.box(W * 0.62, 0.09, 0.008, (0, H + W * 0.55, -W / 2 + 0.003), "pink", mat="card", bevel=0.002, grid=1)


tb.run_many({"prop_doughnut": one, "prop_doughnutbox": box}, budget={"prop_doughnut": 400, "prop_doughnutbox": 1200})

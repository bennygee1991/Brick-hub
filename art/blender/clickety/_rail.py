"""Pieces every Clickety Junction train shares. Models are made four times their size in the game
(one grid cell is 4 here), so the bevels match the rest of the toy box; the game scales them down.
They face +x and stand with the rails at y = 0. Trains never have faces."""
import math

SIDE = (0, 0, math.pi / 2)      # a cylinder lying along x
ACROSS = (math.pi / 2, 0, 0)    # a cylinder lying along z
GAUGE = 1.2


def axle(m, name, x, r, col="red", tyre="navy", spokes=6, width=0.17, plain=False):
    """Two wheels on one axle: one thing for the game to turn about z. `plain`: lighter, for cars."""
    with m.node(name, (x, r, 0)):
        for s in (-1, 1):
            z = s * (GAUGE / 2 + 0.1)
            m.cyl(r, r, width, (x, r, z), tyre, mat="toy", seg=16 if plain else 20, rot=ACROSS, bevel=0 if plain else 0.025)
            m.cyl(r * 0.8, r * 0.8, width + 0.03, (x, r, z), col, mat="toy", seg=12 if plain else 18, rot=ACROSS, bevel=0)
            if m.hi:
                for i in range(spokes // 2):
                    m.box(r * 1.44, 0.055, width + 0.08, (x, r, z), "white" if col == tyre else tyre, bevel=0, grid=3, rot=(0, 0, math.pi * i / (spokes // 2)))
                m.cyl(r * 0.2, r * 0.2, width + 0.14, (x, r, z), "silver", seg=8, rot=ACROSS, bevel=0)


def rods(m, x0, x1, r, crank=None):
    """Side rods that go round with the wheels."""
    k = crank or r * 0.45
    for s, n in ((-1, "rod_L"), (1, "rod_R")):
        with m.node(n, ((x0 + x1) / 2, r, 0)):
            z = s * (GAUGE / 2 + 0.27)
            m.box(abs(x1 - x0) + 0.2, 0.1, 0.06, ((x0 + x1) / 2, r - k, z), "silver", mat="tin", bevel=0.025, grid=3)
            for x in (x0, x1):
                m.cyl(0.09, 0.09, 0.1, (x, r - k, z), "silver", mat="tin", seg=10, rot=ACROSS, bevel=0)


def frame(m, L, col="navy", w=1.5, y=0.68, h=0.2):
    m.box(L - 0.1, h, w, (0, y, 0), col, bevel=0.04, grid=2)


def buffers(m, L, col="red", ends=(1, -1), y=0.78):
    for e in ends:
        m.box(0.14, 0.34, 1.62, (e * (L / 2 - 0.1), y, 0), col, bevel=0.045, grid=3)
        for s in (-1, 1):
            m.cyl(0.07, 0.09, 0.16, (e * (L / 2 + 0.02), y, s * 0.5), "slate", seg=10, rot=SIDE, bevel=0)
            m.cyl(0.15, 0.15, 0.06, (e * (L / 2 + 0.1), y, s * 0.5), "silver", mat="tin", seg=16, rot=SIDE, bevel=0.02)


def lamp(m, name, x, y, z=0.0, r=0.16, face=1, rim="yellow"):
    """A round lamp on an end. The game glows it at night."""
    m.cyl(r + 0.05, r + 0.03, 0.16, (x - face * 0.06, y, z), rim, mat="tin", seg=16, rot=SIDE, bevel=0.025)
    with m.node(name, (x, y, z)):
        m.cyl(r, r, 0.08, (x + face * 0.05, y, z), "butter", mat="glow", seg=16, rot=SIDE, bevel=0.02)


def boiler(m, x0, x1, y, r, smoke=0.5):
    """The barrel, with a dark smokebox and its door at the front (x1). Handles only: never a face."""
    m.cyl(r, r, x1 - smoke - x0, ((x0 + x1 - smoke) / 2, y, 0), "white", mat="accent", seg=26, rot=SIDE, bevel=0)
    m.cyl(r + 0.03, r + 0.03, smoke, (x1 - smoke / 2, y, 0), "navy", seg=26, rot=SIDE, bevel=0.05)
    m.cyl(r * 0.78, r * 0.86, 0.08, (x1 + 0.03, y, 0), "slate", seg=22, rot=SIDE, bevel=0.03)
    # Two hinges at one side and a catch at the other, like a real door: nothing that could look like a mouth
    for dy in (-0.42, 0.42):
        m.box(0.05, 0.07, r * 0.72, (x1 + 0.09, y + dy * r, -r * 0.42), "silver", mat="tin", bevel=0.02, grid=3)
    m.box(0.07, r * 0.36, 0.07, (x1 + 0.09, y, r * 0.6), "silver", mat="tin", bevel=0.02, grid=3)
    for x in (x0 + 0.5, x1 - smoke - 0.12):
        m.cyl(r + 0.025, r + 0.025, 0.09, (x, y, 0), "white", mat="accent2", seg=26, rot=SIDE, bevel=0)


def chimney(m, x, y, h=0.72, r=0.17, cap="navy", capmat="toy"):
    m.lathe([(r * 1.5, 0), (r * 1.05, 0.12), (r, h * 0.7), (r * 1.12, h * 0.86), (0, h * 0.86)], (x, y, 0), "navy", seg=18, ends=(False, True))
    m.lathe([(r * 1.15, h * 0.8), (r * 1.6, h * 0.94), (r * 1.55, h), (r * 0.9, h), (r * 0.8, h * 0.9), (0, h * 0.9)], (x, y, 0), cap, mat=capmat, seg=18)
    m.marker("chimney", (x, y + h + 0.1, 0))


def dome(m, x, y, r=0.24, h=0.36, col="yellow"):
    m.lathe([(r * 1.35, 0), (r * 1.02, 0.08), (r, h * 0.55), (r * 0.72, h * 0.86), (0, h)], (x, y, 0), col, mat="tin", seg=18, ends=(False, True))


def bell(m, x, y):
    m.box(0.05, 0.3, 0.05, (x, y + 0.15, 0.13), "slate", bevel=0.01, grid=3)
    m.box(0.05, 0.3, 0.05, (x, y + 0.15, -0.13), "slate", bevel=0.01, grid=3)
    m.lathe([(0.13, 0.06), (0.1, 0.1), (0.075, 0.22), (0, 0.27)], (x, y, 0), "yellow", mat="tin", seg=14, ends=(False, True))


def pane(m, x, y, z, w, h, side, frame_col="white"):
    """A window in a side wall (its middle, on the wall's face)."""
    m.box(w + 0.1, h + 0.1, 0.05, (x, y, z), frame_col, bevel=0.02, grid=3)
    m.box(w, h, 0.05, (x, y, z + side * 0.02), "glass", mat="glass", bevel=0.015, grid=3)


def end_pane(m, x, y, z, w, h, face, frame_col="white"):
    m.box(0.05, h + 0.1, w + 0.1, (x, y, z), frame_col, bevel=0.02, grid=3)
    m.box(0.05, h, w, (x + face * 0.02, y, z), "glass", mat="glass", bevel=0.015, grid=3)


def roof(m, x, y, L, W, col="navy", rise=0.26, thick=0.12):
    """A curved roof running along x."""
    n = m.d(10, 5)
    R = (W * W / 4 + rise * rise) / (2 * rise)
    a = math.asin(min(1, W / 2 / R))
    top = [(R * math.sin(-a + 2 * a * i / n), R * math.cos(-a + 2 * a * i / n) - R + rise) for i in range(n + 1)]
    pts = [(-W / 2, -thick), (W / 2, -thick)] + top[::-1]
    m.prism(pts, L, (x, y, 0), col, rot=(0, math.pi / 2, 0), bevel=0.03, segs=1)


def name_plate(m, x, y, z, side, w=0.5, h=0.24):
    """A brass plate on the cab side: the game writes the engine's name on it."""
    with m.node("plate_L" if side < 0 else "plate_R", (x, y, z)):
        m.box(w, h, 0.05, (x, y, z), "yellow", mat="tin", bevel=0.02, grid=3)


def couplers(m, L):
    for e in (1, -1):
        m.box(0.16, 0.12, 0.16, (e * L / 2, 0.6, 0), "slate", bevel=0.03, grid=3)
        for s in (-1, 1):
            m.cyl(0.13, 0.13, 0.08, (e * (L / 2 + 0.01), 0.72, s * 0.5), "silver", mat="tin", seg=12, rot=(0, 0, math.pi / 2), bevel=0)

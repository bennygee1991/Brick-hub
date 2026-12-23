"""Shapes the Maths Quest board pieces share. A wooden board game: chunky, painted, standing on little bases."""
import math

DOWN = (-math.pi / 2, 0, 0)     # a flat shape laid on the table, its front upwards


def outline(rx, ry, seed=0, wob=0.05, n=72):
    """A soft island shape, different for each seed."""
    return [(rx * math.cos(a) * k, ry * math.sin(a) * k) for a, k in ((t, 1 + wob * (0.6 * math.sin(3 * t + seed * 1.7) + 0.4 * math.sin(5 * t + seed * 2.9)) - wob * 0.6) for t in (math.tau * i / n for i in range(n)))]


def slab(m, rx, ry, h, y, col, seed=0, mat='matte'):
    m.prism(outline(rx, ry, seed), h, (0, y, 0), col, mat, rot=DOWN, bevel=min(0.03, h * 0.4), segs=3)


def blob(m, rx, ry, h, at, col, seed=0, mat='matte'):
    """Paint or felt lying on the board."""
    m.prism(outline(rx, ry, seed, 0.09), h, (at[0], at[1] + h / 2, at[2]), col, mat, rot=DOWN, bevel=h * 0.4)


def disc(m, r, h, at, col, mat='matte', seg=32):
    m.cyl(r, r, h, (at[0], at[1] + h / 2, at[2]), col, mat, seg=seg, bevel=h * 0.35)


def lolly(m, x, z, h, col='leaf'):
    """A lollipop tree on its stand."""
    disc(m, h * 0.17, 0.04, (x, 0, z), 'oak')
    m.cyl(h * 0.05, h * 0.06, h * 0.55, (x, h * 0.28, z), 'wood', 'matte', seg=14)
    m.sphere(h * 0.32, (x, h * 0.75, z), col, 'matte', seg=30)


def pine(m, x, z, h):
    disc(m, h * 0.13, 0.04, (x, 0, z), 'oak')
    m.cyl(h * 0.045, h * 0.055, h * 0.3, (x, h * 0.15, z), 'wood', 'matte', seg=14)
    for i, (r, y) in enumerate(((0.27, 0.2), (0.22, 0.42), (0.16, 0.63))):
        m.lathe([(0, h * y), (h * r * 0.96, h * y), (h * r, h * (y + 0.035)), (h * 0.02, h * (y + 0.36)), (0, h * (y + 0.37))], (x, 0, z), ('leaf', 'green', 'grass')[i], 'matte', seg=28)

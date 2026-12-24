"""The fixed parts of the walk-through dolls' house. The rooms' own walls and floors are made by the game, because the children paint them.
The measurements follow src/games/dream/layout.ts. house_stairs climbs from x 1.4 up to x -1.0; house_door is hinged at
x 0 and opens by turning the whole model; house_hooks hangs from y 2.05, flat on z 0; house_roof stands on the top floor."""
import math
from _dream import FLAT, arch, tb

RISE, FOOT, HEAD = 4.5, 1.4, -1.0


def house_stairs(m):
    n = 9
    w, h = (FOOT - HEAD) / n, RISE / n
    for i in range(n):
        x, top = FOOT - w * (i + 0.5), h * (i + 1)
        m.box(w - 0.02, h + 0.06, 0.86, (x, top - 0.16 - h / 2, 0), 'cream', bevel=0.03)
        m.box(w + 0.1, 0.16, 1.04, (x + 0.02, top - 0.08, 0), 'pink' if i % 2 == 0 else 'mint', bevel=0.055)
    # A rounded rail on fat posts, each with a yellow knob
    y = lambda x: (FOOT - x) / (FOOT - HEAD) * RISE
    L = math.hypot(FOOT - HEAD, RISE) - 0.2
    m.cyl(0.075, 0.075, L, ((FOOT + HEAD) / 2, RISE / 2 + 0.85, 0.52), 'white', seg=m.d(10, 6), rot=(0, 0, math.atan2(FOOT - HEAD, RISE)), bevel=0.02)
    for i in (0, 3, 6, 8):
        x = FOOT - w * (i + 0.5)
        m.cyl(0.055, 0.07, 0.95, (x, h * (i + 1) + 0.44, 0.52), 'white', seg=m.d(10, 6), bevel=0.015)
        m.sphere(0.12, (x, y(x) + 1.22, 0.52), 'yellow', 'toy', seg=m.d(12, 8))


def house_door(m):
    m.prism(arch(1.24, 2.55, 0.5, m.d(8, 4)), 0.12, (0.62, 0.02, 0), 'teal', bevel=0.035)
    # A little round-topped window with a white frame
    m.prism(arch(0.74, 0.72, 0.33, m.d(8, 4)), 0.17, (0.62, 1.55, 0), 'white', bevel=0.025)
    m.prism(arch(0.56, 0.55, 0.25, m.d(8, 4)), 0.19, (0.62, 1.63, 0), 'butter', bevel=0.012)
    m.box(0.05, 0.56, 0.21, (0.62, 1.9, 0), 'white', bevel=0.012)
    for z in (-1, 1):
        m.box(0.86, 0.62, 0.05, (0.62, 0.5, z * 0.055), 'teal', bevel=0.024)
        m.box(0.5, 0.16, 0.05, (0.62, 1.12, z * 0.06), 'yellow', bevel=0.022)
        m.box(0.36, 0.04, 0.03, (0.62, 1.12, z * 0.09), 'ink', bevel=0.008)
        m.sphere(0.085, (1.06, 1.18, z * 0.12), 'yellow', 'shiny', seg=m.d(12, 8))
        m.cyl(0.04, 0.05, 0.08, (1.06, 1.18, z * 0.07), 'yellow', seg=8, rot=FLAT, bevel=0)


def house_hooks(m):
    m.box(1.55, 0.2, 0.08, (0, 2.05, 0.04), 'oak', 'plank', bevel=0.03)
    for x in (-0.56, 0, 0.56):
        m.cyl(0.03, 0.03, 0.16, (x, 2.03, 0.13), 'white', seg=8, rot=FLAT, bevel=0)
        m.sphere(0.06, (x, 2.03, 0.22), ('pink', 'mint', 'yellow')[round(x / 0.56) + 1], seg=m.d(10, 7))
    # A stripy scarf, a yellow raincoat and a sun hat
    for s, L in ((-1, 0.72), (1, 0.55)):
        k = m.d(4, 3)
        for i in range(k):
            m.box(0.15, L / k + 0.01, 0.07, (-0.56 + s * 0.085, 1.97 - L / k * (i + 0.5), 0.13), 'red' if i % 2 == 0 else 'white', 'fabric', bevel=0.0)
    m.torus(0.09, 0.05, (-0.56, 2.0, 0.13), 'red', 'fabric', seg=m.d(12, 8), rseg=6)
    m.prism([(-0.27, -0.72), (0.27, -0.72), (0.19, -0.12), (0.08, 0), (-0.08, 0), (-0.19, -0.12)], 0.14, (0, 2.02, 0.12), 'yellow', bevel=0.05)
    for s in (-1, 1):
        m.box(0.12, 0.5, 0.12, (s * 0.25, 1.68, 0.12), 'yellow', bevel=0.045, rot=(0, 0, s * 0.24))
    for y in (1.75, 1.58, 1.41):
        m.sphere(0.03, (0, y, 0.2), 'blue', seg=6)
    m.cyl(0.27, 0.27, 0.05, (0.56, 1.88, 0.16), 'butter', 'fabric', seg=m.d(18, 10), rot=FLAT, bevel=0.015)
    m.sphere(0.16, (0.56, 1.88, 0.19), 'butter', 'fabric', seg=m.d(12, 8), scale=(1, 1, 0.75))
    m.torus(0.155, 0.024, (0.56, 1.88, 0.2), 'pink', 'fabric', seg=m.d(12, 8), rseg=5)


def house_roof(m):
    W, H, F = 10.75, 3.8, 3.4       # half as wide as the roof, its height, and where its front is
    m.prism([(-W, 0), (W, 0), (0, H)], 6.8, (0, 0.12, 0), 'pink', 'toy', bevel=0.1)
    # Rows of round tiles down the front, each row over the one below
    rows, pitch = m.d(6, 3), H / m.d(6.4, 3.3)
    size = m.d(1.0, 1.9)
    for r in range(rows):
        y = 0.3 + pitch * r
        half = W * (1 - (y + pitch * 0.55) / H) - size * 0.05
        n = max(0, int(half * 2 / size)) + 1
        if half <= 0:
            continue
        for i in range(n):
            x = (i - (n - 1) / 2) * size
            if math.hypot(x, y - 1.75) < 1.1:
                continue
            q = [(-size * 0.47, pitch * 0.62), *[(size * 0.47 * math.cos(a), -size * 0.3 * math.sin(a) + pitch * 0.12) for a in (math.pi * (1 - k / m.d(5, 3)) for k in range(m.d(5, 3) + 1))], (size * 0.47, pitch * 0.62)]
            m.prism(q, 0.12, (x, y, F + 0.1 - 0.012 * r), 'pink' if (r + i) % 3 else 'peach', bevel=0.0)
    # White edges with a scalloped fringe
    a = math.atan2(H, W)
    L = math.hypot(W, H) + 0.25
    for s in (-1, 1):
        m.box(L, 0.34, 0.3, (s * W / 2, H / 2 + 0.26, F + 0.12), 'white', bevel=0.08, rot=(0, 0, -s * a))
    m.sphere(0.34, (0, H + 0.36, F + 0.12), 'yellow', seg=m.d(16, 9))
    # The round window
    m.cyl(1.02, 1.02, 0.26, (0, 1.75, F + 0.14), 'white', seg=m.d(28, 14), rot=FLAT, bevel=0.06)
    m.cyl(0.78, 0.78, 0.3, (0, 1.75, F + 0.15), 'sky', 'shiny', seg=m.d(28, 14), rot=FLAT, bevel=0.02)
    m.box(1.6, 0.11, 0.1, (0, 1.75, F + 0.31), 'white', bevel=0.03); m.box(0.11, 1.6, 0.1, (0, 1.75, F + 0.31), 'white', bevel=0.03)
    m.box(1.5, 0.22, 0.4, (0, 0.72, F + 0.3), 'oak', bevel=0.06)
    for i in range(5):
        m.sphere(0.17, (-0.56 + i * 0.28, 0.95, F + 0.34), ('yellow', 'red', 'white', 'lilac', 'yellow')[i], 'toy', seg=m.d(9, 6))
        m.sphere(0.13, (-0.42 + i * 0.28 - 0.14, 0.84, F + 0.42), 'green', seg=6)
    # A brick chimney with a studded cap
    m.box(1.15, 2.4, 1.15, (5.6, 2.8, -0.4), 'brick_dark', 'brick', bevel=0.05)
    m.box(1.45, 0.34, 1.45, (5.6, 4.1, -0.4), 'white', bevel=0.08)
    for x in (-0.36, 0.36):
        for z in (-0.36, 0.36):
            m.cyl(0.2, 0.2, 0.16, (5.6 + x, 4.33, -0.4 + z), 'white', seg=m.d(14, 8), bevel=0.03)
    m.marker('smoke', (5.6, 4.6, -0.4))


if __name__ == '__main__':
    tb.run_many({'house_stairs': house_stairs, 'house_door': house_door, 'house_hooks': house_hooks, 'house_roof': house_roof},
                budget={'house_stairs': 2500, 'house_door': 1500, 'house_hooks': 1500, 'house_roof': 5000})

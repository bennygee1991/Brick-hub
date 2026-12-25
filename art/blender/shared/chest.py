"""X-06 The treasure chest: oak planks, a barrel lid that opens at the back, and a heart keyhole.
The game turns the lid (110 degrees) and shows the glow."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


W, H, D = 0.9, 0.38, 0.6
R = D / 2


def barrel(r, w, n, squash=0.95):
    """Half a barrel, lying along x: its outline in z-y."""
    return [(r * math.cos(math.pi * i / n), r * squash * math.sin(math.pi * i / n)) for i in range(n + 1)]


def lid_part(m, x, w, r, col, mat, n):
    m.prism(barrel(r, w, n), w, (x, H + 0.012, 0), col, mat, rot=(0, math.pi / 2, 0), bevel=0.0)


def build(m):
    n = m.d(8, 5)
    with m.node('body'):
        for s in (1, -1):
            m.box(W - 0.02, H - 0.03, 0.05, (0, H / 2 + 0.015, s * (D / 2 - 0.035)), 'oak', 'plank', bevel=0.012, grid=99)
            m.box(0.05, H - 0.032, D - 0.08, (s * (W / 2 - 0.035), H / 2 + 0.015, 0), 'oak', 'plank', bevel=0.012, grid=99)
            m.box(0.05, 0.03, D - 0.02, (s * (W / 2 - 0.024), H - 0.005, 0), 'yellow', 'tin', bevel=0.0, grid=99)
            m.box(W - 0.02, 0.03, 0.05, (0, H - 0.004, s * (D / 2 - 0.022)), 'yellow', 'tin', bevel=0.0, grid=99)
            for z in (1, -1):
                m.box(0.13, 0.12, 0.13, (s * (W / 2 - 0.058), 0.06, z * (D / 2 - 0.058)), 'yellow', 'tin', bevel=0.02, grid=99)
            m.box(0.075, H - 0.03, 0.02, (s * 0.24, H / 2 + 0.012, D / 2 - 0.008), 'yellow', 'tin', bevel=0.0, grid=99)
        m.box(W - 0.08, 0.04, D - 0.08, (0, 0.03, 0), 'wood', bevel=0.0, grid=99)
    with m.node('lid', (0, H + 0.01, -D / 2)):
        lid_part(m, 0, W - 0.05, R - 0.012, 'oak', 'plank', n)
        for x, w in ((-W / 2 + 0.035, 0.07), (W / 2 - 0.035, 0.07), (-0.24, 0.075), (0.24, 0.075)):
            lid_part(m, x, w, R + 0.012, 'yellow', 'tin', n)
    with m.node('lock', (0, H, D / 2)):
        m.cyl(0.088, 0.088, 0.035, (0, H - 0.02, D / 2 + 0.018), 'yellow', 'shiny', seg=m.d(16, 8), rot=(math.pi / 2, 0, 0), bevel=0.01)
        k = 0.0026
        m.prism([(16 * math.sin(a) ** 3 * k, (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) * k) for a in (-math.tau * i / m.d(14, 8) for i in range(m.d(14, 8)))],
                0.01, (0, H - 0.018, D / 2 + 0.036), 'ink', 'matte', bevel=0.0)
    with m.node('glow', (0, H - 0.07, 0)):
        m.box(W - 0.12, 0.01, D - 0.12, (0, H - 0.07, 0), 'butter', 'glow', bevel=0.0, grid=99)


if __name__ == '__main__':
    tb.run(build, 'chest', budget=1000)

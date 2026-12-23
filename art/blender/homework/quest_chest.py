"""Q-10 The Maths Quest treasure chest: wood with yellow corners and lock, its lid on a hinge.

    npm run models -- homework quest_chest --render

1.2 wide, 0.95 tall when shut, standing on (0, 0, 0), its lock facing +z. The lid is a node of its own, `lid`,
hinged along its back edge: turn it about x by OPEN. What is in the chest is the game's to add."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402

W, D, H = 1.2, 0.78, 0.5       # the box
HINGE = (0, H, -D / 2 + 0.03)
OPEN = -1.75
STRAPS = (-0.38, 0.38)


def arch(r, n):
    return [(r * math.cos(math.pi * k / n), r * 0.92 * math.sin(math.pi * k / n)) for k in range(n + 1)]


def build(m):
    t = 0.09
    # Two planks a side, and a floor: a real box, so there is something to look into
    for y in (0.13, 0.37):
        for s in (-1, 1):
            m.box(W, 0.235, t, (0, y, s * (D - t) / 2), 'wood', 'plank', bevel=0.025, grid=0.6)
            m.box(t, 0.235, D - 2 * t + 0.02, (s * (W - t) / 2, y, 0), 'wood', 'plank', bevel=0.025, grid=0.6)
    m.box(W - 0.06, 0.08, D - 0.06, (0, 0.06, 0), 'wood', 'plank', bevel=0.02, grid=0.6)
    # Heaped with gold
    m.box(W - 2 * t, 0.03, D - 2 * t, (0, 0.36, 0), 'orange', 'matte', bevel=0.0, grid=0.6)
    for i in range(m.d(21, 10)):
        x, z = ((i % 7) - 3) * 0.145 + 0.03 * math.sin(i * 5.1), (i // 7 - 1) * 0.17 + 0.03 * math.sin(i * 3.3)
        m.cyl(0.095, 0.095, 0.03, (x, 0.42 + 0.05 * math.cos(x * 3) + 0.02 * math.sin(i * 7.7), z), 'yellow' if i % 3 else 'butter', 'shiny', seg=12, rot=(0.35 + 0.3 * math.sin(i * 2.7), 0, 0.4 * math.sin(i * 4.1)), bevel=0.0)
    for x in STRAPS:
        m.box(0.13, H + 0.01, 0.04, (x, H / 2, D / 2 + 0.005), 'yellow', 'toy', bevel=0.015)
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.box(0.17, 0.16, 0.17, (sx * (W / 2 - 0.065), 0.08, sz * (D / 2 - 0.065)), 'yellow', 'toy', bevel=0.035)
    with m.node('lid', HINGE):
        n = m.d(12, 6)
        r = D / 2
        shell = arch(r, n) + [(x, y) for x, y in reversed(arch(r - 0.08, n))]
        # Rings along the lid: wood, with a band at each strap and at each end
        m.prism(shell, W, (0, H, 0), 'oak', 'plank', rot=(0, math.pi / 2, 0), bevel=0.012, segs=1)
        for x in STRAPS:
            band = arch(r + 0.03, n) + [(a, b) for a, b in reversed(arch(r - 0.03, n))]
            m.prism(band, 0.13, (x, H, 0), 'yellow', 'toy', rot=(0, math.pi / 2, 0), bevel=0.012, segs=1)
        for s in (-1, 1):
            m.prism(arch(r + 0.012, n), 0.08, (s * (W / 2 - 0.03), H, 0), 'oak', 'plank', rot=(0, math.pi / 2, 0), bevel=0.02, segs=1)
        m.box(0.24, 0.26, 0.09, (0, H - 0.01, D / 2 + 0.03), 'yellow', 'toy', bevel=0.04)
        m.cyl(0.035, 0.035, 0.02, (0, H + 0.02, D / 2 + 0.08), 'ink', 'matte', seg=14, rot=(math.pi / 2, 0, 0), bevel=0.0)
        m.box(0.03, 0.08, 0.02, (0, H - 0.03, D / 2 + 0.08), 'ink', 'matte', bevel=0.0)


if __name__ == '__main__':
    tb.run(build, 'quest_chest', budget=3000)

"""Dragon Gate (Bobbin): a grassy hill with a round stone door and fifteen moon slots, a stone dragon asleep on top."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    n = m.d(10, 6)
    prof = [(3.3 * math.cos(t), 3.1 * math.sin(t)) for t in [k / n * math.pi / 2 for k in range(n + 1)]]
    m.lathe(prof, (0, 0, -0.4), 'grass', mat='matte', seg=32, scale=(1.05, 1, 0.8))
    stone = '#B8B0A2'
    m.cyl(1.6, 1.7, 0.6, (0, 1.55, 2.0), stone, mat='brick', rot=(math.pi / 2, 0, 0), seg=32)
    m.torus(0.98, 0.09, (0, 1.55, 2.32), 'yellow', seg=36, rseg=6)
    m.door(0, 2.32, 1.7, 1.55, 'teal', frame=stone, round_top=True, panels=False, step=False)
    for i in range(15):
        a = math.pi * (-0.12 + (i / 14) * 1.24)
        m.cyl(0.1, 0.1, 0.06, (math.cos(a) * 1.42, 1.55 + math.sin(a) * 1.42, 2.32), '#E9F1FF', mat='glow' if i % 5 == 0 else 'toy', rot=(math.pi / 2, 0, 0), seg=12)
    # Moon ring on the back (seen across the river)
    m.torus(1.2, 0.22, (0, 1.5, -2.65), stone, rot=(0.35, 0, 0), seg=32, rseg=8)
    m.sphere(0.55, (0, 1.5, -2.72), '#FFF3B0', mat='glow', seg=16, scale=(1, 1, 0.35))
    # Flowers on the hill
    for i in range(m.d(18, 8)):
        a, r = i * 2.39, 2.2 + (i % 3) * 0.35
        x, z = math.cos(a) * r, math.sin(a) * r * 0.8 - 0.4
        y = math.sqrt(max(0, 1 - (x * x) / (3.47 * 3.47) - ((z + 0.4) ** 2) / (2.64 * 2.64))) * 3.1
        m.sphere(0.13, (x, y + 0.08, z), ['#FFD23F', 'pink', 'white'][i % 3], seg=8)
    # Steps and a little lamp
    for i in range(2):
        m.box(2.2 - i * 0.4, 0.14, 0.5, (0, 0.07 + i * 0.14, 2.75 - i * 0.25), stone, mat='matte', bevel=0.03)
    m.cyl(0.06, 0.06, 1.3, (1.9, 0.65, 2.3), '#5A4A3A', seg=8)
    m.box(0.3, 0.32, 0.3, (1.9, 1.45, 2.3), 'yellow', mat='glow', bevel=0.04)
    m.cone(0.26, 0.2, (1.9, 1.72, 2.3), '#5A4A3A', seg=4, smooth=False)
    # The sleeping stone dragon along the top
    grey, dark = '#9AA39A', '#7F8A80'
    dx, dy, dz = 0, 3.0, -0.2
    with m.node('dragon', (dx, dy - 0.4, dz)):
        m.sphere(0.7, (dx, dy, dz), grey, mat='matte', seg=16, scale=(1.5, 0.7, 0.9))
        m.sphere(0.38, (dx + 1.05, dy + 0.05, dz + 0.25), grey, mat='matte', seg=14, scale=(1.3, 0.85, 1))
        for s in (-1, 1):
            m.cone(0.08, 0.3, (dx + 0.95, dy + 0.38, dz + 0.25 + s * 0.14), grey, mat='matte', seg=6, rot=(0, 0, -0.5))
            m.box(0.14, 0.025, 0.025, (dx + 1.3, dy + 0.12, dz + 0.25 + s * 0.17), 'ink', bevel=0.008)
        for i in range(m.d(5, 3)):
            m.cone(0.12, 0.28, (dx - 0.75 + i * 0.35, dy + 0.48, dz), dark, mat='matte', seg=5)
        m.cyl(0.16, 0.05, 1.3, (dx - 1.2, dy - 0.2, dz + 0.5), grey, mat='matte', rot=(1.2, 0, 1.2), seg=8)
        for s in (-1, 1):
            m.sphere(0.16, (dx + 0.5, dy - 0.38, dz + s * 0.45), grey, mat='matte', seg=8)
    m.marker('zzz', (1.4, 3.5, 0.2))


tb.run(build, 'dragongate')

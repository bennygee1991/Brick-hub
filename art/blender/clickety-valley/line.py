"""Everything along the line: a length of track, the buffer stop, signal, platform pieces, picture sign,
level crossing and tunnel mouth. Four times game size: the track runs along x, and signs face +z."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "lib"))
sys.path.insert(0, HERE)
import toybrick as tb  # noqa: E402

FLAT = (math.pi / 2, 0, 0)
ALONG = (0, 0, math.pi / 2)


def track_straight(m):
    """One cell. The game bends the ballast and rails to the line itself, and lays the 'sleeper' along it."""
    m.prism([(-1.36, 0), (1.36, 0), (1.0, 0.24), (-1.0, 0.24)], 4.0, (0, 0, 0), 'sand', mat='matte', rot=(0, math.pi / 2, 0), bevel=0)
    with m.node('sleeper', (0, 0.3, 0)):
        m.box(0.4, 0.14, 1.84, (0, 0.3, 0), 'wood', mat='plank', bevel=0, grid=6)
    for i in (-2, -1, 1, 2):
        m.box(0.4, 0.14, 1.84, (i * 0.8, 0.3, 0), 'wood', mat='plank', bevel=0.03, grid=6, jit=0.05)
    for s in (-1, 1):
        m.box(4.0, 0.16, 0.16, (0, 0.44, s * 0.6), 'slate', mat='metal', bevel=0.03, grid=6)


def buffer_stop(m):
    for s in (-1, 1):
        m.box(0.24, 1.5, 0.24, (0.1, 0.75, s * 0.6), 'wood', mat='plank', bevel=0.03, grid=2)
        m.box(0.22, 1.7, 0.22, (-0.45, 0.68, s * 0.6), 'wood', mat='plank', bevel=0.03, grid=2, rot=(0, 0, -0.75))
        m.box(1.5, 0.2, 0.26, (-0.35, 0.12, s * 0.6), 'wood', mat='plank', bevel=0.03, grid=2)
    m.box(0.26, 0.44, 1.9, (0.2, 0.85, 0), 'red', bevel=0.05, grid=2)
    for z in (-0.72, -0.1, 0.52):
        m.box(0.02, 0.4, 0.24, (0.34, 0.85, z + 0.1), 'white', bevel=0, grid=3)
    for s, n in ((-1, 'buffer_L'), (1, 'buffer_R')):
        with m.node(n, (0.33, 0.85, s * 0.55)):
            m.cyl(0.1, 0.12, 0.24, (0.42, 0.85, s * 0.55), 'slate', rot=ALONG, seg=8, bevel=0)
            m.cyl(0.24, 0.24, 0.1, (0.58, 0.85, s * 0.55), 'silver', mat='metal', rot=ALONG, seg=14, bevel=0.03)
    m.cyl(0.12, 0.14, 0.14, (0.15, 1.55, 0), 'navy', seg=8, bevel=0)
    m.box(0.2, 0.2, 1.3, (0.12, 1.4, 0), 'wood', bevel=0.03, grid=3)
    with m.node('lamp', (0.15, 1.72, 0)):
        m.sphere(0.17, (0.15, 1.74, 0), 'red', mat='glow', seg=10)


def signal(m):
    """The post stands at 0; the arm reaches out along +x, away from the line. Lamps show both ways."""
    m.cyl(0.32, 0.36, 0.16, (0, 0.08, 0), 'navy', seg=10, bevel=0.03)
    m.cyl(0.1, 0.13, 3.3, (0, 1.75, 0), 'white', seg=8, bevel=0)
    m.box(0.44, 1.0, 0.34, (0, 2.55, 0), 'navy', bevel=0.09, grid=3)
    m.sphere(0.15, (0, 3.46, 0), 'red', seg=8)
    for y, c, n in ((2.8, 'red', 'lamp_red'), (2.34, 'green', 'lamp_green')):
        for s in (-1, 1):
            m.box(0.36, 0.05, 0.16, (0, y + 0.2, s * 0.22), 'navy', bevel=0, grid=3)
        with m.node(n, (0, y, 0)):
            m.cyl(0.15, 0.15, 0.44, (0, y, 0), c, mat='glow', rot=FLAT, seg=12, bevel=0)
    # The little ladder
    if m.hi:
        for s in (-1, 1):
            m.box(0.04, 2.0, 0.04, (-0.26, 1.1, s * 0.13), 'slate', bevel=0, grid=4)
        for i in range(6):
            m.box(0.04, 0.04, 0.26, (-0.26, 0.35 + i * 0.32, 0), 'slate', bevel=0, grid=4)
    with m.node('arm', (0.02, 3.22, 0)):
        m.cyl(0.13, 0.13, 0.26, (0, 3.22, 0), 'navy', rot=FLAT, seg=10, bevel=0)
        m.box(1.15, 0.26, 0.09, (0.66, 3.22, 0.0), 'red', bevel=0.03, grid=4)
        m.box(0.2, 0.27, 0.1, (0.95, 3.22, 0.0), 'white', bevel=0, grid=4)


def platform_kit(m):
    """The track side is +z. 'mid' is one cell long and is repeated; 'ramp' finishes the +x end."""
    with m.node('mid', (0, 0, 0)):
        m.box(4.0, 0.62, 2.0, (0, 0.31, 0), 'stone', mat='brick', bevel=0, grid=2)
        m.box(4.0, 0.16, 2.24, (0, 0.7, 0.0), 'stone', mat='matte', bevel=0.03, grid=2)
        for i in range(5):
            m.box(3.96, 0.05, 0.26, (0, 0.795, -0.88 + i * 0.3), 'oak', mat='plank', bevel=0, grid=2, jit=0.05)
        m.box(4.0, 0.05, 0.24, (0, 0.8, 0.86), 'yellow', bevel=0, grid=2)
    with m.node('ramp', (0, 0, 6.0)):
        m.prism([(0, 0), (1.6, 0), (1.6, 0.04), (0, 0.78)], 2.2, (0, 0, 6.0), 'stone', mat='matte', bevel=0.02)
        m.box(1.72, 0.04, 0.22, (0.8, 0.42, 6.86), 'yellow', bevel=0, grid=3, rot=(0, 0, -0.432))
    with m.node('star', (0, 0, 10.0)):
        m.star(R=0.6, thick=0.06, at=(0, 0.03, 10.0), face='yellow', edge='orange', mat='glow', rot=(-math.pi / 2, 0, 0))


def platform_sign(m):
    for s in (-1, 1):
        m.cyl(0.08, 0.1, 3.9, (s * 1.22, 1.95, 0), 'navy', seg=8, bevel=0)
        m.sphere(0.14, (s * 1.22, 3.98, 0), 'red', seg=8)
    m.box(2.62, 2.62, 0.16, (0, 3.42, 0), 'cream', bevel=0.07, grid=2)
    m.box(2.44, 2.44, 0.19, (0, 3.42, 0), 'navy', bevel=0.05, grid=2)
    with m.node('face', (0, 3.42, 0.11)):
        m.box(0.02, 0.02, 0.01, (0, 3.42, 0.1), 'cream', bevel=0, grid=3)


def level_crossing(m):
    """The road runs along z, over a line running along x."""
    m.box(3.2, 0.5, 5.6, (0, 0.24, 5.4), 'slate', mat='matte', bevel=0.05, grid=1)
    m.box(3.2, 0.5, 5.6, (0, 0.24, -5.4), 'slate', mat='matte', bevel=0.05, grid=1)
    for z in (0, 1.6, -1.6):
        w = 0.96 if z == 0 else 1.9
        m.box(3.2, 0.12, w, (0, 0.46, z), 'oak', mat='plank', bevel=0.02, grid=1.6)
    for s in (-1, 1):
        for i in range(3):
            m.box(0.14, 0.03, 0.8, (0, 0.5, s * (3.4 + i * 1.6)), 'white', bevel=0, grid=3)
    for s, n, lamp in ((-1, 'gate_L', 'lamp_L'), (1, 'gate_R', 'lamp_R')):
        x, z = s * 2.05, s * 2.3
        m.cyl(0.16, 0.19, 1.9, (x, 0.95, z), 'white', seg=10, bevel=0)
        m.cyl(0.3, 0.3, 0.14, (x, 0.07, z), 'red', seg=10, bevel=0)
        with m.node(lamp, (x, 2.05, z)):
            m.sphere(0.2, (x, 2.06, z), 'red', mat='glow', seg=10)
        # Shut across the road: it swings to stand beside it
        with m.node(n, (x, 0.9, z)):
            for y in (0.65, 1.5):
                m.box(3.7, 0.13, 0.12, (x - s * 1.98, y, z), 'white', bevel=0.02, grid=2)
            for k in range(6):
                m.box(0.1, 0.9, 0.08, (x - s * (0.22 + k * 0.7), 1.07, z), 'white', bevel=0, grid=3)
            m.cyl(0.42, 0.42, 0.16, (x - s * 1.97, 1.08, z), 'red', rot=FLAT, seg=16, bevel=0)


def tunnel_portal(m):
    """The way in faces +x. Navy inside with a soft lilac ring: never black."""
    A = (0, math.pi / 2, 0)
    n = m.seg(18)
    r, y0 = 1.3, 1.35

    def arch(R):
        return [(R * math.cos(math.pi * k / n), y0 + R * math.sin(math.pi * k / n)) for k in range(n + 1)]
    outer = [(3.0, 0), (3.0, 3.7), (-3.0, 3.7), (-3.0, 0)]
    m.prism([(r, 0)] + outer + [(-r, 0)] + arch(r)[::-1], 0.6, (0, 0, 0), 'stone', mat='brick', rot=A, bevel=0)
    m.prism([(-1.28, 0), (1.28, 0)] + arch(1.28), 0.06, (-0.05, 0, 0), 'navy', mat='matte', rot=A, bevel=0)
    m.torus(1.2, 0.09, (0.05, y0, 0), 'lilac', mat='glow', rot=A, arc=math.pi, seg=20, rseg=6)
    for s in (-1, 1):
        m.box(0.18, y0, 0.18, (0.05, y0 / 2, s * 1.2), 'lilac', mat='glow', bevel=0, grid=3)
    # Arch stones and the keystone
    k = 9
    for i in range(k):
        a = math.pi * (i + 0.5) / k
        mid = i == k // 2
        R = 1.62 if not mid else 1.7
        m.box(0.24, 0.46 if not mid else 0.74, 0.48, (0.32, y0 + math.sin(a) * R, -math.cos(a) * R), 'sand' if mid or i % 2 else 'stone', mat='matte', bevel=0.05, grid=3, rot=(-(a - math.pi / 2), 0, 0))
    m.box(0.95, 0.26, 6.3, (0, 3.78, 0), 'sand', mat='matte', bevel=0.06, grid=2)
    for s in (-1, 1):
        m.box(0.8, 4.0, 0.7, (0, 2.0, s * 2.95), 'stone', mat='matte', bevel=0.07, grid=2)
        m.box(1.0, 0.24, 0.9, (0, 4.1, s * 2.95), 'sand', mat='matte', bevel=0.05, grid=2)
    # A grassy cap behind
    m.sphere(1.0, (-1.2, 3.1, 0), 'grass', mat='fabric', seg=16, scale=(1.3, 1.35, 3.0))
    for z, c in ((-1.7, 'pink'), (0.5, 'yellow'), (1.6, 'white')):
        m.sphere(0.13, (-0.55, 4.05, z), c, seg=7)


tb.run_many({
    'track_straight': track_straight, 'buffer_stop': buffer_stop, 'signal': signal, 'platform_kit': platform_kit,
    'platform_sign': platform_sign, 'level_crossing': level_crossing, 'tunnel_portal': tunnel_portal,
}, budget={'track_straight': 800, 'buffer_stop': 900, 'signal': 900, 'platform_kit': 900, 'platform_sign': 900, 'level_crossing': 1500, 'tunnel_portal': 2000})

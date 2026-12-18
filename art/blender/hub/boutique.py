"""Outfit Shop: a tall teal shop with a big window, a dressed-up dummy, a coat-hanger sign and a clothes rail outside."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def dummy(m, x, z, top, hat):
    """A shop dummy on a stand: round head, a top with short sleeves and a hat."""
    m.cyl(0.22, 0.26, 0.08, (x, 0.34, z), 'navy', seg=m.seg(16))
    m.cyl(0.04, 0.04, 0.55, (x, 0.65, z), 'navy', seg=8)
    m.lathe([(0.0, 0.0), (0.26, 0.02), (0.3, 0.3), (0.32, 0.55), (0.22, 0.66), (0.0, 0.68)], (x, 0.9, z), top, seg=m.seg(12))
    for s in (-1, 1):
        m.sphere(0.13, (x + s * 0.31, 1.47, z), top, seg=m.seg(12), scale=(1, 0.8, 1))
    m.cyl(0.07, 0.08, 0.1, (x, 1.62, z), 'oak', seg=10)
    m.sphere(0.2, (x, 1.86, z), 'oak', seg=m.seg(12))
    # Hat: a little bowler-ish crown with a band
    m.cyl(0.27, 0.27, 0.04, (x, 2.0, z), hat, seg=m.seg(18))
    m.cyl(0.16, 0.18, 0.2, (x, 2.12, z), hat, seg=m.seg(16))
    m.cyl(0.185, 0.185, 0.05, (x, 2.05, z), 'yellow', seg=m.seg(16))


def hanger(m, x, y, z, col, s=1.0):
    """A coat hanger: hook on top, a flat triangle below."""
    m.torus(0.12 * s, 0.03 * s, (x, y + 0.36 * s, z), col, seg=m.seg(16), rseg=6, arc=math.pi * 1.3, rot=(0, 0, -0.6))
    m.cyl(0.03 * s, 0.03 * s, 0.14 * s, (x, y + 0.2 * s, z), col, seg=8)
    m.prism([(-0.55 * s, 0), (0.55 * s, 0), (0.0, 0.18 * s)], 0.07 * s, (x, y - 0.05 * s, z), col, bevel=0.02)


def build(m):
    W, D = 5.0, 3.6
    fz = D / 2
    m.box(W + 0.3, 0.3, D + 0.3, (0, 0.15, 0), 'stone', mat='matte')
    m.box(W, 3.3, D, (0, 1.95, 0), 'teal', mat='brick')
    for x in (-W / 2, W / 2):
        m.box(0.32, 3.3, 0.32, (x, 1.95, fz), 'white')
        m.box(0.32, 3.3, 0.32, (x, 1.95, -fz), 'white')
    m.box(W + 0.2, 0.18, D + 0.2, (0, 3.65, 0), 'white')
    m.gable_roof(W, D, 3.7, 1.3, 'lilac', mat='tile', ridge='white')
    m.gable_end(W, 3.7, 1.3, fz - 0.1, 'teal', mat='brick')
    m.gable_end(W, 3.7, 1.3, -fz + 0.1, 'teal', mat='brick')
    # The shop sign: a big coat hanger up in the gable
    m.cyl(0.42, 0.42, 0.06, (0, 4.2, fz + 0.02), 'white', seg=m.seg(24), rot=(math.pi / 2, 0, 0))
    hanger(m, 0, 4.08, fz + 0.1, 'yellow', s=0.62)
    # Fascia board with bulbs and the scalloped awning
    m.box(4.4, 0.5, 0.14, (0, 3.28, fz + 0.1), 'lilac')
    for i in range(m.d(9, 0)):
        m.sphere(0.07, (-1.9 + i * 0.475, 3.28, fz + 0.2), ['white', 'yellow', 'pink'][i % 3], seg=8)
    m.awning(0, 2.98, fz + 0.1, 4.6, 1.0, ('teal', 'white'), stripes=10)
    # Door on the right, a big shop window on the left with a dressed-up dummy
    m.door(1.45, fz, 1.1, 2.1, 'lilac', frame='white')
    # An open display bay (no glass, so the dummies show from far away)
    bz = fz + 0.45
    m.box(3.0, 0.5, 0.9, (-0.85, 0.55, bz), 'white')
    m.box(3.1, 0.08, 1.0, (-0.85, 0.83, bz), 'oak', bevel=0.03)
    m.box(2.7, 1.9, 0.06, (-0.85, 1.8, fz + 0.04), 'lilac')
    for x in (-2.3, 0.6):
        m.box(0.12, 1.85, 0.12, (x, 1.75, bz + 0.4), 'white', bevel=0.02)
    dummy(m, -1.5, bz, 'red', 'navy')
    dummy(m, -0.2, bz, 'yellow', 'pink')
    # Outside: a clothes rail with tops on hangers, a hat stand and a planter
    rx, rz = -0.4, fz + 1.55
    for x in (rx - 1.0, rx + 1.0):
        m.cyl(0.04, 0.04, 1.5, (x, 0.95, rz), 'navy', seg=8)
        m.box(0.5, 0.06, 0.12, (x, 0.23, rz), 'navy', bevel=0.02)
    m.cyl(0.035, 0.035, 2.1, (rx, 1.68, rz), 'silver', seg=8, rot=(0, 0, math.pi / 2))
    tops = ['pink', 'sky', 'green', 'orange', 'lilac', 'red']
    for i, c in enumerate(tops[:m.d(5, 3)]):
        x = rx - 0.72 + i * 0.36
        m.cyl(0.015, 0.015, 0.12, (x, 1.6, rz), 'navy', seg=6)
        m.box(0.06, 0.7, 0.42, (x, 1.18, rz), c, bevel=0.03)
        m.box(0.06, 0.2, 0.7, (x, 1.43, rz), c, bevel=0.03)
    # Hat stand by the door
    hx, hz = 2.3, fz + 1.2
    m.cyl(0.25, 0.28, 0.07, (hx, 0.34, hz), 'wood', seg=m.seg(14))
    m.cyl(0.04, 0.04, 1.4, (hx, 1.05, hz), 'wood', seg=8)
    m.cyl(0.23, 0.23, 0.03, (hx, 1.76, hz), 'orange', seg=m.seg(16))
    m.cyl(0.13, 0.15, 0.17, (hx, 1.86, hz), 'orange', seg=m.seg(14))
    m.planter(-2.0, fz + 1.35, 0.6, 'teal') if m.hi else None
    # The back faces the camera across the river: windows and a little hanger sign there too
    for x in (-1.4, 1.4):
        m.window(x, 1.9, -fz, 0.9, 1.1, 'white', facing='back', shutters='lilac')
    m.cyl(0.42, 0.42, 0.06, (0, 4.2, -fz - 0.02), 'white', seg=m.seg(24), rot=(math.pi / 2, 0, 0))
    hanger(m, 0, 4.08, -fz - 0.1, 'yellow', s=0.62)
    for z in (-0.8, 0.8):
        m.window(W / 2, 1.9, z, 0.7, 1.0, 'white', facing='right')
        m.window(-W / 2, 1.9, z, 0.7, 1.0, 'white', facing='left')


tb.run(build, 'boutique')

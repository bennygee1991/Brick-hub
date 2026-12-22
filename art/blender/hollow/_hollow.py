"""Shared bits for Pebble Hollow's models: the game's own tints and a few small shapes."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
import toybrick as tb  # noqa: E402

FLAT = (math.pi / 2, 0, 0)      # turns a drum to face the camera
SIDE = (0, 0, math.pi / 2)      # lays a pole along x


def mix(a, b, k):
    """A colour part of the way from palette colour a to b."""
    ca, cb = (tuple(int(tb.P[c][i:i + 2], 16) for i in (1, 3, 5)) for c in (a, b))
    return '#%02X%02X%02X' % tuple(round(x + (y - x) * k) for x, y in zip(ca, cb))


# The Hollow's in-between shades, each mixed from two palette colours
H = {
    'edge': mix('wood', 'navy', 0.28), 'mud': mix('wood', 'navy', 0.36), 'leaf_dark': mix('leaf', 'navy', 0.35),
    'granite': mix('stone', 'slate', 0.4), 'deep': mix('purple', 'slate', 0.55), 'wood_light': mix('wood', 'oak', 0.5),
    'bulb': mix('butter', 'orange', 0.25), 'stone_light': mix('stone', 'cream', 0.4), 'oak_light': mix('oak', 'cream', 0.35),
}


def blob(m, r, at, col, mat='fabric', seg=10, scale=(1, 1, 1)):
    """A soft lump."""
    m.sphere(r, at, col, mat, seg=m.d(seg, max(6, seg - 3)), scale=scale)


def mushroom(m, h, r, at, cap, mat='toy', spots=True, stem='cream', tilt=0.0, seg=12):
    """A chunky toy mushroom: a fat stem and a domed cap, with raised spots on the front."""
    x, y, z = at
    s = m.d(seg, 7)
    m.cyl(r * 0.36, r * 0.48, h * 0.75, (x, y + h * 0.37, z), stem, seg=m.d(7, 5), bevel=0.0)
    m.lathe([(0, h * 0.62), (r * 0.8, h * 0.62), (r, h * 0.7), (r * 0.86, h * 0.86), (r * 0.5, h * 0.97), (0, h)], (x, y, z), cap, mat, seg=s, rot=(0, 0, tilt))
    if spots and m.hi:
        for a, up in ((-0.6, 0.83), (0.75, 0.81)):
            k = r * (0.93 if up < 0.83 else 0.72)
            m.sphere(r * 0.17, (x + math.sin(a) * k, y + h * up, z + math.cos(a) * k), 'cream', mat, seg=5, scale=(1, 0.8, 0.6))

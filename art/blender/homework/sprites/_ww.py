"""What the Word Workshop's toys share: eyes and smiles from the dragon's kit, and pictures of only some parts."""
import importlib.util
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402,F401

_s = importlib.util.spec_from_file_location('dragon_bits', os.path.join(HERE, '..', '..', 'dragon', 'sprites', '_bits.py'))
_d = importlib.util.module_from_spec(_s)
_s.loader.exec_module(_d)
eyes, shut_eyes, smile, mix = _d.eyes, _d.shut_eyes, _d.smile, _d.mix
TAU = math.tau


def only(m, *names):
    """Show these parts and hide every other."""
    for n in m.part:
        if n != 'all' and n != m.root.name:
            sr.show(m, n, n in names)


def rim(m, r, tube_r, at, col, mat='toy', **o):
    m.torus(r, tube_r, at, col, mat, seg=36, rseg=12, **o)


def lying(m, r, tube_r, at, col, mat='toy'):
    """A ring lying flat, like a hat band."""
    m.torus(r, tube_r, at, col, mat, seg=36, rseg=12, rot=FLAT)


def turned(m, pts, at, col, mat='toy', seg=40, **o):
    """A lathe shape with its corners rounded off (Chaikin's way, twice)."""
    for _ in range(2):
        new = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            new += [(a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25), (a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75)]
        pts = new + [pts[-1]]
    m.lathe(pts, at, col, mat, seg=seg, **o)

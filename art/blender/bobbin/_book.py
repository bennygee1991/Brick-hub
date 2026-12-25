"""What Bobbin's storybook toys share. Everyone is built facing +z at the game's own size (1 unit = 1 tile); the game
turns them to face along the page. Parts the game moves are nodes: head, eyes (both together, to blink), arm_l, arm_r,
leg_l, leg_r, wing_l, wing_r, tail, mouth, ball..."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'lib'))
sys.path.append(os.path.join(HERE, '..', 'museum'))
import toybrick as tb  # noqa: E402,F401
from _toys import beads, mix, rod  # noqa: E402,F401

FLAT = (math.pi / 2, 0, 0)     # a disc or ring standing up, facing you
LYING = (math.pi / 2, 0, 0)    # a ring lying flat (rings are made standing)
FUR = mix('wood', 'stone', 0.35)
GRAN = mix('stone', 'peach', 0.3)
EAR = mix('pink', 'white', 0.35)
NOSE = mix('pink', 'red', 0.3)
CREAM = mix('ivory', 'peach', 0.1)


def eyes(m, gap, y, z, r, turn=0.2, lids=None, name='eyes'):
    """Two big glossy eyes in one node, so the game can blink them. `lids`: a colour for sleepy, half-shut lids."""
    with m.node(name, (0, y, z)):
        for s in (-1, 1):
            x = gap * s
            m.sphere(r, (x, y, z), 'white', 'shiny', seg=14, scale=(1, 1.15, 0.55), rot=(0, turn * s, 0))
            ix, iz = x - 0.08 * r * s + math.sin(turn * s) * r * 0.25, z + r * 0.2
            m.sphere(r * 0.86, (ix, y - r * 0.02, iz), 'ink', 'shiny', seg=12, scale=(1, 1.16, 0.52), rot=(0, turn * s, 0))
            m.sphere(r * 0.26, (ix + r * 0.22, y + r * 0.36, iz + r * 0.36), 'white', 'shiny', seg=7, scale=(1, 1, 0.5))
            m.sphere(r * 0.13, (ix - r * 0.28, y - r * 0.34, iz + r * 0.35), 'white', 'shiny', seg=6, scale=(1, 1, 0.5))
            if lids:
                m.sphere(r * 1.13, (x, y + r * 0.52, z + r * 0.02), lids, 'toy', seg=12, scale=(1.02, 0.72, 0.7), rot=(0.1, turn * s, 0))


def cheeks(m, gap, y, z, r, turn=0.6):
    for s in (-1, 1):
        m.sphere(r, (gap * s, y, z), mix('pink', 'peach', 0.35), 'matte', seg=8, scale=(1.15, 0.75, 0.4), rot=(0, turn * s, 0))


def smile(m, x, y, z, w, col='ink', thick=0.16, arc=2.2):
    m.torus(w, w * thick, (x, y, z), col, 'matte', seg=12, rseg=5, arc=arc, rot=(0, 0, -math.pi / 2 - arc / 2))


def mouse_ears(m, gap, y, z, R, fur, tilt=0.3):
    """Two big round ears, each its own node to twitch."""
    for name, s in (('ear_l', -1), ('ear_r', 1)):
        with m.node(name, (gap * 0.75 * s, y - R * 0.7, z)):
            m.cyl(R, R, R * 0.34, (gap * s, y, z), fur, 'matte', seg=20, rot=(math.pi / 2, 0, -tilt * s), bevel=R * 0.13)
            m.cyl(R * 0.68, R * 0.68, 0.02, (gap * s, y, z + R * 0.175), EAR, 'matte', seg=16, rot=(math.pi / 2, 0, -tilt * s), bevel=0.006)


def foot(m, x, y, z, r, col, mat='matte'):
    m.sphere(r, (x, y, z), col, mat, seg=12, scale=(1, 0.68, 1.5))


def crescent(m, R, thick, at, col, mat='toy', turn=0.5):
    """A fat crescent moon with round tips, standing up."""
    n = m.d(16, 9)
    pts = [(R * math.cos(a), R * math.sin(a)) for a in [turn + 0.75 + (math.tau - 1.5) * i / n for i in range(n + 1)]]
    # The inner edge is part of a smaller circle, pushed towards the opening
    cx, cy, q = math.cos(turn) * R * 0.42, math.sin(turn) * R * 0.42, R * 0.74
    a0 = math.atan2(pts[-1][1] - cy, pts[-1][0] - cx)
    a1 = math.atan2(pts[0][1] - cy, pts[0][0] - cx)
    if a0 < a1:
        a0 += math.tau
    pts += [(cx + q * math.cos(a0 + (a1 - a0) * i / n), cy + q * math.sin(a0 + (a1 - a0) * i / n)) for i in range(1, n)]
    m.prism(pts, thick, at, col, mat, bevel=min(0.02, thick * 0.35))

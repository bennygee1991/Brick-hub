"""Pieces the valley's buildings share. Like the trains, everything is made four times its size in the game
(one grid cell is 4 here), so bevels match the rest of the toy box. Fronts face +z."""
import math

K = 4.0


def walls(m, w, h, d, col, x=0.0, z=0.0, mat='brick', base='stone', y=0.0):
    """Four walls on a stone footing, with little corner stones."""
    m.box(w + 0.16, 0.24, d + 0.16, (x, y + 0.12, z), base, mat='matte', bevel=0.04, grid=2)
    m.box(w, h, d, (x, y + h / 2, z), col, mat=mat, bevel=0.05, grid=1.2)


def roof(m, w, d, y, height, col, wall, x=0.0, z=0.0, over=0.3, thick=0.16, rows=0.42, ridge=None, wall_w=None):
    """A pitched roof with its ridge along x: two slopes with tile rows, and wall-coloured gable ends."""
    run = d / 2 + over
    pitch = math.atan2(height, d / 2)
    slope = run / math.cos(pitch)
    m.prism([(-d / 2 + 0.02, 0), (d / 2 - 0.02, 0), (0, height - 0.04)], (wall_w or w) - 0.02, (x, y, z), wall, mat='toy', rot=(0, math.pi / 2, 0), bevel=0.02)
    for s in (-1, 1):
        cy = y + height - (run / 2) * math.tan(pitch) + thick * 0.35
        m.box(w + 2 * over, thick, slope, (x, cy, z + s * run / 2), col, mat='tile', rot=(s * pitch, 0, 0), bevel=0.04, grid=1.6)
        n = max(2, int(slope / rows))
        if m.hi:
            for k in range(1, n):
                t = k / n
                m.box(w + 2 * over - 0.06, 0.06, 0.07, (x, y + height - run * t * math.tan(pitch) + thick * 0.95, z + s * run * t), col, mat='tile', rot=(s * pitch, 0, 0), bevel=0, grid=2.4, jit=0.03)
    m.box(w + 2 * over + 0.06, 0.18, 0.24, (x, y + height + thick * 0.75, z), ridge or col, bevel=0.06, grid=3)


def pane(m, x, y, z, w, h, frame='white', side=0, sill=True, bars=True):
    """A window that glows at night: a frame, glass, one cross. side: 0 front, 2 back, 1 right, -1 left."""
    def at(dx, dy, dz):
        if side == 0:
            return (x + dx, y + dy, z + dz)
        if side == 2:
            return (x + dx, y + dy, z - dz)
        return (x + dz * side, y + dy, z + dx)

    def size(a, b, c):
        return (a, b, c) if side in (0, 2) else (c, b, a)
    m.box(*size(w + 0.18, h + 0.18, 0.1), at(0, 0, 0), frame, bevel=0.03, grid=3)
    m.box(*size(w, h, 0.06), at(0, 0, 0.045), 'glass', mat='glass', bevel=0, grid=3)
    if bars and m.hi:
        m.box(*size(0.06, h, 0.04), at(0, 0, 0.08), frame, bevel=0, grid=3)
        m.box(*size(w, 0.06, 0.04), at(0, 0, 0.08), frame, bevel=0, grid=3)
    if sill:
        m.box(*size(w + 0.34, 0.1, 0.24), at(0, -h / 2 - 0.13, 0.08), frame, bevel=0.03, grid=3)


def plain_door(m, x, z, w, h, col, frame='white', arch=False, knob='yellow', y=0.0):
    if arch:
        r = w / 2
        n = m.seg(14)
        for g, zz, c in ((0.1, 0.0, frame), (0.0, 0.05, col)):
            rr = r + g
            pts = [(-rr, 0.0), (rr, 0.0)] + [(rr * math.cos(math.pi * k / n), h - r + rr * math.sin(math.pi * k / n)) for k in range(n + 1)]
            m.prism(pts, 0.12, (x, y, z + zz), c, mat='plank' if c == col else 'toy', bevel=0.02)
    else:
        m.box(w + 0.2, h + 0.1, 0.1, (x, y + h / 2 + 0.05, z), frame, bevel=0.03, grid=3)
        m.box(w, h, 0.1, (x, y + h / 2, z + 0.05), col, bevel=0.03, grid=3)
    m.sphere(0.06, (x + w * 0.3, y + h * 0.45, z + 0.13), knob, seg=8)


def chimney(m, x, y, z, h=0.9, col='brick'):
    m.box(0.42, h, 0.42, (x, y + h / 2, z), col, mat='brick', bevel=0.03, grid=2)
    m.box(0.54, 0.12, 0.54, (x, y + h, z), 'stone', bevel=0.03, grid=2)
    m.cyl(0.11, 0.14, 0.24, (x, y + h + 0.16, z), 'terracotta', seg=10, bevel=0)


def flower_box(m, x, y, z, w=0.9, flowers=('pink', 'yellow', 'white')):
    m.box(w, 0.18, 0.22, (x, y, z), 'wood', mat='plank', bevel=0.03, grid=3)
    n = max(3, int(w / 0.24))
    for i in range(n):
        fx = x - w / 2 + w * (i + 0.5) / n
        m.sphere(0.11, (fx, y + 0.13, z), 'leaf', mat='matte', seg=7, jit=0.06)
        m.sphere(0.075, (fx, y + 0.23, z + 0.05), flowers[i % len(flowers)], seg=7)


def cottage(m, w=4.0, d=3.0, h=2.1, wall='cream', tiles='terracotta', door='blue', x=0.0, z=0.0, smoke=True, flowers=('pink', 'white', 'pink')):
    f = z + d / 2
    walls(m, w, h, d, wall, x, z, mat='toy')
    roof(m, w, d, h, 1.5, tiles, wall, x, z, rows=0.5)
    if smoke:
        chimney(m, x + w * 0.28, h + 0.7, z - 0.45, 1.0)
    plain_door(m, x, f, 0.85, 1.6, door, arch=True)
    m.box(1.2, 0.14, 0.5, (x, 0.07, f + 0.26), 'stone', mat='matte', bevel=0.03, grid=3)
    for s in (-1, 1):
        pane(m, x + s * w * 0.32, 1.25, f, 0.62, 0.68, sill=False)
        flower_box(m, x + s * w * 0.32, 0.76, f + 0.14, 0.85, flowers)

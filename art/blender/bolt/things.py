"""Bolt's pickups, markers, bouncy things, level pieces and scenery.

Nodes that src/games/platformer moves:
  bolt_pickup             one piece, drawn many times               golden_gear       gear (turns), glow
  checkpoint_post         lamp (accent), flag (accent2, pole)       finish_post       star (drawn on the waving flag)
  mushroom_bouncer, cloudberry_bush, coil_spring, flower_spring, toy_sheep, bath_duck      cap (squashes)
  button_step / _bonk / _silly   cap (sinks), accent = the part that turns green
  wobble_plank, wobble_post, cloud_puff, honey_patch, giant_daisy   sized by the game
  fan_pipe                fan (turns)                               windmill          rotor (0,3.3,0.95)
  bubble_ride             bubble (see-through in the game)          kite_toy          sail"""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402
from _shapes import FLAT, capsule, eye, ring, soft, teeth  # noqa: E402
TAU = math.tau


# ---------------------------------------------------------------- pickups and markers
def bolt_pickup(m):
    hexagon = [(0.27 * math.cos(TAU * k / 6 + TAU / 12), 0.27 * math.sin(TAU * k / 6 + TAU / 12)) for k in range(6)]
    m.prism(hexagon, 0.13, (0, 0, 0), 'yellow', 'shiny', bevel=0.03, segs=1)
    for s in (-1, 1):
        m.torus(0.125, 0.03, (0, 0, 0.066 * s), 'orange', 'shiny', seg=12, rseg=5)
        m.sphere(0.075, (0, 0, 0.055 * s), 'butter', 'shiny', seg=8, scale=(1, 1, 0.4))


def golden_gear(m):
    with m.node('gear', (0, 0, 0)):
        m.prism(teeth(0.52, 8, 0.22), 0.17, (0, 0, 0), 'yellow', 'shiny', bevel=0.025, segs=1)
        for s in (-1, 1):
            m.torus(0.31, 0.035, (0, 0, 0.085 * s), 'orange', 'shiny', seg=18, rseg=5)
        m.star(0.24, 0.27, (0, 0, 0), 'butter', 'orange', 'shiny', detail=2)


def checkpoint(m):
    with m.node('post', (0, 0, 0)):
        m.lathe([(0, 0), (0.4, 0), (0.42, 0.04), (0.4, 0.13), (0.15, 0.17), (0.1, 0.24), (0, 0.24)], (0, 0, 0), 'navy', seg=18, sharp=50.0)
        for k in range(4):
            a = TAU * (k + 0.5) / 4
            m.cyl(0.06, 0.06, 0.05, (math.sin(a) * 0.28, 0.17, math.cos(a) * 0.28), 'slate', seg=8, bevel=0.0)
        m.cyl(0.055, 0.075, 1.55, (0, 0.98, 0), 'white', seg=12, bevel=0.0)
        for y in (0.45, 0.8):
            m.cyl(0.075, 0.078, 0.1, (0, y, 0), 'orange', seg=12, bevel=0.0)
        m.cyl(0.13, 0.08, 0.1, (0, 1.74, 0), 'navy', seg=12, bevel=0.0)
    with m.node('lamp', (0, 1.9, 0)):
        m.sphere(0.17, (0, 1.9, 0), 'white', 'accent', seg=16)
    with m.node('flag', (0, 1.5, 0)):
        # A stiff little pennant with a wave in it
        cloth(m, [(0.05, 0.24), (0.3, 0.27), (0.52, 0.2), (0.78, 0.23)], [(0.05, -0.24), (0.3, -0.19), (0.52, -0.25), (0.78, -0.2)], 1.5, 'accent2')


def cloth(m, top, low, y, mat, col='white', t=0.035):
    n = len(top)
    bend = [0.0, 0.05, -0.03, 0.03]
    v = []
    for s in (1, -1):
        for row in (top, low):
            v += [(x, y + yy, bend[i % 4] + s * t / 2) for i, (x, yy) in enumerate(row)]
    f = []
    for i in range(n - 1):
        a, b, c, d = i, n + i, 2 * n + i, 3 * n + i
        f += [[b, b + 1, a + 1, a], [c, c + 1, d + 1, d], [a, a + 1, c + 1, c], [d, d + 1, b + 1, b]]
    f += [[0, 2 * n, 3 * n, n], [n - 1, 2 * n - 1, 4 * n - 1, 3 * n - 1]]
    m.solid(v, f, col=col, mat=mat, smooth_angle=40.0)


def finish_post(m):
    with m.node('base', (0, 0, 0)):
        m.lathe([(0, 0), (0.72, 0), (0.75, 0.05), (0.72, 0.2), (0.62, 0.26), (0, 0.27)], (0, 0, 0), 'orange', seg=24, sharp=50.0)
        for k in range(6):
            a = TAU * k / 6
            m.cyl(0.09, 0.09, 0.07, (math.sin(a) * 0.46, 0.29, math.cos(a) * 0.46), 'yellow', seg=10, bevel=0.0)
        m.cyl(0.16, 0.24, 0.2, (0, 0.34, 0), 'navy', seg=14, bevel=0.0)
        m.cyl(0.075, 0.1, 3.1, (0, 1.85, 0), 'white', seg=12, bevel=0.0)
        for k in range(5):
            m.cyl(0.099 - k * 0.004, 0.103 - k * 0.004, 0.16, (0, 0.75 + k * 0.36, 0), 'blue' if k % 2 else 'pink', seg=12, bevel=0.0)
        m.cyl(0.14, 0.1, 0.1, (0, 3.36, 0), 'navy', seg=12, bevel=0.0)
        m.sphere(0.2, (0, 3.53, 0), 'orange', 'shiny', seg=16)
        m.torus(0.2, 0.03, (0, 3.53, 0), 'yellow', 'shiny', seg=16, rseg=5, rot=FLAT)


def finish_star(m):
    with m.node('star', (0, 0, 0)):
        m.star(0.3, 0.12, (0, 0, 0), 'yellow', 'orange', 'shiny', detail=2)


# ---------------------------------------------------------------- bouncy things
def mushroom(m):
    with m.node('stalk', (0, 0, 0)):
        m.lathe([(0, 0), (0.42, 0), (0.46, 0.08), (0.36, 0.3), (0.31, 0.55), (0.36, 0.76), (0, 0.76)], (0, 0, 0), 'cream', seg=18, sharp=60.0)
        for a in (0.6, 2.7, 4.7):
            m.sphere(0.13, (math.sin(a) * 0.44, 0.06, math.cos(a) * 0.44), 'leaf', seg=8, scale=(1.3, 0.8, 1))
    with m.node('cap', (0, 0.72, 0)):
        m.lathe([(0, 0.7), (0.8, 0.68), (1.0, 0.7), (1.07, 0.78), (1.05, 0.88), (0.94, 1.03), (0.72, 1.18), (0.4, 1.28), (0, 1.31)], (0, 0, 0), 'white', 'accent', seg=28, sharp=80.0)
        m.lathe([(0.3, 0.69), (0.8, 0.675), (0.92, 0.69), (0.3, 0.72)], (0, -0.012, 0), 'cream', seg=20, sharp=30.0, ends=(False, False))
        for i in range(5):
            a = TAU * i / 5 + 0.3
            r, tilt = 0.7, 0.62
            m.sphere(0.17, (math.sin(a) * r, 1.15, math.cos(a) * r), 'white', 'shiny', seg=10, scale=(1, 0.32, 1), rot=(math.cos(a) * tilt, 0, -math.sin(a) * tilt))
        m.sphere(0.21, (0, 1.29, 0), 'white', 'shiny', seg=12, scale=(1, 0.25, 1))


def cloudberry(m):
    with m.node('stump', (0, 0, 0)):
        m.cyl(0.2, 0.28, 0.62, (0, 0.31, 0), 'wood', 'plank', seg=12, bevel=0.0)
        for a in (0.5, 2.6, 4.6):
            m.sphere(0.2, (math.sin(a) * 0.4, 0.1, math.cos(a) * 0.4), 'leaf', seg=8, scale=(1.2, 0.7, 1))
    with m.node('cap', (0, 0.72, 0)):
        m.lathe([(0, 0.55), (0.6, 0.55), (0.85, 0.68), (0.93, 0.85), (0.84, 1.04), (0.55, 1.18), (0, 1.24)], (0, 0, 0), 'mint', seg=22, sharp=80.0)
        for i in range(7):
            a = TAU * i / 7
            m.sphere(0.34, (math.sin(a) * 0.72, 0.75, math.cos(a) * 0.72), 'mint' if i % 2 else 'leaf', seg=12, scale=(1, 0.8, 1))
        for i in range(10):
            a = i * 2.4
            r = 0.2 + (i % 3) * 0.29
            m.sphere(0.115, (math.sin(a) * r, 1.24 - r * r * 0.42, math.cos(a) * r), 'pink', 'shiny', seg=9)
            m.sphere(0.03, (math.sin(a) * r - 0.03, 1.335 - r * r * 0.42, math.cos(a) * r + 0.03), 'white', 'shiny', seg=5)


def coil(m, col, r=0.4, turns=3.5, y0=0.16, y1=0.78, t=0.062):
    n, k = m.d(16, 9), m.d(6, 4)
    steps = int(turns * n)
    v, f = [], []
    for i in range(steps + 1):
        a = TAU * i / n
        y = y0 + (y1 - y0) * i / steps
        for j in range(k):
            b = TAU * j / k
            q = r + t * math.cos(b)
            v.append((q * math.sin(a), y + t * math.sin(b), q * math.cos(a)))
    for i in range(steps):
        for j in range(k):
            f.append([i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k])
    f += [list(range(k)), list(range(steps * k, steps * k + k))]
    m.solid(v, f, col=col, mat='shiny', smooth_angle=80.0)


def spring(m, flower=False):
    with m.node('foot', (0, 0, 0)):
        m.lathe([(0, 0), (0.75, 0), (0.78, 0.05), (0.74, 0.14), (0, 0.16)], (0, 0, 0), 'leaf' if flower else 'navy', seg=22, sharp=50.0)
        if flower:
            for s in (-1, 1):
                m.sphere(0.4, (0.72 * s, 0.14, 0.1), 'leaf', seg=10, scale=(1, 0.18, 0.5), rot=(0, 0, 0.25 * s))
    with m.node('coil', (0, 0.14, 0)):
        coil(m, 'leaf' if flower else 'silver')
    with m.node('cap', (0, 0.85, 0)):
        if flower:
            for i in range(9):
                a = TAU * i / 9
                m.sphere(0.36, (math.sin(a) * 0.86, 0.84, math.cos(a) * 0.86), 'white' if i % 3 else 'pink', seg=10, scale=(0.75, 0.24, 1.15), rot=(0, a, 0))
            m.lathe([(0, 0.76), (0.6, 0.76), (0.68, 0.84), (0.63, 0.96), (0.4, 1.0), (0, 1.01)], (0, 0, 0), 'yellow', seg=22, sharp=60.0)
            for i in range(6):
                a = TAU * i / 6
                m.sphere(0.06, (math.sin(a) * 0.38, 0.995, math.cos(a) * 0.38), 'orange', seg=6, scale=(1, 0.5, 1))
        else:
            m.lathe([(0, 0.76), (0.88, 0.76), (0.97, 0.82), (0.96, 0.9), (0.86, 0.96), (0, 0.97)], (0, 0, 0), 'yellow', seg=26, sharp=60.0)
            m.torus(0.62, 0.06, (0, 0.96, 0), 'white', seg=22, rseg=5, rot=FLAT)
            m.cyl(0.3, 0.32, 0.05, (0, 0.98, 0), 'orange', seg=18, bevel=0.0)


def sheep(m):
    with m.node('cap', (0, 0, 0)):
        m.sphere(0.62, (0, 0.76, -0.04), 'white', 'fabric', seg=16, scale=(1, 0.85, 1.1))
        for i in range(8):
            a = TAU * i / 8
            m.sphere(0.27, (math.sin(a) * 0.5, 0.72 + (i % 2) * 0.18, -0.04 + math.cos(a) * 0.55), 'cream' if i % 2 else 'white', 'fabric', seg=9)
        for x, z in ((0, 0.2), (0.22, -0.2), (-0.22, -0.2)):
            m.sphere(0.27, (x, 1.13, z), 'white', 'fabric', seg=9)
        m.sphere(0.31, (0, 0.85, 0.68), 'navy', seg=14, scale=(0.95, 1, 0.9))
        m.sphere(0.17, (0, 1.12, 0.62), 'white', 'fabric', seg=9)
        m.sphere(0.14, (0, 0.77, 0.9), 'slate', seg=10, scale=(1.2, 0.85, 0.6))
        for s in (-1, 1):
            eye(m, 0.085, (s * 0.13, 0.94, 0.9), look=(0, 0))
            m.sphere(0.13, (s * 0.35, 0.93, 0.6), 'navy', seg=8, scale=(1.3, 0.55, 0.7), rot=(0, 0, -s * 0.4))
            m.sphere(0.04, (s * 0.2, 0.8, 0.92), 'pink', 'shiny', seg=6, scale=(1, 0.8, 0.5))
    with m.node('cart', (0, 0, 0)):
        for s in (-1, 1):
            for z in (-0.32, 0.3):
                m.cyl(0.055, 0.055, 0.35, (s * 0.3, 0.32, z), 'navy', seg=8, bevel=0.0)
                m.cyl(0.15, 0.15, 0.1, (s * 0.38, 0.15, z), 'yellow', seg=12, rot=(0, 0, math.pi / 2), bevel=0.0)
                m.cyl(0.06, 0.06, 0.13, (s * 0.385, 0.15, z), 'orange', seg=8, rot=(0, 0, math.pi / 2), bevel=0.0)


def duck(m):
    with m.node('cap', (0, 0, 0)):
        m.lathe([(0, 0.03), (0.42, 0.05), (0.64, 0.24), (0.66, 0.46), (0.52, 0.72), (0.25, 0.86), (0, 0.88)], (0, 0, 0), 'yellow', seg=18, sharp=80.0, scale=(1, 1, 1.12))
        m.sphere(0.26, (0, 0.72, -0.66), 'yellow', seg=10, scale=(0.9, 0.7, 1.1), rot=(0.6, 0, 0))
        m.sphere(0.4, (0, 1.12, 0.32), 'yellow', seg=16)
        m.sphere(0.1, (0, 1.53, 0.28), 'yellow', seg=8, scale=(0.7, 1.3, 1))
        m.sphere(0.17, (0, 1.04, 0.72), 'orange', 'shiny', seg=10, scale=(1.25, 0.4, 1.0))
        m.sphere(0.13, (0, 0.98, 0.69), 'orange', 'shiny', seg=8, scale=(1.1, 0.35, 0.9))
        for s in (-1, 1):
            eye(m, 0.085, (s * 0.165, 1.21, 0.635), look=(0, 0))
            m.sphere(0.055, (s * 0.27, 1.06, 0.6), 'pink', 'shiny', seg=6, scale=(1, 0.8, 0.5))
            m.sphere(0.32, (s * 0.6, 0.52, -0.08), 'butter', seg=10, scale=(0.35, 0.7, 1.15), rot=(0.25, 0, 0))


# ---------------------------------------------------------------- level pieces
def button(m, kind):
    h = 0.16 if kind == 'step' else 0.34
    with m.node('base', (0, 0, 0)):
        m.lathe([(0, 0), (1.0, 0), (1.04, 0.05), (1.0, 0.15), (0.88, 0.19), (0, 0.19)], (0, 0, 0), 'navy', seg=28, sharp=50.0)
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            m.sphere(0.05, (math.sin(a) * 0.94, 0.17, math.cos(a) * 0.94), 'sky' if kind != 'silly' else ('pink', 'yellow')[i % 2], 'shiny', seg=6)
        if kind == 'silly':     # a propeller on a stalk at the side
            m.cyl(0.03, 0.03, 0.5, (0.98, 0.4, -0.3), 'navy', seg=6, bevel=0.0)
            for s in (-1, 1):
                soft(m, 0.3, 0.04, 0.12, (0.98 + s * 0.16, 0.67, -0.3), 'teal' if s > 0 else 'orange', n=2, power=3.0)
            m.sphere(0.05, (0.98, 0.68, -0.3), 'yellow', seg=6)
    with m.node('cap', (0, 0.18, 0)):
        y = 0.18
        m.lathe([(0, y - 0.03), (0.8, y - 0.03), (0.8, y + h * 0.55), (0.75, y + h * 0.85), (0.6, y + h), (0, y + h)], (0, 0, 0), 'white', 'accent', seg=28, sharp=50.0)
        top = y + h
        if kind == 'bonk':      # the same picture as the button on the screen
            m.prism([(-0.14, 0.42), (0.14, 0.42), (0.14, 0), (0.42, 0), (0, -0.45), (-0.42, 0), (-0.14, 0)], 0.05, (0, top + 0.01, 0), 'white', 'shiny', rot=(-math.pi / 2, 0, 0), bevel=0.0)
        elif kind == 'step':
            for s in (-1, 1):
                m.cyl(0.18, 0.18, 0.04, (s * 0.25, top + 0.005, 0.12), 'white', 'shiny', seg=12, bevel=0.0)
                m.cyl(0.13, 0.13, 0.04, (s * 0.25, top + 0.005, -0.2), 'white', 'shiny', seg=10, bevel=0.0)
        else:
            for s in (-1, 1):
                m.sphere(0.13, (s * 0.25, top, -0.16), 'white', 'shiny', seg=10, scale=(1, 0.35, 1.2))
                m.sphere(0.07, (s * 0.24, top + 0.035, -0.13), 'ink', 'shiny', seg=8, scale=(1, 0.35, 1.2))
            m.torus(0.32, 0.045, (0, top + 0.01, 0.1), 'ink', 'shiny', seg=14, rseg=5, arc=math.pi, rot=(math.pi / 2, 0, 0))


def plank(m):
    """1 x 1 x 1, stretched to size: the top is at 0.5."""
    m.box(1, 1, 1, (0, 0, 0), 'oak', 'plank', bevel=0.06, grid=99, uvscale=(0.9, 0.9))


def wobble_post(m):
    m.cyl(0.085, 0.11, 1.0, (0, 0.35, 0), 'wood', 'plank', seg=10, bevel=0.0)
    m.sphere(0.14, (0, 0.9, 0), 'orange', seg=10)
    m.torus(0.1, 0.04, (0, 0.72, 0), 'cream', 'fabric', seg=10, rseg=5, rot=FLAT)


def cloud_puff(m):
    """3 across, flat on top at 0. The game makes it any size."""
    m.lathe([(0, -0.44), (1.1, -0.42), (1.42, -0.28), (1.46, -0.16), (1.36, -0.07), (1.1, -0.03), (0.6, -0.008), (0.15, 0.0), (0, 0.001)], (0, 0, 0), 'white', 'matte', seg=24, sharp=80.0)
    for i in range(7):
        a = TAU * i / 7
        r = (0.55, 0.45, 0.5)[i % 3]
        m.sphere(r, (math.sin(a) * 1.05, -0.1 - r * 0.72, math.cos(a) * 1.05), 'white' if i % 2 else 'cream', 'matte', seg=11, scale=(1, 0.72, 1))
    for i in range(4):
        a = TAU * i / 4 + 0.4
        m.sphere(0.48, (math.sin(a) * 0.5, -0.55, math.cos(a) * 0.5), 'lilac', 'matte', seg=9, scale=(1, 0.6, 1))


def honey(m):
    """1 across, flat. The game stretches it."""
    pts = []
    for k in range(18):
        a = TAU * k / 18
        r = 0.46 + 0.05 * math.sin(a * 5 + 0.7) + 0.02 * math.sin(a * 3)
        pts.append((r * math.cos(a), r * math.sin(a)))
    m.prism(pts, 0.07, (0, 0.03, 0), 'orange', 'shiny', rot=(math.pi / 2, 0, 0), bevel=0.03, segs=1)
    for x, z, r in ((0.1, -0.15, 0.07), (-0.18, 0.08, 0.05), (0.2, 0.17, 0.045)):
        m.sphere(r, (x, 0.06, z), 'yellow', 'shiny', seg=8, scale=(1, 0.35, 1))


def fan(m):
    """1 to its rim, blowing up."""
    with m.node('pipe', (0, 0, 0)):
        m.lathe([(0, -0.1), (0.98, -0.1), (1.0, 0.0), (0.96, 0.18), (1.06, 0.2), (1.1, 0.27), (1.04, 0.33), (0.92, 0.3), (0.88, 0.06), (0, 0.05)], (0, 0, 0), 'teal', seg=26, sharp=50.0)
        m.cyl(0.17, 0.2, 0.16, (0, 0.12, 0), 'navy', seg=12, bevel=0.0)
        for r in (0.36, 0.62):
            m.torus(r, 0.022, (0, 0.3, 0), 'silver', 'shiny', seg=20, rseg=4, rot=FLAT)
        for k in range(2):
            m.box(1.9, 0.03, 0.045, (0, 0.295, 0), 'silver', 'shiny', bevel=0.0, rot=(0, k * math.pi / 2, 0))
    with m.node('fan', (0, 0.17, 0)):
        for k in range(4):
            a = k * TAU / 4
            soft(m, 0.62, 0.05, 0.42, (math.cos(a) * 0.48, 0.17, math.sin(a) * 0.48), 'white', n=2, power=3.0, rot=(0.3, -a, 0))


def bubble(m):
    with m.node('bubble', (0, 0, 0)):
        m.sphere(1.05, (0, 0, 0), 'lilac', 'jelly', seg=26)
    with m.node('shine', (0, 0, 0)):
        for r, y, c in ((0.94, 0.42, 'mint'), (0.985, 0.32, 'sky'), (1.015, 0.22, 'lilac')):
            m.torus(r, 0.03, (0, y, 0), c, 'jelly', seg=18, rseg=4, arc=1.9, rot=(math.pi / 2, 0, -0.9))
        m.sphere(0.16, (-0.42, 0.6, 0.72), 'white', 'shiny', seg=10, scale=(1.5, 0.8, 0.5), rot=(0, 0, 0.5))
        m.sphere(0.07, (-0.65, 0.38, 0.72), 'white', 'shiny', seg=7)


def kite(m):
    with m.node('sail', (0, 0, 0)):
        c, y0 = math.cos(-0.5), 1.75
        t, l, r, b, o = (0, 1.05), (-0.8, 0.15), (0.8, 0.15), (0, -1.1), (0, 0.15)
        for pts, col in (((t, l, o), 'teal'), ((t, o, r), 'yellow'), ((o, l, b), 'yellow'), ((o, b, r), 'teal')):
            m.prism(list(pts), 0.07, (0, y0, 0), col, 'toy', rot=(-0.5, 0, 0), bevel=0.0)
        for s in (-1, 1):
            m.sphere(0.07, (s * 0.8, y0 + 0.15 * c, -0.07), 'pink', seg=7)
        m.cyl(0.03, 0.03, 2.1, (0, y0 - 0.02, 0.06), 'wood', seg=6, rot=(-0.5, 0, 0), bevel=0.0)
        m.box(1.55, 0.05, 0.05, (0, y0 + 0.13, -0.02), 'wood', bevel=0.0)
    with m.node('bar', (0, 0, 0)):
        for s in (-1, 1):
            m.cyl(0.018, 0.018, 1.32, (s * 0.17, 0.9, 0), 'cream', seg=5, rot=(0, 0, s * 0.24), bevel=0.0)
        m.cyl(0.07, 0.07, 0.95, (0, 0.25, 0), 'wood', seg=10, rot=(0, 0, math.pi / 2), bevel=0.0)
        for s in (-1, 1):
            m.sphere(0.1, (s * 0.48, 0.25, 0), 'orange', seg=8)
        for i, c in enumerate(('pink', 'orange', 'lilac')):
            x, y, z = 0.1 + (i % 2) * 0.12, 0.72 - i * 0.03, -0.55 - i * 0.42
            for s in (-1, 1):
                m.sphere(0.13, (x + s * 0.11, y, z), c, seg=7, scale=(1, 0.65, 0.4))


# ---------------------------------------------------------------- scenery
def windmill(m):
    with m.node('tower', (0, 0, 0)):
        m.lathe([(0, 0), (1.22, 0), (1.25, 0.08), (1.2, 0.22), (1.1, 0.25), (0.98, 1.2), (0.84, 2.4), (0.74, 3.45), (0, 3.45)], (0, 0, 0), 'cream', seg=22, sharp=40.0)
        for y, r in ((1.2, 1.0), (2.4, 0.86)):
            m.torus(r, 0.05, (0, y, 0), 'sand', seg=22, rseg=5, rot=FLAT)
        m.lathe([(0, 3.4), (0.98, 3.4), (1.04, 3.48), (0.98, 3.58), (0.7, 3.95), (0.38, 4.3), (0.14, 4.5), (0, 4.53)], (0, 0, 0), 'terracotta', seg=20, sharp=50.0)
        m.torus(0.72, 0.045, (0, 3.93, 0), 'orange', seg=18, rseg=4, rot=FLAT)
        m.cyl(0.12, 0.12, 0.1, (0, 4.56, 0), 'terracotta', seg=10, bevel=0.0)
        # A round-topped blue door with a step, and two round windows
        for w, h, d, col, z in ((0.62, 0.98, 0.16, 'white', 1.07), (0.48, 0.86, 0.2, 'blue', 1.09)):
            pts = [(-w / 2, 0), (w / 2, 0)] + [(w / 2 * math.cos(math.pi * k / 8), h - w / 2 + w / 2 * math.sin(math.pi * k / 8)) for k in range(9)]
            m.prism(pts, d, (0, 0.14, z), col, bevel=0.0, rot=(-0.09, 0, 0))
        m.sphere(0.045, (0.15, 0.55, 1.18), 'yellow', 'shiny', seg=6)
        m.box(0.8, 0.14, 0.4, (0, 0.07, 1.32), 'stone', 'matte', bevel=0.03)
        for y, z in ((1.75, 0.93), (2.72, 0.8)):
            m.cyl(0.2, 0.2, 0.1, (0, y, z), 'white', seg=14, rot=(math.pi / 2 - 0.1, 0, 0), bevel=0.0)
            m.cyl(0.14, 0.14, 0.13, (0, y, z), 'glass', 'shiny', seg=12, rot=(math.pi / 2 - 0.1, 0, 0), bevel=0.0)
        m.cyl(0.1, 0.12, 0.4, (0, 3.3, 0.82), 'navy', seg=10, rot=FLAT, bevel=0.0)
        for a in (0.9, -0.8, 2.5):
            m.sphere(0.2, (math.sin(a) * 1.25, 0.12, math.cos(a) * 1.25), 'leaf', seg=8, scale=(1.2, 0.9, 1))
    with m.node('rotor', (0, 3.3, 1.0)):
        m.sphere(0.2, (0, 3.3, 1.03), 'orange', 'shiny', seg=12)
        for i in range(4):
            a = i * TAU / 4
            c, s = math.cos(a), math.sin(a)

            def at(x, y, z):
                return (x * c - y * s, 3.3 + x * s + y * c, 1.0 + z)
            m.box(0.09, 1.85, 0.07, at(0, 1.0, 0), 'wood', bevel=0.0, rot=(0, 0, a))
            m.box(0.5, 1.35, 0.05, at(0.27, 1.2, 0), 'pink' if i % 2 else 'white', bevel=0.02, rot=(0, 0, a), grid=99)
            for y in (0.56, 0.98, 1.42, 1.84):
                m.box(0.54, 0.05, 0.09, at(0.27, y, 0), 'wood', bevel=0.0, rot=(0, 0, a))


def flower(m):
    m.cyl(0.022, 0.028, 0.4, (0, 0.2, 0), 'leaf', seg=4, bevel=0.0)
    m.sphere(0.09, (0.07, 0.13, 0), 'leaf', seg=4, scale=(1, 0.3, 0.5), rot=(0, 0, 0.5))
    for i in range(5):
        a = TAU * i / 5
        m.sphere(0.078, (math.sin(a) * 0.1, 0.42, math.cos(a) * 0.1), 'white', 'accent', seg=5, scale=(0.9, 0.5, 1.2), rot=(0, a, 0))
    m.sphere(0.062, (0, 0.44, 0), 'yellow', seg=6, scale=(1, 0.8, 1))


def fence(m):
    """One picket and its rails, 0.8 long: the game puts them in a row, and a post on the end."""
    picket(m)
    for y in (0.24, 0.5):
        m.box(0.82, 0.09, 0.06, (0, y, -0.02), 'cream', bevel=0.0)
    for x in (-0.2, 0.2):
        m.cyl(0.035, 0.035, 0.03, (x, 0.5, 0.02), 'white', seg=7, rot=FLAT, bevel=0.0)


def picket(m):
    for x in (-0.4,):
        m.prism([(-0.085, 0), (0.085, 0), (0.085, 0.58), (0.045, 0.68), (0, 0.72), (-0.045, 0.68), (-0.085, 0.58)], 0.09, (x, 0, 0.03), 'white', bevel=0.02, segs=1)


def fence_post(m):
    m.box(0.15, 0.78, 0.15, (0, 0.39, 0.0), 'white', bevel=0.03)
    m.sphere(0.09, (0, 0.8, 0), 'white', seg=8)


def signpost(m):
    m.cyl(0.065, 0.075, 1.1, (0, 0.55, -0.02), 'wood', 'plank', seg=8, bevel=0.0)
    m.lathe([(0, 0), (0.22, 0), (0.2, 0.07), (0.08, 0.12), (0, 0.12)], (0, 0, -0.02), 'leaf', seg=10, sharp=50.0)
    pts = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
        for k in range(4):
            a = (a0 + k / 3) * math.pi / 2
            pts.append((sx * 0.36 + 0.13 * math.cos(a), sy * 0.25 + 0.13 * math.sin(a)))
    m.prism(pts, 0.11, (0, 1.3, -0.01), 'oak', 'plank', bevel=0.02, segs=1)
    m.prism([(x * 0.87, y * 0.85) for x, y in pts], 0.03, (0, 1.3, 0.052), 'cream', bevel=0.0)
    for s in (-1, 1):
        m.sphere(0.035, (s * 0.42, 1.55, 0.05), 'orange', 'shiny', seg=6, scale=(1, 1, 0.5))


def daisy(m):
    """2 across (1 to the petal tips), top at 0. The petals wear the accent."""
    n = 11
    with m.node('head', (0, 0, 0)):
        for i in range(n):
            a = TAU * i / n
            m.sphere(1, (math.sin(a) * 0.69, -0.12 - (i % 2) * 0.03, math.cos(a) * 0.69), 'white', 'accent', seg=10, scale=(0.19, 0.09, 0.34), rot=(0, a, 0))
        m.lathe([(0, -0.22), (0.68, -0.2), (0.74, -0.1), (0.7, -0.04), (0.6, -0.012), (0.3, -0.004), (0.08, 0), (0, 0.001)], (0, 0, 0), 'yellow', seg=26, sharp=50.0)
        m.torus(0.67, 0.045, (0, -0.045, 0), 'orange', seg=26, rseg=5, rot=FLAT)
        for r, k in ((0.24, 5), (0.48, 9)):
            for i in range(k):
                a = TAU * i / k
                m.cyl(0.045, 0.045, 0.02, (math.sin(a) * r, 0.006, math.cos(a) * r), 'butter', seg=7, bevel=0.0)
        m.lathe([(0, -0.2), (0.5, -0.2), (0.36, -0.4), (0.12, -0.55), (0, -0.55)][::-1], (0, 0, 0), 'leaf', seg=14, sharp=60.0)


if __name__ == '__main__':
    tb.run_many({
        'bolt_pickup': bolt_pickup, 'golden_gear': golden_gear, 'checkpoint_post': checkpoint, 'finish_post': finish_post, 'finish_star': finish_star,
        'mushroom_bouncer': mushroom, 'cloudberry_bush': cloudberry, 'coil_spring': spring, 'flower_spring': lambda m: spring(m, True), 'toy_sheep': sheep, 'bath_duck': duck,
        'button_step': lambda m: button(m, 'step'), 'button_bonk': lambda m: button(m, 'bonk'), 'button_silly': lambda m: button(m, 'silly'),
        'wobble_plank': plank, 'wobble_post': wobble_post, 'cloud_puff': cloud_puff, 'honey_patch': honey, 'fan_pipe': fan, 'bubble_ride': bubble, 'kite_toy': kite,
        'windmill': windmill, 'flower': flower, 'fence_piece': fence, 'fence_post': fence_post, 'signpost': signpost, 'giant_daisy': daisy,
    }, budget={
        'bolt_pickup': 400, 'golden_gear': 900, 'checkpoint_post': 900, 'finish_post': 1200, 'finish_star': 400, 'mushroom_bouncer': 1300, 'cloudberry_bush': 2400,
        'coil_spring': 1500, 'flower_spring': 1900, 'toy_sheep': 2600, 'bath_duck': 1500, 'button_step': 900, 'button_bonk': 800, 'button_silly': 1200,
        'wobble_plank': 110, 'wobble_post': 300, 'cloud_puff': 1300, 'honey_patch': 400, 'fan_pipe': 1100, 'bubble_ride': 1100, 'kite_toy': 900,
        'windmill': 2600, 'flower': 260, 'fence_piece': 120, 'fence_post': 90, 'signpost': 340, 'giant_daisy': 2000,
    }, air=('bolt_pickup', 'golden_gear', 'finish_star', 'wobble_plank', 'cloud_puff', 'fan_pipe', 'bubble_ride', 'kite_toy', 'giant_daisy'))

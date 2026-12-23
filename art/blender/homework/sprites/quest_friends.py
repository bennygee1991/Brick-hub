"""Q-04 The friends of the regions, facing us. Mrs Bustle the hen and Tock the owl are made; the others are still
their drawings (src/homework/quest/friends.ts).

    npm run sprites -- homework --only quest_friends"""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402

TURN = 0.2


def feet(m, col='orange', dx=0.13):
    for s in (-1, 1):
        tube(m, [(dx * s, 0.16, 0.05), (dx * s, 0.05, 0.08)], 0.026, col, seg=12)
        for k in (-1, 0, 1):
            m.sphere(0.042, (dx * s + k * 0.055, 0.032, 0.15 - abs(k) * 0.02), col, seg=16, scale=(0.85, 0.7, 1.4))


def eyes(m, dx, y, z, r=0.055):
    with m.node('eyes', (0, y, z)):
        for s in (-1, 1):
            m.sphere(r, (dx * s, y, z), 'ink', 'shiny', seg=22, scale=(1, 1.15, 0.5), rot=(0, 0.3 * s, 0))
            m.sphere(r * 0.36, (dx * s + r * 0.3, y + r * 0.45, z + r * 0.5), 'white', 'shiny', seg=12, scale=(1, 1, 0.5))
    m.spare('eyes', 'eyes_shut')
    with m.node('eyes_shut', (0, y, z)):
        for s in (-1, 1):
            tube(m, [(dx * s + r * math.cos(a), y - 0.01 + r * 0.6 * math.sin(a), z + 0.02) for a in [math.pi * k / 10 for k in range(11)]], 0.013, 'ink', 'matte', seg=8)


def bustle(m):
    """Plump and busy: a pink apron and a basket of apples."""
    feet(m)
    m.sphere(0.42, (0, 0.5, 0), 'cream', 'matte', seg=44, scale=(1.08, 0.94, 0.98))
    for x, y, r in ((-0.09, 0.8, 0.12), (0.09, 0.8, 0.12), (0, 0.9, 0.13)):      # tail feathers
        m.sphere(r, (x, y, -0.4), 'cream', 'matte', seg=22, scale=(0.8, 1.3, 0.7))
    # The apron: a round skirt with a frill, a bib, a pocket and a tie
    m.sphere(0.425, (0, 0.43, 0.07), 'pink', 'matte', seg=44, scale=(1.0, 0.8, 1.0))
    for k in range(9):
        a = -1.05 + 2.1 * k / 8
        m.sphere(0.062, (0.42 * math.sin(a), 0.225 + 0.07 * (1 - math.cos(a)), 0.05 + 0.39 * math.cos(a)), 'white', 'fabric', seg=16, scale=(1.05, 0.75, 0.6))
    m.torus(0.385, 0.034, (0, 0.7, 0.04), 'white', 'fabric', seg=48, rseg=12, rot=(math.pi / 2 + 0.05, 0, 0))
    m.box(0.2, 0.13, 0.05, (-0.13, 0.43, 0.475), 'white', 'fabric', bevel=0.03, rot=(-0.1, -0.3, 0))
    with m.node('wing_r', (-0.37, 0.64, 0.06)):
        m.sphere(0.17, (-0.45, 0.52, 0.08), 'cream', 'matte', seg=26, scale=(0.5, 1.1, 0.85), rot=(0, 0, -0.35))
    with m.node('wing_l', (0.37, 0.64, 0.06)):
        m.sphere(0.17, (0.45, 0.54, 0.12), 'cream', 'matte', seg=26, scale=(0.5, 1.1, 0.85), rot=(-0.4, 0, 0.35))
        with m.node('basket', (0.5, 0.46, 0.24)):
            x, y, z = 0.5, 0.24, 0.27
            m.lathe([(0, 0), (0.12, 0), (0.17, 0.15), (0.155, 0.15), (0.12, 0.05), (0, 0.05)], (x, y, z), 'oak', 'fabric', seg=30, sharp=40)
            for h, r in ((0.02, 0.132), (0.08, 0.153), (0.145, 0.17)):
                m.torus(r, 0.017, (x, y + h, z), 'wood' if h > 0.1 else 'oak', 'fabric', seg=30, rseg=8, rot=FLAT)
            m.torus(0.15, 0.017, (x, y + 0.14, z), 'wood', 'fabric', seg=30, rseg=8, arc=math.pi)
            for u, w, c in ((-0.06, 0.05, 'red'), (0.07, 0.04, 'green'), (0.0, -0.06, 'red')):
                m.sphere(0.065, (x + u, y + 0.15, z + w), c, seg=18)
    with m.node('head', (0, 0.82, 0.05)):
        y = 1.05
        m.sphere(0.28, (0, y, 0.06), 'cream', 'matte', seg=36)
        for x, up, r in ((-0.1, 0.28, 0.075), (0.0, 0.325, 0.09), (0.1, 0.28, 0.075)):
            m.sphere(r, (x, y + up, 0.07), 'red', 'matte', seg=22, scale=(0.85, 1.1, 0.7))
        for s in (-1, 1):
            m.sphere(0.05, (0.185 * s, y - 0.05, 0.255), 'peach', 'matte', seg=14, scale=(1.1, 0.8, 0.4), rot=(0, 0.7 * s, 0))
        m.sphere(0.05, (0, y - 0.165, 0.32), 'red', 'matte', seg=18, scale=(0.9, 1.35, 0.7))
        eyes(m, 0.115, y + 0.045, 0.305)
        beak(m, y - 0.03, 0.33)


def beak(m, y, z, k=1.0):
    m.lathe([(0.075 * k, 0), (0.06 * k, 0.05 * k), (0.03 * k, 0.1 * k), (0, 0.12 * k)], (0, y, z), 'orange', 'toy', seg=26, sharp=80, rot=(math.pi / 2 + 0.12, 0, 0))
    with m.node('jaw', (0, y - 0.03 * k, z)):
        m.sphere(0.045 * k, (0, y - 0.045 * k, z + 0.025), 'orange', 'toy', seg=18, scale=(1, 0.55, 1.2))


def tock(m):
    """A round owl with glasses, and a pocket watch on a chain (no numbers on it)."""
    feet(m)
    m.sphere(0.4, (0, 0.5, 0), 'oak', 'matte', seg=44, scale=(1.05, 1.02, 0.95))
    m.sphere(0.335, (0, 0.45, 0.13), 'butter', 'matte', seg=36, scale=(1.02, 1.06, 0.88))
    for row, (y, z) in enumerate(((0.6, 0.36), (0.5, 0.392), (0.4, 0.394), (0.3, 0.355))):       # chest feathers
        for k in range(3 + (row + 1) % 2):
            x = (k - (2 + (row + 1) % 2) / 2) * 0.12
            m.sphere(0.03, (x, y, z + 0.028 - 0.9 * x * x), 'sand', 'fabric', seg=14, scale=(1, 0.65, 0.35))
    for s, n in ((-1, 'wing_r'), (1, 'wing_l')):
        with m.node(n, (0.35 * s, 0.68, 0.02)):
            m.sphere(0.2, (0.42 * s, 0.5, 0.04), 'wood', 'fabric', seg=28, scale=(0.46, 1.2, 0.85), rot=(0, 0, 0.25 * s))
    # The watch hangs across his front
    tube(m, curve((-0.17, 0.64, 0.34), (-0.05, 0.42, 0.46), (0.14, 0.55, 0.38), 16), 0.013, 'yellow', 'shiny', seg=8)
    with m.node('watch', (0.14, 0.55, 0.4)):
        x, y, z = 0.14, 0.4, 0.425
        tube(m, [(x, 0.55, 0.39), (x, 0.5, z)], 0.013, 'yellow', 'shiny', seg=8)
        m.cyl(0.1, 0.1, 0.045, (x, y, z), 'yellow', 'shiny', seg=34, rot=FLAT, bevel=0.015)
        m.cyl(0.078, 0.078, 0.02, (x, y, z + 0.018), 'white', 'matte', seg=32, rot=FLAT, bevel=0.005)
        tube(m, [(x, y + 0.045, z + 0.032), (x, y, z + 0.032), (x + 0.032, y - 0.012, z + 0.032)], 0.009, 'ink', 'matte', seg=8)
    with m.node('head', (0, 0.84, 0)):
        y = 1.07
        m.sphere(0.34, (0, y, 0.02), 'oak', 'matte', seg=40, scale=(1.12, 0.92, 0.95))
        for s in (-1, 1):
            m.prism([(-0.08, -0.03), (0.08, -0.03), (0.04 * s, 0.19)], 0.1, (0.23 * s, y + 0.23, 0.03), 'wood', 'fabric', bevel=0.032, segs=3, rot=(0, 0, -0.35 * s))
            m.sphere(0.165, (0.145 * s, y, 0.215), 'butter', 'fabric', seg=30, scale=(1, 1.02, 0.72), rot=(0, 0.25 * s, 0))
        with m.node('glasses', (0, y, 0.35)):
            for s in (-1, 1):
                m.torus(0.132, 0.02, (0.145 * s, y + 0.01, 0.355), 'purple', 'shiny', seg=40, rseg=12, rot=(0, 0.2 * s, 0))
                m.sphere(0.024, (0.145 * s - 0.055, y + 0.07, 0.375), 'white', 'shiny', seg=12, scale=(1.4, 0.6, 0.3), rot=(0, 0.2 * s, 0.7))
            tube(m, [(-0.025, y + 0.03, 0.372), (0.025, y + 0.03, 0.372)], 0.017, 'purple', 'shiny', seg=10)
        m.spare('glasses')      # so they do not leave their shade on the face
        eyes(m, 0.14, y + 0.005, 0.34, 0.06)
        beak(m, y - 0.085, 0.31, 0.8)


# ---------------------------------------------------------------- movements

def start(m, shut=False, jaw=0.0):
    sr.show(m, 'eyes', not shut)
    sr.show(m, 'eyes_shut', shut)
    if 'glasses' in m.part:
        sr.show(m, 'glasses')
    sr.turn(m, 'all', (0, TURN, 0))
    sr.scale(m, 'head', 1.2)
    sr.turn(m, 'jaw', (0.7 * jaw, 0, 0))


def hang(m, a):
    """What they carry swings a little behind them."""
    n = 'basket' if 'basket' in m.part else 'watch'
    sr.turn(m, n, (0, 0, a))


def idle(m, i, n):
    a = math.tau * i / n
    start(m, shut=i == 6)
    sr.scale(m, 'all', (1 + 0.01 * math.sin(a), 1 - 0.014 * math.sin(a), 1))
    # A hen's nod, an owl's slow lean
    sr.turn(m, 'head', (0.12 if m.name == 'bustle' and i in (3, 4) else 0, 0, 0.05 * math.sin(a) if m.name == 'bustle' else 0.15 * math.sin(a)))
    hang(m, 0.09 * math.sin(a - 0.8))


def talk(m, i, n):
    start(m, jaw=(0.2, 1, 0.4, 0.9, 0.1, 1, 0.5, 0.8)[i % 8])
    a = math.tau * i / n
    sr.turn(m, 'head', (0.05 * math.sin(2 * a), 0, 0.06 * math.sin(a)))
    sr.turn(m, 'wing_r', (0, 0, -0.35 - 0.2 * math.sin(a)))
    hang(m, 0.08 * math.sin(a))


def wave(m, i, n):
    t = i / (n - 1)
    k = min(1, t * 5, (1 - t) * 5)
    start(m, jaw=0.8 * k)
    sr.turn(m, 'wing_r', (0, 0, -k * (2.1 + 0.4 * math.sin(i * 1.6))))
    sr.turn(m, 'head', (0, 0, 0.12 * k))
    sr.turn(m, 'all', (0, TURN, 0.04 * k))


def react(m, i, n):
    """Two happy hops, flapping."""
    t = i / (n - 1)
    up = abs(math.sin(math.tau * t)) * (1 if t < 0.5 else 0.6)
    start(m, shut=0.1 < t < 0.9, jaw=1 if 0.05 < t < 0.95 else 0)
    sr.move(m, 'all', (0, 0.14 * up, 0))
    q = 1 + 0.05 * up - 0.05 * (1 - up) * (0 < t < 1)
    sr.scale(m, 'all', (2 - q, q, 2 - q))
    f = (1.1 + 0.5 * math.sin(i * 2.4)) * min(1, 6 * t, 6 * (1 - t))
    sr.turn(m, 'wing_r', (0, 0, -f))
    sr.turn(m, 'wing_l', (0, 0, f * (0.35 if m.name == 'bustle' else 1)))
    hang(m, 0.25 * math.sin(i * 1.5) * (1 - t))


if __name__ == '__main__':
    # Mrs Bustle is seen large, behind her Market Stall
    for name, build, px in (('bustle', bustle, 320), ('tock', tock, 208)):
        sr.group(f'quest_{name}')
        m = sr.model(name, build)
        sr.setup_sprite_scene(px, 1.94, 2.0, angle='front_high', origin=(0.5, 0.09))
        sr.render_actions(m, {'idle': sr.pose(8, idle, fps=4), 'talk': sr.pose(8, talk, fps=10), 'wave': sr.pose(12, wave, fps=10, loop=False), 'react': sr.pose(12, react, fps=12, loop=False)})
        sr.finish()

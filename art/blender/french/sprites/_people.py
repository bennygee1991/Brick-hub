"""The shopkeepers of French Town: how a round toy animal in an apron is put together, and how it moves.

A keeper is made of nodes (all, body, head, eyes, mouth, smile, arm_l, arm_r and extras), and posed by the
functions here, so they all breathe, talk and cheer in the same way."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib'), os.path.join(HERE, '..', '..', 'homework', 'sprites')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402,F401

TURN = 0.32      # a little to our right, where the cards are


def ball(m, r, at, col, mat='toy', k=(1, 1, 1), rot=None, seg=30):
    m.sphere(r, at, col, mat, seg=seg, scale=k, rot=rot)


def eyes(m, dx, y, z, r, white=None):
    """Big low eyes with a shine. In their own node, so they can blink."""
    with m.node('eyes', (0, y, z)):
        for s in (-1, 1):
            if white:
                ball(m, white, (dx * s, y, z - r * 0.55), 'cream', 'matte', (1, 1, 0.45), (0, 0.18 * s, 0), 40)
            ball(m, r, (dx * s, y, z), 'ink', 'shiny', (0.92, 1.12, 0.5), (0, 0.25 * s, 0))
            ball(m, r * 0.3, (dx * s + r * 0.28, y + r * 0.42, z + r * 0.42), 'white', 'matte', (1, 1, 0.5), seg=14)
    with m.node('eyes_shut', (0, y, z)):
        for s in (-1, 1):
            if white:
                ball(m, white, (dx * s, y, z - r * 0.55), 'sand', 'matte', (1, 1, 0.45), (0, 0.18 * s, 0), 40)
            tube(m, [(dx * s + r * math.cos(a), y - r * 0.5 * math.sin(a), z + 0.012) for a in [math.pi * k / 10 for k in range(11)]], r * 0.17, 'ink', 'matte', seg=8)


def lips(m, y, z, w=0.1):
    """A smile, and an open mouth to take its place when talking."""
    with m.node('smile', (0, y, z)):
        tube(m, curve((-w, y, z - 0.02), (0, y - w * 1.1, z + 0.02), (w, y, z - 0.02)), 0.018, 'ink', 'matte', seg=10)
    with m.node('mouth', (0, y, z)):
        ball(m, w * 0.85, (0, y - w * 0.35, z - 0.02), 'brick_dark', 'matte', (1.1, 0.9, 0.35))
        ball(m, w * 0.5, (0, y - w * 0.72, z + 0.005), 'pink', 'matte', (1.15, 0.55, 0.3), seg=20)


def arms(m, x, y, z, col, paw, mat='matte', r=0.115, hold=(0.12, 0.3, 0.3)):
    """Two short arms, bent in front."""
    for s, n in ((-1, 'arm_r'), (1, 'arm_l')):
        with m.node(n, (x * s, y, z)):
            hx, hy, hz = (x + hold[0]) * s, y - hold[1], z + hold[2]
            tube(m, curve((x * s, y, z), ((x + 0.2) * s, y - 0.2, z + 0.06), (hx, hy, hz)), r, col, mat, seg=20)
            ball(m, r * 1.18, (hx, hy, hz + 0.03), paw, 'matte')


# These move or change over, so they must not leave their shade on what is behind them
MOVES = ('eyes', 'eyes_shut', 'mouth', 'smile', 'arm_l', 'arm_r')


def _set(m, part, fn, *a):
    if part in m.part:
        fn(m, part, *a)


def face(m, open_, blink=False):
    _set(m, 'mouth', sr.scale, (1, max(0.02, open_), 1) if open_ > 0.12 else 0.001)
    _set(m, 'smile', sr.scale, 0.001 if open_ > 0.12 else 1)
    for part in MOVES:
        _set(m, part, sr.show, blink if part == 'eyes_shut' else not blink if part == 'eyes' else True)


def idle(m, i, n):
    a = math.tau * i / n
    sr.turn(m, 'all', (0, TURN, 0))
    sr.scale(m, 'all', (1 + 0.012 * math.cos(a), 1 - 0.014 * math.cos(a), 1 + 0.012 * math.cos(a)))
    sr.turn(m, 'head', (0.02 * math.sin(a), 0.05 * math.sin(a), 0.05 * math.sin(a)))
    _set(m, 'hat', sr.turn, (0, 0, -0.05 * math.sin(a - 0.6)))
    sr.turn(m, 'arm_l', (0.05 * math.sin(a), 0, 0)); sr.turn(m, 'arm_r', (-0.05 * math.sin(a), 0, 0))
    face(m, 0, i == n - 2)


def talk(m, i, n):
    a = math.tau * i / n
    sr.turn(m, 'all', (0, TURN, 0))
    sr.turn(m, 'head', (0.06 * math.sin(a), 0.03, 0.06 * math.sin(a)))
    _set(m, 'hat', sr.turn, (0, 0, -0.08 * math.sin(a - 0.6)))
    sr.turn(m, 'arm_l', (-0.75 - 0.22 * math.sin(a), 0, 0.15)); sr.turn(m, 'arm_r', (0.05 * math.sin(a), 0, 0))
    face(m, (1.0, 0.45, 0.9, 0.3, 0.75, 0.5)[i % 6])


def cheer(m, i, n):
    up = math.sin(math.pi * (i % 3) / 3) if n < 7 else abs(math.sin(math.tau * i / n))
    sr.turn(m, 'all', (0, TURN, 0)); sr.move(m, 'all', (0, 0.14 * up, 0))
    sr.turn(m, 'head', (-0.08, 0, 0.07 * (1 if i % 2 else -1)))
    _set(m, 'hat', sr.move, (0, 0.1 * up, 0))
    sr.turn(m, 'arm_l', (-2.1, 0, 0.35)); sr.turn(m, 'arm_r', (-2.1, 0, -0.35))
    face(m, 1)


def pictures(m, w=2.3, h=2.9, px=300):
    sr.setup_sprite_scene(px, w, h, angle='front_high', origin=(0.5, 0.06))
    sr.render_actions(m, {'idle': sr.pose(6, idle, fps=2.5)})
    sr.render_actions(m, {'talk': sr.pose(6, talk, fps=7)})
    sr.render_actions(m, {'cheer': sr.pose(4, cheer, fps=7, loop=True)})

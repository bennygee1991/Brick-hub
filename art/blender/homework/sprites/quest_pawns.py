"""Q-02 part 2 and Q-18 The two wooden pawns: Fidget, and Pippa for a second player.

    npm run sprites -- homework --only quest_pawns

Standing, and once round for a cheer. The hop, squash and wobble are the game's own movement (board.ts,
hunt.ts), done to the standing picture, so they are the same with the drawing."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_render as sr  # noqa: E402
from _bits import curve, tube  # noqa: E402

PEG = [(0, 0), (0.3, 0), (0.34, 0.03), (0.34, 0.09), (0.3, 0.14), (0.24, 0.17), (0.17, 0.26), (0.135, 0.38), (0.13, 0.46), (0.17, 0.5), (0.17, 0.54), (0.1, 0.57), (0, 0.57)]
HEAD = 0.8


def eyes(m, gap=0.11, y=HEAD + 0.03, z=0.265):
    for s in (-1, 1):
        m.sphere(0.042, (gap * s, y, z), 'ink', 'shiny', seg=20, scale=(1, 1.1, 0.55))
        m.sphere(0.014, (gap * s + 0.014, y + 0.02, z + 0.022), 'white', 'matte', seg=10)


def fidget(m):
    m.lathe(PEG, (0, 0, 0), 'oak', 'toy', seg=56, sharp=50)
    m.torus(0.245, 0.02, (0, 0.165, 0), 'wood', 'toy', seg=56, rseg=10, rot=(math.pi / 2, 0, 0))
    m.sphere(0.29, (0, HEAD, 0), 'oak', 'toy', seg=48)
    for s in (-1, 1):
        # Carved ears: a soft painted triangle, its inside paler
        lean = (0, 0, -0.3 * s)
        m.prism([(-0.12, 0), (0.12, 0), (0.02 * s, 0.27)], 0.1, (0.17 * s, HEAD + 0.19, 0), 'orange', 'toy', bevel=0.03, segs=3, rot=lean)
        m.prism([(-0.06, 0), (0.06, 0), (0.01 * s, 0.15)], 0.03, (0.175 * s, HEAD + 0.215, 0.05), 'peach', 'matte', bevel=0.01, rot=lean)
    # A painted muzzle and nose
    m.sphere(0.12, (0, HEAD - 0.07, 0.21), 'cream', 'toy', seg=28, scale=(1.15, 0.8, 0.8))
    m.sphere(0.042, (0, HEAD - 0.035, 0.31), 'ink', 'shiny', seg=20, scale=(1.2, 0.85, 0.8))
    eyes(m, z=0.262)
    # The tail comes round the side, so it shows from the front
    way = curve((0.2, 0.12, -0.12), (0.52, 0.12, -0.1), (0.42, 0.62, -0.06), 26)
    for k, p in enumerate(way):
        t = k / 26
        m.sphere(0.05 + 0.075 * math.sin(math.pi * min(1, t * 1.02)) ** 0.8, tuple(p), 'cream' if t > 0.74 else 'orange', 'toy', seg=24)


def pippa(m):
    m.lathe(PEG, (0, 0, 0), 'oak', 'toy', seg=56, sharp=50)
    m.torus(0.245, 0.02, (0, 0.165, 0), 'leaf', 'toy', seg=56, rseg=10, rot=(math.pi / 2, 0, 0))
    m.sphere(0.25, (0, HEAD, 0.02), 'peach', 'toy', seg=48)
    # A shell on the back, with raised tiles, and its rim showing round the peg
    m.sphere(0.4, (0, 0.44, -0.2), 'leaf', 'toy', seg=48, scale=(1, 0.95, 0.5))
    m.torus(0.385, 0.045, (0, 0.44, -0.17), 'green', 'toy', seg=56, rseg=14)
    for i in range(6):
        a = math.tau * i / 6 + 0.3
        m.cyl(0.1, 0.12, 0.05, (0.23 * math.cos(a), 0.44 + 0.22 * math.sin(a), -0.355), 'grass', 'toy', seg=6, bevel=0.015, rot=(math.pi / 2, 0, 0))
    m.cyl(0.1, 0.12, 0.05, (0, 0.44, -0.4), 'grass', 'toy', seg=6, bevel=0.015, rot=(math.pi / 2, 0, 0))
    # A shell cap of tiles on her head
    m.lathe([(0.272, 0.1), (0.285, 0.12), (0.235, 0.22), (0.13, 0.29), (0, 0.31)], (0, HEAD - 0.02, 0.01), 'leaf', 'toy', seg=48, sharp=60)
    for i in range(6):
        a = math.tau * i / 6
        m.sphere(0.06, (0.18 * math.sin(a), HEAD + 0.18, 0.01 + 0.18 * math.cos(a)), 'grass', 'toy', seg=18, scale=(1, 0.55, 1))
    m.sphere(0.065, (0, HEAD + 0.28, 0.01), 'grass', 'toy', seg=18, scale=(1, 0.5, 1))
    eyes(m, 0.095, HEAD - 0.01, 0.245)
    tube(m, curve((-0.06, HEAD - 0.1, 0.25), (0, HEAD - 0.15, 0.27), (0.06, HEAD - 0.1, 0.25)), 0.012, 'ink', 'matte', seg=10)


if __name__ == '__main__':
    sr.group('quest_pawns', light='daytime')
    for name, build in (('fidget', fidget), ('pippa', pippa)):
        m = sr.model(name, build)
        sr.setup_sprite_scene(240, 1.3, 1.5, angle='front_high', origin=(0.5, 0.12))
        sr.render_still(m, 'still')
        sr.render_actions(m, {'spin': sr.pose(8, lambda m, i, n: sr.turn(m, 'body', (0, math.tau * i / n, 0)), fps=12)})
    sr.finish()

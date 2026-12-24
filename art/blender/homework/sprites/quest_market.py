"""Q-16 The Market Stall itself: the striped awning and the oak counter (both repeat sideways), the till drawer and
the cream dish (stretched between their corners), a coin's round place in the drawer, and the shopping basket.

    npm run sprites -- homework --only quest_market"""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import FLAT, curve, tube  # noqa: E402
from _machines import soft  # noqa: E402
from quest_tokens import painted  # noqa: E402

TILE = 2.0      # two stripes, or one plank


def awning(m):
    for i in range(-4, 5):
        c = 'red' if i % 2 else 'cream'
        m.box(1.0, 1.0, 0.1, (i + 0.5, 0.62, 0), c, 'fabric', bevel=0.012, grid=0.25)
        m.cyl(0.5, 0.5, 0.07, (i + 0.5, 0.14, -0.01), c, 'fabric', seg=48, rot=FLAT, bevel=0.03)
    m.cyl(0.07, 0.07, 9, (0, 1.08, 0.08), 'wood', 'toy', seg=20, rot=(0, 0, math.pi / 2))


def counter(m):
    for i in range(-3, 4):
        m.box(TILE - 0.02, 0.42, 0.3, (i * TILE, 0, 0), 'oak', 'plank', bevel=0.05, grid=0.25)
        for s in (-1, 1):
            m.cyl(0.045, 0.045, 0.04, (i * TILE + 0.84 * s, -0.02, 0.15), 'wood', 'toy', seg=16, rot=FLAT, bevel=0.01)


def till(m):
    soft(m, 4.0, 2.0, 0.2, (0, 0, 0), 'wood', r=0.42)
    soft(m, 3.9, 1.9, 0.14, (0, 0.03, 0.06), 'oak', r=0.38)
    soft(m, 3.5, 1.5, 0.04, (0, 0, 0.12), 'wood', r=0.26)


def cup(m):
    m.torus(0.88, 0.07, (0, 0, 0), 'oak', 'toy', seg=72, rseg=14)
    painted(m, 0.86, -0.02, 'wood')


def dish(m):
    soft(m, 4.0, 2.4, 0.2, (0, 0, 0), 'teal', r=1.0)
    soft(m, 3.72, 2.12, 0.12, (0, 0, 0.09), 'ivory', r=0.88)
    soft(m, 3.5, 1.9, 0.02, (0, 0, 0.16), 'white', r=0.78)


def basket(n):
    """With nothing in it, or with one, two or three things showing over the top."""
    def build(m):
        m.lathe([(0, -0.62), (0.5, -0.62), (0.76, 0.12), (0.68, 0.12), (0.46, -0.48), (0, -0.48)], (0, 0, 0), 'oak', 'fabric', seg=52, sharp=40, scale=(1.15, 1, 0.85))
        for y, r in ((-0.56, 0.54), (-0.33, 0.61), (-0.1, 0.69), (0.12, 0.755)):
            for k in range(26):
                a = math.tau * k / 26
                m.sphere(0.085, (1.15 * r * math.cos(a), y, 0.85 * r * math.sin(a)), 'wood' if y > 0 else 'oak', 'fabric', seg=12, scale=(1, 0.8, 1))
        tube(m, [(0.84 * math.cos(math.pi * k / 24), 0.12 + 0.72 * math.sin(math.pi * k / 24), 0) for k in range(25)], 0.065, 'wood', 'fabric')
        if n >= 1:
            m.sphere(0.27, (-0.36, 0.22, 0.12), 'red', 'shiny', seg=30); tube(m, [(-0.36, 0.44, 0.12), (-0.33, 0.58, 0.12)], 0.03, 'wood', 'matte')
        if n >= 2:
            tube(m, [(0.12, 0.0, -0.1), (0.34, 0.62, -0.12)], 0.16, 'oak', 'fabric', seg=22)
            for k in range(3):
                tube(m, curve((0.08 + 0.09 * k, 0.2 + 0.17 * k, 0.03), (0.2 + 0.08 * k, 0.24 + 0.17 * k, 0.07), (0.3 + 0.07 * k, 0.2 + 0.17 * k, 0.0)), 0.026, 'butter', 'matte', seg=8)
        if n >= 3:
            m.sphere(0.24, (0.42, 0.18, 0.2), 'green', 'shiny', seg=28)
    return build


if __name__ == '__main__':
    sr.group('quest_market')
    for name, build, px, w, h, o in (('awning', awning, 192, TILE, 1.6, (0.5, 0.26)), ('counter', counter, 192, TILE, 0.44, (0.5, 0.5)), ('till', till, 400, 4.04, 2.04, (0.5, 0.5)),
                                     ('dish', dish, 400, 4.04, 2.44, (0.5, 0.5)), ('cup', cup, 160, 2, 2, (0.5, 0.5))):
        m = sr.model('market', build)
        sr.setup_sprite_scene(px, w, h, angle='side', origin=o, outline=False)
        sr.render_still(m, name)
    for n in range(4):
        m = sr.model('basket', basket(n))
        sr.setup_sprite_scene(256, 2.1, 1.75, angle='front_high', origin=(0.5, 0.47))
        sr.render_still(m, str(n))
    sr.finish()

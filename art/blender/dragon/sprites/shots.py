"""B7: what the Keepers blow and drop, and Captain Croak's tongue. All soft and sleepy."""
import math
import os
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, mix, shut_eyes, smile, tube  # noqa: E402

sr.group('shots', cropped=True)
MID = (0.5, 0.5)


def icicle(m):
    m.lathe([(0.02, 0.5), (0.24, 0.48), (0.27, 0.36), (0.2, 0.05), (0.11, -0.3), (0.07, -0.42), (0.02, -0.46)], (0, 0, 0), 'glass', 'shiny', seg=24, sharp=80)
    for x, r in ((-0.17, 0.13), (0.03, 0.16), (0.2, 0.12)):
        m.sphere(r, (x, 0.47, 0.05), 'white', 'matte', seg=16, scale=(1, 0.7, 0.9))
    m.box(0.045, 0.3, 0.03, (-0.1, 0.1, 0.17), 'white', 'shiny', bevel=0.012, rot=(-0.15, 0, 0.13))
    shut_eyes(m, 0.075, 0.24, 0.22, w=0.04, name='zz')
    smile(m, 0, 0.14, 0.215, 0.035, 0.018, 0.009)
    for s in (-1, 1):
        m.sphere(0.028, (0.125 * s, 0.17, 0.19), 'pink', 'matte', seg=10, scale=(1.2, 0.8, 0.5))


m = sr.model('shot_icicle', icicle)
sr.setup_sprite_scene(104, 0.8, 1.2, angle='front', origin=MID)
sr.render_actions(m, {'fall': sr.pose(4, lambda m, i, n: sr.turn(m, 'all', (0, 0, 0.07 * math.sin(TAU * i / n))), fps=8)})

m = sr.model('shot_icicle', lambda m: m.sphere(0.45, (0, 0, 0), 'ink', 'matte', seg=30, scale=(1, 0.26, 0.2)))
sr.setup_sprite_scene(128, 1.0, 0.34, angle='front', outline=False, origin=MID)
sr.render_still(m, 'shadow')


def spore(m):
    m.sphere(0.24, (0, 0, 0), 'lilac', 'matte', seg=22)
    with m.node('fluff', (0, 0, 0)):
        for k in range(12):
            a = TAU * k / 12
            m.sphere(0.075, (0.25 * math.cos(a), 0.25 * math.sin(a), 0), mix('lilac', 'white', 0.5), 'matte', seg=12)
    for s in (-1, 1):
        m.sphere(0.034, (0.08 * s, 0.04, 0.22), 'ink', 'shiny', seg=10, scale=(0.9, 1.2, 0.5))
        m.sphere(0.035, (0.14 * s, -0.04, 0.19), 'pink', 'matte', seg=10, scale=(1.2, 0.8, 0.5))
    smile(m, 0, -0.06, 0.232, 0.045, 0.025, 0.011)


m = sr.model('shot_spore', spore)
sr.setup_sprite_scene(104, 0.8, 0.8, angle='front', origin=MID)
sr.render_actions(m, {'drift': sr.pose(4, lambda m, i, n: (sr.turn(m, 'fluff', (0, 0, TAU / 12 * i / n)), sr.scale(m, 'all', 1 + 0.03 * math.sin(TAU * i / n))), fps=6)})


def puff(m):
    for x, y, r in ((0, 0.04, 0.27), (-0.24, -0.05, 0.19), (0.25, -0.04, 0.2)):
        m.sphere(r, (x, y, 0), 'white', 'matte', seg=22)
    for s in (-1, 1):
        m.sphere(0.034, (0.08 * s, 0.07, 0.26), 'ink', 'shiny', seg=10, scale=(0.9, 1.2, 0.5))
        m.sphere(0.036, (0.15 * s, -0.01, 0.23), 'pink', 'matte', seg=10, scale=(1.2, 0.8, 0.5))
    smile(m, 0, -0.03, 0.27, 0.045, 0.025, 0.011)


m = sr.model('shot_puff', puff)
sr.setup_sprite_scene(128, 1.0, 0.8, angle='front', origin=MID)
sr.render_actions(m, {'drift': sr.pose(4, lambda m, i, n: sr.scale(m, 'all', (1 + 0.04 * math.sin(TAU * i / n), 1 - 0.04 * math.sin(TAU * i / n), 1)), fps=6)})

# ---- the tongue: a piece that repeats, and its round end
m = sr.model('croak_tongue', lambda m: m.cyl(0.16, 0.16, 2.0, (0, 0, 0), 'pink', 'shiny', seg=24, rot=(0, 0, math.pi / 2)))
sr.setup_sprite_scene(64, 0.5, 0.42, angle='front', outline=True, origin=(0.0, 0.5))
sr.render_still(m, 'mid')
m = sr.model('croak_tongue', lambda m: (tube(m, [(-1, 0, 0), (0.0, 0, 0)], 0.16, 'pink', 'shiny', seg=20), m.sphere(0.25, (0.08, 0.0, 0), 'pink', 'shiny', seg=24, scale=(1.05, 0.95, 0.9))))
sr.setup_sprite_scene(90, 0.7, 0.7, angle='front', outline=True, origin=(0.5, 0.5))
sr.render_still(m, 'tip')
sr.finish()

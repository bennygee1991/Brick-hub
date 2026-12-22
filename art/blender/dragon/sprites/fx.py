"""E1 to E6: puffs, sparkles, the flower a popped bug turns into, Ember's breath and the bubble.
Confetti is the whole app's own (core/celebrate)."""
import math
import os
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, tube  # noqa: E402

sr.group('fx')
MID = (0.5, 0.5)
COLOURS = {'meadow': 'pink', 'sands': 'orange', 'frost': 'sky', 'jungle': 'yellow', 'caves': 'lilac', 'sky': 'pink', 'castle': 'red', 'peak': 'yellow'}

PUFFS = [(0, 0.05, 0, 0.3), (-0.26, -0.03, -0.05, 0.22), (0.27, -0.01, 0.02, 0.23), (-0.12, 0.23, 0.02, 0.2), (0.15, -0.2, 0.06, 0.2)]


def poof(m):
    for k, (x, y, z, r) in enumerate(PUFFS):
        with m.node(f'p{k}', (x, y, z)):
            m.sphere(r, (x, y, z), 'white', 'matte', seg=20)
    for k in range(3):
        a = TAU * k / 3 + 0.5
        with m.node(f's{k}', (0, 0, 0.3)):
            m.star(0.085, 0.05, (0.42 * math.cos(a), 0.42 * math.sin(a), 0.3), 'yellow', 'orange', 'shiny')


p = sr.model('fx_poof', poof)
sr.setup_sprite_scene(208, 1.6, 1.6, angle='front', outline=False, origin=MID)


def burst(m, i, n):
    t = (i + 1) / n
    for k, (x, y, z, r) in enumerate(PUFFS):
        sr.move(m, f'p{k}', (x * 0.9 * t, y * 0.9 * t + 0.12 * t, 0))
        sr.scale(m, f'p{k}', max(0.04, math.sin(math.pi * min(1, 0.32 + 0.7 * t) ** 1.0) * (1.05 - 0.12 * (k % 3) * t)))
    for k in range(3):
        sr.scale(m, f's{k}', max(0.05, 0.4 + 1.1 * t if t < 0.75 else (1 - t) * 4.2))


sr.render_actions(p, {'burst': sr.pose(8, burst, fps=16, loop=False)})


# ---- E2 the flower. Its foot is on the ground
def flower(col):
    def build(m):
        with m.node('stem', (0, 0, 0)):
            tube(m, [(0, 0, 0), (0.02, 0.15, 0), (0, 0.32, 0)], 0.026, 'leaf', 'toy', seg=8)
            m.sphere(0.085, (0.085, 0.1, 0.01), 'leaf', 'toy', seg=14, scale=(1.2, 0.45, 0.35), rot=(0, 0, 0.5))
            m.sphere(0.07, (-0.07, 0.15, 0.01), 'green', 'toy', seg=14, scale=(1.2, 0.45, 0.35), rot=(0, 0, -0.5))
            with m.node('head', (0, 0.36, 0)):
                m.sphere(0.075, (0, 0.36, 0.045), 'butter', 'toy', seg=16, scale=(1, 1, 0.6))
                for k in range(6):
                    a = TAU * k / 6
                    with m.node(f'pet{k}', (0.05 * math.cos(a), 0.36 + 0.05 * math.sin(a), 0)):
                        m.sphere(0.098, (0.125 * math.cos(a), 0.36 + 0.125 * math.sin(a), 0), col, 'toy', seg=14, scale=(1.1, 0.8, 0.4), rot=(0, 0, a))
    return build


for theme, col in COLOURS.items():
    f = sr.model(f'flower_{theme}', flower(col))
    sr.setup_sprite_scene(104, 0.8, 0.8, angle='front', outline=True, origin=(0.5, 0.08))

    def grow(m, i, n):
        t = (i + 1) / n
        sr.scale(m, 'stem', (0.6 + 0.4 * t, (0.35, 0.7, 1.12, 1.0)[i], 0.6 + 0.4 * t))
        sr.scale(m, 'head', (0.45, 0.8, 1.15, 1.0)[i])
        for k in range(6):
            sr.scale(m, f'pet{k}', (0.35, 0.75, 1.1, 1.0)[i])

    def sway(m, i, n):
        a = (-1, 1)[i] * 0.07
        sr.turn(m, 'stem', (0, 0, a)); sr.turn(m, 'head', (0, 0, a * 1.5))
    sr.render_actions(f, {'pop': sr.pose(4, grow, loop=False)})
    sr.render_actions(f, {'wave': sr.pose(2, sway, fps=1.5)})


# ---- E3 sparkle
def spark(m):
    pts = [((0.22 if k % 2 == 0 else 0.055) * math.cos(TAU * k / 8), (0.22 if k % 2 == 0 else 0.055) * math.sin(TAU * k / 8)) for k in range(8)]
    m.prism([(x * 1.15, y * 1.15) for x, y in pts], 0.03, (0, 0, -0.02), 'butter', 'glow', bevel=0.008)
    m.prism(pts, 0.05, (0, 0, 0.02), 'white', 'matte', bevel=0.01)


s = sr.model('fx_sparkle', spark)
sr.setup_sprite_scene(72, 0.56, 0.56, angle='front', outline=False, origin=MID)
sr.render_actions(s, {'twinkle': sr.pose(6, lambda m, i, n: (sr.scale(m, 'all', (0.3, 0.7, 1.0, 0.85, 0.55, 0.2)[i]), sr.turn(m, 'all', (0, 0, 0.5 * i / n))), fps=14, loop=False)})

# ---- E5 Ember's puff: four round clouds, growing away from her. The pivot is her mouth
BREATH = [(0.18, 0, 0.13), (0.5, 0.05, 0.2), (0.9, -0.03, 0.26), (1.4, 0.04, 0.32)]


def breath(m):
    for k, (x, y, r) in enumerate(BREATH):
        with m.node(f'c{k}', (x, y, 0)):
            m.sphere(r, (x, y, 0), 'white' if k % 2 else 'cream', 'matte', seg=20)
            m.sphere(r * 0.6, (x - r * 0.6, y - r * 0.4, 0.05), 'cream' if k % 2 else 'white', 'matte', seg=14)


b = sr.model('fx_breath', breath)
sr.setup_sprite_scene(256, 2.0, 1.0, angle='front', outline=False, origin=(0.03, 0.5))


def blow(m, i, n):
    t = (i + 1) / n
    for k in range(4):
        on = t * 5 - k
        sr.scale(m, f'c{k}', max(0.02, min(1.0, on) if t < 0.95 else 0.75 if k else 0.3))


sr.render_actions(b, {'blow': sr.pose(5, blow, fps=14, loop=False)})


# ---- E6 bubble: a rim and shines, and nothing in the middle
def bubble(m):
    with m.node('rim', (0, 0, 0)):
        m.torus(0.42, 0.026, (0, 0, 0), 'white', 'shiny', seg=48, rseg=10)
        m.torus(0.385, 0.016, (0, 0, 0), 'glass', 'shiny', seg=48, rseg=8)
        for col, r, a0, a1, w in (('lilac', 0.345, 3.5, 4.6, 0.02), ('pink', 0.31, 3.7, 4.4, 0.014), ('sky', 0.34, 0.2, 0.9, 0.016)):
            tube(m, [(r * math.cos(a0 + (a1 - a0) * k / 12), r * math.sin(a0 + (a1 - a0) * k / 12), 0.01) for k in range(13)], w, col, 'shiny', seg=8)
        m.sphere(0.06, (-0.2, 0.22, 0.05), 'white', 'shiny', seg=14, scale=(1.5, 0.8, 0.4), rot=(0, 0, 0.75))
        m.sphere(0.026, (-0.275, 0.09, 0.05), 'white', 'shiny', seg=10)
    for k in range(6):
        a = TAU * k / 6 + 0.3
        with m.node(f'd{k}', (0, 0, 0)):
            m.sphere(0.045, (0.42 * math.cos(a), 0.42 * math.sin(a), 0), 'glass' if k % 2 else 'white', 'shiny', seg=12)
            m.sphere(0.022, (0.33 * math.cos(a + 0.4), 0.33 * math.sin(a + 0.4), 0), 'sky', 'shiny', seg=8)
    m.spare(*(f'd{k}' for k in range(6)))      # so they leave no shade on the rim


b = sr.model('fx_bubble', bubble)
sr.setup_sprite_scene(144, 1.12, 1.12, angle='front', outline=False, origin=MID)


def wob(m, i, n):
    a = TAU * i / n
    for k in range(6):
        sr.show(m, f'd{k}', False)
    sr.scale(m, 'rim', (1 + 0.04 * math.sin(a), 1 - 0.04 * math.sin(a), 1))


def pop(m, i, n):
    sr.show(m, 'rim', i == 0); sr.scale(m, 'rim', 1.1)
    for k in range(6):
        sr.show(m, f'd{k}', i > 0); sr.scale(m, f'd{k}', (0, 0.95, 1.1, 1.15)[i])


sr.render_actions(b, {'wobble': sr.pose(4, wob, fps=6), 'pop': sr.pose(4, pop, fps=16, loop=False)})
sr.finish()

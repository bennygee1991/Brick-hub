"""H3 and H4 Ember the dragon (she): round, orange, little wings, nothing pointy.
Built looking at us (+z); every picture turns her to face right."""
import math
import os
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, eyes, shut_eyes, smile, tube  # noqa: E402

SIDE = 1.12
LOOKS = {
    'ember': dict(body='orange', belly='butter', wing='red', inner='pink', spine='red', horn='cream'),
    'ember_golden': dict(body='yellow', belly='cream', wing='orange', inner='butter', spine='orange', horn='cream'),
}
# A little bat wing, all round: (back, up) from the shoulder
WING = [(-0.05, -0.06), (-0.02, 0.18), (0.08, 0.36), (0.2, 0.44), (0.3, 0.43), (0.335, 0.34), (0.3, 0.27), (0.38, 0.25), (0.4, 0.16), (0.33, 0.1), (0.37, 0.03), (0.32, -0.05), (0.2, -0.06), (0.08, -0.1)]
TAIL = [((0, 0.3, -0.3), (0, 0.24, -0.46), 0.135, 0.105), ((0, 0.24, -0.46), (0, 0.27, -0.61), 0.105, 0.08), ((0, 0.27, -0.61), (0, 0.38, -0.7), 0.08, 0.062), ((0, 0.38, -0.7), (0, 0.51, -0.7), 0.062, 0.045)]


def spline(pts, n=5):
    out, k = [], len(pts)
    for i in range(k):
        a, b, c, d = (pts[(i + j) % k] for j in (-1, 0, 1, 2))
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3) for p, q, r, s in zip(a, b, c, d)))
    return out


def taper(m, a, b, ra, rb, col, n=6):
    for k in range(n + 1):
        t = k / n
        m.sphere(ra + (rb - ra) * t, tuple(p + (q - p) * t for p, q in zip(a, b)), col, 'toy', seg=16)


def build(look):
    c = LOOKS[look]

    def make(m):
        for n, x, z in (('fl', 0.2, 0.17), ('fr', -0.2, 0.17), ('bl', 0.21, -0.15), ('br', -0.21, -0.15)):
            with m.node(f'leg_{n}', (x, 0.24, z)):
                m.sphere(0.13, (x, 0.18, z), c['body'], 'toy', seg=18, scale=(0.95, 1.1, 1))
                m.sphere(0.13, (x, 0.075, z + 0.035), c['body'], 'toy', seg=18, scale=(1, 0.6, 1.15))
                for k in (-1, 0, 1):
                    m.sphere(0.03, (x + 0.065 * k, 0.06, z + 0.17 - 0.015 * abs(k)), c['horn'], 'toy', seg=10)
        with m.node('trunk', (0, 0.2, 0)):
            m.sphere(0.375, (0, 0.43, -0.02), c['body'], 'toy', seg=32, scale=(0.98, 0.94, 1.02))
            m.sphere(0.3, (0, 0.38, 0.13), c['belly'], 'toy', seg=26, scale=(0.95, 1.0, 0.86))
            for y, z, r in ((0.79, -0.12, 0.075), (0.69, -0.28, 0.07), (0.53, -0.375, 0.06)):
                m.sphere(r, (0, y, z), c['spine'], 'toy', seg=14, scale=(0.75, 1.15, 1.05))
            prev = []
            for k, (a, b, ra, rb) in enumerate(TAIL):
                ctx = m.node(f'tail{k}', a)
                ctx.__enter__(); prev.append(ctx)
                taper(m, a, b, ra, rb, c['body'])
            x, y, z = TAIL[-1][1]
            heart = [(0.085 * (16 * math.sin(t) ** 3) / 13, 0.085 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 13) for t in [TAU * k / 36 for k in range(36)]]
            m.prism([(p * 1.25, q * 1.25) for p, q in heart][::-1], 0.085, (x, y + 0.085, z), c['spine'], 'toy', bevel=0.03, rot=(0, math.pi / 2, 0))
            for ctx in reversed(prev):
                ctx.__exit__()
            for n, s in (('l', 1), ('r', -1)):
                with m.node(f'wing_{n}', (0.2 * s, 0.64, -0.12)):
                    at = (0.215 * s, 0.66, -0.12)
                    m.prism(spline(WING)[::-1], 0.05, at, c['wing'], 'toy', bevel=0.02, rot=(0, math.pi / 2, 0))
                    m.prism([(0.03 + (p - 0.03) * 0.72 + 0.02, 0.03 + (q - 0.03) * 0.72 + 0.02) for p, q in spline(WING)][::-1], 0.064, at, c['inner'], 'toy', bevel=0.012, rot=(0, math.pi / 2, 0))
            with m.node('head', (0, 0.68, 0.14)):
                y, z = 0.86, 0.24
                m.sphere(0.285, (0, y, z), c['body'], 'toy', seg=30, scale=(1.04, 0.96, 0.97))
                m.sphere(0.17, (0, y - 0.095, z + 0.2), c['body'], 'toy', seg=24, scale=(1.12, 0.78, 0.85))
                m.sphere(0.15, (0, y - 0.145, z + 0.19), c['belly'], 'toy', seg=22, scale=(1.12, 0.62, 0.88))
                for s in (-1, 1):
                    m.sphere(0.016, (0.05 * s, y - 0.035, z + 0.33), 'brick', 'matte', seg=8)
                    m.sphere(0.052, (0.205 * s, y - 0.09, z + 0.165), 'pink', 'matte', seg=12, scale=(1, 0.75, 0.45), rot=(0, 0.85 * s, 0))
                    m.lathe([(0.07, 0), (0.062, 0.05), (0.045, 0.1), (0.028, 0.125), (0.01, 0.135)], (0.13 * s, y + 0.215, z - 0.03), c['horn'], 'toy', seg=18, sharp=90, rot=(-0.15, 0, -0.3 * s))
                    m.sphere(0.075, (0.27 * s, y + 0.06, z - 0.09), c['body'], 'toy', seg=14, scale=(1.35, 0.6, 0.5), rot=(0, 0.3 * s, 0.35 * s))
                m.sphere(0.06, (0, y + 0.265, z - 0.07), c['spine'], 'toy', seg=12, scale=(0.75, 1.1, 1.05))
                eyes(m, 0.115, y + 0.045, z + 0.235, r=0.08, splay=0.36, name='eyes')
                shut_eyes(m, 0.115, y + 0.045, z + 0.25, w=0.052)
                with m.node('smile', (0, y - 0.13, z + 0.3)):
                    smile(m, 0, y - 0.128, z + 0.348, 0.085, 0.038, 0.011, 'brick_dark', 0.055)
                with m.node('ooh', (0, y - 0.12, z + 0.33)):
                    m.sphere(0.042, (0, y - 0.115, z + 0.34), 'brick_dark', 'matte', seg=14, scale=(1, 0.95, 0.5))
        if look == 'ember_golden':
            for k, at in enumerate(((-0.42, 0.62, 0.1), (-0.3, 1.1, 0.3), (-0.4, 0.3, -0.25))):
                with m.node(f'glint{k}', at):
                    m.star(0.065, 0.03, at, 'white', 'butter', 'glow', rot=(0, -SIDE, 0))
        m.spare('eyes', 'shut', 'ooh', 'smile', 'tail0', 'tail1', 'tail2', 'tail3', *([f'glint{k}' for k in range(3)] if look == 'ember_golden' else []))
    return make


def face(m, open_=True, ooh=False):
    sr.show(m, 'eyes', open_); sr.show(m, 'shut', not open_); sr.show(m, 'ooh', ooh); sr.show(m, 'smile', not ooh)


def wings(m, a):
    """0: up. 1: right down."""
    sr.turn(m, 'wing_l', (0, 0, -0.25 - 1.7 * a)); sr.turn(m, 'wing_r', (0, 0, 0.25 + 1.7 * a))


def tail(m, sway=0.0, lift=0.0):
    for k in range(4):
        sr.turn(m, f'tail{k}', (lift, sway * (0.6 + 0.25 * k), 0))


def legs(m, a, b):
    for n, v in (('fl', a), ('br', a), ('fr', b), ('bl', b)):
        sr.turn(m, f'leg_{n}', (v, 0, 0))


def squash(m, k):
    sr.scale(m, 'all', (1 + k * 0.5, 1 - k, 1 + k * 0.5))


def start(fn):
    def go(m, i, n):
        sr.turn(m, 'all', (0, SIDE, 0)); face(m); wings(m, 0.12)
        for k in range(4):
            sr.show(m, f'tail{k}')
        for k in range(3):
            if f'glint{k}' in m.part:
                sr.show(m, f'glint{k}', False)
        fn(m, i, n)
    return go


def idle(m, i, n):
    a = TAU * i / n
    b = math.sin(a)
    sr.scale(m, 'trunk', (1 + 0.012 * b, 1 + 0.02 * b, 1 + 0.012 * b)); sr.turn(m, 'head', (0.02 * b, 0, 0.04 * math.sin(a + 1)))
    wings(m, 0.12 + 0.05 * b); tail(m, 0.16 * b, 0.03 * b)
    if i == 5:
        face(m, False)
    if 'glint0' in m.part:
        sr.show(m, f'glint{(i // 2) % 3}', i % 2 == 0)


def walk(m, i, n):
    a = TAU * i / n
    s = math.sin(a)
    legs(m, 0.6 * s, -0.6 * s); sr.move(m, 'all', (0, 0.045 * abs(math.cos(a)), 0)); sr.turn(m, 'trunk', (0, 0, 0.07 * s))
    sr.turn(m, 'head', (0.03 * math.cos(2 * a), 0, -0.05 * s)); wings(m, 0.15 + 0.1 * math.sin(2 * a)); tail(m, 0.2 * s)


def jump(m, i, n):
    if i == 0:
        squash(m, 0.14); wings(m, 0.6)
    else:
        squash(m, -0.05); wings(m, (0, 0.95, 0.3)[i]); legs(m, 0.4, 0.4); sr.turn(m, 'head', (-0.12, 0, 0)); tail(m, 0, -0.12)


def fall(m, i, n):
    wings(m, 0.35 + 0.12 * i); legs(m, -0.3, -0.3); tail(m, 0, 0.16 + 0.05 * i); sr.turn(m, 'head', (0.1, 0, 0)); face(m, True, True)


def flap(m, i, n):
    wings(m, (0.0, 0.55, 1.0, 0.5)[i]); sr.move(m, 'all', (0, (0, 0.02, 0.06, 0.03)[i], 0)); legs(m, 0.45, 0.45); tail(m, 0, (-0.05, 0.02, 0.08, 0.02)[i]); sr.turn(m, 'trunk', (0.1, 0, 0))


def glide(m, i, n):
    b = math.sin(TAU * i / n)
    wings(m, 0.42 + 0.05 * b); legs(m, 0.6, 0.6); tail(m, 0.1 * b, -0.08); sr.turn(m, 'trunk', (0.16, 0, 0)); sr.turn(m, 'head', (-0.12, 0, 0.03 * b))


def puff(m, i, n):
    k = (0.5, 1, -0.6, -0.4, 0)[i]
    sr.scale(m, 'head', (1 + 0.1 * max(0, k), 1 + 0.04 * max(0, k), 1 - 0.03 * k)); sr.turn(m, 'head', (-0.16 * k, 0, 0)); face(m, i not in (1,), i in (2, 3)); wings(m, 0.12 + 0.15 * max(0, k))


def cheer(m, i, n):
    a = TAU * i / n
    hop = abs(math.sin(a))
    sr.move(m, 'all', (0, 0.14 * hop, 0)); squash(m, 0.08 * (1 - hop) - 0.04 * hop); wings(m, 0.5 + 0.5 * math.cos(2 * a)); sr.turn(m, 'head', (-0.14 * hop, 0, 0.12 * math.sin(a)))
    tail(m, 0.35 * math.sin(a)); face(m, i % 4 == 0); legs(m, 0.4 * hop, 0.4 * hop)


def lie(m, k=1.0, breath=0.0):
    sr.move(m, 'all', (0, -0.13 * k, 0)); sr.turn(m, 'head', (0.42 * k, 0, -0.1 * k)); sr.move(m, 'head', (0, (-0.2 + 0.015 * breath) * k, 0.05 * k))
    sr.scale(m, 'trunk', (1 + 0.02 * breath, 1 + 0.035 * breath, 1)); wings(m, 0.12 + 0.75 * k); tail(m, 0.28 * k)
    for n, v in (('fl', -1.1), ('fr', -1.1), ('bl', -1.1), ('br', -1.1)):
        sr.turn(m, f'leg_{n}', (v * k, 0, 0))


def sleep(m, i, n):
    lie(m, 1, math.sin(TAU * i / n)); face(m, False)


def wake(m, i, n):
    lie(m, (1, 1, 0.75, 0.4, 0.1, 0, 0, 0)[i]); face(m, i >= 3 and i not in (5,), i == 5)
    if i >= 4:
        st = (0.5, 1, 0.6, 0)[i - 4]
        wings(m, 0.12 - 0.1 * st); sr.turn(m, 'head', (-0.2 * st, 0, 0)); squash(m, -0.05 * st)


def hiccup(m, i, n):
    k = (0, 1, 0.5, 0.15, 0, 0)[i]
    squash(m, 0.06 if i == 0 else -0.05 * k); sr.turn(m, 'head', (-0.14 * k, 0, 0)); face(m, i != 1, i in (1, 2)); wings(m, 0.12 + 0.2 * k)


def chase(m, i, n):
    a = TAU * i / n
    sr.turn(m, 'all', (0, SIDE + a, 0)); tail(m, 0.5); legs(m, 0.5 * math.sin(2 * a), -0.5 * math.sin(2 * a)); sr.turn(m, 'head', (0, 0.35, 0.08)); sr.move(m, 'all', (0, 0.04 * abs(math.sin(2 * a)), 0))


ACTIONS = {'idle': (8, idle, 6, True), 'walk': (8, walk, 12, True), 'jump': (3, jump, 16, False), 'fall': (2, fall, 6, True), 'flap': (4, flap, 14, False), 'glide': (4, glide, 6, True),
           'puff': (5, puff, 12, False), 'cheer': (8, cheer, 12, True), 'sleep': (8, sleep, 4, True), 'wake': (8, wake, 5, False), 'hiccup': (6, hiccup, 10, False), 'chase_tail': (8, chase, 12, True)}
BIG = 1.22


def pictures(look):
    sr.group(look)
    m = sr.model(look, build(look))
    sr.setup_sprite_scene(round(2.0 * 128 * BIG), 2.0, 1.75, angle='side', origin=(0.52, 0.12))
    for name, (n, fn, fps, loop) in ACTIONS.items():
        sr.render_actions(m, {name: sr.pose(n, start(fn), fps=fps, loop=loop)})
    sr.finish()

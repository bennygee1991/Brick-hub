"""H1 and H2 Wren the explorer (they/them): a big hat, a red scarf, a teal coat and a backpack with a map.
Built looking at us (+z); every picture turns them to face right. The golden one is the same toy in gold."""
import math
import os
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
from _bits import TAU, eyes, shut_eyes, smile, tube  # noqa: E402

SIDE = 1.02          # how far round to the right they are turned: both eyes still show
HEAD = 0.98          # the middle of the head
HAT = (0, 1.19, -0.03)
LOOKS = {
    'wren': dict(coat='teal', scarf='red', hat='oak', band='wood', button='yellow', cuff='mint'),
    'wren_golden': dict(coat='yellow', scarf='butter', hat='cream', band='orange', button='orange', cuff='butter'),
}


def build(look):
    c = LOOKS[look]

    def make(m):
        for n, s in (('l', 1), ('r', -1)):
            with m.node(f'leg_{n}', (0.105 * s, 0.36, 0)):
                m.cyl(0.095, 0.088, 0.24, (0.105 * s, 0.26, 0), 'navy', 'toy', seg=18, bevel=0.03)
                m.sphere(0.1, (0.105 * s, 0.09, -0.005), 'wood', 'toy', seg=18, scale=(1, 0.9, 1))
                m.sphere(0.1, (0.105 * s, 0.075, 0.085), 'wood', 'toy', seg=18, scale=(0.98, 0.76, 1.1))
                m.box(0.2, 0.035, 0.28, (0.105 * s, 0.018, 0.045), 'brick_dark', 'toy', bevel=0.016)
        with m.node('torso', (0, 0.34, 0)):
            m.lathe([(0.12, 0.3), (0.235, 0.32), (0.245, 0.4), (0.225, 0.54), (0.19, 0.66), (0.12, 0.73)], (0, 0, 0), c['coat'], 'toy', seg=28, sharp=80, scale=(1, 1, 0.86))
            m.torus(0.218, 0.03, (0, 0.335, 0), c['cuff'], 'toy', seg=28, rseg=8, rot=(math.pi / 2, 0, 0))
            for y, z in ((0.44, 0.208), (0.555, 0.187)):
                m.sphere(0.028, (0, y, z), c['button'], 'shiny', seg=12, scale=(1, 1, 0.6))
            # The backpack, with a rolled map on top and a strap round each shoulder
            m.box(0.33, 0.35, 0.2, (0, 0.52, -0.275), 'terracotta', 'toy', bevel=0.07)
            m.box(0.22, 0.14, 0.07, (0, 0.45, -0.385), 'brick', 'toy', bevel=0.03)
            m.cyl(0.062, 0.062, 0.44, (0, 0.735, -0.27), 'cream', 'toy', seg=18, rot=(0, 0, math.pi / 2), bevel=0.014)
            m.cyl(0.066, 0.066, 0.05, (0, 0.735, -0.27), c['scarf'], 'toy', seg=18, rot=(0, 0, math.pi / 2), bevel=0.01)
            for s in (-1, 1):
                tube(m, [(0.13 * s, 0.68, -0.18), (0.15 * s, 0.7, -0.02), (0.155 * s, 0.62, 0.13), (0.165 * s, 0.48, 0.15), (0.18 * s, 0.4, 0.02)], 0.022, 'brick_dark', 'toy', seg=8)
            m.torus(0.15, 0.058, (0, 0.725, 0), c['scarf'], 'fabric', seg=26, rseg=10, rot=(math.pi / 2, 0, 0))
            with m.node('tail_a', (-0.13, 0.72, -0.1)):
                m.box(0.1, 0.045, 0.24, (-0.13, 0.715, -0.22), c['scarf'], 'fabric', bevel=0.02)
                with m.node('tail_b', (-0.13, 0.715, -0.33)):
                    m.box(0.12, 0.045, 0.2, (-0.13, 0.715, -0.42), c['scarf'], 'fabric', bevel=0.02)
            for n, s in (('l', 1), ('r', -1)):
                with m.node(f'arm_{n}', (0.2 * s, 0.645, 0)):
                    m.sphere(0.08, (0.205 * s, 0.63, 0), c['coat'], 'toy', seg=16)
                    m.cyl(0.075, 0.07, 0.18, (0.222 * s, 0.545, 0), c['coat'], 'toy', seg=16, bevel=0.02, rot=(0, 0, 0.12 * s))
                    m.torus(0.066, 0.02, (0.235 * s, 0.455, 0), c['cuff'], 'toy', seg=16, rseg=8, rot=(math.pi / 2, 0, 0))
                    m.sphere(0.072, (0.238 * s, 0.405, 0.005), 'peach', 'toy', seg=16)
                    m.sphere(0.03, (0.205 * s, 0.415, 0.06), 'peach', 'toy', seg=10)
            with m.node('head', (0, 0.74, 0)):
                m.sphere(0.29, (0, HEAD, 0), 'peach', 'toy', seg=30, scale=(1.02, 0.95, 0.96))
                m.sphere(0.03, (0, HEAD - 0.055, 0.285), 'pink', 'matte', seg=10, scale=(1.2, 0.9, 0.7))
                for s in (-1, 1):
                    m.sphere(0.055, (0.285 * s, HEAD - 0.03, 0.0), 'peach', 'toy', seg=12, scale=(0.6, 1, 0.8))
                    m.sphere(0.05, (0.185 * s, HEAD - 0.095, 0.21), 'pink', 'matte', seg=12, scale=(1.1, 0.75, 0.4), rot=(0.2, 0.75 * s, 0))
                # Hair: a soft bob behind, and a tuft each side
                m.sphere(0.3, (0, HEAD + 0.015, -0.06), 'wood', 'toy', seg=26, scale=(1.04, 1.0, 0.96))
                for s in (-1, 1):
                    m.sphere(0.12, (0.235 * s, HEAD - 0.09, -0.06), 'wood', 'toy', seg=16, scale=(0.75, 1.35, 1.0), rot=(0, 0, 0.12 * s))
                    m.sphere(0.11, (0.15 * s, HEAD + 0.165, 0.185), 'wood', 'toy', seg=14, scale=(1.25, 0.55, 0.5), rot=(-0.4, 0.5 * s, -0.5 * s))
                m.sphere(0.12, (0.0, HEAD - 0.15, -0.21), 'wood', 'toy', seg=16, scale=(1.5, 1.0, 0.8))
                eyes(m, 0.108, HEAD - 0.01, 0.252, r=0.078, splay=0.32, name='eyes')
                shut_eyes(m, 0.108, HEAD - 0.01, 0.262, w=0.05)
                with m.node('smile', (0, HEAD - 0.12, 0.25)):
                    smile(m, 0, HEAD - 0.135, 0.258, 0.06, 0.03, 0.011, 'brick_dark', 0.012)
                with m.node('ooh', (0, HEAD - 0.13, 0.25)):
                    m.sphere(0.045, (0, HEAD - 0.14, 0.248), 'brick_dark', 'matte', seg=14, scale=(0.95, 1.15, 0.45))
                    m.sphere(0.028, (0, HEAD - 0.158, 0.262), 'pink', 'matte', seg=10, scale=(1, 0.7, 0.4))
                with m.node('hat', HAT):
                    x, y, z = HAT
                    t = (-0.13, 0, 0)
                    m.lathe([(0.1, 0.0), (0.36, -0.018), (0.4, 0.0), (0.385, 0.028), (0.24, 0.035)], HAT, c['hat'], 'toy', seg=34, sharp=80, rot=t)
                    m.lathe([(0.255, 0.02), (0.25, 0.09), (0.2, 0.175), (0.1, 0.205), (0.02, 0.2)], HAT, c['hat'], 'toy', seg=30, sharp=80, rot=t, ends=(False, True))
                    m.lathe([(0.262, 0.03), (0.268, 0.045), (0.258, 0.095), (0.245, 0.1)], HAT, c['band'], 'toy', seg=30, sharp=60, rot=t, ends=(False, False))
        if look == 'wren_golden':
            for k, at in enumerate(((-0.17, 0.6, 0.2), (-0.12, 0.42, 0.25))):
                with m.node(f'glint{k}', at):
                    m.star(0.06, 0.03, at, 'white', 'butter', 'glow', rot=(0, -SIDE, 0))
        # Parts that come and go must not leave their shade on the face
        m.spare('shut', 'ooh', 'eyes', 'smile', *(('glint0', 'glint1') if look == 'wren_golden' else ()))
    return make


# ---------------------------------------------------------------- poses. i of n; every one starts from standing

def face(m, open_=True, ooh=False):
    sr.show(m, 'eyes', open_); sr.show(m, 'shut', not open_)
    sr.show(m, 'ooh', ooh); sr.show(m, 'smile', not ooh)


def arms(m, l, r):
    sr.turn(m, 'arm_l', l); sr.turn(m, 'arm_r', r)


def scarf(m, lift, wag=0.0):
    sr.turn(m, 'tail_a', (lift, wag, 0)); sr.turn(m, 'tail_b', (lift * 0.5 + wag * 0.5, wag, 0))


def squash(m, k):
    sr.scale(m, 'all', (1 + k * 0.5, 1 - k, 1 + k * 0.5))


def start(fn, side=SIDE):
    def go(m, i, n):
        sr.turn(m, 'all', (0, side, 0)); face(m); scarf(m, -0.9); arms(m, (0, 0, 0.12), (0, 0, -0.12))
        for k in range(2):
            if f'glint{k}' in m.part:
                sr.show(m, f'glint{k}', False)
        fn(m, i, n)
    return go


def idle(m, i, n):
    a = TAU * i / n
    b = math.sin(a)
    sr.scale(m, 'torso', (1 + 0.012 * b, 1 + 0.022 * b, 1 + 0.012 * b)); sr.turn(m, 'head', (0.02 * b, 0, 0.03 * math.sin(a + 0.8)))
    arms(m, (0, 0, 0.12 + 0.05 * b), (0, 0, -0.12 - 0.05 * b)); scarf(m, -0.95 + 0.08 * math.sin(a + 1), 0.05 * b)
    if i == 6:
        face(m, False)
    if i in (3, 7) and 'glint0' in m.part:
        sr.show(m, 'glint0', i == 3); sr.show(m, 'glint1', i == 7)


def run(m, i, n):
    a = TAU * i / n
    s = math.sin(a)
    sr.turn(m, 'leg_l', (-0.95 * s, 0, 0)); sr.turn(m, 'leg_r', (0.95 * s, 0, 0))
    sr.move(m, 'all', (0, 0.075 * abs(math.sin(a + 0.35)), 0))
    sr.turn(m, 'torso', (0.16, 0.12 * s, 0)); sr.turn(m, 'head', (-0.1, -0.1 * s, 0.04 * math.cos(2 * a)))
    arms(m, (0.95 * s, 0, 0.2), (-0.95 * s, 0, -0.2)); scarf(m, 0.12 + 0.22 * math.sin(2 * a), 0.12 * math.cos(a))
    sr.turn(m, 'hat', (-0.05 + 0.05 * math.cos(2 * a), 0, 0))


def jump(m, i, n):
    if i == 0:
        squash(m, 0.14); arms(m, (0.7, 0, 0.3), (0.7, 0, -0.3)); sr.turn(m, 'torso', (0.18, 0, 0))
    else:
        k = (0, 0.7, 1)[i]
        squash(m, -0.07); arms(m, (-2.5 * k, 0, 0.35), (-2.3 * k, 0, -0.35)); scarf(m, -1.25)
        sr.turn(m, 'leg_l', (-0.9 * k, 0, 0)); sr.turn(m, 'leg_r', (0.55 * k, 0, 0)); sr.turn(m, 'head', (-0.14, 0, 0))


def fall(m, i, n):
    w = (-1, 1)[i]
    arms(m, (-0.4, 0, 1.75 + 0.18 * w), (-0.4, 0, -1.75 + 0.18 * w)); scarf(m, 0.9 + 0.2 * w, 0.1 * w)
    sr.turn(m, 'leg_l', (-0.45, 0, 0.1)); sr.turn(m, 'leg_r', (0.35, 0, -0.1)); sr.turn(m, 'head', (0.12, 0, 0))
    sr.turn(m, 'hat', (-0.16, 0, 0)); sr.move(m, 'hat', (0, 0.05, 0)); face(m, True, True)


def glide(m, i, n):
    b = math.sin(TAU * i / n)
    arms(m, (-0.25, 0, 2.45 + 0.05 * b), (-0.25, 0, -2.45 - 0.05 * b)); scarf(m, 0.35 + 0.15 * b, 0.1 * b)
    sr.turn(m, 'torso', (0.22, 0, 0)); sr.turn(m, 'head', (-0.18, 0, 0.03 * b))
    sr.turn(m, 'leg_l', (0.5 + 0.12 * b, 0, 0)); sr.turn(m, 'leg_r', (0.8 - 0.12 * b, 0, 0)); sr.turn(m, 'hat', (-0.04 * b, 0, 0))


def land(m, i, n):
    squash(m, (0.2, 0.08)[i]); arms(m, (-0.3, 0, 0.9), (-0.3, 0, -0.9)); scarf(m, 0.2)


def cheer(m, i, n):
    a = TAU * i / n
    hop = max(0.0, math.sin(a))
    sr.move(m, 'all', (0, 0.13 * hop, 0)); squash(m, -0.05 * hop + 0.07 * max(0.0, -math.sin(a)))
    arms(m, (-2.75 - 0.25 * math.cos(a), 0, 0.25), (-2.6 + 0.25 * math.cos(a), 0, -0.25)); scarf(m, -0.9 + 1.1 * hop)
    face(m, not 1 <= i <= 4, False); sr.turn(m, 'leg_l', (0.6 * hop, 0, 0)); sr.turn(m, 'leg_r', (0.6 * hop, 0, 0))


def ring_bell(m, i, n):
    k = (0.2, 0.7, 1, 0.55, 0.25, 0.1)[i]
    arms(m, (-2.9 + 0.8 * (1 - k), 0, 0.1), (-2.9 + 0.8 * (1 - k), 0, -0.1)); sr.turn(m, 'head', (-0.3 * k, 0, 0))
    squash(m, -0.06 * k + 0.09 * (i in (3, 4)))


def poof(m, i, n):
    face(m, True, True); arms(m, (-0.4, 0, 1.6), (-0.4, 0, -1.6))
    sr.scale(m, 'all', (1, 1.08, 0.85, 0.55, 0.28, 0.08)[i]); sr.turn(m, 'hat', (-0.2, 0, 0)); sr.move(m, 'hat', (0, 0.07, 0))


def hat_slip(m, i, n):
    k = (0.15, 0.6, 1, 1, 1, 0.6, 0.1, 0)[i]
    sr.move(m, 'hat', (0, -0.035 * k, 0.12 * k)); sr.turn(m, 'hat', (0.52 * k, 0, 0))
    if 3 <= i <= 6:
        arms(m, (-2.35, 0, 0.1), (0, 0, -0.12))
    sr.turn(m, 'head', (0.05 * k, 0, 0.08 * math.sin(i)))
    face(m, True, 2 <= i <= 4)


def sit_wave(m, i, n):
    sr.move(m, 'all', (0, -0.2, 0)); sr.turn(m, 'leg_l', (-1.4, 0.15, 0)); sr.turn(m, 'leg_r', (-1.4, -0.15, 0))
    arms(m, (-0.2, 0, 2.5 + 0.35 * math.sin(TAU * i / n * 2)), (0.25, 0, -0.35)); sr.turn(m, 'head', (0, 0, 0.08 * math.sin(TAU * i / n)))


def push_hat(m, i, n):
    k = (0.5, 1, 1, 0.4)[i]
    arms(m, (-2.35 * k, 0, 0.1), (0, 0, -0.12)); sr.turn(m, 'hat', (-0.14 * k, 0, 0))


ACTIONS = {'idle': (8, idle, 6, True), 'run': (8, run, 14, True), 'jump': (3, jump, 16, False), 'fall': (2, fall, 6, True), 'glide': (4, glide, 6, True),
           'land': (2, land, 14, False), 'cheer': (8, cheer, 12, True), 'poof': (6, poof, 14, False), 'hat_slip': (8, hat_slip, 6, False),
           'ring_bell': (6, ring_bell, 10, True), 'sit_wave': (8, sit_wave, 8, True), 'push_hat': (4, push_hat, 8, False)}
BIG = 1.17           # Wren is drawn a little over the size of their box, so the face can be read on a phone


def pictures(look):
    sr.group(look)
    m = sr.model(look, build(look))
    sr.setup_sprite_scene(round(1.9 * 128 * BIG), 1.9, 1.95, angle='side', origin=(0.5, 0.12))
    sr.points(m, {'hat': ('hat', (HAT[0], HAT[1] + 0.05, HAT[2]))})
    for name, (n, fn, fps, loop) in ACTIONS.items():
        side = 0.35 if name == 'sit_wave' else SIDE
        sr.render_actions(m, {name: sr.pose(n, start(fn, side), fps=fps, loop=loop)})
    sr.finish()

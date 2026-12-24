"""A01, A02, A11 and A31: Penny in every hat and mood, her tokens and her jar.

    npm run sprites -- homework --only arcade_penny        TOYS=penny,jar for some of them"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arcade import FLAT, TAU, ball, cheeks, disc, eyes, lying, mix, rod, shut_eyes, slab, smile, sr, tube, token, turned  # noqa: E402


def cap(m):
    y = 0.62
    n = 14
    for k in range(n):
        a = TAU * (k + 0.5) / n
        m.box(0.105, 0.24, 0.06, (0.215 * math.sin(a), y + 0.09, 0.215 * math.cos(a)), 'butter' if k % 2 else 'plum', bevel=0.02, rot=(0, a, 0))
    m.cyl(0.2, 0.2, 0.22, (0, y + 0.09, 0), 'plum', seg=32, bevel=0.03)
    m.cyl(0.235, 0.235, 0.045, (0, y + 0.215, 0), 'plum', seg=36, bevel=0.018)
    ball(m, 0.05, 0, y + 0.25, 0, 'butter')
    lying(m, 0.225, 0.035, (0, y - 0.03, 0), 'butter')
    ball(m, 0.19, 0, y - 0.05, 0.19, 'plum', 1.05, 0.16, 0.8)


def top_hat(m):
    m.cyl(0.26, 0.23, 0.44, (0, 0.82, 0), 'navy', seg=40, bevel=0.035)
    m.cyl(0.42, 0.42, 0.05, (0, 0.6, 0), 'navy', seg=44, bevel=0.022)
    m.cyl(0.242, 0.24, 0.1, (0, 0.67, 0), 'red', seg=40, bevel=0.01)


def sun_hat(m):
    m.cyl(0.62, 0.66, 0.05, (0, 0.56, 0), 'butter', 'fabric', seg=48, bevel=0.022)
    turned(m, [(0.3, 0.57), (0.3, 0.68), (0.2, 0.83), (0, 0.87)], (0, 0, 0), 'butter', 'fabric')
    lying(m, 0.285, 0.045, (0, 0.63, 0), 'blue')
    for k in range(6):
        a = TAU * k / 6
        ball(m, 0.07, 0.2 + 0.075 * math.cos(a), 0.66 + 0.075 * math.sin(a), 0.26, 'pink', sz=0.5, seg=16)
    ball(m, 0.05, 0.2, 0.66, 0.29, 'yellow')


def bobble_hat(m):
    turned(m, [(0.32, 0.53), (0.34, 0.68), (0.24, 0.87), (0, 0.92)], (0, 0, 0), 'red', 'fabric', scale=(1, 1, 0.9))
    for k in range(9):
        a = math.pi * (k - 4) / 9
        ball(m, 0.035, 0.33 * math.sin(a), 0.68, 0.29 * math.cos(a), 'cream', mat='fabric', seg=12)
    lying(m, 0.33, 0.075, (0, 0.55, 0), 'cream', 'fabric')
    ball(m, 0.12, 0, 0.95, 0, 'cream', mat='fabric')


def flower_crown(m):
    pts = [(0.4 * math.sin(a), 0.5 + 0.12 * math.cos(a), 0.2 * math.cos(a)) for a in [math.pi * (k - 8) / 14 for k in range(17)]]
    tube(m, pts, 0.045, 'leaf')
    for i, c in enumerate(('pink', 'yellow', 'red', 'lilac', 'orange')):
        x, y, z = pts[1 + int(i * 3.5)]
        for k in range(6):
            a = TAU * k / 6
            ball(m, 0.065, x + 0.075 * math.cos(a), y + 0.04 + 0.075 * math.sin(a), z + 0.07, c, sz=0.5, seg=16)
        ball(m, 0.05, x, y + 0.04, z + 0.1, 'orange' if c == 'yellow' else 'yellow', seg=14)


def penny(hat=cap, mood='idle'):
    def build(m):
        # Her body is a fat gold token, standing on its edge
        disc(m, 0.56, 0.26, (0, 0, 0), 'orange', 'shiny', 0.06, 64)
        for k in range(24):
            a = TAU * k / 24
            ball(m, 0.034, 0.55 * math.cos(a), 0.55 * math.sin(a), 0, 'orange', 1, 1, 3.0, 'shiny', seg=12)
        disc(m, 0.46, 0.3, (0, 0, 0), 'yellow', 'shiny', 0.03, 64)
        ball(m, 0.46, 0, 0, 0.13, 'yellow', 1, 1, 0.14, 'shiny', seg=44)
        if mood == 'cheer':
            shut_eyes(m, 0.19, 0.06, 0.2, 0.095)
            ball(m, 0.13, 0, -0.17, 0.2, mix('red', 'ink', 0.45), 1.15, 0.85, 0.25, 'matte')
            ball(m, 0.085, 0, -0.23, 0.22, 'pink', 1.1, 0.5, 0.25, 'matte')
        else:
            eyes(m, 0.19, 0.05, 0.19, 0.125)
            smile(m, 0, -0.2, 0.2, 0.13, 0.065, 0.021)
        cheeks(m, 0.33, -0.12, 0.185, 0.075)
        up = mood in ('cheer',)
        for s in (-1, 1):
            hand = (s * 0.83, 0.34 if up or (mood == 'wave' and s > 0) else -0.3, 0.1)
            tube(m, [(s * 0.52, -0.02, 0), (s * 0.72, 0.04 if hand[1] > 0 else -0.1, 0.06), hand], 0.062, 'orange')
            ball(m, 0.105, *hand, 'orange', seg=24)
            rod(m, (s * 0.2, -0.5, 0), (s * 0.22, -0.68, 0.02), 0.062, 'orange')
            ball(m, 0.13, s * 0.24, -0.71, 0.07, 'oak', 1.0, 0.55, 1.25, seg=24)
        if hat is cap:
            with m.node('hat', (0, 0.55, 0)):
                cap(m)
        elif hat:
            with m.node('hat', (0, 0.55, 0)):
                hat(m)
    return build


def jar(n):
    def build(m):
        for k in range(n):
            row, i = divmod(k, 3)
            a = i * TAU / 3 + row * 0.9
            m.cyl(0.17, 0.17, 0.075, (0.19 * math.cos(a), 0.13 + row * 0.125, 0.19 * math.sin(a)), 'yellow', 'shiny', seg=26, bevel=0.025, rot=(0.25 * math.sin(k * 2.3), 0, 0.25 * math.cos(k * 1.7)))
            m.cyl(0.11, 0.11, 0.095, (0.19 * math.cos(a), 0.13 + row * 0.125, 0.19 * math.sin(a)), 'orange', 'shiny', seg=22, bevel=0.02, rot=(0.25 * math.sin(k * 2.3), 0, 0.25 * math.cos(k * 1.7)))
        # The glass is only its edges and its shine, so the tokens show
        lying(m, 0.42, 0.045, (0, 0.05, 0), 'glass', 'shiny')
        lying(m, 0.42, 0.045, (0, 0.8, 0), 'glass', 'shiny')
        for s in (-1, 1):
            tube(m, [(s * 0.45, 0.05, 0), (s * 0.46, 0.42, 0), (s * 0.42, 0.82, 0)], 0.045, 'glass', 'shiny')
        tube(m, [(-0.3, 0.18, 0.34), (-0.31, 0.45, 0.34), (-0.29, 0.62, 0.33)], 0.028, 'white', 'shiny', seg=10)
        m.cyl(0.41, 0.43, 0.17, (0, 0.94, 0), 'plum', seg=44, bevel=0.04)
        for x, z in ((-0.17, 0), (0.17, 0), (0, 0.17), (0, -0.17)):
            m.cyl(0.075, 0.075, 0.05, (x, 1.04, z), 'plum', seg=20, bevel=0.015)
    return build


def heap(m):
    for x, y, r in ((-0.3, 0.12, 0), (0.0, 0.12, 0), (0.3, 0.12, 0), (-0.15, 0.26, 0), (0.15, 0.26, 0), (0, 0.4, 0)):
        m.cyl(0.24, 0.24, 0.12, (x, y, 0.1 * math.sin(x * 9)), 'yellow', 'shiny', seg=34, bevel=0.03)
        lying(m, 0.23, 0.03, (x, y, 0.1 * math.sin(x * 9)), 'orange', 'shiny')


HATS = {'': cap, '_top-hat': top_hat, '_sun-hat': sun_hat, '_bobble-hat': bobble_hat, '_flower-crown': flower_crown}
TOYS = {f'penny{k}': (penny(h), 480, 1.95, 2.05, 'front', 0.43) for k, h in HATS.items()}
TOYS['penny_cheer'] = (penny(cap, 'cheer'), 480, 1.95, 2.05, 'front', 0.43)
TOYS['penny_wave'] = (penny(cap, 'wave'), 480, 1.95, 2.05, 'front', 0.43)
TOYS['token'] = (token, 128, 1.02, 1.02, 'front', 0.5)
TOYS['jar'] = (jar(12), 170, 1.25, 1.4, 'front_high', 0.14)
TOYS['heap'] = (heap, 200, 1.2, 0.75, 'front_high', 0.12)
for k, h in list(HATS.items())[1:]:
    TOYS[f'hat{k}'] = (h, 220, 1.45, 1.0, 'front', -0.38)

if __name__ == '__main__':
    sr.group('arcade_penny', light='portrait')
    some = [w for w in os.environ.get('TOYS', '').split(',') if w]
    for name, (fn, px, w, h, angle, foot) in TOYS.items():
        if some and name not in some:
            continue
        b = sr.model('toy', fn)
        sr.setup_sprite_scene(px, w, h, angle=angle, origin=(0.5, foot), samples=20)
        if name in ('penny', 'penny_cheer', 'penny_wave'):
            sr.turn(b, 'hat', (0, 0, -0.16))
        sr.render_still(b, name)
    sr.finish()

"""A05 to A07 and A18 to A21: ducks, the frog, magnet fish, racers and the parade.

    npm run sprites -- homework --only arcade_games        TOYS=duck_0,frog for some of them"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arcade import FLAT, TAU, ball, curve, disc, duck, fish, frog, lying, mix, racer, rim, rod, slab, smile, sr, tube, turned  # noqa: E402


def pad(bloom):
    def build(m):
        pts = [(0, 0.02)] + [(0.62 * math.cos(a), 0.4 * math.sin(a)) for a in [math.radians(115 + 335 * k / 40) for k in range(41)]]
        slab(m, pts, 0.1, 'grass', mat='toy', bevel=0.035)
        slab(m, [(x * 0.84, y * 0.84) for x, y in pts], 0.13, mix('grass', 'green', 0.5), mat='toy', bevel=0.03)
        if bloom:
            for k in range(7):
                a = TAU * k / 7
                ball(m, 0.09, 0.42 + 0.1 * math.cos(a), 0.27 + 0.09 * math.sin(a), 0.12, 'pink', 1.1, 1.0, 0.55, rot=(0, 0, a))
            ball(m, 0.07, 0.42, 0.27, 0.18, 'yellow')
    return build


def hook(m):
    rod(m, (0, 1.0, 0), (0, -0.55, 0), 0.05, 'oak', 'plank')
    m.cyl(0.075, 0.075, 0.12, (0, -0.56, 0), 'red', seg=22, bevel=0.02)
    tube(m, [(0, -0.6, 0), (0, -0.78, 0)] + [(-0.1 + 0.1 * math.cos(a), -0.8 + 0.1 * math.sin(a), 0) for a in [-math.pi * k / 10 for k in range(11)]], 0.032, 'silver', 'metal')
    ball(m, 0.05, -0.2, -0.79, 0, 'silver', mat='metal')


def rod_magnet(m):
    tube(m, [(0, 1.0, 0), (0, -0.4, 0)], 0.018, 'navy', 'matte')
    pts = [(-0.17, -0.95), (-0.17, -0.62)] + [(-0.17 * math.cos(a), -0.62 + 0.17 * math.sin(a)) for a in [math.pi * k / 12 for k in range(1, 12)]] + [(0.17, -0.62), (0.17, -0.95)]
    tube(m, [(x, y, 0) for x, y in pts], 0.075, 'red', 'shiny')
    for s in (-1, 1):
        m.cyl(0.08, 0.08, 0.14, (s * 0.17, -0.96, 0), 'silver', 'metal', seg=24, bevel=0.02)


def tank(m):
    # Water and sand; the fish are laid over it
    m.box(2.0, 1.12, 0.5, (0, 0.72, -0.1), 'sky', 'toy', bevel=0.12)
    m.box(1.9, 0.14, 0.52, (0, 0.24, -0.08), 'sand', 'matte', bevel=0.05)
    for x, h, c in ((0.62, 0.5, 'leaf'), (0.78, 0.36, 'grass'), (-0.74, 0.42, 'leaf')):
        for s in (-1, 0, 1):
            tube(m, curve((x + s * 0.04, 0.28, 0.17), (x + s * 0.14, 0.28 + h * 0.5, 0.17), (x + s * 0.06, 0.28 + h * (1 - abs(s) * 0.25), 0.17)), 0.035, c, seg=10)
    turned(m, [(0, 0), (0.11, 0.01), (0.14, 0.09), (0.08, 0.17), (0.1, 0.21), (0, 0.2)], (-0.4, 0.28, 0.15), 'terracotta', seg=26)
    for x, y, r in ((-0.3, 0.75, 0.035), (-0.25, 0.9, 0.028), (-0.32, 1.02, 0.02)):
        ball(m, r, x, y, 0.17, 'white', mat='shiny', seg=12)
    for y in (0.13, 1.33):
        m.box(2.2, 0.17, 0.72, (0, y, 0), 'oak', 'plank', bevel=0.055)
    for s in (-1, 1):
        m.box(0.13, 1.1, 0.62, (s * 1.02, 0.72, 0), 'oak', 'plank', bevel=0.045)
        ball(m, 0.09, s * 0.85, 0.03, 0.1, 'wood')
    for x in (-0.7, 0.7):
        m.cyl(0.09, 0.09, 0.06, (x, 1.44, 0), 'oak', seg=20, bevel=0.018)


def trolley(m):
    m.box(2.0, 0.24, 0.6, (0, 0.44, 0), 'oak', 'plank', bevel=0.07)
    for k in range(8):
        x = -0.84 + k * 0.24
        slab(m, [(x - 0.09, 0), (x + 0.09, 0), (x, -0.17)], 0.03, ('red', 'cream', 'blue', 'yellow')[k % 4], (0, 0.51, 0.32), bevel=0.012)
    tube(m, [(-0.97, 0.52, 0.32), (0.97, 0.52, 0.32)], 0.022, 'cream', seg=8)
    for x in (-0.6, 0.6):
        disc(m, 0.22, 0.16, (x, 0.22, 0.24), 'red', 'shiny', 0.05)
        disc(m, 0.08, 0.2, (x, 0.22, 0.24), 'butter', 'shiny', 0.02)
        for k in range(5):
            a = TAU * k / 5
            ball(m, 0.028, x + 0.14 * math.cos(a), 0.22 + 0.14 * math.sin(a), 0.33, 'butter', seg=10)


def bandsman(coat, tool):
    def build(m):
        for s in (-1, 1):
            rod(m, (s * 0.12, 0.1, 0), (s * 0.12, 0.42, 0), 0.08, 'navy')
            ball(m, 0.1, s * 0.13, 0.06, 0.05, 'ink', 1, 0.65, 1.3)
        turned(m, [(0, 0.36), (0.3, 0.38), (0.31, 0.55), (0.24, 0.92), (0, 0.95)], (0, 0, 0), coat, seg=36)
        for y in (0.55, 0.68, 0.81):
            ball(m, 0.034, 0, y, 0.31 - (y - 0.5) * 0.14, 'yellow', seg=12)
        ball(m, 0.29, 0, 1.18, 0, 'peach', seg=36)
        for s in (-1, 1):
            ball(m, 0.062, s * 0.1, 1.2, 0.25, 'white', 0.9, 1.15, 0.5, 'shiny', seg=18)
            ball(m, 0.04, s * 0.1, 1.195, 0.275, 'ink', 0.9, 1.15, 0.45, 'shiny', seg=14)
            ball(m, 0.05, s * 0.19, 1.1, 0.21, 'pink', 1.1, 0.7, 0.3, 'matte', seg=14)
        smile(m, 0, 1.08, 0.275, 0.065, 0.035, 0.013)
        m.cyl(0.26, 0.24, 0.36, (0, 1.53, 0), coat, seg=36, bevel=0.03)
        lying(m, 0.25, 0.035, (0, 1.4, 0), 'butter')
        ball(m, 0.17, 0, 1.38, 0.2, 'ink', 1, 0.16, 0.8)
        ball(m, 0.1, 0, 1.78, 0, 'yellow', 0.8, 1.25, 0.8, 'fabric')
        if tool == 'drum':
            m.cyl(0.32, 0.32, 0.3, (0, 0.6, 0.38), 'red' if coat != 'red' else 'blue', seg=40, bevel=0.02)
            for y in (0.44, 0.76):
                lying(m, 0.32, 0.035, (0, y, 0.38), 'butter')
            m.cyl(0.3, 0.3, 0.04, (0, 0.765, 0.38), 'cream', seg=36)
            for s in (-1, 1):
                tube(m, [(s * 0.25, 0.86, 0), (s * 0.42, 0.72, 0.15), (s * 0.33, 0.88, 0.34)], 0.07, coat)
                ball(m, 0.08, s * 0.33, 0.9, 0.36, 'white')
                rod(m, (s * 0.38, 0.98, 0.3), (s * 0.1, 0.82, 0.5), 0.022, 'oak')
        else:
            rod(m, (0.02, 1.04, 0.32), (0.42, 1.0, 0.5), 0.04, 'yellow', 'shiny')
            turned(m, [(0.04, 0), (0.05, 0.06), (0.1, 0.16), (0.2, 0.22), (0.0, 0.2)], (0.4, 1.0, 0.49), 'yellow', 'shiny', seg=30, rot=(0, 0.4, -1.45))
            m.torus(0.09, 0.03, (0.24, 0.93, 0.43), 'yellow', 'shiny', seg=26, rseg=10)
            tube(m, [(0.24, 0.84, 0), (0.42, 0.78, 0.2), (0.24, 0.94, 0.42)], 0.07, coat)
            ball(m, 0.08, 0.24, 0.95, 0.44, 'white')
            tube(m, [(-0.24, 0.84, 0), (-0.32, 0.62, 0.05), (-0.31, 0.5, 0.1)], 0.07, coat)
            ball(m, 0.08, -0.31, 0.48, 0.1, 'white')
    return build


def crate(col):
    def build(m):
        m.box(0.92, 0.84, 0.86, (0, 0.44, 0), col, 'toy', bevel=0.06)
        for y in (0.12, 0.44, 0.76):
            m.box(0.98, 0.19, 0.92, (0, y, 0), col, 'plank', bevel=0.04, grid=0.6)
        for s in (-1, 1):
            m.box(0.15, 0.9, 0.97, (s * 0.38, 0.44, 0), mix(col, 'ink', 0.12), bevel=0.04)
    return build


GROUPS = {
    'arcade_ducks': {**{f'duck_{i}': (duck(i), 220, 1.35, 1.32, 'front', 0.04) for i in range(6)},
                     'pad': (pad(False), 256, 1.4, 0.95, 'front', 0.5), 'pad_bloom': (pad(True), 256, 1.4, 0.95, 'front', 0.5), 'hook': (hook, 72, 0.5, 2.2, 'front', 0.44)},
    'arcade_frog': {'frog': (frog(), 460, 1.86, 1.25, 'front', 0.05), 'frog_puff': (frog(True), 460, 1.86, 1.25, 'front', 0.05)},
    'arcade_fish': {**{f'fish_{c}': (fish(c), 360, 1.95, 1.2, 'front', 0.5) for c in ('red', 'yellow', 'green', 'pink', 'orange', 'lilac')},
                    'magnet': (rod_magnet, 90, 0.62, 2.2, 'front', 0.5), 'tank': (tank, 380, 2.5, 1.75, 'front', 0.07)},
    'arcade_racers': {k: (racer(k), 420, 2.1, 1.05, 'room', 0.06) for k in ('zippy', 'pip', 'dash', 'scoot')},
    'arcade_parade': {'trolley': (trolley, 320, 2.15, 0.75, 'front', 0.05), 'drummer': (bandsman('red', 'drum'), 220, 1.3, 2.05, 'front', 0.03), 'trumpeter': (bandsman('blue', 'horn'), 220, 1.5, 2.05, 'front', 0.03),
                      **{f'crate_{c}': (crate(c), 170, 1.2, 1.3, 'front_high', 0.2) for c in ('red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink')}},
}


def shoot(groups):
    """Takes every picture. SETS=arcade_claw,arcade_ball takes only those groups."""
    some = [w for w in os.environ.get('TOYS', '').split(',') if w]
    sets = [w for w in os.environ.get('SETS', '').split(',') if w]
    for g, toys in groups.items():
        if (sets and g not in sets) or (some and not any(n in some for n in toys)):
            continue
        sr.group(g, light='portrait')
        for name, (fn, px, w, h, angle, foot) in toys.items():
            if some and name not in some:
                continue
            b = sr.model('toy', fn)
            sr.setup_sprite_scene(px, w, h, angle=angle, origin=(0.5, foot), samples=20)
            sr.render_still(b, name)
        sr.finish()


if __name__ == '__main__':
    shoot(GROUPS)

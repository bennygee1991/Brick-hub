"""C2, C3, C4: Monsieur Miette the baker, Madame Prune at the market, and Monsieur Tic-Tac the station master.

    npm run sprites -- french --only keepers"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _people import MOVES, FLAT, arms, ball, curve, eyes, idle, lips, pictures, sr, tube  # noqa: E402


def wrap(m, col, r, y0, y1, half, k=(1, 1, 0.92), mat='fabric', rows=8, bulge=None, stripes=None):
    """A piece of cloth on a round front: `half` radians each way, from y0 up to y1, on a ball (cy, ry, rx)."""
    cy, ry, rx = r
    n = 18
    def at(a, y, out=0.02):
        rr = rx * math.sqrt(max(0.02, 1 - ((y - cy) / ry) ** 2)) + out
        return (rr * math.sin(a) * k[0], y, rr * math.cos(a) * k[2])
    cols = stripes or [col]
    each = n // len(cols)
    for c, colour in enumerate(cols):
        v, f = [], []
        for j in range(rows + 1):
            y = y0 + (y1 - y0) * j / rows
            for i in range(each + 1):
                v.append(at(half * (2 * (c * each + i) / (each * len(cols)) - 1), y))
        for j in range(rows):
            for i in range(each):
                a = j * (each + 1) + i
                f.append((a, a + 1, a + each + 2, a + each + 1))
        m.strip(v, f, colour, mat)
    return at


def miette(m):
    for s in (-1, 1):
        ball(m, 0.17, (0.23 * s, 0.1, 0.12), 'oak', 'matte', (1, 0.65, 1.4))
    ball(m, 0.62, (0, 0.68, 0), 'oak', 'matte', (1, 0.98, 0.92), seg=52)
    at = wrap(m, 'white', (0.68, 0.608, 0.62), 0.2, 0.98, 0.95)
    m.torus(0.5, 0.022, (0, 1.0, 0.0), 'white', 'fabric', seg=48, rseg=8, rot=FLAT)
    # His pocket, with a wooden spoon in it
    x, y, z = at(0.0, 0.5, 0.03)
    m.box(0.36, 0.26, 0.05, (0, 0.5, z), 'cream', 'fabric', bevel=0.022)
    tube(m, [(0.08, 0.5, z + 0.05), (0.12, 0.74, z + 0.02)], 0.024, 'wood', 'matte', seg=12)
    ball(m, 0.072, (0.13, 0.8, z + 0.01), 'wood', 'matte', (0.9, 1.25, 0.5), (0, 0, -0.15))
    m.box(0.36, 0.13, 0.055, (0, 0.43, z + 0.03), 'cream', 'fabric', bevel=0.022)
    arms(m, 0.5, 0.98, 0.1, 'oak', 'oak', r=0.13, hold=(0.02, 0.32, 0.4))
    with m.node('head', (0, 1.2, 0)):
        ball(m, 0.5, (0, 1.52, 0.02), 'oak', 'matte', (1.08, 0.93, 0.95), seg=50)
        for s in (-1, 1):
            ball(m, 0.15, (0.43 * s, 1.83, -0.04), 'oak', 'matte', (1, 1, 0.6))
            ball(m, 0.09, (0.43 * s, 1.83, 0.045), 'peach', 'matte', (1, 1, 0.4))
            ball(m, 0.075, (0.34 * s, 1.42, 0.38), 'pink', 'matte', (1.15, 0.75, 0.35), (0, 0.72 * s, 0))
        ball(m, 0.21, (0, 1.4, 0.4), 'cream', 'matte', (1.2, 0.82, 0.8), seg=38)
        ball(m, 0.075, (0, 1.485, 0.565), 'ink', 'shiny', (1.25, 0.85, 0.7))
        ball(m, 0.028, (0.05, 1.53, 0.6), 'white', 'matte', (1.6, 0.8, 0.6), (0, 0, 0.4), 14)       # a dab of flour
        eyes(m, 0.2, 1.6, 0.455, 0.078)
        lips(m, 1.37, 0.555, 0.1)
        with m.node('hat', (0, 1.88, 0)):
            m.cyl(0.33, 0.31, 0.24, (0, 1.98, -0.02), 'white', 'fabric', seg=44, bevel=0.03)
            m.torus(0.315, 0.03, (0, 1.88, -0.02), 'cream', 'fabric', seg=44, rseg=10, rot=FLAT)
            for k in range(7):
                a = math.tau * k / 7
                ball(m, 0.2, (0.22 * math.cos(a), 2.2, -0.02 + 0.22 * math.sin(a)), 'white', 'fabric')
            ball(m, 0.27, (0, 2.29, -0.02), 'white', 'fabric', (1, 0.8, 1), seg=36)


def prune(m):
    for s in (-1, 1):
        ball(m, 0.15, (0.2 * s, 0.09, 0.14), 'peach', 'matte', (1, 0.65, 1.4))
    ball(m, 0.56, (0, 0.6, 0), 'peach', 'matte', (1, 0.98, 0.9), seg=50)
    # A back of fat round spikes: soft, not prickly
    def spike(x, y, z, a, b, l=0.3, r=0.1):
        d = (math.sin(a) * math.cos(b), math.sin(b), -math.cos(a) * math.cos(b))
        tube(m, [(x, y, z), (x + d[0] * l, y + d[1] * l, z + d[2] * l)], r, 'wood', 'matte', seg=16)
    for y, r, n in ((0.42, 0.42, 7), (0.68, 0.46, 7), (0.94, 0.36, 6)):
        for k in range(n):
            a = -1.75 + 3.5 * k / (n - 1)
            spike(r * math.sin(a), y, -r * 0.9 * math.cos(a), a, 0.35, 0.19)
    wrap(m, 'white', (0.6, 0.55, 0.56), 0.18, 0.88, 0.92, (1, 1, 0.9), stripes=['white', 'leaf', 'white', 'leaf', 'white', 'leaf', 'white', 'leaf', 'white'])
    m.torus(0.46, 0.022, (0, 0.88, 0), 'leaf', 'fabric', seg=44, rseg=8, rot=FLAT)
    arms(m, 0.44, 0.88, 0.1, 'peach', 'peach', r=0.105, hold=(0.05, 0.28, 0.34))
    # Her basket, on one arm
    with m.node('basket', (0.5, 0.6, 0.4)):
        m.lathe([(0, 0.28), (0.19, 0.28), (0.25, 0.48), (0.22, 0.49), (0.17, 0.32), (0, 0.32)], (0.5, 0.0, 0.42), 'oak', 'plank', seg=36, sharp=40)
        tube(m, curve((0.27, 0.48, 0.42), (0.5, 0.86, 0.42), (0.73, 0.48, 0.42), 16), 0.025, 'wood', 'matte', seg=10)
        for x, z, c in ((0.42, 0.46, 'red'), (0.57, 0.48, 'orange'), (0.5, 0.36, 'leaf')):
            ball(m, 0.1, (x, 0.48, z), c, 'shiny')
    with m.node('head', (0, 1.05, 0)):
        ball(m, 0.44, (0, 1.32, -0.08), 'wood', 'matte', (1.05, 1, 0.9), seg=44)
        for ring, (r, z, l, n) in enumerate(((0.36, 0.1, 0.2, 13), (0.37, -0.06, 0.26, 13), (0.3, -0.24, 0.26, 10))):
            for k in range(n):
                a = -0.35 + (math.pi + 0.7) * (k + 0.5 * (ring % 2)) / (n - 0.5)
                x, y = math.cos(a), math.sin(a)
                tube(m, [(x * r, 1.32 + y * r, z), (x * (r + l), 1.32 + y * (r + l), z - 0.08)], 0.088, 'wood', 'matte', seg=14)
        ball(m, 0.4, (0, 1.27, 0.12), 'peach', 'matte', (1.08, 0.92, 0.88), seg=46)
        for s in (-1, 1):
            ball(m, 0.1, (0.35 * s, 1.55, 0.2), 'peach', 'matte', (1, 1, 0.6))
            ball(m, 0.058, (0.35 * s, 1.55, 0.255), 'pink', 'matte', (1, 1, 0.4))
            ball(m, 0.068, (0.29 * s, 1.17, 0.375), 'pink', 'matte', (1.15, 0.75, 0.35), (0, 0.72 * s, 0))
        ball(m, 0.13, (0, 1.22, 0.47), 'peach', 'matte', (1, 0.8, 0.9))
        ball(m, 0.062, (0, 1.265, 0.585), 'ink', 'shiny', (1.2, 0.95, 0.8))
        eyes(m, 0.165, 1.36, 0.445, 0.074)
        lips(m, 1.145, 0.505, 0.085)


def tictac(m):
    for s in (-1, 1):
        for k in (-1, 0, 1):
            ball(m, 0.075, ((0.2 + 0.075 * k) * s, 0.06, 0.24), 'orange', 'matte', (0.7, 0.6, 1.6))
    ball(m, 0.6, (0, 0.72, 0), 'stone', 'matte', (0.96, 1.1, 0.88), seg=52)
    ball(m, 0.44, (0, 0.62, 0.2), 'cream', 'matte', (0.95, 1.08, 0.86), seg=46)
    for y, n, w in ((0.76, 3, 0.36), (0.55, 4, 0.36), (0.36, 3, 0.36)):      # feather scallops
        for k in range(n):
            a = -w * (n - 1) / 2 + w * k
            r = 0.41 * math.sqrt(max(0.05, 1 - ((y - 0.62) / 0.475) ** 2))
            m.torus(0.075, 0.017, (r * math.sin(a) * 1.0, y, 0.2 + r * 0.93 * math.cos(a)), 'sand', 'matte', seg=14, rseg=8, arc=math.pi, rot=(0, a, math.pi))
    # His whistle on a red ribbon
    tube(m, curve((-0.36, 1.12, 0.36), (0.0, 0.72, 0.78), (0.36, 1.12, 0.36), 18), 0.026, 'red', 'fabric', seg=10)
    ball(m, 0.07, (0, 0.855, 0.65), 'silver', 'shiny'); m.box(0.14, 0.06, 0.06, (0.075, 0.885, 0.65), 'silver', 'shiny', bevel=0.018)
    for s, n in ((-1, 'arm_r'), (1, 'arm_l')):
        with m.node(n, (0.5 * s, 1.0, 0)):
            ball(m, 0.2, (0.6 * s, 0.74, 0.04), 'stone', 'matte', (0.5, 1.75, 1.1), (0.1, 0, 0.14 * s), seg=34)
            ball(m, 0.16, (0.655 * s, 0.6, 0.05), 'sand', 'matte', (0.4, 1.5, 1.0), (0.1, 0, 0.12 * s))
    with m.node('head', (0, 1.15, 0)):
        ball(m, 0.5, (0, 1.42, 0), 'stone', 'matte', (1.1, 0.86, 0.94), seg=50)
        for s in (-1, 1):
            ball(m, 0.14, (0.44 * s, 1.72, -0.02), 'stone', 'matte', (0.7, 1.6, 0.6), (0, 0, -0.5 * s))
            ball(m, 0.235, (0.215 * s, 1.4, 0.37), 'sand', 'matte', (1, 1, 0.42), (0, 0.32 * s, 0), 42)
        eyes(m, 0.21, 1.4, 0.505, 0.11, white=0.195)
        with m.node('smile', (0, 1.27, 0.55)):
            ball(m, 0.075, (0, 1.265, 0.55), 'orange', 'toy', (0.9, 1.15, 0.9))
        with m.node('mouth', (0, 1.27, 0.55)):
            ball(m, 0.075, (0, 1.29, 0.55), 'orange', 'toy', (0.95, 0.75, 0.95))
            ball(m, 0.062, (0, 1.19, 0.525), 'orange', 'toy', (0.85, 0.7, 0.85))
        with m.node('hat', (0, 1.75, 0)):
            m.cyl(0.42, 0.4, 0.16, (0, 1.76, 0), 'navy', 'fabric', seg=48, bevel=0.03)
            m.torus(0.41, 0.028, (0, 1.72, 0), 'yellow', 'fabric', seg=48, rseg=10, rot=FLAT)
            ball(m, 0.5, (0, 1.88, -0.02), 'navy', 'fabric', (1.02, 0.34, 0.98), seg=46)
            ball(m, 0.36, (0, 1.68, 0.29), 'ink', 'shiny', (1.05, 0.12, 0.82), (0.28, 0, 0), 40)
            ball(m, 0.055, (0, 1.79, 0.41), 'yellow', 'shiny', (1, 1, 0.5))


for who, build in (('miette', miette), ('prune', prune), ('tictac', tictac)):
    if os.environ.get('WHO', who) != who:
        continue
    sr.group(f'keeper_{who}')
    made = build

    def build(m, made=made):
        made(m)
        m.spare(*MOVES)

    pictures(sr.model(who, build))
    sr.finish()
    # The face alone, for the speech bubble on a small screen
    sr.photo(who, 'face', clear=True)
    m = sr.model(who, build)
    idle(m, 0, 6)
    sr.setup_sprite_scene(256, *{'miette': (1.75, 1.75), 'prune': (1.5, 1.5), 'tictac': (1.6, 1.6)}[who], angle='front', origin=(0.5, {'miette': -0.47, 'prune': -0.36, 'tictac': -0.44}[who]))
    sr.take(m)
    sr.finish()

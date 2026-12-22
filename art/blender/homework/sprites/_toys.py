"""P19 A tiny toy for every picture word in src/homework/spell/phonics.ts, each on a round oak base.

Every toy is a few plain shapes in one main colour and one other. Animals have eyes; things do not, but for the
sun and the moon. Vehicles never have faces."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _ww import FLAT, TAU, curve, eyes, lying, mix, rim, smile, tube  # noqa: E402

SIDE = (0, 0, math.pi / 2)
TOYS = {}


def toy(fn):
    TOYS[fn.__name__.rstrip('_')] = fn
    return fn


def ball(m, r, x, y, z, col, sx=1, sy=1, sz=1, mat='toy', rot=None):
    m.sphere(r, (x, y, z), col, mat, seg=22, scale=(sx, sy, sz), rot=rot)


def slab(m, pts, d, col, at=(0, 0, 0), mat='toy', bevel=0.03, rot=None):
    m.prism(pts, d, at, col, mat, bevel=bevel, rot=rot)


def rod(m, a, b, r, col, mat='toy'):
    tube(m, [a, b], r, col, mat, seg=12)


def face(m, x, y, z, r=0.07, gap=0.1, look=0.02, grin=True):
    m_eyes(m, x, y, z, r, gap, look)
    if grin:
        smile(m, x, y - r * 2.1, z + r * 0.2, r * 0.9, r * 0.45, r * 0.17)


def m_eyes(m, x, y, z, r, gap, look=0.0):
    for s in (-1, 1):
        m.sphere(r, (x + s * gap, y, z), 'white', 'shiny', seg=18, scale=(0.9, 1.1, 0.55))
        m.sphere(r * 0.62, (x + s * gap + look, y - r * 0.05, z + r * 0.36), 'ink', 'shiny', seg=14, scale=(0.9, 1.1, 0.45))
        m.sphere(r * 0.22, (x + s * gap + look - r * 0.15, y + r * 0.27, z + r * 0.6), 'white', 'shiny', seg=8)


def beast(m, col, tummy=None, ear='round', earcol=None, body=(0.27, 0.3), head=0.27, hy=0.72, snout=None, feet=True):
    """A sitting animal: body, head, ears and eyes."""
    ball(m, body[0], 0, body[1], 0, col, 1.05, 1.1, 0.95)
    if tummy:
        ball(m, body[0] * 0.75, 0, body[1] - 0.02, 0.11, tummy, 1, 1.1, 0.8, 'matte')
    if feet:
        for s in (-1, 1):
            ball(m, 0.085, s * 0.16, 0.09, 0.19, earcol or col, 1, 0.75, 1.3)
    ball(m, head, 0, hy, 0.04, col, 1.1, 0.95, 0.95)
    for s in (-1, 1):
        x, y = s * head * 0.78, hy + head * 0.78
        if ear == 'round':
            ball(m, 0.1, x, y, 0.02, col, 1, 1, 0.6)
            ball(m, 0.06, x, y, 0.07, earcol or 'pink', 1, 1, 0.5, 'matte')
        elif ear == 'point':
            slab(m, [(-0.1, 0), (0.1, 0), (0.05, 0.17), (0, 0.21), (-0.05, 0.17)], 0.09, col, (x, y - 0.07, 0.02), rot=(0, 0, -s * 0.35))
        elif ear == 'flop':
            ball(m, 0.13, s * head * 1.08, hy + 0.02, 0.04, earcol or col, 0.55, 1.25, 0.7, rot=(0, 0, s * 0.25))
    if snout:
        ball(m, head * 0.48, 0, hy - head * 0.32, head * 0.86, snout, 1.1, 0.78, 0.7, 'matte')
    m_eyes(m, 0, hy + 0.06, head * 0.86, 0.062, head * 0.42)


# ---------------------------------------------------------------- the words

@toy
def tap(m):
    rod(m, (0, 0.05, 0), (0, 0.62, 0), 0.075, 'silver', 'tin')
    tube(m, curve((0, 0.58, 0), (0.02, 0.86, 0), (0.3, 0.66, 0)), 0.075, 'silver', 'tin')
    rod(m, (0, 0.72, 0), (0, 0.9, 0), 0.035, 'steel', 'tin')
    rod(m, (-0.17, 0.92, 0), (0.17, 0.92, 0), 0.055, 'red')
    ball(m, 0.07, 0.31, 0.4, 0.02, 'blue', 0.9, 1.3, 0.9, 'jelly')
@toy
def pin(m):
    rod(m, (0, 0.06, 0), (0, 0.6, 0), 0.03, 'silver', 'tin')
    ball(m, 0.19, 0, 0.74, 0, 'red', mat='shiny')
@toy
def map_(m):
    for k, c in enumerate(('mint', 'butter', 'glass')):
        m.box(0.29, 0.62, 0.03, (-0.27 + k * 0.27, 0.45, 0), c, 'card', bevel=0.01, rot=(0, (-1) ** k * 0.4, 0))
    tube(m, curve((-0.3, 0.26, 0.09), (-0.1, 0.7, 0.12), (0.17, 0.4, 0.08)), 0.02, 'blue', 'matte')
    for s in (-1, 1):
        rod(m, (0.23 - 0.06 * s, 0.55, 0.1), (0.23 + 0.06 * s, 0.68, 0.1), 0.02, 'red')
@toy
def pan(m):
    m.lathe([(0, 0.1), (0.27, 0.1), (0.36, 0.26), (0.33, 0.26), (0.25, 0.14), (0, 0.14)], (-0.08, 0.12, 0), 'slate', 'tin', seg=36, rot=(0.55, 0, 0))
    rod(m, (0.22, 0.34, 0.05), (0.53, 0.41, 0.05), 0.05, 'wood')
    ball(m, 0.15, -0.09, 0.35, 0.04, 'white', 1.2, 0.35, 1, 'matte', (0.55, 0, 0)); ball(m, 0.07, -0.08, 0.39, 0.07, 'yellow', 1, 0.8, 1)
def person(m, coat, hair):
    m.lathe([(0, 0.05), (0.2, 0.05), (0.2, 0.3), (0.13, 0.5), (0, 0.52)], (0, 0, 0), coat, seg=28)
    ball(m, 0.2, 0, 0.68, 0, 'peach', mat='matte')
    ball(m, 0.205, 0, 0.74, -0.03, hair, 1.03, 0.85, 1, 'fabric')
    m_eyes(m, 0, 0.67, 0.165, 0.04, 0.075); smile(m, 0, 0.585, 0.19, 0.045, 0.02, 0.01)
    for s in (-1, 1):
        rod(m, (s * 0.16, 0.44, 0), (s * 0.27, 0.27, 0.06), 0.05, coat)
@toy
def man(m):
    person(m, 'blue', 'wood')
    slab(m, [(-0.03, 0), (0.03, 0), (0.045, -0.15), (0, -0.2), (-0.045, -0.15)], 0.03, 'red', (0, 0.48, 0.16), bevel=0.01)
@toy
def farmer(m):
    person(m, 'green', 'oak')
    m.cyl(0.32, 0.33, 0.03, (0, 0.8, 0), 'butter', 'fabric', seg=36, bevel=0.012); m.cyl(0.15, 0.18, 0.14, (0, 0.87, 0), 'butter', 'fabric', seg=30, bevel=0.03); lying(m, 0.18, 0.02, (0, 0.83, 0), 'red')
    rod(m, (0.36, 0.06, 0.1), (0.36, 0.72, 0.1), 0.022, 'wood')
    for k in (-1, 0, 1):
        rod(m, (0.36 + k * 0.07, 0.72, 0.1), (0.36 + k * 0.07, 0.88, 0.1), 0.017, 'silver', 'tin')
    rod(m, (0.29, 0.72, 0.1), (0.43, 0.72, 0.1), 0.02, 'silver', 'tin')
@toy
def king(m):
    person(m, 'purple', 'wood')
    for k in range(8):
        a = TAU * k / 8
        slab(m, [(-0.07, 0), (0.07, 0), (0.06, 0.1), (0, 0.19), (-0.06, 0.1)], 0.03, 'yellow', (0.17 * math.cos(a), 0.82, 0.17 * math.sin(a)), rot=(0, math.pi / 2 - a, 0), bevel=0.01)
    ball(m, 0.12, 0, 0.55, 0.12, 'wood', 1.1, 0.9, 0.6, 'fabric')
@toy
def mat(m):
    m.box(0.95, 0.05, 0.6, (0, 0.25, 0), 'red', 'fabric', bevel=0.02, rot=(0.75, 0, 0))
    for k in (-1, 1):
        m.box(0.09, 0.055, 0.6, (k * 0.24, 0.253, 0.004), 'cream', 'fabric', bevel=0.02, rot=(0.75, 0, 0))
    for k in range(9):
        for s in (-1, 1):
            rod(m, (s * 0.47, 0.06 + k * 0.047, 0.21 - k * 0.05), (s * 0.54, 0.05 + k * 0.047, 0.215 - k * 0.05), 0.014, 'butter', 'fabric')
@toy
def rug(m):
    m.cyl(0.44, 0.44, 0.05, (0, 0.38, 0), 'teal', 'fabric', seg=40, rot=(1.0, 0, 0), bevel=0.02)
    m.cyl(0.32, 0.32, 0.055, (0, 0.382, 0.002), 'cream', 'fabric', seg=40, rot=(1.0, 0, 0), bevel=0.02)
    m.cyl(0.2, 0.2, 0.06, (0, 0.384, 0.004), 'pink', 'fabric', seg=40, rot=(1.0, 0, 0), bevel=0.02)
@toy
def tin(m):
    m.cyl(0.26, 0.26, 0.56, (0, 0.36, 0), 'silver', 'tin', seg=36, bevel=0.025)
    m.cyl(0.265, 0.265, 0.34, (0, 0.35, 0), 'red', 'matte', seg=36, bevel=0.01)
    ball(m, 0.1, 0, 0.36, 0.25, 'yellow', 1, 1, 0.3)
    m.cyl(0.24, 0.24, 0.03, (0, 0.7, -0.12), 'silver', 'tin', seg=32, rot=(-0.9, 0, 0), bevel=0.01)
@toy
def ant(m):
    for x, r in ((-0.3, 0.19), (0.0, 0.13), (0.27, 0.17)):
        ball(m, r, x, 0.33, 0, mix('brick_dark', 'ink', 0.35), 1.15, 1, 1, 'shiny')
    for k in (-1, 0, 1):
        for z in (-1, 1):
            tube(m, [(k * 0.06, 0.3, z * 0.05), (k * 0.17, 0.36, z * 0.2), (k * 0.22, 0.05, z * 0.27)], 0.022, 'ink', seg=8)
    for z in (-1, 1):
        tube(m, curve((0.33, 0.46, z * 0.06), (0.38, 0.66, z * 0.09), (0.5, 0.66, z * 0.12)), 0.016, 'ink', seg=8)
    m_eyes(m, 0.3, 0.38, 0.14, 0.05, 0.065, 0.015)
@toy
def dog(m):
    beast(m, 'oak', 'cream', 'flop', 'wood', snout='cream')
    ball(m, 0.05, 0, 0.69, 0.35, 'ink', mat='shiny'); lying(m, 0.2, 0.03, (0, 0.5, 0.02), 'red')
@toy
def cat(m):
    beast(m, 'orange', 'cream', 'point', 'orange', snout='cream')
    ball(m, 0.03, 0, 0.67, 0.36, 'pink')
    for s in (-1, 1):
        for k in (-1, 1):
            rod(m, (s * 0.12, 0.64 + k * 0.012, 0.31), (s * 0.34, 0.65 + k * 0.05, 0.25), 0.008, 'ink')
    tube(m, curve((0.2, 0.12, -0.1), (0.6, 0.1, -0.1), (0.46, 0.5, -0.1)), 0.05, 'orange')
@toy
def pig(m):
    beast(m, mix('pink', 'white', 0.35), None, 'point', mix('pink', 'white', 0.2))
    m.cyl(0.115, 0.115, 0.09, (0, 0.63, 0.3), 'pink', seg=26, rot=FLAT, bevel=0.03)
    for s in (-1, 1):
        ball(m, 0.024, s * 0.045, 0.63, 0.35, 'brick_dark', 0.8, 1.2, 0.5)
@toy
def rat(m):
    beast(m, 'stone', 'cream', 'round', 'pink', snout='stone')
    ball(m, 0.04, 0, 0.66, 0.36, 'pink'); tube(m, curve((0.2, 0.1, -0.1), (0.7, 0.05, 0), (0.5, 0.36, 0)), 0.026, 'pink')
@toy
def fox(m):
    beast(m, 'orange', 'cream', 'point', 'brick_dark', snout='cream')
    ball(m, 0.045, 0, 0.68, 0.36, 'ink', mat='shiny')
    ball(m, 0.13, 0.36, 0.3, -0.1, 'orange', 0.8, 1.7, 0.8, 'fabric', (0, 0, -0.5)); ball(m, 0.09, 0.45, 0.47, -0.1, 'cream', 0.85, 1.2, 0.85, 'fabric', (0, 0, -0.5))
@toy
def goat(m):
    beast(m, 'cream', None, 'flop', 'sand', snout='sand')
    for s in (-1, 1):
        tube(m, curve((s * 0.1, 0.92, 0), (s * 0.14, 1.12, 0), (s * 0.28, 1.1, -0.04)), 0.045, 'stone')
    slab(m, [(-0.06, 0), (0.06, 0), (0, -0.17)], 0.05, 'white', (0, 0.54, 0.24), 'fabric')
@toy
def sheep(m):
    for k in range(26):
        y = 1 - 2 * (k + 0.5) / 26; a = k * 2.4; q = math.sqrt(1 - y * y)
        ball(m, 0.125, 0.3 * q * math.cos(a) - 0.04, 0.42 + 0.21 * y, 0.22 * q * math.sin(a), 'cream', mat='fabric')
    for x in (-0.2, 0.1):
        for z in (-0.12, 0.12):
            rod(m, (x, 0.24, z), (x, 0.06, z), 0.045, 'ink')
    ball(m, 0.17, 0.28, 0.6, 0.12, 'slate', 1, 1.1, 0.9, 'matte')
    for s in (-1, 1):
        ball(m, 0.07, 0.28 + s * 0.18, 0.64, 0.1, 'slate', 1.3, 0.6, 0.6, 'matte')
    ball(m, 0.12, 0.28, 0.76, 0.1, 'cream', 1.2, 0.8, 1, 'fabric'); m_eyes(m, 0.29, 0.63, 0.265, 0.045, 0.065)
@toy
def cow(m):
    beast(m, 'white', None, 'flop', 'ink', snout='pink')
    ball(m, 0.13, 0.14, 0.4, 0.2, 'ink', 1, 1.2, 0.4); ball(m, 0.1, -0.17, 0.25, 0.2, 'ink', 1, 1, 0.4); ball(m, 0.1, -0.16, 0.86, 0.17, 'ink', 1.1, 1, 0.4)
    for s in (-1, 1):
        tube(m, curve((s * 0.1, 0.93, 0), (s * 0.2, 0.99, 0), (s * 0.19, 1.1, 0)), 0.035, 'sand'); ball(m, 0.02, s * 0.05, 0.64, 0.35, 'brick_dark')
def bird(m, col, tummy, beak, comb=None, beakw=1.0):
    ball(m, 0.28, 0, 0.36, 0, col, 1.05, 1.05, 1); ball(m, 0.19, 0, 0.3, 0.12, tummy, 1, 1.1, 0.8, 'matte')
    ball(m, 0.21, 0, 0.75, 0.03, col)
    ball(m, 0.085, 0, 0.7, 0.24, beak, 1.1 * beakw, 0.55, 1.2)
    for s in (-1, 1):
        ball(m, 0.13, s * 0.29, 0.37, 0, mix(col, 'ink', 0.12), 0.4, 1.2, 0.9, rot=(0, 0, s * 0.3)); ball(m, 0.07, s * 0.11, 0.07, 0.13, beak, 1, 0.5, 1.4)
    m_eyes(m, 0, 0.8, 0.185, 0.052, 0.085)
    if comb:
        for x, y, r in ((-0.07, 0.95, 0.055), (0, 0.98, 0.07), (0.07, 0.95, 0.055)):
            ball(m, r, x, y, 0.03, comb)
@toy
def duck(m): bird(m, 'yellow', 'butter', 'orange', beakw=1.3)
@toy
def chick(m): bird(m, 'butter', 'white', 'orange')
@toy
def hen(m):
    bird(m, 'brick', 'cream', 'yellow', 'red'); ball(m, 0.05, 0, 0.6, 0.23, 'red', 1, 1.3, 0.6)
@toy
def puffin(m):
    bird(m, 'ink', 'white', 'orange', beakw=0.9); ball(m, 0.175, 0, 0.74, 0.1, 'white', 1.05, 0.95, 0.85, 'matte')
    m_eyes(m, 0, 0.8, 0.225, 0.05, 0.085); ball(m, 0.09, 0, 0.7, 0.28, 'orange', 0.9, 0.95, 1.2); ball(m, 0.075, 0, 0.705, 0.33, 'red', 0.8, 0.85, 1.1)
@toy
def owl(m):
    ball(m, 0.33, 0, 0.45, 0, 'wood', 1, 1.2, 0.9); ball(m, 0.22, 0, 0.36, 0.14, 'sand', 1, 1.15, 0.8, 'matte')
    for s in (-1, 1):
        slab(m, [(-0.07, 0), (0.07, 0), (0.0, 0.15)], 0.08, 'wood', (s * 0.2, 0.77, 0.03), rot=(0, 0, -s * 0.3)); ball(m, 0.135, s * 0.13, 0.63, 0.21, 'cream', 1, 1, 0.5, 'matte')
        ball(m, 0.15, s * 0.32, 0.42, 0, 'brick_dark', 0.4, 1.4, 0.9); ball(m, 0.06, s * 0.1, 0.07, 0.17, 'orange', 1, 0.6, 1.3)
    m_eyes(m, 0, 0.64, 0.28, 0.075, 0.13); ball(m, 0.05, 0, 0.55, 0.31, 'orange', 0.8, 1.2, 1)
@toy
def moth(m):
    ball(m, 0.09, 0, 0.5, 0.05, 'wood', 1, 2.6, 1, 'fabric')
    for s in (-1, 1):
        ball(m, 0.25, s * 0.27, 0.63, 0, 'oak', 1.1, 0.85, 0.2, 'matte', (0, 0, s * 0.45)); ball(m, 0.18, s * 0.2, 0.33, 0, 'sand', 1.05, 0.95, 0.2, 'matte', (0, 0, -s * 0.5))
        ball(m, 0.08, s * 0.31, 0.65, 0.04, 'butter', 1, 1, 0.3, 'matte'); tube(m, curve((s * 0.03, 0.74, 0.05), (s * 0.06, 0.93, 0.05), (s * 0.18, 0.94, 0.05)), 0.014, 'wood')
    m_eyes(m, 0, 0.69, 0.12, 0.045, 0.045)
@toy
def bee(m):
    ball(m, 0.28, 0, 0.45, 0, 'yellow', 1.25, 1, 1)
    for x in (-0.17, 0.02):
        m.torus(0.262 if x > -0.1 else 0.225, 0.04, (x, 0.45, 0), 'ink', 'toy', seg=34, rseg=8, rot=(0, math.pi / 2, 0))
    for s in (-1, 1):
        ball(m, 0.16, -0.02 + s * 0.09, 0.8, -0.04, 'glass', 0.75, 1.15, 0.3, 'matte', (0, 0, -s * 0.35))
    m_eyes(m, 0.21, 0.51, 0.2, 0.06, 0.07); rod(m, (0.04, 0.2, 0), (0.04, 0.06, 0), 0.02, 'oak')
@toy
def snail(m):
    m.lathe([(0, -0.13), (0.24, -0.11), (0.29, 0), (0.24, 0.11), (0, 0.13)], (-0.08, 0.42, 0), 'orange', seg=34, rot=FLAT)
    tube(m, [(-0.08 + (0.03 + 0.0085 * k) * math.cos(k * 0.55), 0.42 + (0.03 + 0.0085 * k) * math.sin(k * 0.55), 0.135 - k * 0.001) for k in range(24)], 0.022, 'brick_dark', seg=8)
    ball(m, 0.13, 0.02, 0.12, 0, 'sand', 3.2, 0.65, 1.1, 'matte'); ball(m, 0.13, 0.37, 0.3, 0.02, 'sand', 0.85, 1.5, 0.9, 'matte')
    for s in (-1, 1):
        rod(m, (0.37 + s * 0.05, 0.42, 0.03), (0.38 + s * 0.09, 0.62, 0.05), 0.02, 'sand')
        ball(m, 0.055, 0.38 + s * 0.09, 0.65, 0.06, 'white', mat='shiny'); ball(m, 0.034, 0.385 + s * 0.09, 0.65, 0.1, 'ink', mat='shiny')
    smile(m, 0.38, 0.3, 0.14, 0.05, 0.025, 0.011)
@toy
def frog(m):
    ball(m, 0.33, 0, 0.36, 0, 'green', 1.1, 0.9, 0.95); ball(m, 0.24, 0, 0.29, 0.13, 'butter', 1.1, 0.95, 0.8, 'matte')
    for s in (-1, 1):
        ball(m, 0.11, s * 0.17, 0.66, 0.05, 'green'); ball(m, 0.13, s * 0.36, 0.17, 0.05, 'leaf', 0.9, 1, 1.3); ball(m, 0.07, s * 0.22, 0.07, 0.25, 'leaf', 1.2, 0.5, 1.2)
    m_eyes(m, 0, 0.68, 0.12, 0.075, 0.17); smile(m, 0, 0.44, 0.3, 0.15, 0.05, 0.014, curve=0.05)
@toy
def crab(m):
    ball(m, 0.32, 0, 0.32, 0, 'red', 1.2, 0.72, 0.9)
    for s in (-1, 1):
        tube(m, curve((s * 0.33, 0.35, 0.05), (s * 0.55, 0.38, 0.05), (s * 0.5, 0.6, 0.05)), 0.045, 'red'); ball(m, 0.12, s * 0.5, 0.72, 0.05, 'red', 1, 1.15, 0.7)
        ball(m, 0.055, s * 0.5 - s * 0.05, 0.85, 0.05, 'red', 0.7, 1.4, 0.7, rot=(0, 0, s * 0.5))
        for k in range(3):
            tube(m, [(s * 0.25, 0.22, 0.12 - k * 0.1), (s * (0.42 + k * 0.03), 0.2, 0.14 - k * 0.1), (s * (0.44 + k * 0.03), 0.05, 0.14 - k * 0.1)], 0.026, 'brick_dark', seg=8)
        rod(m, (s * 0.1, 0.5, 0.1), (s * 0.11, 0.62, 0.12), 0.024, 'red')
    m_eyes(m, 0, 0.66, 0.13, 0.065, 0.11); smile(m, 0, 0.32, 0.29, 0.1, 0.04, 0.013, curve=0.02)
@toy
def fish(m):
    ball(m, 0.28, 0.04, 0.45, 0, 'blue', 1.3, 0.9, 0.6)
    slab(m, [(0.05, 0), (-0.2, 0.2), (-0.25, 0.14), (-0.19, 0), (-0.25, -0.14), (-0.2, -0.2)], 0.09, 'orange', (-0.34, 0.45, 0)); slab(m, [(-0.12, 0), (0.12, 0), (-0.02, 0.15), (-0.1, 0.13)], 0.07, 'orange', (0.02, 0.67, 0))
    ball(m, 0.09, 0.0, 0.42, 0.16, 'glass', 1.1, 0.7, 0.4, rot=(0, 0, 0.4)); m_eyes(m, 0.25, 0.51, 0.115, 0.055, 0.0001); smile(m, 0.33, 0.39, 0.09, 0.045, 0.02, 0.011)
    rod(m, (0.03, 0.22, 0), (0.03, 0.06, 0), 0.022, 'oak')

@toy
def pot(m):
    m.lathe([(0, 0.06), (0.2, 0.06), (0.32, 0.14), (0.34, 0.45), (0.36, 0.48), (0.31, 0.48), (0.3, 0.44), (0, 0.4)], (0, 0, 0), 'red', seg=36)
    m.lathe([(0.36, 0.5), (0.3, 0.57), (0.12, 0.62), (0, 0.62)], (0, 0, 0), 'red', seg=36); m.cyl(0.36, 0.36, 0.03, (0, 0.5, 0), 'silver', 'tin', seg=36, bevel=0.01); ball(m, 0.055, 0, 0.67, 0, 'ink')
    for s in (-1, 1):
        rim(m, 0.075, 0.025, (s * 0.38, 0.38, 0), 'ink')
@toy
def mop(m):
    rod(m, (0.12, 0.3, 0), (-0.12, 1.0, 0), 0.032, 'wood')
    for k in range(13):
        a = TAU * k / 13
        tube(m, curve((0.12, 0.34, 0), (0.12 + 0.2 * math.cos(a), 0.34, 0.2 * math.sin(a)), (0.12 + 0.26 * math.cos(a), 0.07, 0.22 * math.sin(a))), 0.045, ('cream', 'glass')[k % 2], 'fabric')
    ball(m, 0.09, 0.12, 0.35, 0, 'blue')
@toy
def cap(m):
    m.lathe([(0.3, 0.26), (0.31, 0.36), (0.26, 0.52), (0.13, 0.61), (0, 0.63)], (-0.06, 0, 0), 'blue', 'fabric', seg=36); ball(m, 0.27, 0.22, 0.27, 0.1, 'red', 1, 0.12, 0.85); ball(m, 0.035, -0.06, 0.64, 0, 'red'); m.cyl(0.13, 0.16, 0.2, (-0.05, 0.15, 0), 'cream', seg=26, bevel=0.03)
@toy
def cot(m):
    for x in (-0.42, 0.42):
        m.box(0.07, 0.62, 0.4, (x, 0.42, 0), 'white', bevel=0.03)
    m.box(0.8, 0.12, 0.36, (0, 0.27, 0), 'glass', 'fabric', bevel=0.05); m.box(0.82, 0.045, 0.05, (0, 0.62, 0.17), 'white', bevel=0.018); m.box(0.82, 0.045, 0.05, (0, 0.17, 0.19), 'white', bevel=0.018)
    for k in range(7):
        rod(m, (-0.3 + k * 0.1, 0.18, 0.18), (-0.3 + k * 0.1, 0.61, 0.18), 0.017, 'white')
    ball(m, 0.09, -0.24, 0.38, 0, 'cream', 1.2, 0.8, 1.2, 'fabric'); m.box(0.4, 0.1, 0.34, (0.16, 0.34, 0), 'butter', 'fabric', bevel=0.045)
@toy
def bed(m):
    m.box(0.08, 0.7, 0.5, (-0.46, 0.42, 0), 'wood', bevel=0.035); m.box(0.08, 0.45, 0.5, (0.46, 0.3, 0), 'wood', bevel=0.035)
    m.box(0.88, 0.1, 0.46, (0, 0.22, 0), 'oak', bevel=0.03); m.box(0.86, 0.14, 0.44, (0, 0.32, 0), 'white', 'fabric', bevel=0.055); m.box(0.55, 0.17, 0.47, (0.15, 0.335, 0), 'blue', 'fabric', bevel=0.06); m.box(0.22, 0.11, 0.34, (-0.28, 0.43, 0), 'cream', 'fabric', bevel=0.05, rot=(0, 0, 0.12))
@toy
def top(m):
    m.lathe([(0, 0.06), (0.05, 0.12), (0.3, 0.36), (0.36, 0.44), (0.3, 0.53), (0.09, 0.62), (0.05, 0.7), (0, 0.7)], (0, 0, 0), 'red', 'shiny', seg=40, rot=(0, 0, -0.15))
    m.torus(0.35, 0.035, (0.065, 0.44, 0), 'yellow', seg=40, rot=(math.pi / 2, 0.15, 0)); rod(m, (0.1, 0.68, 0), (0.13, 0.88, 0), 0.035, 'blue'); ball(m, 0.06, 0.135, 0.9, 0, 'yellow')
@toy
def sock(m):
    tube(m, [(-0.08, 0.85, 0), (-0.08, 0.6, 0), (-0.08, 0.38, 0), (-0.03, 0.25, 0.02), (0.08, 0.2, 0.05), (0.24, 0.19, 0.08)], 0.14, 'blue', 'fabric', seg=20)
    ball(m, 0.145, 0.27, 0.195, 0.085, 'red', mat='fabric'); lying(m, 0.13, 0.045, (-0.08, 0.86, 0), 'red', 'fabric'); lying(m, 0.125, 0.03, (-0.08, 0.66, 0), 'cream', 'fabric')
@toy
def sun(m):
    m.cyl(0.24, 0.24, 0.14, (0, 0.55, 0), 'yellow', 'shiny', seg=36, rot=FLAT, bevel=0.06)
    for k in range(10):
        a = TAU * k / 10
        ball(m, 0.06, 0.37 * math.cos(a), 0.55 + 0.37 * math.sin(a), 0, 'orange', 1.5, 0.8, 0.8, rot=(0, 0, a))
    face(m, 0, 0.59, 0.07, 0.045, 0.085)
@toy
def moon(m):
    pts = [(0.36 * math.cos(a), 0.36 * math.sin(a)) for a in [math.radians(55 + 250 * k / 26) for k in range(27)]] + [(0.13 + 0.3 * math.cos(a), 0.3 * math.sin(a)) for a in [math.radians(282 - 204 * k / 20) for k in range(1, 20)]]
    slab(m, pts[::-1], 0.13, 'butter', (0.05, 0.5, 0), 'shiny', 0.03); m.sphere(0.035, (-0.17, 0.56, 0.07), 'ink', 'shiny', seg=14); smile(m, -0.13, 0.42, 0.075, 0.05, 0.03, 0.012)
@toy
def star(m): m.star(0.42, 0.16, (0, 0.52, 0))
@toy
def cup(m):
    m.lathe([(0, 0.08), (0.18, 0.08), (0.24, 0.2), (0.27, 0.55), (0.24, 0.56), (0.21, 0.5), (0, 0.48)], (-0.05, 0, 0), 'teal', seg=36); rim(m, 0.12, 0.035, (0.25, 0.34, 0), 'teal'); lying(m, 0.25, 0.018, (-0.05, 0.42, 0), 'cream')
@toy
def jug(m):
    m.lathe([(0, 0.06), (0.2, 0.06), (0.28, 0.2), (0.25, 0.42), (0.17, 0.58), (0.2, 0.72), (0.17, 0.72), (0, 0.6)], (0, 0, 0), 'blue', seg=36); tube(m, curve((0.17, 0.64, 0), (0.52, 0.62, 0), (0.25, 0.24, 0)), 0.036, 'blue'); ball(m, 0.08, -0.18, 0.7, 0, 'blue', 1.3, 0.7, 0.9); lying(m, 0.27, 0.02, (0, 0.3, 0), 'cream')
@toy
def net(m):
    rod(m, (0.0, 0.06, 0), (-0.02, 0.6, 0), 0.03, 'wood'); rim(m, 0.21, 0.028, (-0.03, 0.8, 0), 'red')
    for k in range(-2, 3):
        w = math.sqrt(max(0.0, 0.2 ** 2 - (k * 0.07) ** 2))
        tube(m, [(-0.03 + k * 0.07, 0.8 + w, 0), (-0.03 + k * 0.06, 0.8, -0.1), (-0.03 + k * 0.07, 0.8 - w, 0)], 0.009, 'white', 'matte', seg=6); tube(m, [(-0.03 - w, 0.8 + k * 0.07, 0), (-0.03, 0.8 + k * 0.06, -0.1), (-0.03 + w, 0.8 + k * 0.07, 0)], 0.009, 'white', 'matte', seg=6)
@toy
def pen(m):
    rod(m, (-0.2, 0.22, 0), (0.17, 0.78, 0), 0.075, 'blue'); rod(m, (0.12, 0.7, 0), (0.24, 0.89, 0), 0.08, 'navy'); m.cone(0.075, 0.16, (-0.255, 0.135, 0), 'silver', 'tin', seg=20, rot=(0, 0, math.pi - 0.58)); rod(m, (0.17, 0.62, 0.09), (0.27, 0.78, 0.09), 0.02, 'yellow')
@toy
def rock(m):
    ball(m, 0.32, -0.05, 0.26, 0, 'steel', 1.15, 0.8, 0.95, 'matte', (0, 0, 0.15)); ball(m, 0.19, 0.26, 0.18, 0.1, 'stone', 1.1, 0.85, 1, 'matte'); ball(m, 0.13, -0.3, 0.13, 0.2, 'silver', 1.1, 0.8, 1, 'matte')
@toy
def nut(m):
    ball(m, 0.23, 0, 0.34, 0, 'oak', 1, 1.15, 1); m.lathe([(0, 0.2), (0.16, 0.17), (0.26, 0.04), (0.25, -0.02), (0, 0)], (0, 0.48, 0), 'wood', 'fabric', seg=30); rod(m, (0, 0.66, 0), (0.05, 0.78, 0), 0.03, 'wood'); ball(m, 0.03, 0, 0.09, 0, 'wood')
@toy
def hat(m):
    m.cyl(0.4, 0.41, 0.045, (0, 0.13, 0), 'ink', 'fabric', seg=40, bevel=0.018); m.cyl(0.25, 0.23, 0.5, (0, 0.4, 0), 'ink', 'fabric', seg=36, bevel=0.03); m.cyl(0.24, 0.235, 0.09, (0, 0.21, 0), 'red', 'fabric', seg=36, bevel=0.01)
def wheels(m, xs, y, z, r):
    for x in xs:
        m.cyl(r, r, 0.09, (x, y, z), 'ink', 'matte', seg=26, rot=FLAT, bevel=0.025); m.cyl(r * 0.5, r * 0.5, 0.02, (x, y, z + 0.05), 'silver', 'tin', seg=20, rot=FLAT, bevel=0.005)
@toy
def bus(m):
    m.box(0.95, 0.5, 0.42, (0, 0.44, 0), 'red', bevel=0.08); m.box(0.8, 0.17, 0.02, (0, 0.55, 0.21), 'glass', 'matte', bevel=0.01)
    for k in range(3):
        m.box(0.03, 0.18, 0.03, (-0.2 + k * 0.2, 0.55, 0.215), 'red', bevel=0.005)
    m.box(0.9, 0.04, 0.02, (0, 0.38, 0.212), 'cream', bevel=0.006); wheels(m, (-0.28, 0.28), 0.17, 0.18, 0.115)
@toy
def van(m):
    m.box(0.58, 0.5, 0.42, (-0.16, 0.44, 0), 'orange', bevel=0.07); m.box(0.4, 0.34, 0.4, (0.27, 0.35, 0), 'orange', bevel=0.08); m.box(0.18, 0.15, 0.02, (0.27, 0.42, 0.2), 'glass', 'matte', bevel=0.01); ball(m, 0.03, 0.46, 0.3, 0.12, 'butter', mat='shiny'); wheels(m, (-0.27, 0.27), 0.17, 0.18, 0.115)
@toy
def car(m):
    m.box(0.95, 0.22, 0.44, (0, 0.27, 0), 'red', bevel=0.09); slab(m, [(-0.3, 0), (0.32, 0), (0.18, 0.21), (-0.2, 0.21)][::-1], 0.38, 'red', (-0.03, 0.36, 0), bevel=0.05)
    slab(m, [(-0.2, 0), (0.21, 0), (0.12, 0.13), (-0.14, 0.13)][::-1], 0.39, 'glass', (-0.03, 0.39, 0), 'matte', 0.012); ball(m, 0.035, 0.46, 0.29, 0.14, 'butter', mat='shiny'); wheels(m, (-0.27, 0.27), 0.17, 0.19, 0.12)
@toy
def jet(m):
    ball(m, 0.15, 0, 0.52, 0, 'white', 3.1, 1, 1); slab(m, [(-0.12, 0), (0.1, 0), (-0.16, 0.42), (-0.28, 0.42)][::-1], 0.05, 'blue', (0, 0.5, 0.08), rot=(1.35, 0, 0)); slab(m, [(-0.12, 0), (0.06, 0), (-0.1, 0.24), (-0.2, 0.24)][::-1], 0.05, 'red', (-0.32, 0.58, 0)); ball(m, 0.09, 0.26, 0.58, 0.05, 'glass', 1.2, 0.7, 1, 'matte')
    for k in range(4):
        ball(m, 0.025, 0.1 - k * 0.09, 0.56, 0.135, 'blue')
    rod(m, (0, 0.38, 0), (0, 0.06, 0), 0.022, 'oak')
@toy
def boat(m):
    slab(m, [(-0.45, 0.22), (0.45, 0.22), (0.3, 0), (-0.28, 0)], 0.32, 'red', (0, 0.1, 0), bevel=0.05); m.box(0.92, 0.05, 0.35, (0, 0.31, 0), 'cream', bevel=0.02); rod(m, (-0.02, 0.3, 0), (-0.02, 1.0, 0), 0.025, 'wood'); slab(m, [(0.02, 0), (0.36, 0), (0.02, 0.55)][::-1], 0.03, 'white', (0, 0.4, 0), 'fabric', 0.012); slab(m, [(-0.06, 0), (-0.3, 0), (-0.06, 0.42)], 0.03, 'yellow', (0, 0.4, 0), 'fabric', 0.012)
@toy
def ship(m):
    slab(m, [(-0.5, 0.25), (0.52, 0.25), (0.36, 0), (-0.38, 0)], 0.34, 'blue', (0, 0.08, 0), bevel=0.05); m.box(0.95, 0.05, 0.36, (0, 0.33, 0), 'white', bevel=0.02); m.box(0.56, 0.18, 0.26, (-0.05, 0.44, 0), 'white', bevel=0.04)
    for x in (-0.18, 0.02):
        m.cyl(0.075, 0.075, 0.26, (x, 0.65, 0), 'red', seg=24, bevel=0.02); m.cyl(0.077, 0.077, 0.06, (x, 0.75, 0), 'ink', seg=24, bevel=0.01)
    for k in range(4):
        ball(m, 0.032, -0.25 + k * 0.14, 0.44, 0.13, 'glass')
@toy
def bag(m):
    m.box(0.62, 0.46, 0.26, (0, 0.33, 0), 'green', 'fabric', bevel=0.09); m.box(0.64, 0.2, 0.28, (0, 0.47, 0.01), 'leaf', 'fabric', bevel=0.07); m.box(0.1, 0.12, 0.04, (0, 0.38, 0.16), 'yellow', bevel=0.015); tube(m, curve((-0.2, 0.55, 0), (0, 0.98, 0), (0.2, 0.55, 0)), 0.035, 'wood')
@toy
def fan(m):
    for k in range(9):
        a = math.radians(-64 + 16 * k)
        slab(m, [(-0.02, 0), (0.02, 0), (0.075, 0.58), (-0.075, 0.58)][::-1], 0.03, ('pink', mix('pink', 'white', 0.4))[k % 2], (0, 0.13, 0.004 * k), 'card', 0.008, rot=(0, 0, -a))
    ball(m, 0.05, 0, 0.13, 0.05, 'yellow')
@toy
def leg(m):
    m.lathe([(0.17, 0.62), (0.19, 0.64), (0.17, 0.96), (0.0, 0.98)], (-0.1, 0, 0), 'blue', 'fabric', seg=30); rod(m, (-0.1, 0.66, 0), (-0.08, 0.5, 0.02), 0.11, 'peach', 'matte'); ball(m, 0.115, -0.08, 0.52, 0.03, 'peach', mat='matte'); rod(m, (-0.08, 0.5, 0.02), (-0.1, 0.26, 0), 0.092, 'peach', 'matte')
    m.cyl(0.1, 0.1, 0.16, (-0.1, 0.29, 0), 'white', 'fabric', seg=26, bevel=0.03); tube(m, [(-0.12, 0.17, 0), (0.05, 0.16, 0.04), (0.18, 0.14, 0.07)], 0.095, 'red', seg=20); m.box(0.46, 0.05, 0.22, (0.03, 0.085, 0.03), 'white', bevel=0.02)
@toy
def foot(m):
    m.lathe([(0.19, 0.42), (0.2, 0.46), (0.18, 0.86), (0.0, 0.88)], (-0.2, 0, -0.04), 'blue', 'fabric', seg=30); lying(m, 0.185, 0.04, (-0.2, 0.44, -0.04), 'navy', 'fabric')
    rod(m, (-0.2, 0.46, -0.04), (-0.2, 0.2, -0.02), 0.115, 'peach', 'matte'); ball(m, 0.13, -0.24, 0.16, -0.01, 'peach', mat='matte')
    tube(m, [(-0.2, 0.22, 0), (-0.04, 0.19, 0.05), (0.13, 0.145, 0.1), (0.22, 0.135, 0.12)], 0.1, 'peach', 'matte', seg=20)
    for k in range(5):
        ball(m, 0.068 - k * 0.006, 0.33 - k * 0.042, 0.12, 0.03 + k * 0.066, 'peach', 1.15, 0.95, 1, 'matte')
@toy
def feet(m):
    for s in (-1, 1):
        ball(m, 0.17, s * 0.22, 0.45, 0, 'peach', 0.85, 1.5, 0.6, 'matte')
        for k in range(5):
            ball(m, 0.068 - k * 0.007, s * (0.115 + k * 0.058), 0.76 - k * k * 0.009, 0.01, 'peach', mat='matte')
        ball(m, 0.09, s * 0.22, 0.4, 0.075, 'pink', 0.9, 1.3, 0.3, 'matte')
@toy
def log(m):
    a, u = (-0.27, 0.27, -0.22), (0.77, 0.0, 0.64)
    at = lambda d: tuple(a[i] + u[i] * d for i in range(3))
    way = (math.pi / 2, 0, -math.atan2(u[0], u[2]))
    for r, d0, d, c in ((0.21, -0.02, 0.7, 'wood'), (0.18, 0.5, 0.715, 'oak'), (0.125, 0.5, 0.725, 'sand'), (0.055, 0.5, 0.735, 'oak')):
        m.cyl(r, r, d - d0, at((d + d0) / 2), c, 'matte', seg=34, rot=way, bevel=0.012 if c != 'wood' else 0.03)
    tube(m, curve((-0.05, 0.42, -0.05), (-0.08, 0.6, -0.05), (0.0, 0.66, -0.05)), 0.035, 'wood', 'matte'); ball(m, 0.09, 0.07, 0.68, -0.05, 'green', 1.3, 0.5, 0.7, 'matte', (0, 0, 0.3))
@toy
def bun(m):
    ball(m, 0.36, 0, 0.23, 0, 'oak', 1.05, 0.55, 1); ball(m, 0.355, 0, 0.32, 0, mix('oak', 'wood', 0.35), 1.02, 0.62, 0.98)
    for k in range(3):
        rod(m, (-0.17 + k * 0.15, 0.5, 0.12), (-0.09 + k * 0.15, 0.52, 0.0), 0.022, 'cream', 'matte')
@toy
def bell(m):
    m.lathe([(0.0, 0.2), (0.32, 0.2), (0.35, 0.24), (0.28, 0.33), (0.23, 0.55), (0.14, 0.68), (0, 0.72)], (0, 0, 0), 'yellow', 'shiny', seg=40); ball(m, 0.075, 0, 0.18, 0, 'orange'); rim(m, 0.075, 0.028, (0, 0.78, 0), 'orange')
@toy
def doll(m):
    m.lathe([(0, 0.05), (0.3, 0.05), (0.27, 0.14), (0.12, 0.45), (0, 0.48)], (0, 0, 0), 'pink', 'fabric', seg=32); ball(m, 0.21, 0, 0.66, 0, 'peach', mat='matte'); ball(m, 0.215, 0, 0.7, -0.04, 'oak', 1.04, 0.95, 1, 'fabric')
    for s in (-1, 1):
        ball(m, 0.085, s * 0.24, 0.66, -0.02, 'oak', 0.9, 1.4, 0.9, 'fabric'); rod(m, (s * 0.12, 0.42, 0), (s * 0.26, 0.3, 0.06), 0.04, 'peach', 'matte'); ball(m, 0.04, s * 0.2, 0.79, 0.04, 'teal'); ball(m, 0.03, s * 0.12, 0.61, 0.175, 'pink', mat='matte')
    m_eyes(m, 0, 0.67, 0.18, 0.04, 0.075); smile(m, 0, 0.585, 0.2, 0.04, 0.02, 0.01)
@toy
def jam(m):
    m.lathe([(0, 0.06), (0.23, 0.06), (0.26, 0.12), (0.26, 0.44), (0.21, 0.52), (0, 0.52)], (0, 0, 0), 'red', 'jelly', seg=36); m.cyl(0.25, 0.25, 0.11, (0, 0.58, 0), 'butter', 'fabric', seg=36, bevel=0.03); m.box(0.3, 0.2, 0.05, (0, 0.28, 0.24), 'cream', 'card', bevel=0.02); ball(m, 0.055, 0, 0.27, 0.27, 'red', 1, 1.15, 0.4); ball(m, 0.03, 0, 0.34, 0.27, 'green', 1.4, 0.6, 0.5)
@toy
def jar(m):
    m.lathe([(0, 0.06), (0.24, 0.06), (0.28, 0.13), (0.28, 0.48), (0.21, 0.6), (0, 0.6)], (0, 0, 0), 'glass', 'shiny', seg=36); m.cyl(0.23, 0.23, 0.1, (0, 0.66, 0), 'yellow', seg=34, bevel=0.025)
    for k, c in enumerate(('red', 'blue', 'green', 'yellow', 'pink')):
        ball(m, 0.075, -0.14 + (k % 3) * 0.14, 0.18 + (k // 3) * 0.14, 0.235, c, 1, 1, 0.5, 'shiny')
@toy
def web(m):
    n = 8
    for k in range(n):
        a = TAU * k / n
        rod(m, (0, 0.5, 0), (0.42 * math.cos(a), 0.5 + 0.42 * math.sin(a), 0), 0.013, 'silver')
        for r in (0.15, 0.27, 0.39):
            b = TAU * (k + 1) / n
            mid = 0.86
            tube(m, [(r * math.cos(a), 0.5 + r * math.sin(a), 0), (r * mid * math.cos((a + b) / 2), 0.5 + r * mid * math.sin((a + b) / 2), 0), (r * math.cos(b), 0.5 + r * math.sin(b), 0)], 0.012, 'silver', seg=6)
    ball(m, 0.085, 0.14, 0.6, 0.06, 'ink'); m_eyes(m, 0.14, 0.62, 0.125, 0.034, 0.036)
@toy
def box(m):
    m.box(0.58, 0.44, 0.44, (0, 0.28, 0), 'oak', 'card', bevel=0.025); m.box(0.1, 0.445, 0.445, (0, 0.281, 0), 'sand', 'card', bevel=0.02)
    for s in (-1, 1):
        m.box(0.3, 0.025, 0.42, (s * 0.38, 0.58, 0), 'oak', 'card', bevel=0.008, rot=(0, 0, s * 0.55))
@toy
def wig(m):
    for k in range(30):
        y = 1 - 1.35 * (k + 0.5) / 30; a = k * 2.4; q = math.sqrt(max(0, 1 - y * y)); z = q * math.sin(a)
        if z > 0.55 and y < 0.45: continue
        ball(m, 0.13, 0.27 * q * math.cos(a), 0.55 + 0.27 * y, 0.22 * z, 'orange', mat='fabric')
    ball(m, 0.2, 0, 0.5, 0.02, 'cream', mat='matte'); m.cyl(0.1, 0.14, 0.24, (0, 0.17, 0), 'cream', 'matte', seg=24, bevel=0.03)
@toy
def six(m):
    tube(m, [(0.16, 0.9, 0), (0.0, 0.86, 0), (-0.14, 0.7, 0), (-0.2, 0.5, 0)] + [(0.2 * math.cos(a), 0.33 + 0.2 * math.sin(a), 0) for a in [math.pi - 0.5 + TAU * k / 20 for k in range(1, 22)]], 0.075, 'red', seg=16)
@toy
def zip(m):
    for s in (-1, 1):
        m.box(0.22, 0.72, 0.06, (s * 0.17, 0.47, 0), 'blue', 'fabric', bevel=0.022, rot=(0, 0, -s * 0.06))
        for k in range(8):
            m.box(0.075, 0.04, 0.07, (s * (0.022 + (0.0 if k < 4 else 0.018 * (k - 3))), 0.17 + k * 0.08 + (0.04 if s > 0 else 0), 0.02), 'silver', 'tin', bevel=0.01)
    m.box(0.13, 0.15, 0.08, (0.0, 0.5, 0.05), 'yellow', bevel=0.03); rim(m, 0.055, 0.02, (0, 0.38, 0.1), 'yellow')
@toy
def fizz(m):
    m.cyl(0.21, 0.21, 0.56, (0, 0.34, 0), 'red', 'shiny', seg=34, bevel=0.035); m.cyl(0.19, 0.19, 0.03, (0, 0.635, 0), 'silver', 'tin', seg=30, bevel=0.01); m.cyl(0.213, 0.213, 0.14, (0, 0.34, 0), 'white', seg=34, bevel=0.01)
    for x, y, r in ((-0.1, 0.74, 0.055), (0.08, 0.8, 0.075), (-0.04, 0.93, 0.05), (0.17, 0.98, 0.04)):
        ball(m, r, x, y, 0, 'glass', mat='jelly')
@toy
def igloo(m):
    m.lathe([(0.42, 0.05), (0.4, 0.2), (0.32, 0.37), (0.18, 0.49), (0, 0.53)], (0, 0, -0.05), 'white', 'matte', seg=40)
    for y, r in ((0.2, 0.4), (0.355, 0.325)):
        lying(m, r, 0.012, (0, y, -0.05), 'glass')
    m.cyl(0.19, 0.19, 0.34, (0, 0.14, 0.27), 'white', 'matte', seg=30, rot=FLAT, bevel=0.03); m.cyl(0.13, 0.13, 0.02, (0, 0.13, 0.445), 'blue', 'matte', seg=28, rot=FLAT, bevel=0)
@toy
def orange(m):
    ball(m, 0.32, 0, 0.36, 0, 'orange', 1, 0.95, 1); ball(m, 0.04, 0, 0.665, 0, 'leaf'); ball(m, 0.12, 0.12, 0.72, 0, 'green', 1.2, 0.35, 0.7, rot=(0, 0, 0.35))
@toy
def egg(m):
    m.lathe([(0, 0.05), (0.18, 0.05), (0.13, 0.15), (0.2, 0.28), (0.24, 0.34), (0.2, 0.34), (0, 0.3)], (0, 0, 0), 'blue', seg=34); ball(m, 0.21, 0, 0.5, 0, 'ivory', 1, 1.3, 1, 'matte')
@toy
def umbrella(m):
    for k in range(8):
        a0, a1 = TAU * k / 8, TAU * (k + 1) / 8
        c = ('red', 'yellow')[k % 2]
        ring = lambda r, y, a: (r * math.cos(a), y, r * math.sin(a))
        vs = [(0, 0.95, 0)] + [ring(r, y, a) for r, y in ((0.2, 0.9), (0.36, 0.78), (0.46, 0.6)) for a in (a0, (a0 + a1) / 2, a1)]
        m.solid(vs, [(0, 2, 1), (0, 3, 2)] + [(1 + 3 * j + i, 2 + 3 * j + i, 5 + 3 * j + i, 4 + 3 * j + i) for j in range(2) for i in range(2)], col=c, mat='fabric')
    ball(m, 0.035, 0, 0.97, 0, 'wood'); rod(m, (0, 0.93, 0), (0, 0.2, 0), 0.024, 'wood'); tube(m, curve((0, 0.22, 0), (0.0, 0.03, 0), (0.15, 0.16, 0)), 0.03, 'wood')
@toy
def dress(m):
    m.lathe([(0.0, 0.1), (0.36, 0.1), (0.3, 0.24), (0.14, 0.52), (0.17, 0.76), (0.1, 0.78), (0, 0.7)], (0, 0, 0), 'pink', 'fabric', seg=36, scale=(1, 1, 0.6)); lying(m, 0.14, 0.035, (0, 0.52, 0), 'yellow', 'fabric')
    for s in (-1, 1):
        ball(m, 0.1, s * 0.2, 0.72, 0, 'pink', 1.1, 0.8, 0.8, 'fabric', (0, 0, -s * 0.5))
    for k in range(5):
        ball(m, 0.03, -0.2 + k * 0.1, 0.2 + (k % 2) * 0.07, 0.19, 'white', mat='matte')
@toy
def yoyo(m):
    for z in (-0.07, 0.07):
        m.cyl(0.29, 0.29, 0.09, (0, 0.38, z), 'red', 'shiny', seg=40, rot=FLAT, bevel=0.035)
    m.cyl(0.15, 0.15, 0.02, (0, 0.38, 0.12), 'yellow', seg=30, rot=FLAT, bevel=0.008); tube(m, curve((0.05, 0.66, 0), (0.1, 0.9, 0), (0.02, 1.02, 0)), 0.014, 'white', 'matte'); rim(m, 0.05, 0.014, (0.02, 1.06, 0), 'white')
@toy
def quilt(m):
    for i in range(4):
        for j in range(4):
            m.box(0.215, 0.215, 0.07, (-0.32 + i * 0.213, 0.2 + j * 0.205, -j * 0.03), ('pink', 'butter', 'teal', 'lilac')[(i + j * 3) % 4], 'fabric', bevel=0.032, rot=(-0.14, 0, 0))
@toy
def shell(m):
    for k in range(7):
        a = math.radians(-54 + 18 * k)
        tube(m, [(0.05 * math.sin(a), 0.16, 0), (0.46 * math.sin(a), 0.16 + 0.5 * math.cos(a), 0.05)], 0.075, ('pink', 'peach')[k % 2])
    ball(m, 0.1, 0, 0.14, 0.04, 'pink', 1.6, 0.7, 0.8)
@toy
def ring(m):
    rim(m, 0.24, 0.045, (0, 0.33, 0), 'yellow', 'shiny'); m.lathe([(0, -0.14), (0.13, 0.02), (0.09, 0.09), (0, 0.09)], (0, 0.72, 0), 'blue', 'jelly', seg=8)
@toy
def sink(m):
    m.box(0.82, 0.24, 0.42, (0, 0.4, 0), 'white', bevel=0.07); m.box(0.6, 0.05, 0.27, (0, 0.51, 0.02), 'glass', 'matte', bevel=0.02); m.cyl(0.09, 0.13, 0.28, (0, 0.17, 0), 'white', seg=26, bevel=0.02); tube(m, curve((0, 0.52, -0.15), (0, 0.9, -0.15), (0, 0.72, 0.06)), 0.035, 'silver', 'tin')
    for s in (-1, 1):
        ball(m, 0.05, s * 0.16, 0.57, -0.14, ('blue', 'red')[s > 0])
@toy
def wing(m):
    for row, (n, cols, z) in enumerate(((6, ('white', 'glass'), 0.0), (5, ('sky', 'blue'), 0.05))):
        for k in range(n):
            a = math.radians(4 + 15 * k); L = (0.86 - 0.075 * k) * (1 if row == 0 else 0.6)
            ball(m, 0.5, -0.36 + L * 0.5 * math.cos(a), 0.3 + L * 0.5 * math.sin(a), z + k * 0.012, cols[k % 2], L, 0.15, 0.1, 'matte', (0, 0, a))
    ball(m, 0.13, -0.34, 0.33, 0.07, 'blue', 1.1, 1.1, 0.8, 'matte'); rod(m, (-0.2, 0.36, 0), (-0.2, 0.06, 0), 0.022, 'oak')
@toy
def rain(m):
    for x, y, r in ((-0.22, 0.7, 0.16), (0.0, 0.79, 0.21), (0.22, 0.71, 0.17), (0.02, 0.66, 0.17)):
        ball(m, r, x, y, 0, 'silver', mat='matte')
    for x, y in ((-0.24, 0.42), (-0.05, 0.33), (0.13, 0.44), (0.28, 0.3), (-0.17, 0.2)):
        ball(m, 0.045, x, y, 0.02, 'blue', 0.8, 1.5, 0.8, 'jelly')
@toy
def nail(m):
    rod(m, (0, 0.14, 0), (0, 0.78, 0), 0.05, 'steel', 'tin'); m.cyl(0.17, 0.17, 0.06, (0, 0.84, 0), 'silver', 'tin', seg=30, bevel=0.02); m.cone(0.05, 0.12, (0, 0.1, 0), 'steel', 'tin', seg=16, rot=(math.pi, 0, 0))
@toy
def light(m):
    ball(m, 0.27, 0, 0.62, 0, 'yellow', 1, 1.05, 1, 'glow'); m.cyl(0.17, 0.12, 0.14, (0, 0.36, 0), 'yellow', 'glow', seg=30)
    for k in range(3):
        m.cyl(0.125 - k * 0.008, 0.125 - k * 0.008, 0.06, (0, 0.27 - k * 0.062, 0), 'silver', 'tin', seg=26, bevel=0.022)
@toy
def coat(m):
    m.box(0.5, 0.66, 0.2, (0, 0.44, 0), 'red', 'fabric', bevel=0.08)
    for s in (-1, 1):
        rod(m, (s * 0.24, 0.68, 0), (s * 0.38, 0.32, 0.02), 0.085, 'red', 'fabric'); m.box(0.14, 0.11, 0.04, (s * 0.13, 0.28, 0.1), 'brick_dark', 'fabric', bevel=0.02); slab(m, [(0, 0), (s * 0.17, 0.02), (s * 0.12, 0.13), (0.02 * s, 0.1)][:: (1 if s < 0 else -1)], 0.05, 'brick_dark', (0, 0.68, 0.09), 'fabric', 0.015)
    for k in range(3):
        ball(m, 0.032, 0, 0.6 - k * 0.14, 0.105, 'yellow')
@toy
def soap(m):
    m.box(0.62, 0.24, 0.4, (0, 0.21, 0), 'lilac', 'jelly', bevel=0.1)
    for x, y, z, r in ((-0.2, 0.42, 0.05, 0.1), (0.02, 0.48, 0.0, 0.14), (0.22, 0.41, 0.06, 0.09), (0.12, 0.66, 0, 0.065), (-0.13, 0.65, 0, 0.05)):
        ball(m, r, x, y, z, 'glass', mat='jelly')
@toy
def book(m):
    for s in (-1, 1):
        m.box(0.44, 0.05, 0.6, (s * 0.22, 0.36, 0), 'blue', bevel=0.018, rot=(0.7, 0, s * 0.14)); m.box(0.4, 0.07, 0.54, (s * 0.21, 0.39, 0.012), 'cream', 'card', bevel=0.03, rot=(0.7, 0, s * 0.14))
        for k in range(3):
            m.box(0.27, 0.015, 0.03, (s * 0.22, 0.525 - k * 0.09, -0.05 + k * 0.105), 'silver', 'matte', bevel=0.004, rot=(0.7, 0, s * 0.14))
@toy
def farm(m):
    m.box(0.62, 0.38, 0.4, (0, 0.24, 0), 'red', bevel=0.02); slab(m, [(-0.38, 0), (0.38, 0), (0.24, 0.18), (0, 0.29), (-0.24, 0.18)][::-1], 0.46, 'brick_dark', (0, 0.42, 0), bevel=0.03); m.box(0.24, 0.25, 0.03, (0, 0.18, 0.2), 'white', bevel=0.01)
    rod(m, (-0.09, 0.09, 0.22), (0.09, 0.28, 0.22), 0.016, 'red'); rod(m, (0.09, 0.09, 0.22), (-0.09, 0.28, 0.22), 0.016, 'red'); m.cyl(0.1, 0.1, 0.55, (0.42, 0.32, -0.05), 'silver', 'tin', seg=26, bevel=0.015); ball(m, 0.1, 0.42, 0.6, -0.05, 'steel')
@toy
def fork(m):
    rod(m, (0, 0.1, 0), (0, 0.52, 0), 0.04, 'silver', 'tin'); slab(m, [(-0.13, 0.12), (0.13, 0.12), (0.1, 0.02), (0.03, -0.05), (-0.03, -0.05), (-0.1, 0.02)], 0.055, 'silver', (0, 0.56, 0), 'tin', 0.02)
    for k in range(4):
        rod(m, (-0.108 + k * 0.072, 0.66, 0), (-0.108 + k * 0.072, 0.92, 0), 0.023, 'silver', 'tin')
@toy
def spoon(m):
    rod(m, (0, 0.1, 0), (0, 0.62, 0), 0.036, 'silver', 'tin'); ball(m, 0.18, 0, 0.8, 0, 'silver', 0.85, 1.15, 0.35, 'tin'); ball(m, 0.13, 0, 0.8, 0.05, 'steel', 0.85, 1.15, 0.2, 'tin')
@toy
def horn(m):
    m.lathe([(0.03, 0), (0.045, 0.3), (0.08, 0.5), (0.2, 0.68), (0.24, 0.7), (0.2, 0.71), (0.06, 0.52), (0, 0.4)], (-0.28, 0.4, 0), 'yellow', 'metal', seg=36, rot=(0.0, 0, -1.25)); rim(m, 0.13, 0.03, (-0.02, 0.36, 0.0), 'yellow', 'metal'); ball(m, 0.1, -0.33, 0.39, 0, 'red', 1.3, 1, 1); rod(m, (0, 0.24, 0), (0, 0.06, 0), 0.022, 'oak')
@toy
def church(m):
    m.box(0.52, 0.34, 0.36, (0.1, 0.22, 0), 'stone', bevel=0.02); m.prism([(-0.23, 0), (0.23, 0), (0, 0.22)][::-1], 0.58, (0.1, 0.38, 0), 'brick', rot=(0, math.pi / 2, 0), bevel=0.02)
    m.box(0.26, 0.62, 0.28, (-0.25, 0.36, 0.02), 'stone', bevel=0.02); m.cone(0.2, 0.32, (-0.25, 0.83, 0.02), 'brick', seg=4, rot=(0, math.pi / 4, 0), smooth=False); m.box(0.11, 0.17, 0.02, (-0.25, 0.15, 0.165), 'wood', bevel=0.01); m.cyl(0.055, 0.055, 0.02, (-0.25, 0.48, 0.165), 'yellow', seg=22, rot=FLAT)
    for k in range(2):
        m.box(0.07, 0.15, 0.02, (0.06 + k * 0.17, 0.24, 0.185), 'glass', bevel=0.01)
@toy
def coin(m):
    m.cyl(0.33, 0.33, 0.09, (0, 0.42, 0), 'yellow', 'shiny', seg=44, rot=FLAT, bevel=0.03); rim(m, 0.26, 0.022, (0, 0.42, 0.045), 'orange', 'shiny'); m.star(0.15, 0.04, (0, 0.42, 0.05), face='orange', edge='orange')
@toy
def ear(m):
    ball(m, 0.27, 0, 0.55, 0, 'peach', 0.85, 1.25, 0.4, 'matte'); ball(m, 0.12, -0.02, 0.27, 0.02, 'peach', 1, 1, 0.6, 'matte'); tube(m, [(-0.09, 0.36, 0.1), (-0.03, 0.42, 0.11), (0.09, 0.5, 0.11), (0.13, 0.65, 0.1), (0.05, 0.78, 0.1), (-0.08, 0.76, 0.1), (-0.13, 0.65, 0.1)], 0.032, mix('peach', 'brick', 0.35), 'matte'); ball(m, 0.06, -0.03, 0.55, 0.1, 'brick', 1, 1.3, 0.3, 'matte')
@toy
def hair(m):
    ball(m, 0.22, 0, 0.5, 0.04, 'peach', mat='matte'); ball(m, 0.25, 0, 0.58, -0.04, 'wood', 1.05, 0.95, 1, 'fabric')
    for s in (-1, 1):
        for k in range(4):
            ball(m, 0.085 - k * 0.006, s * (0.25 + 0.02 * k), 0.48 - k * 0.11, 0, 'wood', mat='fabric')
        ball(m, 0.05, s * 0.255, 0.55, 0.05, 'pink')
    m_eyes(m, 0, 0.5, 0.235, 0.04, 0.08); smile(m, 0, 0.415, 0.245, 0.045, 0.02, 0.01)
@toy
def chair(m):
    m.box(0.46, 0.07, 0.42, (0, 0.42, 0), 'yellow', bevel=0.028)
    for x in (-0.18, 0.18):
        rod(m, (x, 0.4, 0.15), (x, 0.06, 0.17), 0.033, 'wood'); rod(m, (x, 0.95, -0.2), (x, 0.06, -0.17), 0.033, 'wood')
    for y in (0.62, 0.8):
        m.box(0.42, 0.1, 0.05, (0, y, -0.19), 'yellow', bevel=0.02)
@toy
def drum(m):
    m.cyl(0.33, 0.33, 0.36, (0, 0.27, 0), 'red', seg=40, bevel=0.015); m.cyl(0.34, 0.34, 0.05, (0, 0.45, 0), 'yellow', seg=40, bevel=0.018); m.cyl(0.34, 0.34, 0.05, (0, 0.09, 0), 'yellow', seg=40, bevel=0.018); m.cyl(0.31, 0.31, 0.02, (0, 0.475, 0), 'cream', 'matte', seg=40, bevel=0.005)
    for k in range(7):
        a, b = -0.2 + k * 0.45, 0.02 + k * 0.45
        rod(m, (0.335 * math.cos(a), 0.12, 0.335 * math.sin(a)), (0.335 * math.cos(b), 0.43, 0.335 * math.sin(b)), 0.014, 'white')
    for s in (-1, 1):
        rod(m, (s * 0.28, 0.74, -0.02), (-s * 0.06, 0.53, 0.06), 0.023, 'oak'); ball(m, 0.05, -s * 0.07, 0.52, 0.065, 'wood')
@toy
def flag(m):
    rod(m, (-0.25, 0.06, 0), (-0.25, 1.0, 0), 0.03, 'wood'); ball(m, 0.05, -0.25, 1.03, 0, 'yellow')
    for k in range(4):
        m.box(0.15, 0.4, 0.04, (-0.16 + k * 0.14, 0.76 + 0.015 * math.sin(k * 1.7), 0.025 * math.sin(k * 1.7)), ('blue', 'white')[k % 2], 'fabric', bevel=0.015, rot=(0, 0.35 * math.cos(k * 1.7), 0))
@toy
def tent(m):
    m.prism([(-0.42, 0), (0.42, 0), (0, 0.6)][::-1], 0.6, (0, 0.06, -0.02), 'orange', 'fabric', bevel=0.02); m.prism([(-0.17, 0), (0.17, 0), (0, 0.4)][::-1], 0.02, (0, 0.06, 0.285), 'ink', 'matte', bevel=0.0)
    for s in (-1, 1):
        m.prism([(0, 0.42), (s * 0.18, 0), (s * 0.27, 0.02)][:: (-1 if s < 0 else 1)], 0.03, (0, 0.05, 0.3), 'butter', 'fabric', bevel=0.008)
    rod(m, (0, 0.6, 0.27), (0, 0.76, 0.27), 0.018, 'wood'); ball(m, 0.03, 0, 0.77, 0.27, 'red')
@toy
def nest(m):
    for k in range(4):
        lying(m, 0.26 + k * 0.035, 0.06, (0, 0.12 + k * 0.075, 0), ('wood', 'oak')[k % 2], 'fabric')
    for x, z in ((-0.13, 0.03), (0.12, 0.06), (0, -0.12)):
        ball(m, 0.12, x, 0.4, z, 'glass', 0.9, 1.2, 0.9, 'matte')
@toy
def hand(m):
    m.box(0.36, 0.36, 0.13, (0, 0.42, 0), 'peach', 'matte', bevel=0.06); m.cyl(0.13, 0.15, 0.2, (0, 0.16, 0), 'blue', 'fabric', seg=26, bevel=0.03)
    for k in range(4):
        rod(m, (-0.13 + k * 0.088, 0.56, 0), (-0.16 + k * 0.107, (0.8, 0.88, 0.86, 0.76)[k], 0), 0.048, 'peach', 'matte')
    rod(m, (0.15, 0.36, 0), (0.33, 0.53, 0.03), 0.052, 'peach', 'matte')
@toy
def lamp(m):
    m.cyl(0.17, 0.19, 0.06, (0, 0.09, 0), 'teal', seg=32, bevel=0.02); rod(m, (0, 0.1, 0), (0, 0.55, 0), 0.036, 'teal'); m.lathe([(0.32, 0.5), (0.33, 0.51), (0.18, 0.86), (0.0, 0.87)], (0, 0, 0), 'butter', 'glow', seg=36); ball(m, 0.09, 0, 0.5, 0.02, 'yellow', mat='glow')
@toy
def tree(m):
    m.cyl(0.08, 0.11, 0.42, (0, 0.26, 0), 'wood', seg=22, bevel=0.02)
    for x, y, z, r in ((0, 0.8, 0, 0.27), (-0.21, 0.6, 0.02, 0.2), (0.21, 0.61, 0.02, 0.2), (0, 0.6, 0.14, 0.2)):
        ball(m, r, x, y, z, 'green', mat='matte')
    for x, y, z in ((-0.12, 0.8, 0.24), (0.14, 0.72, 0.25), (0.02, 0.94, 0.22)):
        ball(m, 0.045, x, y, z, 'red')
@toy
def milk(m):
    m.box(0.4, 0.5, 0.32, (0, 0.31, 0), 'white', 'card', bevel=0.03); m.prism([(-0.16, 0), (0.16, 0), (0.02, 0.17), (-0.02, 0.17)][::-1], 0.39, (0, 0.55, 0), 'blue', rot=(0, math.pi / 2, 0), bevel=0.015); m.box(0.4, 0.07, 0.04, (0, 0.74, 0), 'blue', bevel=0.012); m.box(0.41, 0.12, 0.33, (0, 0.15, 0), 'blue', bevel=0.02); ball(m, 0.07, 0, 0.38, 0.16, 'blue', 0.85, 1.25, 0.3)

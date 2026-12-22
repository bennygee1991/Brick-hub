"""P01-P03 and I01-I05 What grows in the Hollow, and what gets carried about. Each growing stage is its own file, so
the game can swap one for the next."""
import math
from _hollow import H, SIDE, blob, mushroom, tb


def patch(m, col):
    """A tilled patch with three furrows."""
    m.lathe([(0.44, 0), (0.4, 0.05), (0, 0.055)], (0, 0, 0), col, 'fabric', seg=m.d(12, 8), scale=(1, 1, 0.72), ends=(False, True))
    for z in (-0.17, 0.0, 0.17):
        m.sphere(0.35, (0, 0.045, z), col, 'fabric', seg=m.d(8, 6), scale=(0.9 if z else 1.05, 0.12, 0.15))


def leaf(m, at, L, a, up, col='leaf'):
    """One plump leaf pointing round to a and leaning up."""
    x, y, z = at
    m.sphere(L / 2, (x + math.sin(a) * L * 0.42, y + math.sin(up) * L * 0.45, z + math.cos(a) * L * 0.42), col, 'toy', seg=m.d(7, 5), scale=(0.55, 0.2, 1), rot=(-up, a, 0))


def bush(m, ripe):
    for x, y, z, r in ((0, 0.3, -0.02, 0.24), (-0.19, 0.21, 0.02, 0.18), (0.19, 0.22, 0.02, 0.18)):
        m.sphere(r, (x, y, z), 'leaf' if x else 'green', 'toy', seg=m.d(9, 7), scale=(1, 0.92, 0.9))
    if ripe:
        spots = [(-0.26, 0.24, 0.16, 'red'), (-0.12, 0.14, 0.19, 'red'), (0.02, 0.3, 0.215, 'red'), (0.13, 0.19, 0.2, 'purple'), (0.27, 0.27, 0.14, 'red'), (-0.1, 0.42, 0.13, 'purple'), (0.12, 0.44, 0.12, 'red')]
        for x, y, z, c in spots:
            m.sphere(0.052, (x, y, z), c, 'shiny', seg=m.d(6, 4))


def berries_0(m):
    patch(m, 'wood')


def berries_1(m):
    patch(m, 'wood')
    for x in (-0.24, 0.0, 0.24):
        for q in (-1, 1):
            m.sphere(0.1, (x + q * 0.055, 0.135, 0.04), 'green' if q > 0 else 'grass', 'toy', seg=m.d(8, 6), scale=(1, 0.42, 0.5), rot=(0, 0, q * 0.75))
        m.cyl(0.014, 0.018, 0.08, (x, 0.08, 0.04), 'leaf', seg=5, bevel=0.0)


def berries_2(m):
    patch(m, 'wood'); bush(m, False)


def berries_3(m):
    patch(m, 'wood'); bush(m, True)


SHROOMS = ((-0.22, 0.02, 0.26, 0.13, 'orange'), (0.03, -0.05, 0.36, 0.17, 'pink'), (0.27, 0.05, 0.22, 0.11, 'lilac'))


def shrooms(m, k, caps=True):
    patch(m, H['mud'])
    for x, z, h, r, c in SHROOMS:
        mushroom(m, h * k, r * k, (x, 0.05, z), c if caps else 'cream', spots=k > 0.9, seg=9)


def mushrooms_0(m):
    patch(m, H['mud'])


def mushrooms_1(m):
    shrooms(m, 0.4, False)


def mushrooms_2(m):
    shrooms(m, 0.7, False)


def mushrooms_3(m):
    shrooms(m, 1.0)


def acorn(m, at, r, hang=True):
    x, y, z = at
    m.lathe([(0, -r * 1.5), (r * 0.5, -r), (r * 0.85, 0)], at, 'oak', 'shiny', seg=m.d(7, 5), ends=(False, False))
    m.lathe([(r * 1.05, -r * 0.1), (r * 0.8, r * 0.5), (0, r * 0.7)], at, H['wood_light'], seg=m.d(7, 5), ends=(False, True))


def tree_1(m):
    m.lathe([(0.34, 0), (0.22, 0.09), (0, 0.13)], (0, 0, 0), 'wood', 'fabric', seg=m.d(12, 8), scale=(1, 1, 0.75), ends=(False, True))
    m.lathe([(0, 0.06), (0.09, 0.1), (0.13, 0.2), (0.12, 0.26)], (0, 0, 0), H['oak_light'], 'shiny', seg=m.d(12, 8), ends=(False, True))
    m.lathe([(0.155, 0.235), (0.14, 0.31), (0.06, 0.36), (0, 0.365)], (0, 0, 0), 'wood', seg=m.d(12, 8), ends=(True, True))
    m.cyl(0.02, 0.02, 0.08, (0, 0.39, 0), 'wood', seg=5, bevel=0.0)
    leaf(m, (0, 0.39, 0), 0.2, 1.1, 0.6, 'green')


def tree_2(m):
    m.lathe([(0.34, 0), (0.22, 0.06), (0, 0.08)], (0, 0, 0), 'wood', 'fabric', seg=m.d(12, 8), scale=(1, 1, 0.75), ends=(False, True))
    m.cyl(0.028, 0.045, 0.42, (0, 0.27, 0), 'wood', seg=7, bevel=0.0)
    for a, y, up in ((-1.4, 0.3, 0.35), (1.3, 0.36, 0.4), (-0.6, 0.45, 0.8), (0.9, 0.48, 1.0)):
        leaf(m, (0, y, 0), 0.27, a, up, 'leaf' if a < 0 else 'green')
    m.cyl(0.018, 0.018, 0.42, (0.13, 0.22, -0.05), 'oak', seg=5, rot=(0, 0, 0.08), bevel=0.0)
    m.torus(0.075, 0.016, (0.06, 0.28, -0.02), 'red', 'fabric', seg=9, rseg=4, rot=(math.pi / 2, 0, 0))


def tree_3(m):
    m.lathe([(0.2, 0), (0.12, 0.12), (0.1, 0.45), (0.13, 0.62)], (0, 0, 0), 'wood', seg=m.d(9, 6), ends=(False, True))
    with m.node('crown', (0, 0.55, 0)):
        for x, y, z, r, c in ((0, 0.98, -0.03, 0.33, 'green'), (-0.24, 0.8, 0.02, 0.25, 'leaf'), (0.25, 0.79, 0.02, 0.25, 'leaf'), (0.0, 0.72, 0.1, 0.22, 'green')):
            m.sphere(r, (x, y, z), c, seg=m.d(11, 7), scale=(1, 0.9, 0.85))
        for x, y, z in ((-0.3, 0.68, 0.22), (0.05, 0.62, 0.29), (0.32, 0.72, 0.21), (0.14, 0.96, 0.27)):
            acorn(m, (x, y, z), 0.055)
    for x, y in ((0.2, 0.06), (0.33, 0.06), (0.265, 0.165)):
        m.cyl(0.058, 0.058, 0.26, (x, y, 0.2), 'oak', seg=m.d(8, 6), rot=(math.pi / 2, 0, 0), bevel=0.0)


def food(m):
    """A little basket of berries, with a mushroom on top."""
    m.lathe([(0.1, 0), (0.15, 0.11), (0.165, 0.12), (0.12, 0.12), (0, 0.1)], (0, 0, 0), 'oak', 'plank', seg=m.d(10, 7), ends=(True, True))
    m.torus(0.14, 0.014, (0, 0.12, 0), 'wood', seg=m.d(12, 8), rseg=5, arc=math.pi)
    for x, y, z, c in ((-0.07, 0.14, 0.05, 'red'), (0.06, 0.14, 0.06, 'purple'), (0.0, 0.14, -0.06, 'red'), (0.0, 0.18, 0.03, 'red')):
        m.sphere(0.048, (x, y, z), c, 'shiny', seg=6)


def wood(m):
    m.cyl(0.085, 0.085, 0.32, (0, 0.085, 0), 'wood', seg=9, rot=SIDE, bevel=0.0)
    for s in (-1, 1):
        m.cyl(0.07, 0.07, 0.02, (0.158 * s, 0.085, 0), 'oak', seg=9, rot=SIDE, bevel=0.0)
        m.cyl(0.035, 0.035, 0.02, (0.164 * s, 0.085, 0), H['oak_light'], seg=6, rot=SIDE, bevel=0.0)
    leaf(m, (0.04, 0.16, 0), 0.12, 0.8, 0.7, 'green')


def stone(m):
    m.sphere(0.12, (0, 0.085, 0), 'stone', seg=9, scale=(1, 0.75, 0.85))
    m.sphere(0.035, (0.05, 0.1, 0.085), 'silver', seg=5, scale=(1.2, 0.7, 0.5))


def gem(m):
    m.lathe([(0, 0), (0.105, 0.11), (0.075, 0.18), (0, 0.185)], (0, 0, 0), 'lilac', 'jelly', seg=7, sharp=15.0)


def mud(m):
    for x, z, r in ((0, 0, 0.23), (-0.19, 0.05, 0.12), (0.2, -0.03, 0.13)):
        m.lathe([(r, 0), (r * 0.85, 0.025), (0, 0.032)], (x, 0, z), H['mud'], 'shiny', seg=m.d(11, 8), scale=(1, 1, 0.65), ends=(False, True))
    for x, z in ((-0.08, 0.06), (0.1, -0.04)):
        m.sphere(0.04, (x, 0.03, z), 'wood', 'shiny', seg=6, scale=(1, 0.3, 0.7))


if __name__ == '__main__':
    B = {
        'berries_0': berries_0, 'berries_1': berries_1, 'berries_2': berries_2, 'berries_3': berries_3,
        'mushrooms_0': mushrooms_0, 'mushrooms_1': mushrooms_1, 'mushrooms_2': mushrooms_2, 'mushrooms_3': mushrooms_3,
        'tree_1': tree_1, 'tree_2': tree_2, 'tree_3': tree_3,
        'item_food': food, 'item_wood': wood, 'item_stone': stone, 'item_gem': gem, 'item_mess': mud,
    }
    tb.run_many(B, budget={**{k: 600 for k in B}, 'tree_3': 900, 'item_food': 320, 'item_wood': 160, 'item_stone': 130, 'item_gem': 120, 'item_mess': 180})

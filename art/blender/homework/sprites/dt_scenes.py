"""D7 The pictures of a neighbourhood, a sheet each (dt_scene_bakery and so on): the empty place, and every thing that
stands in it by itself, so it can jump when it is tapped.

    npm run sprites -- homework --only dt_scenes        THINGS=cake,oven for some of them, HOODS=bakery for one place

The place is a frame of 16 x 9 (a unit is 100 of the drawing in scenes.ts); a thing's frame is 1.3 x 1.3."""
import math
import os
import re
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _dt import ball, curve, lying, mix, rod, sr, tube, turned  # noqa: E402,F401
from _dt_things import THINGS  # noqa: E402


def wall(m, w, h, y, z, col, mat='matte'):
    m.box(w, h, 0.1, (0, y + h / 2, z), col, mat, bevel=0.0)


def bakery(m):
    # y runs from 0 (the bottom of the picture) to 9
    wall(m, 17, 5.4, 4.2, -1.0, 'peach')
    for k in range(17):
        m.box(0.5, 2.7, 0.06, (k - 8, 7.8, -0.93), 'cream', 'matte', bevel=0.02)
    m.box(17, 0.18, 0.5, (0, 6.42, -0.75), 'cream', bevel=0.05)
    for x in range(-8, 9):
        ball(m, 0.09, x + 0.0, 6.25, -0.55, 'red', seg=16)
    m.box(17, 2.3, 0.12, (0, 5.2, -0.92), 'cream', 'tile', bevel=0.0)
    # Two long counters, one below the other, seen a little from above: a pale top, its edge, and the front
    for top, low, front, deep in ((4.65, 3.75, 2.75, 0.0), (2.75, 2.0, 1.0, 0.5)):
        m.box(17, top - low, 0.3, (0, (top + low) / 2, deep - 0.4), mix('oak', 'butter', 0.35), 'plank', bevel=0.02)
        m.box(17, 0.2, 0.5, (0, low - 0.06, deep - 0.3), 'wood', 'plank', bevel=0.07)
        m.box(17, low - front, 0.2, (0, (low + front) / 2 - 0.1, deep - 0.4), mix('oak', 'peach', 0.45), 'matte', bevel=0.0)
        for k in range(7):
            m.box(2.1, (low - front) * 0.62, 0.08, (k * 2.45 - 7.35, (low + front) / 2 - 0.1, deep - 0.27), 'cream', 'matte', bevel=0.05)
    n = 17
    for i in range(n):
        for j in range(2):
            m.box(1, 0.52, 0.3, (i - 8, 0.24 + j * 0.52, 0.3), 'cream' if (i + j) % 2 else 'peach', 'matte', bevel=0.012)


def pond(m):
    wall(m, 17, 9.2, 0, -3.0, 'glass')
    for x, y, r in ((-5.4, 7.6, 0.5), (-4.8, 7.8, 0.65), (-4.1, 7.6, 0.45), (1.6, 8.0, 0.45), (2.2, 8.15, 0.6), (2.8, 8.0, 0.4)):
        ball(m, r, x, y, -2.7, 'white', 1.2, 0.75, 0.3, 'matte')
    ball(m, 0.7, 5.8, 7.8, -2.8, 'yellow', sz=0.2)
    # Low hills, then the grass, then the water lying on it
    for x, y, r, c in ((-5.5, 2.6, 4.2, mix('grass', 'mint', 0.5)), (4.6, 2.2, 4.6, mix('grass', 'mint', 0.5)), (-0.5, 1.6, 4.4, mix('grass', 'mint', 0.25))):
        ball(m, r, x, y, -2.6, c, 1.35, 0.72, 0.05, 'matte', seg=60)
    m.box(17, 4.5, 0.2, (0, 2.2, -2.2), 'grass', 'matte', bevel=0.02)
    ball(m, 1, -0.7, 2.25, -2.05, 'sand', 5.95, 1.22, 0.1, 'matte', seg=80)
    ball(m, 1, -0.7, 2.27, -2.0, 'blue', 5.7, 1.08, 0.12, 'shiny', seg=80)
    ball(m, 1, -0.7, 2.33, -1.95, 'sky', 5.4, 0.95, 0.12, 'shiny', seg=80)
    for x, y, w in ((-4, 2.5, 0.5), (-1.7, 1.75, 0.7), (2.8, 2.8, 0.55), (0.6, 2.9, 0.4), (4.2, 1.9, 0.5)):
        rod(m, (x - w, y, -1.8), (x + w, y, -1.8), 0.035, 'glass', 'shiny')
    for x0, y0 in ((-7.0, 2.1), (7.0, 1.0), (-5.9, 1.0)):
        for k in range(5):
            x = x0 + k * 0.17
            h = 0.9 + 0.35 * math.sin(k * 2.1 + x0)
            tube(m, curve((x, y0, -1.7), (x, y0 + h * 0.6, -1.7), (x + 0.1 * (k - 2), y0 + h, -1.7)), 0.035, 'leaf')
            if k % 2:
                rod(m, (x + 0.1 * (k - 2), y0 + h, -1.7), (x + 0.1 * (k - 2), y0 + h + 0.22, -1.7), 0.07, 'wood', 'fabric')
    for x, y, c in ((-6.4, 0.5, 'yellow'), (-3.2, 0.35, 'white'), (0.3, 0.5, 'pink'), (3.7, 0.4, 'white'), (6.0, 0.6, 'yellow'), (-1.4, 0.75, 'yellow')):
        for k in range(5):
            ball(m, 0.09, x + 0.12 * math.cos(math.tau * k / 5), y + 0.12 * math.sin(math.tau * k / 5), -1.95, c, sz=0.4, seg=12)
        ball(m, 0.07, x, y, -1.9, 'orange', sz=0.5, seg=12)


PLACES = {'bakery': ('bakery-row', bakery), 'pond': ('pond-park', pond)}


def spots(hood):
    """The names in this neighbourhood, from the game's own list."""
    text = open(os.path.join(HERE, '..', '..', '..', '..', 'src', 'homework', 'detective', 'stories.ts'), encoding='utf8').read()
    line = next(x for x in text.split('\n') if f"id: '{hood}'" in x)
    names = re.search(r"spots\(([^)]*)\)", line).group(1)
    return [n.strip().strip("'") for n in names.split(',')] if names.count("'") > 2 else [n.strip() for n in names.strip("'").split(',')]


if __name__ == '__main__':
    want = [w for w in os.environ.get('HOODS', '').split(',') if w]
    some = [w for w in os.environ.get('THINGS', '').split(',') if w]
    for name, (hood, place) in PLACES.items():
        if want and name not in want:
            continue
        sr.group('dt_scene_' + name, light='daytime')
        if not some:
            sr.plain_shade(True)
            m = sr.model('place', place)
            sr.setup_sprite_scene(1600, 16, 9, angle='front', outline=False, origin=(0.5, 0), samples=20)
            sr.render_still(m, 'back')
            sr.plain_shade(False)
        for t in spots(hood):
            if some and t not in some:
                continue
            m = sr.model('thing', THINGS[t])
            sr.setup_sprite_scene(300, 1.3, 1.3, angle='front_high', origin=(0.5, 0.12), samples=20)
            sr.render_still(m, t.replace(' ', '_'))
        sr.finish()

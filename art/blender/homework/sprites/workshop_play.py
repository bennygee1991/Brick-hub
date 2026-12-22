"""T-13 the bulbs of the Light-up Wall, and T-14 the crates and bins of Crate Sort.

    npm run sprites -- homework --only workshop_play

The soft glow round a lit bulb is drawn by the wall (workshop/wall.ts). The crate and the bin stretch a little to fit
the screen, so nothing round is painted on them: the game lays the number's plate on the bin."""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _machines as w  # noqa: E402
from _bits import tube  # noqa: E402

sr, soft, bolt = w.sr, w.soft, w.bolt


def bulb(glass, wire, at=(0, 0, 0), rim='steel'):
    def build(m):
        x, y, z = at
        m.torus(0.34, 0.055, (x, y, z), rim, 'tin', seg=44, rseg=14)
        m.sphere(0.32, (x, y, z), glass, 'shiny', seg=36, scale=(1, 1, 0.62))
        # The filament stands proud of the glass so it reads at any size
        n = 24
        pts = [(x - 0.15 + 0.3 * i / n, y - 0.02 + 0.075 * math.sin(math.tau * 1.5 * i / n), z + 0.2 + 0.02 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        tube(m, pts, 0.022, wire)
    return build


def lit_wall(m):
    m.box(3.6, 2.7, 0.2, (0, 0, -0.3), 'wood', bevel=0.09)
    m.box(3.3, 2.4, 0.2, (0, 0, -0.22), 'oak', bevel=0.05)
    for r in range(3):
        for c in range(4):
            bulb('butter', 'orange', ((c - 1.5) * 0.78, (r - 1) * 0.74, 0))(m)


def crate(m):
    """A crate with a big plain window for the sum."""
    W, H, r = 3.0, 2.3, 0.24
    m.box(W - 0.2, H - 0.2, 0.1, (0, 0, 0), 'cream', bevel=0.02)
    for s in (-1, 1):
        m.box(W, r, 0.3, (0, s * (H / 2 - r / 2), 0.05), 'oak', 'plank', bevel=0.05, grid=0.7)
        m.box(r, H - 0.1, 0.34, (s * (W / 2 - r / 2), 0, 0.06), 'wood', 'plank', bevel=0.05, grid=0.7)
        for t in (-1, 1):
            bolt(m, s * (W / 2 - r / 2), t * (H / 2 - r / 2), 0.24, r=0.06)


def bin_(m):
    """A deep oak tub, open at the top, with a steel band."""
    W, H = 3.4, 1.9
    m.box(W - 0.16, 0.5, 0.05, (0, H / 2 - 0.1, -0.3), 'wood', 'plank', bevel=0.02)
    n = 6
    for i in range(n):
        m.box(W / n - 0.02, H - 0.24, 0.3, ((i - (n - 1) / 2) * W / n, -0.12, 0), 'oak', bevel=0.05, grid=0.8)
    m.box(W + 0.1, 0.26, 0.42, (0, H / 2 - 0.26, 0), 'wood', bevel=0.07, grid=0.8)
    m.box(W + 0.05, 0.16, 0.36, (0, -H / 2 + 0.24, 0), 'steel', 'tin', bevel=0.04, grid=0.8)
    for s in (-1, 1):
        bolt(m, s * (W / 2 - 0.18), -H / 2 + 0.24, 0.19, r=0.05)
        bolt(m, s * (W / 2 - 0.18), H / 2 - 0.26, 0.22, r=0.05)


def sorting(m):
    """The game's sticker: a crate on its way into a tub."""
    for x, y, z, k in ((0, 0.72, 0, 1),):
        m.box(1.5, 1.2, 0.5, (x, y, z), 'oak', 'plank', bevel=0.06)
        m.box(1.1, 0.8, 0.08, (x, y, z + 0.25), 'cream', bevel=0.02)
        w.cog(m, 0.3, (x, y, z + 0.32), 'orange')
    m.box(2.5, 0.24, 0.9, (0, -0.1, 0.3), 'wood', bevel=0.07)
    for i in range(5):
        m.box(0.46, 1.1, 0.7, ((i - 2) * 0.48, -0.72, 0.3), 'oak', bevel=0.06)
    m.box(2.46, 0.16, 0.78, (0, -0.95, 0.3), 'steel', 'tin', bevel=0.04)


sr.group('workshop_wall')
for name, build in (('new', bulb('white', 'stone', rim='silver')), ('practising', bulb('peach', 'orange')), ('known', bulb('butter', 'orange'))):
    m = sr.model('bulb', build)
    sr.setup_sprite_scene(None, 0.9, 0.9, angle='front', origin=(0.5, 0.5))
    sr.render_still(m, name)
m = sr.model('sticker', lit_wall)
sr.setup_sprite_scene(300, 3.9, 3.0, angle='front', origin=(0.5, 0.5))
sr.render_still(m, 'wall')
m = sr.model('sticker', sorting)
sr.setup_sprite_scene(260, 2.9, 3.0, angle='front_high', origin=(0.5, 0.5))
sr.render_still(m, 'crates')
sr.finish()

sr.group('workshop_crates')
for name, build, wide, high in (('crate', crate, 3.2, 2.5), ('bin', bin_, 3.7, 2.1)):
    m = sr.model('sort', build)
    sr.setup_sprite_scene(None, wide, high, angle='front', origin=(0.5, 0.5))
    sr.render_still(m, name)
sr.finish()

"""K03 The crowd: 16 cut-out cards of the 12 Brick Town animals, arms up and waving little flags.
Shapes and sizes follow the players' own animals in src/core/avatar3d.ts, only simpler: these are far away."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402

# name: (fur, second colour, ears)
ANIMALS = {
    'fox': ('brick', 'cream', 'pointy'), 'panda': ('white', 'ink', 'round'), 'lion': ('orange', 'brick_dark', 'mane'),
    'frog': ('green', 'butter', 'eyes'), 'tiger': ('orange', 'cream', 'round'), 'rabbit': ('ivory', 'pink', 'long'),
    'koala': ('steel', 'silver', 'round'), 'unicorn': ('white', 'lilac', 'horn'), 'octopus': ('pink', 'peach', 'none'),
    'dragon': ('leaf', 'yellow', 'fin'), 'robot': ('blue', 'yellow', 'antenna'), 'penguin': ('navy', 'white', 'none'),
}
FLAGS = ('red', 'yellow', 'sky', 'orange', 'white', 'teal', 'lilac')


def animal(name, flag, side):
    """side: which hand holds the flag (1 is the right of the picture)."""
    fur, two, ears = ANIMALS[name]

    def build(m):
        dark = 'ink'
        limbs = dark if name == 'panda' else fur
        m.sphere(0.44, (0, 0.62, 0), fur, seg=28, scale=(1, 1.1, 0.9))
        if name not in ('robot', 'octopus'):
            m.sphere(0.32, (0, 0.6, 0.16), 'white' if name == 'panda' else two, seg=24, scale=(1, 1.1, 0.85))
        if name == 'robot':
            m.box(0.36, 0.3, 0.1, (0, 0.62, 0.38), two, bevel=0.05)
        for s in (-1, 1):
            # Both arms up
            m.cyl(0.1, 0.12, 0.5, (0.5 * s, 1.0, 0.1), limbs, rot=(0, 0, -0.7 * s), seg=16, bevel=0.03)
            m.sphere(0.14, (0.68 * s, 1.22, 0.12), limbs, seg=16)
            m.sphere(0.17, (0.22 * s, 0.16, 0.2), limbs, seg=16, scale=(1, 0.75, 1.2))
        # The little flag
        x = 0.7 * side
        m.cyl(0.028, 0.028, 0.95, (x, 1.6, 0.16), 'oak', seg=8, bevel=0)
        m.box(0.42, 0.34, 0.03, (x + 0.21 * side, 1.9, 0.16), flag, mat='fabric', bevel=0.01)
        y = 1.42
        if name == 'robot':
            m.box(1.05, 0.82, 0.8, (0, y, 0), fur, bevel=0.2)
            m.box(0.8, 0.52, 0.08, (0, y, 0.4), dark, bevel=0.04)
        else:
            m.sphere(0.5, (0, y, 0), fur, seg=32, scale=(1.08, 0.94, 0.98))
        if ears == 'mane':
            m.torus(0.47, 0.17, (0, y, -0.08), two, seg=32, rseg=12)
        for s in (-1, 1):
            if ears == 'pointy':
                m.cone(0.18, 0.4, (0.31 * s, y + 0.46, 0), fur, seg=20, rot=(0, 0, -0.35 * s))
                m.sphere(0.09, (0.3 * s, y + 0.44, 0.12), two, seg=12, scale=(0.9, 1.4, 0.4), rot=(0, 0, -0.35 * s))
            elif ears == 'round':
                m.sphere(0.17, (0.4 * s, y + 0.38, -0.02), dark if name == 'panda' else fur, seg=16, scale=(1, 1, 0.55))
                if name != 'panda':
                    m.sphere(0.1, (0.4 * s, y + 0.38, 0.07), two, seg=12, scale=(1, 1, 0.4))
            elif ears == 'long':
                m.sphere(0.12, (0.18 * s, y + 0.55, -0.02), fur, seg=16, scale=(1, 2.6, 0.8), rot=(0, 0, -0.16 * s))
                m.sphere(0.065, (0.18 * s, y + 0.55, 0.07), two, seg=12, scale=(1, 3.2, 0.5), rot=(0, 0, -0.16 * s))
            elif ears == 'fin':
                m.cone(0.11, 0.32, (0.2 * s, y + 0.52, 0), two, seg=16, rot=(0, 0, -0.3 * s))
            elif ears == 'eyes':
                m.sphere(0.18, (0.26 * s, y + 0.36, 0.22), fur, seg=16)
        if ears == 'horn':
            m.cone(0.09, 0.42, (0, y + 0.58, 0.18), 'yellow', seg=16, rot=(0.2, 0, 0))
            m.sphere(0.2, (0.26, y + 0.38, 0.02), two, seg=16, scale=(1.3, 0.8, 0.8), rot=(0, 0, -0.7))
            m.sphere(0.2, (-0.26, y + 0.38, 0.02), two, seg=16, scale=(1.3, 0.8, 0.8), rot=(0, 0, 0.7))
        if ears == 'antenna':
            m.cyl(0.03, 0.03, 0.2, (0, y + 0.5, 0), dark, seg=8, bevel=0)
            m.sphere(0.1, (0, y + 0.65, 0), two, seg=16)
        if name == 'penguin':
            m.sphere(0.38, (0, y - 0.02, 0.27), 'white', seg=24, scale=(1.05, 0.95, 0.66))
        if name == 'tiger':
            for x0, r in ((0, 0), (-0.17, 0.4), (0.17, -0.4)):
                m.sphere(0.04, (x0, y + 0.36 - abs(x0) * 0.25, 0.33), dark, seg=8, scale=(0.9, 2.4, 0.7), rot=(-0.6, 0, r))
        # The face: big eyes, soft cheeks and an open, cheering mouth
        plain = name in ('robot', 'octopus', 'frog')
        if not plain:
            m.sphere(0.2, (0, y - 0.13, 0.42), 'orange' if name == 'penguin' else 'white' if name in ('panda', 'rabbit') else two, seg=20, scale=(1.25, 0.8, 0.8))
            if name != 'penguin':
                m.sphere(0.06, (0, y - 0.04, 0.58), dark, seg=12)
        for s in (-1, 1):
            ex, ey, ez = (0.26, 0.38, 0.38) if name == 'frog' else (0.17, 0.09, 0.5) if name == 'penguin' else (0.2, 0.09, 0.44)
            if name == 'panda':
                m.sphere(0.14, (0.2 * s, y + 0.07, 0.38), dark, seg=16, scale=(0.95, 1.2, 0.4), rot=(0, 0, 0.4 * s))
            m.sphere(0.1, (ex * s, y + ey, ez), 'sky' if name == 'robot' else 'white' if name == 'panda' else dark, mat='shiny', seg=16, scale=(1, 1.25, 0.6))
            if name == 'panda':
                m.sphere(0.06, (ex * s, y + ey, ez + 0.05), dark, mat='shiny', seg=12, scale=(1, 1.25, 0.5))
            elif name != 'robot':
                m.sphere(0.036, (ex * s + 0.035, y + ey + 0.05, ez + 0.06), 'white', seg=8)
            if name not in ('robot', 'penguin'):
                m.sphere(0.075, (0.35 * s, y - 0.1, 0.36), 'pink', mat='matte', seg=12, scale=(1.35, 0.8, 0.4))
        my, mz = (y - 0.13, 0.47) if plain else (y - 0.2, 0.58)
        m.sphere(0.085, (0, my, mz), 'sky' if name == 'robot' else 'brick_dark', mat='matte', seg=14, scale=(1.15, 0.85, 0.4))
    return build


sr.group('crowd')
names = list(ANIMALS) + ['fox', 'rabbit', 'frog', 'penguin']
for i, n in enumerate(names):
    card = sr.model(f'crowd_{i + 1:02d}', animal(n, FLAGS[i % len(FLAGS)], 1 if i % 2 else -1))
    sr.setup_sprite_scene(128, 2.4, 2.4, angle='front', outline='cream', origin=(0.5, 0.02))
    sr.render_still(card, n)
sr.finish()

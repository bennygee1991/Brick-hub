"""The sprite pipeline's own check: a bevelled orange cube that breathes. Not used in the game."""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402


def build(m):
    m.box(0.7, 0.7, 0.7, (0, 0.35, 0), 'orange', bevel=0.08)


sr.group('test', light='daytime')
cube = sr.model('test_cube', build)
sr.setup_sprite_scene(tiles_w=1, tiles_h=1, angle='side', origin=(0.5, 0.1))
sr.render_actions(cube, {'idle': sr.pose(2, lambda m, i, n: sr.scale(m, 'all', (1 + 0.04 * i, 1 - 0.06 * i, 1)), fps=2)})
sr.render_still(cube, 'still')
sr.finish()

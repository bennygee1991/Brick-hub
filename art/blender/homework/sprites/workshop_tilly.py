"""T-01 Tilly's movements. Talking, waiting and pointing are in one picture; the bigger, rarer ones in another."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _tilly  # noqa: E402
import sprite_render as sr  # noqa: E402

# action: (last frame, step, does it repeat). The frames are thirtieths of a second
GROUPS = {'workshop_tilly': {'idle': (84, 6, True), 'talk': (27, 3, True), 'point': (24, 3, False)},
          'workshop_tilly_more': {'cheer': (48, 3, False), 'wave': (60, 4, False), 'think': (48, 4, False), 'oops': (24, 3, False)}}

for group, actions in GROUPS.items():
    sr.group(group)
    m = sr.model('tilly', _tilly.build)
    sr.show(m, 'goggles')
    sr.setup_sprite_scene(256, 2.6, 2.8, angle='front_high', origin=(0.5, 0.06))
    for name, (last, step, loops) in actions.items():
        sr.turn(m, 'all', (0, 0.3, 0))      # a little to our right, where the words are
        sr.render_actions(m, {name: (0, last, step)}, fps=30 / step, loop=loops)
    sr.finish()

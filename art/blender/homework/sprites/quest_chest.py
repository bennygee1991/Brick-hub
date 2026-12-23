"""Q-10 Pictures of the treasure chest (../quest_chest.py): shut, and its lid going up.

    npm run sprites -- homework --only quest_chest

The burst and the discoveries that fly out are the game's own (hunt.ts), so each child sees the ones they found."""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402

chest = sr.load('../quest_chest.py')

if __name__ == '__main__':
    sr.group('quest_chest', light='daytime')
    m = sr.model('chest', chest.build)
    sr.setup_sprite_scene(480, 1.6, 1.9, angle='front_high', origin=(0.5, 0.14))
    sr.render_still(m, 'shut')
    n = 7
    # Slow to start, a little too far, then back
    ups = (0.06, 0.2, 0.48, 0.8, 1.04, 1.07, 1.0)
    sr.render_actions(m, {'open': sr.pose(n, lambda m, i, _: sr.turn(m, 'lid', (chest.OPEN * ups[i], 0, 0)), fps=14, loop=False)})
    sr.finish()

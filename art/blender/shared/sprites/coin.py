"""X-01 The town coin: an 8-frame spin and a still."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402

sr.group('coin')
coin = sr.model('coin', lambda m: sr.load('../coin.py').build(m, 64))
sr.setup_sprite_scene(128, 0.56, 0.56, angle='front', origin=(0.5, 0.5))
# Both faces are the same, so half a turn is a whole loop
sr.render_actions(coin, {'spin': sr.pose(8, lambda m, i, n: sr.turn(m, 'all', (0, math.pi * i / n, 0)))})
sr.render_still(coin, 'still')
sr.finish()

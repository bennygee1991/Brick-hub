"""T-02 Cog's movements. The everyday ones are in one picture; the silly moments in another."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _cog as cog  # noqa: E402
import sprite_render as sr  # noqa: E402

# action: (pictures, a second, does it repeat)
GROUPS = {'workshop_cog': {'idle': (12, 5, True), 'talk': (8, 10, True), 'count_point': (4, 10, False), 'hop': (6, 12, False)},
          'workshop_cog_more': {'cheer': (12, 12, False), 'hammer_tap': (6, 12, False), 'dizzy': (16, 10, False), 'spanner_drop': (12, 10, False), 'oil_hiccup': (5, 10, False)}}

for group, actions in GROUPS.items():
    sr.group(group)
    m = sr.model('cog', cog.build)
    sr.setup_sprite_scene(224, 1.6, 2.0, angle='front_high', origin=(0.5, 0.08))
    sr.render_actions(m, {n: sr.pose(k, getattr(cog, n), fps=f, loop=r) for n, (k, f, r) in actions.items()})
    sr.finish()

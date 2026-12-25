"""R-02 Beep's movements. The everyday ones are in one picture; the silly moments in another."""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _beep as beep  # noqa: E402
import sprite_render as sr  # noqa: E402

# action: (pictures, a second, does it repeat)
GROUPS = {'beep': {'idle': (12, 5, True), 'talk': (8, 10, True), 'count_point': (4, 10, False), 'hop': (6, 12, False), 'oops': (8, 10, False)},
          'beep_more': {'cheer': (12, 12, False), 'scratch_head': (10, 10, False), 'hiccup': (6, 10, False), 'sneeze_star': (10, 10, False), 'pom_propeller': (16, 11, False), 'sleep': (12, 5, False)}}

for group, actions in GROUPS.items():
    sr.group(group)
    m = sr.model('beep', beep.build)
    sr.setup_sprite_scene(224, 1.7, 2.0, angle='front_high', origin=(0.5, 0.08))
    sr.render_actions(m, {n: sr.pose(k, getattr(beep, n), fps=f, loop=r) for n, (k, f, r) in actions.items()})
    sr.finish()

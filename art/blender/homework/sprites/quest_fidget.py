"""Q-02 Fidget's movements. The everyday ones are in one picture; the silly moments in another.

    npm run sprites -- homework --only quest_fidget"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _fidget as fox  # noqa: E402
import sprite_render as sr  # noqa: E402

# action: (pictures, a second, does it repeat)
GROUPS = {'quest_fidget': {'idle': (12, 6, True), 'talk': (8, 10, True), 'hop': (6, 12, False), 'cheer': (14, 12, False)},
          'quest_fidget_more': {'scratch': (14, 12, False), 'sniff': (12, 10, False), 'tail_chase': (18, 12, False), 'sneeze_leaf': (16, 10, False), 'butterfly_chase': (24, 12, False)}}

for group, actions in GROUPS.items():
    sr.group(group)
    m = sr.model('fidget', fox.build)
    frame = lambda: sr.setup_sprite_scene(224, 1.84, 2.08, angle='front_high', origin=(0.48, 0.09))  # noqa: E731
    frame()
    sr.render_actions(m, {n: sr.pose(k, getattr(fox, n), fps=f, loop=r) for n, (k, f, r) in actions.items()})
    if group.endswith('_more'):
        m = sr.model('fidget', fox.curled)
        frame()
        # Two slow breaths
        sr.render_actions(m, {'sleep': sr.pose(16, lambda m, i, n: fox.sleep(m, i % 8, 8), fps=4, loop=False)})
    sr.finish()

"""C1 Lucie's pictures: standing in a place (`keeper_lucie`), and her face for the speech bubble (`face_lucie`).

    npm run sprites -- french --only lucie"""
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402  (first: it brings Blender in)
import _lucie  # noqa: E402

ACTIONS = {'idle': (75, 15, 2.5, True), 'talk': (25, 5, 7, True), 'cheer': (42, 6, 7, True)}
sr.group('keeper_lucie')
m = sr.model('lucie', _lucie.build)
sr.setup_sprite_scene(300, 2.3, 2.9, angle='front_high', origin=(0.5, 0.05))
for name, (last, step, fps, loops) in ACTIONS.items():
    sr.turn(m, 'all', (0, 0.32, 0))
    sr.render_actions(m, {name: (0, last, step)}, fps=fps, loop=loops)
sr.finish()

sr.photo('lucie', 'face', clear=True)
m = sr.model('lucie', _lucie.build)
sr.setup_sprite_scene(256, 1.56, 1.56, angle='portrait', origin=(0.5, -0.53))
sr.take(m, moment=('idle', 0))
sr.finish()

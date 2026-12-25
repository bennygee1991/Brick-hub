"""U03 Speech-bubble faces: the same models as in the game, looking at us.

    npm run sprites -- hollow --only hollow_faces

Each fills a square with its middle at (0, 0, 0), and takes the place of its drawing in games/hollow/hud.ts."""
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..'), os.path.join(HERE, '..', '..', 'lib')]
import sprite_render as sr  # noqa: E402
import characters as who  # noqa: E402

# name: (model, how wide the picture is, where its middle is, turned, parts left out)
FACES = {'granite': (who.granite, 1.2, (0.05, 0.42), 0, ()), 'hazel': (who.hazel, 1.12, (0.04, 0.36), -0.75, ()),
         'grub': (who.gobblegrub, 0.72, (0.05, 0.24), -0.85, ()), 'lumen': (who.lumen, 2.95, (0, 1.12), 0, ('shut',)), 'toasty': (who.toasty, 1.75, (0, 0.42), 0, ('yawn',))}
sr.group('faces')
for name, (build, wide, (x, y), turn, out) in FACES.items():
    m = sr.model('face', build)
    for o in out:
        sr.move(m, o, (0, 0, -5))
    m.root.location += sr.tb.to_blender((-x, -y, 0))
    if turn:
        m.root.rotation_euler[2] += turn
    sr.setup_sprite_scene(256, wide, wide, angle='front', origin=(0.5, 0.5))
    sr.render_still(m, name)
sr.finish()

"""C10 Portraits for the story cards: head and shoulders, one talking and one happy.
Each friend is a group of their own, so a card only loads who is on it."""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "lib"))
import sprite_render as sr  # noqa: E402
from mathutils import Matrix  # noqa: E402

raccoon = sr.load('../char_raccoon.py')
WHO = {'hattie': sr.load('../char_hattie.py').build, 'dot': sr.load('../char_dot.py').build, **{n: raccoon.build for n in raccoon.WHO}}


def dress(m, who):
    """Make the raccoon into Nibbles, Crumb or Sprinkles."""
    w = raccoon.WHO.get(who)
    if not w:
        return
    m.part['hat_cap'].matrix_basis = m.part['hat_cap'].matrix_basis @ Matrix.Rotation(w['cap'], 4, 'Z')
    sr.show(m, 'glasses', w['glasses'])
    sr.scale(m, 'all', w['stretch'])


for who, build in WHO.items():
    sr.group(f'portrait_{who}', light='portrait', cropped=True)
    m = sr.model(who, build)
    sr.setup_sprite_scene(512, 1.8, 1.8, angle='portrait', outline=False, origin=(0.5, -0.33), samples=24)
    for action, frame, name in (('talk', 10, 'talk'), ('cheer', 32, 'happy')):
        dress(m, who)
        sr.render_moment(m, action, frame, name)
    sr.finish()

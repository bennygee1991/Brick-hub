"""P19 The Word Toys, all on one sheet: see _toys.py.

    npm run sprites -- homework --only ww_toys"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _ww import sr  # noqa: E402
from _toys import TOYS  # noqa: E402


def stand(fn):
    def build(m):
        m.cyl(0.36, 0.38, 0.06, (0, 0.03, 0), 'oak', seg=40, bevel=0.02)
        with m.node('it', (0, 0, 0)):
            fn(m)
    return build


sr.group('ww_toys', light='portrait')
want = [w for w in os.environ.get('TOYS', '').split(',') if w]
for name, fn in TOYS.items():
    if want and name not in want:
        continue
    b = sr.model('toy', stand(fn))
    sr.setup_sprite_scene(184, 1.38, 1.38, angle='front_high', origin=(0.5, 0.13), samples=16)
    sr.turn(b, 'it', (0, 0.22, 0))
    sr.render_still(b, name)
sr.finish()

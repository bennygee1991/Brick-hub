"""D4 The 36 friends of Puzzle Lane, six to a sheet (dt_bakery_row and so on): standing, and cheering.

    npm run sprites -- homework --only dt_friends        HOODS=pond-park for one sheet"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _dt import friend, friends, sr  # noqa: E402

all_ = friends()
want = [w for w in os.environ.get('HOODS', '').split(',') if w]
for hood in dict.fromkeys(f[0] for f in all_):
    if want and hood not in want:
        continue
    sr.group('dt_' + hood.replace('-', '_'), light='portrait')
    for h, id_, kind, col, prop, ears, face, extra in all_:
        if h != hood:
            continue
        name = id_.replace('-', '_')
        for happy in (False, True):
            m = sr.model(name, friend(kind, col, prop, ears, face, extra, happy))
            sr.setup_sprite_scene(288, 1.3, 1.36, angle='front', origin=(0.5, 0.03), samples=20)
            if happy:
                lift = 0.5 if kind == 'crab' else 2.2
                sr.turn(m, 'arm_l', (0, 0, lift * 0.75))
                sr.turn(m, 'arm_r', (0, 0, -lift))
            sr.render_still(m, 'cheer' if happy else 'idle')
    sr.finish()

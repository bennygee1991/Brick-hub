"""A tiny model for tests/models.test.ts: a flag that turns, a bendy post and a ball that squashes.
Rebuild: npm run models -- --file=tests/fixtures/animated.py --to=tests/fixtures"""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "art", "blender", "lib"))
import toybrick as tb  # noqa: E402


def build(m):
    m.box(0.8, 0.1, 0.8, (0, 0.05, 0), 'green')
    with m.node('post'):
        m.lathe([(0.1, 0.1), (0.1, 0.5), (0.1, 0.9), (0.1, 1.3)], (0, 0, 0), 'red', seg=6)
    with m.node('flag', (0.3, 0.6, 0)):
        m.box(0.3, 0.2, 0.04, (0.45, 0.6, 0), 'steel', mat='tin')
    with m.node('ball', (-0.3, 0.1, 0)):
        m.sphere(0.12, (-0.3, 0.22, 0), 'yellow', seg=8)
    m.bones('post', {'low': ((0, 0.1, 0), (0, 0.7, 0), None), 'high': ((0, 0.7, 0), (0, 1.3, 0), 'low')})
    m.shape('ball', 'squash', lambda x, y, z: (x, 0.1 + (y - 0.1) * 0.5, z))
    m.action('wave', 24, True, {'flag': {'rot': {0: (0, 0, 0), 12: (0, 1.0, 0), 24: (0, 0, 0)}}, 'high': {'rot': {0: (0, 0, 0), 12: (0, 0, 0.8), 24: (0, 0, 0)}}})
    m.action('hop', 12, False, {'ball': {'pos': {0: (0, 0, 0), 6: (0, 0.5, 0), 12: (0, 0, 0)}, 'shape:squash': {0: 0, 6: 1, 12: 0}}})


tb.run(build, 'animated', budget=400)

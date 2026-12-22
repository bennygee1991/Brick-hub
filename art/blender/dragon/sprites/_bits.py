"""Shapes that more than one of Dragon's Secret's toys uses."""
import math
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', '..', 'lib'), os.path.join(HERE, '..', '..', 'homework', 'sprites')]
import importlib.util  # noqa: E402

_spec = importlib.util.spec_from_file_location('homework_bits', os.path.join(HERE, '..', '..', 'homework', 'sprites', '_bits.py'))
_mod = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_mod)
tube = _mod.tube
TAU = math.tau


def mix(a, b, t):
    """A colour between two of the palette's (or their #hex): t of the way from a to b."""
    import toybrick as tb
    ca, cb = (tuple(int(tb.P.get(c, c)[i:i + 2], 16) for i in (1, 3, 5)) for c in (a, b))
    return '#%02X%02X%02X' % tuple(round(x + (y - x) * t) for x, y in zip(ca, cb))


def eyes(m, x, y, z, r=0.1, look=0.0, tall=1.15, splay=0.25, name=None):
    """Big glossy eyes on a face that looks to +z: white, ink pupil, two highlights. With `name`, they are
    a node that can be squashed shut."""
    def make():
        for s in (-1, 1):
            t = (0, s * splay, 0)
            m.sphere(r, (s * x, y, z), 'white', 'shiny', seg=20, scale=(0.86, tall, 0.55), rot=t)
            px, pz = s * x + look + s * splay * r * 0.35, z + r * 0.36
            m.sphere(r * 0.62, (px, y - r * 0.05, pz), 'ink', 'shiny', seg=16, scale=(0.86, tall, 0.45), rot=t)
            m.sphere(r * 0.2, (px - r * 0.16, y + r * 0.27, pz + r * 0.25), 'white', 'shiny', seg=10)
            m.sphere(r * 0.11, (px + r * 0.2, y - r * 0.24, pz + r * 0.24), 'white', 'shiny', seg=8)
    if name:
        with m.node(name, (0, y, z)):
            make()
    else:
        make()


def shut_eyes(m, x, y, z, w=0.08, name='shut', col='ink'):
    """Two happy closed eyes, to show instead."""
    with m.node(name, (0, y, z)):
        for s in (-1, 1):
            tube(m, [(s * x + w * math.cos(a), y - 0.02 + w * 0.6 * math.sin(a), z + 0.035 - s * 0.0) for a in [math.pi * k / 8 for k in range(9)]], w * 0.2, col, 'matte', seg=8)


def smile(m, x, y, z, w=0.09, bend=0.05, r=0.014, col='ink', curve=0.0):
    tube(m, [(x + w * k, y + bend * k * k, z - curve * k * k) for k in [i / 5 - 1 for i in range(11)]], r, col, 'matte', seg=8)


def ease(t):
    return t * t * (3 - 2 * t)


def ring(r, n=24, sx=1.0, sy=1.0, a0=0.0):
    return [(r * sx * math.cos(a0 + TAU * k / n), r * sy * math.sin(a0 + TAU * k / n)) for k in range(n)]

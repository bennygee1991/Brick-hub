"""K02 Track kit: kerb blocks, a fence rail that can bend, and a fence post. The game copies each one many times,
so each has its own node with its origin at the middle of its base."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def rail(m, r, y, z, x0, L, col, sides):
    """A round rail along x with 4 lengths, so the game can bend it round a corner."""
    rings = 5
    v = [(x0 - L / 2 + L * i / 4, y + r * math.sin(math.tau * j / sides), z + r * math.cos(math.tau * j / sides)) for i in range(rings) for j in range(sides)]
    f = [[i * sides + j, (i + 1) * sides + j, (i + 1) * sides + (j + 1) % sides, i * sides + (j + 1) % sides] for i in range(rings - 1) for j in range(sides)]
    f += [[j for j in range(sides)][::-1], [(rings - 1) * sides + j for j in range(sides)]]
    m.solid(v, f, col=col)


def build(m):
    for i, c in enumerate(('red', 'white')):
        z = 1.2 + i * 0.6
        with m.node(f'kerb_{c}', (0, 0, z)):
            m.box(1.0, 0.18, 0.25, (0, 0.09, z), c, bevel=0.05, grid=9)
    with m.node('fence_rail', (0, 0, 0)):
        for y in (0.45, 0.85):
            rail(m, 0.08, y, 0, 0, 4.0, 'white', m.d(8, 5))
        rail(m, 0.1, 1.27, 0, 0, 4.0, 'sky', m.d(8, 5))
    with m.node('fence_post', (0, 0, -0.6)):
        n = m.d(10, 6)
        m.lathe([(0.17, 0), (0.17, 0.1), (0.12, 0.14), (0.12, 1.36)], (0, 0, -0.6), 'white', seg=n, ends=(False, False))
        m.lathe([(0.12, 1.36), (0.17, 1.38), (0.17, 1.5), (0.1, 1.58), (0, 1.6)], (0, 0, -0.6), 'red', seg=n)


if __name__ == '__main__':
    tb.run(build, 'kit_track', budget=1200)

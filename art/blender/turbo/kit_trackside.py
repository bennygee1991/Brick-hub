"""K08 Trackside kit: soft tyres, a cone, a flag, bunting and a banner frame. The game copies each one many times.
The flags are plain pieces of cloth in nodes of their own (copies cannot have bones), cut across so they can flutter."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def cloth(m, x, y, z, w, h, nx, ny, cols, wave=0.05):
    """A flag cut into squares, seen from both sides."""
    for s in (-1, 1):
        for c in cols:
            v, f = [], []
            for i in range(nx):
                for j in range(ny):
                    if cols[(i + j) % len(cols)] != c:
                        continue
                    k = len(v)
                    q = []
                    for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                        u = a / nx
                        q.append((x + w * u, y + h * b / ny - 0.06 * u, z + wave * math.sin(u * 5) + s * 0.006))
                    v += q if s > 0 else q[::-1]
                    f.append([k, k + 1, k + 2, k + 3])
            if f:
                m.strip(v, f, c, 'fabric')


def build(m):
    with m.node('tyre_stack', (-2.6, 0, 0)):
        n = m.d(14, 8)
        for i in range(3):
            y, t = i * 0.36, (-2.6, 0, 0)
            m.lathe([(0.24, y + 0.04), (0.46, y), (0.56, y + 0.09), (0.56, y + 0.27), (0.46, y + 0.36), (0.24, y + 0.32)], t, 'navy', seg=n, mat='matte', ends=(False, False), sharp=70)
        m.lathe([(0.27, 1.06), (0.31, 1.095), (0.43, 1.095), (0.46, 1.07)], (-2.6, 0, 0), 'white', seg=n, ends=(False, False))
        m.lathe([(0.24, 1.04), (0.24, 0.8)], (-2.6, 0, 0), 'ink', seg=n, ends=(False, True))
        for y in (0.13, 0.49, 0.85):
            m.lathe([(0.562, y), (0.58, y + 0.02), (0.58, y + 0.08), (0.562, y + 0.1)], (-2.6, 0, 0), 'white', seg=n, ends=(False, False))
    with m.node('cone', (-1.4, 0, 0)):
        n = m.d(16, 8)
        m.box(0.52, 0.07, 0.52, (-1.4, 0.035, 0), 'orange', bevel=0.03, grid=9)
        m.lathe([(0.2, 0.07), (0.15, 0.24)], (-1.4, 0, 0), 'orange', seg=n, ends=(False, False))
        m.lathe([(0.152, 0.24), (0.108, 0.4)], (-1.4, 0, 0), 'white', seg=n, ends=(False, False))
        m.lathe([(0.108, 0.4), (0.07, 0.54), (0.045, 0.59), (0, 0.6)], (-1.4, 0, 0), 'orange', seg=n, sharp=80)
    for i, (name, cols) in enumerate((('chequer', ('ink', 'white')), ('red', ('red',)))):
        x = -0.4 + i * 1.7
        with m.node(f'flag_{name}', (x, 0, 0)):
            n = m.d(8, 5)
            m.lathe([(0.16, 0), (0.16, 0.12), (0.05, 0.18), (0.05, 2.9)], (x, 0, 0), 'white', seg=n, ends=(False, False))
            m.sphere(0.1, (x, 2.95, 0), 'yellow', seg=8)
            cloth(m, x + 0.05, 2.05, 0, 1.2, 0.78, 6, 4, cols)
    cols = ('red', 'sky', 'white', 'orange')
    with m.node('bunting', (0, 0, -1.2)):
        # 6 m from end to end, hung from its ends at the node's origin
        hang = lambda t: -0.45 * (1 - (2 * t - 1) ** 2)  # noqa: E731
        for i in range(10):
            a, b = i / 10, (i + 1) / 10
            xa, xb = -3 + 6 * a, -3 + 6 * b
            ya, yb = hang(a), hang(b)
            m.strip([(xa, y, -1.2 + z) if e else (xb, y, -1.2 + z) for z in (0.02, -0.02) for e, y in ((1, ya - 0.05), (0, yb - 0.05), (0, yb), (1, ya))], [[0, 1, 2, 3], [7, 6, 5, 4]], 'cream')
            ax, bx = xa + 0.05, xb - 0.05
            m.solid([(ax, ya - 0.04, -1.2 + 0.012), (bx, yb - 0.04, -1.2 + 0.012), ((ax + bx) / 2, (ya + yb) / 2 - 0.62, -1.2), (ax, ya - 0.04, -1.2 - 0.012), (bx, yb - 0.04, -1.2 - 0.012)], [[0, 1, 2], [3, 4, 2], [0, 3, 2], [1, 4, 2], [0, 1, 4, 3]], col=cols[i % 4], mat='fabric')
    with m.node('banner', (0, 0, -2.4)):
        for s in (-1, 1):
            m.cyl(0.1, 0.13, 2.8, (s * 1.9, 1.4, -2.4), 'white', seg=m.d(10, 6), bevel=0)
        m.box(4.0, 1.0, 0.14, (0, 2.4, -2.4), 'red', bevel=0.05, grid=9)
        for s in (-1, 1):
            m.box(3.5, 0.74, 0.03, (0, 2.4, -2.4 + s * 0.085), 'cream', bevel=0, grid=9)


if __name__ == '__main__':
    tb.run(build, 'kit_trackside', budget=2600)

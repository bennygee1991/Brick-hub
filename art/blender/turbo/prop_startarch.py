"""K01 Start and finish arch: striped pillars, a chequered beam, three lights and a wind-up key.
The front (+z) faces the drivers on the grid. One file for each width of track, 13 to 17."""
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import toybrick as tb  # noqa: E402


def arch(width):
    def build(m):
        px = width / 2 + 1.6      # outside the kerb
        top, beam = 9.2, 1.7
        for s in (-1, 1):
            x = s * px
            m.box(2.0, 0.5, 2.0, (x, 0.25, 0), 'navy', bevel=0.1, grid=3)
            # Red pillars with white bands, in one piece
            ys = (0.5, 2.2, 3.1, 4.8, 5.7, 7.4)
            for i, y in enumerate(ys):
                h = (ys[i + 1] if i < 5 else top - beam / 2) - y
                m.cyl(0.62, 0.62, h, (x, y + h / 2, 0), ('red', 'white')[i % 2], seg=m.d(18, 10), bevel=0, caps=False)
            m.box(1.7, beam + 0.3, 1.7, (x, top, 0), 'red', bevel=0.12, grid=3)
            m.studs(x - 0.4, -0.4, 2, 2, top + beam / 2 + 0.15, 'red', pitch=0.8) if m.hi else None
        L = 2 * px - 1.6
        m.box(L, beam, 1.1, (0, top, 0), 'white', bevel=0.06, grid=4)
        # Chequers, both sides: only the dark squares, laid on the white beam
        n = 2 * round(L / 1.3)
        w = L / n
        for s in (-1, 1):
            z = s * 0.556
            v, f = [], []
            for i in range(n):
                for j in range(2):
                    if (i + j) % 2:
                        continue
                    x, y = -L / 2 + i * w, top - 0.62 + j * 0.62
                    k = len(v)
                    q = [(x, y, z), (x + w, y, z), (x + w, y + 0.62, z), (x, y + 0.62, z)]
                    v += q if s > 0 else q[::-1]
                    f.append([k, k + 1, k + 2, k + 3])
            m.strip(v, f, 'ink')
        # The light box, hanging in the middle: the lamps show on both sides
        m.box(5.4, 2.0, 1.5, (0, top - 1.15, 0), 'cream', bevel=0.18, grid=3)
        m.box(4.9, 1.45, 1.6, (0, top - 1.2, 0), 'navy', bevel=0.1, grid=3)
        for i in range(3):
            x = (i - 1) * 1.55
            for s in (-1, 1):
                m.lathe([(0.66, 0), (0.63, 0.12), (0.5, 0.12)], (x, top - 1.2, s * 0.8), 'silver', mat='tin', seg=m.d(18, 10), rot=(s * math.pi / 2, 0, 0), ends=(False, False))
            with m.node(f'light_{i + 1}', (x, top - 1.2, 0)):
                for s in (-1, 1):
                    m.lathe([(0.52, 0), (0.46, 0.14), (0.27, 0.23), (0, 0.27)], (x, top - 1.2, s * 0.8), 'silver', mat='glow', seg=m.d(18, 10), rot=(s * math.pi / 2, 0, 0), ends=(False, True), sharp=80)
        # A board for the game's own picture sign, on top
        m.box(8.4, 2.1, 0.5, (0, top + 1.85, 0), 'red', bevel=0.12, grid=4)
        with m.node('sign', (0, top + 1.85, 0)):
            for s in (-1, 1):
                m.box(7.9, 1.65, 0.05, (0, top + 1.85, s * 0.26), 'cream', bevel=0, grid=4)
        # The wind-up key on the back
        kz = -1.55
        with m.node('key', (0, top - 1.2, kz)):
            m.cyl(0.14, 0.14, 1.0, (0, top - 1.2, kz + 0.35), 'orange', seg=10, rot=(math.pi / 2, 0, 0), bevel=0)
            for s in (-1, 1):
                m.torus(0.42, 0.16, (s * 0.52, top - 1.2, kz - 0.1), 'orange', seg=m.d(14, 8), rseg=m.d(6, 4))
    return build


if __name__ == '__main__':
    tb.run_many({f'prop_startarch_{w}': arch(w) for w in range(13, 18)}, budget=3500)

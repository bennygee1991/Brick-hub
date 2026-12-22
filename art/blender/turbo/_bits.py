"""Pieces that several Turbo Town models share: doughnuts, fat tyres, and smooth side outlines."""
import math

SPRINKLES = ("red", "sky", "yellow", "green", "white")


def turn_up(p):
    """Stands a flat doughnut on its edge, icing towards the front."""
    return (p[0], p[2] * -1, p[1])


def doughnut(m, R, at=(0, 0, 0), place=None, seg=24, tube=8, sprinkles=12, drips=6, icing="pink", dough="peach"):
    """A doughnut lying flat (its middle at `at`), iced on top with a drippy edge. R: middle of the ring to
    middle of the dough. The dough stops just under the icing, so nothing is hidden inside.
    `place` turns each point, to stand it up."""
    r = R * 0.5
    place = place or (lambda p: p)

    def point(a, b, k=1.0):
        rr = R + r * k * math.cos(b)
        x, y, z = place((rr * math.cos(a), r * k * math.sin(b), rr * math.sin(a)))
        return (x + at[0], y + at[1], z + at[2])

    def edge(a, side):
        """How far down the icing comes: further where it drips."""
        return math.radians(4 - 17 * math.sin(a * drips + side * 1.3))

    def band(rows, col, mat):
        """A skin through rows of (how far round the dough, how far out), given for each step round the ring."""
        v, n = [], len(rows(0.0))
        for i in range(seg):
            a = math.tau * i / seg
            v += [point(a, b, k) for b, k in rows(a)]
        f = [[((i + 1) % seg) * n + j + 1, ((i + 1) % seg) * n + j, i * n + j, i * n + j + 1][::order] for i in range(seg) for j in range(n - 1)]
        m.strip(v, f, col, mat)
    # Standing a doughnut up must not turn it inside out
    ex, ey, ez = place((1, 0, 0)), place((0, 1, 0)), place((0, 0, 1))
    det = sum(ex[i] * (ey[(i + 1) % 3] * ez[(i + 2) % 3] - ey[(i + 2) % 3] * ez[(i + 1) % 3]) for i in range(3))
    order = 1 if det > 0 else -1
    under, over = max(3, tube // 2), max(3, tube // 2)

    def dough_rows(a):
        lo, hi = math.pi - edge(a, 1), math.tau + edge(a, 0)
        return [(lo + (hi - lo) * j / under, 1.0) for j in range(under + 1)]

    def icing_rows(a):
        # Starts on the dough's own edge, then a rounded lip
        lo, hi = edge(a, 0), math.pi - edge(a, 1)
        return [(lo, 1.0)] + [(lo + 0.1 + (hi - lo - 0.2) * j / over, 1.1) for j in range(over + 1)] + [(hi, 1.0)]
    band(dough_rows, dough, "matte")
    band(icing_rows, icing, "shiny")
    for i in range(sprinkles):
        a = i * 2.4
        b = math.radians((58, 92, 122)[i % 3])
        # They follow the slope they lie on
        c, d = point(a, b, 1.1), (i * 1.9) % math.pi
        up = [math.cos(b) * math.cos(a), math.sin(b), math.cos(b) * math.sin(a)]
        out = [-math.sin(b) * math.cos(a), math.cos(b), -math.sin(b) * math.sin(a)]
        on = [-math.sin(a), 0, math.cos(a)]
        along = [out[k] * math.cos(d) + on[k] * math.sin(d) for k in range(3)]
        side = [-out[k] * math.sin(d) + on[k] * math.cos(d) for k in range(3)]
        w, l, h = R * 0.05, R * 0.13, R * 0.07
        v = []
        for t, u, hh in ((l, w, 0), (l, -w, 0), (-l, -w, 0), (-l, w, 0), (l * 0.8, w * 0.7, h), (l * 0.8, -w * 0.7, h), (-l * 0.8, -w * 0.7, h), (-l * 0.8, w * 0.7, h)):
            q = place([along[k] * t + side[k] * u + up[k] * (hh - R * 0.02) for k in range(3)])
            v.append(tuple(c[k] + q[k] for k in range(3)))
        m.solid(v, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], col=SPRINKLES[i % 5], smooth_angle=120)


def tyre(m, x, y, z, r, w, hub="silver", side=1, seg=24):
    """A fat soft tyre with a white ring and a shiny hub, its outside towards `side`."""
    turn = (0, 0, -side * math.pi / 2)
    h = w / 2
    m.lathe([(r * 0.55, -h * 0.8), (r * 0.84, -h), (r, -h * 0.5), (r, h * 0.5), (r * 0.84, h)], (x, y, z), "navy", "matte", seg=seg, rot=turn, sharp=70, ends=(True, False))
    m.lathe([(r * 0.84, h), (r * 0.72, h * 1.08), (r * 0.6, h * 0.95)], (x, y, z), "white", "toy", seg=seg, rot=turn, sharp=70, ends=(False, False))
    m.lathe([(r * 0.6, h * 0.95), (r * 0.52, h * 0.7), (r * 0.24, h * 0.8), (0, h * 1.1)] if m.hi else [(r * 0.6, h * 0.95), (0, h)], (x, y, z), hub, "tin", seg=seg, rot=turn, sharp=50, ends=(False, False))


def soften(pts, steps=4):
    """Rounds the corners of an outline: each point is (x, y, how round)."""
    out, n = [], len(pts)
    for i, (x, y, r) in enumerate(pts):
        (ax, ay, _), (bx, by, _) = pts[i - 1], pts[(i + 1) % n]
        la, lb = math.hypot(ax - x, ay - y), math.hypot(bx - x, by - y)
        if r <= 0:
            out.append((x, y))
            continue
        k = min(r, la * 0.49, lb * 0.49)
        p, q = (x + (ax - x) / la * k, y + (ay - y) / la * k), (x + (bx - x) / lb * k, y + (by - y) / lb * k)
        for s in range(steps + 1):
            t = s / steps
            out.append(((1 - t) ** 2 * p[0] + 2 * t * (1 - t) * x + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * y + t * t * q[1]))
    return out


SIDE_ON = (0, -math.pi / 2, 0)   # turns an outline of (forward, up) points to lie along a car


def wheels(m, x, fz, rz, r, w, hub="silver"):
    """Four wheels as the game expects them: each turns on its own axle, the front two inside a steering part."""
    seg = m.d(18, 16)
    for name, s, z in (("fl", 1, fz), ("fr", -1, fz)):
        with m.node(f"steer_{name}", (s * x, r, z)):
            with m.node(f"wheel_{name}", (s * x, r, z)):
                tyre(m, s * x, r, z, r, w, hub, s, seg)
    for name, s in (("rl", 1), ("rr", -1)):
        with m.node(f"wheel_{name}", (s * x, r, rz)):
            tyre(m, s * x, r, rz, r, w, hub, s, seg)

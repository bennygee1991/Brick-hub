"""What the people and mischief-makers of Tumbledown Tower share: their faces, and the joints the game moves.

Everyone looks along +z, and `_l` is their own left, which is +x. Every joint points straight up, so in the
game turning a joint about x, y or z is the same as turning a plain group (src/games/tower/art.ts)."""
import math

UP = 0.1
FLAT = (math.pi / 2, 0, 0)          # turns a cylinder or a ring from standing to facing the camera, and back


def joints(m, at, **parents):
    """One skin with a joint for each thing that moves: {'lid': (x, y, z), ...}. parents: eye_l='head'.
    Everything hangs from 'all', which sits on the floor."""
    b = {'all': ((0, 0, 0), (0, UP, 0), None)}
    todo = dict(at)
    while todo:
        for n in list(todo):
            par = parents.get(n, 'all')
            if par in b:
                x, y, z = todo.pop(n)
                b[n] = ((x, y, z), (x, y + UP, z), par)
    m.bones('body', b)


def both(at):
    """The same joint on both sides: {'eye': (x, y, z)} gives eye_l and eye_r."""
    out = {}
    for n, (x, y, z) in at.items():
        out[f'{n}_l'], out[f'{n}_r'] = (x, y, z), (-x, y, z)
    return out


def eyes(m, x, y, z, r, turn=0.2, look=(0, 0), mat='toy', seg=12, tilt=0.0):
    """Big glossy eyes on their own joints, so they can blink. look: where the dark part goes, -1 to 1."""
    for n, s in (('l', 1), ('r', -1)):
        with m.bone(f'eye_{n}'):
            rot = (tilt, turn * s, 0)
            nx, ny, nz = math.sin(turn * s) * math.cos(tilt), -math.sin(tilt), math.cos(turn) * math.cos(tilt)
            m.sphere(r, (x * s, y, z), 'white', mat, seg=seg, scale=(0.95, 1.12, 0.5), rot=rot)
            k = r * 0.24
            px, py, pz = x * s + nx * k + look[0] * r * 0.22, y + ny * k + look[1] * r * 0.25, z + nz * k
            m.sphere(r * 0.72, (px, py, pz), 'ink', mat, seg=seg, scale=(0.92, 1.12, 0.48), rot=rot)
            k = r * 0.32
            m.sphere(r * 0.24, (px + nx * k + r * 0.2, py + ny * k + r * 0.34, pz + nz * k), 'white', mat, seg=6, scale=(1, 1, 0.5))
            if m.hi:
                m.sphere(r * 0.13, (px + nx * k - r * 0.24, py + ny * k - r * 0.3, pz + nz * k), 'white', mat, seg=6, scale=(1, 1, 0.5))


def smile(m, x, y, z, w, thick=None, wide=2.2, tilt=0.1, bone='mouth', mat='toy', col='ink'):
    """A friendly curve. `y` is the bottom of the smile."""
    with m.bone(bone):
        m.torus(w, thick or w * 0.17, (x, y + w, z), col, mat, seg=m.d(11, 7), rseg=5, arc=wide, rot=(tilt, 0, -math.pi / 2 - wide / 2))


def pout(m, x, y, z, w, thick=None, wide=1.9, tilt=0.1, bone='mouth', mat='toy'):
    with m.bone(bone):
        m.torus(w, thick or w * 0.17, (x, y - w, z), 'ink', mat, seg=m.d(11, 7), rseg=5, arc=wide, rot=(tilt, 0, math.pi / 2 - wide / 2))


def blush(m, x, y, z, r, turn=0.5, col='peach', bone=None, mat='toy'):
    for s in (1, -1):
        with m.bone(bone or 'all'):
            m.sphere(r, (x * s, y, z), col, mat, seg=8, scale=(1, 0.62, 0.3), rot=(0, turn * s, 0))


def tube(m, pts, r, col, mat='toy', seg=6, r1=None, smooth=3):
    """A bent rope through some points, tapering from r to r1, with round ends."""
    from mathutils import Vector
    Q = [Vector(p) for p in pts]
    # A smooth curve through the points
    P, sub = [Q[0]], m.d(smooth, 1)
    for i in range(len(Q) - 1):
        a, b, c, d = Q[max(0, i - 1)], Q[i], Q[i + 1], Q[min(len(Q) - 1, i + 2)]
        for k in range(1, sub + 1):
            t = k / sub
            P.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    n, seg = len(P), max(4, m.seg(seg) if seg > 6 else seg)
    r1 = r if r1 is None else r1
    V, F = [], []
    side = None
    for i, p in enumerate(P):
        d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized()
        if side is None:
            side = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized()
        side = (side - d * side.dot(d)).normalized()
        up = d.cross(side)
        rr = r + (r1 - r) * i / (n - 1)
        V += [tuple(p + side * math.cos(math.tau * k / seg) * rr + up * math.sin(math.tau * k / seg) * rr) for k in range(seg)]
    for i in range(n - 1):
        F += [[i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k] for k in range(seg)]
    V += [tuple(P[0] - (P[1] - P[0]).normalized() * r * 0.6), tuple(P[-1] + (P[-1] - P[-2]).normalized() * r1 * 0.6)]
    F += [[len(V) - 2, (k + 1) % seg, k] for k in range(seg)] + [[len(V) - 1, (n - 1) * seg + k, (n - 1) * seg + (k + 1) % seg] for k in range(seg)]
    return m.solid(V, F, (0, 0, 0), col, mat, smooth_angle=80)


def flame(m, at, h, w, outer='orange', inner='yellow', seg=14, ahead=0.34, mat='glow'):
    """A soft round teardrop with a smaller bright one peeping out in front."""
    def prof(k):
        return [(0, 0)] + [(w * k * math.sin(math.pi * t ** 0.72) ** 0.85 * (1 - 0.25 * t), h * k * t) for t in (0.06, 0.16, 0.3, 0.45, 0.6, 0.75, 0.88)] + [(0, h * k)]
    m.lathe(prof(1), at, outer, mat, seg=seg, sharp=80)
    m.lathe(prof(0.62), (at[0], at[1] + h * 0.03, at[2] + w * ahead * 1.35), inner, mat, seg=seg, sharp=80)


def soften(a, b, k):
    import toybrick as tb
    a, b = (tb.P.get(c, c) for c in (a, b))
    return '#' + ''.join(f'{round(int(a[i:i + 2], 16) * (1 - k) + int(b[i:i + 2], 16) * k):02X}' for i in (1, 3, 5))

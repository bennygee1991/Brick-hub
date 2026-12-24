"""What every French Town building shares: the walls, the slate mansard roof, shutters, flower boxes and awnings."""
import math

FLAT = (math.pi / 2, 0, 0)
D = 3.2          # how deep every house is
F = D / 2        # where its front wall is


def soften(a, b, k):
    import toybrick as tb
    a, b = (tb.P.get(c, c) for c in (a, b))
    return '#' + ''.join(f'{round(int(a[i:i + 2], 16) * (1 - k) + int(b[i:i + 2], 16) * k):02X}' for i in (1, 3, 5))


def mansard(m, w, y, d=D, col='slate', rise=1.5, z=0.0, x=0.0):
    """Steep sides and a flat top, with a white gutter below and a ridge of tin above."""
    m.box(w + 0.34, 0.2, d + 0.34, (x, y + 0.08, z), 'white', bevel=0.05)
    b, t = (w / 2 + 0.1, d / 2 + 0.1), (w / 2 - 0.42, d / 2 - 0.42)
    v = [(sx * b[0] + x, y + 0.16, sz * b[1] + z) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    v += [(sx * t[0] + x, y + 0.16 + rise, sz * t[1] + z) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    m.solid(v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], (0, 0, 0), col, 'tile', smooth_angle=20)
    m.box(2 * t[0] + 0.16, 0.12, 2 * t[1] + 0.16, (x, y + 0.18 + rise, z), soften(col, 'ink', 0.25), bevel=0.04)


def dormer(m, x, y, z, frame='white', roof='slate'):
    m.box(0.82, 0.84, 0.8, (x, y, z - 0.3), frame, bevel=0.05)
    m.box(0.54, 0.54, 0.05, (x, y - 0.02, z + 0.11), 'glass', 'glass', bevel=0.01)
    if m.hi:
        m.box(0.05, 0.54, 0.05, (x, y - 0.02, z + 0.14), frame, bevel=0.01)
    m.cyl(0.5, 0.5, 0.95, (x, y + 0.4, z - 0.42), roof, 'toy', seg=m.d(20, 10), rot=FLAT, bevel=0.03 if m.hi else 0) if m.hi else m.box(0.96, 0.2, 0.95, (x, y + 0.46, z - 0.3), roof, bevel=0.03)


def flowers(m, x, y, z, w, cols=('red', 'pink')):
    m.box(w, 0.22, 0.3, (x, y, z), 'terracotta', bevel=0.05)
    n = m.d(5, 3)
    for k in range(n):
        fx = x - w / 2 + 0.12 + (w - 0.24) * k / (n - 1)
        m.sphere(0.14, (fx, y + 0.15, z), 'leaf', 'matte', seg=m.d(7, 5), scale=(1, 0.8, 1))
        if m.hi:
            m.sphere(0.095, (fx + 0.02, y + 0.26, z + 0.07), cols[k % len(cols)], 'matte', seg=7)


def shuttered(m, x, y, z, shut, w=0.86, h=1.12, box=True):
    m.window(x, y, z, w, h, 'white', sill=False)
    for s in (-1, 1):
        px = x + s * (w / 2 + 0.33)
        m.box(0.44, h + 0.2, 0.09, (px, y, z + 0.05), shut, bevel=0.03)
        for k in range(m.d(4, 0)):
            m.box(0.3, 0.09, 0.04, (px, y - h * 0.36 + h * 0.24 * k, z + 0.105), soften(shut, 'white', 0.25), bevel=0)
    if box:
        flowers(m, x, y - h / 2 - 0.26, z + 0.2, 1.15)


def arched_door(m, x, col, h=2.0, w=1.2, z=F):
    """A round-topped door in a cream frame, on a step. It is its own piece, hinged at the left."""
    arch = [(w / 2 * math.cos(a), h - w / 2 + w / 2 * math.sin(a)) for a in [math.pi * k / 14 for k in range(15)]]
    big = [((w / 2 + 0.14) * math.cos(a), h - w / 2 + (w / 2 + 0.14) * math.sin(a)) for a in [math.pi * k / 14 for k in range(15)]]
    m.prism([(-w / 2 - 0.14, 0), (w / 2 + 0.14, 0), *big], 0.12, (x, 0.1, z + 0.03), 'ivory', bevel=0.03)
    m.box(w + 0.7, 0.12, 0.6, (x, 0.06, z + 0.3), 'stone', 'matte', bevel=0.04)
    with m.node('door', (x - w / 2, 0.12, z + 0.1)):
        m.prism([(-w / 2, 0), (w / 2, 0), *arch], 0.12, (x, 0.12, z + 0.09), col, bevel=0.03)
        for k in range(m.d(2, 0)):
            m.box(w * 0.62, 0.5, 0.05, (x, 0.5 + 0.62 * k, z + 0.155), soften(col, 'white', 0.22), bevel=0.02)
        m.sphere(0.07, (x + w * 0.36, 1.1, z + 0.19), 'yellow', 'shiny', seg=m.d(12, 8))


def shop_window(m, x, z, w, col, y=1.2, h=1.35):
    m.box(w + 0.3, 0.55, 0.5, (x, 0.4, z + 0.12), col, bevel=0.05)
    m.box(w + 0.4, 0.09, 0.62, (x, 0.7, z + 0.16), 'white', bevel=0.03)
    m.box(w, h, 0.05, (x, 0.75 + h / 2, z + 0.06), soften('glass', 'white', 0.35), 'glass', bevel=0.01)
    for bw, bh, dx, dy in ((w + 0.2, 0.12, 0, h / 2), (0.12, h, -w / 2, 0), (0.12, h, w / 2, 0)):
        m.box(bw, bh, 0.34, (x + dx, 0.75 + h / 2 + dy, z + 0.12), 'white', bevel=0.03)


def house(m, w, h, wall, shut, awn, cols=None, door_x=0.0, chimney=True, awn_w=None, dormers=2):
    m.bevel_steps = 1       # small and many: the square is always seen from a little way up
    m.box(w + 0.24, 0.3, D + 0.24, (0, 0.15, 0), 'stone', 'matte', bevel=0.05)
    m.box(w, h - 0.2, D, (0, h / 2 + 0.1, 0), wall, 'matte', bevel=0.06, grid=1.2)
    for s in (-1, 1):       # pale corner stones
        for k in range(m.d(int(h / 0.62), 0)):
            m.box(0.34 if k % 2 else 0.24, 0.46, 0.34 if k % 2 else 0.24, (s * (w / 2 - 0.06), 0.55 + 0.62 * k, F - 0.06), 'ivory', 'matte', bevel=0)
    m.box(w + 0.1, 0.14, 0.12, (0, 2.98, F + 0.02), 'white', bevel=0.03)
    mansard(m, w, h)
    for k in range(dormers):
        dormer(m, (-w / 4, w / 4)[k] if dormers == 2 else 0, h + 0.86, F - 0.1)
    if chimney:
        m.box(0.55, 1.5, 0.55, (w / 2 - 0.95, h + 1.75, -0.5), 'brick', 'brick', bevel=0.04)
        m.box(0.7, 0.14, 0.7, (w / 2 - 0.95, h + 2.5, -0.5), 'ivory', bevel=0.03)
        for s in (-1, 1):
            m.cyl(0.1, 0.12, 0.28, (w / 2 - 0.95 + 0.14 * s, h + 2.7, -0.5), 'terracotta', seg=m.d(12, 8))
    n = cols or max(2, round(w / 2.4))
    for k in range(n):
        shuttered(m, -w / 2 + w / n * (k + 0.5), h - 0.98, F, shut)
    for s in (-1, 1):
        m.window(s * w / 2, h - 1.1, 0, 0.8, 1.0, 'white', facing='right' if s > 0 else 'left', panes=False)
    arched_door(m, door_x, shut)
    aw = awn_w or min(w - 0.3, 4.6)
    m.awning(0, 2.92, F + 0.02, aw, 1.05, (awn, 'white'), stripes=8, drop=0.4)
    m.marker('door_spot', (door_x, 0, F + 0.7))


def bracket(m, x, y, z=F, col='navy'):
    """A curly iron arm that holds out a shop's sign."""
    m.cyl(0.035, 0.035, 0.95, (x, y, z + 0.5), col, seg=8, rot=FLAT)
    if m.hi:
        m.torus(0.2, 0.026, (x, y - 0.2, z + 0.24), col, seg=16, rseg=6, arc=math.pi * 1.4, rot=(0, math.pi / 2, 0))


def lollipop(m, x, z, h=2.6, r=0.95, col='leaf'):
    m.cyl(0.12, 0.17, h - r * 0.5, (x, (h - r * 0.5) / 2, z), 'wood', seg=m.d(10, 7))
    m.sphere(r, (x, h, z), col, 'matte', seg=m.d(18, 9))


def text_free_sign(m, x, y, z, col, draw):
    """A round card with a picture on it."""
    with m.node('sign', (x, y, z)):
        m.cyl(0.42, 0.42, 0.1, (x, y, z), 'cream', 'card', seg=m.d(28, 14), rot=FLAT, bevel=0.02)
        m.torus(0.42, 0.045, (x, y, z + 0.03), col, seg=m.d(28, 14), rseg=6)
        draw(x, y, z + 0.08)

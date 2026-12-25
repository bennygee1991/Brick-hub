"""Bolt, the Tinkerbots, Granny Sprocket and Pip.

Nodes that src/games/platformer/models.ts moves (pivots in game units, before the game's own scale):
  body (feet, y 0)  hops, squashes, spins and flips        head (neck, y 1.08)  tilts
  arm_l, arm_r (shoulders)  swing and wave                  leg_l, leg_r (hips)  swing
  key (its axle)  turns by itself                           eye_l, eye_r  blink (height 1.35 open, 0.2 shut)
  lamp  glows. `glow` parts wear the game's own shining paints. `accent` is the shell: any paint job.
The heads and bodies are the size the hats, paint patterns and gadgets were made for."""
import math
import os
import sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib')]
import toybrick as tb  # noqa: E402
from _shapes import FLAT, capsule, panel, ring, soft  # noqa: E402

NECK = 1.08


def robot(m, kind):
    bolt, granny = kind == 'bolt', kind == 'granny'
    limb = 'navy'
    trim = 'silver' if bolt or granny else 'yellow'
    with m.node('torso', (0, 0, 0)):
        # A little barrel of a body, with a belly plate and one big button
        soft(m, 0.7 if granny else 0.66, 0.48 if granny else 0.46, 0.54 if granny else 0.5, (0, 0.58, 0), 'white', 'accent', n=6 if bolt else 5, power=4.0 if granny else 5.0)
        m.cyl(0.13, 0.15, 0.08, (0, 0.83, 0), limb, seg=12, bevel=0.0)
        ring(m, 0.2, 0.035, (0, 0.36, 0), limb, seg=16, rseg=5)
        if not granny:
            m.cyl(0.165, 0.175, 0.05, (0, 0.56, 0.245), 'silver', 'shiny', seg=20, rot=FLAT, bevel=0.015)
            m.sphere(0.09, (0, 0.56, 0.275), 'orange', 'shiny', seg=14, scale=(1, 1, 0.45))
            for x, c in ((-0.13, 'pink'), (0, 'yellow'), (0.13, 'green')):
                m.sphere(0.027, (x, 0.755, 0.235), c, 'shiny', seg=6)
        for s in (-1, 1):
            m.cyl(0.075, 0.09, 0.06, (s * 0.335, 0.7, 0), limb, seg=10, rot=(0, 0, math.pi / 2), bevel=0.0)
        if granny:
            # A mint apron with a pocket, and a spanner in it
            m.prism([(-0.2, 0.18), (0.2, 0.18), (0.27, -0.1), (0.2, -0.27), (-0.2, -0.27), (-0.27, -0.1)], 0.06, (0, 0.57, 0.262), 'mint', 'toy', bevel=0.025)
            ring(m, 0.3, 0.03, (0, 0.79, 0), 'cream', seg=16, rseg=5)
            m.box(0.05, 0.3, 0.035, (0.1, 0.62, 0.315), 'steel', 'shiny', bevel=0.0, rot=(0, 0, -0.2))
            m.torus(0.05, 0.022, (0.135, 0.79, 0.315), 'steel', 'shiny', seg=10, rseg=5, arc=4.6, rot=(0, 0, 2.1))
            m.box(0.22, 0.14, 0.05, (0.08, 0.5, 0.31), 'cream', bevel=0.02)
            m.sphere(0.03, (-0.13, 0.62, 0.3), 'pink', seg=6)
    for s, side in ((-1, 'l'), (1, 'r')):
        with m.node('leg_' + side, (0.16 * s, 0.34, 0)):
            capsule(m, 0.08, 0.14, (0.16 * s, 0.21, 0), limb, seg=8)
            soft(m, 0.24, 0.15, 0.34, (0.16 * s, 0.085, 0.045), 'white', 'accent', n=3, power=4.0)
            soft(m, 0.225, 0.05, 0.32, (0.16 * s, 0.024, 0.045), limb, n=2, power=6.0)
        with m.node('arm_' + side, (0.4 * s, 0.7, 0)):
            capsule(m, 0.085, 0.19, (0.4 * s, 0.57, 0), 'white', 'accent', seg=10)
            ring(m, 0.075, 0.025, (0.4 * s, 0.45, 0), trim, seg=10, rseg=5)
            m.sphere(0.1, (0.4 * s, 0.37, 0), limb, seg=10 if bolt else 8)
            m.sphere(0.045, (0.4 * s - 0.06 * s, 0.395, 0.07), limb, seg=6)
    with m.node('key', (0, 0.6, -0.27)):
        m.cyl(0.035, 0.035, 0.15, (0, 0.6, -0.32), 'steel' if bolt else 'orange', seg=8, rot=FLAT, bevel=0.0)
        for s in (-1, 1):
            m.torus(0.078, 0.034, (0.085 * s, 0.6, -0.42), trim, 'shiny', seg=12 if bolt else 10, rseg=6 if bolt else 5)

    def at(x, y, z):
        return (x, NECK + y, z)
    with m.node('head', (0, NECK, 0)):
        soft(m, 0.8, 0.62, 0.62, at(0, 0, 0), 'white', 'accent', n=7 if bolt else 6, power=5.0 if bolt else 3.6)
        # The screen, in a frame
        panel(m, 0.67, 0.47, 0.12, at(0, 0, 0.262), trim)
        panel(m, 0.59, 0.39, 0.06, at(0, 0, 0.302), 'ink', 'shiny')
        wide = 0.13 if bolt or granny else 0.15
        with m.node('smile', at(0, 0, 0)):
            if bolt or granny:
                m.torus(0.09, 0.018, at(0, -0.075, 0.338), 'white', 'glow', seg=12, rseg=5, arc=math.pi, rot=(0, 0, math.pi))
            else:
                m.sphere(0.036, at(0, -0.095, 0.336), 'white', 'glow', seg=8, scale=(1.35, 1, 0.45))
        for s in (-1, 1):
            m.sphere(0.045, at(0.225 * s, -0.07, 0.333), 'pink', 'shiny', seg=8, scale=(1.3, 0.8, 0.4))
            m.sphere(0.021, at(wide * s + 0.025, 0.085, 0.372), 'white', 'shiny', seg=6)
            m.cyl(0.115, 0.125, 0.09, at(0.41 * s, 0, 0), trim, 'toy', seg=14, rot=(0, 0, -s * math.pi / 2), bevel=0.02)
            m.sphere(0.06, at(0.455 * s, 0, 0), 'orange' if bolt else 'cream', seg=8, scale=(0.5, 1, 1))
            if bolt:
                for y in (-0.19, 0.19):
                    m.sphere(0.022, at(0.38 * s, y, 0.13), 'silver', 'shiny', seg=6)
        # A streak of light on the forehead
        if bolt:
            soft(m, 0.2, 0.05, 0.03, at(-0.2, 0.235, 0.262), 'white', 'shiny', n=2, power=3.0, rot=(-0.75, 0, 0.0))
        top = 0.58 if bolt else 0.52
        m.cyl(0.055, 0.07, 0.05, at(0, 0.315, 0), limb, seg=10, bevel=0.0)
        m.cyl(0.026, 0.032, top - 0.3, at(0, 0.3 + (top - 0.3) / 2, 0), limb, seg=8, bevel=0.0)
        for s, side in ((-1, 'l'), (1, 'r')):
            with m.node('eye_' + side, at(wide * s, 0.04, 0.335)):
                m.sphere(0.064, at(wide * s, 0.04, 0.335), 'white', 'glow', seg=14, scale=(1, 1, 0.5))
        with m.node('lamp', at(0, top, 0)):
            m.sphere(0.1 if bolt or granny else 0.088, at(0, top, 0), 'white', 'glow', seg=14)
        if granny:
            # Round specs, and a bun made of a spring
            for s in (-1, 1):
                m.torus(0.115, 0.024, at(0.135 * s, 0.04, 0.385), 'navy', 'shiny', seg=16, rseg=6)
            m.box(0.05, 0.022, 0.02, at(0, 0.06, 0.395), 'navy', bevel=0.0)
            for k in range(4):
                m.torus(0.15 - k * 0.026, 0.038, at(0, 0.28 + k * 0.048, -0.25 - k * 0.03), 'white' if k % 2 else 'cream', 'shiny', seg=12, rseg=5, rot=(math.pi / 2 - 0.5, 0, 0))
            m.sphere(0.06, at(0, 0.47, -0.36), 'pink', seg=8)


def pip(m):
    """Pip the hover-drone. The middle of the ball is at 0. `rotor` whirls, `eye` blinks and smiles."""
    with m.node('ball', (0, 0, 0)):
        m.sphere(0.28, (0, 0, 0), 'orange', seg=20, scale=(1, 0.93, 1))
        ring(m, 0.272, 0.035, (0, -0.045, 0), 'cream', seg=24, rseg=6)
        m.cyl(0.185, 0.2, 0.07, (0, 0.01, 0.245), 'cream', seg=20, rot=FLAT, bevel=0.015)
        m.sphere(0.165, (0, 0.01, 0.262), 'ink', 'shiny', seg=18, scale=(1, 1, 0.28))
        m.cyl(0.05, 0.07, 0.05, (0, 0.265, 0), 'navy', seg=10, bevel=0.0)
        m.cyl(0.022, 0.022, 0.13, (0, 0.33, 0), 'navy', seg=8, bevel=0.0)
        for s in (-1, 1):
            capsule(m, 0.042, 0.07, (0.3 * s, -0.1, 0.05), 'navy', rot=(0, 0, s * 0.5), seg=8)
            m.sphere(0.055, (0.335 * s, -0.17, 0.06), 'cream', seg=8)
        m.cyl(0.09, 0.075, 0.07, (0, -0.265, 0), 'silver', 'shiny', seg=14, bevel=0.0)
        m.cyl(0.055, 0.1, 0.07, (0, -0.32, 0), 'steel', 'shiny', seg=14, bevel=0.0)
    with m.node('eye', (0, 0.01, 0.305)):
        m.sphere(0.085, (0, 0.01, 0.305), 'white', 'glow', seg=14, scale=(1, 1, 0.3))
    with m.node('glint', (0, 0, 0)):
        m.sphere(0.026, (-0.03, 0.045, 0.332), 'white', 'shiny', seg=6, scale=(1, 1, 0.5))
    with m.node('rotor', (0, 0.4, 0)):
        m.sphere(0.045, (0, 0.405, 0), 'yellow', seg=8)
        for s in (-1, 1):
            soft(m, 0.32, 0.03, 0.12, (0.18 * s, 0.4, 0), 'navy', n=3, power=3.0, rot=(0.2 * s, 0, 0))


def goo(m):
    """The jelly a stuck Tinkerbot sits in, up to its neck. It wobbles, then pops."""
    with m.node('goo', (0, 0, 0)):
        m.lathe([(0, 0.0), (0.6, 0.0), (0.66, 0.05), (0.66, 0.13), (0.6, 0.27), (0.5, 0.41), (0.37, 0.49), (0.26, 0.5), (0, 0.48)], (0, 0, 0), 'purple', 'jelly', seg=22, sharp=80.0)
        for a, r, k in ((0.5, 0.2, 1.0), (2.4, 0.17, 1.1), (4.3, 0.22, 0.95)):
            m.sphere(r, (math.sin(a) * 0.6, 0.07, math.cos(a) * 0.6), 'purple', 'jelly', seg=10, scale=(1, 0.6 * k, 1))
        for a, y, r in ((0.35, 0.33, 0.07), (-0.6, 0.2, 0.05), (0.8, 0.17, 0.045)):
            m.sphere(r, (math.sin(a) * 0.545, y, math.cos(a) * 0.545), 'lilac', 'jelly', seg=8, scale=(1, 1.2, 0.6))
        m.sphere(0.095, (0.36, 0.49, 0.12), 'lilac', 'jelly', seg=10)
        m.sphere(0.065, (-0.4, 0.45, 0.1), 'lilac', 'jelly', seg=8)


if __name__ == '__main__':
    tb.run_many({
        'bolt_hero': lambda m: robot(m, 'bolt'), 'tinkerbot_base': lambda m: robot(m, 'bot'), 'granny_sprocket': lambda m: robot(m, 'granny'),
        'pip_drone': pip, 'goo_stuck': goo,
    }, budget={'bolt_hero': 5000, 'tinkerbot_base': 4300, 'granny_sprocket': 5500, 'pip_drone': 2000, 'goo_stuck': 800}, air=('pip_drone',))

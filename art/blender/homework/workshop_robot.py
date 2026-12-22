"""T-03 The child's robot in 3D, for the classroom shelf: the same shapes as its pictures (sprites/_robot.py),
made light. Every part is a node the room can show, make into a paper template, or turn. The hats come with
the upgrades that use them."""
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, 'sprites'), os.path.join(HERE, '..', 'lib')]
import toybrick as tb  # noqa: E402
import _robot as robot  # noqa: E402


def build(m):
    robot.lighten(m)
    robot.build(m, hats=False)
    node, at = robot.POINTS['face']
    m.markers.append(('face', at, node))


if __name__ == '__main__':
    tb.run_many({'workshop_robot': build}, budget=6000)
